#!/usr/bin/env python3
"""零依赖 QQ 邮箱发信器。

从 stdin 读一封 JSON 邮件：
  {"to":"...","subject":"...","text":"...","html":"..."}

发信身份固定为 270396358@qq.com。授权码从环境变量 ROMANCE_SMTP_PASS 读取，
也可以放在本机 data/mail-config.json（{"pass":"授权码"}，建议 0600）。
没有授权码时不假装发送：写入 data/outbox/ 作为可检查的待发文件，并标记 dryRun。
"""

import json
import os
import smtplib
import ssl
import sys
import tempfile
from email.message import EmailMessage

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUTBOX = os.path.join(ROOT, "data", "outbox")
DEFAULT_USER = "270396358@qq.com"
SMTP_HOST = "smtp.qq.com"
SMTP_PORT = 465


def _credentials():
    user = os.environ.get("ROMANCE_SMTP_USER") or DEFAULT_USER
    password = os.environ.get("ROMANCE_SMTP_PASS", "")
    if not password:
        config = os.path.join(ROOT, "data", "mail-config.json")
        if os.path.exists(config):
            try:
                with open(config, encoding="utf-8") as fh:
                    data = json.load(fh)
                user = data.get("user") or user
                password = data.get("pass", "")
            except (OSError, json.JSONDecodeError):
                pass
    return user, password


def _dry_run(payload):
    os.makedirs(OUTBOX, exist_ok=True)
    fd, path = tempfile.mkstemp(prefix="mail-", suffix=".json", dir=OUTBOX)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False, indent=2)
        os.chmod(path, 0o600)
    except Exception:
        if os.path.exists(path):
            os.unlink(path)
        raise
    return path


def _send(payload, user, password):
    msg = EmailMessage()
    msg["From"] = user
    msg["To"] = payload["to"]
    msg["Subject"] = payload["subject"]
    msg.set_content(payload.get("text", ""))
    if payload.get("html"):
        msg.add_alternative(payload["html"], subtype="html")

    context = ssl.create_default_context()
    with smtplib.SMTP_SSL(SMTP_HOST, SMTP_PORT, timeout=20, context=context) as server:
        server.login(user, password)
        server.send_message(msg)


def main():
    try:
        payload = json.load(sys.stdin)
        for key in ("to", "subject"):
            if not payload.get(key):
                raise ValueError(f"缺少字段：{key}")
        user, password = _credentials()
        if not password:
            path = _dry_run(payload)
            print(json.dumps({"ok": True, "dryRun": True, "file": path}, ensure_ascii=False))
            return 0
        _send(payload, user, password)
        print(json.dumps({"ok": True, "dryRun": False}, ensure_ascii=False))
        return 0
    except Exception as exc:
        print(json.dumps({"ok": False, "error": str(exc)[:300]}, ensure_ascii=False))
        return 1


if __name__ == "__main__":
    sys.exit(main())
