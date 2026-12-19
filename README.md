# Shipshot

**Turn a development screenshot into a card your friends can understand.** Paste a sprint update, pick one of three headlines and summaries, and edit it before requesting artwork. Copy a 1600 × 900 PNG straight into Discord.

![A fictional build failure update with several artwork and copy choices](docs/preview.gif)

[View the editor](docs/studio.png) · [Full-size example](docs/shipshot.png) · [Privacy](SECURITY.md) · [Contributing](CONTRIBUTING.md)

## Quick start

From the project folder, choose one way to start the local app. Neither requires editing a configuration file.

**Docker Compose 2.24 or newer** is the simplest API-only install.

```sh
docker compose up --build
```

**Node.js 22.14 or newer** supports API keys and the signed-in Codex CLI.

```sh
npm ci --omit=dev
npm start
```

Open [localhost:4178](http://127.0.0.1:4178/). Without credentials Shipshot starts in preview mode. Try editing the fictional build notification card, switching rendering modes and exporting a PNG for free.

## Connect a provider

1. Open **Settings** in the header. Enter an [OpenAI API key](https://platform.openai.com/api-keys), a [Claude API key](https://console.anthropic.com/) or both.
2. Select **Card copy** and **Artwork** independently. For example, choose Claude for the drafts and OpenAI for illustrations.
3. Click **Test connection** beside either key. A blank field checks the key already configured for that provider. Shipshot looks up model metadata without saving changes, sending screenshots, or generating content. OpenAI checks both configured models. A restricted key might lack model-read permission. A successful check does not guarantee billing or quota.
4. Click **Apply settings**. Changes take effect immediately for this server. Applying settings does not make a paid request or verify the key. Other tabs should refresh their settings before generating.

![Provider settings with empty key fields](docs/settings.png)

| Provider | Drafts | Artwork |
| --- | --- | --- |
| OpenAI | GPT-4.1 mini reads images or text | GPT Image 2 via the Images API |
| Claude | Claude Sonnet 4.6 reads images or text | Claude designs a custom vector scene drawn locally on Canvas |
| Codex (Node only) | Text or Windows OCR | Codex's built-in image generation tool |
| Preview | Included example | Included example |

**Storage** — By default, entered keys stay in server memory until shutdown, including across page reloads. **Remember on this machine** saves entered keys and provider selections unencrypted under the user's home folder in `.shipshot/settings.json` or in the Compose settings volume. Only use this on a trusted machine. **Reset to startup** removes UI-saved settings and restores the launch configuration. It does not edit environment files or sign out of Codex. See [Security and privacy](SECURITY.md).

### Optional environment configuration

To preconfigure a server, copy `.env.example` to `.env` and edit the copy. Use `OPENAI_API_KEY` or `ANTHROPIC_API_KEY`. Auto mode chooses OpenAI when both are present. To mix providers at launch, set `SHIPSHOT_PROVIDER=claude` and `SHIPSHOT_ART_PROVIDER=openai`. Environment variables take precedence over the file. Remembered UI selections take precedence over startup settings.

Run `npm run check` from Node to check the environment configuration only. It checks model metadata access or CLI sign-in without requesting generated content. Restricted keys can lack model-read access. This check does not verify quota or successful generation. API usage is billed by each provider separately from chat subscriptions. Custom copy models need image input and structured output support.


## Make a card

1. Choose **New shot**. Shipshot fills in the project only when the source names it. Edit or clear the field before generating artwork. Paste a screenshot to draft automatically. For plain text, a dropped file or Browse files, click **Draft 3 options**.
2. Compare all three drafts. Switch between them without losing edits. **Get 3 new options** replaces the current set. The milestone field recognizes sprint numbers.
3. Review the selected copy, add optional art direction and click **Generate artwork**. Only your reviewed fields go into the art request. Copywriting can make up to two text-model requests to find three distinct options.
4. Adjust the palette, switch between Original, Pixel and ASCII, edit text or export locally. **New artwork** requests another scene. The arrow restores previous art in the current tab. Reloading resets the editor.

**Pasting immediately sends the screenshot to the configured API provider.** Crop secrets first. The Windows Codex path sends locally extracted text. Read [Security and privacy](SECURITY.md) before sharing code or private conversations.

## Docker

The optional .env file must use API or preview providers for this deployment. Run `docker compose down` to stop. The supplied Compose configuration publishes only on loopback. Keep the app private. The image contains neither a Codex installation nor Windows OCR.

## Codex setup

Install the Codex CLI, sign in with `codex login`, and select Codex in Settings. Use a CLI version with JSON events, structured output and image generation support. Screenshot extraction needs Windows PowerShell 5.1 and Windows OCR language support. Paste text on other systems. On Windows, Shipshot.cmd launches the app on the default port after dependency installation. If you change the port, use npm start instead.

## Development

Run `npm ci`, `npx playwright install chromium --only-shell`, then `npm test`. Tests use simulated provider responses and clipboard writes. No real keys are needed. See [Contributing](CONTRIBUTING.md) and the [release checks](docs/release-checks.md).

## License

[MIT](LICENSE). Geist is provided under the [SIL Open Font License](docs/Geist-LICENSE.txt). External providers have their own terms.
