const test = require('node:test')
const assert = require('node:assert/strict')
const { configure, providers, validateScene } = require('../src/providers')
const { createServer, verifiedProject } = require('../src/server')
const screenshot = require('node:fs').readFileSync('src/public/demo.png', 'base64')
const fixture = {
  project: 'Orbit CI',
  source: 'Project: Orbit CI. A test build completed after two minutes.',
  options: [
    { headline: 'Builds finish faster', detail: 'The build completed in two minutes.' },
    { headline: 'A shorter wait', detail: 'The test build now takes two minutes.' },
    { headline: 'Two minutes to build', detail: 'A timed run completed.' },
  ],
}
const scene = {
  primary: '#ffaabb',
  secondary: '#aaeeff',
  objects: [{ path: 'M20 20L90 90Z', stroke: 'primary', width: 3, fill: 'none' }],
}
test('auto selection and configuration are explicit', () => {
  assert.equal(configure({}).copy, 'demo')
  assert.equal(configure({ ANTHROPIC_API_KEY: 'placeholder' }).art, 'claude')
  assert.equal(configure({ OPENAI_API_KEY: 'a', ANTHROPIC_API_KEY: 'b' }).copy, 'openai')
  assert.equal(configure({ OPENAI_API_KEY: 'a', SHIPSHOT_PROVIDER: 'codex' }).art, 'codex')
  assert.throws(() => configure({ SHIPSHOT_ART_PROVIDER: 'openai' }))
  assert.throws(() => configure({ SHIPSHOT_PROVIDER: 'invalid' }))
  assert.throws(() =>
    validateScene({ ...scene, objects: [{ ...scene.objects[0], path: '<script>' }] }),
  )
})
async function serve(t, config, api) {
  const server = createServer(config, api)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const base = 'http://127.0.0.1:' + server.address().port
  return (url, data, origin = base) =>
    fetch(
      base + url,
      data
        ? {
            method: 'POST',
            headers: { origin, 'content-type': 'application/json' },
            body: JSON.stringify(data),
          }
        : {},
    )
}
for (const [copy, art] of [
  ['openai', 'openai'],
  ['claude', 'claude'],
  ['claude', 'openai'],
  ['openai', 'claude'],
]) {
  test(copy + ' copy and ' + art + ' artwork use isolated requests', async (t) => {
    const config = configure({
      SHIPSHOT_PROVIDER: copy,
      SHIPSHOT_ART_PROVIDER: art,
      OPENAI_API_KEY: 'openai-mock',
      ANTHROPIC_API_KEY: 'claude-mock',
    })
    const calls = []
    const api = providers(
      config,
      () => assert.fail('CLI should not run'),
      async (url, init) => {
        const body = JSON.parse(init.body)
        calls.push({ url, body, headers: init.headers })
        if (url.includes('anthropic.com')) {
          assert.equal(init.headers['x-api-key'], 'claude-mock')
          assert(!init.headers.authorization)
          assert.equal(body.output_config.format.type, 'json_schema')
          return Response.json({
            content: [{ type: 'text', text: JSON.stringify(calls.length === 1 ? fixture : scene) }],
          })
        }
        assert.equal(init.headers.authorization, 'Bearer openai-mock')
        assert(!init.headers['x-api-key'])
        if (url.endsWith('/responses')) {
          assert.equal(body.store, false)
          const [image, task] = body.input[0].content
          assert.equal(image.type, 'input_image')
          assert.equal(image.detail, 'high')
          assert.match(task.text, /Transcribe/)
          assert(!task.text.includes('"source":""'))
          assert.equal(body.text.format.strict, true)
          return Response.json({
            output: [
              {
                type: 'message',
                content: [{ type: 'output_text', text: JSON.stringify(fixture) }],
              },
            ],
          })
        }
        assert.equal(body.n, 1)
        return Response.json({ data: [{ b64_json: screenshot }] })
      },
    )
    const client = await serve(t, config, api)
    const status = await (await client('/config')).json()
    assert(!JSON.stringify(status).includes('-mock'))
    assert.equal(status.copy, copy)
    assert.equal(status.art, art)
    const draft = await (
      await client('/copy', { image: screenshot, project: 'Private test' })
    ).json()
    assert.deepEqual(draft, fixture)
    assert.equal(calls.length, 1)
    assert(JSON.stringify(calls[0].body).includes(screenshot))
    assert.equal(
      calls[0].url,
      copy === 'openai'
        ? 'https://api.openai.com/v1/responses'
        : 'https://api.anthropic.com/v1/messages',
    )
    const result = await (
      await client('/art', {
        headline: 'Edited headline',
        image: screenshot,
        source: 'FORBIDDEN',
        previous: [fixture],
      })
    ).json()
    assert.equal(calls.length, 2)
    const sent = JSON.stringify(calls[1].body)
    assert(sent.includes('Edited headline'))
    assert(
      !sent.includes('FORBIDDEN') && !sent.includes(screenshot) && !sent.includes(fixture.source),
    )
    if (art === 'claude') assert.deepEqual(result.scene, scene)
    else assert.equal(result.image, 'data:image/png;base64,' + screenshot)
  })
}
test('rejects foreign requests and hides upstream secrets', async (t) => {
  const config = configure({ OPENAI_API_KEY: 'secret-placeholder' })
  let count = 0
  const client = await serve(
    t,
    config,
    providers(config, null, async () => {
      count++
      return new Response('secret-placeholder', { status: 401 })
    }),
  )
  for (const file of ['/.env', '/src/server.js', '/private/example.js', '/private-screenshot.png'])
    assert.equal((await client(file)).status, 404)
  assert.equal((await client('/copy', {}, 'https://foreign.invalid')).status, 403)
  assert.equal((await client('/copy', { image: 'invalid' })).status, 400)
  assert.equal(count, 0)
  const response = await client('/art', { headline: 'Fresh build' })
  assert.equal(count, 1)
  assert.equal(response.status, 502)
  const body = await response.text()
  assert.match(body, /401/)
  assert(!body.includes('secret-placeholder'))
})
test('Codex retains separate CLI modes and plain text input', async (t) => {
  const config = configure({ SHIPSHOT_PROVIDER: 'codex' })
  const calls = []
  const api = providers(config, async (prompt, { image: art } = {}) => {
    calls.push({ prompt, art })
    return art ? { image: 'mock' } : fixture
  })
  const client = await serve(t, config, api)
  assert.deepEqual(await (await client('/copy', { source: fixture.source })).json(), fixture)
  await client('/art', { headline: 'Headline' })
  assert(!calls[0].art)
  assert(calls[1].art)
  assert.match(calls[1].prompt, /image_gen/)
})

