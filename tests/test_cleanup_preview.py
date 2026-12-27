"""Runs the workflow step "Remove only this preview", and with it scripts/cleanup_preview.py, against a server in memory.

No network: the step sees a PATH that holds only fake_ftp.py under the name python3, and made-up access data.
"""
import json
import re
import shutil
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

from workflow import PROJECT, step

HERE = Path(__file__).resolve().parent
ROOT = "/domains/example.org/public_html"
TARGET = f"{ROOT}/staging/pr-12"
STATE = ".ftp-deploy-sync-state.json"
SECRETS = {"FTP_USERNAME": "site-user", "FTP_PASSWORD": "S3cret-pa55"}
GOOD = {"PR": "12", "SUBDIR": "staging/pr-12/", "SITE_ROOT": f"{ROOT}/", "FTP_SERVER": "ftp.example.org", **SECRETS}
LINE = "type={};size=1; {}\r\n"
STEP = step("cleanup", "Remove only this preview")["run"]


def preview():
    """8 files and 4 folders, together with the preview itself 13 entries."""
    return {"index.html": "x", "robots.txt": "x", STATE: "x", "empty": {},
            "assets": {"app.js": "x", "app.css": "x", "fonts": {"a.woff2": "x", "b.woff2": "x", "old": {"c.woff2": "x"}}}}


def site(**previews):
    """A server with production, four neighbours of preview 12 and, if given, preview 12."""
    others = {n: {"index.html": n, "assets": {"app.js": n}} for n in ("pr-1", "pr-13", "pr-120", "PR-12")}
    html = {"index.html": "production", "assets": {"app.js": "production"}, "pr-12": {"index.html": "production"},
            "staging": {**others, "note.txt": "x", **{k.replace("_", "-"): v for k, v in previews.items()}}}
    return {"domains": {"example.org": {"public_html": html}, "other.org": {"public_html": {"index.html": "other"}}},
            "staging": {"pr-12": {"index.html": "outside"}}}


def at(tree, path):
    for part in path.strip("/").split("/"):
        tree = tree[part]
    return tree


class Box:
    """One server and one step; run() can be repeated and continues with the files that are left."""

    def __init__(self, test, tree, *, command=STEP, **mode):
        self.dir = Path(tempfile.mkdtemp())
        test.addCleanup(shutil.rmtree, self.dir)
        (self.dir / "bin").mkdir()
        python = self.dir / "bin" / "python3"
        python.write_text(f"#!{sys.executable} -IB\n" + (HERE / "fake_ftp.py").read_text(encoding="utf-8"), encoding="utf-8")
        python.chmod(0o755)
        (self.dir / "step.sh").write_text(command, encoding="utf-8")
        (self.dir / "tree.json").write_text(json.dumps(tree))
        self.mode(**mode)

    def mode(self, **mode):
        (self.dir / "mode.json").write_text(json.dumps(mode))

    def run(self, cwd=PROJECT, **env):
        (self.dir / "calls.log").unlink(missing_ok=True)
        self.before = self.tree
        env = {k: v for k, v in {**GOOD, **env}.items() if v is not None}
        # GitHub runs a step without `shell:` as `bash -e {0}`.
        r = subprocess.run([shutil.which("bash"), "-e", str(self.dir / "step.sh")], capture_output=True, text=True, timeout=60,
                           cwd=cwd, env={"PATH": str(self.dir / "bin"), "FAKE_FTP_DIR": str(self.dir), **env})
        self.code, self.stdout, self.text = r.returncode, r.stdout, r.stdout + r.stderr
        return self

    @property
    def tree(self):
        return json.loads((self.dir / "tree.json").read_text())

    @property
    def calls(self):
        log = self.dir / "calls.log"
        return log.read_text(encoding="utf-8").splitlines() if log.exists() else []

    @property
    def deletions(self):
        return [c for c in self.calls if c.split(" ")[0] not in
                ("(connect)", "(closed)", "USER", "PASS", "TYPE", "PASV", "CWD", "PWD", "MLSD", "QUIT")]


