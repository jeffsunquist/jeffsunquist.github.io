// Moments Balance — adapted from FOR-T03_q3_moments_balance.
// All forces are perpendicular to the beam. Counterclockwise is positive;
// the net moment is the signed sum of the individual moments.

const raw = String.raw;

export default {
  id: 'moments-balance',
  title: 'Moments Balance',
  topic: 'Moments & Rotational Equilibrium',
  points: 4,
  summary:
    'A beam on a pivot has a 10 N downward force 0.30 m to the left and a 5 N downward force 0.20 m to the right. Find the net moment, then move the right force to balance the beam.',
  source: {
    code: 'FOR-T03',
    ref: 'FOR-T03_q3_moments_balance',
    label: 'FOR-T03 · Q3',
  },

  thumb: raw`<svg viewBox="0 0 112 112" aria-hidden="true" focusable="false">
    <rect x="12" y="48" width="88" height="9" rx="2.5" fill="#ffffff" stroke="#1f2937" stroke-width="2.4"/>
    <path d="M56 57L45 80h22z" fill="#fde68a" stroke="#1f2937" stroke-width="2.4" stroke-linejoin="round"/>
    <rect x="25" y="35" width="17" height="13" rx="2.5" fill="#fde68a" stroke="#1f2937" stroke-width="2.2"/>
    <rect x="71" y="39" width="11" height="9" rx="2" fill="#ccfbf1" stroke="#1f2937" stroke-width="2.2"/>
    <path d="M28 93h56" fill="none" stroke="#0f766e" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="3 5" opacity=".75"/>
  </svg>`,

  annotations: {
    f1: { raw: raw`10\ \mathrm{N}`, label: raw`F_1` },
    d1: { raw: raw`0.30\ \mathrm{m}`, label: raw`d_1` },
    f2: { raw: raw`5\ \mathrm{N}`, label: raw`F_2` },
    d2: { raw: raw`0.20\ \mathrm{m}`, label: raw`d_2` },
    moment: { raw: raw`\text{moment}`, label: raw`\tau_{net}`, plain: 'moment' },
  },

  stem: raw`A beam is supported at a pivot. A downward force of [[f1]] acts [[d1]] to the left of the pivot. A downward force of [[f2]] acts [[d2]] to the right of the pivot.`,

  figure: {
    alt: 'A beam on a triangular pivot. A downward force F1 acts to the left of the pivot, and a downward force F2 acts to the right.',
    svg: raw`<svg viewBox="0 0 440 164" aria-hidden="true" focusable="false">
      <line x1="115" y1="24" x2="115" y2="52" stroke="#1f2937" stroke-width="2.8" stroke-linecap="round"/>
      <polygon points="115,60 109,49 121,49" fill="#1f2937"/>
      <text x="115" y="14" text-anchor="middle" fill="#1f2937" font-family="KaTeX_Main, Georgia, serif" font-size="19"><tspan font-style="italic">F</tspan><tspan dy="4" font-size="12">1</tspan></text>
      <line x1="290" y1="24" x2="290" y2="52" stroke="#1f2937" stroke-width="2.8" stroke-linecap="round"/>
      <polygon points="290,60 284,49 296,49" fill="#1f2937"/>
      <text x="290" y="14" text-anchor="middle" fill="#1f2937" font-family="KaTeX_Main, Georgia, serif" font-size="19"><tspan font-style="italic">F</tspan><tspan dy="4" font-size="12">2</tspan></text>
      <rect x="45" y="60" width="350" height="14" rx="3" fill="#ffffff" stroke="#1f2937" stroke-width="2.6"/>
      <path d="M220 74L198 110H242Z" fill="#f3f4f6" stroke="#1f2937" stroke-width="2.6" stroke-linejoin="round"/>
      <line x1="115" y1="136" x2="220" y2="136" stroke="#1f2937" stroke-width="1.7" stroke-linecap="round"/>
      <line x1="220" y1="136" x2="290" y2="136" stroke="#1f2937" stroke-width="1.7" stroke-linecap="round"/>
      <path d="M115 130v12M220 130v12M290 130v12" fill="none" stroke="#1f2937" stroke-width="1.7" stroke-linecap="round"/>
      <text x="167.5" y="158" text-anchor="middle" fill="#1f2937" font-family="KaTeX_Main, Georgia, serif" font-size="18"><tspan font-style="italic">d</tspan><tspan dy="4" font-size="11.5">1</tspan></text>
      <text x="255" y="158" text-anchor="middle" fill="#1f2937" font-family="KaTeX_Main, Georgia, serif" font-size="18"><tspan font-style="italic">d</tspan><tspan dy="4" font-size="11.5">2</tspan></text>
    </svg>`,
  },

  parts: [
    {
      id: 'a',
      label: 'a',
      points: 2,
      prompt: raw`Calculate the net [[moment]] on the beam. Give its magnitude and direction.`,
    },
    {
      id: 'b',
      label: 'b',
      points: 2,
      prompt: raw`Determine a new value for \(d_2\) so that the beam is balanced.`,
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
      say: raw`Let's read the problem first and look at the beam diagram. Then we'll mark the givens and the unknown.`,
    },
    {
      id: 'annotate',
      kind: 'annotate',
      part: null,
      phase: 'annotate',
      title: 'Annotate the givens and unknown',
      say: raw`Mark the givens: the left force \(F_1\), its distance \(d_1\) from the pivot, the right force \(F_2\), and its distance \(d_2\). The unknown is the net moment \(\tau_{net}\) in part (a).`,
      mark: ['f1', 'd1', 'f2', 'd2', 'moment'],
    },

    // ------------------------------------------------------------ Part (a)
    {
      id: 'a-eq',
      kind: 'step',
      part: 'a',
      phase: 'equation',
      title: 'Start with the moment equation',
      say: raw`The moment of a force about the pivot is \(\tau=Fd\), where \(d\) is the perpendicular distance from the pivot. Take counterclockwise as positive; clockwise moments will be negative.`,
      work: [{ type: 'math', tex: raw`\tau=Fd` }],
    },
    {
      id: 'a-side',
      kind: 'side',
      part: 'a',
      phase: 'explain',
      title: 'Which way does each force turn the beam?',
      say: raw`Imagine holding the beam at the pivot. The downward force on the left pushes the left end down, turning the beam counterclockwise. The downward force on the right pushes the right end down, turning it clockwise.`,
    },
    {
      id: 'a-moments',
      kind: 'sub',
      part: 'a',
      phase: 'solve',
      title: 'Calculate the clockwise and counterclockwise moments',
      say: raw`The \(10\ \mathrm{N}\) force on the left is \(0.30\ \mathrm{m}\) from the pivot, producing a counterclockwise moment: \(\tau_{CCW}=F_1d_1=(10\ \mathrm{N})(0.30\ \mathrm{m})=3.0\ \mathrm{N\cdot m}\). The \(5\ \mathrm{N}\) force on the right is \(0.20\ \mathrm{m}\) from the pivot, producing a clockwise moment. With counterclockwise positive, the clockwise moment is negative: \(\tau_{CW}=-(5\ \mathrm{N})(0.20\ \mathrm{m})=-1.0\ \mathrm{N\cdot m}\).`,
      work: [
        { type: 'math', tex: raw`\tau_{CCW}=F_1d_1=(10\ \mathrm{N})(0.30\ \mathrm{m})=3.0\ \mathrm{N\cdot m}` },
        { type: 'math', tex: raw`\tau_{CW}=-(5\ \mathrm{N})(0.20\ \mathrm{m})=-1.0\ \mathrm{N\cdot m}` },
      ],
    },
    {
      id: 'a-sum',
      kind: 'sub',
      part: 'a',
      phase: 'equation',
      title: 'Add the signed moments',
      say: raw`Add the counterclockwise and clockwise moments as signed values, with counterclockwise positive.`,
      work: [{ type: 'math', tex: raw`\tau_{net}=\tau_{CCW}+\tau_{CW}` }],
    },
    {
      id: 'a-sub',
      kind: 'sub',
      part: 'a',
      phase: 'solve',
      title: 'Substitute signed moments',
      say: raw`Substitute \(\tau_{CCW}=3.0\ \mathrm{N\cdot m}\) and \(\tau_{CW}=-1.0\ \mathrm{N\cdot m}\), keeping the negative sign in parentheses: \((3.0\ \mathrm{N\cdot m})+(-1.0\ \mathrm{N\cdot m})=2.0\ \mathrm{N\cdot m}\).`,
      work: [
        { type: 'math', tex: raw`\tau_{net}=(3.0\ \mathrm{N\cdot m})+(-1.0\ \mathrm{N\cdot m})` },
        { type: 'math', tex: raw`\tau_{net}=2.0\ \mathrm{N\cdot m}` },
      ],
    },
    {
      id: 'a-answer',
      kind: 'sub',
      part: 'a',
      phase: 'check',
      title: 'State and check the net moment',
      say: raw`The net moment is \(2.0\ \mathrm{N\cdot m}\) counterclockwise. Check: the counterclockwise moment \(3.0\ \mathrm{N\cdot m}\) is larger than the clockwise moment \(1.0\ \mathrm{N\cdot m}\), and their difference is \(2.0\ \mathrm{N\cdot m}\) counterclockwise.`,
      work: [{ type: 'math', tex: raw`\tau_{net}=\boxed{2.0\ \mathrm{N\cdot m}\ \text{counterclockwise}}` }],
    },

    // ------------------------------------------------------------ Part (b)
    {
      id: 'b-eq',
      kind: 'step',
      part: 'b',
      phase: 'equation',
      title: 'Set the net moment to zero for balance',
      say: raw`A balanced beam is in rotational equilibrium, so its net moment is zero: \(\tau_{net}=\tau_{CCW}+\tau_{CW}=0\ \mathrm{N\cdot m}\). The new distance \(d_2'\) is still to the right, so its moment is clockwise and negative; for balance the counterclockwise and clockwise magnitudes must match: \(F_1d_1=F_2d_2'\).`,
      work: [
        { type: 'math', tex: raw`\tau_{net}=\tau_{CCW}+\tau_{CW}=0\ \mathrm{N\cdot m}` },
        { type: 'math', tex: raw`F_1d_1=F_2d_2'` },
      ],
    },
    {
      id: 'b-rearrange',
      kind: 'sub',
      part: 'b',
      phase: 'equation',
      title: 'Rearrange for the new distance',
      say: raw`Rearrange to isolate \(d_2'\) before substituting any values: divide both sides by \(F_2\).`,
      work: [{ type: 'math', tex: raw`d_2'=\frac{F_1d_1}{F_2}` }],
    },
    {
      id: 'b-sub',
      kind: 'sub',
      part: 'b',
      phase: 'solve',
      title: 'Substitute values',
      say: raw`Substitute \(F_1=10\ \mathrm{N}\), \(d_1=0.30\ \mathrm{m}\), and \(F_2=5\ \mathrm{N}\), keeping each substituted value in parentheses.`,
      work: [
        { type: 'math', tex: raw`d_2'=\frac{(10\ \mathrm{N})(0.30\ \mathrm{m})}{5\ \mathrm{N}}` },
        { type: 'math', tex: raw`d_2'=\frac{3.0\ \mathrm{N\cdot m}}{5\ \mathrm{N}}=0.60\ \mathrm{m}` },
      ],
    },
    {
      id: 'b-answer',
      kind: 'sub',
      part: 'b',
      phase: 'check',
      title: 'State and check the balanced distance',
      say: raw`The new distance is \(0.60\ \mathrm{m}\) to the right of the pivot. Check: the counterclockwise moment is \(F_1d_1=(10\ \mathrm{N})(0.30\ \mathrm{m})=3.0\ \mathrm{N\cdot m}\), and the clockwise moment is \(F_2d_2'=(5\ \mathrm{N})(0.60\ \mathrm{m})=3.0\ \mathrm{N\cdot m}\). The moments are equal in magnitude and opposite in sign, so the net moment is zero.`,
      work: [{ type: 'math', tex: raw`d_2'=\boxed{0.60\ \mathrm{m}}` }],
    },
  ],
};
