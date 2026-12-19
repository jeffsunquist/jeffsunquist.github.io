// Hanging Sign — adapted from FOR-T04-G6_q1_three_cable_sign.
// The source FRQ calls the supports "cables"; the walkthrough says "ropes"
// (same scenario). Part (c) uses the direct path for the zero net force, then
// the individual-forces relationship on the FBD to find each rope's tension.

const raw = String.raw;

export default {
  id: 'hanging-sign',
  title: 'Hanging Sign',
  topic: 'Equilibrium & Tension',
  points: 5,
  summary:
    'A uniform 30 kg sign hangs at rest from three identical vertical ropes. Build its free-body diagram, find its weight, and calculate the tension in each rope.',
  source: {
    code: 'FOR-T04-G6',
    ref: 'FOR-T04-G6_q1_three_cable_sign',
    label: 'FOR-T04-G6 · Q1',
  },

  thumb: raw`<svg viewBox="0 0 112 112" aria-hidden="true" focusable="false">
    <path d="M14 14h84" fill="none" stroke="#1f2937" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M22 14l-6 7M42 14l-6 7M62 14l-6 7M82 14l-6 7M102 14l-6 7" fill="none" stroke="#1f2937" stroke-width="1.8" stroke-linecap="round" opacity=".45"/>
    <path d="M36 15v28M56 15v28M76 15v28" fill="none" stroke="#0f766e" stroke-width="2.6" stroke-linecap="round"/>
    <rect x="25" y="43" width="62" height="38" rx="4" fill="#fde68a" stroke="#1f2937" stroke-width="2.6"/>
    <circle cx="36" cy="44" r="2.8" fill="#0f766e"/>
    <circle cx="56" cy="44" r="2.8" fill="#0f766e"/>
    <circle cx="76" cy="44" r="2.8" fill="#0f766e"/>
    <path d="M38 56h36M38 67h24" fill="none" stroke="#1f2937" stroke-width="2" stroke-linecap="round" opacity=".5"/>
  </svg>`,

  annotations: {
    m: { raw: raw`30\ \mathrm{kg}`, label: raw`m` },
    rest: { raw: raw`\text{at rest}`, label: raw`a=0`, plain: 'at rest' },
    rope: { raw: raw`\text{ropes}`, label: raw`F_T`, plain: 'ropes' },
    g: { raw: raw`g=9.8\ \frac{\mathrm{m}}{\mathrm{s^2}}`, label: raw`g` },
  },

  stem: raw`A uniform [[m]] sign hangs [[rest]] from three identical vertical [[rope]] attached at equal spacing. Use [[g]].`,

  parts: [
    {
      id: 'a',
      label: 'a',
      points: 2,
      prompt: raw`Draw a free-body diagram of the sign. Label each force.`,
    },
    {
      id: 'b',
      label: 'b',
      points: 1,
      prompt: raw`Calculate the weight of the sign. Give its magnitude and direction.`,
    },
    {
      id: 'c',
      label: 'c',
      points: 2,
      prompt: raw`Calculate the tension in each rope.`,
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
      say: raw`Mark the givens: the sign's mass \(m\), the fact that it hangs at rest, so \(a=0\), the rope tension \(F_T\), and \(g\).`,
      mark: ['m', 'rest', 'rope', 'g'],
    },

    // ------------------------------------------------------------ Part (a)
    {
      id: 'a-object',
      kind: 'step',
      part: 'a',
      phase: 'diagram',
      title: 'Start with a square for the sign',
      say: raw`Start the free-body diagram with a square for the sign. Every force arrow will attach to the sign itself.`,
      work: [{ type: 'fbd', id: 'sign-fbd', object: true }],
    },
    {
      id: 'a-side',
      kind: 'side',
      part: 'a',
      phase: 'explain',
      title: 'Why are the three tensions equal?',
      say: raw`The sign is uniform and the three identical ropes are attached at equal spacing. By symmetry, each rope carries the same share of the load, so the three upward tensions are equal.`,
    },
    {
      id: 'a-up-1',
      kind: 'sub',
      part: 'a',
      phase: 'diagram',
      title: 'Draw the center tension arrow',
      say: raw`The center rope pulls upward on the sign. Attach the first tension arrow to the top edge of the square, pointing straight up, and label it \(F_T\).`,
      work: [
        {
          type: 'fbd',
          id: 'sign-fbd',
          add: [{ dir: 'up', label: 'F_T', slot: 0, length: 0.4 }],
        },
      ],
    },
    {
      id: 'a-up-2',
      kind: 'sub',
      part: 'a',
      phase: 'diagram',
      title: 'Draw the left tension arrow',
      say: raw`The left rope pulls upward too. The ropes are identical and evenly spaced, so its tension is the same size: attach an equal-length arrow to the top edge on the left, pointing straight up, and label it \(F_T\).`,
      work: [
        {
          type: 'fbd',
          id: 'sign-fbd',
          add: [{ dir: 'up', label: 'F_T', slot: -1, length: 0.4 }],
        },
      ],
    },
    {
      id: 'a-up-3',
      kind: 'sub',
      part: 'a',
      phase: 'diagram',
      title: 'Draw the right tension arrow',
      say: raw`The third identical rope pulls upward as well. Attach an equal-length arrow to the top edge on the right, pointing straight up, and label it \(F_T\).`,
      work: [
        {
          type: 'fbd',
          id: 'sign-fbd',
          add: [{ dir: 'up', label: 'F_T', slot: 1, length: 0.4 }],
        },
      ],
    },
    {
      id: 'a-weight',
      kind: 'sub',
      part: 'a',
      phase: 'diagram',
      title: 'Draw the weight longer than one tension',
      say: raw`Earth pulls down on the sign with its weight \(F_g\). The three identical ropes share that load equally, so one tension arrow is shorter than the weight arrow. Attach the weight arrow to the bottom edge of the square, pointing straight down, longer than a single tension arrow, and label it \(F_g\).`,
      work: [
        {
          type: 'fbd',
          id: 'sign-fbd',
          add: [{ dir: 'down', label: 'F_g', length: 1.18 }],
        },
      ],
    },

    // ------------------------------------------------------------ Part (b)
    {
      id: 'b-eq',
      kind: 'step',
      part: 'b',
      phase: 'equation',
      title: 'Choose the weight equation',
      say: raw`Weight is the gravitational force on the sign, so use \(F_g=mg\).`,
      work: [{ type: 'math', tex: raw`F_g=mg` }],
    },
    {
      id: 'b-solve',
      kind: 'sub',
      part: 'b',
      phase: 'solve',
      title: 'Substitute and solve for weight',
      say: raw`Substitute \(30\ \mathrm{kg}\) and \(9.8\ \dfrac{\mathrm{m}}{\mathrm{s^2}}\): \((30)(9.8)=294\ \mathrm{N}\). Weight points downward, so it is \(294\ \mathrm{N}\) downward. Check: \(\mathrm{kg}\cdot\dfrac{\mathrm{m}}{\mathrm{s^2}}\) gives newtons.`,
      work: [
        { type: 'math', tex: raw`F_g=(30\ \mathrm{kg})\left(9.8\ \frac{\mathrm{m}}{\mathrm{s^2}}\right)` },
        { type: 'math', tex: raw`F_g=\boxed{294\ \mathrm{N}\ \text{downward}}` },
      ],
    },

    // ------------------------------------------------------------ Part (c)
    {
      id: 'c-net',
      kind: 'step',
      part: 'c',
      phase: 'equation',
      title: 'Choose the direct path for net force',
      say: raw`The sign hangs at rest, so its acceleration is zero. Mass and acceleration are both known, so take the direct path for the net force: \(F_{net}=ma=0\ \mathrm{N}\).`,
      work: [{ type: 'math', tex: raw`F_{net}=ma=0\ \mathrm{N}` }],
    },
    {
      id: 'c-forces',
      kind: 'sub',
      part: 'c',
      phase: 'equation',
      title: 'Use the individual forces on the FBD',
      say: raw`Now use the individual forces on the free-body diagram to find an unknown force. Three identical ropes give three equal upward tensions \(F_T\), and with upward positive the weight is \(F_g=-294\ \mathrm{N}\). So \(F_{net}=3F_T+F_g\).`,
      work: [{ type: 'math', tex: raw`F_{net}=3F_T+F_g` }],
    },
    {
      id: 'c-rearrange',
      kind: 'sub',
      part: 'c',
      phase: 'equation',
      title: 'Rearrange for the tension in one rope',
      say: raw`Rearrange to isolate one rope's tension before substituting any numbers: subtract \(F_g\) from both sides, then divide by 3.`,
      work: [
        { type: 'math', tex: raw`3F_T=F_{net}-F_g` },
        { type: 'math', tex: raw`F_T=\frac{F_{net}-F_g}{3}` },
      ],
    },
    {
      id: 'c-sub',
      kind: 'sub',
      part: 'c',
      phase: 'solve',
      title: 'Substitute signed values',
      say: raw`Substitute \(F_{net}=0\ \mathrm{N}\) and \(F_g=-294\ \mathrm{N}\), keeping the negative sign in parentheses: \((0\ \mathrm{N})-(-294\ \mathrm{N})=294\ \mathrm{N}\), so the numerator is \(294\ \mathrm{N}\).`,
      work: [{ type: 'math', tex: raw`F_T=\frac{(0\ \mathrm{N})-(-294\ \mathrm{N})}{3}` }],
    },
    {
      id: 'c-answer',
      kind: 'sub',
      part: 'c',
      phase: 'check',
      title: 'Solve and check each tension',
      say: raw`Divide by 3: \(F_T=98\ \mathrm{N}\) upward. Check: the three ropes pull up with \(3(98\ \mathrm{N})=294\ \mathrm{N}\), which balances the \(294\ \mathrm{N}\) weight. The net force is zero, so the sign stays at rest.`,
      work: [
        {
          type: 'math',
          tex: raw`F_T=\frac{294\ \mathrm{N}}{3}=\boxed{98\ \mathrm{N}\ \text{upward}}`,
        },
      ],
    },
  ],
};