class Base(unittest.TestCase):
    def common(self, box):
        """What holds for every run, good or bad."""
        self.assertNotEqual(box.code, 97, box.text)                                     # nothing left the sandbox
        for secret in ("SERVER-NOISE", *SECRETS.values(), "Traceback"):
            self.assertNotIn(secret, box.text)
        self.assertEqual(len(box.deletions), len(set(box.deletions)), "a deletion was repeated")
        for call in box.deletions:
            self.assertRegex(call, rf"^(DELE|RMD) {re.escape(TARGET)}(/|$)")
        if "(connect)" in box.calls and "USER site-user" in box.calls:
            self.assertEqual(box.calls[-1], "(closed)")
        after, before = box.tree, json.loads(json.dumps(box.before))
        for tree in (after, before):
            at(tree, ROOT).get("staging", {}).pop("pr-12", None)
        self.assertEqual(after, before, "something outside the preview was changed")

    def succeeds(self, box, line, **env):
        box.run(**env)
        self.assertEqual((box.code, box.text), (0, line + "\n"))
        self.assertNotIn("pr-12", at(box.tree, f"{ROOT}/staging"))
        self.assertIn("QUIT", box.calls)
        self.common(box)
        return box

    def fails(self, box, *words, deleted=None, **env):
        """The step fails, says so in one line, and has deleted nothing, or `deleted` = (this many, of so many)."""
        box.run(**env)
        self.assertEqual(box.code, 1, box.text)
        self.assertEqual(box.stdout, "")
        self.assertRegex(box.text, r"\Acleanup failed while [^\n]+\n\Z")
        self.assertNotIn("removed", box.text)
        self.assertNotIn("absent", box.text)
        for word in words:
            self.assertIn(word, box.text)
        if deleted is None:
            self.assertIn("Nothing was deleted.", box.text)
            self.assertEqual(box.deletions, [])
            self.assertEqual(box.tree, box.before)
        else:
            self.assertIn("Partial cleanup: {} of {} files and folders deleted.".format(*deleted), box.text)
        self.common(box)
        return box


class ReadOnly(Base):
    def probe(self, files, **mode):
        command = step("deploy", "Check FTP preview with PWD and MLSD")["run"]
        box = Box(self, site(pr_12=files), command=command, **mode).run()
        self.common(box)
        self.assertEqual(box.tree, box.before)
        self.assertEqual(box.deletions, [])
        for name in ("index.html", STATE, "assets", "robots.txt"):
            self.assertNotIn(name, box.text)
        return box

    def test_live_preview(self):
        box = self.probe(preview())
        self.assertEqual(box.code, 0, box.text)
        self.assertIn("PWD and MLSD OK", box.text)
        self.assertEqual([c for c in box.calls if c in ("PWD", "MLSD")], ["PWD", "MLSD"] * 3)

    def test_missing_or_wrong_type(self):
        for name in (STATE, "index.html"):
            files = preview()
            del files[name]
            self.assertNotEqual(self.probe(files).code, 0)
            files[name] = {}
            self.assertNotEqual(self.probe(files).code, 0)

    def test_read_denied_or_unsupported(self):
        for verb, reply in (("PWD", "550"), ("MLSD", "502"), ("MLSD", "550")):
            box = self.probe(preview(), rules=[{"verb": verb, "reply": reply}])
            self.assertNotEqual(box.code, 0)
            self.assertIn("FTP code " + reply, box.text)

    def test_no_implicit_deletion(self):
        for mode in ("", "--typo"):
            box = Box(self, site(pr_12=preview()), command="python3 -I scripts/cleanup_preview.py " + mode).run()
            self.assertIn("expected --check or --delete", box.text)
            self.assertEqual(box.calls, [])

REMOVED, UNLISTED = f"removed {TARGET}", "may be missing, hidden or inaccessible"


