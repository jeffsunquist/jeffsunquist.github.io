// Inertia Bus — a Matter.js ragdoll standing in a bus that brakes to a stop.
//
// The bus and the ragdoll share the same initial velocity. The bus body is a
// set of kinematic collision surfaces (floor, walls, seats), so the ragdoll
// feels the floor friction and the front wall. The camera follows the bus.
// Braking decelerates the bus; the passenger keeps moving forward. If the bus
// reaches the wall while still moving, the wall stops it abruptly and throws
// the ragdoll toward the front.

export default function sketch(p) {
  const { Engine, World, Bodies, Body, Composite, Constraint, Events } = Matter

  // ---------------------------------------------------------------- world
  const W = 960
  const H = 640
  const PX_PER_M = 80
  const STEP = 1 / 60

  // 10 m city bus. The shell is 2.9 m tall with 0.25 m ground clearance.
  const BUS_LEN = 10 * PX_PER_M
  const BUS_HALF = BUS_LEN / 2
  const BUS_TOP = 324
  const BUS_BOTTOM = 556
  const FLOOR_Y = 548
  const FLOOR_TOP = FLOOR_Y - 5
  const ROOF_Y = 356
  const GROUND_Y = 580
  const WALL_TOP = 300
  const WALL_GAP_SECONDS = 5
  const CAM_LOOK = 0

  // 0.45 m seat height, 0.50 m pan depth, 0.75 m back above the pan.
  const SEAT_XS = [-320, -240, -160, -80]
  const SEAT_PAN_TOP = FLOOR_TOP - 36
  const SEAT_PAN_H = 8
  const SEAT_PAN_Y = SEAT_PAN_TOP + SEAT_PAN_H / 2
  const SEAT_BACK_W = 8
  const SEAT_BACK_H = 60
  const SEAT_BACK_Y = SEAT_PAN_TOP - SEAT_BACK_H / 2
  const SHOULDER_X = 18
  const HIP_X = 14

  const SPEED_MIN = 1
  const SPEED_MAX = 30
  const BRAKE_MIN = 1
  const BRAKE_MAX = 8
  const START_SPEED = 8
  const START_BRAKE = 4
  const BRAKE_RAMP_TIME = 0.25
  const GRAPH_DURATION = 10
  const GRAPH_MAX_V = 30
  const GRAPH_SAMPLE_DT = 0.05

  // --------------------------------------------------------------- colour
  const C = {
    ink: [31, 41, 55],
    muted: [107, 114, 128],
    faint: [156, 163, 175],
    line: [203, 213, 225],
    paper: [251, 251, 253],
    sky: [232, 240, 254],
    road: [203, 213, 225],
    roadDark: [148, 163, 184],
    bus: [250, 204, 21],
    busDark: [180, 120, 15],
    busGlass: [191, 219, 254],
    busInterior: [254, 249, 195],
    seat: [147, 197, 253],
    seatDark: [59, 130, 246],
    wall: [148, 163, 184],
    wallDark: [71, 85, 105],
    skin: [245, 208, 174],
    hair: [92, 64, 51],
    shirt: [239, 68, 68],
    shirtDark: [185, 28, 28],
    pants: [30, 64, 175],
    shoe: [51, 65, 85],
    speed: [11, 87, 208],
    brake: [220, 38, 38]
  }

  // ---------------------------------------------------------------- state
  let stage, controls
  let speedInput, speedVal, brakeInput, brakeVal
  let goBtn, brakeBtn, resetBtn
  let view = { s: 1, ox: 0, oy: 0 }

  let engine, world
  let busBodies = []
  let ragdoll = { bodies: [], parts: [], constraints: [] }
  let seatedRagdoll = { bodies: [], parts: [], constraints: [] }

  let busX = 0
  let wallX = BUS_HALF + WALL_GAP_SECONDS * START_SPEED * PX_PER_M
  let busVel = 0
  let speed = START_SPEED
  let brake = START_BRAKE
  let status = 'ready' // ready | driving | braking | stopped | impact
  let impactFlash = 0
  let brakeRamp = 0
  let stepAccumulator = 0
  let restTimer = 0
  let wallBounceCooldown = 0
  let handReady = false
  let graph = { t: 0, bus: [], passenger: [], lastSample: -1 }

  // -------------------------------------------------------------- helpers
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
  const fmt = (v, d = 1) => v.toFixed(d)
  const busSpeed = () => busVel / PX_PER_M
  function updateWallDistance() {
    wallX = BUS_HALF + WALL_GAP_SECONDS * speed * PX_PER_M
  }
  const manSpeed = () => {
    let mass = 0
    let momentum = 0
    for (const body of ragdoll.bodies) {
      if (body.isStatic) continue
      mass += body.mass
      // Matter velocities are px per 60 Hz step; busVel is px per second.
      momentum += body.mass * (busVel + body.velocity.x * (1 / STEP))
    }
    return mass ? Math.abs(momentum / mass) / PX_PER_M : Math.abs(busVel) / PX_PER_M
  }

  function clearGraph() {
    graph = { t: 0, bus: [], passenger: [], lastSample: -1 }
  }

  function recordGraphSample(force = false) {
    if (status === 'ready') return
    if (graph.t > GRAPH_DURATION) return
    if (!force && graph.t - graph.lastSample < GRAPH_SAMPLE_DT) return
    graph.bus.push({ t: graph.t, v: Math.abs(busSpeed()) })
    graph.passenger.push({ t: graph.t, v: manSpeed() })
    graph.lastSample = graph.t
  }

  // ------------------------------------------------------------ rough ink
  // Hand-drawn line work: every stroke is drawn twice with a small, seeded
  // wobble. Seeds stay fixed per object, so nothing shimmers while the scene
  // scrolls.
  const ROUGH = 1.1

  function hash(n) {
    const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
    return s - Math.floor(s)
  }

  const jit = (seed, amp) => (hash(seed) - 0.5) * 2 * amp

  function roughLine(x1, y1, x2, y2, seed = 0, amp = ROUGH) {
    const dx = x2 - x1
    const dy = y2 - y1
    const len = Math.hypot(dx, dy) || 1
    const nx = -dy / len
    const ny = dx / len
    p.noFill()
    for (let pass = 0; pass < 2; pass++) {
      const s = seed + pass * 37.1
      const bow = jit(s, amp * 1.7)
      const ox = jit(s + 3.1, amp * 0.55)
      const oy = jit(s + 7.3, amp * 0.55)
      p.beginShape()
      p.vertex(x1 + ox, y1 + oy)
      p.quadraticVertex(
        (x1 + x2) / 2 + nx * bow,
        (y1 + y2) / 2 + ny * bow,
        x2 + ox,
        y2 + oy
      )
      p.endShape()
    }
  }

  function roughRect(x, y, w, h, seed = 0, amp = ROUGH) {
    roughLine(x, y, x + w, y, seed + 1, amp)
    roughLine(x + w, y, x + w, y + h, seed + 2, amp)
    roughLine(x + w, y + h, x, y + h, seed + 3, amp)
    roughLine(x, y + h, x, y, seed + 4, amp)
  }

  function loopPoints(w, h, seed = 0, amp = ROUGH, n = 28) {
    const pts = []
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2
      const k = jit(seed + i * 1.7, amp)
      pts.push({
        x: Math.cos(a) * (w / 2 + k),
        y: Math.sin(a) * (h / 2 + k)
      })
    }
    return pts
  }

  function strokeLoop(pts, cx, cy, seed = 0, amp = ROUGH) {
    p.noFill()
    for (let pass = 0; pass < 2; pass++) {
      p.beginShape()
      for (let i = 0; i < pts.length; i++) {
        const q = pts[i]
        const s = seed + i * 2.3 + pass * 11.7
        p.vertex(
          cx + q.x + jit(s, amp * 0.45),
          cy + q.y + jit(s + 5.1, amp * 0.45)
        )
      }
      p.endShape(p.CLOSE)
    }
  }

  function roughEllipse(cx, cy, w, h, seed = 0, amp = ROUGH, n = 28) {
    strokeLoop(loopPoints(w, h, seed, amp, n), cx, cy, seed, amp)
  }

  function roundedPoints(w, h, rad, seed = 0, amp = ROUGH, per = 4) {
    const pts = []
    const hw = w / 2
    const hh = h / 2
    const corners = [
      [hw - rad, -hh + rad, Math.PI * 1.5, Math.PI * 2],
      [hw - rad, hh - rad, 0, Math.PI * 0.5],
      [-hw + rad, hh - rad, Math.PI * 0.5, Math.PI],
      [-hw + rad, -hh + rad, Math.PI, Math.PI * 1.5]
    ]
    for (const [cx, cy, a0, a1] of corners) {
      for (let i = 0; i <= per; i++) {
        const a = a0 + (a1 - a0) * (i / per)
        const k = jit(seed + pts.length * 1.7, amp)
        pts.push({
          x: cx + Math.cos(a) * (rad + k),
          y: cy + Math.sin(a) * (rad + k)
        })
      }
    }
    return pts
  }

  function roughRoundedRect(x, y, w, h, rad, seed = 0, amp = ROUGH) {
    const pts = roundedPoints(w, h, rad, seed, amp)
    strokeLoop(pts, x + w / 2, y + h / 2, seed, amp)
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag)
    if (cls) n.className = cls
    if (text != null) n.textContent = text
    return n
  }

  function addSlider(parent, label, min, max, step, value, digits, unit, onInput) {
    const wrap = el('label')
    wrap.appendChild(el('span', null, label))
    const input = el('input')
    input.type = 'range'
    input.min = String(min)
    input.max = String(max)
    input.step = String(step)
    input.value = String(value)
    input.addEventListener('input', () => {
      const v = parseFloat(input.value)
      onInput(v)
    })
    wrap.appendChild(input)
    const val = el('span', 'val', `${fmt(value, digits)}${unit}`)
    wrap.appendChild(val)
    parent.appendChild(wrap)
    return { input, val }
  }

  // ------------------------------------------------------------- controls
  function buildControls() {
    controls.classList.add('big')

    const sp = addSlider(
      controls,
      'Initial speed',
      SPEED_MIN,
      SPEED_MAX,
      1,
      speed,
      0,
      ' m/s',
      (v) => {
        speed = v
        if (speedVal) speedVal.textContent = `${fmt(v, 0)} m/s`
        if (status === 'ready') updateWallDistance()
      }
    )
    speedInput = sp.input
    speedVal = sp.val

    const br = addSlider(
      controls,
      'Brake strength',
      BRAKE_MIN,
      BRAKE_MAX,
      1,
      brake,
      0,
      ' m/s²',
      (v) => {
        brake = v
        if (brakeVal) brakeVal.textContent = `${fmt(v, 0)} m/s²`
      }
    )
    brakeInput = br.input
    brakeVal = br.val

    goBtn = el('button', null, 'Go')
    goBtn.type = 'button'
    goBtn.title = 'Give the bus and passenger their initial speed'
    goBtn.addEventListener('click', startRun)
    controls.appendChild(goBtn)

    brakeBtn = el('button', null, 'Brake')
    brakeBtn.type = 'button'
    brakeBtn.title = 'Brake the bus'
    brakeBtn.addEventListener('click', applyBrake)
    controls.appendChild(brakeBtn)

    resetBtn = el('button', null, 'Reset')
    resetBtn.type = 'button'
    resetBtn.title = 'Reset the bus and the passenger'
    resetBtn.addEventListener('click', resetSim)
    controls.appendChild(resetBtn)

    syncControls()
  }

  function syncControls() {
    if (!goBtn) return
    const ready = status === 'ready'
    const driving = status === 'driving'
    goBtn.disabled = !ready
    brakeBtn.disabled = !driving
    speedInput.disabled = !ready
    brakeInput.disabled = status === 'impact' || status === 'stopped'
    goBtn.classList.toggle('active', driving || status === 'braking')
    brakeBtn.classList.toggle('active', status === 'braking')
  }

  // ---------------------------------------------------------------- setup
  function softBody(x, y, w, h, kind, opts = {}) {
    const { side, ...bodyOpts } = opts
    const body = Bodies.rectangle(busX + x, y, w, h, {
      friction: 0.75,
      frictionStatic: 1,
      frictionAir: 0.003,
      restitution: 0,
      density: 0.0018,
      collisionFilter: { group: -1 },
      ...bodyOpts
    })
    ragdoll.bodies.push(body)
    ragdoll.parts.push({ body, kind, w, h, side })
    return body
  }

  function strut(a, pa, b, pb, stiffness, damping = 0.1) {
    const ax = a.position.x + pa.x
    const ay = a.position.y + pa.y
    const bx = b.position.x + pb.x
    const by = b.position.y + pb.y
    const len = Math.hypot(bx - ax, by - ay)
    const c = Constraint.create({
      bodyA: a,
      pointA: pa,
      bodyB: b,
      pointB: pb,
      length: len,
      stiffness,
      damping
    })
    ragdoll.constraints.push(c)
    return c
  }

  function springPair(a, pa1, pa2, b, pb1, pb2, stiffness, damping = 0.25) {
    strut(a, pa1, b, pb1, stiffness, damping)
    strut(a, pa2, b, pb2, stiffness, damping)
  }

  function createRagdoll() {
    ragdoll = { bodies: [], parts: [], constraints: [] }

    const deg = Math.PI / 180
    const torsoW = 24
    const torsoH = 44
    const hipY = FLOOR_TOP - 72
    const shoulderY = hipY - torsoH
    const torsoY = (shoulderY + hipY) / 2
    const headR = 9
    const neck = 6
    const headY = shoulderY - neck - headR

    const torso = softBody(0, torsoY, torsoW, torsoH, 'torso', {
      density: 0.0024,
      friction: 0.5
    })
    const head = Bodies.circle(busX, headY, headR, {
      friction: 0.5,
      frictionAir: 0.003,
      restitution: 0,
      density: 0.002,
      collisionFilter: { group: -1 }
    })
    ragdoll.bodies.push(head)
    ragdoll.parts.push({ body: head, kind: 'head', w: headR * 2, h: headR * 2, r: headR })

    const arms = []
    const upperLen = 26
    const foreLen = 28
    for (const side of [-1, 1]) {
      const shoulder = { x: side * SHOULDER_X, y: shoulderY }
      const upperA = 25 * deg
      const upperDir = { x: side * Math.sin(upperA), y: Math.cos(upperA) }
      const upperCenter = {
        x: shoulder.x + upperDir.x * upperLen / 2,
        y: shoulder.y + upperDir.y * upperLen / 2
      }
      const elbow = {
        x: shoulder.x + upperDir.x * upperLen,
        y: shoulder.y + upperDir.y * upperLen
      }
      const foreA = 20 * deg
      const foreDir = { x: side * Math.sin(foreA), y: Math.cos(foreA) }
      const foreCenter = {
        x: elbow.x + foreDir.x * foreLen / 2,
        y: elbow.y + foreDir.y * foreLen / 2
      }
      const wrist = {
        x: elbow.x + foreDir.x * foreLen,
        y: elbow.y + foreDir.y * foreLen
      }
      const upper = softBody(upperCenter.x, upperCenter.y, 6, upperLen, 'upperArm', {
        density: 0.0018,
        angle: -side * upperA,
        friction: 0.5,
        side
      })
      const fore = softBody(foreCenter.x, foreCenter.y, 5, foreLen, 'forearm', {
        density: 0.0016,
        angle: -side * foreA,
        friction: 0.5,
        side
      })
      arms.push({ side, shoulder, elbow, wrist, upper, fore })
    }

    const legs = []
    const thighLen = 36
    const shinLen = 37.35
    for (const side of [-1, 1]) {
      const hip = { x: side * HIP_X, y: hipY }
      const thighA = 8 * deg
      const thighDir = { x: side * Math.sin(thighA), y: Math.cos(thighA) }
      const thighCenter = {
        x: hip.x + thighDir.x * thighLen / 2,
        y: hip.y + thighDir.y * thighLen / 2
      }
      const knee = {
        x: hip.x + thighDir.x * thighLen,
        y: hip.y + thighDir.y * thighLen
      }
      const shinA = 0 * deg
      const shinDir = { x: side * Math.sin(shinA), y: Math.cos(shinA) }
      const shinCenter = {
        x: knee.x + shinDir.x * shinLen / 2,
        y: knee.y + shinDir.y * shinLen / 2
      }
      const ankle = {
        x: knee.x + shinDir.x * shinLen,
        y: knee.y + shinDir.y * shinLen
      }
      const thigh = softBody(thighCenter.x, thighCenter.y, 10, thighLen, 'thigh', {
        density: 0.002,
        angle: -side * thighA,
        friction: 0.5,
        side
      })
      const shin = softBody(shinCenter.x, shinCenter.y, 8, shinLen, 'shin', {
        density: 0.0018,
        angle: -side * shinA,
        friction: 4.5,
        frictionStatic: 6.0,
        side
      })
      legs.push({ side, hip, knee, ankle, thigh, shin })
    }

    // Pivot constraints keep every joint connected. The paired offset struts
    // give each joint angular stiffness: bending compresses one spring and
    // stretches the other, so the limb returns with a damped, springy motion.
    strut(torso, { x: 0, y: -torsoH / 2 }, head, { x: 0, y: headR }, 0.9, 0.2)
    springPair(
      torso,
      { x: -4, y: -torsoH / 2 + 2 },
      { x: 4, y: -torsoH / 2 + 2 },
      head,
      { x: -4, y: 2 },
      { x: 4, y: 2 },
      0.4,
      0.2
    )

    for (const arm of arms) {
      const side = arm.side
      strut(
        torso,
        { x: side * SHOULDER_X, y: -torsoH / 2 },
        arm.upper,
        { x: 0, y: -upperLen / 2 },
        0.95,
        0.2
      )
      springPair(
        torso,
        { x: side * (SHOULDER_X - 4), y: -torsoH / 2 + 2 },
        { x: side * (SHOULDER_X + 4), y: -torsoH / 2 + 2 },
        arm.upper,
        { x: side * -3, y: -upperLen / 2 + 4 },
        { x: side * 3, y: -upperLen / 2 + 4 },
        0.5,
        0.15
      )

      strut(
        arm.upper,
        { x: 0, y: upperLen / 2 },
        arm.fore,
        { x: 0, y: -foreLen / 2 },
        0.95,
        0.2
      )
      springPair(
        arm.upper,
        { x: -3, y: upperLen / 2 - 4 },
        { x: 3, y: upperLen / 2 - 4 },
        arm.fore,
        { x: -2.5, y: -foreLen / 2 + 4 },
        { x: 2.5, y: -foreLen / 2 + 4 },
        0.45,
        0.15
      )
    }

    for (const leg of legs) {
      const side = leg.side
      strut(
        torso,
        { x: side * HIP_X, y: torsoH / 2 },
        leg.thigh,
        { x: 0, y: -thighLen / 2 },
        0.55,
        0.2
      )
      springPair(
        torso,
        { x: side * (HIP_X - 4), y: torsoH / 2 - 2 },
        { x: side * (HIP_X + 4), y: torsoH / 2 - 2 },
        leg.thigh,
        { x: side * -3, y: -thighLen / 2 + 4 },
        { x: side * 3, y: -thighLen / 2 + 4 },
        0.5,
        0.15
      )

      strut(leg.thigh, { x: 0, y: thighLen / 2 }, leg.shin, { x: 0, y: -shinLen / 2 }, 0.55, 0.2)
      springPair(
        leg.thigh,
        { x: -3, y: thighLen / 2 - 4 },
        { x: 3, y: thighLen / 2 - 4 },
        leg.shin,
        { x: -3, y: -shinLen / 2 + 4 },
        { x: 3, y: -shinLen / 2 + 4 },
        0.5,
        0.15
      )
    }

    Composite.add(world, ragdoll.bodies)
    Composite.add(world, ragdoll.constraints)
  }

  function allRagdollBodies() {
    return ragdoll.bodies.concat(seatedRagdoll.bodies)
  }

  function seatedSoftBody(x, y, w, h, kind, opts = {}) {
    const { side, ...bodyOpts } = opts
    const body = Bodies.rectangle(busX + x, y, w, h, {
      friction: 0.5,
      frictionStatic: 0.7,
      frictionAir: 0.003,
      restitution: 0,
      density: 0.0018,
      collisionFilter: { group: -1 },
      ...bodyOpts
    })
    seatedRagdoll.bodies.push(body)
    seatedRagdoll.parts.push({ body, kind, w, h, side })
    return body
  }

  function seatedStrut(a, pa, b, pb, stiffness = 0.9, damping = 0.2) {
    const ax = a.position.x + pa.x
    const ay = a.position.y + pa.y
    const bx = b.position.x + pb.x
    const by = b.position.y + pb.y
    const c = Constraint.create({
      bodyA: a,
      pointA: pa,
      bodyB: b,
      pointB: pb,
      length: Math.hypot(bx - ax, by - ay),
      stiffness,
      damping
    })
    seatedRagdoll.constraints.push(c)
    return c
  }

  function createSeatedRagdoll() {
    seatedRagdoll = { bodies: [], parts: [], constraints: [] }
    const torsoW = 24
    const torsoH = 44
    const torsoX = -244
    const hipY = SEAT_PAN_TOP - 3
    const torsoY = hipY - torsoH / 2
    const shoulderY = hipY - torsoH
    const headR = 9
    const headY = shoulderY - 6 - headR

    const torso = seatedSoftBody(torsoX, torsoY, torsoW, torsoH, 'torso', {
      density: 0.0024
    })
    const head = Bodies.circle(busX + torsoX, headY, headR, {
      friction: 0.5,
      frictionAir: 0.003,
      restitution: 0,
      density: 0.002,
      collisionFilter: { group: -1 }
    })
    seatedRagdoll.bodies.push(head)
    seatedRagdoll.parts.push({
      body: head,
      kind: 'head',
      w: headR * 2,
      h: headR * 2,
      r: headR
    })

    const arms = []
    for (const side of [-1, 1]) {
      const upper = seatedSoftBody(
        torsoX + side * 9,
        shoulderY + 13,
        6,
        26,
        'upperArm',
        { density: 0.0018, side }
      )
      const fore = seatedSoftBody(
        torsoX + side * 9,
        shoulderY + 40,
        5,
        28,
        'forearm',
        { density: 0.0016, side }
      )
      arms.push({ side, upper, fore })
    }

    const legs = []
    const thighLen = 36
    const shinLen = 38
    for (const side of [-1, 1]) {
      const hipX = torsoX + side * 3
      const thigh = seatedSoftBody(
        hipX + thighLen / 2,
        hipY,
        10,
        thighLen,
        'thigh',
        { density: 0.002, angle: -Math.PI / 2, side }
      )
      const kneeX = hipX + thighLen
      const shin = seatedSoftBody(
        kneeX,
        hipY + shinLen / 2,
        8,
        shinLen,
        'shin',
        { density: 0.0018, friction: 1.2, frictionStatic: 1.4, side }
      )
      legs.push({ side, thigh, shin, hipX, kneeX })
    }

    // Neck
    seatedStrut(
      torso,
      { x: 0, y: -torsoH / 2 },
      head,
      { x: 0, y: headR },
      0.9,
      0.2
    )
    seatedStrut(
      torso,
      { x: -4, y: -torsoH / 2 + 2 },
      head,
      { x: 4, y: 2 },
      0.35,
      0.15
    )
    seatedStrut(
      torso,
      { x: 4, y: -torsoH / 2 + 2 },
      head,
      { x: -4, y: 2 },
      0.35,
      0.15
    )

    for (const arm of arms) {
      seatedStrut(
        torso,
        { x: arm.side * 9, y: -torsoH / 2 },
        arm.upper,
        { x: 0, y: -13 },
        0.8,
        0.2
      )
      seatedStrut(
        torso,
        { x: arm.side * 9 - 3, y: -torsoH / 2 + 2 },
        arm.upper,
        { x: 3, y: -11 },
        0.35,
        0.15
      )
      seatedStrut(
        torso,
        { x: arm.side * 9 + 3, y: -torsoH / 2 + 2 },
        arm.upper,
        { x: -3, y: -11 },
        0.35,
        0.15
      )
      seatedStrut(
        arm.upper,
        { x: 0, y: 13 },
        arm.fore,
        { x: 0, y: -14 },
        0.8,
        0.2
      )
    }

    for (const leg of legs) {
      seatedStrut(
        torso,
        { x: leg.side * 3, y: torsoH / 2 },
        leg.thigh,
        { x: 0, y: -thighLen / 2 },
        0.8,
        0.2
      )
      seatedStrut(
        leg.thigh,
        { x: 0, y: thighLen / 2 },
        leg.shin,
        { x: 0, y: -shinLen / 2 },
        0.8,
        0.2
      )
    }

    Composite.add(world, seatedRagdoll.bodies)
    Composite.add(world, seatedRagdoll.constraints)
  }

  function onWallCollision(event) {
    if (wallBounceCooldown > 0) return
    let wall = null
    let speed = 0
    for (const pair of event.pairs) {
      let direction = 0
      let other = null
      if (pair.bodyA.label === 'front') {
        direction = -1
        other = pair.bodyB
      } else if (pair.bodyB.label === 'front') {
        direction = -1
        other = pair.bodyA
      } else if (pair.bodyA.label === 'rear') {
        direction = 1
        other = pair.bodyB
      } else if (pair.bodyB.label === 'rear') {
        direction = 1
        other = pair.bodyA
      }
      if (!other || !allRagdollBodies().includes(other)) continue
      const incoming =
        direction === -1 ? other.velocity.x : -other.velocity.x
      if (incoming > speed) {
        speed = incoming
        wall = direction
      }
    }
    if (!wall || speed < 1) return

    const rebound = Math.max(3, speed * 0.5)
    for (const body of allRagdollBodies()) {
      Body.setVelocity(body, { x: wall * rebound, y: body.velocity.y })
    }
    wallBounceCooldown = 0.22
  }

  function freezeRagdoll() {
    for (const body of ragdoll.bodies) {
      Body.setStatic(body, true)
      Body.setVelocity(body, { x: 0, y: 0 })
      Body.setAngularVelocity(body, 0)
      body.force.x = 0
      body.force.y = 0
      body.torque = 0
    }
  }

  function freezeSeatedRagdoll() {
    for (const body of seatedRagdoll.bodies) {
      Body.setStatic(body, true)
      Body.setVelocity(body, { x: 0, y: 0 })
      Body.setAngularVelocity(body, 0)
      body.force.x = 0
      body.force.y = 0
      body.torque = 0
    }
  }

  function wakeSeatedRagdoll() {
    for (const body of seatedRagdoll.bodies) {
      Body.setStatic(body, false)
      Body.setVelocity(body, { x: 0, y: 0 })
      Body.setAngularVelocity(body, 0)
      body.force.x = 0
      body.force.y = 0
      body.torque = 0
    }
  }

  function wakeRagdoll() {
    for (const body of ragdoll.bodies) {
      Body.setStatic(body, false)
      Body.setVelocity(body, { x: 0, y: 0 })
      Body.setAngularVelocity(body, 0)
      body.force.x = 0
      body.force.y = 0
      body.torque = 0
    }
  }

  function keepAboveFloor() {
    const allowedPenetration = 1
    for (const body of allRagdollBodies()) {
      if (body.isStatic) continue
      const penetration = body.bounds.max.y - FLOOR_TOP
      if (penetration <= allowedPenetration) continue
      Body.setPosition(body, {
        x: body.position.x,
        y: body.position.y - (penetration - allowedPenetration)
      })
      if (body.velocity.y > 0) {
        Body.setVelocity(body, { x: body.velocity.x, y: 0 })
      }
    }
  }

  function createBus() {
    busBodies = []
    const add = (body, lx, ly) => {
      busBodies.push({ body, lx, ly })
      return body
    }
    const b = (lx, ly, w, h, opts = {}) => {
      const body = Bodies.rectangle(busX + lx, ly, w, h, {
        isStatic: true,
        friction: 0.9,
        frictionStatic: 1,
        restitution: 0,
        ...opts
      })
      // Body.setStatic resets restitution, so apply it after construction.
      if (typeof opts.restitution === 'number') {
        body.restitution = opts.restitution
      }
      return body
    }

    const wallY = (ROOF_Y + FLOOR_Y) / 2
    const wallH = FLOOR_Y - ROOF_Y
    const frontLeft = BUS_HALF - 20
    const frontThick = 80
    const floorThick = 80
    add(
      b(0, FLOOR_TOP + floorThick / 2, BUS_LEN - 60, floorThick, {
        label: 'floor',
        friction: 4.5,
        frictionStatic: 6.0
      }),
      0,
      FLOOR_TOP + floorThick / 2
    )
    add(b(0, ROOF_Y - 5, BUS_LEN - 60, 10, { label: 'roof' }), 0, ROOF_Y - 5)
    // Thick collision bulkhead: the face stays at the visible front partition,
    // but the body is deep enough that 30 m/s cannot tunnel through it.
    add(
      b(frontLeft + frontThick / 2, wallY, frontThick, wallH, { label: 'front', friction: 0.1, frictionStatic: 0.1 }),
      frontLeft + frontThick / 2,
      wallY
    )
    add(b(-BUS_HALF + 20, wallY, 20, wallH, { label: 'rear', friction: 0.1, frictionStatic: 0.1 }), -BUS_HALF + 20, wallY)

    // Full-size seats: 0.45 m high, 0.50 m pan, 0.75 m back above the pan.
    // The collision slabs are thicker than the visible seats so fast ragdoll
    // parts cannot tunnel through them.
    const seatPanCollisionH = 36
    const seatBackCollisionW = 80
    for (const sx of SEAT_XS) {
      add(
        b(
          sx,
          SEAT_PAN_TOP + seatPanCollisionH / 2,
          40,
          seatPanCollisionH,
          { friction: 0.5 }
        ),
        sx,
        SEAT_PAN_TOP + seatPanCollisionH / 2
      )
      add(
        b(
          sx - 16 - seatBackCollisionW / 2,
          SEAT_BACK_Y,
          seatBackCollisionW,
          SEAT_BACK_H,
          { friction: 0.5 }
        ),
        sx - 16 - seatBackCollisionW / 2,
        SEAT_BACK_Y
      )
    }

    Composite.add(world, busBodies.map((q) => q.body))
  }

  function resetSim() {
    speed = speedInput ? parseFloat(speedInput.value) : START_SPEED
    brake = brakeInput ? parseFloat(brakeInput.value) : START_BRAKE
    busX = 0
    updateWallDistance()
    busVel = 0
    status = 'ready'
    impactFlash = 0
    brakeRamp = 0
    stepAccumulator = 0
    restTimer = 0
    wallBounceCooldown = 0
    clearGraph()

    engine = Engine.create()
    engine.gravity.y = (9.81 * PX_PER_M) / 1000
    engine.positionIterations = 28
    engine.velocityIterations = 18
    engine.constraintIterations = 16
    engine.enableSleeping = false
    world = engine.world
    Events.on(engine, 'collisionStart', onWallCollision)

    createBus()
    createRagdoll()
    createSeatedRagdoll()
    freezeRagdoll()
    freezeSeatedRagdoll()

    if (speedVal) speedVal.textContent = `${fmt(speed, 0)} m/s`
    if (brakeVal) brakeVal.textContent = `${fmt(brake, 0)} m/s²`
    syncControls()
  }

  function startRun() {
    if (status !== 'ready') return
    updateWallDistance()
    clearGraph()
    busVel = speed * PX_PER_M
    brakeRamp = 0
    status = 'driving'
    recordGraphSample(true)
    syncControls()
  }

  function applyBrake() {
    if (status !== 'driving') return
    wakeRagdoll()
    wakeSeatedRagdoll()
    restTimer = 0
    brakeRamp = 0
    status = 'braking'
    syncControls()
  }

  // ---------------------------------------------------------------- step
  function step(dt) {
    if (wallBounceCooldown > 0) {
      wallBounceCooldown = Math.max(0, wallBounceCooldown - dt)
    }
    if (status === 'driving') {
      busX += busVel * dt
    } else if (status === 'braking') {
      brakeRamp = Math.min(1, brakeRamp + dt / BRAKE_RAMP_TIME)
      const decel = brake * brakeRamp
      busVel = Math.max(0, busVel - decel * PX_PER_M * dt)
      busX += busVel * dt
      if (busVel <= 0) {
        busVel = 0
        status = 'stopped'
        brakeRamp = 0
        syncControls()
      }
    }

    // In the bus frame, braking is an inertial force pushing the passenger
    // forward. Matter acceleration is px/s², so the force coefficient is
    // a·px/m ÷ 1e6 for the engine's millisecond time base.
    if (status === 'braking') {
      const decel = brake * brakeRamp
      for (const body of allRagdollBodies()) {
        Body.applyForce(body, body.position, {
          x: body.mass * decel * PX_PER_M / 1e6,
          y: 0
        })
      }
    }

    if (
      (status === 'driving' || status === 'braking') &&
      busX + BUS_HALF >= wallX
    ) {
      busX = wallX - BUS_HALF
      const pre = busVel
      busVel = 0
      status = 'impact'
      impactFlash = 1
      brakeRamp = 0
      restTimer = 0
      wakeRagdoll()
      wakeSeatedRagdoll()
      // In the bus frame the bus stops instantly; the passenger keeps the
      // pre-impact velocity. Matter velocities are px per 60 Hz step.
      for (const body of allRagdollBodies()) {
        Body.setVelocity(body, {
          x: body.velocity.x + pre * STEP,
          y: body.velocity.y
        })
      }
      syncControls()
    }

    Engine.update(engine, dt * 1000)
    keepAboveFloor()

    if (busVel === 0 && (status === 'stopped' || status === 'impact')) {
      let maxSpeed = 0
      let maxAngular = 0
      for (const body of allRagdollBodies()) {
        if (body.isStatic) continue
        maxSpeed = Math.max(maxSpeed, body.speed)
        maxAngular = Math.max(maxAngular, body.angularSpeed)
      }
      if (maxSpeed < 0.3 && maxAngular < 0.03) {
        restTimer += dt
        if (restTimer >= 0.5) {
          freezeRagdoll()
          freezeSeatedRagdoll()
          restTimer = 0
        }
      } else {
        restTimer = 0
      }
    } else {
      restTimer = 0
    }

    impactFlash = Math.max(0, impactFlash - dt * 1.8)
    if (status !== 'ready' && graph.t < GRAPH_DURATION) {
      graph.t = Math.min(GRAPH_DURATION, graph.t + dt)
      recordGraphSample(graph.t >= GRAPH_DURATION)
    }
  }

  // -------------------------------------------------------------- render
  function drawBackdrop() {
    p.noStroke()
    p.fill(...C.paper)
    p.rect(0, 0, W, H)

    p.stroke(...C.ink)
    p.strokeWeight(2)
    roughLine(0, GROUND_Y, W, GROUND_Y, 21, 1.3)

    p.stroke(...C.faint)
    p.strokeWeight(3)
    const roadPeriod = 240
    const off = ((busX % roadPeriod) + roadPeriod) % roadPeriod
    for (let x = -off - roadPeriod; x < W + 120; x += roadPeriod) {
      // busX + x is the dash's fixed ground coordinate, so its wobble does not
      // change as the road scrolls.
      roughLine(x, GROUND_Y + 28, x + 120, GROUND_Y + 28, (busX + x) * 0.13 + 40, 1.2)
    }

    // Outlined buildings in the distance.
    p.stroke(203, 213, 225)
    p.strokeWeight(1.5)
    for (let i = -1; i < 7; i++) {
      const bx =
        ((i * 240 - busX * 0.4) % (W + 360) + W + 360) % (W + 360) - 180
      const bh = 120 + ((i * 73) % 170)
      const seed = 200 + i * 19
      roughRect(bx, GROUND_Y - bh, 120, bh, seed, 1.3)
      roughLine(bx + 24, GROUND_Y - bh + 28, bx + 96, GROUND_Y - bh + 28, seed + 11, 0.8)
      roughLine(bx + 24, GROUND_Y - bh + 60, bx + 96, GROUND_Y - bh + 60, seed + 17, 0.8)
    }
  }

  function drawWall() {
    const wx = wallX - busX
    p.stroke(...C.ink)
    p.strokeWeight(3)
    roughRect(wx - 10, WALL_TOP, 22, GROUND_Y - WALL_TOP, 301, 1.2)

    p.stroke(...C.muted)
    p.strokeWeight(1.2)
    for (let y = WALL_TOP + 18; y < GROUND_Y; y += 22) {
      roughLine(wx - 10, y, wx + 12, y, 320 + y * 0.7, 0.8)
    }
    for (let y = WALL_TOP + 18; y < GROUND_Y; y += 44) {
      roughLine(wx, y, wx, y + 22, 360 + y * 0.9, 0.8)
    }
  }

  function drawImpact() {
    if (impactFlash <= 0) return
    const wx = wallX - busX
    p.stroke(...C.ink)
    p.strokeWeight(2)
    const rad = 30 + 65 * (1 - impactFlash)
    const cy = (ROOF_Y + FLOOR_Y) / 2
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6
      roughLine(
        wx + Math.cos(a) * rad * 0.45,
        cy + Math.sin(a) * rad * 0.45,
        wx + Math.cos(a) * rad,
        cy + Math.sin(a) * rad,
        410 + i * 7.3,
        1.1
      )
    }
  }

  function drawBus() {
    const x = 0
    const yTop = BUS_TOP
    const yBot = BUS_BOTTOM
    const wheelY = GROUND_Y - 40
    const wheelR = 40

    // Paper fill keeps the line art readable over the background; the outline
    // and interior details are still strokes only.
    p.noStroke()
    p.fill(...C.paper)
    p.rect(x - BUS_HALF, yTop, BUS_LEN, yBot - yTop, 24)

    // 1 m wheels, 6.25 m wheelbase, with full-circle spokes
    for (const [wx, wheelSeed] of [
      [-250, 310],
      [250, 390]
    ]) {
      p.noStroke()
      p.fill(...C.paper)
      p.circle(x + wx, wheelY, wheelR * 2)

      p.stroke(...C.ink)
      p.strokeWeight(3)
      roughEllipse(x + wx, wheelY, wheelR * 2, wheelR * 2, wheelSeed, 0.8)

      p.strokeWeight(2)
      roughEllipse(x + wx, wheelY, wheelR * 1.3, wheelR * 1.3, wheelSeed + 5, 0.7)

      const a = (busX / 26) % (Math.PI * 2)
      for (let i = 0; i < 8; i++) {
        const ang = a + (i * Math.PI) / 4
        roughLine(
          x + wx,
          wheelY,
          x + wx + Math.cos(ang) * 24,
          wheelY + Math.sin(ang) * 24,
          wheelSeed + 20 + i * 3.7,
          0.85
        )
      }
      roughEllipse(x + wx, wheelY, 8, 8, wheelSeed + 70, 0.45)
    }

    // body shell
    p.stroke(...C.ink)
    p.strokeWeight(3)
    roughRoundedRect(x - BUS_HALF, yTop, BUS_LEN, yBot - yTop, 24, 101, 1.1)

    // interior floor and ceiling
    p.strokeWeight(2)
    roughLine(x - BUS_HALF + 20, FLOOR_TOP, x + BUS_HALF - 20, FLOOR_TOP, 120, 0.9)
    roughLine(x - BUS_HALF + 20, ROOF_Y, x + BUS_HALF - 20, ROOF_Y, 124, 0.9)

    // front and rear bulkheads
    p.strokeWeight(2)
    roughLine(x + BUS_HALF - 20, ROOF_Y, x + BUS_HALF - 20, FLOOR_TOP, 126, 0.9)
    roughLine(x - BUS_HALF + 20, ROOF_Y, x - BUS_HALF + 20, FLOOR_TOP, 128, 0.9)

    // full-size seats
    p.strokeWeight(1.7)
    for (const sx of SEAT_XS) {
      roughRoundedRect(
        x + sx - 20,
        SEAT_PAN_TOP,
        40,
        SEAT_PAN_H,
        2,
        130 + sx,
        0.7
      )
      roughRoundedRect(
        x + sx - 24,
        SEAT_PAN_TOP - SEAT_BACK_H,
        SEAT_BACK_W,
        SEAT_BACK_H,
        2,
        150 + sx,
        0.7
      )
      roughLine(
        x + sx - 10,
        SEAT_PAN_TOP + SEAT_PAN_H,
        x + sx - 10,
        FLOOR_TOP,
        170 + sx,
        0.5
      )
      roughLine(
        x + sx + 10,
        SEAT_PAN_TOP + SEAT_PAN_H,
        x + sx + 10,
        FLOOR_TOP,
        180 + sx,
        0.5
      )
    }

    // brake light
    if (status === 'braking' || impactFlash > 0) {
      p.stroke(...C.brake)
      p.strokeWeight(2)
      roughEllipse(x - BUS_HALF + 8, 520, 10, 10, 210, 0.5)
    }
  }

  // ---------------------------------------------------------------- man
  function worldPoint(part, lx, ly) {
    const b = part.body
    const c = Math.cos(b.angle)
    const s = Math.sin(b.angle)
    return {
      x: b.position.x + lx * c - ly * s,
      y: b.position.y + lx * s + ly * c
    }
  }

  function inkLine(a, b, weight = 2.6, seed = 0) {
    p.stroke(...C.ink)
    p.strokeWeight(weight)
    roughLine(a.x, a.y, b.x, b.y, seed, 0.4)
  }

  function inkDot(a, size = 3) {
    p.noStroke()
    p.fill(...C.ink)
    p.circle(a.x, a.y, size)
  }

  function drawSeatedMan() {
    const torso = seatedRagdoll.parts.find((q) => q.kind === 'torso')
    const head = seatedRagdoll.parts.find((q) => q.kind === 'head')
    if (!torso || !head) return

    const shoulderY = -torso.h / 2
    const hipY = torso.h / 2
    const shoulderX = 9
    const hipX = 3
    const neck = worldPoint(torso, 0, shoulderY)
    const hips = worldPoint(torso, 0, hipY)
    const headCenter = head.body.position
    const headBottom = worldPoint(head, 0, head.r)

    p.noStroke()
    p.fill(...C.paper)
    p.circle(headCenter.x, headCenter.y, 18)
    p.stroke(...C.ink)
    p.strokeWeight(2.4)
    roughEllipse(headCenter.x, headCenter.y, 18, 18, 801, 0.45)
    inkDot(worldPoint(head, -3, -2), 1.8)
    inkDot(worldPoint(head, 3, -2), 1.8)
    inkLine(worldPoint(head, -2.4, 3.2), worldPoint(head, 2.4, 3.2), 1.4, 815)

    inkLine(headBottom, neck, 2.2, 802)
    inkLine(neck, hips, 2.8, 803)
    inkLine(
      worldPoint(torso, -shoulderX, shoulderY),
      worldPoint(torso, shoulderX, shoulderY),
      2.2,
      804
    )
    inkLine(
      worldPoint(torso, -hipX, hipY),
      worldPoint(torso, hipX, hipY),
      2.2,
      805
    )

    const uppers = seatedRagdoll.parts.filter((q) => q.kind === 'upperArm')
    const fores = seatedRagdoll.parts.filter((q) => q.kind === 'forearm')
    for (let i = 0; i < uppers.length; i++) {
      const u = uppers[i]
      const f = fores[i]
      if (!f) continue
      const side = u.side || (i === 0 ? -1 : 1)
      const shoulder = worldPoint(torso, side * shoulderX, shoulderY)
      const elbow = worldPoint(u, 0, u.h / 2)
      const wrist = worldPoint(f, 0, f.h / 2)
      const seed = 830 + i * 20
      inkLine(shoulder, elbow, 2.2, seed)
      inkLine(elbow, wrist, 2.0, seed + 4)
      inkDot(shoulder, 2.0)
      inkDot(elbow, 1.8)
      inkDot(wrist, 2.0)
    }

    const thighs = seatedRagdoll.parts.filter((q) => q.kind === 'thigh')
    const shins = seatedRagdoll.parts.filter((q) => q.kind === 'shin')
    for (let i = 0; i < thighs.length; i++) {
      const thigh = thighs[i]
      const shin = shins[i]
      if (!shin) continue
      const side = thigh.side || (i === 0 ? -1 : 1)
      const hip = worldPoint(torso, side * hipX, hipY)
      const knee = worldPoint(thigh, 0, thigh.h / 2)
      const ankle = worldPoint(shin, 0, shin.h / 2)
      const seed = 860 + i * 20
      inkLine(hip, knee, 2.8, seed)
      inkLine(knee, ankle, 2.6, seed + 4)
      inkDot(hip, 2.1)
      inkDot(knee, 1.9)
    }
  }

  function drawMan() {
    const torso = ragdoll.parts.find((q) => q.kind === 'torso')
    const head = ragdoll.parts.find((q) => q.kind === 'head')
    if (!torso || !head) return

    const torsoHalfH = torso.h / 2
    const shoulderY = -torsoHalfH
    const hipY = torsoHalfH
    const shoulderX = SHOULDER_X
    const hipX = HIP_X
    const neck = worldPoint(torso, 0, shoulderY)
    const hips = worldPoint(torso, 0, hipY)
    const headCenter = head.body.position
    const headBottom = worldPoint(head, 0, head.r)

    // head
    p.noStroke()
    p.fill(...C.paper)
    p.circle(headCenter.x, headCenter.y, 18)
    p.stroke(...C.ink)
    p.strokeWeight(2.6)
    roughEllipse(headCenter.x, headCenter.y, 18, 18, 701, 0.45)
    inkDot(worldPoint(head, -3, -2), 1.8)
    inkDot(worldPoint(head, 3, -2), 1.8)
    inkLine(worldPoint(head, -2.4, 3.2), worldPoint(head, 2.4, 3.2), 1.4, 715)

    // neck, spine, shoulder bar, and hip bar
    inkLine(headBottom, neck, 2.2, 702)
    inkLine(neck, hips, 2.8, 703)
    inkLine(
      worldPoint(torso, -shoulderX, shoulderY),
      worldPoint(torso, shoulderX, shoulderY),
      2.4,
      704
    )
    inkLine(
      worldPoint(torso, -hipX, hipY),
      worldPoint(torso, hipX, hipY),
      2.4,
      705
    )
    inkDot(worldPoint(torso, -shoulderX, shoulderY), 2.2)
    inkDot(worldPoint(torso, shoulderX, shoulderY), 2.2)
    inkDot(worldPoint(torso, -hipX, hipY), 2.2)
    inkDot(worldPoint(torso, hipX, hipY), 2.2)

    // arms
    const uppers = ragdoll.parts.filter((q) => q.kind === 'upperArm')
    const fores = ragdoll.parts.filter((q) => q.kind === 'forearm')
    for (let i = 0; i < uppers.length; i++) {
      const u = uppers[i]
      const f = fores[i]
      if (!f) continue
      const side = u.side || (i === 0 ? -1 : 1)
      const shoulder = worldPoint(torso, side * shoulderX, shoulderY)
      const elbow = worldPoint(u, 0, u.h / 2)
      const elbow2 = worldPoint(f, 0, -f.h / 2)
      const wrist = worldPoint(f, 0, f.h / 2)
      const seed = 730 + i * 20
      inkLine(shoulder, elbow, 2.4, seed)
      inkLine(elbow2, wrist, 2.2, seed + 4)
      inkDot(shoulder, 2.2)
      inkDot(elbow, 1.9)
      inkDot(wrist, 2.1)
    }

    // legs
    const thighs = ragdoll.parts.filter((q) => q.kind === 'thigh')
    const shins = ragdoll.parts.filter((q) => q.kind === 'shin')
    for (let i = 0; i < thighs.length; i++) {
      const thigh = thighs[i]
      const shin = shins[i]
      if (!shin) continue
      const side = thigh.side || (i === 0 ? -1 : 1)
      const hip = worldPoint(torso, side * hipX, hipY)
      const knee = worldPoint(thigh, 0, thigh.h / 2)
      const knee2 = worldPoint(shin, 0, -shin.h / 2)
      const ankle = worldPoint(shin, 0, shin.h / 2)
      const seed = 760 + i * 20
      inkLine(hip, knee, 2.8, seed)
      inkLine(knee2, ankle, 2.6, seed + 4)
      inkDot(hip, 2.2)
      inkDot(knee, 1.9)
    }
  }

  // --------------------------------------------------------------- HUD
  function hudMetrics() {
    const compact = p.width < 620
    const fontSize = compact ? 25 : 33
    const pad = compact ? 14 : 18
    const gap = compact ? 6 : 9
    const hudW = Math.min(compact ? p.width - 28 : 370, 370)
    const hudH = pad * 2 + fontSize * 2 + gap
    return {
      compact,
      fontSize,
      pad,
      gap,
      hudW,
      hudH,
      hx: p.width - hudW - 14,
      hy: 14
    }
  }

  function drawHud() {
    const m = hudMetrics()
    p.stroke(...C.ink)
    p.strokeWeight(2)
    roughRoundedRect(m.hx, m.hy, m.hudW, m.hudH, 12, 900, 0.9)
    p.noStroke()
    p.fill(...C.ink)
    p.textSize(m.fontSize)
    p.textAlign(p.LEFT, p.TOP)
    const x = m.hx + m.pad
    p.text(`Bus ${fmt(Math.abs(busSpeed()), 1)} m/s`, x, m.hy + m.pad)
    p.text(`Passenger ${fmt(manSpeed(), 1)} m/s`, x, m.hy + m.pad + m.fontSize + m.gap)
  }

  function drawGraph() {
    const hud = hudMetrics()
    const compact = p.width < 620
    const margin = compact ? 12 : 24
    const graphW = Math.min(p.width - margin * 2, 1180)
    const graphX = (p.width - graphW) / 2
    const graphY = hud.hy + hud.hudH + 14
    const busTopScreen = view.oy + view.s * BUS_TOP
    const available = busTopScreen - graphY - 14
    const graphH = Math.max(80, Math.min(200, available))
    const left = graphX + 46
    const right = graphX + graphW - 18
    const top = graphY + 34
    const bottom = graphY + graphH - 26
    const plotW = Math.max(1, right - left)
    const plotH = Math.max(1, bottom - top)
    const labelSize = compact ? 11 : 13
    const titleSize = compact ? 14 : 16

    p.stroke(...C.ink)
    p.strokeWeight(1.6)
    roughRoundedRect(graphX, graphY, graphW, graphH, 10, 910, 0.9)

    p.noStroke()
    p.fill(...C.ink)
    p.textSize(titleSize)
    p.textAlign(p.LEFT, p.TOP)
    p.text('Velocity (m/s) vs time (s)', graphX + 14, graphY + 8)

    // Legend
    const legendY = graphY + 13
    const legendX = graphX + graphW - 156
    p.stroke(...C.speed)
    p.strokeWeight(3.2)
    p.line(legendX, legendY + 7, legendX + 18, legendY + 7)
    p.stroke(...C.brake)
    p.strokeWeight(2)
    p.drawingContext.setLineDash([6, 4])
    p.line(legendX + 72, legendY + 7, legendX + 90, legendY + 7)
    p.drawingContext.setLineDash([])
    p.noStroke()
    p.fill(...C.ink)
    p.textSize(labelSize)
    p.textAlign(p.LEFT, p.TOP)
    p.text('Bus', legendX + 24, legendY)
    p.text('Passenger', legendX + 96, legendY)

    // Grid and axes
    for (const v of [0, 10, 20, 30]) {
      const y = bottom - (v / GRAPH_MAX_V) * plotH
      p.stroke(...(v === 0 ? C.ink : C.faint))
      p.strokeWeight(v === 0 ? 1.4 : 0.9)
      roughLine(left, y, right, y, 920 + v, 0.55)
    }
    for (const t of [0, 2, 4, 6, 8, 10]) {
      const x = left + (t / GRAPH_DURATION) * plotW
      p.stroke(...(t === 0 ? C.ink : C.faint))
      p.strokeWeight(t === 0 ? 1.4 : 0.9)
      roughLine(x, top, x, bottom, 960 + t, 0.55)
    }

    // Tick labels
    p.noStroke()
    p.fill(...C.muted)
    p.textSize(labelSize)
    p.textAlign(p.RIGHT, p.CENTER)
    for (const v of [0, 10, 20, 30]) {
      const y = bottom - (v / GRAPH_MAX_V) * plotH
      p.text(String(v), left - 8, y)
    }
    p.textAlign(p.CENTER, p.TOP)
    for (const t of [0, 2, 4, 6, 8, 10]) {
      const x = left + (t / GRAPH_DURATION) * plotW
      p.text(String(t), x, bottom + 6)
    }

    // Series
    const drawSeries = (points, color, weight, dashed = false) => {
      if (!points.length) return
      p.noFill()
      p.stroke(...color)
      p.strokeWeight(weight)
      if (dashed) p.drawingContext.setLineDash([6, 4])
      p.beginShape()
      for (const pt of points) {
        const x = left + (clamp(pt.t / GRAPH_DURATION, 0, 1) * plotW)
        const y = bottom - (clamp(pt.v / GRAPH_MAX_V, 0, 1) * plotH)
        p.vertex(x, y)
      }
      p.endShape()
      if (dashed) p.drawingContext.setLineDash([])
      if (points.length === 1) {
        const pt = points[0]
        p.noStroke()
        p.fill(...color)
        p.circle(
          left + (pt.t / GRAPH_DURATION) * plotW,
          bottom - (pt.v / GRAPH_MAX_V) * plotH,
          4
        )
      }
    }

    if (!graph.bus.length) {
      p.noStroke()
      p.fill(...C.muted)
      p.textSize(labelSize)
      p.textAlign(p.CENTER, p.CENTER)
      p.text('Press Go to record', (left + right) / 2, (top + bottom) / 2)
    } else {
      drawSeries(graph.bus, C.speed, 3.4)
      drawSeries(graph.passenger, C.brake, 1.9, true)
    }
  }

  // -------------------------------------------------------------- p5
  function layout() {
    const s = Math.min(p.width / W, p.height / H) || 1
    view.s = s
    view.ox = (p.width - W * s) / 2
    view.oy = (p.height - H * s) / 2
  }

  function resize() {
    if (!stage) return
    p.resizeCanvas(stage.clientWidth, stage.clientHeight)
    layout()
  }

  p.setup = () => {
    stage = document.getElementById('stage')
    controls = document.getElementById('controls')
    buildControls()
    p.createCanvas(stage.clientWidth, stage.clientHeight)
    layout()
    p.strokeCap(p.ROUND)
    p.strokeJoin(p.ROUND)
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stage)
    if (document.fonts && document.fonts.load) {
      document.fonts
        .load('20px "Patrick Hand"')
        .then(() => {
          handReady = true
        })
        .catch(() => {})
    }
    resetSim()
  }

  p.windowResized = resize

  p.draw = () => {
    const dt = clamp(p.deltaTime, 0, 50) / 1000
    stepAccumulator += dt
    let steps = 0
    while (stepAccumulator >= STEP && steps < 4) {
      step(STEP)
      stepAccumulator -= STEP
      steps++
    }
    if (steps === 4) stepAccumulator = 0

    p.textFont(handReady ? 'Patrick Hand' : 'sans-serif')
    p.textStyle(p.NORMAL)
    p.background(...C.paper)

    p.push()
    p.translate(view.ox, view.oy)
    p.scale(view.s)
    p.translate(W / 2 - CAM_LOOK, 0)

    drawBackdrop()
    drawWall()
    drawBus()
    drawSeatedMan()
    drawImpact()
    drawMan()

    p.pop()
    drawHud()
    drawGraph()
  }
}
