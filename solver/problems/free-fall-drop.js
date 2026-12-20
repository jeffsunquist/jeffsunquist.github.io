// Free-Fall Drop — adapted from the approved old KIN unit-test FRQ
// KIN-39_47_free_fall_ground_velocity (new source id
// KIN-R01_q3_free_fall_drop). Downward is negative; uses the velocity-squared
// equation for a dropped object.

const raw = String.raw;

export default {
  id: 'free-fall-drop',
  title: 'Free-Fall Drop',
  topic: 'Free Fall & Kinematics Equations',
  points: 5,
  summary:
    'An object is released from rest 40 m above the ground. Use the velocity-squared equation to find its velocity at the ground and the height needed to hit the ground at 40 m/s.',
  source: {
    code: 'KIN-R01',
    ref: 'KIN-R01_q3_free_fall_drop',
    label: 'KIN-R01 · Q3',
  },

  thumb: raw`<svg viewBox="0 0 112 112" aria-hidden="true" focusable="false">
    <circle cx="56" cy="24" r="10" fill="#fde68a" stroke="#1f2937" stroke-width="2.6"/>
    <path d="M56 39v43" fill="none" stroke="#0f766e" stroke-width="2.8" stroke-linecap="round" stroke-dasharray="3 6"/>
    <path d="M20 88h72" fill="none" stroke="#1f2937" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M28 88l-6 8M46 88l-6 8M64 88l-6 8M82 88l-6 8M100 88l-6 8" fill="none" stroke="#1f2937" stroke-width="1.8" stroke-linecap="round" opacity=".45"/>
  </svg>`,

  annotations: {
    rest: { raw: raw`\text{released from rest}`, label: raw`v_0=0`, plain: 'released from rest' },
    height: { raw: raw`40\ \mathrm{m}`, label: raw`\Delta x` },
    g: { raw: raw`g=9.8\ \frac{\mathrm{m}}{\mathrm{s^2}}`, label: raw`g` },
    vgoal: { raw: raw`40\ \frac{\mathrm{m}}{\mathrm{s}}`, label: raw`v` },
  },

  stem: raw`An object is [[rest]] at a height of [[height]] above the ground and falls straight down in free fall. Ignore air resistance. Use [[g]] and take downward as negative.`,

  parts: [
    {
      id: 'a',
      label: 'a',
      points: 3,
      prompt: raw`Use \(v^2=v_0^2+2a\Delta x\) to calculate the object's velocity just before it hits the ground. Give its direction.`,
    },
    {
      id: 'b',
      label: 'b',
      points: 2,
      prompt: raw`Calculate the height from which the object should be dropped to hit the ground at [[vgoal]].`,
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
      say: raw`Let's read the problem first. Then we'll mark what is given before solving.`,
    },
    {
      id: 'annotate',
      kind: 'annotate',
      part: null,
      phase: 'annotate',
      title: 'Annotate the givens',
      say: raw`Mark the givens: released from rest means \(v_0=0\); the 40 m fall is the downward displacement \(\Delta x\); and \(g\) is the free-fall acceleration. Part (b) gives the target velocity \(v\) at the ground. Downward is negative.`,
      mark: ['rest', 'height', 'g', 'vgoal'],
    },

    // ------------------------------------------------------------ Part (a)
    {
      id: 'a-eq',
      kind: 'step',
      part: 'a',
      phase: 'equation',
      title: 'Choose the velocity-squared equation',
      say: raw`This is constant-acceleration motion with no time given, so use the velocity-squared equation. Take downward as negative: \(v_0=0\), \(a=-9.8\ \dfrac{\mathrm{m}}{\mathrm{s^2}}\), and \(\Delta x=-40\ \mathrm{m}\).`,
      work: [{ type: 'math', tex: raw`v^2=v_0^2+2a\Delta x` }],
    },
    {
      id: 'a-rearrange',
      kind: 'sub',
      part: 'a',
      phase: 'equation',
      title: 'Solve for final velocity',
      say: raw`Isolate \(v\) before substituting values. The object moves downward, so choose the negative square root.`,
      work: [{ type: 'math', tex: raw`v=-\sqrt{v_0^2+2a\Delta x}` }],
    },
    {
      id: 'a-solve',
      kind: 'sub',
      part: 'a',
      phase: 'solve',
      title: 'Substitute values and solve for velocity',
      say: raw`Substitute \(v_0=0\), \(a=-9.8\ \dfrac{\mathrm{m}}{\mathrm{s^2}}\), and \(\Delta x=-40\ \mathrm{m}\). The product under the radical is positive, and the velocity must be negative because the object moves downward. The speed is \(28\ \dfrac{\mathrm{m}}{\mathrm{s}}\), so the velocity is \(28\ \dfrac{\mathrm{m}}{\mathrm{s}}\) downward.`,
      work: [
        {
          type: 'math',
          tex: raw`v^2=0+2\left(-9.8\ \frac{\mathrm{m}}{\mathrm{s^2}}\right)(-40\ \mathrm{m})=784\ \frac{\mathrm{m^2}}{\mathrm{s^2}}`,
        },
        {
          type: 'math',
          tex: raw`v=-\sqrt{784\ \frac{\mathrm{m^2}}{\mathrm{s^2}}}=-28\ \frac{\mathrm{m}}{\mathrm{s}}`,
        },
        { type: 'math', tex: raw`v=\boxed{28\ \frac{\mathrm{m}}{\mathrm{s}}\ \text{downward}}` },
      ],
    },

    // ------------------------------------------------------------ Part (b)
    {
      id: 'b-eq',
      kind: 'step',
      part: 'b',
      phase: 'equation',
      title: 'Use the velocity-squared equation for a new height',
      say: raw`The object is still released from rest, and the target velocity is \(v=-40\ \dfrac{\mathrm{m}}{\mathrm{s}}\), or \(40\ \dfrac{\mathrm{m}}{\mathrm{s}}\) downward. Start from the velocity-squared equation.`,
      work: [{ type: 'math', tex: raw`v^2=v_0^2+2a\Delta x` }],
    },
    {
      id: 'b-rearrange',
      kind: 'sub',
      part: 'b',
      phase: 'equation',
      title: 'Rearrange for height',
      say: raw`Rearrange for \(\Delta x\) before substituting values. Subtract \(v_0^2\) from both sides, then divide by \(2a\).`,
      work: [{ type: 'math', tex: raw`\Delta x=\frac{v^2-v_0^2}{2a}` }],
    },
    {
      id: 'b-solve',
      kind: 'sub',
      part: 'b',
      phase: 'check',
      title: 'Substitute and solve for the required height',
      say: raw`Substitute \(v=-40\ \dfrac{\mathrm{m}}{\mathrm{s}}\), \(v_0=0\), and \(a=-9.8\ \dfrac{\mathrm{m}}{\mathrm{s^2}}\). The negative result means the displacement is downward; the required height is about \(81.6\ \mathrm{m}\).`,
      work: [
        {
          type: 'math',
          tex: raw`\Delta x=\frac{\left(-40\ \frac{\mathrm{m}}{\mathrm{s}}\right)^2-0}{2\left(-9.8\ \frac{\mathrm{m}}{\mathrm{s^2}}\right)}`,
        },
        {
          type: 'math',
          tex: raw`\Delta x=\frac{1600\ \frac{\mathrm{m^2}}{\mathrm{s^2}}}{-19.6\ \frac{\mathrm{m}}{\mathrm{s^2}}}\approx-81.6\ \mathrm{m}`,
        },
        { type: 'math', tex: raw`\text{height}=\boxed{81.6\ \mathrm{m}}` },
      ],
    },
  ],
};