class Success(Base):
    def test_server_refuses_removal_of_working_directory(self):
        for content in ({}, preview()):
            with self.subTest(empty=not content):
                self.succeeds(Box(self, site(pr_12=content), busy_cwd=True), REMOVED)

    def test_failure_leaving_preview_aborts_before_deletion(self):
        rule = {"verb": "CWD", "path": ROOT + "/staging", "nth": 2, "reply": "550"}
        self.fails(Box(self, site(pr_12=preview(), pr_13=preview()), rules=[rule]), "FTP code 550")
        rule = {"verb": "PWD", "nth": 4, "reply": f'257 "{TARGET}"'}
        self.fails(Box(self, site(pr_12={}), rules=[rule]), f"leaving {TARGET}: unexpected working directory")

    def test_nested_preview(self):
        box = self.succeeds(Box(self, site(pr_12=preview())), REMOVED)
        self.assertEqual(len(box.deletions), 13)
        self.assertEqual(box.deletions[0], f"DELE {TARGET}/{STATE}")
        self.assertEqual(box.deletions[-1], f"RMD {TARGET}")
        last_listing = max(i for i, c in enumerate(box.calls) if c == "MLSD")
        self.assertLess(last_listing, box.calls.index(box.deletions[0]), "everything is listed before the first deletion")

    def test_empty_preview(self):
        self.assertEqual(self.succeeds(Box(self, site(pr_12={})), REMOVED).deletions, [f"RMD {TARGET}"])

    def test_other_pull_requests(self):
        tree = site(pr_12=preview())
        box = Box(self, tree).run(PR="1", SUBDIR="staging/pr-1/")
        self.assertEqual((box.code, box.text), (0, f"removed {ROOT}/staging/pr-1\n"))
        del at(tree, f"{ROOT}/staging")["pr-1"]
        self.assertEqual(box.tree, tree)

    def test_unusual_but_valid_names(self):
        names = ["with space.js", "[slug].html", "größe.png", "文字.txt", "-rf", "~", "*", "..hidden", "a;b=c", 'quo"te', "::error::x", "%0A"]
        tree = {n: "x" for n in names} | {n + "-folder": {n: "x"} for n in names}
        self.assertEqual(len(self.succeeds(Box(self, site(pr_12=tree)), REMOVED).deletions), 37)

    def test_entries_for_the_folder_itself_and_its_parent(self):
        for extra in (["type=cdir; .", "type=pdir; .."], ["type=dir; .", "type=dir; .."], ["Type=CDIR;Perm=el; /some/path", "TYPE=pdir; /"]):
            with self.subTest(extra=extra):
                self.succeeds(Box(self, site(pr_12=preview()), extra=extra), REMOVED)

    def test_links_and_odd_names_elsewhere_do_not_matter(self):
        tree = site(pr_12=preview())
        at(tree, ROOT).update({"current": ["/staging"], " blank ": "x", "back\\slash": "x", "latin-\udcfc": "x"})
        self.succeeds(Box(self, tree), REMOVED)

    def test_failed_goodbye_does_not_change_the_result(self):
        for rule in ({"reply": "500"}, {"reply": "421"}, {"reply": "221 not UTF-8: \udcfc"}, {"do": "silence"}, {"do": "close"}):
            with self.subTest(rule=rule):
                self.succeeds(Box(self, site(pr_12=preview()), rules=[{"verb": "QUIT", **rule}]), REMOVED)


