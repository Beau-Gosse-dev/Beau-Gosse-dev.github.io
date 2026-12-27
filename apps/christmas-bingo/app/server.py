#!/usr/bin/env python3
"""Christmas Bingo for a trusted home LAN. Uses Python 3."""
import argparse
import ipaddress
import json
import os
import re
import signal
import socket
import time
from collections import Counter
import subprocess
import sys
import threading
import traceback
import webbrowser
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

APP = Path(__file__).resolve().parent
sys.path.insert(0, str(APP / "vendor"))
from game import Game, Problem, required


def lan_addresses():
    """Prefer the primary Mac LAN interface. Skip tunnel and virtual interfaces."""
    def run(*args):
        return subprocess.run(args, capture_output=True, text=True).stdout
    listing = run("/sbin/ifconfig")
    gateway = run("/sbin/route", "-n", "get", "default")
    m = re.search(r'interface: (en\d+)', gateway)
    first = m[1] if m else ""
    interfaces = re.findall(r'^(en\d+):[^\n]*\n((?:[ \t].*\n)+)', listing, re.M)
    found = {}
    for name, detail in sorted(interfaces, key=lambda pair: pair[0] != first):
        for addr, mask in re.findall(r'\binet (\d+(?:\.\d+){3}) netmask (0x[0-9a-fA-F]+)', detail):
            ip = ipaddress.ip_address(addr)
            if any(ip in ipaddress.ip_network(net) for net in ("10.0.0.0/8","192.168.0.0/16","172.16.0.0/12")):
                found[addr] = ipaddress.ip_network(addr + "/" + str(bin(int(mask,16)).count("1")), strict=False)
    # Include only private IPv6 addresses on the home interfaces, never public IPv6.
    for name, detail in interfaces:
        for addr, bits in re.findall(r'\binet6 ([0-9a-f:]+) prefixlen (\d+)\b',detail):
            ip = ipaddress.ip_address(addr)
            if ip in ipaddress.ip_network("fc00::/7") and int(bits) >= 48:
                found[str(ip)] = ipaddress.ip_network((ip,int(bits)),strict=False)
    return found


def hostname():
    name = subprocess.run(["/usr/sbin/scutil","--get","LocalHostName"],
                          capture_output=True,text=True).stdout.strip().lower()
    return name + ".local" if re.fullmatch("[a-z0-9-]{1,63}",name) else ""


def authority(ip,port):
    return f"[{ip}]:{port}" if ":" in ip else f"{ip}:{port}"


class Connections:
    """Only counters since launch, never retain IPs, URLs, tokens, or game contents."""
    def __init__(self, local_ips):
        self.local_ips = set(local_ips)
        self.lock = threading.Lock()
        self.counts = Counter()

    def add(self, client, event):
        if client[0] not in self.local_ips:
            with self.lock:
                self.counts[event] += 1
                self.counts["last"] = int(time.time())

    def summary(self):
        with self.lock:
            return dict(self.counts)


class Server(ThreadingHTTPServer):
    request_queue_size = 96
    daemon_threads = True

    def verify_request(self, request, client):
        allowed = ipaddress.ip_address(client[0]) in self.network
        self.events.add(client, "connected" if allowed else "outside_lan")
        return allowed

    def get_request(self):
        request, addr = super().get_request()
        request.settimeout(32)
        return request, addr


class Server6(Server):
    address_family = socket.AF_INET6


