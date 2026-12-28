#!/usr/bin/env python3
"""Static packet audit for the TomeTally Visual Coding benchmark.

Checks that the four candidate-facing/reviewer-facing parts exist and that the
brief-facing JSON inputs, the reference copy module and the rubric agree.
Emits a machine-readable report and the line:
    packet=PASS four_parts=4
"""
from __future__ import annotations

import argparse
import json
import re
import struct
import sys
from datetime import datetime, timezone
from pathlib import Path

EXPECTED_MONTHLY = {"starter": 19, "studio": 47, "shopfront": 103}
EXPECTED_ANNUAL = {"starter": 15, "studio": 39, "shopfront": 86}
EXPECTED_TOTAL = {"starter": 180, "studio": 468, "shopfront": 1032}
RULE_IDS = ["V1", "V2", "V3", "V4", "F1", "F2", "F3", "F4", "F5", "Q1", "Q2", "Q3"]


def main() -> int:
    parser = argparse.ArgumentParser(description="Check the TomeTally benchmark packet.")
    parser.add_argument("--root", default=".", help="packet root (default: current directory)")
    parser.add_argument("--out", default="", help="optional report path")
    args = parser.parse_args()
    root = Path(args.root).resolve()
    failures: list[str] = []
    notes: list[str] = []
    counts: dict[str, int] = {}

    def need(condition: bool, message: str) -> None:
        if not condition:
            failures.append(message)

    def read_json(path: Path, label: str):
        try:
            return json.loads(path.read_text(encoding="utf-8"))
        except Exception as exc:  # noqa: BLE001 - report the concrete failure
            failures.append(f"{label}: cannot parse {path.name}: {exc}")
            return None

    # Part 1 - the original commission
    brief_path = root / "task" / "brief.md"
    need(brief_path.is_file(), "task/brief.md is missing")
    brief = brief_path.read_text(encoding="utf-8") if brief_path.is_file() else ""
    need(len(brief) > 3000, "task/brief.md is unexpectedly short")
    for phrase in ["Note 1", "Note 2", "Note 3", "Book a walkthrough", "Every book, accounted for."]:
        need(phrase in brief, f"task/brief.md is missing required phrase: {phrase}")
    counts["brief_chars"] = len(brief)

    # Part 2 - original input material
    input_dir = root / "task" / "input"
    input_files = ["reference-board.png", "reference-board.svg", "brand-tokens.json", "facts.json", "pricing.json"]
    for name in input_files:
        need((input_dir / name).is_file(), f"task/input/{name} is missing")

    board_path = input_dir / "reference-board.png"
    if board_path.is_file():
        blob = board_path.read_bytes()
        need(blob[:8] == b"\x89PNG\r\n\x1a\n", "reference-board.png is not a PNG")
        if len(blob) >= 24:
            width, height = struct.unpack(">II", blob[16:24])
            need((width, height) == (1600, 1040), f"reference-board.png dimensions are {width}x{height}, expected 1600x1040")
            counts["board_width"] = width
            counts["board_height"] = height
        need(len(blob) > 50000, "reference-board.png is too small to be a rendered board")
    svg_path = input_dir / "reference-board.svg"
    if svg_path.is_file():
        svg = svg_path.read_text(encoding="utf-8")
        need("<svg" in svg and 'width="1600"' in svg and 'height="1040"' in svg, "reference-board.svg does not declare a 1600x1040 SVG")
        need("TOMETALLY" in svg.upper() and "Every book" in svg, "reference-board.svg is missing its brand or headline specimen")

    facts = read_json(input_dir / "facts.json", "facts") or {}
    pricing = read_json(input_dir / "pricing.json", "pricing") or {}
    tokens = read_json(input_dir / "brand-tokens.json", "tokens") or {}

    need(facts.get("scenario") == "SaaS landing page", "facts.scenario must be 'SaaS landing page'")
    need(facts.get("difficulty") == "medium", "facts.difficulty must be 'medium'")
    need(facts.get("synthetic") is True, "facts.synthetic must be true")
    features = facts.get("features") or []
    testimonials = facts.get("testimonials") or []
    facts_faqs = facts.get("faqs") or []
    counts["features"] = len(features)
    counts["testimonials"] = len(testimonials)
    counts["faqs"] = len(facts_faqs)
    need(len(features) == 3, "facts.features must contain three product jobs")
    need([f.get("id") for f in features] == ["stock", "standing-orders", "events"], "facts.features ids/order are wrong")
    need(len(testimonials) == 3 and all(t.get("synthetic") is True for t in testimonials), "facts.testimonials must contain three synthetic stories")
    need(len(facts_faqs) == 5 and all(q.get("q") and q.get("a") for q in facts_faqs), "facts.faqs must contain five question/answer pairs")
    need(isinstance(facts.get("requiredBehaviour"), dict) and len(facts["requiredBehaviour"]) >= 4, "facts.requiredBehaviour is incomplete")

    plans = pricing.get("plans") or []
    need(pricing.get("currency") == "USD", "pricing.currency must be USD")
    need(len(plans) == 3, "pricing.plans must contain three plans")
    seen_ids = []
    for plan in plans:
        pid = plan.get("id")
        seen_ids.append(pid)
        need(pid in EXPECTED_MONTHLY, f"unexpected plan id: {pid}")
        if pid in EXPECTED_MONTHLY:
            need(plan.get("monthly") == EXPECTED_MONTHLY[pid], f"{pid}.monthly is wrong")
            need(plan.get("annual") == EXPECTED_ANNUAL[pid], f"{pid}.annual is wrong")
            need(plan.get("annualTotal") == EXPECTED_TOTAL[pid], f"{pid}.annualTotal is wrong")
            need(plan.get("annualTotal") == plan.get("annual", 0) * 12, f"{pid}.annualTotal is not annual x 12")
        need(isinstance(plan.get("features"), list) and len(plan["features"]) >= 4, f"{pid}.features is too short")
    need(seen_ids == ["starter", "studio", "shopfront"], "pricing plan ids/order are wrong")
    need([p.get("id") for p in plans if p.get("featured")] == ["studio"], "exactly Studio must be featured")

    palette = tokens.get("palette") or {}
    expected_palette = {
        "paper": "#F3EBDD", "paperRaised": "#FBF7EE", "ink": "#16352B",
        "inkSoft": "#4C5E54", "vermilion": "#B83A2B", "mustard": "#E6B23B", "rule": "#D3C5AE",
    }
    for key, value in expected_palette.items():
        need(str(palette.get(key, "")).upper() == value, f"brand token {key} differs from {value}")

    # The reference copy module must mirror the task inputs exactly.
    data_js = root / "reference" / "tometally-site" / "src" / "data.js"
    if data_js.is_file():
        text = data_js.read_text(encoding="utf-8")

        def extract_array(name: str):
            match = re.search(rf"export const {name} = (\[.*?\]);\n", text, re.S)
            if not match:
                return None
            try:
                return json.loads(match.group(1))
            except json.JSONDecodeError:
                return None

        site_plans = extract_array("plans")
        site_features = extract_array("features")
        site_testimonials = extract_array("testimonials")
        site_faqs = extract_array("faqs")
        need(site_plans == plans, "reference data.js plans differ from task/input/pricing.json")
        need(site_features == features, "reference data.js features differ from task/input/facts.json")
        need(site_testimonials == testimonials, "reference data.js stories differ from task/input/facts.json")
        need(site_faqs == facts_faqs, "reference data.js FAQs differ from task/input/facts.json")
    else:
        need(False, "reference/tometally-site/src/data.js is missing")

    # Part 3 - reference implementation
    site = root / "reference" / "tometally-site"
    for rel in ["README.md", "package.json", "package-lock.json", "vite.config.js", "index.html",
                "src/main.jsx", "src/App.jsx", "src/BookSpineArt.jsx", "src/styles.css", "src/data.js",
                "public/favicon.svg", "dist/index.html"]:
        need((site / rel).is_file(), f"reference/tometally-site/{rel} is missing")
    dist_index = site / "dist" / "index.html"
    if dist_index.is_file():
        dist_html = dist_index.read_text(encoding="utf-8")
        need("<div id=\"root\">" in dist_html and "assets/" in dist_html, "built dist/index.html does not look like a Vite build")
        need("tometally.example" not in dist_html, "built dist should not contain the test origin")
    counts["reference_src_files"] = sum(1 for p in (site / "src").rglob("*") if p.is_file()) if (site / "src").is_dir() else 0

    # Part 4 - rubric
    rubric_json_path = root / "rubric" / "rubric.json"
    rubric = read_json(rubric_json_path, "rubric") or {}
    rules = rubric.get("rules") or []
    need([r.get("id") for r in rules] == RULE_IDS, "rubric rules/order must be V1-V4,F1-F5,Q1-Q3")
    need(rubric.get("score_bands", {}).get("pass") == "12/12 yes", "rubric pass band must be 12/12 yes")
    category_counts = {"visual": 0, "functional": 0, "quantitative": 0}
    for rule in rules:
        cat = rule.get("category")
        if cat in category_counts:
            category_counts[cat] += 1
        need(cat in category_counts, f"{rule.get('id')} has an unknown category")
        for field in ["title", "subject", "action", "yes_if", "no_if", "measurement", "threshold", "automated_check", "evidence"]:
            need(bool(rule.get(field)), f"{rule.get('id')} is missing {field}")
        need(isinstance(rule.get("yes_if"), list) and len(rule["yes_if"]) >= 2, f"{rule.get('id')} yes_if must be a list of clauses")
        need(isinstance(rule.get("no_if"), list) and len(rule["no_if"]) >= 1, f"{rule.get('id')} no_if must list disqualifiers")
    need(category_counts == {"visual": 4, "functional": 5, "quantitative": 3}, f"category split is {category_counts}, expected 4/5/3")
    need((root / "rubric" / "rubric.md").is_file(), "rubric/rubric.md is missing")
    need((root / "rubric" / "checks" / "evaluator.mjs").is_file(), "rubric/checks/evaluator.mjs is missing")
    need((root / "rubric" / "checks" / "hooks.md").is_file(), "rubric/checks/hooks.md is missing")
    mutant_manifest = read_json(root / "rubric" / "mutants" / "manifest.json", "mutants") or {}
    mutants = mutant_manifest.get("mutants") or []
    need(len(mutants) >= 3, "at least three mutants are required")
    counts["mutants"] = len(mutants)
    for mutant in mutants:
        expected_failures = mutant.get("expected_failures") or []
        need(len(expected_failures) >= 1, f"{mutant.get('id')} has no expected failures")
        need(all(rule_id in RULE_IDS for rule_id in expected_failures), f"{mutant.get('id')} expects an unknown rule")
    covered_failures = sorted({rule_id for m in mutants for rule_id in m.get("expected_failures", [])})
    counts["mutant_rule_coverage"] = len(covered_failures)
    need({"V1", "V2", "V3", "F2", "F3", "Q1", "Q2"}.issubset(set(covered_failures)), "mutants do not cover the visual, functional and quantitative failure paths")

    # Provenance and evidence index
    for rel in ["provenance/SOURCES.md", "provenance/LICENSE-ORIGINAL.md", "provenance/THIRD-PARTY.md", "provenance/manifest.sha256"]:
        need((root / rel).is_file(), f"{rel} is missing")
    evidence_score = root / "rubric" / "evidence" / "reference-score.json"
    if evidence_score.is_file():
        score = read_json(evidence_score, "reference score") or {}
        summary = score.get("summary") or {}
        need(summary.get("passed") == 12 and summary.get("total") == 12 and summary.get("verdict") == "pass", "reference-score.json is not 12/12 pass")
        counts["screenshots"] = len(score.get("screenshots") or [])
    else:
        notes.append("reference-score.json is not present yet")

    four_parts = {
        "brief": "task/brief.md",
        "inputs": "task/input/",
        "reference": "reference/tometally-site/",
        "rubric": "rubric/rubric.md",
    }
    report = {
        "schema": "tometally-bench-packet-v1",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "root": ".",
        "four_parts": four_parts,
        "counts": counts,
        "category_counts": category_counts,
        "covered_mutant_failures": covered_failures,
        "failures": failures,
        "notes": notes,
        "packet": "PASS" if not failures else "FAIL",
        "four_parts_count": 4,
    }
    out_path = Path(args.out) if args.out else root / "rubric" / "evidence" / "packet.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"packet={report['packet']} four_parts=4 checks={len(rules) + len(input_files) + len(mutants)} failures={len(failures)}")
    if failures:
        for failure in failures:
            print("FAIL: " + failure)
        return 1
    print("provenance=present two_story_roles=yes original_palette=yes data_matches_reference=yes")
    return 0


if __name__ == "__main__":
    sys.exit(main())
