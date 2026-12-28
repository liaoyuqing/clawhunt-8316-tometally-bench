#!/usr/bin/env node
// Regenerates rubric/rubric.md from rubric/rubric.json so the prose cannot drift from the machine-readable rule text.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const bt = String.fromCharCode(96);
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const j = JSON.parse(fs.readFileSync(path.join(root, 'rubric/rubric.json'), 'utf8'));
const mutants = JSON.parse(fs.readFileSync(path.join(root, 'rubric/evidence/mutant-scores.json'), 'utf8'));
const ref = JSON.parse(fs.readFileSync(path.join(root, 'rubric/evidence/reference-score.json'), 'utf8'));

const shortQuestion = {
  V1: 'Are headline, both CTAs and the full product panel in the 1440x900 first screen?',
  V2: 'Do rendered palette roles, type roles and an original visible book illustration hold?',
  V3: 'Does the page reflow to one column at 390px with no clipped sections/cards?',
  V4: 'Are menu and dialog open states unambiguous, sized and focused correctly?',
  F1: 'Do nav and mobile menu reach sections; does Escape close and return focus?',
  F2: 'Does the billing toggle update all three cards and its selected state both ways?',
  F3: 'Does an invalid email keep the form open, mark the field and focus it?',
  F4: 'Does a valid booking show an in-dialog success echo and return focus?',
  F5: 'Do Enter/Space toggle all five FAQ answers while focus stays on the button?',
  Q1: 'Do all prices and annual totals match the data and the x12 arithmetic?',
  Q2: 'Is overflow zero, every mobile control >=44x44px, every sample >=4.5:1?',
  Q3: 'Are console/page errors, failed or external requests all zero?'
};

