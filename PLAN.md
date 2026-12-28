# Release criteria
- [x] Review portfolio overlap and select a decision workflow.
- [x] Reconcile won ARR, weighted open deals, historical comparisons and source economics with repeatable Python and SQL tests.
- [x] Trace forecast exposure to individual deals, model slippage, track actions and export review evidence.
- [x] Serve private CSV and HubSpot inputs locally without credentials in the demo.
- [x] Exercise desktop and mobile layouts in Chromium, inspect screenshots and address independent review.
- [x] Package MIT sources, CI, methodology and screenshots. Verify anonymous production.
- [x] Confirm the GitHub Actions release workflow passes and Vercel can build from the public repository.
- [x] Confirm Vercel has GitHub installation access.

## Deployment verification

For each release, match the latest production deployment's Git SHA to main. Require a successful build, an anonymous HTTP 200 from the production URL and a valid source archive. A manually requested build confirms repository access only. To test the push trigger, observe a fresh commit without requesting a deployment.
