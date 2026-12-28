#!/usr/bin/env node
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PACKET_ROOT = path.resolve(HERE, '../..');
const manifest = JSON.parse(fs.readFileSync(path.resolve(HERE, '../mutants/manifest.json'), 'utf8'));
const base = path.join(PACKET_ROOT, manifest.base);
const evaluator = path.join(PACKET_ROOT, 'rubric/checks/evaluator.mjs');
const evidenceDir = path.join(PACKET_ROOT, 'rubric/evidence');
const scoreDir = path.join(evidenceDir, 'mutant-scores');
fs.mkdirSync(scoreDir, { recursive: true });
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'tometally-mutants-'));
const siteNodeModules = path.join(base, 'node_modules');

function copyTree(source, destination) {
  fs.mkdirSync(destination, { recursive: true });
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const from = path.join(source, entry.name);
    const to = path.join(destination, entry.name);
    if (entry.isDirectory()) copyTree(from, to);
    else fs.copyFileSync(from, to);
  }
}

function copyBase(destination) {
  fs.mkdirSync(destination, { recursive: true });
  for (const name of ['index.html', 'package.json', 'package-lock.json', 'vite.config.js', 'public', 'src']) {
    const source = path.join(base, name);
    const target = path.join(destination, name);
    if (fs.statSync(source).isDirectory()) copyTree(source, target);
    else fs.copyFileSync(source, target);
  }
  const linked = path.join(destination, 'node_modules');
  fs.symlinkSync(siteNodeModules, linked, process.platform === 'win32' ? 'junction' : 'dir');
}

const results = [];
let failed = 0;
try {
  for (const mutant of manifest.mutants) {
    const siteDir = path.join(tempRoot, mutant.id);
    copyBase(siteDir);
    for (const edit of mutant.edits) {
      const file = path.join(siteDir, edit.file);
      const original = fs.readFileSync(file, 'utf8');
      const occurrences = original.split(edit.find).length - 1;
      if (occurrences !== 1) throw new Error(mutant.id + ': edit target in ' + edit.file + ' occurred ' + occurrences + ' times, expected once');
      fs.writeFileSync(file, original.replace(edit.find, edit.replace), 'utf8');
    }
    for (const append of mutant.append) {
      const file = path.join(siteDir, append.file);
      fs.appendFileSync(file, append.content, 'utf8');
    }
    const viteBin = path.join(siteDir, 'node_modules', 'vite', 'bin', 'vite.js');
    const build = spawnSync(process.execPath, [viteBin, 'build'], { cwd: siteDir, encoding: 'utf8', timeout: 120000 });
    if (build.status !== 0) {
      throw new Error(mutant.id + ': build failed with ' + build.status + '\n' + build.stdout + '\n' + build.stderr);
    }
    const reportPath = path.join(scoreDir, mutant.id + '.json');
    const evaluation = spawnSync(process.execPath, [evaluator, '--dist', path.join(siteDir, 'dist'), '--out', reportPath, '--label', mutant.id], { cwd: PACKET_ROOT, encoding: 'utf8', timeout: 180000 });
    if (!fs.existsSync(reportPath)) {
      throw new Error(mutant.id + ': evaluator produced no report (exit ' + evaluation.status + ')\n' + evaluation.stdout + '\n' + evaluation.stderr);
    }
    const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
    const failedRules = report.rules.filter((rule) => !rule.yes).map((rule) => rule.id);
    const expected = mutant.expected_failures;
    const missing = expected.filter((id) => !failedRules.includes(id));
    const unexpected = failedRules.filter((id) => !expected.includes(id));
    const behaved = missing.length === 0 && unexpected.length === 0;
    if (!behaved) failed += 1;
    const entry = {
      id: mutant.id,
      title: mutant.title,
      expected_failures: expected,
      failed_rules: failedRules,
      missing_expected: missing,
      unexpected_failures: unexpected,
      passed: report.summary.passed,
      total: report.summary.total,
      evaluator_exit: evaluation.status,
      build_exit: build.status,
      behaved_as_expected: behaved,
      report: path.relative(PACKET_ROOT, reportPath).split(path.sep).join('/')
    };
    results.push(entry);
    console.log('[mutant] ' + mutant.id + ': ' + report.summary.passed + '/' + report.summary.total + '; failed=' + (failedRules.join(',') || 'none') + '; expected=' + expected.join(',') + '; behaved=' + behaved);
  }
} finally {
  fs.rmSync(tempRoot, { recursive: true, force: true });
}

const summary = {
  schema: 'tometally-bench-mutant-summary-v1',
  generated_at: new Date().toISOString(),
  note: 'Mutants are built from the reference source in a temporary copy and scored by the same evaluator. No mutant report is hand-edited.',
  mutants: results,
  all_behaved_as_expected: failed === 0,
  passed: results.filter((entry) => entry.behaved_as_expected).length,
  total: results.length
};
fs.writeFileSync(path.join(evidenceDir, 'mutant-scores.json'), JSON.stringify(summary, null, 2) + '\n', 'utf8');
console.log('[mutants] ' + summary.passed + '/' + summary.total + ' behaved as expected; summary=rubric/evidence/mutant-scores.json');
process.exitCode = failed === 0 ? 0 : 1;
