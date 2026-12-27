"""Why the script does not use ftplib.mlsd(): it accepts broken listings."""
import ftplib
import socket
import sys
import unittest
from pathlib import Path
from unittest import mock

sys.path.insert(0, str(Path(__file__).parent.parent / 'scripts'))
from cleanup_preview import Refused, parse_listing


def read_with_ftplib(data):
    client, server = socket.socketpair()
    server.sendall(data)
    server.close()
    ftp = ftplib.FTP()
    ftp.sendcmd = ftp.voidresp = mock.Mock()
    ftp.transfercmd = mock.Mock(return_value=client)
    return [(name, facts.get('type')) for name, facts in ftp.mlsd()]


class ListingTest(unittest.TestCase):
    def test_normal_listing(self):
        data = b'type=cdir; .\r\ntype=dir; ..\r\nType=file;Size=1; index.html\r\ntype=dir; my folder\r\n'

        self.assertEqual(
            read_with_ftplib(data),
            [('.', 'cdir'), ('..', 'dir'), ('index.html', 'file'), ('my folder', 'dir')],
        )
        self.assertEqual(parse_listing(data), {'index.html': 'file', 'my folder': 'dir'})

    def test_cut_off_listing(self):
        data = b'type=file; index.ht'

        self.assertEqual(read_with_ftplib(data), [('index.ht', 'file')])
        with self.assertRaisesRegex(Refused, 'the listing is cut off'):
            parse_listing(data)

    def test_other_broken_listings(self):
        broken = [
            (b'index.html\r\n', 'not in MLSD format'),
            (b'type=file; a\ntype=file; b\r\n', 'not in MLSD format'),
            (b'size=1; index.html\r\n', 'exactly one type'),
            (b'type=file;type=dir; assets\r\n', 'exactly one type'),
            (b'type=file; ../index.html\r\n', 'not a direct child'),
            (b'type=file; a\r\ntype=dir; a\r\n', 'listed twice'),
        ]
        for data, reason in broken:
            with self.subTest(data):
                read_with_ftplib(data)
                with self.assertRaisesRegex(Refused, reason):
                    parse_listing(data)

    def test_name_not_in_utf8(self):
        data = b'type=file; caf\xe9.txt\r\n'

        with self.assertRaises(UnicodeDecodeError):
            read_with_ftplib(data)
        self.assertEqual(parse_listing(data), {'caf\udce9.txt': 'file'})


if __name__ == '__main__':
    unittest.main()
