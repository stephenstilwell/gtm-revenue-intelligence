"""Map CSV or API deal snapshots into the shared analytics contract."""

import csv
import re
from collections import Counter
from datetime import date
from decimal import Decimal, ROUND_HALF_UP


def csv_rows(path):
    with path.open(encoding="utf-8-sig", newline="") as handle:
        reader = csv.DictReader(handle, strict=True)
        columns = reader.fieldnames or []
        if len(columns) != len(set(columns)) or not columns:
            raise ValueError("Missing or duplicate CSV headers.")
        for row in reader:
            if None in row or None in row.values():
                raise ValueError(f"Incorrect column count on CSV line {reader.line_num}.")
            yield row


def parse_day(value, field):
    try:
        return date.fromisoformat(value or "")
    except ValueError:
        raise ValueError(f"invalid {field}") from None


def normalize(row, close, as_of):
    for field in ("id", "account", "stage"):
        if not row.get(field):
            raise ValueError(f"missing {field}")
    created = parse_day(row.get("createdDate"), "createdDate")
    status = row.get("status")
    if status not in ("open", "won", "lost"):
        raise ValueError("invalid status")
    if created > min(close, as_of):
        raise ValueError("creation date after close or snapshot")
    if status == "open" and close <= as_of:
        raise ValueError("open with elapsed close date")
    if status != "open" and close > as_of:
        raise ValueError("closed with future close date")
    if row.get("currency", "USD") != "USD":
        raise ValueError("non-USD currency")
    if not re.fullmatch(r"[0-9]{1,12}(?:\.[0-9]+)?", row.get("amount") or ""):
        raise ValueError("invalid USD amount")
    amount = int(Decimal(row["amount"]).to_integral_value(rounding=ROUND_HALF_UP))
    if amount <= 0:
        raise ValueError("nonpositive rounded amount")
    probability = float(status == "won")
    if status == "open":
        try:
            probability = float(row.get("probability") or "")
        except ValueError:
            raise ValueError("invalid probability") from None
        if not 0 <= probability <= 1:
            raise ValueError("invalid probability")
    idle = row.get("idleDays")
    if not idle or not idle.isdecimal() or int(idle) > (as_of - created).days:
        raise ValueError("invalid idleDays")
    return {
        "id": row["id"], "account": row["account"], "owner": row.get("owner") or "Unassigned",
        "stage": row["stage"], "status": status, "amount": amount, "probability": probability,
        "segment": row.get("segment") or "Unknown", "channel": row.get("channel") or "Unknown",
        "closeDate": close.isoformat(), "createdDate": created.isoformat(),
        "idleDays": int(idle), "nextStep": row.get("nextStep") or None,
    }


def collect(rows, as_of, allow_partial=False):
    deals, seen, errors = [], set(), Counter()
    outside = 0
    for raw in rows:
        row = {k: str(v).strip() if v is not None else "" for k, v in raw.items()}
        if row.get("id"):
            if row["id"] in seen:
                raise ValueError("Duplicate deal ID. Supply one snapshot row per deal.")
            seen.add(row["id"])
        try:
            close = parse_day(row.get("closeDate"), "closeDate")
            if (close.year, (close.month - 1) // 3) != (as_of.year, (as_of.month - 1) // 3):
                outside += 1
                continue
            deals.append(normalize(row, close, as_of))
        except ValueError as exc:
            errors[str(exc)] += 1
    if errors and (not allow_partial or not deals):
        raise ValueError(f"Rejected rows {dict(errors)}. Repair source or use --allow-partial.")
    if not deals:
        raise ValueError("No valid deals in the selected quarter.")
    return deals, {"accepted": len(deals), "outsideQuarter": outside, "rejected": dict(errors)}
