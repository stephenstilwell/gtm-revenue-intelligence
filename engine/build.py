"""Generate the public demo or analyze sanitized opportunity records."""

import json
import sqlite3
from contextlib import closing
from datetime import date, timedelta
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
FIELDS = "id account owner segment stage status amount probability closeDate createdDate idleDays nextStep channel".split()


def _quarter(day):
    q = (day.month - 1) // 3
    start = date(day.year, 3 * q + 1, 1)
    end = date(day.year + (q == 3), (3 * q + 3) % 12 + 1, 1) - timedelta(days=1)
    return f"{day.year}-Q{q + 1}", start, end


def _prepare(deals, as_of, start, end):
    for record in deals:
        row = {k: record[k] for k in FIELDS}
        close = date.fromisoformat(row["closeDate"])
        if not start <= close <= end:
            continue
        created = date.fromisoformat(row["createdDate"])
        if created > min(as_of, close) or (row["status"] == "open") != (close > as_of):
            raise ValueError(f"Inconsistent deal dates for {row['id']}")
        if row["status"] != "open":
            row["probability"] = int(row["status"] == "won")
        row["createdDate"], row["closeDate"] = created.isoformat(), close.isoformat()
        yield tuple(row.values())


def _interval(items):
    """Independent Bernoulli convolution with bounded dollar resolution."""
    total = sum(row["amount"] for row in items)
    unit = max(1, (total + 4999) // 5000)
    if all(row["amount"] % 1000 == 0 for row in items) and unit <= 1000:
        unit = 1000
    mass = [1.0]
    residual = 0
    for row in items:
        steps, remainder = divmod(row["amount"], unit)
        residual += remainder
        if not steps:
            continue
        p = row["probability"]
        old = len(mass)
        mass.extend([0.0] * steps)
        for i in reversed(range(old)):
            mass[i + steps] += mass[i] * p
            mass[i] *= 1 - p

    def quantile(q):
        cumulative = 0.0
        for i, weight in enumerate(mass):
            cumulative += weight
            if cumulative >= q - 1e-12:
                return i * unit
        return total - residual

    return quantile(0.1), quantile(0.9) + residual


def _trend(rows, as_of, start, end, target, prior):
    length = (end - start).days
    days = sorted({*range(0, length, 7), (as_of - start).days, length})
    bookings = sum(r["amount"] for r in rows if r["status"] == "won")
    result = []
    for offset in days:
        day = start + timedelta(days=offset)
        cutoff = day.isoformat()
        point = dict(date=cutoff, won=None, forecast=None, low=None, high=None,
                     target=round(target * offset / length), prior=None)
        if prior is not None:
            point["prior"] = sum(amount for i, amount in prior if i <= offset)
        if day <= as_of:
            point["won"] = sum(r["amount"] for r in rows
                               if r["status"] == "won" and r["closeDate"] <= cutoff)
        if day >= as_of:
            opens = [r for r in rows if r["status"] == "open" and r["closeDate"] <= cutoff]
            low, high = _interval(opens)
            point.update(low=bookings + low, high=bookings + high,
                         forecast=bookings + sum(r["expected"] for r in opens))
        result.append(point)
    return result


def analyze(deals, as_of: date, target: int, *, campaigns=(), workspaces=(), prior=None):
    """Return a snapshot with close-date scope restricted to the current quarter."""
    if not isinstance(target, int) or target <= 0:
        raise ValueError("A positive integer quarterly target is required")
    quarter, start, end = _quarter(as_of)
    with closing(sqlite3.connect(":memory:")) as db:
        db.row_factory = sqlite3.Row
        db.execute("CREATE TABLE snapshot(as_of TEXT)")
        db.execute("INSERT INTO snapshot VALUES (?)", (as_of.isoformat(),))
        db.executescript((ROOT / "engine/model.sql").read_text(encoding="utf8"))
        db.executemany("INSERT INTO opportunity VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)",
                       _prepare(deals, as_of, start, end))
        db.executemany("INSERT INTO campaign VALUES (?,?,?,?)", campaigns)
        db.executemany("INSERT INTO workspace VALUES (?,?,?,?,?,?,?)", workspaces)
        rows = list(map(dict, db.execute("SELECT * FROM deals ORDER BY amount DESC, id")))
        summary = dict(db.execute("SELECT * FROM summary").fetchone())
        channels = list(map(dict, db.execute("SELECT * FROM efficiency")))
        accounts = list(map(dict, db.execute("SELECT * FROM adoption")))
    series = _trend(rows, as_of, start, end, target, prior)
    return dict(asOf=as_of.isoformat(), quarter=quarter, target=target, **summary,
                low=series[-1]["low"], high=series[-1]["high"], trend=series, deals=rows,
                channels=channels, accounts=accounts, history=[], prior=None)


def demo():
    from .synthetic import sample

    deals, campaigns, workspaces, previous, prior_wins, history = sample()
    snapshot = analyze(deals, date(2026, 11, 18), 2500000, campaigns=campaigns,
                       workspaces=workspaces, prior=prior_wins)
    prior = analyze(previous, date(2026, 8, 18), history[-1]["target"])
    snapshot["prior"] = {key: prior[key] for key in ("won", "pipeline", "forecast", "winRate")}
    snapshot["history"] = history
    return snapshot


if __name__ == "__main__":
    path = ROOT / "public/data.json"
    path.parent.mkdir(exist_ok=True)
    path.write_bytes((json.dumps(demo(), allow_nan=False, separators=(",", ":")) + "\n").encode())
