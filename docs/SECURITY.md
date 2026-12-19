# Security and privacy

Shipshot is a single-user localhost app. Any process on the machine that can issue HTTP requests can potentially use the configured credentials to run paid jobs. Origin and host checks help prevent cross-site browser requests. They do not authenticate a local client. Do not expose the port to a network, tunnel it or use a shared workstation with untrusted accounts. Use the supplied loopback port mapping for Docker.

Keys typed into Settings go to the local server over loopback. The server returns only configuration status and never sends stored keys back to the browser. The app does not write keys to browser storage. Session keys last until server shutdown. Remembered keys are stored unencrypted in ~/.shipshot/settings.json or the Docker settings volume. A remembered key can be read by anyone with access to that file or volume. Reset to startup removes UI-saved settings. The operating system, Docker and backups may retain copies.

You can also supply keys in the server environment or a private .env file. Never put them in src/public/, source code, screenshots or issues. Use a dedicated key and provider spending alerts. Rotate any exposed credential immediately. Docker operators can inspect container environments.

## What leaves the computer

- **Test connection** sends only the selected credential to its provider for model metadata lookups. It never forwards a screenshot or card copy, saves the typed key, or returns upstream error bodies.

- Pasting an image immediately requests drafts. In API modes the selected copy provider receives the screenshot as PNG and recent wording for that source. A file upload waits for the draft button. Crop credentials, personal data and confidential code **before** pasting. Plain text works too.
- Windows Codex mode sends locally recognized text instead of image pixels. It runs a read-only ephemeral CLI session with shell tools disabled. The CLI can create its own logs and generated image files under its home directory.
- Drafts are checked for repetition and first-person language. The app can make one additional text request with extracted text if three distinct options were not returned.
- Only the artwork button sends the selected project, milestone, headline, detail and art direction to the configured art provider. The application never automatically retries artwork. Check provider usage after a timeout.
- Local editing and PNG export use the browser. Shipshot has no analytics, remote font requests or server-side history database. Provider retention and billing policies apply. OpenAI Responses requests set store to false.
- Never treat generated copy as verified. Check it for accuracy and sensitive details before posting. Generated scenes are painted from constrained path data or decoded images. Generated code is never run.

## Reporting issues

Report vulnerabilities privately to the repository owner through GitHub private vulnerability reporting if enabled. Otherwise request a private contact method without including sensitive details in a public issue. Include a minimal reproduction using synthetic data.
