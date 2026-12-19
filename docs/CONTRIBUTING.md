# Contributing

Use Node 22.14 or later. Install development dependencies with `npm ci` and the test browser with `npx playwright install chromium --only-shell`. Run `npm test` and `npm run format` before submitting a change. The suite starts its own loopback server on an ephemeral port. Tests simulate remote calls and clipboard writes and never need real credentials.

Keep pull requests focused. Include a short description and test evidence. For visual changes use only the fictional demo or synthetic content. Check mobile width, clipboard fallback, and 1600 × 900 export. Keep keys out of browser code and logs. Provider tests should cover transport errors and which fields cross the provider boundary. Preserve explicit artwork approval.

Use [SECURITY.md](SECURITY.md) for sensitive reports.
