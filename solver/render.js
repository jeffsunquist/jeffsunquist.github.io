// HTML + KaTeX rendering for the Physics FRQ Problem Solver.
// Walkthrough styling follows the Slidev worked-example slides: clean sheet,
// inline overset/underline annotations, plain line-art FBDs, boxed answers in
// the math itself, and one speech bubble that moves from statement to work.

import { getProblemStats } from './engine.js';

const raw = String.raw;

// ---------------------------------------------------------------------------
// Small helpers
// ---------------------------------------------------------------------------

export function escapeHtml(value = '') {
  return String(value).replace(/[&<>"']/g, (ch) => {
    switch (ch) {
      case '&':
        return '&amp;';
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '"':
        return '&quot;';
      default:
        return '&#39;';
    }
  });
}

function escapeAttr(value = '') {
  return escapeHtml(value);
}

function katexHtml(tex, displayMode = false) {
  if (!window.katex) return `<code class="math-raw">${escapeHtml(tex)}</code>`;
  return window.katex.renderToString(tex, {
    displayMode,
    throwOnError: false,
    strict: 'ignore',
    trust: false,
    output: 'htmlAndMathml',
  });
}

const MATH_SPLIT = /(\\\([\s\S]*?\\\)|\\\[[\s\S]*?\\\])/g;

/**
 * Render authored HTML that may contain inline \( ... \) or display \[ ... \]
 * math. Only text nodes are touched, so markup stays intact.
 */
export function renderRich(source = '') {
  const template = document.createElement('template');
  template.innerHTML = String(source ?? '');

  const walker = document.createTreeWalker(template.content, NodeFilter.SHOW_TEXT);
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);

  for (const node of textNodes) {
    const text = node.nodeValue;
    if (!text.includes('\\(') && !text.includes('\\[')) continue;
    const pieces = text.split(MATH_SPLIT);
    if (pieces.length === 1) continue;

    const fragment = document.createDocumentFragment();
    for (const piece of pieces) {
      if (!piece) continue;
      if (piece.startsWith('\\(') && piece.endsWith('\\)')) {
        const span = document.createElement('span');
        span.className = 'math-inline';
        span.innerHTML = katexHtml(piece.slice(2, -2), false);
        fragment.appendChild(span);
      } else if (piece.startsWith('\\[') && piece.endsWith('\\]')) {
        const span = document.createElement('span');
        span.className = 'math-display';
        span.innerHTML = katexHtml(piece.slice(2, -2), true);
        fragment.appendChild(span);
      } else {
        fragment.appendChild(document.createTextNode(piece));
      }
    }
    node.parentNode.replaceChild(fragment, node);
  }

  return template.innerHTML;
}

// ---------------------------------------------------------------------------
// Icons
// ---------------------------------------------------------------------------

const BRAND_ICON = raw`<svg class="brand-icon" viewBox="0 0 32 32" aria-hidden="true" focusable="false">
  <path d="M6 5.5h20a3.5 3.5 0 0 1 3.5 3.5v10.5A3.5 3.5 0 0 1 26 23H14.6L8.5 28v-5H6a3.5 3.5 0 0 1-3.5-3.5V9A3.5 3.5 0 0 1 6 5.5z" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/>
  <path d="M10.2 14.7l3.4 3.3 7.2-6.8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const STEPS_ICON = raw`<svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
  <path d="M3.5 5.5h13M3.5 10h13M3.5 14.5h8.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/>
