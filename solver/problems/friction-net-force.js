// Friction from Net Force — adapted from FOR-25_friction_from_net_force_g6.
// The scenario and question are shown once in the problem statement; the part
// prompts appear only as section headings in the work area.

const raw = String.raw;

export default {
  id: 'friction-net-force',
  title: 'Friction from Net Force',
  topic: 'Net Force & Friction',
  points: 5,
  // The source FRQ awards 1 point for annotating, but annotating is a routine
  // pre-solving step here, not a displayed question part of its own.
  annotationPoints: 1,
  summary:
    'A box is pushed right with 55 N, yet its net force is only 20 N. Mark the givens, build the free-body diagram arrow by arrow, figure out which way friction points, and solve for its magnitude.',
  source: {
    code: 'FOR-25',
    ref: 'FOR-25_friction_from_net_force_g6',
    label: 'FOR-25',
  },

  thumb: raw`<svg viewBox="0 0 112 112" aria-hidden="true" focusable="false">
    <path d="M14 78h84" fill="none" stroke="#1f2937" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M20 78l-6 7M36 78l-6 7M52 78l-6 7M68 78l-6 7M84 78l-6 7" fill="none" stroke="#1f2937" stroke-width="1.8" stroke-linecap="round" opacity=".45"/>
    <path d="M14 52h13M10 63h17M16 72h11" fill="none" stroke="#0d9488" stroke-width="3.2" stroke-linecap="round" opacity=".85"/>
    <rect x="44" y="40" width="38" height="38" rx="3" fill="#fde68a" stroke="#1f2937" stroke-width="2.6"/>
    <path d="M44 53h38" fill="none" stroke="#1f2937" stroke-width="1.8" opacity=".3"/>
  </svg>`,

  annotations: {
    push: { raw: raw`55\ \mathrm{N}`, label: raw`F_{push}` },
    net: { raw: raw`20\ \mathrm{N}`, label: raw`F_{net}` },
    goal: { raw: raw`\text{friction force}`, label: raw`F_f`, plain: 'friction force' },
  },

  stem: raw`A box slides to the right along a level floor while it is pushed to the right with a force of [[push]]. The net force on the box is [[net]] to the right.`,

  // Only actual solving tasks are question parts. Annotating happens first
  // (annotate beats below use part: null) and never appears as a work section.
  parts: [
    {
      id: 'a',
      label: 'a',
      points: 1,
      prompt: raw`Draw a free-body diagram of the box.`,
    },
    {
      id: 'b',
      label: 'b',
      points: 3,
      prompt: raw`Find the [[goal]] on the box. Give its magnitude and direction.`,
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
      say: raw`Let's read the problem first. Then we'll mark what is known and what we need to find.`,
    },
    {
      id: 'annotate-knowns',
      kind: 'annotate',
      part: null,
      phase: 'annotate',
      title: 'Mark the knowns',
      say: raw`Mark what the problem gives: the push is \(55\ \mathrm{N}\) to the right and the net force is \(20\ \mathrm{N}\) to the right.`,
      mark: ['push', 'net'],
    },
    {
      id: 'annotate-goal',
      kind: 'annotate',
      part: null,
      phase: 'annotate',
      title: 'Mark the unknown',
      say: raw`The unknown is the friction force \(F_f\). The problem doesn't tell us its direction, so we'll figure that out when we build the free-body diagram.`,
      mark: ['goal'],
    },

    // ------------------------------------------------------------ Part (a)
    {
      id: 'fbd-object',
      kind: 'step',
      part: 'a',
      phase: 'diagram',
      title: 'Start with a square for the box',
      say: raw`Start the free-body diagram with a square for the box. Every force arrow will attach to the box itself.`,
      work: [{ type: 'fbd', id: 'box-fbd', object: true }],
    },
    {
      id: 'fbd-push',
      kind: 'sub',
      part: 'a',
      phase: 'diagram',
      title: 'Draw the push to the right',
      say: raw`The push is \(55\ \mathrm{N}\) to the right. Attach \(F_{push}\) to the right side of the box, pointing right.`,
      work: [{ type: 'fbd', id: 'box-fbd', add: [{ dir: 'right', label: 'F_push' }] }],
    },
    {
      id: 'fbd-direction',
      kind: 'side',
      part: 'a',
      phase: 'diagram',
      title: 'Which way does friction point?',
      say: raw`We aren't told, so let's figure it out. The push is \(55\ \mathrm{N}\) to the right, but the net force is only \(20\ \mathrm{N}\) to the right. Something must act left to make the net force smaller than the push: friction points left, opposing the sliding.`,
    },
    {
      id: 'fbd-friction',
      kind: 'sub',
      part: 'a',
      phase: 'diagram',
      title: 'Draw friction to the left',
      say: raw`Attach \(F_f\) to the left side of the box, pointing left, and make it shorter than the push: the net force is only \(20\ \mathrm{N}\) to the right, so friction is weaker than the \(55\ \mathrm{N}\) push.`,
      work: [{ type: 'fbd', id: 'box-fbd', add: [{ dir: 'left', label: 'F_f', length: 0.68 }] }],
    },
    {
      id: 'fbd-vertical',
      kind: 'sub',
      part: 'a',
      phase: 'diagram',
      title: 'Add the normal force and weight',
      say: raw`The box stays on the level floor, so the vertical forces balance. Attach the normal force \(F_N\) to the top of the box pointing up, and the weight \(F_g\) to the bottom pointing down.`,
      work: [
        {
          type: 'fbd',
          id: 'box-fbd',
          add: [
            { dir: 'up', label: 'F_N' },
            { dir: 'down', label: 'F_g' },
          ],
        },
      ],
    },

    // ------------------------------------------------------------ Part (b)
    {
      id: 'eq-sum',
      kind: 'step',
      part: 'b',
      phase: 'equation',
      title: 'Choose the indirect path: vector sum',
      say: raw`We want the friction force. No mass or acceleration is given, so the direct path \(F_{net}=ma\) is unavailable — and the net force is already given anyway. Take the indirect path: add the individual forces on the free-body diagram. With right positive, \(F_{net}=F_{push}+F_f\); leftward forces will enter as negative values.`,
      work: [{ type: 'math', tex: raw`F_{net}=F_{push}+F_f` }],
    },
    {
      id: 'eq-rearrange',
      kind: 'sub',
      part: 'b',
      phase: 'equation',
      title: 'Rearrange for friction',
      say: raw`Rearrange the equation to isolate the friction force before substituting any numbers: subtract \(F_{push}\) from both sides.`,
      work: [{ type: 'math', tex: raw`F_f=F_{net}-F_{push}` }],
    },
    {
      id: 'eq-sub',
      kind: 'sub',
      part: 'b',
      phase: 'solve',
      title: 'Substitute values',
      say: raw`Substitute \(F_{net}=20\ \mathrm{N}\) and \(F_{push}=55\ \mathrm{N}\), using parentheses: \(F_f=(20\ \mathrm{N})-(55\ \mathrm{N})=-35\ \mathrm{N}\).`,
      work: [{ type: 'math', tex: raw`F_f=(20\ \mathrm{N})-(55\ \mathrm{N})=-35\ \mathrm{N}` }],
    },
    {
      id: 'eq-interpret',
      kind: 'sub',
      part: 'b',
      phase: 'solve',
      title: 'Interpret the sign',
      say: raw`The minus sign means friction points opposite our positive direction: left. So the magnitude is \(35\ \mathrm{N}\) to the left.`,
      work: [
        {
          type: 'math',
          tex: raw`F_f=\boxed{35\ \mathrm{N}\ \text{to the left}}`,
        },
      ],
    },
    {
      id: 'eq-check',
      kind: 'sub',
      part: 'b',
      phase: 'check',
      title: 'Check with the vector sum',
      say: raw`Add the individual forces with their signs: \(55\ \mathrm{N}+(-35\ \mathrm{N})=20\ \mathrm{N}\) to the right, matching the given net force.`,
      work: [
        {
          type: 'math',
          tex: raw`\text{Check: }F_{push}+F_f=(55\ \mathrm{N})+(-35\ \mathrm{N})`,
        },
        {
          type: 'math',
          tex: raw`\qquad\quad=20\ \mathrm{N}\ \text{to the right}\ \checkmark`,
        },
      ],
    },
  ],
};
