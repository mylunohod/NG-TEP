"""Simulate GHCR/Docker/HTTP for release flow assertions; no network or publication."""
import json
import os
from pathlib import Path
import subprocess
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / ".github/scripts/publish-ghcr.sh"
SHA = "a" * 40
OTHER = "b" * 40
DIGEST = "sha256:" + "1" * 64
OLD_DIGEST = "sha256:" + "2" * 64
BASE = "ghcr.io/mylunohod/ng-tep"
TAG = f"{BASE}:{SHA}"
STABLE = f"{BASE}:stable"
MOCK = '''#!/usr/bin/env python3
import sys, os, json
from pathlib import Path
name = Path(sys.argv[0]).name
state_file = Path(os.environ["MOCK_STATE"])
state = json.loads(state_file.read_text())
args = sys.argv[1:]
state["log"].append([name, *args])
def finish(code=0, value=None, error=None):
    state_file.write_text(json.dumps(state))
    if value is not None: print(value)
    if error is not None: print(error, file=sys.stderr)
    sys.exit(code)
if name=="sleep":
    finish()
if name=="gh":
    finish(0, os.environ["MAIN_SHA"])
if name=="curl":
    if "-w" in args:
        finish(0, 200 if state.get("anonymous_open") else 401)
    if args[-1].endswith("/healthz"): finish()
    if args[-1].endswith("release.js"): finish(0,"const NGRelease = {};")
    finish(0,"<title>Новый город</title>")
if name != "docker": finish(1, error="unknown command")
if args[:3] == ["buildx","imagetools","inspect"]:
    ref=args[-1]
    if state.get("manifest_error"): finish(1,error=state["manifest_error"])
    lookup=state["remote"]
    if ref not in lookup: finish(1,error=f"ERROR: {ref}: not found")
    finish(0,lookup[ref])
if args[:3] == ["buildx","imagetools","create"]:
    target=args[args.index("--tag")+1]
    state["remote"][target]=args[-1].split("@",1)[1]
    finish()
if args[0]=="build":
    tag=args[args.index("--tag")+1]
    state["local"][tag] = state["sha"]
    if state.get("race"): state["remote"][tag]=state["digest"]
    finish()
if args[:2]==["image","inspect"]:
    target=args[-1]
    if target in state["local"]: rev=state["local"][target]
    else: rev=state.get("pulled_sha",state["sha"])
    finish(0,rev)
if args[0]=="pull":
    finish()
if args[0]=="push":
    tag=args[-1]
    state["remote"][tag]=state["digest"]
    finish()
if args[0]=="run":
    finish(0,"synthetic_container")
if args[0]=="port": finish(0,"127.0.0.1:49153")
if args[0]=="inspect": finish(0,"true")
if args[0]=="exec":
    if args[-2:]==["id","-u"] or args[-2:]==["id","-g"]: finish(0,568)
    finish()
if args[0] in ("logs","rm"): finish()
finish(1,error="unexpected mock command "+str(args))
'''

