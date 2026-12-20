// Friction Coefficients — adapted from FOR-T01-G7_q2_friction_coefficients.
// The crate stays on a level floor: find the signed weight F_g = -mg, then set
// F_N = -F_g (never F_N = mg). A normal-force part follows part (a), and the
// remaining parts are renumbered to keep the source total at 5 points. Part (e)
// is the simplified task from review: new maximum static and kinetic friction
// forces after 25 kg is added.

const raw = String.raw;

export default {
  id: 'friction-coefficients',
  title: 'Friction Coefficients',
  topic: 'Friction Coefficients',
  points: 5,
  summary:
    'A 50 kg crate on a concrete floor has kinetic and maximum static friction forces of 245 N and 294 N. Contrast static and kinetic friction, find the normal force, calculate both coefficients, then find the new friction forces after 25 kg is added.',
  source: {
    code: 'FOR-T01-G7',
    ref: 'FOR-T01-G7_q2_friction_coefficients',
    label: 'FOR-T01-G7 · Q2',
  },

  thumb: raw`<svg viewBox="0 0 112 112" aria-hidden="true" focusable="false">
    <path d="M14 84h84" fill="none" stroke="#1f2937" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M20 84l-6 7M36 84l-6 7M52 84l-6 7M68 84l-6 7M84 84l-6 7" fill="none" stroke="#1f2937" stroke-width="1.8" stroke-linecap="round" opacity=".45"/>
    <rect x="32" y="38" width="48" height="46" rx="4" fill="#fde68a" stroke="#1f2937" stroke-width="2.6"/>
    <text x="56" y="70" text-anchor="middle" font-family="Georgia, serif" font-size="28" font-style="italic" fill="#1f2937">μ</text>
    <path d="M36 44h4M72 44h4" fill="none" stroke="#0f766e" stroke-width="2.2" stroke-linecap="round" opacity=".7"/>
  </svg>`,

  annotations: {
    m: { raw: raw`50\ \mathrm{kg}`, label: raw`m` },
    fk: { raw: raw`245\ \mathrm{N}`, label: raw`F_k` },
    smax: { raw: raw`294\ \mathrm{N}`, label: raw`F_{s,\max}` },
    g: { raw: raw`g=9.8\ \frac{\mathrm{m}}{\mathrm{s^2}}`, label: raw`g` },
    normal: { raw: raw`\text{normal force}`, label: raw`F_N`, plain: 'normal force' },
  },

  stem: raw`A [[m]] crate sits at rest on a level concrete floor. When the crate slides, the kinetic friction force is [[fk]]. The maximum static friction force is [[smax]]. Use [[g]].`,

  parts: [
    {
      id: 'a',
      label: 'a',
      points: 1,
      prompt: raw`Describe the difference between static friction and kinetic friction.`,
    },
    {
      id: 'b',
      label: 'b',
      points: 1,
      prompt: raw`Calculate the [[normal]] on the crate. The normal force balances the weight.`,
    },
    {
      id: 'c',
      label: 'c',
      points: 1,
      prompt: raw`Calculate the coefficient of kinetic friction.`,
    },
    {
      id: 'd',
      label: 'd',
      points: 1,
      prompt: raw`Calculate the coefficient of maximum static friction.`,
    },
    {
      id: 'e',
      label: 'e',
      points: 1,
      prompt: raw`What would the maximum static friction and kinetic friction be if 25 kg of material were added to the crate?`,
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
      say: raw`Let's read the problem first. Then we'll mark the givens and the unknown normal force before solving.`,
    },
    {
      id: 'annotate',
      kind: 'annotate',
      part: null,
      phase: 'annotate',
      title: 'Annotate the givens and unknown',
      say: raw`Mark the givens: the crate's mass \(m\), the kinetic friction \(F_k\), the maximum static friction \(F_{s,\max}\), and \(g\). The unknown normal force \(F_N\) is marked in part (b).`,
      mark: ['m', 'fk', 'smax', 'g', 'normal'],
    },

    // ------------------------------------------------------------ Part (a)
    {
      id: 'a-explain',
      kind: 'step',
      part: 'a',
      phase: 'explain',
      title: 'Describe static vs. kinetic friction',
      say: raw`Static friction acts when the crate is at rest and can increase up to a maximum. Kinetic friction acts when the crate is sliding and is roughly constant. Both oppose slipping between the surfaces.`,
      work: [
        { type: 'text', html: raw`Static friction acts when the crate is at rest and can increase up to a maximum.` },
        { type: 'text', html: raw`Kinetic friction acts when the crate is sliding and is roughly constant.` },
      ],
    },

    // ------------------------------------------------------------ Part (b)
    {
      id: 'b-weight',
      kind: 'step',
      part: 'b',
      phase: 'equation',
      title: 'Find the signed weight',
      say: raw`The crate stays on the level floor, so the normal force balances the weight. First find the signed weight. Take upward as positive; the weight points down, so it is negative.`,
      work: [
        {
          type: 'math',
          tex: raw`F_g=-(50\ \mathrm{kg})\left(9.8\ \frac{\mathrm{m}}{\mathrm{s^2}}\right)=-490\ \mathrm{N}`,
        },
      ],
    },
    {
      id: 'b-balance',
      kind: 'sub',
      part: 'b',
      phase: 'equation',
      title: 'Set the normal force to balance the weight',
      say: raw`Now apply the level-floor balance condition: the normal force upward balances the weight downward, so \(F_N=-F_g\).`,
      work: [{ type: 'math', tex: raw`F_N=-F_g` }],
    },
    {
      id: 'b-solve',
      kind: 'sub',
      part: 'b',
      phase: 'solve',
      title: 'Substitute the signed weight for the normal force',
      say: raw`Substitute the signed weight, keeping the negative sign in parentheses. The normal force is positive, so it points upward and balances the weight.`,
      work: [{ type: 'math', tex: raw`F_N=-(-490\ \mathrm{N})=\boxed{490\ \mathrm{N}\ \text{upward}}` }],
    },

    // ------------------------------------------------------------ Part (c)
    {
      id: 'c-eq',
      kind: 'step',
      part: 'c',
      phase: 'equation',
      title: 'Choose the kinetic friction coefficient equation',
      say: raw`Use the normal force from part (b). The coefficient of kinetic friction is the ratio of the kinetic friction force to the normal force.`,
      work: [{ type: 'math', tex: raw`\mu_k=\frac{F_k}{F_N}` }],
    },
    {
      id: 'c-solve',
      kind: 'sub',
      part: 'c',
      phase: 'solve',
      title: 'Substitute and solve for the kinetic coefficient',
      say: raw`Substitute the kinetic friction force and the normal force. Coefficients of friction have no units. Check: multiplying the coefficient by the normal force returns the given kinetic friction force.`,
      work: [
        { type: 'math', tex: raw`\mu_k=\frac{245\ \mathrm{N}}{490\ \mathrm{N}}` },
        { type: 'math', tex: raw`\mu_k=\boxed{0.50}` },
      ],
    },

    // ------------------------------------------------------------ Part (d)
    {
      id: 'd-eq',
      kind: 'step',
      part: 'd',
      phase: 'equation',
      title: 'Choose the maximum static friction coefficient equation',
      say: raw`The normal force is unchanged. The coefficient of maximum static friction is the ratio of the maximum static friction force to the normal force.`,
      work: [{ type: 'math', tex: raw`\mu_s=\frac{F_{s,\max}}{F_N}` }],
    },
    {
      id: 'd-solve',
      kind: 'sub',
      part: 'd',
      phase: 'solve',
      title: 'Substitute and solve for the static coefficient',
      say: raw`Substitute the maximum static friction force and the normal force. Check: multiplying the coefficient by the normal force returns the given maximum static friction force. Also, static friction should have the larger coefficient, and it does.`,
      work: [
        { type: 'math', tex: raw`\mu_s=\frac{294\ \mathrm{N}}{490\ \mathrm{N}}` },
        { type: 'math', tex: raw`\mu_s=\boxed{0.60}` },
      ],
    },

    // ------------------------------------------------------------ Part (e)
    {
      id: 'e-weight',
      kind: 'step',
      part: 'e',
      phase: 'equation',
      title: 'Find the signed weight for the 75 kg crate',
      say: raw`The crate stays on the level floor, so the normal force balances the new weight. The coefficients do not change. With upward positive, the weight points down, so it is negative.`,
      work: [
        {
          type: 'math',
          tex: raw`F_g=-(75\ \mathrm{kg})\left(9.8\ \frac{\mathrm{m}}{\mathrm{s^2}}\right)=-735\ \mathrm{N}`,
        },
      ],
    },
    {
      id: 'e-balance',
      kind: 'sub',
      part: 'e',
      phase: 'equation',
      title: 'Set the normal force to balance the new weight',
      say: raw`The normal force balances the weight, so it has the same magnitude and points opposite the signed weight.`,
      work: [{ type: 'math', tex: raw`F_N=-F_g` }],
    },
    {
      id: 'e-solve',
      kind: 'sub',
      part: 'e',
      phase: 'solve',
      title: 'Substitute the signed weight for the new normal force',
      say: raw`Substitute the signed weight, keeping the negative sign in parentheses. The normal force is positive, so it points upward.`,
      work: [{ type: 'math', tex: raw`F_N=-(-735\ \mathrm{N})=735\ \mathrm{N}\ \text{upward}` }],
    },
    {
      id: 'e-side',
      kind: 'side',
      part: 'e',
      phase: 'explain',
      title: "Why don't the coefficients of friction change?",
      say: raw`The coefficients describe the surfaces, not how hard they press together. Adding 25 kg increases \(F_N\) and both friction forces by the same factor, so \(\mu_k\) stays 0.50 and \(\mu_s\) stays 0.60.`,
    },
    {
      id: 'e-kinetic-eq',
      kind: 'step',
      part: 'e',
      phase: 'equation',
      title: 'Choose the kinetic friction equation',
      say: raw`Use the unchanged kinetic coefficient and the new normal force.`,
      work: [{ type: 'math', tex: raw`F_k=\mu_kF_N` }],
    },
    {
      id: 'e-kinetic-solve',
      kind: 'sub',
      part: 'e',
      phase: 'solve',
      title: 'Calculate the new kinetic friction',
      say: raw`Substitute the kinetic coefficient and the new normal force. Round once at the end.`,
      work: [
        { type: 'math', tex: raw`F_k=(0.50)(735\ \mathrm{N})=367.5\ \mathrm{N}` },
        { type: 'math', tex: raw`F_k\approx\boxed{368\ \mathrm{N}}` },
      ],
    },
    {
      id: 'e-static-eq',
      kind: 'step',
      part: 'e',
      phase: 'equation',
      title: 'Choose the maximum static friction equation',
      say: raw`Use the unchanged static coefficient and the same new normal force.`,
      work: [{ type: 'math', tex: raw`F_{s,\max}=\mu_sF_N` }],
    },
    {
      id: 'e-static-solve',
      kind: 'sub',
      part: 'e',
      phase: 'check',
      title: 'Calculate and check the new maximum static friction',
      say: raw`Substitute the static coefficient and the new normal force. Check: the normal force grew by a factor of 1.5, so both friction forces grew by the same factor; maximum static friction is still greater than kinetic friction.`,
      work: [
        { type: 'math', tex: raw`F_{s,\max}=(0.60)(735\ \mathrm{N})=441\ \mathrm{N}` },
        { type: 'math', tex: raw`F_{s,\max}=\boxed{441\ \mathrm{N}}` },
      ],
    },
  ],
};
