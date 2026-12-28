# Analyze your own deals locally

Use Python 3.11+ from the repository root. The CLI uses the standard library. Start with a synthetic USD snapshot.

```sh
python -m connectors csv connectors/example.csv --as-of 2026-11-18 --target 200000 --serve
```

Expect $70,500 booked and $174,000 open. Adding $82,000 at 50% and $92,000 at 75% to bookings gives $180,500 expected and a $19,500 gap. Open the printed loopback URL. Stop the preview with Ctrl+C.

The CLI prints aggregate counts and amounts. Omit `--serve` for a batch job. Add `--output ../report.json` to save a full private snapshot in a **new** file outside this repository. Keep the file and input exports off shared drives and out of source control. The preview holds the report in memory and serves it to local users on a random port without authentication. Use a trusted workstation and private browser window. Never forward the port. Run this tool separately from the public build.

## CSV contract

Export one row per deal with the header in [example.csv](../connectors/example.csv). Use UTF-8, comma delimiters, decimal points and ISO dates. The input must reflect what was known on the snapshot date. A current export cannot reconstruct past pipeline probabilities.

| Field | Meaning |
| --- | --- |
| id, account, stage | Unique deal key, display name and current sales stage |
| status | open, won or lost |
| amount | Positive USD deal value, rounded half up per row to whole dollars. Optional currency column must be USD |
| probability | Open deal chance of closing won **this quarter**, between 0 and 1. Closed outcomes override this field |
| createdDate, closeDate | Creation and actual or expected close, YYYY-MM-DD |
| idleDays | Whole days since last activity or creation if untouched |
| owner, segment, channel, nextStep | Optional context. Unknown dimensions are identified and missing next steps stay empty |

Use the same economic basis for target and amount. For example, a bookings target requires bookings amounts. Do not mix total contract value and annual recurring revenue.

## HubSpot

Set `HUBSPOT_ACCESS_TOKEN` in the local process environment with only `crm.objects.deals.read`. Keep the token out of browser code, project files and shell history. Confirm the pipeline uses USD before running.

```sh
python -m connectors hubspot --pipeline default --confirm-usd --target 200000 --serve
```

The [HubSpot deals list endpoint](https://developers.hubspot.com/docs/api-reference/latest/crm/objects/deals/get-deals) returns pages of up to 100 deals per request. The CLI reads all unarchived deals, filters the requested pipeline locally and uses today's UTC date. Account size determines API quota consumption. No CRM writes occur. Changes during pagination can affect results. Reconcile accepted totals against the CRM before acting.

The adapter uses deal name as the account label, owner ID for assignment, amount, close and creation dates, last activity with creation fallback, next step and HubSpot deal probability. Segment and acquisition channel remain unknown. Missing currency assumes USD only after explicit confirmation. HubSpot probabilities may reflect eventual wins. Treat this projection as a scenario until you calibrate quarter-specific odds against your own outcomes.

For custom pipelines, pass `--stages ../stages.json` to replace the [default stage mappings](../connectors/hubspot.py) with internal stage IDs. Include every stage.

```json
{
  "123": ["Evaluation", "open"],
  "456": ["Agreement signed", "won"],
  "789": ["Disqualified", "lost"]
}
```

## Reconciliation

The importer counts deals outside the calendar quarter separately. It rejects missing or invalid dates, unknown stages, inconsistent chronology, elapsed open close dates (including today), future closed outcomes and invalid amounts or probabilities. Fix the underlying source and repeat. Duplicate IDs always stop the run. Use `--allow-partial` only for diagnosis. Rejected deals then contribute nothing, so read the rejection counts before interpreting totals. External snapshots contain deal metrics only. They cannot infer spend, historical conversion or product usage.
