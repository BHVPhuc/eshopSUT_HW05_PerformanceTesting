"""Seed test users from data/users.csv and data/bad_users.csv into EShop backend."""

from __future__ import annotations

import argparse
import csv
import json
import sqlite3
import urllib.error
import urllib.request
from pathlib import Path

BASE_DIR = Path(__file__).resolve().parent.parent
DEFAULT_DB = BASE_DIR.parent / "eshop-sut" / "backend" / "database.sqlite"
DEFAULT_URL = "http://localhost:3000"


def load_existing_emails(db_path: Path) -> set[str]:
    if not db_path.exists():
        return set()
    conn = sqlite3.connect(db_path)
    try:
        rows = conn.execute("SELECT email FROM users WHERE email LIKE 'phuc_%'").fetchall()
        return {row[0] for row in rows if row[0]}
    finally:
        conn.close()


def register_user(base_url: str, name: str, email: str, password: str) -> tuple[bool, str]:
    payload = json.dumps({"name": name, "email": email, "password": password}).encode("utf-8")
    req = urllib.request.Request(
        f"{base_url.rstrip('/')}/api/register",
        data=payload,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            body = resp.read().decode("utf-8", errors="replace")
            if resp.status == 200:
                return True, body
            return False, f"HTTP {resp.status}: {body}"
    except urllib.error.HTTPError as exc:
        return False, f"HTTP {exc.code}: {exc.read().decode('utf-8', errors='replace')}"
    except urllib.error.URLError as exc:
        return False, f"Connection error: {exc.reason}"


def collect_accounts(data_dir: Path) -> list[tuple[str, str, str]]:
    accounts: list[tuple[str, str, str]] = []

    users_csv = data_dir / "users.csv"
    with users_csv.open("r", encoding="utf-8", newline="") as f:
        for idx, row in enumerate(csv.DictReader(f), start=1):
            email = row["email"].strip()
            password = row["password"].strip()
            accounts.append((f"Phuc User {idx:03d}", email, password))

    bad_csv = data_dir / "bad_users.csv"
    if bad_csv.exists():
        with bad_csv.open("r", encoding="utf-8", newline="") as f:
            for idx, row in enumerate(csv.DictReader(f), start=1):
                email = row["email"].strip()
                password = row["correct_password"].strip()
                accounts.append((f"Phuc Lockout User {idx:03d}", email, password))

    return accounts


def main() -> int:
    parser = argparse.ArgumentParser(description="Seed W3 test accounts via /api/register.")
    parser.add_argument("--base-url", default=DEFAULT_URL, help="SUT backend base URL")
    parser.add_argument("--db-path", type=Path, default=DEFAULT_DB, help="Path to database.sqlite")
    args = parser.parse_args()

    accounts = collect_accounts(BASE_DIR / "data")
    existing = load_existing_emails(args.db_path)

    created = 0
    skipped = 0
    failed: list[tuple[str, str]] = []

    for name, email, password in accounts:
        if email in existing:
            skipped += 1
            continue
        ok, info = register_user(args.base_url, name, email, password)
        if ok:
            created += 1
        else:
            failed.append((email, info))

    print(
        f"Seed summary -> total: {len(accounts)}, created: {created}, "
        f"skipped (already exists): {skipped}, failed: {len(failed)}"
    )
    if failed:
        for email, err in failed[:10]:
            print(f"  [FAIL] {email}: {err}")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
