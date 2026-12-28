# TomeTally reference site

The runnable reference for the TomeTally SaaS landing-page task. It is an original React 18 + Vite 5 single-page front end: a paper-and-ink editorial marketing site for a fictional bookshop-operations product. No backend, account, payment, email, analytics or external runtime request is involved.

**This is a reference answer, not a real business.** TomeTally and every shop, person, quote, title and figure in the page are synthetic. The page says so in its footer and in the booking success state.

## Requirements

- Node.js 20 or newer (verified on Node 22.22.2 with npm 11.12.1).
- A modern browser (Chromium/Edge used for the recorded checks; recent Firefox and Safari are expected to work).
- For the browser checks: repo-root dependencies installed with `npm ci` and Microsoft Edge available, **or** a bundled Playwright Chromium. On Windows the evaluator defaults to the Edge channel; set `PW_CHANNEL=` (empty) after `npx playwright install chromium` to use the bundled browser.
- Python 3.10+ is only needed for the static packet/licence checks; the site build and browser checks do not need Python.

No environment variables, API keys, accounts or services are required.

## Install, build, preview

From this folder:

```
npm ci
npm run build
npm run preview
```

- `npm ci` installs React, React DOM, Vite and the React plugin from the pinned lockfile.
- `npm run build` writes the production bundle to `dist/`; expected output is `index.html` plus hashed CSS and JS under `dist/assets/`, exit code 0.
- `npm run preview` starts Vite's static preview server and prints the address it chose; open that address in a browser. A committed `dist/` is included, so the preview can start before a rebuild. The built `index.html` references only its own bundled assets and `/favicon.svg`.
- `npm run dev` starts the development server on port 5173 by default. It is not needed for verification.

A full clean run from the repository root is documented in the top-level README. There, the evaluator serves `dist/` to Chromium through request interception at an isolated test origin, so no port is opened and no external network is used for scoring.

## Browser checks

From the repository root (where Playwright is installed):

```
npm ci
npm ci --prefix reference/tometally-site
npm run build --prefix reference/tometally-site
npm run test:e2e
```

Expected: `[tometally] reference 12/12 rules passed; verdict=pass`, exit code 0, and `rubric/evidence/reference-score.json` written with 12 rules and 13 screenshots.

From this folder, after the root `npm ci`, the same evaluator can be invoked as:

```
npm run test:e2e
```

which writes the equivalent report and screenshots under `reference/test-results/`.

The full rule text, thresholds and YES/NO conditions are in [`../../rubric/rubric.md`](../../rubric/rubric.md); the hook map is [`../../rubric/checks/hooks.md`](../../rubric/checks/hooks.md). The evaluator never depends on pixel identity with the reference.

## What is in the page

- **Hero** — the supplied headline “Every book, accounted for.”, an editorial lede, two calls to action, three trial points and the ink-framed product panel. The panel combines an original 33-spine vector bookcase, a mustard sun and a small “Today at the shop” ledger card.
- **Promise strip** — three short operating promises.
- **The desk** — three product jobs (Stock, Standing orders, Events), each with a distinct mini product panel: a stock ledger, two standing-order parcels and an event waitlist card.
- **Stories** — three clearly composite shop voices in an ink-colour interlude; the section and footer say all names and quotes are synthetic.
- **Pricing** — Starter, Studio and Shopfront with a Monthly/Annual two-state control. Monthly: $19/$47/$103. Annual: $15/$39/$86, with $180/$468/$1,032 billed yearly. Studio is the highlighted plan.
- **Questions** — five keyboard-operable FAQ disclosures, all closed initially.
- **Closing call to action** — a mustard panel with an original book-spine/sun composition and the walkthrough action.
- **Footer** — brand, repeated navigation, and the fictional-product/synthetic-content statement.

## Interaction and state

- **Billing**: `useState` in `src/App.jsx`; the two buttons expose `aria-pressed`. All card prices and notes derive from the plan data. Changing period does not navigate or request anything.
- **Booking dialog**: every primary CTA opens one dialog. `name`, `email`, `bookshop` and `doors` are validated on submit. Invalid fields get `aria-invalid`, an associated inline error and focus. A valid submission shows an in-dialog success panel with a local-only demonstration notice. The dialog restores focus to whatever opened it, closes on Escape or scrim click, and traps Tab inside while open.
- **Email rule**: the check requires one `@` and a dot-separated suffix of at least two characters; `rowan@example` is intentionally invalid, `rowan@shop.example` is valid.
- **FAQ**: real buttons with `aria-expanded`, `aria-controls`, `hidden` panels and `role="region"`. Enter and Space use native button behaviour; focus is preserved.
- **Mobile menu**: appears at widths below 860px (859px and narrower; the desktop nav returns at 860px). Escape closes it and moves focus to the round menu button; choosing a link closes it and follows the anchor.
- **Focus and motion**: a skip link, visible focus outlines, semantic landmarks and `prefers-reduced-motion` handling are built in.

No successful booking is sent, stored or scheduled. Reloading the page resets everything. There is no fetch/XHR/WebSocket call anywhere in `src/`.

## Design system

Tokens mirror `../../task/input/brand-tokens.json`:

| Role | Value |
| --- | --- |
| Paper | `#F3EBDD` |
| Raised paper | `#FBF7EE` |
| Ink | `#16352B` |
| Soft ink | `#4C5E54` |
| Vermilion | `#B83A2B` |
| Mustard | `#E6B23B` |
| Rule | `#D3C5AE` |

Display type is a system serif stack (Iowan Old Style / Palatino / Georgia), body a system sans stack (Avenir Next / Segoe UI / Arial). No web font, image, icon pack or stock photo is loaded. All illustrations are inline SVG or CSS. The visual direction input is `../../task/input/reference-board.png`.

## File map

| Path | Purpose |
| --- | --- |
| `src/App.jsx` | Page composition, menu, billing, FAQ, booking dialog and validation |
| `src/BookSpineArt.jsx` | Original vector bookcase (33 spine groups, titled/described SVG) |
| `src/styles.css` | Complete responsive editorial design system and motion rules |
| `src/data.js` | Mirror of the task facts and pricing; checked for equality by `check_packet.py` |
| `src/main.jsx` | React entry |
| `public/favicon.svg` | Original small brand mark; prevents browser icon requests from leaving the bundle |
| `dist/` | Committed production build of the source above |
| `../../rubric/` | Rules, evaluator, hooks, mutants and evidence |

## Editing boundaries

- If you change `task/input/facts.json` or `task/input/pricing.json`, update `src/data.js` as well. `check_packet.py` fails when the reference copy and the inputs drift.
- If you change `src/` or `public/`, rebuild `dist/`; otherwise the browser checks continue to exercise the old bundle.
- If you add a runtime external request, the Q3 rule fails by design.
- If you add a new image or font, add its source and licence to `../../provenance/SOURCES.md` and rerun the licence audit.

## Known limits

- Static front-end only: no persistence, real email, calendar or payment.
- The success message is not evidence of a real booking; it is a deterministic demo state.
- The mobile menu is rendered only while open and the dialog is rendered only while open; there is no animation library.
- Automated checks intentionally rely on the stable hooks in `../../rubric/checks/hooks.md`. They do not attempt to judge general aesthetic quality.
- System font metrics vary across operating systems, so a screenshot on another machine may differ in line breaks even though it passes the same conditions.
