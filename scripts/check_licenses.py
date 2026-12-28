#!/usr/bin/env python3
"""Verify original-material manifest, dependency attribution and runtime isolation.

Run from the packet root:
    python scripts/check_licenses.py --write-manifest
    python scripts/check_licenses.py
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import sys
from datetime import datetime, timezone
from pathlib import Path

NOTICE_FILES = {
    "react": "licenses/react-LICENSE.txt",
    "react-dom": "licenses/react-dom-LICENSE.txt",
    "scheduler": "licenses/scheduler-LICENSE.txt",
    "vite": "licenses/vite-LICENSE.md",
    "@vitejs/plugin-react": "licenses/vite-plugin-react-LICENSE.txt",
    "playwright": "licenses/playwright-LICENSE.txt",
    "playwright-core": "licenses/playwright-core-LICENSE.txt",
}


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as handle:
        for chunk in iter(lambda: handle.read(1024 * 128), b""):
            digest.update(chunk)
    return digest.hexdigest()


def in_manifest_scope(root: Path) -> list[Path]:
    files: set[Path] = set()
    directories = [
        root / "task",
        root / "reference" / "tometally-site" / "src",
        root / "reference" / "tometally-site" / "public",
        root / "provenance" / "licenses",
    ]
    for directory in directories:
        if directory.is_dir():
            for path in directory.rglob("*"):
                if path.is_file() and "node_modules" not in path.parts and "__pycache__" not in path.parts:
                    files.add(path)
    explicit = [
        root / "reference" / "tometally-site" / "README.md",
        root / "reference" / "tometally-site" / "package.json",
        root / "reference" / "tometally-site" / "package-lock.json",
        root / "reference" / "tometally-site" / "vite.config.js",
        root / "reference" / "tometally-site" / "index.html",
        root / "provenance" / "SOURCES.md",
        root / "provenance" / "LICENSE-ORIGINAL.md",
        root / "provenance" / "THIRD-PARTY.md",
    ]
    for path in explicit:
        if path.is_file():
            files.add(path)
    return sorted(files, key=lambda p: p.relative_to(root).as_posix())


def build_manifest(root: Path) -> list[tuple[str, str]]:
    entries = []
    for path in in_manifest_scope(root):
        entries.append((path.relative_to(root).as_posix(), sha256(path)))
    return entries


def write_manifest(root: Path, entries: list[tuple[str, str]]) -> None:
    target = root / "provenance" / "manifest.sha256"
    target.write_text("".join(f"{digest}  {rel}\n" for rel, digest in entries), encoding="utf-8", newline="\n")


def verify_manifest(root: Path) -> tuple[bool, int, list[str], list[str]]:
    target = root / "provenance" / "manifest.sha256"
    if not target.is_file():
        return False, 0, [], ["provenance/manifest.sha256 is missing"]
    recorded: dict[str, str] = {}
    for line in target.read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        match = re.fullmatch(r"([0-9a-f]{64})  (.+)", line)
        if not match:
            return False, len(recorded), [], [f"malformed manifest line: {line[:80]}"]
        recorded[match.group(2)] = match.group(1)
    actual = dict(build_manifest(root))
    problems: list[str] = []
    for rel, digest in sorted(actual.items()):
        if rel not in recorded:
            problems.append(f"not in manifest: {rel}")
        elif recorded[rel] != digest:
            problems.append(f"digest mismatch: {rel}")
    for rel in sorted(recorded):
        if rel not in actual:
            problems.append(f"manifest entry missing on disk: {rel}")
    return not problems, len(actual), problems, []


def package_json_direct_dependencies(path: Path) -> dict[str, str]:
    if not path.is_file():
        return {}
    data = json.loads(path.read_text(encoding="utf-8"))
    combined: dict[str, str] = {}
    for field in ("dependencies", "devDependencies"):
        combined.update(data.get(field) or {})
    return combined


def audit_lockfile(root: Path, lock_path: Path, package_path: Path) -> dict:
    data = json.loads(lock_path.read_text(encoding="utf-8"))
    packages = {key: value for key, value in (data.get("packages") or {}).items() if key}
    missing = sorted(key for key, value in packages.items() if not value.get("license"))
    direct = []
    for name, version in sorted(package_json_direct_dependencies(package_path).items()):
        key = "node_modules/" + name
        entry = packages.get(key) or {}
        licence = entry.get("license")
        direct.append({
            "name": name,
            "version": version,
            "locked_version": entry.get("version"),
            "license": licence,
            "manifest": lock_path.relative_to(root).as_posix(),
            "notice": NOTICE_FILES.get(name),
        })
    return {
        "manifest": lock_path.relative_to(root).as_posix(),
        "package_entries": len(packages),
        "missing_license_entries": missing,
        "direct_dependencies": direct,
    }


def scan_font_files(root: Path) -> list[str]:
    suffixes = {".woff", ".woff2", ".ttf", ".otf", ".eot"}
    found = []
    for path in root.rglob("*"):
        if not path.is_file():
            continue
        if any(part in {"node_modules", ".git", "dist"} for part in path.parts):
            continue
        if path.suffix.lower() in suffixes:
            found.append(path.relative_to(root).as_posix())
    return sorted(found)


def scan_runtime_external_refs(root: Path) -> tuple[int, list[str]]:
    """Count literal remote URL references in the hand-written runtime sources.

    XML namespace identifiers (www.w3.org/...) are names, not network requests,
    and are removed before counting. The real request check is the browser
    evaluator's Q3 counter.
    """
    website = root / "reference" / "tometally-site"
    paths = []
    for directory in (website / "src", website / "public"):
        if directory.is_dir():
            paths.extend(p for p in directory.rglob("*") if p.is_file())
    index = website / "index.html"
    if index.is_file():
        paths.append(index)
    hits: list[str] = []
    for path in paths:
        try:
            text = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        stripped = re.sub(r"https?://www\.w3\.org/[A-Za-z0-9#/._:-]*", "", text)
        for token in ("http://", "https://"):
            if token in stripped:
                for match in re.finditer(re.escape(token) + r"[^\s\"'<>)]+", stripped):
                    hits.append(path.relative_to(root).as_posix() + ": " + match.group(0)[:120])
        if re.search(r"\bfetch\s*\(|XMLHttpRequest|WebSocket\s*\(", stripped):
            hits.append(path.relative_to(root).as_posix() + ": imperative network API")
    return len(hits), hits


def main() -> int:
    parser = argparse.ArgumentParser(description="Verify manifest, attribution and runtime-isolation claims.")
    parser.add_argument("--root", default=".", help="packet root (default: current directory)")
    parser.add_argument("--write-manifest", action="store_true", help="regenerate provenance/manifest.sha256 before verifying")
    args = parser.parse_args()
    root = Path(args.root).resolve()

    if args.write_manifest:
        entries = build_manifest(root)
        write_manifest(root, entries)

    manifest_ok, manifest_count, manifest_problems, manifest_errors = verify_manifest(root)

    root_lock = audit_lockfile(root, root / "package-lock.json", root / "package.json")
    site_lock = audit_lockfile(
        root,
        root / "reference" / "tometally-site" / "package-lock.json",
        root / "reference" / "tometally-site" / "package.json",
    )
    missing_license_entries = root_lock["missing_license_entries"] + site_lock["missing_license_entries"]
    direct = root_lock["direct_dependencies"] + site_lock["direct_dependencies"]
    direct_without_license = [d["name"] for d in direct if not d["license"]]
    missing_notice_files = [d["notice"] for d in direct if d.get("notice") and not (root / "provenance" / d["notice"]).is_file()]

    font_files = scan_font_files(root)
    external_count, external_hits = scan_runtime_external_refs(root)

    licence_file = root / "provenance" / "LICENSE-ORIGINAL.md"
    sources_file = root / "provenance" / "SOURCES.md"
    original_license_present = licence_file.is_file() and sources_file.is_file()
    licence_text = licence_file.read_text(encoding="utf-8") if licence_file.is_file() else ""
    ai_permission = "training" in licence_text.lower() and "eval" in licence_text.lower() and "modif" in licence_text.lower()

    unattributed = len(missing_license_entries) + len(direct_without_license) + len(missing_notice_files)
    if not original_license_present or not ai_permission:
        unattributed += 1

    report = {
        "schema": "tometally-bench-license-report-v1",
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "original_license": {
            "path": "provenance/LICENSE-ORIGINAL.md",
            "present": original_license_present,
            "ai_training_evaluation_modification_permission": ai_permission,
            "sources_index": "provenance/SOURCES.md",
        },
        "manifest": {
            "path": "provenance/manifest.sha256",
            "entries": manifest_count,
            "verified": manifest_ok,
            "problems": manifest_problems,
            "errors": manifest_errors,
        },
        "third_party": {
            "root_lock": root_lock,
            "site_lock": site_lock,
            "lock_package_entries": root_lock["package_entries"] + site_lock["package_entries"],
            "missing_license_entries": missing_license_entries,
            "direct_dependencies": direct,
            "direct_without_license": direct_without_license,
            "missing_notice_files": missing_notice_files,
            "bundled_font_files": font_files,
            "runtime_external_reference_count": external_count,
            "runtime_external_references": external_hits,
        },
        "unattributed": unattributed,
        "verdict": "PASS" if (manifest_ok and unattributed == 0) else "FAIL",
    }
    out_path = root / "provenance" / "license-report.json"
    out_path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    print(f"manifest_entries={manifest_count} manifest_verified={'yes' if manifest_ok else 'no'} lock_packages={report['third_party']['lock_package_entries']} direct_deps={len(direct)} bundled_font_files={len(font_files)} runtime_external_refs={external_count} unattributed={unattributed}")
    print(f"ai_training_evaluation_modification_permission={'yes' if ai_permission else 'no'} license_report=provenance/license-report.json")
    if not manifest_ok:
        for problem in (manifest_problems + manifest_errors)[:20]:
            print("MANIFEST: " + problem)
    if missing_license_entries:
        print("MISSING_LICENSE: " + ", ".join(missing_license_entries[:20]))
    if direct_without_license:
        print("MISSING_DIRECT_LICENSE: " + ", ".join(direct_without_license))
    if missing_notice_files:
        print("MISSING_NOTICE: " + ", ".join(missing_notice_files))
    if external_hits:
        for hit in external_hits[:20]:
            print("RUNTIME_REF: " + hit)
    if font_files:
        print("FONT_FILES: " + ", ".join(font_files))
    return 0 if report["verdict"] == "PASS" else 1


if __name__ == "__main__":
    sys.exit(main())
