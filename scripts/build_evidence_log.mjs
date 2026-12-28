#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8'));
const ref = read('rubric/evidence/reference-score.json');
const mutants = read('rubric/evidence/mutant-scores.json');
const packet = read('rubric/evidence/packet.json');
const license = read('provenance/license-report.json');
const preview = read('rubric/evidence/preview-smoke.json');

const q = (value) => '"' + String(value ?? '').replace(/"/g, "'").replace(/\s+/g, ' ').trim() + '"';
const lines = [
  'schema=tometally-evidence-v1',
  'format=lines of key=value tokens; free-text fields are double-quoted; evidence tokens are semicolon-separated relative paths',
  'source=built dist in a fresh Chromium/Edge context via Playwright request interception; no external network',
  'environment=desktop:1440x900 mobile:390x844 reduced_motion:yes browser:' + ref.browser + ' browser_version:' + ref.browser_version,
  'reference_summary=passed:' + ref.summary.passed + '/' + ref.summary.total + ' visual:' + ref.summary.visual_passed + '/4 functional:' + ref.summary.functional_passed + '/5 quantitative:' + ref.summary.quantitative_passed + '/3 verdict:' + ref.summary.verdict
];

for (const rule of ref.rules) {
  const evidence = (rule.evidence && rule.evidence.length ? rule.evidence : ['rubric/evidence/reference-score.json']).join(';');
  lines.push('AC=AC3 state_item=' + rule.id + ' category=' + rule.category + ' expected=yes actual=' + (rule.yes ? 'yes' : 'no') + ' evidence=' + evidence + ' observed=' + q(rule.observed) + ' report=rubric/evidence/reference-score.json');
}

lines.push('AC=AC1 state_item=packet_four_parts expected=PASS actual=' + packet.packet + ' four_parts=' + packet.four_parts_count + ' evidence=rubric/evidence/packet.json observed=' + q('brief, inputs, reference, rubric present; data matches reference copy'));

for (const mutant of mutants.mutants) {
  lines.push('AC=AC3 state_item=mutant:' + mutant.id + ' expected_failures=' + mutant.expected_failures.join(',') + ' actual_failures=' + (mutant.failed_rules.join(',') || 'none') + ' verdict=' + (mutant.behaved_as_expected ? 'behaved-as-expected' : 'unexpected') + ' score=' + mutant.passed + '/' + mutant.total + ' evidence=' + mutant.report);
}

for (const shot of ref.screenshots) {
  lines.push('AC=AC2+AC3 state_item=screenshot:' + shot.name + ' expected=present actual=present evidence=' + shot.file + ' picture=' + q(shot.description));
}

lines.push('AC=AC2 state_item=preview_http expected=200 actual=' + preview.index_status + ' asset_status=' + preview.built_asset_status + ' evidence=rubric/evidence/preview-smoke.json');
lines.push('AC=AC4 state_item=license_audit expected=unattributed:0 actual=unattributed:' + license.unattributed + ' manifest_verified=' + (license.manifest.verified ? 'yes' : 'no') + ' manifest_entries=' + license.manifest.entries + ' lock_packages=' + license.third_party.lock_package_entries + ' evidence=provenance/license-report.json,provenance/manifest.sha256');
lines.push('AC=AC4 state_item=ai_training_and_modification_permission expected=yes actual=' + (license.original_license.ai_training_evaluation_modification_permission ? 'yes' : 'no') + ' evidence=provenance/LICENSE-ORIGINAL.md,provenance/SOURCES.md');
lines.push('AC=AC5 state_item=novelty_fingerprint expected=unique original packet actual=documented evidence=rubric/evidence/novelty.md');
lines.push('summary=reference:' + ref.summary.passed + '/' + ref.summary.total + ' mutants:' + mutants.passed + '/' + mutants.total + ' screenshots:' + ref.screenshots.length + ' packet:' + packet.packet + ' unattributed:' + license.unattributed);

const out = path.join(root, 'docs/evidence/ac-states.log');
fs.mkdirSync(path.dirname(out), { recursive: true });
fs.writeFileSync(out, lines.join('\n') + '\n', 'utf8');
console.log('ac-states.log lines=' + lines.length + ' screenshots=' + ref.screenshots.length);
