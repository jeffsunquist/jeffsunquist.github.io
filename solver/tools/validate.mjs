#!/usr/bin/env node
// Content + structure validator for the Physics FRQ Problem Solver.
// Run from anywhere:  node solver/tools/validate.mjs

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import problems from '../problems/index.js';
import { buildView, getProblemStats, PHASES } from '../engine.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRQ_ROOT = path.resolve(__dirname, '../../../handouts_builder/content/questions/frq');
const SOURCE_TOPICS = new Set(['FOR', 'KIN']);

const errors = [];
const warnings = [];

function fail(problemId, message) {
  errors.push(`[${problemId}] ${message}`);
}

function warn(problemId, message) {
  warnings.push(`[${problemId}] ${message}`);
}

const VALID_KINDS = new Set(['annotate', 'step', 'sub', 'side']);
// A question part prompt has to ask something. This rules out problem-solving
// procedure labels such as "Annotate the problem." or "Equation, plug in,
// solve, and check." while allowing normal task verbs and question words.
const QUESTION_START_RE = /^(?:draw|find|calculate|determine|explain|describe|compare|choose|sketch|label|identify|what|why|how|which|when|where|show|state|rank|predict|justify|use|write|solve|during|at|after|before|between|for|from|over|a|an|the|if|suppose|consider)\b/i;
const VALID_FBD_DIRS = new Set(['up', 'down', 'left', 'right']);
const VALID_WORK_TYPES = new Set(['math', 'text', 'fbd']);
const MATH_RE = /\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g;
const PLACEHOLDER_RE = /\[\[([a-z0-9_-]+)\]\]/g;

/** Rich strings: prose with inline \(...\) math. */
function collectRichStrings(problem) {
  const out = [];
  const add = (where, text) => {
    if (typeof text === 'string' && text.length) out.push({ where, text });
  };
  for (const part of problem.parts || []) add(`part(${part.id}).prompt`, part.prompt);
  for (const beat of problem.steps || []) {
    add(`${beat.id || '?'}.say`, beat.say);
    for (const [idx, item] of (beat.work || []).entries()) {
      if (item.type === 'text') add(`${beat.id || '?'}.work[${idx}].html`, item.html);
    }
  }
  return out;
}

/** Raw TeX strings: statement quantities/labels and work lines. */
function collectTexStrings(problem) {
  const out = [];
  for (const [key, def] of Object.entries(problem.annotations || {})) {
    if (typeof def.raw === 'string') out.push({ where: `annotations.${key}.raw`, text: def.raw });
    if (typeof def.label === 'string') out.push({ where: `annotations.${key}.label`, text: def.label });
  }
  for (const beat of problem.steps || []) {
    for (const [idx, item] of (beat.work || []).entries()) {
      if (item.type === 'math') {
        out.push({ where: `${beat.id || '?'}.work[${idx}].tex`, text: item.tex, checkBeat: beat.phase === 'check' });
      }
    }
  }
  return out;
}

/** Plain prose strings for spelling checks. */
function collectProse(problem) {
  const out = [];
  const add = (where, text) => {
    if (typeof text === 'string' && text.length) out.push({ where, text });
  };
  add('title', problem.title);
  add('topic', problem.topic);
  add('summary', problem.summary);
  for (const part of problem.parts || []) add(`part(${part.id}).prompt`, part.prompt);
  for (const rich of collectRichStrings(problem)) out.push({ where: rich.where, text: rich.text.replace(MATH_RE, ' ').replace(/<[^>]+>/g, ' ') });
  return out;
}

const BRITISH_RE = /\b(centre|metre|metres|labelled|labelling|travelled|travelling|modelled|modelling|colour|colours|tyre|tyres|aluminium|dynamic friction)\b/i;
const BANNED_LANGUAGE_RE = /\b(contact forces?|non-?contact forces?|balanced or unbalanced)\b/i;

