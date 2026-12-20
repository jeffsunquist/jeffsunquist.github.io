#!/usr/bin/env node
// End-to-end smoke test + screenshot capture for the solver prototype.
// Usage: node solver/tools/smoke.mjs
// Screenshots land in SOLVER_SHOTS or <tmp>/solver-shots.

import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-chromium';

import problems from '../problems/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SITE_ROOT = path.resolve(__dirname, '../..');
const SHOTS_DIR = process.env.SOLVER_SHOTS || path.join(os.tmpdir(), 'solver-shots');
fs.mkdirSync(SHOTS_DIR, { recursive: true });

const LIFTED = problems.find((p) => p.id === 'lifted-crate');
const FRICTION = problems.find((p) => p.id === 'friction-net-force');
const MASS = problems.find((p) => p.id === 'mass-weight-inertia');
const SIGN = problems.find((p) => p.id === 'hanging-sign');
const ELEVATOR = problems.find((p) => p.id === 'elevator-scale');
const COEFF = problems.find((p) => p.id === 'friction-coefficients');
const GRAV = problems.find((p) => p.id === 'universal-gravitation');
const MOMENTS = problems.find((p) => p.id === 'moments-balance');
const CYCLIST = problems.find((p) => p.id === 'three-leg-cyclist');
const GOKART = problems.find((p) => p.id === 'gokart-motion');
const FREEFALL = problems.find((p) => p.id === 'free-fall-drop');
const REACTION = problems.find((p) => p.id === 'reaction-braking');
const POSGRAPH = problems.find((p) => p.id === 'position-time-graph');
const VELGRAPH = problems.find((p) => p.id === 'velocity-time-graph');
const EXPECTED_LIBRARY_ORDER = [
  'velocity-time-graph',
  'position-time-graph',
  'reaction-braking',
  'free-fall-drop',
  'gokart-motion',
  'three-leg-cyclist',
  'moments-balance',
  'universal-gravitation',
  'friction-coefficients',
  'elevator-scale',
  'hanging-sign',
  'mass-weight-inertia',
  'friction-net-force',
  'lifted-crate',
];

const sideWord = (problem) => {
  const n = problem.steps.filter((b) => b.kind === 'side').length;
  return `${n} side ${n === 1 ? 'question' : 'questions'}`;
};

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.ico': 'image/x-icon',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      try {
        const urlPath = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
        const rel = urlPath.replace(/^\/+/, '');
        if (!rel) {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          res.end('<!doctype html><a href="/solver/">/solver/</a>');
          return;
        }
        let filePath = path.resolve(SITE_ROOT, rel);
        if (filePath !== SITE_ROOT && !filePath.startsWith(SITE_ROOT + path.sep)) {
          res.writeHead(403);
          res.end('Forbidden');
          return;
        }
        if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
          filePath = path.join(filePath, 'index.html');
        }
        if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
          res.writeHead(404, { 'Content-Type': 'text/plain' });
          res.end(`Not found: ${urlPath}`);
          return;
        }
        res.writeHead(200, {
          'Content-Type': MIME[path.extname(filePath).toLowerCase()] || 'application/octet-stream',
          'Cache-Control': 'no-store',
        });
        fs.createReadStream(filePath).pipe(res);
      } catch (error) {
        res.writeHead(500, { 'Content-Type': 'text/plain' });
        res.end(String(error));
      }
    });
    server.listen(0, '127.0.0.1', () => resolve(server));
  });
}

const failures = [];
function check(condition, message) {
  if (!condition) failures.push(message);
}

function attachErrorCollection(page, bucket, label) {
  page.on('pageerror', (error) => bucket.push(`${label} pageerror: ${error.message}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') bucket.push(`${label} console.error: ${msg.text()}`);
  });
  page.on('requestfailed', (req) => {
    const reason = req.failure()?.errorText || 'failed';
    if (reason !== 'net::ERR_ABORTED') bucket.push(`${label} requestfailed: ${req.url()} (${reason})`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400) bucket.push(`${label} HTTP ${res.status()}: ${res.url()}`);
  });
}

async function shot(page, name, { fullPage = false } = {}) {
  await page.screenshot({ path: path.join(SHOTS_DIR, name), fullPage });
  return name;
}

async function waitForStep(page, step, total) {
  await page.waitForFunction(
    ({ step, total }) => {
      const el = document.getElementById('step-status');
      return Boolean(el && el.textContent.startsWith(`Step ${step} of ${total}`));
    },
    { step, total },
    { timeout: 8000 },
  );
}

async function waitForProblem(page, id) {
  await page.waitForSelector(`#walkthrough[data-problem="${id}"]`, { timeout: 8000 });
  await page.waitForSelector('#bubble .bubble-text');
  await page.waitForTimeout(350);
}

/** Independent (non-engine) expectation builder for incremental state checks. */
function expectedAt(problem, index) {
  const annotated = [];
  const sections = problem.parts.map((part) => ({ part: part.id, lines: 0, texts: 0, fbdObject: false, fbdArrows: 0 }));
  const sectionByPart = new Map(sections.map((section) => [section.part, section]));
  const lineSources = [];
  let newFbdArrows = 0;

  for (let k = 0; k <= index; k += 1) {
    const beat = problem.steps[k];
    for (const key of beat.mark || []) if (!annotated.includes(key)) annotated.push(key);
    for (const item of beat.work || []) {
      const section = beat.part ? sectionByPart.get(beat.part) : null;
      if (item.type === 'math') {
        section.lines += 1;
        lineSources.push(item.tex);
      } else if (item.type === 'text') {
        section.texts += 1;
      } else if (item.type === 'fbd') {
        if (item.object) section.fbdObject = true;
        for (const _arrow of item.add || []) {
          void _arrow;
          section.fbdArrows += 1;
          if (k === index) newFbdArrows += 1;
        }
      }
    }
  }

  return {
    annotated,
    sections,
    lineSources,
    totalLines: lineSources.length,
    totalArrows: sections.reduce((n, s) => n + s.fbdArrows, 0),
    newFbdArrows,
    fboxCount: lineSources.filter((t) => t.includes('\\boxed')).length,
  };
}

async function inspect(page) {
  return page.evaluate(() => {
    const q = (sel) => document.querySelector(sel);
    const rect = (el) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        top: Math.round(r.top),
        bottom: Math.round(r.bottom),
        left: Math.round(r.left),
        right: Math.round(r.right),
        width: Math.round(r.width),
        height: Math.round(r.height),
      };
    };
    const stage = q('#stage-scroll');
    const bubble = q('#bubble');
    const bubbleSlot = q('.bubble-slot');
    const sheet = q('#sheet');
    const nav = q('#navbar');
    const topbar = q('#topbar');
    const anns = [...document.querySelectorAll('.annot')];
    const visibleText = (el) => {
      if (!el) return '';
      const clone = el.cloneNode(true);
      clone.querySelectorAll('.katex-mathml').forEach((node) => node.remove());
      return (clone.textContent || '').replace(/\s+/g, ' ').trim();
    };
    const sections = [...document.querySelectorAll('.work-section')].map((sec) => {
      const body = sec.querySelector('.section-body');
      return {
        part: sec.dataset.part,
        promptText: visibleText(sec.querySelector('.section-prompt-text')),
        lines: sec.querySelectorAll('.work-line:not(.work-text-line)').length,
        texts: sec.querySelectorAll('.work-text-line').length,
        textSources: [...sec.querySelectorAll('.work-text-line')].map(visibleText),
        lineSources: [...sec.querySelectorAll('.work-line:not(.work-text-line) annotation')].map((a) => a.textContent),
        fbdArrows: sec.querySelectorAll('.fbd-arrow').length,
        newFbdArrows: sec.querySelectorAll('.fbd-arrow.is-new').length,
        fbdObject: Boolean(sec.querySelector('.fbd-object')),
        fbdAria: sec.querySelector('.fbd-svg')?.getAttribute('aria-label') || '',
        fbdObjectBox: (() => {
          const rect = sec.querySelector('.fbd-object');
          if (!rect) return null;
          return {
            x: Number(rect.getAttribute('x')),
            y: Number(rect.getAttribute('y')),
            w: Number(rect.getAttribute('width')),
            h: Number(rect.getAttribute('height')),
          };
        })(),
        fbdArrowGeometry: [...sec.querySelectorAll('.fbd-arrow')].map((g) => {
          const line = g.querySelector('.fbd-line');
          return {
            dir: g.dataset.dir,
            label: g.dataset.label,
            x1: Number(line?.getAttribute('x1')),
            y1: Number(line?.getAttribute('y1')),
            x2: Number(line?.getAttribute('x2')),
            y2: Number(line?.getAttribute('y2')),
            tipX: Number(line?.dataset.tipX),
            tipY: Number(line?.dataset.tipY),
          };
        }),
        hasBubble: Boolean(sec.querySelector('.bubble-slot')),
        bodyEmpty: [...body.children].every((el) => el.classList.contains('bubble-slot')),
      };
    });

    const annsList = [...document.querySelectorAll('.annot')];

    return {
      status: q('#step-status')?.textContent || '',
      hash: location.hash,
      title: document.title,
      bubbleCount: document.querySelectorAll('.bubble').length,
      bubbleContext: bubbleSlot?.dataset.context || null,
      bubbleAnchor: bubbleSlot?.dataset.anchor || null,
      bubbleSectionPart: bubbleSlot?.closest('.work-section')?.dataset.part || null,
      bubbleKicker: q('.bubble-kicker')?.textContent || '',
      bubblePhase: q('.bubble-phase')?.textContent || '',
      bubbleSide: Boolean(bubble?.classList.contains('is-side')),
      bubbleTextLen: (q('.bubble-text')?.textContent || '').trim().length,
      bubbleVisibleText: visibleText(q('.bubble-text')),
      statementVisibleText: visibleText(q('#statement-text')),
      figureCount: document.querySelectorAll('#statement .statement-figure').length,
      figureAlt: q('#statement .statement-figure')?.getAttribute('aria-label') || '',
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      bubbleBox: rect(bubble),
      bubbleOffsetTop: bubble ? bubble.offsetTop : null,
      stageBox: rect(stage),
      sheetBox: rect(sheet),
      navBox: rect(nav),
      topbarBox: rect(topbar),
      annotated: anns.filter((a) => a.classList.contains('is-marked')).map((a) => a.dataset.annot),
      annotatedInStatement: [...document.querySelectorAll('#statement-text .annot.is-marked')].map((a) => a.dataset.annot),
      annotatedInPrompts: [...document.querySelectorAll('.work-section .annot.is-marked')].map((a) => a.dataset.annot),
      annotationSourceByKey: Object.fromEntries(annsList.map((a) => [a.dataset.annot, a.querySelector('annotation')?.textContent || ''])),
      totalAnnot: anns.length,
      annotatedAreOversetUnderline: anns
        .filter((a) => a.classList.contains('is-marked'))
        .every((a) => Boolean(a.querySelector('.katex-underline')) && (a.querySelector('annotation')?.textContent || '').includes('\\overset')),
      unannotatedHaveUnderline: anns.filter((a) => !a.classList.contains('is-marked')).some((a) => Boolean(a.querySelector('.katex-underline'))),
      sections,
      totalLines: sections.reduce((n, s) => n + s.lines, 0),
      totalFbdArrows: sections.reduce((n, s) => n + s.fbdArrows, 0),
      totalNewFbdArrows: sections.reduce((n, s) => n + s.newFbdArrows, 0),
      fboxCount: document.querySelectorAll('.work-line .fbox').length,
      oldMarkup: document.querySelectorAll(
        '.qtok, .qtok-tag, .side-note, .notes, .answer-box, .note-box, .check-row, .w-entry, .work-pane, .paper-wrap, .paper-body, .q-part, .q-stem',
      ).length,
      activeOutline: [...document.querySelectorAll('#rail-list .rail-item.is-active')].map((el) => Number(el.dataset.step)),
      outlineCount: document.querySelectorAll('#rail-list .rail-item').length,
      outlineSideItems: document.querySelectorAll('#rail-list .rail-item.rail-side').length,
      outlineAnnotateItems: document.querySelectorAll('#rail-list .rail-item.rail-annotate').length,
      overflowX: document.documentElement.scrollWidth - window.innerWidth,
      stageOverflowX: stage ? stage.scrollWidth - stage.clientWidth : 0,
      lineOverflowMax: Math.max(0, ...[...document.querySelectorAll('.work-line')].map((el) => el.scrollWidth - el.clientWidth)),
      katexErrors: document.querySelectorAll('.katex-error').length,
      prevDisabled: Boolean(q('#btn-prev')?.disabled),
      nextLabel: q('#btn-next-label')?.textContent || '',
      statementHasBubble: Boolean(q('#statement .bubble-slot')),
      workSectionsHasBubble: Boolean(q('.work-sections .bubble-slot')),
      stageScrollable: stage ? getComputedStyle(stage).overflowY === 'auto' : false,
      stageScrollTop: stage ? stage.scrollTop : 0,
      navPos: nav ? getComputedStyle(nav).position : '',
      topbarPos: topbar ? getComputedStyle(topbar).position : '',
      railOpen: q('#walkthrough')?.classList.contains('rail-open') || false,
      railInert: q('#rail')?.hasAttribute('inert') || false,
      railBackdropHidden: q('#rail-backdrop')?.hidden ?? true,
      stepsExpanded: q('#steps-toggle')?.getAttribute('aria-expanded') || '',
      focusedOutlineActive: Boolean(document.activeElement?.classList?.contains('rail-item') && document.activeElement.classList.contains('is-active')),
      focusId: document.activeElement?.id || '',
    };
  });
}

async function installBubbleRecorder(page) {
  await page.evaluate(() => {
    if (!window.__bubbleAnimatePatched) {
      const orig = Element.prototype.animate;
      window.__origAnimate = orig;
      Element.prototype.animate = function patchedAnimate(keyframes, options) {
        if (this && this.id === 'bubble') {
          (window.__bubbleAnims ||= []).push({ keyframes, options });
        }
        return window.__origAnimate.call(this, keyframes, options);
      };
      window.__bubbleAnimatePatched = true;
    }
    window.__bubbleAnims = [];
  });
}

async function readBubbleAnimations(page) {
  return page.evaluate(() => (window.__bubbleAnims || []).map((a) => ({ first: a.keyframes?.[0]?.transform || '', duration: a.options?.duration || 0 })));
}

function parseStatus(status) {
  const m = /^Step (\d+) of (\d+)/.exec(status);
  return m ? { step: Number(m[1]), total: Number(m[2]) } : null;
}

const PHASE_LABEL = {
  annotate: 'Annotate',
  diagram: 'Diagram',
  equation: 'Equation',
  solve: 'Plug in & solve',
  check: 'Check',
  explain: 'Explain',
};

function arrowStartsOnObject(section, arrow) {
  const b = section.fbdObjectBox;
  if (!b) return false;
  const tol = 0.15;
  const inX = arrow.x1 >= b.x - tol && arrow.x1 <= b.x + b.w + tol;
  const inY = arrow.y1 >= b.y - tol && arrow.y1 <= b.y + b.h + tol;
  const onLeftRightEdge = (Math.abs(arrow.x1 - b.x) < tol || Math.abs(arrow.x1 - (b.x + b.w)) < tol) && inY;
  const onTopBottomEdge = (Math.abs(arrow.y1 - b.y) < tol || Math.abs(arrow.y1 - (b.y + b.h)) < tol) && inX;
  return onLeftRightEdge || onTopBottomEdge;
}

function checkFbdGeometry(info, where) {
  for (const section of info.sections) {
    if (section.fbdObject && !section.fbdObjectBox) check(false, `${where}: FBD object square is missing`);
    for (const arrow of section.fbdArrowGeometry) {
      check(arrowStartsOnObject(section, arrow), `${where}: ${arrow.label} ${arrow.dir} arrow is not attached to the object square (${JSON.stringify(arrow)} on ${JSON.stringify(section.fbdObjectBox)})`);
      if (arrow.dir === 'up') check(Math.abs(arrow.x1 - arrow.x2) < 0.01 && arrow.tipY < arrow.y1, `${where}: ${arrow.label} up arrow is not vertical upward`);
      if (arrow.dir === 'down') check(Math.abs(arrow.x1 - arrow.x2) < 0.01 && arrow.tipY > arrow.y1, `${where}: ${arrow.label} down arrow is not vertical downward`);
      if (arrow.dir === 'left') check(Math.abs(arrow.y1 - arrow.y2) < 0.01 && arrow.tipX < arrow.x1, `${where}: ${arrow.label} left arrow is not horizontal leftward`);
      if (arrow.dir === 'right') check(Math.abs(arrow.y1 - arrow.y2) < 0.01 && arrow.tipX > arrow.x1, `${where}: ${arrow.label} right arrow is not horizontal rightward`);
    }
  }
}

async function verifyStep(page, problem, index, label, { mobile = false, shotName = null, animatedBeat = false } = {}) {
  const info = await inspect(page);
  const total = problem.steps.length;
  const beat = problem.steps[index];
  const exp = expectedAt(problem, index);
  const where = `${label} ${problem.id} step ${index + 1}/${total}`;
  const parsed = parseStatus(info.status);

  check(parsed && parsed.step === index + 1 && parsed.total === total, `${where}: status is "${info.status}"`);
  check(info.hash === `#/${problem.id}/${index + 1}`, `${where}: hash is "${info.hash}"`);
  check(JSON.stringify(info.activeOutline) === JSON.stringify([index]), `${where}: active outline is ${JSON.stringify(info.activeOutline)}`);
  check(info.outlineCount === total, `${where}: outline has ${info.outlineCount} items, expected ${total}`);
  check(info.outlineSideItems === problem.steps.filter((b) => b.kind === 'side').length, `${where}: outline side-question count wrong`);
  check(info.outlineAnnotateItems === problem.steps.filter((b) => b.kind === 'annotate').length, `${where}: outline annotate count wrong`);
  check(info.bubbleCount === 1, `${where}: expected exactly 1 bubble, got ${info.bubbleCount}`);
  check(info.bubbleTextLen > 0, `${where}: empty bubble`);
  check(info.katexErrors === 0, `${where}: ${info.katexErrors} KaTeX error(s)`);
  check(info.overflowX <= 1, `${where}: page overflows horizontally by ${info.overflowX}px`);
  check(info.stageOverflowX <= 1, `${where}: sheet/stage overflows horizontally by ${info.stageOverflowX}px`);
  check(info.lineOverflowMax <= 1, `${where}: a work line is horizontally clipped by ${info.lineOverflowMax}px`);
  check(info.oldMarkup === 0, `${where}: old busy markup still present (${info.oldMarkup} nodes)`);
  check(info.prevDisabled === (index === 0), `${where}: Previous disabled=${info.prevDisabled}`);
  check(info.nextLabel === (index === total - 1 ? 'Finish' : 'Next'), `${where}: Next label is "${info.nextLabel}"`);

  // Bubble context + side-question presentation
  const expectedContext = beat.kind === 'annotate' ? 'statement' : 'work';
  check(info.bubbleContext === expectedContext, `${where}: bubble context is ${info.bubbleContext}, expected ${expectedContext}`);
  check(info.statementHasBubble === (expectedContext === 'statement'), `${where}: statement bubble placement mismatch`);
  check(info.workSectionsHasBubble === (expectedContext === 'work'), `${where}: work bubble placement mismatch`);
  if (expectedContext === 'work') {
    check(Boolean(info.bubbleAnchor), `${where}: work bubble has no anchor block`);
    check(info.bubbleSectionPart === beat.part, `${where}: bubble sits inside part (${info.bubbleSectionPart}), expected part (${beat.part})`);
  } else {
    check(info.bubbleSectionPart === null, `${where}: statement bubble must not sit inside a work part (${info.bubbleSectionPart})`);
  }
  check(info.bubbleSide === (beat.kind === 'side'), `${where}: side bubble class mismatch`);
  check(info.bubblePhase === (beat.kind === 'side' ? 'Clarify' : PHASE_LABEL[beat.phase]), `${where}: bubble phase is "${info.bubblePhase}"`);
  if (beat.kind === 'side') check(info.bubbleKicker.includes('Side question'), `${where}: side kicker is "${info.bubbleKicker}"`);
  else check(!info.bubbleKicker.includes('Side question'), `${where}: non-side kicker is "${info.bubbleKicker}"`);
  check(info.bubbleKicker.length > 0, `${where}: empty bubble kicker`);

  // Bubble visible on screen
  if (info.bubbleBox) {
    if (mobile) {
      check(info.bubbleBox.top >= 48 && info.bubbleBox.bottom <= info.viewportHeight - 58, `${where}: bubble not visible on mobile (${JSON.stringify(info.bubbleBox)} in ${info.viewportWidth}x${info.viewportHeight})`);
    } else {
      check(
        info.bubbleBox.top >= info.stageBox.top - 2 && info.bubbleBox.bottom <= info.stageBox.bottom + 2,
        `${where}: bubble outside stage viewport (${JSON.stringify(info.bubbleBox)} in ${JSON.stringify(info.stageBox)})`,
      );
    }
  } else {
    check(false, `${where}: no bubble box`);
  }

  // Statement annotations: only overset/underline for marked quantities
  check(JSON.stringify(info.annotated) === JSON.stringify(exp.annotated), `${where}: annotated ${JSON.stringify(info.annotated)}, expected ${JSON.stringify(exp.annotated)}`);
  check(info.totalAnnot === Object.keys(problem.annotations).length, `${where}: statement has ${info.totalAnnot} annotatable quantities`);
  check(info.annotatedAreOversetUnderline, `${where}: marked annotations are not rendered as overset/underline`);
  check(!info.unannotatedHaveUnderline, `${where}: unmarked quantities should not be underlined`);

  // Work area: only math lines + FBD state, exactly matching incremental expectation
  const gotSections = info.sections.map((s) => ({ part: s.part, lines: s.lines, texts: s.texts, fbdObject: s.fbdObject, fbdArrows: s.fbdArrows }));
  check(JSON.stringify(gotSections) === JSON.stringify(exp.sections), `${where}: sections ${JSON.stringify(gotSections)}, expected ${JSON.stringify(exp.sections)}`);
  const gotLineSources = info.sections.flatMap((s) => s.lineSources);
  check(JSON.stringify(gotLineSources) === JSON.stringify(exp.lineSources), `${where}: work lines differ from expected student work`);
  check(info.totalLines === exp.totalLines, `${where}: total work lines ${info.totalLines}, expected ${exp.totalLines}`);
  check(info.totalFbdArrows === exp.totalArrows, `${where}: FBD arrows ${info.totalFbdArrows}, expected ${exp.totalArrows}`);
  checkFbdGeometry(info, where);
  const wantedNewArrows = animatedBeat ? exp.newFbdArrows : 0;
  check(info.totalNewFbdArrows === wantedNewArrows, `${where}: new FBD arrows this beat ${info.totalNewFbdArrows}, expected ${wantedNewArrows}`);
  check(info.fboxCount === exp.fboxCount, `${where}: boxed answers ${info.fboxCount}, expected ${exp.fboxCount}`);
  check(info.title.includes(problem.title) && info.title.includes('Physics FRQ Problem Solver'), `${where}: document title is "${info.title}"`);

  if (shotName) {
    await page.waitForTimeout(700);
    await shot(page, shotName);
  }
  return info;
}

