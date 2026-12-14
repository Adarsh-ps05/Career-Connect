# CLAUDE.md — Career Connect (M2 Frontend, mock data)

## What this project is

Career Connect is a website that helps college students find a career role that fits them and see how ready they are for it.
This milestone (M2) is the **frontend only**: a clickable website that uses **mock data**, works on a phone (360px) and a laptop (1280px), and is ready to demo.

**Out of scope for now. Do not build these:** Firebase, any backend, AI, real login/auth, API calls, PDF export, a progress comparison page, faculty pages.

### The demo flow (everything must support this)

1. `Register → Home → Discovery quiz → Result (8 roles ranked) → Choose role → Dashboard → Roadmap`
2. `Dashboard → Retake → Readiness quiz (with timer)`

---

## Tech stack (fixed, do not change or add to it)

- Plain **HTML + CSS + vanilla JavaScript**. No React, no build step, no npm, no bundler, no TypeScript.
- **Tailwind CSS via CDN**: `<script src="https://cdn.tailwindcss.com"></script>`
- **Chart.js via CDN**: `<script src="https://cdn.jsdelivr.net/npm/chart.js"></script>`
- **Inter font** from Google Fonts.
- Icons: **emoji or Lucide via CDN**. Keep it simple.
- Primary colour: **indigo `#4F46E5`**. Use one theme and one font everywhere. Set them in one Tailwind config block in `common.js` or in the `<head>` so they're easy to change later (M3 will confirm the final theme).

### Running locally

Pages load JSON with `fetch()`, which **does not work from `file://`**. Always run a local server from the project root:

```bash
python -m http.server 8000
# then open http://localhost:8000
```

To test on a phone: run the server, then open `http://<laptop-LAN-IP>:8000` on a phone on the same Wi-Fi.

---

## Folder structure (keep exactly this)

```
career-connect/
 ├─ index.html          (redirects to login.html)
 ├─ login.html
 ├─ register.html
 ├─ home.html           (8 career cards)
 ├─ quiz.html           (used for BOTH tests)
 ├─ result.html
 ├─ dashboard.html
 ├─ roadmap.html
 ├─ css/style.css       (only what Tailwind can't do: focus ring, small custom bits)
 ├─ js/
 │   ├─ common.js       (navbar, footer, helpers, shared state)
 │   ├─ quiz.js         (ONE quiz engine for both tests)
 │   ├─ result.js
 │   └─ dashboard.js
 └─ data/
     ├─ careers.json
     ├─ discovery.json      (real file comes from M4; use mock until then)
     ├─ readiness.json      (mock readiness questions; see note below)
     ├─ mockResult.json
     └─ roadmap.json
```

Small page-only scripts (login, register, home, roadmap) can go in a `<script>` at the bottom of that page, or in extra files in `js/` if they get long. Keep the four named JS files as listed.

`readiness.json` is not in the original brief, but readiness mode needs questions from somewhere. It uses the same question format plus a `skill` field.

---

## Rules (follow on every page)

1. **All content comes from `data/*.json`.** Never hard-code questions, careers, skills, scores or roadmap stages in HTML or JS. Mock data will be swapped for real data later without rewriting pages.
2. **One quiz engine.** `quiz.js` serves both the discovery test and the readiness test. The mode comes from the URL (`quiz.html` or `quiz.html?mode=readiness`). Don't make two quiz files.
3. **Mobile first.** Write the base styles for 360px, then add `md:` (tablet) and `lg:` (laptop) Tailwind classes. Nothing may scroll sideways at 360px.
4. **Status is never colour only.** Always show colour **and** icon **and** text. Work it out in JS from the score. Never store it in JSON:

   | Score | Colour | Icon | Text |
   |---|---|---|---|
   | ≥ 70 | green | ✓ | Strong |
   | 40–69 | amber | ◐ | Partial |
   | < 40 | red | ! | Needs work |