function checkDelimiters(problemId, where, text) {
  let inline = 0;
  let display = 0;
  for (let i = 0; i < text.length - 1; i += 1) {
    const pair = text.slice(i, i + 2);
    if (pair === '\\(') {
      if (inline) fail(problemId, `${where}: nested inline math delimiter`);
      inline += 1;
      i += 1;
    } else if (pair === '\\)') {
      if (!inline) fail(problemId, `${where}: unmatched \\)`);
      inline -= 1;
      i += 1;
    } else if (pair === '\\[') {
      if (display) fail(problemId, `${where}: nested display math delimiter`);
      display += 1;
      i += 1;
    } else if (pair === '\\]') {
      if (!display) fail(problemId, `${where}: unmatched \\]`);
      display -= 1;
      i += 1;
    }
  }
  if (inline) fail(problemId, `${where}: unclosed \\(`);
  if (display) fail(problemId, `${where}: unclosed \\[`);

  MATH_RE.lastIndex = 0;
  let match;
  while ((match = MATH_RE.exec(text))) {
    lintTex(problemId, where, match[1] !== undefined ? match[1] : match[2]);
  }
}

function lintTex(problemId, where, tex, { allowBox = false, allowCheck = false, allowUnderline = false } = {}) {
  if (tex.includes('/')) {
    fail(problemId, `${where}: slash inside math; use \\frac{...}{...} (${tex.trim().slice(0, 56)})`);
  }
  if (/\\Delta\s*t\b/.test(tex)) fail(problemId, `${where}: use t for elapsed time, not \\Delta t`);
  if (/(?:^|[^A-Za-z])t_0\b|t_\{0\}/.test(tex)) fail(problemId, `${where}: use t for elapsed time, not t_0`);
  if (/\\Delta\s*d\b/.test(tex)) fail(problemId, `${where}: displacement is \\Delta x; d is distance`);
  const avgVelocity = tex.match(/v_\{?(?:avg|ave|average)\}?/);
  if (avgVelocity) fail(problemId, `${where}: average velocity is \\bar v, not ${avgVelocity[0]}`);
  if (/9\.81|9\.80665/.test(tex)) fail(problemId, `${where}: use g = 9.8, not ${tex.match(/9\.8\d+/)?.[0]}`);
  if (/\bW\s*=\s*mg/.test(tex)) fail(problemId, `${where}: weight is F_g = mg, not W = mg`);
  if (/(?:^|[=(,;])\s*\+\s*\d/.test(tex)) {
    fail(problemId, `${where}: no leading + on positive numbers; write the positive value without +`);
  }
  if (!allowBox && /\\boxed\b/.test(tex)) fail(problemId, `${where}: \\boxed belongs only in work lines`);
  if (!allowUnderline && /\\(?:underline|overset|color|textcolor|colorbox|hl)\b/.test(tex)) {
    fail(problemId, `${where}: annotations are generated as overset/underline by the renderer, not authored directly`);
  }
  if (!allowCheck && /\\checkmark\b/.test(tex)) fail(problemId, `${where}: \\checkmark belongs only in a check work line`);
  if (/\\text\{[^}]*\/[^}]*\}/.test(tex)) fail(problemId, `${where}: slash unit inside \\text{...}; use \\frac`);
}

function checkSource(problem, problemId) {
  const source = problem.source || {};
  if (!source.ref) {
    fail(problemId, 'source.ref is missing');
    return;
  }
  const topic = String(source.code || source.ref || '').split('-')[0];
  if (!SOURCE_TOPICS.has(topic)) {
    fail(problemId, `source code "${source.code}" must start with a supported topic (${[...SOURCE_TOPICS].join(', ')})`);
    return;
  }
  const file = path.join(FRQ_ROOT, topic, `${source.ref}.tex`);
  if (!fs.existsSync(file)) {
    fail(problemId, `source FRQ file not found: ${file}`);
    return;
  }
  const tex = fs.readFileSync(file, 'utf8');
  const idMatch = tex.match(/^%\s*id:\s*(\S+)/m);
  if (idMatch && idMatch[1] !== source.ref) {
    fail(problemId, `source.ref "${source.ref}" does not match tex id "${idMatch[1]}"`);
  }
  const pointsMatch = tex.match(/^%\s*points:\s*(\d+)/m);
  if (pointsMatch && Number(pointsMatch[1]) !== problem.points) {
    fail(problemId, `points ${problem.points} does not match source FRQ points ${pointsMatch[1]}`);
  }
  const approvedMatch = tex.match(/^%\s*approved:\s*(true|false)/m);
  if (approvedMatch && approvedMatch[1] !== 'true') {
    fail(problemId, `source FRQ ${source.ref} is not marked approved: true`);
  }
}