/** Record scroll position on every animation frame across a forward transition. */
async function installScrollSampler(page, durationMs = 520) {
  await page.evaluate((durationMs) => {
    window.__scrollSamples = [];
    window.__scrollSampleEnd = undefined;
    const read = () => {
      if (window.matchMedia('(max-width: 959px)').matches) return window.scrollY;
      return document.getElementById('stage-scroll')?.scrollTop ?? 0;
    };
    window.__scrollSamples.push(read());
    const start = performance.now();
    window.__scrollSampling = true;
    const tick = () => {
      window.__scrollSamples.push(read());
      if (performance.now() - start < durationMs) {
        window.requestAnimationFrame(tick);
      } else {
        window.__scrollSampleEnd = read();
        window.__scrollSampling = false;
      }
    };
    window.requestAnimationFrame(tick);
  }, durationMs);
}

async function readScrollSamples(page) {
  return page.evaluate(() => [...(window.__scrollSamples || []), ...(window.__scrollSampleEnd !== undefined ? [window.__scrollSampleEnd] : [])]);
}

async function readScrollPosition(page) {
  return page.evaluate(() => {
    if (window.matchMedia('(max-width: 959px)').matches) return window.scrollY;
    return document.getElementById('stage-scroll')?.scrollTop ?? 0;
  });
}

function checkForwardScrollSamples(samples, where) {
  if (!samples || samples.length < 2) {
    check(false, `${where}: no scroll samples captured`);
    return;
  }
  const start = samples[0];
  const end = samples[samples.length - 1];
  let worstBack = 0;
  for (let k = 1; k < samples.length; k += 1) {
    worstBack = Math.max(worstBack, samples[k - 1] - samples[k]);
  }
  check(worstBack <= 1.5, `${where}: forward scroll jumped backwards by ${worstBack.toFixed(1)}px (start ${start.toFixed(1)}, end ${end.toFixed(1)})`);
  check(end >= start - 1, `${where}: forward scroll ended above its start (${start.toFixed(1)} -> ${end.toFixed(1)})`);
  if (end - start > 8) {
    const intermediate = samples.filter((v) => v > start + 1 && v < end - 1).length;
    check(intermediate >= 2, `${where}: scroll jumped to the target instead of animating smoothly (${start.toFixed(1)} -> ${end.toFixed(1)}, ${intermediate} intermediate samples)`);
  }
}

/** Walk a whole problem forward, checking incremental state and recording FLIPs. */
async function walkForward(page, problem, { label, mobile = false, shots = {}, after = null } = {}) {
  const total = problem.steps.length;
  let flipCount = 0;
  const flips = [];
  for (let i = 0; i < total; i += 1) {
    await waitForStep(page, i + 1, total);
    await verifyStep(page, problem, i, label, { mobile, shotName: shots[i] || null, animatedBeat: i > 0 });
    if (after) await after(page, i);
    if (i < total - 1) {
      await installBubbleRecorder(page);
      await installScrollSampler(page);
      await page.locator('#btn-next').click();
      await waitForStep(page, i + 2, total);
      const anims = await readBubbleAnimations(page);
      if (anims.length) flipCount += 1;
      flips.push({ from: i + 1, to: i + 2, anims: anims.length, first: anims[0]?.first || '' });
      await page.waitForFunction(() => window.__scrollSampling === false, null, { timeout: 4000 });
      const scrollSamples = await readScrollSamples(page);
      checkForwardScrollSamples(scrollSamples, `${label} ${problem.id} step ${i + 1}->${i + 2}`);
      await page.waitForTimeout(40);
    }
  }
  return { flipCount, flips };
}

// ---------------------------------------------------------------------------
// Desktop pass
// ---------------------------------------------------------------------------

