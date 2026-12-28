# Measuring Aegis Cloud

This fictional security software company sells annual subscriptions after a free trial or ongoing free use. The frozen snapshot is November 18, 2026, day 49 of Q4. All money is whole US dollars unless a ratio produces fractional dollars.

## How to reproduce a result

Run `python -m engine.build` from the repository root. The public artifact is `public/data.json`. Use `python -m unittest discover -s tests` for reconciliation tests. Python uses its built-in SQLite driver. No warehouse, network access or credentials are needed.

* `engine/synthetic.py` seeds an isolated random generator with 7401. It specifies channel cohorts, seasonality fixtures, opportunity sizes by segment, dated buying steps and workspace usage. Names are fictional. Prior Q3 results are settled from that quarter's own snapshot. Earlier quarterly totals are illustrative fixtures.
* `engine/model.sql` enforces one row per opportunity, classifies risks, aggregates pipeline and campaign results, and computes adoption signals. Joining at channel grain avoids multiplying spend by the number of deals.
* `engine/build.py` selects the calendar quarter by close date and uses parameterized inserts into an in-memory database. Invalid dates, future outcomes, overdue open deals and duplicate in-scope IDs fail validation. Resolve stale dates in the source before importing. The build computes cumulative weekly paths with extra points at the cutoff and quarter end.

## Forecast contract

Bookings are **new annual recurring contract value signed this quarter**. They exclude renewals, cash collections, recognized revenue, churn and unsigned expansion. Open pipeline is unweighted. Win rate uses counts of won deals divided by all decided deals, returning null if none have closed.

A won deal contributes its full value and a lost deal contributes zero. The open component adds each amount multiplied by its probability of winning this quarter, rounded to dollars per deal in SQLite. For example, a $100,000 proposal idle for 24 days without a next step contributes $100,000 x 0.55 x 0.5 x 0.8 = $22,000.

| Demo assumption | Probability or multiplier |
| --- | ---: |
| Discovery | 15% |
| Evaluation | 35% |
| Proposal | 55% |
| Negotiation | 80% |
| At least 21 days since activity | x 0.5 |
| No recorded next step | x 0.8 |
| Discovery or evaluation due within 10 days | x 0.6 |

Multipliers stack and probabilities round to three decimals in the generator. For intervention lists, only the first matching risk in table order is displayed so dollar exposures can be added across buckets. Review stalled deals with the buyer, record a dated mutual action or check feasibility before accepting a near-term close. Checking off a task is not evidence of a win.

These are scenario assumptions. Imported probabilities pass through unchanged on open deals. Production operators should backtest frozen snapshots by stage, segment and days remaining, compare predicted with observed win frequencies, and measure quarter-end absolute error before using estimates for commitments.

### Uncertainty and time

The model assumes independent binary outcomes. Starting with probability mass 1 at zero, each open deal moves fraction p of every existing mass to the balance plus its value. The first balances crossing 10% and 90% cumulative probability become the lower and upper bounds after adding bookings. Discrete distributions can contain more than 80% between these points.

The demo uses exact $1,000 increments. For larger external books, at most 5,001 balances are tracked by rounding amounts down to a common unit and adding all dropped remainders to the upper bound. That conservative approximation can widen the range. Shared procurement freezes and other correlated outcomes can invalidate the independent model.

Observed bookings stop at the cutoff. Forward points include only open opportunities scheduled by that date, all assumed to resolve on their listed date. No future pipeline creation is assumed. Bounds are marginal at each date. The straight target line represents pacing from zero on day one to the full target at quarter end. Prior comparisons align Q3 by elapsed day, including the same-day pipeline snapshot. External imports have no inferred history.

## Marketing efficiency

Each opportunity has one originating channel. Each demo win represents one new customer. Lead counts and costs belong to the source cohorts supplying this quarter's book, including acquisition before the quarter began. Qualified leads are a subset of leads. Opportunities include open and decided deals.

* Channel CAC divides allocated acquisition spend by customers won so far. A zero denominator means unavailable.
* Bookings ROI divides signed annual contract value less spend by spend. A value of 0.25 means 25%.
* Paid search buys many leads but converts few into large contracts. Review query intent and qualification, then run a controlled budget test before shifting spend.

These are interim cohort measures. Unresolved pipeline can materially change rankings. Spend excludes unallocated overhead and the return ignores margins, retention and cash timing. Source credit does not establish causal lift.

## Product adoption

Product accounts are separate from the opportunity book. Growth compares active users in the latest 30 days with the preceding 30 days. At least 90% seat utilization takes priority over at least 50% growth, followed by at least 50 security alerts in 30 days. Other accounts remain under observation.

Potential assumes every active user upgrades at an incremental $240 per year on Free or $120 on Pro. Confirm deployment scope and budget before creating an opportunity. Alert volume may also indicate a customer support issue. Potential is excluded from pipeline and forecast.
