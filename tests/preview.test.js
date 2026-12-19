const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const { createServer } = require('../src/server')

// Run the same preview checks against a local test server or the Compose service.
async function smoke() {
  const port = process.env.SHIPSHOT_TEST_PORT
  if (port) assert.match(port, /^\d{1,5}$/)
  const server = port ? null : createServer({ copy: 'demo', art: 'demo' })
  if (server) await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const origin = 'http://127.0.0.1:' + (port || server.address().port)
  let browser
  try {
    const cfg = await (await fetch(origin + '/config')).json()
    assert.equal(cfg.copy, 'demo')
    assert.equal(cfg.art, 'demo')
    browser = await chromium.launch()
    const page = await browser.newPage()
    const unexpected = []
    const errors = []
    page.on('pageerror', (error) => errors.push(error))
    await page.route('**/*', (route) => {
      const req = route.request()
      if (req.method() !== 'GET' || new URL(req.url()).origin !== origin) {
        unexpected.push(req.url())
        return route.abort()
      }
      return route.continue()
    })
    await page.goto(origin)
    await page.waitForFunction(() =>
      document.querySelector('#provider').innerText.includes('Preview'),
    )
    await page.evaluate(() => document.fonts.ready)
    assert.equal(await page.inputValue('#project'), '')
    assert.equal(await page.locator('#choices button').count(), 3)
    await page.click('#provider')
    await page.waitForSelector('#setup[open]')
    await page.click('#closeSettings')
    await page.locator('#choices button').nth(2).click()
    await page.fill('#headline', 'Local export check')
    const dl = page.waitForEvent('download')
    await page.click('#save')
    const file = await dl
    const png = fs.readFileSync(await file.path())
    assert.equal(png.subarray(1, 4).toString(), 'PNG')
    assert.equal(png.readUInt32BE(16), 1600)
    assert.equal(png.readUInt32BE(20), 900)
    assert.equal(file.suggestedFilename(), 'Shipshot-Sprint 7.png')
    for (const action of ['#generate', '#redraw']) {
      await page.click(action)
      await page.waitForSelector('#setup[open]')
      await page.click('#closeSettings')
    }
    assert.deepEqual(unexpected, [])
    assert.deepEqual(errors, [])
    console.log('Offline preview, setup and 1600 x 900 export passed')
  } finally {
    if (browser) await browser.close()
    if (server) server.close()
  }
}
smoke().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
