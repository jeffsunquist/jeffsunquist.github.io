// Elevator Scale — adapted from FOR-R02-G7_q3_elevator_scale.
// Part (b) uses the direct path for the net force because mass and upward
// acceleration are given. Part (c) uses the individual forces to find the
// normal force, then Newton's third law gives the force on the floor.

const raw = String.raw;

export default {
  id: 'elevator-scale',
  title: 'Elevator Scale',
  topic: "Newton's 2nd Law & Normal Force",
  points: 5,
  summary:
    "A 70 kg student stands on a scale in an elevator accelerating upward. Find the student's weight, the net force, and the normal force exerted on the elevator floor.",
  source: {
    code: 'FOR-R02-G7',
    ref: 'FOR-R02-G7_q3_elevator_scale',
    label: 'FOR-R02-G7 · Q3',
  },

  thumb: raw`<svg viewBox="0 0 112 112" aria-hidden="true" focusable="false">
    <path d="M18 16v78M94 16v78" fill="none" stroke="#0d9488" stroke-width="2.8" stroke-linecap="round" opacity=".55"/>
    <rect x="26" y="12" width="60" height="86" rx="7" fill="#fde68a" stroke="#1f2937" stroke-width="2.6"/>
    <path d="M26 28h60" fill="none" stroke="#1f2937" stroke-width="2" opacity=".45"/>
    <circle cx="56" cy="45" r="8.5" fill="#ffffff" stroke="#1f2937" stroke-width="2.4"/>
    <path d="M56 54v17M46 61h20" fill="none" stroke="#1f2937" stroke-width="2.4" stroke-linecap="round"/>
    <rect x="36" y="76" width="40" height="11" rx="4" fill="#ccfbf1" stroke="#1f2937" stroke-width="2.4"/>
    <circle cx="56" cy="81.5" r="2.6" fill="#0f766e"/>
  </svg>`,

  annotations: {
    m: { raw: raw`70\ \mathrm{kg}`, label: raw`m` },
    a: { raw: raw`1.2\ \frac{\mathrm{m}}{\mathrm{s^2}}`, label: raw`a` },
    g: { raw: raw`g=9.8\ \frac{\mathrm{m}}{\mathrm{s^2}}`, label: raw`g` },
    normal: { raw: raw`\text{normal force}`, label: raw`F_N`, plain: 'normal force' },
  },

  stem: raw`A [[m]] student stands on a scale in an elevator. The elevator accelerates upward at [[a]]. Use [[g]].`,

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
      points: 2,
      prompt: raw`Calculate the net force on the student.`,
    },
    {
      id: 'c',
      label: 'c',
      points: 2,
      prompt: raw`Calculate the [[normal]] that the student exerts on the elevator floor.`,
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
      say: raw`Let's read the problem first. Then we'll mark the givens and the unknown before solving.`,
    },
    {
      id: 'annotate',
      kind: 'annotate',
      part: null,
      phase: 'annotate',
      title: 'Annotate the givens',
      say: raw`Mark the givens: the student's mass \(m\), the upward acceleration \(a\), and \(g\). The unknown is the normal force \(F_N\) the student exerts on the elevator floor.`,
      mark: ['m', 'a', 'g', 'normal'],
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
      say: raw`Substitute \(70\ \mathrm{kg}\) and \(9.8\ \dfrac{\mathrm{m}}{\mathrm{s^2}}\): \((70)(9.8)=686\ \mathrm{N}\). Weight points toward Earth, so it is \(686\ \mathrm{N}\) downward. Taking up as positive, \(F_g=-686\ \mathrm{N}\). Check: \(\mathrm{kg}\cdot\dfrac{\mathrm{m}}{\mathrm{s^2}}\) gives newtons.`,
      work: [
        { type: 'math', tex: raw`F_g=(70\ \mathrm{kg})\left(9.8\ \frac{\mathrm{m}}{\mathrm{s^2}}\right)` },
        { type: 'math', tex: raw`F_g=\boxed{686\ \mathrm{N}\ \text{downward}}` },
      ],
    },

    // ------------------------------------------------------------ Part (b)
    {
      id: 'b-eq',
      kind: 'step',
      part: 'b',
      phase: 'equation',
      title: "Choose the direct path: Newton's second law",
      say: raw`We want the net force on the student. Mass and upward acceleration are both given, while the normal force is still unknown, so we cannot sum the individual forces yet. Take the direct path: Newton's second law, \(F_{net}=ma\).`,
      work: [{ type: 'math', tex: raw`F_{net}=ma` }],
    },
    {
      id: 'b-solve',
      kind: 'sub',
      part: 'b',
      phase: 'solve',
      title: 'Substitute and solve for net force',
      say: raw`Substitute \(70\ \mathrm{kg}\) and \(1.2\ \dfrac{\mathrm{m}}{\mathrm{s^2}}\). The net force is \(84\ \mathrm{N}\) in the direction of the acceleration: upward. Check: \(\mathrm{kg}\cdot\dfrac{\mathrm{m}}{\mathrm{s^2}}\) gives newtons.`,
      work: [
        {
          type: 'math',
          tex: raw`F_{net}=(70\ \mathrm{kg})\left(1.2\ \frac{\mathrm{m}}{\mathrm{s^2}}\right)=\boxed{84\ \mathrm{N}\ \text{upward}}`,
        },
      ],
    },

    // ------------------------------------------------------------ Part (c)
    {
      id: 'c-eq',
      kind: 'step',
      part: 'c',
      phase: 'equation',
      title: 'Use the individual forces on the student',
      say: raw`Part (b) gave us the net force directly. Now use the individual forces for the unknown normal force. Take upward as positive: the floor pushes up with \(F_N\), and gravity pulls down with signed weight \(F_g=-686\ \mathrm{N}\). So \(F_{net}=F_N+F_g\).`,
      work: [{ type: 'math', tex: raw`F_{net}=F_N+F_g` }],
    },
    {
      id: 'c-side',
      kind: 'side',
      part: 'c',
      phase: 'explain',
      title: "Why does the scale read more than the student's weight?",
      say: raw`The scale reads the normal force between the student and the scale. The student accelerates upward, so the net force must point upward. The floor must push up harder than gravity pulls down, so the normal force is greater than the student's \(686\ \mathrm{N}\) weight.`,
    },
    {
      id: 'c-rearrange',
      kind: 'sub',
      part: 'c',
      phase: 'equation',
      title: 'Rearrange for the normal force',
      say: raw`Rearrange to isolate \(F_N\) before substituting any numbers: subtract \(F_g\) from both sides.`,
      work: [{ type: 'math', tex: raw`F_N=F_{net}-F_g` }],
    },
    {
      id: 'c-sub',
      kind: 'sub',
      part: 'c',
      phase: 'solve',
      title: 'Substitute signed values',
      say: raw`Substitute \(F_{net}=84\ \mathrm{N}\) and \(F_g=-686\ \mathrm{N}\), keeping the negative sign in parentheses. Subtracting a negative is the same as adding: \(84\ \mathrm{N}+686\ \mathrm{N}\).`,
      work: [
        { type: 'math', tex: raw`F_N=(84\ \mathrm{N})-(-686\ \mathrm{N})` },
        { type: 'math', tex: raw`F_N=84\ \mathrm{N}+686\ \mathrm{N}` },
      ],
    },
    {
      id: 'c-answer',
      kind: 'sub',
      part: 'c',
      phase: 'check',
      title: "Solve and apply Newton's third law",
      say: raw`The scale pushes up on the student with \(770\ \mathrm{N}\). By Newton's third law, the student pushes down on the elevator floor with the same magnitude: \(770\ \mathrm{N}\) downward. Check: \(770\ \mathrm{N}\) is greater than the \(686\ \mathrm{N}\) weight, as expected when the acceleration is upward.`,
      work: [
        { type: 'math', tex: raw`F_N=84\ \mathrm{N}+686\ \mathrm{N}=770\ \mathrm{N}\ \text{upward}` },
        { type: 'math', tex: raw`\boxed{770\ \mathrm{N}\ \text{downward on the floor}}` },
      ],
    },
  ],
};