async function desktopPass(browser, base) {
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  attachErrorCollection(page, errors, 'desktop');
  page.setDefaultTimeout(12000);

  // --- Library
  await page.goto(`${base}/solver/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#problem-grid .problem-card');
  const cardIds = await page.locator('.problem-card').evaluateAll((cards) => cards.map((c) => c.dataset.problemId));
  check(cardIds.length === problems.length, `desktop library: expected ${problems.length} cards, got ${cardIds.length}`);
  check(JSON.stringify(cardIds) === JSON.stringify(EXPECTED_LIBRARY_ORDER), `desktop library: card order ${JSON.stringify(cardIds)}`);
  const cards = await page.locator('.problem-card').evaluateAll((els) =>
    els.map((el) => ({ id: el.dataset.problemId, text: el.innerText.replace(/\s+/g, ' ') })),
  );
  for (const problem of problems) {
    const card = cards.find((c) => c.id === problem.id);
    const expectedStats = `${problem.steps.length} steps`;
    const expectedSide = sideWord(problem);
    check(card && card.text.includes(expectedStats), `desktop library: ${problem.id} card missing "${expectedStats}"`);
    check(card && card.text.includes(expectedSide), `desktop library: ${problem.id} card missing "${expectedSide}"`);
    check(card && card.text.includes(`${problem.points} pts`), `desktop library: ${problem.id} card missing "${problem.points} pts"`);
  }
  const libraryText = await page.locator('.library-view').innerText();
  for (const problem of problems) {
    check(libraryText.includes(problem.title), `desktop library: missing problem title "${problem.title}"`);
  }
  check(!/side problems\b/i.test(libraryText), 'desktop library: old "side problems" label still present');
  check(!/Grade\s*[67]/i.test(libraryText), `desktop library: grade labels must not be shown (${libraryText.slice(0, 240)})`);
  check((await page.locator('.filter-btn, #library-filters, .grade-badge, .grade-chip, .empty-state').count()) === 0, 'desktop library: grade filter or grade badges should be removed');
  check(libraryText.includes(`${problems.length} walkthroughs`), 'desktop library: walkthrough count missing');
  await shot(page, 'desktop-library.png', { fullPage: true });

  // --- Deep link + navigation controls + Steps drawer (desktop)
  await page.goto(`${base}/solver/#/lifted-crate/6`, { waitUntil: 'networkidle' });
  await waitForProblem(page, 'lifted-crate');
  await waitForStep(page, 6, 15);
  let info = await verifyStep(page, LIFTED, 5, 'deep-link');
  check(info.sections.length === 4 && info.sections[0].fbdArrows === 2 && info.sections[0].fbdObject, 'deep-link: expected completed FBD in part (a) and all four part headings');
  check(info.railInert && !info.railOpen, 'deep-link: Steps drawer should start closed + inert');

  await page.locator('#btn-prev').click();
  await waitForStep(page, 5, 15);
  info = await inspect(page);
  check(info.totalFbdArrows === 1 && info.hash === '#/lifted-crate/5', 'Previous: should restore FBD with only the tension arrow');
  await page.locator('#btn-next').click();
  await waitForStep(page, 6, 15);
  info = await inspect(page);
  check(info.totalFbdArrows === 2, 'Next: should restore the weight arrow');

  // Keyboard arrows + Space from a non-interactive focus target
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press('ArrowLeft');
  await waitForStep(page, 5, 15);
  await page.keyboard.press('ArrowRight');
  await waitForStep(page, 6, 15);
  info = await inspect(page);
  check(info.status.startsWith('Step 6 of 15'), 'keyboard: ArrowRight did not return to step 6');
  await page.evaluate(() => document.activeElement?.blur());
  await page.keyboard.press(' ');
  await waitForStep(page, 7, 15);

  // Steps drawer: open, focus active item, jump, close, focus Steps toggle
  await page.locator('#steps-toggle').click();
  await page.waitForSelector('#walkthrough.rail-open');
  await page.waitForTimeout(320);
  info = await inspect(page);
  check(info.railOpen && !info.railInert && !info.railBackdropHidden && info.stepsExpanded === 'true', 'drawer: did not open correctly');
  check(info.focusedOutlineActive, 'drawer: focus should move to the active outline item');
  await shot(page, 'desktop-steps-drawer.png');
  await page.locator('#rail-list .rail-item[data-step="7"]').click();
  await waitForStep(page, 8, 15);
  await page.waitForTimeout(500);
  info = await inspect(page);
  check(!info.railOpen && info.railInert && info.railBackdropHidden && info.stepsExpanded === 'false', 'drawer: should close after jumping');
  check(info.focusId === 'steps-toggle', `drawer: focus should return to Steps toggle, got ${info.focusId}`);
  check(JSON.stringify(info.activeOutline) === JSON.stringify([7]), 'drawer jump: active outline mismatch');
  check(info.sections.find((s) => s.part === 'b')?.lines === 3, 'drawer jump: step 8 should show the solved weight in part (b)');
  await verifyStep(page, LIFTED, 7, 'drawer-jump');

  // Escape closes the drawer and restores focus
  await page.locator('#steps-toggle').click();
  await page.waitForSelector('#walkthrough.rail-open');
  await page.waitForTimeout(250);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  info = await inspect(page);
  check(!info.railOpen && info.railInert && info.focusId === 'steps-toggle', 'drawer: Escape should close and restore focus');

  // --- Full Lifted Crate walkthrough
  await page.goto(`${base}/solver/`, { waitUntil: 'networkidle' });
  await page.locator('[data-problem-id="lifted-crate"]').click();
  await waitForProblem(page, 'lifted-crate');
  const liftedShots = {
    0: 'desktop-lifted-01-read.png',
    1: 'desktop-lifted-02-annotate.png',
    2: 'desktop-lifted-03-fbd-object.png',
    3: 'desktop-lifted-04-side-question.png',
    5: 'desktop-lifted-06-fbd.png',
    7: 'desktop-lifted-08-weight.png',
    10: 'desktop-lifted-11-force-equation.png',
    11: 'desktop-lifted-12-side-question-2.png',
    12: 'desktop-lifted-13-rearrange.png',
    13: 'desktop-lifted-14-substitute.png',
    14: 'desktop-lifted-15-final.png',
  };
  const liftedRun = await walkForward(page, LIFTED, {
    label: 'desktop',
    shots: liftedShots,
    after: async (p, i) => {
      const now = await inspect(p);
      if (i === 0) {
        check(now.bubbleContext === 'statement' && now.annotated.length === 0 && now.totalAnnot === 3, 'lifted step 1: statement must begin completely unannotated');
        check(/^g=9\.8\\ \\frac/.test(now.annotationSourceByKey.g), `lifted step 1: unannotated g should read g=9.8 m/s^2 (${now.annotationSourceByKey.g})`);
        check(now.sections.length === 4 && now.sections.every((s) => s.lines === 0 && !s.fbdObject && s.fbdArrows === 0), 'lifted step 1: only the four question headings should be present, with empty bodies');
      }
      if (i === 1) {
        check(now.bubbleContext === 'statement' && now.annotated.length === 3 && now.annotatedAreOversetUnderline, 'lifted step 2: givens should now use overset/underline annotations');
        check(/^\\overset\{g\}\{\\underline\{g=9\.8/.test(now.annotationSourceByKey.g), `lifted step 2: annotated g should use overset/underline (${now.annotationSourceByKey.g})`);
        check(now.sections.length === 4 && now.sections.every((s) => s.lines === 0 && !s.fbdObject && s.fbdArrows === 0), 'lifted step 2: still no work before the diagram starts');
      }
      if (i === 2) check(now.bubbleContext === 'work' && now.sections.length === 4 && now.sections[0].fbdObject && now.totalFbdArrows === 0, 'lifted step 3: solving starts with only the object square in part (a)');
      if (i === 3) check(now.bubbleSide && now.sections[0].fbdArrows === 0 && now.sections[0].fbdObject, 'lifted step 4: side question is bubble-only, FBD unchanged');
      if (i === 4) check(now.totalFbdArrows === 1 && now.totalNewFbdArrows === 1, 'lifted step 5: exactly one new arrow (tension)');
      if (i === 5) check(now.totalFbdArrows === 2 && now.totalNewFbdArrows === 1, 'lifted step 6: exactly one new arrow (weight)');
      if (i === 6) check(now.sections.find((s) => s.part === 'b')?.lines === 1 && now.fboxCount === 0, 'lifted step 7: equation line only, no boxed answer yet');
      if (i === 7) {
        const partB = now.sections.find((s) => s.part === 'b');
        check(partB?.lines === 3 && !/boxed/.test(partB.lineSources[1]) && /boxed/.test(partB.lineSources[2]), 'lifted step 8: weight should show substitution then boxed result');
        check(now.totalNewFbdArrows === 0, 'lifted step 8: FBD arrows must not re-animate');
      }
      if (i === 8) {
        const partC = now.sections.find((s) => s.part === 'c');
        check(now.fboxCount === 1 && partC?.lines === 1, 'lifted step 9: net force equation line only');
        check(partC?.lineSources[0] === 'F_{net}=ma', `lifted step 9: direct path should begin with F_net = ma, got ${partC?.lineSources[0]}`);
        check(
          /direct path/i.test(now.bubbleVisibleText) && /newton's second law/i.test(now.bubbleVisibleText) && /mass and acceleration/i.test(now.bubbleVisibleText),
          `lifted step 9: bubble should state why the direct path applies (${now.bubbleVisibleText})`,
        );
      }
      if (i === 9) check(now.fboxCount === 2 && now.sections.find((s) => s.part === 'c')?.lines === 2, 'lifted step 10: net force should be boxed');
      if (i === 10) {
        const partD = now.sections.find((s) => s.part === 'd');
        check(partD?.lines === 1 && partD.lineSources[0] === 'F_{net}=F_T+F_g' && now.fboxCount === 2, 'lifted step 11: force equation only, no numbers plugged in yet');
        check(now.bubbleSectionPart === 'd', 'lifted step 11: part (d) equation bubble should sit inside part (d)');
        check(
          /individual forces/i.test(now.bubbleVisibleText) && /free-body diagram/i.test(now.bubbleVisibleText) && /part \(c\) gave us the net force/i.test(now.bubbleVisibleText),
          `lifted step 11: bubble should connect the given net force to the individual forces on the FBD (${now.bubbleVisibleText})`,
        );
      }
      if (i === 11) {
        const partD = now.sections.find((s) => s.part === 'd');
        check(now.bubbleSide && now.bubbleSectionPart === 'd' && partD?.lines === 1 && now.fboxCount === 2, 'lifted step 12: side question should sit inside part (d) and add no work');
        check(/tension equal weight/i.test(now.bubbleVisibleText), `lifted step 12: part (d) side question text wrong (${now.bubbleVisibleText})`);
      }
      if (i === 12) {
        const partD = now.sections.find((s) => s.part === 'd');
        check(partD?.lines === 2 && partD.lineSources[1] === 'F_T=F_{net}-F_g', `lifted step 13: expected rearranged equation F_T=F_{net}-F_g (${partD?.lineSources[1]})`);
        check(now.fboxCount === 2, 'lifted step 13: no numbers or final box yet');
      }
      if (i === 13) {
        const partD = now.sections.find((s) => s.part === 'd');
        check(partD?.lines === 4 && partD.lineSources[2] === 'F_T=(24\\ \\mathrm{N})-(-118\\ \\mathrm{N})' && partD.lineSources[3] === 'F_T=24\\ \\mathrm{N}+118\\ \\mathrm{N}', `lifted step 14: expected parenthesized substitution then simplification (${JSON.stringify(partD?.lineSources)})`);
        check(now.fboxCount === 2, 'lifted step 14: no final box yet');
      }
      if (i === 14) {
        check(now.fboxCount === 3 && now.totalLines === 10, `lifted final: expected 3 boxed answers across 10 work lines, got ${now.fboxCount}/${now.totalLines}`);
        const lastSource = now.sections.find((s) => s.part === 'd').lineSources.at(-1);
        check(lastSource === 'F_T=\\boxed{142\\ \\mathrm{N}\\ \\text{upward}}', `lifted final: tension answer source wrong (${lastSource})`);
      }
    },
  });
  check(liftedRun.flipCount >= 8, `desktop lifted: expected at least 8 bubble relocations, got ${liftedRun.flipCount}`);
  const liftFirstMove = liftedRun.flips.find((f) => f.from === 2 && f.to === 3);
  check(liftFirstMove && liftFirstMove.anims >= 1 && /translateY\(-?\d/.test(liftFirstMove.first), `desktop lifted: bubble should glide from statement to work (${JSON.stringify(liftFirstMove)})`);
  check(liftedRun.flips.some((f) => f.from === 6 && f.to === 7 && f.anims >= 1), 'desktop lifted: bubble should glide down when part (b) opens');

  // Finish modal + replay + solved state
  await page.locator('#btn-next').click();
  await page.waitForSelector('.finish-card');
  await page.waitForTimeout(350);
  const finishText = await page.locator('#finish-desc').innerText();
  check(finishText.includes('15 steps') && finishText.includes('2 side questions'), `lifted finish text wrong: "${finishText}"`);
  check((await page.locator('#finish-title').innerText()).includes('Lifted Crate — solved!'), 'lifted finish heading wrong');
  const liftedPrimary = await page.locator('.finish-actions .btn-primary').innerText();
  check(/Back to all problems/i.test(liftedPrimary), `lifted finish: last problem primary action should return to all problems, got "${liftedPrimary}"`);
  check(await page.evaluate(() => (JSON.parse(localStorage.getItem('solver:completed:v1') || '[]')).includes('lifted-crate')), 'lifted finish: completion not stored');
  check((await page.evaluate(() => document.activeElement?.classList.contains('finish-card'))) === true, 'lifted finish: focus should land on dialog');
  await shot(page, 'desktop-lifted-finish.png');
  await page.keyboard.press('Shift+Tab');
  const trapText = await page.evaluate(() => document.activeElement?.textContent?.trim() || '');
  check(trapText.length > 0, 'finish modal: focus trap returned nothing');
  await page.locator('#finish-replay').click();
  await waitForStep(page, 1, 15);
  await page.waitForTimeout(350);
  info = await inspect(page);
  check(!(await page.locator('.finish-card').count()), 'replay: finish modal should close');
  check(info.annotated.length === 0 && info.sections.length === 4 && info.totalLines === 0 && info.bubbleContext === 'statement', 'replay: step 1 should be the clean unannotated statement with empty part headings again');
  check(info.focusId === 'btn-next', `replay: focus should move to enabled Next button, got ${info.focusId}`);
  await verifyStep(page, LIFTED, 0, 'replay');
  await page.locator('#back-to-library').click();
  await page.waitForSelector('.library-view');
  check((await page.locator('[data-problem-id="lifted-crate"]').getAttribute('class')).includes('is-done'), 'library after lifted finish: card should show solved');
  check((await page.locator('[data-problem-id="lifted-crate"] .solved-badge').count()) === 1, 'library after lifted finish: solved badge missing');

  // --- Full Friction walkthrough
  await page.locator('[data-problem-id="friction-net-force"]').click();
  await waitForProblem(page, 'friction-net-force');
  const frictionShots = {
    0: 'desktop-friction-01-read.png',
    1: 'desktop-friction-02-annotate-knowns.png',
    2: 'desktop-friction-03-annotate-goal.png',
    3: 'desktop-friction-04-fbd-object.png',
    5: 'desktop-friction-06-side-question.png',
    7: 'desktop-friction-08-fbd-full.png',
    8: 'desktop-friction-09-vector-sum.png',
    9: 'desktop-friction-10-rearrange.png',
    10: 'desktop-friction-11-substitute.png',
    11: 'desktop-friction-12-interpret-sign.png',
    12: 'desktop-friction-13-final.png',
  };
  const frictionRun = await walkForward(page, FRICTION, {
    label: 'desktop',
    shots: frictionShots,
    after: async (p, i) => {
      const now = await inspect(p);
      const emptySections = (info) => info.sections.length === 2 && info.sections.every((s) => s.lines === 0 && s.fbdArrows === 0 && !s.fbdObject);
      if (i === 0) {
        check(now.bubbleContext === 'statement' && now.annotated.length === 0 && now.totalAnnot === 3, 'friction step 1: statement must begin completely unannotated');
        check(emptySections(now), 'friction step 1: only the two question headings should appear, with empty bodies');
        check(!now.sections.some((s) => /annotate/i.test(s.promptText)), 'friction step 1: annotating must not appear as a question part');
        check(now.sections[0].promptText === 'Draw a free-body diagram of the box.' && now.sections[1].promptText === 'Find the friction force on the box. Give its magnitude and direction.', `friction step 1: question prompts wrong (${now.sections[0].promptText} | ${now.sections[1].promptText})`);
        check(/slides to the right along a level floor/i.test(now.statementVisibleText), `friction step 1: statement should say the box slides right along a level floor (${now.statementVisibleText})`);
        check(!/friction acts|friction points|to the left/i.test(now.statementVisibleText), `friction step 1: statement must not give away friction's direction (${now.statementVisibleText})`);
      }
      if (i === 1) {
        check(now.bubbleContext === 'statement' && now.annotatedInStatement.join(',') === 'push,net' && now.annotatedInPrompts.length === 0, 'friction step 2: only push and net should be annotated in the statement');
        check(emptySections(now), 'friction step 2: annotating must not add work');
      }
      if (i === 2) {
        check(now.bubbleContext === 'statement' && now.annotatedInStatement.join(',') === 'push,net' && now.annotatedInPrompts.join(',') === 'goal', 'friction step 3: the unknown friction force should be annotated inside the part (b) prompt');
        check(now.sections[1].promptText.replace(/\s+/g, ' ').includes('friction force'), `friction step 3: part (b) prompt should still show the annotated unknown (${now.sections[1].promptText})`);
        check(emptySections(now) && now.bubbleAnchor === null, 'friction step 3: still annotating, so no work yet');
        check(/doesn't tell us its direction/i.test(now.bubbleVisibleText), `friction step 3: bubble should note the direction must be figured out (${now.bubbleVisibleText})`);
      }
      if (i === 3) {
        check(now.bubbleContext === 'work' && now.sections.length === 2 && now.sections[0].part === 'a' && now.sections[0].fbdObject && now.totalFbdArrows === 0 && now.sections[1].lines === 0, 'friction step 4: solving starts with part (a) FBD dot, no arrows yet');
      }
      if (i === 4) check(now.totalFbdArrows === 1 && now.totalNewFbdArrows === 1, 'friction step 5: one arrow (push) added');
      if (i === 5) {
        check(now.bubbleSide && now.totalFbdArrows === 1, 'friction step 6: side question adds no work');
        check(/figure it out/i.test(now.bubbleVisibleText) && /friction points left/i.test(now.bubbleVisibleText), `friction step 6: bubble should derive the direction of friction (${now.bubbleVisibleText})`);
      }
      if (i === 6) check(now.totalFbdArrows === 2 && now.totalNewFbdArrows === 1, 'friction step 7: friction arrow added');
      if (i === 7) check(now.totalFbdArrows === 4 && now.totalNewFbdArrows === 2, 'friction step 8: normal + weight arrows added');
      if (i === 8) {
        const eqSection = now.sections[1];
        check(eqSection?.part === 'b' && eqSection.lines === 1 && now.totalNewFbdArrows === 0, 'friction step 9: part (b) vector-sum equation only, FBD stable');
        check(eqSection.lineSources[0] === 'F_{net}=F_{push}+F_f', `friction step 9: equation must be the vector sum, got ${eqSection.lineSources[0]}`);
        check(
          /indirect path/i.test(now.bubbleVisibleText) && /direct path/i.test(now.bubbleVisibleText) && /unavailable/i.test(now.bubbleVisibleText) && /already given/i.test(now.bubbleVisibleText),
          `friction step 9: bubble should explain why the indirect path applies and why F_net = ma is not used (${now.bubbleVisibleText})`,
        );
      }
      if (i === 9) {
        const eqSection = now.sections[1];
        check(eqSection.lines === 2 && eqSection.lineSources[1] === 'F_f=F_{net}-F_{push}', `friction step 10: rearrange for friction before plugging in values, got ${eqSection.lineSources[1]}`);
        check(now.fboxCount === 0, 'friction step 10: no numbers or boxed answer yet');
      }
      if (i === 10) {
        const eqSection = now.sections[1];
        check(eqSection.lines === 3 && eqSection.lineSources[2] === 'F_f=(20\\ \\mathrm{N})-(55\\ \\mathrm{N})=-35\\ \\mathrm{N}', `friction step 11: expected parenthesized substitution giving -35 N (${eqSection.lineSources[2]})`);
        check(now.fboxCount === 0, 'friction step 11: no boxed answer until the sign is interpreted');
      }
      if (i === 11) {
        const eqSection = now.sections[1];
        check(eqSection.lines === 4 && /\\boxed\{35\\ \\mathrm\{N\}\\ \\text\{to the left\}\}/.test(eqSection.lineSources[3]), 'friction step 12: 35 N to the left should be boxed');
        check(now.fboxCount === 1, 'friction step 12: expected 1 boxed answer');
      }
      if (i === 12) {
        const eqSection = now.sections[1];
        const sources = eqSection.lineSources;
        check(eqSection.lines === 6, `friction final: expected 6 work lines, got ${eqSection.lines}`);
        check(sources[4] === '\\text{Check: }F_{push}+F_f=(55\\ \\mathrm{N})+(-35\\ \\mathrm{N})', `friction final: signed check line wrong (${sources[4]})`);
        check(sources[5] === '\\qquad\\quad=20\\ \\mathrm{N}\\ \\text{to the right}\\ \\checkmark', `friction final: check result line wrong (${sources[5]})`);
        check(now.totalLines === 6 && now.fboxCount === 1, 'friction final: expected 6 work lines and 1 boxed answer');
      }
    },
  });
  check(frictionRun.flipCount >= 5, `desktop friction: expected at least 5 bubble relocations, got ${frictionRun.flipCount}`);
  const frictionFirstMove = frictionRun.flips.find((f) => f.from === 3 && f.to === 4);
  check(frictionFirstMove && frictionFirstMove.anims >= 1, 'desktop friction: bubble should glide from statement into part (a)');
  check(frictionRun.flips.some((f) => f.from === 8 && f.to === 9 && f.anims >= 1), 'desktop friction: bubble should glide down when part (b) opens');

  await page.locator('#btn-next').click();
  await page.waitForSelector('.finish-card');
  await page.waitForTimeout(350);
  const frictionFinish = await page.locator('#finish-desc').innerText();
  check(frictionFinish.includes('13 steps') && frictionFinish.includes('1 side question'), `friction finish text wrong: "${frictionFinish}"`);
  await shot(page, 'desktop-friction-finish.png');
  await page.locator('.finish-actions a[href="#/"]').click();
  await page.waitForSelector('.library-view');
  check((await page.locator('[data-problem-id="friction-net-force"]').getAttribute('class')).includes('is-done'), 'library after friction finish: card should be solved');
  const solvedIds = await page.evaluate(() => JSON.parse(localStorage.getItem('solver:completed:v1') || '[]'));
  check(solvedIds.includes('lifted-crate') && solvedIds.includes('friction-net-force'), `completed storage wrong: ${JSON.stringify(solvedIds)}`);
  await shot(page, 'desktop-library-solved.png', { fullPage: true });

  // --- Full Mass, Weight & Inertia walkthrough
  await page.locator('[data-problem-id="mass-weight-inertia"]').click();
  await waitForProblem(page, 'mass-weight-inertia');
  const massShots = {
    0: 'desktop-mass-01-read.png',
    1: 'desktop-mass-02-annotate.png',
    3: 'desktop-mass-04-weight.png',
    4: 'desktop-mass-05-explain.png',
    6: 'desktop-mass-07-side-question.png',
    7: 'desktop-mass-08-acceleration.png',
    8: 'desktop-mass-09-final.png',
  };
  const massRun = await walkForward(page, MASS, {
    label: 'desktop',
    shots: massShots,
    after: async (p, i) => {
      const now = await inspect(p);
      const emptySections = (info) =>
        info.sections.length === 4 && info.sections.every((s) => s.lines === 0 && s.texts === 0 && s.fbdArrows === 0 && !s.fbdObject);
      if (i === 0) {
        check(now.bubbleContext === 'statement' && now.annotated.length === 0 && now.totalAnnot === 2, 'mass step 1: statement must begin completely unannotated');
        check(now.annotatedInStatement.length === 0 && emptySections(now), 'mass step 1: four question headings should be empty, nothing annotated yet');
        check(
          now.sections[0].promptText === "Calculate the student's weight." &&
            now.sections[1].promptText === 'Explain the difference between mass and weight.' &&
            now.sections[2].promptText === 'A 2 kg ball and a 10 kg ball are dropped from the same height in free fall (air resistance is negligible). Compare their accelerations.' &&
            now.sections[3].promptText === 'Why does a passenger in a bus lurch forward when the bus stops?',
          `mass step 1: question prompts wrong (${now.sections.map((s) => s.promptText).join(' | ')})`,
        );
        check(/A student has a mass of\s*60\s*kg\s*on Earth\.\s*Use\s*g\s*=\s*9\.8/i.test(now.statementVisibleText), `mass step 1: statement text wrong (${now.statementVisibleText})`);
      }
      if (i === 1) {
        check(now.bubbleContext === 'statement' && now.annotated.join(',') === 'mass,gravity', `mass step 2: annotated ${JSON.stringify(now.annotated)}`);
        check(now.annotatedInStatement.join(',') === 'mass,gravity' && now.annotatedInPrompts.length === 0, 'mass step 2: both givens should be annotated in the statement only');
        check(now.annotationSourceByKey.mass === '\\overset{m}{\\underline{60\\ \\mathrm{kg}}}', `mass step 2: mass annotation source wrong (${now.annotationSourceByKey.mass})`);
        check(/^\\overset\{g\}\{\\underline\{g=9\.8/.test(now.annotationSourceByKey.gravity), `mass step 2: gravity annotation source wrong (${now.annotationSourceByKey.gravity})`);
        check(emptySections(now), 'mass step 2: annotating must not add work');
      }
      if (i === 2) {
        const partA = now.sections.find((s) => s.part === 'a');
        check(now.bubbleContext === 'work' && partA?.lines === 1 && partA.lineSources[0] === 'F_g=mg', 'mass step 3: weight equation F_g = mg only');
      }
      if (i === 3) {
        const partA = now.sections.find((s) => s.part === 'a');
        check(partA?.lines === 3, `mass step 4: expected 3 part (a) work lines, got ${partA?.lines}`);
        check(partA?.lineSources[1] === 'F_g=(60\\ \\mathrm{kg})\\left(9.8\\ \\frac{\\mathrm{m}}{\\mathrm{s^2}}\\right)', `mass step 4: weight substitution wrong (${partA?.lineSources[1]})`);
        check(partA?.lineSources[2] === 'F_g=\\boxed{588\\ \\mathrm{N}\\ \\text{downward}}', `mass step 4: boxed weight answer wrong (${partA?.lineSources[2]})`);
        check(now.fboxCount === 1, 'mass step 4: expected one boxed answer');
      }
      if (i === 4) {
        const partB = now.sections.find((s) => s.part === 'b');
        check(partB?.lines === 0 && partB?.texts === 2, `mass step 5: expected two concise written answer lines in part (b), got ${partB?.texts}`);
        check(partB?.textSources.some((t) => /Mass is the amount of matter/.test(t)), 'mass step 5: mass written answer missing');
        check(partB?.textSources.some((t) => /Weight is the gravitational force/.test(t)), 'mass step 5: weight written answer missing');
        check(/amount of matter/i.test(now.bubbleVisibleText) && /gravitational force/i.test(now.bubbleVisibleText), 'mass step 5: bubble should explain mass and weight');
        check(now.fboxCount === 1, 'mass step 5: written answers must not add boxes');
      }
      if (i === 5) {
        const partC = now.sections.find((s) => s.part === 'c');
        check(partC?.lines === 1 && partC.lineSources[0] === 'F_{net}=F_g', `mass step 6: free-fall net force should be F_net = F_g (${partC?.lineSources[0]})`);
        check(/indirect path/i.test(now.bubbleVisibleText) && /gravity is the only force/i.test(now.bubbleVisibleText), `mass step 6: bubble should choose the indirect path because only gravity acts (${now.bubbleVisibleText})`);
      }
      if (i === 6) {
        const partC = now.sections.find((s) => s.part === 'c');
        check(now.bubbleSide && partC?.lines === 1 && now.totalLines === 4, 'mass step 7: side question adds no work');
        check(/falls faster/i.test(now.bubbleVisibleText) && /inertia/i.test(now.bubbleVisibleText), `mass step 7: side question should address weight vs. inertia (${now.bubbleVisibleText})`);
      }
      if (i === 7) {
        const partC = now.sections.find((s) => s.part === 'c');
        check(partC?.lines === 4, `mass step 8: expected 4 part (c) work lines, got ${partC?.lines}`);
        check(partC?.lineSources[1] === 'ma=mg', `mass step 8: ma = mg line wrong (${partC?.lineSources[1]})`);
        check(partC?.lineSources[2] === 'a=g', `mass step 8: a = g must be its own separate line (${partC?.lineSources[2]})`);
        check(partC?.lineSources[3] === 'a=\\boxed{9.8\\ \\frac{\\mathrm{m}}{\\mathrm{s^2}}\\ \\text{downward for both}}', `mass step 8: boxed acceleration answer wrong (${partC?.lineSources[3]})`);
        check(now.fboxCount === 2, 'mass step 8: expected two boxed answers');
        check(
          /newton's second law on the left/i.test(now.bubbleVisibleText) &&
            /weight on the right/i.test(now.bubbleVisibleText) &&
            /divide both sides/i.test(now.bubbleVisibleText) &&
            /mass cancels/i.test(now.bubbleVisibleText) &&
            /same acceleration/i.test(now.bubbleVisibleText),
          `mass step 8: bubble should explain Newton's second law and the mass cancellation (${now.bubbleVisibleText})`,
        );
      }
      if (i === 8) {
        const partD = now.sections.find((s) => s.part === 'd');
        check(partD?.lines === 0 && partD?.texts === 1, `mass step 9: part (d) should have one concise written answer, got ${partD?.texts}`);
        check(/No net horizontal force acts on the passenger/.test(partD?.textSources[0] || '') && /inertia/.test(partD?.textSources[0] || ''), `mass step 9: bus passenger answer wrong (${partD?.textSources[0]})`);
        const totalTexts = now.sections.reduce((n, s) => n + s.texts, 0);
        check(now.fboxCount === 2 && now.totalLines === 7 && totalTexts === 3, `mass final: expected 7 math lines, 3 written answer lines, and 2 boxes, got ${now.totalLines}/${totalTexts}/${now.fboxCount}`);
      }
    },
  });
  check(massRun.flipCount >= 4, `desktop mass: expected at least 4 bubble relocations, got ${massRun.flipCount}`);
  const massFirstMove = massRun.flips.find((f) => f.from === 2 && f.to === 3);
  check(massFirstMove && massFirstMove.anims >= 1, 'desktop mass: bubble should glide from statement into part (a)');

  await page.locator('#btn-next').click();
  await page.waitForSelector('.finish-card');
  await page.waitForTimeout(350);
  const massFinish = await page.locator('#finish-desc').innerText();
  check(massFinish.includes('9 steps') && massFinish.includes('1 side question'), `mass finish text wrong: "${massFinish}"`);
  check((await page.locator('#finish-title').innerText()).includes('Mass, Weight & Inertia — solved!'), 'mass finish heading wrong');
  await shot(page, 'desktop-mass-finish.png');
  await page.locator('.finish-actions a[href="#/"]').click();
  await page.waitForSelector('.library-view');
  check((await page.locator('[data-problem-id="mass-weight-inertia"]').getAttribute('class')).includes('is-done'), 'library after mass finish: card should be solved');

  // --- Full Hanging Sign walkthrough
  await page.locator('[data-problem-id="hanging-sign"]').click();
  await waitForProblem(page, 'hanging-sign');
  const signShots = {
    0: 'desktop-sign-01-read.png',
    1: 'desktop-sign-02-annotate.png',
    2: 'desktop-sign-03-fbd-object.png',
    3: 'desktop-sign-04-side-question.png',
    4: 'desktop-sign-05-first-arrow.png',
    5: 'desktop-sign-06-second-arrow.png',
    6: 'desktop-sign-07-third-arrow.png',
    7: 'desktop-sign-08-fbd-full.png',
    8: 'desktop-sign-09-weight-equation.png',
    10: 'desktop-sign-11-direct-path.png',
    11: 'desktop-sign-12-individual-forces.png',
    12: 'desktop-sign-13-rearrange.png',
    13: 'desktop-sign-14-substitute.png',
    14: 'desktop-sign-15-final.png',
  };
  const signRun = await walkForward(page, SIGN, {
    label: 'desktop',
    shots: signShots,
    after: async (p, i) => {
      const now = await inspect(p);
      const emptySections = (info) =>
        info.sections.length === 3 && info.sections.every((s) => s.lines === 0 && s.texts === 0 && s.fbdArrows === 0 && !s.fbdObject);
      if (i === 0) {
        check(now.bubbleContext === 'statement' && now.annotated.length === 0 && now.totalAnnot === 4, 'sign step 1: statement must begin completely unannotated');
        check(now.annotatedInStatement.length === 0 && emptySections(now), 'sign step 1: three question headings should be empty, nothing annotated yet');
        check(
          /A uniform\s*30\s*kg\s*sign hangs at rest from three identical vertical ropes attached at equal spacing\.\s*Use\s*g\s*=\s*9\.8/i.test(now.statementVisibleText),
          `sign step 1: statement wording wrong (${now.statementVisibleText})`,
        );
        check(
          now.sections[0].promptText === 'Draw a free-body diagram of the sign. Label each force.' &&
            now.sections[1].promptText === 'Calculate the weight of the sign. Give its magnitude and direction.' &&
            now.sections[2].promptText === 'Calculate the tension in each rope.',
          `sign step 1: question prompts wrong (${now.sections.map((s) => s.promptText).join(' | ')})`,
        );
      }
      if (i === 1) {
        check(now.bubbleContext === 'statement' && now.annotated.join(',') === 'm,rest,rope,g', `sign step 2: annotated ${JSON.stringify(now.annotated)}`);
        check(now.annotatedInStatement.join(',') === 'm,rest,rope,g' && now.annotatedInPrompts.length === 0, 'sign step 2: givens, including rope tension, should be annotated in the statement only');
        check(now.annotationSourceByKey.rest === '\\overset{a=0}{\\underline{\\text{at rest}}}', `sign step 2: "at rest" annotation source wrong (${now.annotationSourceByKey.rest})`);
        check(now.annotationSourceByKey.rope === '\\overset{F_T}{\\underline{\\text{ropes}}}', `sign step 2: rope annotation should label rope(s) with F_T (${now.annotationSourceByKey.rope})`);
        check(now.annotationSourceByKey.m === '\\overset{m}{\\underline{30\\ \\mathrm{kg}}}', `sign step 2: mass annotation source wrong (${now.annotationSourceByKey.m})`);
        check(/^\\overset\{g\}\{\\underline\{g=9\.8/.test(now.annotationSourceByKey.g), `sign step 2: gravity annotation source wrong (${now.annotationSourceByKey.g})`);
        check(emptySections(now), 'sign step 2: annotating must not add work');
      }
      if (i === 2) {
        check(now.bubbleContext === 'work' && now.sections[0].fbdObject && now.totalFbdArrows === 0, 'sign step 3: solving starts with only the object square in part (a)');
        check(now.sections[0].fbdAria === 'Free-body diagram started with a square for the object.', `sign step 3: initial FBD aria wrong (${now.sections[0].fbdAria})`);
        check(now.sections.slice(1).every((s) => s.lines === 0 && s.texts === 0 && !s.fbdObject), 'sign step 3: parts (b) and (c) should still be empty');
      }
      if (i === 3) {
        check(now.bubbleSide && now.sections[0].fbdObject && now.totalFbdArrows === 0, 'sign step 4: side question is bubble-only, FBD unchanged');
        check(/symmetry/i.test(now.bubbleVisibleText) && /equal/i.test(now.bubbleVisibleText), `sign step 4: side question should explain equal tensions by symmetry (${now.bubbleVisibleText})`);
      }
      if (i >= 4 && i <= 7) {
        const arrows = i - 3;
        check(
          now.totalFbdArrows === arrows && now.totalNewFbdArrows === 1 && now.sections[0].fbdObject,
          `sign step ${i + 1}: expected ${arrows} arrows with exactly one new arrow, got ${now.totalFbdArrows}/${now.totalNewFbdArrows}`,
        );
      }
      if (i === 4) check(/center rope/i.test(now.bubbleVisibleText), `sign step 5: bubble should introduce the center rope's tension (${now.bubbleVisibleText})`);
      if (i === 5) check(/left rope/i.test(now.bubbleVisibleText) && /equal-length/i.test(now.bubbleVisibleText), `sign step 6: bubble should add the left rope's equal tension (${now.bubbleVisibleText})`);
      if (i === 6) check(/right/i.test(now.bubbleVisibleText) && /equal-length/i.test(now.bubbleVisibleText), `sign step 7: bubble should add the third rope's equal tension (${now.bubbleVisibleText})`);
      if (i === 7) {
        const partA = now.sections[0];
        const obj = partA.fbdObjectBox;
        const geo = partA.fbdArrowGeometry;
        const tensions = geo.filter((a) => a.dir === 'up');
        const weight = geo.find((a) => a.dir === 'down');
        check(partA.fbdAria === 'Free-body diagram. Forces: F T up, F T up, F T up, F g down.', `sign step 8: FBD labels/directions wrong (${partA.fbdAria})`);
        check(tensions.length === 3 && tensions.every((a) => a.label === 'F_T' && Math.abs(a.x1 - a.x2) < 0.01 && Math.abs(a.y1 - obj.y) < 0.15), `sign step 8: all three F_T arrows must be vertical and attached to the top edge of the sign (${JSON.stringify(tensions)})`);
        check(new Set(tensions.map((a) => a.x1.toFixed(1))).size === 3, `sign step 8: the three tension arrows need distinct top-edge attachment points (${JSON.stringify(tensions.map((a) => a.x1))})`);
        check(weight && weight.label === 'F_g' && Math.abs(weight.x1 - (obj.x + obj.w / 2)) < 0.15 && Math.abs(weight.y1 - (obj.y + obj.h)) < 0.15, `sign step 8: weight must attach to the bottom center of the sign (${JSON.stringify(weight)})`);
        const tensionLen = tensions[0] ? tensions[0].y1 - tensions[0].tipY : 0;
        const weightLen = weight ? weight.tipY - weight.y1 : 0;
        check(weightLen > tensionLen * 2.5, `sign step 8: weight arrow should be about three times one tension arrow (${weightLen} vs ${tensionLen})`);
        check(/share that load equally/i.test(now.bubbleVisibleText) && /longer than a single tension arrow/i.test(now.bubbleVisibleText), `sign step 8: bubble should explain the weight arrow is longer than one tension (${now.bubbleVisibleText})`);
      }
      if (i === 8) {
        const partB = now.sections.find((s) => s.part === 'b');
        check(partB?.lines === 1 && partB.lineSources[0] === 'F_g=mg' && now.fboxCount === 0, 'sign step 9: weight equation F_g = mg only');
      }
      if (i === 9) {
        const partB = now.sections.find((s) => s.part === 'b');
        check(partB?.lines === 3, `sign step 10: expected 3 part (b) work lines, got ${partB?.lines}`);
        check(partB?.lineSources[1] === 'F_g=(30\\ \\mathrm{kg})\\left(9.8\\ \\frac{\\mathrm{m}}{\\mathrm{s^2}}\\right)', `sign step 10: weight substitution wrong (${partB?.lineSources[1]})`);
        check(partB?.lineSources[2] === 'F_g=\\boxed{294\\ \\mathrm{N}\\ \\text{downward}}', `sign step 10: boxed weight answer wrong (${partB?.lineSources[2]})`);
        check(now.fboxCount === 1, 'sign step 10: expected one boxed answer');
      }
      if (i === 10) {
        const partC = now.sections.find((s) => s.part === 'c');
        check(partC?.lines === 1 && partC.lineSources[0] === 'F_{net}=ma=0\\ \\mathrm{N}' && now.fboxCount === 1, `sign step 11: direct path should be F_net = ma = 0 N (${partC?.lineSources[0]})`);
        check(
          /direct path/i.test(now.bubbleVisibleText) && /acceleration is zero/i.test(now.bubbleVisibleText) && /mass and acceleration are both known/i.test(now.bubbleVisibleText),
          `sign step 11: bubble should choose the direct path because the sign is at rest (${now.bubbleVisibleText})`,
        );
      }
      if (i === 11) {
        const partC = now.sections.find((s) => s.part === 'c');
        check(partC?.lines === 2 && partC.lineSources[1] === 'F_{net}=3F_T+F_g' && now.fboxCount === 1, `sign step 12: individual-force equation should be F_net = 3F_T + F_g (${partC?.lineSources[1]})`);
        check(
          /individual forces/i.test(now.bubbleVisibleText) && /free-body diagram/i.test(now.bubbleVisibleText) && /three equal upward tensions/i.test(now.bubbleVisibleText),
          `sign step 12: bubble should connect the FBD to the three equal tensions (${now.bubbleVisibleText})`,
        );
      }
      if (i === 12) {
        const partC = now.sections.find((s) => s.part === 'c');
        check(partC?.lines === 4 && partC.lineSources[2] === '3F_T=F_{net}-F_g' && partC.lineSources[3] === 'F_T=\\frac{F_{net}-F_g}{3}', `sign step 13: rearrange-before-substitute lines wrong (${JSON.stringify(partC?.lineSources)})`);
        check(now.fboxCount === 1, 'sign step 13: no numbers or final box yet');
      }
      if (i === 13) {
        const partC = now.sections.find((s) => s.part === 'c');
        check(partC?.lines === 5 && partC.lineSources[4] === 'F_T=\\frac{(0\\ \\mathrm{N})-(-294\\ \\mathrm{N})}{3}', `sign step 14: expected parenthesized signed substitution (${partC?.lineSources[4]})`);
        check(now.fboxCount === 1, 'sign step 14: no final box until simplified');
      }
      if (i === 14) {
        const partC = now.sections.find((s) => s.part === 'c');
        check(partC?.lines === 6 && partC.lineSources[5] === 'F_T=\\frac{294\\ \\mathrm{N}}{3}=\\boxed{98\\ \\mathrm{N}\\ \\text{upward}}', `sign final: tension answer wrong (${partC?.lineSources[5]})`);
        check(now.fboxCount === 2 && now.totalLines === 9, `sign final: expected 9 work lines and 2 boxes, got ${now.totalLines}/${now.fboxCount}`);
        check(/balances the/i.test(now.bubbleVisibleText) && /stays at rest/i.test(now.bubbleVisibleText), `sign final: bubble should check the 294 N balance (${now.bubbleVisibleText})`);
      }
    },
  });
  check(signRun.flipCount >= 8, `desktop sign: expected at least 8 bubble relocations, got ${signRun.flipCount}`);
  const signFirstMove = signRun.flips.find((f) => f.from === 2 && f.to === 3);
  check(signFirstMove && signFirstMove.anims >= 1, 'desktop sign: bubble should glide from statement into part (a)');

  await page.locator('#btn-next').click();
  await page.waitForSelector('.finish-card');
  await page.waitForTimeout(350);
  const signFinish = await page.locator('#finish-desc').innerText();
  check(signFinish.includes('15 steps') && signFinish.includes('1 side question'), `sign finish text wrong: "${signFinish}"`);
  check((await page.locator('#finish-title').innerText()).includes('Hanging Sign — solved!'), 'sign finish heading wrong');
  await shot(page, 'desktop-sign-finish.png');
  const signPrimary = await page.locator('.finish-actions .btn-primary').innerText();
  check(/Next: Mass, Weight & Inertia/i.test(signPrimary), `sign finish: primary action should lead to Mass, Weight & Inertia, got "${signPrimary}"`);
  await page.locator('.finish-actions a[href="#/"]').click();
  await page.waitForSelector('.library-view');
  const fourSolved = await page.evaluate(() => JSON.parse(localStorage.getItem('solver:completed:v1') || '[]'));
  for (const id of ['lifted-crate', 'friction-net-force', 'mass-weight-inertia', 'hanging-sign']) {
    check(fourSolved.includes(id), `completed storage missing ${id}: ${JSON.stringify(fourSolved)}`);
    const cls = await page.locator(`[data-problem-id="${id}"]`).getAttribute('class');
    check(cls.includes('is-done'), `library after first four finishes: ${id} card should be solved`);
  }
  check((await page.locator('.solved-badge').count()) === 4, 'library after first four finishes: four cards should show solved badges');

  // --- New problems: desktop detailed walkthroughs ---------------------------
  await desktopNewProblems(page, base);
  await desktopKinProblems(page);

  await context.close();
  return errors;
}

// ---------------------------------------------------------------------------
// Desktop detailed checks for Elevator, Friction Coefficients, Gravitation,
// and Moments
// ---------------------------------------------------------------------------

async function finishAndReturnToLibrary(page, { steps, side, title, shotName = null }) {
  await page.locator('#btn-next').click();
  await page.waitForSelector('.finish-card');
  await page.waitForTimeout(350);
  const desc = await page.locator('#finish-desc').innerText();
  check(desc.includes(`${steps} steps`) && desc.includes(side), `finish text wrong for ${title}: "${desc}"`);
  check((await page.locator('#finish-title').innerText()).includes(`${title} — solved!`), `${title} finish heading wrong`);
  if (shotName) await shot(page, shotName);
  const solved = await page.locator(`#finish-title`).innerText();
  const nextProblem = problems[problems.findIndex((p) => `${p.title} — solved!` === solved) + 1];
  if (nextProblem) {
    const primary = await page.locator('.finish-actions .btn-primary').innerText();
    check(primary.includes(`Next: ${nextProblem.title}`), `${title} finish: primary action should lead to Next: ${nextProblem.title}, got "${primary}"`);
    await page.locator('.finish-actions a[href="#/"]').click();
  } else {
    const primary = await page.locator('.finish-actions .btn-primary').innerText();
    check(/Back to all problems/i.test(primary), `${title} finish: last problem should return to all problems, got "${primary}"`);
    await page.locator('.finish-actions .btn-primary').click();
  }
  await page.waitForSelector('.library-view');
  const id = problems.find((p) => p.title === title).id;
  check((await page.locator(`[data-problem-id="${id}"]`).getAttribute('class')).includes('is-done'), `library after ${title} finish: card should be solved`);
}

async function desktopNewProblems(page, base) {
  // --- Elevator Scale
  await page.locator('[data-problem-id="elevator-scale"]').click();
  await waitForProblem(page, 'elevator-scale');
  const elevatorShots = {
    0: 'desktop-elevator-01-read.png',
    1: 'desktop-elevator-02-annotate.png',
    3: 'desktop-elevator-04-weight.png',
    5: 'desktop-elevator-06-net-force.png',
    6: 'desktop-elevator-07-forces.png',
    7: 'desktop-elevator-08-side-question.png',
    8: 'desktop-elevator-09-rearrange.png',
    9: 'desktop-elevator-10-substitute.png',
    10: 'desktop-elevator-11-final.png',
  };
  const elevatorRun = await walkForward(page, ELEVATOR, {
    label: 'desktop',
    shots: elevatorShots,
    after: async (p, i) => {
      const now = await inspect(p);
      if (i === 0) {
        check(now.bubbleContext === 'statement' && now.annotated.length === 0 && now.totalAnnot === 4, 'elevator step 1: statement must begin clean and unannotated');
        check(now.sections.length === 3 && now.sections.every((s) => s.lines === 0 && s.texts === 0 && !s.fbdObject), 'elevator step 1: three empty question headings expected');
        check(
          now.sections[0].promptText === "Calculate the student's weight." &&
            now.sections[1].promptText === 'Calculate the net force on the student.' &&
            now.sections[2].promptText === 'Calculate the normal force that the student exerts on the elevator floor.',
          `elevator step 1: prompts wrong (${now.sections.map((s) => s.promptText).join(' | ')})`,
        );
        check(/70\s*kg.*1\.2.*9\.8/i.test(now.statementVisibleText), `elevator step 1: statement text wrong (${now.statementVisibleText})`);
      }
      if (i === 1) {
        check(now.bubbleContext === 'statement' && now.annotated.join(',') === 'm,a,g,normal', `elevator step 2: annotated ${JSON.stringify(now.annotated)}`);
        check(now.annotatedInStatement.join(',') === 'm,a,g' && now.annotatedInPrompts.join(',') === 'normal', `elevator step 2: givens and unknown annotation locations wrong (${now.annotatedInStatement} / ${now.annotatedInPrompts})`);
        check(now.annotationSourceByKey.normal === '\\overset{F_N}{\\underline{\\text{normal force}}}', `elevator step 2: normal force goal annotation wrong (${now.annotationSourceByKey.normal})`);
        check(now.sections.every((s) => s.lines === 0 && s.texts === 0), 'elevator step 2: annotating must not add work');
      }
      if (i === 3) {
        const a = now.sections.find((s) => s.part === 'a');
        check(a?.lines === 3 && a.lineSources[2] === 'F_g=\\boxed{686\\ \\mathrm{N}\\ \\text{downward}}' && now.fboxCount === 1, 'elevator step 4: weight calculation or box wrong');
      }
      if (i === 4) {
        const b = now.sections.find((s) => s.part === 'b');
        check(b?.lines === 1 && b.lineSources[0] === 'F_{net}=ma' && now.fboxCount === 1, 'elevator step 5: direct net-force equation F_net = ma only');
        check(/direct path/i.test(now.bubbleVisibleText) && /mass and upward acceleration are both given/i.test(now.bubbleVisibleText), `elevator step 5: bubble should state why direct path applies (${now.bubbleVisibleText})`);
      }
      if (i === 5) {
        const b = now.sections.find((s) => s.part === 'b');
        check(b?.lines === 2 && b.lineSources[1] === 'F_{net}=(70\\ \\mathrm{kg})\\left(1.2\\ \\frac{\\mathrm{m}}{\\mathrm{s^2}}\\right)=\\boxed{84\\ \\mathrm{N}\\ \\text{upward}}' && now.fboxCount === 2, `elevator step 6: net force calculation wrong (${b?.lineSources[1]})`);
      }
      if (i === 6) {
        const c = now.sections.find((s) => s.part === 'c');
        check(c?.lines === 1 && c.lineSources[0] === 'F_{net}=F_N+F_g' && now.bubbleSectionPart === 'c', `elevator step 7: individual-force equation wrong (${c?.lineSources[0]})`);
        check(/part \(b\) gave us the net force/i.test(now.bubbleVisibleText) && /individual forces/i.test(now.bubbleVisibleText), `elevator step 7: bubble should connect part (b) net force to individual forces (${now.bubbleVisibleText})`);
      }
      if (i === 7) {
        const c = now.sections.find((s) => s.part === 'c');
        check(now.bubbleSide && now.bubbleSectionPart === 'c' && c?.lines === 1 && now.fboxCount === 2, 'elevator step 8: side question should sit inside part (c) and add no work');
        check(/normal force/i.test(now.bubbleVisibleText) && /greater than/i.test(now.bubbleVisibleText), `elevator step 8: side question should explain the scale reading (${now.bubbleVisibleText})`);
      }
      if (i === 8) {
        const c = now.sections.find((s) => s.part === 'c');
        check(c?.lines === 2 && c.lineSources[1] === 'F_N=F_{net}-F_g' && now.fboxCount === 2, `elevator step 9: rearrange for normal force wrong (${c?.lineSources[1]})`);
      }
      if (i === 9) {
        const c = now.sections.find((s) => s.part === 'c');
        check(c?.lines === 4 && c.lineSources[2] === 'F_N=(84\\ \\mathrm{N})-(-686\\ \\mathrm{N})' && c.lineSources[3] === 'F_N=84\\ \\mathrm{N}+686\\ \\mathrm{N}', `elevator step 10: substitute lines wrong (${JSON.stringify(c?.lineSources)})`);
      }
      if (i === 10) {
        const c = now.sections.find((s) => s.part === 'c');
        check(c?.lines === 6 && c.lineSources[4] === 'F_N=84\\ \\mathrm{N}+686\\ \\mathrm{N}=770\\ \\mathrm{N}\\ \\text{upward}' && c.lineSources[5] === '\\boxed{770\\ \\mathrm{N}\\ \\text{downward on the floor}}', `elevator final: part (c) lines wrong (${JSON.stringify(c?.lineSources)})`);
        check(now.fboxCount === 3 && now.totalLines === 11, `elevator final: expected 11 lines and 3 boxes, got ${now.totalLines}/${now.fboxCount}`);
        check(/newton's third law/i.test(now.bubbleVisibleText) && /same magnitude/i.test(now.bubbleVisibleText), `elevator final: bubble should apply Newton's third law (${now.bubbleVisibleText})`);
      }
    },
  });
  check(elevatorRun.flipCount >= 5, `desktop elevator: expected at least 5 bubble relocations, got ${elevatorRun.flipCount}`);
  await finishAndReturnToLibrary(page, { steps: 11, side: '1 side question', title: 'Elevator Scale', shotName: 'desktop-elevator-finish.png' });

  // --- Friction Coefficients
  await page.locator('[data-problem-id="friction-coefficients"]').click();
  await waitForProblem(page, 'friction-coefficients');
  const coeffShots = {
    0: 'desktop-coeff-01-read.png',
    1: 'desktop-coeff-02-annotate.png',
    2: 'desktop-coeff-03-describe.png',
    3: 'desktop-coeff-04-weight.png',
    4: 'desktop-coeff-05-balance.png',
    5: 'desktop-coeff-06-normal.png',
    7: 'desktop-coeff-08-muk.png',
    9: 'desktop-coeff-10-mus.png',
    10: 'desktop-coeff-11-new-weight.png',
    11: 'desktop-coeff-12-new-balance.png',
    12: 'desktop-coeff-13-new-normal.png',
    13: 'desktop-coeff-14-side-question.png',
    15: 'desktop-coeff-16-new-kinetic.png',
    17: 'desktop-coeff-18-final.png',
  };
  const coeffRun = await walkForward(page, COEFF, {
    label: 'desktop',
    shots: coeffShots,
    after: async (p, i) => {
      const now = await inspect(p);
      const part = (id) => now.sections.find((s) => s.part === id);
      const noBannedNormalRoute = () => !now.sections.some((s) => s.lineSources.some((src) => src.includes('F_{net,y}') || src.includes('F_N=mg')));
      if (i === 0) {
        check(now.bubbleContext === 'statement' && now.annotated.length === 0 && now.totalAnnot === 5 && now.sections.length === 5, 'coeff step 1: clean unannotated start with five sections and five annotations expected');
        check(/50\s*kg.*245.*294.*9\.8/i.test(now.statementVisibleText), `coeff step 1: statement wrong (${now.statementVisibleText})`);
        const prompts = now.sections.map((s) => s.promptText);
        check(
          prompts[0] === 'Describe the difference between static friction and kinetic friction.' &&
            prompts[1] === 'Calculate the normal force on the crate. The normal force balances the weight.' &&
            prompts[2] === 'Calculate the coefficient of kinetic friction.' &&
            prompts[3] === 'Calculate the coefficient of maximum static friction.' &&
            prompts[4] === 'What would the maximum static friction and kinetic friction be if 25 kg of material were added to the crate?',
          `coeff step 1: prompts wrong (${prompts.join(' | ')})`,
        );
      }
      if (i === 1) {
        check(now.bubbleContext === 'statement' && now.annotated.join(',') === 'm,fk,smax,g,normal', `coeff step 2: annotation order wrong (${JSON.stringify(now.annotated)})`);
        check(now.annotatedInStatement.join(',') === 'm,fk,smax,g' && now.annotatedInPrompts.join(',') === 'normal', `coeff step 2: annotation locations wrong (${now.annotatedInStatement} / ${now.annotatedInPrompts})`);
        check(now.annotationSourceByKey.normal === '\\overset{F_N}{\\underline{\\text{normal force}}}', `coeff step 2: normal-force annotation wrong (${now.annotationSourceByKey.normal})`);
        check(now.sections.every((s) => s.lines === 0 && s.texts === 0), 'coeff step 2: annotating must not add work');
      }
      if (i === 2) {
        const a = part('a');
        check(a?.texts === 2 && a?.lines === 0 && a.textSources[0].includes('Static friction acts when the crate is at rest') && a.textSources[1].includes('Kinetic friction acts when the crate is sliding'), 'coeff step 3: part (a) written answers missing');
        check(/static friction/i.test(now.bubbleVisibleText) && /kinetic friction/i.test(now.bubbleVisibleText), 'coeff step 3: bubble should contrast static and kinetic friction');
      }
      if (i === 3) {
        const b = part('b');
        check(b?.lines === 1 && b.lineSources[0] === 'F_g=-(50\\ \\mathrm{kg})\\left(9.8\\ \\frac{\\mathrm{m}}{\\mathrm{s^2}}\\right)=-490\\ \\mathrm{N}' && now.fboxCount === 0, `coeff step 4: signed weight line wrong (${b?.lineSources[0]})`);
        check(/stays on the level floor/i.test(now.bubbleVisibleText) && /normal force balances the weight/i.test(now.bubbleVisibleText), `coeff step 4: bubble should state the level-floor balance and find the signed weight (${now.bubbleVisibleText})`);
      }
      if (i === 4) {
        const b = part('b');
        check(b?.lines === 2 && b.lineSources[1] === 'F_N=-F_g' && now.fboxCount === 0, `coeff step 5: normal force should be set to F_N = -F_g (${b?.lineSources[1]})`);
        check(/F_N=-F_g/i.test(now.bubbleVisibleText.replace(/\s+/g, ' ')) || /balances the weight downward/i.test(now.bubbleVisibleText), `coeff step 5: bubble should set F_N = -F_g from balance (${now.bubbleVisibleText})`);
      }
      if (i === 5) {
        const b = part('b');
        check(b?.lines === 3 && b.lineSources[2] === 'F_N=-(-490\\ \\mathrm{N})=\\boxed{490\\ \\mathrm{N}\\ \\text{upward}}' && now.fboxCount === 1, `coeff step 6: normal-force substitution wrong (${b?.lineSources[2]})`);
        check(!b.lineSources.some((src) => src.includes('F_N=mg')), 'coeff step 6: part (b) must not write F_N = mg');
        check(noBannedNormalRoute(), 'coeff step 6: no F_net,y or F_N=mg allowed');
      }
      if (i === 6) {
        const c = part('c');
        check(c?.lines === 1 && c.lineSources[0] === '\\mu_k=\\frac{F_k}{F_N}' && now.fboxCount === 1, `coeff step 7: kinetic coefficient equation wrong (${c?.lineSources[0]})`);
      }
      if (i === 7) {
        const c = part('c');
        check(c?.lines === 3 && c.lineSources[1] === '\\mu_k=\\frac{245\\ \\mathrm{N}}{490\\ \\mathrm{N}}' && c.lineSources[2] === '\\mu_k=\\boxed{0.50}' && now.fboxCount === 2, `coeff step 8: kinetic coefficient solve wrong (${JSON.stringify(c?.lineSources)})`);
      }
      if (i === 8) {
        const d = part('d');
        check(d?.lines === 1 && d.lineSources[0] === '\\mu_s=\\frac{F_{s,\\max}}{F_N}' && now.fboxCount === 2, `coeff step 9: static coefficient equation wrong (${d?.lineSources[0]})`);
      }
      if (i === 9) {
        const d = part('d');
        check(d?.lines === 3 && d.lineSources[1] === '\\mu_s=\\frac{294\\ \\mathrm{N}}{490\\ \\mathrm{N}}' && d.lineSources[2] === '\\mu_s=\\boxed{0.60}' && now.fboxCount === 3, `coeff step 10: static coefficient solve wrong (${JSON.stringify(d?.lineSources)})`);
      }
      if (i === 10) {
        const e = part('e');
        check(e?.lines === 1 && e.lineSources[0] === 'F_g=-(75\\ \\mathrm{kg})\\left(9.8\\ \\frac{\\mathrm{m}}{\\mathrm{s^2}}\\right)=-735\\ \\mathrm{N}' && now.fboxCount === 3, `coeff step 11: 75 kg signed weight line wrong (${e?.lineSources[0]})`);
        check(/balances the new weight/i.test(now.bubbleVisibleText) && /do not change/i.test(now.bubbleVisibleText), `coeff step 11: bubble should mention the new weight balance and fixed coefficients (${now.bubbleVisibleText})`);
      }
      if (i === 11) {
        const e = part('e');
        check(e?.lines === 2 && e.lineSources[1] === 'F_N=-F_g' && now.fboxCount === 3, `coeff step 12: new normal force should be set to F_N = -F_g (${e?.lineSources[1]})`);
      }
      if (i === 12) {
        const e = part('e');
        check(e?.lines === 3 && e.lineSources[2] === 'F_N=-(-735\\ \\mathrm{N})=735\\ \\mathrm{N}\\ \\text{upward}' && now.fboxCount === 3, `coeff step 13: new normal-force substitution wrong (${e?.lineSources[2]})`);
        check(noBannedNormalRoute(), 'coeff step 13: no F_net,y or F_N=mg allowed');
      }
      if (i === 13) {
        const e = part('e');
        check(now.bubbleSide && now.bubbleSectionPart === 'e' && e?.lines === 3 && now.fboxCount === 3, 'coeff step 14: side question should sit inside part (e) and add no work');
        check(/surfaces/i.test(now.bubbleVisibleText) && /same factor/i.test(now.bubbleVisibleText), `coeff step 14: side question should explain why the coefficients are unchanged (${now.bubbleVisibleText})`);
      }
      if (i === 14) {
        const e = part('e');
        check(e?.lines === 4 && e.lineSources[3] === 'F_k=\\mu_kF_N' && now.fboxCount === 3, `coeff step 15: kinetic friction equation wrong (${e?.lineSources[3]})`);
      }
      if (i === 15) {
        const e = part('e');
        check(e?.lines === 6 && e.lineSources[4] === 'F_k=(0.50)(735\\ \\mathrm{N})=367.5\\ \\mathrm{N}' && e.lineSources[5] === 'F_k\\approx\\boxed{368\\ \\mathrm{N}}' && now.fboxCount === 4, `coeff step 16: new kinetic friction wrong (${JSON.stringify(e?.lineSources.slice(4))})`);
      }
      if (i === 16) {
        const e = part('e');
        check(e?.lines === 7 && e.lineSources[6] === 'F_{s,\\max}=\\mu_sF_N' && now.fboxCount === 4, `coeff step 17: maximum static friction equation wrong (${e?.lineSources[6]})`);
      }
      if (i === 17) {
        const e = part('e');
        check(e?.lines === 9 && e.lineSources[7] === 'F_{s,\\max}=(0.60)(735\\ \\mathrm{N})=441\\ \\mathrm{N}' && e.lineSources[8] === 'F_{s,\\max}=\\boxed{441\\ \\mathrm{N}}', `coeff final: new maximum static friction wrong (${JSON.stringify(e?.lineSources.slice(7))})`);
        check(now.fboxCount === 5 && now.totalLines === 18, `coeff final: expected 18 math lines and 5 boxes, got ${now.totalLines}/${now.fboxCount}`);
        check(/1\.5/.test(now.bubbleVisibleText) && /greater than kinetic friction/i.test(now.bubbleVisibleText), `coeff final: bubble should check the 1.5 factor and ordering (${now.bubbleVisibleText})`);
        check(noBannedNormalRoute(), 'coeff final: F_net,y and F_N=mg must not appear anywhere in the friction-coefficients solution');
      }
    },
  });
  check(coeffRun.flipCount >= 8, `desktop coeff: expected at least 8 bubble relocations, got ${coeffRun.flipCount}`);
  await finishAndReturnToLibrary(page, { steps: 18, side: '1 side question', title: 'Friction Coefficients', shotName: 'desktop-coeff-finish.png' });

  // --- Universal Gravitation
  await page.locator('[data-problem-id="universal-gravitation"]').click();
  await waitForProblem(page, 'universal-gravitation');
  const gravShots = {
    0: 'desktop-grav-01-read.png',
    1: 'desktop-grav-02-annotate.png',
    2: 'desktop-grav-03-law.png',
    3: 'desktop-grav-04-rearrange.png',
    4: 'desktop-grav-05-substitute.png',
    5: 'desktop-grav-06-mass.png',
    6: 'desktop-grav-07-inverse-square.png',
    7: 'desktop-grav-08-side-question.png',
    8: 'desktop-grav-09-distance-rearrange.png',
    9: 'desktop-grav-10-distance-sub.png',
    10: 'desktop-grav-11-final.png',
  };
  const gravRun = await walkForward(page, GRAV, {
    label: 'desktop',
    shots: gravShots,
    after: async (p, i) => {
      const now = await inspect(p);
      const part = (id) => now.sections.find((s) => s.part === id);
      const allSources = () => now.sections.flatMap((s) => s.lineSources);
      if (i === 0) {
        check(now.bubbleContext === 'statement' && now.annotated.length === 0 && now.totalAnnot === 5, 'grav step 1: clean unannotated start with five annotations expected');
        check(/8\.0[\s\S]*kg[\s\S]*unknown mass[\s\S]*4\.0[\s\S]*m[\s\S]*1\.0[\s\S]*N/i.test(now.statementVisibleText), `grav step 1: statement text wrong (${now.statementVisibleText})`);
        check(!/6\.67/.test(now.statementVisibleText), 'grav step 1: stem must keep G symbolic, not restate its numeric value');
      }
      if (i === 1) {
        check(now.bubbleContext === 'statement' && now.annotated.join(',') === 'm1,m2,r,fg,fnew', `grav step 2: annotated ${JSON.stringify(now.annotated)}`);
        check(now.annotatedInStatement.join(',') === 'm1,m2,r,fg' && now.annotatedInPrompts.join(',') === 'fnew', `grav step 2: annotation locations wrong (${now.annotatedInStatement} / ${now.annotatedInPrompts})`);
        check(now.annotationSourceByKey.m2 === '\\overset{m_2}{\\underline{\\text{unknown mass}}}', `grav step 2: unknown-mass annotation wrong (${now.annotationSourceByKey.m2})`);
        check(now.annotationSourceByKey.fnew === '\\overset{F_2}{\\underline{2.5\\times10^{-3}\\ \\mathrm{N}}}', `grav step 2: new-force annotation should use F_2, not F_G' (${now.annotationSourceByKey.fnew})`);
        check(now.sections.every((s) => s.lines === 0 && s.texts === 0), 'grav step 2: annotating must not add work');
      }
      if (i === 2) {
        const a = part('a');
        check(a?.lines === 1 && a.lineSources[0] === '|F_G|=G\\frac{m_1m_2}{r^2}', `grav step 3: universal gravitation equation wrong (${a?.lineSources[0]})`);
      }
      if (i === 3) {
        const a = part('a');
        check(a?.lines === 3 && a.lineSources[1] === '|F_G|r^2=Gm_1m_2' && a.lineSources[2] === 'm_2=\\frac{|F_G|r^2}{Gm_1}', `grav step 4: rearrange for m_2 wrong (${JSON.stringify(a?.lineSources)})`);
        check(!a.lineSources.some((s) => /6\.67/.test(s)), 'grav step 4: no numeric substitution before the rearrange step');
      }
      if (i === 4) {
        const a = part('a');
        check(a?.lines === 4 && a.lineSources[3] === 'm_2=\\frac{(1.0\\times10^{-3}\\ \\mathrm{N})(4.0\\times10^{2}\\ \\mathrm{m})^2}{\\left(6.67\\times10^{-11}\\ \\mathrm{N}\\cdot\\frac{\\mathrm{m^2}}{\\mathrm{kg^2}}\\right)(8.0\\times10^{6}\\ \\mathrm{kg})}', `grav step 5: mass substitution wrong (${a?.lineSources[3]})`);
      }
      if (i === 5) {
        const a = part('a');
        check(a?.lines === 5 && a.lineSources[4] === 'm_2=\\boxed{300000\\ \\mathrm{kg}}' && now.fboxCount === 1, `grav step 6: boxed mass wrong (${a?.lineSources[4]})`);
        check(/units reduce to kilograms/i.test(now.bubbleVisibleText), `grav step 6: bubble should check units (${now.bubbleVisibleText})`);
      }
      if (i === 6) {
        const b = part('b');
        check(b?.lines === 1 && b.lineSources[0] === 'F_1r_1^2=F_2r_2^2' && now.fboxCount === 1 && now.bubbleSectionPart === 'b', `grav step 7: part (b) should start inside part (b) with the inverse-square relation (${b?.lineSources[0]} in ${now.bubbleSectionPart})`);
        check(/inversely proportional/i.test(now.bubbleVisibleText) && /square of the distance/i.test(now.bubbleVisibleText), `grav step 7: bubble should introduce the inverse-square law (${now.bubbleVisibleText})`);
      }
      if (i === 7) {
        const b = part('b');
        check(now.bubbleSide && now.bubbleSectionPart === 'b' && b?.lines === 1 && now.fboxCount === 1, 'grav step 8: side question should sit inside part (b) after its first work beat and add no work');
        check(/inverse-square law/i.test(now.bubbleVisibleText) && /halving the distance/i.test(now.bubbleVisibleText), `grav step 8: side question should explain inverse-square dependence (${now.bubbleVisibleText})`);
      }
      if (i === 8) {
        const b = part('b');
        check(b?.lines === 3 && b.lineSources[1] === 'r_2^2=\\frac{F_1}{F_2}r_1^2' && b.lineSources[2] === 'r_2=r_1\\sqrt{\\frac{F_1}{F_2}}', `grav step 9: rearrange inverse-square relation wrong (${JSON.stringify(b?.lineSources)})`);
      }
      if (i === 9) {
        const b = part('b');
        check(b?.lines === 4 && b.lineSources[3] === 'r_2=(4.0\\times10^2\\ \\mathrm{m})\\sqrt{\\frac{1.0\\times10^{-3}\\ \\mathrm{N}}{2.5\\times10^{-3}\\ \\mathrm{N}}}', `grav step 10: inverse-square substitution wrong (${b?.lineSources[3]})`);
      }
      if (i === 10) {
        const b = part('b');
        check(b?.lines === 5 && b.lineSources[4] === 'r_2\\approx\\boxed{250\\ \\mathrm{m}}' && now.fboxCount === 2 && now.totalLines === 10, `grav final: expected r_2 = 250 m boxed across 10 lines and 2 boxes, got ${b?.lineSources[4]} / ${now.totalLines} / ${now.fboxCount}`);
        check(/2\.5/i.test(now.bubbleVisibleText) && /factor/i.test(now.bubbleVisibleText) && /inverse-square/i.test(now.bubbleVisibleText), `grav final: bubble should check the inverse-square distance factor (${now.bubbleVisibleText})`);
        check(!allSources().some((s) => /'/.test(s) || s.includes('F_G') && s.includes('|F_G|=') && s.includes('(')), 'grav final: part (b) must not use F_G-prime or r-prime notation');
        check(!now.bubbleVisibleText.includes("F_G'") && !now.bubbleVisibleText.includes("r'"), 'grav final: bubble must not use prime notation');
      }
    },
  });
  check(gravRun.flipCount >= 4, `desktop grav: expected at least 4 bubble relocations, got ${gravRun.flipCount}`);
  await finishAndReturnToLibrary(page, { steps: 11, side: '1 side question', title: 'Universal Gravitation', shotName: 'desktop-grav-finish.png' });

  // --- Moments Balance
  await page.locator('[data-problem-id="moments-balance"]').click();
  await waitForProblem(page, 'moments-balance');
  const momentShots = {
    0: 'desktop-moments-01-read.png',
    1: 'desktop-moments-02-annotate.png',
    2: 'desktop-moments-03-equation.png',
    3: 'desktop-moments-04-side-question.png',
    4: 'desktop-moments-05-moments.png',
    6: 'desktop-moments-07-substitute.png',
    7: 'desktop-moments-08-net-moment.png',
    8: 'desktop-moments-09-balance.png',
    10: 'desktop-moments-11-distance-sub.png',
    11: 'desktop-moments-12-final.png',
  };
  const momentRun = await walkForward(page, MOMENTS, {
    label: 'desktop',
    shots: momentShots,
    after: async (p, i) => {
      const now = await inspect(p);
      const part = (id) => now.sections.find((s) => s.part === id);
      if (i === 0) {
        check(now.bubbleContext === 'statement' && now.annotated.length === 0 && now.totalAnnot === 5, 'moments step 1: clean unannotated start with five annotations expected');
        check(now.figureCount === 1 && now.figureAlt.startsWith('A beam on a triangular pivot') && now.figureAlt.includes('downward force F1'), `moments step 1: statement figure missing or alt text should start "A beam on a triangular pivot" (${now.figureCount} / ${now.figureAlt})`);
        check(/^A beam is supported at a pivot\./.test(now.statementVisibleText), `moments step 1: statement should begin "A beam is supported at a pivot." (${now.statementVisibleText})`);
        check(!/light beam/i.test(now.statementVisibleText), 'moments step 1: statement must say "A beam", not "A light beam"');
        check(/10\s*N.*0\.30\s*m.*5\s*N.*0\.20\s*m/i.test(now.statementVisibleText), `moments step 1: statement text wrong (${now.statementVisibleText})`);
        check(now.sections.length === 2 && now.sections.every((s) => s.lines === 0 && s.texts === 0), 'moments step 1: two empty question headings expected');
        check(now.sections[0].promptText === 'Calculate the net moment on the beam. Give its magnitude and direction.', `moments step 1: part (a) prompt wrong (${now.sections[0].promptText})`);
        check(/^Determine a new value for\s*d/i.test(now.sections[1].promptText) && /so that the beam is balanced\.$/.test(now.sections[1].promptText) && !now.sections[1].promptText.includes('\\('), `moments step 1: part (b) prompt should render d_2 as math, got "${now.sections[1].promptText}"`);
      }
      if (i === 1) {
        check(now.bubbleContext === 'statement' && now.annotated.join(',') === 'f1,d1,f2,d2,moment', `moments step 2: annotated ${JSON.stringify(now.annotated)}`);
        check(now.annotatedInStatement.join(',') === 'f1,d1,f2,d2' && now.annotatedInPrompts.join(',') === 'moment', `moments step 2: annotation locations wrong (${now.annotatedInStatement} / ${now.annotatedInPrompts})`);
        check(now.annotationSourceByKey.moment === '\\overset{\\tau_{net}}{\\underline{\\text{moment}}}', `moments step 2: net-moment goal annotation wrong (${now.annotationSourceByKey.moment})`);
      }
      if (i === 2) {
        const a = part('a');
        check(a?.lines === 1 && a.lineSources[0] === '\\tau=Fd', `moments step 3: moment equation wrong (${a?.lineSources[0]})`);
      }
      if (i === 3) {
        const a = part('a');
        check(now.bubbleSide && a?.lines === 1 && now.fboxCount === 0, 'moments step 4: side question adds no work');
        check(/counterclockwise/i.test(now.bubbleVisibleText) && /clockwise/i.test(now.bubbleVisibleText), `moments step 4: side question should give turning directions (${now.bubbleVisibleText})`);
      }
      if (i === 4) {
        const a = part('a');
        check(a?.lines === 3 && a.lineSources[1] === '\\tau_{CCW}=F_1d_1=(10\\ \\mathrm{N})(0.30\\ \\mathrm{m})=3.0\\ \\mathrm{N\\cdot m}' && a.lineSources[2] === '\\tau_{CW}=-(5\\ \\mathrm{N})(0.20\\ \\mathrm{m})=-1.0\\ \\mathrm{N\\cdot m}', `moments step 5: CCW/CW moments wrong (${JSON.stringify(a?.lineSources)})`);
        check(/tau_{CCW}|\\tau_{CCW}/.test(a?.lineSources[1] || '') && /-1\.0/.test(a?.lineSources[2] || ''), 'moments step 5: clockwise moment should be negative');
      }
      if (i === 5) {
        const a = part('a');
        check(a?.lines === 4 && a.lineSources[3] === '\\tau_{net}=\\tau_{CCW}+\\tau_{CW}', `moments step 6: should add tau_CCW and tau_CW (${JSON.stringify(a?.lineSources)})`);
      }
      if (i === 6) {
        const a = part('a');
        check(a?.lines === 6 && a.lineSources[4] === '\\tau_{net}=(3.0\\ \\mathrm{N\\cdot m})+(-1.0\\ \\mathrm{N\\cdot m})' && a.lineSources[5] === '\\tau_{net}=2.0\\ \\mathrm{N\\cdot m}' && now.fboxCount === 0, `moments step 7: signed substitution wrong (${JSON.stringify(a?.lineSources.slice(4))})`);
      }
      if (i === 7) {
        const a = part('a');
        check(a?.lines === 7 && a.lineSources[6] === '\\tau_{net}=\\boxed{2.0\\ \\mathrm{N\\cdot m}\\ \\text{counterclockwise}}' && now.fboxCount === 1, `moments step 8: boxed net moment wrong (${a?.lineSources[6]})`);
        check(/counterclockwise/i.test(now.bubbleVisibleText) && /3\.0/.test(now.bubbleVisibleText), `moments step 8: bubble should check net moment (${now.bubbleVisibleText})`);
      }
      if (i === 8) {
        const b = part('b');
        check(b?.lines === 2 && b.lineSources[0] === '\\tau_{net}=\\tau_{CCW}+\\tau_{CW}=0\\ \\mathrm{N\\cdot m}' && b.lineSources[1] === "F_1d_1=F_2d_2'", `moments step 9: balance equation wrong (${JSON.stringify(b?.lineSources)})`);
      }
      if (i === 9) {
        const b = part('b');
        check(b?.lines === 3 && b.lineSources[2] === "d_2'=\\frac{F_1d_1}{F_2}" && now.fboxCount === 1, `moments step 10: rearrange for d_2' wrong (${b?.lineSources[2]})`);
      }
      if (i === 10) {
        const b = part('b');
        check(b?.lines === 5 && b.lineSources[3] === "d_2'=\\frac{(10\\ \\mathrm{N})(0.30\\ \\mathrm{m})}{5\\ \\mathrm{N}}" && b.lineSources[4] === "d_2'=\\frac{3.0\\ \\mathrm{N\\cdot m}}{5\\ \\mathrm{N}}=0.60\\ \\mathrm{m}", `moments step 11: distance substitution wrong (${JSON.stringify(b?.lineSources)})`);
      }
      if (i === 11) {
        const b = part('b');
        check(b?.lines === 6 && b.lineSources[5] === "d_2'=\\boxed{0.60\\ \\mathrm{m}}" && now.fboxCount === 2 && now.totalLines === 13, `moments final: expected 13 lines, 2 boxes, and d_2' = 0.60 m, got ${now.totalLines}/${now.fboxCount}/${b?.lineSources[5]}`);
        check(/equal magnitudes/i.test(now.bubbleVisibleText) && /zero/i.test(now.bubbleVisibleText), `moments final: bubble should check balanced moments (${now.bubbleVisibleText})`);
      }
    },
  });
  check(momentRun.flipCount >= 5, `desktop moments: expected at least 5 bubble relocations, got ${momentRun.flipCount}`);
  await finishAndReturnToLibrary(page, { steps: 12, side: '1 side question', title: 'Moments Balance', shotName: 'desktop-moments-finish.png' });
}

// ---------------------------------------------------------------------------
// Desktop detailed checks for the six kinematics problems
// ---------------------------------------------------------------------------

async function desktopKinProblems(page) {
  // --- Three Intervals Cyclist Trip
  await page.locator('[data-problem-id="three-leg-cyclist"]').click();
  await waitForProblem(page, 'three-leg-cyclist');
  const cyclistShots = {
    0: 'desktop-cyclist-01-read.png',
    1: 'desktop-cyclist-02-annotate.png',
    3: 'desktop-cyclist-04-distance.png',
    7: 'desktop-cyclist-08-average-speed.png',
    9: 'desktop-cyclist-10-displacement.png',
    10: 'desktop-cyclist-11-side-question.png',
    12: 'desktop-cyclist-13-average-velocity.png',
    13: 'desktop-cyclist-14-explain.png',
  };
  const cyclistRun = await walkForward(page, CYCLIST, {
    label: 'desktop',
    shots: cyclistShots,
    after: async (p, i) => {
      const now = await inspect(p);
      const part = (id) => now.sections.find((s) => s.part === id);
      if (i === 0) {
        check(now.bubbleContext === 'statement' && now.annotated.length === 0 && now.totalAnnot === 6 && now.sections.length === 5, 'cyclist step 1: clean start with five sections and six annotations expected');
        const prompts = now.sections.map((s) => s.promptText);
        check(
          prompts[0] === "Find the cyclist's total distance traveled." &&
            prompts[1] === "Find the cyclist's average speed for the whole trip." &&
            prompts[2] === "Find the cyclist's total displacement. Give the magnitude and direction." &&
            prompts[3] === "Find the cyclist's average velocity for the whole trip. Give the magnitude and direction." &&
            prompts[4] === "Explain the difference between adding scalars and adding vectors. Use the cyclist's trip as an example.",
          `cyclist step 1: prompts wrong (${prompts.join(' | ')})`,
        );
        check(/120\s*m[\s\S]*15\s*s[\s\S]*75\s*m[\s\S]*west[\s\S]*45\s*m/i.test(now.statementVisibleText), `cyclist step 1: statement wrong (${now.statementVisibleText})`);
      }
      if (i === 1) {
        check(now.bubbleContext === 'statement' && now.annotated.join(',') === 'd1,t1,d2,t2,d3,t3' && now.annotatedInPrompts.length === 0, `cyclist step 2: annotation order/location wrong (${JSON.stringify(now.annotated)})`);
        check(now.sections.every((s) => s.lines === 0 && s.texts === 0), 'cyclist step 2: annotating must not add work');
        check(/East is positive and west is negative\./.test(now.bubbleVisibleText), `cyclist step 2: sign convention wording wrong (${now.bubbleVisibleText})`);
      }
      if (i === 2) {
        check(part('a')?.lines === 1 && part('a').lineSources[0] === 'd=d_1+d_2+d_3', 'cyclist step 3: distance equation wrong');
        check(/add all three/i.test(now.bubbleVisibleText), `cyclist step 3: distance wording wrong (${now.bubbleVisibleText})`);
      }
      if (i === 3) {
        const a = part('a');
        check(a?.lines === 3 && a.lineSources[1] === 'd=120\\ \\mathrm{m}+75\\ \\mathrm{m}+45\\ \\mathrm{m}' && a.lineSources[2] === 'd=\\boxed{240\\ \\mathrm{m}}' && now.fboxCount === 1, `cyclist step 4: distance answer wrong (${JSON.stringify(a?.lineSources)})`);
      }
      if (i === 4) check(part('b')?.lines === 1 && part('b').lineSources[0] === 't=t_1+t_2+t_3', 'cyclist step 5: total-time equation wrong');
      if (i === 5) check(part('b')?.lines === 2 && part('b').lineSources[1] === 't=15\\ \\mathrm{s}+25\\ \\mathrm{s}+20\\ \\mathrm{s}=60\\ \\mathrm{s}', 'cyclist step 6: total time substitution wrong');
      if (i === 6) {
        check(part('b')?.lines === 3 && part('b').lineSources[2] === 's=\\frac{d}{t}', 'cyclist step 7: average speed equation wrong');
        check(/Average speed is total distance divided by total time/.test(now.bubbleVisibleText) && !/already solved/i.test(now.bubbleVisibleText), `cyclist step 7: average speed wording wrong (${now.bubbleVisibleText})`);
      }
      if (i === 7) {
        const b = part('b');
        check(b?.lines === 5 && b.lineSources[3] === 's=\\frac{240\\ \\mathrm{m}}{60\\ \\mathrm{s}}' && b.lineSources[4] === 's=\\boxed{4.0\\ \\frac{\\mathrm{m}}{\\mathrm{s}}}' && now.fboxCount === 2, `cyclist step 8: average speed solve wrong (${JSON.stringify(b?.lineSources)})`);
      }
      if (i === 8) {
        check(part('c')?.lines === 1 && part('c').lineSources[0] === '\\Delta x=\\Delta x_1+\\Delta x_2+\\Delta x_3', 'cyclist step 9: displacement sum equation wrong');
        check(/East is positive and west is negative/.test(now.bubbleVisibleText) && /Add all three displacements/.test(now.bubbleVisibleText), `cyclist step 9: displacement sum wording wrong (${now.bubbleVisibleText})`);
      }
      if (i === 9) {
        const c = part('c');
        check(c?.lines === 3 && c.lineSources[1] === '\\Delta x=(120\\ \\mathrm{m})+(-75\\ \\mathrm{m})+(45\\ \\mathrm{m})=90\\ \\mathrm{m}' && c.lineSources[2] === '\\Delta x=\\boxed{90\\ \\mathrm{m}\\ \\text{east}}' && now.fboxCount === 3, `cyclist step 10: displacement answer wrong (${JSON.stringify(c?.lineSources)})`);
        check(/Write each displacement with its sign before adding/.test(now.bubbleVisibleText), `cyclist step 10: signed substitution wording wrong (${now.bubbleVisibleText})`);
      }
      if (i === 10) {
        const c = part('c');
        check(now.bubbleSide && now.bubbleSectionPart === 'c' && c?.lines === 3 && now.fboxCount === 3, 'cyclist step 11: side question should sit inside part (c) and add no work');
        check(/Distance is always positive/i.test(now.bubbleVisibleText) && /larger than total displacement/i.test(now.bubbleVisibleText), `cyclist step 11: side question should contrast distance and displacement (${now.bubbleVisibleText})`);
      }
      if (i === 11) check(part('d')?.lines === 1 && part('d').lineSources[0] === '\\bar v=\\frac{\\Delta x}{t}', 'cyclist step 12: average velocity equation wrong');
      if (i === 12) {
        const d = part('d');
        check(d?.lines === 3 && d.lineSources[1] === '\\bar v=\\frac{90\\ \\mathrm{m}}{60\\ \\mathrm{s}}' && d.lineSources[2] === '\\bar v=\\boxed{1.5\\ \\frac{\\mathrm{m}}{\\mathrm{s}}\\ \\text{east}}' && now.fboxCount === 4, `cyclist step 13: average velocity answer wrong (${JSON.stringify(d?.lineSources)})`);
      }
      if (i === 13) {
        const e = part('e');
        check(e?.lines === 0 && e?.texts === 2 && e.textSources.some((t) => /Scalars add by magnitude only/.test(t)) && e.textSources.some((t) => /Vectors add signed displacements/.test(t)), `cyclist final: scalar/vector explanation lines wrong (${JSON.stringify(e?.textSources)})`);
        check(now.totalLines === 14 && now.fboxCount === 4, `cyclist final: expected 14 math lines and 4 boxes, got ${now.totalLines}/${now.fboxCount}`);
        check(/Distances are scalars/i.test(now.bubbleVisibleText) && /Displacements are vectors/i.test(now.bubbleVisibleText), `cyclist final: bubble should explain scalar vs vector addition (${now.bubbleVisibleText})`);
      }
    },
  });
  check(cyclistRun.flipCount >= 7, `desktop cyclist: expected at least 7 bubble relocations, got ${cyclistRun.flipCount}`);
  await finishAndReturnToLibrary(page, { steps: 14, side: '1 side question', title: 'Three Intervals Cyclist Trip', shotName: 'desktop-cyclist-finish.png' });

  // --- Go-Kart Slowing Down
  await page.locator('[data-problem-id="gokart-motion"]').click();
  await waitForProblem(page, 'gokart-motion');
  const gokartShots = {
    0: 'desktop-gokart-01-read.png',
    1: 'desktop-gokart-02-annotate.png',
    3: 'desktop-gokart-04-acceleration.png',
    4: 'desktop-gokart-05-slow-down.png',
    5: 'desktop-gokart-06-side-question.png',
    7: 'desktop-gokart-08-distance.png',
  };
  const gokartRun = await walkForward(page, GOKART, {
    label: 'desktop',
    shots: gokartShots,
    after: async (p, i) => {
      const now = await inspect(p);
      const part = (id) => now.sections.find((s) => s.part === id);
      if (i === 0) {
        check(now.bubbleContext === 'statement' && now.annotated.length === 0 && now.totalAnnot === 3 && now.sections.length === 3, 'gokart step 1: clean start with three sections expected');
        check(now.sections[0].promptText === "Determine the go-kart's acceleration. Give its magnitude and direction." && now.sections[1].promptText === 'State whether the go-kart is speeding up or slowing down.' && now.sections[2].promptText === 'Determine how far the go-kart travels in this time, and state the direction.', `gokart step 1: prompts wrong (${now.sections.map((s) => s.promptText).join(' | ')})`);
      }
      if (i === 1) check(now.bubbleContext === 'statement' && now.annotated.join(',') === 'v0,v,t' && now.annotatedInPrompts.length === 0, `gokart step 2: annotations wrong (${JSON.stringify(now.annotated)})`);
      if (i === 2) {
        check(part('a')?.lines === 1 && part('a').lineSources[0] === 'a=\\frac{\\Delta v}{t}=\\frac{v-v_0}{t}', 'gokart step 3: acceleration equation wrong');
      }
      if (i === 3) {
        const a = part('a');
        check(
          a?.lines === 3 &&
            a.lineSources[1] === 'a=\\frac{\\left(3.0\\ \\frac{\\mathrm{m}}{\\mathrm{s}}\\right)-\\left(11\\ \\frac{\\mathrm{m}}{\\mathrm{s}}\\right)}{4.0\\ \\mathrm{s}}=-2.0\\ \\frac{\\mathrm{m}}{\\mathrm{s^2}}' &&
            a.lineSources[2] === 'a=\\boxed{2.0\\ \\frac{\\mathrm{m}}{\\mathrm{s^2}}\\ \\text{west}}' &&
            !a.lineSources.some((line) => line.startsWith('\\Delta v=')) &&
            now.fboxCount === 1,
          `gokart step 4: acceleration answer wrong (${JSON.stringify(a?.lineSources)})`,
        );
      }
      if (i === 4) {
        const b = part('b');
        check(b?.lines === 0 && b?.texts === 1 && /slows down/i.test(b.textSources[0]) && /opposite/i.test(b.textSources[0]), 'gokart step 5: slowing-down explanation missing');
      }
      if (i === 5) {
        const b = part('b');
        check(now.bubbleSide && now.bubbleSectionPart === 'b' && b?.texts === 1, 'gokart step 6: side question should sit inside part (b) and add no work');
        check(/negative acceleration/i.test(now.bubbleVisibleText) && /opposite its velocity/i.test(now.bubbleVisibleText), `gokart step 6: side question should explain negative acceleration (${now.bubbleVisibleText})`);
        check(!/^No\.\s/.test(now.bubbleVisibleText.trim()), `gokart step 6: side question should not start with "No." (${now.bubbleVisibleText})`);
      }
      if (i === 6) {
        const c = part('c');
        check(c?.lines === 1 && c.lineSources[0] === '\\Delta x=\\frac{v+v_0}{2}t' && now.fboxCount === 1, `gokart step 7: average-velocity equation wrong (${c?.lineSources[0]})`);
      }
      if (i === 7) {
        const c = part('c');
        check(c?.lines === 4 && c.lineSources[1] === '\\Delta x=\\frac{\\left(3.0\\ \\frac{\\mathrm{m}}{\\mathrm{s}}\\right)+\\left(11\\ \\frac{\\mathrm{m}}{\\mathrm{s}}\\right)}{2}(4.0\\ \\mathrm{s})' && c.lineSources[2] === '\\Delta x=(7.0\\ \\frac{\\mathrm{m}}{\\mathrm{s}})(4.0\\ \\mathrm{s})=28\\ \\mathrm{m}' && c.lineSources[3] === '\\Delta x=\\boxed{28\\ \\mathrm{m}\\ \\text{east}}', `gokart final: distance solution wrong (${JSON.stringify(c?.lineSources)})`);
        check(now.totalLines === 7 && now.fboxCount === 2, `gokart final: expected 7 math lines and 2 boxes, got ${now.totalLines}/${now.fboxCount}`);
      }
    },
  });
  check(gokartRun.flipCount >= 4, `desktop gokart: expected at least 4 bubble relocations, got ${gokartRun.flipCount}`);
  await finishAndReturnToLibrary(page, { steps: 8, side: '1 side question', title: 'Go-Kart Slowing Down', shotName: 'desktop-gokart-finish.png' });

  // --- Free-Fall Drop
  await page.locator('[data-problem-id="free-fall-drop"]').click();
  await waitForProblem(page, 'free-fall-drop');
  const freefallShots = {
    0: 'desktop-freefall-01-read.png',
    1: 'desktop-freefall-02-annotate.png',
    4: 'desktop-freefall-05-ground-speed.png',
    6: 'desktop-freefall-07-rearrange.png',
    7: 'desktop-freefall-08-height.png',
  };
  const freefallRun = await walkForward(page, FREEFALL, {
    label: 'desktop',
    shots: freefallShots,
    after: async (p, i) => {
      const now = await inspect(p);
      const part = (id) => now.sections.find((s) => s.part === id);
      if (i === 0) {
        check(now.bubbleContext === 'statement' && now.annotated.length === 0 && now.totalAnnot === 4 && now.sections.length === 2, 'freefall step 1: clean start with two sections expected');
        check(/An object is\s*released from rest\s*at a height of\s*40\s*m/i.test(now.statementVisibleText), `freefall step 1: statement text wrong (${now.statementVisibleText})`);
        check(/take downward as negative/i.test(now.statementVisibleText), `freefall step 1: downward-negative convention missing (${now.statementVisibleText})`);
        check(/^Use\s+v/.test(now.sections[0].promptText) && /calculate the object's velocity just before it hits the ground\. Give its direction\.$/.test(now.sections[0].promptText), `freefall step 1: part (a) prompt wrong (${now.sections[0].promptText})`);
        check(/^Calculate the height from which the object should be dropped to hit the ground at/i.test(now.sections[1].promptText), `freefall step 1: part (b) prompt wrong (${now.sections[1].promptText})`);
      }
      if (i === 1) {
        check(now.bubbleContext === 'statement' && now.annotated.join(',') === 'rest,height,g,vgoal', `freefall step 2: annotations wrong (${JSON.stringify(now.annotated)})`);
        check(now.annotatedInStatement.join(',') === 'rest,height,g' && now.annotatedInPrompts.join(',') === 'vgoal', `freefall step 2: annotation locations wrong (${now.annotatedInStatement} / ${now.annotatedInPrompts})`);
        check(now.annotationSourceByKey.rest === '\\overset{v_0=0}{\\underline{\\text{released from rest}}}', `freefall step 2: rest annotation wrong (${now.annotationSourceByKey.rest})`);
        check(now.annotationSourceByKey.height === '\\overset{\\Delta x}{\\underline{40\\ \\mathrm{m}}}', `freefall step 2: height annotation wrong (${now.annotationSourceByKey.height})`);
        check(/Downward is negative\./.test(now.bubbleVisibleText), `freefall step 2: downward-negative wording missing (${now.bubbleVisibleText})`);
      }
      if (i === 2) check(part('a')?.lines === 1 && part('a').lineSources[0] === 'v^2=v_0^2+2a\\Delta x', 'freefall step 3: velocity-squared equation wrong');
      if (i === 3) check(part('a')?.lines === 2 && part('a').lineSources[1] === 'v=-\\sqrt{v_0^2+2a\\Delta x}', 'freefall step 4: negative-square-root rearrangement wrong');
      if (i === 4) {
        const a = part('a');
        check(a?.lines === 5 && a.lineSources[2] === 'v^2=0+2\\left(-9.8\\ \\frac{\\mathrm{m}}{\\mathrm{s^2}}\\right)(-40\\ \\mathrm{m})=784\\ \\frac{\\mathrm{m^2}}{\\mathrm{s^2}}' && a.lineSources[3] === 'v=-\\sqrt{784\\ \\frac{\\mathrm{m^2}}{\\mathrm{s^2}}}=-28\\ \\frac{\\mathrm{m}}{\\mathrm{s}}' && a.lineSources[4] === 'v=\\boxed{28\\ \\frac{\\mathrm{m}}{\\mathrm{s}}\\ \\text{downward}}' && now.fboxCount === 1, `freefall step 5: ground velocity solution wrong (${JSON.stringify(a?.lineSources)})`);
      }
      if (i === 5) check(part('b')?.lines === 1 && part('b').lineSources[0] === 'v^2=v_0^2+2a\\Delta x', 'freefall step 6: part (b) equation wrong');
      if (i === 6) check(part('b')?.lines === 2 && part('b').lineSources[1] === '\\Delta x=\\frac{v^2-v_0^2}{2a}', 'freefall step 7: rearrange for height wrong');
      if (i === 7) {
        const b = part('b');
        check(b?.lines === 5 && b.lineSources[2] === '\\Delta x=\\frac{\\left(-40\\ \\frac{\\mathrm{m}}{\\mathrm{s}}\\right)^2-0}{2\\left(-9.8\\ \\frac{\\mathrm{m}}{\\mathrm{s^2}}\\right)}' && b.lineSources[3] === '\\Delta x=\\frac{1600\\ \\frac{\\mathrm{m^2}}{\\mathrm{s^2}}}{-19.6\\ \\frac{\\mathrm{m}}{\\mathrm{s^2}}}\\approx-81.6\\ \\mathrm{m}' && b.lineSources[4] === '\\text{height}=\\boxed{81.6\\ \\mathrm{m}}', `freefall final: height solution wrong (${JSON.stringify(b?.lineSources)})`);
        check(now.totalLines === 10 && now.fboxCount === 2, `freefall final: expected 10 math lines and 2 boxes, got ${now.totalLines}/${now.fboxCount}`);
      }
    },
  });
  check(freefallRun.flipCount >= 4, `desktop freefall: expected at least 4 bubble relocations, got ${freefallRun.flipCount}`);
  await finishAndReturnToLibrary(page, { steps: 8, side: '', title: 'Free-Fall Drop', shotName: 'desktop-freefall-finish.png' });

  // --- Reaction Time & Braking Distance
  await page.locator('[data-problem-id="reaction-braking"]').click();
  await waitForProblem(page, 'reaction-braking');
  const reactionShots = {
    0: 'desktop-reaction-01-read.png',
    1: 'desktop-reaction-02-annotate.png',
    3: 'desktop-reaction-04-reaction-distance.png',
    6: 'desktop-reaction-07-braking-distance.png',
    7: 'desktop-reaction-08-side-question.png',
    9: 'desktop-reaction-10-total-distance.png',
  };
  const reactionRun = await walkForward(page, REACTION, {
    label: 'desktop',
    shots: reactionShots,
    after: async (p, i) => {
      const now = await inspect(p);
      const part = (id) => now.sections.find((s) => s.part === id);
      if (i === 0) {
        check(now.bubbleContext === 'statement' && now.annotated.length === 0 && now.totalAnnot === 3 && now.sections.length === 3, 'reaction step 1: clean start with three sections expected');
        check(now.sections[0].promptText === 'Calculate the displacement of the car during the reaction time.' && now.sections[1].promptText === 'Calculate the displacement while the brakes are applied.' && now.sections[2].promptText === "Calculate the car's total displacement from seeing the hazard to stopping.", `reaction step 1: prompts wrong (${now.sections.map((s) => s.promptText).join(' | ')})`);
      }
      if (i === 1) check(now.bubbleContext === 'statement' && now.annotated.join(',') === 'v0,t,a' && now.annotatedInPrompts.length === 0, `reaction step 2: annotations wrong (${JSON.stringify(now.annotated)})`);
      if (i === 2) check(part('a')?.lines === 1 && part('a').lineSources[0] === '\\Delta x_1=v_0t', 'reaction step 3: reaction-distance equation wrong');
      if (i === 3) {
        const a = part('a');
        check(a?.lines === 3 && a.lineSources[1] === '\\Delta x_1=\\left(25\\ \\frac{\\mathrm{m}}{\\mathrm{s}}\\right)(0.80\\ \\mathrm{s})' && a.lineSources[2] === '\\Delta x_1=\\boxed{20\\ \\mathrm{m}\\ \\text{east}}' && now.fboxCount === 1, `reaction step 4: reaction distance wrong (${JSON.stringify(a?.lineSources)})`);
      }
      if (i === 4) check(part('b')?.lines === 1 && part('b').lineSources[0] === 'v^2=v_0^2+2a\\Delta x_2', 'reaction step 5: braking equation wrong');
      if (i === 5) check(part('b')?.lines === 3 && part('b').lineSources[1] === '2a\\Delta x_2=v^2-v_0^2' && part('b').lineSources[2] === '\\Delta x_2=\\frac{v^2-v_0^2}{2a}', 'reaction step 6: rearrange for braking distance wrong');
      if (i === 6) {
        const b = part('b');
        check(b?.lines === 6 && b.lineSources[3] === '\\Delta x_2=\\frac{0-\\left(25\\ \\frac{\\mathrm{m}}{\\mathrm{s}}\\right)^2}{2\\left(-5.0\\ \\frac{\\mathrm{m}}{\\mathrm{s^2}}\\right)}' && b.lineSources[4] === '\\Delta x_2=\\frac{-625\\ \\frac{\\mathrm{m^2}}{\\mathrm{s^2}}}{-10.0\\ \\frac{\\mathrm{m}}{\\mathrm{s^2}}}=62.5\\ \\mathrm{m}' && b.lineSources[5] === '\\Delta x_2=\\boxed{62.5\\ \\mathrm{m}\\ \\text{east}}' && now.fboxCount === 2, `reaction step 7: braking distance wrong (${JSON.stringify(b?.lineSources)})`);
      }
      if (i === 7) {
        const b = part('b');
        check(now.bubbleSide && now.bubbleSectionPart === 'b' && b?.lines === 6, 'reaction step 8: side question should sit inside part (b) and add no work');
        check(/constant-velocity equation/i.test(now.bubbleVisibleText) && /constant-acceleration equation/i.test(now.bubbleVisibleText), `reaction step 8: side question should distinguish the equations (${now.bubbleVisibleText})`);
      }
      if (i === 8) check(part('c')?.lines === 1 && part('c').lineSources[0] === '\\Delta x=\\Delta x_1+\\Delta x_2', 'reaction step 9: total distance equation wrong');
      if (i === 9) {
        const c = part('c');
        check(c?.lines === 3 && c.lineSources[1] === '\\Delta x=20\\ \\mathrm{m}+62.5\\ \\mathrm{m}=82.5\\ \\mathrm{m}' && c.lineSources[2] === '\\Delta x=\\boxed{82.5\\ \\mathrm{m}\\ \\text{east}}' && now.fboxCount === 3, `reaction step 10: total stopping distance wrong (${JSON.stringify(c?.lineSources)})`);
        check(now.totalLines === 12 && now.fboxCount === 3, `reaction final: expected 12 math lines and 3 boxes, got ${now.totalLines}/${now.fboxCount}`);
      }
    },
  });
  check(reactionRun.flipCount >= 4, `desktop reaction: expected at least 4 bubble relocations, got ${reactionRun.flipCount}`);
  await finishAndReturnToLibrary(page, { steps: 10, side: '1 side question', title: 'Reaction Time & Braking Distance', shotName: 'desktop-reaction-finish.png' });

  // --- Position-Time Graph
  await page.locator('[data-problem-id="position-time-graph"]').click();
  await waitForProblem(page, 'position-time-graph');
  const posGraphShots = {
    0: 'desktop-posgraph-01-read.png',
    1: 'desktop-posgraph-02-annotate.png',
    2: 'desktop-posgraph-03-rest.png',
    5: 'desktop-posgraph-06-distance.png',
    7: 'desktop-posgraph-08-displacement.png',
    8: 'desktop-posgraph-09-side-question.png',
  };
  const posGraphRun = await walkForward(page, POSGRAPH, {
    label: 'desktop',
    shots: posGraphShots,
    after: async (p, i) => {
      const now = await inspect(p);
      const part = (id) => now.sections.find((s) => s.part === id);
      if (i === 0) {
        check(now.bubbleContext === 'statement' && now.annotated.length === 0 && now.totalAnnot === 3 && now.sections.length === 5, 'posgraph step 1: clean start with five sections expected');
        check(now.figureCount === 1 && /Position-time graph\./.test(now.figureAlt) && /from 2 to 6 s/.test(now.figureAlt), `posgraph step 1: statement figure or alt missing (${now.figureCount} / ${now.figureAlt})`);
        const prompts = now.sections.map((s) => s.promptText);
        check(
          prompts[0] === 'During which time interval is the object at rest?' &&
            prompts[1] === 'During which time interval does the object have the greatest speed?' &&
            prompts[2] === 'At what time does the object turn around?' &&
            /^Calculate the total distance traveled from/i.test(prompts[3]) &&
            /^Calculate the total displacement from/i.test(prompts[4]),
          `posgraph step 1: prompts wrong (${prompts.join(' | ')})`,
        );
      }
      if (i === 1) {
        check(now.bubbleContext === 'statement' && now.annotated.join(',') === 'atrest,distance,displacement', `posgraph step 2: annotations wrong (${JSON.stringify(now.annotated)})`);
        check(now.annotatedInStatement.length === 0 && now.annotatedInPrompts.join(',') === 'atrest,distance,displacement', `posgraph step 2: annotations should live in prompts (${now.annotatedInStatement} / ${now.annotatedInPrompts})`);
        check(now.annotationSourceByKey.atrest === '\\overset{v=0}{\\underline{\\text{at rest}}}' && now.annotationSourceByKey.distance === '\\overset{d}{\\underline{\\text{distance}}}' && now.annotationSourceByKey.displacement === '\\overset{\\Delta x}{\\underline{\\text{displacement}}}', 'posgraph step 2: annotation sources wrong');
      }
      if (i === 2) {
        const a = part('a');
        check(a?.lines === 0 && a?.texts === 1 && /At rest from/.test(a.textSources[0]) && /2\.0\\s*s|2\.0 s/.test(a.textSources[0]), `posgraph step 3: at-rest answer wrong (${a?.textSources[0]})`);
      }
      if (i === 3) {
        const b = part('b');
        check(b?.texts === 1 && /Greatest speed from/.test(b.textSources[0]) && /6\.0/.test(b.textSources[0]) && /9\.0/.test(b.textSources[0]), `posgraph step 4: greatest-speed answer wrong (${b?.textSources[0]})`);
      }
      if (i === 4) {
        const c = part('c');
        check(c?.texts === 1 && /turns around at/.test(c.textSources[0]) && /6\.0/.test(c.textSources[0]), `posgraph step 5: turnaround answer wrong (${c?.textSources[0]})`);
      }
      if (i === 5) {
        const d = part('d');
        check(d?.lines === 5 && d.lineSources[0] === 'd_1=0\\ \\mathrm{m}' && d.lineSources[1] === 'd_2=6.0\\ \\mathrm{m}-2.0\\ \\mathrm{m}=4.0\\ \\mathrm{m}' && d.lineSources[2] === 'd_3=6.0\\ \\mathrm{m}-0\\ \\mathrm{m}=6.0\\ \\mathrm{m}' && d.lineSources[3] === 'd=0\\ \\mathrm{m}+4.0\\ \\mathrm{m}+6.0\\ \\mathrm{m}=10\\ \\mathrm{m}' && d.lineSources[4] === 'd=\\boxed{10\\ \\mathrm{m}}' && now.fboxCount === 1, `posgraph step 6: total distance solution wrong (${JSON.stringify(d?.lineSources)})`);
      }
      if (i === 6) check(part('e')?.lines === 1 && part('e').lineSources[0] === '\\Delta x=x-x_0', 'posgraph step 7: displacement equation wrong');
      if (i === 7) {
        const e = part('e');
        check(e?.lines === 3 && e.lineSources[1] === '\\Delta x=0\\ \\mathrm{m}-2.0\\ \\mathrm{m}=-2.0\\ \\mathrm{m}' && e.lineSources[2] === '\\Delta x=\\boxed{2.0\\ \\mathrm{m}\\ \\text{west}}' && now.fboxCount === 2, `posgraph step 8: displacement answer wrong (${JSON.stringify(e?.lineSources)})`);
      }
      if (i === 8) {
        const e = part('e');
        check(now.bubbleSide && now.bubbleSectionPart === 'e' && e?.lines === 3, 'posgraph step 9: side question should sit inside part (e) and add no work');
        check(/Displacement compares only the final position with the start\./.test(now.bubbleVisibleText) && !/Distance counts/i.test(now.bubbleVisibleText) && !/cancels/i.test(now.bubbleVisibleText), `posgraph step 9: side question should only define displacement (${now.bubbleVisibleText})`);
        check(now.totalLines === 8 && now.fboxCount === 2, `posgraph final: expected 8 math lines and 2 boxes, got ${now.totalLines}/${now.fboxCount}`);
      }
    },
  });
  check(posGraphRun.flipCount >= 4, `desktop posgraph: expected at least 4 bubble relocations, got ${posGraphRun.flipCount}`);
  await finishAndReturnToLibrary(page, { steps: 9, side: '1 side question', title: 'Position-Time Graph', shotName: 'desktop-posgraph-finish.png' });

  // --- Velocity-Time Graph
  await page.locator('[data-problem-id="velocity-time-graph"]').click();
  await waitForProblem(page, 'velocity-time-graph');
  const velGraphShots = {
    0: 'desktop-velgraph-01-read.png',
    1: 'desktop-velgraph-02-annotate.png',
    2: 'desktop-velgraph-03-speed-up.png',
    5: 'desktop-velgraph-06-acceleration.png',
    8: 'desktop-velgraph-09-area.png',
    9: 'desktop-velgraph-10-side-question.png',
  };
  const velGraphRun = await walkForward(page, VELGRAPH, {
    label: 'desktop',
    shots: velGraphShots,
    after: async (p, i) => {
      const now = await inspect(p);
      const part = (id) => now.sections.find((s) => s.part === id);
      if (i === 0) {
        check(now.bubbleContext === 'statement' && now.annotated.length === 0 && now.totalAnnot === 3 && now.sections.length === 5, 'velgraph step 1: clean start with five sections expected');
        check(now.figureCount === 1 && /Velocity-time graph\./.test(now.figureAlt) && /from 2 to 5 s/.test(now.figureAlt), `velgraph step 1: statement figure or alt missing (${now.figureCount} / ${now.figureAlt})`);
        const prompts = now.sections.map((s) => s.promptText);
        check(
          prompts[0] === 'During which time interval is the cyclist speeding up?' &&
            prompts[1] === 'During which time interval is the cyclist slowing down?' &&
            /^During which time interval does the cyclist move at constant velocity\?$/.test(prompts[2]) &&
            /^Calculate the acceleration for the interval/i.test(prompts[3]) &&
            /^Calculate the cyclist's displacement from/i.test(prompts[4]),
          `velgraph step 1: prompts wrong (${prompts.join(' | ')})`,
        );
      }
      if (i === 1) {
        check(now.bubbleContext === 'statement' && now.annotated.join(',') === 'constant,acceleration,displacement', `velgraph step 2: annotations wrong (${JSON.stringify(now.annotated)})`);
        check(now.annotatedInStatement.length === 0 && now.annotatedInPrompts.join(',') === 'constant,acceleration,displacement', `velgraph step 2: annotations should live in prompts (${now.annotatedInStatement} / ${now.annotatedInPrompts})`);
        check(now.annotationSourceByKey.constant === '\\overset{a=0}{\\underline{\\text{constant velocity}}}' && now.annotationSourceByKey.acceleration === '\\overset{a}{\\underline{\\text{acceleration}}}' && now.annotationSourceByKey.displacement === '\\overset{\\Delta x}{\\underline{\\text{displacement}}}', 'velgraph step 2: annotation sources wrong');
      }
      if (i === 2) {
        const a = part('a');
        check(a?.texts === 1 && /speeds up from/.test(a.textSources[0]) && /2\.0/.test(a.textSources[0]), `velgraph step 3: speeding-up interval wrong (${a?.textSources[0]})`);
      }
      if (i === 3) {
        const b = part('b');
        check(b?.texts === 1 && /slows down from/.test(b.textSources[0]) && /5\.0/.test(b.textSources[0]) && /7\.0/.test(b.textSources[0]), `velgraph step 4: slowing-down interval wrong (${b?.textSources[0]})`);
      }
      if (i === 4) {
        const c = part('c');
        check(c?.texts === 1 && /Constant velocity from/.test(c.textSources[0]) && /2\.0/.test(c.textSources[0]) && /5\.0/.test(c.textSources[0]), `velgraph step 5: constant-velocity interval wrong (${c?.textSources[0]})`);
      }
      if (i === 5) check(part('d')?.lines === 1 && part('d').lineSources[0] === 'a=\\frac{\\Delta v}{t}=\\frac{v-v_0}{t}', 'velgraph step 6: slope equation wrong');
      if (i === 6) {
        const d = part('d');
        check(d?.lines === 3 && d.lineSources[1] === 'a=\\frac{4.0\\ \\frac{\\mathrm{m}}{\\mathrm{s}}-0}{2.0\\ \\mathrm{s}}=2.0\\ \\frac{\\mathrm{m}}{\\mathrm{s^2}}' && d.lineSources[2] === 'a=\\boxed{2.0\\ \\frac{\\mathrm{m}}{\\mathrm{s^2}}\\ \\text{east}}' && now.fboxCount === 1, `velgraph step 7: acceleration solution wrong (${JSON.stringify(d?.lineSources)})`);
      }
      if (i === 7) check(part('e')?.lines === 1 && part('e').lineSources[0] === '\\Delta x=\\frac{1}{2}(b_1+b_2)h', 'velgraph step 8: trapezoid area equation wrong');
      if (i === 8) {
        const e = part('e');
        check(
          e?.lines === 4 &&
            e.lineSources[1] === '\\Delta x=\\frac{1}{2}(7.0\\ \\mathrm{s}+3.0\\ \\mathrm{s})\\left(4.0\\ \\frac{\\mathrm{m}}{\\mathrm{s}}\\right)' &&
            e.lineSources[2] === '\\Delta x=\\frac{1}{2}(10.0\\ \\mathrm{s})\\left(4.0\\ \\frac{\\mathrm{m}}{\\mathrm{s}}\\right)=20\\ \\mathrm{m}' &&
            e.lineSources[3] === '\\Delta x=\\boxed{20\\ \\mathrm{m}\\ \\text{east}}' &&
            now.fboxCount === 2,
          `velgraph step 9: trapezoid area solution wrong (${JSON.stringify(e?.lineSources)})`,
        );
      }
      if (i === 9) {
        const e = part('e');
        check(now.bubbleSide && now.bubbleSectionPart === 'e' && e?.lines === 4, 'velgraph step 10: side question should sit inside part (e) and add no work');
        check(/Area is velocity multiplied by time/i.test(now.bubbleVisibleText) && /displacement/i.test(now.bubbleVisibleText), `velgraph step 10: side question should explain area as displacement (${now.bubbleVisibleText})`);
        check(now.totalLines === 7 && now.fboxCount === 2, `velgraph final: expected 7 math lines and 2 boxes, got ${now.totalLines}/${now.fboxCount}`);
      }
    },
  });
  check(velGraphRun.flipCount >= 4, `desktop velgraph: expected at least 4 bubble relocations, got ${velGraphRun.flipCount}`);
  await finishAndReturnToLibrary(page, { steps: 10, side: '1 side question', title: 'Velocity-Time Graph', shotName: 'desktop-velgraph-finish.png' });

  const allSolved = await page.evaluate(() => JSON.parse(localStorage.getItem('solver:completed:v1') || '[]'));
  for (const id of EXPECTED_LIBRARY_ORDER) {
    check(allSolved.includes(id), `completed storage missing ${id}: ${JSON.stringify(allSolved)}`);
    const cls = await page.locator(`[data-problem-id="${id}"]`).getAttribute('class');
    check(cls.includes('is-done'), `library after all 14 finishes: ${id} card should be solved`);
  }
  check((await page.locator('.solved-badge').count()) === problems.length, 'library after all 14 finishes: every card should show a solved badge');
  await shot(page, 'desktop-library-all-solved.png', { fullPage: true });
}

// ---------------------------------------------------------------------------
// Mobile pass (390 x 844)
// ---------------------------------------------------------------------------

async function mobilePass(browser, base) {
  const errors = [];
  const context = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true,
  });
  const page = await context.newPage();
  attachErrorCollection(page, errors, 'mobile');
  page.setDefaultTimeout(12000);

  await page.goto(`${base}/solver/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#problem-grid .problem-card');
  let info = await page.evaluate(() => ({
    overflowX: document.documentElement.scrollWidth - window.innerWidth,
    cards: document.querySelectorAll('#problem-grid .problem-card').length,
  }));
  check(info.cards === problems.length, `mobile library: expected ${problems.length} cards, got ${info.cards}`);
  check(info.overflowX <= 1, `mobile library: horizontal overflow ${info.overflowX}px`);
  await shot(page, 'mobile-library.png', { fullPage: true });

  // Lifted Crate full pass
  await page.locator('[data-problem-id="lifted-crate"]').click();
  await waitForProblem(page, 'lifted-crate');
  const liftedShots = {
    0: 'mobile-lifted-01-read.png',
    1: 'mobile-lifted-02-annotate.png',
    2: 'mobile-lifted-03-fbd-object.png',
    3: 'mobile-lifted-04-side-question.png',
    5: 'mobile-lifted-06-fbd.png',
    7: 'mobile-lifted-08-weight.png',
    12: 'mobile-lifted-13-rearrange.png',
    13: 'mobile-lifted-14-substitute.png',
    14: 'mobile-lifted-15-final.png',
  };
  const liftedRun = await walkForward(page, LIFTED, {
    label: 'mobile',
    mobile: true,
    shots: liftedShots,
    after: async (p, i) => {
      const now = await inspect(p);
      if (i === 0) {
        check(now.stageScrollable === false && now.navPos === 'fixed' && now.topbarPos === 'sticky', 'mobile: expected page scroll, fixed footer, sticky top bar');
        check(now.annotated.length === 0, 'mobile step 1: statement should start unannotated');
        check(now.sections.length === 4 && now.sections.every((s) => s.lines === 0 && !s.fbdObject), 'mobile step 1: four empty question headings should be visible');
      }
      if (i === 1) check(now.annotated.length === 3 && now.sections.length === 4 && now.sections.every((s) => s.lines === 0 && !s.fbdObject), 'mobile step 2: annotations appear before work starts');
      if (i === 2) check(now.sections[0]?.fbdObject && now.totalFbdArrows === 0, 'mobile step 3: only the object square in FBD');
    },
  });
  check(liftedRun.flipCount >= 3, `mobile lifted: expected bubble movement on several beats, got ${liftedRun.flipCount}`);

  // Drawer on mobile + jump + screenshot
  await page.locator('#steps-toggle').click();
  await page.waitForSelector('#walkthrough.rail-open');
  await page.waitForTimeout(320);
  info = await inspect(page);
  check(info.railOpen && !info.railInert && !info.railBackdropHidden && info.focusedOutlineActive, 'mobile drawer: open/focus state wrong');
  await shot(page, 'mobile-steps-drawer.png');
  await page.locator('#rail-list .rail-item[data-step="3"]').click();
  await waitForStep(page, 4, 15);
  await page.waitForTimeout(450);
  info = await inspect(page);
  check(!info.railOpen && info.railInert && info.focusId === 'steps-toggle', 'mobile drawer: should close and restore focus after jump');
  await verifyStep(page, LIFTED, 3, 'mobile-after-drawer', { mobile: true });
  // Jump back to the final step through the drawer
  await page.locator('#steps-toggle').click();
  await page.waitForSelector('#walkthrough.rail-open');
  await page.waitForTimeout(280);
  await page.locator('#rail-list .rail-item[data-step="14"]').click();
  await waitForStep(page, 15, 15);
  await page.waitForTimeout(450);
  await verifyStep(page, LIFTED, 14, 'mobile-jump-final', { mobile: true });

  // Finish modal on mobile
  await page.locator('#btn-next').click();
  await page.waitForSelector('.finish-card');
  await page.waitForTimeout(350);
  const modalBox = await page.evaluate(() => {
    const r = document.querySelector('.finish-card').getBoundingClientRect();
    return { top: Math.round(r.top), bottom: Math.round(r.bottom), overflowX: document.documentElement.scrollWidth - window.innerWidth };
  });
  check(modalBox.top >= 0 && modalBox.bottom <= 844, `mobile finish modal: outside viewport (${JSON.stringify(modalBox)})`);
  check(modalBox.overflowX <= 1, `mobile finish modal: horizontal overflow ${modalBox.overflowX}px`);
  const liftedMobilePrimary = await page.locator('.finish-actions .btn-primary').innerText();
  check(/Back to all problems/i.test(liftedMobilePrimary), `mobile lifted finish: last problem primary action should return to all problems, got "${liftedMobilePrimary}"`);
  await shot(page, 'mobile-lifted-finish.png');
  await page.locator('#finish-close').click();
  await page.waitForSelector('.finish-card', { state: 'detached' });
  await page.locator('#back-to-library').click();
  await page.waitForSelector('.library-view');

  // Friction full pass
  await page.locator('[data-problem-id="friction-net-force"]').click();
  await waitForProblem(page, 'friction-net-force');
  const frictionShots = {
    0: 'mobile-friction-01-read.png',
    1: 'mobile-friction-02-annotate-knowns.png',
    2: 'mobile-friction-03-annotate-goal.png',
    4: 'mobile-friction-05-push-arrow.png',
    7: 'mobile-friction-08-fbd-full.png',
    9: 'mobile-friction-10-rearrange.png',
    10: 'mobile-friction-11-substitute.png',
    11: 'mobile-friction-12-interpret-sign.png',
    12: 'mobile-friction-13-final.png',
  };
  const frictionRun = await walkForward(page, FRICTION, { label: 'mobile', mobile: true, shots: frictionShots });
  check(frictionRun.flipCount >= 3, `mobile friction: expected bubble movement on several beats, got ${frictionRun.flipCount}`);

  await page.locator('#btn-next').click();
  await page.waitForSelector('.finish-card');
  await page.waitForTimeout(350);
  const mobileFrictionFinish = await page.locator('#finish-desc').innerText();
  check(mobileFrictionFinish.includes('13 steps') && mobileFrictionFinish.includes('1 side question'), `mobile friction finish text wrong: "${mobileFrictionFinish}"`);
  await page.locator('.finish-actions a[href="#/"]').click();
  await page.waitForSelector('.library-view');

  // Mass, Weight & Inertia full pass
  await page.locator('[data-problem-id="mass-weight-inertia"]').click();
  await waitForProblem(page, 'mass-weight-inertia');
  const massShots = {
    0: 'mobile-mass-01-read.png',
    1: 'mobile-mass-02-annotate.png',
    3: 'mobile-mass-04-weight.png',
    4: 'mobile-mass-05-explain.png',
    7: 'mobile-mass-08-acceleration.png',
    8: 'mobile-mass-09-final.png',
  };
  const mobileMassRun = await walkForward(page, MASS, {
    label: 'mobile',
    mobile: true,
    shots: massShots,
    after: async (p, i) => {
      const now = await inspect(p);
      if (i === 0) {
        check(now.annotated.length === 0 && now.sections.length === 4 && now.sections.every((s) => s.lines === 0 && s.texts === 0), 'mobile mass step 1: clean unannotated statement and empty headings expected');
      }
      if (i === 8) {
        const partD = now.sections.find((s) => s.part === 'd');
        check(partD?.texts === 1 && now.fboxCount === 2, 'mobile mass final: written answer and two boxed answers expected');
      }
    },
  });
  check(mobileMassRun.flipCount >= 3, `mobile mass: expected bubble movement on several beats, got ${mobileMassRun.flipCount}`);
  await page.locator('#btn-next').click();
  await page.waitForSelector('.finish-card');
  await page.waitForTimeout(350);
  const mobileMassFinish = await page.locator('#finish-desc').innerText();
  check(mobileMassFinish.includes('9 steps') && mobileMassFinish.includes('1 side question'), `mobile mass finish text wrong: "${mobileMassFinish}"`);
  const mobileMassModalOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(mobileMassModalOverflow <= 1, `mobile mass finish modal: horizontal overflow ${mobileMassModalOverflow}px`);
  await page.locator('.finish-actions a[href="#/"]').click();
  await page.waitForSelector('.library-view');

  // Hanging Sign full pass
  await page.locator('[data-problem-id="hanging-sign"]').click();
  await waitForProblem(page, 'hanging-sign');
  const signShots = {
    0: 'mobile-sign-01-read.png',
    1: 'mobile-sign-02-annotate.png',
    2: 'mobile-sign-03-fbd-object.png',
    4: 'mobile-sign-05-first-arrow.png',
    6: 'mobile-sign-07-third-arrow.png',
    7: 'mobile-sign-08-fbd-full.png',
    10: 'mobile-sign-11-direct-path.png',
    11: 'mobile-sign-12-individual-forces.png',
    12: 'mobile-sign-13-rearrange.png',
    13: 'mobile-sign-14-substitute.png',
    14: 'mobile-sign-15-final.png',
  };
  const mobileSignRun = await walkForward(page, SIGN, {
    label: 'mobile',
    mobile: true,
    shots: signShots,
    after: async (p, i) => {
      const now = await inspect(p);
      if (i === 0) {
        check(now.annotated.length === 0 && now.sections.length === 3 && now.sections.every((s) => s.lines === 0 && !s.fbdObject), 'mobile sign step 1: clean unannotated statement and empty headings expected');
      }
      if (i === 7) {
        check(now.totalFbdArrows === 4 && now.sections[0].fbdAria === 'Free-body diagram. Forces: F T up, F T up, F T up, F g down.', `mobile sign step 8: full FBD should have three tensions up and weight down (${now.sections[0].fbdAria})`);
      }
      if (i === 14) {
        check(now.fboxCount === 2 && now.totalLines === 9, 'mobile sign final: two boxed answers across nine work lines expected');
      }
    },
  });
  check(mobileSignRun.flipCount >= 4, `mobile sign: expected bubble movement on several beats, got ${mobileSignRun.flipCount}`);
  await page.locator('#btn-next').click();
  await page.waitForSelector('.finish-card');
  await page.waitForTimeout(350);
  const mobileSignFinish = await page.locator('#finish-desc').innerText();
  check(mobileSignFinish.includes('15 steps') && mobileSignFinish.includes('1 side question'), `mobile sign finish text wrong: "${mobileSignFinish}"`);
  const mobileSignModalOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  check(mobileSignModalOverflow <= 1, `mobile sign finish modal: horizontal overflow ${mobileSignModalOverflow}px`);
  await shot(page, 'mobile-sign-finish.png');
  await page.locator('.finish-actions a[href="#/"]').click();
  await page.waitForSelector('.library-view');
  check((await page.locator('.solved-badge').count()) === 4, 'mobile library: four problems should be solved before the new problems');

  await mobileNewProblems(page);
  await mobileKinProblems(page);

  await context.close();
  return errors;
}

async function finishMobileAndReturn(page, { steps, side, title, index, shotName = null }) {
  await page.locator('#btn-next').click();
  await page.waitForSelector('.finish-card');
  await page.waitForTimeout(350);
  const desc = await page.locator('#finish-desc').innerText();
  check(desc.includes(`${steps} steps`) && desc.includes(side), `mobile finish text wrong for ${title}: "${desc}"`);
  const modalBox = await page.evaluate(() => {
    const r = document.querySelector('.finish-card').getBoundingClientRect();
    return { top: Math.round(r.top), bottom: Math.round(r.bottom), overflowX: document.documentElement.scrollWidth - window.innerWidth };
  });
  check(modalBox.top >= 0 && modalBox.bottom <= 844, `mobile finish modal outside viewport for ${title}: ${JSON.stringify(modalBox)}`);
  check(modalBox.overflowX <= 1, `mobile finish modal overflows horizontally for ${title}: ${modalBox.overflowX}px`);
  if (shotName) await shot(page, shotName);
  if (index === problems.length - 1) {
    const primary = await page.locator('.finish-actions .btn-primary').innerText();
    check(/Back to all problems/i.test(primary), `mobile ${title} finish: last problem primary action wrong ("${primary}")`);
    await page.locator('.finish-actions .btn-primary').click();
  } else {
    await page.locator('.finish-actions a[href="#/"]').click();
  }
  await page.waitForSelector('.library-view');
  check((await page.locator(`[data-problem-id="${problems[index].id}"]`).getAttribute('class')).includes('is-done'), `mobile library: ${problems[index].id} should be marked solved`);
}

async function mobileNewProblems(page) {
  // Elevator Scale
  await page.locator('[data-problem-id="elevator-scale"]').click();
  await waitForProblem(page, 'elevator-scale');
  const elevatorShots = {
    0: 'mobile-elevator-01-read.png',
    1: 'mobile-elevator-02-annotate.png',
    5: 'mobile-elevator-06-net-force.png',
    9: 'mobile-elevator-10-substitute.png',
    10: 'mobile-elevator-11-final.png',
  };
  const elevatorRun = await walkForward(page, ELEVATOR, {
    label: 'mobile',
    mobile: true,
    shots: elevatorShots,
    after: async (p, i) => {
      const now = await inspect(p);
      if (i === 0) check(now.annotated.length === 0 && now.sections.length === 3 && now.sections.every((s) => s.lines === 0), 'mobile elevator step 1: clean start expected');
      if (i === 10) check(now.fboxCount === 3 && now.totalLines === 11, 'mobile elevator final: 11 lines and 3 boxes expected');
    },
  });
  check(elevatorRun.flipCount >= 3, `mobile elevator: expected bubble movement, got ${elevatorRun.flipCount}`);
  await finishMobileAndReturn(page, { steps: 11, side: '1 side question', title: 'Elevator Scale', index: 9, shotName: 'mobile-elevator-finish.png' });

  // Friction Coefficients
  await page.locator('[data-problem-id="friction-coefficients"]').click();
  await waitForProblem(page, 'friction-coefficients');
  const coeffShots = {
    0: 'mobile-coeff-01-read.png',
    1: 'mobile-coeff-02-annotate.png',
    2: 'mobile-coeff-03-describe.png',
    5: 'mobile-coeff-06-normal.png',
    7: 'mobile-coeff-08-muk.png',
    9: 'mobile-coeff-10-mus.png',
    12: 'mobile-coeff-13-new-normal.png',
    14: 'mobile-coeff-15-side-question.png',
    16: 'mobile-coeff-17-new-kinetic.png',
    17: 'mobile-coeff-18-final.png',
  };
  const coeffRun = await walkForward(page, COEFF, {
    label: 'mobile',
    mobile: true,
    shots: coeffShots,
    after: async (p, i) => {
      const now = await inspect(p);
      if (i === 0) check(now.annotated.length === 0 && now.sections.length === 5, 'mobile coeff step 1: clean start with five sections expected');
      if (i === 5) check(now.sections.find((s) => s.part === 'b')?.lineSources[2] === 'F_N=-(-490\\ \\mathrm{N})=\\boxed{490\\ \\mathrm{N}\\ \\text{upward}}', 'mobile coeff step 6: normal force should use F_N = -F_g and the signed weight');
      if (i === 17) check(now.fboxCount === 5 && now.totalLines === 18, 'mobile coeff final: 18 math lines and 5 boxes expected');
    },
  });
  check(coeffRun.flipCount >= 5, `mobile coeff: expected bubble movement, got ${coeffRun.flipCount}`);
  await finishMobileAndReturn(page, { steps: 18, side: '1 side question', title: 'Friction Coefficients', index: 8, shotName: 'mobile-coeff-finish.png' });

  // Universal Gravitation
  await page.locator('[data-problem-id="universal-gravitation"]').click();
  await waitForProblem(page, 'universal-gravitation');
  const gravShots = {
    0: 'mobile-grav-01-read.png',
    1: 'mobile-grav-02-annotate.png',
    4: 'mobile-grav-05-substitute.png',
    5: 'mobile-grav-06-mass.png',
    6: 'mobile-grav-07-inverse-square.png',
    7: 'mobile-grav-08-side-question.png',
    8: 'mobile-grav-09-distance-rearrange.png',
    9: 'mobile-grav-10-distance-sub.png',
    10: 'mobile-grav-11-final.png',
  };
  const gravRun = await walkForward(page, GRAV, {
    label: 'mobile',
    mobile: true,
    shots: gravShots,
    after: async (p, i) => {
      const now = await inspect(p);
      if (i === 0) check(now.annotated.length === 0 && now.sections.length === 2, 'mobile grav step 1: clean start with two sections expected');
      if (i === 10) check(now.fboxCount === 2 && now.totalLines === 10, 'mobile grav final: 10 lines and 2 boxes expected');
    },
  });
  check(gravRun.flipCount >= 3, `mobile grav: expected bubble movement, got ${gravRun.flipCount}`);
  await finishMobileAndReturn(page, { steps: 11, side: '1 side question', title: 'Universal Gravitation', index: 7, shotName: 'mobile-grav-finish.png' });

  // Moments Balance
  await page.locator('[data-problem-id="moments-balance"]').click();
  await waitForProblem(page, 'moments-balance');
  const momentShots = {
    0: 'mobile-moments-01-read.png',
    1: 'mobile-moments-02-annotate.png',
    4: 'mobile-moments-05-moments.png',
    5: 'mobile-moments-06-signed-sum.png',
    7: 'mobile-moments-08-net-moment.png',
    10: 'mobile-moments-11-distance-sub.png',
    11: 'mobile-moments-12-final.png',
  };
  const momentRun = await walkForward(page, MOMENTS, {
    label: 'mobile',
    mobile: true,
    shots: momentShots,
    after: async (p, i) => {
      const now = await inspect(p);
      if (i === 0) check(now.annotated.length === 0 && now.figureCount === 1 && now.sections.length === 2, 'mobile moments step 1: figure and two empty sections expected');
      if (i === 11) check(now.fboxCount === 2 && now.totalLines === 13, 'mobile moments final: 13 lines and 2 boxes expected');
    },
  });
  check(momentRun.flipCount >= 4, `mobile moments: expected bubble movement, got ${momentRun.flipCount}`);
  await finishMobileAndReturn(page, { steps: 12, side: '1 side question', title: 'Moments Balance', index: 6, shotName: 'mobile-moments-finish.png' });
  check((await page.locator('.solved-badge').count()) === 8, 'mobile library: eight problems should be solved after the FOR walkthroughs');
}

async function mobileKinProblems(page) {
  // Three Intervals Cyclist Trip
  await page.locator('[data-problem-id="three-leg-cyclist"]').click();
  await waitForProblem(page, 'three-leg-cyclist');
  const cyclistShots = {
    0: 'mobile-cyclist-01-read.png',
    1: 'mobile-cyclist-02-annotate.png',
    3: 'mobile-cyclist-04-distance.png',
    9: 'mobile-cyclist-10-displacement.png',
    10: 'mobile-cyclist-11-side-question.png',
    13: 'mobile-cyclist-14-explain.png',
  };
  const cyclistRun = await walkForward(page, CYCLIST, {
    label: 'mobile',
    mobile: true,
    shots: cyclistShots,
    after: async (p, i) => {
      const now = await inspect(p);
      if (i === 0) check(now.annotated.length === 0 && now.totalAnnot === 6 && now.sections.length === 5, 'mobile cyclist step 1: clean start with five sections expected');
      if (i === 13) {
        const e = now.sections.find((s) => s.part === 'e');
        check(now.fboxCount === 4 && now.totalLines === 14 && e?.texts === 2, 'mobile cyclist final: 14 math lines, 2 written lines, and 4 boxes expected');
      }
    },
  });
  check(cyclistRun.flipCount >= 5, `mobile cyclist: expected bubble movement, got ${cyclistRun.flipCount}`);
  await finishMobileAndReturn(page, { steps: 14, side: '1 side question', title: 'Three Intervals Cyclist Trip', index: 5, shotName: 'mobile-cyclist-finish.png' });

  // Go-Kart Slowing Down
  await page.locator('[data-problem-id="gokart-motion"]').click();
  await waitForProblem(page, 'gokart-motion');
  const gokartShots = {
    0: 'mobile-gokart-01-read.png',
    1: 'mobile-gokart-02-annotate.png',
    3: 'mobile-gokart-04-acceleration.png',
    5: 'mobile-gokart-06-side-question.png',
    7: 'mobile-gokart-08-distance.png',
  };
  const gokartRun = await walkForward(page, GOKART, {
    label: 'mobile',
    mobile: true,
    shots: gokartShots,
    after: async (p, i) => {
      const now = await inspect(p);
      if (i === 0) check(now.annotated.length === 0 && now.totalAnnot === 3 && now.sections.length === 3, 'mobile gokart step 1: clean start with three sections expected');
      if (i === 7) check(now.fboxCount === 2 && now.totalLines === 7, 'mobile gokart final: 7 math lines and 2 boxes expected');
    },
  });
  check(gokartRun.flipCount >= 3, `mobile gokart: expected bubble movement, got ${gokartRun.flipCount}`);
  await finishMobileAndReturn(page, { steps: 8, side: '1 side question', title: 'Go-Kart Slowing Down', index: 4, shotName: 'mobile-gokart-finish.png' });

  // Free-Fall Drop
  await page.locator('[data-problem-id="free-fall-drop"]').click();
  await waitForProblem(page, 'free-fall-drop');
  const freefallShots = {
    0: 'mobile-freefall-01-read.png',
    1: 'mobile-freefall-02-annotate.png',
    4: 'mobile-freefall-05-ground-speed.png',
    7: 'mobile-freefall-08-height.png',
  };
  const freefallRun = await walkForward(page, FREEFALL, {
    label: 'mobile',
    mobile: true,
    shots: freefallShots,
    after: async (p, i) => {
      const now = await inspect(p);
      if (i === 0) check(now.annotated.length === 0 && now.totalAnnot === 4 && now.sections.length === 2, 'mobile freefall step 1: clean start with two sections expected');
      if (i === 7) check(now.fboxCount === 2 && now.totalLines === 10, 'mobile freefall final: 10 math lines and 2 boxes expected');
    },
  });
  check(freefallRun.flipCount >= 3, `mobile freefall: expected bubble movement, got ${freefallRun.flipCount}`);
  await finishMobileAndReturn(page, { steps: 8, side: '', title: 'Free-Fall Drop', index: 3, shotName: 'mobile-freefall-finish.png' });

  // Reaction Time & Braking Distance
  await page.locator('[data-problem-id="reaction-braking"]').click();
  await waitForProblem(page, 'reaction-braking');
  const reactionShots = {
    0: 'mobile-reaction-01-read.png',
    1: 'mobile-reaction-02-annotate.png',
    3: 'mobile-reaction-04-reaction-distance.png',
    7: 'mobile-reaction-08-side-question.png',
    9: 'mobile-reaction-10-total-distance.png',
  };
  const reactionRun = await walkForward(page, REACTION, {
    label: 'mobile',
    mobile: true,
    shots: reactionShots,
    after: async (p, i) => {
      const now = await inspect(p);
      if (i === 0) check(now.annotated.length === 0 && now.totalAnnot === 3 && now.sections.length === 3, 'mobile reaction step 1: clean start with three sections expected');
      if (i === 9) check(now.fboxCount === 3 && now.totalLines === 12, 'mobile reaction final: 12 math lines and 3 boxes expected');
    },
  });
  check(reactionRun.flipCount >= 3, `mobile reaction: expected bubble movement, got ${reactionRun.flipCount}`);
  await finishMobileAndReturn(page, { steps: 10, side: '1 side question', title: 'Reaction Time & Braking Distance', index: 2, shotName: 'mobile-reaction-finish.png' });

  // Position-Time Graph
  await page.locator('[data-problem-id="position-time-graph"]').click();
  await waitForProblem(page, 'position-time-graph');
  const posGraphShots = {
    0: 'mobile-posgraph-01-read.png',
    1: 'mobile-posgraph-02-annotate.png',
    2: 'mobile-posgraph-03-rest.png',
    5: 'mobile-posgraph-06-distance.png',
    7: 'mobile-posgraph-08-displacement.png',
    8: 'mobile-posgraph-09-side-question.png',
  };
  const posGraphRun = await walkForward(page, POSGRAPH, {
    label: 'mobile',
    mobile: true,
    shots: posGraphShots,
    after: async (p, i) => {
      const now = await inspect(p);
      if (i === 0) check(now.annotated.length === 0 && now.figureCount === 1 && now.sections.length === 5, 'mobile posgraph step 1: graph and five empty sections expected');
      if (i === 8) check(now.fboxCount === 2 && now.totalLines === 8, 'mobile posgraph final: 8 math lines and 2 boxes expected');
    },
  });
  check(posGraphRun.flipCount >= 4, `mobile posgraph: expected bubble movement, got ${posGraphRun.flipCount}`);
  await finishMobileAndReturn(page, { steps: 9, side: '1 side question', title: 'Position-Time Graph', index: 1, shotName: 'mobile-posgraph-finish.png' });

  // Velocity-Time Graph
  await page.locator('[data-problem-id="velocity-time-graph"]').click();
  await waitForProblem(page, 'velocity-time-graph');
  const velGraphShots = {
    0: 'mobile-velgraph-01-read.png',
    1: 'mobile-velgraph-02-annotate.png',
    2: 'mobile-velgraph-03-speed-up.png',
    6: 'mobile-velgraph-07-acceleration.png',
    8: 'mobile-velgraph-09-area.png',
    9: 'mobile-velgraph-10-side-question.png',
  };
  const velGraphRun = await walkForward(page, VELGRAPH, {
    label: 'mobile',
    mobile: true,
    shots: velGraphShots,
    after: async (p, i) => {
      const now = await inspect(p);
      if (i === 0) check(now.annotated.length === 0 && now.figureCount === 1 && now.sections.length === 5, 'mobile velgraph step 1: graph and five empty sections expected');
      if (i === 9) check(now.fboxCount === 2 && now.totalLines === 7, 'mobile velgraph final: 7 math lines and 2 boxes expected');
    },
  });
  check(velGraphRun.flipCount >= 4, `mobile velgraph: expected bubble movement, got ${velGraphRun.flipCount}`);
  await finishMobileAndReturn(page, { steps: 10, side: '1 side question', title: 'Velocity-Time Graph', index: 0, shotName: 'mobile-velgraph-finish.png' });
  check((await page.locator('.solved-badge').count()) === problems.length, 'mobile library: every problem should be solved after all 14 passes');
}

// ---------------------------------------------------------------------------
// Viewport + reduced-motion pass
// ---------------------------------------------------------------------------

async function responsivePass(browser, base) {
  const errors = [];
  const context = await browser.newContext({ viewport: { width: 1366, height: 768 } });
  const page = await context.newPage();
  attachErrorCollection(page, errors, 'responsive');
  page.setDefaultTimeout(12000);

  const cases = [
    { width: 1366, height: 768, id: 'friction-net-force', problem: FRICTION, step: 13, total: 13, shot: 'viewport-1366x768-friction-final.png', stacked: false, title: 'Friction from Net Force' },
    { width: 1024, height: 768, id: 'lifted-crate', problem: LIFTED, step: 8, total: 15, shot: 'viewport-1024x768-lifted-weight.png', stacked: false, title: 'Lifted Crate' },
    { width: 768, height: 1024, id: 'friction-net-force', problem: FRICTION, step: 8, total: 13, shot: 'viewport-768x1024-friction-fbd.png', stacked: true, title: 'Friction from Net Force' },
    { width: 360, height: 740, id: 'lifted-crate', problem: LIFTED, step: 1, total: 15, shot: 'viewport-360x740-lifted-read.png', stacked: true, title: 'Lifted Crate' },
    { width: 360, height: 740, id: 'lifted-crate', problem: LIFTED, step: 3, total: 15, shot: 'viewport-360x740-lifted-dot.png', stacked: true, title: 'Lifted Crate' },
    { width: 360, height: 740, id: 'friction-net-force', problem: FRICTION, step: 1, total: 13, shot: 'viewport-360x740-friction-read.png', stacked: true, title: 'Friction from Net Force' },
    { width: 360, height: 740, id: 'friction-net-force', problem: FRICTION, step: 3, total: 13, shot: 'viewport-360x740-friction-annotate.png', stacked: true, title: 'Friction from Net Force' },
    { width: 360, height: 740, id: 'lifted-crate', problem: LIFTED, step: 15, total: 15, shot: 'viewport-360x740-lifted-final.png', stacked: true, title: 'Lifted Crate' },
    { width: 360, height: 740, id: 'friction-net-force', problem: FRICTION, step: 13, total: 13, shot: 'viewport-360x740-friction-final.png', stacked: true, title: 'Friction from Net Force' },
    { width: 1366, height: 768, id: 'hanging-sign', problem: SIGN, step: 15, total: 15, shot: 'viewport-1366x768-sign-final.png', stacked: false, title: 'Hanging Sign' },
    { width: 1024, height: 768, id: 'mass-weight-inertia', problem: MASS, step: 9, total: 9, shot: 'viewport-1024x768-mass-final.png', stacked: false, title: 'Mass, Weight & Inertia' },
    { width: 768, height: 1024, id: 'mass-weight-inertia', problem: MASS, step: 8, total: 9, shot: 'viewport-768x1024-mass-acceleration.png', stacked: true, title: 'Mass, Weight & Inertia' },
    { width: 768, height: 1024, id: 'hanging-sign', problem: SIGN, step: 8, total: 15, shot: 'viewport-768x1024-sign-fbd.png', stacked: true, title: 'Hanging Sign' },
    { width: 360, height: 740, id: 'mass-weight-inertia', problem: MASS, step: 1, total: 9, shot: 'viewport-360x740-mass-read.png', stacked: true, title: 'Mass, Weight & Inertia' },
    { width: 360, height: 740, id: 'mass-weight-inertia', problem: MASS, step: 8, total: 9, shot: 'viewport-360x740-mass-acceleration.png', stacked: true, title: 'Mass, Weight & Inertia' },
    { width: 360, height: 740, id: 'mass-weight-inertia', problem: MASS, step: 9, total: 9, shot: 'viewport-360x740-mass-final.png', stacked: true, title: 'Mass, Weight & Inertia' },
    { width: 360, height: 740, id: 'hanging-sign', problem: SIGN, step: 1, total: 15, shot: 'viewport-360x740-sign-read.png', stacked: true, title: 'Hanging Sign' },
    { width: 360, height: 740, id: 'hanging-sign', problem: SIGN, step: 8, total: 15, shot: 'viewport-360x740-sign-fbd.png', stacked: true, title: 'Hanging Sign' },
    { width: 360, height: 740, id: 'hanging-sign', problem: SIGN, step: 15, total: 15, shot: 'viewport-360x740-sign-final.png', stacked: true, title: 'Hanging Sign' },
    { width: 1366, height: 768, id: 'elevator-scale', problem: ELEVATOR, step: 11, total: 11, shot: 'viewport-1366x768-elevator-final.png', stacked: false, title: 'Elevator Scale' },
    { width: 1024, height: 768, id: 'friction-coefficients', problem: COEFF, step: 18, total: 18, shot: 'viewport-1024x768-coeff-final.png', stacked: false, title: 'Friction Coefficients' },
    { width: 768, height: 1024, id: 'moments-balance', problem: MOMENTS, step: 1, total: 12, shot: 'viewport-768x1024-moments-read.png', stacked: true, title: 'Moments Balance' },
    { width: 360, height: 740, id: 'elevator-scale', problem: ELEVATOR, step: 1, total: 11, shot: 'viewport-360x740-elevator-read.png', stacked: true, title: 'Elevator Scale' },
    { width: 360, height: 740, id: 'elevator-scale', problem: ELEVATOR, step: 11, total: 11, shot: 'viewport-360x740-elevator-final.png', stacked: true, title: 'Elevator Scale' },
    { width: 360, height: 740, id: 'friction-coefficients', problem: COEFF, step: 1, total: 18, shot: 'viewport-360x740-coeff-read.png', stacked: true, title: 'Friction Coefficients' },
    { width: 360, height: 740, id: 'friction-coefficients', problem: COEFF, step: 18, total: 18, shot: 'viewport-360x740-coeff-final.png', stacked: true, title: 'Friction Coefficients' },
    { width: 360, height: 740, id: 'universal-gravitation', problem: GRAV, step: 1, total: 11, shot: 'viewport-360x740-grav-read.png', stacked: true, title: 'Universal Gravitation' },
    { width: 360, height: 740, id: 'universal-gravitation', problem: GRAV, step: 5, total: 11, shot: 'viewport-360x740-grav-substitute.png', stacked: true, title: 'Universal Gravitation' },
    { width: 360, height: 740, id: 'universal-gravitation', problem: GRAV, step: 11, total: 11, shot: 'viewport-360x740-grav-final.png', stacked: true, title: 'Universal Gravitation' },
    { width: 360, height: 740, id: 'moments-balance', problem: MOMENTS, step: 1, total: 12, shot: 'viewport-360x740-moments-read.png', stacked: true, title: 'Moments Balance' },
    { width: 360, height: 740, id: 'moments-balance', problem: MOMENTS, step: 6, total: 12, shot: 'viewport-360x740-moments-signed.png', stacked: true, title: 'Moments Balance' },
    { width: 360, height: 740, id: 'moments-balance', problem: MOMENTS, step: 12, total: 12, shot: 'viewport-360x740-moments-final.png', stacked: true, title: 'Moments Balance' },
    { width: 1366, height: 768, id: 'three-leg-cyclist', problem: CYCLIST, step: 14, total: 14, shot: 'viewport-1366x768-cyclist-final.png', stacked: false, title: 'Three Intervals Cyclist Trip' },
    { width: 1024, height: 768, id: 'three-leg-cyclist', problem: CYCLIST, step: 10, total: 14, shot: 'viewport-1024x768-cyclist-displacement.png', stacked: false, title: 'Three Intervals Cyclist Trip' },
    { width: 768, height: 1024, id: 'position-time-graph', problem: POSGRAPH, step: 1, total: 9, shot: 'viewport-768x1024-posgraph-read.png', stacked: true, title: 'Position-Time Graph' },
    { width: 768, height: 1024, id: 'velocity-time-graph', problem: VELGRAPH, step: 9, total: 10, shot: 'viewport-768x1024-velgraph-area.png', stacked: true, title: 'Velocity-Time Graph' },
    { width: 360, height: 740, id: 'three-leg-cyclist', problem: CYCLIST, step: 1, total: 14, shot: 'viewport-360x740-cyclist-read.png', stacked: true, title: 'Three Intervals Cyclist Trip' },
    { width: 360, height: 740, id: 'three-leg-cyclist', problem: CYCLIST, step: 10, total: 14, shot: 'viewport-360x740-cyclist-displacement.png', stacked: true, title: 'Three Intervals Cyclist Trip' },
    { width: 360, height: 740, id: 'three-leg-cyclist', problem: CYCLIST, step: 14, total: 14, shot: 'viewport-360x740-cyclist-final.png', stacked: true, title: 'Three Intervals Cyclist Trip' },
    { width: 360, height: 740, id: 'gokart-motion', problem: GOKART, step: 1, total: 8, shot: 'viewport-360x740-gokart-read.png', stacked: true, title: 'Go-Kart Slowing Down' },
    { width: 360, height: 740, id: 'gokart-motion', problem: GOKART, step: 8, total: 8, shot: 'viewport-360x740-gokart-final.png', stacked: true, title: 'Go-Kart Slowing Down' },
    { width: 360, height: 740, id: 'free-fall-drop', problem: FREEFALL, step: 1, total: 8, shot: 'viewport-360x740-freefall-read.png', stacked: true, title: 'Free-Fall Drop' },
    { width: 360, height: 740, id: 'free-fall-drop', problem: FREEFALL, step: 8, total: 8, shot: 'viewport-360x740-freefall-final.png', stacked: true, title: 'Free-Fall Drop' },
    { width: 360, height: 740, id: 'reaction-braking', problem: REACTION, step: 1, total: 10, shot: 'viewport-360x740-reaction-read.png', stacked: true, title: 'Reaction Time & Braking Distance' },
    { width: 360, height: 740, id: 'reaction-braking', problem: REACTION, step: 10, total: 10, shot: 'viewport-360x740-reaction-final.png', stacked: true, title: 'Reaction Time & Braking Distance' },
    { width: 360, height: 740, id: 'position-time-graph', problem: POSGRAPH, step: 1, total: 9, shot: 'viewport-360x740-posgraph-read.png', stacked: true, title: 'Position-Time Graph' },
    { width: 360, height: 740, id: 'position-time-graph', problem: POSGRAPH, step: 6, total: 9, shot: 'viewport-360x740-posgraph-distance.png', stacked: true, title: 'Position-Time Graph' },
    { width: 360, height: 740, id: 'position-time-graph', problem: POSGRAPH, step: 9, total: 9, shot: 'viewport-360x740-posgraph-final.png', stacked: true, title: 'Position-Time Graph' },
    { width: 360, height: 740, id: 'velocity-time-graph', problem: VELGRAPH, step: 1, total: 10, shot: 'viewport-360x740-velgraph-read.png', stacked: true, title: 'Velocity-Time Graph' },
    { width: 360, height: 740, id: 'velocity-time-graph', problem: VELGRAPH, step: 9, total: 10, shot: 'viewport-360x740-velgraph-area.png', stacked: true, title: 'Velocity-Time Graph' },
    { width: 360, height: 740, id: 'velocity-time-graph', problem: VELGRAPH, step: 10, total: 10, shot: 'viewport-360x740-velgraph-final.png', stacked: true, title: 'Velocity-Time Graph' },
  ];

  for (const c of cases) {
    await page.setViewportSize({ width: c.width, height: c.height });
    await page.goto(`${base}/solver/#/${c.id}/${c.step}`, { waitUntil: 'networkidle' });
    await waitForProblem(page, c.id);
    await waitForStep(page, c.step, c.total);
    await page.waitForTimeout(500);
    const info = await inspect(page);
    const label = `viewport ${c.width}x${c.height} ${c.id}`;
    check(info.overflowX <= 1, `${label}: horizontal overflow ${info.overflowX}px`);
    check(info.stageOverflowX <= 1, `${label}: stage/sheet horizontal overflow ${info.stageOverflowX}px`);
    check(info.katexErrors === 0, `${label}: KaTeX errors`);
    check(info.bubbleCount === 1 && info.bubbleTextLen > 0, `${label}: bubble missing`);
    check(info.navBox.bottom <= c.height && info.navBox.bottom >= c.height - 2, `${label}: nav not anchored to bottom (${JSON.stringify(info.navBox)})`);
    check(info.navPos === (c.stacked ? 'fixed' : 'static'), `${label}: nav position is ${info.navPos}`);
    check(info.topbarPos === (c.stacked ? 'sticky' : 'static'), `${label}: topbar position is ${info.topbarPos}`);
    check(info.stageScrollable === !c.stacked, `${label}: stage scrolling mode mismatch`);
    check(info.railInert && !info.railOpen && info.railBackdropHidden, `${label}: Steps drawer should start closed`);
    if (c.stacked) {
      check(info.bubbleBox.top >= 48 && info.bubbleBox.bottom <= c.height - 58, `${label}: bubble not visible below top bar / above nav (${JSON.stringify(info.bubbleBox)})`);
    } else {
      check(info.bubbleBox.top >= info.stageBox.top - 2 && info.bubbleBox.bottom <= info.stageBox.bottom + 2, `${label}: bubble outside stage (${JSON.stringify(info.bubbleBox)})`);
    }
    const titleMetrics = await page.evaluate(() => {
      const el = document.querySelector('.topbar-problem');
      const toggle = document.getElementById('steps-toggle');
      return { text: el.textContent, truncated: el.scrollWidth > el.clientWidth + 1, toggleVisible: toggle.offsetParent !== null };
    });
    check(titleMetrics.text === c.title, `${label}: title is "${titleMetrics.text}"`);
    check(!titleMetrics.truncated, `${label}: title truncated`);
    check(titleMetrics.toggleVisible, `${label}: Steps toggle not visible`);
    await verifyStep(page, c.problem, c.step - 1, label, { mobile: c.stacked });
    await page.waitForTimeout(550);
    await shot(page, c.shot);
  }

  // Rapid Next: a second forward step during an active smooth scroll must stay monotonic.
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto(`${base}/solver/#/friction-coefficients/4`, { waitUntil: 'networkidle' });
  await waitForProblem(page, 'friction-coefficients');
  await waitForStep(page, 4, 18);
  await page.waitForTimeout(450);
  await installScrollSampler(page, 1100);
  await page.locator('#btn-next').click();
  await page.waitForTimeout(90);
  await page.locator('#btn-next').click();
  await waitForStep(page, 6, 18);
  await page.waitForFunction(() => window.__scrollSampling === false, null, { timeout: 5000 });
  const rapidSamples = await readScrollSamples(page);
  checkForwardScrollSamples(rapidSamples, 'rapid Next friction-coefficients step 4->6');
  await verifyStep(page, COEFF, 5, 'rapid-next');

  // Reduced motion: navigation still works, bubble/scroll animations are skipped,
  // and forward scroll targets still never move backwards.
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(`${base}/solver/#/lifted-crate`, { waitUntil: 'networkidle' });
  await waitForProblem(page, 'lifted-crate');
  const reduced = await page.evaluate(() => {
    const inner = document.querySelector('#bubble .bubble-inner');
    return {
      duration: getComputedStyle(inner).animationDuration,
      transform: getComputedStyle(document.getElementById('bubble')).transform,
    };
  });
  check(parseFloat(reduced.duration) < 0.01, `reduced motion: bubble animation duration is ${reduced.duration}`);
  await installBubbleRecorder(page);
  await page.locator('#btn-next').click();
  await waitForStep(page, 2, 15);
  await page.waitForTimeout(120);
  const reducedAnims = await readBubbleAnimations(page);
  check(reducedAnims.length === 0, `reduced motion: bubble FLIP should be skipped, got ${JSON.stringify(reducedAnims)}`);
  const reducedInfo = await inspect(page);
  check(
    reducedInfo.bubbleContext === 'statement' &&
      reducedInfo.annotated.length === 3 &&
      reducedInfo.sections.length === 4 &&
      reducedInfo.sections.every((s) => s.lines === 0 && s.fbdArrows === 0 && !s.fbdObject) &&
      reducedInfo.overflowX <= 1,
    'reduced motion: Next did not advance cleanly from the unannotated statement to the annotated statement',
  );
  check(reducedInfo.katexErrors === 0, 'reduced motion: KaTeX errors');

  const reducedPositions = [];
  for (let step = 3; step <= 6; step += 1) {
    await page.locator('#btn-next').click();
    await waitForStep(page, step, 15);
    await page.waitForTimeout(80);
    reducedPositions.push(await readScrollPosition(page));
  }
  check(
    reducedPositions.every((pos, idx) => idx === 0 || pos >= reducedPositions[idx - 1] - 1),
    `reduced motion: forward navigation moved scroll backwards (${reducedPositions.map((v) => v.toFixed(1)).join(' -> ')})`,
  );

  await context.close();
  return errors;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

const server = await startServer();
const { port } = server.address();
const base = `http://127.0.0.1:${port}`;
let browser;
let allErrors = [];

try {
  browser = await chromium.launch();
  console.log(`Serving ${SITE_ROOT} at ${base}`);
  const desktopErrors = await desktopPass(browser, base);
  console.log(`Desktop pass finished (${desktopErrors.length} runtime errors)`);
  const mobileErrors = await mobilePass(browser, base);
  console.log(`Mobile pass finished (${mobileErrors.length} runtime errors)`);
  const responsiveErrors = await responsivePass(browser, base);
  console.log(`Viewport + reduced-motion pass finished (${responsiveErrors.length} runtime errors)`);
  allErrors = [...desktopErrors, ...mobileErrors, ...responsiveErrors];
} catch (error) {
  failures.push(`FATAL: ${error.stack || error.message}`);
} finally {
  if (browser) await browser.close();
  await new Promise((resolve) => server.close(resolve));
}

if (allErrors.length) failures.push(...allErrors);

if (failures.length) {
  console.error('\nFAILURES:');
  failures.forEach((f) => console.error(`  - ${f}`));
  console.error(`\nScreenshots: ${SHOTS_DIR}`);
  process.exit(1);
}

const shots = fs.readdirSync(SHOTS_DIR).filter((f) => f.endsWith('.png')).sort();
console.log(`\nOK — all desktop, mobile, viewport, and reduced-motion checks passed.`);
console.log(`Screenshots (${shots.length}) in ${SHOTS_DIR}`);
shots.forEach((f) => console.log(`  ${f}`));
