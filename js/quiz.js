/* quiz.js — ONE quiz engine for both tests.
   quiz.html            -> discovery mode
   quiz.html?mode=readiness -> readiness mode (timer + skill headings, no Likert) */

const READINESS_MINUTES = 30;
const WARN_SECONDS = 5 * 60; // visual warning in the last 5 minutes

// Everything that differs between the two modes lives here.
const MODES = {
  discovery: { title: 'Career Discovery Test', file: 'data/discovery.json', key: 'cc_quiz_discovery', likert: true, timer: false, skills: false, next: 'result.html' },
  readiness: { title: 'Readiness Test', file: 'data/readiness.json', key: 'cc_quiz_readiness', likert: false, timer: true, skills: true, next: 'dashboard.html' }
};

const mode = new URLSearchParams(location.search).get('mode') === 'readiness' ? 'readiness' : 'discovery';
const cfg = MODES[mode];
const root = document.getElementById('quiz');

let questions = [];
let careers = [];
let state = { answers: {}, likert: {}, index: 0, endsAt: null };
let timerId = null;
let submitted = false;

document.getElementById('quiz-title').textContent = cfg.title;
document.title = cfg.title + ' · Career Connect';

// ---------- Loading ----------
async function start() {
  showLoading(root);
  try {
    const [q, c] = await Promise.all([
      loadJSON(cfg.file),
      cfg.likert ? loadJSON('data/careers.json') : Promise.resolve([])
    ]);
    questions = q;
    careers = c;
  } catch (err) {
    showError(root, "We couldn't load the questions.", start);
    return;
  }
  if (!questions.length) {
    showEmpty(root, 'Nothing here yet… no questions are available.', { label: 'Back to home', href: 'home.html' });
    return;
  }
  restoreState();
  if (cfg.timer) {
    if (!state.endsAt) {
      state.endsAt = Date.now() + READINESS_MINUTES * 60 * 1000; // stored so a refresh keeps the timer
      saveState();
    }
    startTimer();
    if (secondsLeft() <= 0) return submitQuiz();
  }
  render();
}

function totalSteps() {
  return questions.length + (cfg.likert ? 1 : 0);
}

// Restore saved answers and position so a refresh loses nothing.
function restoreState() {
  const saved = store.get(cfg.key) || {};
  state.answers = saved.answers || {};
  state.likert = saved.likert || {};
  state.endsAt = saved.endsAt || null;
  const idx = Number.isInteger(saved.index) ? saved.index : 0;
  state.index = Math.min(Math.max(idx, 0), totalSteps() - 1);
}

function saveState() {
  store.set(cfg.key, state);
}

function answeredCount() {
  return questions.filter((q) => state.answers[q.id] !== undefined).length;
}

// ---------- Rendering ----------
function isLikertStep() {
  return cfg.likert && state.index === questions.length;
}

function render() {
  const onLikert = isLikertStep();
  root.innerHTML = timerHtml() + progressHtml(onLikert) + (onLikert ? likertHtml() : questionHtml()) + navHtml(onLikert);
  bindEvents(onLikert);
  if (cfg.timer) tick();
}

function timerHtml() {
  if (!cfg.timer) return '';
  return '<div id="timer" class="sticky top-16 z-20 mb-4 flex min-h-[44px] items-center justify-between rounded-lg border bg-white px-4 py-2 font-semibold" role="timer">' +
    '<span id="timer-note" class="text-sm"></span><span id="timer-text" class="text-lg tabular-nums"></span></div>';
}

function progressHtml(onLikert) {
  const n = questions.length;
  const pct = Math.round(((state.index + (onLikert ? 0 : 1)) / totalSteps()) * 100);
  const label = onLikert ? 'Final step: rate your interest' : 'Question ' + (state.index + 1) + ' of ' + n;
  return '<div class="mb-4"><p class="mb-1 text-sm font-medium text-slate-700">' + label + '</p>' +
    '<div class="h-3 w-full overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '" aria-label="Progress">' +
    '<div class="h-full rounded-full bg-brand transition-all" style="width:' + pct + '%"></div></div></div>';
}