class RefusedBeforeConnecting(Base):
    def refused(self, **env):
        for name, values in env.items():
            for value in values:
                with self.subTest(name=name, value=value):
                    box = Box(self, site(pr_12=preview())).run(**{name: value})
                    self.assertEqual(box.code, 1, box.text)
                    self.assertEqual((box.stdout, box.calls, box.tree), ("", [], box.before))
                    self.common(box)

    def test_pull_request_number(self):
        self.refused(PR=[None, "", "1", "13", "120", "0", "012", "-12", "+12", " 12", "12 ", "12\n", "12/", "12/../pr-13", "1２", "abc", "*", "9" * 30])

    def test_subdir(self):
        self.refused(SUBDIR=[None, "", "/", "staging/", "staging/pr-/", "staging/pr-0/", "staging/pr-012/", "staging/pr-12", "/staging/pr-12/",
                             "staging/pr-13/", "staging/pr-12/../", "staging/pr-12/../pr-13/", "staging//pr-12/", "staging/pr-12//",
                             "staging/pr-*/", "staging/pr-12/\n", "Staging/pr-12/", "staging/pr-１２/"])

    def test_both_wrong_in_the_same_way(self):
        for pr in ("0", "012", "", "12/../pr-13", "9" * 30):
            with self.subTest(pr):
                box = Box(self, site(pr_12=preview())).run(PR=pr, SUBDIR=f"staging/pr-{pr}/")
                self.assertEqual((box.code, box.calls), (1, []))
                self.common(box)

    def test_site_root(self):
        self.refused(SITE_ROOT=[None, "", "/", "//", ".", "domains/example.org/public_html/", ROOT, f"{ROOT}//", f"/{ROOT}/", f"{ROOT}/../",
                                f"{ROOT}/./", "/domains/../", f"{ROOT}/\n", f"{ROOT}/ ", f"{ROOT}/*/", "/domains/exa mple/", "\\domains\\"])

    def test_access_data(self):
        self.refused(FTP_SERVER=[None, "", " ", "ftp://ftp.example.org", "ftp.example.org\n", "a b", "user@ftp.example.org"],
                     FTP_USERNAME=[None, "", "site-user\nDELE /x", "site-user\r"], FTP_PASSWORD=[None, "", "S3cret-pa55\n", "S3cret-pa55\r\nDELE /x"])

    def test_the_message_names_the_variable(self):
        for name, value in (("PR", "13"), ("PR", ""), ("SITE_ROOT", "/"), ("FTP_SERVER", "a b"), ("FTP_PASSWORD", "x\ny")):
            with self.subTest(name):
                self.fails(Box(self, site(pr_12=preview())), "checking the inputs", "SUBDIR" if value == "13" else name, **{name: value})


class ScriptUnavailable(Base):
    def test_step_fails_if_main_does_not_have_the_script(self):
        """With the real Python, because it is Python that reports the missing file. There is nothing it could run."""
        box = Box(self, site(pr_12=preview()))
        (box.dir / "bin" / "python3").unlink()
        (box.dir / "bin" / "python3").symlink_to(sys.executable)
        box.run(cwd=box.dir)
        self.assertEqual((box.code, box.stdout, box.calls, box.tree), (2, "", [], box.before))
        self.assertRegex(box.text, r"can't open file .*scripts/cleanup_preview\.py")


