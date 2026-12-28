import contextlib
import ftplib
import io
import os
import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).parent.parent / 'scripts'))
import cleanup_preview

ENV = {
    'PR': '12',
    'SITE_ROOT': '/site/',
    'FTP_SERVER': 'ftp.example.org',
    'FTP_USERNAME': 'user',
    'FTP_PASSWORD': 'secret',
}
PREVIEW = '/site/staging/pr-12'
SYNC_STATE = '.ftp-deploy-sync-state.json'


class FakeFTP:
    """Stands in for ftplib.FTP and keeps the site in memory."""

    def __init__(self):
        self.folders = {
            '/site': {'index.html': 'file', 'staging': 'dir'},
            '/site/staging': {'pr-1': 'dir', 'pr-12': 'dir', 'pr-120': 'dir'},
            '/site/staging/pr-1': {'index.html': 'file'},
            '/site/staging/pr-12': {'index.html': 'file', SYNC_STATE: 'file', 'assets': 'dir'},
            '/site/staging/pr-12/assets': {'app.js': 'file'},
            '/site/staging/pr-120': {'index.html': 'file'},
        }
        self.current = '/'
        self.deleted = []
        self.errors = {}  # path: exception to raise when the script touches it
        self.links = {}  # path: folder where the server really ends up

    def __enter__(self):
        return self

    def __exit__(self, *args):
        pass

    def cwd(self, path):
        self.check_error(path)
        self.current = self.links.get(path, path)

    def pwd(self):
        return self.current

    def retrbinary(self, command, callback):
        for name, kind in self.folders[self.current].items():
            callback(f'type={kind}; {name}\r\n'.encode())
        return '226 Transfer complete'

    def delete(self, path):
        self.check_error(path)
        self.remove_entry(path)

    def rmd(self, path):
        self.check_error(path)
        if self.folders[path] or self.current == path:
            raise ftplib.error_perm('550 Directory is not empty or in use')
        del self.folders[path]
        self.remove_entry(path)

    def remove_entry(self, path):
        folder, name = path.rsplit('/', 1)
        del self.folders[folder][name]
        self.deleted.append(path)

    def check_error(self, path):
        if path in self.errors:
            raise self.errors[path]


def run_script(ftp, mode, **env):
    output = io.StringIO()
    with (
        mock.patch('ftplib.FTP', return_value=ftp),
        mock.patch('sys.argv', ['cleanup_preview.py', mode]),
        mock.patch.dict(os.environ, ENV | env),
        contextlib.redirect_stdout(output),
    ):
        cleanup_preview.main()
    return output.getvalue()


class DeleteTest(unittest.TestCase):
    def setUp(self):
        self.ftp = FakeFTP()

    def test_removes_only_this_preview(self):
        output = run_script(self.ftp, '--delete')

        self.assertIn('removed /site/staging/pr-12\n', output)
        self.assertEqual(self.ftp.folders, {
            '/site': {'index.html': 'file', 'staging': 'dir'},
            '/site/staging': {'pr-1': 'dir', 'pr-120': 'dir'},
            '/site/staging/pr-1': {'index.html': 'file'},
            '/site/staging/pr-120': {'index.html': 'file'},
        })

    def test_removes_sync_state_first(self):
        run_script(self.ftp, '--delete')

        self.assertEqual(self.ftp.deleted[0], f'{PREVIEW}/{SYNC_STATE}')

    def test_stops_at_first_refused_deletion(self):
        self.ftp.errors[f'{PREVIEW}/index.html'] = ftplib.error_perm('550 Permission denied')

        with self.assertRaisesRegex(SystemExit, 'failed: FTP error 550'):
            run_script(self.ftp, '--delete')

        self.assertEqual(self.ftp.deleted, [f'{PREVIEW}/{SYNC_STATE}'])

    def test_second_run_finishes_partial_cleanup(self):
        self.ftp.errors[f'{PREVIEW}/index.html'] = TimeoutError()
        with self.assertRaises(SystemExit):
            run_script(self.ftp, '--delete')

        self.ftp.errors.clear()
        run_script(self.ftp, '--delete')

        self.assertNotIn(PREVIEW, self.ftp.folders)


class NothingDeletedTest(unittest.TestCase):
    def setUp(self):
        self.ftp = FakeFTP()

    def assert_refused(self, reason):
        with self.assertRaisesRegex(SystemExit, reason):
            run_script(self.ftp, '--delete')
        self.assertEqual(self.ftp.deleted, [])

    def test_unknown_mode(self):
        with self.assertRaisesRegex(SystemExit, 'expected --check or --delete'):
            run_script(self.ftp, '--typo')

        self.assertEqual(self.ftp.deleted, [])

    def test_wrong_pr_number(self):
        for pr in ('', '0', '12/../pr-1', '12\n'):
            with self.subTest(pr=pr), self.assertRaisesRegex(SystemExit, 'PR is not a pull request number'):
                run_script(self.ftp, '--delete', PR=pr)
        self.assertEqual(self.ftp.deleted, [])

    def test_preview_is_not_listed(self):
        del self.ftp.folders['/site/staging']['pr-12']

        self.assert_refused('pr-12 is not listed as a folder')

    def test_access_denied(self):
        self.ftp.errors[f'{PREVIEW}/assets'] = ftplib.error_perm('550 Permission denied')

        self.assert_refused('FTP error 550')

    def test_server_without_mlsd(self):
        self.ftp.retrbinary = mock.Mock(side_effect=ftplib.error_perm('502 Not implemented'))

        self.assert_refused('FTP error 502')

    def test_connection_lost_during_listing(self):
        self.ftp.retrbinary = mock.Mock(side_effect=EOFError)

        self.assert_refused('EOFError')

    def test_truncated_listing(self):
        self.ftp.retrbinary = mock.Mock(return_value='226 Output truncated to 2000 matches')

        self.assert_refused('the listing is incomplete')

    def test_preview_is_a_link(self):
        self.ftp.folders['/site/staging']['pr-12'] = 'OS.unix=slink:/site'

        self.assert_refused('pr-12 is not listed as a folder')

    def test_link_inside_preview(self):
        self.ftp.folders[PREVIEW]['assets'] = 'OS.unix=slink:/site'

        self.assert_refused('neither a file nor a folder')

    def test_link_that_looks_like_a_folder(self):
        self.ftp.links[f'{PREVIEW}/assets'] = '/site/staging/pr-1'

        self.assert_refused('perhaps through a link')

    def test_too_many_entries(self):
        with mock.patch.object(cleanup_preview, 'MAX_ENTRIES', 3):
            self.assert_refused('too many entries')


class CheckTest(unittest.TestCase):
    def setUp(self):
        self.ftp = FakeFTP()

    def test_live_preview(self):
        output = run_script(self.ftp, '--check')

        self.assertIn('PWD and MLSD OK', output)
        self.assertEqual(self.ftp.deleted, [])

    def test_missing_page(self):
        del self.ftp.folders[PREVIEW]['index.html']

        with self.assertRaisesRegex(SystemExit, 'index.html is not visible'):
            run_script(self.ftp, '--check')

    def test_missing_sync_state(self):
        del self.ftp.folders[PREVIEW][SYNC_STATE]

        with self.assertRaisesRegex(SystemExit, f'{SYNC_STATE} is not visible'):
            run_script(self.ftp, '--check')

    def test_access_denied(self):
        self.ftp.errors[PREVIEW] = ftplib.error_perm('550 Permission denied')

        with self.assertRaisesRegex(SystemExit, 'FTP error 550'):
            run_script(self.ftp, '--check')


if __name__ == '__main__':
    unittest.main()
