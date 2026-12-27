import json
import unittest
from ai_review import changed_lines, prepare, validate

PATCH = '@@ -4,2 +4,3 @@\n context\n-old\n+new\n+extra'


class ReviewTest(unittest.TestCase):
    def test_diff_positions(self):
        self.assertEqual(changed_lines(PATCH), {('LEFT', 5), ('RIGHT', 5), ('RIGHT', 6)})

    def test_truncated_patch(self):
        _, locations, skipped = prepare([{'filename': 'a', 'patch': PATCH, 'additions': 3, 'deletions': 1}])
        self.assertEqual(locations, {})
        self.assertEqual(skipped, 1)

    def test_model_comment(self):
        findings = {'findings': [{'path': 'a', 'line': 5, 'side': 'RIGHT', 'message': 'Fix @someone'}]}
        comments = validate(json.dumps(findings), {'a': changed_lines(PATCH)})
        self.assertEqual(comments[0]['line'], 5)
        self.assertNotIn('@', comments[0]['body'])
        findings['findings'][0]['line'] = 4
        with self.assertRaises(ValueError):
            validate(json.dumps(findings), {'a': changed_lines(PATCH)})

    def test_no_findings(self):
        self.assertEqual(validate('{"findings": []}', {}), [])


if __name__ == '__main__':
    unittest.main()
