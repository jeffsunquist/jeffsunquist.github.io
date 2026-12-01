// Universal Gravitation — fixed scenarios with mass and distance multipliers.
//
// Each scenario stores base masses, true body radii, and a base center-to-center
// distance. Three +/- controls multiply m1, m2, and r by 0.5 ... 2.0 in 0.1
// steps:
//
//   F_G = G m1 m2 / r^2
//
// Bodies are drawn at true scale: Earth is ~10 px at Earth–Moon distance, the
// Sun is ~3 px at Sun–Earth distance, and the man is a 1 px dot on Earth. The
// callout labels identify each body. Force vectors are deliberately schematic,
// big, bold and red, with open V-shaped heads.
//
// The camera keeps the pair framed: it pulls back when r grows and moves in
// when r shrinks. A live grid and scale card make that zoom visible.

export default function sketch(p) {
  const GRAV = 6.674e-11

  const TRON = {
    grid: [0, 90, 120],
    axis: [0, 205, 235],
    connector: [0, 150, 180],
    leader: [0, 140, 170],
    cyan: [0, 229, 255],
    text: [225, 252, 255],
    muted: [120, 190, 205],
    card: [2, 14, 22],
    border: [0, 150, 185],
    force: [255, 80, 45],
    earthFill: [20, 80, 160],
    earthLand: [60, 150, 90],
    earthLand2: [120, 140, 70],
    earthWater: [15, 60, 130],
    earthRim: [100, 200, 255],
    moonFill: [190, 195, 200],
    moonCrater: [145, 150, 155],
    moonRim: [235, 240, 245],
    sunCore: [45, 18, 0],
    sunFill: [150, 55, 0],
    sunInner: [255, 140, 30],
    sunRim: [255, 150, 50],
    person: [0, 229, 255]
  }

  const STEP_BASE = 10 // multiplier = step / 10, so step 10 = 1.0
  const STEP_MIN = 1 // ×0.1
  const STEP_MAX = 100 // ×10.0
  const CONTROL_W = { wide: 34, compact: 30 }

  const SCENARIOS = [
    {
      id: 'default-1kg',
      name: '1 kg masses, 1 m',
      button: '1 kg masses, 1 m',
      a: { name: 'Mass 1', mass: 1, style: 'mass', radius: 0.05 },
      b: { name: 'Mass 2', mass: 1, style: 'mass', radius: 0.05 },
      r: 1
    },
    {
      id: 'earth-moon',
      name: 'Earth–Moon',
      button: 'Earth–Moon',
      a: {
        name: 'Earth',
        mass: 5.972e24,
        style: 'earth',
        radius: 6.371e6
      },
      b: {
        name: 'Moon',
        mass: 7.342e22,
        style: 'moon',
        radius: 1.737e6
      },
      r: 3.844e8
    },
    {
      id: 'sun-earth',
      name: 'Sun–Earth',
      button: 'Sun–Earth',
      a: { name: 'Sun', mass: 1.989e30, style: 'sun', radius: 6.957e8 },
      b: {
        name: 'Earth',
        mass: 5.972e24,
        style: 'earth',
        radius: 6.371e6
      },
      r: 1.496e11
    },
    {
      id: 'man-earth',
      name: '80 kg man on Earth',
      button: 'Man on Earth',
      a: {
        name: 'Earth',
        mass: 5.972e24,
        style: 'earth',
        radius: 6.371e6
      },
      b: { name: 'Man', mass: 80, style: 'person', radius: 0.3 },
      // Surface distance: Earth's radius plus the man's own radius.
      r: 6.371e6 + 0.3,
      scaleBoost: 4,
      zoomCap: 1.0
    },
    {
      id: 'blackhole-tars',
      name: 'Black Hole-TARS',
      button: 'Black Hole-TARS',
      a: {
        name: 'Black hole',
        mass: 1.989e38,
        style: 'blackhole',
        radius: 2.953e11
      },
      b: { name: 'TARS', mass: 90, style: 'tars', radius: 0.5 },
      // TARS starts on the event horizon; increasing r moves it away.
      r: 2.953e11 + 0.5,
      scaleBoost: 4,
      zoomCap: 0.1
    }
  ]

  let scenarioIndex = 0
  let step1 = STEP_BASE
  let step2 = STEP_BASE
  let stepR = STEP_BASE

  let camScale = 0
  let viewR = 0
  let camReady = false

  let uiScale = 1
  let geomScale = 1
  let controlScale = 1
  let controlH = 120

  let stage
  let controls

  let overlay
  let ctrl1
  let ctrl2
  let ctrlR
  const scenarioButtons = []

  let equationPanel
  let equationMath
  let multiplierPanel
  let multiplierMath
  let equationTopReserve = 220

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
  const smoothstep = (k) => 1 - Math.exp(-k)
  const fs = (base) => base * uiScale

  function updateScales() {
    // Scale from the viewport, not the stage: the stage height depends on the
    // header/bar, whose font sizes depend on the scale. Using the stage would
    // create a resize feedback loop.
    const W = Math.max(1, window.innerWidth)
    const H = Math.max(1, window.innerHeight)
    const nextUi = clamp(Math.min(W / 820, H / 470), 1.15, 2.2)
    const nextGeom = 0.6 + 0.4 * nextUi
    const nextControl = clamp(nextUi * 0.85, 1.15, 1.8)
    const nextControlH = clamp(0.165 * Math.max(1, p.height), 104, 195)

    if (
      Math.abs(nextUi - uiScale) > 0.001 ||
      Math.abs(nextGeom - geomScale) > 0.001 ||
      Math.abs(nextControl - controlScale) > 0.001 ||
      Math.abs(nextControlH - controlH) > 0.1
    ) {
      uiScale = nextUi
      geomScale = nextGeom
      controlScale = nextControl
      controlH = nextControlH
      const root = document.documentElement
      root.style.setProperty('--sim-scale', uiScale.toFixed(3))
      root.style.setProperty('--control-scale', controlScale.toFixed(3))
      root.style.setProperty('--control-h', `${controlH.toFixed(1)}px`)
      if (equationPanel) updateEquation()
    }
  }

  const SUP = {
    '-': '⁻',
    '0': '⁰',
    '1': '¹',
    '2': '²',
    '3': '³',
    '4': '⁴',
    '5': '⁵',
    '6': '⁶',
    '7': '⁷',
    '8': '⁸',
    '9': '⁹'
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag)
    if (cls) n.className = cls
    if (text != null) n.textContent = text
    return n
  }

  function mult(step) {
    return step / 10
  }

  function sup(n) {
    return String(n)
      .split('')
      .map((c) => SUP[c] || c)
      .join('')
  }

  function sci(v, digits = 2) {
    if (!Number.isFinite(v) || v === 0) return '0'
    const sign = v < 0 ? '−' : ''
    const abs = Math.abs(v)
    let exp = Math.floor(Math.log10(abs))
    let mant = abs / Math.pow(10, exp)
    if (parseFloat(mant.toFixed(digits)) >= 10) {
      mant /= 10
      exp += 1
    }
    return `${sign}${mant.toFixed(digits)} × 10${sup(exp)}`
  }

  function trim(s) {
    return s.replace(/\.0+$/, '').replace(/(\.\d*[1-9])0+$/, '$1')
  }

  function fmtVal(v, unit) {
    if (!Number.isFinite(v) || v === 0) return `0 ${unit}`
    const abs = Math.abs(v)
    if (abs >= 1e-2 && abs < 1e4) {
      let s
      if (abs >= 100) s = v.toFixed(0)
      else if (abs >= 10) s = v.toFixed(1)
      else s = v.toFixed(2)
      return `${trim(s)} ${unit}`
    }
    return `${sci(v)} ${unit}`
  }

  function fmtDistance(m) {
    if (m >= 1e3 && m < 1e7) return `${trim((m / 1e3).toFixed(m < 1e4 ? 1 : 0))} km`
    return `${sci(m)} m`
  }

  function texNum(v, digits = 2) {
    if (!Number.isFinite(v) || v === 0) return '0'
    const abs = Math.abs(v)
    if (abs >= 1e-2 && abs < 1e4) {
      if (abs >= 100) return String(Math.round(v))
      if (abs >= 10) return trim(v.toFixed(1))
      return trim(v.toFixed(2))
    }
    let exp = Math.floor(Math.log10(abs))
    let mant = v / Math.pow(10, exp)
    if (Math.abs(mant) >= 10) {
      mant /= 10
      exp += 1
    }
    return `${trim(mant.toFixed(digits))}\\times 10^{${exp}}`
  }

  function current() {
    const s = SCENARIOS[scenarioIndex]
    const a = mult(step1)
    const b = mult(step2)
    const c = mult(stepR)
    const m1 = s.a.mass * a
    const m2 = s.b.mass * b
    const r = s.r * c
    const F0 = (GRAV * s.a.mass * s.b.mass) / (s.r * s.r)
    const F = (GRAV * m1 * m2) / (r * r)
    return { s, a, b, c, m1, m2, r, F, F0, ratio: F / F0 }
  }

  function layoutCards(W, compact) {
    const G = geomScale
    const m = 12 * G
    const scaleW = compact ? 212 * G : 250 * G
    const scaleH = compact ? 86 * G : 94 * G

    const eqBottom = equationPanel
      ? equationPanel.offsetTop + equationPanel.offsetHeight
      : m
    const gap = 12 * G
    const boxTop = eqBottom + gap
    const scaleY =
      compact && multiplierPanel && multiplierPanel.offsetHeight > 0
        ? boxTop + multiplierPanel.offsetHeight + gap
        : boxTop

    return {
      scale: { x: m, y: scaleY, w: scaleW, h: scaleH },
      topReserve: equationTopReserve
    }
  }

  function computeCamera() {
    const W = p.width
    const H = p.height
    const compact = W < 760
    const layout = layoutCards(W, compact)
    const cur = current()
    const pad = 18 * geomScale
    const bottomReserve = 48 * uiScale + controlH + 8 * uiScale
    const labelSpace = 54 * uiScale

    let baseScale
    if (cur.s.b.style === 'person') {
      // Frame Earth's whole disk, leaving room for its callout label.
      const maxR = (H - layout.topReserve - bottomReserve - labelSpace) / 2
      const earthPx = Math.max(24 * geomScale, Math.min(0.31 * H, maxR))
      baseScale = earthPx / cur.s.a.radius
    } else {
      baseScale = (0.45 * W) / cur.s.r
    }

    let scale = baseScale
    if (cur.s.b.style !== 'person') {
      const desired = baseScale * cur.r
      const gap = clamp(desired, 0.34 * W, 0.7 * W)
      scale = gap / cur.r
    }

    // Never let a true-scale body overrun the frame.
    const fitH = (W - 2 * pad) / (cur.r + cur.s.a.radius + cur.s.b.radius)
    const availableH = Math.max(
      20,
      H - layout.topReserve - bottomReserve - labelSpace
    )
    const fitV =
      availableH / (2 * Math.max(cur.s.a.radius, cur.s.b.radius))
    scale = Math.min(scale, fitH, fitV)

    // A few scenarios deliberately zoom past the fit so the small body at the
    // edge of the large one is readable. scaleBoost sets the visible size.
    scale *= cur.s.scaleBoost || 1

    // At r = 1 the closest zoom is capped: Earth ×1.00, black hole ×0.10.
    // As r grows the badge zooms out proportionally.
    if (cur.s.zoomCap) {
      const targetZoom = cur.s.zoomCap * (cur.s.r / cur.r)
      baseScale = scale / targetZoom
    }

    return { scale, baseScale }
  }

  function niceUnit(meters) {
    if (!Number.isFinite(meters) || meters <= 0) return 1
    const exp = Math.floor(Math.log10(meters))
    const base = Math.pow(10, exp)
    const f = meters / base
    let nice
    if (f <= 1) nice = 1
    else if (f <= 2) nice = 2
    else if (f <= 5) nice = 5
    else nice = 10
    return nice * base
  }

  // ------------------------------------------------------------------ UI
  function buildControls() {
    syncControlSize()

    const scenarioGroup = el('div', 'cluster')
    SCENARIOS.forEach((s, i) => {
      const b = el('button', 'scenario-btn', s.button)
      b.type = 'button'
      b.title = `${s.name}: ${fmtVal(s.a.mass, 'kg')} and ${fmtVal(
        s.b.mass,
        'kg'
      )}, r = ${fmtDistance(s.r)}`
      b.setAttribute('aria-pressed', 'false')
      b.addEventListener('click', () => setScenario(i))
      scenarioGroup.appendChild(b)
      scenarioButtons.push(b)
    })
    controls.appendChild(scenarioGroup)

    const resetBtn = el('button', null, 'Reset')
    resetBtn.type = 'button'
    resetBtn.title = 'Return to the original masses and distance'
    resetBtn.addEventListener('click', () => setScenario(scenarioIndex))
    controls.appendChild(resetBtn)

    controls.appendChild(el('span', 'spacer'))

    const fullscreenBtn = el('button', null, 'Full screen')
    fullscreenBtn.type = 'button'
    fullscreenBtn.setAttribute('aria-pressed', 'false')
    fullscreenBtn.addEventListener('click', () => {
      if (!document.fullscreenElement) {
        const root = document.documentElement
        if (root.requestFullscreen) {
          root.requestFullscreen().catch(() => {})
        }
      } else if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {})
      }
    })
    controls.appendChild(fullscreenBtn)

    const syncFullscreen = () => {
      const on = Boolean(document.fullscreenElement)
      fullscreenBtn.textContent = on ? 'Exit full screen' : 'Full screen'
      fullscreenBtn.setAttribute('aria-pressed', on ? 'true' : 'false')
    }
    document.addEventListener('fullscreenchange', syncFullscreen)
    syncFullscreen()

    buildOverlayControls()
    syncUI()
  }

  function buildOverlayControls() {
    overlay = el('div', 'overlay-controls')
    stage.appendChild(overlay)
    ctrl1 = makeOverlayControl('m₁', 'm1', 'm₁')
    ctrl2 = makeOverlayControl('m₂', 'm2', 'm₂')
    ctrlR = makeOverlayControl('r', 'r', 'r')
  }

  function makeOverlayControl(name, which, spoken) {
    const box = el('div', 'body-control')
    box.appendChild(el('div', 'bc-name', name))

    const plus = el('button', 'bc-btn', '+')
    plus.type = 'button'
    plus.title = `Increase ${spoken} by 0.1`
    plus.setAttribute('aria-label', `Increase ${spoken}`)
    attachHold(plus, which, 1)
    box.appendChild(plus)

    const value = el('div', 'bc-val', '×1.0')
    box.appendChild(value)

    const minus = el('button', 'bc-btn', '\u2212')
    minus.type = 'button'
    minus.title = `Decrease ${spoken} by 0.1`
    minus.setAttribute('aria-label', `Decrease ${spoken}`)
    attachHold(minus, which, -1)
    box.appendChild(minus)

    overlay.appendChild(box)
    return { box, value, plus, minus }
  }

  function attachHold(button, which, dir) {
    let delayTimer = null
    let repeatTimer = null

    const stop = () => {
      clearTimeout(delayTimer)
      clearInterval(repeatTimer)
      delayTimer = null
      repeatTimer = null
    }

    button.addEventListener('pointerdown', (e) => {
      if (e.button != null && e.button !== 0) return
      e.preventDefault()
      stop()
      bump(which, dir)
      delayTimer = setTimeout(() => {
        repeatTimer = setInterval(() => bump(which, dir), 45)
      }, 300)
    })
    button.addEventListener('pointerup', stop)
    button.addEventListener('pointerleave', stop)
    button.addEventListener('pointercancel', stop)

    // Keyboard / assistive-technology activation (no pointer double-step).
    button.addEventListener('click', (e) => {
      e.preventDefault()
      if (e.detail === 0) bump(which, dir)
    })
  }

  function setScenario(index) {
    scenarioIndex = index
    step1 = STEP_BASE
    step2 = STEP_BASE
    stepR = STEP_BASE
    viewR = SCENARIOS[index].r
    camReady = false
    syncUI()
  }

  function rMinStep() {
    const s = SCENARIOS[scenarioIndex]
    return s.b.style === 'person' || s.a.style === 'blackhole'
      ? STEP_BASE
      : STEP_MIN
  }

  function bump(which, dir) {
    if (which === 'm1') step1 = clamp(step1 + dir, STEP_MIN, STEP_MAX)
    else if (which === 'm2') step2 = clamp(step2 + dir, STEP_MIN, STEP_MAX)
    else stepR = clamp(stepR + dir, rMinStep(), STEP_MAX)
    syncUI()
  }

  function syncControlSize() {
    if (!controls) return
    const big = window.innerWidth >= 980 && window.innerHeight >= 600
    controls.classList.toggle('big', big)
  }

  function syncUI() {
    const s = SCENARIOS[scenarioIndex]
    const cur = current()

    scenarioButtons.forEach((b, i) => {
      const on = i === scenarioIndex
      b.classList.toggle('active', on)
      b.setAttribute('aria-pressed', on ? 'true' : 'false')
    })

    ctrl1.value.textContent = `×${mult(step1).toFixed(1)}`
    ctrl2.value.textContent = `×${mult(step2).toFixed(1)}`
    ctrlR.value.textContent = `×${mult(stepR).toFixed(1)}`
    ctrl1.box.title = `${s.a.name}: ${fmtVal(cur.m1, 'kg')}`
    ctrl2.box.title = `${s.b.name}: ${fmtVal(cur.m2, 'kg')}`
    ctrlR.box.title = `r: ${fmtDistance(cur.r)}`

    const minR = rMinStep()
    ctrl1.minus.disabled = step1 <= STEP_MIN
    ctrl1.plus.disabled = step1 >= STEP_MAX
    ctrl2.minus.disabled = step2 <= STEP_MIN
    ctrl2.plus.disabled = step2 >= STEP_MAX
    ctrlR.minus.disabled = stepR <= minR
    ctrlR.plus.disabled = stepR >= STEP_MAX

    updateEquation()
  }

  // --------------------------------------------------------- equation panel
  function buildEquationPanel() {
    equationPanel = el('div', 'equation-panel')
    equationMath = el('div', 'eq-math')
    equationPanel.appendChild(equationMath)
    stage.appendChild(equationPanel)
    updateEquation()
  }

  function buildMultiplierPanel() {
    multiplierPanel = el('div', 'equation-panel multiplier-panel')
    multiplierPanel.appendChild(el('div', 'mult-head', 'MULTIPLIERS'))
    multiplierMath = el('div', 'eq-math mult-math')
    multiplierPanel.appendChild(multiplierMath)
    stage.appendChild(multiplierPanel)
    updateEquation()
  }

  function renderMultiplierPanel() {
    if (!multiplierMath) return
    const cur = current()
    const a = mult(step1).toFixed(1)
    const b = mult(step2).toFixed(1)
    const c = mult(stepR).toFixed(1)
    const ratioTex =
      cur.ratio >= 0.01 && cur.ratio < 1000
        ? cur.ratio.toFixed(2)
        : texNum(cur.ratio, 2)

    const tex = String.raw`\frac{F_G}{F_{G0}} = \frac{${a}\times ${b}}{(${c})^2} = ${ratioTex}`

    if (window.katex) {
      try {
        window.katex.render(tex, multiplierMath, {
          displayMode: true,
          throwOnError: false
        })
      } catch (err) {
        multiplierMath.textContent = 'Multiplier unavailable'
      }
    } else {
      multiplierMath.textContent = 'Multiplier unavailable'
    }

    const display = multiplierMath.querySelector('.katex-display')
    if (display) {
      display.style.transform = ''
      const width = Math.max(display.scrollWidth, multiplierMath.scrollWidth)
      const avail = multiplierMath.clientWidth - 6
      if (width > avail && avail > 0) {
        display.style.transformOrigin = 'top center'
        display.style.transform = `scale(${avail / width})`
      }
    }
  }

  function updateEquation() {
    if (!equationMath) return
    const cur = current()

    const g = String.raw`${texNum(GRAV, 3)}\ \mathrm{N}\cdot\frac{\mathrm{m}^2}{\mathrm{kg}^2}`
    const m1 = String.raw`${texNum(cur.m1)}\ \mathrm{kg}`
    const m2 = String.raw`${texNum(cur.m2)}\ \mathrm{kg}`
    const r = String.raw`${texNum(cur.r)}\ \mathrm{m}`
    const f = String.raw`${texNum(cur.F)}\ \mathrm{N}`

    const tex = String.raw`F_G = G\frac{m_1 m_2}{r^2} = (${g})\frac{(${m1})(${m2})}{(${r})^2} = \boxed{${f}}`

    if (window.katex) {
      try {
        window.katex.render(tex, equationMath, {
          displayMode: true,
          throwOnError: false
        })
      } catch (err) {
        equationMath.textContent = 'F_G equation unavailable'
      }
    } else {
      equationMath.textContent = 'F_G equation unavailable'
    }

    renderMultiplierPanel()

    const compact = p.width < 760
    const gap = 12 * geomScale
    const eqBottom = equationPanel.offsetTop + equationPanel.offsetHeight
    const boxTop = eqBottom + gap
    if (multiplierPanel) multiplierPanel.style.top = `${boxTop}px`

    const display = equationMath.querySelector('.katex-display')
    if (display) {
      display.style.transform = ''
      const width = Math.max(
        display.scrollWidth,
        equationMath.scrollWidth,
        display.offsetWidth
      )
      const avail = equationMath.clientWidth - 10
      if (width > avail && avail > 0) {
        display.style.transformOrigin = 'top center'
        display.style.transform = `scale(${avail / width})`
      }
    }

    const multH = multiplierPanel ? multiplierPanel.offsetHeight : 0
    const scaleH = compact ? 86 * geomScale : 94 * geomScale
    const scaleY = compact ? boxTop + multH + gap : boxTop
    const boxBottom = compact
      ? scaleY + scaleH
      : Math.max(boxTop + scaleH, boxTop + multH)
    if (eqBottom > 0) {
      equationTopReserve = clamp(
        Math.max(eqBottom, boxBottom) + 16 * geomScale,
        180,
        Math.max(180, p.height * 0.7)
      )
    }
  }

  // --------------------------------------------------------------- camera
  function updateCamera(dt) {
    const cam = computeCamera()
    const cur = current()

    if (!camReady) {
      camScale = cam.scale
      viewR = cur.r
      camReady = true
      return
    }

    const k = smoothstep(dt * 10)
    camScale += (cam.scale - camScale) * k
    viewR += (cur.r - viewR) * k
  }

  // -------------------------------------------------------------- drawing
  function render() {
    const W = p.width
    const H = p.height
    const cur = current()
    const cam = computeCamera()
    const zoom = cam.baseScale > 0 ? camScale / cam.baseScale : 1

    const compact = W < 760
    const layout = layoutCards(W, compact)
    const isMan = cur.s.b.style === 'person'
    const bodyTop = layout.topReserve + 54 * uiScale
    const bodyBottom = H - (48 * uiScale + controlH + 8 * uiScale)
    const cy = isMan
      ? layout.topReserve + 54 * uiScale + cur.s.a.radius * camScale
      : clamp(
          (bodyTop + bodyBottom) / 2,
          bodyTop,
          Math.max(bodyTop, bodyBottom)
        )

    const gap = Math.max(1, camScale * viewR)
    const bboxCenter = (cur.s.b.radius - cur.s.a.radius) / 2
    const ox = W / 2 - bboxCenter * camScale
    const x1 = ox - gap / 2
    const x2 = ox + gap / 2
    const r1 = Math.max(1, cur.s.a.radius * camScale)
    const r2 = Math.max(1, cur.s.b.radius * camScale)

    const bg = p.drawingContext.createRadialGradient(
      W / 2,
      H * 0.45,
      0,
      W / 2,
      H * 0.45,
      Math.max(W, H) * 0.72
    )
    bg.addColorStop(0, '#04121c')
    bg.addColorStop(0.55, '#01070c')
    bg.addColorStop(1, '#000000')
    p.drawingContext.fillStyle = bg
    p.drawingContext.fillRect(0, 0, W, H)

    drawGrid(W, H, ox, cy, camScale)
    drawConnector(x1, x2, cy)
    drawBody(x1, cy, r1, cur.s.a.style)
    drawBody(x2, cy, r2, cur.s.b.style)

    // Fixed control band: this top does not depend on the camera or body size.
    const controlRowY = H - 8 * uiScale - controlH
    const cw = (compact ? CONTROL_W.compact : CONTROL_W.wide) * controlScale
    const half = cw / 2 + 6 * geomScale
    const tight = Math.abs(x2 - x1) < 2 * cw + 4 * geomScale
    const mid = (x1 + x2) / 2
    const c1x = tight
      ? clamp(mid - cw - 4 * geomScale, half, W - half)
      : clamp(x1, half, W - half)
    const c2x = tight
      ? clamp(mid + cw + 4 * geomScale, half, W - half)
      : clamp(x2, half, W - half)
    const crx = clamp(mid, half, W - half)
    drawControlLeaders(x1, x2, cy, r1, r2, c1x, c2x, crx, controlRowY)
    updateOverlayPositions(controlRowY, c1x, c2x, crx)
    drawForceArrows(x1, x2, cy, cur, compact, cam.baseScale, camScale, controlRowY)

    drawBodyLabel(
      x1,
      cy,
      r1,
      cur.s.a.name,
      cur.m1,
      layout.topReserve + 8 * geomScale,
      compact
    )
    drawBodyLabel(
      x2,
      cy,
      r2,
      cur.s.b.name,
      cur.m2,
      layout.topReserve + 8 * geomScale,
      compact,
      isMan
        ? 'right'
        : cur.s.b.style === 'tars'
          ? 'farright'
          : 'center'
    )
    const labelMinTop = layout.topReserve + 8 * geomScale
    const alignB = isMan
      ? 'right'
      : cur.s.b.style === 'tars'
        ? 'farright'
        : 'center'
    const rectA = bodyLabelRect(
      x1,
      cy,
      r1,
      cur.s.a.name,
      cur.m1,
      labelMinTop,
      compact,
      'center'
    )
    const rectB = bodyLabelRect(
      x2,
      cy,
      r2,
      cur.s.b.name,
      cur.m2,
      labelMinTop,
      compact,
      alignB
    )
    const midX = (x1 + x2) / 2
    let radiusTop = labelMinTop
    const radiusRect = radiusLabelRect(
      midX,
      radiusTop,
      cur.r,
      compact
    )
    const overlaps = (a, b) =>
      a.x < b.x + b.w &&
      a.x + a.w > b.x &&
      a.y < b.y + b.h &&
      a.y + a.h > b.y
    if (overlaps(radiusRect, rectA) || overlaps(radiusRect, rectB)) {
      const bandTop = equationPanel
        ? equationPanel.offsetTop + equationPanel.offsetHeight + 12 * geomScale
        : labelMinTop
      const above =
        Math.min(rectA.y, rectB.y) - radiusRect.h - 8 * geomScale
      radiusTop = Math.max(above, bandTop)
    }
    drawRadiusLabel(midX, radiusTop, cur.r, compact)
    drawScaleCard(layout.scale, compact, camScale, zoom)
  }

  function updateOverlayPositions(top, c1x, c2x, crx) {
    if (!ctrl1) return
    ctrl1.box.style.left = `${c1x}px`
    ctrl1.box.style.top = `${top}px`
    ctrl2.box.style.left = `${c2x}px`
    ctrl2.box.style.top = `${top}px`
    ctrlR.box.style.left = `${crx}px`
    ctrlR.box.style.top = `${top}px`
  }

  function drawControlLeaders(x1, x2, y, r1, r2, c1x, c2x, crx, top) {
    const G = geomScale
    const ctx = p.drawingContext
    p.push()
    ctx.save()
    ctx.setLineDash([4 * G, 4 * G])
    p.stroke(TRON.leader[0], TRON.leader[1], TRON.leader[2], 170)
    p.strokeWeight(Math.max(1, G))
    p.line(x1, y + Math.max(r1, 2 * G) + 4 * G, c1x, top - 4 * G)
    p.line(x2, y + Math.max(r2, 2 * G) + 4 * G, c2x, top - 4 * G)
    p.line((x1 + x2) / 2, y + 6 * G, crx, top - 4 * G)
    ctx.restore()
    p.pop()
  }

  function drawGrid(W, H, cx, cy, scale) {
    const unit = niceUnit((46 * geomScale) / scale)
    const spacing = unit * scale

    p.push()
    p.stroke(TRON.grid[0], TRON.grid[1], TRON.grid[2], 70)
    p.strokeWeight(1)

    const halfW = Math.ceil(W / 2 / spacing) + 1
    for (let i = -halfW; i <= halfW; i++) {
      const x = cx + i * spacing
      p.line(x, 0, x, H)
    }

    const halfH = Math.ceil(H / 2 / spacing) + 1
    for (let i = -halfH; i <= halfH; i++) {
      const y = cy + i * spacing
      p.line(0, y, W, y)
    }

    p.drawingContext.save()
    p.drawingContext.shadowColor = 'rgba(0,229,255,0.55)'
    p.drawingContext.shadowBlur = 7 * geomScale
    p.stroke(TRON.axis[0], TRON.axis[1], TRON.axis[2], 150)
    p.strokeWeight(1.5)
    p.line(cx, 0, cx, H)
    p.line(0, cy, W, cy)
    p.drawingContext.restore()
    p.pop()
  }

  function drawConnector(x1, x2, y) {
    const ctx = p.drawingContext
    p.push()
    ctx.save()
    ctx.setLineDash([6, 6])
    p.stroke(TRON.connector[0], TRON.connector[1], TRON.connector[2], 170)
    p.strokeWeight(1.5)
    p.line(x1, y, x2, y)
    ctx.restore()
    p.pop()
  }

  const BODY_COLORS = {
    earth: [40, 120, 220],
    moon: [205, 210, 215],
    sun: TRON.sunInner,
    person: TRON.person,
    tars: [225, 235, 245],
    blackhole: [255, 150, 50],
    mass: [175, 235, 250]
  }

  function drawBody(x, y, r, style) {
    if (r < 1.6) {
      const c = BODY_COLORS[style] || [100, 116, 139]
      p.push()
      p.noStroke()
      p.fill(c[0], c[1], c[2])
      p.drawingContext.fillRect(Math.round(x), Math.round(y), 1, 1)
      p.pop()
      return
    }
    if (r < 4) {
      drawSimpleBody(x, y, r, style)
      return
    }
    if (style === 'earth') drawEarth(x, y, r)
    else if (style === 'moon') drawMoon(x, y, r)
    else if (style === 'sun') drawSun(x, y, r)
    else if (style === 'blackhole') drawBlackHole(x, y, r)
    else drawSimpleBody(x, y, r, style)
  }

  function drawSimpleBody(x, y, r, style) {
    const c = BODY_COLORS[style] || [100, 116, 139]
    p.push()
    p.noStroke()
    p.fill(c[0], c[1], c[2])
    p.circle(x, y, Math.max(2, r * 2))
    p.pop()
  }

  function drawEarth(x, y, r) {
    const ctx = p.drawingContext
    p.push()
    p.noStroke()
    p.fill(TRON.earthFill[0], TRON.earthFill[1], TRON.earthFill[2])
    p.circle(x, y, r * 2)

    ctx.save()
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.clip()

    p.noStroke()
    p.fill(TRON.earthLand[0], TRON.earthLand[1], TRON.earthLand[2])
    p.ellipse(x - r * 0.16, y - r * 0.34, r * 0.76, r * 0.52)
    p.fill(TRON.earthLand2[0], TRON.earthLand2[1], TRON.earthLand2[2])
    p.ellipse(x + r * 0.34, y + r * 0.12, r * 0.56, r * 0.72)
    p.fill(TRON.earthWater[0], TRON.earthWater[1], TRON.earthWater[2])
    p.ellipse(x - r * 0.52, y + r * 0.36, r * 0.52, r * 0.34)
    p.fill(255, 255, 255, 115)
    p.ellipse(x - r * 0.22, y - r * 0.66, r * 0.72, r * 0.2)
    ctx.restore()

    p.drawingContext.save()
    p.drawingContext.shadowColor = 'rgba(0,229,255,0.75)'
    p.drawingContext.shadowBlur = 10 * geomScale
    p.noFill()
    p.stroke(TRON.earthRim[0], TRON.earthRim[1], TRON.earthRim[2])
    p.strokeWeight(2.5)
    p.circle(x, y, r * 2)
    p.drawingContext.restore()
    p.pop()
  }

  function drawMoon(x, y, r) {
    p.push()
    p.noStroke()
    p.fill(TRON.moonFill[0], TRON.moonFill[1], TRON.moonFill[2])
    p.circle(x, y, r * 2)
    p.fill(TRON.moonCrater[0], TRON.moonCrater[1], TRON.moonCrater[2], 220)
    p.circle(x - r * 0.34, y - r * 0.22, r * 0.36)
    p.circle(x + r * 0.28, y + r * 0.3, r * 0.26)
    p.circle(x + r * 0.42, y - r * 0.42, r * 0.18)
    p.circle(x - r * 0.1, y + r * 0.55, r * 0.14)
    p.drawingContext.save()
    p.drawingContext.shadowColor = 'rgba(120,220,240,0.55)'
    p.drawingContext.shadowBlur = 8 * geomScale
    p.noFill()
    p.stroke(TRON.moonRim[0], TRON.moonRim[1], TRON.moonRim[2])
    p.strokeWeight(2)
    p.circle(x, y, r * 2)
    p.drawingContext.restore()
    p.pop()
  }

  function drawSun(x, y, r) {
    p.push()
    p.noStroke()
    for (let i = 3; i >= 1; i--) {
      p.fill(255, 120, 30, 12 + i * 9)
      p.circle(x, y, (r + i * 8) * 2)
    }
    p.fill(TRON.sunCore[0], TRON.sunCore[1], TRON.sunCore[2])
    p.circle(x, y, r * 2)
    p.fill(TRON.sunFill[0], TRON.sunFill[1], TRON.sunFill[2])
    p.circle(x, y, r * 1.55)
    p.fill(TRON.sunInner[0], TRON.sunInner[1], TRON.sunInner[2])
    p.circle(x - r * 0.12, y - r * 0.12, r * 1.0)
    p.drawingContext.save()
    p.drawingContext.shadowColor = 'rgba(255,140,40,0.7)'
    p.drawingContext.shadowBlur = 12 * geomScale
    p.noFill()
    p.stroke(TRON.sunRim[0], TRON.sunRim[1], TRON.sunRim[2])
    p.strokeWeight(2)
    p.circle(x, y, r * 2)
    p.drawingContext.restore()
    p.pop()
  }

  function drawBlackHole(x, y, r) {
    p.push()
    p.noStroke()
    for (let i = 3; i >= 1; i--) {
      p.fill(255, 120, 30, 10 + i * 7)
      p.ellipse(x, y, r * 2.8 + i * 10, r * 0.8 + i * 5)
    }
    p.noFill()
    p.drawingContext.save()
    p.drawingContext.shadowColor = 'rgba(255,140,40,0.55)'
    p.drawingContext.shadowBlur = 14 * geomScale
    p.stroke(255, 150, 55, 210)
    p.strokeWeight(2.5 * geomScale)
    p.ellipse(x, y, r * 2.7, r * 0.62)
    p.stroke(0, 229, 255, 150)
    p.strokeWeight(1.5 * geomScale)
    p.ellipse(x, y, r * 3.0, r * 0.74)
    p.drawingContext.restore()

    p.noStroke()
    p.fill(0, 0, 0)
    p.circle(x, y, r * 2)
    p.pop()
  }

  function bodyLabelRect(x, y, r, name, mass, minTop, compact, align) {
    const G = geomScale
    const nameSize = fs(compact ? 12 : 14)
    const massSize = fs(compact ? 10 : 12)
    const massText = fmtVal(mass, 'kg')

    p.push()
    p.textStyle(p.BOLD)
    p.textSize(nameSize)
    const nameW = p.textWidth(name)
    p.textStyle(p.NORMAL)
    p.textSize(massSize)
    const massW = p.textWidth(massText)
    p.pop()

    const padX = 9 * G
    const w = Math.max(nameW, massW) + padX * 2
    const h = nameSize + massSize + 14 * G
    const bodyTop = r > 1.6 ? y - r : y
    const labelGap = (r > 1.6 ? 20 : 36) * G
    const top = Math.max(bodyTop - labelGap - h, minTop)
    const desiredX =
      align === 'farright'
        ? x + 80 * G
        : align === 'right'
          ? x + 16 * G
          : x - w / 2
    const pillX = clamp(desiredX, 6 * G, p.width - w - 6 * G)
    const anchorX =
      align === 'right' || align === 'farright'
        ? pillX + 14 * G
        : clamp(x, pillX + 10 * G, pillX + w - 10 * G)

    return {
      x: pillX,
      y: top,
      w,
      h,
      nameSize,
      massSize,
      massText,
      bodyTop,
      anchorX
    }
  }

  function drawBodyLabel(x, y, r, name, mass, minTop, compact, align) {
    const G = geomScale
    const rect = bodyLabelRect(x, y, r, name, mass, minTop, compact, align)
    const { x: pillX, y: top, w, h, nameSize, massSize, massText, bodyTop } =
      rect
    const anchorX = rect.anchorX

    // Small stem and filled triangle head; the head always lands on the body.
    p.push()
    p.stroke(TRON.leader[0], TRON.leader[1], TRON.leader[2], 210)
    p.strokeWeight(1.5 * G)
    p.line(anchorX, top + h, x, bodyTop - 7 * G)
    p.noStroke()
    p.fill(TRON.leader[0], TRON.leader[1], TRON.leader[2])
    p.triangle(
      x,
      bodyTop,
      x - 3.5 * G,
      bodyTop - 7 * G,
      x + 3.5 * G,
      bodyTop - 7 * G
    )
    p.pop()

    // White pill so the label stays readable over a planet.
    p.push()
    p.noStroke()
    p.drawingContext.save()
    p.drawingContext.shadowColor = 'rgba(0,229,255,0.30)'
    p.drawingContext.shadowBlur = 10 * G
    p.drawingContext.shadowOffsetY = G
    p.fill(TRON.card[0], TRON.card[1], TRON.card[2], 238)
    p.rect(pillX, top, w, h, 7 * G)
    p.drawingContext.restore()
    p.noFill()
    p.stroke(TRON.border[0], TRON.border[1], TRON.border[2], 210)
    p.strokeWeight(1)
    p.rect(pillX, top, w, h, 7 * G)
    p.pop()

    p.push()
    p.noStroke()
    p.textAlign(p.CENTER, p.TOP)
    p.fill(TRON.text[0], TRON.text[1], TRON.text[2])
    p.textStyle(p.BOLD)
    p.textSize(nameSize)
    p.text(name, pillX + w / 2, top + 5 * G)
    p.fill(TRON.muted[0], TRON.muted[1], TRON.muted[2])
    p.textStyle(p.NORMAL)
    p.textSize(massSize)
    p.text(massText, pillX + w / 2, top + 7 * G + nameSize)
    p.pop()
  }

  function drawVArrow(x, y, dir, len, weight) {
    const G = geomScale
    const tip = x + dir * len
    const head = Math.min(12 * G, Math.max(3.5 * G, len * 0.7))
    const spread = Math.min(7 * G, Math.max(2.5 * G, len * 0.4))
    p.push()
    p.drawingContext.save()
    p.drawingContext.shadowColor = 'rgba(255,80,45,0.8)'
    p.drawingContext.shadowBlur = 9 * G
    p.stroke(TRON.force[0], TRON.force[1], TRON.force[2])
    p.strokeWeight(weight)
    p.strokeCap(p.ROUND)
    p.line(x, y, tip, y)
    p.line(tip, y, tip - dir * head, y - spread)
    p.line(tip, y, tip - dir * head, y + spread)
    p.drawingContext.restore()
    p.pop()
  }

  function drawForceLabel(x, y, compact) {
    const G = geomScale
    const size = fs(compact ? 14 : 16)
    const subSize = size * 0.65

    p.push()
    p.textStyle(p.BOLD)
    p.textSize(size)
    const wF = p.textWidth('F')
    p.textSize(subSize)
    const wG = p.textWidth('G')
    const startX = x - (wF + wG) / 2

    p.textAlign(p.LEFT, p.TOP)
    p.stroke(0, 0, 0, 235)
    p.strokeWeight(3 * G)
    p.fill(TRON.force[0], TRON.force[1], TRON.force[2])

    p.textSize(size)
    p.text('F', startX, y)
    p.textSize(subSize)
    p.text('G', startX + wF, y + size * 0.3)
    p.pop()
  }

  function drawForceArrows(x1, x2, y, cur, compact, baseScale, camScale, controlTopY) {
    const G = geomScale
    const weight = (compact ? 2.5 : 3.5) * G

    // Continuous reference length (no 1-2-5 snapping) so the vector changes
    // smoothly as r and the camera scale change.
    const squarePx = 80 * G
    const zoom = camScale / baseScale
    const len = (0.5 * squarePx * (cur.F / cur.F0)) / zoom

    // Both vectors run along the center-to-center line, starting at each
    // body's centre, so the pair is always collinear.
    drawVArrow(x1, y, 1, len, weight)
    drawVArrow(x2, y, -1, len, weight)

    const labelSize = fs(compact ? 14 : 16)
    p.push()
    p.textStyle(p.BOLD)
    p.textSize(labelSize)
    const wF = p.textWidth('F')
    p.textSize(labelSize * 0.65)
    const wG = p.textWidth('G')
    const labelW = wF + wG + 6 * G
    p.pop()

    let lx = x1 + len / 2
    let rx = x2 - len / 2
    const minSep = labelW + 6 * G
    if (rx - lx < minSep) {
      const push = (minSep - (rx - lx)) / 2
      lx -= push
      rx += push
    }

    let ly = y + 12 * G
    let ry = ly
    if (rx - lx < minSep) ry += labelSize + 8 * G

    // If the labels would sit in the control band, lift both above the vector
    // so they never collide with the +/- boxes.
    if (Math.max(ly, ry) + labelSize * 0.95 > controlTopY - 4 * G) {
      const above = y - labelSize - 10 * G
      ly = above
      ry = above
    }

    // Labels normally sit below their vectors; lifted above only when needed.
    drawForceLabel(lx, ly, compact)
    drawForceLabel(rx, ry, compact)
  }

  function radiusLabelRect(cx, top, r, compact) {
    const G = geomScale
    const size = fs(compact ? 12 : 14)
    const text = `r = ${fmtDistance(r)}`

    p.push()
    p.textStyle(p.BOLD)
    p.textSize(size)
    const tw = p.textWidth(text)
    p.pop()

    const pad = 8 * G
    const w = tw + pad * 2
    const h = size + pad * 2
    const x = clamp(cx - w / 2, 6 * G, p.width - w - 6 * G)
    return { x, y: top, w, h, size, text }
  }

  function drawRadiusLabel(cx, top, r, compact) {
    const G = geomScale
    const { x, y, w, h, size, text } = radiusLabelRect(
      cx,
      top,
      r,
      compact
    )

    p.push()
    p.drawingContext.save()
    p.drawingContext.shadowColor = 'rgba(0,229,255,0.30)'
    p.drawingContext.shadowBlur = 8 * G
    p.fill(TRON.card[0], TRON.card[1], TRON.card[2], 240)
    p.noStroke()
    p.rect(x, y, w, h, 7 * G)
    p.drawingContext.restore()
    p.noFill()
    p.stroke(TRON.border[0], TRON.border[1], TRON.border[2], 220)
    p.strokeWeight(1)
    p.rect(x, y, w, h, 7 * G)
    p.noStroke()
    p.fill(TRON.text[0], TRON.text[1], TRON.text[2])
    p.textAlign(p.CENTER, p.CENTER)
    p.textSize(size)
    p.textStyle(p.BOLD)
    p.text(text, x + w / 2, y + h / 2)
    p.pop()
  }

  function drawCard(x, y, w, h) {
    const G = geomScale
    p.push()
    p.noStroke()
    p.drawingContext.save()
    p.drawingContext.shadowColor = 'rgba(0,229,255,0.32)'
    p.drawingContext.shadowBlur = 16 * G
    p.drawingContext.shadowOffsetY = 3 * G
    p.fill(TRON.card[0], TRON.card[1], TRON.card[2], 242)
    p.rect(x, y, w, h, 12 * G)
    p.drawingContext.restore()
    p.noFill()
    p.stroke(TRON.border[0], TRON.border[1], TRON.border[2], 220)
    p.strokeWeight(1)
    p.rect(x, y, w, h, 12 * G)
    p.pop()
  }

  function drawScaleCard(rect, compact, scale, zoom) {
    const G = geomScale
    const unit = niceUnit((46 * G) / scale)
    const spacing = unit * scale
    const { x, y, w, h } = rect
    drawCard(x, y, w, h)

    const pad = 14 * G
    p.push()
    p.noStroke()
    p.textAlign(p.LEFT, p.TOP)
    p.fill(TRON.cyan[0], TRON.cyan[1], TRON.cyan[2])
    p.textSize(fs(11))
    p.textStyle(p.BOLD)
    p.text('SCALE', x + pad, y + 10 * G)

    const barY = y + 40 * G
    const barLen = Math.min(spacing, w - pad * 2)
    p.drawingContext.save()
    p.drawingContext.shadowColor = 'rgba(0,229,255,0.5)'
    p.drawingContext.shadowBlur = 7 * G
    p.stroke(TRON.cyan[0], TRON.cyan[1], TRON.cyan[2], 220)
    p.strokeWeight(2 * G)
    p.line(x + pad, barY, x + pad + barLen, barY)
    p.line(x + pad, barY - 5 * G, x + pad, barY + 5 * G)
    p.line(x + pad + barLen, barY - 5 * G, x + pad + barLen, barY + 5 * G)
    p.drawingContext.restore()

    p.noStroke()
    p.fill(TRON.text[0], TRON.text[1], TRON.text[2])
    p.textSize(fs(compact ? 12 : 13))
    p.textStyle(p.NORMAL)
    p.text(`1 square = ${fmtDistance(unit)}`, x + pad, y + 52 * G)

    p.fill(TRON.cyan[0], TRON.cyan[1], TRON.cyan[2])
    p.textStyle(p.BOLD)
    p.textSize(fs(compact ? 12 : 13))
    p.text(
      `Zoom ×${zoom.toFixed(2)}`,
      x + pad,
      y + (compact ? 68 : 72) * G
    )
    p.pop()
  }

  // ------------------------------------------------------------------ p5
  function resize() {
    syncControlSize()
    p.resizeCanvas(stage.clientWidth, stage.clientHeight)
  }

  p.setup = () => {
    stage = document.getElementById('stage')
    controls = document.getElementById('controls')
    p.createCanvas(stage.clientWidth, stage.clientHeight)
    updateScales()
    buildEquationPanel()
    buildMultiplierPanel()
    buildControls()
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stage)
  }

  p.windowResized = resize

  p.draw = () => {
    const dt = Math.min(p.deltaTime || 16, 80) / 1000
    updateScales()
    updateCamera(dt)
    render()
  }
}
