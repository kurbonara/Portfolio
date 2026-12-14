// Squircle corners for browsers without CSS `corner-shape` (Safari, Firefox).
//
// Chrome draws the squircles natively from index.css. Elsewhere, every element whose
// border-radius uses var(--sq) is clipped to a smoothed-corner path instead (the curve
// Figma calls "corner smoothing"), sized from its own radii and redrawn when it resizes.
// The clip would cut the border off at the corners, so the curved border is painted again
// in the border's live colour: on top of the content where the element allows it (an
// ::after layer, so a cover image filling a card's corners can't hide it), otherwise
// underneath as a background layer.
// Limits: box shadows are clipped away, and while an element has keyboard focus it shows
// ordinary rounded corners so its focus ring stays visible.

const SMOOTHING = 0.6
const rad = (deg) => (deg * Math.PI) / 180
const n = (v) => +v.toFixed(3)

// The pieces of one smoothed corner of radius r, kept within maxP along each edge.
function corner(r, maxP) {
  if (r <= 0) return null
  let s = SMOOTHING
  r = Math.min(r, maxP)
  let p = (1 + s) * r
  if (p > maxP) {
    s = Math.max(0, maxP / r - 1)
    p = maxP
  }
  const arc = 90 * (1 - s)
  const arcLen = Math.sin(rad(arc / 2)) * r * Math.SQRT2
  const alpha = (90 - arc) / 2
  const c = r * Math.tan(rad(alpha / 2)) * Math.cos(rad(45 * s))
  const d = c * Math.tan(rad(45 * s))
  const b = (p - arcLen - c - d) / 3
  const a = 2 * b
  return { r: n(r), p, a: n(a), ab: n(a + b), abc: n(a + b + c), bc: n(b + c), c: n(c), d: n(d), arc: n(arcLen) }
}

// SVG path of a w×h squircle with radii [top-left, top-right, bottom-right, bottom-left],
// offset by (x, y).
function squirclePath(w, h, radii, x = 0, y = 0) {
  const maxP = Math.min(w, h) / 2
  const [tl, tr, br, bl] = radii.map((r) => corner(r, maxP))
  const P = (k) => (k ? k.p : 0)
  let d = `M ${n(x + P(tl))} ${n(y)} L ${n(x + w - P(tr))} ${n(y)} `
  if (tr) d += `c ${tr.a} 0 ${tr.ab} 0 ${tr.abc} ${tr.d} a ${tr.r} ${tr.r} 0 0 1 ${tr.arc} ${tr.arc} c ${tr.d} ${tr.c} ${tr.d} ${tr.bc} ${tr.d} ${tr.abc} `
  d += `L ${n(x + w)} ${n(y + h - P(br))} `
  if (br) d += `c 0 ${br.a} 0 ${br.ab} ${-br.d} ${br.abc} a ${br.r} ${br.r} 0 0 1 ${-br.arc} ${br.arc} c ${-br.c} ${br.d} ${-br.bc} ${br.d} ${-br.abc} ${br.d} `
  d += `L ${n(x + P(bl))} ${n(y + h)} `
  if (bl) d += `c ${-bl.a} 0 ${-bl.ab} 0 ${-bl.abc} ${-bl.d} a ${bl.r} ${bl.r} 0 0 1 ${-bl.arc} ${-bl.arc} c ${-bl.d} ${-bl.c} ${-bl.d} ${-bl.bc} ${-bl.d} ${-bl.abc} `
  d += `L ${n(x)} ${n(y + P(tl))} `
  if (tl) d += `c 0 ${-tl.a} 0 ${-tl.ab} ${tl.d} ${-tl.abc} a ${tl.r} ${tl.r} 0 0 1 ${tl.arc} ${-tl.arc} c ${tl.c} ${-tl.d} ${tl.bc} ${-tl.d} ${tl.abc} ${-tl.d} `
  return d + 'Z'
}

const RADII = ['borderTopLeftRadius', 'borderTopRightRadius', 'borderBottomRightRadius', 'borderBottomLeftRadius']
const BG = ['backgroundImage', 'backgroundOrigin', 'backgroundSize', 'backgroundRepeat', 'backgroundPosition']
const state = new WeakMap() // element -> { w, h, radii, base, band, over }

