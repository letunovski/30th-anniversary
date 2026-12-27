import hashlib
import unittest
from pathlib import Path

PROJECT = Path(__file__).parent.parent


class WorkflowTest(unittest.TestCase):
    def test_script_matches_pinned_hash(self):
        script = PROJECT / 'scripts/cleanup_preview.py'
        workflow = PROJECT / '.github/workflows/ci.yml'

        digest = hashlib.sha256(script.read_bytes()).hexdigest()

        self.assertIn(digest, workflow.read_text(), 'Update the SHA-256 in "Verify preview checker"')


if __name__ == '__main__':
    unittest.main()
