# Release checks

Run these checks from a clean checkout. Use synthetic input and dedicated test credentials only.

- Install with npm ci and install Chromium with npx playwright install chromium --only-shell. Run npm test and npm audit. Review CI results on Windows, macOS, and Linux when available.
- Start with no credentials. Confirm the Preview badge, three editable sample options and local PNG export. Check the header instructions, clipboard fallback, mobile width and download.
- For each API provider separately, configure its key, run npm run check, and restart the server. Paste public/demo.png, verify three different options, edit the second and switch back to it. Verify the provider received no artwork requests. Repeat with plain text.
- When authorized to spend image or model credits, generate one artwork per provider and check its rendering and export. Verify Claude with OpenAI art as a separate configuration. Inspect the provider usage dashboard after failures before retrying.
- With Codex selected, test Windows OCR and text drafting. If the account supports it, check a real illustration and confirm its file belongs to that CLI session.
- Run docker compose config --quiet and docker compose up --build with a fresh preview configuration. Check the loopback binding and the /config response. Stop with docker compose down.
- Before publishing, inspect the tracked files, commit metadata, history and the exact release archive. Scan for tokens, private screenshots, machine paths and generated logs. Keep .env and private/ out of source control and Docker build contexts.

## Local handoff

Run `npm run release:local` from a clean Git checkout after reviewing changes. It packages the committed tree as `Shipshot-source.zip` with a SHA-256 sidecar. The command checks for sensitive paths and empty example keys. It does not scan for all secrets, publish the archive, create a tag or contact a Git remote.

Check the digest with `Get-FileHash Shipshot-source.zip` in PowerShell or `sha256sum -c Shipshot-source.zip.sha256` on Linux. Extract to a new directory and run the quick start there. Keep the release free of personal .env files and test artifacts.

For a container test, use an isolated copy with a blank .env.example copied to .env. Set PORT=4283 for Compose and run `docker compose up --build -d`. From a checkout with test dependencies installed set SHIPSHOT_TEST_PORT=4283 and run `node preview.test.js`. The test refuses to proceed if either provider isn't in preview mode. Finish with `docker compose down`.
