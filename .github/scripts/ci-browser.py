#!/usr/bin/env python3
"""Deterministically shard the existing Chromium QA coverage.

Every matching browser script is executed once across three independent runners;
weights are only scheduling hints, never selection criteria.
"""
from __future__ import annotations

import argparse
import os
from pathlib import Path
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[2]
SHARDS = 3
PATTERNS = (
    '*76_browser.py', '*761_browser.py', '*77_browser.py', '*771_browser.py',
    '*78*_browser.py', '*79*_browser.py', '*83*_browser.py', '*84*_browser.py', '*85*_browser.py', '*86*_browser.py', '*87*_browser.py', '*88*_browser.py', '*89*_browser.py', '*ocr4*_browser.py',
)
# Relative/rounded durations from the 0.81.1 CI run. A new matching test gets
# the default weight and is automatically included. Retune when runtime changes.
WEIGHTS = {
    'print_pdf_browser.py': 20,
    'alignment771_browser.py': 27,
    'focus78_audit_browser.py': 20,
    'global79_visual_browser.py': 44,
    'ng792_visual79_browser.py': 150,
    'presentation82079_browser.py': 22,
    'quarter81079_browser.py': 12,
    'quarter80079_browser.py': 10,
    'work79_browser.py': 10,
    'context79979_browser.py': 9,
    'map81079_browser.py': 9,
    'norm79779_browser.py': 6,
}
DEFAULT_WEIGHT = 6


def discover(root: Path = ROOT) -> list[Path]:
    tests = root / 'tests'
    pdf = tests / 'print_pdf_browser.py'
    if not pdf.is_file():
        raise ValueError(f'Mandatory PDF suite missing: {pdf}')
    # Same union as the previous loop; no fixed allowlist of test names.
    candidates = {pdf, *(p for pattern in PATTERNS for p in tests.glob(pattern) if p.is_file())}
    if len(candidates) < SHARDS:
        raise ValueError('Too few discovered browser scripts')
    return sorted(candidates)


def weight(script: Path) -> int:
    return WEIGHTS.get(script.name, DEFAULT_WEIGHT)


def partition(scripts: list[Path]) -> list[list[Path]]:
    grouped: list[list[Path]] = [[] for _ in range(SHARDS)]
    totals = [0] * SHARDS
    if len(scripts) != len(set(scripts)):
        raise ValueError('Duplicate browser test in discovery')
    # Longest estimated jobs first, then fill the currently least loaded runner.
    for script in sorted(scripts, key=lambda p: (-weight(p), p.as_posix())):
        shard = min(range(SHARDS), key=lambda i: (totals[i], i))
        grouped[shard].append(script)
        totals[shard] += weight(script)
    if any(not group for group in grouped):
        raise ValueError('Empty browser shard')
    # Keep PDF suite first in its own shard as in the former execution order.
    return [sorted(group, key=lambda p: (p.name != 'print_pdf_browser.py', p.as_posix()))
            for group in grouped]


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--shard', type=int, choices=range(1, SHARDS + 1), required=True)
    parser.add_argument('--list', action='store_true', help='Print assigned scripts without running them')
    args = parser.parse_args()
    scripts = discover()
    groups = partition(scripts)
    group = groups[args.shard - 1]
    print(f'Browser shard {args.shard}/{SHARDS}: {len(group)} of {len(scripts)} scripts; '
          f'estimated weight {sum(map(weight, group))}', flush=True)
    failed = []
    for script in group:
        relative = script.relative_to(ROOT)
        print(f'==> {relative}', flush=True)
        if args.list:
            continue
        # Keep distinct output directories per script and shard, preventing
        # screenshot names from overwriting one another when QA adds new tests.
        env = os.environ.copy()
        if env.get('NG_VISUAL_OUT'):
            env['NG_VISUAL_OUT'] = str(Path(env['NG_VISUAL_OUT']) / script.stem)
        start = time.monotonic()
        result = subprocess.run([sys.executable, str(script)], cwd=ROOT, env=env, check=False)
        print(f'<== {relative}: {result.returncode} ({time.monotonic() - start:.1f} s)', flush=True)
        if result.returncode:
            failed.append(str(relative))
    if failed:
        print('Browser failures: ' + ', '.join(failed), file=sys.stderr, flush=True)
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