test('Astra uses structured Codex output for artwork only on Node', async (t) => {
  const { settings } = require('../src/settings')
  const config = configure({ SHIPSHOT_ART_PROVIDER: 'astra' })
  assert.equal(config.copy, 'demo')
  assert.throws(() => configure({ SHIPSHOT_PROVIDER: 'astra' }))
  assert.throws(() => settings(config, null, true).current())
  assert.throws(() => settings(config).update({ copy: 'astra', art: 'demo' }))
  const api = providers(config, async (prompt, options) => {
    assert.equal(options.model, 'gpt-6.3-astra')
    assert(!options.image)
    assert.equal(options.schema.properties.objects.type, 'array')
    assert.match(prompt, /Edited headline/)
    return scene
  })
  const client = await serve(t, config, api)
  assert.deepEqual(await (await client('/art', { headline: 'Edited headline' })).json(), { scene })
  await assert.rejects(providers(config, async () => ({})).artwork('test', {}), /invalid drawing/)
})

test('project names require source evidence', () => {
  assert.equal(verifiedProject('Orbit CI', 'Project: Orbit CI.'), 'Orbit CI')
  assert.equal(verifiedProject('Orbit', 'Orbital dashboard'), '')
  assert.equal(verifiedProject('Orbit CI', 'Sprint 7 build alerts'), '')
  assert.equal(verifiedProject('Sprint 7', 'Sprint 7 build alerts'), '')
  assert.equal(verifiedProject('C++ Lab', 'Project: C++ Lab'), 'C++ Lab')
})

