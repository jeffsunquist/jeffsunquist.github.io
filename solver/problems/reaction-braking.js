// Reaction Time & Braking Distance — modeled on the old KIN stopping-distance
// item with a constant-velocity reaction stage added (new source id
// KIN-R01_q4_reaction_braking). East is positive; braking acceleration is
// negative. Uses v = v0 t for reaction and v^2 = v0^2 + 2a dx for braking.

const raw = String.raw;

export default {
  id: 'reaction-braking',
  title: 'Reaction Time & Braking Distance',
  topic: 'Kinematics Equations',
  points: 5,
  summary:
    'A car travels east at 25 m/s. During a 0.80 s reaction time it moves at constant velocity; then it brakes at 5.0 m/s² west. Find reaction displacement, braking displacement, and total displacement.',
  source: {
    code: 'KIN-R01',
    ref: 'KIN-R01_q4_reaction_braking',
    label: 'KIN-R01 · Q4',
  },

  thumb: raw`<svg viewBox="0 0 112 112" aria-hidden="true" focusable="false">
    <path d="M10 82h92" fill="none" stroke="#1f2937" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M16 80l-5 6M32 80l-5 6M48 80l-5 6M64 80l-5 6M80 80l-5 6M96 80l-5 6" fill="none" stroke="#1f2937" stroke-width="1.7" stroke-linecap="round" opacity=".4"/>
    <path d="M12 54h16M8 63h20M14 72h12" fill="none" stroke="#0d9488" stroke-width="3.1" stroke-linecap="round" opacity=".85"/>
    <rect x="44" y="46" width="52" height="21" rx="7" fill="#fde68a" stroke="#1f2937" stroke-width="2.6"/>
    <path d="M55 46l6-11h16l8 11" fill="#ffffff" stroke="#1f2937" stroke-width="2.6" stroke-linejoin="round"/>
    <circle cx="57" cy="69" r="8.5" fill="#ffffff" stroke="#1f2937" stroke-width="2.6"/>
    <circle cx="86" cy="69" r="8.5" fill="#ffffff" stroke="#1f2937" stroke-width="2.6"/>
    <circle cx="57" cy="69" r="2.4" fill="#1f2937"/>
    <circle cx="86" cy="69" r="2.4" fill="#1f2937"/>
  </svg>`,

  annotations: {
    v0: { raw: raw`25\ \frac{\mathrm{m}}{\mathrm{s}}`, label: raw`v_0` },
    t: { raw: raw`0.80\ \mathrm{s}`, label: raw`t` },
    a: { raw: raw`5.0\ \frac{\mathrm{m}}{\mathrm{s^2}}`, label: raw`a` },
  },

  stem: raw`A car travels east at [[v0]]. The driver sees a hazard and takes [[t]] to react before applying the brakes. The brakes give the car a constant acceleration of [[a]] west until the car stops. Use east as the positive direction.`,

  parts: [
    {
      id: 'a',
      label: 'a',
      points: 1,
      prompt: raw`Calculate the displacement of the car during the reaction time.`,
    },
    {
      id: 'b',
      label: 'b',
      points: 3,
      prompt: raw`Calculate the displacement while the brakes are applied.`,
    },
    {
      id: 'c',
      label: 'c',
      points: 1,
      prompt: raw`Calculate the car's total displacement from seeing the hazard to stopping.`,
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
      say: raw`Let's read the problem first. Then we'll mark the initial velocity, reaction time, and braking acceleration before solving.`,
    },
    {
      id: 'annotate',
      kind: 'annotate',
      part: null,
      phase: 'annotate',
      title: 'Annotate the givens',
      say: raw`Mark the givens: the car's initial velocity \(v_0\), the reaction time \(t\), and the braking acceleration \(a\). East is positive, so while braking the signed acceleration is \(a=-5.0\ \dfrac{\mathrm{m}}{\mathrm{s^2}}\).`,
      mark: ['v0', 't', 'a'],
    },

    // ------------------------------------------------------------ Part (a)
    {
      id: 'a-eq',
      kind: 'step',
      part: 'a',
      phase: 'equation',
      title: 'Choose the constant-velocity equation',
      say: raw`During the reaction time the car has not started braking, so its velocity stays constant. Use the constant-velocity displacement equation.`,
      work: [{ type: 'math', tex: raw`\Delta x_1=v_0t` }],
    },
    {
      id: 'a-solve',
      kind: 'sub',
      part: 'a',
      phase: 'solve',
      title: 'Substitute and solve for reaction displacement',
      say: raw`Substitute the initial velocity and reaction time. The positive result means the car moves east while reacting.`,
      work: [
        {
          type: 'math',
          tex: raw`\Delta x_1=\left(25\ \frac{\mathrm{m}}{\mathrm{s}}\right)(0.80\ \mathrm{s})`,
        },
        { type: 'math', tex: raw`\Delta x_1=\boxed{20\ \mathrm{m}\ \text{east}}` },
      ],
    },

    // ------------------------------------------------------------ Part (b)
    {
      id: 'b-eq',
      kind: 'step',
      part: 'b',
      phase: 'equation',
      title: 'Choose the velocity-squared equation for braking',
      say: raw`During braking, the car starts at \(25\ \dfrac{\mathrm{m}}{\mathrm{s}}\) east and comes to rest. Its acceleration is negative because the given acceleration points west and east is positive. No braking time is given, so use the velocity-squared equation.`,
      work: [{ type: 'math', tex: raw`v^2=v_0^2+2a\Delta x_2` }],
    },
    {
      id: 'b-rearrange',
      kind: 'sub',
      part: 'b',
      phase: 'equation',
      title: 'Rearrange for braking displacement',
      say: raw`Rearrange for \(\Delta x_2\) before substituting values: subtract \(v_0^2\) from both sides, then divide both sides by \(2a\).`,
      work: [
        { type: 'math', tex: raw`2a\Delta x_2=v^2-v_0^2` },
        { type: 'math', tex: raw`\Delta x_2=\frac{v^2-v_0^2}{2a}` },
      ],
    },
    {
      id: 'b-solve',
      kind: 'sub',
      part: 'b',
      phase: 'solve',
      title: 'Substitute signed values for braking displacement',
      say: raw`Substitute the initial velocity, final velocity, and negative acceleration, keeping the acceleration in parentheses. The positive result means the car still moves east while braking.`,
      work: [
        {
          type: 'math',
          tex: raw`\Delta x_2=\frac{0-\left(25\ \frac{\mathrm{m}}{\mathrm{s}}\right)^2}{2\left(-5.0\ \frac{\mathrm{m}}{\mathrm{s^2}}\right)}`,
        },
        {
          type: 'math',
          tex: raw`\Delta x_2=\frac{-625\ \frac{\mathrm{m^2}}{\mathrm{s^2}}}{-10.0\ \frac{\mathrm{m}}{\mathrm{s^2}}}=62.5\ \mathrm{m}`,
        },
        { type: 'math', tex: raw`\Delta x_2=\boxed{62.5\ \mathrm{m}\ \text{east}}` },
      ],
    },
    {
      id: 'b-side',
      kind: 'side',
      part: 'b',
      phase: 'explain',
      title: "Why can't the reaction-time equation be used while braking?",
      say: raw`During the reaction time the velocity is constant, so the constant-velocity equation works. While braking, the velocity is changing because the car accelerates, so a constant-acceleration equation is needed instead.`,
    },

    // ------------------------------------------------------------ Part (c)
    {
      id: 'c-eq',
      kind: 'step',
      part: 'c',
      phase: 'equation',
      title: 'Add the two displacements',
      say: raw`The total displacement is the sum of the displacement during the reaction time and the displacement while braking.`,
      work: [{ type: 'math', tex: raw`\Delta x=\Delta x_1+\Delta x_2` }],
    },
    {
      id: 'c-solve',
      kind: 'sub',
      part: 'c',
      phase: 'check',
      title: 'Substitute and solve for total displacement',
      say: raw`Substitute the two displacements. Check: both displacements point east, so the total displacement must also point east and be larger than either one.`,
      work: [
        { type: 'math', tex: raw`\Delta x=20\ \mathrm{m}+62.5\ \mathrm{m}=82.5\ \mathrm{m}` },
        { type: 'math', tex: raw`\Delta x=\boxed{82.5\ \mathrm{m}\ \text{east}}` },
      ],
    },
  ],
};
