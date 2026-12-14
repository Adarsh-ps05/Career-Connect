/* common.js — shared theme, navbar, footer, helpers and state.
   Load on every page right after the Tailwind CDN script. */

// ---------- Theme (one place to change colours / font) ----------
tailwind.config = {
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: '#4F46E5', dark: '#4338CA', light: '#EEF2FF' }
      },
      fontFamily: { sans: ['Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'] }
    }
  }
};

// ---------- Small helpers ----------

// Escape text before putting it in innerHTML so data can't inject markup.
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}

// fetch wrapper that throws on a non-OK response so callers can show the error state.
async function loadJSON(path) {
  const response = await fetch(path);
  if (!response.ok) throw new Error('Could not load ' + path + ' (' + response.status + ')');
  return response.json();
}

// "2026-12-13" -> "13 Dec 2026"
function formatDate(isoDate) {
  const date = new Date(isoDate + 'T00:00:00');
  if (isNaN(date)) return isoDate;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ---------- sessionStorage helpers ----------
const store = {
  get(key) {
    try { return JSON.parse(sessionStorage.getItem(key)); } catch (e) { return null; }
  },
  set(key, value) {
    try { sessionStorage.setItem(key, JSON.stringify(value)); } catch (e) { /* storage full or blocked */ }
  },
  remove(key) {
    try { sessionStorage.removeItem(key); } catch (e) { /* ignore */ }
  }
};

// ---------- Status (the ONLY place the thresholds live) ----------
// Status is always colour + icon + text, never colour alone.
function getStatus(score) {
  if (score >= 70) {
    return { label: 'Strong', icon: '✓', colorClasses: 'bg-green-100 text-green-800 border-green-300', barClass: 'bg-green-600', hex: '#16A34A' };
  }
  if (score >= 40) {
    return { label: 'Partial', icon: '◐', colorClasses: 'bg-amber-100 text-amber-900 border-amber-300', barClass: 'bg-amber-500', hex: '#D97706' };
  }
  return { label: 'Needs work', icon: '!', colorClasses: 'bg-red-100 text-red-800 border-red-300', barClass: 'bg-red-600', hex: '#DC2626' };
}

// Small pill showing icon + text for a score.
function statusBadge(score) {
  const s = getStatus(score);
  return '<span class="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold ' + s.colorClasses + '">' +
    '<span aria-hidden="true">' + s.icon + '</span>' + s.label + '</span>';
}

// ---------- The 3 page states ----------
function showLoading(el) {
  el.innerHTML =
    '<div class="flex flex-col items-center justify-center py-16 text-slate-600" role="status" aria-live="polite">' +
    '<div class="h-10 w-10 animate-spin rounded-full border-4 border-brand-light border-t-brand"></div>' +
    '<p class="mt-4 text-sm">Loading…</p></div>';
}

// action (optional): { label, href } adds a button under the message.
function showEmpty(el, message, action) {
  const button = action
    ? '<a href="' + escapeHtml(action.href) + '" class="mt-4 inline-flex min-h-[44px] items-center rounded-lg bg-brand px-5 font-semibold text-white hover:bg-brand-dark">' + escapeHtml(action.label) + '</a>'
    : '';
  el.innerHTML =
    '<div class="flex flex-col items-center rounded-xl border border-dashed border-slate-300 bg-white px-4 py-12 text-center">' +
    '<p class="text-3xl" aria-hidden="true">📭</p>' +
    '<p class="mt-2 text-slate-700">' + escapeHtml(message || 'Nothing here yet…') + '</p>' + button + '</div>';
}

function showError(el, message, retryFn) {
  el.innerHTML =
    '<div class="flex flex-col items-center rounded-xl border border-red-200 bg-red-50 px-4 py-12 text-center" role="alert">' +
    '<p class="text-3xl" aria-hidden="true">😕</p>' +
    '<p class="mt-2 text-red-800">' + escapeHtml(message || 'Something went wrong.') + '</p>' +
    '<button type="button" class="retry-btn mt-4 min-h-[44px] rounded-lg bg-brand px-5 font-semibold text-white hover:bg-brand-dark">Try again</button></div>';
  const btn = el.querySelector('.retry-btn');
  if (btn && retryFn) btn.addEventListener('click', retryFn);
}

// ---------- Inline form validation helpers ----------
// Each input needs a sibling <p id="{input.id}-error">.
function setFieldError(input, message) {
  const errorEl = document.getElementById(input.id + '-error');
  if (errorEl) {
    errorEl.textContent = message || '';
    errorEl.classList.toggle('hidden', !message);
  }
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
  input.classList.toggle('border-red-500', !!message);
  input.classList.toggle('border-slate-300', !message);
  return !message;
}

function isValidEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}

// ---------- Navbar & footer ----------
const NAV_LINKS = [
  { href: 'home.html', label: 'Home' },
  { href: 'dashboard.html', label: 'Dashboard' },
  { href: 'roadmap.html', label: 'Roadmap' }
];

function renderNavbar() {
  const target = document.getElementById('navbar');
  if (!target) return;
  const current = location.pathname.split('/').pop();
  const links = NAV_LINKS.map((l) => {
    const active = l.href === current;
    return '<li><a href="' + l.href + '"' + (active ? ' aria-current="page"' : '') +
      ' class="flex min-h-[44px] items-center rounded-lg px-4 font-medium ' +
      (active ? 'bg-brand-light text-brand' : 'text-slate-700 hover:bg-slate-100') + '">' + l.label + '</a></li>';
  }).join('');

  target.innerHTML =
    '<header class="sticky top-0 z-30 border-b border-slate-200 bg-white">' +
    '<nav class="mx-auto flex h-16 max-w-6xl items-center justify-between px-4" aria-label="Main">' +
    '<a href="home.html" class="flex min-h-[44px] items-center text-lg font-bold text-brand">🎯&nbsp;Career Connect</a>' +
    '<button id="nav-toggle" type="button" class="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-2xl text-slate-700 hover:bg-slate-100 md:hidden" aria-expanded="false" aria-controls="nav-menu" aria-label="Toggle menu">☰</button>' +
    '<ul id="nav-menu" class="absolute left-0 right-0 top-16 hidden border-b border-slate-200 bg-white p-2 shadow-md md:static md:flex md:gap-1 md:border-0 md:p-0 md:shadow-none">' + links + '</ul>' +
    '</nav></header>';

  const toggle = document.getElementById('nav-toggle');
  const menu = document.getElementById('nav-menu');
  toggle.addEventListener('click', () => {
    const open = menu.classList.toggle('hidden') === false;
    toggle.setAttribute('aria-expanded', String(open));
  });
}

function renderFooter() {
  const target = document.getElementById('footer');
  if (!target) return;
  target.innerHTML =
    '<footer class="mt-8 border-t border-slate-200 bg-white py-6 text-center text-sm text-slate-600">' +
    '<p>© 2026 Career Connect · Demo with sample data</p></footer>';
}

document.addEventListener('DOMContentLoaded', () => {
  renderNavbar();
  renderFooter();
});
