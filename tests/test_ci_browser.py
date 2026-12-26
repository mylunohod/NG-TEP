"""Offline guard for deterministic, full Chromium QA sharding."""
from collections import Counter
import importlib.util
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]
RUNNER = ROOT / '.github/scripts/ci-browser.py'
SPEC = importlib.util.spec_from_file_location('ci_browser', RUNNER)
assert SPEC and SPEC.loader
CI = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(CI)


class BrowserPartitionTests(unittest.TestCase):
    def test_equal_coverage_to_previous_loop(self):
        tests = ROOT / 'tests'
        # Independently express the previous workflow's complete discovery.
        expected = [tests / 'print_pdf_browser.py']
        for pattern in ('*76_browser.py', '*761_browser.py', '*77_browser.py',
                        '*771_browser.py', '*78*_browser.py', '*79*_browser.py', '*83*_browser.py', '*84*_browser.py', '*85*_browser.py', '*86*_browser.py', '*87*_browser.py', '*88*_browser.py', '*89*_browser.py', '*ocr4*_browser.py'):
            expected.extend(sorted(tests.glob(pattern)))
        # A new release-specific name can also match an older substring pattern.
        # Discovery is a union; each script must still execute exactly once.
        expected = sorted(set(expected))
        actual = CI.discover(ROOT)
        self.assertEqual(Counter(actual), Counter(expected))
        groups = CI.partition(actual)
        self.assertEqual(len(groups), 3)
        self.assertEqual(Counter(p for g in groups for p in g), Counter(expected))
        self.assertTrue(all(groups))
        self.assertEqual(CI.partition(list(reversed(actual))), groups)
        for group in groups:
            if tests / 'print_pdf_browser.py' in group:
                self.assertEqual(group[0], tests / 'print_pdf_browser.py')

    def test_new_matching_script_automatically_selected_once(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            tests = root / 'tests'
            tests.mkdir()
            names = ('print_pdf_browser.py', 'future76_browser.py',
                     'future79_browser.py', 'future7901_browser.py', 'future83_browser.py', 'future84_browser.py', 'future85_browser.py', 'future86_browser.py', 'future87_browser.py', 'future88_browser.py', 'future89_browser.py', 'ocr4_rotation_browser.py')
            for name in (*names, 'not_a_browser_case.py'):
                (tests / name).touch()
            groups = CI.partition(CI.discover(root))
            self.assertEqual(Counter(p.name for g in groups for p in g), Counter(names))
            (tests / 'print_pdf_browser.py').unlink()
            with self.assertRaises(ValueError):
                CI.discover(root)

    def test_failed_script_does_not_skip_other_assigned_tests_or_hide_failure(self):
        # Exercise the actual CLI with harmless synthetic scripts. One exits
        # nonzero; every assigned script must still run once, and the affected
        # shard must fail, so its status cannot satisfy the publication gate.
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            path = root / '.github/scripts/ci-browser.py'
            path.parent.mkdir(parents=True)
            shutil.copyfile(RUNNER, path)
            tests = root / 'tests'
            tests.mkdir()
            names = ('print_pdf_browser.py', 'fixture79_a_browser.py',
                     'fixture79_b_browser.py', 'fixture79_c_browser.py',
                     'fixture79_d_browser.py', 'fixture79_e_browser.py',
                     'fixture79_f_browser.py', 'fixture79_g_browser.py')
            for name in names:
                (tests / name).write_text(
                    'from pathlib import Path\nimport os\n'
                    'p = Path(os.environ["NG_VISUAL_OUT"])\np.mkdir(parents=True, exist_ok=True)\n'
                    'with (p / "executed").open("a") as f: f.write("run\\n")\n'
                    + ('raise SystemExit(7)\n' if name == 'print_pdf_browser.py' else ''),
                    encoding='utf-8')
            target = root / 'artifacts'
            env = dict(os.environ, NG_VISUAL_OUT=str(target))
            results = [subprocess.run([sys.executable, str(path), '--shard', str(i)],
                                      capture_output=True, text=True, env=env)
                       for i in range(1, CI.SHARDS + 1)]
            self.assertEqual(sorted(r.returncode for r in results), [0, 0, 1])
            self.assertTrue(any('Browser failures: tests/print_pdf_browser.py' in r.stderr for r in results))
            self.assertEqual({p.parent.name + '.py' for p in target.glob('*/executed')}, set(names))
            self.assertTrue(all(p.read_text() == 'run\n' for p in target.glob('*/executed')))
