"""Offline stand-in for `python3` in the cleanup step: the real ftplib talks to a server that exists only in memory.

Runs the script named on the command line. No socket is ever opened: socket.create_connection returns objects of
this file, and an audit hook ends the process (exit 97) on any other network call, program or file write.

State lives in $FAKE_FTP_DIR: tree.json (the server's files), mode.json (faults), calls.log (what the client sent).
In the tree a dict is a folder, a string a file, and a list with one path a link.
"""
import io
import json
import os
import runpy
import socket
import sys
import time

USER, PASSWORD, HOST = "site-user", "S3cret-pa55", "ftp.example.org"
NOISE = f"SERVER-NOISE ::error::x {USER} {PASSWORD}"      # part of every reply: must never reach the log of the job
here = os.environ["FAKE_FTP_DIR"]
with open(f"{here}/mode.json", encoding="utf-8") as f:
    MODE = json.load(f)
with open(f"{here}/tree.json", encoding="utf-8") as f:
    TREE = json.load(f)
own_writes = {f"{here}/tree.json", f"{here}/calls.log"}


def guard(event, args):
    network = event.startswith("socket.") and event != "socket.__new__"
    program = event in ("subprocess.Popen", "os.system", "os.exec", "os.posix_spawn", "os.fork", "os.remove", "os.rmdir")
    write = event == "open" and isinstance(args[1], str) and set(args[1]) & set("wax+") and args[0] not in own_writes
    if network or program or write:
        os.write(2, f"fake ftp: blocked {event}\n".encode())
        os._exit(97)


class Server:
    def __init__(self):
        self.cwd, self.out, self.data, self.user, self.count, self.gone = "/", b"", None, None, {}, False

    def log(self, line):
        with open(f"{here}/calls.log", "a", encoding="utf-8") as log:
            log.write(line + "\n")

    def say(self, text):
        self.out += (text + "\r\n").encode("utf-8", "surrogateescape")

    def real(self, path):
        """The path with all links resolved, and what is there (None: nothing)."""
        parts, node, done = [p for p in path.split("/") if p], TREE, []
        for hops in range(200):
            if not parts:
                return "/" + "/".join(done), node
            node = node.get(parts[0]) if isinstance(node, dict) else None
            done.append(parts.pop(0))
            if isinstance(node, list):
                parts, node, done = [p for p in node[0].split("/") if p] + parts, TREE, []
            if node is None:
                break
        return path, None

    def full(self, name):
        return name if name.startswith("/") else self.cwd.rstrip("/") + "/" + name

    def entries(self, folder):
        for name, node in folder.items():
            if name in MODE.get("hidden", ()):
                continue
            kind = "dir" if isinstance(node, dict) else "file"
            if isinstance(node, list):
                target = self.real(node[0])[1]
                kind = ("dir" if isinstance(target, dict) else "file") if MODE.get("links_look_plain") else f"OS.unix=slink:{node[0]}"
            yield f"type={kind};modify=20260101000000;UNIX.mode=0644; {name}"

    def handle(self, line):
        verb, _, arg = line.partition(" ")
        self.log("PASS ***" if verb == "PASS" else line)
        path = self.full(arg) if verb in ("CWD", "DELE", "RMD") else self.cwd if verb == "MLSD" else ""
        for rule in MODE.get("rules", ()):
            if rule["verb"] != verb or rule.get("path", path) != path:
                continue
            self.count[id(rule)] = seen = self.count.get(id(rule), 0) + 1
            if seen == rule.get("nth", seen):
                if rule.get("after"):               # the command takes effect, only its answer is lost or odd
                    self.command(verb, arg, path)
                    self.out = b""
                return self.fault(rule)
        self.command(verb, arg, path)

    def fault(self, rule):
        if "reply" in rule:
            self.say(rule["reply"] + " " + NOISE)
        elif "raw" in rule:                         # a listing with this text, exactly
            self.listing(rule["raw"].encode("utf-8", "surrogateescape"), rule.get("end", "226 done"), rule.get("stall"))
        elif rule["do"] == "close":
            self.gone = True
        elif rule["do"] == "silence":
            pass                                    # the client waits and runs into its timeout

    def listing(self, data, end="226 done", stall=False):
        self.data.put(data, stall)
        self.say("150 here it comes " + NOISE)
        if end:
            self.say(end + " " + NOISE)

    def command(self, verb, arg, path):
        node = self.real(path)[1]
        name = path.rsplit("/", 1)[-1]
        parent = self.real(path.rsplit("/", 1)[0])[1] if path else None
        if verb == "USER":
            self.user = arg
            self.say("331 password " + NOISE)
        elif verb == "PASS":
            self.say("230 in " + NOISE if (self.user, arg) == (USER, PASSWORD) else "530 no " + NOISE)
        elif verb == "TYPE":
            self.say("200 type " + NOISE)
        elif verb == "PWD":
            self.say('257 "{}" {}'.format(self.cwd.replace('"', '""'), NOISE))
        elif verb == "PASV":
            self.data = Socket()
            self.say("227 ok (127,0,0,1,4,1)")
        elif verb == "CWD":
            if isinstance(node, dict):
                self.cwd = path if MODE.get("pwd_hides_links") else self.real(path)[0]
                self.say("250 there " + NOISE)
            else:
                self.say("550 no " + NOISE)
        elif verb == "MLSD":
            self.listing("".join(e + "\r\n" for e in [*MODE.get("extra", ()), *self.entries(node)]).encode("utf-8", "surrogateescape"))
        elif verb == "DELE" and isinstance(parent, dict) and isinstance(parent.get(name), (str, list)):
            self.remove(parent, name)
        elif verb == "RMD" and MODE.get("busy_cwd") and (path == self.cwd or self.cwd.startswith(path + "/")):
            self.say("550 directory in use")
        elif verb == "RMD" and isinstance(parent, dict) and parent.get(name) == {}:
            self.remove(parent, name)
        elif verb in ("DELE", "RMD"):
            self.say("550 no " + NOISE)
        elif verb == "QUIT":
            self.say("221 bye " + NOISE)
        else:
            self.say("502 what " + NOISE)

    def remove(self, parent, name):
        del parent[name]
        with open(f"{here}/tree.json", "w", encoding="utf-8") as f:
            json.dump(TREE, f)
        self.say("250 gone " + NOISE)


