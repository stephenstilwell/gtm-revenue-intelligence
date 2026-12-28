import unittest
from datetime import date
from pathlib import Path
from unittest.mock import patch

from connectors import hubspot
from connectors.importer import collect, csv_rows
from engine.build import analyze

DAY = date(2026, 11, 18)
CSV = Path(__file__).resolve().parents[1] / "connectors" / "example.csv"


class ImportTest(unittest.TestCase):
    def test_projection(self):
        rows, audit = collect(csv_rows(CSV), DAY)
        self.assertEqual(audit["accepted"], 4)
        report = analyze(rows, DAY, 200000)
        self.assertEqual(report["won"], 70500)
        self.assertEqual(report["pipeline"], 174000)
        self.assertEqual(report["forecast"], 180500)

    def test_rejections(self):
        good = list(csv_rows(CSV))[1]
        for bad in ({"currency": "GBP"}, {"amount": "NaN"}, {"idleDays": "-1"},
                    {"closeDate": "2026-11-17"}, {"probability": "50"}):
            with self.subTest(bad=bad), self.assertRaises(ValueError):
                collect([good | bad], DAY)
        with self.assertRaises(ValueError):
            collect([good, good], DAY, True)

    def test_partial_audit(self):
        good = list(csv_rows(CSV))[1]
        rows, audit = collect([good, good | {"id": "2", "closeDate": "2027-01-01"},
                               good | {"id": "3", "amount": ""}], DAY, True)
        self.assertEqual(len(rows), 1)
        self.assertEqual(audit["outsideQuarter"], 1)
        self.assertEqual(audit["rejected"], {"invalid USD amount": 1})

    @patch.dict("os.environ", {"HUBSPOT_ACCESS_TOKEN": "fake"})
    @patch.object(hubspot, "fetch_page")
    def test_pagination(self, fetch):
        props = dict(pipeline="default", dealstage="contractsent", dealname="Example",
                     createdate="2026-11-10T00:00:00Z", closedate="2026-12-01",
                     amount="2999.50", hs_deal_stage_probability="0.9")
        fetch.side_effect = [
            {"results": [], "paging": {"next": {"after": "20", "link": "ignored"}}},
            {"results": [{"id": "20", "properties": props}]},
        ]
        deals, _ = collect(hubspot.rows("default", DAY), DAY)
        self.assertEqual(fetch.call_args.args[1]["after"], "20")
        self.assertEqual(deals[0]["amount"], 3000)
        self.assertEqual(deals[0]["idleDays"], 8)
        self.assertEqual(deals[0]["stage"], "Negotiation")
