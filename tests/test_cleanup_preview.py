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
    'SUBDIR': 'staging/pr-12/',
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
        self.connected = False
        self.deleted = []
        self.errors = {}  # path: exception to raise when the script touches it
        self.links = {}  # path: folder where the server really ends up

    def connect(self, host, port, timeout):
        self.connected = True

    def login(self, user, password):
        pass

    def quit(self):
        pass

    def close(self):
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

        self.assertEqual(output, 'removed /site/staging/pr-12\n')
        self.assertEqual(self.ftp.folders, {
            '/site': {'index.html': 'file', 'staging': 'dir'},
            '/site/staging': {'pr-1': 'dir', 'pr-120': 'dir'},
            '/site/staging/pr-1': {'index.html': 'file'},
            '/site/staging/pr-120': {'index.html': 'file'},
        })

    def test_removes_sync_state_first(self):
        run_script(self.ftp, '--delete')

        self.assertEqual(self.ftp.deleted[0], f'{PREVIEW}/{SYNC_STATE}')

    def test_ignores_error_on_quit(self):
        self.ftp.quit = mock.Mock(side_effect=EOFError)

        output = run_script(self.ftp, '--delete')

        self.assertEqual(output, 'removed /site/staging/pr-12\n')

    def test_stops_at_first_refused_deletion(self):
        self.ftp.errors[f'{PREVIEW}/index.html'] = ftplib.error_perm('550 Permission denied')

        with self.assertRaisesRegex(SystemExit, 'Partial cleanup: 1 of 5 files and folders deleted.$'):
            run_script(self.ftp, '--delete')

        self.assertEqual(self.ftp.deleted, [f'{PREVIEW}/{SYNC_STATE}'])

    def test_says_when_result_of_deletion_is_unknown(self):
        self.ftp.errors[f'{PREVIEW}/index.html'] = TimeoutError()

        with self.assertRaisesRegex(SystemExit, 'may have taken effect'):
            run_script(self.ftp, '--delete')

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

    def assert_refused(self, reason, **env):
        with self.assertRaisesRegex(SystemExit, f'{reason}.*Nothing was deleted'):
            run_script(self.ftp, '--delete', **env)
        self.assertEqual(self.ftp.deleted, [])

    def test_unknown_mode(self):
        with self.assertRaisesRegex(SystemExit, 'expected --check or --delete'):
            run_script(self.ftp, '--typo')

        self.assertFalse(self.ftp.connected)

    def test_wrong_settings(self):
        wrong = [
            ('PR', ''),
            ('PR', '13'),
            ('PR', '12/../pr-1'),
            ('SUBDIR', ''),
            ('SUBDIR', 'staging/pr-1/'),
            ('SITE_ROOT', '/'),
            ('SITE_ROOT', '/site/../'),
            ('FTP_SERVER', ''),
            ('FTP_USERNAME', 'user\r\nDELE /site/index.html'),
            ('FTP_PASSWORD', 'secret\r\nDELE /site/index.html'),
        ]
        for name, value in wrong:
            with self.subTest(name=name, value=value):
                self.assert_refused('checking the inputs', **{name: value})
                self.assertFalse(self.ftp.connected)

    def test_wrong_number_in_both_pr_and_subdir(self):
        self.assert_refused('PR is not a pull request number', PR='../pr-1', SUBDIR='staging/pr-../pr-1/')

    def test_preview_is_not_listed(self):
        del self.ftp.folders['/site/staging']['pr-12']

        self.assert_refused('may be missing, hidden or inaccessible')

    def test_access_denied(self):
        self.ftp.errors[f'{PREVIEW}/assets'] = ftplib.error_perm('550 Permission denied')

        self.assert_refused('FTP code 550')

    def test_server_without_mlsd(self):
        self.ftp.retrbinary = mock.Mock(side_effect=ftplib.error_perm('502 Not implemented'))

        self.assert_refused('FTP code 502')

    def test_connection_lost_during_listing(self):
        self.ftp.retrbinary = mock.Mock(side_effect=EOFError)

        self.assert_refused('EOFError')

    def test_truncated_listing(self):
        self.ftp.retrbinary = mock.Mock(return_value='226 Output truncated to 2000 matches')

        self.assert_refused('the listing is incomplete')

    def test_preview_is_a_link(self):
        self.ftp.folders['/site/staging']['pr-12'] = 'OS.unix=slink:/site'

        self.assert_refused('not a plain folder')

    def test_link_inside_preview(self):
        self.ftp.folders[PREVIEW]['assets'] = 'OS.unix=slink:/site'

        self.assert_refused('neither a plain file nor a plain folder')

    def test_link_that_looks_like_a_folder(self):
        self.ftp.links[f'{PREVIEW}/assets'] = '/site/staging/pr-1'

        self.assert_refused('perhaps a link')

    def test_unusual_file_names(self):
        for name in (' app.js', 'app.js ', '..\\app.js', 'app\u202e.js'):
            with self.subTest(name=name):
                self.ftp.folders[PREVIEW] = {name: 'file'}
                self.assert_refused('unusual characters')

    def test_limits(self):
        limits = [
            ('MAX_ENTRIES', 'too many entries'),
            ('MAX_DEPTH', 'nested too deeply'),
            ('MAX_LISTING', 'listing is too long'),
            ('MAX_SECONDS', 'out of time'),
        ]
        for limit, reason in limits:
            with self.subTest(limit), mock.patch.object(cleanup_preview, limit, 0):
                self.assert_refused(reason)


class CheckTest(unittest.TestCase):
    def setUp(self):
        self.ftp = FakeFTP()

    def test_live_preview(self):
        output = run_script(self.ftp, '--check')

        self.assertIn('PWD and MLSD OK', output)
        self.assertEqual(self.ftp.deleted, [])

    def test_missing_page(self):
        del self.ftp.folders[PREVIEW]['index.html']

        with self.assertRaisesRegex(SystemExit, 'the entry page is not visible'):
            run_script(self.ftp, '--check')

    def test_missing_sync_state(self):
        del self.ftp.folders[PREVIEW][SYNC_STATE]

        with self.assertRaisesRegex(SystemExit, 'the hidden sync state is not visible'):
            run_script(self.ftp, '--check')

    def test_access_denied(self):
        self.ftp.errors[PREVIEW] = ftplib.error_perm('550 Permission denied')

        with self.assertRaisesRegex(SystemExit, 'FTP check failed .*FTP code 550'):
            run_script(self.ftp, '--check')


class LogTest(unittest.TestCase):
    def setUp(self):
        self.ftp = FakeFTP()

    def test_hides_server_message(self):
        self.ftp.errors[PREVIEW] = ftplib.error_perm('550 Denied for user:secret')

        with self.assertRaises(SystemExit) as stopped:
            run_script(self.ftp, '--delete')

        self.assertNotIn('secret', str(stopped.exception))

    def test_file_name_cannot_become_github_command(self):
        self.ftp.folders[PREVIEW] = {'::error::hello': 'file'}
        self.ftp.errors[f'{PREVIEW}/::error::hello'] = ftplib.error_perm('550 Permission denied')

        with self.assertRaises(SystemExit) as stopped:
            run_script(self.ftp, '--delete')

        self.assertNotIn('::', str(stopped.exception))


if __name__ == '__main__':
    unittest.main()
