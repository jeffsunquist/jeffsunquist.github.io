// Lifted Crate — adapted from FOR-R03-G6_q1_lifted_crate.
// Statement annotations use the same KaTeX overset/underline form as the
// Slidev worked examples. The work area contains only what a student would
// write while following the problem-solving steps.

const raw = String.raw;

export default {
  id: 'lifted-crate',
  title: 'Lifted Crate',
  topic: "Newton's 2nd Law & FBD",
  points: 5,
  summary:
    'A 12 kg crate accelerates upward on a single rope. Mark the givens, build the free-body diagram arrow by arrow, then work out the weight, net force, and tension.',
  source: {
    code: 'FOR-R03-G6',
    ref: 'FOR-R03-G6_q1_lifted_crate',
    label: 'FOR-R03-G6 · Q1',
  },

  thumb: raw`<svg viewBox="0 0 112 112" aria-hidden="true" focusable="false">
    <circle cx="56" cy="12" r="5" fill="#ffffff" stroke="#0d9488" stroke-width="2.8"/>
    <path d="M56 17v27" fill="none" stroke="#0d9488" stroke-width="3.4" stroke-linecap="round"/>
    <rect x="34" y="44" width="44" height="37" rx="3" fill="#fde68a" stroke="#1f2937" stroke-width="2.6"/>
    <path d="M34 56.5h44M34 69h44M56 44v37" fill="none" stroke="#1f2937" stroke-width="1.6" opacity=".38"/>
    <path d="M28 90h56" fill="none" stroke="#1f2937" stroke-width="2.2" stroke-linecap="round" opacity=".22"/>
  </svg>`,

  annotations: {
    m: { raw: raw`12\ \mathrm{kg}`, label: raw`m` },
    a: { raw: raw`2.0\ \frac{\mathrm{m}}{\mathrm{s^2}}`, label: raw`a` },
    g: { raw: raw`g=9.8\ \frac{\mathrm{m}}{\mathrm{s^2}}`, label: raw`g` },
  },

  stem: raw`A [[m]] crate is lifted upward by one rope. The crate accelerates upward at [[a]]. Use [[g]].`,

  parts: [
    {
      id: 'a',
      label: 'a',
      points: 2,
      prompt: raw`Draw a free-body diagram of the crate. Label each force.`,
    },
    {
      id: 'b',
      label: 'b',
      points: 1,
      prompt: raw`Calculate the weight of the crate.`,
    },
    {
      id: 'c',
      label: 'c',
      points: 1,
      prompt: raw`Calculate the net force on the crate.`,
    },
    {
      id: 'd',
      label: 'd',
      points: 1,
      prompt: raw`Calculate the tension in the rope.`,
    },
  ],

  steps: [
    // ------------------------------------------------------------- Annotate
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
      say: raw`Let's mark the givens on the problem: the crate's mass \(m\), its upward acceleration \(a\), and \(g\).`,
      mark: ['m', 'a', 'g'],
    },

    // ------------------------------------------------------------ Part (a)
    {
      id: 'a-object',
      kind: 'step',
      part: 'a',
      phase: 'diagram',
      title: 'Start with a square for the crate',
      say: raw`Start the free-body diagram with a square for the crate. Every force arrow will attach to the crate itself.`,
      work: [{ type: 'fbd', id: 'crate-fbd', object: true }],
    },
    {
      id: 'a-forces',
      kind: 'side',
      part: 'a',
      phase: 'diagram',
      title: 'Which forces belong on the diagram?',
      say: raw`Which forces belong on the diagram? Only forces acting on the crate: the rope pulls up on it, and gravity pulls down on it. The crate's motion and the net force are not extra arrows.`,
    },
    {
      id: 'a-tension',
      kind: 'sub',
      part: 'a',
      phase: 'diagram',
      title: 'Draw tension upward',
      say: raw`The rope pulls upward on the crate. Attach the tension arrow to the top of the crate, pointing up, and label it \(F_T\). It is slightly longer than the weight arrow because tension is greater than weight here.`,
      work: [{ type: 'fbd', id: 'crate-fbd', add: [{ dir: 'up', label: 'F_T', length: 1.1 }] }],
    },
    {
      id: 'a-weight',
      kind: 'sub',
      part: 'a',
      phase: 'diagram',
      title: 'Draw weight downward',
      say: raw`Gravity pulls downward on the crate. Attach the weight arrow to the bottom of the crate, pointing down, and label it \(F_g\).`,
      work: [{ type: 'fbd', id: 'crate-fbd', add: [{ dir: 'down', label: 'F_g', length: 0.92 }] }],
    },

    // ------------------------------------------------------------ Part (b)
    {
      id: 'b-eq',
      kind: 'step',
      part: 'b',
      phase: 'equation',
      title: 'Write the weight equation',
      say: raw`Weight is the gravitational force on the crate, so use \(F_g=mg\).`,
      work: [{ type: 'math', tex: raw`F_g=mg` }],
    },
    {
      id: 'b-solve',
      kind: 'sub',
      part: 'b',
      phase: 'solve',
      title: 'Substitute and solve for weight',
      say: raw`Substitute \(12\ \mathrm{kg}\) and \(9.8\ \dfrac{\mathrm{m}}{\mathrm{s^2}}\). Multiplying gives \(117.6\ \mathrm{N}\), which rounds to \(118\ \mathrm{N}\). Weight points downward, and \(\mathrm{kg}\cdot\dfrac{\mathrm{m}}{\mathrm{s^2}}\) is the newton.`,
      work: [
        {
          type: 'math',
          tex: raw`F_g=(12\ \mathrm{kg})\left(9.8\ \frac{\mathrm{m}}{\mathrm{s^2}}\right)`,
        },
        {
          type: 'math',
          tex: raw`F_g=117.6\ \mathrm{N}\approx\boxed{118\ \mathrm{N}\ \text{downward}}`,
        },
      ],
    },

    // ------------------------------------------------------------ Part (c)
    {
      id: 'c-eq',
      kind: 'step',
      part: 'c',
      phase: 'equation',
      title: "Choose the direct path: Newton's second law",
      say: raw`We want the net force. The givens are mass and acceleration, while tension is still unknown, so we cannot sum all the individual forces yet. Take the direct path: Newton's second law, \(F_{net}=ma\).`,
      work: [{ type: 'math', tex: raw`F_{net}=ma` }],
    },
    {
      id: 'c-solve',
      kind: 'sub',
      part: 'c',
      phase: 'solve',
      title: 'Substitute and solve for net force',
      say: raw`Substitute \(12\ \mathrm{kg}\) and \(2.0\ \dfrac{\mathrm{m}}{\mathrm{s^2}}\). The net force is \(24\ \mathrm{N}\) in the direction of the acceleration: upward. Check: \(\mathrm{kg}\cdot\dfrac{\mathrm{m}}{\mathrm{s^2}}\) gives newtons.`,
      work: [
        {
          type: 'math',
          tex: raw`F_{net}=(12\ \mathrm{kg})\left(2.0\ \frac{\mathrm{m}}{\mathrm{s^2}}\right)=\boxed{24\ \mathrm{N}\ \text{upward}}`,
        },
      ],
    },

    // ------------------------------------------------------------ Part (d)
    {
      id: 'd-eq',
      kind: 'step',
      part: 'd',
      phase: 'equation',
      title: 'Use the individual forces on the free-body diagram',
      say: raw`Part (c) gave us the net force directly. Now use the individual forces on the free-body diagram: take upward as positive, so \(F_{net}=F_T+F_g\).`,
      work: [{ type: 'math', tex: raw`F_{net}=F_T+F_g` }],
    },
    {
      id: 'd-side',
      kind: 'side',
      part: 'd',
      phase: 'explain',
      title: 'Does tension equal weight?',
      say: raw`Does tension equal weight? Only when the acceleration is zero — at rest or moving at constant velocity. Here the crate accelerates upward, so tension must be greater than weight.`,
    },
    {
      id: 'd-rearrange',
      kind: 'sub',
      part: 'd',
      phase: 'equation',
      title: 'Rearrange for tension',
      say: raw`Rearrange the equation to isolate tension before substituting any numbers: subtract \(F_g\) from both sides.`,
      work: [{ type: 'math', tex: raw`F_T=F_{net}-F_g` }],
    },
    {
      id: 'd-sub',
      kind: 'sub',
      part: 'd',
      phase: 'solve',
      title: 'Substitute signed values',
      say: raw`Substitute \(F_{net}=24\ \mathrm{N}\) and \(F_g=-118\ \mathrm{N}\), keeping the negative sign in parentheses. Subtracting a negative is the same as adding: \(24\ \mathrm{N}+118\ \mathrm{N}\).`,
      work: [
        { type: 'math', tex: raw`F_T=(24\ \mathrm{N})-(-118\ \mathrm{N})` },
        { type: 'math', tex: raw`F_T=24\ \mathrm{N}+118\ \mathrm{N}` },
      ],
    },
    {
      id: 'd-check',
      kind: 'sub',
      part: 'd',
      phase: 'check',
      title: 'State and check tension',
      say: raw`Tension is \(142\ \mathrm{N}\) upward. Check: \(F_T+F_g=142\ \mathrm{N}+(-118\ \mathrm{N})=24\ \mathrm{N}\) upward, matching part (c). Tension is also greater than weight, as it must be for an upward acceleration.`,
      work: [
        {
          type: 'math',
          tex: raw`F_T=\boxed{142\ \mathrm{N}\ \text{upward}}`,
        },
      ],
    },
  ],
};
