"""Offline stand-in for `gh`. Knows only the two calls the comment step may make.

State lives in $FAKE_GH_DIR: comments.json (what GitHub would hold), calls.log, mode.json.
Any other call, including edits and deletions, exits 97.
"""
import json
import os
import re
import sys
from pathlib import Path

d = Path(os.environ["FAKE_GH_DIR"])
mode = json.loads((d / "mode.json").read_text())
args = sys.argv[1:]
with open(d / "calls.log", "a") as log:
    log.write(json.dumps(args) + "\n")
comments = json.loads((d / "comments.json").read_text())
repo, pr = os.environ["GITHUB_REPOSITORY"], os.environ["PR"]


def refuse():
    sys.stderr.write(f"fake gh: unexpected call {args}\n")
    sys.exit(97)


if args[:1] == ["api"]:
    rest = args[1:]
    paginate = "--paginate" in rest
    rest = [a for a in rest if a != "--paginate"]
    m = len(rest) == 1 and re.fullmatch(
        rf"repos/{re.escape(repo)}/issues/{re.escape(pr)}/comments(?:\?per_page=(\d+))?", rest[0])
    if not m:
        refuse()
    if "raw" in mode:                       # HTTP 200 with an arbitrary body
        sys.stdout.write(mode["raw"])
        sys.exit(0)
    size = min(int(m.group(1) or (100 if paginate else 30)), 100)
    pages = [comments[i:i + size] for i in range(0, len(comments), size)] or [[]]
    if not paginate:
        pages = pages[:1]
    fail = mode.get("fail_page")
    if fail:
        for page in pages[:fail - 1]:
            sys.stdout.write(json.dumps(page))
        if mode.get("dropped"):             # connection lost: what was printed so far is valid JSON
            sys.stderr.write("error connecting to api.github.com\n")
        else:                               # HTTP error: gh also prints the error body
            sys.stdout.write('{"message":"Server Error","status":"502"}')
            sys.stderr.write("gh: Server Error (HTTP 502)\n")
        sys.exit(1)
    if mode.get("merged"):                  # some gh versions join the pages into one array
        sys.stdout.write(json.dumps(sum(pages, [])))
    else:                                   # others print one array after another
        for page in pages:
            sys.stdout.write(json.dumps(page))
elif args[:2] == ["pr", "comment"]:
    if len(args) != 7 or args[2:6] != [pr, "--repo", repo, "--body"]:
        refuse()
    post = mode.get("post", "ok")
    if post != "rejected":
        comments.append({"id": 9000 + len(comments), "body": args[6],
                         "user": {"login": "github-actions[bot]", "type": "Bot"}})
        (d / "comments.json").write_text(json.dumps(comments))
    if post != "ok":                        # "lost_reply": stored, but the client saw an error
        sys.stderr.write("gh: request failed\n")
        sys.exit(1)
else:
    refuse()