</svg>`;

// ---------------------------------------------------------------------------
// Library view
// ---------------------------------------------------------------------------

const METHOD_STEPS = [
  { num: '1', title: 'Annotate', text: 'Mark the givens and the goal.' },
  { num: '2', title: 'Equation', text: 'Choose the equation and the path the givens allow.' },
  { num: '3', title: 'Plug in & solve', text: 'Substitute with units and calculate.' },
  { num: '4', title: 'Check', text: 'Units, sign, and direction.' },
];

function renderMethodBand() {
  return `<ol class="method-list" aria-label="Four problem-solving steps">
    ${METHOD_STEPS.map(
      (step) => `<li class="method-step">
        <span class="method-num" aria-hidden="true">${step.num}</span>
        <span class="method-copy"><strong>${escapeHtml(step.title)}</strong><span>${escapeHtml(step.text)}</span></span>
      </li>`,
    ).join('')}
  </ol>`;
}

function renderProblemCard(problem, completed) {
  const stats = getProblemStats(problem);
  const done = completed.has(problem.id);
  const sideWord = stats.sideQuestions === 1 ? 'side question' : 'side questions';
  return `<a class="problem-card${done ? ' is-done' : ''}" href="#/${escapeHtml(problem.id)}" data-problem-id="${escapeHtml(problem.id)}" aria-label="${done ? 'Review' : 'Start'} ${escapeHtml(problem.title)} walkthrough">
    <div class="card-top">
      <div class="card-thumb" aria-hidden="true">${problem.thumb || ''}</div>
      <div class="card-main">
        <div class="card-badges">
          <span class="card-topic">${escapeHtml(problem.topic)}</span>
          ${done ? `<span class="solved-badge"><span class="solved-check" aria-hidden="true">✓</span> Solved</span>` : ''}
        </div>
        <h3 class="card-title">${escapeHtml(problem.title)}</h3>
        <p class="card-summary">${escapeHtml(problem.summary)}</p>
      </div>
    </div>
    <div class="card-foot">
      <span class="card-meta"><strong>${stats.steps}</strong> steps</span>
      <span class="meta-dot" aria-hidden="true">·</span>
      <span class="card-meta"><strong>${stats.sideQuestions}</strong> ${sideWord}</span>
      <span class="meta-dot" aria-hidden="true">·</span>
      <span class="card-meta">${problem.points} pts</span>
      <span class="card-cta">${done ? 'Review' : 'Start'} <span class="cta-arrow" aria-hidden="true">→</span></span>
    </div>
  </a>`;
}

export function renderLibrary(problems, completed = new Set()) {
  const grid = problems.map((p) => renderProblemCard(p, completed)).join('');

  return `<div class="library-view">
    <header class="topbar topbar-library">
      <a class="brand" href="#/" aria-label="Problem Solver library">
        ${BRAND_ICON}<span class="brand-text">Problem Solver</span>
      </a>
      <span class="proto-pill">Prototype · ${problems.length} walkthroughs</span>
      <a class="home-link" href="/">basado.org <span aria-hidden="true">↗</span></a>
    </header>

    <main class="library-main">
      <section class="lib-hero" aria-labelledby="library-title">
        <div class="hero-copy">
          <p class="eyebrow">Forces &amp; Kinematics · Free-response questions</p>
          <h1 id="library-title">Physics FRQ Problem Solver</h1>
          <p class="lede">Click through a forces or kinematics FRQ one step at a time. Every move is explained in a speech bubble, with sub-steps and side questions along the way.</p>
        </div>
        <div class="method-band">
          <div class="method-band-head">
            <span class="method-band-kicker">The method</span>
            <span class="method-band-note">Every walkthrough follows these four moves.</span>
          </div>
          ${renderMethodBand()}
        </div>
      </section>

      <section class="library-section" aria-labelledby="problems-title">
        <div class="library-bar">
          <div class="library-heading">
            <h2 id="problems-title">Choose a problem</h2>
            <span class="library-count">${problems.length} walkthroughs</span>
          </div>
        </div>
        <div class="card-grid" id="problem-grid">${grid}</div>
        <p class="proto-note">${problems.length} FRQ walkthroughs across forces and kinematics: free-body diagrams, Newton's laws, friction, gravitation, moments, motion graphs, and kinematics equations.</p>
      </section>
    </main>

    <footer class="library-footer">
      <span>Designed by Sunquist in Park Lane Harbor</span>
      <span class="footer-dot" aria-hidden="true">·</span>
      <a href="/">basado.org</a>
    </footer>
  </div>`;
}

// ---------------------------------------------------------------------------
// Walkthrough shell
// ---------------------------------------------------------------------------

function renderTopbar(problem) {
  return `<header class="topbar" id="topbar">
    <div class="topbar-left">
      <a class="back-link" id="back-to-library" href="#/" aria-label="All problems"><span class="back-arrow" aria-hidden="true">←</span> <span>All problems</span></a>
      <span class="topbar-divider" aria-hidden="true"></span>
      <div class="topbar-title">
        <h1 class="topbar-problem">${escapeHtml(problem.title)}</h1>
      </div>
    </div>
    <div class="topbar-right">
      <button type="button" class="steps-toggle" id="steps-toggle" aria-controls="rail" aria-expanded="false">${STEPS_ICON}<span>Steps</span></button>
      <a class="home-link" href="/">basado.org <span aria-hidden="true">↗</span></a>
    </div>
  </header>`;
}

export function renderWalkthroughShell(problem, view) {
  return `<div class="walkthrough" id="walkthrough" data-problem="${escapeHtml(problem.id)}">
    ${renderTopbar(problem)}
    <div class="top-progress" aria-hidden="true"><div class="top-progress-fill" id="top-progress-fill"></div></div>
    <div class="workspace" id="workspace">
      <div class="rail-backdrop" id="rail-backdrop" hidden></div>
      <aside class="rail" id="rail" aria-label="Problem steps">
        <div class="rail-head">
          <span class="rail-head-title">Steps</span>
          <button type="button" class="rail-close" id="rail-close" aria-label="Close steps">×</button>
        </div>
        <nav class="rail-scroll" id="rail-list" aria-label="Walkthrough steps"></nav>
      </aside>
      <main class="stage-scroll" id="stage-scroll" tabindex="-1">
        <div class="sheet" id="sheet"></div>
      </main>
    </div>
    ${renderNavbar(view)}
    <div id="finish-root"></div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Statement annotations — Slidev overset/underline style
