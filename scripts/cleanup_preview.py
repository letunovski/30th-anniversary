"""Check a live FTP preview or remove it after the PR closes: SITE_ROOT/staging/pr-<PR>/.

The whole preview is listed and checked before the first deletion. Any doubt ends the run with an error.
"""
import contextlib
import ftplib
import os
import re
import sys
import time

MAX_ENTRIES, MAX_DEPTH, MAX_LISTING, MAX_SECONDS = 5000, 20, 2**20, 240
STATE_FILE = '.ftp-deploy-sync-state.json'


class Refused(Exception):
    """Carries only text from this file, so it is safe to print."""


def ensure(ok, problem):
    if not ok:
        raise Refused(problem)


def describe(error):
    """Name an error without repeating what the server said."""
    if isinstance(error, Refused):
        return str(error)
    code = isinstance(error, ftplib.Error) and re.match(r'[1-5][0-9][0-9]', str(error))
    return type(error).__name__ + (f' (FTP code {code[0]})' if code else '')


def parse_listing(data):
    """Return {name: type} for the direct children. Stricter than FTP.mlsd(), see tests/test_mlsd.py."""
    *lines, rest = data.decode('utf-8', 'surrogateescape').split('\r\n')
    ensure(not rest, 'the listing is cut off')
    children = {}
    for line in lines:
        entry = re.fullmatch(r'((?:[^\s;=]+=[^\s;]*;)+) ([^\x00-\x1f\x7f]+)', line)
        ensure(entry, 'a line is not in MLSD format')
        name = entry[2]
        types = re.findall(r'(?:^|;)type=([^;]*)', entry[1].lower())
        ensure(len(types) == 1, 'an entry does not have exactly one type')
        if types[0] in ('cdir', 'pdir') or (types[0] == 'dir' and name in ('.', '..')):
            continue
        ensure('/' not in name and name not in ('.', '..'), 'an entry is not a direct child')
        ensure(name not in children, 'a name is listed twice')
        children[name] = types[0]
    return children


class Cleanup:
    def __init__(self):
        self.ftp = ftplib.FTP()
        self.deadline = time.monotonic() + MAX_SECONDS
        self.doing, self.planned, self.deleted = 'checking the inputs', 0, 0

    def check_time(self):
        ensure(time.monotonic() < self.deadline, 'out of time')

    def begin(self, action, path=''):
        self.doing = action + re.sub(r'[^\w./ -]', '?', path, flags=re.ASCII)
        self.check_time()

    def listing(self, folder):
        self.begin('listing ', folder)
        self.ftp.cwd(folder)
        ensure(self.ftp.pwd() == folder, 'the server reports another path here, perhaps a link')
        data = bytearray()

        def receive(chunk):
            data.extend(chunk)
            ensure(len(data) <= MAX_LISTING, 'the listing is too long')
            self.check_time()

        reply = self.ftp.retrbinary('MLSD', receive)
        ensure('truncated' not in reply.lower(), 'the listing is incomplete')
        return parse_listing(data)

    def find(self, parent, name):
        kind, path = self.listing(parent).get(name), f'{parent}/{name}'
        self.begin('looking for ', path)
        ensure(kind is not None, 'the server does not list it, so it may be missing, hidden or inaccessible')
        ensure(kind == 'dir', 'it is not a plain folder')
        return path

    def plan(self, target):
        files, folders, waiting = [], [], [target]
        while waiting:
            folder = waiting.pop()
            ensure(folder.count('/') - target.count('/') <= MAX_DEPTH, 'the preview is nested too deeply')
            folders.append(folder)
            for name, kind in self.listing(folder).items():
                ensure(kind in ('file', 'dir'), 'an entry is neither a plain file nor a plain folder')
                ensure(name.isprintable() and name == name.strip() and '\\' not in name,
                       'a name has unusual characters')
                (files if kind == 'file' else waiting).append(f'{folder}/{name}')
            ensure(len(files) + len(folders) + len(waiting) <= MAX_ENTRIES, 'the preview has too many entries')
        # A reopened PR must not reuse stale sync state after a partial cleanup.
        files.sort(key=lambda path: path != f'{target}/{STATE_FILE}')
        return [(self.ftp.delete, path) for path in files] + [(self.ftp.rmd, path) for path in reversed(folders)]

    def run(self, env, *, check_only):
        pr, subdir, root, server, user, password = (env.get(name, '') for name in (
            'PR', 'SUBDIR', 'SITE_ROOT', 'FTP_SERVER', 'FTP_USERNAME', 'FTP_PASSWORD'))
        ensure(re.fullmatch(r'[1-9][0-9]{0,9}', pr), 'PR is not a pull request number')
        ensure(subdir == f'staging/pr-{pr}/', 'SUBDIR does not belong to this pull request')
        ensure(re.fullmatch(r'(?:/[A-Za-z0-9_-][A-Za-z0-9._-]*)+/', root),
               'SITE_ROOT is not a plain absolute path ending in /')
        ensure(re.fullmatch(r'[A-Za-z0-9._:-]+', server), 'FTP_SERVER is not a host name')
        for name, value in ('FTP_USERNAME', user), ('FTP_PASSWORD', password):
            ensure(re.fullmatch(r'[^\x00-\x1f\x7f]+', value), f'{name} is missing or has control characters')

        self.begin('connecting')
        self.ftp.connect(server, 21, timeout=30)
        self.begin('logging in')
        self.ftp.login(user, password)

        staging = self.find(root.rstrip('/'), 'staging')
        target = self.find(staging, f'pr-{pr}')
        if check_only:
            entries = self.listing(target)
            self.begin('checking the preview listing')
            ensure(entries.get('index.html') == 'file', 'the entry page is not visible')
            ensure(entries.get(STATE_FILE) == 'file', 'the hidden sync state is not visible')
            return

        plan = self.plan(target)

        self.begin('leaving ', target)
        self.ftp.cwd(staging)
        ensure(self.ftp.pwd() == staging, 'unexpected working directory')

        self.planned = len(plan)
        for delete, path in plan:
            self.begin('deleting ', path)
            delete(path)
            self.deleted += 1
        return target

    def failure(self, error):
        if not self.planned:
            result = 'Nothing was deleted.'
        else:
            result = f'Partial cleanup: {self.deleted} of {self.planned} files and folders deleted.'
            if not isinstance(error, (Refused, ftplib.error_temp, ftplib.error_perm)):
                result += ' The last command had no clear answer and may have taken effect.'
        return f'cleanup failed while {self.doing}: {describe(error)}. {result}'


def main():
    if sys.argv[1:] not in (['--check'], ['--delete']):
        sys.exit('expected --check or --delete')
    check_only = sys.argv[1] == '--check'
    cleanup = Cleanup()
    try:
        target = cleanup.run(os.environ, check_only=check_only)
        if check_only:
            print('PWD and MLSD OK: preview page and hidden sync state visible.')
        else:
            print('removed', target)
        with contextlib.suppress(Exception):
            cleanup.ftp.quit()
    except Exception as error:
        if check_only:
            sys.exit(f'FTP check failed while {cleanup.doing}: {describe(error)}')
        sys.exit(cleanup.failure(error))
    finally:
        cleanup.ftp.close()


if __name__ == '__main__':
    main()
