# Product and infrastructure decisions

A recurring decision shaped the workspace. Which commitments should change before the next revenue meeting, and how much of the forecast depends on them? Smaller teams can test the answer without migrating CRM records. That market hypothesis still needs interviews.

| Public evidence | Product implication |
| --- | --- |
| [Clari's forecasting guide](https://pages.clari.com/rs/866-BBG-005/images/Clari-The-B2B-Guide-to-Forecasting.pdf) describes recurring review of stage and deal evidence. | Show named deals behind a quarter projection. |
| [Gong's likelihood explainer](https://help.gong.io/docs/explainer-about-deal-likelihood-scores) distinguishes relative ranking and supporting signals. | Show model inputs and quantify exposure in dollars. |
| [Dreamdata's attribution guide](https://dreamdata.io/library/abm-attribution-how-to-measure-account-based-marketing-roi) discusses tying account activity to outcomes. | Separate attributed return from lift. |
| [Common Room's usage signals](https://www.commonroom.io/resources/signals/surge-in-product-usage/) suggest adoption as a reason for outreach. | Keep unqualified upgrades out of forecast. |
| [Twenty](https://github.com/twentyhq/twenty) supports configurable CRM objects and workflows. | Let the CRM retain ownership of records. |

The differentiator is the combination of runnable data, transparent calculations, private input and a short review workflow. Vendor materials establish advertised capabilities. They cannot establish unmet demand or forecast superiority.

## Useful in Practice

[Stephen Stilwell's publication](https://stephenstilwell.com/) and [demo guidance](https://stephenstilwell.com/resources/saas-product-demo-examples/) motivate a working example with explicit data boundaries. [GTM RevOps Lab](https://github.com/stephenstilwell/gtm-revops-lab) uses Python and SQLite to teach quarter close. [Product Signals](https://github.com/stephenstilwell/gtm-product-signals) prioritizes scarce attention. [Account Replay](https://github.com/stephenstilwell/gtm-account-replay) explains changes to outreach. [Pipeline Audit](https://github.com/stephenstilwell/gtm-pipeline-audit) covers CSV inputs and enrichment costs. Here the visitor can join these questions in one meeting brief.

[Linear](https://linear.app/changelog/2026-03-12-ui-refresh) informed the restrained navigation. [Attio](https://attio.com/help/reference/managing-your-data/dashboard-and-reports/reports) informed the path from visual summaries to records.

## Infrastructure

[Vercel CDN](https://vercel.com/docs/cdn) serves a static build. The [CLI](https://vercel.com/docs/cli) or [Git integration](https://vercel.com/docs/git/vercel-for-github) can deploy the same source. Use built-in [Observability](https://vercel.com/docs/observability) for traffic and status codes and build logs for test failures. No telemetry SDK is required. The model needs no persistent remote database from [Marketplace](https://vercel.com/marketplace) and review notes are deterministic, so [AI Gateway](https://vercel.com/docs/ai-gateway) would introduce unnecessary usage and privacy decisions. Reassess [plan terms](https://vercel.com/docs/limits/fair-use-guidelines) before commercial deployment.

## Validation still needed

Ask five RevOps practitioners to explain the shortfall, select a deal to review and propose a follow-up. Aim for four out of five to complete all three independently in three minutes. Before operational forecasting, compare archived predictions against actuals and a simple baseline at equal horizons. Separate unexpected new deals from error in the starting cohort.
