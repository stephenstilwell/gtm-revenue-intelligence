# GTM Revenue Intelligence

[Open the demo](https://gtm-revenue-intelligence.vercel.app/) · [Analytical methodology](docs/methodology.md) · [HubSpot and CSV](docs/integrations.md) · [Product research](docs/research.md)

An open-source operating review for revenue teams from [Useful in Practice by Stephen Stilwell](https://stephenstilwell.com/). Explore the pipeline behind an annualized bookings forecast, test what happens if deals slip and take a focused set of follow-ups into your next review.

![Quarter overview](docs/screenshots/overview.png)

## Run a five-minute review

1. **Overview** opens on November 18, 2026. Aegis Cloud is a fictional freemium cybersecurity vendor. It has booked $1,275,000 and carries $2,601,000 in open opportunities. Compare cumulative performance with the preceding quarter using **+ Prior Q**.
2. **Forecast** adds $1,202,075 of expected open bookings to wins. The $2,477,075 baseline is $22,925 short of plan. Slip a large deal and compare the updated total to the baseline. Select all flagged deals to stress-test the quarter. This is a scenario, not a prediction that every flag will cause slippage.
3. **Pipeline** filters to stalled deals or missing next steps. Open Beacon Energy and inspect the $98,000 proposal. With 44% win probability its expected contribution is $43,120. Edit the suggested next step, add it to the queue and mark it complete after review. This changes local task status only.
4. **Marketing** compares spend and outcomes. Select a channel to audit the contributing opportunities. Check maturity and capacity before reassigning budget.
5. **Product signals** shows Granite Logistics using 246 of 250 seats. Confirm upgrade demand with the workspace administrator. Unqualified potential stays out of bookings.
6. **Team** opens each owner's portfolio. **Export** offers a text brief, current records in CSV and a JSON review with assumptions. Press / to search accounts.

![Slippage scenario](docs/screenshots/scenario.png)

## Release checks

The [GitHub Actions workflow](https://github.com/stephenstilwell/gtm-revenue-intelligence/actions/workflows/ci.yml) and Vercel build run the same Python and Chromium checks. A successful build validates the sample CSV against a private loopback server. The HubSpot tests use fixtures. Verify your account's stage IDs, currency and property permissions before a live import.

[Download the deployed source archive](https://gtm-revenue-intelligence.vercel.app/source.zip) for a self-contained copy including generated assets, screenshots and the npm lockfile.

## Local use

The source archive includes the demo assets. A Python 3.12 installation with SQLite is sufficient. Run these commands at the extracted project root.

```sh
python -m engine.build
python -m unittest discover -s tests
python -m http.server 8000 --bind 127.0.0.1 --directory public
```

Visit http://127.0.0.1:8000. On Linux use python3 if required. No database server, API key or paid account is needed. For a private example, stop that server and run the following command. Open the loopback address printed by the process.

```sh
python -m connectors csv connectors/example.csv --as-of 2026-11-18 --target 200000 --serve
```

Keep CRM data, access tokens and private reports outside this repository. See [integration instructions](docs/integrations.md) for the read-only HubSpot workflow, currency assumptions and stage mapping. The public site serves synthetic data only. The private preview substitutes an in-memory snapshot at request time. Deal imports alone cannot supply campaign spend or product telemetry.

## Engineering

- **Python** generates a seeded cohort, validates dates, builds the quarter calendar and estimates uncertainty. Rebuilding replaces the synthetic snapshot. The model does not learn from visitor actions.
- **SQLite** runs in memory. The opportunity primary key, amount and probability constraints protect the reporting grain. Views assign one primary risk per deal to avoid double counting. The build serializes the results for the browser. Inspect [model.sql](engine/model.sql) alongside the [methodology](docs/methodology.md).
- **Browser** modules render local SVG charts, filters, details and exports. Slippage subtracts selected expected values without changing the baseline interval. Demo actions persist per browser and snapshot. Private actions and scenarios last for the session. There is no shared task service or CRM writeback.
- **Deployment** serves static assets with restrictive headers. Standard Vercel deployment logs and traffic metrics support investigation. No metered inference, database or function is needed for a visit.

## Build and test

For full browser testing use Linux x86-64 with Node 22+, npm and Python 3.12. The Chromium binary is a build-time dependency only.

```sh
npm ci
npm run build
```

The pipeline runs Python tests, syntax checks, Playwright against the built demo and private CSV preview, captures [desktop](docs/screenshots/overview.png) and [mobile](docs/screenshots/mobile.png) screenshots and creates public/source.zip. Run `REVIEW_URL=https://gtm-revenue-intelligence.vercel.app/ node check.mjs` in a disposable checkout to repeat the public browser checks. The GitHub Actions workflow is in .github/workflows/ci.yml.

Deploy the project root using Vercel's Other preset. The checked-in vercel.json specifies the build command, public output and response headers. Connect a GitHub repository under Project Settings → Git and choose main for production. Verify a branch preview and promote only after validating the synthetic totals. Revert a faulty release via the Vercel deployment history.

## Boundaries and contributions

This is a public analytical application with a private single-user preview. A hosted multi-tenant service would require tenant isolation, authentication, encrypted credential storage and audit logs. Validate probabilities against historical cohorts before using results in planning. Submit model changes with a reproducible fixture, a reconciliation test and a methodology update. Include screenshots for interface changes. Never submit customer records.

MIT licensed. The self-hosted Inter font carries its own license in public/inter-LICENSE.txt.
