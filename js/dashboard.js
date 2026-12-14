/* dashboard.js — Career readiness score, grouped skills, top 3 priorities. */

const dashEl = document.getElementById('dashboard');

function skillRow(skill) {
  const s = getStatus(skill.score);
  return '<li class="py-2"><div class="flex items-center justify-between gap-2">' +
    '<span class="font-medium">' + escapeHtml(skill.name) + '</span>' +
    '<span class="flex items-center gap-2">' + statusBadge(skill.score) + '<span class="w-12 text-right font-semibold tabular-nums">' + skill.score + '%</span></span></div>' +
    '<div class="mt-1 h-2.5 w-full overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + skill.score + '" aria-label="' + escapeHtml(skill.name) + '">' +
    '<div class="h-full rounded-full ' + s.barClass + '" style="width:' + skill.score + '%"></div></div></li>';
}

// Group skills by their status label (Strong / Partial / Needs work).
function groupSkills(skills) {
  const order = ['Strong', 'Partial', 'Needs work'];
  const groups = { 'Strong': [], 'Partial': [], 'Needs work': [] };
  skills.forEach((sk) => groups[getStatus(sk.score).label].push(sk));
  return order.filter((label) => groups[label].length).map((label) => {
    const sample = groups[label][0];
    const s = getStatus(sample.score);
    return '<section class="rounded-xl border border-slate-200 bg-white p-4">' +
      '<h3 class="mb-1 flex items-center gap-2 font-semibold"><span aria-hidden="true">' + s.icon + '</span>' + label +
      ' <span class="text-sm font-normal text-slate-600">(' + groups[label].length + ')</span></h3>' +
      '<ul class="divide-y divide-slate-100">' + groups[label].map(skillRow).join('') + '</ul></section>';
  }).join('');
}

function topPriorities(skills) {
  return skills.slice().sort((a, b) => a.score - b.score).slice(0, 3);
}

function drawDoughnut(score) {
  const canvas = document.getElementById('score-chart');
  if (!canvas || typeof Chart === 'undefined') return; // % text in the centre still shows
  new Chart(canvas, {
    type: 'doughnut',
    data: { datasets: [{ data: [score, 100 - score], backgroundColor: [getStatus(score).hex, '#E2E8F0'], borderWidth: 0 }] },
    options: { cutout: '75%', plugins: { legend: { display: false }, tooltip: { enabled: false } }, animation: { duration: 600 } }
  });
}

function startRetake() {
  store.remove('cc_quiz_readiness'); // clear old progress so the timer starts fresh
  window.location.href = 'quiz.html?mode=readiness';
}

function renderDashboard(result, roleTitle) {
  const status = getStatus(result.readiness);
  const priorities = topPriorities(result.skills);
  dashEl.innerHTML =
    '<h1 class="text-2xl font-bold md:text-3xl">Your dashboard</h1>' +

    '<section class="mt-6 flex flex-col items-center gap-6 rounded-xl border border-slate-200 bg-white p-6 md:flex-row">' +
    '<div class="relative h-48 w-48 shrink-0">' +
    '<canvas id="score-chart" role="img" aria-label="Career readiness score ' + result.readiness + ' percent"></canvas>' +
    '<div class="absolute inset-0 flex flex-col items-center justify-center"><span class="text-3xl font-bold">' + result.readiness + '%</span></div></div>' +
    '<div class="text-center md:text-left">' +
    '<p class="text-sm font-medium text-slate-600">Career readiness score</p>' +
    '<p class="mt-1 text-xl font-bold">' + escapeHtml(roleTitle) + '</p>' +
    '<p class="mt-1 text-slate-700">Tested on ' + escapeHtml(formatDate(result.testDate)) + '</p>' +
    '<p class="mt-3">' + statusBadge(result.readiness) + '</p></div></section>' +

    '<h2 class="mb-3 mt-8 text-xl font-semibold">Your skills</h2>' +
    '<div class="space-y-4">' + groupSkills(result.skills) + '</div>' +

    '<h2 class="mb-3 mt-8 text-xl font-semibold">Top 3 priorities</h2>' +
    '<ol class="space-y-3">' + priorities.map((p, i) =>
      '<li class="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">' +
      '<span class="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-light font-bold text-brand">' + (i + 1) + '</span>' +
      '<span class="flex-1 font-medium">' + escapeHtml(p.name) + '</span>' + statusBadge(p.score) +
      '<span class="font-semibold tabular-nums">' + p.score + '%</span></li>').join('') + '</ol>' +

    '<div class="mt-8 flex flex-col gap-3 md:flex-row">' +
    '<a href="roadmap.html" class="inline-flex min-h-[48px] items-center justify-center rounded-lg bg-brand px-6 font-semibold text-white hover:bg-brand-dark">View roadmap</a>' +
    '<button type="button" id="retake-btn" class="min-h-[48px] rounded-lg border-2 border-brand px-6 font-semibold text-brand hover:bg-brand-light">Retake test</button>' +
    '<button type="button" disabled class="min-h-[48px] cursor-not-allowed rounded-lg border-2 border-slate-300 px-6 font-semibold text-slate-600">Download report · Coming soon</button></div>';

  document.getElementById('retake-btn').addEventListener('click', startRetake);
  drawDoughnut(result.readiness);
}

async function loadDashboard() {
  showLoading(dashEl);
  try {
    const [result, careers] = await Promise.all([loadJSON('data/mockResult.json'), loadJSON('data/careers.json')]);
    if (!result || !Array.isArray(result.skills) || !result.skills.length) {
      return showEmpty(dashEl, 'Nothing here yet… take the readiness test to see your score.', { label: 'Take the readiness test', href: 'quiz.html?mode=readiness' });
    }
    const chosen = careers.find((c) => c.id === store.get('cc_chosen_role'));
    renderDashboard(result, chosen ? chosen.title : result.role);
  } catch (err) {
    showError(dashEl, "We couldn't load your dashboard.", loadDashboard);
  }
}

loadDashboard();
