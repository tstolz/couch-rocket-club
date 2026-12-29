"""Offline HTTP and WebSocket host for the fireworks simulator."""
import argparse
import base64
import hashlib
import ipaddress
import json
import mimetypes
import os
import socket
import struct
import threading
import time
import uuid
import webbrowser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit

PUBLIC = Path(__file__).with_name("public")
PRESETS = {p["id"] for p in json.loads((PUBLIC / "presets.json").read_text(encoding="utf-8-sig"))}
GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11"
MAX_FRAME = 4096


def now_ms():
    return time.time_ns() // 1_000_000


def ipv4_addresses():
    names = {socket.gethostname(), socket.getfqdn()}
    addresses = set()
    for name in names:
        try:
            addresses.update(info[4][0] for info in socket.getaddrinfo(name, None, socket.AF_INET))
        except OSError:
            pass
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
        try:
            probe.connect(("192.0.2.1", 80))
            preferred = probe.getsockname()[0]
        except OSError:
            preferred = None
    if preferred:
        addresses.add(preferred)
    return sorted(
        (address for address in addresses if not ipaddress.ip_address(address).is_loopback),
        key=lambda address: (address != preferred, address),
    )


class Hub:
    def __init__(self):
        self.lock = threading.RLock()
        self.peers = set()
        self.addresses = []

    def presence(self):
        with self.lock:
            peers = tuple(self.peers)
            event = {"type": "PRESENCE", "tv": sum(p.role == "tv" for p in peers),
                     "pad": sum(p.role == "pad" for p in peers)}
            for peer in peers:
                peer.send_json(event)

    def launch(self, source, message):
        preset = message.get("presetId")
        request_id = message.get("requestId")
        if (not isinstance(preset, str) or preset not in PRESETS or
                not isinstance(request_id, str) or len(request_id) > 80):
            return
        if time.monotonic() - source.last_launch < 0.3:
            return
        with self.lock:
            if source.role == "pad" and not any(p.role == "tv" for p in self.peers):
                source.send_json({"type": "NO_TV", "requestId": request_id})
                return
            source.last_launch = time.monotonic()
            event = {"type": "LAUNCH_ROCKET", "id": uuid.uuid4().hex,
                     "requestId": request_id, "presetId": preset,
                     "launchedAtServerMs": now_ms() + 140,
                     "fuseQuality": "rush" if message.get("fuseQuality") == "rush" else "clean"}
            for peer in tuple(self.peers):
                if peer.role == "tv" or peer is source:
                    peer.send_json(event)


class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    @property
    def hub(self):
        return self.server.hub

    def log_message(self, *_):
        pass

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/ws":
            self.websocket()
            return
        if path == "/connection.json":
            payload = json.dumps({"padUrls": [
                f"http://{address}:{self.server.server_port}/pad" for address in self.hub.addresses
            ]}).encode()
            self.respond(payload, "application/json")
            return
        routes = {"/": "index.html", "/pad": "pad.html", "/pad/": "pad.html",
                  "/tv": "tv.html", "/tv/": "tv.html"}
        filename = routes.get(path, path.lstrip("/"))
        file = PUBLIC / filename
        if (not filename or "/" in filename or "\\" in filename or
                file.suffix not in {".js", ".css", ".json", ".html", ".wav"} or not file.is_file()):
            self.send_error(404)
            return
        if file.suffix == ".wav":
            self.respond(file.read_bytes(), "audio/wav")
        else:
            content_type = "text/javascript" if file.suffix == ".js" else mimetypes.guess_type(file)[0]
            self.respond(file.read_bytes(), content_type + "; charset=utf-8")

    def respond(self, payload, content_type):
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(payload)))
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(payload)

    def websocket(self):
        self.close_connection = True
        key = self.headers.get("Sec-WebSocket-Key", "")
        origin = self.headers.get("Origin")
        if (self.headers.get("Upgrade", "").lower() != "websocket" or
                self.headers.get("Sec-WebSocket-Version") != "13" or
                not key or len(key) > 36 or
                (origin and (urlsplit(origin).scheme != "http" or
                             urlsplit(origin).netloc != self.headers.get("Host")))):
            self.send_error(400)
            return
        accept = base64.b64encode(hashlib.sha1((key + GUID).encode()).digest()).decode()
        self.send_response(101)
        self.send_header("Upgrade", "websocket")
        self.send_header("Connection", "Upgrade")
        self.send_header("Sec-WebSocket-Accept", accept)
        self.end_headers()
        self.role = None
        self.last_launch = -100
        self.write_lock = threading.Lock()
        self.connection.setsockopt(socket.IPPROTO_TCP, socket.TCP_NODELAY, 1)
        self.connection.settimeout(30)
        try:
            while self.read_frame():
                pass
        except (OSError, EOFError):
            pass
        finally:
            with self.hub.lock:
                if self in self.hub.peers:
                    self.hub.peers.remove(self)
                    self.hub.presence()

    def send_frame(self, opcode, data):
        length = len(data)
        header = bytes((0x80 | opcode, length)) if length < 126 else bytes(
            (0x80 | opcode, 126)) + struct.pack("!H", length)
        try:
            with self.write_lock:
                self.connection.sendall(header + data)
        except OSError:
            pass

    def send_json(self, event):
        self.send_frame(1, json.dumps(event, separators=(",", ":")).encode())

    def read_exact(self, length):
        data = self.rfile.read(length)
        if len(data) != length:
            raise EOFError
        return data

    def read_frame(self):
        first, second = self.read_exact(2)
        opcode, length = first & 15, second & 127
        if first & 0xF0 != 0x80 or not second & 0x80 or opcode not in (1, 8, 9, 10):
            return False
        if length == 126:
            length = struct.unpack("!H", self.read_exact(2))[0]
        elif length == 127:
            return False
        if length > MAX_FRAME or (opcode >= 8 and length > 125):
            return False
        mask = self.read_exact(4)
        data = bytes(value ^ mask[i % 4] for i, value in enumerate(self.read_exact(length)))
        if opcode == 8:
            self.send_frame(8, data)
            return False
        if opcode == 9:
            self.send_frame(10, data)
        if opcode == 1:
            try:
                event = json.loads(data)
            except (ValueError, RecursionError):
                return True
            if isinstance(event, dict):
                self.on_event(event)
        return True

    def on_event(self, event):
        kind = event.get("type")
        if kind == "SYNC_TIME" and type(event.get("t0")) in (float, int):
            self.send_json({"type": "SYNC_TIME_ACK", "t0": event["t0"], "serverNow": now_ms()})
        elif kind == "HELLO" and not self.role and event.get("role") in ("tv", "pad"):
            with self.hub.lock:
                self.role = event["role"]
                self.hub.peers.add(self)
                self.hub.presence()
        elif kind == "LAUNCH_ROCKET" and self.role:
            self.hub.launch(self, event)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--port", type=int, default=int(os.environ.get("FIREWORKS_PORT", "8765")))
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--open", action="store_true", help="open the TV view in the default browser")
    args = parser.parse_args()
    with ThreadingHTTPServer((args.host, args.port), Handler) as server:
        server.hub = Hub()
        server.hub.addresses = ipv4_addresses() if args.host == "0.0.0.0" else [args.host]
        port = server.server_port
        print(f"Couch Rocket Club  |  TV: http://localhost:{port}/tv", flush=True)
        for address in server.hub.addresses:
            print(f"                   |  Tablet: http://{address}:{port}/pad", flush=True)
        if args.open:
            webbrowser.open(f"http://localhost:{port}/tv")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()

