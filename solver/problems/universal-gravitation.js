// Universal Gravitation — adapted from FOR-07_solve_mass_then_distance.
// The stem keeps G symbolic; its numeric value and mixed unit are substituted
// only in part (a). Part (b) uses the inverse-square law directly: the same
// masses keep Gm1m2 constant, so F1 r1^2 = F2 r2^2.

const raw = String.raw;

export default {
  id: 'universal-gravitation',
  title: 'Universal Gravitation',
  topic: 'Universal Gravitation',
  points: 5,
  summary:
    "Two asteroids attract each other across 400 m. Use Newton's law of universal gravitation to find the smaller asteroid's mass, then use the inverse-square law to find their new separation when the force increases.",
  source: {
    code: 'FOR-07',
    ref: 'FOR-07_solve_mass_then_distance',
    label: 'FOR-07 · Asteroids',
  },

  thumb: raw`<svg viewBox="0 0 112 112" aria-hidden="true" focusable="false">
    <circle cx="29" cy="56" r="17" fill="#fde68a" stroke="#1f2937" stroke-width="2.6"/>
    <circle cx="85" cy="56" r="11" fill="#ccfbf1" stroke="#1f2937" stroke-width="2.6"/>
    <circle cx="23" cy="50" r="2.6" fill="#1f2937" opacity=".35"/>
    <circle cx="34" cy="63" r="3.4" fill="#1f2937" opacity=".25"/>
    <circle cx="89" cy="51" r="2" fill="#1f2937" opacity=".28"/>
    <path d="M50 56h22" fill="none" stroke="#0f766e" stroke-width="2.4" stroke-linecap="round" stroke-dasharray="2.5 5"/>
  </svg>`,

  annotations: {
    m1: { raw: raw`8.0\times10^{6}\ \mathrm{kg}`, label: raw`m_1` },
    m2: { raw: raw`\text{unknown mass}`, label: raw`m_2`, plain: 'unknown mass' },
    r: { raw: raw`4.0\times10^{2}\ \mathrm{m}`, label: raw`r` },
    fg: { raw: raw`1.0\times10^{-3}\ \mathrm{N}`, label: raw`F_G` },
    fnew: { raw: raw`2.5\times10^{-3}\ \mathrm{N}`, label: raw`F_2` },
  },

  stem: raw`A large asteroid has a mass of [[m1]] and a smaller asteroid has an [[m2]]. When their centers are [[r]] apart, they attract each other with a force of [[fg]].`,

  parts: [
    {
      id: 'a',
      label: 'a',
      points: 2,
      prompt: raw`Calculate the mass of the smaller asteroid.`,
    },
    {
      id: 'b',
      label: 'b',
      points: 3,
      prompt: raw`The two asteroids move closer together until the force between them is [[fnew]]. Calculate the new distance between their centers.`,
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
      title: 'Annotate the givens and unknown',
      say: raw`Mark the large asteroid's mass \(m_1\), the smaller asteroid's unknown mass \(m_2\), the distance \(r\) between their centers, the initial force \(F_G\), and the new force \(F_2\) in part (b). The gravitational constant \(G\) stays symbolic in the statement.`,
      mark: ['m1', 'm2', 'r', 'fg', 'fnew'],
    },

    // ------------------------------------------------------------ Part (a)
    {
      id: 'a-eq',
      kind: 'step',
      part: 'a',
      phase: 'equation',
      title: 'Start with Newton’s law of universal gravitation',
      say: raw`The magnitude of the gravitational force between two masses is \(|F_G|=G\dfrac{m_1m_2}{r^2}\). Keep \(G\) symbolic for now; we'll substitute its value in the calculation lines.`,
      work: [{ type: 'math', tex: raw`|F_G|=G\frac{m_1m_2}{r^2}` }],
    },
    {
      id: 'a-rearrange',
      kind: 'sub',
      part: 'a',
      phase: 'equation',
      title: 'Rearrange for the unknown mass',
      say: raw`We want \(m_2\). Rearrange before substituting any values: multiply both sides by \(r^2\), then divide both sides by \(Gm_1\).`,
      work: [
        { type: 'math', tex: raw`|F_G|r^2=Gm_1m_2` },
        { type: 'math', tex: raw`m_2=\frac{|F_G|r^2}{Gm_1}` },
      ],
    },
    {
      id: 'a-sub',
      kind: 'sub',
      part: 'a',
      phase: 'solve',
      title: 'Substitute values including units',
      say: raw`Substitute the given values and \(G=6.67\times10^{-11}\ \mathrm{N}\cdot\dfrac{\mathrm{m^2}}{\mathrm{kg^2}}\). Carry the units through every factor; the units will reduce to kilograms.`,
      work: [
        {
          type: 'math',
          tex: raw`m_2=\frac{(1.0\times10^{-3}\ \mathrm{N})(4.0\times10^{2}\ \mathrm{m})^2}{\left(6.67\times10^{-11}\ \mathrm{N}\cdot\frac{\mathrm{m^2}}{\mathrm{kg^2}}\right)(8.0\times10^{6}\ \mathrm{kg})}`,
        },
      ],
    },
    {
      id: 'a-answer',
      kind: 'sub',
      part: 'a',
      phase: 'check',
      title: 'Solve and check the smaller mass',
      say: raw`Evaluating gives \(m_2\approx 3.0\times10^5\ \mathrm{kg}\), written as \(300000\ \mathrm{kg}\). Check: the units reduce to kilograms, and the result is smaller than the large asteroid's \(8.0\times10^6\ \mathrm{kg}\) mass.`,
      work: [{ type: 'math', tex: raw`m_2=\boxed{300000\ \mathrm{kg}}` }],
    },

    // ------------------------------------------------------------ Part (b)
    {
      id: 'b-eq',
      kind: 'step',
      part: 'b',
      phase: 'equation',
      title: 'Use the inverse-square law',
      say: raw`The same two asteroids have the same \(Gm_1m_2\), so that product stays constant. Newton's law of gravitation, \(|F_G|=G\dfrac{m_1m_2}{r^2}\), makes the force inversely proportional to the square of the distance. Label the initial state 1 and the new state 2: \(F_1r_1^2=F_2r_2^2\).`,
      work: [{ type: 'math', tex: raw`F_1r_1^2=F_2r_2^2` }],
    },
    {
      id: 'b-side',
      kind: 'side',
      part: 'b',
      phase: 'explain',
      title: 'Why does moving the asteroids closer increase the force?',
      say: raw`Gravitational force is inversely proportional to the square of the distance: \(F_G\propto\dfrac{1}{r^2}\). If the distance is halved, the force becomes four times larger. Here the force grows from \(1.0\times10^{-3}\ \mathrm{N}\) to \(2.5\times10^{-3}\ \mathrm{N}\), so the distance must decrease by a factor of \(\sqrt{2.5}\approx1.58\).`,
    },
    {
      id: 'b-rearrange',
      kind: 'sub',
      part: 'b',
      phase: 'equation',
      title: 'Rearrange for the new distance',
      say: raw`Rearrange the inverse-square relationship for the new distance before substituting any values: solve \(F_1r_1^2=F_2r_2^2\) for \(r_2\).`,
      work: [
        { type: 'math', tex: raw`r_2^2=\frac{F_1}{F_2}r_1^2` },
        { type: 'math', tex: raw`r_2=r_1\sqrt{\frac{F_1}{F_2}}` },
      ],
    },
    {
      id: 'b-sub',
      kind: 'sub',
      part: 'b',
      phase: 'solve',
      title: 'Substitute the forces and initial distance',
      say: raw`Substitute \(r_1=4.0\times10^2\ \mathrm{m}\), \(F_1=1.0\times10^{-3}\ \mathrm{N}\), and \(F_2=2.5\times10^{-3}\ \mathrm{N}\). The force units cancel in the ratio.`,
      work: [
        {
          type: 'math',
          tex: raw`r_2=(4.0\times10^2\ \mathrm{m})\sqrt{\frac{1.0\times10^{-3}\ \mathrm{N}}{2.5\times10^{-3}\ \mathrm{N}}}`,
        },
      ],
    },
    {
      id: 'b-answer',
      kind: 'sub',
      part: 'b',
      phase: 'check',
      title: 'Solve and check the new distance',
      say: raw`Evaluating gives about \(253\ \mathrm{m}\), which rounds to \(250\ \mathrm{m}\) to two significant figures. Check: the force is \(2.5\) times larger, so by the inverse-square law the distance is smaller by a factor of \(\sqrt{2.5}\approx1.58\); \(4.0\times10^2\ \mathrm{m}\div1.58\approx250\ \mathrm{m}\).`,
      work: [{ type: 'math', tex: raw`r_2\approx\boxed{250\ \mathrm{m}}` }],
    },
  ],
};
