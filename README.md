# GTM Revenue Intelligence

[Open the demo](https://gtm-revenue-intelligence.vercel.app/) · [Analytical methodology](docs/methodology.md) · [HubSpot and CSV](docs/integrations.md) · [Product research](docs/research.md)

GTM Revenue Intelligence is an open-source application for running a go-to-market (GTM) revenue review. It helps a team answer three questions before a forecast meeting. **Are we on track for the quarter? Which deals could change the answer? What should we do next?**

The public demo follows **Aegis Cloud**, a fictional cybersecurity software company with a free product and an enterprise sales team. Explore 160 opportunities, six acquisition channels and 36 product workspaces as of November 18, 2026. The data is synthetic and reproducible. The calculations, filters, scenario controls and downloads work without a login.

A project from [Useful in Practice by Stephen Stilwell](https://stephenstilwell.com/).

![Revenue overview with the quarter forecast, pipeline stages and deals at risk](docs/screenshots/overview.png)

## Who uses it and why

| Role | Decision | Where to start |
| --- | --- | --- |
| Executive leadership | Decide how much confidence to place in the quarter forecast and what to discuss with sales. | **Overview** compares bookings with target pace and the previous quarter. **Forecast** tests a delayed close. |
| Sales managers | Decide which deals need coaching or intervention this week. | **Team** shows each owner's results and open exposure. Select an owner to inspect their **Pipeline**. |
| Revenue and sales operations | Find missing next steps, stalled opportunities and early-stage deals close to their deadline. | Filter **Pipeline** by risk, review the evidence and record a follow-up in **Action queue**. |
| Marketing operations | Decide which acquisition channels warrant a closer look before changing spend. | **Marketing** connects leads, qualification, cost, wins and remaining pipeline to the underlying deals. |
| Product-led growth and customer teams | Identify free or paid accounts ready for a conversation about broader adoption. | **Product signals** highlights seat limits, usage increases and security alert volume. |
| GTM engineers and analysts | Validate a calculation or evaluate the workflow with a private snapshot. | Inspect the [SQL](engine/model.sql), reproduce the [model](docs/methodology.md) or run a [local CSV or HubSpot import](docs/integrations.md). |

## Run a five-minute review

### 1. Explain the gap to plan

Open **Overview**. Aegis Cloud has $2.6 million in open deals, more than its entire quarterly target. Why is it still projected to miss?

| Q4 2026 measure | Amount | Interpretation |
| --- | ---: | --- |
| Target | $2,500,000 | Goal for new annual contract value signed in the quarter |
| Closed won | $1,275,000 | Value already signed across 28 wins |
| Open pipeline | $2,601,000 | Full face value of 57 undecided deals |
| Expected contribution from open deals | $1,202,075 | Each deal's value multiplied by its estimated chance of winning this quarter, then summed |
| Baseline forecast | **$2,477,075** | Closed won plus expected open contribution |
| Shortfall | **$22,925** | Target less baseline forecast |

The model counts new annualized bookings. It excludes renewals, recognized revenue and cash collections. It assumes no new opportunities enter the forecast after the snapshot. Select **+ Prior Q** to compare bookings at the same point in the previous quarter.

The target is inside the model's 10th–90th percentile range of **$2,241,000 to $2,709,000**. The shortfall is an expected value, and the company could still beat plan. The demo uses explicit stage and risk assumptions. Shared risks such as a procurement freeze could make outcomes more volatile than the independent-deal model suggests.

### 2. Test a deal that could move the quarter

Press `/` and search for **Beacon Energy**. Theo Grant owns this $98,000 proposal, due December 22. Its CRM record has no next step. The demo starts a proposal at 55% and applies a 0.8 multiplier for the missing step, giving a 44% win probability.

Select **Model slippage**. Moving the deal to next quarter removes its weighted contribution of $43,120. The forecast falls to **$2,433,955**, leaving a **$66,045** gap. The signed bookings stay the same.

In **Forecast**, choose **Select all at risk** to see what happens if all 21 flagged deals slip. Together they contribute $203,475 to the baseline. This stress test leaves $2,273,600. Use **Reset scenario** to return to the baseline.

![Forecast after selecting the opportunities at risk](docs/screenshots/scenario.png)

### 3. Decide what to do about the risk

Reopen Beacon Energy, edit the suggested follow-up and select **Add to action queue**. A useful next step would be to ask Theo to confirm the procurement decision date with the buyer. Completing the task records your review. The probability stays unchanged until the underlying data changes and the model runs again.

### 4. Challenge the marketing numbers

In **Marketing**, paid search generated 3,220 leads and three wins on $192,000 of spend. Partners generated 266 leads and six wins on $71,000. That puts spend per customer acquired so far at $64,000 for paid search and about $11,833 for partners.

Select either channel to review the deals. Paid search still has $339,000 open. Check the age and quality of those opportunities before moving budget. The model assigns one originating channel to each deal. Reported return compares attributed bookings with spend, so it cannot establish how many sales the marketing caused.

### 5. Find future demand and share the review

In **Product signals**, Granite Logistics has 246 active users on 250 free seats, up from 127 in the previous 30 days. At an assumed $240 per active user per year, a full upgrade could be worth $59,040. Confirm scope and purchasing intent with the administrator. That potential stays separate from the sales forecast.

Choose **Export** for a text meeting brief, a CSV of the current records or a JSON review with the scenario assumptions. Demo follow-ups stay in the current browser. Scenarios reset on reload.

## Using your own data

The public site always uses the same example, so two people can reproduce the same analysis. To review private data, run the application locally with a deal CSV or the read-only HubSpot connector. Private imports support deal analysis and forecasting. Marketing economics and product signals require additional spend, lead and usage data.

The application leaves the CRM unchanged. Follow-ups are local to the reviewer and do not send messages or assign tasks to other users. See [local use](#local-use) for a sample import.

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
