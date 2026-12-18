# Shipshot

**Turn a development screenshot into a card your friends can understand.** Paste a sprint update, pick one of three headlines and summaries, and edit it before requesting artwork. Copy a 1600 × 900 PNG straight into Discord.

![A fictional build failure update with several artwork and copy choices](docs/preview.gif)

[View the editor](docs/studio.png) · [Full-size example](docs/shipshot.png) · [Privacy](SECURITY.md) · [Contributing](CONTRIBUTING.md)

## Quick start

Use Node.js 22.14 or newer and npm on Windows, macOS or Linux. From the downloaded project folder run

```sh
npm ci --omit=dev
npm start
```

Open [localhost:4178](http://127.0.0.1:4178/). With no credentials Shipshot starts in preview mode. Try the included fictional build notification card, switch copy options, change the rendering and export a PNG. No API calls are needed for the example.

## Connect one provider

Stop the server. Copy `.env.example` to `.env` in the project folder. Use `Copy-Item .env.example .env` in PowerShell or `cp .env.example .env` on macOS and Linux. Edit the copy in a text editor. **Keep this file private.** Set just one key and leave the provider on `auto`.

| Setup | What to set in .env | Drafts | Artwork |
| --- | --- | --- | --- |
| [OpenAI API key](https://platform.openai.com/api-keys) | `OPENAI_API_KEY` | GPT-4.1 mini reads images or text | GPT Image 2 via the Images API |
| [Claude API key](https://console.anthropic.com/) | `ANTHROPIC_API_KEY` | Claude Sonnet 4.6 reads images or text | Claude designs a custom vector scene drawn locally on Canvas |
| Signed-in Codex CLI | `SHIPSHOT_PROVIDER=codex` | Text or Windows OCR | Codex's built-in image generation tool |
| Offline preview | `SHIPSHOT_PROVIDER=demo` | Included example | Included example |

Run `npm run check` to check model metadata access or CLI sign-in without requesting generated content. A restricted key can lack model-read permission. This check does not verify quota or successful generation. Run `npm start` and refresh the page. The header shows the active providers. Restart after editing the configuration. Existing environment variables take precedence over the file.

If both keys are present, auto selects OpenAI. For Claude drafts and OpenAI image generation set both keys and these two lines in the same file

```dotenv
SHIPSHOT_PROVIDER=claude
SHIPSHOT_ART_PROVIDER=openai
```

Each step can use `openai`, `claude` or `codex`. An empty art override uses the copy provider. Requests never switch providers on failure. Override models and image quality in [.env.example](.env.example) through your own .env copy. Custom copy models must accept images and structured output. The Claude drawing mode uses the Messages API and renders validated path data. It does not require a second key. OpenAI image requests require access to the selected image model. API usage is billed by the provider separately from chat subscriptions.

## Make a card

1. Choose **New shot**. Shipshot fills in the project only when the source names it. Edit or clear the field before generating artwork. Paste a screenshot to draft automatically. For plain text, a dropped file or Browse files, click **Draft 3 options**.
2. Compare all three drafts. Switch between them without losing edits. **Get 3 new options** replaces the current set. The milestone field recognizes sprint numbers.
3. Review the selected copy, add optional art direction and click **Generate artwork**. Only your reviewed fields go into the art request. Copywriting can make up to two text-model requests to find three distinct options.
4. Adjust the palette, switch between Original, Pixel and ASCII, edit text or export locally. **New artwork** requests another scene. The arrow restores previous art in the current tab. Reloading resets the editor.

**Pasting immediately sends the screenshot to the configured API provider.** Crop secrets first. The Windows Codex path sends locally extracted text. Read [Security and privacy](SECURITY.md) before sharing code or private conversations.

## Docker

For API providers, create .env as above, then run `docker compose up --build`. Visit the same localhost URL. Run `docker compose down` to stop. The supplied Compose configuration publishes only on loopback. Keep the app private. The image contains neither a Codex installation nor Windows OCR.

## Codex setup

Install the Codex CLI, sign in with `codex login`, and set `SHIPSHOT_PROVIDER=codex`. Use a CLI version with JSON events, structured output and image generation support. Screenshot extraction needs Windows PowerShell 5.1 and Windows OCR language support. Paste text on other systems. On Windows, Shipshot.cmd launches the app on the default port after dependency installation. If you change the port, use npm start instead.

## Development

Run `npm ci`, `npx playwright install chromium --only-shell`, then `npm test`. Tests use simulated provider responses and clipboard writes. No real keys are needed. See [Contributing](CONTRIBUTING.md) and the [release checks](docs/release-checks.md).

## License

[MIT](LICENSE). Geist is provided under the [SIL Open Font License](docs/Geist-LICENSE.txt). External providers have their own terms.
