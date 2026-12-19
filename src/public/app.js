const $ = (id) => document.getElementById(id)
const paths = {
  plus: 'M12 4v16M4 12h16',
  image: 'M3 3h18v18H3z M3 17l6-6 5 5 3-3 4 4 M16 8h.5',
  layout: 'M3 4h18v16H3z M9 4v16',
  pen: 'M4 16L17 3l4 4L8 20l-5 1z M14 6l4 4',
  up: 'M12 16V3m-6 6 6-6 6 6M4 15v6h16v-6',
  down: 'M12 3v13m-6-6 6 6 6-6M4 17v4h16v-4',
  copy: 'M9 9h12v12H9z M5 15H3V3h12v2',
  spark: 'M10 4Q10 12 2 13Q10 14 10 22Q11 14 18 13Q11 12 10 4 M19 2v6M16 5h6',
}
document
  .querySelectorAll('i')
  .forEach(
    (i) =>
      (i.outerHTML =
        '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linejoin="round" stroke-linecap="round"><path d="' +
        paths[i.dataset.i] +
        '"/></svg>'),
  )
let theme = 'Auto',
  style = 'ASCII',
  scene = example,
  past = [],
  timer,
  revision = 0
let projectEdited = false
const fields = ['project', 'milestone', 'headline', 'detail']
$('headline').value = example.headline
$('detail').value = example.detail
let drafts = [],
  active = 0
let choices = [
  { headline: example.headline, detail: example.detail },
  {
    headline: 'One ping per broken commit',
    detail:
      'Buildbot groups repeat failures so a single broken commit only triggers one desktop alert.',
  },
  {
    headline: 'Straight to the failed step',
    detail:
      'Open the build alert to jump into the relevant logs. Notifications can be muted for an hour.',
  },
]
function choose(index) {
  active = index
  $('headline').value = choices[index].headline
  $('detail').value = choices[index].detail
  showChoices()
  render()
}
function showChoices() {
  const root = $('choices')
  const editor = $('editor')
  root.replaceChildren()
  if (!choices.length) {
    root.append(editor)
    return
  }
  choices.forEach((copy, i) => {
    const box = document.createElement('div')
    const button = document.createElement('button')
    const number = document.createElement('span')
    const text = document.createElement('div')
    const title = document.createElement('strong')
    const selected = i === active
    box.className = selected ? 'choice picked' : 'choice'
    number.textContent = String(i + 1).padStart(2, '0')
    title.textContent = selected ? 'Selected · edit below' : copy.headline || 'Untitled'
    text.append(title)
    if (!selected) {
      const detail = document.createElement('div')
      detail.textContent = copy.detail
      text.append(detail)
    }
    button.append(number, text)
    button.setAttribute('aria-pressed', selected)
    button.onclick = () => {
      choose(i)
      root.querySelectorAll('button')[i].focus({ preventScroll: true })
    }
    box.append(button)
    if (selected) box.append(editor)
    root.append(box)
  })
}
showChoices()
$('source').value = example.source
function message(text) {
  clearTimeout(timer)
  $('toast').hidden = false
  $('toast').textContent = text
  timer = setTimeout(() => ($('toast').hidden = true), 3800)
}
function render() {
  if (!running) {
    $('generate').lastElementChild.textContent = choices.length
      ? 'Get 3 new options'
      : 'Draft 3 options'
    $('redraw').lastElementChild.textContent =
      scene && scene !== example ? 'New artwork' : 'Generate artwork'
  }
  $('status').textContent = running
    ? 'Working…'
    : scene === example
      ? 'Sample update'
      : scene
        ? 'Artwork ready'
        : $('headline').value
          ? 'Copy ready · review before generating'
          : 'Waiting for copy'
  for (const b of document.querySelectorAll('#choices button')) b.disabled = running
  for (const id of [
    'fresh',
    'browse',
    'paste',
    'upload',
    'file',
    'view',
    'source',
    'direction',
    ...fields,
  ])
    $(id).disabled = running

  draw($('card').getContext('2d'), scene, theme, style, ...fields.map((id) => $(id).value.trim()))
  $('card').ariaLabel = $('headline').value + ' ' + $('detail').value + ' ' + (scene?.concept || '')
  for (const b of document.querySelectorAll('#themes button,#styles button')) {
    b.setAttribute('aria-pressed', [theme, style].includes(b.title))
    if (b.title === 'Auto')
      b.style.background = 'linear-gradient(120deg,' + palette(scene, 'Auto').join(',') + ')'
  }
  $('provider').disabled = running
  $('redraw').disabled = $('generate').disabled || !$('headline').value.trim()
  $('back').disabled = $('generate').disabled || !past.length
  $('copy').disabled = $('save').disabled = !scene || !$('headline').value.trim()
}
for (const id of fields)
  $(id).oninput = () => {
    if (id === 'project') projectEdited = true
    if (choices.length && ['headline', 'detail'].includes(id)) choices[active][id] = $(id).value
    revision++
    render()
  }