// Whether the curved border can be drawn above the content, on an ::after layer. Not on
// elements that can't hold one (inputs, images) or already use their own ::after. The layer
// needs a positioned element to line up with: a static one is made relative, unless that
// would move an absolutely positioned descendant. Decided once per element.
const NO_PSEUDO = new Set(['INPUT', 'TEXTAREA', 'SELECT', 'IMG', 'VIDEO', 'CANVAS', 'IFRAME'])
function canOverlay(el, cs) {
  if (el.hasAttribute('data-sq-over')) return true
  if (NO_PSEUDO.has(el.tagName) || getComputedStyle(el, '::after').content !== 'none') return false
  if (cs.position === 'static') {
    for (const d of el.querySelectorAll('*')) {
      const p = getComputedStyle(d).position
      if (p === 'absolute' || p === 'fixed') return false
    }
    el.style.position = 'relative'
  }
  return true
}

function isClear(color) {
  return color === 'transparent' || /rgba?\(.*,\s*0\)$/.test(color)
}

// Paints the curved border (and redraws the clip if the size changed).
function draw(el) {
  const st = state.get(el)
  const cs = getComputedStyle(el)
  const w = el.offsetWidth
  const h = el.offsetHeight
  if (!w || !h) return
  if (!st || st.w !== w || st.h !== h) {
    // Read the radii and backgrounds the stylesheet asks for: drop our inline styles first.
    el.style.borderRadius = ''
    el.style.removeProperty('--sq-r')
    for (const k of BG) el.style[k] = ''
    const css = getComputedStyle(el)
    const R = RADII.map((k) => parseFloat(css[k]) || 0)
    const base = {
      image: css.backgroundImage,
      origin: css.backgroundOrigin,
      size: css.backgroundSize,
      repeat: css.backgroundRepeat,
      position: css.backgroundPosition,
    }
    if (R.every((r) => r === 0)) {
      el.removeAttribute('data-sq-over')
      state.set(el, { w, h, radii: null, base })
      return
    }
    const over = canOverlay(el, css)
    // A squircle of radius r spans 1.6r along each edge, so r = R / 1.6 matches the native look.
    const radii = R.map((r) => r / (1 + SMOOTHING))
    el.style.setProperty('--sq-r', R.map((r) => `${r}px`).join(' '))
    el.style.borderRadius = '0'
    el.style.clipPath = `path('${squirclePath(w, h, radii)}')`
    if (over) el.setAttribute('data-sq-over', '')
    state.set(el, { w, h, radii, base, band: null, over })
  }
  paintBand(el, cs)
}

function paintBand(el, cs = getComputedStyle(el)) {
  const st = state.get(el)
  if (!st || !st.radii) return
  const bw = parseFloat(cs.borderTopWidth) || 0
  const color = cs.borderTopColor
  const key = bw && cs.borderTopStyle !== 'none' && !isClear(color) ? `${bw}|${color}` : ''
  if (key === st.band) return
  st.band = key
  const { base } = st
  if (!key) {
    for (const k of BG) el.style[k] = ''
    // Set, not removed: custom properties inherit, so an element inside another squircle
    // would otherwise pick up its parent's colour and shape and draw the parent's border.
    if (st.over) el.style.setProperty('--sq-c', 'transparent')
    return
  }
  const half = bw / 2
  const inner = squirclePath(st.w - bw, st.h - bw, st.radii.map((r) => Math.max(0, r - half)), half, half)
  const stroke = (c) =>
    `url("data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${st.w}" height="${st.h}" viewBox="0 0 ${st.w} ${st.h}"><path d="${inner}" fill="none" stroke="${c}" stroke-width="${bw}"/></svg>`
    )}")`
  if (st.over) {
    // The ::after layer is filled with the border colour and masked to the curve. The mask
    // only changes with the size, so a colour fade (hover) just swaps a colour: swapping
    // the image every frame instead makes Safari flash it blank while it decodes.
    const shape = `${st.w}|${st.h}|${bw}`
    if (st.shape !== shape) {
      st.shape = shape
      el.style.setProperty('--sq-bw', `${bw}px`)
      el.style.setProperty('--sq-band', stroke('#000'))
    }
    el.style.setProperty('--sq-c', color)
    return
  }
  const band = stroke(color)
  const more = base.image !== 'none'
  const join = (first, rest) => (more ? `${first}, ${rest}` : first)
  el.style.backgroundImage = join(band, base.image)
  el.style.backgroundOrigin = join('border-box', base.origin)
  el.style.backgroundSize = join('100% 100%', base.size)
  el.style.backgroundRepeat = join('no-repeat', base.repeat)
  el.style.backgroundPosition = join('0 0', base.position)
}

