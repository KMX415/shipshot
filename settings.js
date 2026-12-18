const fs = require('node:fs')
const path = require('node:path')
const os = require('node:os')
const { randomUUID } = require('node:crypto')
const { ProviderError } = require('./providers')

function storageDirectory() {
  return process.env.SHIPSHOT_CONTAINER === '1' ? '/app/data' : path.join(os.homedir(), '.shipshot')
}
function settings(base, dir, container = false) {
  const file = dir && path.join(dir, 'settings.json')
  const names = container ? ['openai', 'claude', 'demo'] : ['openai', 'claude', 'codex', 'demo']
  let overrides = {}
  let remembered = false
  let version = randomUUID()
  function resolve(prefs) {
    const config = { ...base, ...prefs }
    for (const name of [config.copy, config.art]) {
      if (!names.includes(name)) throw new ProviderError('Choose a supported provider.')
      if (name === 'openai' && !config.openai) throw new ProviderError('Enter an OpenAI API key.')
      if (name === 'claude' && !config.claude) throw new ProviderError('Enter a Claude API key.')
    }
    return config
  }
  function parse(data, previous) {
    const prefs = { copy: data.copy, art: data.art }
    for (const key of ['openai', 'claude']) {
      const value = typeof data[key] === 'string' ? data[key].trim() : ''
      if (value) {
        if (value.length > 2048 || !/^[!-~]+$/.test(value))
          throw new ProviderError('Check the key for spaces or invalid characters.')
        if (
          (key === 'openai' && value.startsWith('sk-ant-')) ||
          (key === 'claude' && !value.startsWith('sk-ant-'))
        )
          throw new ProviderError('Check that the Claude key is in the Claude field.')
        prefs[key] = value
      } else if (previous[key] && !data['remove_' + key]) prefs[key] = previous[key]
    }
    resolve(prefs)
    return prefs
  }
  if (file && fs.existsSync(file)) {
    overrides = parse(JSON.parse(fs.readFileSync(file, 'utf8')), {})
    remembered = true
  }
  function status() {
    const config = resolve(overrides)
    return {
      version,
      copy: config.copy,
      art: config.art,
      container,
      remembered,
      localOCR: config.copy === 'codex' && process.platform === 'win32',
      keys: Object.fromEntries(
        ['openai', 'claude'].map((name) => [
          name,
          overrides[name] ? 'configured' : base[name] ? 'environment' : 'missing',
        ]),
      ),
    }
  }
  function update(data) {
    const next = data.reset ? {} : parse(data, overrides)
    const persist = !data.reset && data.remember === true
    try {
      if (persist) {
        if (!file) throw Error()
        fs.mkdirSync(dir, { recursive: true, mode: 0o700 })
        const tmp = file + '.' + randomUUID()
        try {
          fs.writeFileSync(tmp, JSON.stringify(next), { flag: 'wx', mode: 0o600 })
          fs.renameSync(tmp, file)
        } finally {
          fs.rmSync(tmp, { force: true })
        }
      } else if (remembered) fs.rmSync(file, { force: true })
    } catch {
      throw new ProviderError('Could not update local storage. Check folder permissions.')
    }
    overrides = next
    remembered = persist
    version = randomUUID()
    return status()
  }
  return { status, update, current: () => resolve(overrides) }
}
module.exports = { settings, storageDirectory }
