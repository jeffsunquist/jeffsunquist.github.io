// Go-Kart Slowing Down — adapted from the approved old KIN unit-test FRQ
// KIN-20_44_48_g7_motion (new source id KIN-R01_q2_gokart_motion).
// Signed acceleration, speeding/slowing direction, and the average-velocity
// displacement equation.

const raw = String.raw;

export default {
  id: 'gokart-motion',
  title: 'Go-Kart Slowing Down',
  topic: 'Acceleration & Motion',
  points: 5,
  summary:
    'A go-kart moving east slows from 11 m/s to 3.0 m/s in 4.0 s. Find its acceleration with direction, decide whether it speeds up or slows down, and calculate how far it travels.',
  source: {
    code: 'KIN-R01',
    ref: 'KIN-R01_q2_gokart_motion',
    label: 'KIN-R01 · Q2',
  },

  thumb: raw`<svg viewBox="0 0 112 112" aria-hidden="true" focusable="false">
    <path d="M12 46h18M8 57h22M14 39h12" fill="none" stroke="#0d9488" stroke-width="3.2" stroke-linecap="round" opacity=".85"/>
    <rect x="35" y="51" width="58" height="19" rx="8" fill="#fde68a" stroke="#1f2937" stroke-width="2.6"/>
    <path d="M53 51l6-12h15l9 12" fill="#ffffff" stroke="#1f2937" stroke-width="2.6" stroke-linejoin="round"/>
    <circle cx="47" cy="72" r="9" fill="#ffffff" stroke="#1f2937" stroke-width="2.6"/>
    <circle cx="82" cy="72" r="9" fill="#ffffff" stroke="#1f2937" stroke-width="2.6"/>
    <circle cx="47" cy="72" r="2.6" fill="#1f2937"/>
    <circle cx="82" cy="72" r="2.6" fill="#1f2937"/>
  </svg>`,

  annotations: {
    v0: { raw: raw`11\ \frac{\mathrm{m}}{\mathrm{s}}`, label: raw`v_0` },
    v: { raw: raw`3.0\ \frac{\mathrm{m}}{\mathrm{s}}`, label: raw`v` },
    t: { raw: raw`4.0\ \mathrm{s}`, label: raw`t` },
  },

  stem: raw`A go-kart travels east along a straight track. Its velocity changes from [[v0]] east to [[v]] east over a time of [[t]]. Use east as the positive direction.`,

  parts: [
    {
      id: 'a',
      label: 'a',
      points: 2,
      prompt: raw`Determine the go-kart's acceleration. Give its magnitude and direction.`,
    },
    {
      id: 'b',
      label: 'b',
      points: 1,
      prompt: raw`State whether the go-kart is speeding up or slowing down.`,
    },
    {
      id: 'c',
      label: 'c',
      points: 2,
      prompt: raw`Determine how far the go-kart travels in this time, and state the direction.`,
    },
  ],

  steps: [
    // ------------------------------------------------------------ Annotate
    {
      id: 'read',
      kind: 'annotate',
      part: null,
      phase: 'annotate',
      title: 'Read the problem',
      say: raw`Let's read the problem first. Then we'll mark the initial velocity, final velocity, and time.`,
    },
    {
      id: 'annotate',
      kind: 'annotate',
      part: null,
      phase: 'annotate',
      title: 'Annotate the givens',
      say: raw`Mark the givens: initial velocity \(v_0\), final velocity \(v\), and time \(t\). East is positive, so a westward acceleration will be negative.`,
      mark: ['v0', 'v', 't'],
    },

    // ------------------------------------------------------------ Part (a)
    {
      id: 'a-eq',
      kind: 'step',
      part: 'a',
      phase: 'equation',
      title: 'Start with the acceleration equation',
      say: raw`Acceleration is the change in velocity divided by the time interval. Take east as positive; a westward acceleration will be negative.`,
      work: [{ type: 'math', tex: raw`a=\frac{\Delta v}{t}=\frac{v-v_0}{t}` }],
    },
    {
      id: 'a-solve',
      kind: 'sub',
      part: 'a',
      phase: 'solve',
      title: 'Substitute and solve for acceleration',
      say: raw`Substitute \(v=3.0\ \dfrac{\mathrm{m}}{\mathrm{s}}\), \(v_0=11\ \dfrac{\mathrm{m}}{\mathrm{s}}\), and \(t=4.0\ \mathrm{s}\) directly into the formula. The negative result means acceleration points west, so the acceleration is \(2.0\ \dfrac{\mathrm{m}}{\mathrm{s^2}}\) west.`,
      work: [
        {
          type: 'math',
          tex: raw`a=\frac{\left(3.0\ \frac{\mathrm{m}}{\mathrm{s}}\right)-\left(11\ \frac{\mathrm{m}}{\mathrm{s}}\right)}{4.0\ \mathrm{s}}=-2.0\ \frac{\mathrm{m}}{\mathrm{s^2}}`,
        },
        { type: 'math', tex: raw`a=\boxed{2.0\ \frac{\mathrm{m}}{\mathrm{s^2}}\ \text{west}}` },
      ],
    },

    // ------------------------------------------------------------ Part (b)
    {
      id: 'b-explain',
      kind: 'step',
      part: 'b',
      phase: 'explain',
      title: 'Decide whether the go-kart speeds up or slows down',
      say: raw`The velocity points east, but the acceleration points west. When velocity and acceleration point in opposite directions, the go-kart slows down.`,
      work: [
        {
          type: 'text',
          html: raw`The go-kart slows down: acceleration west is opposite the eastward velocity.`,
        },
      ],
    },
    {
      id: 'b-side',
      kind: 'side',
      part: 'b',
      phase: 'explain',
      title: 'Does negative acceleration always mean slowing down?',
      say: raw`Negative acceleration only means the acceleration points in the negative direction (west here). An object slows down only when acceleration is opposite its velocity. If the go-kart were moving west with acceleration west, it would speed up.`,
    },

    // ------------------------------------------------------------ Part (c)
    {
      id: 'c-eq',
      kind: 'step',
      part: 'c',
      phase: 'equation',
      title: 'Use average velocity to find displacement',
      say: raw`For constant acceleration, average velocity is halfway between the initial and final velocities. Multiply that average velocity by time to find displacement.`,
      work: [{ type: 'math', tex: raw`\Delta x=\frac{v+v_0}{2}t` }],
    },
    {
      id: 'c-solve',
      kind: 'sub',
      part: 'c',
      phase: 'solve',
      title: 'Substitute and solve for displacement',
      say: raw`Substitute \(v=3.0\ \dfrac{\mathrm{m}}{\mathrm{s}}\), \(v_0=11\ \dfrac{\mathrm{m}}{\mathrm{s}}\), and \(t=4.0\ \mathrm{s}\). The average velocity is \(7.0\ \dfrac{\mathrm{m}}{\mathrm{s}}\), and the positive result means the go-kart travels east.`,
      work: [
        {
          type: 'math',
          tex: raw`\Delta x=\frac{\left(3.0\ \frac{\mathrm{m}}{\mathrm{s}}\right)+\left(11\ \frac{\mathrm{m}}{\mathrm{s}}\right)}{2}(4.0\ \mathrm{s})`,
        },
        { type: 'math', tex: raw`\Delta x=(7.0\ \frac{\mathrm{m}}{\mathrm{s}})(4.0\ \mathrm{s})=28\ \mathrm{m}` },
        { type: 'math', tex: raw`\Delta x=\boxed{28\ \mathrm{m}\ \text{east}}` },
      ],
    },
  ],
};
