const fs = require('node:fs')
const { spawnSync } = require('node:child_process')
const { configure, testConnection } = require('../src/providers')
if (fs.existsSync('.env')) process.loadEnvFile('.env')
const cfg = configure(process.env)
async function check() {
  console.log('Copy: %s | Artwork: %s', cfg.copy, cfg.art)
  for (const name of new Set([cfg.copy, cfg.art === 'astra' ? 'codex' : cfg.art])) {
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
    const result = await testConnection(cfg, name, '', fetch, true)
    for (const check of result.checks)
      console.log(check.model, check.ok ? 'Model metadata accessible' : check.error)
    if (!result.ok) process.exitCode = 1
  }
}
check().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
