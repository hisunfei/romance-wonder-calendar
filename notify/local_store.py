"""本地订阅库。

云服务未启用时的落地方案：订阅状态、退订凭证、投递记录都写在本机 JSON 文件。
只被本地服务与投递脚本使用；不联网、不上传邮箱地址。
"""

import hashlib
import json
import os
import re
import secrets
import sys
import tempfile
from datetime import datetime, timezone

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA_DIR = os.path.join(ROOT, "data")
STORE_FILE = os.path.join(DATA_DIR, "subscriptions.json")
LOG_FILE = os.path.join(DATA_DIR, "delivery-log.json")

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
VALID_PLANS = ("free", "annual")
VALID_CHANNELS = ("email", "agent")


def _now():
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


def _atomic_write(path, payload):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix=".tmp-", dir=os.path.dirname(path))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(payload, fh, ensure_ascii=False, indent=2)
        os.chmod(tmp, 0o600)
        os.replace(tmp, path)
    finally:
        if os.path.exists(tmp):
            os.unlink(tmp)


def _read(path, default):
    if not os.path.exists(path):
        return default
    try:
        with open(path, encoding="utf-8") as fh:
            return json.load(fh)
    except (OSError, json.JSONDecodeError):
        return default


def _load():
    data = _read(STORE_FILE, None)
    if not isinstance(data, dict) or not isinstance(data.get("subscribers"), list):
        data = {"version": 1, "subscribers": []}
    return data


def _find(token, subscribers):
    if not token:
        return None
    digest = hashlib.sha256(token.encode("utf-8")).hexdigest()
    for sub in subscribers:
        if sub.get("tokenHash") == digest:
            return sub
    return None


def _public(sub):
    """对外字段：永不返回 tokenHash。"""
    return {
        "id": sub.get("id"),
        "email": sub.get("email"),
        "plan": sub.get("plan"),
        "channels": sub.get("channels"),
        "time": sub.get("time"),
        "status": sub.get("status"),
        "createdAt": sub.get("createdAt"),
        "unsubscribedAt": sub.get("unsubscribedAt"),
        "lastSentAt": sub.get("lastSentAt"),
        "sentCount": sub.get("sentCount", 0),
    }


def subscribe(payload):
    """创建订阅。成功时 token 只返回这一次，用于邮件里的退订链接。"""
    if not isinstance(payload, dict):
        return None, "请求格式不对"

    email = str(payload.get("email", "")).strip().lower()
    if not EMAIL_RE.match(email):
        return None, "请填写一个有效的邮箱地址"

    plan = str(payload.get("plan", "free"))
    if plan not in VALID_PLANS:
        return None, "套餐不支持"
    if plan == "annual" and os.environ.get("ROMANCE_ANNUAL_ENABLED") != "1":
        return None, "年付由付费 skill 开通，这里只登记免费订阅"

    channels = payload.get("channels") or {"email": True, "agent": False}
    if not isinstance(channels, dict):
        return None, "订阅渠道格式不对"
    chosen = {name: bool(channels.get(name)) for name in VALID_CHANNELS}
    if not any(chosen.values()):
        return None, "至少选一种订阅方式"

    # 产品承诺固定每天早上 7:00；客户端传值一律忽略，避免"选了别的时间但任务只在 7 点跑"。
    time_value = "07:00"
    if not re.match(r"^([01]\d|2[0-3]):[0-5]\d$", time_value):
        return None, "投递时间要用 24 小时制 HH:MM"

    data = _load()
    for existing in data["subscribers"]:
        if existing.get("email") == email and existing.get("status") == "active":
            return None, "这个邮箱已经订阅过了"

    token = secrets.token_urlsafe(24)
    sub = {
        "id": "sub_" + secrets.token_hex(6),
        "email": email,
        "tokenHash": hashlib.sha256(token.encode("utf-8")).hexdigest(),
        "token": token,          # 本地 0600 文件，退订链接要用；不对外输出
        "plan": plan,
        "channels": chosen,
        "time": time_value,
        "status": "active",
        "createdAt": _now(),
        "unsubscribedAt": None,
        "lastSentAt": None,
        "sentCount": 0,
    }
    data["subscribers"].append(sub)
    _atomic_write(STORE_FILE, data)
    return {"token": token, "subscriber": _public(sub)}, None


def unsubscribe(token):
    data = _load()
    sub = _find(token, data["subscribers"])
    if not sub:
        return False
    if sub.get("status") != "unsubscribed":
        sub["status"] = "unsubscribed"
        sub["unsubscribedAt"] = _now()
        _atomic_write(STORE_FILE, data)
    return True


def lookup(token):
    data = _load()
    sub = _find(token, data["subscribers"])
    return _public(sub) if sub else None


def stats():
    data = _load()
    subs = data["subscribers"]
    active = [s for s in subs if s.get("status") == "active"]
    return {
        "total": len(subs),
        "active": len(active),
        "free": sum(1 for s in active if s.get("plan") == "free"),
        "annual": sum(1 for s in active if s.get("plan") == "annual"),
        "email": sum(1 for s in active if s.get("channels", {}).get("email")),
        "agent": sum(1 for s in active if s.get("channels", {}).get("agent")),
        "sent": len(_read(LOG_FILE, []) if isinstance(_read(LOG_FILE, []), list) else []),
    }


def list_subscribers():
    data = _load()
    return [_public(s) for s in data["subscribers"]]


def active_subscribers():
    data = _load()
    return [s for s in data["subscribers"] if s.get("status") == "active"]


def mark_delivered(sub_id, channel, date, ok, detail=""):
    """投递成功后更新订阅者计数，并追加一条不可变的投递日志。"""
    data = _load()
    for sub in data["subscribers"]:
        if sub.get("id") == sub_id:
            if ok:
                sub["lastSentAt"] = _now()
                sub["sentCount"] = sub.get("sentCount", 0) + 1
            break
    _atomic_write(STORE_FILE, data)

    logs = _read(LOG_FILE, [])
    if not isinstance(logs, list):
        logs = []
    logs.append({
        "at": _now(),
        "subscriberId": sub_id,
        "channel": channel,
        "date": date,
        "ok": bool(ok),
        "detail": str(detail)[:200],
    })
    _atomic_write(LOG_FILE, logs[-2000:])


if __name__ == "__main__":
    if len(sys.argv) >= 3 and sys.argv[1] == "--mark":
        try:
            args = json.loads(sys.argv[2])
            mark_delivered(
                args["subscriberId"], args["channel"], args["date"],
                bool(args.get("ok")), args.get("detail", "")
            )
            print(json.dumps({"ok": True}, ensure_ascii=False))
        except Exception as exc:
            print(json.dumps({"ok": False, "error": str(exc)}, ensure_ascii=False))
            sys.exit(1)
    else:
        print(json.dumps(stats(), ensure_ascii=False, indent=2))