class NothingIsDeleted(Base):
    """Every doubt before the first deletion stops the step with the server unchanged."""

    def with_rule(self, *words, **rule):
        return self.fails(Box(self, site(pr_12=preview()), rules=[rule]), *words)

    def test_no_connection(self):
        for how, word in (("refused", "ConnectionRefusedError"), ("unknown host", "gaierror"), ("timeout", "TimeoutError")):
            with self.subTest(how):
                self.fails(Box(self, site(pr_12=preview()), connect=how), "connecting", word)

    def test_login_refused(self):
        self.with_rule("logging in", "FTP code 530", verb="PASS", reply="530")
        self.with_rule("logging in", "FTP code 421", verb="USER", reply="421")

    def test_wrong_site_root(self):
        """A path that the server does not have is an error and not an absent preview."""
        self.fails(Box(self, site(pr_12=preview())), "FTP code 550", SITE_ROOT="/domains/wrong.org/public_html/")

    def test_folder_that_may_not_be_opened(self):
        for path in (ROOT, f"{ROOT}/staging", TARGET, f"{TARGET}/assets/fonts"):
            for reply in ("550", "530", "450", "421"):
                with self.subTest(path=path, reply=reply):
                    self.with_rule(path, f"FTP code {reply}", verb="CWD", path=path, reply=reply)

    def test_folder_that_may_not_be_listed(self):
        for path in (ROOT, f"{ROOT}/staging", TARGET, f"{TARGET}/assets/fonts"):
            for reply in ("550", "450"):
                with self.subTest(path=path, reply=reply):
                    self.with_rule(f"listing {path}", f"FTP code {reply}", verb="MLSD", path=path, reply=reply)

    def test_server_without_mlsd(self):
        for reply in ("500", "502", "504"):
            with self.subTest(reply):
                box = self.with_rule(f"FTP code {reply}", verb="MLSD", reply=reply)
                self.assertFalse([c for c in box.calls if c.startswith(("NLST", "LIST"))])

    def test_listing_that_breaks_off(self):
        half = LINE.format("file", "index.html")
        for path in (ROOT, f"{ROOT}/staging", TARGET):
            for how in ({"end": "426 aborted"}, {"end": "451 local error"}, {"end": "226 Output truncated to 1 matches,"},
                        {"end": None}, {"stall": True}):
                with self.subTest(path=path, how=how):
                    self.with_rule(f"listing {path}", verb="MLSD", path=path, raw=half, **how)
            with self.subTest(path=path, how="connection closed"):
                self.with_rule(f"listing {path}", "EOFError", verb="MLSD", path=path, do="close")
            with self.subTest(path=path, how="silence"):
                self.with_rule(f"listing {path}", "TimeoutError", verb="MLSD", path=path, do="silence")

    def test_malformed_listing(self):
        good = LINE.format("file", "index.html")
        for raw in ("index.html\r\n", " index.html\r\n", "size=1; index.html\r\n", "type=file index.html\r\n", "type=file; \r\n", "type=file;\r\n",
                    "type=file;index.html\r\n", "type=; index.html\r\n", "-rw-r--r-- 1 u g 1 Jan 1 00:00 index.html\r\n", "\r\n",
                    "type=file;type=dir; a\r\n", "type=dir;size=1;Type=file; a\r\n", "type=file; a\n", "type=file; a\ntype=file; b\r\n",
                    "type=file; a", "type=file; a/b\r\n", f"type=file; {ROOT}/index.html\r\n", "type=dir; /\r\n", "type=dir; ../pr-13\r\n",
                    "type=file; ..\r\n", "type=file; .\r\n", "type=OS.unix=slink:/; ..\r\n", "type=file; a\x00b\r\n", "type=file; a\x1b[2Jb\r\n",
                    "type=file; a\x7f\r\n", good, LINE.format("dir", "index.html")):
            for path in (ROOT, f"{ROOT}/staging", TARGET):
                if raw == "type=; index.html\r\n" and path != TARGET:
                    continue                            # an unknown type matters only inside the preview
                with self.subTest(raw=raw, path=path):
                    self.with_rule(f"listing {path}", verb="MLSD", path=path, raw=good + raw)

    def test_unusual_names_in_the_preview(self):
        for name in (" a", "a ", ".. ", "a\\..\\..\\b", "\\", "latin-\udcfc", "a\u202eb", "a\u2028b", "\u00a0"):
            for kind in ("file", "dir"):
                with self.subTest(name=name, kind=kind):
                    self.with_rule("unusual characters", verb="MLSD", path=TARGET, raw=LINE.format(kind, name))

    def test_links_and_unknown_types(self):
        where = ((ROOT, "staging", "it is not a plain folder"), (f"{ROOT}/staging", "pr-12", "it is not a plain folder"),
                 (TARGET, "a", "neither a plain file nor a plain folder"))
        for path, name, message in where:
            for kind in ("OS.unix=slink:/domains", "OS.unix=symlink", "OS.unix=slink:", "OS.unix=chr-1/3", "file-ish", "link"):
                with self.subTest(path=path, kind=kind):
                    self.with_rule(message, verb="MLSD", path=path, raw=LINE.format(kind, name))

    def test_a_file_instead_of_the_folder(self):
        self.fails(Box(self, site(pr_12="x")), "it is not a plain folder")
        tree = site()
        at(tree, ROOT)["staging"] = "x"
        box = Box(self, tree).run()
        self.assertEqual((box.code, box.tree, box.deletions), (1, tree, []))

    def test_links_that_the_server_shows_as_folders(self):
        """MLSD says `dir`, but the server then names another current folder."""
        inside = preview()
        inside["assets"]["up"] = [f"{ROOT}/staging/pr-13"]
        circle = preview() | {"again": [TARGET]}
        for tree in (site(pr_12=[f"{ROOT}/staging/pr-13"]), site(pr_12=[ROOT]), site(pr_12=inside), site(pr_12=circle)):
            with self.subTest():
                self.fails(Box(self, tree, links_look_plain=True), "another path", "perhaps a link")

    def test_link_that_nothing_reveals_is_bounded(self):
        """A server that hides links completely: a circle ends at the limit, before anything is deleted."""
        self.fails(Box(self, site(pr_12={"again": [TARGET]}), links_look_plain=True, pwd_hides_links=True), "nested too deeply")


