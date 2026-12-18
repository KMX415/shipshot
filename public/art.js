const palettes = {
  Ember: ['#ff8452', '#ffe581'],
  Aurora: ['#40ffd5', '#ccff65'],
  Nova: ['#c38aff', '#ff69ab'],
  Glacier: ['#66bcff', '#72fff4'],
}
const rocket = [
  '           44444',
  '         4555544',
  '       445555543',
  '      4555222543',
  '     45552145253',
  '  33345552115243',
  ' 33325555522243 ',
  '33222555555443  ',
  '3   224555443   ',
  '     22444423   ',
  '   43 2223223   ',
  '  4533 2 333    ',
  ' 4553    33     ',
  ' 543     3      ',
  '43              ',
]
function brand(ctx, x, y, s, primary, secondary) {
  rocket.forEach((row, j) =>
    [...row].forEach((v, i) => {
      if (v === ' ') return
      ctx.fillStyle = { 2: '#783456', 3: primary, 4: secondary, 5: '#fff8ee' }[v]
      ctx.fillRect(x + s * (i - 8), y + s * (j - 8), s + 0.2, s + 0.2)
    }),
  )
}
function palette(scene, choice) {
  const valid = (v, fallback) => (/^#[0-9a-f]{6}$/i.test(v) ? v : fallback)
  return palettes[choice] || [valid(scene?.primary, '#ff8040'), valid(scene?.secondary, '#ffe3ad')]
}
function mix(a, b, t) {
  let result = '#'
  for (let i = 1; i < 7; i += 2)
    result += Math.round(
      parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t,
    )
      .toString(16)
      .padStart(2, '0')
  return result
}
let cached
function backdrop(scene, choice, style) {
  if (cached?.scene === scene && cached.choice === choice && cached.style === style)
    return cached.canvas
  const canvas = document.createElement('canvas')
  canvas.width = 1600
  canvas.height = 900
  const ctx = canvas.getContext('2d')
  const [primary, secondary] = palette(scene, choice)
  const ink = '#090b13',
    shade = mix(ink, primary, 0.21),
    mid = mix(ink, primary, 0.52)
  const paint = { ink, shade, mid, primary, secondary, white: '#fffaf0' }
  const wide = scene.layout === 'wide',
    left = scene.layout === 'left'
  const w = wide ? 1280 : 755,
    h = wide ? 448 : 755
  const x = wide ? 160 : left ? 32 : 813,
    y = wide ? 76 : 65
  let seed = scene.seed
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const gradient = ctx.createRadialGradient(
    x + w * 0.5,
    y + h * 0.5,
    0,
    x + w * 0.5,
    y + h * 0.5,
    w * 0.76,
  )
  gradient.addColorStop(0, mix(shade, secondary, 0.08))
  gradient.addColorStop(0.58, mix(ink, primary, 0.07))
  gradient.addColorStop(1, ink)
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, 1600, 900)
  ctx.font = '16px Consolas,monospace'
  for (let i = 0; i < 2200; i++) {
    const a = Math.floor(random() * 100) * 16,
      b = Math.floor(random() * 56) * 16
    const dist = Math.hypot((a - x) / w - 0.5, (b - y) / h - 0.5)
    ctx.globalAlpha = random() * (dist > 0.53 ? 0.05 : 0.3)
    ctx.fillStyle = random() > 0.6 ? secondary : primary
    ctx.fillText('·+.:/01'[Math.floor(random() * 7)], a, b)
  }
  ctx.globalAlpha = 1
  const surface = document.createElement('canvas')
  surface.width = w
  surface.height = h
  const c = surface.getContext('2d')
  if (scene.bitmap) {
    const img = scene.bitmap
    const scale = Math.min(w / img.width, h / img.height)
    const dw = img.width * scale,
      dh = img.height * scale
    c.drawImage(img, (w - dw) / 2, (h - dh) / 2, dw, dh)
    c.globalCompositeOperation = 'destination-in'
    for (const axis of [true, false]) {
      const fade = c.createLinearGradient(
        (w - dw) / 2,
        (h - dh) / 2,
        axis ? (w + dw) / 2 : (w - dw) / 2,
        axis ? (h - dh) / 2 : (h + dh) / 2,
      )
      fade.addColorStop(0, 'transparent')
      fade.addColorStop(0.08, 'black')
      fade.addColorStop(0.92, 'black')
      fade.addColorStop(1, 'transparent')
      c.fillStyle = fade
      c.fillRect(0, 0, w, h)
    }
  } else {
    c.scale(w / (wide ? 1000 : 600), h / (wide ? 350 : 600))
    c.lineJoin = 'round'
    c.lineCap = 'round'
    for (const o of scene.objects) {
      const path = new Path2D(o.path)
      if (Object.hasOwn(paint, o.fill)) {
        c.fillStyle = paint[o.fill]
        c.fill(path)
      }
      if (Object.hasOwn(paint, o.stroke) && o.width > 0) {
        c.strokeStyle = paint[o.stroke]
        c.lineWidth = Math.min(o.width, 45)
        c.stroke(path)
      }
    }
  }
  ctx.save()
  ctx.globalCompositeOperation = 'screen'
  ctx.filter = 'blur(26px)'
  ctx.globalAlpha = 0.34
  ctx.drawImage(surface, x, y)
  ctx.restore()
  if (style === 'Original') ctx.drawImage(surface, x, y)
  else {
    const ascii = style === 'ASCII',
      dx = ascii ? 9 : 6,
      dy = ascii ? 14 : 6
    const pixels = c.getImageData(0, 0, w, h).data
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.font = 'bold 16px Consolas,monospace'
    if (ascii) {
      ctx.globalAlpha = 0.32
      ctx.drawImage(surface, x, y)
      ctx.globalAlpha = 1
    }
    for (let j = 0; j < h; j += dy)
      for (let i = 0; i < w; i += dx) {
        let best = 0,
          index = -1
        for (let a = j; a < Math.min(h, j + dy); a += 3)
          for (let b = i; b < Math.min(w, i + dx); b += 3) {
            const k = (a * w + b) * 4
            const v = ((pixels[k] + pixels[k + 1] + pixels[k + 2]) * pixels[k + 3]) / 255
            if (v > best) {
              best = v
              index = k
            }
          }
        if (index < 0) continue
        const [r, g, b] = pixels.subarray(index, index + 3)
        ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')'
        if (!ascii) ctx.fillRect(x + i, y + j, dx, dy)
        else {
          const chars =
            best < 100
              ? '...'
              : best < 245
                ? '::+*/'
                : best < 390
                  ? 'X$%#'
                  : best < 615
                    ? '#@8M'
                    : '@MW#'
          ctx.fillText(chars[Math.floor(random() * chars.length)], x + i + dx / 2, y + j + dy / 2)
        }
      }
  }
  ctx.textAlign = 'start'
  ctx.textBaseline = 'alphabetic'
  cached = { scene, choice, style, canvas }
  return canvas
}
function draw(ctx, scene, choice, style, project, milestone, headline, detail) {
  const [primary, secondary] = palette(scene, choice)
  const wide = scene?.layout === 'wide',
    left = scene?.layout === 'left'
  ctx.save()
  ctx.fillStyle = '#0b0c12'
  ctx.fillRect(0, 0, 1600, 900)
  if (scene) ctx.drawImage(backdrop(scene, choice, style), 0, 0)
  if (!scene && headline) {
    ctx.save()
    ctx.strokeStyle = '#393942'
    ctx.lineWidth = 3
    ctx.setLineDash([12, 15])
    ctx.beginPath()
    ctx.roundRect(850, 110, 670, 680, 35)
    ctx.stroke()
    ctx.textAlign = 'center'
    ctx.fillStyle = '#ff936b'
    ctx.font = 'bold 74px Consolas'
    ctx.fillText('>_', 1185, 435)
    ctx.fillStyle = '#bbbcc6'
    ctx.font = '500 33px Geist'
    ctx.fillText('Artwork preview', 1185, 505)
    ctx.restore()
  }
  if (!scene && !headline) {
    ctx.fillStyle = '#b5b3bf'
    ctx.font = '540 43px Geist'
    ctx.textAlign = 'center'
    ctx.fillText('Your next shot will appear here', 800, 450)
    ctx.restore()
    return
  }
  const origin = left ? 824 : 78
  ctx.fillStyle = primary
  ctx.font = '700 30px Geist'
  ctx.letterSpacing = '3px'
  const tag = [project, milestone].filter(Boolean).join('   /   ').toUpperCase()
  ctx.fillText(tag, origin, wide ? 73 : 121, wide ? 1100 : 690)
  ctx.letterSpacing = '0px'
  function block(text, size, weight, maxHeight, width, y, leading, color) {
    let lines
    do {
      ctx.font = weight + ' ' + size + 'px Geist'
      ctx.letterSpacing = -size * (weight > 600 ? 0.045 : 0.012) + 'px'
      lines = ['']
      for (let word of text.trim().split(/\s+/)) {
        const line = lines.at(-1)
        if (line && ctx.measureText(line + ' ' + word).width > width) lines.push(word)
        else lines[lines.length - 1] = (line + ' ' + word).trim()
      }
      if (lines.length * size * leading <= maxHeight || size <= 28) break
      size--
    } while (true)
    if (weight > 600 && lines.length > 1) {
      // Reduce the measure until another line would be needed.
      for (let limit = width - 8; limit > width * 0.5; limit -= 8) {
        const trial = ['']
        for (const word of text.trim().split(/\s+/)) {
          const prev = trial.at(-1)
          if (prev && ctx.measureText(prev + ' ' + word).width > limit) trial.push(word)
          else trial[trial.length - 1] = (prev + ' ' + word).trim()
        }
        if (trial.length > lines.length) break
        lines = trial
      }
    }
    ctx.fillStyle = color
    lines.forEach((line, i) => ctx.fillText(line, origin, y + size * (0.82 + i * leading), width))
    return y + size * lines.length * leading
  }

  if (wide) {
    const end = block(headline, 85, 790, 172, 1440, 528, 1.01, '#fffaf1')
    block(detail, 42, 450, 840 - end, 1435, end + 18, 1.2, '#dfdfe6')
  } else {
    const end = block(headline, 96, 790, 360, 700, 182, 1.04, '#fffaf1')
    block(detail, 42, 450, 748 - end, 690, end + 26, 1.23, '#dfdfe6')
  }
  ctx.letterSpacing = '-1.4px'
  ctx.fillStyle = '#fffaf1'
  ctx.font = '720 34px Geist'
  const bx = wide ? 1320 : origin,
    by = wide ? 62 : 819
  brand(ctx, bx + 21, by - 5, 2.6, primary, secondary)
  ctx.fillStyle = '#fffaf1'
  ctx.fillText('Shipshot', bx + 55, by + 7)
  ctx.restore()
}
