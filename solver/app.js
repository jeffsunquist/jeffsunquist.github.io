// Physics FRQ Problem Solver - router, step controller, bubble movement, and
// interactions for the clean single-sheet walkthrough.

import problems from './problems/index.js';
import { buildView } from './engine.js';
import * as R from './render.js';

const COMPLETED_KEY = 'solver:completed:v1';
const app = document.getElementById('app');

const mqStacked = window.matchMedia('(max-width: 959px)');
const mqReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

const state = {
  view: 'library',
  completed: loadCompleted(),
  problem: null,
  problemIndex: -1,
  stepIndex: 0,
  viewState: null,
  modalOpen: false,
  railOpen: false,
  els: null,
  lastFocusBeforeModal: null,
};

// ---------------------------------------------------------------------------
// Storage + utilities
// ---------------------------------------------------------------------------

function loadCompleted() {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(COMPLETED_KEY) || '[]');
    return new Set(Array.isArray(parsed) ? parsed : []);
  } catch {
    return new Set();
  }
}

function saveCompleted(set) {
  try {
    window.localStorage.setItem(COMPLETED_KEY, JSON.stringify([...set]));
  } catch {
    // Progress saving is optional (for example in private browsing).
  }
}

const SCROLL_MS = 420;
let activeScrollRaf = 0;

function cancelScrollAnimation() {
  if (activeScrollRaf) {
    window.cancelAnimationFrame(activeScrollRaf);
    activeScrollRaf = 0;
  }
}

function animateScrollTo(ctx, targetY, { animate = false } = {}) {
  cancelScrollAnimation();
  const startY = ctx.position();
  const delta = targetY - startY;
  if (Math.abs(delta) < 1) return;

  if (!animate || mqReducedMotion.matches) {
    ctx.setPosition(targetY);
    return;
  }

  const start = performance.now();
  const tick = (now) => {
    const t = Math.min(1, Math.max(0, (now - start) / SCROLL_MS));
    const eased = 1 - Math.pow(1 - t, 3);
    ctx.setPosition(startY + delta * eased);
    if (t < 1) {
      activeScrollRaf = window.requestAnimationFrame(tick);
    } else {
      activeScrollRaf = 0;
      ctx.setPosition(targetY);
    }
  };
  activeScrollRaf = window.requestAnimationFrame(tick);
}

function canonicalHash(problemId, index) {
  return `#/${problemId}/${index + 1}`;
}

function isStacked() {
  return mqStacked.matches;
}

// ---------------------------------------------------------------------------
// Routing
// ---------------------------------------------------------------------------

