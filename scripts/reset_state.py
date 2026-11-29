"""Reset login lockout state and test orders for Phuc's W3 test accounts."""

from __future__ import annotations

import argparse
import json
import sqlite3
import urllib.error
import urllib.request
from datetime import datetime
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DB = BASE_DIR.parent / "eshop-sut" / "backend" / "database.sqlite"
DEFAULT_URL = "http://localhost:3000"


def verify_login(base_url: str, email: str, password: str) -> tuple[bool, int, str]:
    payload = json.dumps({"email": email, "password": password}).encode("utf-8")
    req = urllib.request.Request(
        f"{base_url.rstrip('/')}/api/login",
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode("utf-8"))
            has_token = bool(data.get("token"))
            return has_token, resp.status, "OK (token received)" if has_token else "Missing token"
    except urllib.error.HTTPError as exc:
        return False, exc.code, exc.read().decode("utf-8", errors="replace")
    except urllib.error.URLError as exc:
        return False, 0, f"Server unreachable: {exc.reason}"


def main() -> int:
    parser = argparse.ArgumentParser(description="Reset lockout flags and test orders in SQLite.")
    parser.add_argument("--db-path", type=Path, default=DEFAULT_DB, help="Path to database.sqlite")
    parser.add_argument("--base-url", default=DEFAULT_URL, help="SUT backend base URL")
    parser.add_argument("--verify-email", default="phuc_lock_001@eshop.test", help="Account to test login after reset")
    parser.add_argument("--verify-password", default="Password123!", help="Password for verify account")
    parser.add_argument("--skip-verify", action="store_true", help="Skip HTTP login verification")
    args = parser.parse_args()

    if not args.db_path.exists():
        print(f"[ERROR] Database not found: {args.db_path}")
        return 1

    now_str = datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    conn = sqlite3.connect(args.db_path, timeout=10.0)
    try:
        cur = conn.cursor()
        locked_before = cur.execute(
            "SELECT COUNT(*) FROM users WHERE email LIKE 'phuc_%' AND (login_attempts > 0 OR locked_until IS NOT NULL)"
        ).fetchone()[0]

        cur.execute(
            "UPDATE users SET login_attempts = 0, locked_until = NULL WHERE email LIKE 'phuc_%'"
        )
        users_updated = cur.rowcount

        cur.execute(
            "DELETE FROM orders WHERE user_id IN (SELECT id FROM users WHERE email LIKE 'phuc_%')"
        )
        orders_deleted = cur.rowcount

        conn.commit()
    finally:
        conn.close()

    print(f"[{now_str}] Reset SQLite state complete:")
    print(f"  - Accounts unlocked/reset (had attempts/lock): {locked_before} (total phuc_% reset: {users_updated})")
    print(f"  - Test orders deleted: {orders_deleted}")
    print(
        "  - Note: in-memory userCarts in server.js cannot be cleared via SQLite; "
        "for a full RAM/cart reset between official runs, restart 'node server.js' and re-run seed_data.py."
    )

    if not args.skip_verify:
        ok, status, msg = verify_login(args.base_url, args.verify_email, args.verify_password)
        print(f"  - Login verification ({args.verify_email}): status={status}, ok={ok}, detail={msg}")
        if not ok:
            return 1

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
