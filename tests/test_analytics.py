"""Run from project root with python -m unittest discover -s tests."""

import sqlite3
import unittest
from datetime import date

from engine.build import analyze, demo


def deal(key, **changes):
    row = dict(id=key, account="Northstar", owner="A", segment="SMB",
               stage="Evaluation", status="open", amount=100, probability=0.5,
               closeDate="2026-12-31", createdDate="2026-09-01", idleDays=15,
               nextStep="Confirm budget", channel="Inbound")
    return {**row, **changes}


def snapshot(*rows):
    return analyze(rows, date(2026, 11, 18), 1000)


class RevenueTests(unittest.TestCase):
    def test_outcomes_and_boundary(self):
        data = snapshot(deal("a"), deal("b", status="won", closeDate="2026-10-01"),
                        deal("c", status="lost", closeDate="2026-11-18"),
                        deal("d", closeDate="2027-01-01"))
        self.assertEqual(len(data["deals"]), 3)
        self.assertEqual(data["pipeline"], 100)
        self.assertEqual(data["won"], 100)
        self.assertEqual(data["forecast"], 150)
        self.assertEqual(data["winRate"], 0.5)
        self.assertEqual((data["low"], data["high"]), (100, 200))

    def test_known_distribution(self):
        # Four fair $100 deals have masses (1,4,6,4,1)/16.
        data = snapshot(*(deal(str(i)) for i in range(4)))
        self.assertEqual((data["low"], data["high"]), (100, 300))
        self.assertIsNone(data["winRate"])

    def test_data_quality(self):
        with self.assertRaises(sqlite3.IntegrityError):
            snapshot(deal("a"), deal("a"))
        for bad in [dict(probability=1.1), dict(amount=-1), dict(idleDays=-1)]:
            with self.assertRaises(sqlite3.IntegrityError):
                snapshot(deal("a", **bad))
        for bad in [dict(status="won"), dict(createdDate="2026-12-30"),
                    dict(closeDate="2026-11-18")]:
            with self.assertRaises(ValueError):
                snapshot(deal("a", **bad))

    def test_risk_precedence(self):
        data = snapshot(deal("a", idleDays=21, nextStep=None),
                        deal("b", nextStep=" "), deal("c", closeDate="2026-11-28"))
        self.assertEqual([r["risk"] for r in data["deals"]],
                         ["Stalled", "Missing next step", "Close date at risk"])

    def test_empty_book(self):
        data = snapshot()
        self.assertIsNone(data["winRate"])
        self.assertEqual(data["high"], 0)
        self.assertEqual(data["forecast"], 0)

    def test_demo_reconciles(self):
        data = demo()
        self.assertEqual(data, demo())
        self.assertEqual(data["forecast"], sum(d["expected"] for d in data["deals"]))
        for key in ("won", "pipeline"):
            self.assertEqual(data[key], sum(c[key] for c in data["channels"]))
        for c in data["channels"]:
            self.assertGreaterEqual(c["qualified"], c["opportunities"])
            self.assertAlmostEqual(c["cac"] * c["customers"], c["spend"])
            self.assertAlmostEqual((1 + c["roi"]) * c["spend"], c["won"])
        series = data["trend"]
        pivot = next(p for p in series if p["date"] == data["asOf"])
        self.assertEqual(pivot["prior"], data["prior"]["won"])
        self.assertEqual(pivot["won"], pivot["forecast"])
        self.assertEqual(pivot["won"], data["won"])
        self.assertEqual(series[-1]["prior"], data["history"][-1]["won"])
        for key in ("forecast", "low", "high", "target"):
            self.assertEqual(series[-1][key], data[key])
        self.assertLessEqual(data["high"], data["won"] + data["pipeline"])
        self.assertGreaterEqual(data["low"], data["won"])
