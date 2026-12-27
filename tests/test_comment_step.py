"""Runs the real `run:` text of the "Comment staging link" step against a fake gh.

No network: the step sees a PATH that holds only the fake gh and jq, and an environment without any real token.
"""
import json
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from workflow import step

HERE = Path(__file__).resolve().parent
LINK = "staging -> https://karjera30.ru/staging/pr-12/"
BOT = "github-actions[bot]"


def c(body, login="alice", kind="User"):
    return {"id": abs(hash((body, login))) % 10**6, "body": body, "user": {"login": login, "type": kind}}


def bot(body=LINK):
    return c(body, BOT, "Bot")


def chatter(n):
    return [c(f"review note {i}") for i in range(n)]


class Sandbox:
    def __init__(self, comments=(), **mode):
        self.dir = Path(tempfile.mkdtemp())
        bin_ = self.dir / "bin"
        bin_.mkdir()
        gh = bin_ / "gh"
        gh.write_text(f"#!{sys.executable} -I\n" + (HERE / "fake_gh.py").read_text())
        gh.chmod(0o755)
        (bin_ / "jq").symlink_to(shutil.which("jq"))
        self.script = self.dir / "step.sh"
        self.script.write_text(step("comment", "Comment staging link")["run"])
        self.before = list(comments)
        (self.dir / "comments.json").write_text(json.dumps(self.before))
        self.mode(**mode)

    def mode(self, **mode):
        (self.dir / "mode.json").write_text(json.dumps(mode))

    def run(self):
        # GitHub runs a step without `shell:` as `bash -e {0}`.
        return subprocess.run(
            [shutil.which("bash"), "-e", str(self.script)], capture_output=True, text=True, timeout=60,
            cwd=self.dir, env={"PATH": str(self.dir / "bin"), "FAKE_GH_DIR": str(self.dir),
                               "GITHUB_REPOSITORY": "example/site", "PR": "12",
                               "SUBDIR": "staging/pr-12/", "GH_TOKEN": "fake"})

    @property
    def comments(self):
        return json.loads((self.dir / "comments.json").read_text())

    @property
    def posts(self):
        log = self.dir / "calls.log"
        calls = [json.loads(x) for x in log.read_text().splitlines()] if log.exists() else []
        return [x for x in calls if x[0] != "api"]


class CommentStep(unittest.TestCase):
    def box(self, comments=(), **mode):
        box = Sandbox(comments, **mode)
        self.addCleanup(shutil.rmtree, box.dir)
        return box

    def ok(self, box, new):
        """The step succeeds, adds `new` link comments and leaves the earlier ones as they were."""
        r = box.run()
        self.assertEqual(r.returncode, 0, r.stderr)
        self.assertEqual(box.comments[:len(box.before)], box.before)
        added = box.comments[len(box.before):]
        self.assertEqual([(a["body"], a["user"]["login"]) for a in added], [(LINK, BOT)] * new)
        self.assertEqual(len(box.posts), new)

    def refused(self, box):
        """The step fails and has not tried to post."""
        r = box.run()
        self.assertNotEqual(r.returncode, 0, "step should have failed")
        self.assertEqual(box.posts, [])
        self.assertEqual(box.comments, box.before)

    def test_first_run_posts_once(self):
        self.ok(self.box(), new=1)

    def test_first_run_among_other_comments(self):
        self.ok(self.box(chatter(3)), new=1)

    def test_later_runs_do_not_post_again(self):
        box = self.box()
        for _ in range(5):          # opened, two new commits, reopened, manual re-run
            self.ok(box, new=1)

    def test_two_old_duplicates_stay_and_no_third(self):
        self.ok(self.box([bot(), c("looks good"), bot()]), new=0)

    def test_found_on_a_later_page(self):
        for merged in (False, True):
            with self.subTest(merged=merged):
                self.ok(self.box(chatter(230) + [bot()] + chatter(5), merged=merged), new=0)

    def test_many_pages_without_the_link(self):
        for merged in (False, True):
            with self.subTest(merged=merged):
                self.ok(self.box(chatter(250), merged=merged), new=1)

    def test_human_lookalikes_do_not_count(self):
        self.ok(self.box([c(LINK), c(LINK, "github-actions"), c(LINK, "github-actions-bot")]), new=1)

    def test_unrelated_bot_comments_do_not_count(self):
        self.ok(self.box([c(LINK, "other-app[bot]", "Bot"), bot("Coverage: 91 %"),
                          bot(f"Report\n\n{LINK}\n\nall green")]), new=1)

    def test_link_of_another_preview_does_not_count(self):
        self.ok(self.box([bot(LINK.replace("pr-12", "pr-1")), bot(LINK.replace("pr-12", "pr-123"))]), new=1)

    def test_comment_of_a_deleted_account_is_tolerated(self):
        self.ok(self.box([{"id": 1, "body": "hi", "user": None}, bot()]), new=0)

    def test_api_failure(self):
        for page, comments in ((1, []), (2, chatter(150)), (3, chatter(250)), (2, [bot()] + chatter(150))):
            for dropped in (False, True):
                with self.subTest(page=page, dropped=dropped, first=comments[:1]):
                    self.refused(self.box(comments, fail_page=page, dropped=dropped))

    def test_malformed_response(self):
        good = json.dumps(chatter(2))
        for raw in ("", "\n", "null", "{}", '{"message":"Not Found"}', "<html>502</html>", good[:-9],
                    good + '{"message":"x"}', good + "[", "[null]", "[1]", '["x"]', "[[]]",
                    '[{"id":1}]', '[{"id":1,"body":null}]', '[{"id":1,"body":"x","user":"y"}]'):
            with self.subTest(raw=raw[:40]):
                self.refused(self.box(raw=raw))

    def test_rejected_post_fails_the_step(self):
        box = self.box(post="rejected")
        self.assertNotEqual(box.run().returncode, 0)
        self.assertEqual(box.comments, [])

    def test_lost_reply_is_not_posted_again_on_retry(self):
        box = self.box(post="lost_reply")
        self.assertNotEqual(box.run().returncode, 0)
        box.mode()
        self.assertEqual(box.run().returncode, 0)
        self.assertEqual([x["body"] for x in box.comments], [LINK])


if __name__ == "__main__":
    unittest.main()