// ---------------------------------------------------------------------------

const PLACEHOLDER_RE = /\[\[([a-z0-9_-]+)\]\]/g;

/**
 * Render prose that may contain [[annotation-key]] placeholders. A placeholder
 * is plain inline math until its key is marked, then becomes the Slidev-style
 * \overset{label}{\underline{...}} annotation. Used for the stem and part
 * prompts alike, so an unknown can be annotated inside a question part.
 */
function renderAnnotatedText(text, problem, view, prevView, { animate = false } = {}) {
  const annotated = view.marked;
  const previously = prevView?.marked || new Set();
  const source = String(text ?? '');
  const renderChunk = (chunk) => (/\\[\(\[]/.test(chunk) ? renderRich(escapeHtml(chunk)) : escapeHtml(chunk));
  let html = '';
  let last = 0;
  let match;

  PLACEHOLDER_RE.lastIndex = 0;
  while ((match = PLACEHOLDER_RE.exec(source))) {
    html += renderChunk(source.slice(last, match.index));
    const key = match[1];
    const def = problem.annotations?.[key];
    if (!def) {
      html += escapeHtml(match[0]);
    } else {
      const isMarked = annotated.has(key);
      const isNew = animate && isMarked && !previously.has(key);
      const tex = isMarked ? `\\overset{${def.label}}{\\underline{${def.raw}}}` : def.raw;
      html += `<span class="annot${isMarked ? ' is-marked' : ''}${isNew ? ' is-new' : ''}" data-annot="${escapeAttr(key)}">${katexHtml(tex, false)}</span>`;
    }
    last = PLACEHOLDER_RE.lastIndex;
  }
  html += renderChunk(source.slice(last));
  return html;
}

function plainTex(tex) {
  return String(tex ?? '')
    .replace(/\\(?:text|mathrm)\{([^{}]*)\}/g, '$1')
    .replace(/\\frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[{}$]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Plain-text version of a prompt for the Steps drawer outline. */
function plainPrompt(problem, prompt) {
  return String(prompt ?? '')
    .replace(PLACEHOLDER_RE, (whole, key) => {
      const def = problem.annotations?.[key];
      if (!def) return '';
      if (def.plain) return ` ${def.plain} `;
      return ` ${plainTex(def.raw)} `;
    })
    .replace(/\\\(([\s\S]*?)\\\)|\\\[([\s\S]*?)\\\]/g, (whole, inline, display) => ` ${plainTex(inline ?? display)} `)
    .replace(/\s+/g, ' ')
    .trim();
}

// ---------------------------------------------------------------------------
// Speech bubble
// ---------------------------------------------------------------------------

function renderBubble(view) {
  const isSide = view.step.kind === 'side';
  return `<div class="bubble-slot" data-context="${view.bubbleContext}"${view.bubbleAnchorKey ? ` data-anchor="${escapeAttr(view.bubbleAnchorKey)}"` : ''}>
    <div class="bubble${isSide ? ' is-side' : ''}" id="bubble">
      <div class="bubble-inner is-new">
        <div class="bubble-meta">
          <span class="bubble-kicker">${escapeHtml(view.kicker)}</span>
          <span class="bubble-phase">${escapeHtml(view.phaseLabel)}</span>
        </div>
        <div class="bubble-text">${renderRich(view.step.say)}</div>
      </div>
    </div>
  </div>`;
}

// ---------------------------------------------------------------------------
// Free-body diagram — plain line art, built object first then arrow by arrow.
// Every arrow starts on the square object itself, never floating beside it.
// ---------------------------------------------------------------------------

const FBD = { w: 340, h: 274, cx: 170, cy: 130, half: 30, slotGap: 25 };

function parseFbdLabel(label = '') {
  const match = /^([A-Za-z]+)(?:_\{([^}]+)\}|_([A-Za-z0-9]+))?$/.exec(String(label).trim());
  if (!match) return { base: String(label), sub: '' };
  return { base: match[1], sub: match[2] || match[3] || '' };
}

function fbdLabelSvg(label) {
  const { base, sub } = parseFbdLabel(label);
  if (!sub) return `<tspan class="fbd-label-base">${escapeHtml(base)}</tspan>`;
  return `<tspan class="fbd-label-base">${escapeHtml(base)}</tspan><tspan class="fbd-label-sub" dy="4.5" font-size="11.5">${escapeHtml(sub)}</tspan>`;
}

function plainFbdLabel(label) {
  const { base, sub } = parseFbdLabel(label);
  return sub ? `${base} ${sub}` : base;
}

function fbdArrowGeometry(arrow) {
  const slot = Number(arrow.slot || 0);
  const len = Number(arrow.length || 1);
  const { cx, cy, half, slotGap } = FBD;
  let x1;
  let y1;
  let x2;
  let y2;

  if (arrow.dir === 'up') {
    const x = cx + slot * slotGap;
    x1 = x;
    y1 = cy - half;
    x2 = x;
    y2 = y1 - 64 * len;
  } else if (arrow.dir === 'down') {
    const x = cx + slot * slotGap;
    x1 = x;
    y1 = cy + half;
    x2 = x;
    y2 = y1 + 64 * len;
  } else if (arrow.dir === 'left') {
    const y = cy + slot * slotGap;
    x1 = cx - half;
    y1 = y;
    x2 = x1 - 84 * len;
    y2 = y;
  } else {
    const y = cy + slot * slotGap;
    x1 = cx + half;
    y1 = y;
    x2 = x1 + 84 * len;
    y2 = y;
  }

  const dx = x2 - x1;
  const dy = y2 - y1;
  const mag = Math.hypot(dx, dy) || 1;
  const ux = dx / mag;
  const uy = dy / mag;
  const px = -uy;
  const py = ux;
  const headLen = 10;
  const headHalf = 5;
  const bx = x2 - ux * headLen;
  const by = y2 - uy * headLen;
  const sx = x2 - ux * (headLen - 1.2);
  const sy = y2 - uy * (headLen - 1.2);
  const head = [
    [x2, y2],
    [bx + px * headHalf, by + py * headHalf],
    [bx - px * headHalf, by - py * headHalf],
  ];

  let lx;
  let ly;
  let anchor = 'middle';
  if (arrow.dir === 'up') {
    lx = x2;
    ly = y2 - 11;
  } else if (arrow.dir === 'down') {
    lx = x2;
    ly = y2 + 24;
  } else if (arrow.dir === 'left') {
    lx = x2 - 9;
    ly = y2 + 6.5;
    anchor = 'end';
  } else {
    lx = x2 + 9;
    ly = y2 + 6.5;
    anchor = 'start';
  }

  return { x1, y1, x2, y2, sx, sy, head, lx, ly, anchor };
}

function renderFbd(block, prevArrowKeys = new Set()) {
  const arrows = block.arrows
    .map((arrow) => {
      const g = fbdArrowGeometry(arrow);
      const fresh = !prevArrowKeys.has(arrow.key);
      const points = g.head.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
      return `<g class="fbd-arrow${fresh ? ' is-new' : ''}" data-dir="${escapeAttr(arrow.dir)}" data-label="${escapeAttr(arrow.label)}">
        <line class="fbd-line" x1="${g.x1.toFixed(1)}" y1="${g.y1.toFixed(1)}" x2="${g.sx.toFixed(1)}" y2="${g.sy.toFixed(1)}" data-tip-x="${g.x2.toFixed(1)}" data-tip-y="${g.y2.toFixed(1)}" pathLength="100"/>
        <polygon class="fbd-arrowhead" points="${points}"/>
        <text class="fbd-label" x="${g.lx.toFixed(1)}" y="${g.ly.toFixed(1)}" text-anchor="${g.anchor}">${fbdLabelSvg(arrow.label)}</text>
      </g>`;
    })
    .join('');

  const description = block.arrows.map((a) => `${plainFbdLabel(a.label)} ${a.dir}`).join(', ');
  const aria = description
    ? `Free-body diagram. Forces: ${description}.`
    : 'Free-body diagram started with a square for the object.';
  const half = FBD.half;

  return `<svg class="fbd-svg" viewBox="0 0 ${FBD.w} ${FBD.h}" role="img" aria-label="${escapeAttr(aria)}" data-object-x="${FBD.cx - half}" data-object-y="${FBD.cy - half}" data-object-size="${half * 2}">
    ${block.object ? `<rect class="fbd-object" x="${FBD.cx - half}" y="${FBD.cy - half}" width="${half * 2}" height="${half * 2}" rx="3"/>` : ''}
    ${arrows}
  </svg>`;
}

// ---------------------------------------------------------------------------
// Sheet: problem statement + work sections + one bubble in its current home
// ---------------------------------------------------------------------------

export function renderSheet(problem, view, prevView, { animate = false } = {}) {
  const prevBlockKeysByPart = new Map(
    (prevView?.sections || []).map((section) => [section.partId, new Set(section.blocks.map((block) => block.key))]),
  );
  const prevFbdMap = prevView?.fbdMap || {};
  const bubble = renderBubble(view);

  let bubblePlaced = false;
  const figureHtml = problem.figure
    ? `<figure class="statement-figure" role="img" aria-label="${escapeAttr(problem.figure.alt || '')}">${problem.figure.svg || ''}</figure>`
    : '';
  let html = `<section class="statement" id="statement">
    <p class="statement-text" id="statement-text">${renderAnnotatedText(problem.stem, problem, view, prevView, { animate })}</p>
    ${figureHtml}
    ${view.bubbleContext === 'statement' ? bubble : ''}
  </section>`;

  if (view.bubbleContext === 'statement') bubblePlaced = true;

  if (view.sections.length) {
    let workHtml = '';
    for (const section of view.sections) {
      const hasWork = section.blocks.length > 0;
      const prevKeys = prevBlockKeysByPart.get(section.partId) || new Set();

      workHtml += `<section class="work-section${hasWork ? ' has-work' : ''}" data-part="${escapeAttr(section.partId)}">
        <h2 class="section-prompt"><span class="section-label">(${escapeHtml(section.label)})</span><span class="section-prompt-text">${renderAnnotatedText(section.prompt, problem, view, prevView, { animate })}</span><span class="section-points">${section.points} ${section.points === 1 ? 'pt' : 'pts'}</span></h2>
        <div class="section-body">`;

      for (const block of section.blocks) {
        const isNewBlock = animate && !prevKeys.has(block.key);
        if (block.kind === 'math') {
          workHtml += `<div class="work-line${isNewBlock ? ' is-new' : ''}" data-key="${escapeAttr(block.key)}">${katexHtml(block.tex, true)}</div>`;
        } else if (block.kind === 'text') {
          workHtml += `<div class="work-line work-text-line${isNewBlock ? ' is-new' : ''}" data-key="${escapeAttr(block.key)}">${renderRich(block.html)}</div>`;
        } else if (block.kind === 'fbd') {
          // On a normal forward beat only arrows added by this beat animate.
          // On initial loads, replays, and jumps nothing should re-animate.
          const prevArrows = new Set(animate ? prevFbdMap[block.fbdId] || [] : block.arrows.map((a) => a.key));
          workHtml += `<div class="work-fbd${isNewBlock ? ' is-new' : ''}" data-key="${escapeAttr(block.key)}">${renderFbd(block, prevArrows)}</div>`;
        }

        if (!bubblePlaced && view.bubbleContext === 'work' && view.bubbleAnchorKey === block.key) {
          workHtml += bubble;
          bubblePlaced = true;
        }
      }

      workHtml += `</div></section>`;
    }

    if (!bubblePlaced && view.bubbleContext === 'work') {
      workHtml += bubble;
      bubblePlaced = true;
    }

    html += `<div class="work-sections" id="work-sections">${workHtml}</div>`;
  } else if (!bubblePlaced && view.bubbleContext === 'work') {
    html += bubble;
  }

  return html;
}

// ---------------------------------------------------------------------------
// Steps drawer outline
// ---------------------------------------------------------------------------

export function renderOutline(problem, view) {
  let html = '';
  for (const group of view.outline) {
    if (group.partId) {
      html += `<div class="rail-part">
        <span class="rail-part-badge">(${escapeHtml(group.label)})</span>
        <span class="rail-part-title">${escapeHtml(plainPrompt(problem, group.prompt || ''))}</span>
      </div>`;
    } else {
      html += `<div class="rail-part">
        <span class="rail-part-title">Annotate</span>
      </div>`;
    }

    for (const beat of group.beats) {
      const classes = [
        'rail-item',
        `rail-${beat.kind}`,
        beat.active ? 'is-active' : '',
        beat.past ? 'is-past' : '',
      ]
        .filter(Boolean)
        .join(' ');
      const numClasses = ['rail-num', beat.kind === 'side' ? 'rail-num-side' : '', beat.kind === 'annotate' ? 'rail-num-annot' : '']
        .filter(Boolean)
        .join(' ');
      html += `<button type="button" class="${classes}" data-step="${beat.stepIndex}"${beat.active ? ' aria-current="step"' : ''}>
        <span class="${numClasses}">${escapeHtml(beat.token)}</span>
        <span class="rail-label">${escapeHtml(beat.title)}</span>
      </button>`;
    }
  }
  return html;
}

// ---------------------------------------------------------------------------
// Footer navigation + finish dialog
// ---------------------------------------------------------------------------

export function stepStatusText(view) {
  let where;
  if (view.isSide) where = 'Side question';
  else if (view.part) where = `Part (${view.part.label})`;
  else where = 'Annotate';
  return `Step ${view.index + 1} of ${view.total} · ${where}`;
}

export function renderNavbar(view) {
  const atStart = view.index === 0;
  const atEnd = view.index === view.total - 1;
  return `<footer class="navbar" id="navbar">
    <div class="navbar-inner">
      <button type="button" class="nav-btn nav-prev" id="btn-prev"${atStart ? ' disabled' : ''}>
        <span class="nav-arrow" aria-hidden="true">←</span><span>Previous</span>
      </button>
      <div class="nav-mid">
        <div class="progress-track" id="progress-bar" role="progressbar" aria-label="Step progress" aria-valuemin="1" aria-valuemax="${view.total}" aria-valuenow="${view.index + 1}">
          <div class="progress-fill" id="progress-fill" style="width:${(view.progress * 100).toFixed(2)}%"></div>
        </div>
        <div class="step-status" id="step-status">${escapeHtml(stepStatusText(view))}</div>
      </div>
      <button type="button" class="nav-btn nav-next${atEnd ? ' is-finish' : ''}" id="btn-next">
        <span id="btn-next-label">${atEnd ? 'Finish' : 'Next'}</span><span class="nav-arrow" id="btn-next-arrow" aria-hidden="true">${atEnd ? '✓' : '→'}</span>
      </button>
    </div>
  </footer>`;
}

export function renderFinishModal(problem, view, nextProblem) {
  void view;
  const stats = getProblemStats(problem);
  const sideText = stats.sideQuestions
    ? ` and <strong>${stats.sideQuestions} side ${stats.sideQuestions === 1 ? 'question' : 'questions'}</strong>`
    : '';
  const nextLink = nextProblem
    ? `<a class="btn btn-primary" href="#/${escapeAttr(nextProblem.id)}">Next: ${escapeHtml(nextProblem.title)} <span aria-hidden="true">→</span></a>`
    : `<a class="btn btn-primary" href="#/">Back to all problems <span aria-hidden="true">→</span></a>`;

  return `<div class="modal-backdrop" id="finish-backdrop">
    <div class="finish-card" role="dialog" aria-modal="true" aria-labelledby="finish-title" aria-describedby="finish-desc" tabindex="-1">
      <button type="button" class="modal-close" id="finish-close" data-close-modal aria-label="Close">×</button>
      <div class="finish-seal" aria-hidden="true">
        <svg viewBox="0 0 64 64" focusable="false">
          <circle cx="32" cy="32" r="28" fill="currentColor" opacity=".12"/>
          <circle cx="32" cy="32" r="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-dasharray="4 5" stroke-linecap="round"/>
          <path d="M20.5 32.5l8 8L44 24" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </div>
      <p class="finish-kicker">Walkthrough complete</p>
      <h2 id="finish-title">${escapeHtml(problem.title)} — solved!</h2>
      <p id="finish-desc" class="finish-text">You worked through <strong>${stats.steps} steps</strong>${sideText}. The full solution stays on the board whenever you want to review it.</p>
      <div class="finish-actions">
        <button type="button" class="btn btn-ghost" id="finish-replay">Replay steps</button>
        <a class="btn btn-ghost" href="#/">All problems</a>
        ${nextLink}
      </div>
    </div>
  </div>`;
}