for (const name of ['Auto', ...Object.keys(palettes), 'ASCII', 'Pixel', 'Original']) {
  const b = document.createElement('button'),
    isStyle = ['ASCII', 'Pixel', 'Original'].includes(name)
  b.title = b.ariaLabel = name
  if (isStyle) b.textContent = name
  else {
    b.style.background = 'linear-gradient(120deg,' + palette(scene, name).join(',') + ')'
    if (name === 'Auto') b.textContent = '✦'
  }
  $(isStyle ? 'styles' : 'themes').append(b)
  b.onclick = () => {
    if (isStyle) style = name
    else theme = name
    render()
  }
}
$('back').onclick = () => {
  scene = past.pop()
  render()
}
brand($('logo').getContext('2d'), 20, 20, 2.2, ...palettes.Ember)
document.fonts.load('790 104px Geist').then(render)
function mode(text) {
  $('browse').hidden = text
  $('source').hidden = !text
  $('view').textContent = text ? 'View image' : $('source').value ? 'View text' : 'Paste text'
}
function reset() {
  projectEdited = false
  $('project').value = ''
  drafts = []
  choices = []
  active = 0
  showChoices()
  scene = null
  past = []
  style = 'Original'
  theme = 'Auto'
  revision++
  for (const id of ['direction', 'source', 'milestone', 'headline', 'detail', 'file'])
    $(id).value = ''
  $('thumb').hidden = true
  $('thumb').removeAttribute('src')
  $('hint').hidden = false
  $('generate').lastElementChild.textContent = 'Draft 3 options'
  mode(false)
  render()
}
$('fresh').onclick = reset
$('view').onclick = () => {
  mode($('source').hidden)
  if (!$('source').hidden) $('source').focus()
}
$('upload').onclick = () => $('file').click()
$('browse').onclick = $('paste').onclick = async () => {
  const start = revision
  if (!navigator.clipboard?.read) return message('Press Ctrl+V to paste a screenshot.')
  try {
    const items = await navigator.clipboard.read()
    for (const item of items) {
      const type = item.types.find((t) => t.startsWith('image/'))
      if (!type) continue
      const blob = await item.getType(type)
      if (start === revision && !running) await load(blob, { draft: true })
      return
    }
    message('No screenshot on the clipboard. Copy an image first.')
  } catch {
    message('Clipboard access blocked. Press Ctrl+V to paste instead.')
  }
}
$('source').oninput = () => {
  drafts = []
  if (!projectEdited) $('project').value = ''
  revision++
  $('generate').lastElementChild.textContent = 'Draft 3 options'
}
async function load(file, { draft = false } = {}) {
  if (running) return
  if (!file?.type.startsWith('image/')) return message('Choose an image file.')
  const rev = ++revision
  try {
    const bitmap = await createImageBitmap(file)
    if (revision !== rev) {
      bitmap.close()
      return
    }
    const c = document.createElement('canvas'),
      scale = Math.min(1, 3500 / Math.max(bitmap.width, bitmap.height))
    c.width = bitmap.width * scale
    c.height = bitmap.height * scale
    c.getContext('2d').drawImage(bitmap, 0, 0, c.width, c.height)
    bitmap.close()
    reset()
    $('thumb').src = c.toDataURL()
    $('thumb').alt = 'Uploaded screenshot'
    $('thumb').hidden = false
    $('hint').hidden = true
  } catch {
    return message('Could not load that image. Try PNG or JPEG.')
  }
  if (draft) await generate(false)
}
$('file').onchange = (e) => load(e.target.files[0])
document.onpaste = (e) => {
  if ($('setup').open) return
  if (running) return
  if (e.clipboardData.files.length) {
    e.preventDefault()
    load(e.clipboardData.files[0], { draft: true })
  } else if (!e.target.matches('textarea,input')) {
    reset()
    $('source').value = e.clipboardData.getData('text')
    mode(true)
  }
}
document.ondragover = (e) => e.preventDefault()
document.ondrop = (e) => {
  if ($('setup').open) {
    e.preventDefault()
    return
  }
  e.preventDefault()
  load(e.dataTransfer.files[0])
}
$('generate').onclick = () => generate(false)
$('redraw').onclick = () => generate(true)
let running = false
let currentConfig
const labels = {
  openai: 'OpenAI',
  claude: 'Claude',
  codex: 'Codex',
  astra: 'Astra',
  demo: 'Preview',
}
function applyConfig(config) {
  currentConfig = config
  const copy = labels[config.copy],
    art = labels[config.art]
  $('provider').textContent = 'Settings · ' + (copy === art ? copy : copy + ' / ' + art)
  $('privacy').textContent =
    config.copy === 'demo'
      ? 'Choose a provider in Settings to generate drafts.'
      : config.copy === 'codex'
        ? config.localOCR
          ? 'Windows reads screenshots locally. Paste sends text to Codex.'
          : 'Paste plain text for Codex. Screenshot OCR needs Windows.'
        : 'Paste sends the screenshot to ' + copy + ' for three drafts.'
  $('artInfo').textContent =
    config.art === 'demo'
      ? 'Choose an artwork provider in Settings.'
      : ['claude', 'astra'].includes(config.art)
        ? art + ' designs vector artwork from the edited copy.'
        : art + ' generates one image from the edited copy and art direction.'
  return config
}
async function refresh() {
  try {
    const response = await fetch('/config')
    if (!response.ok) throw Error()
    return applyConfig(await response.json())
  } catch {
    currentConfig = null
    $('provider').textContent = 'Offline'
    $('privacy').textContent = 'Restart Shipshot and refresh.'
    return null
  }
}
const ready = refresh()
const keyNames = ['openai', 'claude']
const removeButton = (name) => $(name === 'openai' ? 'removeOpenai' : 'removeClaude')
const lookups = new Map()
function clearTest(name) {
  lookups.get(name)?.abort()
  lookups.delete(name)
  const button = $(name + 'Test')
  button.disabled = false
  button.textContent = 'Test connection'
  $(name + 'Status').textContent = ''
}
for (const provider of keyNames) {
  const button = $(provider + 'Test')
  const status = $(provider + 'Status')
  button.onclick = async () => {
    const key = $(provider + 'Key').value.trim()
    clearTest(provider)
    if (
      !key &&
      (currentConfig.keys[provider] === 'missing' ||
        removeButton(provider).dataset.remove === 'true')
    ) {
      status.dataset.state = 'error'
      status.textContent = 'Enter a key to test.'
      return
    }
    const controller = new AbortController()
    lookups.set(provider, controller)
    button.disabled = true
    button.textContent = 'Checking…'
    status.dataset.state = ''
    status.textContent = 'Checking model access…'
    try {
      const response = await fetch('/connection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ provider, key, settingsVersion: currentConfig.version }),
      })
      const result = await response.json()
      if (controller.signal.aborted) return
      status.dataset.state = result.ok ? 'success' : 'error'
      if (!response.ok) {
        status.textContent = result.error
        return
      }
      status.textContent = result.ok
        ? 'Connected · ' + result.checks.map((item) => item.model).join(', ')
        : result.checks
            .map((item) => item.model + ' — ' + (item.ok ? 'Connected' : item.error))
            .join('\n')
    } catch {
      if (controller.signal.aborted) return
      status.dataset.state = 'error'
      status.textContent = 'Could not reach Shipshot. Check the local server.'
    } finally {
      if (!controller.signal.aborted) {
        lookups.delete(provider)
        button.disabled = false
        button.textContent = 'Test connection'
      }
    }
  }
}