function validateProblem(problem) {
  const problemId = problem.id || '(missing id)';

  // ---- Top-level metadata.
  for (const field of ['id', 'title', 'topic', 'summary', 'stem']) {
    if (typeof problem[field] !== 'string' || !problem[field].trim()) {
      fail(problemId, `missing or empty "${field}"`);
    }
  }
  if (problem.grade !== undefined) {
    fail(problemId, 'grade labels are not used; remove "grade" from the problem metadata');
  }
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(problem.id || '')) fail(problemId, 'id must be a lowercase kebab-case slug');
  if (!Number.isInteger(problem.points) || problem.points <= 0) fail(problemId, 'points must be a positive integer');
  if (!problem.source?.code || !problem.source?.ref || !problem.source?.label) {
    fail(problemId, 'source must have code, ref, and label');
  }
  if (typeof problem.thumb !== 'string' || !problem.thumb.includes('<svg')) {
    warn(problemId, 'no SVG thumbnail (library card will be plain)');
  } else if (/arrow|marker-end|<marker\b|<polygon\b|[←→↑↓↗↘↙↖➜➝➞▸▹▶▷]/i.test(problem.thumb)) {
    fail(problemId, 'problem icons must not contain arrows or arrowheads; arrows are reserved for force diagrams, never decoration');
  }
  if (problem.figure !== undefined) {
    if (!problem.figure || typeof problem.figure.svg !== 'string' || !problem.figure.svg.includes('<svg')) {
      fail(problemId, 'figure must include an inline <svg>');
    }
    if (!problem.figure || typeof problem.figure.alt !== 'string' || !problem.figure.alt.trim()) {
      fail(problemId, 'figure needs a non-empty alt description');
    }
  }

  // ---- Statement annotations (Slidev-style overset/underline generated from raw + label).
  const annotations = problem.annotations && typeof problem.annotations === 'object' ? problem.annotations : {};
  if (!Object.keys(annotations).length) fail(problemId, 'annotations map is empty');
  for (const [key, def] of Object.entries(annotations)) {
    if (!/^[a-z0-9_-]+$/.test(key)) fail(problemId, `annotation key "${key}" must be lowercase kebab/snake`);
    if (!def.raw || !def.label) fail(problemId, `annotation "${key}" needs raw and label`);
    if (def.plain !== undefined && (typeof def.plain !== 'string' || !def.plain.trim())) {
      fail(problemId, `annotation "${key}" plain text must be a non-empty string when present`);
    }
  }

  // ---- Parts (prompts shown only as work-section headings, from step 1).
  const parts = Array.isArray(problem.parts) ? problem.parts : [];
  if (!parts.length) fail(problemId, 'at least one part is required');
  const partIds = new Set();
  const annotationPoints = problem.annotationPoints ?? 0;
  if (!Number.isInteger(annotationPoints) || annotationPoints < 0) {
    fail(problemId, 'annotationPoints must be a non-negative integer when present');
  }
  let partPoints = 0;
  for (const part of parts) {
    if (!part.id || !/^[a-z0-9]+$/.test(part.id)) fail(problemId, `part id "${part.id}" must be a short lowercase token`);
    if (partIds.has(part.id)) fail(problemId, `duplicate part id "${part.id}"`);
    partIds.add(part.id);
    if (!Number.isInteger(part.points) || part.points <= 0) fail(problemId, `part (${part.id}) points must be a positive integer`);
    partPoints += part.points || 0;
    for (const field of ['label', 'prompt']) {
      if (!part[field]) fail(problemId, `part (${part.id}) is missing "${field}"`);
    }
    // Question parts must ask the student to do something, never name a
    // problem-solving procedure (annotating, "Equation, plug in, ...", etc.).
    const promptPlain = String(part.prompt || '').replace(PLACEHOLDER_RE, 'x').trim();
    if (!QUESTION_START_RE.test(promptPlain)) {
      fail(
        problemId,
        `part (${part.id}) prompt must ask the student to do something (start with a task verb/question word such as Draw, Find, Calculate, Explain); problem-solving procedures are not question parts`,
      );
    }
  }
  if (partPoints + (Number.isInteger(annotationPoints) && annotationPoints > 0 ? annotationPoints : 0) !== problem.points) {
    fail(
      problemId,
      `part points (${partPoints}) plus annotationPoints (${annotationPoints}) should equal problem.points (${problem.points})`,
    );
  }

  // ---- [[annotation]] placeholders may appear once, in the stem or a prompt.
  const annotatedSources = [
    { where: 'stem', text: problem.stem },
    ...parts.map((part) => ({ where: `part(${part.id}).prompt`, text: part.prompt })),
  ];
  const placeholderCounts = {};
  for (const source of annotatedSources) {
    const rawText = String(source.text || '');
    for (const match of rawText.matchAll(PLACEHOLDER_RE)) {
      const key = match[1];
      placeholderCounts[key] = (placeholderCounts[key] || 0) + 1;
      if (!annotations[key]) fail(problemId, `${source.where} placeholder [[${key}]] has no annotation definition`);
    }
    if (/\[\[|\]\]/.test(rawText.replace(PLACEHOLDER_RE, ''))) {
      fail(problemId, `malformed placeholder in ${source.where}`);
    }
  }
  for (const [key, count] of Object.entries(placeholderCounts)) {
    if (count > 1) fail(problemId, `annotation placeholder [[${key}]] appears ${count} times across stem + prompts`);
  }
  for (const key of Object.keys(annotations)) {
    if (!placeholderCounts[key]) fail(problemId, `annotation "${key}" is never used in the stem or a part prompt`);
  }

  // ---- Steps.
  const steps = Array.isArray(problem.steps) ? problem.steps : [];
  if (!steps.length) {
    fail(problemId, 'at least one step is required');
    return;
  }
  if (steps[0].kind !== 'annotate') {
    fail(problemId, 'the first beat must be an annotate beat so the problem opens on an unannotated statement');
  }
  if ((steps[0].mark || []).length) {
    fail(problemId, 'the first beat must not mark any quantities; the statement must begin unannotated');
  }

  const stepIds = new Set();
  const marksUsed = new Set();
  const fbdState = {}; // id -> { object: bool, arrows: Set }
  const partWorkBlocks = Object.fromEntries(parts.map((p) => [p.id, 0]));
  const partHasNonAnnotate = Object.fromEntries(parts.map((p) => [p.id, false]));

  let seenNonAnnotate = false;
  let currentStepInPart = null;

  steps.forEach((beat, index) => {
    const beatId = beat.id || `#${index}`;
    if (!beat.id) fail(problemId, `step #${index} has no id`);
    if (stepIds.has(beat.id)) fail(problemId, `duplicate step id "${beat.id}"`);
    stepIds.add(beat.id);

    if (!VALID_KINDS.has(beat.kind)) fail(problemId, `step ${beatId} has invalid kind "${beat.kind}"`);
    if (!PHASES[beat.phase]) fail(problemId, `step ${beatId} has invalid phase "${beat.phase}"`);
    if (!beat.title || !beat.say) fail(problemId, `step ${beatId} needs title and say`);

    if (beat.kind === 'annotate') {
      if (seenNonAnnotate) fail(problemId, `annotate beat ${beatId} must come before any work/side beat`);
      if (beat.part !== null) {
        fail(problemId, `annotate beat ${beatId} is a pre-solving step and must use part: null (annotating is not a question part)`);
      }
      if (beat.work && beat.work.length) fail(problemId, `annotate beat ${beatId} must not add work`);
      if (currentStepInPart) currentStepInPart = null;
    } else {
      seenNonAnnotate = true;
      if (!partIds.has(beat.part)) fail(problemId, `step ${beatId} references unknown part "${beat.part}"`);
      else partHasNonAnnotate[beat.part] = true;

      if (beat.kind === 'step') {
        currentStepInPart = beat.part;
      } else if (beat.kind === 'sub') {
        if (currentStepInPart !== beat.part) fail(problemId, `sub-step ${beatId} must follow a top-level step in the same part`);
      } else if (beat.kind === 'side') {
        if (beat.work && beat.work.length) fail(problemId, `side-question beat ${beatId} is bubble-only and must not add work`);
      }
    }

    // Marks only on annotate beats (they underline the statement).
    const marks = beat.mark || [];
    if (marks.length && beat.kind !== 'annotate') fail(problemId, `step ${beatId}: only annotate beats may mark the statement`);
    for (const key of marks) {
      marksUsed.add(key);
      if (!annotations[key]) fail(problemId, `step ${beatId} marks unknown annotation "${key}"`);
    }

    const work = beat.work || [];
    if ((beat.kind === 'step' || beat.kind === 'sub') && !work.length) fail(problemId, `work step ${beatId} must add at least one work item`);

    work.forEach((item, itemIndex) => {
      const where = `step ${beatId} work[${itemIndex}]`;
      if (!VALID_WORK_TYPES.has(item.type)) {
        fail(problemId, `${where}: work area accepts only math lines, short written answers, or FBD steps (got "${item.type}")`);
        return;
      }
      if (item.type === 'math') {
        if (!item.tex) fail(problemId, `${where}: math line needs tex`);
        if (partIds.has(beat.part)) partWorkBlocks[beat.part] += 1;
        return;
      }
      if (item.type === 'text') {
        if (!item.html) fail(problemId, `${where}: written answer needs html`);
        if (/<[a-z][^>]*>/i.test(item.html)) fail(problemId, `${where}: written answer must be plain prose + inline math, not HTML markup`);
        if (partIds.has(beat.part)) partWorkBlocks[beat.part] += 1;
        return;
      }
      // FBD step
      if (!item.id) fail(problemId, `${where}: fbd needs id`);
      if (!fbdState[item.id]) fbdState[item.id] = { object: false, arrows: new Set() };
      const stateForId = fbdState[item.id];
      const adds = Array.isArray(item.add) ? item.add : [];

      if (!stateForId.object) {
        if (!item.object) fail(problemId, `${where}: first FBD call must be object: true (draw the object square first)`);
        if (adds.length) fail(problemId, `${where}: first FBD call should draw the object only; add arrows in later beats`);
        if (item.object) stateForId.object = true;
      } else if (item.object) {
        fail(problemId, `${where}: object already drawn for fbd "${item.id}"`);
      }

      if (partIds.has(beat.part)) partWorkBlocks[beat.part] += 1;
      for (const arrow of adds) {
        if (!VALID_FBD_DIRS.has(arrow.dir)) fail(problemId, `${where}: bad fbd arrow direction "${arrow.dir}"`);
        if (!arrow.label || !/^[A-Za-z]+(?:_\{?[A-Za-z0-9]+\}?)?$/.test(arrow.label)) {
          fail(problemId, `${where}: fbd arrow label "${arrow.label}" must look like F_T or F_{push}`);
        }
        if (arrow.slot !== undefined && !Number.isFinite(arrow.slot)) fail(problemId, `${where}: arrow slot must be a number`);
        if (arrow.length !== undefined && !(Number.isFinite(arrow.length) && arrow.length > 0)) {
          fail(problemId, `${where}: arrow length must be a positive number`);
        }
        const key = arrow.key || `${arrow.dir}:${arrow.slot ?? 0}`;
        if (stateForId.arrows.has(key)) fail(problemId, `${where}: duplicate arrow "${key}" on fbd "${item.id}"`);
        stateForId.arrows.add(key);
      }
    });
  });

  for (const key of Object.keys(annotations)) {
    if (!marksUsed.has(key)) fail(problemId, `annotation "${key}" is never revealed by an annotate beat`);
  }
  for (const part of parts) {
    if (partHasNonAnnotate[part.id] && partWorkBlocks[part.id] === 0) {
      fail(problemId, `part (${part.id}) has work steps but no student work blocks`);
    }
    if (!partHasNonAnnotate[part.id]) {
      warn(problemId, `part (${part.id}) is never used by any work/side step`);
    }
  }

  const sideCount = steps.filter((b) => b.kind === 'side').length;
  if (!sideCount) warn(problemId, 'no bubble-only side-question beats');

  // ---- Rich + TeX lint.
  for (const { where, text } of collectRichStrings(problem)) {
    checkDelimiters(problemId, where, text);
  }
  for (const { where, text, checkBeat } of collectTexStrings(problem)) {
    const isCheck = Boolean(checkBeat) || /Check/.test(text);
    lintTex(problemId, where, text, { allowBox: where.endsWith('.tex'), allowCheck: isCheck });
    if (/\\\(|\\\)|\\\[|\\\]/.test(text)) fail(problemId, `${where}: raw TeX fields must not include math delimiters`);
  }
  for (const { where, text } of collectProse(problem)) {
    const british = text.match(BRITISH_RE);
    if (british) fail(problemId, `${where}: use American English ("${british[0]}")`);
    const banned = text.match(BANNED_LANGUAGE_RE);
    if (banned) fail(problemId, `${where}: avoid contact/non-contact or balanced/unbalanced framing ("${banned[0]}")`);
    if (/(?:^|[\s(])\+\s*\d/.test(text)) {
      fail(problemId, `${where}: no leading + on positive numbers; write the positive value without +`);
    }
  }

  // ---- Source grounding.
  checkSource(problem, problemId);

  // ---- Engine smoke: every step must derive a clean view.
  for (let i = 0; i < steps.length; i += 1) {
    try {
      const view = buildView(problem, i);
      if (view.total !== steps.length) fail(problemId, `buildView(${i}) returned wrong total`);
      if (!view.outline.length) fail(problemId, `buildView(${i}) returned an empty outline`);
      if (i === 0 && view.marked.size !== 0) fail(problemId, 'buildView(0): the problem statement must begin unannotated');
      if (steps[i].kind === 'annotate' && view.bubbleContext !== 'statement') {
        fail(problemId, `buildView(${i}): annotate beat should keep the bubble at the statement`);
      }
      if (view.sections.length !== parts.length) {
        fail(problemId, `buildView(${i}): expected all ${parts.length} question-part headings from the first step`);
      }
      if (steps[i].kind === 'annotate' && view.sections.some((s) => s.blocks.length)) {
        fail(problemId, `buildView(${i}): annotate beats must not add any work blocks`);
      }
      if (steps[i].kind !== 'annotate' && view.bubbleContext !== 'work') {
        fail(problemId, `buildView(${i}): work/side beat should put the bubble in the workspace`);
      }
      const allBlocks = view.sections.flatMap((s) => s.blocks);
      const blockKeyList = allBlocks.map((b) => b.key);
      const blockKeys = new Set(blockKeyList);
      if (blockKeys.size !== blockKeyList.length) fail(problemId, `buildView(${i}) has duplicate work keys`);
      if (steps[i].kind === 'side') {
        const sideSection = view.sections.find((s) => s.partId === steps[i].part);
        if (!sideSection || sideSection.blocks.length === 0) {
          fail(
            problemId,
            `step ${steps[i].id}: side question must follow at least one work beat in part (${steps[i].part}) so its bubble stays inside that part`,
          );
        }
      }
      if (view.bubbleContext === 'work') {
        const anchorBlock = allBlocks.find((b) => b.key === view.bubbleAnchorKey);
        if (!view.bubbleAnchorKey || !anchorBlock) {
          fail(problemId, `buildView(${i}): bubble anchor "${view.bubbleAnchorKey}" does not exist`);
        } else if (anchorBlock.partId !== view.partId) {
          fail(
            problemId,
            `buildView(${i}): bubble anchor is in part (${anchorBlock.partId}), expected part (${view.partId}) — a side question cannot appear inside the previous part`,
          );
        }
      }
    } catch (error) {
      fail(problemId, `buildView(${i}) threw: ${error.message}`);
      break;
    }
  }
}

