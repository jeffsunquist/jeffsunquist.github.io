// Pure state derivation for the Physics FRQ Problem Solver.
//
// A problem is an ordered list of beats. Everything visible at step N is
// derived from beats 0..N, so Next/Previous, the Steps drawer, and deep links
// always agree.

export const PHASES = {
  annotate: { label: 'Annotate' },
  diagram: { label: 'Diagram' },
  equation: { label: 'Equation' },
  solve: { label: 'Plug in & solve' },
  check: { label: 'Check' },
  explain: { label: 'Explain' },
};

/** Summary numbers used on library cards and the finish dialog. */
export function getProblemStats(problem) {
  const sideQuestions = problem.steps.filter((beat) => beat.kind === 'side').length;
  return {
    steps: problem.steps.length,
    sideQuestions,
  };
}

/**
 * Derive the full screen state for a problem at a zero-based step index.
 * Never mutates the problem.
 */
export function buildView(problem, index) {
  const total = problem.steps.length;
  const i = Math.max(0, Math.min(total - 1, Number.isFinite(index) ? Math.floor(index) : 0));
  const partsById = Object.fromEntries(problem.parts.map((part) => [part.id, part]));

  // -------------------------------------------------------------------------
  // Per-part beat numbering + outline groups (used by the bubble and drawer).
  // Group boundaries are contiguous runs of the same part (or "no part" for a
  // pre-part annotation beat).
  // -------------------------------------------------------------------------
  const numbering = new Array(total);
  const outline = [];
  let group = null;
  let stepCounter = 0;
  let subCounter = 0;
  let annotCounter = 0;

  for (let k = 0; k < total; k += 1) {
    const beat = problem.steps[k];
    const groupKey = beat.part || '__annotate__';

    if (!group || group.key !== groupKey) {
      const part = beat.part ? partsById[beat.part] : null;
      group = {
        key: groupKey,
        partId: beat.part || null,
        label: part ? part.label : null,
        prompt: part ? part.prompt : null,
        beats: [],
      };
      outline.push(group);
      stepCounter = 0;
      subCounter = 0;
      annotCounter = 0;
    }

    let token;
    if (beat.kind === 'step') {
      stepCounter += 1;
      subCounter = 0;
      token = String(stepCounter);
      numbering[k] = { top: stepCounter, num: token, label: `Step ${stepCounter}` };
    } else if (beat.kind === 'sub') {
      subCounter += 1;
      token = `${stepCounter}.${subCounter}`;
      numbering[k] = { top: stepCounter, num: token, label: `Sub-step ${token}` };
    } else if (beat.kind === 'side') {
      token = '?';
      numbering[k] = { label: 'Side question' };
    } else {
      annotCounter += 1;
      token = 'A';
      numbering[k] = { num: `A${annotCounter}`, label: 'Annotate' };
    }

    group.beats.push({
      stepIndex: k,
      kind: beat.kind,
      token,
      title: beat.title,
      active: k === i,
      past: k < i,
    });
  }

  const step = problem.steps[i];
  const part = step.part ? partsById[step.part] : null;
  const num = numbering[i];

  // -------------------------------------------------------------------------
  // Bubble label (left) + phase (right).
  // -------------------------------------------------------------------------
  let kicker;
  let phaseLabel;
  if (step.kind === 'annotate') {
    kicker = part ? `Part (${part.label}) · Problem statement` : 'Problem statement';
    phaseLabel = 'Annotate';
  } else if (step.kind === 'step') {
    kicker = `Part (${part.label}) · Step ${num.top}`;
    phaseLabel = PHASES[step.phase].label;
  } else if (step.kind === 'sub') {
    kicker = `Part (${part.label}) · Sub-step ${num.num}`;
    phaseLabel = PHASES[step.phase].label;
  } else {
    kicker = `Part (${part.label}) · Side question`;
    phaseLabel = 'Clarify';
  }

  // -------------------------------------------------------------------------
  // Statement annotations revealed so far.
  // -------------------------------------------------------------------------
  const marked = new Set();
  for (let k = 0; k <= i; k += 1) {
    for (const key of problem.steps[k].mark || []) marked.add(key);
  }

  // -------------------------------------------------------------------------
  // Work sections (parts) with student work only: FBD blocks and math lines.
  // A section appears as soon as an annotate beat or a work beat for that part
  // is reached. A bubble-only side-question beat never opens a new section.
  // -------------------------------------------------------------------------
  // All question-part headings are present from the first step (with empty
  // bodies until solving starts). This lets the pre-solving annotation step
  // underline an unknown quantity inside a question prompt, while annotating
  // itself still never creates a section or a question part.
  const sectionByPart = new Map();
  const sections = problem.parts.map((p) => {
    const section = {
      partId: p.id,
      label: p.label,
      prompt: p.prompt,
      points: p.points,
      blocks: [],
    };
    sectionByPart.set(p.id, section);
    return section;
  });
  const fbdByKey = new Map();
  let lastWorkAnchorKey = null;

  for (let k = 0; k <= i; k += 1) {
    const beat = problem.steps[k];
    const section = beat.part ? sectionByPart.get(beat.part) || null : null;

    (beat.work || []).forEach((item, itemIndex) => {
      if (item.type === 'fbd') {
        const key = `fbd:${item.id}`;
        let block = fbdByKey.get(key);
        if (!block) {
          block = {
            kind: 'fbd',
            key,
            fbdId: item.id,
            partId: beat.part,
            object: false,
            arrows: [],
            createdBeat: k,
            lastBeat: k,
          };
          fbdByKey.set(key, block);
          if (section) section.blocks.push(block);
        }
        if (item.object) block.object = true;
        for (const arrow of item.add || []) {
          const arrowKey = arrow.key || `${arrow.dir}:${arrow.slot ?? 0}`;
          const existing = block.arrows.find((a) => a.key === arrowKey);
          if (existing) Object.assign(existing, arrow, { key: arrowKey });
          else block.arrows.push({ ...arrow, key: arrowKey, slot: arrow.slot ?? 0 });
        }
        block.lastBeat = k;
        lastWorkAnchorKey = key;
        return;
      }

      if (item.type === 'math' || item.type === 'text') {
        const key = `${item.type}:${k}:${itemIndex}`;
        const block =
          item.type === 'math'
            ? { kind: 'math', key, tex: item.tex, partId: beat.part, createdBeat: k, lastBeat: k }
            : { kind: 'text', key, html: item.html, partId: beat.part, createdBeat: k, lastBeat: k };
        if (section) section.blocks.push(block);
        lastWorkAnchorKey = key;
      }
    });
  }

  const fbdMap = {};
  for (const [key, block] of fbdByKey.entries()) {
    fbdMap[block.fbdId] = block.arrows.map((a) => a.key);
    void key;
  }

  // The bubble sits at the problem statement while annotating, then joins the
  // workspace right after the newest work block (or stays on the block a side
  // question is clarifying when the beat adds no work).
  const bubbleContext = step.kind === 'annotate' ? 'statement' : 'work';
  const bubbleAnchorKey = bubbleContext === 'work' ? lastWorkAnchorKey : null;

  return {
    index: i,
    total,
    step,
    part,
    partId: step.part || null,
    phase: step.phase,
    phaseInfo: PHASES[step.phase],
    isSide: step.kind === 'side',
    kicker,
    phaseLabel,
    marked,
    sections,
    fbdMap,
    bubbleContext,
    bubbleAnchorKey,
    outline,
    progress: (i + 1) / total,
  };
}
