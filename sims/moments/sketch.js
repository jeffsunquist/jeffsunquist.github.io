// Moments on a Beam — a hand-drawn rotational-equilibrium sandbox.
//
// A light beam rests on a central pivot. One, two, or three vertical forces
// push or pull at chosen distances on either side. Each force contributes a
// moment M = Fd; the moment senses add, and the beam's angled acceleration is
// driven by the net moment (with damping) until it rests against a ±10° stop.
//
// Convention (screen-positive, so it matches p5's rotate()):
//   theta > 0  -> clockwise beam rotation
//   moment > 0 -> clockwise moment
//   force is { x: signed metres from pivot, dir: +1 up / -1 down, mag: N }
//
// Sense of a vertical force:
//   right + down, left + up    -> clockwise
//   right + up,   left + down  -> counterclockwise
//
// The displayed d is the set distance along the beam. The ±10° tilt is a
// visual indicator, so the geometric difference from the perpendicular
// distance stays under 2%.
//
// The beam is deliberately "light": its own weight acts at the pivot, so it
// contributes no moment and the pivot supplies the vertical reaction. This sim
// is about moments only, not vertical translation.
//
// p5 instance-mode sketch, no assets. The world is a fixed 1360x600 logical
// space scaled to fit the stage.
export default function sketch(p) {
  // ---------------------------------------------------------------- world
  const W = 1360
  const H = 600
  const PX = 680
  const PY = 270
  const HALF = 560                 // beam half-length in px = 1.00 m
  const PX_PER_M = 560
  const PX_PER_N = 4.4             // arrow length scale
  const DRAG_PX_PER_N = 10         // slower vertical scale, so 0.1 N is controllable
  const GRIP_RADIUS = HALF + 22    // beam tilt grips, just beyond the ends
  const LEVEL_SNAP = (1.5 * Math.PI) / 180
  const MIN_D = 0.1
  const MAX_D = 1.0
  const F_MIN = 1
  const F_MAX = 20
  const MAX_TILT = (10 * Math.PI) / 180
  const INERTIA = 2.2              // hidden, only sets the tilt's pace
  const DAMPING = 2.0
  const EPS = 0.01                 // N·m treated as zero
  const RULER_Y = 38

  const CARD = { x: 30, y: 470, w: 1300, h: 112 }

  // --------------------------------------------------------------- colour
  const C = {
    ink: [31, 41, 55],
    pencil: [51, 65, 85],
    muted: [107, 114, 128],
    faint: [156, 163, 175],
    line: [203, 213, 225],
    paper: [251, 251, 253],
    card: [255, 255, 255],
    cw: [180, 83, 9],
    ccw: [2, 132, 199],
    ok: [21, 128, 61],
    beam: [238, 225, 205],
    beamEdge: [143, 112, 78],
    beamLine: [214, 194, 164],
    pivot: [100, 116, 139],
    pivotFill: [226, 232, 240]
  }

  // One colour per force so arrows, moment curls, and the readout match.
  const FORCE_COLORS = [
    [11, 87, 208],   // blue
    [124, 58, 237],  // violet
    [15, 118, 110]   // teal
  ]

  // ---------------------------------------------------------------- state
  function defaultForces() {
    return [
      { x: 0.6, dir: -1, mag: 10 },   // 6.00 N·m CW
      { x: -1.0, dir: -1, mag: 6 },   // 6.00 N·m CCW  -> balanced
      { x: 0.4, dir: 1, mag: 5 }      // 2.00 N·m CCW when enabled
    ]
  }

  let forces = defaultForces()
  let nForces = 2
  let theta = 0                     // rad, + clockwise
  let omega = 0                     // rad/s, + clockwise
  let drag = null                 // { kind:'force'|'beam', ... }
  let hover = null                // { kind:'force', i, part } | { kind:'beam', side }
  let beamSnap = false

  let stage, controls, canvasEl, readout
  let ui = []
  let countBtns = []
  let handReady = false
  let view = { s: 1, ox: 0, oy: 0 }

  // -------------------------------------------------------------- helpers
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
  const snapTenth = (v) => Math.round(v * 10) / 10
  const snapHundredth = (v) => Math.round(v * 100) / 100
  const fmtM = (v) => v.toFixed(2)

  // One decimal normally; enough extra decimals to show an exact balance
  // value without breaking the displayed F x d = M arithmetic.
  function fmtSmart(v) {
    for (let d = 0; d <= 4; d++) {
      const r = Number(v.toFixed(d))
      if (Math.abs(r - v) < 1e-9) return r.toFixed(d)
    }
    return v.toFixed(4)
  }

  function fmtDist(v) {
    for (let d = 2; d <= 4; d++) {
      const r = Number(v.toFixed(d))
      if (Math.abs(r - v) < 1e-9) return r.toFixed(d)
    }
    return v.toFixed(4)
  }

  const rgbCss = (c) => `rgb(${c[0]}, ${c[1]}, ${c[2]})`

  function el(tag, cls, text) {
    const n = document.createElement(tag)
    if (cls) n.className = cls
    if (text != null) n.textContent = text
    return n
  }

  // ------------------------------------------------------------- mechanics
  function momentOf(f) {
    const M = f.mag * Math.abs(f.x)
    const cw = (f.x > 0 && f.dir < 0) || (f.x < 0 && f.dir > 0)
    return { M, cw }
  }

  function totals() {
    let cw = 0
    let ccw = 0
    for (let i = 0; i < nForces; i++) {
      const m = momentOf(forces[i])
      if (m.cw) cw += m.M
      else ccw += m.M
    }
    return { cw, ccw, net: cw - ccw }
  }

  // +1 = clockwise, -1 = counterclockwise.
  function momentSense(f) {
    return (f.x > 0) === (f.dir < 0) ? 1 : -1
  }

  function otherNetMoment(i) {
    let net = 0
    for (let j = 0; j < nForces; j++) {
      if (j === i) continue
      const m = momentOf(forces[j])
      net += m.cw ? m.M : -m.M
    }
    return net
  }

  // The value of this force's magnitude that would balance all the others,
  // or null when its current side/direction cannot supply the needed sense
  // (or the solution falls outside 1-20 N).
  function equilibriumMagnitude(i) {
    const f = forces[i]
    const need = -otherNetMoment(i)
    if (need * momentSense(f) <= 0) return null
    const d = Math.abs(f.x)
    if (d < 1e-9) return null
    const mag = Math.abs(need) / d
    return mag >= F_MIN && mag <= F_MAX ? mag : null
  }

  // Same idea for distance, with the magnitude held fixed.
  function equilibriumDistance(i) {
    const f = forces[i]
    const need = -otherNetMoment(i)
    if (need * momentSense(f) <= 0) return null
    const mag = f.mag
    if (mag < 1e-9) return null
    const d = Math.abs(need) / mag
    return d >= MIN_D && d <= MAX_D ? d : null
  }

  // Snap to the drag step, except when that step is within `tol` of exact
  // balance; then use the exact balance value. Distance uses a one-step
  // (0.01 m) capture so fine nudges still leave an existing balance; the
  // magnitude uses its one-step (0.1 N) capture.
  function magnetValue(snapped, eq, tol) {
    if (eq == null) return snapped
    return Math.abs(snapped - eq) < tol - 1e-9 ? eq : snapped
  }

  function verdictOf(t) {
    if (Math.abs(t.net) < EPS) {
      return { text: 'Rotational equilibrium', color: C.ok }
    }
    if (t.net > 0) return { text: 'Turns clockwise', color: C.cw }
    return { text: 'Turns counterclockwise', color: C.ccw }
  }

  function netText(t) {
    if (Math.abs(t.net) < EPS) return '0.00 N·m'
    return `${Math.abs(t.net).toFixed(2)} N·m ${t.net > 0 ? 'CW' : 'CCW'}`
  }

  function step(dt) {
    if (drag && drag.kind === 'beam') {
      omega = 0
      return
    }
    const net = totals().net
    let alpha = net / INERTIA - DAMPING * omega
    omega += alpha * dt
    omega = clamp(omega, -4, 4)
    theta += omega * dt

    if (theta > MAX_TILT) {
      theta = MAX_TILT
      if (omega > 0) omega = 0
    } else if (theta < -MAX_TILT) {
      theta = -MAX_TILT
      if (omega < 0) omega = 0
    }

    if (Math.abs(net) < EPS && Math.abs(omega) < 0.0005) omega = 0
  }

  // ----------------------------------------------------------- beam geometry
  function localToScreen(x, y) {
    const c = Math.cos(theta)
    const s = Math.sin(theta)
    return { x: PX + x * c - y * s, y: PY + x * s + y * c }
  }

  function beamPoint(xm) {
    return localToScreen(xm * PX_PER_M, 0)
  }

  const arrowLen = (f) => clamp(f.mag * PX_PER_N, 16, 92)

  // ------------------------------------------------------------ rough ink
  const ROUGH = 1.0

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
      const bow = jit(s, amp * 1.3)
      const ox = jit(s + 3.1, amp * 0.4)
      const oy = jit(s + 7.3, amp * 0.4)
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

  function drawCard(x, y, w, h, seed) {
    p.noStroke()
    p.fill(31, 41, 55, 12)
    p.rect(x + 2, y + 4, w, h, 12)
    p.fill(...C.card)
    p.rect(x, y, w, h, 12)
    p.noFill()
    p.stroke(...C.pencil)
    p.strokeWeight(1.4)
    p.rect(x, y, w, h, 12)
  }

  // Mixed-size text, so force symbols can carry a proper subscript.
  function partsWidth(parts, size) {
    const small = size * 0.68
    let total = 0
    for (const pt of parts) {
      p.textSize(pt.sub || pt.sup ? small : size)
      total += p.textWidth(pt.t)
    }
    return total
  }

  function drawParts(parts, x, y, align = 'LEFT', size = 16, color = C.ink) {
    const small = size * 0.68
    const widths = parts.map((pt) => {
      p.textSize(pt.sub || pt.sup ? small : size)
      return p.textWidth(pt.t)
    })
    const total = widths.reduce((a, b) => a + b, 0)
    let cx = align === 'CENTER' ? x - total / 2 : align === 'RIGHT' ? x - total : x
    p.fill(...color)
    p.textAlign(p.LEFT, p.BASELINE)
    for (let i = 0; i < parts.length; i++) {
      const pt = parts[i]
      p.textSize(pt.sub || pt.sup ? small : size)
      const dy = pt.sub ? size * 0.28 : pt.sup ? -size * 0.34 : 0
      p.text(pt.t, cx, y + dy)
      cx += widths[i]
    }
  }

  // ----------------------------------------------------------------- scene
  function drawPivotBase() {
    p.noStroke()
    p.fill(31, 41, 55, 16)
    p.ellipse(PX, PY + 104, 170, 20)

    p.fill(...C.pivotFill)
    p.stroke(...C.pivot)
    p.strokeWeight(2.2)
    p.beginShape()
    p.vertex(PX - 54, PY + 92)
    p.vertex(PX, PY)
    p.vertex(PX + 54, PY + 92)
    p.endShape(p.CLOSE)

    p.strokeWeight(3.4)
    p.line(PX - 68, PY + 96, PX + 68, PY + 96)
  }

  function drawBeam() {
    p.push()
    p.translate(PX, PY)
    p.rotate(theta)

    p.noStroke()
    p.fill(...C.beam)
    p.rect(-HALF, -12, HALF * 2, 24, 4)

    p.noFill()
    p.stroke(...C.beamEdge)
    p.strokeWeight(2.6)
    roughLine(-HALF, -12, HALF, -12, 101)
    roughLine(HALF, -12, HALF, 12, 102)
    roughLine(HALF, 12, -HALF, 12, 103)
    roughLine(-HALF, 12, -HALF, -12, 104)

    p.stroke(...C.beamLine)
    p.strokeWeight(1.2)
    roughLine(-HALF + 24, -4, HALF - 24, -4, 111, 0.6)
    roughLine(-HALF + 52, 4, HALF - 40, 4, 112, 0.6)

    // Distance ruler, drawn on the beam so it tilts with it. The centre gap
    // keeps the scale clear of the pivot triangle.
    p.stroke(...C.line)
    p.strokeWeight(1.3)
    p.line(-HALF, RULER_Y, -MIN_D * PX_PER_M, RULER_Y)
    p.line(MIN_D * PX_PER_M, RULER_Y, HALF, RULER_Y)
    for (let k = -10; k <= 10; k++) {
      if (k === 0) continue
      const x = (k / 10) * HALF
      const big = Math.abs(k) === 5 || Math.abs(k) === 10
      p.line(x, RULER_Y - (big ? 10 : 5), x, RULER_Y)
    }

    // A coloured tick marks each active force's distance on the scale.
    for (let i = 0; i < nForces; i++) {
      const x = forces[i].x * PX_PER_M
      p.stroke(...FORCE_COLORS[i])
      p.strokeWeight(2.8)
      p.line(x, RULER_Y - 12, x, RULER_Y + 3)
    }

    p.pop()
  }

  function drawCurl(cx, cy, r, cw, col) {
    const a0 = Math.PI + 0.5
    const a1 = 2 * Math.PI - 0.5
    const steps = 20

    p.stroke(...col)
    p.strokeWeight(2.8)
    p.noFill()
    p.beginShape()
    for (let k = 0; k <= steps; k++) {
      const a = a0 + (a1 - a0) * (k / steps)
      const jr = jit(cx * 0.11 + cy * 0.07 + r + k * 3.1, 0.35)
      p.vertex(cx + Math.cos(a) * (r + jr), cy + Math.sin(a) * (r + jr))
    }
    p.endShape()

    const aEnd = cw ? a1 : a0
    const tx = cx + Math.cos(aEnd) * r
    const ty = cy + Math.sin(aEnd) * r
    const tangent = cw ? aEnd + Math.PI / 2 : aEnd - Math.PI / 2
    p.strokeWeight(2.6)
    for (const side of [-1, 1]) {
      const aa = tangent + side * 0.55
      p.line(tx, ty, tx - Math.cos(aa) * 9, ty - Math.sin(aa) * 9)
    }
  }

  function drawCurls() {
    for (let i = 0; i < nForces; i++) {
      const m = momentOf(forces[i])
      if (m.M < EPS) continue
      drawCurl(PX, PY, 42 + i * 18, m.cw, FORCE_COLORS[i])
    }
  }

  // Place each force label just outside its arrow tip. Near-coincident labels
  // shift outward in 20 px steps so they never print on top of one another.
  function labelPositions() {
    const placed = []
    const out = []
    for (let i = 0; i < nForces; i++) {
      const f = forces[i]
      const a = beamPoint(f.x)
      const up = f.dir > 0
      const tipY = a.y + (up ? -arrowLen(f) : arrowLen(f))
      let y = tipY + (up ? -36 : 34)
      while (
        placed.some((q) => Math.abs(q.x - a.x) < 180 && Math.abs(q.y - y) < 30)
      ) {
        y += up ? -30 : 30
      }
      y = clamp(y, 92, CARD.y - 28)
      placed.push({ x: a.x, y })
      out.push(y)
    }
    return out
  }

  function drawForce(i, labelY) {
    const f = forces[i]
    const col = FORCE_COLORS[i]
    const a = beamPoint(f.x)
    const len = arrowLen(f)
    const up = f.dir > 0
    const tip = { x: a.x, y: a.y + (up ? -len : len) }

    const handleActive =
      (drag && drag.kind === 'force' && drag.i === i && drag.part === 'handle') ||
      (!drag && hover && hover.kind === 'force' && hover.i === i && hover.part === 'handle')
    const arrowActive =
      (drag && drag.kind === 'force' && drag.i === i && drag.part === 'arrow') ||
      (!drag && hover && hover.kind === 'force' && hover.i === i && hover.part === 'arrow')

    if (handleActive) {
      p.noFill()
      p.stroke(...col)
      p.strokeWeight(1.7)
      p.circle(a.x, a.y, 28)
    }

    p.noStroke()
    p.fill(255)
    p.circle(a.x, a.y, 18)
    p.fill(...col)
    p.circle(a.x, a.y, 12)

    p.stroke(...col)
    p.strokeWeight(4)
    p.line(a.x, a.y, tip.x, tip.y)

    const back = up ? 1 : -1
    p.strokeWeight(3.6)
    p.line(tip.x, tip.y, tip.x - 9, tip.y + back * 12)
    p.line(tip.x, tip.y, tip.x + 9, tip.y + back * 12)

    if (arrowActive) {
      p.noStroke()
      p.fill(col[0], col[1], col[2], 28)
      p.circle(tip.x, tip.y, 36)
      p.noFill()
      p.stroke(...col)
      p.strokeWeight(1.9)
      p.circle(tip.x, tip.y, 30)
    }

    if (drag && drag.kind === 'force' && drag.i === i && drag.part === 'arrow' && drag.pointer) {
      const dx = drag.pointer.x - tip.x
      const dy = drag.pointer.y - tip.y
      if (Math.hypot(dx, dy) > 8) {
        p.stroke(col[0], col[1], col[2], 120)
        p.strokeWeight(1.4)
        p.drawingContext.setLineDash([6, 6])
        p.line(tip.x, tip.y, drag.pointer.x, drag.pointer.y)
        p.drawingContext.setLineDash([])
      }
    }

    const labelParts = [
      { t: 'F' },
      { t: String(i + 1), sub: true },
      { t: ` = ${fmtSmart(f.mag)} N · ${fmtDist(Math.abs(f.x))} m` }
    ]
    const lw = partsWidth(labelParts, 23)
    const lx = clamp(a.x, lw / 2 + 12, W - lw / 2 - 12)
    p.noStroke()
    p.fill(...C.paper)
    p.rect(lx - lw / 2 - 7, labelY - 18, lw + 14, 28, 6)
    drawParts(labelParts, lx, labelY, 'CENTER', 23, col)

    if (drag && drag.kind === 'force' && drag.i === i && drag.part === 'arrow' && drag.pointer) {
      drawDragReadout(drag.pointer, f, i, col)
    }
  }

  // A puck at the pointer plus a live value chip, so a direction flip (which
  // sends the arrowhead to the other side of the beam) never looks released.
  function drawDragReadout(pt, f, i, col) {
    p.noFill()
    p.stroke(...col)
    p.strokeWeight(2.2)
    p.circle(pt.x, pt.y, 30)
    p.noStroke()
    p.fill(255)
    p.circle(pt.x, pt.y, 8)

    const parts = [
      { t: 'F' },
      { t: String(i + 1), sub: true },
      { t: ` ${fmtSmart(f.mag)} N ${f.dir > 0 ? '↑' : '↓'}` }
    ]
    const cw = partsWidth(parts, 20)
    const cx = clamp(pt.x + 22, 30, W - cw - 36)
    const cy = clamp(pt.y - 36, 92, CARD.y - 34)
    p.noStroke()
    p.fill(...C.paper)
    p.rect(cx - 7, cy - 16, cw + 14, 28, 7)
    p.noFill()
    p.stroke(...col)
    p.strokeWeight(1.2)
    p.rect(cx - 7, cy - 16, cw + 14, 28, 7)
    drawParts(parts, cx, cy, 'LEFT', 20, col)
  }

  function drawPivotDot() {
    p.noStroke()
    p.fill(255)
    p.circle(PX, PY, 22)
    p.fill(...C.ink)
    p.circle(PX, PY, 11)
  }

  function drawBeamGrip(side) {
    const localX = side * GRIP_RADIUS
    const q = localToScreen(localX, 0)
    const active =
      (drag && drag.kind === 'beam' && drag.side === side) ||
      (!drag && hover && hover.kind === 'beam' && hover.side === side)

    if (active) {
      p.noFill()
      p.stroke(...C.pencil)
      p.strokeWeight(1.7)
      p.circle(q.x, q.y, 32)
    }

    p.push()
    p.translate(PX, PY)
    p.rotate(theta)

    p.stroke(...C.pencil)
    p.strokeWeight(1.4)
    p.line(side * HALF, 0, side * (HALF + 16), 0)

    p.fill(255)
    p.stroke(...C.pencil)
    p.strokeWeight(1.7)
    p.rect(localX - 6, -14, 12, 28, 5)

    p.noStroke()
    p.fill(...C.pencil)
    p.circle(localX, -6, 3)
    p.circle(localX, 6, 3)

    p.pop()
  }

  function drawBeamGrips() {
    drawBeamGrip(-1)
    drawBeamGrip(1)
  }

  function drawScoreboard(t) {
    drawCard(CARD.x, CARD.y, CARD.w, CARD.h, 601)

    const pad = 22
    const cols = nForces + 1
    const colW = (CARD.w - pad * 2) / cols
    const x0 = CARD.x + pad
    const top = CARD.y + 24
    const v = verdictOf(t)

    for (let i = 0; i < nForces; i++) {
      const f = forces[i]
      const m = momentOf(f)
      const col = FORCE_COLORS[i]
      const x = x0 + i * colW

      if (i > 0) {
        p.stroke(...C.line)
        p.strokeWeight(1)
        p.line(x - 10, CARD.y + 10, x - 10, CARD.y + CARD.h - 10)
      }

      drawParts(
        [{ t: 'F' }, { t: String(i + 1), sub: true }],
        x,
        top,
        'LEFT',
        24,
        col
      )

      p.fill(...C.muted)
      p.textSize(18)
      p.textAlign(p.LEFT, p.BASELINE)
      p.text(`${fmtSmart(f.mag)} N × ${fmtDist(Math.abs(f.x))} m`, x, top + 24)

      p.fill(...col)
      p.textSize(21)
      p.text(`= ${fmtM(m.M)} N·m ${m.cw ? 'CW' : 'CCW'}`, x, top + 48)

      p.fill(...C.faint)
      p.textSize(16)
      p.text(`${f.dir > 0 ? 'up' : 'down'} on the ${f.x < 0 ? 'left' : 'right'}`, x, top + 72)
    }

    const sx = x0 + nForces * colW
    p.stroke(...C.line)
    p.strokeWeight(1)
    p.line(sx - 10, CARD.y + 10, sx - 10, CARD.y + CARD.h - 10)

    const right = sx + colW - 4
    const row = (label, val, y, valColor) => {
      p.fill(...C.muted)
      p.textSize(18)
      p.textAlign(p.LEFT, p.BASELINE)
      p.text(label, sx, y)
      p.fill(...valColor)
      p.textSize(20)
      p.textAlign(p.RIGHT, p.BASELINE)
      p.text(val, right, y)
    }

    row('Σ clockwise', `${fmtM(t.cw)} N·m`, top, C.ink)
    row('Σ counterclockwise', `${fmtM(t.ccw)} N·m`, top + 24, C.ink)
    row('net moment', netText(t), top + 48, v.color)

    p.fill(...v.color)
    p.textSize(24)
    p.textAlign(p.LEFT, p.BASELINE)
    p.text(v.text, sx, top + 72)
  }

  function drawTilt() {
    const deg = (theta * 180) / Math.PI
    const d = Math.abs(deg) < 0.05 ? 0 : deg
    const level =
      Math.abs(theta) < 1e-9 && (beamSnap || Math.abs(omega) < 0.01)
    p.fill(...(level ? C.ok : C.muted))
    p.textSize(18)
    p.textAlign(p.RIGHT, p.BASELINE)
    p.text(
      `beam tilt ${d > 0 ? '+' : ''}${d.toFixed(1)}° · max ±10°${level ? ' · level' : ''}`,
      W - 30,
      38
    )
  }

  function drawScene() {
    const t = totals()
    drawTilt()
    drawPivotBase()
    drawBeam()
    drawCurls()
    const labelYs = labelPositions()
    for (let i = 0; i < nForces; i++) drawForce(i, labelYs[i])
    drawBeamGrips()
    drawPivotDot()
    drawScoreboard(t)
  }

  // ------------------------------------------------------------- controls
  function setCount(n) {
    nForces = clamp(n, 1, 3)
    if (drag && drag.kind === 'force' && drag.i >= nForces) {
      drag = null
      hover = null
      setCursor('default')
    }
    syncUI()
  }

  function setSide(i, side) {
    forces[i].x = Math.abs(forces[i].x) * side
    syncUI()
  }

  function setDir(i, dir) {
    forces[i].dir = dir
    syncUI()
  }

  function setMag(i, v, magnet = false) {
    let mag = snapTenth(clamp(v, F_MIN, F_MAX))
    if (magnet) mag = magnetValue(mag, equilibriumMagnitude(i), 0.1)
    forces[i].mag = mag
    syncUI()
  }

  function setDist(i, v, magnet = false) {
    const side = forces[i].x < 0 ? -1 : 1
    let d = snapHundredth(clamp(v, MIN_D, MAX_D))
    forces[i].x = side * d
    if (magnet) d = magnetValue(d, equilibriumDistance(i), 0.01)
    forces[i].x = side * d
    syncUI()
  }

  function levelBeam() {
    theta = 0
    omega = 0
  }

  function applyPreset(name) {
    if (name === 'balanced') {
      forces = [
        { x: 0.6, dir: -1, mag: 10 },
        { x: -1.0, dir: -1, mag: 6 },
        { x: 0.4, dir: 1, mag: 5 }
      ]
      nForces = 2
    } else {
      forces = [
        { x: 0.6, dir: -1, mag: 8 },
        { x: -0.5, dir: 1, mag: 6 },
        { x: 0.4, dir: 1, mag: 5 }
      ]
      nForces = 2
    }
    theta = 0
    omega = 0
    drag = null
    hover = null
    beamSnap = false
    syncUI()
  }

  function resetAll() {
    forces = defaultForces()
    nForces = 2
    theta = 0
    omega = 0
    drag = null
    hover = null
    beamSnap = false
    syncUI()
  }

  function bindForceNumber(input, i) {
    input.min = F_MIN
    input.max = F_MAX
    input.step = '0.1'
    input.inputMode = 'decimal'
    input.addEventListener('input', () => {
      const v = parseFloat(input.value)
      if (Number.isFinite(v)) setMag(i, v)
    })
    input.addEventListener('change', () => {
      input.value = fmtSmart(forces[i].mag)
    })
    input.addEventListener('blur', () => {
      input.value = fmtSmart(forces[i].mag)
    })
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') input.blur()
    })
  }

  function bindDistanceNumber(input, i) {
    input.min = MIN_D
    input.max = MAX_D
    input.step = '0.01'
    input.inputMode = 'decimal'
    input.addEventListener('input', () => {
      const v = parseFloat(input.value)
      if (Number.isFinite(v)) setDist(i, v)
    })
    input.addEventListener('change', () => {
      input.value = fmtDist(Math.abs(forces[i].x))
    })
    input.addEventListener('blur', () => {
      input.value = fmtDist(Math.abs(forces[i].x))
    })
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') input.blur()
    })
  }

  function buildCard(i) {
    const col = FORCE_COLORS[i]
    const card = el('section', 'mom-card')
    card.style.setProperty('--c', rgbCss(col))
    card.setAttribute('role', 'group')
    card.setAttribute('aria-label', `Force ${i + 1}`)

    const head = el('div', 'mom-head')
    const name = el('span', 'mom-name')
    name.innerHTML = `F<sub>${i + 1}</sub>`
    const momentEl = el('span', 'mom-moment', '')
    head.append(name, momentEl)
    card.appendChild(head)

    const row1 = el('div', 'mom-line')
    const side = el('div', 'mom-seg')
    const lbtn = el('button', null, 'Left')
    const rbtn = el('button', null, 'Right')
    for (const b of [lbtn, rbtn]) {
      b.type = 'button'
      b.setAttribute('aria-pressed', 'false')
    }
    lbtn.addEventListener('click', () => setSide(i, -1))
    rbtn.addEventListener('click', () => setSide(i, 1))
    side.append(lbtn, rbtn)

    const dir = el('div', 'mom-seg')
    const ubtn = el('button', null, '↑ Up')
    const dbtn = el('button', null, '↓ Down')
    for (const b of [ubtn, dbtn]) {
      b.type = 'button'
      b.setAttribute('aria-pressed', 'false')
    }
    ubtn.addEventListener('click', () => setDir(i, 1))
    dbtn.addEventListener('click', () => setDir(i, -1))
    dir.append(ubtn, dbtn)

    row1.append(side, dir)
    card.appendChild(row1)

    const fRow = el('div', 'mom-line')
    fRow.appendChild(el('span', 'k', 'F'))
    const fNum = el('input')
    fNum.type = 'number'
    fNum.setAttribute('aria-label', `F${i + 1} magnitude in newtons`)
    bindForceNumber(fNum, i)
    const fRange = el('input')
    fRange.type = 'range'
    fRange.min = F_MIN
    fRange.max = F_MAX
    fRange.step = '0.1'
    fRange.setAttribute('aria-label', `F${i + 1} magnitude in newtons`)
    fRange.addEventListener('input', () => setMag(i, parseFloat(fRange.value), true))
    fRow.append(fNum, el('span', 'mom-units', 'N'), fRange)
    card.appendChild(fRow)

    const dRow = el('div', 'mom-line')
    dRow.appendChild(el('span', 'k', 'd'))
    const dNum = el('input')
    dNum.type = 'number'
    dNum.setAttribute('aria-label', `F${i + 1} distance from the pivot in metres`)
    bindDistanceNumber(dNum, i)
    const dRange = el('input')
    dRange.type = 'range'
    dRange.min = MIN_D
    dRange.max = MAX_D
    dRange.step = '0.01'
    dRange.setAttribute('aria-label', `F${i + 1} distance from the pivot in metres`)
    dRange.addEventListener('input', () => setDist(i, parseFloat(dRange.value), true))
    dRow.append(dNum, el('span', 'mom-units', 'm'), dRange)
    card.appendChild(dRow)

    ui[i] = {
      card,
      inputs: [lbtn, rbtn, ubtn, dbtn, fNum, fRange, dNum, dRange],
      side: [lbtn, rbtn],
      dir: [ubtn, dbtn],
      fNum,
      fRange,
      dNum,
      dRange,
      momentEl
    }
    return card
  }

  function buildControls() {
    controls.innerHTML = ''
    ui = []
    countBtns = []

    const bar = el('div', 'mom-bar')

    const countGroup = el('div', 'cluster')
    countGroup.appendChild(el('span', null, 'Forces'))
    for (let n = 1; n <= 3; n++) {
      const b = el('button', null, String(n))
      b.type = 'button'
      b.dataset.n = String(n)
      b.setAttribute('aria-pressed', 'false')
      b.setAttribute('aria-label', `${n} force${n > 1 ? 's' : ''}`)
      b.addEventListener('click', () => setCount(n))
      countGroup.appendChild(b)
      countBtns.push(b)
    }
    bar.appendChild(countGroup)

    const presets = el('div', 'cluster')
    const addPreset = (label, title, fn) => {
      const b = el('button', null, label)
      b.type = 'button'
      b.title = title
      b.addEventListener('click', fn)
      presets.appendChild(b)
    }
    addPreset('Balanced', 'Two forces in rotational equilibrium', () => applyPreset('balanced'))
    addPreset('Unbalanced', 'Two forces turning the beam the same way', () => applyPreset('unbalanced'))
    addPreset('Level beam', 'Reset the beam angle to 0°', levelBeam)
    addPreset('Reset', 'Restore the starting setup', resetAll)
    bar.appendChild(presets)

    bar.appendChild(el('span', 'spacer'))
    readout = el('span', 'readout', '')
    readout.setAttribute('aria-live', 'polite')
    bar.appendChild(readout)
    controls.appendChild(bar)

    const grid = el('div', 'mom-grid')
    for (let i = 0; i < 3; i++) grid.appendChild(buildCard(i))
    controls.appendChild(grid)

    syncUI()
  }

  function syncUI() {
    for (let i = 0; i < 3; i++) {
      const u = ui[i]
      if (!u) continue
      const on = i < nForces
      const f = forces[i]
      const m = momentOf(f)

      u.card.classList.toggle('off', !on)
      for (const input of u.inputs) input.disabled = !on

      u.side[0].classList.toggle('active', f.x < 0)
      u.side[1].classList.toggle('active', f.x > 0)
      u.side[0].setAttribute('aria-pressed', String(f.x < 0))
      u.side[1].setAttribute('aria-pressed', String(f.x > 0))

      u.dir[0].classList.toggle('active', f.dir > 0)
      u.dir[1].classList.toggle('active', f.dir < 0)
      u.dir[0].setAttribute('aria-pressed', String(f.dir > 0))
      u.dir[1].setAttribute('aria-pressed', String(f.dir < 0))

      u.fRange.value = String(f.mag)
      u.dRange.value = String(Math.abs(f.x))
      if (document.activeElement !== u.fNum || (drag && drag.i === i)) {
        u.fNum.value = fmtSmart(f.mag)
      }
      if (document.activeElement !== u.dNum || (drag && drag.i === i)) {
        u.dNum.value = fmtDist(Math.abs(f.x))
      }

      u.momentEl.textContent = on ? `${fmtM(m.M)} N·m ${m.cw ? 'CW' : 'CCW'}` : '—'
      u.momentEl.style.color = rgbCss(on ? (m.cw ? C.cw : C.ccw) : C.faint)
    }

    for (const b of countBtns) {
      const n = Number(b.dataset.n)
      const on = n === nForces
      b.classList.toggle('active', on)
      b.setAttribute('aria-pressed', String(on))
    }

    const t = totals()
    const v = verdictOf(t)
    for (let i = 0; i < 3; i++) {
      if (ui[i]) {
        ui[i].card.classList.toggle(
          'snap',
          drag !== null && drag.i === i && Math.abs(t.net) < EPS
        )
      }
    }
    readout.textContent = `${v.text} · ${netText(t)}`
    readout.style.color = rgbCss(v.color)
  }

  // --------------------------------------------------------------- pointer
  function toWorld(mx, my) {
    return { x: (mx - view.ox) / view.s, y: (my - view.oy) / view.s }
  }

  function distToSeg(px, py, x1, y1, x2, y2) {
    const dx = x2 - x1
    const dy = y2 - y1
    const len2 = dx * dx + dy * dy
    if (len2 < 1e-6) return Math.hypot(px - x1, py - y1)
    let t = ((px - x1) * dx + (py - y1) * dy) / len2
    t = clamp(t, 0, 1)
    return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy))
  }

  function pick(wx, wy) {
    for (let i = nForces - 1; i >= 0; i--) {
      const f = forces[i]
      const a = beamPoint(f.x)
      const len = arrowLen(f)
      const tip = { x: a.x, y: a.y + (f.dir > 0 ? -len : len) }
      const dBase = Math.hypot(wx - a.x, wy - a.y)
      const dTip = Math.hypot(wx - tip.x, wy - tip.y)
      const dShaft = distToSeg(wx, wy, a.x, a.y, tip.x, tip.y)
      if (dBase < 18 && dBase <= Math.min(dTip, dShaft)) {
        return { i, part: 'handle' }
      }
      if (dTip < 22 || dShaft < 20) return { i, part: 'arrow' }
    }
    return null
  }

  function pickBeamGrip(wx, wy) {
    for (const side of [-1, 1]) {
      const q = localToScreen(side * GRIP_RADIUS, 0)
      if (Math.hypot(wx - q.x, wy - q.y) < 22) return { side }
    }
    return null
  }

  function setCursor(c) {
    if (canvasEl) canvasEl.style.cursor = c
  }

  function canvasPoint(e) {
    const r = canvasEl.getBoundingClientRect()
    const mx = ((e.clientX - r.left) / r.width) * p.width
    const my = ((e.clientY - r.top) / r.height) * p.height
    return toWorld(mx, my)
  }

  function updateHover(wx, wy) {
    if (drag) return
    const fhit = pick(wx, wy)
    if (fhit) {
      hover = { kind: 'force', i: fhit.i, part: fhit.part }
      setCursor(fhit.part === 'handle' ? 'ew-resize' : 'ns-resize')
      return
    }
    const bhit = pickBeamGrip(wx, wy)
    if (bhit) {
      hover = { kind: 'beam', side: bhit.side }
      setCursor('ns-resize')
      return
    }
    hover = null
    setCursor('default')
  }

  function onPointerDown(e) {
    if (drag) return
    if (e.pointerType === 'mouse' && e.button !== 0) return
    const w = canvasPoint(e)
    const fhit = pick(w.x, w.y)
    const bhit = fhit ? null : pickBeamGrip(w.x, w.y)
    if (!fhit && !bhit) return

    e.preventDefault()
    const active = document.activeElement
    if (
      active &&
      (active.tagName === 'INPUT' ||
        active.tagName === 'SELECT' ||
        active.tagName === 'TEXTAREA')
    ) {
      active.blur()
    }

    beamSnap = false

    if (fhit) {
      drag = {
        kind: 'force',
        i: fhit.i,
        part: fhit.part,
        startY: w.y,
        pointer: { x: w.x, y: w.y },
        pointerId: e.pointerId
      }
      const f = forces[fhit.i]
      if (fhit.part === 'handle') {
        const localX = (w.x - PX) * Math.cos(theta) + (w.y - PY) * Math.sin(theta)
        drag.dOffset = f.x * PX_PER_M - localX
      } else {
        drag.startSignedF = f.dir === 1 ? f.mag : -f.mag
      }
      hover = { kind: 'force', i: fhit.i, part: fhit.part }
      setCursor(fhit.part === 'handle' ? 'ew-resize' : 'ns-resize')
    } else {
      drag = {
        kind: 'beam',
        side: bhit.side,
        startTheta: theta,
        startY: w.y,
        pointer: { x: w.x, y: w.y },
        pointerId: e.pointerId
      }
      hover = { kind: 'beam', side: bhit.side }
      setCursor('ns-resize')
    }

    if (canvasEl.setPointerCapture) {
      try {
        canvasEl.setPointerCapture(e.pointerId)
      } catch {}
    }
    syncUI()
  }

  function onPointerMove(e) {
    if (drag) return
    const w = canvasPoint(e)
    updateHover(w.x, w.y)
  }

  // Window-level tracking keeps a drag alive even if canvas capture is lost or
  // the pointer slides over the header / controls.
  function onWindowPointerMove(e) {
    if (!drag) return
    if (drag.pointerId != null && e.pointerId != null && drag.pointerId !== e.pointerId) {
      return
    }
    e.preventDefault()
    const w = canvasPoint(e)
    drag.pointer = { x: w.x, y: w.y }
    moveDrag(w)
  }

  function moveDrag(w) {
    if (!drag) return

    if (drag.kind === 'beam') {
      const lift = drag.side === -1 ? 1 : -1
      let raw = drag.startTheta + (lift * (drag.startY - w.y)) / GRIP_RADIUS
      raw = clamp(raw, -MAX_TILT, MAX_TILT)
      let snapped = false
      if (Math.abs(raw) < LEVEL_SNAP) {
        raw = 0
        snapped = true
      }
      theta = raw
      omega = 0
      beamSnap = snapped
      syncUI()
      return
    }

    const f = forces[drag.i]

    if (drag.part === 'handle') {
      const localX =
        (w.x - PX) * Math.cos(theta) +
        (w.y - PY) * Math.sin(theta) +
        drag.dOffset
      const side = localX < 0 ? -1 : 1
      let d = snapHundredth(clamp(Math.abs(localX) / PX_PER_M, MIN_D, MAX_D))
      f.x = side * d
      d = magnetValue(d, equilibriumDistance(drag.i), 0.01)
      f.x = side * d
    } else {
      const h = drag.startY - w.y
      const signedF = drag.startSignedF + h / DRAG_PX_PER_N
      let dir = f.dir
      if (signedF > 0.05) dir = 1
      else if (signedF < -0.05) dir = -1
      f.dir = dir
      let mag = snapTenth(clamp(Math.abs(signedF), F_MIN, F_MAX))
      mag = magnetValue(mag, equilibriumMagnitude(drag.i), 0.1)
      f.mag = mag
    }

    syncUI()
  }

  function endDrag() {
    if (!drag) return
    const wasBeam = drag.kind === 'beam'
    const id = drag.pointerId
    drag = null
    beamSnap = false
    if (wasBeam) omega = 0
    if (canvasEl && canvasEl.releasePointerCapture && id != null) {
      try {
        canvasEl.releasePointerCapture(id)
      } catch {}
    }
    hover = null
    setCursor('default')
    syncUI()
  }

  function onPointerUp(e) {
    if (!drag) return
    if (drag.pointerId != null && e.pointerId != null && drag.pointerId !== e.pointerId) {
      return
    }
    endDrag()
  }

  function onPointerLeave() {
    if (drag) return
    hover = null
    setCursor('default')
  }

  // -------------------------------------------------------------- keyboard
  function onKey(e) {
    const tag = e.target && e.target.tagName
    if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return
    if (e.key >= '1' && e.key <= '3') {
      setCount(Number(e.key))
      e.preventDefault()
    } else if (e.key === 'r' || e.key === 'R') {
      resetAll()
      e.preventDefault()
    } else if (e.key === 'l' || e.key === 'L') {
      levelBeam()
      e.preventDefault()
    }
  }

  // ------------------------------------------------------------------ p5
  function resize() {
    if (!stage) return
    const w = stage.clientWidth
    const h = stage.clientHeight
    if (w > 0 && h > 0) p.resizeCanvas(w, h)
  }

  p.setup = () => {
    stage = document.getElementById('stage')
    controls = document.getElementById('controls')
    buildControls()
    p.createCanvas(stage.clientWidth, stage.clientHeight)
    canvasEl = stage.querySelector('canvas')
    canvasEl.addEventListener('pointerdown', onPointerDown)
    canvasEl.addEventListener('pointermove', onPointerMove)
    canvasEl.addEventListener('pointerup', onPointerUp)
    canvasEl.addEventListener('pointercancel', onPointerUp)
    canvasEl.addEventListener('pointerleave', onPointerLeave)
    window.addEventListener('pointermove', onWindowPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    window.addEventListener('blur', endDrag)
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) endDrag()
    })
    if (window.ResizeObserver) new ResizeObserver(resize).observe(stage)
    window.addEventListener('keydown', onKey)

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
    step(dt)

    const s = Math.min(p.width / W, p.height / H)
    const ox = (p.width - W * s) / 2
    const oy = (p.height - H * s) / 2
    view = { s, ox, oy }

    p.textFont(handReady ? 'Patrick Hand' : 'sans-serif')
    p.textStyle(p.NORMAL)
    p.background(...C.paper)

    p.push()
    p.translate(ox, oy)
    p.scale(s)
    drawScene()
    p.pop()
  }
}
