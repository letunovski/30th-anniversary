"""Evaluates the real `if:`, env and concurrency expressions of the workflow for made-up events.

This is a small model of GitHub's expression rules, not GitHub itself. It only reads the files:
no deployment or cleanup command is run.
"""
import re
import unittest

from workflow import load, step

TOKEN = re.compile(r"\s*(?:(?P<str>'(?:[^']|'')*')|(?P<num>\d+)|(?P<op>&&|\|\||==|!=|[!(),])"
                   r"|(?P<name>[A-Za-z_][\w-]*(?:\.[\w-]+)*))")


def truthy(v):
    return v not in (None, False, 0, "") and v == v


def number(v):
    if v is None or v == "":
        return 0.0
    try:
        return float(v)
    except (TypeError, ValueError):
        return float("nan")


def same(a, b):
    if isinstance(a, str) and isinstance(b, str):
        return a.casefold() == b.casefold()
    return a == b if type(a) is type(b) else number(a) == number(b)


def text(v):
    return "" if v is None else str(v).lower() if isinstance(v, bool) else str(v)


class Expression:
    """The subset this file uses: && || == != ! ( ) names, strings, numbers and format()."""

    def __init__(self, source, context):
        self.context, self.tokens, at = context, [], 0
        source = source.strip()
        while at < len(source):
            m = TOKEN.match(source, at)
            if not m:
                raise ValueError(f"cannot read: {source[at:]}")
            self.tokens.append((m.lastgroup, m.group(m.lastgroup)))
            at = m.end()

    def value(self):
        v = self.either()
        if self.tokens:
            raise ValueError(f"left over: {self.tokens}")
        return v

    def take(self, *ops):
        if self.tokens and self.tokens[0][0] == "op" and self.tokens[0][1] in ops:
            return self.tokens.pop(0)[1]

    def either(self):
        v = self.both()
        while self.take("||"):
            w = self.both()
            v = v if truthy(v) else w
        return v

    def both(self):
        v = self.equality()
        while self.take("&&"):
            w = self.equality()
            v = w if truthy(v) else v
        return v

    def equality(self):
        v = self.single()
        while op := self.take("==", "!="):
            v = same(v, self.single()) == (op == "==")
        return v

    def close(self, v):
        if not self.take(")"):
            raise ValueError("missing )")
        return v

    def single(self):
        if self.take("!"):
            return not truthy(self.single())
        if self.take("("):
            return self.close(self.either())
        kind, word = self.tokens.pop(0)
        if kind == "str":
            return word[1:-1].replace("''", "'")
        if kind == "num":
            return int(word)
        if self.take("("):
            if word != "format":        # always(), failure() ... would change the rules used below
                raise ValueError(f"unknown function {word}")
            args = [self.either()]
            while self.take(","):
                args.append(self.either())
            return self.close(re.sub(r"\{(\d+)\}", lambda m: text(args[1 + int(m[1])]), args[0]))
        if word in ("true", "false", "null"):
            return {"true": True, "false": False, "null": None}[word]
        v = self.context
        for part in word.split("."):
            v = v.get(part) if isinstance(v, dict) else None
        return v


def fill(value, context):
    """Replace every ${{ }} in a YAML value; a value that is one expression keeps its type."""
    parts = re.split(r"\$\{\{(.*?)\}\}", value)
    if len(parts) == 3 and not parts[0] and not parts[2]:
        return Expression(parts[1], context).value()
    return "".join(text(Expression(p, context).value()) if i % 2 else p for i, p in enumerate(parts))


def pr(action, draft=False, head="example/site", actor="alice", merged=False, base="main", number=12):
    return {"event_name": "pull_request", "actor": actor, "repository": "example/site",
            "ref": "refs/heads/main" if merged else f"refs/pull/{number}/merge",
            "event": {"action": action, "number": number, "pull_request": {
                "draft": draft, "merged": merged, "base": {"ref": base},
                "head": {"repo": head and {"full_name": head}}}}}


def push(ref):
    return {"event_name": "push", "actor": "alice", "repository": "example/site", "ref": ref, "event": {}}


def starts(workflow, github):
    [on] = [v for k, v in workflow.items() if str(k).lower() in ("on", "true")]     # YAML 1.1 reads `on` as true
    if github["event_name"] == "push":
        return on["push"] == {"branches": ["**"]} and github["ref"].startswith("refs/heads/")
    rule, event = on["pull_request"], github["event"]
    return event["action"] in rule["types"] and event["pull_request"]["base"]["ref"] in rule["branches"]


def jobs(workflow, github, variables, failing=()):
    """Result of every job. None of the conditions has a status function, so all `needs` must succeed."""
    if not starts(workflow, github):
        return None
    result = {}
    for name, job in workflow["jobs"].items():
        needs = [job["needs"]] if "needs" in job else []
        context = {"github": github, "vars": variables, "needs": {n: {"result": result[n]} for n in needs}}
        runs = all(result[n] == "success" for n in needs) and truthy(Expression(job["if"], context).value())
        result[name] = "skipped" if not runs else "failure" if name in failing else "success"
    return result


def environment(workflow, github):
    return {k: fill(v, {"github": github}) for k, v in workflow["env"].items()}


