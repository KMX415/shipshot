const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const { readArtwork, selectCopy, createServer } = require('../src/server')
const old = { headline: 'Agents send alerts', detail: 'The desktop shows a notification.' }
const next = {
  headline: 'No more dashboard checks',
  detail: 'Alerts appear when an agent needs a decision.',
}
assert.equal(
  selectCopy(
    [
      { headline: 'AGENTS NOW SEND ALERTS!', detail: 'New wording.' },
      { ...next, detail: 'I can get an alert.' },
      { ...next, detail: old.detail },
      next,
    ],
    [old],
  ),
  next,
)
;(async () => {
  const browser = await chromium.launch()
  const server = createServer({ copy: 'openai', art: 'openai', openai: 'mock' })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const home = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'shipshot-test-'))
  const thread = require('node:crypto').randomUUID()
  const dir = path.join(home, 'generated_images', thread)
  fs.mkdirSync(dir, { recursive: true })
  const png = path.join(dir, 'exec-test.png')
  fs.copyFileSync('src/public/demo.png', png)
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1050 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e))
    await page.goto('http://127.0.0.1:' + server.address().port)
    await page.evaluate(() => document.fonts.ready)
    let artCalls = 0,
      body
    await page.route('**/art', (route) => {
      artCalls++
      body = route.request().postDataJSON()
      return route.fulfill({ json: readArtwork(home, thread) })
    })
    let copyCalls = 0
    await page.route('**/copy', (route) => {
      copyCalls++

      return route.fulfill({
        json: {
          project: copyCalls === 2 ? '' : 'Orbit CI',
          source: 'Sprint 7 build fails',
          options: [old, next, { headline: 'An alert arrives', detail: 'The agent waits.' }],
        },
      })
    })
    async function checkAutoDraft(count) {
      await page.waitForFunction(
        () =>
          document.querySelectorAll('#choices button').length === 3 &&
          !document.querySelector('#generate').disabled,
        null,
        { timeout: 10000 },
      )
      assert.equal(copyCalls, count)
      assert.equal(artCalls, 0)
      assert.match(await page.inputValue('#source'), /build fails/)
    }
    let choosers = 0
    page.on('filechooser', () => choosers++)
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        configurable: true,
        value: {
          read: async () => [
            new ClipboardItem({ 'image/png': await (await fetch('/demo.png')).blob() }),
          ],
        },
      })
    })
    await page.click('#thumb')
    await page.waitForFunction(() => document.querySelector('#thumb').src.startsWith('data:'))
    await checkAutoDraft(1)
    assert.equal(await page.inputValue('#project'), 'Orbit CI')
    assert.equal(choosers, 0)
    await page.evaluate(
      () =>
        (navigator.clipboard.read = async () => {
          throw Error('Denied')
        }),
    )
    await page.click('#paste')
    await page.waitForFunction(() =>
      document.querySelector('#toast').textContent.includes('Ctrl+V'),
    )
    assert.equal(choosers, 0)
    assert(await page.isVisible('#thumb'))
    assert.equal(copyCalls, 1)
    await page.click('#fresh')
    await page.evaluate(async () => {
      const data = new DataTransfer()
      data.items.add(
        new File([await (await fetch('/demo.png')).blob()], 'shot.png', { type: 'image/png' }),
      )
      document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data }))
    })
    await page.waitForSelector('#thumb:visible')
    await checkAutoDraft(2)
    assert.equal(await page.inputValue('#project'), '')
    await page.click('#fresh')
    const chooser = page.waitForEvent('filechooser')
    await page.click('#upload')
    await (await chooser).setFiles('src/public/demo.png')
    assert.equal(choosers, 1)
    await page.waitForSelector('#thumb:visible')
    assert.equal(copyCalls, 2)
    await page.fill('#project', 'Manual name')
    await page.click('#generate')
    await page.waitForFunction(() => !document.querySelector('#generate').disabled, null, {
      timeout: 140000,
    })
    assert.match(await page.inputValue('#source'), /build fails/)
    assert.equal(await page.inputValue('#project'), 'Manual name')
    assert.equal(await page.inputValue('#milestone'), 'Sprint 7')
    assert(await page.inputValue('#headline'))
    assert.equal(artCalls, 0)
    const seen = new Set()
    const buttons = page.locator('#choices button')
    for (let batch = 0; batch < 1; batch++) {
      if (batch) {
        await page.click('#generate')
        await page.waitForFunction(() => !document.querySelector('#generate').disabled, null, {
          timeout: 260000,
        })
      }
      assert.equal(await buttons.count(), 3)
      for (let i = 0; i < 3; i++) {
        await buttons.nth(i).click()
        const h = await page.inputValue('#headline'),
          d = await page.inputValue('#detail')

        assert(!seen.has(h))
        seen.add(h)
        assert.doesNotMatch(h + ' ' + d, /\b(i|me|my|we|us|our)\b/i)
        assert.equal(artCalls, 0)
      }
    }
    await buttons.nth(1).click()

    await page.fill('#headline', 'Edited headline')
    await page.fill('#detail', 'My own edited detail')
    await buttons.first().click()
    assert.notEqual(await page.inputValue('#headline'), 'Edited headline')
    await buttons.nth(1).click()
    assert.equal(await page.inputValue('#detail'), 'My own edited detail')
    assert.equal(artCalls, 0)
    await page.fill('#direction', 'Retro terminal')
    await page.click('#redraw')
    await page.waitForFunction(() => !!scene?.bitmap)
    assert.equal(body.headline, 'Edited headline')
    assert.equal(body.detail, 'My own edited detail')
    assert(!('options' in body || 'previous' in body))
    assert.equal(body.direction, 'Retro terminal')
    assert(!('source' in body || 'image' in body))
    await page.fill('#detail', 'Edited after artwork')
    await page.click('[title=Aurora]')
    await page.click('[title=Pixel]')
    await page.click('[title=ASCII]')
    await page.click('[title=Original]')
    const download = page.waitForEvent('download')
    await page.click('#save')
    assert.equal(await (await download).failure(), null)
    await page.evaluate(() => {
      Object.defineProperty(navigator, 'clipboard', {
        value: {
          write: async (items) => {
            window.pngType = (await items[0].getType('image/png')).type
          },
        },
      })
    })
    await page.click('#copy')
    await page.waitForFunction(() => window.pngType === 'image/png')
    await page.setViewportSize({ width: 390, height: 844 })
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= 390))
    assert.deepEqual(errors, [])
    assert.equal(artCalls, 1)
    await page.unroute('**/art')
    await page.route('**/art', (route) =>
      route.fulfill({
        json: {
          scene: {
            primary: '#ffaabb',
            secondary: '#aaaaff',
            objects: [
              { path: 'M50 50L300 400L500 50Z', fill: 'primary', stroke: 'none', width: 0 },
            ],
          },
        },
      }),
    )
    await page.click('#redraw')
    await page.waitForFunction(() => scene?.objects?.length === 1)
    assert.equal(await page.getAttribute('[title=ASCII]', 'aria-pressed'), 'true')
    assert.match(await page.innerText('#redraw'), /New artwork/)
    assert.deepEqual(errors, [])
    const original = await page.inputValue('#headline')
    await page.click('#provider')
    assert.equal(await page.locator('#copyProvider option[value=astra]').count(), 0)
    await page.selectOption('#artProvider', 'astra')
    assert.match(await page.innerText('#providerNote'), /GPT-6.3-Astra/)
    await page.selectOption('#copyProvider', 'claude')
    for (const id of ['#openaiKey', '#claudeKey']) {
      const input = page.locator(id)
      await input.focus()
      assert.equal(await input.getAttribute('type'), 'text')
      assert.equal(await input.getAttribute('autocomplete'), 'off')
      await page.keyboard.insertText('dummy-key')
      assert.equal(
        await input.evaluate((el) =>
          getComputedStyle(el).getPropertyValue('-webkit-text-security'),
        ),
        'disc',
      )
      assert.equal(
        await input.evaluate((el) => el.dispatchEvent(new Event('copy', { cancelable: true }))),
        false,
      )
      await input.fill('')
    }
    await page.keyboard.insertText('sk-ant-ui-dummy')
    const checks = []
    await page.route('**/connection', (route) => {
      const request = route.request().postDataJSON()
      checks.push(request)
      return route.fulfill({ json: { ok: true, checks: [{ ok: true, model: 'mock-model' }] } })
    })
    await page.click('#claudeTest')
    await page.waitForSelector('#claudeStatus[data-state=success]')
    assert.equal(checks[0].key, 'sk-ant-ui-dummy')
    await page.fill('#claudeKey', 'sk-ant-ui-new')
    assert.equal(await page.textContent('#claudeStatus'), '')
    await page.click('#openaiTest')
    await page.waitForSelector('#openaiStatus[data-state=success]')
    assert.equal(checks[1].key, '')
    assert.equal(checks[1].provider, 'openai')
    assert.equal(artCalls, 1)
    assert.equal(await page.innerText('#provider'), 'Settings · OpenAI')
    await page.click('#apply')
    await page.waitForSelector('#setup', { state: 'hidden' })
    assert.match(await page.innerText('#provider'), /Claude \/ Astra/)
    assert.equal(await page.inputValue('#headline'), original)
    await page.click('#provider')
    await page.waitForSelector('#setup')
    assert.equal(await page.inputValue('#artProvider'), 'astra')
    assert.equal(await page.inputValue('#claudeKey'), '')
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= 390), true)
    page.once('dialog', (d) => d.accept())
    await page.click('#restore')
    await page.waitForSelector('#setup', { state: 'hidden' })
    assert.match(await page.innerText('#provider'), /Settings · OpenAI/)
    console.log('Browser workflow and provider switching passed')
  } finally {
    server.close()
    await browser.close()
    fs.unlinkSync(png)
    fs.rmdirSync(dir)
    fs.rmdirSync(path.dirname(dir))
    fs.rmdirSync(home)
  }
})()
