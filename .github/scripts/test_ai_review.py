import json
import os
import tempfile
import unittest
from unittest.mock import patch
from ai_review import GO_URL, changed_lines, prepare, run, validate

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

    def exercise_review(self, findings):
        pr = {'state': 'open', 'draft': False, 'head': {'sha': 'abc'}, 'changed_files': 1}
        endpoint = 'https://api.github.com/repos/example/site/pulls/39'
        posted = []

        def fake_request(url, token, *, payload=None, headers=None):
            if url == GO_URL:
                self.assertEqual(token, 'mock-model-key')
                self.assertIn(PATCH, json.loads(payload['messages'][1]['content'])[0]['patch'])
                return {'choices': [{'finish_reason': 'stop', 'message': {
                    'content': json.dumps({'findings': findings})}}]}
            self.assertEqual(token, 'mock-github-key')
            if url == endpoint:
                return pr
            if url.startswith(endpoint + '/reviews?'):
                return []
            if url == endpoint + '/files?per_page=100':
                return [{'filename': 'a', 'patch': PATCH, 'additions': 2, 'deletions': 1}]
            if url == endpoint + '/reviews':
                posted.append(payload)
                return {}
            self.fail(f'Unexpected endpoint: {url}')

        with tempfile.TemporaryDirectory() as directory:
            event_file = os.path.join(directory, 'event.json')
            with open(event_file, 'w', encoding='utf-8') as event:
                json.dump({'number': 39, 'pull_request': pr}, event)
            with patch.dict(os.environ, {'GITHUB_REPOSITORY': 'example/site',
                            'GITHUB_EVENT_PATH': event_file, 'GH_TOKEN': 'mock-github-key',
                            'OPENCODE_API_KEY': 'mock-model-key'}, clear=True):
                with patch('ai_review.request_json', side_effect=fake_request):
                    run()
        self.assertEqual(len(posted), 1)
        self.assertEqual(posted[0]['event'], 'COMMENT')
        self.assertEqual(posted[0]['commit_id'], 'abc')
        return posted[0]

    def test_end_to_end_lgtm(self):
        review = self.exercise_review([])
        self.assertIn('LGTM', review['body'])
        self.assertIn('Кот одобряет', review['body'])
        self.assertEqual(review['comments'], [])

    def test_end_to_end_inline(self):
        review = self.exercise_review([
            {'path': 'a', 'line': 5, 'side': 'RIGHT', 'message': 'Fix regression'}
        ])
        self.assertNotIn('LGTM', review['body'])
        self.assertEqual(review['comments'], [
            {'path': 'a', 'line': 5, 'side': 'RIGHT', 'body': 'Fix regression'}
        ])


if __name__ == '__main__':
    unittest.main()