class Socket:
    """The few methods that ftplib uses. Without a server it is a data connection."""
    family = socket.AF_INET

    def __init__(self, server=None):
        self.server, self.data, self.stall = server, b"", False

    def put(self, data, stall):
        self.data, self.stall = data, stall

    def sendall(self, data):
        for line in data.decode("utf-8", "surrogateescape").split("\r\n")[:-1]:
            self.server.handle(line)

    def makefile(self, mode, encoding):
        return io.TextIOWrapper(io.BufferedReader(Replies(self.server)), encoding=encoding)

    def recv(self, size):
        chunk, self.data = self.data[:size], self.data[size:]
        if not chunk and self.stall:
            raise TimeoutError("timed out " + NOISE)
        return chunk

    def getpeername(self):
        return ("127.0.0.1", 21)

    def close(self):
        if self.server:
            self.server.log("(closed)")

    def __enter__(self):
        return self

    def __exit__(self, *error):
        self.close()


class Replies(io.RawIOBase):
    def __init__(self, server):
        self.server = server

    def readable(self):
        return True

    def readinto(self, buffer):
        if not self.server.out and not self.server.gone:
            raise TimeoutError("timed out " + NOISE)
        n = min(len(buffer), len(self.server.out))
        buffer[:n], self.server.out = self.server.out[:n], self.server.out[n:]
        return n


def connect(address, timeout=None, source_address=None):
    if address == (HOST, 21):
        if not timeout or timeout > 60:
            sys.exit("fake ftp: the connection has no sensible timeout")
        server.log("(connect)")
        if MODE.get("connect") == "refused":
            raise ConnectionRefusedError(111, "refused " + NOISE)
        if MODE.get("connect") == "unknown host":
            raise socket.gaierror(-2, "unknown " + NOISE)
        if MODE.get("connect") == "timeout":
            raise TimeoutError("timed out " + NOISE)
        server.say("220 hello " + NOISE)
        return Socket(server)
    if address == ("127.0.0.1", 1025) and server.data:
        return server.data
    os.write(2, b"fake ftp: blocked connection\n")
    os._exit(97)


def clock(real=time.monotonic, start=time.monotonic()):
    """Every command to the server takes `seconds_per_command`, without anyone waiting."""
    return real() + server.seconds()


if len(sys.argv) not in (3, 4) or sys.argv[1] != "-I":
    sys.exit("fake ftp: expected `python3 -I <script> [mode]`")
server = Server()
commands = [0]
handle = server.handle
server.handle = lambda line: (commands.__setitem__(0, commands[0] + 1), handle(line))
server.seconds = lambda: commands[0] * MODE.get("seconds_per_command", 0)
time.monotonic, socket.create_connection = clock, connect
import contextlib, ftplib, re  # noqa: E401,E402,F401  loaded before files are guarded
del sys.argv[:2]
sys.addaudithook(guard)
runpy.run_path(sys.argv[0], run_name="__main__")
