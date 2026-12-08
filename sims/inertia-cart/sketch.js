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
  const PULLEY_GAP = 37.5
  const STRING_OFFSET = 2 * WHEEL_R + CART_H / 2
  const DEFAULT_TRACK = 1.0
  const UPPER_X = RAIL_LEFT + DEFAULT_TRACK * TRACK_SCALE
  const UPPER_Y = RAIL_BASE_Y

  const LOAD_W = 18.75
  const LOAD_H = 16.25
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
  let trackInput, angleInput, cartInput, loadInput
  let releaseBtn, resetBtn

  let trackLength = DEFAULT_TRACK
  let trackAngle = 0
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
  const theta = () => (trackAngle * Math.PI) / 180
  const trackDir = () => ({ x: Math.cos(theta()), y: -Math.sin(theta()) })
  const trackNormal = () => ({ x: -Math.sin(theta()), y: -Math.cos(theta()) })
  const trackUpper = () => ({ x: UPPER_X, y: UPPER_Y })
  const trackLower = () => {
    const u = trackDir()
    const len = trackLength * TRACK_SCALE
    return { x: UPPER_X - u.x * len, y: UPPER_Y - u.y * len }
  }
  const trackPoint = (alongPx) => {
    const l = trackLower()
    const u = trackDir()
    return { x: l.x + u.x * alongPx, y: l.y + u.y * alongPx }
  }
  const cartPathPx = () => CART_W / 2 + distance * TRACK_SCALE
  const cartPoint = () => trackPoint(cartPathPx())
  const cartX = () => cartPoint().x
  const pulleyCenter = () => {
    const u = trackDir()
    const n = trackNormal()
    const U = trackUpper()
    return {
      x:
        U.x +
        u.x * PULLEY_GAP +
        n.x * (STRING_OFFSET - PULLEY_R),
      y:
        U.y +
        u.y * PULLEY_GAP +
        n.y * (STRING_OFFSET - PULLEY_R)
    }
  }
  const pulleyX = () => pulleyCenter().x
  const pulleyY = () => pulleyCenter().y
  const loadX = () => pulleyCenter().x + PULLEY_R
  const loadStartTop = () =>
    FLOOR_Y - LOAD_H - LOAD_FLOOR_GAP - usable() * LOAD_SCALE
  const loadTop = () => loadStartTop() + distance * LOAD_SCALE

  const accel = () =>
    (loadMass * G - cartMass * G * Math.sin(theta())) / (cartMass + loadMass)
  const netForce = () => cartMass * accel()
  const currentAccel = () => {
    if (dragging) return dragAccel
    if (running) return accel()
    return 0
  }
  const currentNetForce = () => cartMass * currentAccel()

  function forceState() {
    const a = currentAccel()
    const s = Math.sin(theta())
    if (dragging) {
      const tension = loadMass * (G - a)
      const hand = cartMass * a + cartMass * G * s - tension
      return { a, tension, hand, held: true, push: 0 }
    }
    if (running) {
      const tension = cartMass * (G * s + a)
      return { a, tension, hand: 0, held: false, push: 0 }
    }
    if (finished) {
      const tension = loadMass * G
      return {
        a: 0,
        tension,
        hand: 0,
        held: false,
        push: cartMass * G * s - tension
      }
    }
    const tension = loadMass * G
    return {
      a: 0,
      tension,
      hand: cartMass * G * s - tension,
      held: true,
      push: 0
    }
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag)
    if (cls) n.className = cls
    if (text != null) n.textContent = text
    return n
  }

  function scheduleLiveReset(input) {
    if (input._resetTimer) window.clearTimeout(input._resetTimer)
    input._resetTimer = window.setTimeout(() => {
      input._resetTimer = null
      resetRun()
    }, 250)
  }

  function cancelLiveReset(input) {
    if (!input._resetTimer) return
    window.clearTimeout(input._resetTimer)
    input._resetTimer = null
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
    const c = cartPoint()
    const u = trackDir()
    const n = trackNormal()
    const dx = wx - c.x
    const dy = wy - c.y
    const along = dx * u.x + dy * u.y
    const normal = dx * n.x + dy * n.y
    const height = 2 * WHEEL_R + CART_H
    return (
      along >= -CART_W / 2 - 20 &&
      along <= CART_W / 2 + 20 &&
      normal >= -16 &&
      normal <= height + 16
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
    input.addEventListener('input', () => {
      const raw = parseFloat(input.value)
      if (!Number.isFinite(raw) || raw < min || raw > max) return
      const v = Number(raw.toPrecision(3))
      last = v
      onCommit(v)
      scheduleLiveReset(input)
    })
    input.addEventListener('change', () => {
      cancelLiveReset(input)
      let v = parseFloat(input.value)
      if (!Number.isFinite(v)) {
        input.value = formatMass(last)
        onCommit(last)
        resetRun()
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
    input.addEventListener('input', () => {
      const raw = parseFloat(input.value)
      if (!Number.isFinite(raw) || raw < 50 || raw > 100) return
      const cm = clamp(Math.round(raw), 50, 100)
      lastCm = cm
      trackLength = cm / 100
      scheduleLiveReset(input)
    })
    input.addEventListener('change', () => {
      cancelLiveReset(input)
      let cm = parseFloat(input.value)
      if (!Number.isFinite(cm)) {
        input.value = String(lastCm)
        trackLength = lastCm / 100
        resetRun()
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

  function addAngleInput(parent) {
    const wrapper = el('label')
    wrapper.appendChild(el('span', null, 'Track angle'))
    const input = el('input')
    let last = trackAngle
    input.type = 'number'
    input.min = '0'
    input.max = '90'
    input.step = '0.1'
    input.inputMode = 'decimal'
    input.value = last.toFixed(1)
    input.addEventListener('input', () => {
      const raw = parseFloat(input.value)
      if (!Number.isFinite(raw) || raw < 0 || raw > 90) return
      const v = clamp(Math.round(raw * 10) / 10, 0, 90)
      last = v
      trackAngle = v
      scheduleLiveReset(input)
    })
    input.addEventListener('change', () => {
      cancelLiveReset(input)
      let v = parseFloat(input.value)
      if (!Number.isFinite(v)) {
        input.value = last.toFixed(1)
        trackAngle = last
        resetRun()
        return
      }
      v = clamp(Math.round(v * 10) / 10, 0, 90)
      last = v
      input.value = v.toFixed(1)
      trackAngle = v
      resetRun()
    })
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        input.blur()
      }
    })
    wrapper.appendChild(input)
    wrapper.appendChild(el('span', 'unit', '°'))
    parent.appendChild(wrapper)
    return input
  }

  function buildControls() {
    controls.classList.add('big')

    trackInput = addTrackInput(controls)
    angleInput = addAngleInput(controls)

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
    const c = cartPoint()
    const u = trackDir()
    dragGrabOffset = (wx - c.x) * u.x + (wy - c.y) * u.y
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
      const lower = trackLower()
      const u = trackDir()
      const along =
        (w.x - lower.x) * u.x + (w.y - lower.y) * u.y
      dragTarget = (along - dragGrabOffset - CART_W / 2) / TRACK_SCALE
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
      if (accel() < 0) {
        running = false
        finished = true
        syncButton()
      }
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
    const aDir = a > 0.005 ? ' up' : a < -0.005 ? ' down' : ''
    const fDir = f > 0.005 ? ' up' : f < -0.005 ? ' down' : ''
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
    const lower = trackLower()
    const upper = trackUpper()
    const u = trackDir()
    const n = trackNormal()
    const len = trackLength * TRACK_SCALE
    const mid = { x: (lower.x + upper.x) / 2, y: (lower.y + upper.y) / 2 }

    // vertical supports under the two rail ends
    p.fill(...C.steel)
    p.noStroke()
    p.rect(lower.x - 5, lower.y + 8, 10, FLOOR_Y - lower.y - 8)
    p.rect(upper.x - 5, upper.y + 8, 10, FLOOR_Y - upper.y - 8)

    // rail
    p.push()
    p.translate(mid.x, mid.y)
    p.rotate(-theta())
    p.fill(...C.rail)
    p.stroke(...C.railDark)
    p.strokeWeight(1.5)
    p.rect(-len / 2, -5, len, 10, 2)
    p.pop()

    // 10 cm ticks, labelled every 50 cm
    const trackCm = Math.round(trackLength * 100)
    p.stroke(...C.faint)
    p.strokeWeight(1)
    for (let cm = 0; cm <= trackCm; cm += 10) {
      const q = trackPoint((cm / 100) * TRACK_SCALE)
      const major = cm % 50 === 0
      p.line(q.x, q.y, q.x + n.x * (major ? 8 : 5), q.y + n.y * (major ? 8 : 5))
    }

    p.noStroke()
    p.fill(...C.muted)
    p.textSize(10)
    p.textAlign(p.CENTER, p.BOTTOM)
    for (let cm = 0; cm <= trackCm; cm += 50) {
      const q = trackPoint((cm / 100) * TRACK_SCALE)
      p.text(`${cm}`, q.x + n.x * 16, q.y + n.y * 16)
    }
    p.textAlign(p.LEFT, p.BOTTOM)
    p.text('cm', upper.x + n.x * 16, upper.y + n.y * 16)

    // support arm from rail top to the pulley axle
    p.stroke(...C.steelDark)
    p.strokeWeight(4)
    p.line(upper.x, upper.y, pulleyX(), pulleyY())

    // end stop at the upper rail end
    p.push()
    p.translate(upper.x, upper.y)
    p.rotate(-theta())
    p.noStroke()
    p.fill(...C.steelDark)
    p.rect(-5, -22, 10, 25, 1)
    p.pop()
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
    const u = trackDir()
    const n = trackNormal()
    const cart = cartPoint()
    const center = pulleyCenter()
    const attach = {
      x: cart.x + u.x * (CART_W / 2) + n.x * STRING_OFFSET,
      y: cart.y + u.y * (CART_W / 2) + n.y * STRING_OFFSET
    }
    const tangent = {
      x: center.x + n.x * PULLEY_R,
      y: center.y + n.y * PULLEY_R
    }
    const start = Math.atan2(n.y, n.x)

    p.stroke(...C.string)
    p.strokeWeight(1.8)
    p.line(attach.x, attach.y, tangent.x, tangent.y)
    p.noFill()
    p.arc(
      center.x,
      center.y,
      PULLEY_R * 2,
      PULLEY_R * 2,
      start,
      0
    )
    p.line(center.x + PULLEY_R, center.y, loadX(), loadTop() + 2)
  }

  function drawCart() {
    const cart = cartPoint()
    const spin = (distance * TRACK_SCALE) / WHEEL_R
    const bodyTop = -2 * WHEEL_R - CART_H

    p.push()
    p.translate(cart.x, cart.y)
    p.rotate(-theta())

    // wheels
    for (const dx of [-WHEEL_DX, WHEEL_DX]) {
      p.fill(...C.steelDark)
      p.stroke(...C.steelDark)
      p.strokeWeight(1)
      p.circle(dx, -WHEEL_R, WHEEL_R * 2)
      p.noStroke()
      p.fill(...C.steel)
      p.circle(dx, -WHEEL_R, WHEEL_R)
      p.fill(...C.steelDark)
      p.circle(
        dx + Math.cos(spin) * 1.5,
        -WHEEL_R + Math.sin(spin) * 1.5,
        2
      )
    }

    // body
    p.fill(...C.cartLight)
    p.stroke(...C.cartDark)
    p.strokeWeight(1.5)
    p.rect(-CART_W / 2, bodyTop, CART_W, CART_H, 3)

    p.stroke(...C.cartDark)
    p.strokeWeight(0.8)
    p.line(-CART_W / 2 + 4, bodyTop + 3, CART_W / 2 - 4, bodyTop + 3)

    p.noStroke()
    p.fill(...C.cartDark)
    p.textSize(12)
    p.textAlign(p.CENTER, p.CENTER)
    p.text(`${formatMass(cartMass)} kg`, 0, bodyTop + CART_H - 8)

    // tow eyelet at the cart mid-height
    p.fill(...C.steelDark)
    p.noStroke()
    p.circle(CART_W / 2, -STRING_OFFSET, 4)
    p.pop()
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
    p.textSize(10)
    p.textAlign(p.LEFT, p.CENTER)
    p.text(`${formatMass(loadMass)} kg`, x + LOAD_W / 2 + 4, y + LOAD_H / 2)

    // hook at the top
    p.stroke(...C.steelDark)
    p.strokeWeight(1.5)
    p.line(x, y, x, y - 6)
    p.fill(...C.steelDark)
    p.circle(x, y - 7, 4)
  }

  function drawForces() {
    const { tension, hand, held, push } = forceState()
    const u = trackDir()
    const n = trackNormal()
    const cart = cartPoint()
    const maxF = Math.max(
      1e-6,
      cartMass * G,
      loadMass * G,
      tension,
      Math.abs(hand),
      Math.abs(push)
    )
    const px = 34 / maxF
    const tLen = tension * px
    const nLen = cartMass * G * Math.cos(theta()) * px
    const gCart = cartMass * G * px
    const gLoad = loadMass * G * px

    // Cart free-body diagram, offset above the cart along the track normal
    const cx = cart.x + n.x * (2 * WHEEL_R + CART_H + 58)
    const cy = cart.y + n.y * (2 * WHEEL_R + CART_H + 58)
    if (nLen > 1) {
      drawArrow(cx, cy, cx + n.x * nLen, cy + n.y * nLen, C.applied)
    }
    drawArrow(cx, cy, cx, cy + gCart, C.gravity)
    if (tLen > 1) {
      drawArrow(cx, cy, cx + u.x * tLen, cy + u.y * tLen, C.tension)
    }
    if (held && Math.abs(hand) > 0.05) {
      const dir = Math.sign(hand)
      drawArrow(
        cx,
        cy,
        cx + u.x * Math.abs(hand) * px * dir,
        cy + u.y * Math.abs(hand) * px * dir,
        C.muted
      )
    }
    if (Math.abs(push) > 0.05) {
      const dir = Math.sign(push)
      drawArrow(
        cx,
        cy,
        cx + u.x * Math.abs(push) * px * dir,
        cy + u.y * Math.abs(push) * px * dir,
        C.push
      )
    }

    p.noStroke()
    p.textSize(12)
    if (nLen > 1) {
      p.fill(...C.applied)
      p.textAlign(p.LEFT, p.BOTTOM)
      p.text('F_N', cx + n.x * nLen + 6, cy + n.y * nLen - 2)
    }

    p.fill(...C.gravity)
    p.textAlign(p.LEFT, p.TOP)
    p.text('F_g', cx + 6, cy + gCart + 2)

    if (tLen > 1) {
      p.fill(...C.tension)
      p.textAlign(p.LEFT, p.CENTER)
      p.text(
        'F_T',
        cx + u.x * tLen + n.x * 5,
        cy + u.y * tLen + n.y * 5
      )
    }

    if (held && Math.abs(hand) > 0.05) {
      const dir = Math.sign(hand)
      p.fill(...C.muted)
      p.textAlign(dir > 0 ? p.LEFT : p.RIGHT, p.CENTER)
      p.text(
        'F_hold',
        cx + u.x * Math.abs(hand) * px * dir - n.x * 5,
        cy + u.y * Math.abs(hand) * px * dir - n.y * 5
      )
    }

    if (Math.abs(push) > 0.05) {
      const dir = Math.sign(push)
      p.fill(...C.push)
      p.textAlign(dir > 0 ? p.LEFT : p.RIGHT, p.CENTER)
      p.text(
        'F_push',
        cx + u.x * Math.abs(push) * px * dir - n.x * 5,
        cy + u.y * Math.abs(push) * px * dir - n.y * 5
      )
    }

    p.fill(0)
    p.noStroke()
    p.circle(cx, cy, 6)

    // Load free-body diagram, beside the hanging load
    const lx = loadX() + LOAD_W / 2 + 45
    const ly = loadTop() + LOAD_H / 2

    if (tLen > 1) {
      drawArrow(lx, ly, lx, ly - tLen, C.tension)
      p.noStroke()
      p.textSize(12)
      p.fill(...C.tension)
      p.textAlign(p.LEFT, p.CENTER)
      p.text('F_T', lx + 6, ly - tLen / 2)
    }

    drawArrow(lx, ly, lx, ly + gLoad, C.gravity)

    p.noStroke()
    p.textSize(12)
    p.fill(...C.gravity)
    p.textAlign(p.LEFT, p.CENTER)
    p.text('F_g', lx + 6, ly + gLoad / 2)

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