ON = {"STAGING_ENABLED": "true", "PRODUCTION_ENABLED": "true"}
FORK, DEPENDABOT = "someone/site", "dependabot[bot]"
# what happens | event | repository variables | job made to fail | jobs that succeed (None: no run at all)
CASES = [
    ("PR opened", pr("opened"), ON, "", "check deploy comment"),
    ("New commit in the PR (synchronize)", pr("synchronize"), ON, "", "check deploy comment"),
    ("PR reopened", pr("reopened"), ON, "", "check deploy comment"),
    ("Draft marked ready for review", pr("ready_for_review"), ON, "", "check deploy comment"),
    ("Draft opened", pr("opened", draft=True), ON, "", "check"),
    ("New commit in a draft", pr("synchronize", draft=True), ON, "", "check"),
    ("PR turned back into a draft", pr("converted_to_draft", draft=True), ON, "", None),
    ("PR from a fork", pr("opened", head=FORK), ON, "", "check"),
    ("PR whose fork was deleted", pr("synchronize", head=None), ON, "", "check"),
    ("Dependabot PR", pr("opened", actor=DEPENDABOT), ON, "", "check"),
    ("Checks fail", pr("synchronize"), ON, "check", ""),
    ("Deploy fails", pr("synchronize"), ON, "deploy", "check"),
    ("PR closed without merging", pr("closed"), ON, "", "cleanup"),
    ("PR merged", pr("closed", merged=True), ON, "", "cleanup"),
    ("Draft closed", pr("closed", draft=True), ON, "", "cleanup"),
    ("Fork PR closed", pr("closed", head=FORK), ON, "", ""),
    ("PR closed by Dependabot", pr("closed", actor=DEPENDABOT), ON, "", ""),
    ("PR opened, staging switched off", pr("opened"), {}, "", "check"),
    ("PR closed, staging switched off", pr("closed"), {}, "", ""),
    ("PR into another branch than main", pr("opened", base="develop"), ON, "", None),
    ("Push to a branch", push("refs/heads/feature"), ON, "", "check"),
    ("Push to main, production on", push("refs/heads/main"), ON, "", "check deploy"),
    ("Push to main, production off", push("refs/heads/main"), {"STAGING_ENABLED": "true"}, "", "check"),
    ("Tag pushed", push("refs/tags/v1"), ON, "", None),
]


class Conditions(unittest.TestCase):
    def setUp(self):
        self.workflow = load()

    def test_which_jobs_run(self):
        workflow = self.workflow
        for title, github, variables, failing, expected in CASES:
            with self.subTest(title):
                got = jobs(workflow, github, variables, failing.split())
                done = got and {k for k, v in got.items() if v == "success"}
                self.assertEqual(done, None if expected is None else set(expected.split()))

    def test_targets(self):
        root = "/domains/karjera30.ru/public_html/"
        workflow = self.workflow
        deploy = workflow["jobs"]["deploy"]
        for github, place, folder in ((pr("opened"), "staging", "staging/pr-12/"),
                                      (push("refs/heads/main"), "production", "")):
            context = {"github": github, "env": environment(workflow, github)}
            self.assertEqual(fill(deploy["steps"][1]["with"]["server-dir"], context), root + folder)
            self.assertEqual(fill(deploy["environment"]["name"], context), place)
            self.assertEqual(fill(deploy["environment"]["url"], context), "https://karjera30.ru/" + folder)

    def test_cleanup_starts_in_the_folder_that_was_deployed(self):
        workflow = self.workflow
        cleanup = step("cleanup", "Remove only this preview")
        [guard] = re.findall(r'\[\[ "\$SUBDIR" =~ \^(\S+)\$ \]\]', cleanup["run"])
        for n in (1, 12, 120):
            for merged in (False, True):
                deployed = environment(workflow, pr("synchronize", number=n))
                removed = environment(workflow, pr("closed", number=n, merged=merged))
                self.assertEqual(removed, deployed)
                self.assertEqual(removed["SUBDIR"], f"staging/pr-{n}/")
                self.assertEqual(fill(cleanup["env"]["PR"], {"github": pr("closed", number=n, merged=merged)}), n)
                self.assertTrue(re.fullmatch(guard, removed["SUBDIR"]))
        for bad in ("", "/", "staging/", "staging/pr-/", "staging/pr-0/", "staging/pr-12", "/staging/pr-12/",
                    "staging/pr-12/../", "staging/pr-12/../pr-13/", "staging/pr-*/", "staging/pr-12/\n"):
            self.assertFalse(re.fullmatch(guard, bad), bad)

    def test_one_run_at_a_time_for_a_pr(self):
        workflow = self.workflow
        def lane(github):
            rule = workflow["concurrency"]
            return tuple(fill(rule[k], {"github": github}) for k in ("group", "cancel-in-progress"))
        for action in ("opened", "synchronize", "reopened", "ready_for_review", "closed"):
            self.assertEqual(lane(pr(action)), ("site-12", True))
        self.assertEqual(lane(pr("opened", number=13)), ("site-13", True))
        self.assertEqual(lane(push("refs/heads/feature")), ("site-refs/heads/feature", True))
        self.assertEqual(lane(push("refs/heads/main")), ("site-refs/heads/main", False))


if __name__ == "__main__":
    unittest.main()