function parseRoute() {
  const rawHash = window.location.hash.replace(/^#\/?/, '');
  if (!rawHash) return { view: 'library' };
  const segments = rawHash.split('/').filter(Boolean);
  let id = segments[0] || '';
  try {
    id = decodeURIComponent(id);
  } catch {
    // Keep the raw segment if it is not valid percent-encoding.
  }
  const problem = problems.find((p) => p.id === id);
  if (!problem) return { view: 'library', unknown: true };

  let index = 0;
  if (segments[1] !== undefined) {
    const n = Number.parseInt(segments[1], 10);
    if (Number.isFinite(n)) index = Math.max(0, Math.min(problem.steps.length - 1, n - 1));
  }
  return { view: 'walkthrough', problem, index };
}

function route() {
  const next = parseRoute();
  if (next.view === 'library') {
    if (next.unknown) window.history.replaceState(null, '', '#/');
    showLibrary({ scrollTop: true });
    return;
  }
  mountWalkthrough(next.problem, next.index);
}

// ---------------------------------------------------------------------------
// Library view
// ---------------------------------------------------------------------------

function showLibrary({ scrollTop = true } = {}) {
  cancelScrollAnimation();
  state.view = 'library';
  state.problem = null;
  state.problemIndex = -1;
  state.viewState = null;
  state.modalOpen = false;
  state.railOpen = false;
  state.els = null;
  state.completed = loadCompleted();

  document.title = 'Physics FRQ Problem Solver';
  app.className = 'app view-library';
  app.innerHTML = R.renderLibrary(problems, state.completed);

  if (scrollTop) window.scrollTo(0, 0);
}

// ---------------------------------------------------------------------------
// Walkthrough mount
// ---------------------------------------------------------------------------

function mountWalkthrough(problem, index) {
  cancelScrollAnimation();
  const clamped = Math.max(0, Math.min(problem.steps.length - 1, index));
  const view = buildView(problem, clamped);

  state.view = 'walkthrough';
  state.problem = problem;
  state.problemIndex = problems.indexOf(problem);
  state.stepIndex = clamped;
  state.viewState = null;
  state.modalOpen = false;
  state.railOpen = false;
  state.lastFocusBeforeModal = null;
  document.title = `${problem.title} — Physics FRQ Problem Solver`;

  app.className = 'app view-walkthrough';
  app.innerHTML = R.renderWalkthroughShell(problem, view);

  const $ = (id) => document.getElementById(id);
  const els = {
    walkthrough: $('walkthrough'),
    topbar: $('topbar'),
    topProgressFill: $('top-progress-fill'),
    workspace: $('workspace'),
    navbar: $('navbar'),
    rail: $('rail'),
    railList: $('rail-list'),
    railClose: $('rail-close'),
    railBackdrop: $('rail-backdrop'),
    stepsToggle: $('steps-toggle'),
    stageScroll: $('stage-scroll'),
    sheet: $('sheet'),
    btnPrev: $('btn-prev'),
    btnNext: $('btn-next'),
    nextLabel: $('btn-next-label'),
    nextArrow: $('btn-next-arrow'),
    stepStatus: $('step-status'),
    progressBar: $('progress-bar'),
    progressFill: $('progress-fill'),
    finishRoot: $('finish-root'),
  };
  state.els = els;

  setRailInteractive(false);

  els.btnPrev.addEventListener('click', prevStep);
  els.btnNext.addEventListener('click', nextStep);
  els.stepsToggle.addEventListener('click', () => {
    if (state.railOpen) closeRail();
    else openRail();
  });
  els.railClose.addEventListener('click', () => closeRail());
  els.railBackdrop.addEventListener('click', () => closeRail());
  els.railList.addEventListener('click', (event) => {
    const button = event.target.closest('[data-step]');
    if (!button) return;
    goToStep(Number(button.dataset.step), { fromRail: true });
  });

  window.history.replaceState(null, '', canonicalHash(problem.id, clamped));
  window.scrollTo(0, 0);
  applyView(view, null, { animate: false, initial: true });
}

// ---------------------------------------------------------------------------
// Step navigation
// ---------------------------------------------------------------------------

function goToStep(nextIndex, { fromRail = false } = {}) {
  if (!state.els || !state.problem || !state.viewState) return;
  const total = state.problem.steps.length;
  const next = Math.max(0, Math.min(total - 1, nextIndex));

  if (next === state.stepIndex) {
    if (fromRail) closeRail();
    return;
  }

  const prevView = state.viewState;
  const nextView = buildView(state.problem, next);
  const forwardOne = next === state.stepIndex + 1;

  if (state.railOpen) closeRail({ restoreFocus: false });
  applyView(nextView, prevView, { animate: forwardOne, initial: false });

  if (fromRail) {
    closeRail({ restoreFocus: false });
    state.els.stepsToggle.focus({ preventScroll: true });
  }
}

function nextStep() {
  if (!state.els || !state.viewState) return;
  if (state.stepIndex >= state.problem.steps.length - 1) {
    openFinish();
    return;
  }
  goToStep(state.stepIndex + 1);
}

function prevStep() {
  if (!state.els || !state.viewState) return;
  if (state.stepIndex <= 0) return;
  goToStep(state.stepIndex - 1);
}

// ---------------------------------------------------------------------------
// Rendering a step
// ---------------------------------------------------------------------------

function applyView(view, prevView, { animate = false, initial = false } = {}) {
  if (!state.els || !state.problem) return;
  const els = state.els;
  const problem = state.problem;
  const forward = animate && !initial;

  cancelScrollAnimation();
  const forwardFrom = forward ? getScrollContext().position() : null;

  state.viewState = view;
  state.stepIndex = view.index;
  window.history.replaceState(null, '', canonicalHash(problem.id, view.index));

  // Remember the bubble's position in sheet coordinates so it can glide to its
  // new home (statement <-> work, and down through the work as it grows).
  const oldBubble = els.sheet.querySelector('#bubble');
  const oldBubbleTop = oldBubble ? oldBubble.offsetTop : null;

  // Steps drawer outline.
  els.railList.innerHTML = R.renderOutline(problem, view);
  scrollRailActive('auto');

  // The whole clean sheet is derived from beats 0..N.
  els.sheet.innerHTML = R.renderSheet(problem, view, prevView, { animate });
  els.sheet.style.minHeight = '';

  // If a shorter bubble would shrink the sheet below the reader's current
  // position, temporarily hold the previous scrollable height. This prevents
  // the browser from clamping scrollTop upward during a forward transition.
  if (forward && forwardFrom !== null) {
    const ctxAfter = getScrollContext();
    const overflow = forwardFrom - ctxAfter.max();
    if (overflow > 0) {
      els.sheet.style.minHeight = `${Math.ceil(els.sheet.offsetHeight + overflow + 2)}px`;
    }
    ctxAfter.setPosition(forwardFrom);
  }

  const newBubble = els.sheet.querySelector('#bubble');
  if (newBubble && animate && oldBubbleTop !== null && !mqReducedMotion.matches && typeof newBubble.animate === 'function') {
    const dy = oldBubbleTop - newBubble.offsetTop;
    if (Math.abs(dy) > 1) {
      newBubble.animate(
        [{ transform: `translateY(${dy}px)` }, { transform: 'translateY(0)' }],
        { duration: 420, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' },
      );
    }
  }

  // Footer navigation.
  const atStart = view.index === 0;
  const atEnd = view.index === view.total - 1;
  els.btnPrev.disabled = atStart;
  els.nextLabel.textContent = atEnd ? 'Finish' : 'Next';
  els.nextArrow.textContent = atEnd ? '✓' : '→';
  els.btnNext.classList.toggle('is-finish', atEnd);
  els.stepStatus.textContent = R.stepStatusText(view);
  const pct = `${(view.progress * 100).toFixed(2)}%`;
  els.progressFill.style.width = pct;
  els.topProgressFill.style.width = pct;
  els.progressBar.setAttribute('aria-valuenow', String(view.index + 1));
  els.progressBar.setAttribute('aria-valuemax', String(view.total));

  scrollAfterView(view, prevView, {
    animate,
    initial,
    forward,
    previousScroll: forwardFrom,
  });
}

// ---------------------------------------------------------------------------
// Scrolling helpers
// ---------------------------------------------------------------------------

function findBlockEl(key) {
  if (!state.els || !key) return null;
  const nodes = state.els.sheet.querySelectorAll('[data-key]');
  for (const node of nodes) {
    if (node.dataset.key === key) return node;
  }
  return null;
}

function scrollRailActive(behavior = 'auto') {
  if (!state.els) return;
  const list = state.els.railList;
  const active = list.querySelector('.rail-item.is-active');
  if (!active) return;
  const c = list.getBoundingClientRect();
  const t = active.getBoundingClientRect();
  const pad = 12;
  let delta = 0;
  if (t.top < c.top + pad) delta = t.top - c.top - pad;
  else if (t.bottom > c.bottom - pad) delta = t.bottom - c.bottom + pad;
  if (Math.abs(delta) >= 1) list.scrollTo({ top: list.scrollTop + delta, behavior });
}

/**
 * Return an adapter over whichever region scrolls the sheet: the stage itself
 * on wide screens, or the whole page on stacked/mobile layouts.
 *
 * Coordinates returned by offsetTopOf/offsetBottomOf are content coordinates
 * in the same space as the scroll position, so callers can align elements
 * below the sticky top bar / footer without doing viewport math twice.
 */
function getScrollContext() {
  const els = state.els;
  if (isStacked()) {
    return {
      topInset: 72,
      bottomInset: 82,
      viewportHeight: () => window.innerHeight,
      max: () => Math.max(0, document.documentElement.scrollHeight - window.innerHeight),
      position: () => window.scrollY,
      setPosition: (y) => window.scrollTo(0, y),
      offsetTopOf: (el) => window.scrollY + el.getBoundingClientRect().top,
      offsetBottomOf: (el) => window.scrollY + el.getBoundingClientRect().bottom,
    };
  }

  const scroller = els.stageScroll;
  return {
    topInset: 18,
    bottomInset: 24,
    viewportHeight: () => scroller.clientHeight,
    max: () => Math.max(0, scroller.scrollHeight - scroller.clientHeight),
    position: () => scroller.scrollTop,
    setPosition: (y) => {
      scroller.scrollTop = y;
    },
    offsetTopOf: (el) => scroller.scrollTop + el.getBoundingClientRect().top - scroller.getBoundingClientRect().top,
    offsetBottomOf: (el) => scroller.scrollTop + el.getBoundingClientRect().bottom - scroller.getBoundingClientRect().top,
  };
}

function scrollAfterView(view, prevView, { animate = false, initial = false, forward = false, previousScroll = null } = {}) {
  if (!state.els) return;
  const els = state.els;
  const bubble = els.sheet.querySelector('#bubble');
  const ctx = getScrollContext();

  if (initial && view.index === 0) {
    cancelScrollAnimation();
    ctx.setPosition(0);
    return;
  }

  let startEl = null;
  let endEl = bubble;

  if (view.step.kind === 'annotate') {
    startEl = els.sheet.querySelector('#statement');
    // An unknown quantity may live inside a question prompt; keep that prompt
    // in view on the beat that underlines it.
    const promptMark = els.sheet.querySelector('.work-section .annot.is-new');
    if (promptMark) endEl = promptMark.closest('.work-section') || bubble;
  } else {
    // Start at the first block created or modified by this beat.
    const touched = [];
    for (const section of view.sections) {
      for (const block of section.blocks) {
        if (block.createdBeat === view.index || (block.kind === 'fbd' && block.lastBeat === view.index)) touched.push(block);
      }
    }
    if (touched.length) startEl = findBlockEl(touched[0].key);

    // Side-question beats add no work: focus the block the bubble is clarifying.
    if (!startEl && view.bubbleAnchorKey) startEl = findBlockEl(view.bubbleAnchorKey);
    if (!startEl) startEl = bubble?.closest('.bubble-slot') || bubble;
  }

  if (!startEl || !bubble) return;

  const startTop = ctx.offsetTopOf(startEl);
  const endBottom = ctx.offsetBottomOf(endEl || bubble);
  const available = ctx.viewportHeight() - ctx.topInset - ctx.bottomInset;

  let target;
  if (endBottom - startTop <= available + 2) target = startTop - ctx.topInset;
  else target = endBottom - (ctx.viewportHeight() - ctx.bottomInset);

  if (forward) target = Math.max(target, previousScroll ?? 0, ctx.position());
  target = Math.max(0, Math.min(ctx.max(), target));
  animateScrollTo(ctx, target, { animate: animate && !initial });
}

// ---------------------------------------------------------------------------
// Steps drawer (available at every viewport size, closed by default)
// ---------------------------------------------------------------------------

function setRailInteractive(interactive) {
  if (!state.els) return;
  const { rail } = state.els;
  if (interactive) {
    rail.removeAttribute('inert');
    rail.removeAttribute('aria-hidden');
  } else {
    rail.setAttribute('inert', '');
    rail.setAttribute('aria-hidden', 'true');
  }
}

function openRail() {
  if (!state.els || state.railOpen) return;
  const els = state.els;
  state.railOpen = true;
  els.walkthrough.classList.add('rail-open');
  els.railBackdrop.hidden = false;
  els.stepsToggle.setAttribute('aria-expanded', 'true');
  setRailInteractive(true);
  scrollRailActive('auto');
  const active = els.railList.querySelector('.rail-item.is-active');
  window.requestAnimationFrame(() => {
    (active || els.railClose).focus({ preventScroll: true });
  });
}

function closeRail({ restoreFocus = true } = {}) {
  if (!state.els) return;
  const els = state.els;
  const wasOpen = state.railOpen;
  state.railOpen = false;
  els.walkthrough.classList.remove('rail-open');
  els.railBackdrop.hidden = true;
  els.stepsToggle.setAttribute('aria-expanded', 'false');
  setRailInteractive(false);
  if (restoreFocus && wasOpen) els.stepsToggle.focus({ preventScroll: true });
}

// ---------------------------------------------------------------------------
// Finish dialog
// ---------------------------------------------------------------------------

function openFinish() {
  if (!state.els || !state.problem || !state.viewState || state.modalOpen) return;
  const els = state.els;
  const problem = state.problem;

  if (!state.completed.has(problem.id)) {
    state.completed.add(problem.id);
    saveCompleted(state.completed);
  }

  const nextProblem = problems[state.problemIndex + 1] || null;
  state.lastFocusBeforeModal = document.activeElement;
  state.modalOpen = true;

  els.finishRoot.innerHTML = R.renderFinishModal(problem, state.viewState, nextProblem);
  [els.topbar, els.workspace, els.navbar].forEach((node) => node.setAttribute('inert', ''));

  const card = els.finishRoot.querySelector('.finish-card');
  const backdrop = document.getElementById('finish-backdrop');
  const closeBtn = document.getElementById('finish-close');
  const replayBtn = document.getElementById('finish-replay');

  closeBtn?.addEventListener('click', () => closeFinish());
  replayBtn?.addEventListener('click', () => {
    closeFinish({ restoreFocus: false });
    goToStep(0);
    state.els?.btnNext.focus({ preventScroll: true });
  });
  backdrop?.addEventListener('mousedown', (event) => {
    if (event.target === backdrop) closeFinish();
  });

  card?.focus({ preventScroll: true });
}

function closeFinish({ restoreFocus = true } = {}) {
  if (!state.els || !state.modalOpen) return;
  const els = state.els;
  state.modalOpen = false;
  els.finishRoot.innerHTML = '';
  [els.topbar, els.workspace, els.navbar].forEach((node) => node.removeAttribute('inert'));

  if (restoreFocus) {
    const previous = state.lastFocusBeforeModal;
    if (previous && previous.isConnected && typeof previous.focus === 'function') {
      previous.focus({ preventScroll: true });
    } else {
      els.btnNext.focus({ preventScroll: true });
    }
  }
  state.lastFocusBeforeModal = null;
}

function trapModalFocus(event) {
  if (!state.els) return;
  const card = state.els.finishRoot.querySelector('.finish-card');
  if (!card) return;
  const focusable = [...card.querySelectorAll('button, a[href]')].filter((el) => !el.disabled);
  if (!focusable.length) return;
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;

  if (event.shiftKey) {
    if (active === first || active === card || !card.contains(active)) {
      event.preventDefault();
      last.focus();
    }
  } else if (active === last) {
    event.preventDefault();
    first.focus();
  } else if (!card.contains(active)) {
    event.preventDefault();
    first.focus();
  }
}

// ---------------------------------------------------------------------------
// Global keyboard support
// ---------------------------------------------------------------------------

// Manual scrolling interrupts programmatic step scrolling.
window.addEventListener('wheel', cancelScrollAnimation, { passive: true });
window.addEventListener('touchstart', cancelScrollAnimation, { passive: true });
window.addEventListener('pointerdown', cancelScrollAnimation, { capture: true, passive: true });
window.addEventListener('keydown', (event) => {
  if (['PageUp', 'PageDown', 'Home', 'End'].includes(event.key)) cancelScrollAnimation();
});

document.addEventListener('keydown', (event) => {
  if (state.view !== 'walkthrough' || !state.els) return;

  if (state.modalOpen) {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeFinish();
    } else if (event.key === 'Tab') {
      trapModalFocus(event);
    }
    return;
  }

  if (event.key === 'Escape' && state.railOpen) {
    event.preventDefault();
    closeRail();
    return;
  }
  if (state.railOpen) return;

  const target = event.target;
  const tag = target?.tagName?.toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) return;
  if (event.altKey || event.ctrlKey || event.metaKey) return;

  if (event.key === 'ArrowRight') {
    event.preventDefault();
    nextStep();
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault();
    prevStep();
  } else if (event.key === ' ' || event.key === 'Spacebar') {
    if (tag === 'button' || tag === 'a') return;
    event.preventDefault();
    nextStep();
  }
});

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------

window.addEventListener('hashchange', route);
route();
