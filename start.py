#!/usr/bin/env python3
"""一键启动「浪漫一点的事情」：本地服务 + 自动打开呈现网页。"""

import json
import os
import subprocess
import threading
import webbrowser
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qs

from notify import local_store

ROOT = os.path.dirname(os.path.abspath(__file__))
PORT = int(os.environ.get("ROMANCE_PORT", "8765"))


class QuietHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT, **kwargs)

    def log_message(self, fmt, *args):
        pass

    def end_headers(self):
        # 本地单机部署：禁止启发式缓存，改完前端后普通刷新即可生效
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_POST(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/params":
            self._apply_params()
            return
        if parsed.path == "/api/subscriptions":
            self._subscribe()
            return
        if parsed.path == "/api/subscriptions/unsubscribe":
            self._unsubscribe()
            return
        if parsed.path != "/api/regenerate":
            self.send_error(404)
            return
        date = parse_qs(parsed.query).get("date", [""])[0]
        cmd = ["node", os.path.join(ROOT, "content", "regenerate.mjs")]
        if date:
            cmd.append(f"--date={date}")
        try:
            result = subprocess.run(
                cmd, cwd=ROOT, capture_output=True, text=True, timeout=60
            )
            if result.returncode != 0:
                self._json(500, {"ok": False, "error": result.stderr.strip()})
                return
            self._json(200, json.loads(result.stdout))
        except Exception as exc:
            self._json(500, {"ok": False, "error": str(exc)})

    def _body(self):
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length).decode("utf-8") if length else "{}"
        try:
            return json.loads(raw) if raw.strip() else {}
        except json.JSONDecodeError:
            return None

    def _subscribe(self):
        payload = self._body()
        if payload is None:
            self._json(400, {"ok": False, "error": "请求不是合法 JSON"})
            return
        result, error = local_store.subscribe(payload)
        if error:
            self._json(400, {"ok": False, "error": error})
            return
        self._json(200, {"ok": True, **result})

    def _unsubscribe(self):
        payload = self._body()
        token = payload.get("token") if isinstance(payload, dict) else None
        if not local_store.unsubscribe(token):
            self._json(404, {"ok": False, "error": "找不到这个订阅凭证"})
            return
        self._json(200, {"ok": True})

    def _apply_params(self):
        length = int(self.headers.get("Content-Length", "0"))
        body = self.rfile.read(length).decode("utf-8") if length else "{}"
        try:
            payload = json.loads(body) if body.strip() else {}
        except json.JSONDecodeError as exc:
            self._json(400, {"ok": False, "error": f"参数不是合法 JSON：{exc}"})
            return
        if payload.get("reset"):
            cmd = ["node", os.path.join(ROOT, "content", "apply-params.mjs"), "--reset"]
        else:
            cmd = [
                "node", os.path.join(ROOT, "content", "apply-params.mjs"),
                "--params=" + json.dumps(payload, ensure_ascii=False)
            ]
        try:
            result = subprocess.run(
                cmd, cwd=ROOT, capture_output=True, text=True, timeout=120
            )
            if result.returncode != 0:
                self._json(500, {"ok": False, "error": result.stderr.strip()})
                return
            self._json(200, json.loads(result.stdout))
        except Exception as exc:
            self._json(500, {"ok": False, "error": str(exc)})

    def do_GET(self):
        parsed = urlparse(self.path)
        if parsed.path == "/api/subscriptions/stats":
            self._json(200, {"ok": True, "stats": local_store.stats()})
            return
        if parsed.path == "/api/subscriptions/me":
            token = parse_qs(parsed.query).get("token", [""])[0]
            sub = local_store.lookup(token)
            if not sub or sub.get("status") != "active":
                self._json(404, {"ok": False, "error": "找不到这个订阅凭证"})
                return
            self._json(200, {"ok": True, "subscriber": sub})
            return
        if parsed.path == "/api/subscriptions":
            self._json(200, {"ok": True, "subscribers": local_store.list_subscribers()})
            return
        if parsed.path == "/api/params":
            file = os.path.join(ROOT, "data", "params.json")
            try:
                with open(file, encoding="utf-8") as fh:
                    params = json.load(fh)
            except (OSError, json.JSONDecodeError):
                params = {}
            self._json(200, {"ok": True, "params": params})
            return
        super().do_GET()

    def _json(self, code, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


def main():
    server = ThreadingHTTPServer(("127.0.0.1", PORT), QuietHandler)
    url = f"http://127.0.0.1:{PORT}/site/index.html"
    print(f"浪漫一点的事情已启动：{url}")
    print("按 Ctrl+C 停止")
    threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n已停止")
        server.shutdown()


if __name__ == "__main__":
    main()
