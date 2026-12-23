import hmac
import json
import os
import pathlib
import threading
import time
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

MODEL = 'gemma4:e2b'
MAX_BODY = 32768
MAX_TEXT = 8192
MAX_MESSAGES = 48
MAX_OUTPUT = 384
HOST = '127.0.0.1'
PORT = 11439
UPSTREAM = 'http://127.0.0.1:11437/api/chat'
lock = threading.Lock()
last_start = -100.0


def project(body):
    messages = body.get('messages') if isinstance(body, dict) else None
    if not isinstance(messages, list) or not (1 <= len(messages) <= MAX_MESSAGES):
        raise ValueError('invalid chat messages')
    if not all(isinstance(m, dict) and m.get('role') in ('user', 'assistant') and isinstance(m.get('content'), str) for m in messages):
        raise ValueError('only text chat messages are accepted')
    if messages[-1]['role'] != 'user' or not messages[-1]['content'].strip():
        raise ValueError('a final user message is required')
    if sum(len(m['content'].encode('utf-8')) for m in messages) > MAX_TEXT:
        raise ValueError('chat is too long, start a new conversation')
    stream = body.get('stream', True)
    if not isinstance(stream, bool):
        raise ValueError('invalid stream setting')
    return {'model': MODEL, 'messages': [{'role': m['role'], 'content': m['content']} for m in messages], 'stream': stream, 'think': False, 'options': {'num_predict': MAX_OUTPUT}}


class Chat(BaseHTTPRequestHandler):
    def log_message(self, *_):
        pass

    def setup(self):
        super().setup()
        self.connection.settimeout(30)

    def error_json(self, status, reason):
        self.close_connection = True
        data = json.dumps({'error': reason}).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json')
        self.send_header('Cache-Control', 'no-store')
        self.send_header('Content-Length', str(len(data)))
        if status == 429:
            self.send_header('Retry-After', '10')
        self.end_headers()
        self.wfile.write(data)

    def no_route(self):
        self.error_json(404, 'not found')

    do_GET = do_HEAD = do_PUT = do_DELETE = do_PATCH = do_OPTIONS = no_route

    def do_POST(self):
        global last_start
        if self.path != '/api/chat':
            return self.no_route()
        auth = self.headers.get_all('Authorization') or []
        if len(auth) != 1 or not hmac.compare_digest(auth[0].encode('utf-8'), self.server.bearer):
            return self.error_json(401, 'unauthorized')
        lengths = self.headers.get_all('Content-Length') or []
        if self.headers.get('Transfer-Encoding') or len(lengths) != 1 or not lengths[0].isascii() or not lengths[0].isdigit() or len(lengths[0]) > 5:
            return self.error_json(400, 'invalid request length')
        length = int(lengths[0])
        if not 0 < length <= MAX_BODY:
            return self.error_json(413, 'request too large')
        try:
            payload = project(json.loads(self.rfile.read(length)))
        except (ValueError, UnicodeError, RecursionError, TimeoutError):
            return self.error_json(400, 'invalid or oversized text chat')
        if not lock.acquire(blocking=False):
            return self.error_json(429, 'chat busy')
        started = False
        try:
            now = time.monotonic()
            if now - last_start < 10:
                return self.error_json(429, 'chat busy')
            last_start = now
            req = urllib.request.Request(UPSTREAM, data=json.dumps(payload).encode(), headers={'Content-Type': 'application/json'})
            with urllib.request.urlopen(req, timeout=26) as response:
                self.close_connection = True
                self.send_response(200)
                self.send_header('Content-Type', 'application/x-ndjson' if payload['stream'] else 'application/json')
                self.send_header('Cache-Control', 'no-store')
                self.end_headers()
                started = True
                for line in response:
                    self.wfile.write(line)
                    self.wfile.flush()
        except (OSError, urllib.error.URLError):
            if not started:
                try:
                    self.error_json(502, 'chat unavailable')
                except OSError:
                    pass
        finally:
            lock.release()


def main():
    token = (pathlib.Path(os.environ['CREDENTIALS_DIRECTORY']) / 'seo-ai-token').read_bytes().strip()
    if len(token) != 64:
        raise ValueError('missing or invalid gateway credential')
    with ThreadingHTTPServer((HOST, PORT), Chat) as server:
        server.bearer = b'Bearer ' + token
        server.serve_forever()


if __name__ == '__main__':
    main()