function questionHtml() {
  const q = questions[state.index];
  const chosen = state.answers[q.id];
  const skill = cfg.skills && q.skill
    ? '<h2 class="mb-2 inline-block rounded-full bg-brand-light px-3 py-1 text-sm font-semibold text-brand">Skill: ' + escapeHtml(q.skill) + '</h2>'
    : '';
  const options = q.options.map((opt, i) => {
    const selected = chosen === i;
    return '<button type="button" role="radio" aria-checked="' + selected + '" data-option="' + i + '" ' +
      'class="flex min-h-[52px] w-full items-center gap-3 rounded-xl border-2 px-4 py-3 text-left font-medium ' +
      (selected ? 'border-brand bg-brand-light text-slate-900' : 'border-slate-300 bg-white text-slate-800 hover:border-brand') + '">' +
      '<span aria-hidden="true" class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ' + (selected ? 'border-brand bg-brand text-white' : 'border-slate-400') + '">' + (selected ? '✓' : '') + '</span>' +
      '<span>' + escapeHtml(opt) + '</span></button>';
  }).join('');
  return '<section class="rounded-xl border border-slate-200 bg-white p-4 md:p-6">' + skill +
    '<p id="q-text" class="mb-4 text-lg font-semibold">' + escapeHtml(q.q) + '</p>' +
    '<div role="radiogroup" aria-labelledby="q-text" class="space-y-3">' + options + '</div></section>';
}

function likertHtml() {
  const scale = ['Not interested', '', '', '', 'Very interested'];
  const rows = careers.map((c) => {
    const current = state.likert[c.id];
    const choices = [1, 2, 3, 4, 5].map((n) =>
      '<div class="flex-1"><input class="peer sr-only" type="radio" name="likert-' + c.id + '" id="l-' + c.id + '-' + n + '" value="' + n + '"' + (current === n ? ' checked' : '') + '>' +
      '<label for="l-' + c.id + '-' + n + '" class="flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border-2 border-slate-300 bg-white font-semibold text-slate-800 hover:border-brand peer-checked:border-brand peer-checked:bg-brand peer-checked:text-white peer-focus-visible:outline peer-focus-visible:outline-[3px] peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand">' + n + '</label></div>'
    ).join('');
    return '<fieldset class="rounded-xl border border-slate-200 bg-white p-4"><legend class="px-1 font-semibold">' +
      '<span aria-hidden="true">' + escapeHtml(c.icon) + '</span> ' + escapeHtml(c.title) + '</legend>' +
      '<div class="mt-2 flex gap-2">' + choices + '</div>' +
      '<div class="mt-1 flex justify-between text-xs text-slate-600"><span>' + scale[0] + ' (1)</span><span>' + scale[4] + ' (5)</span></div></fieldset>';
  }).join('');
  return '<section><p class="mb-4 text-slate-700">How interested are you in each career? Rate every one from 1 (not interested) to 5 (very interested).</p>' +
    '<div class="space-y-3">' + rows + '</div></section>';
}

function navHtml(onLikert) {
  const isLastQuestion = state.index === questions.length - 1;
  const submitHere = onLikert || (isLastQuestion && !cfg.likert);
  const btn = 'min-h-[48px] flex-1 rounded-lg px-5 font-semibold disabled:cursor-not-allowed disabled:opacity-50';
  const back = '<button type="button" id="back-btn" class="' + btn + ' border-2 border-slate-300 bg-white text-slate-800 hover:border-brand"' + (state.index === 0 ? ' disabled' : '') + '>Back</button>';
  const forward = submitHere
    ? '<button type="button" id="submit-btn" class="' + btn + ' bg-brand text-white hover:bg-brand-dark">Submit</button>'
    : '<button type="button" id="next-btn" class="' + btn + ' bg-brand text-white hover:bg-brand-dark">Next</button>';
  return '<div class="mt-6 flex gap-3">' + back + forward + '</div>';
}

function bindEvents(onLikert) {
  document.getElementById('back-btn').addEventListener('click', () => go(-1));

  const next = document.getElementById('next-btn');
  const submit = document.getElementById('submit-btn');

  if (onLikert) {
    // Submit stays disabled until every role is rated.
    const updateSubmit = () => { submit.disabled = !careers.every((c) => state.likert[c.id]); };
    updateSubmit();
    root.querySelectorAll('input[type=radio]').forEach((input) => {
      input.addEventListener('change', () => {
        state.likert[input.name.replace('likert-', '')] = Number(input.value);
        saveState();
        updateSubmit();
      });
    });
  } else {
    const q = questions[state.index];
    const hasAnswer = state.answers[q.id] !== undefined;
    if (next) next.disabled = !hasAnswer; // Next needs an answer first
    if (submit) submit.disabled = !hasAnswer;
    root.querySelectorAll('[data-option]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.answers[q.id] = Number(btn.dataset.option);
        saveState();
        render();
        root.querySelector('[aria-checked="true"]').focus(); // keep keyboard position after re-render
      });
    });
  }

  if (next) next.addEventListener('click', () => go(1));
  if (submit) submit.addEventListener('click', openConfirm);
}

