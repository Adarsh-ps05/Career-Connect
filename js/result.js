/* result.js — shows all 8 roles ranked by score from cc_ranking. */

const resultsEl = document.getElementById('results');

function roleRow(item, rank, career) {
  return '<li class="rounded-xl border border-slate-200 bg-white p-4">' +
    '<div class="flex items-center gap-3">' +
    '<span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-light font-bold text-brand" aria-label="Rank ' + rank + '">#' + rank + '</span>' +
    '<span class="text-2xl" aria-hidden="true">' + escapeHtml(career.icon) + '</span>' +
    '<h2 class="flex-1 font-semibold">' + escapeHtml(career.title) + '</h2>' +
    '<span class="font-bold tabular-nums">' + item.score + '%</span></div>' +
    '<div class="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-200" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + item.score + '" aria-label="' + escapeHtml(career.title) + ' match">' +
    '<div class="h-full rounded-full bg-brand" style="width:' + item.score + '%"></div></div>' +
    '<button type="button" data-role="' + escapeHtml(item.roleId) + '" class="choose-btn mt-3 min-h-[44px] w-full rounded-lg border-2 border-brand px-4 font-semibold text-brand hover:bg-brand hover:text-white md:w-auto">Choose this role</button></li>';
}

async function showResults() {
  const ranking = store.get('cc_ranking');
  if (!Array.isArray(ranking) || !ranking.length) {
    return showEmpty(resultsEl, 'Nothing here yet… take the discovery test to see your matches.', { label: 'Take the test', href: 'quiz.html' });
  }
  showLoading(resultsEl);
  try {
    const careers = await loadJSON('data/careers.json');
    const byId = Object.fromEntries(careers.map((c) => [c.id, c]));
    const rows = ranking.filter((r) => byId[r.roleId]).map((r, i) => roleRow(r, i + 1, byId[r.roleId]));
    if (!rows.length) return showEmpty(resultsEl, 'Nothing here yet…', { label: 'Take the test', href: 'quiz.html' });
    resultsEl.innerHTML = '<ol class="space-y-3">' + rows.join('') + '</ol>';
    resultsEl.querySelectorAll('.choose-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.set('cc_chosen_role', btn.dataset.role);
        window.location.href = 'dashboard.html';
      });
    });
  } catch (err) {
    showError(resultsEl, "We couldn't load your results.", showResults);
  }
}

showResults();