class Handler(BaseHTTPRequestHandler):
    server_version = "Bingo"
    sys_version = ""

    def handle(self):
        try:
            if not self.server.local and self.request.recv(1, socket.MSG_PEEK) == b"\x16":
                self.server.events.add(self.client_address, "https_attempt")
                return
            super().handle()
        except (ConnectionError, TimeoutError):
            self.server.events.add(self.client_address, "disconnected")

    def log_message(self, *args):
        pass

    def reply(self, status, content, mime="application/json", cookie=None):
        if not isinstance(content, bytes):
            content = json.dumps(content, ensure_ascii=True).encode()
        self.send_response(status)
        self.send_header("Content-Type", mime)
        self.send_header("Cache-Control", "private, no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Content-Security-Policy", "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
        if cookie:
            name, value = cookie
            self.send_header("Set-Cookie", f"bingo_{name}_{self.server.server_port}={value}; HttpOnly; SameSite=Lax; Max-Age=31536000; Path=/")
        self.send_header("Content-Length", str(len(content)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(content)
        if status >= 400:
            self.server.events.add(self.client_address, "status_" + str(status))

    def process(self, post):
        try:
            host = self.headers.get("Host", "").lower()
            port = self.server.server_port
            required(host in self.server.allowed, "Open the link shown by the host.", 403)
            path = self.path.split("?")[0]
            if not post:
                if path == "/api/connections" and self.server.local:
                    return self.reply(200,self.server.events.summary())
                if path in ("/", "/host", "/host/"):
                    self.server.events.add(self.client_address, "page")
                    return self.reply(200, (APP/"public"/"index.html").read_bytes(), "text/html; charset=utf-8")
                if path == "/join-qr.png":
                    required(self.server.game.invite_qr, "No network available.", 404)
                    return self.reply(200, self.server.game.invite_qr, "image/png")
                files = {"app.js":"text/javascript; charset=utf-8","style.css":"text/css; charset=utf-8",
                         "fraunces.woff2":"font/woff2","dm-sans.woff2":"font/woff2",
                         "holly.svg":"image/svg+xml","winter.svg":"image/svg+xml","snow.svg":"image/svg+xml"}
                filename = path[1:]
                required(filename in files, "Not found.", 404)
                return self.reply(200, (APP/"public"/filename).read_bytes(), files[filename])

            required(self.headers.get("Origin") in ("http://" + host, None)
                     and self.headers.get("X-Bingo") == "1"
                     and self.headers.get_content_type() == "application/json", "Open the game directly.", 403)
            required(path.startswith("/api/"), "Not found.", 404)
            length = int(self.headers.get("Content-Length", 0))
            required(0 < length <= 450000, "Invalid request size.", 413)
            data = json.loads(self.rfile.read(length))
            cookies = SimpleCookie(self.headers.get("Cookie", ""))
            keys = {k: cookies[f"bingo_{k}_{port}"].value for k in ("player", "host")
                    if f"bingo_{k}_{port}" in cookies}
            payload, cookie = self.server.game.request(path[5:], data, self.server.local, keys)
            if path == "/api/state" and not data.get("since"):
                self.server.events.add(self.client_address,"loaded")
            self.reply(200, payload, cookie=cookie)
        except Problem as e:
            self.reply(e.status, {"error": str(e)})
        except (ValueError, UnicodeError, RecursionError):
            self.reply(400, {"error": "Couldn’t read that request."})
        except (BrokenPipeError, ConnectionError, TimeoutError):
            pass
        except Exception:
            traceback.print_exc()
            self.reply(500, {"error": "Couldn’t save the change. Check the host computer."})

    def do_HEAD(self):
        self.process(False)

    def do_GET(self):
        self.process(False)

    def do_POST(self):
        self.process(True)


def data_home():
    if sys.platform == "darwin":
        return Path.home()/"Library"/"Application Support"/"Christmas Bingo"
    if os.name == "nt":
        return Path(os.environ.get("LOCALAPPDATA", Path.home()/"AppData"/"Local"))/"Christmas Bingo"
    return Path(os.environ.get("XDG_DATA_HOME", Path.home()/".local"/"share"))/"christmas-bingo"


def private_interface(value):
    try:
        iface = ipaddress.IPv4Interface(value)
    except ValueError as exc:
        raise argparse.ArgumentTypeError("Use your host IPv4 address and subnet prefix.") from exc
    ranges = ("10.0.0.0/8", "172.16.0.0/12", "192.168.0.0/16")
    if "/" not in value or iface.network.prefixlen > 30 or not any(
        iface.network.subnet_of(ipaddress.ip_network(r)) for r in ranges
    ) or iface.ip in (iface.network.network_address, iface.network.broadcast_address):
        raise argparse.ArgumentTypeError("Use a private host address and its LAN prefix, e.g. 192.168.1.20/24.")
    return iface


def lock_game(handle):
    if os.name == "nt":
        import msvcrt
        handle.seek(0)
        try:
            msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError as exc:
            raise BlockingIOError from exc
    else:
        import fcntl
        fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)


def open_browser(url):
    if sys.platform == "darwin":
        subprocess.Popen(["/usr/bin/open", url])
    else:
        webbrowser.open(url)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--data", type=Path, default=data_home())
    parser.add_argument("--lan", type=private_interface,
                        help="host IPv4 and local prefix, e.g. 192.168.1.20/24 (auto-detected on macOS)")
    parser.add_argument("--port", type=int, default=8787)
    parser.add_argument("--test", action="store_true", help="loopback-only simulation of guest and host devices")
    parser.add_argument("--open", action="store_true")
    args = parser.parse_args()
    if not 1024 <= args.port <= (65534 if args.test else 65535):
        parser.error("Choose an available port from 1024 to 65535.")
    if sys.platform != "darwin" and not args.test and not args.lan:
        parser.error("Use --lan with this computer's private IPv4 address and subnet prefix.")
    os.umask(0o077)
    folder = args.data
    folder.mkdir(mode=0o700, parents=True, exist_ok=True)
    addr = "127.0.0.1"
    url = f"http://{addr}:{args.port}/host"
    lock = (folder/"server.lock").open("a+")
    try:
        lock_game(lock)
    except BlockingIOError:
        print("Christmas Bingo is already running. Opening the host page.")
        if args.open:
            open_browser(url)
        return
    if args.test:
        network = {}
    elif args.lan:
        network = {str(args.lan.ip): args.lan.network}
    else:
        network = lan_addresses()
    local = ipaddress.ip_network("127.0.0.0/8")
    servers = []
    events = Connections([addr,*network])
    mdns = hostname() if sys.platform == "darwin" and not args.test and not args.lan else ""
    for ip, subnet in [(addr, local), *network.items()]:
        try:
            server = (Server6 if ":" in ip else Server)((ip, args.port), Handler)
        except OSError:
            if ip == addr or args.lan:
                raise
            print("Unable to serve on", ip)
            continue
        server.local = ip == addr
        server.network = subnet
        server.allowed = {authority(ip,args.port)}
        if not server.local and mdns:
            server.allowed.add(authority(mdns,args.port))
        if server.local and not args.test:
            server.allowed.add(f"localhost:{args.port}")
        servers.append(server)
    if args.test:
        # Second local port with all of the LAN guest restrictions.
        guest = Server((addr, args.port + 1), Handler)
        guest.local, guest.network, guest.allowed = False, local, {f"{addr}:{args.port+1}"}
        servers.append(guest)
    base = "http://" + authority(*servers[1].server_address[:2]) + "/" if len(servers) > 1 else ""
    game = Game(folder/"game.json", base)
    print("\n  CHRISTMAS BINGO\n\n  Host on this computer", url, flush=True)
    if base:
        print("  Invite players     ", base)
        if mdns:
            print("  Alternative link   ", "http://" + authority(mdns,args.port) + "/")
    else:
        print("  No home network detected. Reconnect, then restart the game.")
    print("\n  Leave this window open while you play. Control-C stops the game.\n  Your cards and list are saved automatically.\n", flush=True)
    for server in servers:
        server.game = game
        server.events = events
        threading.Thread(target=server.serve_forever, daemon=True).start()
    if args.open:
        open_browser(url)
    quit_signal = threading.Event()
    for sig in (signal.SIGINT, signal.SIGTERM, getattr(signal, "SIGHUP", None)):
        if sig is not None:
            signal.signal(sig, lambda *_: quit_signal.set())
    quit_signal.wait()
    for server in servers:
        server.shutdown()
        server.server_close()


if __name__ == "__main__":
    main()
