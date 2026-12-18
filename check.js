const fs = require('node:fs')
const { spawnSync } = require('node:child_process')
const { configure } = require('./providers')
if (fs.existsSync('.env')) process.loadEnvFile('.env')
const cfg = configure(process.env)
async function check() {
  console.log('Copy: %s | Artwork: %s', cfg.copy, cfg.art)
  for (const name of new Set([cfg.copy, cfg.art])) {
    if (name === 'demo') {
      console.log('Preview only. See .env.example to configure generation.')
      continue
    }
    if (name === 'codex') {
      const env = { ...process.env }
      delete env.OPENAI_API_KEY
      delete env.ANTHROPIC_API_KEY
      const result = spawnSync('codex', ['login', 'status'], {
        windowsHide: true,
        stdio: 'ignore',
        timeout: 20000,
        env,
      })
      if (result.status !== 0) throw Error('Install the Codex CLI and sign in with codex login.')
      console.log('Codex CLI sign-in detected.')
      continue
    }
    const claude = name === 'claude'
    const base = claude
      ? 'https://api.anthropic.com/v1/models/'
      : 'https://api.openai.com/v1/models/'
    const headers = claude
      ? { 'x-api-key': cfg.claude, 'anthropic-version': '2023-06-01' }
      : { authorization: 'Bearer ' + cfg.openai }
    const models = claude
      ? [cfg.claudeModel]
      : [cfg.copy === name && cfg.textModel, cfg.art === name && cfg.imageModel].filter(Boolean)
    for (const model of models) {
      const r = await fetch(base + encodeURIComponent(model), {
        headers,
        redirect: 'error',
        signal: AbortSignal.timeout(15000),
      })
      if (!r.ok)
        throw Error(
          name +
            ' model lookup returned HTTP ' +
            r.status +
            '. Check key, model, and model-read permissions.',
        )
      console.log(name + ' model metadata accessible: ' + model)
    }
  }
}
check().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
