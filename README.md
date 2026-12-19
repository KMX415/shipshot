# Shipshot

**Turn agent conversations, sprint summaries, and development screenshots into beautiful, shareable graphics that explain what you shipped and why it matters.**

Paste a sprint update, pick one of three headlines and summaries, and edit it before requesting artwork. Copy a 1600 × 900 PNG straight into Discord.

![Shipshot editor showing a build notification screenshot, three copy options and a live ASCII card preview](docs/studio.png)

[Privacy](docs/SECURITY.md) · [Contributing](docs/CONTRIBUTING.md)

## Quick start

Shipshot runs on your computer and opens in your browser. The ZIP contains the source code. There’s no standalone installer yet.

### Install with your coding agent

Paste this prompt into an agent that can run commands on your computer. For a manual install, skip to [Download Shipshot](#1-download-shipshot).

```text
Install and launch Shipshot locally from https://github.com/KMX415/shipshot.

1. Reuse an existing Shipshot checkout or extracted ZIP if available. Otherwise clone the repo into a new folder. Preserve local changes and existing settings. If access fails, tell me how to sign in to GitHub or provide the ZIP. Never ask me to paste a token into chat.
2. Read the README and check which prerequisites are available. Prefer Docker Compose 2.24+ if Docker is running. If I want the signed-in Codex CLI, use Node.js 22.14+ instead. If neither option is available, ask before installing system software.
3. From the folder containing compose.yaml and package.json, run either docker compose up --build -d or npm ci --omit=dev followed by npm start in a background terminal. Keep the app on localhost. If port 4178 is busy, check whether Shipshot is already running or use a free port via PORT. Don't stop unrelated services.
4. Verify the editor loads in a browser. Open it for me and report the local URL, install folder, and exact stop and restart commands. Leave it running.
5. I'll enter my own keys in Settings. Don't read or print credentials, change provider settings, or generate paid content.
```

### 1. Download Shipshot

**[Download the ZIP](https://github.com/KMX415/shipshot/archive/refs/heads/main.zip)** or choose **Code → Download ZIP** on GitHub. Extract the ZIP, then open the folder containing `compose.yaml` and `package.json` (usually `shipshot-main`). Open a terminal in that folder. On Windows, right-click an empty area in the folder and choose **Open in Terminal**.

If you already use Git, you can skip the ZIP and run these commands instead.

```sh
git clone https://github.com/KMX415/shipshot.git
cd shipshot
```

### 2. Start the app

Choose **one** of the following options. Both let you enter API keys in Settings.

**Docker · recommended for OpenAI and Claude API keys**

Install and start [Docker Desktop](https://docs.docker.com/get-started/get-docker/) or use an existing Docker installation with Compose 2.24 or newer. Run this command in the Shipshot folder.

```sh
docker compose up --build
```

**Node.js · choose this for Codex or to run without Docker**

Install [Node.js](https://nodejs.org/en/download) 22.14 or newer with npm. Run these commands in the Shipshot folder.

```sh
npm ci --omit=dev
npm start
```

### 3. Open Shipshot

Leave the terminal running and open **[Shipshot in your browser](http://127.0.0.1:4178/)**. Try the sample card for free or open **Settings** to connect a provider. No configuration file is required.

Press **Ctrl+C** in the terminal to stop the app. Next time, open a terminal in the same folder and run `docker compose up` or `npm start`, depending on the option you chose.

## Connect a provider

1. Open **Settings** in the header. Enter an [OpenAI API key](https://platform.openai.com/api-keys), a [Claude API key](https://console.anthropic.com/) or both.
2. Select **Card copy** and **Artwork** independently. For example, choose Claude for the drafts and OpenAI for illustrations.
3. Click **Test connection** beside either key. A blank field checks the key already configured for that provider. Shipshot looks up model metadata without saving changes, sending screenshots, or generating content. OpenAI checks both configured models. A restricted key might lack model-read permission. A successful check does not guarantee billing or quota.
4. Click **Apply settings**. Changes take effect immediately for this server. Applying settings does not make a paid request or verify the key. Other tabs should refresh their settings before generating.

| Provider | Drafts | Artwork |
| --- | --- | --- |
| OpenAI | GPT-4.1 mini reads images or text | GPT Image 2 via the Images API |
| Claude | Claude Sonnet 4.6 reads images or text | Claude designs a custom vector scene drawn locally on Canvas |
| Astra (Node only) | Artwork only | GPT-6.3-Astra designs a vector scene through the signed-in Codex CLI for local rendering |
| Codex (Node only) | Text or Windows OCR | Codex's built-in image generation tool |
| Preview | Included example | Included example |

**Storage** — By default, entered keys stay in server memory until shutdown, including across page reloads. **Remember on this machine** saves entered keys and provider selections unencrypted under the user's home folder in `.shipshot/settings.json` or in the Compose settings volume. Only use this on a trusted machine. **Reset to startup** removes UI-saved settings and restores the launch configuration. It does not edit environment files or sign out of Codex. See [Security and privacy](docs/SECURITY.md).

### Optional environment configuration

To preconfigure a server, copy `.env.example` to `.env` and edit the copy. Use `OPENAI_API_KEY` or `ANTHROPIC_API_KEY`. Auto mode chooses OpenAI when both are present. To mix providers at launch, set `SHIPSHOT_PROVIDER=claude` and `SHIPSHOT_ART_PROVIDER=openai`. Environment variables take precedence over the file. Remembered UI selections take precedence over startup settings.

Run `npm run check` from Node to check the environment configuration only. It checks model metadata access or CLI sign-in without requesting generated content. Restricted keys can lack model-read access. This check does not verify quota or successful generation. API usage is billed by each provider separately from chat subscriptions. Custom copy models need image input and structured output support.


## Make a card

1. Choose **New shot**. Shipshot fills in the project only when the source names it. Edit or clear the field before generating artwork. Paste a screenshot to draft automatically. For plain text, a dropped file or Browse files, click **Draft 3 options**.
2. Compare all three drafts. Switch between them without losing edits. **Get 3 new options** replaces the current set. The milestone field recognizes sprint numbers.
3. Review the selected copy, add optional art direction and click **Generate artwork**. Only your reviewed fields go into the art request. Copywriting can make up to two text-model requests to find three distinct options.
4. Adjust the palette, switch between Original, Pixel and ASCII, edit text or export locally. **New artwork** requests another scene. The arrow restores previous art in the current tab. Reloading resets the editor.

**Pasting immediately sends the screenshot to the configured API provider.** Crop secrets first. The Windows Codex path sends locally extracted text. Read [Security and privacy](docs/SECURITY.md) before sharing code or private conversations.

## Docker

The optional .env file must use API or preview providers for this deployment. Run `docker compose down` to stop. The supplied Compose configuration publishes only on loopback. Keep the app private. The image contains neither a Codex installation nor Windows OCR.

## Codex and Astra setup

Install the Codex CLI, sign in with `codex login`, and open **Settings → Artwork**. Choose **Astra (vector)** for vector scenes based on your edited copy or **Codex** for the built-in image generator. Both use your Codex sign-in. You can also set `SHIPSHOT_ART_PROVIDER=astra` at startup. Use a CLI version with JSON events, structured output and image generation support. Screenshot extraction needs Windows PowerShell 5.1 and Windows OCR language support. Paste text on other systems. On Windows, Shipshot.cmd launches the app on the default port after dependency installation. If you change the port, use npm start instead.

## Development

Run `npm ci`, `npx playwright install chromium --only-shell`, then `npm test`. Tests use simulated provider responses and clipboard writes. No real keys are needed. See [Contributing](docs/CONTRIBUTING.md) and the [release checks](docs/release-checks.md).

## License

[MIT](LICENSE). Geist is provided under the [SIL Open Font License](docs/Geist-LICENSE.txt). External providers have their own terms.