class PipelineTests(unittest.TestCase):
    def execute(self, event="push", rollback="", main=SHA, *, expect=0, **changes):
        with tempfile.TemporaryDirectory() as td:
            td=Path(td)
            state={"log":[],"remote":{STABLE:OLD_DIGEST},"local":{},"sha":SHA,"digest":DIGEST,**changes}
            state_file=td/"state.json"
            state_file.write_text(json.dumps(state))
            for n in ("docker","gh","curl","sleep"):
                p=td/n; p.write_text(MOCK); p.chmod(0o755)
            env={**os.environ,"PATH":str(td)+":"+os.environ["PATH"],"MOCK_STATE":str(state_file),
                 "MAIN_SHA":main,"GITHUB_REF":"refs/heads/main","GITHUB_EVENT_NAME":event,
                 "GITHUB_REPOSITORY":"mylunohod/NG-TEP","GITHUB_SHA":SHA,"ROLLBACK_SHA":rollback,
                 "GITHUB_STEP_SUMMARY":str(td/"summary")}
            p=subprocess.run(["bash",str(SCRIPT)], env=env, capture_output=True, text=True)
            self.assertEqual(p.returncode,expect,p.stdout+p.stderr)
            return json.loads(state_file.read_text()), p.stdout+p.stderr

    def test_first_release(self):
        state,_=self.execute()
        self.assertEqual(state["remote"],{STABLE:DIGEST,TAG:DIGEST})
        log=state["log"]
        push=log.index(["docker","push",TAG])
        promote=next(i for i,v in enumerate(log) if v[:4]==["docker","buildx","imagetools","create"])
        self.assertTrue(any(v[:2]==["docker","run"] for v in log[:push]))
        self.assertTrue(any(v[:2]==["docker","run"] for v in log[push:promote]))

    def test_rerun_does_not_overwrite_sha(self):
        state,_=self.execute(remote={STABLE:OLD_DIGEST,TAG:DIGEST})
        self.assertEqual(state["remote"],{STABLE:DIGEST,TAG:DIGEST})
        self.assertFalse(any(v[:2] in (["docker","build"],["docker","push"]) for v in state["log"]))

    def test_old_queued_push_does_not_move_stable(self):
        state,_=self.execute(main=OTHER)
        self.assertEqual(state["remote"],{STABLE:OLD_DIGEST,TAG:DIGEST})
        self.assertFalse(any(v[:4]==["docker","buildx","imagetools","create"] for v in state["log"]))

    def test_explicit_rollback(self):
        state,_=self.execute(event="workflow_dispatch",rollback=OTHER,
                            remote={STABLE:DIGEST, f"{BASE}:{OTHER}": OLD_DIGEST}, pulled_sha=OTHER)
        self.assertEqual(state["remote"],{STABLE:OLD_DIGEST,f"{BASE}:{OTHER}":OLD_DIGEST})
        self.assertFalse(any(v[:2] in (["docker","build"],["docker","push"]) for v in state["log"]))

    def test_bad_rollback_sha_fails_without_changes(self):
        state,_=self.execute(event="workflow_dispatch",rollback="stable",expect=1)
        self.assertEqual(state["remote"],{STABLE:OLD_DIGEST})
        self.assertFalse(state["log"])

    def test_unknown_rollback_image_fails(self):
        state,_=self.execute(event="workflow_dispatch",rollback=OTHER,expect=1)
        self.assertEqual(state["remote"],{STABLE:OLD_DIGEST})

    def test_denied_lookups_are_not_absence(self):
        state,_=self.execute(manifest_error="ERROR: denied: requested access denied",expect=1)
        self.assertFalse(any(v[:2] in (["docker","build"],["docker","push"]) for v in state["log"]))
        self.assertEqual(state["remote"],{STABLE:OLD_DIGEST})

    def test_failed_smoke_does_not_publish(self):
        state,_=self.execute(anonymous_open=True,expect=1)
        self.assertEqual(state["remote"],{STABLE:OLD_DIGEST})
        self.assertFalse(any(v[:2]==["docker","push"] for v in state["log"]))

    def test_race_refuses_to_replace_other_sha(self):
        state,_=self.execute(race=True,expect=1)
        self.assertEqual(state["remote"],{STABLE:OLD_DIGEST,TAG:DIGEST})
        self.assertFalse(any(v[:2]==["docker","push"] for v in state["log"]))

    def test_bad_revision_roll_back_fails(self):
        state,_=self.execute(event="workflow_dispatch",rollback=OTHER,expect=1,
                            remote={STABLE:DIGEST,f"{BASE}:{OTHER}":OLD_DIGEST},pulled_sha=SHA)
        self.assertEqual(state["remote"],{STABLE:DIGEST,f"{BASE}:{OTHER}":OLD_DIGEST})

if __name__=="__main__":
    unittest.main(verbosity=2)