function describe() {
  const art = $('artProvider').value
  $('providerNote').textContent =
    art === 'astra'
      ? 'GPT-6.3-Astra draws vector scenes through your signed-in Codex CLI.'
      : art === 'claude'
        ? 'Claude draws vector scenes for local rendering.'
        : art === 'openai'
          ? 'OpenAI generates illustrations using your API account.'
          : art === 'codex'
            ? 'Codex uses its built-in image generator.'
            : 'Preview uses the sample artwork.'
  $('storageNote').textContent = $('remember').checked
    ? 'Saves selections and entered keys unencrypted in ' +
      (currentConfig.container ? 'the local Docker volume.' : '~/.shipshot/settings.json.')
    : (currentConfig.remembered ? 'Applying removes saved settings from disk. ' : '') +
      'Keys stay in server memory until Shipshot stops. All tabs share these settings.'
}
async function openSettings() {
  if (running || $('setup').open) return
  const config = await refresh()
  if (!config || running || $('setup').open) return
  keyNames.forEach(clearTest)
  $('providerForm').reset()
  $('settingsError').textContent = ''
  for (const [field, value] of [
    ['copyProvider', config.copy],
    ['artProvider', config.art],
  ]) {
    const select = $(field)
    select.replaceChildren()
    for (const name of ['demo', 'openai', 'claude', 'codex']) {
      if (config.container && name === 'codex') continue
      select.add(new Option(labels[name], name))
    }
    if (field === 'artProvider' && !config.container)
      select.add(new Option('Astra (vector)', 'astra'))
    select.value = value
  }
  $('remember').checked = config.remembered
  for (const name of keyNames) {
    const input = $(name + 'Key'),
      button = removeButton(name)
    input.placeholder = {
      configured: 'Key on file · leave blank to keep',
      environment: 'Set by environment',
      missing: name === 'openai' ? 'sk-…' : 'sk-ant-…',
    }[config.keys[name]]
    button.hidden = config.keys[name] !== 'configured'
    button.textContent = 'Remove'
    button.dataset.remove = 'false'
  }
  describe()
  $('setup').showModal()
}
$('provider').onclick = openSettings
$('setup').onclose = () => {
  keyNames.forEach(clearTest)
  $('providerForm').reset()
}
$('closeSettings').onclick = () => $('setup').close()
$('copyProvider').onchange = () => {
  if ($('artProvider').value === 'demo') $('artProvider').value = $('copyProvider').value
  describe()
}
$('artProvider').onchange = $('remember').onchange = describe
for (const name of keyNames) {
  const input = $(name + 'Key'),
    button = removeButton(name)
  // Keep native password masking wherever CSS masking isn't available.
  if (getComputedStyle(input).getPropertyValue('-webkit-text-security') !== 'disc') {
    input.type = 'password'
  }
  for (const event of ['copy', 'cut', 'dragstart'])
    input.addEventListener(event, (e) => e.preventDefault())
  input.oninput = () => {
    clearTest(name)
    if (!input.value.trim()) return
    button.dataset.remove = 'false'
    button.textContent = 'Remove'
    if ($('copyProvider').value === 'demo') $('copyProvider').value = name
    if ($('artProvider').value === 'demo') $('artProvider').value = name
    describe()
  }
  button.onclick = () => {
    clearTest(name)
    const remove = button.dataset.remove !== 'true'
    button.dataset.remove = String(remove)
    button.textContent = remove ? 'Undo removal' : 'Remove'
    input.value = ''
    input.placeholder = remove ? 'Will be removed on apply' : 'Key on file · leave blank to keep'
  }
}
let saving = false
async function saveSettings(reset) {
  if (saving) return
  keyNames.forEach(clearTest)
  saving = true
  const data = { settingsVersion: currentConfig.version, reset }
  if (!reset) {
    Object.assign(data, {
      copy: $('copyProvider').value,
      art: $('artProvider').value,
      remember: $('remember').checked,
    })
    for (const name of keyNames) {
      data[name] = $(name + 'Key').value.trim()
      data['remove_' + name] = removeButton(name).dataset.remove === 'true'
    }
  }
  $('settingsError').textContent = ''
  const controls = $('setup').querySelectorAll('input,select,button')
  controls.forEach((control) => (control.disabled = true))
  try {
    const response = await fetch('/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    })
    const result = await response.json()
    if (!response.ok) {
      $('settingsError').textContent = result.error
      return
    }
    applyConfig(result)
    $('setup').close()
    message(reset ? 'Startup settings restored.' : 'Providers updated. No generation requested.')
  } catch {
    $('settingsError').textContent = 'Could not update Shipshot. Reopen Settings to check.'
  } finally {
    controls.forEach((control) => (control.disabled = false))
    saving = false
  }
}
$('providerForm').onsubmit = (e) => {
  e.preventDefault()
  saveSettings(false)
}
$('setup').oncancel = (e) => {
  if (saving) e.preventDefault()
}
$('restore').onclick = () => {
  if (confirm('Remove keys entered in Shipshot and restore startup settings?')) saveSettings(true)
}
async function generate(artOnly) {
  await ready
  const config = currentConfig
  if (running || !config) return
  if ((artOnly ? config.art : config.copy) === 'demo') return openSettings()
  const source = $('source').value.trim()
  const image = !source && !$('thumb').hidden ? $('thumb').src.split(',')[1] : null
  if (!artOnly && !image && !source) return message('Paste a screenshot or some text first.')
  const reviewed = Object.fromEntries(
    [...fields, 'direction'].map((id) => [id, $(id).value.trim()]),
  )
  if (artOnly && !reviewed.headline) return message('Add a headline first.')
  const previous = [...drafts, ...choices.filter((_, i) => i !== active)]
  if (!artOnly && reviewed.headline)
    previous.push({ headline: reviewed.headline, detail: reviewed.detail })
  const rev = ++revision
  running = true
  $('generate').disabled = true
  const btn = artOnly ? $('redraw') : $('generate')
  const start = Date.now()
  const tick = () => {
    btn.lastElementChild.textContent =
      (artOnly ? 'Drawing' : 'Writing') + ' · ' + Math.floor((Date.now() - start) / 1000) + 's'
  }
  render()
  tick()
  const clock = setInterval(tick, 1000)
  try {
    const r = await fetch(artOnly ? '/art' : '/copy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        settingsVersion: config.version,
        ...(artOnly ? reviewed : { image, source, previous }),
      }),
    })
    const data = await r.json()
    if (rev !== revision) return message('The source changed. Kept your new work.')
    if (!r.ok) {
      if (data.source) {
        $('source').value = data.source
        mode(true)
      }
      return message(data.error)
    }
    if (artOnly) {
      let artwork
      if (data.scene) {
        artwork = data.scene
        style = 'ASCII'
      } else {
        const bitmap = new Image()
        bitmap.src = data.image
        await bitmap.decode()
        if (rev !== revision) return
        artwork = { bitmap }
        style = 'Original'
      }
      if (scene) past.push(scene)
      scene = {
        ...artwork,
        seed: crypto.getRandomValues(new Uint32Array(1))[0],
        layout: scene?.layout === 'right' ? 'left' : 'right',
        concept: reviewed.headline,
      }
      message('Artwork ready. You can still edit the wording.')
    } else {
      $('source').value = data.source
      drafts = previous.slice(-9)
      choices = data.options
      choose(0)
      if (!projectEdited) $('project').value = data.project || ''
      $('milestone').value = data.source.match(/\bsprint\s*#?\d+/i)?.[0] || $('milestone').value
      if (scene === example) scene = null
      mode($('thumb').hidden)
      message('Three options ready. Select one to edit and preview.')
    }
  } catch {
    message('Could not load the result. Your edits are safe.')
  } finally {
    clearInterval(clock)
    running = false
    $('generate').disabled = false
    render()
  }
}
const png = () => new Promise((resolve) => $('card').toBlob(resolve))
$('copy').onclick = async () => {
  try {
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': png() })])
    message('Image copied. Paste it into Discord.')
  } catch {
    message('Clipboard unavailable. Download the PNG instead.')
  }
}
$('save').onclick = async () => {
  const a = document.createElement('a')
  a.download =
    ['Shipshot', $('project').value.trim(), $('milestone').value.trim()].filter(Boolean).join('-') +
    '.png'
  a.href = URL.createObjectURL(await png())
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