class Unlisted(Base):
    """A path that is not listed may be missing, hidden or forbidden. The step never calls it absent."""

    def test_missing_hidden_and_forbidden_look_the_same(self):
        for name, path in (("staging", f"{ROOT}/staging"), ("pr-12", TARGET)):
            missing = site()
            if name == "staging":
                del at(missing, ROOT)["staging"]
            denied = {"verb": "CWD", "path": path, "reply": "550"}
            boxes = [Box(self, missing), Box(self, site(pr_12=preview()), hidden=[name]),
                     Box(self, site(pr_12=preview()), hidden=[name], rules=[denied])]
            for box in boxes:
                self.unlisted(box, path)
            self.assertEqual(len({box.text for box in boxes}), 1)

    def test_listed_but_forbidden(self):
        """The same 550 as for a missing folder, but here the listing shows that the preview is still there."""
        rule = {"verb": "CWD", "path": TARGET, "reply": "550"}
        self.fails(Box(self, site(pr_12=preview()), rules=[rule]), f"listing {TARGET}: error_perm (FTP code 550)")

    def test_repeated_cleanup(self):
        box = self.succeeds(Box(self, site(pr_12=preview())), REMOVED)
        for _ in range(2):
            self.unlisted(box, TARGET)

    def test_incomplete_listing_without_the_preview(self):
        raw = LINE.format("dir", "pr-13")
        for how in ({"end": "426 aborted"}, {"end": "226 Output truncated to 1 matches"}, {"raw": raw + "type=dir; pr-1"}):
            with self.subTest(how=how):
                rule = {"verb": "MLSD", "path": f"{ROOT}/staging", "raw": raw, **how}
                box = self.fails(Box(self, site(pr_12=preview()), rules=[rule]), f"listing {ROOT}/staging")
                self.assertNotIn(UNLISTED, box.text)

    def unlisted(self, box, path):
        self.fails(box, f"looking for {path}: ", UNLISTED)
        self.assertNotIn(f"CWD {path}", box.calls)


class Limits(Base):
    @staticmethod
    def nested(depth):
        tree = {"last.txt": "x"}
        for _ in range(depth):
            tree = {"d": tree}
        return tree

    def test_depth(self):
        self.succeeds(Box(self, site(pr_12=self.nested(20))), REMOVED)
        self.fails(Box(self, site(pr_12=self.nested(21))), "nested too deeply")

    def test_number_of_entries(self):
        self.fails(Box(self, site(pr_12={f"f{i}": "x" for i in range(5000)})), "too many entries")
        many = {f"d{i}": {f"f{j}": "x" for j in range(99)} for i in range(5)}
        self.assertEqual(len(self.succeeds(Box(self, site(pr_12=many)), REMOVED).deletions), 501)

    def test_length_of_a_listing(self):
        for path in (ROOT, TARGET):
            with self.subTest(path):
                raw = "".join(LINE.format("file", f"{i:0200}") for i in range(5000))
                self.fails(Box(self, site(pr_12=preview()), rules=[{"verb": "MLSD", "path": path, "raw": raw}]), "too long")

    def test_time(self):
        """Slow answers: the step stops by itself before the job is cut off, and says how far it came."""
        self.fails(Box(self, site(pr_12=preview()), seconds_per_command=10), "out of time")
        box = Box(self, site(pr_12=preview()), seconds_per_command=6).run()
        done = re.search(r"out of time\. Partial cleanup: (\d+) of 13 files and folders deleted\.\n\Z", box.text)
        self.assertTrue(done and box.code == 1, box.text)
        self.assertEqual(int(done[1]), len(box.deletions))
        self.assertIn("pr-12", at(box.tree, f"{ROOT}/staging"))
        self.common(box)


