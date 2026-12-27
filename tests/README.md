# Offline tests for the CI workflow

From the project folder:

    python3 -I -B -m unittest discover -s tests -v

Add `-p test_mlsd.py` to run one file.

Needed: Python 3.10 or newer, `bash`, `jq`, and PyYAML or Ruby to read the YAML. `actionlint` is used if it is installed.
There is nothing to install and nothing leaves the machine: `fake_ftp.py` and `fake_gh.py` replace the server and `gh`,
and all access data is made up.

| File | What runs |
| --- | --- |
| `test_cleanup_preview.py` | the workflow's read-only check and cleanup steps with the real script against an FTP server in memory |
| `test_mlsd.py` | the script's listing reader next to `ftplib.FTP.mlsd()` |
| `test_comment_step.py` | the workflow's comment step against a fake `gh` |
| `test_conditions.py` | the workflow's conditions, targets and concurrency for made-up events |
| `test_workflow.py` | permissions, checkout, pinned actions, upload settings and syntax |

The post-upload check reads the preview listing, not file contents. It expects both the entry page and the hidden sync state.
After reviewing changes to `scripts/cleanup_preview.py`, update its SHA-256 in `Verify preview checker` as well.
The pin guards against script changes, not edits to the workflow itself. Keep staging environment protections in place.
