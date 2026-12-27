"""Load the workflow into plain dicts (PyYAML if present, otherwise Ruby's YAML)."""
import json
import subprocess
from pathlib import Path

PROJECT = Path(__file__).resolve().parent.parent
FILE = PROJECT / ".github/workflows/ci.yml"


def load():
    try:
        import yaml
        return yaml.safe_load(FILE.read_text(encoding="utf-8"))
    except ModuleNotFoundError:
        code = "puts JSON.dump(YAML.safe_load(File.read(ARGV[0], encoding: 'UTF-8')))"
        out = subprocess.run(["ruby", "-ryaml", "-rjson", "-e", code, str(FILE)],
                             check=True, capture_output=True, encoding="utf-8").stdout
        return json.loads(out)


def step(job, name):
    [found] = [s for s in load()["jobs"][job]["steps"] if s.get("name") == name]
    return found