const mutantFor = (id) => mutants.mutants.filter((m) => (m.expected_failures || []).includes(id)).map((m) => m.id).join(', ') || '-';
const lines = [];
lines.push('# TomeTally benchmark - binary rubric');
lines.push('');
lines.push('**Rule:** all 12 checks must be **yes** (visual 4/4, functional 5/5, quantitative 3/3). One **no** is a fail; there is no weighted average. Each rule below states the observable action, the sufficient YES condition, the disqualifying NO condition, and how to measure it.');
lines.push('');
lines.push('- **Reference result:** 12/12 yes - [reference-score.json](evidence/reference-score.json)');
lines.push('- **Negative controls:** ' + mutants.total + ' real defect builds - [mutant-scores.json](evidence/mutant-scores.json)');
lines.push('- **Machine-readable rules:** [rubric.json](rubric.json)');
lines.push('- **Automation hooks:** [checks/hooks.md](checks/hooks.md)');
lines.push('- **Environment:** built dist served at an isolated test origin, Chromium/Edge headless through Playwright 1.49.1, desktop 1440x900, mobile 390x844, reduced motion on.');
lines.push('');
lines.push('> **Two layers, one rule text.** This file is generated from ' + "`rubric/rubric.json`" + ' (v1.1, after the independent design review). The rule conditions are observable and implementation-neutral: they speak about rendered colours, accessible states and measured geometry - not about CSS variable names or reference-only DOM ids. The bundled ' + "`checks/evaluator.mjs`" + ' is a reference-conformance harness that uses the stable hooks in ' + "`checks/hooks.md`" + '; to score a different implementation, map its equivalent accessible elements to the same conditions. Numerical thresholds published to candidates live in ' + "`task/brief.md`" + ' and ' + "`task/input/brand-tokens.json`" + ' (' + "`verificationThresholds`" + ').');
lines.push('');
lines.push('## Score sheet');
lines.push('');
lines.push('| ID | Group | Binary question | Reference | Mutant that turns it NO |');
lines.push('|---|---|---|---|---|');
for (const rule of j.rules) {
  lines.push('| ' + rule.id + ' | ' + rule.category.charAt(0).toUpperCase() + rule.category.slice(1) + ' | ' + shortQuestion[rule.id] + ' | ' + (ref.rules.find((r) => r.id === rule.id)?.yes ? 'yes' : 'no') + ' | ' + mutantFor(rule.id) + ' |');
}
lines.push('');
lines.push('## Operating procedure');
lines.push('');
lines.push('1. Build the response and identify its built output directory.');
lines.push('2. Open a fresh browser context at 1440x900 with reduced motion and take V1/V2 measurements before any scrolling.');
lines.push('3. Use a fresh context at 390x844 for V3/V4 and the mobile control measurements. Open the menu and dialog when Q2/Q3 count controls/requests.');
lines.push('4. For F1-F5, use a fresh page per flow so earlier state does not mask a defect. Do not rely on pixel-matching the reference; measure the observable conditions.');
lines.push('5. For Q1, parse displayed amounts as numbers (ignore currency symbol and thousands separators) and compare with the canonical pricing JSON; then recompute totals independently.');
lines.push('6. For Q2, calculate contrast from computed colour and the nearest opaque background, compositing any alpha layers first.');
lines.push('7. For Q3, start recording before the first goto and keep the same page through each journey. Count a request as external when its origin differs from the page origin, including blocked attempts.');
lines.push('8. Write one yes/no result per rule with the measured value and at least one evidence path. A missing observation is a **no** (or "not observed"), never an assumed yes.');
lines.push('');
lines.push('## Rule cards');
lines.push('');
for (const r of j.rules) {
  lines.push('### ' + r.id + ' - ' + r.title);
  lines.push('');
  lines.push('**Category:** ' + r.category + '  ');
  lines.push('**Subject:** ' + r.subject);
  lines.push('');
  lines.push('**Action:** ' + r.action);
  lines.push('');
  lines.push('**YES only if all hold**');
  for (const y of r.yes_if) lines.push('- ' + y);
  lines.push('');
  lines.push('**NO if any hold**');
  for (const n of r.no_if) lines.push('- ' + n);
  lines.push('');
  lines.push('**Measurement:** ' + r.measurement + '  ');
  lines.push('**Threshold:** ' + r.threshold + '  ');
  lines.push('**Automated check:** ' + bt + r.automated_check + bt + '  ');
  lines.push('**Evidence:** ' + r.evidence);
  lines.push('');
}
lines.push('## Reference and negative controls');
lines.push('');
lines.push('The reference scores **' + ref.summary.passed + '/' + ref.summary.total + '**; its full per-rule metrics and screenshot list are in [reference-score.json](evidence/reference-score.json). ' + mutants.total + ' source-level mutants test that the rubric can say **no** for the right reason:');
lines.push('');
lines.push('| Mutant | Real defect | Expected NO rules | Observed NO rules |');
lines.push('|---|---|---|---|');
for (const m of mutants.mutants) {
  lines.push('| ' + m.id + ' | ' + m.title + ' | ' + m.expected_failures.join(', ') + ' | ' + (m.failed_rules || []).join(', ') + ' |');
}
lines.push('');
lines.push('Mutant builds happen in a temporary copy of the reference source; the manifest records every edit, and no screenshot or report is hand-edited. See ' + bt + 'evidence/mutant-scores.json' + bt + ' for the final observed list.');
lines.push('');
lines.push('## Evidence map');
lines.push('');
lines.push('- ' + bt + 'evidence/reference-score.json' + bt + ' - full 12-rule JSON for the reference (metrics, thresholds, screenshot order).');
lines.push('- ' + bt + 'evidence/mutant-scores.json' + bt + ' and ' + bt + 'evidence/mutant-scores/<id>.json' + bt + ' - negative-control results.');
lines.push('- ' + bt + 'evidence/screenshots/' + bt + ' - 13 state screenshots; names and descriptions are also in the score JSON and in ' + bt + '../../docs/evidence/ac-states.log' + bt + '.');
lines.push('- ' + bt + 'evidence/packet.json' + bt + ' - four-part packet and data-consistency check.');
lines.push('- ' + bt + '../provenance/license-report.json' + bt + ' - attribution and manifest verification.');
lines.push('- ' + bt + '../../docs/evidence/clean-run.log' + bt + ' - clean-environment install/build/test transcript.');
lines.push('- ' + bt + '../../provenance/manifest.sha256' + bt + ' - SHA-256 of task inputs and reference source.');
lines.push('');
lines.push('## Limits and honest boundaries');
lines.push('');
lines.push('- Aesthetic judgement is not the pass criterion. The rubric checks concrete visual conditions (composition, palette roles, type roles, original vector motif, reflow, overlays). Taste and craft still need human review; this rubric does not claim to measure them exhaustively.');
lines.push('- The included evaluator uses the hooks in checks/hooks.md rather than a general computer-vision parser. The rule text is implementation-neutral (v1.1); the bundled harness is for the reference and mutants. A grader applying the rules to a different implementation maps equivalent accessible elements.');
lines.push('- The reference is a static front end. No payment, email, account, analytics or calendar service exists; success is deliberately a local demonstration and the page says so.');
lines.push('- Test results in this packet come from a real Edge/Chromium run on the delivery machine, not from a cloud CI service. The clean-run log records the exact environment and exit codes.');
lines.push('- This rubric text does not score narrative aesthetic quality or exact marketing wording beyond the quoted facts in the brief and inputs.');
lines.push('');
fs.writeFileSync(path.join(root, 'rubric/rubric.md'), lines.join('\n') + '\n', 'utf8');
console.log('rubric.md regenerated: ' + lines.length + ' lines');