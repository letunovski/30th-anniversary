"""Checks what the workflow may do: permissions, code that runs next to secrets, pinned actions, upload settings, syntax."""
import ast
import hashlib
import re
import shutil
import subprocess
import unittest

from workflow import FILE, PROJECT, load, step

FTP_ACCESS = {"FTP_SERVER": "${{ vars.FTP_SERVER }}", "FTP_USERNAME": "${{ secrets.FTP_USERNAME }}",
              "FTP_PASSWORD": "${{ secrets.FTP_PASSWORD }}"}


class Cleanup(unittest.TestCase):
    def setUp(self):
        self.job = load()["jobs"]["cleanup"]

    def test_runs_only_code_from_main(self):
        checkout, cleanup = self.job["steps"]
        self.assertRegex(checkout.pop("uses"), r"^actions/checkout@[0-9a-f]{40}$")
        self.assertEqual(checkout, {"with": {"ref": "refs/heads/main", "persist-credentials": False}})
        self.assertEqual(cleanup, {
            "name": "Remove only this preview",
            "env": {**FTP_ACCESS, "PR": "${{ github.event.number }}"},
            "run": 'set -euo pipefail\n'
                   '[[ "$SUBDIR" =~ ^staging/pr-[1-9][0-9]*/$ ]]\n'
                   ': "${FTP_SERVER:?}" "${FTP_USERNAME:?}" "${FTP_PASSWORD:?}"\n'
                   'python3 -I scripts/cleanup_preview.py --delete\n'})

    def test_job_settings(self):
        del self.job["steps"], self.job["if"]           # the condition is evaluated in test_conditions.py
        self.assertEqual(self.job, {"runs-on": "ubuntu-latest", "timeout-minutes": 5, "environment": "staging",
                                    "permissions": {"contents": "read"}})


class WholeWorkflow(unittest.TestCase):
    def test_preview_check_only_after_staging_upload(self):
        _, upload, verify, probe = load()["jobs"]["deploy"]["steps"]
        self.assertEqual(upload["name"], "Publish checked build via FTP")
        for s in (verify, probe):
            self.assertEqual(s["if"], "github.event_name == 'pull_request'")
        digest = hashlib.sha256((PROJECT / "scripts/cleanup_preview.py").read_bytes()).hexdigest()
        self.assertIn(digest, verify["run"])
        self.assertIn("sha256sum --check --status", verify["run"])
        self.assertEqual(verify["env"], {"GH_TOKEN": "${{ github.token }}",
                                         "REVISION": "${{ github.event.pull_request.head.sha }}"})
        self.assertEqual(probe["env"], {**FTP_ACCESS, "PR": "${{ github.event.number }}"})
        self.assertEqual(probe["run"], "python3 -I scripts/cleanup_preview.py --check")

    def test_upload_step(self):
        self.assertEqual(step("deploy", "Publish checked build via FTP"), {
            "name": "Publish checked build via FTP",
            "uses": "SamKirkland/FTP-Deploy-Action@110f9186c050f71550953127052e77650219c287",
            "with": {"server": "${{ vars.FTP_SERVER }}", "username": "${{ secrets.FTP_USERNAME }}",
                     "password": "${{ secrets.FTP_PASSWORD }}", "protocol": "ftp", "local-dir": "./dist/",
                     "server-dir": "${{ env.SITE_ROOT }}${{ env.SUBDIR }}",
                     "exclude": "staging\nstaging/**\n**/.git*\n**/.git*/**\n"}})

    def test_permissions(self):
        workflow = load()
        self.assertEqual(workflow["permissions"], {})
        self.assertEqual({name: job.get("permissions") for name, job in workflow["jobs"].items()}, {
            "check": {"contents": "read"}, "deploy": {"contents": "read"}, "cleanup": {"contents": "read"},
            "comment": {"pull-requests": "write"}})

    def test_secrets_reach_only_the_steps_that_need_them(self):
        steps = [s for job in load()["jobs"].values() for s in job["steps"]]
        self.assertEqual([s.get("name") for s in steps if "secrets." in str(s)],
                         ["Publish checked build via FTP", "Check FTP preview with PWD and MLSD",
                          "Remove only this preview", "Comment staging link"])
        self.assertEqual(FILE.read_text(encoding="utf-8").count("secrets."), 7)

    def test_every_action_is_pinned_and_no_checkout_keeps_credentials(self):
        for job in load()["jobs"].values():
            for s in job["steps"]:
                if "uses" in s:
                    self.assertRegex(s["uses"], r"^[\w-]+/[\w-]+@[0-9a-f]{40}$")
                if s.get("uses", "").startswith("actions/checkout@"):
                    self.assertIs(s["with"]["persist-credentials"], False)

    def test_values_reach_shell_scripts_only_through_env(self):
        for job in load()["jobs"].values():
            for s in job["steps"]:
                self.assertNotIn("${{", s.get("run", ""))


class Syntax(unittest.TestCase):
    def test_shell(self):
        for job in load()["jobs"].values():
            for s in job["steps"]:
                if "run" in s:
                    r = subprocess.run(["bash", "-n"], input=s["run"], capture_output=True, text=True)
                    self.assertEqual((r.returncode, r.stderr), (0, ""), s["run"][:60])

    def test_script_for_the_oldest_supported_python(self):
        ast.parse((PROJECT / "scripts/cleanup_preview.py").read_text(encoding="utf-8"), feature_version=(3, 10))

    def test_no_tabs_or_trailing_spaces(self):
        text = FILE.read_text(encoding="utf-8")
        self.assertIsNone(re.search(r"\t|[ \r]\n", text))
        self.assertTrue(text.endswith("\n"))

    @unittest.skipUnless(shutil.which("actionlint"), "actionlint is not installed")
    def test_actionlint(self):
        r = subprocess.run(["actionlint", "-no-color", str(FILE)], capture_output=True, text=True)
        self.assertEqual(r.returncode, 0, r.stdout + r.stderr)


if __name__ == "__main__":
    unittest.main()
