// Mass, Weight & Inertia — adapted from FOR-R03-G6_q2_mass_weight.
// Calculation in part (a), then short written answers for the conceptual
// parts (b)-(d), following solver/RULES.md.

const raw = String.raw;

export default {
  id: 'mass-weight-inertia',
  title: 'Mass, Weight & Inertia',
  topic: 'Mass, Weight & Inertia',
  points: 4,
  summary:
    "A 60 kg student on Earth: calculate the weight, distinguish mass from weight, compare two falling balls, and explain why a bus passenger lurches forward.",
  source: {
    code: 'FOR-R03-G6',
    ref: 'FOR-R03-G6_q2_mass_weight',
    label: 'FOR-R03-G6 · Q2',
  },

  thumb: raw`<svg viewBox="0 0 112 112" aria-hidden="true" focusable="false">
    <path d="M18 91h76" fill="none" stroke="#1f2937" stroke-width="2.6" stroke-linecap="round"/>
    <rect x="24" y="54" width="64" height="34" rx="8" fill="#ccfbf1" stroke="#1f2937" stroke-width="2.6"/>
    <circle cx="56" cy="72" r="11" fill="#ffffff" stroke="#1f2937" stroke-width="2.2"/>
    <path d="M56 72l5-5" fill="none" stroke="#0f766e" stroke-width="2.4" stroke-linecap="round"/>
    <path d="M47 63l-3-3M65 63l3-3M56 60v-3" fill="none" stroke="#1f2937" stroke-width="1.8" stroke-linecap="round" opacity=".55"/>
    <rect x="37" y="30" width="38" height="24" rx="4" fill="#fde68a" stroke="#1f2937" stroke-width="2.6"/>
    <path d="M37 38h38" fill="none" stroke="#1f2937" stroke-width="1.7" opacity=".28"/>
  </svg>`,

  annotations: {
    mass: { raw: raw`60\ \mathrm{kg}`, label: raw`m` },
    gravity: { raw: raw`g=9.8\ \frac{\mathrm{m}}{\mathrm{s^2}}`, label: raw`g` },
  },

  stem: raw`A student has a mass of [[mass]] on Earth. Use [[gravity]].`,

  parts: [
    {
      id: 'a',
      label: 'a',
      points: 1,
      prompt: raw`Calculate the student's weight.`,
    },
    {
      id: 'b',
      label: 'b',
      points: 1,
      prompt: raw`Explain the difference between mass and weight.`,
    },
    {
      id: 'c',
      label: 'c',
      points: 1,
      prompt: raw`A 2 kg ball and a 10 kg ball are dropped from the same height in free fall (air resistance is negligible). Compare their accelerations.`,
    },
    {
      id: 'd',
      label: 'd',
      points: 1,
      prompt: raw`Why does a passenger in a bus lurch forward when the bus stops?`,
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
      say: raw`Let's read the problem first. Then we'll mark the givens before solving.`,
    },
    {
      id: 'annotate',
      kind: 'annotate',
      part: null,
      phase: 'annotate',
      title: 'Annotate the givens',
      say: raw`Mark the givens: the student's mass \(m\) and \(g\), the gravitational field strength on Earth.`,
      mark: ['mass', 'gravity'],
    },

    // ------------------------------------------------------------ Part (a)
    {
      id: 'a-eq',
      kind: 'step',
      part: 'a',
      phase: 'equation',
      title: 'Choose the weight equation',
      say: raw`Weight is the gravitational force on the student, so use \(F_g=mg\).`,
      work: [{ type: 'math', tex: raw`F_g=mg` }],
    },
    {
      id: 'a-solve',
      kind: 'sub',
      part: 'a',
      phase: 'solve',
      title: 'Substitute and solve for weight',
      say: raw`Substitute \(60\ \mathrm{kg}\) and \(9.8\ \dfrac{\mathrm{m}}{\mathrm{s^2}}\): \((60)(9.8)=588\ \mathrm{N}\). Weight points toward Earth, so it is \(588\ \mathrm{N}\) downward. Check: \(\mathrm{kg}\cdot\dfrac{\mathrm{m}}{\mathrm{s^2}}\) gives newtons.`,
      work: [
        { type: 'math', tex: raw`F_g=(60\ \mathrm{kg})\left(9.8\ \frac{\mathrm{m}}{\mathrm{s^2}}\right)` },
        { type: 'math', tex: raw`F_g=\boxed{588\ \mathrm{N}\ \text{downward}}` },
      ],
    },

    // ------------------------------------------------------------ Part (b)
    {
      id: 'b-explain',
      kind: 'step',
      part: 'b',
      phase: 'explain',
      title: 'Explain mass vs. weight',
      say: raw`Mass is the amount of matter in an object. It is measured in kilograms and does not depend on location. Weight is the gravitational force on the object, \(F_g=mg\). It is measured in newtons and changes when \(g\) changes.`,
      work: [
        { type: 'text', html: raw`Mass is the amount of matter (kg); it stays the same everywhere.` },
        { type: 'text', html: raw`Weight is the gravitational force \(F_g=mg\) (N); it depends on \(g\).` },
      ],
    },

    // ------------------------------------------------------------ Part (c)
    {
      id: 'c-eq',
      kind: 'step',
      part: 'c',
      phase: 'equation',
      title: 'Choose the indirect path: only gravity acts',
      say: raw`Both balls are in free fall, so gravity is the only force on each one. Acceleration is still unknown, so use the indirect path: add the individual forces on the ball. With downward positive, the net force equals the weight: \(F_{net}=F_g\).`,
      work: [{ type: 'math', tex: raw`F_{net}=F_g` }],
    },
    {
      id: 'c-side',
      kind: 'side',
      part: 'c',
      phase: 'explain',
      title: "Doesn't the heavier ball fall faster?",
      say: raw`It's tempting to think the 10 kg ball falls faster because it weighs five times as much. But it also has five times the inertia. The net force and the mass scale together, so the acceleration comes out the same.`,
    },
    {
      id: 'c-solve',
      kind: 'sub',
      part: 'c',
      phase: 'solve',
      title: 'Cancel the mass and compare the accelerations',
      say: raw`Use Newton's second law on the left and weight on the right: \(ma=mg\). Divide both sides by \(m\); the mass cancels, leaving \(a=g\) on its own line. Both balls have the same acceleration, \(9.8\ \dfrac{\mathrm{m}}{\mathrm{s^2}}\) downward. The 10 kg ball has more weight, but it also has more inertia.`,
      work: [
        { type: 'math', tex: raw`ma=mg` },
        { type: 'math', tex: raw`a=g` },
        { type: 'math', tex: raw`a=\boxed{9.8\ \frac{\mathrm{m}}{\mathrm{s^2}}\ \text{downward for both}}` },
      ],
    },

    // ------------------------------------------------------------ Part (d)
    {
      id: 'd-explain',
      kind: 'step',
      part: 'd',
      phase: 'explain',
      title: 'Explain why the passenger lurches forward',
      say: raw`The passenger is moving forward with the bus. When the bus stops, no net horizontal force acts on the passenger, so by inertia they keep moving forward at the original velocity. The bus slows down beneath them; a seatbelt or friction is needed to slow the passenger too.`,
      work: [
        {
          type: 'text',
          html: raw`No net horizontal force acts on the passenger, so by inertia they keep moving forward at the original velocity while the bus slows.`,
        },
      ],
    },
  ],
};