class PartialCleanup(Base):
    UNSURE = "may have taken effect"

    def stops(self, *words, deleted, **rule):
        box = self.fails(Box(self, site(pr_12=preview()), rules=[rule]), *words, deleted=(deleted, 13))
        self.assertIn("pr-12", at(box.tree, f"{ROOT}/staging"))
        self.assertEqual(len(box.deletions), deleted + 1, "nothing is tried after a failure")
        return box

    def test_refused_deletions(self):
        for reply in ("550", "450", "530"):
            with self.subTest(reply):
                box = self.stops("deleting", f"FTP code {reply}", deleted=2, verb="DELE", nth=3, reply=reply)
                self.assertNotIn(self.UNSURE, box.text)
        self.stops("FTP code 550", f"deleting {TARGET}/{STATE}", deleted=0, verb="DELE", nth=1, reply="550")

    def test_names_cannot_write_commands_into_the_log(self):
        box = Box(self, site(pr_12={"::error::größe%0A.txt": "x"}), rules=[{"verb": "DELE", "reply": "550"}])
        self.fails(box, f"deleting {TARGET}/??error??gr??e?0A.txt: ", deleted=(0, 2))

    def test_refused_folder(self):
        for nth, deleted in ((1, 8), (5, 12)):
            with self.subTest(nth=nth):
                self.stops("deleting", "FTP code 550", deleted=deleted, verb="RMD", nth=nth, reply="550")

    def test_file_that_the_listing_hides(self):
        box = self.fails(Box(self, site(pr_12={"index.html": "x", ".hidden": "x"}), hidden=[".hidden"]), "FTP code 550", deleted=(1, 2))
        self.assertEqual(at(box.tree, TARGET), {".hidden": "x"})

    def test_lost_answers(self):
        for how in ({"do": "silence"}, {"do": "close"}, {"reply": "226"}, {"reply": "junk"}):
            for after in (False, True):
                with self.subTest(how=how, after=after):
                    box = self.stops(self.UNSURE, deleted=2, verb="DELE", nth=3, after=after, **how)
                    box.mode()
                    self.succeeds(box, REMOVED)         # a new run lists again and finishes the rest

    def test_lost_answer_to_the_last_command(self):
        """The preview is gone, but neither this run nor the next one can know that, and neither claims it."""
        rule = {"verb": "RMD", "path": TARGET, "do": "silence", "after": True}
        box = self.fails(Box(self, site(pr_12=preview()), rules=[rule]), self.UNSURE, deleted=(12, 13))
        box.mode()
        self.fails(box, UNLISTED)

    def test_second_run_after_a_refusal(self):
        box = self.stops(deleted=5, verb="DELE", nth=6, reply="550")
        box.mode()
        self.assertEqual(len(self.succeeds(box, REMOVED).deletions), 8)


class Sandbox(Base):
    def test_other_network_calls_are_blocked(self):
        box = Box(self, site())
        for code in ("import socket; socket.create_connection(('192.0.2.1', 21), 5)", "import socket; socket.getaddrinfo('ftp.example.org', 21)",
                     "import socket; socket.socket().connect(('127.0.0.1', 21))", "import os; os.system('true')", "open('x', 'w')"):
            with self.subTest(code):
                (box.dir / "probe.py").write_text(code)
                (box.dir / "step.sh").write_text(f"python3 -I {box.dir}/probe.py")
                self.assertEqual(box.run().code, 97, box.text)


if __name__ == "__main__":
    unittest.main()
