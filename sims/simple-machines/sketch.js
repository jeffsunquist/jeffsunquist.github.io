// Simple Machines in Action — six hand-drawn scenes showing how a ramp,
// pulley, lever, wedge, screw, and wheel and axle change the size or direction
// of a force.
//
// Qualitative on purpose: arrow lengths compare forces, but no numbers,
// mechanical advantage, or work values appear. That keeps the sim inside the
// G6 simple-machines scope (ENE-27, ENE-28, ENE-29).
//
// Applied and push arrows follow each machine's equilibrium and the load's
// smoothed acceleration (dynamic equilibrium). Floor-contact and stopped
// states zero the forces that the surface or lack of motion no longer needs.
//
//   ramp   — drag the crate up, release to let it slide back; F_f is small and steady
//   pulley — drag the rope down; F_app and F_T are equal, direction flips
//   lever  — push the handle down to pry the rock up off the ground
//   wedge  — drag the axe down; F_app becomes two sideways F_push forces
//   screw  — turn the crank; the thread pushes the load up or down
//   wheel  — turn the crank; F_push follows the turn while the wheel rolls that way
//
// p5 instance-mode sketch, no assets. The world is a fixed 960x640 logical
// space scaled to fit the stage, so the layout never depends on window size.
export default function sketch(p) {
  // ---------------------------------------------------------------- world
  const W = 960
  const H = 640
  const GROUND = 522

  const C = {
    ink: [31, 41, 55],
    pencil: [51, 65, 85],
    muted: [107, 114, 128],
    faint: [156, 163, 175],
    line: [203, 213, 225],
    paper: [251, 251, 253],
    card: [255, 255, 255],
    app: [11, 87, 208],
    push: [124, 58, 237],
    fric: [194, 65, 12],
    ten: [13, 148, 136],
    grav: [220, 38, 38],
    norm: [22, 163, 74],
    wood: [219, 183, 133],
    woodLight: [236, 213, 178],
    woodDark: [166, 124, 82],
    woodLine: [124, 88, 55],
    steel: [148, 163, 184],
    steelDark: [71, 85, 105],
    cab: [147, 197, 253],
    cabDark: [59, 130, 246],
    rock: [148, 163, 184]
  }

  const TYPE = {
    title: 24,
    machine: 16,
    caption: 19,
    force: 19,
    legend: 17
  }

  // ---------------------------------------------------------------- state
  let stage, controls, readout, playBtn, resetBtn, subEl
  const sceneBtns = []
  let sceneIndex = 0
  let playing = false
  let handReady = false
  let drag = null
  let viewS = 1
  let viewOx = 0
  let viewOy = 0

  const scenes = [
    {
      id: 'ramp',
      name: 'Ramp',
      machine: 'inclined plane',
      job: 'load a crate onto a truck',
      hint: 'Drag the crate up; let go to send it back down.'
    },
    {
      id: 'pulley',
      name: 'Pulley',
      machine: 'fixed pulley',
      job: 'lift a load',
      hint: 'Drag the rope handle down; let go to lower the load.'
    },
    {
      id: 'lever',
      name: 'Lever',
      machine: 'bar and pivot',
      job: 'lift a rock',
      hint: 'Grab the handle and push down to lift the rock.'
    },
    {
      id: 'wedge',
      name: 'Wedge',
      machine: 'moving inclined plane',
      job: 'split a log',
      hint: 'Drag the axe down into the log.'
    },
    {
      id: 'screw',
      name: 'Screw',
      machine: 'threaded post and nut',
      job: 'raise or lower a load with a turn',
      hint: 'Grab the crank and turn it; turn back to lower the load.'
    },
    {
      id: 'wheel',
      name: 'Wheel',
      machine: 'wheel and axle',
      job: 'roll a wheel along the road',
      hint: 'Turn the crank clockwise; F_push points right as the wheel rolls right.'
    }
  ]

  // Lever rest/max angles put the beam's left tip and right end on the ground.
  const LEVER_REST = -0.5
  const LEVER_MAX = 0.242

  const state = {
    ramp: { t: 0 },
    pulley: { t: 0 },
    lever: { th: LEVER_REST },
    wedge: { t: 0 },
    screw: { t: 0, dir: 1 },
    wheel: { angle: 0, dir: 1 }
  }
  let settle = null

  // Dynamic force model. Each scene tracks the load's position; the smoothed
  // acceleration adds an ma term to the equilibrium force. One visual gravity
  // scale keeps the six scenes consistent.
  const G_PX = 3200
  const A_TAU = 0.14
  const FORCE_FACTOR_MAX = 2
  const motion = { id: null, pos: 0, vel: 0, acc: 0, ready: false }

  // ------------------------------------------------------------- geometry
  const RAMP = { bx: 238, by: GROUND, tx: 662, ty: 428 }
  const RAMP_D = { x: RAMP.tx - RAMP.bx, y: RAMP.ty - RAMP.by }
  const RAMP_LEN = Math.hypot(RAMP_D.x, RAMP_D.y)
  const RAMP_N = { x: RAMP_D.y / RAMP_LEN, y: -RAMP_D.x / RAMP_LEN }
  const CRATE_W = 58
  const CRATE_H = 46

  // The crate travels across three surfaces: the floor, the ramp, and the
  // truck bed. The path is the crate-centre line, so drag projection and
  // Play/settle use the same coordinate.
  const RAMP_OFF = CRATE_H / 2 + 3
  const RAMP_ANGLE = Math.atan2(RAMP_D.y, RAMP_D.x)
  const RAMP_BASE_C = {
    x: RAMP.bx + RAMP_N.x * RAMP_OFF,
    y: RAMP.by + RAMP_N.y * RAMP_OFF
  }
  const RAMP_TOP_C = {
    x: RAMP.tx + RAMP_N.x * RAMP_OFF,
    y: RAMP.ty + RAMP_N.y * RAMP_OFF
  }
  const RAMP_SEGMENTS = [
    {
      a: { x: 140, y: RAMP_BASE_C.y },
      b: { x: RAMP_BASE_C.x, y: RAMP_BASE_C.y }
    },
    { a: RAMP_BASE_C, b: RAMP_TOP_C },
    {
      a: RAMP_TOP_C,
      b: { x: 758, y: RAMP_TOP_C.y }
    }
  ]
  let rampAcc = 0
  for (const seg of RAMP_SEGMENTS) {
    seg.len = Math.hypot(seg.b.x - seg.a.x, seg.b.y - seg.a.y)
    seg.d0 = rampAcc
    rampAcc += seg.len
  }
  const RAMP_PATH_LEN = rampAcc

  const CEIL_Y = 96

  const PULLEY = {
    x: 690,
    wheelY: 150,
    r: 30,
    left: 660,
    right: 720,
    handTop: 280,
    handBot: 514,
    loadW: 54,
    loadH: 44,
    loadTop0: GROUND - 44,
    loadTop1: 244
  }

  const LEVER = {
    px: 400,
    py: 450,
    left: 150,
    right: 300,
    thick: 17,
    rockR: 32,
    rockD: 150,
    thRest: LEVER_REST,
    thMax: LEVER_MAX
  }

  const WEDGE = {
    cx: 480,
    cy: 418,
    r: 104,
    tipTop: 300,
    tipBot: 408,
    gapMax: 84,
    handleTop: 60
  }

  // A screw jack in profile: fixed base and threaded post, a nut that rides
  // up and down, and a crank seen end-on at the top.
  const SCREW = {
    x: 480,
    baseTop: 494,
    baseW: 184,
    shaftW: 28,
    shaftTop: 164,
    hubY: 140,
    orbitRx: 94,
    orbitRy: 24,
    nutW: 92,
    nutH: 32,
    nutLow: 466,
    nutHigh: 262,
    crateW: 124,
    crateH: 58,
    pitch: 34,
    turns: 6,
    fG: 56
  }

  // A wheel and axle seen side-on. The wheel stays fixed in the frame; the
  // road and scenery scroll past to show the wheel rolling to the right.
  const WHEEL = {
    x: 480,
    cy: 404,
    r: 118,
    tire: 18,
    axleR: 30,
    crankR: 76,
    knobR: 12,
    fPush: 40
  }

  // --------------------------------------------------------------- helper
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
  const lerp = (a, b, t) => a + (b - a) * t
  const ease01 = (u) => {
    const t = clamp(u, 0, 1)
    return t * t * (3 - 2 * t)
  }

  // Load position in screen pixels, positive along the machine's output
  // direction. Tracking the load (not the cursor) keeps the applied force in
  // dynamic equilibrium when the machine trades distance for force.
  function loadPosition(id) {
    if (id === 'ramp') return state.ramp.t * RAMP_PATH_LEN
    if (id === 'pulley') return -pulleyLoadTop(state.pulley.t)
    if (id === 'lever') return -leverRock(state.lever.th).y
    if (id === 'wedge') return wedgeGap(state.wedge.t) / 2
    if (id === 'screw') return -screwNutY(state.screw.t)
    return wheelScroll()
  }

  function resetMotion() {
    const id = scenes[sceneIndex].id
    motion.id = id
    motion.pos = loadPosition(id)
    motion.vel = 0
    motion.acc = 0
    motion.ready = true
  }

  function updateMotion(dt) {
    const id = scenes[sceneIndex].id
    if (!motion.ready || motion.id !== id) {
      resetMotion()
      return
    }
    if (dt <= 0) return
    const pos = loadPosition(id)
    const vRaw = clamp((pos - motion.pos) / dt, -6000, 6000)
    const k = 1 - Math.exp(-dt / A_TAU)
    const prevVel = motion.vel
    motion.vel = lerp(motion.vel, vRaw, k)
    const aRaw = clamp((motion.vel - prevVel) / dt, -4 * G_PX, 4 * G_PX)
    motion.acc = lerp(motion.acc, aRaw, k)
    motion.pos = pos
  }

  // F = F_eq (1 + a/g). Clamped at zero so a falling load never produces a
  // pulling force, and capped so a fast flick stays on screen.
  function forceFactor() {
    return clamp(1 + motion.acc / G_PX, 0, FORCE_FACTOR_MAX)
  }

  function distToSegment(q, a, b) {
    const dx = b.x - a.x
    const dy = b.y - a.y
    const len2 = dx * dx + dy * dy || 1
    const u = clamp(((q.x - a.x) * dx + (q.y - a.y) * dy) / len2, 0, 1)
    return Math.hypot(q.x - (a.x + u * dx), q.y - (a.y + u * dy))
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag)
    if (cls) n.className = cls
    if (text != null) n.textContent = text
    return n
  }

  // A released part eases back to rest without needing Play.
  function startSettle() {
    const id = scenes[sceneIndex].id
    if (id === 'lever') {
      if (Math.abs(state.lever.th - LEVER.thRest) < 1e-3) return
      settle = { id, from: state.lever.th, to: LEVER.thRest, elapsed: 0, dur: 0.6 }
    } else if (id === 'ramp') {
      const pose = rampPose(state.ramp.t)
      if (Math.abs(pose.angle) < 0.02) return
      const to = Math.max(0, RAMP_SEGMENTS[0].len - 30) / RAMP_PATH_LEN
      if (state.ramp.t <= to + 1e-3) return
      settle = {
        id,
        from: state.ramp.t,
        to,
        elapsed: 0,
        dur: 0.45 + 1.2 * (state.ramp.t - to)
      }
    } else if (id === 'pulley') {
      if (state.pulley.t < 1e-3) return
      settle = { id, from: state.pulley.t, to: 0, elapsed: 0, dur: 0.9 }
    }
  }

  function updateSettle(dt) {
    if (!settle) return
    settle.elapsed += dt
    const u = clamp(settle.elapsed / settle.dur, 0, 1)
    const e = u * u * (3 - 2 * u)
    const v = u >= 1 ? settle.to : lerp(settle.from, settle.to, e)
    if (settle.id === 'lever') state.lever.th = v
    else state[settle.id].t = v
    if (u >= 1) settle = null
  }

  // ------------------------------------------------------------ rough ink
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

  function roundRectPoints(x, y, w, h, rad, per = 4) {
    const pts = []
    const corners = [
      [x + w - rad, y + rad, -Math.PI / 2, 0],
      [x + w - rad, y + h - rad, 0, Math.PI / 2],
      [x + rad, y + h - rad, Math.PI / 2, Math.PI],
      [x + rad, y + rad, Math.PI, Math.PI * 1.5]
    ]
    for (const [cx, cy, a0, a1] of corners) {
      for (let i = 0; i <= per; i++) {
        const a = a0 + (a1 - a0) * (i / per)
        pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad])
      }
    }
    return pts
  }

  function strokeLoop(pts, seed = 0, amp = ROUGH) {
    p.noFill()
    for (let pass = 0; pass < 2; pass++) {
      p.beginShape()
      for (let i = 0; i < pts.length; i++) {
        const q = pts[i]
        const s = seed + i * 2.3 + pass * 11.7
        p.vertex(q[0] + jit(s, amp * 0.5), q[1] + jit(s + 5.1, amp * 0.5))
      }
      p.endShape(p.CLOSE)
    }
  }

  function blobPoints(cx, cy, w, h, seed = 0, amp = ROUGH, n = 20) {
    const pts = []
    for (let i = 0; i < n; i++) {
      const a = (i / n) * p.TWO_PI
      const k = jit(seed + i * 1.7, amp)
      pts.push([cx + Math.cos(a) * (w / 2 + k), cy + Math.sin(a) * (h / 2 + k)])
    }
    return pts
  }

  function fillBlob(cx, cy, w, h, color, seed = 0, amp = ROUGH) {
    const pts = blobPoints(cx, cy, w, h, seed, amp)
    p.noStroke()
    p.fill(...color)
    p.beginShape()
    for (const q of pts) p.vertex(q[0], q[1])
    p.endShape(p.CLOSE)
    return pts
  }

  // --------------------------------------------------------------- labels
  // "F" at full size with a real subscript, e.g. F_app.
  function forceLabel(x, y, sub, color, align = 'CENTER', size = TYPE.force, bg = true) {
    const subSize = size * 0.66
    p.textSize(size)
    const wF = p.textWidth('F')
    p.textSize(subSize)
    const wS = p.textWidth(sub)
    const padX = 6
    const padY = 3
    const w = wF + wS + padX * 2
    const h = size + padY * 2
    const x0 = align === 'CENTER' ? x - w / 2 : align === 'RIGHT' ? x - w : x
    if (bg) {
      p.noStroke()
      p.fill(255, 255, 255, 236)
      p.rect(x0, y - h / 2, w, h, 6)
    }
    p.fill(...color)
    p.textAlign(p.LEFT, p.CENTER)
    p.textSize(size)
    p.text('F', x0 + padX, y)
    p.textSize(subSize)
    p.text(sub, x0 + padX + wF, y + size * 0.26)
  }

  function arrow(x1, y1, x2, y2, color, seed = 0) {
    const len = Math.hypot(x2 - x1, y2 - y1)
    if (len < 1) return
    p.stroke(...color)
    p.strokeWeight(2.6)
    roughLine(x1, y1, x2, y2, seed, 0.55)
    const a = Math.atan2(y2 - y1, x2 - x1)
    const hl = clamp(len * 0.42, 5, 13)
    p.strokeWeight(2.3)
    roughLine(x2, y2, x2 - Math.cos(a - 0.42) * hl, y2 - Math.sin(a - 0.42) * hl, seed + 5.1, 0.3)
    roughLine(x2, y2, x2 - Math.cos(a + 0.42) * hl, y2 - Math.sin(a + 0.42) * hl, seed + 9.3, 0.3)
    p.noStroke()
    p.fill(...color)
    p.circle(x1, y1, 4.5)
  }

  // Curved arrow for a turning effect; the head follows the a0 -> a1 sweep.
  function arcArrow(cx, cy, rx, ry, a0, a1, color, seed = 0) {
    const steps = 20
    p.stroke(...color)
    p.strokeWeight(2.2)
    let prev = null
    for (let i = 0; i <= steps; i++) {
      const a = lerp(a0, a1, i / steps)
      const q = { x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) }
      if (prev) roughLine(prev.x, prev.y, q.x, q.y, seed + i * 1.7, 0.4)
      prev = q
    }
    const s = a1 >= a0 ? 1 : -1
    const a = a1
    const tx = -rx * Math.sin(a) * s
    const ty = ry * Math.cos(a) * s
    const ta = Math.atan2(ty, tx)
    const tipX = cx + rx * Math.cos(a)
    const tipY = cy + ry * Math.sin(a)
    const hl = 12
    p.strokeWeight(2.2)
    roughLine(tipX, tipY, tipX - Math.cos(ta - 0.5) * hl, tipY - Math.sin(ta - 0.5) * hl, seed + 91, 0.3)
    roughLine(tipX, tipY, tipX - Math.cos(ta + 0.5) * hl, tipY - Math.sin(ta + 0.5) * hl, seed + 93, 0.3)
  }

  // --------------------------------------------------------------- ground
  function drawCloud(cx, cy, sc) {
    const lobes = [
      [-56, 4, 30, 14],
      [-30, -10, 36, 18],
      [4, -18, 40, 20],
      [40, -4, 30, 14],
      [56, 8, 22, 10],
      [-54, 12, 26, 10],
      [0, 14, 54, 12]
    ]
    p.noStroke()
    p.fill(231, 239, 248)
    for (let i = 0; i < lobes.length; i++) {
      const [dx, dy, w, h] = lobes[i]
      p.ellipse(cx + dx * sc, cy + dy * sc, w * sc * 2, h * sc * 2)
    }
  }

  function drawCloudField(baseX, baseY, sc, offset) {
    const start = ((baseX - offset) % W + W) % W
    for (let x = start - W; x < W + 180; x += W) {
      drawCloud(x, baseY, sc)
    }
  }

  function drawSky(offset = 0) {
    drawCloudField(188, 168, 1.0, offset)
    drawCloudField(408, 108, 0.72, offset)
  }

  function drawGround() {
    p.stroke(...C.line)
    p.strokeWeight(2)
    roughLine(0, GROUND, W, GROUND, 7, 0.5)
    p.stroke(...C.faint)
    p.strokeWeight(1.4)
    for (let x = 16; x < W; x += 58) {
      roughLine(x, GROUND + 7, x + 16, GROUND + 7, 900 + x, 0.35)
    }
  }

  function drawSceneTitle(sc) {
    p.textAlign(p.LEFT, p.CENTER)
    p.fill(...C.ink)
    p.textSize(TYPE.title)
    p.text(sc.name, 36, 38)
    const w = p.textWidth(sc.name)
    p.fill(...C.muted)
    p.textSize(TYPE.machine)
    p.text('— ' + sc.machine, 36 + w + 10, 39)
  }

  function drawLegend() {
    const items = [
      ['app', C.app],
      ['f', C.fric],
      ['push', C.push],
      ['T', C.ten],
      ['g', C.grav],
      ['N', C.norm]
    ]
    let total = 0
    const widths = items.map(([sub]) => {
      p.textSize(TYPE.legend)
      const wf = p.textWidth('F')
      p.textSize(TYPE.legend * 0.66)
      const ws = p.textWidth(sub)
      return 18 + 5 + wf + ws + 14
    })
    total = widths.reduce((a, b) => a + b, 0) - 14
    let x = 924 - total
    for (let i = 0; i < items.length; i++) {
      const [sub, color] = items[i]
      p.stroke(...color)
      p.strokeWeight(3)
      p.line(x, 38, x + 17, 38)
      forceLabel(x + 22, 38, sub, color, 'LEFT', TYPE.legend, false)
      x += widths[i]
    }
  }

  function drawCaption(text) {
    const x = 86
    const y = 586
    const w = 788
    const h = 44
    p.noStroke()
    p.fill(...C.card)
    p.rect(x, y, w, h, 12)
    p.stroke(...C.line)
    p.strokeWeight(1.6)
    strokeLoop(roundRectPoints(x, y, w, h, 12), 771, 0.5)
    p.fill(...C.ink)
    p.textSize(TYPE.caption)
    p.textAlign(p.CENTER, p.CENTER)
    p.text(text, x + w / 2, y + h / 2 + 1)
  }

  // ----------------------------------------------------------------- ramp
  function rampAngleAt(d) {
    const c0 = RAMP_SEGMENTS[0].len
    const c1 = c0 + RAMP_SEGMENTS[1].len
    const w = 12
    if (d <= c0 - w) return 0
    if (d < c0 + w) return RAMP_ANGLE * ease01((d - (c0 - w)) / (2 * w))
    if (d <= c1 - w) return RAMP_ANGLE
    if (d < c1 + w) return RAMP_ANGLE * (1 - ease01((d - (c1 - w)) / (2 * w)))
    return 0
  }

  function rampPose(t) {
    const d = clamp(t, 0, 1) * RAMP_PATH_LEN
    let seg = RAMP_SEGMENTS[RAMP_SEGMENTS.length - 1]
    for (const s of RAMP_SEGMENTS) {
      if (d <= s.d0 + s.len) {
        seg = s
        break
      }
    }
    const u = seg.len > 0 ? clamp((d - seg.d0) / seg.len, 0, 1) : 0
    const angle = rampAngleAt(d)
    return {
      x: lerp(seg.a.x, seg.b.x, u),
      y: lerp(seg.a.y, seg.b.y, u),
      angle,
      tangent: { x: Math.cos(angle), y: Math.sin(angle) },
      normal: { x: Math.sin(angle), y: -Math.cos(angle) }
    }
  }

  function rampProject(w) {
    let best = null
    for (const seg of RAMP_SEGMENTS) {
      const dx = seg.b.x - seg.a.x
      const dy = seg.b.y - seg.a.y
      const len2 = dx * dx + dy * dy || 1
      const u = clamp(((w.x - seg.a.x) * dx + (w.y - seg.a.y) * dy) / len2, 0, 1)
      const px = seg.a.x + dx * u
      const py = seg.a.y + dy * u
      const dist = Math.hypot(w.x - px, w.y - py)
      if (!best || dist < best.dist) {
        best = { dist, d: seg.d0 + seg.len * u }
      }
    }
    return best
  }

  function drawTruck() {
    p.noStroke()
    p.fill(31, 41, 55, 16)
    p.ellipse(790, GROUND + 4, 310, 22)

    for (const wx of [720, 868]) {
      p.fill(...C.steelDark)
      p.stroke(...C.steelDark)
      p.strokeWeight(2)
      p.circle(wx, 494, 56)
      p.noStroke()
      p.fill(...C.steel)
      p.circle(wx, 494, 24)
      p.fill(...C.pencil)
      p.circle(wx, 494, 8)
    }

    p.fill(...C.steelDark)
    p.stroke(...C.steelDark)
    p.strokeWeight(1.5)
    p.rect(676, 442, 214, 16, 3)

    p.fill(...C.cab)
    p.stroke(...C.cabDark)
    p.strokeWeight(2)
    roughRect(790, 338, 116, 104, 311, 0.7)

    p.fill(239, 246, 255)
    p.stroke(...C.cabDark)
    p.strokeWeight(1.6)
    p.rect(806, 354, 56, 36, 4)

    p.noStroke()
    p.fill(254, 240, 138)
    p.circle(898, 414, 11)

    p.fill(...C.wood)
    p.stroke(...C.woodLine)
    p.strokeWeight(2)
    roughRect(662, 428, 128, 14, 321, 0.6)

    p.stroke(...C.woodLine)
    p.strokeWeight(1.2)
    for (let x = 678; x < 786; x += 24) {
      roughLine(x, 430, x, 440, 330 + x, 0.3)
    }
  }

  function drawRampStructure() {
    p.noStroke()
    p.fill(232, 221, 200)
    p.triangle(RAMP.bx, RAMP.by, RAMP.tx, RAMP.ty, RAMP.tx, RAMP.by)

    p.stroke(...C.woodLine)
    p.strokeWeight(2.4)
    roughLine(RAMP.bx, RAMP.by, RAMP.tx, RAMP.ty, 21, 0.7)
    roughLine(RAMP.tx, RAMP.ty, RAMP.tx, RAMP.by, 22, 0.6)
    roughLine(RAMP.tx, RAMP.by, RAMP.bx, RAMP.by, 23, 0.6)

    p.stroke(...C.woodDark)
    p.strokeWeight(1.3)
    for (let i = 1; i < 5; i++) {
      const f = i / 5
      const x = RAMP.bx + RAMP_D.x * f
      const y = RAMP.by + RAMP_D.y * f
      roughLine(x, y, x, RAMP.by, 30 + i, 0.4)
    }
  }

  function drawCrate(c, w = CRATE_W, h = CRATE_H, seed = 61) {
    p.push()
    p.translate(c.x, c.y)
    p.rotate(c.angle || 0)
    p.fill(...C.woodLight)
    p.stroke(...C.woodLine)
    p.strokeWeight(2.2)
    roughRect(-w / 2, -h / 2, w, h, seed, 0.7)
    p.pop()
  }

  // Centre of one crate edge in world space, so force arrows start on the
  // box boundary instead of cutting through the middle.
  function crateEdge(c, side) {
    const hw = CRATE_W / 2
    const hh = CRATE_H / 2
    const ca = Math.cos(c.angle || 0)
    const sa = Math.sin(c.angle || 0)
    let lx = 0
    let ly = 0
    if (side === 'top') ly = -hh
    else if (side === 'bottom') ly = hh
    else if (side === 'right') lx = hw
    else if (side === 'left') lx = -hw
    return {
      x: c.x + lx * ca - ly * sa,
      y: c.y + lx * sa + ly * ca
    }
  }

  function drawRampScene() {
    drawTruck()
    drawRampStructure()

    const c = rampPose(state.ramp.t)
    drawCrate(c)

    const fG = 68
    const fFric = fG * 0.18
    const level = Math.abs(c.angle) < 0.02
    const fN = fG * Math.cos(c.angle)
    const top = crateEdge(c, 'top')
    const bottom = crateEdge(c, 'bottom')
    const pushing = (drag && drag.kind === 'ramp') || playing
    const speed = motion.vel

    if (level) {
      // Level surface: the normal and weight are an equal, opposite pair on
      // the crate's top and bottom edges.
      arrow(top.x, top.y, top.x, top.y - fN, C.norm, 102)
      forceLabel(top.x, top.y - fN - 12, 'N', C.norm, 'CENTER')
      arrow(bottom.x, bottom.y, bottom.x, bottom.y + fG, C.grav, 101)
      forceLabel(bottom.x + 10, bottom.y + fG * 0.55, 'g', C.grav, 'LEFT')

      // Slowing shows constant kinetic friction; while driven, the applied
      // force follows the acceleration.
      const slowing = speed * motion.acc < 0 && Math.abs(speed) > 1
      if (slowing) {
        const dir = speed > 0 ? -1 : 1
        const edge = crateEdge(c, dir > 0 ? 'right' : 'left')
        const tipX = edge.x + dir * fFric
        arrow(edge.x, edge.y, tipX, edge.y, C.fric, 104)
        forceLabel(tipX + dir * 12, edge.y - 2, 'f', C.fric, dir > 0 ? 'LEFT' : 'RIGHT')
      } else if (pushing) {
        const dir = motion.acc > 2 ? 1 : motion.acc < -2 ? -1 : 0
        const mag = clamp((fG / G_PX) * Math.abs(motion.acc), 0, fG * FORCE_FACTOR_MAX)
        if (dir !== 0 && mag > 1) {
          const edge = crateEdge(c, dir > 0 ? 'right' : 'left')
          const tipX = edge.x + dir * mag
          arrow(edge.x, edge.y, tipX, edge.y, C.app, 103)
          forceLabel(tipX + dir * 12, edge.y - 2, 'app', C.app, dir > 0 ? 'LEFT' : 'RIGHT')
        }
      }
      return
    }

    // On the ramp, anchor each force on the box edge facing that force.
    const fApp = Math.max(0, -fG * c.tangent.y + (fG / G_PX) * motion.acc)
    const right = crateEdge(c, 'right')
    arrow(top.x, top.y, top.x + c.normal.x * fN, top.y + c.normal.y * fN, C.norm, 102)
    forceLabel(
      top.x + c.normal.x * (fN + 12),
      top.y + c.normal.y * (fN + 12),
      'N',
      C.norm,
      'CENTER'
    )
    arrow(bottom.x, bottom.y, bottom.x, bottom.y + fG, C.grav, 101)
    forceLabel(bottom.x + 10, bottom.y + fG * 0.55, 'g', C.grav, 'LEFT')
    if (pushing && fApp > 1) {
      arrow(
        right.x,
        right.y,
        right.x + c.tangent.x * fApp,
        right.y + c.tangent.y * fApp,
        C.app,
        103
      )
      forceLabel(
        right.x + c.tangent.x * (fApp + 12),
        right.y + c.tangent.y * (fApp + 12) - 2,
        'app',
        C.app,
        c.tangent.x >= 0 ? 'LEFT' : 'RIGHT'
      )
    }

    // Kinetic friction opposes the slide and keeps a constant length, so it
    // never grows with the crate's speed.
    if (Math.abs(speed) > 1) {
      const dir = speed > 0 ? -1 : 1
      const edge = crateEdge(c, dir > 0 ? 'right' : 'left')
      const tipX = edge.x + c.tangent.x * dir * fFric
      const tipY = edge.y + c.tangent.y * dir * fFric
      arrow(edge.x, edge.y, tipX, tipY, C.fric, 104)
      forceLabel(
        tipX + c.tangent.x * dir * 12,
        tipY + c.tangent.y * dir * 12 - 2,
        'f',
        C.fric,
        c.tangent.x * dir >= 0 ? 'LEFT' : 'RIGHT'
      )
    }
  }

  // --------------------------------------------------------------- pulley
  function pulleyHandY(t) {
    return lerp(PULLEY.handTop, PULLEY.handBot, t)
  }

  function pulleyLoadTop(t) {
    return lerp(PULLEY.loadTop0, PULLEY.loadTop1, t)
  }

  function drawCeiling() {
    const y = CEIL_Y
    p.noStroke()
    p.fill(232, 236, 242)
    p.rect(520, y - 12, 420, 14, 2)

    p.stroke(...C.steelDark)
    p.strokeWeight(1.6)
    roughLine(520, y - 12, 940, y - 12, 431, 0.4)
    roughLine(520, y + 2, 940, y + 2, 432, 0.4)

    p.stroke(...C.faint)
    p.strokeWeight(1.2)
    for (let x = 530; x < 936; x += 30) {
      roughLine(x, y - 11, x - 9, y - 4, 440 + x, 0.3)
    }

    // hanger and brace
    p.stroke(...C.steelDark)
    p.strokeWeight(5)
    roughLine(PULLEY.x, y + 2, PULLEY.x, PULLEY.wheelY - PULLEY.r + 3, 433, 0.3)
    p.noStroke()
    p.fill(...C.steelDark)
    p.triangle(PULLEY.x - 17, y + 2, PULLEY.x + 17, y + 2, PULLEY.x, y + 20)
  }

  function drawPulleyScene() {
    const handY = pulleyHandY(state.pulley.t)
    const loadTop = pulleyLoadTop(state.pulley.t)
    const loadCY = loadTop + PULLEY.loadH / 2

    drawCeiling()

    // wheel
    p.fill(226, 232, 240)
    p.stroke(...C.steelDark)
    p.strokeWeight(2)
    p.circle(PULLEY.x, PULLEY.wheelY, PULLEY.r * 2)
    p.noFill()
    p.stroke(...C.steel)
    p.strokeWeight(3)
    p.circle(PULLEY.x, PULLEY.wheelY, PULLEY.r * 1.45)
    p.fill(...C.steelDark)
    p.noStroke()
    p.circle(PULLEY.x, PULLEY.wheelY, 8)

    // rope over the top half of the wheel
    p.noFill()
    p.stroke(90, 90, 90)
    p.strokeWeight(3)
    p.arc(PULLEY.x, PULLEY.wheelY, (PULLEY.r + 1) * 2, (PULLEY.r + 1) * 2, p.PI, p.TWO_PI)
    roughLine(PULLEY.left, PULLEY.wheelY, PULLEY.left, handY - 8, 411, 0.5)
    roughLine(PULLEY.right, PULLEY.wheelY, PULLEY.right, loadTop + 2, 412, 0.5)

    // handle
    p.fill(...C.wood)
    p.stroke(...C.woodLine)
    p.strokeWeight(2)
    p.rect(PULLEY.left - 29, handY - 8, 58, 16, 7)
    p.stroke(...C.woodLine)
    p.strokeWeight(1.3)
    roughLine(PULLEY.left - 24, handY, PULLEY.left + 24, handY, 413, 0.3)

    // load, hooked to the centre of its top edge
    drawCrate({ x: PULLEY.right, y: loadCY, angle: 0 }, PULLEY.loadW, PULLEY.loadH, 451)
    p.fill(...C.steelDark)
    p.noStroke()
    p.circle(PULLEY.right, loadTop, 6)

    // Fixed pulley: the tension equals the load force, and the hand pulls with
    // the same force, just in the opposite direction.
    const contact = clamp(1 - state.pulley.t / 0.02, 0, 1)
    const pulling = (drag && drag.kind === 'pulley') || playing
    const fG = 58
    const fN = fG * contact
    const fT = pulling ? fG * forceFactor() * (1 - contact) : 0

    if (fN > 1) {
      const nx = PULLEY.right - 16
      const ny = loadTop
      arrow(nx, ny, nx, ny - fN, C.norm, 204)
      forceLabel(nx - 8, ny - fN / 2, 'N', C.norm, 'RIGHT')
    }
    if (fT > 1) {
      arrow(PULLEY.left, handY + 8, PULLEY.left, handY + 8 + fT, C.app, 201)
      arrow(PULLEY.right + 16, loadTop - 6, PULLEY.right + 16, loadTop - 6 - fT, C.ten, 202)
      forceLabel(PULLEY.left - 14, handY + 8 + fT / 2, 'app', C.app, 'RIGHT')
      forceLabel(PULLEY.right + 28, loadTop - 6 - fT / 2, 'T', C.ten, 'LEFT')
    }
    const gx = PULLEY.right
    const gy = loadTop + PULLEY.loadH
    arrow(gx, gy, gx, gy + fG, C.grav, 203)
    forceLabel(gx + 10, gy + fG * 0.55, 'g', C.grav, 'LEFT')
  }

  // ---------------------------------------------------------------- lever
  function leverPoint(lx, ly, th) {
    return {
      x: LEVER.px + lx * Math.cos(th) - ly * Math.sin(th),
      y: LEVER.py + lx * Math.sin(th) + ly * Math.cos(th)
    }
  }

  function leverRock(th) {
    const ly = -(LEVER.thick / 2) - LEVER.rockR * 0.92
    return leverPoint(-LEVER.rockD, ly, th)
  }

  function leverGrip(th) {
    return leverPoint(LEVER.right, -24, th)
  }

  function leverTarget(w) {
    const grip = leverGrip(state.lever.th)
    return Math.hypot(w.x - grip.x, w.y - grip.y) < 46 ? 'grip' : null
  }

  function drawLeverScene() {
    const st = state.lever
    const th = st.th
    const rock = leverRock(th)
    const grip = leverGrip(th)

    // fulcrum
    p.fill(203, 213, 225)
    p.stroke(...C.steelDark)
    p.strokeWeight(2)
    p.triangle(356, GROUND, 444, GROUND, LEVER.px, LEVER.py)
    p.stroke(...C.faint)
    p.strokeWeight(1.3)
    roughLine(362, GROUND - 10, 438, GROUND - 10, 501, 0.4)

    // beam
    p.push()
    p.translate(LEVER.px, LEVER.py)
    p.rotate(th)
    p.fill(...C.wood)
    p.stroke(...C.woodLine)
    p.strokeWeight(2.2)
    p.rect(-LEVER.left, -LEVER.thick / 2, LEVER.left + LEVER.right, LEVER.thick, 5)
    p.stroke(...C.woodDark)
    p.strokeWeight(1.2)
    roughLine(-LEVER.left + 8, -3, LEVER.right - 8, -3, 511, 0.35)
    roughLine(-LEVER.left + 8, 4, LEVER.right - 8, 4, 512, 0.35)

    // grip: a vertical bar and knob at the effort end
    p.fill(...C.woodDark)
    p.stroke(...C.woodLine)
    p.strokeWeight(1.8)
    p.rect(LEVER.right - 7, -32, 14, 26, 6)
    p.fill(...C.wood)
    p.noStroke()
    p.rect(LEVER.right - 4, -30, 8, 22, 4)
    p.fill(...C.steelDark)
    p.stroke(255, 255, 255, 150)
    p.strokeWeight(1.4)
    p.circle(LEVER.right, -30, 12)

    p.fill(...C.steelDark)
    p.noStroke()
    p.circle(0, 0, 10)
    p.pop()

    // rock
    fillBlob(rock.x, rock.y, LEVER.rockR * 2, LEVER.rockR * 1.75, C.rock, 521, 1.8)
    p.noStroke()
    p.fill(255, 255, 255, 60)
    p.ellipse(rock.x - 7, rock.y - 8, 18, 12)

    // Beam moments: F_app times the effort arm equals F_push times the rock
    // arm. While the rock rests on the floor, F_N carries its weight instead.
    const contact = clamp(1 - (th - LEVER.thRest) / 0.05, 0, 1)
    const fG = 72
    const fN = fG * contact
    const fPush = fG * forceFactor() * (1 - contact)
    const fApp = fPush * (LEVER.rockD / LEVER.right)

    arrow(rock.x, rock.y, rock.x, rock.y + fG, C.grav, 531)
    forceLabel(rock.x + LEVER.rockR + 6, rock.y + fG - 10, 'g', C.grav, 'LEFT')
    if (fN > 1) {
      arrow(rock.x, rock.y, rock.x, rock.y - fN, C.norm, 534)
      forceLabel(rock.x - 8, rock.y - fN / 2, 'N', C.norm, 'RIGHT')
    }
    if (fPush > 1) {
      arrow(rock.x, rock.y, rock.x, rock.y - fPush, C.push, 532)
      forceLabel(rock.x + LEVER.rockR + 6, rock.y - fPush + 10, 'push', C.push, 'LEFT')
    }
    if (fApp > 2) {
      arrow(grip.x, grip.y - fApp, grip.x, grip.y - 2, C.app, 533)
      forceLabel(grip.x + 14, grip.y - fApp / 2, 'app', C.app, 'LEFT')
    }
  }

  // ---------------------------------------------------------------- screw
  function screwAngle(t) {
    return -0.4 + t * SCREW.turns * Math.PI * 2
  }

  function screwKnob(t) {
    const a = screwAngle(t)
    return {
      x: SCREW.x + SCREW.orbitRx * Math.cos(a),
      y: SCREW.hubY + SCREW.orbitRy * Math.sin(a),
      a
    }
  }

  function screwNutY(t) {
    return lerp(SCREW.nutLow, SCREW.nutHigh, t)
  }

  function screwTarget(w) {
    const knob = screwKnob(state.screw.t)
    if (Math.hypot(w.x - knob.x, w.y - knob.y) < 50) return 'crank'
    if (distToSegment(w, { x: SCREW.x, y: SCREW.hubY }, knob) < 24) return 'crank'
    return null
  }

  function drawScrewScene() {
    const t = state.screw.t
    const dir = state.screw.dir
    const nutY = screwNutY(t)
    const nutTop = nutY - SCREW.nutH / 2
    const crateTop = nutTop - SCREW.crateH
    const crateCY = crateTop + SCREW.crateH / 2

    // base
    p.noStroke()
    p.fill(31, 41, 55, 14)
    p.ellipse(SCREW.x, GROUND + 4, SCREW.baseW * 1.08, 18)

    p.fill(...C.steel)
    p.stroke(...C.steelDark)
    p.strokeWeight(2.2)
    roughRect(SCREW.x - SCREW.baseW / 2, SCREW.baseTop, SCREW.baseW, GROUND - SCREW.baseTop, 701, 0.7)
    p.fill(...C.steelDark)
    p.noStroke()
    p.rect(SCREW.x - SCREW.baseW / 2 + 10, SCREW.baseTop + 3, SCREW.baseW - 20, 6, 3)
    for (const dx of [-62, 62]) {
      p.fill(...C.steelDark)
      p.circle(SCREW.x + dx, SCREW.baseTop + 18, 8)
      p.fill(226, 232, 240)
      p.circle(SCREW.x + dx, SCREW.baseTop + 18, 3)
    }

    // threaded post
    p.fill(...C.steel)
    p.stroke(...C.steelDark)
    p.strokeWeight(2)
    p.rect(SCREW.x - SCREW.shaftW / 2, SCREW.shaftTop, SCREW.shaftW, SCREW.baseTop - SCREW.shaftTop, 5)

    // The screw spins in place, so its thread silhouette does not move. A
    // light stripe on the post sweeps across the front to show the rotation.
    const spinA = screwAngle(t) + Math.PI / 2
    const spinDepth = Math.sin(spinA)
    if (spinDepth > 0.01) {
      const spinX = SCREW.x + (SCREW.shaftW / 2 - 3) * Math.cos(spinA)
      p.stroke(226, 232, 240, 70 + 150 * spinDepth)
      p.strokeWeight(1.5 + 2.2 * spinDepth)
      p.line(spinX, SCREW.shaftTop + 3, spinX, SCREW.baseTop - 4)
    }

    p.stroke(...C.steelDark)
    p.strokeWeight(1.8)
    const ridgeStart = SCREW.shaftTop + 18
    for (let yy = ridgeStart - SCREW.pitch; yy < SCREW.baseTop - 10; yy += SCREW.pitch) {
      if (yy < SCREW.shaftTop + 6) continue
      roughLine(
        SCREW.x - SCREW.shaftW / 2 + 1,
        yy,
        SCREW.x + SCREW.shaftW / 2 - 1,
        yy - 10,
        710 + yy * 0.01,
        0.35
      )
    }

    // nut
    p.fill(...C.steelDark)
    p.stroke(...C.ink)
    p.strokeWeight(2.2)
    p.rect(SCREW.x - SCREW.nutW / 2, nutTop, SCREW.nutW, SCREW.nutH, 4)
    p.fill(...C.steel)
    p.noStroke()
    p.rect(SCREW.x - SCREW.nutW / 2 + 4, nutTop + 4, SCREW.nutW - 8, SCREW.nutH - 8, 3)
    p.stroke(...C.steelDark)
    p.strokeWeight(1.4)
    for (let i = 1; i < 3; i++) {
      const yy = nutTop + (SCREW.nutH / 3) * i
      roughLine(SCREW.x - SCREW.nutW / 2 + 9, yy, SCREW.x + SCREW.nutW / 2 - 9, yy, 720 + i, 0.3)
    }
    p.fill(...C.steelDark)
    p.noStroke()
    p.circle(SCREW.x - SCREW.nutW / 2 + 12, nutY, 5)
    p.circle(SCREW.x + SCREW.nutW / 2 - 12, nutY, 5)

    // load
    drawCrate({ x: SCREW.x, y: crateCY, angle: 0 }, SCREW.crateW, SCREW.crateH, 731)
    p.stroke(...C.woodDark)
    p.strokeWeight(1.4)
    const inset = 8
    const bx0 = SCREW.x - SCREW.crateW / 2 + inset
    const bx1 = SCREW.x + SCREW.crateW / 2 - inset
    const by0 = crateTop + inset
    const by1 = crateTop + SCREW.crateH - inset
    roughLine(bx0, by0, bx1, by1, 732, 0.35)
    roughLine(bx0, by1, bx1, by0, 733, 0.35)

    // crank: a handle turning about the vertical axis, seen edge-on
    p.noFill()
    p.stroke(...C.faint)
    p.strokeWeight(1.1)
    p.ellipse(SCREW.x, SCREW.hubY, SCREW.orbitRx * 2, SCREW.orbitRy * 2)

    const arcA = Math.PI * 0.8
    const arcB = arcA + Math.PI * 1.4
    if (dir >= 0) arcArrow(SCREW.x, SCREW.hubY, 120, 36, arcA, arcB, C.muted, 740)
    else arcArrow(SCREW.x, SCREW.hubY, 120, 36, arcB, arcA, C.muted, 740)

    p.fill(...C.steelDark)
    p.noStroke()
    p.rect(SCREW.x - 7, SCREW.hubY, 14, SCREW.shaftTop - SCREW.hubY + 4, 3)

    const knob = screwKnob(t)
    p.stroke(...C.steelDark)
    p.strokeWeight(10)
    p.strokeCap(p.ROUND)
    p.line(SCREW.x, SCREW.hubY, knob.x, knob.y)
    p.stroke(226, 232, 240)
    p.strokeWeight(3)
    p.line(SCREW.x, SCREW.hubY - 2, knob.x, knob.y - 2)
    p.strokeCap(p.ROUND)

    p.fill(...C.steel)
    p.stroke(...C.steelDark)
    p.strokeWeight(2)
    p.circle(SCREW.x, SCREW.hubY, 18)
    p.fill(...C.steelDark)
    p.noStroke()
    p.circle(SCREW.x, SCREW.hubY, 7)

    p.fill(...C.wood)
    p.stroke(...C.woodLine)
    p.strokeWeight(2)
    p.circle(knob.x, knob.y, 18)
    p.fill(255, 255, 255, 90)
    p.noStroke()
    p.circle(knob.x - 3, knob.y - 4, 5)

    // forces
    // F_push runs alongside the load: tail on the nut, tip near the load top.
    const s = dir >= 0 ? 1 : -1
    const ma = (Math.PI * 2 * SCREW.orbitRx) / SCREW.pitch
    // Ideal screw: one turn moves the load one pitch while the crank travels
    // 2 pi R, so F_app = F_push / (2 pi R / pitch). F_app is drawn at 2x for
    // visibility.
    const fPush = SCREW.fG * clamp(1 + (s * motion.acc) / G_PX, 0, FORCE_FACTOR_MAX)
    const fApp = (fPush / ma) * 2
    const pushX = SCREW.x - SCREW.crateW / 2 - 14
    const pushBase = crateTop + SCREW.crateH
    const pushTail = s >= 0 ? pushBase : pushBase - fPush
    const pushTip = s >= 0 ? pushBase - fPush : pushBase
    if (fPush > 1) {
      arrow(pushX, pushTail, pushX, pushTip, C.push, 750)
      forceLabel(pushX - 10, (pushTail + pushTip) / 2, 'push', C.push, 'RIGHT')
    }

    const gX = SCREW.x + SCREW.crateW / 2 - 2
    const gTip = crateCY + SCREW.fG
    arrow(gX, crateCY, gX, gTip, C.grav, 751)
    forceLabel(gX + 8, gTip - 6, 'g', C.grav, 'LEFT')

    const tx = -SCREW.orbitRx * Math.sin(knob.a) * s
    const ty = SCREW.orbitRy * Math.cos(knob.a) * s
    const tl = Math.hypot(tx, ty) || 1
    const ux = tx / tl
    const uy = ty / tl
    const appTipX = knob.x + ux * fApp
    const appTipY = knob.y + uy * fApp
    if (fApp > 1) {
      arrow(knob.x, knob.y, appTipX, appTipY, C.app, 752)
      forceLabel(appTipX + ux * 16, appTipY + uy * 16 - 2, 'app', C.app, ux >= 0 ? 'LEFT' : 'RIGHT')
    }
  }

  // ---------------------------------------------------------------- wheel
  function wheelKnob() {
    const a = -Math.PI / 2 + state.wheel.angle
    return {
      x: WHEEL.x + WHEEL.crankR * Math.cos(a),
      y: WHEEL.cy + WHEEL.crankR * Math.sin(a),
      a
    }
  }

  function wheelScroll() {
    return state.wheel.angle * WHEEL.r
  }

  function wheelTarget(w) {
    const knob = wheelKnob()
    if (Math.hypot(w.x - knob.x, w.y - knob.y) < 38) return 'crank'
    if (Math.hypot(w.x - WHEEL.x, w.y - WHEEL.cy) <= WHEEL.axleR + 4) return null
    if (distToSegment(w, { x: WHEEL.x, y: WHEEL.cy }, knob) < 20) return 'crank'
    return null
  }

  function drawTree(x, baseY, sc = 1) {
    p.fill(...C.woodDark)
    p.stroke(...C.woodLine)
    p.strokeWeight(1.4)
    p.rect(x - 5 * sc, baseY - 48 * sc, 10 * sc, 48 * sc, 2)

    p.fill(148, 187, 148)
    p.stroke(104, 148, 104)
    p.strokeWeight(1.4)
    p.circle(x - 15 * sc, baseY - 56 * sc, 38 * sc)
    p.circle(x + 15 * sc, baseY - 55 * sc, 36 * sc)
    p.circle(x, baseY - 78 * sc, 48 * sc)

    p.noStroke()
    p.fill(174, 207, 174)
    p.circle(x - 8 * sc, baseY - 84 * sc, 16 * sc)
  }

  function drawWheelHills(scroll) {
    const period = 460
    const shift = (scroll * 0.45) % period
    for (let i = -1; i <= 2; i++) {
      const x = i * period + 210 - shift
      p.noStroke()
      p.fill(226, 238, 226)
      p.arc(x, GROUND, 360, 170, Math.PI, p.TWO_PI, p.CHORD)
      p.fill(214, 231, 214)
      p.arc(x + 90, GROUND, 260, 130, Math.PI, p.TWO_PI, p.CHORD)
    }
  }

  function drawWheelRoad(scroll) {
    p.noStroke()
    p.fill(232, 238, 245)
    p.rect(0, GROUND, W, 42)
    p.fill(219, 227, 237)
    p.rect(0, GROUND + 33, W, 9)

    p.stroke(...C.line)
    p.strokeWeight(1.8)
    roughLine(0, GROUND, W, GROUND, 850, 0.5)
    roughLine(0, GROUND + 42, W, GROUND + 42, 851, 0.5)

    p.stroke(250, 250, 252)
    p.strokeWeight(5)
    const dashGap = 96
    const dashShift = scroll % dashGap
    for (let i = -1; i <= W / dashGap + 1; i++) {
      const x = i * dashGap + 24 - dashShift
      roughLine(x, GROUND + 21, x + 44, GROUND + 21, 860 + i, 0.3)
    }

    p.stroke(188, 200, 214)
    p.strokeWeight(2)
    const tickGap = 54
    const tickShift = (scroll * 1.6) % tickGap
    for (let i = -1; i <= W / tickGap + 1; i++) {
      const x = i * tickGap + 12 - tickShift
      roughLine(x, GROUND + 10, x + 12, GROUND + 10, 870 + i, 0.3)
      roughLine(x + 20, GROUND + 31, x + 30, GROUND + 31, 880 + i, 0.3)
    }
  }

  function drawWheelScene() {
    const angle = state.wheel.angle
    const dir = state.wheel.dir
    const scroll = wheelScroll()
    const spin = angle

    drawWheelHills(scroll)
    drawWheelRoad(scroll)

    // roadside trees scroll with the road
    const treeGap = 300
    const treeShift = scroll % treeGap
    for (let i = -1; i <= W / treeGap + 1; i++) {
      drawTree(i * treeGap + 110 - treeShift, GROUND + 2, 0.9)
    }

    // contact shadow
    p.noStroke()
    p.fill(31, 41, 55, 18)
    p.ellipse(WHEEL.x, GROUND + 6, WHEEL.r * 2 + 40, 18)

    // tyre
    p.noFill()
    p.stroke(...C.steelDark)
    p.strokeWeight(WHEEL.tire)
    p.circle(WHEEL.x, WHEEL.cy, (WHEEL.r - WHEEL.tire / 2) * 2)

    // tread, turning with the wheel
    p.stroke(110, 124, 142)
    p.strokeWeight(3)
    for (let i = 0; i < 24; i++) {
      const a = -Math.PI / 2 + spin + (i * Math.PI * 2) / 24
      const r0 = WHEEL.r - WHEEL.tire + 1
      const r1 = WHEEL.r - 1
      p.line(
        WHEEL.x + Math.cos(a) * r0,
        WHEEL.cy + Math.sin(a) * r0,
        WHEEL.x + Math.cos(a) * r1,
        WHEEL.cy + Math.sin(a) * r1
      )
    }

    // rim
    p.noFill()
    p.stroke(...C.steel)
    p.strokeWeight(6)
    p.circle(WHEEL.x, WHEEL.cy, (WHEEL.r - WHEEL.tire + 2) * 2)
    p.stroke(...C.steelDark)
    p.strokeWeight(1.5)
    p.circle(WHEEL.x, WHEEL.cy, (WHEEL.r - WHEEL.tire - 4) * 2)

    // spokes
    p.stroke(...C.steelDark)
    p.strokeWeight(3.2)
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI / 2 + spin + (i * Math.PI) / 4
      p.line(
        WHEEL.x + Math.cos(a) * (WHEEL.axleR - 2),
        WHEEL.cy + Math.sin(a) * (WHEEL.axleR - 2),
        WHEEL.x + Math.cos(a) * (WHEEL.r - WHEEL.tire - 8),
        WHEEL.cy + Math.sin(a) * (WHEEL.r - WHEEL.tire - 8)
      )
    }

    // axle
    p.fill(...C.steel)
    p.stroke(...C.steelDark)
    p.strokeWeight(2.2)
    p.circle(WHEEL.x, WHEEL.cy, WHEEL.axleR * 2)
    p.fill(226, 232, 240)
    p.noStroke()
    p.circle(WHEEL.x, WHEEL.cy, WHEEL.axleR * 2 - 8)
    p.fill(...C.steelDark)
    p.circle(WHEEL.x, WHEEL.cy, 10)

    // crank arm and handle
    const knob = wheelKnob()
    p.stroke(...C.steelDark)
    p.strokeWeight(11)
    p.strokeCap(p.ROUND)
    p.line(WHEEL.x, WHEEL.cy, knob.x, knob.y)
    p.stroke(226, 232, 240)
    p.strokeWeight(3)
    p.line(WHEEL.x, WHEEL.cy - 2, knob.x, knob.y - 2)
    p.strokeCap(p.ROUND)

    p.fill(...C.wood)
    p.stroke(...C.woodLine)
    p.strokeWeight(2)
    p.circle(knob.x, knob.y, WHEEL.knobR * 2)
    p.fill(255, 255, 255, 90)
    p.noStroke()
    p.circle(knob.x - 3, knob.y - 4, 5)

    // F_push at the axle, pointing the way the wheel drives.
    // Sit it just above the axle so the crank handle cannot cover the head.
    const s = dir >= 0 ? 1 : -1
    // Ideal wheel and axle: F_app at the crank balances F_push at the axle,
    // so F_app = F_push * 30/76. F_app is drawn at 2x for visibility.
    const ma = WHEEL.crankR / WHEEL.axleR
    const speed = Math.abs(motion.vel)
    const gate = ease01((speed - 1) / 6)
    const dyn = clamp(1 + (s * motion.acc) / G_PX, 0, FORCE_FACTOR_MAX)
    const fPush = WHEEL.fPush * gate * dyn
    const fApp = (fPush / ma) * 2
    const pushY = WHEEL.cy - 16
    const pushStartX = WHEEL.x + s * (WHEEL.axleR - 4)
    const pushTipX = pushStartX + s * fPush
    if (fPush > 1) {
      arrow(pushStartX, pushY, pushTipX, pushY, C.push, 785)
      forceLabel((pushStartX + pushTipX) / 2, pushY - 20, 'push', C.push, 'CENTER')
    }

    // turning arrow outside the tyre
    const arcA = -Math.PI * 0.78
    const arcB = arcA + Math.PI * 0.72
    if (dir >= 0) arcArrow(WHEEL.x, WHEEL.cy, WHEEL.r + 22, WHEEL.r + 22, arcA, arcB, C.muted, 780)
    else arcArrow(WHEEL.x, WHEEL.cy, WHEEL.r + 22, WHEEL.r + 22, arcB, arcA, C.muted, 780)

    // F_app at the crank handle
    const ux = -Math.sin(knob.a) * s
    const uy = Math.cos(knob.a) * s
    const appTipX = knob.x + ux * fApp
    const appTipY = knob.y + uy * fApp
    if (fApp > 1) {
      arrow(knob.x, knob.y, appTipX, appTipY, C.app, 790)
      forceLabel(appTipX + ux * 12, appTipY + uy * 12 - 2, 'app', C.app, ux >= 0 ? 'LEFT' : 'RIGHT')
    }
  }

  // ---------------------------------------------------------------- wedge
  function wedgeTip(t) {
    return lerp(WEDGE.tipTop, WEDGE.tipBot, t)
  }

  function wedgeGap(t) {
    return WEDGE.gapMax * clamp((wedgeTip(t) - WEDGE.tipTop) / (WEDGE.tipBot - WEDGE.tipTop), 0, 1)
  }

  // The wedge only pushes on the log while its tip is in the wood and the axe
  // is actually driving into the split. At rest, or while the axe is pulled
  // back out, F_push drops to zero.
  function wedgePushForce() {
    const tipY = wedgeTip(state.wedge.t)
    const contact = clamp((tipY - (WEDGE.cy - WEDGE.r) + 4) / 14, 0, 1)
    const drive = ease01((motion.vel - 1) / 6)
    return 78 * contact * drive * clamp(1 + motion.acc / G_PX, 0, FORCE_FACTOR_MAX)
  }

  function drawLogHalf(cx, side) {
    const r = WEDGE.r
    p.fill(...C.wood)
    p.stroke(...C.woodLine)
    p.strokeWeight(2)

    if (side === 'left') {
      p.arc(cx, WEDGE.cy, r * 2, r * 2, p.HALF_PI, p.PI * 1.5, p.CHORD)
    } else {
      p.arc(cx, WEDGE.cy, r * 2, r * 2, -p.HALF_PI, p.HALF_PI, p.CHORD)
    }

    // bark
    p.noFill()
    p.stroke(...C.woodDark)
    p.strokeWeight(7)
    if (side === 'left') {
      p.arc(cx, WEDGE.cy, r * 2, r * 2, p.HALF_PI, p.PI * 1.5)
    } else {
      p.arc(cx, WEDGE.cy, r * 2, r * 2, -p.HALF_PI, p.HALF_PI)
    }

    // split face
    p.stroke(...C.woodLine)
    p.strokeWeight(2)
    roughLine(cx, WEDGE.cy - r + 4, cx, WEDGE.cy + r - 4, side === 'left' ? 601 : 602, 0.6)

    // rings
    p.noFill()
    p.stroke(...C.woodDark)
    p.strokeWeight(1.4)
    for (const rr of [r * 0.3, r * 0.55, r * 0.8]) {
      if (side === 'left') {
        p.arc(cx, WEDGE.cy, rr * 2, rr * 2, p.HALF_PI, p.PI * 1.5)
      } else {
        p.arc(cx, WEDGE.cy, rr * 2, rr * 2, -p.HALF_PI, p.HALF_PI)
      }
    }
  }

  function drawAxe(tipY) {
    const headTop = tipY - 78
    const handleTop = WEDGE.handleTop + (tipY - WEDGE.tipTop)

    // handle
    p.stroke(...C.woodDark)
    p.strokeWeight(12)
    roughLine(WEDGE.cx, handleTop, WEDGE.cx, tipY - 58, 611, 0.5)

    // collar
    p.fill(...C.steelDark)
    p.noStroke()
    p.rect(WEDGE.cx - 13, tipY - 68, 26, 14, 3)

    // head
    p.fill(...C.steel)
    p.stroke(...C.steelDark)
    p.strokeWeight(2.2)
    p.beginShape()
    p.vertex(WEDGE.cx - 34, headTop)
    p.vertex(WEDGE.cx + 34, headTop)
    p.vertex(WEDGE.cx, tipY)
    p.endShape(p.CLOSE)

    p.stroke(226, 232, 240)
    p.strokeWeight(2)
    roughLine(WEDGE.cx, headTop + 8, WEDGE.cx, tipY - 12, 612, 0.4)
  }

  function drawWedgeScene() {
    const t = state.wedge.t
    const tipY = wedgeTip(t)
    const g = wedgeGap(t)
    const handleTop = WEDGE.handleTop + (tipY - WEDGE.tipTop)

    p.noStroke()
    p.fill(31, 41, 55, 14)
    p.ellipse(WEDGE.cx, GROUND + 4, 240, 18)

    drawLogHalf(WEDGE.cx - g / 2, 'left')
    drawLogHalf(WEDGE.cx + g / 2, 'right')
    drawAxe(tipY)

    // Ideal wedge: the tip moves 108 px while the two halves open 84 px, so
    // F_app = F_push * 84/108.
    const fPush = wedgePushForce()
    const fApp = fPush * (WEDGE.gapMax / (WEDGE.tipBot - WEDGE.tipTop))
    const half = g / 2

    if (fApp > 1) {
      arrow(WEDGE.cx, handleTop + 30, WEDGE.cx, handleTop + 30 + fApp, C.app, 621)
      forceLabel(WEDGE.cx + 13, handleTop + 30 + fApp / 2, 'app', C.app, 'LEFT')
    }

    if (fPush > 1) {
      const lTail = WEDGE.cx - half - 12
      const rTail = WEDGE.cx + half + 12
      arrow(lTail, WEDGE.cy, lTail - fPush, WEDGE.cy, C.push, 622)
      arrow(rTail, WEDGE.cy, rTail + fPush, WEDGE.cy, C.push, 623)
      forceLabel(lTail - fPush - 8, WEDGE.cy, 'push', C.push, 'RIGHT')
      forceLabel(rTail + fPush + 8, WEDGE.cy, 'push', C.push, 'LEFT')
    }
  }

  // ----------------------------------------------------------------- tabs
  function captionText() {
    const id = scenes[sceneIndex].id
    if (id === 'ramp') {
      const pose = rampPose(state.ramp.t)
      const pushing = (drag && drag.kind === 'ramp') || playing
      const sliding = Math.abs(motion.vel) > 1
      if (Math.abs(pose.angle) < 0.02) {
        if (!pushing && sliding) {
          return 'Sliding to a stop: a small, constant F_f opposes the motion.'
        }
        return 'On the level, F_N balances F_g; F_app speeds the crate up and F_f slows it down.'
      }
      if (!pushing && sliding) {
        return 'Released: F_app is zero, so only a small F_f up the ramp opposes the slide.'
      }
      return 'F_N supports part of the weight: F_app is smaller than F_g, but the push is longer.'
    }
    if (id === 'pulley') {
      const contact = clamp(1 - state.pulley.t / 0.02, 0, 1)
      if (contact > 0.5) {
        return 'On the floor, F_N balances F_g and there is no tension.'
      }
      if ((drag && drag.kind === 'pulley') || playing) {
        return 'While you pull, F_app and F_T are the same size — the pulley only changes the direction.'
      }
      return 'Handle released: F_app and F_T are zero, so only F_g acts on the box.'
    }
    if (id === 'wedge') {
      if (wedgePushForce() <= 1) {
        return 'The wedge pushes nothing while it is at rest; drive it down to split the log.'
      }
      return 'F_app pushes down; the wedge pushes the log apart with F_push.'
    }
    if (id === 'screw') {
      return state.screw.dir < 0
        ? 'Turn the other way and the thread drives the load down.'
        : 'Turn the crank: a small F_app becomes a strong upward F_push.'
    }
    if (id === 'wheel') {
      if (Math.abs(motion.vel) < 2) {
        return 'The wheel is not turning, so F_app and F_push are zero.'
      }
      return state.wheel.dir < 0
        ? 'Turn the other way: F_push points left and the wheel rolls left.'
        : 'F_app turns the wheel; F_push points right and the wheel rolls right.'
    }
    const leverContact = clamp(1 - (state.lever.th - LEVER.thRest) / 0.05, 0, 1)
    if (leverContact > 0.5) {
      return 'The floor supports the rock: F_N balances F_g.'
    }
    if (state.lever.th > LEVER.thRest + 0.35) {
      return 'The hand moves farther than the rock — that is the trade-off.'
    }
    return 'A small F_app at the handle can lift the heavy rock.'
  }

  // ------------------------------------------------------------- controls
  function syncPlay() {
    if (!playBtn) return
    playBtn.textContent = playing ? 'Pause' : 'Play'
    playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false')
  }

  function selectScene(i) {
    sceneIndex = i
    playing = false
    drag = null
    syncPlay()
    resetMotion()
    sceneBtns.forEach((b, j) => b.setAttribute('aria-pressed', j === i ? 'true' : 'false'))
    const sc = scenes[i]
    if (subEl) subEl.textContent = sc.job
    if (readout) readout.textContent = sc.hint
  }

  function resetScene() {
    const id = scenes[sceneIndex].id
    if (id === 'lever') {
      state.lever.th = LEVER.thRest
    } else if (id === 'wheel') {
      state.wheel.angle = 0
      state.wheel.dir = 1
    } else {
      state[id].t = 0
      if (id === 'screw') state.screw.dir = 1
    }
    settle = null
    drag = null
    playing = false
    syncPlay()
    resetMotion()
  }

  function togglePlay() {
    settle = null
    const id = scenes[sceneIndex].id
    if (id === 'wheel') {
      playing = !playing
      syncPlay()
      return
    }
    const st = state[id]
    const atEnd = id === 'lever' ? st.th >= LEVER.thMax - 1e-3 : st.t >= 1 - 1e-3
    if (!playing && atEnd) {
      if (id === 'lever') st.th = LEVER.thRest
      else {
        st.t = 0
        if (id === 'screw') st.dir = 1
      }
      resetMotion()
    }
    playing = !playing
    syncPlay()
  }

  function buildControls() {
    controls.classList.add('big')

    const machine = el('div', 'cluster')
    machine.appendChild(el('span', null, 'Machine'))
    scenes.forEach((sc, i) => {
      const b = el('button', null, sc.name)
      b.type = 'button'
      b.setAttribute('aria-pressed', i === sceneIndex ? 'true' : 'false')
      b.addEventListener('click', () => selectScene(i))
      machine.appendChild(b)
      sceneBtns.push(b)
    })
    controls.appendChild(machine)

    playBtn = el('button', null, 'Play')
    playBtn.type = 'button'
    playBtn.title = 'Play or pause the animation'
    playBtn.addEventListener('click', togglePlay)
    controls.appendChild(playBtn)

    resetBtn = el('button', null, 'Reset')
    resetBtn.type = 'button'
    resetBtn.title = 'Put the machine back to the start'
    resetBtn.addEventListener('click', resetScene)
    controls.appendChild(resetBtn)

    controls.appendChild(el('span', 'spacer'))
    readout = el('span', 'readout', '')
    controls.appendChild(readout)
  }

  // ----------------------------------------------------------- interaction
  const DUR = { ramp: 5.6, pulley: 4.0, lever: 2.4, wedge: 3.0, screw: 3.6, wheel: 3.8 }

  function advance(dt) {
    const id = scenes[sceneIndex].id
    if (id === 'lever') {
      const span = LEVER.thMax - LEVER.thRest
      state.lever.th = Math.min(LEVER.thMax, state.lever.th + (span * dt) / DUR.lever)
      if (state.lever.th >= LEVER.thMax) {
        playing = false
        syncPlay()
      }
      return
    }
    if (id === 'screw') {
      const st = state.screw
      st.t = Math.min(1, st.t + dt / DUR.screw)
      st.dir = 1
      if (st.t >= 1) {
        playing = false
        syncPlay()
      }
      return
    }
    if (id === 'wheel') {
      state.wheel.angle += (Math.PI * 2 * dt) / DUR.wheel
      state.wheel.dir = 1
      return
    }
    const st = state[id]
    st.t = Math.min(1, st.t + dt / DUR[id])
    if (st.t >= 1) {
      playing = false
      syncPlay()
    }
  }

  function toWorld(mx, my) {
    return { x: (mx - viewOx) / viewS, y: (my - viewOy) / viewS }
  }

  function pointer() {
    if (p.touches && p.touches.length) {
      return { x: p.touches[0].x, y: p.touches[0].y }
    }
    return { x: p.mouseX, y: p.mouseY }
  }

  function hitTest(w) {
    const id = scenes[sceneIndex].id
    if (id === 'ramp') {
      const c = rampPose(state.ramp.t)
      return Math.hypot(w.x - c.x, w.y - c.y) < 56
    }
    if (id === 'pulley') {
      return Math.hypot(w.x - PULLEY.left, w.y - pulleyHandY(state.pulley.t)) < 62
    }
    if (id === 'lever') {
      return leverTarget(w) !== null
    }
    if (id === 'screw') {
      return screwTarget(w) !== null
    }
    if (id === 'wheel') {
      return wheelTarget(w) !== null
    }
    const tip = wedgeTip(state.wedge.t)
    const handleTop = WEDGE.handleTop + (tip - WEDGE.tipTop)
    return w.x > 438 && w.x < 522 && w.y > handleTop - 6 && w.y < tip + 10
  }

  function pointerDown(mx, my) {
    const w = toWorld(mx, my)
    const id = scenes[sceneIndex].id
    if (!hitTest(w)) return

    settle = null
    if (id === 'ramp') {
      drag = { kind: 'ramp' }
    } else if (id === 'pulley') {
      drag = { kind: 'pulley', offset: pulleyHandY(state.pulley.t) - w.y }
    } else if (id === 'lever') {
      const a = Math.atan2(w.y - LEVER.py, w.x - LEVER.px)
      drag = { kind: 'lever-grip', offset: state.lever.th - a }
    } else if (id === 'screw') {
      const a = Math.atan2(w.y - SCREW.hubY, w.x - SCREW.x)
      drag = { kind: 'screw', lastA: a, t0: state.screw.t, acc: 0 }
    } else if (id === 'wheel') {
      const a = Math.atan2(w.y - WHEEL.cy, w.x - WHEEL.x)
      drag = { kind: 'wheel', lastA: a, angle0: state.wheel.angle, acc: 0 }
    } else {
      drag = { kind: 'wedge', offset: wedgeTip(state.wedge.t) - w.y }
    }
    playing = false
    syncPlay()
    pointerMove(mx, my)
  }

  function pointerMove(mx, my) {
    if (!drag) return
    const w = toWorld(mx, my)

    if (drag.kind === 'ramp') {
      const proj = rampProject(w)
      state.ramp.t = clamp(proj.d / RAMP_PATH_LEN, 0, 1)
      return
    }

    if (drag.kind === 'pulley') {
      const hy = clamp(w.y + drag.offset, PULLEY.handTop, PULLEY.handBot)
      state.pulley.t = (hy - PULLEY.handTop) / (PULLEY.handBot - PULLEY.handTop)
      return
    }

    if (drag.kind === 'lever-grip') {
      const a = Math.atan2(w.y - LEVER.py, w.x - LEVER.px)
      state.lever.th = clamp(a + drag.offset, LEVER.thRest, LEVER.thMax)
      return
    }

    if (drag.kind === 'screw') {
      if (Math.hypot(w.x - SCREW.x, w.y - SCREW.hubY) < 18) return
      const a = Math.atan2(w.y - SCREW.hubY, w.x - SCREW.x)
      let d = a - drag.lastA
      d = Math.atan2(Math.sin(d), Math.cos(d))
      drag.lastA = a
      drag.acc += d
      const span = SCREW.turns * Math.PI * 2
      const prev = state.screw.t
      const t = clamp(drag.t0 + drag.acc / span, 0, 1)
      drag.acc = (t - drag.t0) * span
      state.screw.t = t
      if (t > prev + 1e-5) state.screw.dir = 1
      else if (t < prev - 1e-5) state.screw.dir = -1
      return
    }

    if (drag.kind === 'wheel') {
      if (Math.hypot(w.x - WHEEL.x, w.y - WHEEL.cy) < 18) return
      const a = Math.atan2(w.y - WHEEL.cy, w.x - WHEEL.x)
      let d = a - drag.lastA
      d = Math.atan2(Math.sin(d), Math.cos(d))
      drag.lastA = a
      drag.acc += d
      const prev = state.wheel.angle
      state.wheel.angle = drag.angle0 + drag.acc
      if (state.wheel.angle > prev + 1e-5) state.wheel.dir = 1
      else if (state.wheel.angle < prev - 1e-5) state.wheel.dir = -1
      return
    }

    const tip = clamp(w.y + drag.offset, WEDGE.tipTop, WEDGE.tipBot)
    state.wedge.t = (tip - WEDGE.tipTop) / (WEDGE.tipBot - WEDGE.tipTop)
  }

  function releaseDrag() {
    if (!drag) return
    const id = scenes[sceneIndex].id
    if (id === 'ramp' || id === 'pulley' || id === 'lever') startSettle()
    drag = null
  }

  function onKey(e) {
    const tag = e.target && e.target.tagName
    if (tag === 'INPUT' || tag === 'BUTTON' || tag === 'SELECT' || tag === 'TEXTAREA') return
    if (e.key === ' ') {
      togglePlay()
      e.preventDefault()
    } else if (e.key === 'r' || e.key === 'R') {
      resetScene()
    } else if (e.key >= '1' && e.key <= '6') {
      selectScene(parseInt(e.key, 10) - 1)
    }
  }

  // ------------------------------------------------------------------ p5
  function resize() {
    p.resizeCanvas(stage.clientWidth, stage.clientHeight)
  }

  p.setup = () => {
    stage = document.getElementById('stage')
    controls = document.getElementById('controls')
    subEl = document.querySelector('.sim-head .sub')
    buildControls()
    selectScene(0)

    p.createCanvas(stage.clientWidth, stage.clientHeight)
    p.textFont('sans-serif')
    if (document.fonts && document.fonts.load) {
      document.fonts
        .load('20px "Patrick Hand"')
        .then(() => {
          handReady = true
        })
        .catch(() => {})
    }
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stage)
    window.addEventListener('keydown', onKey)
    window.addEventListener('mouseup', releaseDrag)
  }

  p.windowResized = resize

  function eventInControls(e) {
    const target = e && e.target
    return !!(
      target &&
      target.closest &&
      target.closest('#controls, .sim-head')
    )
  }

  function touchOnCanvas(e) {
    if (eventInControls(e)) return false
    const t = p.touches && p.touches[0]
    if (!t) return false
    return t.x >= 0 && t.x <= p.width && t.y >= 0 && t.y <= p.height
  }

  p.mousePressed = (e) => {
    if (eventInControls(e)) return true
    pointerDown(p.mouseX, p.mouseY)
    return false
  }
  p.mouseDragged = (e) => {
    if (!drag) return true
    pointerMove(p.mouseX, p.mouseY)
    return false
  }
  p.mouseReleased = () => {
    if (!drag) return true
    releaseDrag()
    return false
  }
  p.touchStarted = (e) => {
    if (!touchOnCanvas(e)) return true
    const q = pointer()
    pointerDown(q.x, q.y)
    return false
  }
  p.touchMoved = () => {
    if (!drag) return true
    const q = pointer()
    pointerMove(q.x, q.y)
    return false
  }
  p.touchEnded = () => {
    if (!drag) return true
    releaseDrag()
    return false
  }

  p.draw = () => {
    const dt = clamp(p.deltaTime, 0, 50) / 1000
    if (playing) advance(dt)
    else updateSettle(dt)
    updateMotion(dt)

    viewS = Math.min(p.width / W, p.height / H)
    viewOx = (p.width - W * viewS) / 2
    viewOy = (p.height - H * viewS) / 2

    p.background(...C.paper)
    p.textFont(handReady ? 'Patrick Hand' : 'sans-serif')
    p.textStyle(p.NORMAL)

    p.push()
    p.translate(viewOx, viewOy)
    p.scale(viewS)

    const id = scenes[sceneIndex].id
    drawSky(id === 'wheel' ? wheelScroll() * 0.25 : 0)
    drawGround()
    drawSceneTitle(scenes[sceneIndex])
    drawLegend()

    if (id === 'ramp') drawRampScene()
    else if (id === 'pulley') drawPulleyScene()
    else if (id === 'lever') drawLeverScene()
    else if (id === 'wedge') drawWedgeScene()
    else if (id === 'screw') drawScrewScene()
    else drawWheelScene()

    drawCaption(captionText())
    p.pop()

    const w = toWorld(p.mouseX, p.mouseY)
    p.cursor(drag ? 'grabbing' : hitTest(w) ? 'grab' : 'default')
  }
}