// ---------------------------------------------------------------------------
// Run
// ---------------------------------------------------------------------------

if (!Array.isArray(problems) || !problems.length) {
  console.error('No problems registered in solver/problems/index.js');
  process.exit(1);
}

const seenIds = new Set();
for (const problem of problems) {
  if (seenIds.has(problem.id)) fail(problem.id, 'duplicate problem id');
  seenIds.add(problem.id);
  validateProblem(problem);
}

console.log('Physics FRQ Problem Solver — content check');
console.log('-------------------------------------------');
for (const problem of problems) {
  const stats = getProblemStats(problem);
  const fbdCount = new Set(problem.steps.flatMap((b) => (b.work || []).filter((w) => w.type === 'fbd').map((w) => w.id))).size;
  console.log(
    `${problem.id}: ${problem.points} pts | ${stats.steps} beats | ${stats.sideQuestions} side question${stats.sideQuestions === 1 ? '' : 's'} | ${fbdCount} FBD | source ${problem.source.ref}`,
  );
}
console.log('');

if (warnings.length) {
  console.log(`${warnings.length} warning${warnings.length === 1 ? '' : 's'}:`);
  warnings.forEach((w) => console.log(`  - ${w}`));
  console.log('');
}

if (errors.length) {
  console.error(`${errors.length} error${errors.length === 1 ? '' : 's'}:`);
  errors.forEach((e) => console.error(`  - ${e}`));
  process.exit(1);
}

console.log(`OK — ${problems.length} problem${problems.length === 1 ? '' : 's'} passed.`);