// Selectors of every rule whose border-radius is scaled by var(--sq), i.e. every squircle.
function squircleSelectors() {
  const found = new Set()
  const walk = (rules) => {
    for (const rule of rules) {
      if (rule.cssRules && !rule.selectorText) {
        walk(rule.cssRules)
      } else if (rule.selectorText && rule.style.getPropertyValue('border-radius').includes('--sq')) {
        for (const sel of rule.selectorText.split(',')) if (!sel.includes('::')) found.add(sel.trim())
      }
    }
  }
  for (const sheet of document.styleSheets) {
    try {
      walk(sheet.cssRules)
    } catch {
      // A stylesheet from another origin: not ours.
    }
  }
  return [...found].join(',')
}

export function installSquircles() {
  const force = import.meta.env.DEV && new URLSearchParams(location.search).has('squircle-js')
  if (!force && CSS.supports('corner-shape', 'squircle')) return
  if (!CSS.supports('clip-path', 'path("M0 0")')) return
  document.documentElement.classList.add('squircle-js')

  const watched = new Set()
  const resize = new ResizeObserver((entries) => {
    for (const e of entries) draw(e.target)
  })

  let queued = false
  const scan = () => {
    queued = false
    const selector = squircleSelectors()
    if (!selector) return
    for (const el of watched) {
      if (!el.isConnected) {
        resize.unobserve(el)
        watched.delete(el)
      }
    }
    for (const el of document.querySelectorAll(selector)) {
      if (watched.has(el)) continue
      watched.add(el)
      el.setAttribute('data-sq', '')
      resize.observe(el)
    }
  }
  const queue = () => {
    if (!queued) {
      queued = true
      requestAnimationFrame(scan)
    }
  }

  // New pages, cards and stylesheets (in development styles arrive after the markup).
  new MutationObserver(queue).observe(document.documentElement, { childList: true, subtree: true })
  queue()

  // Border colours that change (hover, focus, theme): follow them frame by frame until the
  // colour has held still for a few frames. Transition events alone aren't enough: when a
  // hover fade reverses midway, Safari can report the old one ending after the new one has
  // started, which would freeze the corners on a half-faded (bright) colour.
  const STILL_FRAMES = 8
  const running = new Map() // element -> frames its border colour has held still
  const follow = () => {
    for (const [el, still] of running) {
      const st = state.get(el)
      const before = st && st.band
      paintBand(el)
      const after = st && st.band
      if (!el.isConnected || (after === before && still + 1 >= STILL_FRAMES)) running.delete(el)
      else running.set(el, after === before ? still + 1 : 0)
    }
    if (running.size) requestAnimationFrame(follow)
  }
  const track = (el) => {
    if (!running.size) requestAnimationFrame(follow)
    running.set(el, 0)
  }
  const onTransition = (e) => {
    if (e.propertyName.startsWith('border') && e.target.hasAttribute?.('data-sq')) track(e.target)
  }
  for (const type of ['transitionrun', 'transitionend', 'transitioncancel']) document.addEventListener(type, onTransition)

  // Colour changes from a theme switch, hover or focus: the theme switch follows everything;
  // hover and focus follow only what sits around the element they happened on.
  const repaintAll = () => watched.forEach(track)
  new MutationObserver(repaintAll).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
  const repaintNear = (e) => {
    const scope = e.target.closest?.('a, button, label, li, [data-sq]')
    if (!scope) return
    for (const el of watched) if (scope.contains(el) || el.contains(scope)) track(el)
  }
  for (const type of ['pointerover', 'pointerout', 'focusin', 'focusout']) document.addEventListener(type, repaintNear, { passive: true })
}