test('session keys, opt-in persistence, stale tabs, reset and safe metadata', async (t) => {
  const { settings } = require('../src/settings')
  const fs = require('node:fs')
  const dir = fs.mkdtempSync(require('node:path').join(require('node:os').tmpdir(), 'settings-'))
  const base = configure({ SHIPSHOT_PROVIDER: 'codex' })
  const server = createServer(base, undefined, dir)
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  const url = 'http://127.0.0.1:' + server.address().port
  const update = (data, origin = url) =>
    fetch(url + '/settings', {
      method: 'POST',
      headers: { 'content-type': 'application/json', origin },
      body: JSON.stringify(data),
    })
  const status = async () => (await fetch(url + '/config')).json()
  t.after(() => {
    server.close()
    fs.rmSync(require('node:path').join(dir, 'settings.json'), { force: true })
    fs.rmdirSync(dir)
  })
  const initial = await status()
  const input = {
    settingsVersion: initial.version,
    copy: 'claude',
    art: 'openai',
    openai: 'sk-mock-key',
    claude: 'sk-ant-mock-key',
  }
  assert.equal((await update(input, 'https://foreign.invalid')).status, 403)
  assert.equal((await update({ ...input, claude: '' })).status, 400)
  assert.equal((await status()).copy, 'codex')
  const saved = await (await update(input)).json()
  assert.equal(saved.copy, 'claude')
  assert.equal(saved.art, 'openai')
  assert(!JSON.stringify(saved).includes('mock-key'))
  assert(!JSON.stringify(await status()).includes('mock-key'))
  assert.equal((await update(input)).status, 409)
  assert.deepEqual(fs.readdirSync(dir), [])
  const persistent = await (
    await update({ settingsVersion: saved.version, copy: 'openai', art: 'claude', remember: true })
  ).json()
  assert.equal(persistent.remembered, true)
  assert.equal(settings(base, dir).current().openai, input.openai)
  assert.equal(settings(base, dir).current().claude, input.claude)
  const reset = await (await update({ settingsVersion: persistent.version, reset: true })).json()
  assert.equal(reset.copy, 'codex')
  assert.equal(reset.keys.openai, 'missing')
  assert.deepEqual(fs.readdirSync(dir), [])
})
test('connection checks use only provider metadata and never update settings', async (t) => {
  const requests = []
  const fake = async (url, init) => {
    requests.push({ url, ...init })
    if (url.endsWith('gpt-image-2')) return new Response('private error', { status: 403 })
    if (init.headers['x-api-key'] === 'sk-ant-invalid')
      return new Response('secret payload', { status: 401 })
    return Response.json(url.includes('anthropic.com') ? { type: 'model' } : { object: 'model' })
  }
  const server = createServer(
    configure({ SHIPSHOT_PROVIDER: 'codex', ANTHROPIC_API_KEY: 'sk-ant-stored' }),
    undefined,
    undefined,
    false,
    fake,
  )
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  t.after(() => server.close())
  const origin = 'http://127.0.0.1:' + server.address().port
  const status = async () => (await fetch(origin + '/config')).json()
  const before = await status()
  const check = async (provider, key, version = before.version) => {
    const response = await fetch(origin + '/connection', {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json' },
      body: JSON.stringify({ provider, key, settingsVersion: version }),
    })
    return response.json()
  }
  assert((await check('openai', '')).error)
  assert((await check('openai', 'sk-ant-example')).error)
  assert((await check('bad', 'something')).error)
  assert((await check('claude', '', 'expired')).error)
  assert.equal(requests.length, 0)
  const mixed = await check('openai', 'sk-unsaved')
  assert.deepEqual(
    mixed.checks.map((c) => c.ok),
    [true, false],
  )
  assert(!JSON.stringify(mixed).includes('private error'))
  assert.equal(requests[0].headers.authorization, 'Bearer sk-unsaved')
  assert.equal(requests[1].headers.authorization, 'Bearer sk-unsaved')
  assert.equal(requests[0].url, 'https://api.openai.com/v1/models/gpt-4.1-mini')
  const rejected = await check('claude', 'sk-ant-invalid')
  assert.match(rejected.checks[0].error, /rejected/)
  assert(!JSON.stringify(rejected).includes('secret payload'))
  assert((await check('claude', '')).ok)
  assert.equal(requests[3].headers['x-api-key'], 'sk-ant-stored')
  assert.equal(requests[3].url, 'https://api.anthropic.com/v1/models/claude-sonnet-4-6')
  assert.equal(requests.length, 4)
  assert(requests.every((r) => r.method === 'GET' && !r.body && r.redirect === 'error'))
  assert.deepEqual(await status(), before)
})