function go(step) {
  state.index = Math.min(Math.max(state.index + step, 0), totalSteps() - 1);
  saveState();
  render();
  window.scrollTo({ top: 0 });
}

// ---------- Confirm modal (not window.confirm) ----------
function openConfirm() {
  const opener = document.activeElement;
  const overlay = document.createElement('div');
  overlay.className = 'fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4';
  overlay.innerHTML =
    '<div role="dialog" aria-modal="true" aria-labelledby="confirm-title" class="w-full max-w-sm rounded-xl bg-white p-6 shadow-xl">' +
    '<h2 id="confirm-title" class="text-lg font-bold">Submit your answers?</h2>' +
    '<p class="mt-2 text-slate-700">You\'ve answered ' + answeredCount() + ' of ' + questions.length + '. Submit now?</p>' +
    '<div class="mt-6 flex gap-3">' +
    '<button type="button" id="confirm-cancel" class="min-h-[48px] flex-1 rounded-lg border-2 border-slate-300 font-semibold hover:border-brand">Cancel</button>' +
    '<button type="button" id="confirm-ok" class="min-h-[48px] flex-1 rounded-lg bg-brand font-semibold text-white hover:bg-brand-dark">Submit</button></div></div>';
  document.body.appendChild(overlay);

  const close = () => { overlay.remove(); document.removeEventListener('keydown', onKey); if (opener) opener.focus(); };
  const onKey = (e) => { if (e.key === 'Escape') close(); };
  document.addEventListener('keydown', onKey);
  overlay.querySelector('#confirm-cancel').addEventListener('click', close);
  overlay.querySelector('#confirm-ok').addEventListener('click', () => { overlay.remove(); document.removeEventListener('keydown', onKey); submitQuiz(); });
  overlay.querySelector('#confirm-cancel').focus();
}

// ---------- Timer (readiness only) ----------
function secondsLeft() {
  return Math.max(0, Math.round((state.endsAt - Date.now()) / 1000));
}

function startTimer() {
  clearInterval(timerId);
  timerId = setInterval(tick, 1000);
}

function tick() {
  const el = document.getElementById('timer-text');
  if (!el) return;
  const left = secondsLeft();
  const mm = String(Math.floor(left / 60)).padStart(2, '0');
  const ss = String(left % 60).padStart(2, '0');
  el.textContent = mm + ':' + ss;
  // Warning uses colour + icon + text, never colour alone.
  const warn = left <= WARN_SECONDS;
  const box = document.getElementById('timer');
  box.classList.toggle('border-red-400', warn);
  box.classList.toggle('bg-red-50', warn);
  box.classList.toggle('text-red-800', warn);
  box.classList.toggle('border-slate-200', !warn);
  box.classList.toggle('bg-white', !warn);
  document.getElementById('timer-note').textContent = warn ? '⚠ Last 5 minutes' : '⏱ Time left';
  if (left <= 0 && !submitted) submitQuiz(); // auto-submit at 0:00
}

// ---------- Submit ----------
function submitQuiz() {
  if (submitted) return;
  submitted = true;
  clearInterval(timerId);
  if (mode === 'discovery') saveRanking();
  store.remove(cfg.key); // finished: next attempt starts fresh
  window.location.href = cfg.next;
}

// MOCK / PLACEHOLDER scoring — the real formula will replace this later.
// score = 70% x (correct MCQs for role / total for role) + 30% x ((likert - 1) / 4), as 0-100
function saveRanking() {
  const ranking = careers.map((c) => {
    const roleQs = questions.filter((q) => q.roleId === c.id);
    const correct = roleQs.filter((q) => state.answers[q.id] === q.answer).length;
    const accuracy = roleQs.length ? correct / roleQs.length : 0;
    const interest = ((state.likert[c.id] || 1) - 1) / 4;
    return { roleId: c.id, score: Math.round((0.7 * accuracy + 0.3 * interest) * 100) };
  });
  ranking.sort((a, b) => b.score - a.score);
  store.set('cc_ranking', ranking);
}

start();