5. **Every data-driven page has 3 states:** loading (spinner or skeleton), empty ("Nothing here yet…"), and error (a short friendly message and a "Try again" button). Use one shared helper from `common.js`.
6. **Wording:** always say **"Career readiness score"**. Never write "placement chance", "placement probability" or anything like it.
7. **Accessibility:** tap targets at least **44px** tall, a `<label>` on every form field, a visible focus outline (don't remove `outline`; add a clear indigo focus ring), and good contrast.
8. Keep code beginner-readable: small functions, clear names, short comments that say *why*.

---

## Shared code: `js/common.js`

Loaded on every page (after the Tailwind CDN). It provides:

- `renderNavbar()` / `renderFooter()`: inject the same header and footer into `<div id="navbar">` and `<div id="footer">` on every page. The navbar has the app name and links to Home, Dashboard and Roadmap, and it collapses into a menu on mobile.
- `loadJSON(path)`: a `fetch` wrapper that throws on a non-OK response.
- `showLoading(el)`, `showEmpty(el, msg)`, `showError(el, msg, retryFn)`: the 3 states.
- `getStatus(score)`: returns `{ label, icon, colorClasses }` using the table above. This is the **only** place the thresholds live.
- `store` helpers around `sessionStorage` (JSON get/set/remove).

### sessionStorage keys (use exactly these)

| Key | Contents |
|---|---|
| `cc_user` | `{ name, rollNo, email, semester }` from register (never the password) |
| `cc_quiz_discovery` | `{ answers: {qid: optionIndex}, likert: {roleId: 1-5}, index }` |
| `cc_quiz_readiness` | `{ answers, index, endsAt }` (`endsAt` = timestamp so a refresh keeps the timer) |
| `cc_ranking` | `[{ roleId, score }]` sorted high to low |
| `cc_chosen_role` | `roleId` the student picked on the result page |

---

## Data formats

Code against these formats. M3 will provide the real files; until then, create mock files that follow them exactly.

### `careers.json` (8 roles)
```json
[
  { "id": "aiml", "title": "AI / Machine Learning Engineer",
    "icon": "🤖", "summary": "One-line description of the role." }
]
```
Use 8 entries, for example: aiml, webdev (Full-Stack Developer), data (Data Analyst), cyber (Cybersecurity Analyst), cloud (Cloud/DevOps Engineer), mobile (Mobile App Developer), uiux (UI/UX Designer), qa (QA / Test Engineer).

### `discovery.json` (questions)
```json
[
  { "id": "aiml-d-01", "roleId": "aiml", "type": "mcq",
    "q": "Question text", "options": ["A","B","C","D"], "answer": 1 }
]
```
Mock it with **3 questions per role = 24 questions**, so the progress bar reads "Question 4 of 24".

### `readiness.json` (questions, mock)
Same as discovery, plus `"skill": "Python"`. Group the questions by skill: 2–3 skills with 3–4 questions each.

### `mockResult.json`
```json
{
  "role": "AI / Machine Learning Engineer",
  "readiness": 53.5,
  "testDate": "2026-12-13",
  "skills": [
    { "name": "Python", "score": 80 },
    { "name": "Deep Learning", "score": 20 }
  ]
}
```
Mock it with about 6–8 skills so all three groups (Strong / Partial / Needs work) have items.

### `roadmap.json`
```json
[
  { "stage": 1, "skill": "Mathematics for ML", "why": "...", "weeks": 3,
    "resources": [ { "title": "...", "url": "..." } ] }
]
```
Mock it with 4–5 stages and 2–3 real, free resource links each.

---

## Page specs

### `index.html`
Redirects straight to `login.html` with `<meta http-equiv="refresh">` and a JS fallback.

### `login.html`
Email and password fields with labels, plus inline validation (required, valid email format). On submit, go to `home.html`. Add a link to the register page.

### `register.html`
Fields, all with labels:
- Full name (required)
- Roll no (required)
- College email (required, valid format)
- Password (required, at least 8 characters)
- Semester dropdown: **S4 / S6 / Other** (required)
- **Consent checkbox, required:** "My results will be visible to my faculty mentor"

Validation messages appear **inline under each field**, not as `alert()`. Show errors on blur and on submit, and keep the submit button usable so errors can be shown. On success, save `cc_user` (without the password) and redirect to `home.html`.

### `home.html`
- A greeting that uses `cc_user.name` ("Hi, Angith 👋"), falling back to "Hi there".
- A short instruction: what the discovery test is and roughly how long it takes.
- **8 career cards from `careers.json`** in a grid: `grid-cols-1 md:grid-cols-2 lg:grid-cols-4`.
- A big primary button, **"Start Career Discovery Test"**, linking to `quiz.html`.
- Loading, empty and error states for the cards.

### `quiz.html` + `js/quiz.js` (one engine, two modes)

Read `mode` from `URLSearchParams`. Discovery is the default; `readiness` is the other mode. Mode decides: the data file, the storage key, whether there's a Likert step, whether there's a timer, and whether skill headings show.

Common behaviour:
- One question at a time, with options as large radio-style buttons (at least 44px, full width on mobile).
- A progress bar plus the text **"Question X of N"**.
- **Back** and **Next** buttons. **Next is disabled until an option is picked.** Back keeps the earlier answer.
- Answers are kept in memory **and** saved to `sessionStorage` after every change. On load, restore the saved answers and position so a refresh loses nothing.
- **Submit only at the end, with a confirm step** (an in-page modal or confirm screen, not `window.confirm`): "You've answered X of N. Submit now?", with Cancel and Submit buttons.

Discovery mode:
- After the last MCQ, show a **Likert screen**: for each of the 8 roles (from `careers.json`), a 1–5 interest rating ("Not interested" → "Very interested"). Every role must be rated before Submit is enabled.
- On submit, compute a **placeholder** score per role and save it as `cc_ranking`, then go to `result.html`. Placeholder formula (mark it clearly as mock in a comment): `score = 70% × (correct MCQs for that role / total for that role) + 30% × ((likert - 1) / 4)`, as 0–100.

Readiness mode (`?mode=readiness`):
- A **30-minute countdown timer** (mm:ss), sticky at the top. It's based on `endsAt` so it survives a refresh. Warn visually in the last 5 minutes. At 0:00, auto-submit.
- Show a **skill name heading** above each group of questions (from the `skill` field).
- No Likert screen.
- On submit, go to `dashboard.html` (it shows mock results for now).

### `result.html` + `js/result.js`
- Show **all 8 roles ranked** by score from `cc_ranking`, using titles and icons from `careers.json`. If `cc_ranking` is missing, show the empty state with a button to take the test.
- Each role shows its rank, name, a score bar and the percentage.
- **Every role has a "Choose this role" button**, not just the top one.
- Show this note: "You can choose any role, even if it isn't your top score."
- Choosing a role saves `cc_chosen_role` and goes to `dashboard.html`.

### `dashboard.html` + `js/dashboard.js` (most important page)
Reads `mockResult.json`. Shows the chosen role's title from `careers.json` if `cc_chosen_role` is set; otherwise it shows `mockResult.role`.

- **Top:** a circular **Career readiness score** (Chart.js doughnut with the % in the centre), the role name, and the test date in a readable format (e.g. "13 Dec 2026").
- **Middle:** skill bars **grouped into Strong / Partial / Needs work**, using `getStatus()`. Every skill shows colour + icon + text + %.
- **Below:** **"Top 3 priorities"**: the 3 lowest-scoring skills, worked out in JS.
- **Buttons:** "View roadmap" (→ `roadmap.html`), "Retake test" (→ `quiz.html?mode=readiness`, clearing old readiness progress first), and "Download report" (**disabled**, with "Coming soon" text or a tooltip).
- Loading, empty and error states.

### `roadmap.html`
Reads `roadmap.json`. Show the stages as a **vertical timeline** (Stage 1, 2, 3…). Each stage shows:
- the skill name, "Why it matters", and the estimated time ("~3 weeks")
- 2–3 resource links (open in a new tab with `rel="noopener"`)
- a **"Mark done"** checkbox with a label. Saving its state to `localStorage` is a nice extra; a done stage looks visually completed.

Loading, empty and error states.

---

## Build order

**Day 1 (Saturday)**
1. Setup: folders, Tailwind CDN, Inter font, `common.js` navbar and footer on every page, `index.html` redirect.
2. `login.html` and `register.html` with inline validation and the required consent checkbox.
3. `home.html` with 8 cards from JSON and the responsive grid.
4. `quiz.html` + `quiz.js` in discovery mode: one question at a time, progress, Back/Next, sessionStorage restore, Likert screen, confirm before submit.
→ Commit and push. Open it on a real phone.

**Day 2 (Sunday)**
5. `result.html`: 8 ranked roles, each with "Choose this role".
6. `dashboard.html`: doughnut, grouped skills, top 3 priorities, buttons.
7. `roadmap.html`: vertical stages with "Mark done".
8. Readiness mode in the same quiz engine: timer and skill headings.
9. Test at 360px and 1280px, run both demo flows end to end on a phone, then commit and push.

**If time runs short:** drop the roadmap page first. **Never** skip the quiz, result or dashboard pages.

Commit at the end of each feature with a clear message, e.g. `feat: quiz engine with sessionStorage restore`.

---

## Final checklist (Claude: check every item before saying the work is done)

- [ ] All pages open and link to each other; both demo flows work end to end
- [ ] Works at 360px width with no horizontal scroll; looks right at 1280px
- [ ] Questions, careers, results and roadmap load from JSON; nothing is hard-coded
- [ ] One quiz engine (`quiz.js`) serves both tests
- [ ] Status is shown with colour + icon + text everywhere
- [ ] The consent checkbox is required on register
- [ ] Every page has loading, empty and error states
- [ ] The text "placement chance" appears nowhere (`grep -ri "placement" .`)
- [ ] Tap targets ≥ 44px, labels on all fields, focus outline visible
- [ ] No console errors on any page
- [ ] Code is on GitHub with clear commit messages
