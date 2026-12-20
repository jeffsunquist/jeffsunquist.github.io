// Three Intervals Cyclist Trip — adapted from the approved old KIN unit-test
// FRQ KIN-05_06_11_15_26_29_three_intervals_car_retake (new source id
// KIN-R01_q1_three_leg_cyclist). Scalar distance/speed vs. vector
// displacement/velocity with signed east/west legs.

const raw = String.raw;

export default {
  id: 'three-leg-cyclist',
  title: 'Three Intervals Cyclist Trip',
  topic: 'Distance, Displacement, Speed & Velocity',
  points: 10,
  summary:
    'A cyclist rides 120 m east, then 75 m west, then 45 m east. Find total distance, average speed, displacement, average velocity, and explain how scalars and vectors add differently.',
  source: {
    code: 'KIN-R01',
    ref: 'KIN-R01_q1_three_leg_cyclist',
    label: 'KIN-R01 · Q1',
  },

  thumb: raw`<svg viewBox="0 0 112 112" aria-hidden="true" focusable="false">
    <circle cx="31" cy="68" r="17" fill="none" stroke="#1f2937" stroke-width="2.8"/>
    <circle cx="83" cy="68" r="17" fill="none" stroke="#1f2937" stroke-width="2.8"/>
    <path d="M31 68l18-25h20l14 25M49 43l13 25H31M69 43l-7 25M63 43l5-12M61 31h15" fill="none" stroke="#0f766e" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M14 96h84" fill="none" stroke="#1f2937" stroke-width="2.2" stroke-linecap="round" opacity=".2"/>
  </svg>`,

  annotations: {
    d1: { raw: raw`120\ \mathrm{m}`, label: raw`d_1` },
    t1: { raw: raw`15\ \mathrm{s}`, label: raw`t_1` },
    d2: { raw: raw`75\ \mathrm{m}`, label: raw`d_2` },
    t2: { raw: raw`25\ \mathrm{s}`, label: raw`t_2` },
    d3: { raw: raw`45\ \mathrm{m}`, label: raw`d_3` },
    t3: { raw: raw`20\ \mathrm{s}`, label: raw`t_3` },
  },

  stem: raw`A cyclist rides along a straight path. The cyclist first rides [[d1]] east in [[t1]]. The cyclist then rides [[d2]] west in [[t2]]. Finally, the cyclist rides [[d3]] east in [[t3]]. Take east as positive.`,

  parts: [
    {
      id: 'a',
      label: 'a',
      points: 2,
      prompt: raw`Find the cyclist's total distance traveled.`,
    },
    {
      id: 'b',
      label: 'b',
      points: 2,
      prompt: raw`Find the cyclist's average speed for the whole trip.`,
    },
    {
      id: 'c',
      label: 'c',
      points: 2,
      prompt: raw`Find the cyclist's total displacement. Give the magnitude and direction.`,
    },
    {
      id: 'd',
      label: 'd',
      points: 2,
      prompt: raw`Find the cyclist's average velocity for the whole trip. Give the magnitude and direction.`,
    },
    {
      id: 'e',
      label: 'e',
      points: 2,
      prompt: raw`Explain the difference between adding scalars and adding vectors. Use the cyclist's trip as an example.`,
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
      say: raw`Let's read the problem first. Then we'll mark the three distances and three time intervals before solving.`,
    },
    {
      id: 'annotate',
      kind: 'annotate',
      part: null,
      phase: 'annotate',
      title: 'Annotate the givens',
      say: raw`Mark the givens: the three distances \(d_1,d_2,d_3\) and the three time intervals \(t_1,t_2,t_3\). East is positive and west is negative.`,
      mark: ['d1', 't1', 'd2', 't2', 'd3', 't3'],
    },

    // ------------------------------------------------------------ Part (a)
    {
      id: 'a-eq',
      kind: 'step',
      part: 'a',
      phase: 'equation',
      title: 'Choose the distance equation',
      say: raw`Total distance is a scalar, so add all three:`,
      work: [{ type: 'math', tex: raw`d=d_1+d_2+d_3` }],
    },
    {
      id: 'a-solve',
      kind: 'sub',
      part: 'a',
      phase: 'solve',
      title: 'Add the distances',
      say: raw`Substitute \(120\ \mathrm{m}\), \(75\ \mathrm{m}\), and \(45\ \mathrm{m}\). Distance has no direction and is never negative.`,
      work: [
        { type: 'math', tex: raw`d=120\ \mathrm{m}+75\ \mathrm{m}+45\ \mathrm{m}` },
        { type: 'math', tex: raw`d=\boxed{240\ \mathrm{m}}` },
      ],
    },

    // ------------------------------------------------------------ Part (b)
    {
      id: 'b-time',
      kind: 'step',
      part: 'b',
      phase: 'equation',
      title: 'Add the time intervals',
      say: raw`Average speed uses the total time for the whole trip:`,
      work: [{ type: 'math', tex: raw`t=t_1+t_2+t_3` }],
    },
    {
      id: 'b-time-solve',
      kind: 'sub',
      part: 'b',
      phase: 'solve',
      title: 'Substitute the times',
      say: raw`Substitute \(15\ \mathrm{s}\), \(25\ \mathrm{s}\), and \(20\ \mathrm{s}\): the total time is \(60\ \mathrm{s}\).`,
      work: [{ type: 'math', tex: raw`t=15\ \mathrm{s}+25\ \mathrm{s}+20\ \mathrm{s}=60\ \mathrm{s}` }],
    },
    {
      id: 'b-eq',
      kind: 'step',
      part: 'b',
      phase: 'equation',
      title: 'Choose the average speed equation',
      say: raw`Average speed is total distance divided by total time.`,
      work: [{ type: 'math', tex: raw`s=\frac{d}{t}` }],
    },
    {
      id: 'b-solve',
      kind: 'sub',
      part: 'b',
      phase: 'solve',
      title: 'Substitute distance and time for average speed',
      say: raw`Substitute the total distance and the total time. Speed is a scalar, so report only its magnitude; no direction is needed.`,
      work: [
        { type: 'math', tex: raw`s=\frac{240\ \mathrm{m}}{60\ \mathrm{s}}` },
        { type: 'math', tex: raw`s=\boxed{4.0\ \frac{\mathrm{m}}{\mathrm{s}}}` },
      ],
    },

    // ------------------------------------------------------------ Part (c)
    {
      id: 'c-eq',
      kind: 'step',
      part: 'c',
      phase: 'equation',
      title: 'Add the displacements as signed vectors',
      say: raw`East is positive and west is negative. Add all three displacements:`,
      work: [{ type: 'math', tex: raw`\Delta x=\Delta x_1+\Delta x_2+\Delta x_3` }],
    },
    {
      id: 'c-solve',
      kind: 'sub',
      part: 'c',
      phase: 'solve',
      title: 'Substitute and solve for displacement',
      say: raw`Write each displacement with its sign before adding. The positive result means the displacement points east.`,
      work: [
        { type: 'math', tex: raw`\Delta x=(120\ \mathrm{m})+(-75\ \mathrm{m})+(45\ \mathrm{m})=90\ \mathrm{m}` },
        { type: 'math', tex: raw`\Delta x=\boxed{90\ \mathrm{m}\ \text{east}}` },
      ],
    },
    {
      id: 'c-side',
      kind: 'side',
      part: 'c',
      phase: 'explain',
      title: 'Why can distance be larger than displacement?',
      say: raw`Distance is always positive, so total distance may be equal to or larger than total displacement.`,
    },

    // ------------------------------------------------------------ Part (d)
    {
      id: 'd-eq',
      kind: 'step',
      part: 'd',
      phase: 'equation',
      title: 'Choose the average velocity equation',
      say: raw`Average velocity is displacement divided by total time. Use the displacement from part (c) and the total time from part (b).`,
      work: [{ type: 'math', tex: raw`\bar v=\frac{\Delta x}{t}` }],
    },
    {
      id: 'd-solve',
      kind: 'sub',
      part: 'd',
      phase: 'solve',
      title: 'Substitute and solve for average velocity',
      say: raw`Substitute the displacement from part (c) and the total time from part (b). The positive result points east.`,
      work: [
        { type: 'math', tex: raw`\bar v=\frac{90\ \mathrm{m}}{60\ \mathrm{s}}` },
        { type: 'math', tex: raw`\bar v=\boxed{1.5\ \frac{\mathrm{m}}{\mathrm{s}}\ \text{east}}` },
      ],
    },

    // ------------------------------------------------------------ Part (e)
    {
      id: 'e-explain',
      kind: 'step',
      part: 'e',
      phase: 'explain',
      title: 'Explain adding scalars vs. vectors',
      say: raw`Distances are scalars, so they add by magnitude alone. Displacements are vectors, so they have both magnitude and direction: westward motion is negative, and opposite displacements partially cancel. That is why distance and displacement differ.`,
      work: [
        {
          type: 'text',
          html: raw`Scalars add by magnitude only: \(120\ \mathrm{m}+75\ \mathrm{m}+45\ \mathrm{m}=240\ \mathrm{m}\).`,
        },
        {
          type: 'text',
          html: raw`Vectors add signed displacements: \(120\ \mathrm{m}+(-75\ \mathrm{m})+45\ \mathrm{m}=90\ \mathrm{m}\) east.`,
        },
      ],
    },
  ],
};
