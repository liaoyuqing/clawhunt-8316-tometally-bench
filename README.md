# TomeTally — a Visual Coding SaaS landing-page benchmark packet

An original, synthetic **Visual Coding** task package: one complete medium-difficulty "SaaS landing page" problem with four parts — a three-note brief, original inputs, a runnable React + Vite reference site, and a 12-condition binary rubric with real negative controls and provenance.

**TomeTally is a fictional product.** Every shop, person, quote, title and figure is invented for this packet. Nothing here is a real business, a real customer record or a working commercial service.

## What is inside

| Part | Path | What it is |
| --- | --- | --- |
| 1. Original brief | `task/brief.md` (+ `task/README.md`) | A three-note commission (founder → growth → design revision), plus published verification thresholds |
| 2. Input material | `task/input/` | `reference-board.png` (1600×1040, rendered from the editable `reference-board.svg`), `brand-tokens.json`, `facts.json`, `pricing.json` |
| 3. Reference answer | `reference/tometally-site/` | Complete React 18 + Vite 5 responsive site with an original 33-spine vector bookcase, billing toggle, booking dialog validation and FAQ; committed `dist/` build |
| 4. Rubric | `rubric/rubric.md`, `rubric/rubric.json`, `rubric/checks/`, `rubric/mutants/` | 12 binary rules: visual 4 (V1–V4), functional 5 (F1–F5), quantitative 3 (Q1–Q3); four executed mutants; evaluator and hook map |
| Provenance | `provenance/` | Sources, licence (CC BY 4.0 + explicit AI training/evaluation/modification permission; MIT for code), third-party notices, SHA-256 manifest, license audit |
| Evidence | `rubric/evidence/`, `docs/evidence/` | Score JSON, 13 screenshots, mutant score JSON, packet audit, clean-run transcript, AC state log, design review record |

## Requirements

- **Node.js 20 or newer** and npm (verified on Node 22.22.2, npm 11.12.1)
- **Microsoft Edge** for the browser evaluator on Windows (the harness uses Playwright's `msedge` channel). On other systems install a Playwright Chromium: `npx playwright install chromium` then run with `PW_CHANNEL=` empty.
- Python 3.10+ only for the two static audits (`check_packet.py`, `check_licenses.py`) — standard library only.
- No API keys, accounts, environment variables or external services are required. The evaluator never opens a network port: it serves the built `dist/` to Chromium through request interception at an isolated test origin.

## Install and run — from the repository root

```
npm ci
npm ci --prefix reference/tometally-site
npm run build --prefix reference/tometally-site
npm run test:e2e
```

Expected: `[tometally] reference 12/12 rules passed; verdict=pass` and exit code 0. It rewrites `rubric/evidence/reference-score.json` and 13 screenshots under `rubric/evidence/screenshots/`.

Other checks, in order of cost:

```
npm run test:packet        # python rubric/checks/check_packet.py --root .   -> packet=PASS four_parts=4, exit 0
npm run check:licenses     # python scripts/check_licenses.py                -> unattributed=0, exit 0
npm run smoke:preview      # starts Vite preview, fetches index and built JS  -> {"preview_started":true,"index_status":200,...}
npm run test:mutants       # builds 4 defects in a temp copy and scores them -> 4/4 behaved as expected, exit 0
npm run test:all           # all four in sequence (about 6-8 minutes)
```

The site's own README (`reference/tometally-site/README.md`) has the site-only path: `cd reference/tometally-site && npm ci && npm run build && npm run preview` (Vite prints its own local address) and `npm run test:e2e`.

## How the rubric works in one screen

- Pass requires **all 12 rules yes** (visual 4/4, functional 5/5, quantitative 3/3); one no fails; no weighted average.
- Every rule has a subject, an action, sufficient YES conditions, disqualifying NO conditions, a measurement method, a numeric threshold and an evidence path — see `rubric/rubric.md`.
- Reference result: **12/12 yes** (`rubric/evidence/reference-score.json`).
- Negative controls: **4/4 mutants behaved as expected** (`rubric/evidence/mutant-scores.json`):
  - `wrong-price` → fails F2, Q1
  - `mobile-overflow` → fails V3, Q2
  - `invalid-email-accepted` → fails F3
  - `missing-hero-panel` → fails V1, V2
- The bundled evaluator is a **reference-conformance harness** driven by the hooks in `rubric/checks/hooks.md`. The rule text is implementation-neutral (v1.1); a grader applying it to a different implementation maps equivalent accessible elements to the same conditions.
- Thresholds used by the rules are published to candidates in `task/brief.md` and `task/input/brand-tokens.json` → `verificationThresholds`.

## Layout

```
task/                 candidate-facing brief + inputs only (no answers)
reference/tometally-site/   the reference answer (React 18 + Vite 5, committed dist/)
rubric/               rules, evaluator, hooks, mutants, evidence, screenshots
provenance/           SOURCES.md, LICENSE-ORIGINAL.md, THIRD-PARTY.md, licenses/, manifest.sha256
scripts/              check_licenses.py, preview_smoke.mjs, render_board.mjs, build_evidence_log.mjs, build_rubric_md.mjs
docs/                 design-review.md, evidence/ac-states.log, evidence/clean-run.log
```

## Evidence map

- `rubric/evidence/reference-score.json` — all 12 rule results with metrics for the reference (large; includes screenshot list)
- `rubric/evidence/screenshots/` — 13 real screenshots: 8 desktop, 5 mobile — every name described in the JSON and `docs/evidence/ac-states.log`
- `rubric/evidence/mutant-scores.json` (+ per-mutant reports) — negative controls from actual rebuilt mutants
- `rubric/evidence/packet.json` — four-part and data-consistency audit result
- `rubric/evidence/preview-smoke.json` — Vite preview HTTP 200 check
- `provenance/license-report.json` — manifest verification, dependency licence audit, unattributed 0
- `docs/evidence/ac-states.log` — machine-readable AC state lines (AC, state_item, expected, actual, evidence)
- `docs/evidence/clean-run.log` — exact clean-environment command transcript with exit codes
- `docs/design-review.md` — independent design review record and disposition

## Licence and attribution

Original materials: **CC BY 4.0 with explicit permission** for AI training, fine-tuning, evaluation, benchmarking, modification and redistribution (see `provenance/LICENSE-ORIGINAL.md`). Original code: MIT. Third-party build/test tools keep their own licences (see `provenance/THIRD-PARTY.md` and `provenance/licenses/`). Suggested credit: "TomeTally benchmark packet by ClawForge, licensed CC BY 4.0".

## Honest boundaries

- Static front end only: no payment, email, account, analytics or calendar service is connected; the booking success state is a local demonstration that says so.
- The rubric checks concrete visual/functional/quantitative conditions; it does not score aesthetic taste. Human review remains the arbiter for subjective quality.
- The automated evaluator uses stable test hooks from `rubric/checks/hooks.md`; it is not a general computer-vision grader for arbitrary submissions.
- The clean run was executed on this delivery machine (Windows + Edge channel), not a cloud CI service; the transcript records exact versions and exit codes.
- The independent review is an AI independent-context review, not an external human expert sign-off (see `docs/design-review.md`).
