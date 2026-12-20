// Position-Time Graph — modeled on the old KIN position-time graph FRQ
// (new source id KIN-R01_q5_position_time_graph). The graph is in the
// statement; slope gives velocity, and signed position change separates
// distance from displacement.

const raw = String.raw;

export default {
  id: 'position-time-graph',
  title: 'Position-Time Graph',
  topic: 'Position-Time Graphs',
  points: 5,
  summary:
    'An object moves along a straight track according to a position-time graph. Identify rest and turnaround times, compare speeds from slopes, and find total distance and displacement.',
  source: {
    code: 'KIN-R01',
    ref: 'KIN-R01_q5_position_time_graph',
    label: 'KIN-R01 · Q5',
  },

  thumb: raw`<svg viewBox="0 0 112 112" aria-hidden="true" focusable="false">
    <path d="M20 18v72h76" fill="none" stroke="#1f2937" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M20 76h12l18-24 30 8" fill="none" stroke="#0d9488" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="32" cy="76" r="3" fill="#0d9488"/>
    <circle cx="50" cy="52" r="3" fill="#0d9488"/>
    <circle cx="80" cy="60" r="3" fill="#0d9488"/>
  </svg>`,

  annotations: {
    atrest: { raw: raw`\text{at rest}`, label: raw`v=0`, plain: 'at rest' },
    distance: { raw: raw`\text{distance}`, label: raw`d`, plain: 'distance' },
    displacement: { raw: raw`\text{displacement}`, label: raw`\Delta x`, plain: 'displacement' },
  },

  stem: raw`The position-time graph below shows an object moving along a straight track. Use east as the positive direction.`,

  figure: {
    alt: 'Position-time graph. The object stays at 2 m from 0 to 2 s, moves from 2 m to 6 m from 2 to 6 s, then moves from 6 m to 0 m from 6 to 9 s.',
    svg: raw`<svg viewBox="0 0 440 250" aria-hidden="true" focusable="false">
      <g stroke="#e5e7eb" stroke-width="1.2">
        <line x1="102" y1="28" x2="102" y2="196"/><line x1="140" y1="28" x2="140" y2="196"/><line x1="178" y1="28" x2="178" y2="196"/><line x1="216" y1="28" x2="216" y2="196"/><line x1="254" y1="28" x2="254" y2="196"/><line x1="292" y1="28" x2="292" y2="196"/><line x1="330" y1="28" x2="330" y2="196"/><line x1="368" y1="28" x2="368" y2="196"/><line x1="406" y1="28" x2="406" y2="196"/>
        <line x1="64" y1="52" x2="418" y2="52"/><line x1="64" y1="100" x2="418" y2="100"/><line x1="64" y1="148" x2="418" y2="148"/>
      </g>
      <path d="M64 196V24M64 196h356" fill="none" stroke="#1f2937" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M64 148h76l152-96 114 144" fill="none" stroke="#0d9488" stroke-width="3.8" stroke-linecap="round" stroke-linejoin="round"/>
      <circle cx="64" cy="148" r="4.2" fill="#0d9488" stroke="#ffffff" stroke-width="2"/>
      <circle cx="140" cy="148" r="4.2" fill="#0d9488" stroke="#ffffff" stroke-width="2"/>
      <circle cx="292" cy="52" r="4.2" fill="#0d9488" stroke="#ffffff" stroke-width="2"/>
      <circle cx="406" cy="196" r="4.2" fill="#0d9488" stroke="#ffffff" stroke-width="2"/>
      <g fill="#4b5563" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13" text-anchor="middle">
        <text x="64" y="216">0</text><text x="102" y="216">1</text><text x="140" y="216">2</text><text x="178" y="216">3</text><text x="216" y="216">4</text><text x="254" y="216">5</text><text x="292" y="216">6</text><text x="330" y="216">7</text><text x="368" y="216">8</text><text x="406" y="216">9</text>
      </g>
      <g fill="#4b5563" font-family="ui-sans-serif, system-ui, sans-serif" font-size="13" text-anchor="end">
        <text x="55" y="200">0</text><text x="55" y="152">2</text><text x="55" y="104">4</text><text x="55" y="56">6</text>
      </g>
      <text x="64" y="16" fill="#1f2937" font-family="ui-sans-serif, system-ui, sans-serif" font-size="14">Position (m)</text>
      <text x="240" y="240" fill="#1f2937" font-family="ui-sans-serif, system-ui, sans-serif" font-size="14" text-anchor="middle">Time (s)</text>
    </svg>`,
  },

  parts: [
    {
      id: 'a',
      label: 'a',
      points: 1,
      prompt: raw`During which time interval is the object [[atrest]]?`,
    },
    {
      id: 'b',
      label: 'b',
      points: 1,
      prompt: raw`During which time interval does the object have the greatest speed?`,
    },
    {
      id: 'c',
      label: 'c',
      points: 1,
      prompt: raw`At what time does the object turn around?`,
    },
    {
      id: 'd',
      label: 'd',
      points: 1,
      prompt: raw`Calculate the total [[distance]] traveled from \(t=0\ \mathrm{s}\) to \(t=9.0\ \mathrm{s}\).`,
    },
    {
      id: 'e',
      label: 'e',
      points: 1,
      prompt: raw`Calculate the total [[displacement]] from \(t=0\ \mathrm{s}\) to \(t=9.0\ \mathrm{s}\). Give its magnitude and direction.`,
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
      say: raw`Let's read the problem and look at the position-time graph. Then we'll mark the unknowns in the prompts.`,
    },
    {
      id: 'annotate',
      kind: 'annotate',
      part: null,
      phase: 'annotate',
      title: 'Annotate the unknowns',
      say: raw`Mark the unknowns in the prompts: at rest means \(v=0\), total distance is \(d\), and total displacement is \(\Delta x\). East is positive.`,
      mark: ['atrest', 'distance', 'displacement'],
    },

    // ------------------------------------------------------------ Part (a)
    {
      id: 'a-answer',
      kind: 'step',
      part: 'a',
      phase: 'explain',
      title: 'Find the at-rest interval',
      say: raw`On a position-time graph, velocity is the slope. The graph is horizontal from \(t=0\ \mathrm{s}\) to \(t=2.0\ \mathrm{s}\), so the slope is zero and the object is at rest.`,
      work: [
        {
          type: 'text',
          html: raw`At rest from \(0\ \mathrm{s}\) to \(2.0\ \mathrm{s}\) (zero slope).`,
        },
      ],
    },

    // ------------------------------------------------------------ Part (b)
    {
      id: 'b-answer',
      kind: 'step',
      part: 'b',
      phase: 'explain',
      title: 'Find the interval with greatest speed',
      say: raw`Speed is the steepness (magnitude of slope) of the position-time graph. Look for the steepest slope, positive or negative.`,
      work: [
        {
          type: 'text',
          html: raw`Greatest speed from \(6.0\ \mathrm{s}\) to \(9.0\ \mathrm{s}\) (steepest slope: \(2.0\ \dfrac{\mathrm{m}}{\mathrm{s}}\)).`,
        },
      ],
    },

    // ------------------------------------------------------------ Part (c)
    {
      id: 'c-answer',
      kind: 'step',
      part: 'c',
      phase: 'explain',
      title: 'Find when the object turns around',
      say: raw`The object turns around when the slope changes sign. At \(t=6.0\ \mathrm{s}\), the graph changes from a positive slope (east) to a negative slope (west).`,
      work: [
        {
          type: 'text',
          html: raw`The object turns around at \(t=6.0\ \mathrm{s}\).`,
        },
      ],
    },

    // ------------------------------------------------------------ Part (d)
    {
      id: 'd-answer',
      kind: 'step',
      part: 'd',
      phase: 'solve',
      title: 'Find total distance from the graph segments',
      say: raw`Distance adds the magnitude of every position change, regardless of direction. Split the graph at \(2.0\ \mathrm{s}\) and \(6.0\ \mathrm{s}\), take the magnitude of the position change in each segment, and add them.`,
      work: [
        { type: 'math', tex: raw`d_1=0\ \mathrm{m}` },
        { type: 'math', tex: raw`d_2=6.0\ \mathrm{m}-2.0\ \mathrm{m}=4.0\ \mathrm{m}` },
        { type: 'math', tex: raw`d_3=6.0\ \mathrm{m}-0\ \mathrm{m}=6.0\ \mathrm{m}` },
        { type: 'math', tex: raw`d=0\ \mathrm{m}+4.0\ \mathrm{m}+6.0\ \mathrm{m}=10\ \mathrm{m}` },
        { type: 'math', tex: raw`d=\boxed{10\ \mathrm{m}}` },
      ],
    },

    // ------------------------------------------------------------ Part (e)
    {
      id: 'e-eq',
      kind: 'step',
      part: 'e',
      phase: 'equation',
      title: 'Choose the displacement equation',
      say: raw`Displacement compares final position with initial position. From the graph, the final position at \(t=9.0\ \mathrm{s}\) is \(0\ \mathrm{m}\), and the initial position at \(t=0\ \mathrm{s}\) is \(2.0\ \mathrm{m}\).`,
      work: [{ type: 'math', tex: raw`\Delta x=x-x_0` }],
    },
    {
      id: 'e-solve',
      kind: 'sub',
      part: 'e',
      phase: 'solve',
      title: 'Substitute positions and interpret the sign',
      say: raw`Substitute the initial and final positions. With east positive, the minus sign means the displacement is \(2.0\ \mathrm{m}\) west.`,
      work: [
        { type: 'math', tex: raw`\Delta x=0\ \mathrm{m}-2.0\ \mathrm{m}=-2.0\ \mathrm{m}` },
        { type: 'math', tex: raw`\Delta x=\boxed{2.0\ \mathrm{m}\ \text{west}}` },
      ],
    },
    {
      id: 'e-side',
      kind: 'side',
      part: 'e',
      phase: 'explain',
      title: 'How can displacement be smaller than distance?',
      say: raw`Displacement compares only the final position with the start.`,
    },
  ],
};
