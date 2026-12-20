// Velocity-Time Graph — modeled on the old regular KIN velocity-time graph
// FRQ (new source id KIN-R01_q6_velocity_time_graph). Slope gives
// acceleration; area under the graph gives displacement.

const raw = String.raw;

export default {
  id: 'velocity-time-graph',
  title: 'Velocity-Time Graph',
  topic: 'Velocity-Time Graphs',
  points: 5,
  summary:
    'A cyclist moves along a straight path according to a velocity-time graph. Identify speeding up, slowing down, and constant velocity, find acceleration from slope, and find displacement from area.',
  source: {
    code: 'KIN-R01',
    ref: 'KIN-R01_q6_velocity_time_graph',
    label: 'KIN-R01 · Q6',
  },

  thumb: raw`<svg viewBox="0 0 112 112" aria-hidden="true" focusable="false">
    <path d="M20 18v72h76" fill="none" stroke="#1f2937" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M24 86l18-30h26l16 30h14" fill="none" stroke="#0d9488" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="24" cy="86" r="3" fill="#0d9488"/>
    <circle cx="42" cy="56" r="3" fill="#0d9488"/>
    <circle cx="68" cy="56" r="3" fill="#0d9488"/>
    <circle cx="84" cy="86" r="3" fill="#0d9488"/>
  </svg>`,

  annotations: {
    constant: { raw: raw`\text{constant velocity}`, label: raw`a=0`, plain: 'constant velocity' },
    acceleration: { raw: raw`\text{acceleration}`, label: raw`a`, plain: 'acceleration' },
    displacement: { raw: raw`\text{displacement}`, label: raw`\Delta x`, plain: 'displacement' },
  },

  stem: raw`The velocity-time graph below shows the motion of a cyclist along a straight path. Use east as the positive direction.`,

  figure: {
    alt: 'Velocity-time graph. From 0 to 2 s velocity rises from 0 to 4 m/s; from 2 to 5 s it stays at 4 m/s; from 5 to 7 s it falls to 0; from 7 to 9 s it stays at 0.',
    svg: raw`<svg viewBox="0 0 440 250" aria-hidden="true" focusable="false">
      <g stroke="#e5e7eb" stroke-width="1.2">
        <line x1="102" y1="52" x2="102" y2="196"/><line x1="140" y1="52" x2="140" y2="196"/><line x1="178" y1="52" x2="178" y2="196"/><line x1="216" y1="52" x2="216" y2="196"/><line x1="254" y1="52" x2="254" y2="196"/><line x1="292" y1="52" x2="292" y2="196"/><line x1="330" y1="52" x2="330" y2="196"/><line x1="368" y1="52" x2="368" y2="196"/><line x1="406" y1="52" x2="406" y2="196"/>
        <line x1="64" y1="52" x2="418" y2="52"/><line x1="64" y1="88" x2="418" y2="88"/><line x1="64" y1="124" x2="418" y2="124"/><line x1="64" y1="160" x2="418" y2="160"/>
      </g>
      <path d="M64 196V24M64 196h356" fill="none" stroke="#1f2937" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M64 196L140 52h114l76 144h76" fill="none" stroke="#0d9488" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="64" cy="196" r="4.2" fill="#0d9488" stroke="#ffffff" stroke-width="2"/>
      <circle cx="140" cy="52" r="4.2" fill="#0d9488" stroke="#ffffff" stroke-width="2"/>
      <circle cx="254" cy="52" r="4.2" fill="#0d9488" stroke="#ffffff" stroke-width="2"/>
      <circle cx="330" cy="196" r="4.2" fill="#0d9488" stroke="#ffffff" stroke-width="2"/>
      <circle cx="406" cy="196" r="4.2" fill="#0d9488" stroke="#ffffff" stroke-width="2"/>
      <g fill="#4b5563" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13" text-anchor="middle">
        <text x="64" y="216">0</text><text x="102" y="216">1</text><text x="140" y="216">2</text><text x="178" y="216">3</text><text x="216" y="216">4</text><text x="254" y="216">5</text><text x="292" y="216">6</text><text x="330" y="216">7</text><text x="368" y="216">8</text><text x="406" y="216">9</text>
      </g>
      <g fill="#4b5563" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13" text-anchor="end">
        <text x="55" y="200">0</text><text x="55" y="164">1</text><text x="55" y="128">2</text><text x="55" y="92">3</text><text x="55" y="56">4</text>
      </g>
      <text x="64" y="20" fill="#1f2937" font-family="ui-sans-serif, system-ui, sans-serif" font-size="14">Velocity</text>
      <text x="130" y="14" fill="#1f2937" font-family="ui-sans-serif, system-ui, sans-serif" font-size="11" text-anchor="middle">m</text>
      <line x1="123" y1="17" x2="137" y2="17" stroke="#1f2937" stroke-width="1.3"/>
      <text x="130" y="29" fill="#1f2937" font-family="ui-sans-serif, system-ui, sans-serif" font-size="11" text-anchor="middle">s</text>
      <text x="240" y="240" fill="#1f2937" font-family="ui-sans-serif, system-ui, sans-serif" font-size="14" text-anchor="middle">Time (s)</text>
    </svg>`,
  },

  parts: [
    {
      id: 'a',
      label: 'a',
      points: 1,
      prompt: raw`During which time interval is the cyclist speeding up?`,
    },
    {
      id: 'b',
      label: 'b',
      points: 1,
      prompt: raw`During which time interval is the cyclist slowing down?`,
    },
    {
      id: 'c',
      label: 'c',
      points: 1,
      prompt: raw`During which time interval does the cyclist move at [[constant]]?`,
    },
    {
      id: 'd',
      label: 'd',
      points: 1,
      prompt: raw`Calculate the [[acceleration]] for the interval \(0\ \mathrm{s}\) to \(2.0\ \mathrm{s}\). Include direction.`,
    },
    {
      id: 'e',
      label: 'e',
      points: 1,
      prompt: raw`Calculate the cyclist's [[displacement]] from \(0\ \mathrm{s}\) to \(9.0\ \mathrm{s}\) by finding the area under the graph. Give its direction.`,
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
      say: raw`Let's read the problem and look at the velocity-time graph. Then we'll mark the unknowns in the prompts.`,
    },
    {
      id: 'annotate',
      kind: 'annotate',
      part: null,
      phase: 'annotate',
      title: 'Annotate the unknowns',
      say: raw`Mark the unknowns in the prompts: constant velocity means \(a=0\), acceleration is \(a\), and displacement is \(\Delta x\). East is positive.`,
      mark: ['constant', 'acceleration', 'displacement'],
    },

    // ------------------------------------------------------------ Part (a)
    {
      id: 'a-answer',
      kind: 'step',
      part: 'a',
      phase: 'explain',
      title: 'Find when the cyclist speeds up',
      say: raw`Speed is the magnitude of velocity. From \(t=0\ \mathrm{s}\) to \(t=2.0\ \mathrm{s}\), the velocity line moves away from \(v=0\), so speed increases from \(0\) to \(4.0\ \dfrac{\mathrm{m}}{\mathrm{s}}\); the cyclist speeds up.`,
      work: [
        {
          type: 'text',
          html: raw`The cyclist speeds up from \(0\ \mathrm{s}\) to \(2.0\ \mathrm{s}\).`,
        },
      ],
    },

    // ------------------------------------------------------------ Part (b)
    {
      id: 'b-answer',
      kind: 'step',
      part: 'b',
      phase: 'explain',
      title: 'Find when the cyclist slows down',
      say: raw`From \(t=5.0\ \mathrm{s}\) to \(t=7.0\ \mathrm{s}\), the velocity decreases from \(4.0\ \dfrac{\mathrm{m}}{\mathrm{s}}\) to \(0\), so the cyclist slows down.`,
      work: [
        {
          type: 'text',
          html: raw`The cyclist slows down from \(5.0\ \mathrm{s}\) to \(7.0\ \mathrm{s}\).`,
        },
      ],
    },

    // ------------------------------------------------------------ Part (c)
    {
      id: 'c-answer',
      kind: 'step',
      part: 'c',
      phase: 'explain',
      title: 'Find the constant-velocity interval',
      say: raw`Constant velocity means the graph is horizontal and acceleration is zero. From \(t=2.0\ \mathrm{s}\) to \(t=5.0\ \mathrm{s}\), the velocity stays at \(4.0\ \dfrac{\mathrm{m}}{\mathrm{s}}\).`,
      work: [
        {
          type: 'text',
          html: raw`Constant velocity from \(2.0\ \mathrm{s}\) to \(5.0\ \mathrm{s}\) (\(v=4.0\ \dfrac{\mathrm{m}}{\mathrm{s}}\), \(a=0\)).`,
        },
      ],
    },

    // ------------------------------------------------------------ Part (d)
    {
      id: 'd-eq',
      kind: 'step',
      part: 'd',
      phase: 'equation',
      title: 'Use the slope of the velocity-time graph',
      say: raw`Acceleration is the slope of a velocity-time graph. For \(0\ \mathrm{s}\) to \(2.0\ \mathrm{s}\), the velocity rises from \(0\) to \(4.0\ \dfrac{\mathrm{m}}{\mathrm{s}}\).`,
      work: [{ type: 'math', tex: raw`a=\frac{\Delta v}{t}=\frac{v-v_0}{t}` }],
    },
    {
      id: 'd-solve',
      kind: 'sub',
      part: 'd',
      phase: 'solve',
      title: 'Substitute and solve for acceleration',
      say: raw`Substitute the velocity change and the time interval. The positive value points east.`,
      work: [
        {
          type: 'math',
          tex: raw`a=\frac{4.0\ \frac{\mathrm{m}}{\mathrm{s}}-0}{2.0\ \mathrm{s}}=2.0\ \frac{\mathrm{m}}{\mathrm{s^2}}`,
        },
        { type: 'math', tex: raw`a=\boxed{2.0\ \frac{\mathrm{m}}{\mathrm{s^2}}\ \text{east}}` },
      ],
    },

    // ------------------------------------------------------------ Part (e)
    {
      id: 'e-eq',
      kind: 'step',
      part: 'e',
      phase: 'equation',
      title: 'Use the trapezoid area under the velocity-time graph',
      say: raw`The area under a velocity-time graph gives displacement. From \(0\ \mathrm{s}\) to \(7.0\ \mathrm{s}\), the graph forms a trapezoid; from \(7.0\ \mathrm{s}\) to \(9.0\ \mathrm{s}\) the velocity is zero, so that segment adds no area.`,
      work: [{ type: 'math', tex: raw`\Delta x=\frac{1}{2}(b_1+b_2)h` }],
    },
    {
      id: 'e-solve',
      kind: 'sub',
      part: 'e',
      phase: 'solve',
      title: 'Substitute the trapezoid dimensions and solve',
      say: raw`The parallel bases are \(7.0\ \mathrm{s}\) along the time axis and \(3.0\ \mathrm{s}\) across the top; the height is \(4.0\ \dfrac{\mathrm{m}}{\mathrm{s}}\). All the nonzero area is above the time axis, so the displacement is eastward.`,
      work: [
        {
          type: 'math',
          tex: raw`\Delta x=\frac{1}{2}(7.0\ \mathrm{s}+3.0\ \mathrm{s})\left(4.0\ \frac{\mathrm{m}}{\mathrm{s}}\right)`,
        },
        {
          type: 'math',
          tex: raw`\Delta x=\frac{1}{2}(10.0\ \mathrm{s})\left(4.0\ \frac{\mathrm{m}}{\mathrm{s}}\right)=20\ \mathrm{m}`,
        },
        { type: 'math', tex: raw`\Delta x=\boxed{20\ \mathrm{m}\ \text{east}}` },
      ],
    },
    {
      id: 'e-side',
      kind: 'side',
      part: 'e',
      phase: 'explain',
      title: 'Why does the area under a velocity-time graph give displacement?',
      say: raw`Area is velocity multiplied by time: \(\dfrac{\mathrm{m}}{\mathrm{s}}\times\mathrm{s}=\mathrm{m}\), a displacement. For constant velocity the area is a rectangle, \(\Delta x=vt\); for changing velocity, triangles and rectangles under the line still add up to displacement.`,
    },
  ],
};
