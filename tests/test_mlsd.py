"""Why the script does not use ftplib.FTP.mlsd(): both readers get the same bytes from a data connection in memory."""
import ftplib
import io
import sys
import unittest
from unittest import mock

from workflow import PROJECT

sys.path.insert(0, str(PROJECT / "scripts"))
import cleanup_preview  # noqa: E402

GOOD = b"type=cdir; /x\r\ntype=file;size=1; index.html\r\nType=dir;modify=20260101000000; with space\r\n"


class Data(io.BytesIO):
    def recv(self, size):
        return self.read(size)

    def makefile(self, mode, encoding):
        return io.TextIOWrapper(self, encoding=encoding)        # what socket.makefile("r") returns


class Connection(ftplib.FTP):
    """The real mlsd() and retrbinary(). Only the exchange with the server is replaced."""

    def __init__(self, data, reply="226 done"):
        super().__init__()
        self.data, self.replies = Data(data), {"PWD": '257 "/x"', "MLSD": reply}

    def putcmd(self, command):
        self.command = command

    def getresp(self):
        return self.replies.get(self.command, "200 ok")

    def transfercmd(self, command, rest=None):
        self.command = command
        return self.data


def standard(data, reply="226 done"):
    return [(name, facts.get("type")) for name, facts in Connection(data, reply).mlsd()]


def ours(data, reply="226 done"):
    cleanup = cleanup_preview.Cleanup()
    cleanup.ftp = Connection(data, reply)
    return cleanup.listing("/x")


class Readers(unittest.TestCase):
    def differs(self, data, accepted, problem, reply="226 done"):
        with self.subTest(data=data[:60]):
            self.assertEqual(standard(data, reply), accepted)
            with self.assertRaisesRegex(cleanup_preview.Refused, problem):
                ours(data, reply)

    def test_same_result_for_a_good_listing(self):
        self.assertEqual(standard(GOOD), [("/x", "cdir"), ("index.html", "file"), ("with space", "dir")])
        self.assertEqual(ours(GOOD), {"index.html": "file", "with space": "dir"})

    def test_cut_off_last_line(self):
        self.differs(b"type=file; a\r\ntype=file; index.ht", [("a", "file"), ("index.ht", "file")], "cut off")

    def test_truncated_according_to_the_reply(self):
        for reply in ("226 Output truncated to 1 matches", "226 TRUNCATED"):
            self.differs(b"type=file; a\r\n", [("a", "file")], "incomplete", reply)

    def test_line_breaks_inside_a_name(self):
        for end in (b"\r", b"\n"):
            self.differs(b"type=file; a" + end + b"type=dir; b\r\n", [("a", "file"), ("b", "dir")], "not in MLSD format")

    def test_malformed_facts(self):
        self.differs(b"type=file? a\r\n", [("a", "file")], "not in MLSD format")
        self.differs(b"index.html\r\n", [("", None)], "not in MLSD format")

    def test_two_types_or_two_entries_of_one_name(self):
        self.differs(b"type=file;type=dir; a\r\n", [("a", "dir")], "exactly one type")
        self.differs(b"type=file; a\r\ntype=dir; a\r\n", [("a", "file"), ("a", "dir")], "listed twice")

    def test_names_that_are_not_children(self):
        self.differs(b"type=file; ../index.html\r\n", [("../index.html", "file")], "not a direct child")

    def test_name_that_is_not_utf_8(self):
        """Next to the preview such a name must not stop the cleanup. Inside the preview, plan() refuses it."""
        with self.assertRaises(UnicodeDecodeError):
            standard(b"type=file; latin-\xfc\r\n")
        self.assertEqual(ours(b"type=file; latin-\xfc\r\n"), {"latin-\udcfc": "file"})

    def test_size(self):
        """mlsd() reads and keeps everything before it yields the first entry, so its caller cannot stop it."""
        data, limit = b"type=file; a\r\n" * 300_000, cleanup_preview.MAX_LISTING
        connection = Connection(data)
        connection.data.close = lambda: None
        next(connection.mlsd())
        self.assertEqual(connection.data.tell(), len(data))
        self.assertGreater(len(data), 3 * limit)

        cleanup = cleanup_preview.Cleanup()
        cleanup.ftp = Connection(data)
        cleanup.ftp.data.close = lambda: None
        with self.assertRaisesRegex(cleanup_preview.Refused, "too long"):
            cleanup.listing("/x")
        self.assertLessEqual(cleanup.ftp.data.tell(), limit + 8192)

    def test_time(self):
        """A listing that trickles in never runs into the socket timeout. The script stops it at its own limit."""
        now = [0]

        class Slow(Data):
            def recv(self, size):
                now[0] += 20
                return b"type=file; a%d\r\n" % now[0]

        with mock.patch("time.monotonic", lambda: now[0]):
            cleanup = cleanup_preview.Cleanup()
            cleanup.ftp = Connection(b"")
            cleanup.ftp.data = Slow()
            with self.assertRaisesRegex(cleanup_preview.Refused, "out of time"):
                cleanup.listing("/x")
        self.assertEqual(now[0], cleanup_preview.MAX_SECONDS)


if __name__ == "__main__":
    unittest.main()
