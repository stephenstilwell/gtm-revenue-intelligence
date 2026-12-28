"""Deterministic fictional data for Aegis Cloud, a security SaaS vendor."""

from datetime import date, timedelta
from random import Random

OWNERS = ("Maya Chen", "Eli Brooks", "Zoe Patel", "Theo Grant", "Ava Kim", "Leo Silva")
PREFIX = """Northstar Meridian Juniper Riverton Beacon Ardent Halcyon Summit Kestrel
Cobalt Helix Onyx Harbor Keystone Cedar Solaris Nimbus Atlas Lyric Alto Alder
Cascade Vantage Granite Mariner Westbridge Everline Copperfield Crestline""".split()
SUFFIX = "Health Systems Logistics Financial Networks Labs Capital Energy Robotics".split()
STAGES = ("Discovery", "Evaluation", "Proposal", "Negotiation")
STEPS = ("Confirm audit scope", "Review endpoint trial", "Validate budget with CFO",
         "Finalize procurement terms")
# Spend, lead counts, qualified leads, wins, losses and open opportunities
COHORTS = {
    "Paid search": (192000, 3220, 340, 3, 22, 9),
    "Organic": (54000, 1050, 196, 5, 11, 8),
    "Partners": (71000, 266, 104, 6, 6, 11),
    "Events": (136000, 1170, 152, 2, 15, 9),
    "Product": (48000, 2120, 283, 8, 8, 10),
    "Outbound": (88000, 640, 129, 4, 13, 10),
}


def _book(rng, start, names, previous=False):
    rows = []
    for channel, (_, _, _, wins, losses, opens) in COHORTS.items():
        statuses = ["won"] * wins + ["lost"] * losses + ["open"] * opens
        for status in statuses:
            i = len(rows)
            segment = rng.choices(("SMB", "Mid-market", "Enterprise"), (3, 5, 2))[0]
            if channel == "Paid search" and status == "won":
                segment = "SMB"
            if channel == "Partners" and status == "won":
                segment = "Enterprise" if i % 2 else "Mid-market"
            bounds = {"SMB": (8, 19), "Mid-market": (25, 55), "Enterprise": (76, 142)}
            amount = 1000 * rng.randint(*bounds[segment])
            if previous:
                amount = round(amount * 0.91 / 1000) * 1000
            open_deal = status == "open"
            stage = rng.randrange(4) if status != "won" else 3
            day = rng.randint(49, 91) if open_deal else rng.randint(1, 48)
            created = min(44, day - rng.randint(25, 120))
            idle = min(48 - created, rng.randint(21, 42) if i % 6 == 0 else rng.randint(1, 16))
            step = STEPS[stage] if open_deal and i % 7 else None
            probability = (0.15, 0.35, 0.55, 0.8)[stage]
            if idle >= 21:
                probability *= 0.5
            if not step:
                probability *= 0.8
            if day <= 58 and stage < 2:
                probability *= 0.6
            rows.append(dict(
                id=f"OP-{1601 + i}", account=names[i], owner=rng.choice(OWNERS),
                segment=segment, stage=STAGES[stage], status=status, amount=amount,
                probability=round(probability, 3), idleDays=idle, nextStep=step, channel=channel,
                closeDate=(start + timedelta(days=day)).isoformat(),
                createdDate=(start + timedelta(days=created)).isoformat(),
            ))
    return rows


def sample():
    rng = Random(7401)
    names = [f"{x} {y}" for x in PREFIX for y in SUFFIX]
    rng.shuffle(names)
    deals = _book(rng, date(2026, 10, 1), names)
    previous = _book(rng, date(2026, 7, 1), names[::-1], True)
    campaigns = [(key, *row[:3]) for key, row in COHORTS.items()]
    workspaces = []
    for name in names[len(deals):len(deals)+36]:
        seats = rng.choice((25, 50, 100, 150, 250))
        active = rng.randint(seats // 3, seats)
        before = rng.randint(active // 2, min(seats, active + 15))
        workspaces.append((name, rng.choice(OWNERS), rng.choice(("Free", "Pro")),
                           seats, active, before, rng.randint(0, 80)))
    prior_wins = []
    for row in previous:
        day = (date.fromisoformat(row["closeDate"]) - date(2026, 7, 1)).days
        if row["status"] == "won" or (
            row["status"] == "open" and rng.random() < row["probability"]
        ):
            prior_wins.append((day, row["amount"]))
    history = [
        dict(quarter="2025-Q4", target=1800000, won=1845000),
        dict(quarter="2026-Q1", target=1950000, won=1802000),
        dict(quarter="2026-Q2", target=2100000, won=2140000),
        dict(quarter="2026-Q3", target=2300000, won=sum(x for _, x in prior_wins)),
    ]
    return deals, campaigns, workspaces, previous, prior_wins, history
