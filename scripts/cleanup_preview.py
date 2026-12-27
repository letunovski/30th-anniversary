"""Check the FTP preview of a pull request or delete it."""
import ftplib
import os
import re
import sys

MAX_ENTRIES = 5000
STATE_FILE = '.ftp-deploy-sync-state.json'


class PreviewError(Exception):
    pass


def parse_listing(data):
    """Unlike ftplib.mlsd(), refuse a listing that was cut off."""
    lines = data.decode('utf-8', 'surrogateescape').split('\r\n')
    if lines.pop():
        raise PreviewError('the listing is cut off')
    entries = {}
    for line in lines:
        facts, _, name = line.partition(' ')
        kind = re.search(r'(?:^|;)type=([^;]+);', facts.lower())
        if kind and (kind[1] in ('cdir', 'pdir') or name in ('.', '..')):
            continue
        if not kind or not name or '/' in name:
            raise PreviewError('the listing has a malformed line')
        entries[name] = kind[1]
    return entries


def list_folder(ftp, path):
    print(f'listing {path!r}')
    ftp.cwd(path)
    if ftp.pwd() != path:
        raise PreviewError('the server opened another folder, perhaps through a link')
    data = bytearray()
    reply = ftp.retrbinary('MLSD', data.extend)
    if 'truncated' in reply.lower():
        raise PreviewError('the listing is incomplete')
    return parse_listing(data)


def find_preview(ftp, root, pr):
    path = root.rstrip('/')
    for name in ('staging', f'pr-{pr}'):
        if list_folder(ftp, path).get(name) != 'dir':
            raise PreviewError(f'{name} is not listed as a folder')
        path = f'{path}/{name}'
    return path


def check_preview(ftp, preview):
    entries = list_folder(ftp, preview)
    for name in ('index.html', STATE_FILE):
        if entries.get(name) != 'file':
            raise PreviewError(f'{name} is not visible')
    print('PWD and MLSD OK')


def delete_preview(ftp, preview):
    files, folders = [], [preview]
    for folder in folders:
        for name, kind in list_folder(ftp, folder).items():
            if kind == 'file':
                files.append(f'{folder}/{name}')
            elif kind == 'dir':
                folders.append(f'{folder}/{name}')
            else:
                raise PreviewError(f'{name!r} is neither a file nor a folder')
        if len(files) + len(folders) > MAX_ENTRIES:
            raise PreviewError('the preview has too many entries')

    # A reopened PR must not reuse stale sync state after a partial cleanup.
    files.sort(key=lambda path: path != f'{preview}/{STATE_FILE}')
    # The server may refuse to delete the folder we are in.
    ftp.cwd(os.path.dirname(preview))
    for path in files:
        print(f'deleting {path!r}')
        ftp.delete(path)
    for path in reversed(folders):
        print(f'deleting {path!r}')
        ftp.rmd(path)
    print('removed', preview)


def describe(error):
    if isinstance(error, PreviewError):
        return str(error)
    if isinstance(error, ftplib.Error):
        return f'FTP error {str(error)[:3]}'
    return type(error).__name__


def main():
    actions = {'--check': check_preview, '--delete': delete_preview}
    if len(sys.argv) != 2 or sys.argv[1] not in actions:
        sys.exit('expected --check or --delete')
    env = os.environ
    if not re.fullmatch(r'[1-9][0-9]*', env['PR']):
        sys.exit('PR is not a pull request number')

    try:
        with ftplib.FTP(env['FTP_SERVER'], env['FTP_USERNAME'], env['FTP_PASSWORD'], timeout=30) as ftp:
            preview = find_preview(ftp, env['SITE_ROOT'], env['PR'])
            actions[sys.argv[1]](ftp, preview)
    except (PreviewError, *ftplib.all_errors) as error:
        sys.stdout.flush()
        sys.exit(f'failed: {describe(error)}')


if __name__ == '__main__':
    main()
