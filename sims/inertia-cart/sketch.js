// Inertia Cart — a cart on a frictionless track, pulled by a hanging load
// through a massless pulley.
//
// Physics:
//   a = m_L g / (m_C + m_L)
//   F_net on the cart = m_C a = tension in the string
//   from rest: t = sqrt(2 d / a); after a drag release, the initial velocity
//   carries into the load-driven motion.
//
// The cart starts at the left end; the load starts high enough that its fall
// matches the cart's travel. The pulley is massless and the track frictionless.
// The cart can be grabbed with the pointer and dragged; releasing it hands the
// motion over to the load.

export default function sketch(p) {
  // ---------------------------------------------------------------- world
  const W = 720
  const H = 720

  const FLOOR_Y = 640
  const RAIL_BASE_Y = 230
  const RAIL_LEFT = 110
  const TRACK_SCALE = 375       // cart/track pixels per metre
  const CART_W = 37.5
  const CART_H = 27.5
  const WHEEL_R = 5
  const WHEEL_DX = 11.25
  const CART_LENGTH_M = 0.1

  const PULLEY_R = 17.5
  const PULLEY_BASE_Y = 210
  const PULLEY_GAP = 37.5
  const DEFAULT_TRACK = 1.0

  const LOAD_W = 37.5
  const LOAD_H = 32.5
  const LOAD_SCALE = TRACK_SCALE // same string, same pixels per metre
  const LOAD_FLOOR_GAP = 5       // room under the load for the weight arrow
  const DEFAULT_USABLE = DEFAULT_TRACK - CART_LENGTH_M

  const G = 9.8
  const TRACK_MIN = 0.5
  const TRACK_MAX = 1.0
  const CART_MIN = 0.001
  const CART_MAX = 1000.0
  const LOAD_MIN = 0.001
  const LOAD_MAX = 1000.0

  const DRAG_OMEGA = 11          // rad/s, how quickly the cart follows the pointer
  const DRAG_DAMPING = 3.5       // overdamped follow so the force display stays calm
  const DRAG_MAX_ACCEL = 0.8 * G // keep the drag responsive without slack string
  const DRAG_ACCEL_TAU = 0.2     // s, low-pass for the displayed/used acceleration
  const MAX_SPEED = 8            // m/s

  const CARD = { y: 16, w: 159, h: 64, gap: 12 }
  const CARD_X = [24, 195, 366, 537]

  // --------------------------------------------------------------- colour
  const C = {
    ink: [31, 41, 55],
    pencil: [51, 65, 85],
    muted: [107, 114, 128],
    faint: [156, 163, 175],
    line: [203, 213, 225],
    paper: [251, 251, 253],
    card: [255, 255, 255],
    rail: [148, 163, 184],
    railDark: [71, 85, 105],
    floor: [226, 232, 240],
    cart: [219, 183, 133],
    cartLight: [236, 213, 178],
    cartDark: [143, 112, 78],
    steel: [148, 163, 184],
    steelDark: [71, 85, 105],
    load: [148, 163, 184],
    loadLight: [203, 213, 225],
    loadDark: [71, 85, 105],
    string: [90, 90, 90],
    applied: [11, 87, 208],
    tension: [13, 148, 136],
    push: [124, 58, 237],
    gravity: [220, 38, 38]
  }

  // ---------------------------------------------------------------- state
  let stage, controls, readout
  let trackInput, cartInput, loadInput
  let releaseBtn, resetBtn

  let trackLength = DEFAULT_TRACK
  let cartMass = 2.0
  let loadMass = 1.0

  let running = false
  let started = false
  let finished = false
  let time = 0
  let distance = 0
  let speed = 0

  let dragging = false
  let dragPointerId = null
  let dragTarget = 0
  let dragGrabOffset = 0
  let dragAccel = 0
  let holdVisible = false

  let handReady = false

  // -------------------------------------------------------------- helpers
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
  const fmt = (v, d = 1) => v.toFixed(d)
  const formatMass = (v) => String(Number(v.toPrecision(3)))

  const usable = () => Math.max(0.05, trackLength - CART_LENGTH_M)
  // Keep the vertical string's starting length constant as the track grows:
  // the table (and pulley) rise by the same amount the load's start rises.
  const railY = () =>
    RAIL_BASE_Y - (usable() - DEFAULT_USABLE) * LOAD_SCALE
  const pulleyY = () => railY() - (RAIL_BASE_Y - PULLEY_BASE_Y)
  const accel = () => (loadMass * G) / (cartMass + loadMass)
  const netForce = () => cartMass * accel()
  const currentAccel = () => {
    if (dragging) return dragAccel
    if (running) return accel()
    return 0
  }
  const currentNetForce = () => cartMass * currentAccel()

  function forceState() {
    const a = currentAccel()
    if (dragging) {
      const tension = loadMass * (G - a)
      return { a, tension, hand: cartMass * a - tension, held: true, push: 0 }
    }
    if (running) {
      const tension = cartMass * a
      return { a, tension, hand: 0, held: false, push: 0 }
    }
    if (finished) {
      const tension = loadMass * G
      return { a: 0, tension, hand: 0, held: false, push: tension }
    }
    if (!finished) {
      const tension = loadMass * G
      return { a: 0, tension, hand: -tension, held: true, push: 0 }
    }
    return { a: 0, tension: 0, hand: 0, held: false, push: 0 }
  }
  const railRight = () => RAIL_LEFT + trackLength * TRACK_SCALE
  const pulleyX = () => railRight() + PULLEY_GAP
  const cartStartX = () => RAIL_LEFT + CART_W / 2
  const cartX = () => cartStartX() + distance * TRACK_SCALE
  const loadX = () => pulleyX() + PULLEY_R
  const loadStartTop = () =>
    FLOOR_Y - LOAD_H - LOAD_FLOOR_GAP - usable() * LOAD_SCALE
  const loadTop = () => loadStartTop() + distance * LOAD_SCALE
  const cartBodyTop = () => railY() - CART_H - 2 * WHEEL_R
  const cartBodyBottom = () => railY() - 2 * WHEEL_R

  function el(tag, cls, text) {
    const n = document.createElement(tag)
    if (cls) n.className = cls
    if (text != null) n.textContent = text
    return n
  }

  function pointerWorld(e) {
    if (!p.canvas) return { x: 0, y: 0 }
    const rect = p.canvas.getBoundingClientRect()
    const mx = (e.clientX - rect.left) * (p.width / rect.width)
    const my = (e.clientY - rect.top) * (p.height / rect.height)
    const s = Math.min(p.width / W, p.height / H)
    const ox = (p.width - W * s) / 2
    const oy = (p.height - H * s) / 2
    return { x: (mx - ox) / s, y: (my - oy) / s }
  }

  function overCart(wx, wy) {
    const cx = cartX()
    return (
      wx >= cx - CART_W / 2 - 20 &&
      wx <= cx + CART_W / 2 + 20 &&
      wy >= cartBodyTop() - 16 &&
      wy <= railY() + 16
    )
  }

  // ------------------------------------------------------------- controls
  function addSlider(parent, label, min, max, step, value, digits, unit, onInput) {
    const wrapper = el('label')
    wrapper.appendChild(el('span', null, label))
    const input = el('input')
    input.type = 'range'
    input.min = String(min)
    input.max = String(max)
    input.step = String(step)
    input.value = String(value)
    input.addEventListener('input', () => {
      const v = parseFloat(input.value)
      onInput(v)
      resetRun()
    })
    wrapper.appendChild(input)
    const val = el('span', 'val', `${fmt(value, digits)}${unit}`)
    wrapper.appendChild(val)
    parent.appendChild(wrapper)
    return { input, val }
  }

  function addNumberInput(parent, label, min, max, value, unit, onCommit) {
    const wrapper = el('label')
    wrapper.appendChild(el('span', null, label))
    const input = el('input')
    let last = Number(value)
    input.type = 'number'
    input.min = String(min)
    input.max = String(max)
    input.step = 'any'
    input.inputMode = 'decimal'
    input.value = formatMass(last)
    input.addEventListener('change', () => {
      let v = parseFloat(input.value)
      if (!Number.isFinite(v)) {
        input.value = formatMass(last)
        return
      }
      v = clamp(v, min, max)
      v = Number(v.toPrecision(3))
      last = v
      input.value = formatMass(v)
      onCommit(v)
      resetRun()
    })
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        input.blur()
      }
    })
    wrapper.appendChild(input)
    wrapper.appendChild(el('span', 'unit', unit))
    parent.appendChild(wrapper)
    return input
  }

  function addTrackInput(parent) {
    const wrapper = el('label')
    wrapper.appendChild(el('span', null, 'Track length'))
    const input = el('input')
    let lastCm = Math.round(trackLength * 100)
    input.type = 'number'
    input.min = '50'
    input.max = '100'
    input.step = '1'
    input.inputMode = 'numeric'
    input.value = String(lastCm)
    input.addEventListener('change', () => {
      let cm = parseFloat(input.value)
      if (!Number.isFinite(cm)) {
        input.value = String(lastCm)
        return
      }
      cm = clamp(Math.round(cm), 50, 100)
      lastCm = cm
      input.value = String(cm)
      trackLength = cm / 100
      resetRun()
    })
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        input.blur()
      }
    })
    wrapper.appendChild(input)
    wrapper.appendChild(el('span', 'unit', 'cm'))
    parent.appendChild(wrapper)
    return input
  }

  function buildControls() {
    controls.classList.add('big')

    trackInput = addTrackInput(controls)

    cartInput = addNumberInput(
      controls,
      'Cart mass',
      CART_MIN,
      CART_MAX,
      cartMass,
      ' kg',
      (v) => {
        cartMass = v
        updateReadout()
      }
    )

    loadInput = addNumberInput(
      controls,
      'Load mass',
      LOAD_MIN,
      LOAD_MAX,
      loadMass,
      ' kg',
      (v) => {
        loadMass = v
        updateReadout()
      }
    )

    releaseBtn = el('button', null, 'Release')
    releaseBtn.type = 'button'
    releaseBtn.title = 'Release the cart or pause the run'
    releaseBtn.addEventListener('click', toggleRun)
    controls.appendChild(releaseBtn)

    resetBtn = el('button', null, 'Reset')
    resetBtn.type = 'button'
    resetBtn.title = 'Put the cart back at the start'
    resetBtn.addEventListener('click', resetRun)
    controls.appendChild(resetBtn)

    controls.appendChild(el('span', 'spacer'))
    readout = el('span', 'readout', '')
    controls.appendChild(readout)

    syncButton()
    updateReadout()
  }

  function syncButton() {
    if (!releaseBtn) return
    if (dragging) {
      releaseBtn.textContent = 'Held'
      releaseBtn.disabled = true
      releaseBtn.classList.remove('active')
      return
    }
    releaseBtn.disabled = false
    releaseBtn.textContent = running
      ? 'Pause'
      : started && !finished
        ? 'Resume'
        : 'Release'
    releaseBtn.classList.toggle('active', running)
  }

  function resetRun() {
    if (dragging) {
      dragging = false
      if (p.canvas && dragPointerId != null) {
        try {
          p.canvas.releasePointerCapture(dragPointerId)
        } catch (e) {}
      }
      dragPointerId = null
      if (p.canvas) p.canvas.style.cursor = 'default'
    }
    running = false
    started = false
    finished = false
    time = 0
    distance = 0
    speed = 0
    dragAccel = 0
    syncButton()
    updateReadout()
  }

  function toggleRun() {
    if (dragging) return
    if (running) {
      running = false
    } else if (finished) {
      time = 0
      distance = 0
      speed = 0
      finished = false
      started = true
      running = true
    } else if (!started) {
      time = 0
      finished = false
      started = true
      running = true
    } else {
      running = true
    }
    syncButton()
    updateReadout()
  }

  // ------------------------------------------------------------- drag input
  function beginDrag(e, wx, wy) {
    if (!overCart(wx, wy)) return false
    dragging = true
    finished = false
    dragPointerId = e.pointerId
    dragGrabOffset = wx - cartX()
    dragTarget = distance
    dragAccel = 0
    running = false
    time = 0
    if (p.canvas) {
      try {
        p.canvas.setPointerCapture(e.pointerId)
      } catch (err) {}
      p.canvas.style.cursor = 'grabbing'
    }
    syncButton()
    updateReadout()
    return true
  }

  function endDrag() {
    if (!dragging) return
    dragging = false
    if (p.canvas && dragPointerId != null) {
      try {
        p.canvas.releasePointerCapture(dragPointerId)
      } catch (e) {}
    }
    dragPointerId = null
    if (p.canvas) p.canvas.style.cursor = 'default'
    dragAccel = 0
    time = 0
    started = true
    finished = false
    running = true
    if (distance >= usable() - 1e-6) {
      distance = usable()
      speed = 0
      running = false
      finished = true
    }
    syncButton()
    updateReadout()
  }

  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const w = pointerWorld(e)
    if (beginDrag(e, w.x, w.y)) e.preventDefault()
  }

  function onPointerMove(e) {
    if (dragging && e.pointerId === dragPointerId) {
      const w = pointerWorld(e)
      dragTarget = (w.x - dragGrabOffset - cartStartX()) / TRACK_SCALE
      e.preventDefault()
      return
    }
    if (!dragging) {
      const w = pointerWorld(e)
      if (p.canvas) {
        p.canvas.style.cursor = overCart(w.x, w.y) ? 'grab' : 'default'
      }
    }
  }

  function onPointerUp(e) {
    if (!dragging || e.pointerId !== dragPointerId) return
    e.preventDefault()
    endDrag()
  }

  function onPointerLeave() {
    if (!dragging && p.canvas) p.canvas.style.cursor = 'default'
  }

  function updateReadout() {
    if (!readout) return
    const status = finished
      ? 'Finished'
      : dragging
        ? 'Held'
        : running
          ? 'Running'
          : started
            ? 'Paused'
            : 'Ready'
    readout.textContent =
      `${status} · d = ${fmt(Math.max(0, usable() - distance), 2)} m` +
      ` · a = ${fmt(currentAccel(), 2)} m/s²` +
      ` · F_net = ${fmt(currentNetForce(), 2)} N`
  }

  // ---------------------------------------------------------------- update
  function update(dt) {
    if (dragging) {
      const aSpring = clamp(
        DRAG_OMEGA * DRAG_OMEGA * (dragTarget - distance) -
          DRAG_DAMPING * DRAG_OMEGA * speed,
        -DRAG_MAX_ACCEL,
        DRAG_MAX_ACCEL
      )
      const k = 1 - Math.exp(-dt / DRAG_ACCEL_TAU)
      dragAccel += (aSpring - dragAccel) * k

      const atLeft = distance <= 1e-6
      const atRight = distance >= usable() - 1e-6
      if (
        (atLeft && dragAccel < 0 && speed <= 0) ||
        (atRight && dragAccel > 0 && speed >= 0)
      ) {
        dragAccel = 0
      }

      speed = clamp(speed + dragAccel * dt, -MAX_SPEED, MAX_SPEED)
      distance += speed * dt
      if (distance < 0) {
        distance = 0
        if (speed < 0) speed = 0
      } else if (distance > usable()) {
        distance = usable()
        if (speed > 0) speed = 0
      }
      return
    }

    if (!running) return
    time += dt
    speed += accel() * dt
    distance += speed * dt

    if (distance <= 0) {
      distance = 0
      if (speed < 0) speed = 0
    }
    if (distance >= usable()) {
      distance = usable()
      speed = 0
      running = false
      finished = true
      syncButton()
    }
  }

  // ---------------------------------------------------------------- render
  function drawArrow(x1, y1, x2, y2, color) {
    const len = Math.hypot(x2 - x1, y2 - y1)
    if (len < 2) return
    p.stroke(...color)
    p.strokeWeight(3)
    p.line(x1, y1, x2, y2)
    const a = Math.atan2(y2 - y1, x2 - x1)
    const hl = clamp(len * 0.3, 7, 12)
    p.noStroke()
    p.fill(...color)
    p.triangle(
      x2,
      y2,
      x2 - Math.cos(a - 0.45) * hl,
      y2 - Math.sin(a - 0.45) * hl,
      x2 - Math.cos(a + 0.45) * hl,
      y2 - Math.sin(a + 0.45) * hl
    )
  }

  function drawCard(x, label, value, sub) {
    p.noStroke()
    p.fill(31, 41, 55, 12)
    p.rect(x + 2, CARD.y + 3, CARD.w, CARD.h, 8)
    p.fill(...C.card)
    p.rect(x, CARD.y, CARD.w, CARD.h, 8)
    p.noFill()
    p.stroke(...C.line)
    p.strokeWeight(1.2)
    p.rect(x, CARD.y, CARD.w, CARD.h, 8)

    p.noStroke()
    p.fill(...C.muted)
    p.textSize(10)
    p.textAlign(p.LEFT, p.TOP)
    p.text(label, x + 14, CARD.y + 6)

    p.fill(...C.ink)
    p.textSize(22)
    p.text(value, x + 14, CARD.y + 18)

    p.fill(...C.faint)
    p.textSize(9)
    p.text(sub, x + 14, CARD.y + 46)
  }

  function drawCards() {
    const a = currentAccel()
    const f = currentNetForce()
    const fSystem = (cartMass + loadMass) * a
    const aDir = a > 0.005 ? ' →' : a < -0.005 ? ' ←' : ''
    const fDir = f > 0.005 ? ' →' : f < -0.005 ? ' ←' : ''
    drawCard(CARD_X[0], 'TIME', `${fmt(time, 2)} s`, 'from release to the end')
    drawCard(
      CARD_X[1],
      'ACCELERATION',
      `${fmt(Math.abs(a), 2)} m/s²${aDir}`,
      'current acceleration'
    )
    drawCard(
      CARD_X[2],
      'NET FORCE ON CART',
      `${fmt(Math.abs(f), 2)} N${fDir}`,
      'current net force'
    )
    drawCard(
      CARD_X[3],
      'NET FORCE ON SYSTEM',
      `${fmt(Math.abs(fSystem), 2)} N`,
      'cart + load'
    )
  }

  function drawFloor() {
    p.stroke(...C.line)
    p.strokeWeight(1.5)
    p.line(20, FLOOR_Y, W - 20, FLOOR_Y)

    p.stroke(...C.faint)
    p.strokeWeight(1.2)
    for (let x = 30; x < W - 30; x += 40) {
      p.line(x, FLOOR_Y + 6, x + 16, FLOOR_Y + 6)
    }
  }

  function drawTrack() {
    const right = railRight()
    const railTop = railY()
    const pulley = pulleyY()

    // supports
    p.fill(...C.steel)
    p.noStroke()
    p.rect(RAIL_LEFT + 15, railTop + 8, 10, FLOOR_Y - railTop - 8)
    p.rect(right - 32, railTop + 8, 10, FLOOR_Y - railTop - 8)

    // rail
    p.fill(...C.rail)
    p.stroke(...C.railDark)
    p.strokeWeight(1.5)
    p.rect(RAIL_LEFT, railTop, right - RAIL_LEFT, 10, 2)

    // ruler ticks every 10 cm, with labels every 50 cm
    p.stroke(...C.faint)
    p.strokeWeight(1)
    const trackCm = Math.round(trackLength * 100)
    for (let cm = 0; cm <= trackCm; cm += 10) {
      const x = RAIL_LEFT + (cm / 100) * TRACK_SCALE
      const major = cm % 50 === 0
      p.line(x, railTop + 12, x, railTop + 12 + (major ? 6 : 4))
    }

    p.noStroke()
    p.fill(...C.muted)
    p.textSize(10)
    p.textAlign(p.CENTER, p.TOP)
    for (let cm = 0; cm <= trackCm; cm += 50) {
      const x = RAIL_LEFT + (cm / 100) * TRACK_SCALE
      if (right - x < 16) continue
      p.text(`${cm}`, x, railTop + 24)
    }
    p.textAlign(p.RIGHT, p.TOP)
    p.text('cm', right, railTop + 24)

    // side support beam: rail end up to the pulley axle
    p.stroke(...C.steelDark)
    p.strokeWeight(4)
    p.line(right - 1, railTop + 4, pulleyX(), pulley)

    // end stop on the pulley side of the rail
    p.noStroke()
    p.fill(...C.steelDark)
    p.rect(right - 4, railTop - 1, 10, 5, 1)
    p.fill(...C.steelDark)
    p.stroke(...C.ink)
    p.strokeWeight(1)
    p.rect(right, railTop - 22, 5, 25, 1)
  }

  function drawPulley() {
    const x = pulleyX()
    const y = pulleyY()
    const angle = (distance * TRACK_SCALE) / PULLEY_R

    p.fill(226, 232, 240)
    p.stroke(...C.steelDark)
    p.strokeWeight(1.5)
    p.circle(x, y, PULLEY_R * 2)
    p.noFill()
    p.stroke(...C.steel)
    p.strokeWeight(2)
    p.circle(x, y, PULLEY_R * 1.45)

    // spokes
    p.stroke(...C.steelDark)
    p.strokeWeight(1.2)
    for (let i = 0; i < 6; i++) {
      const a = angle + (i * Math.PI) / 3
      p.line(
        x + Math.cos(a) * 3,
        y + Math.sin(a) * 3,
        x + Math.cos(a) * (PULLEY_R - 3),
        y + Math.sin(a) * (PULLEY_R - 3)
      )
    }
    p.fill(...C.steelDark)
    p.noStroke()
    p.circle(x, y, 4)

    p.fill(...C.muted)
    p.textSize(10)
    p.textAlign(p.LEFT, p.CENTER)
    p.text('massless pulley', x + PULLEY_R + 6, y - 1)
  }

  function drawString() {
    const cx = cartX() + CART_W / 2
    const topY = pulleyY() - PULLEY_R
    const rightX = pulleyX() + PULLEY_R

    p.stroke(...C.string)
    p.strokeWeight(1.8)
    p.line(cx, topY, pulleyX(), topY)
    p.noFill()
    p.arc(pulleyX(), pulleyY(), PULLEY_R * 2, PULLEY_R * 2, -p.HALF_PI, 0)
    p.line(rightX, pulleyY(), loadX(), loadTop() + 2)
  }

  function drawCart() {
    const cx = cartX()
    const top = cartBodyTop()
    const bottom = cartBodyBottom()
    const angle = (distance * TRACK_SCALE) / WHEEL_R

    // wheels
    for (const dx of [-WHEEL_DX, WHEEL_DX]) {
      p.fill(...C.steelDark)
      p.stroke(...C.steelDark)
      p.strokeWeight(1)
      p.circle(cx + dx, railY() - WHEEL_R, WHEEL_R * 2)
      p.noStroke()
      p.fill(...C.steel)
      p.circle(cx + dx, railY() - WHEEL_R, WHEEL_R)
      p.fill(...C.steelDark)
      p.circle(
        cx + dx + Math.cos(angle) * 1.5,
        railY() - WHEEL_R + Math.sin(angle) * 1.5,
        2
      )
    }

    // body
    p.fill(...C.cartLight)
    p.stroke(...C.cartDark)
    p.strokeWeight(1.5)
    p.rect(cx - CART_W / 2, top, CART_W, bottom - top, 3)

    p.stroke(...C.cartDark)
    p.strokeWeight(0.8)
    p.line(cx - CART_W / 2 + 4, top + 3, cx + CART_W / 2 - 4, top + 3)

    p.noStroke()
    p.fill(...C.cartDark)
    p.textSize(12)
    p.textAlign(p.CENTER, p.CENTER)
    p.text(`${formatMass(cartMass)} kg`, cx, bottom - 6)

    // tow eyelet at the pulley's top tangent
    p.fill(...C.steelDark)
    p.noStroke()
    p.circle(cx + CART_W / 2, pulleyY() - PULLEY_R, 4)
  }

  function drawLoad() {
    const x = loadX()
    const y = loadTop()

    p.fill(31, 41, 55, 12)
    p.noStroke()
    p.ellipse(x, FLOOR_Y + 2, LOAD_W + 12, 8)

    p.fill(...C.loadLight)
    p.stroke(...C.loadDark)
    p.strokeWeight(1.5)
    p.rect(x - LOAD_W / 2, y, LOAD_W, LOAD_H, 3)

    p.stroke(...C.loadDark)
    p.strokeWeight(0.8)
    p.line(x - LOAD_W / 2 + 5, y + 5, x + LOAD_W / 2 - 5, y + 5)
    p.line(x - LOAD_W / 2 + 5, y + LOAD_H - 5, x + LOAD_W / 2 - 5, y + LOAD_H - 5)

    p.fill(...C.loadDark)
    p.noStroke()
    p.textSize(12)
    p.textAlign(p.CENTER, p.CENTER)
    p.text(`${formatMass(loadMass)} kg`, x, y + LOAD_H / 2)

    // hook at the top
    p.stroke(...C.steelDark)
    p.strokeWeight(1.5)
    p.line(x, y, x, y - 6)
    p.fill(...C.steelDark)
    p.circle(x, y - 7, 4)
  }

  function drawForces() {
    const { tension, hand, held, push } = forceState()
    const refT = Math.max(0.1, loadMass * G)
    const tLen = tension > 0.05 ? clamp((34 * tension) / refT, 8, 56) : 0
    const pushLen = push > 0.05 ? clamp((34 * push) / refT, 0, 56) : 0
    const holdLen = held && hand < 0 ? clamp((34 * -hand) / refT, 0, 56) : 0
    if (!held || hand > 0.2) holdVisible = false
    else if (hand < -0.05) holdVisible = true
    const showHold = holdVisible && holdLen > 2
    const nLen = 34
    const gLen = 34

    // Cart free-body diagram, above the cart
    const cx = cartX()
    const cy = cartBodyTop() - 58

    drawArrow(cx, cy, cx, cy - nLen, C.applied)
    drawArrow(cx, cy, cx, cy + gLen, C.gravity)
    if (tLen > 2) drawArrow(cx, cy, cx + tLen, cy, C.tension)
    if (showHold) drawArrow(cx, cy, cx - holdLen, cy, C.muted)
    if (pushLen > 2) drawArrow(cx, cy, cx - pushLen, cy, C.push)

    p.noStroke()
    p.textSize(12)

    p.fill(...C.applied)
    p.textAlign(p.LEFT, p.TOP)
    p.text('F_N', cx + 6, cy - nLen + 4)

    p.fill(...C.gravity)
    p.textAlign(p.LEFT, p.BOTTOM)
    p.text('F_g', cx + 6, cy + gLen - 4)

    if (tLen > 2) {
      p.fill(...C.tension)
      p.textAlign(p.LEFT, p.CENTER)
      p.text('F_T', cx + tLen + 5, cy - 5)
    }

    if (showHold) {
      p.fill(...C.muted)
      p.textAlign(p.RIGHT, p.CENTER)
      p.text('F_hold', cx - holdLen - 5, cy - 5)
    }

    if (pushLen > 2) {
      p.fill(...C.push)
      p.textAlign(p.RIGHT, p.CENTER)
      p.text('F_push', cx - pushLen - 5, cy - 5)
    }

    p.fill(0)
    p.noStroke()
    p.circle(cx, cy, 6)

    // Load free-body diagram, to the right of the load
    const lx = loadX() + LOAD_W / 2 + 45
    const ly = loadTop() + LOAD_H / 2
    const lG = 34

    if (tLen > 2) {
      drawArrow(lx, ly, lx, ly - tLen, C.tension)
      p.noStroke()
      p.textSize(12)
      p.fill(...C.tension)
      p.textAlign(p.LEFT, p.CENTER)
      p.text('F_T', lx + 6, ly - tLen / 2)
    }

    drawArrow(lx, ly, lx, ly + lG, C.gravity)

    p.noStroke()
    p.textSize(12)
    p.fill(...C.gravity)
    p.textAlign(p.LEFT, p.CENTER)
    p.text('F_g', lx + 6, ly + lG / 2)

    p.fill(0)
    p.noStroke()
    p.circle(lx, ly, 6)
  }

  // ---------------------------------------------------------------- setup
  function resize() {
    if (!stage) return
    p.resizeCanvas(stage.clientWidth, stage.clientHeight)
  }

  p.setup = () => {
    stage = document.getElementById('stage')
    controls = document.getElementById('controls')
    buildControls()
    p.createCanvas(stage.clientWidth, stage.clientHeight)
    p.canvas.style.touchAction = 'pan-y'
    p.canvas.addEventListener('pointerdown', onPointerDown)
    p.canvas.addEventListener('pointermove', onPointerMove)
    p.canvas.addEventListener('pointerup', onPointerUp)
    p.canvas.addEventListener('pointercancel', onPointerUp)
    p.canvas.addEventListener('pointerleave', onPointerLeave)
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stage)
    window.addEventListener('keydown', (e) => {
      const tag = e.target && e.target.tagName
      if (tag === 'INPUT' || tag === 'BUTTON' || tag === 'SELECT' || tag === 'TEXTAREA') return
      if (e.key === ' ') {
        toggleRun()
        e.preventDefault()
      } else if (e.key === 'r' || e.key === 'R') {
        resetRun()
      }
    })
    if (document.fonts && document.fonts.load) {
      document.fonts
        .load('20px "Patrick Hand"')
        .then(() => {
          handReady = true
        })
        .catch(() => {})
    }
  }

  p.windowResized = resize

  p.draw = () => {
    const dt = clamp(p.deltaTime, 0, 50) / 1000
    update(dt)

    const s = Math.min(p.width / W, p.height / H)
    const ox = (p.width - W * s) / 2
    const oy = (p.height - H * s) / 2

    p.textFont(handReady ? 'Patrick Hand' : 'sans-serif')
    p.textStyle(p.NORMAL)
    p.background(...C.paper)

    p.push()
    p.translate(ox, oy)
    p.scale(s)

    drawCards()
    drawFloor()
    drawTrack()
    drawPulley()
    drawString()
    drawCart()
    drawLoad()
    drawForces()
    p.pop()

    updateReadout()
  }
}
