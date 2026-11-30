"""Analyze JMeter CSV .jtl logs accurately, separating HTTP samplers, Transaction Controllers, and Lockout samples."""

from __future__ import annotations

import argparse
import csv
import math
from collections import Counter, defaultdict
from pathlib import Path


def percentile(sorted_vals: list[float], pct: float) -> float:
    if not sorted_vals:
        return 0.0
    if len(sorted_vals) == 1:
        return float(sorted_vals[0])
    k = (len(sorted_vals) - 1) * (pct / 100.0)
    f = math.floor(k)
    c = math.ceil(k)
    if f == c:
        return float(sorted_vals[int(k)])
    return float(sorted_vals[f] * (c - k) + sorted_vals[c] * (k - f))


def summarize_rows(rows: list[dict[str, str]]) -> dict[str, float | int]:
    if not rows:
        return {
            "count": 0,
            "errors": 0,
            "error_pct": 0.0,
            "avg_ms": 0.0,
            "min_ms": 0.0,
            "p50_ms": 0.0,
            "p90_ms": 0.0,
            "p95_ms": 0.0,
            "p99_ms": 0.0,
            "max_ms": 0.0,
            "avg_latency_ms": 0.0,
            "rps": 0.0,
        }

    elapsed_list: list[float] = []
    latency_list: list[float] = []
    errors = 0
    min_ts = None
    max_end_ts = None

    for r in rows:
        ts = int(r["timeStamp"])
        el = float(r["elapsed"])
        lat = float(r.get("Latency") or 0)
        elapsed_list.append(el)
        latency_list.append(lat)
        if str(r.get("success", "")).strip().lower() != "true":
            errors += 1
        end_ts = ts + int(el)
        if min_ts is None or ts < min_ts:
            min_ts = ts
        if max_end_ts is None or end_ts > max_end_ts:
            max_end_ts = end_ts

    elapsed_sorted = sorted(elapsed_list)
    count = len(rows)
    duration_sec = max(((max_end_ts or 0) - (min_ts or 0)) / 1000.0, 0.001)

    return {
        "count": count,
        "errors": errors,
        "error_pct": round((errors / count) * 100.0, 2),
        "avg_ms": round(sum(elapsed_list) / count, 2),
        "min_ms": round(elapsed_sorted[0], 2),
        "p50_ms": round(percentile(elapsed_sorted, 50), 2),
        "p90_ms": round(percentile(elapsed_sorted, 90), 2),
        "p95_ms": round(percentile(elapsed_sorted, 95), 2),
        "p99_ms": round(percentile(elapsed_sorted, 99), 2),
        "max_ms": round(elapsed_sorted[-1], 2),
        "avg_latency_ms": round(sum(latency_list) / count, 2),
        "rps": round(count / duration_sec, 2),
    }


def analyze_file(jtl_path: Path, markdown: bool = False) -> str:
    http_main: list[dict[str, str]] = []
    tx_controllers: list[dict[str, str]] = []
    lockout_rows: list[dict[str, str]] = []

    with jtl_path.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            label = row.get("label", "")
            url = row.get("URL", "")
            if label.startswith("Lockout_"):
                lockout_rows.append(row)
            elif url == "null" or not url:
                tx_controllers.append(row)
            else:
                http_main.append(row)

    lines: list[str] = []
    title = f"JTL Analysis: {jtl_path.name}"
    lines.append(f"### {title}" if markdown else f"=== {title} ===")

    groups = [
        ("1. HTTP Samplers (Main W3 Flow)", http_main),
        ("2. Transaction Controllers (Parent Samples)", tx_controllers),
        ("3. Lockout Branch (Isolated bad_users.csv)", lockout_rows),
    ]

    for g_name, g_rows in groups:
        lines.append("")
        lines.append(f"#### {g_name}" if markdown else f"--- {g_name} ---")
        if not g_rows:
            lines.append("(No samples)")
            continue

        by_label: dict[str, list[dict[str, str]]] = defaultdict(list)
        for r in g_rows:
            by_label[r["label"]].append(r)

        headers = ["Label", "Samples", "Errors", "Err%", "Avg(ms)", "Min", "p50", "p90", "p95", "p99", "Max", "AvgLat(ms)", "RPS"]
        if markdown:
            lines.append("| " + " | ".join(headers) + " |")
            lines.append("|" + "|".join(["---"] + ["---:"] * (len(headers) - 1)) + "|")
        else:
            lines.append("  " + " | ".join(headers))

        for lbl in sorted(by_label):
            s = summarize_rows(by_label[lbl])
            vals = [
                lbl,
                str(s["count"]),
                str(s["errors"]),
                f"{s['error_pct']:.2f}%",
                f"{s['avg_ms']:.2f}",
                f"{s['min_ms']:.0f}",
                f"{s['p50_ms']:.0f}",
                f"{s['p90_ms']:.0f}",
                f"{s['p95_ms']:.0f}",
                f"{s['p99_ms']:.0f}",
                f"{s['max_ms']:.0f}",
                f"{s['avg_latency_ms']:.2f}",
                f"{s['rps']:.2f}",
            ]
            lines.append(("| " + " | ".join(vals) + " |") if markdown else ("  " + " | ".join(vals)))

        total = summarize_rows(g_rows)
        tvals = [
            "TOTAL",
            str(total["count"]),
            str(total["errors"]),
            f"{total['error_pct']:.2f}%",
            f"{total['avg_ms']:.2f}",
            f"{total['min_ms']:.0f}",
            f"{total['p50_ms']:.0f}",
            f"{total['p90_ms']:.0f}",
            f"{total['p95_ms']:.0f}",
            f"{total['p99_ms']:.0f}",
            f"{total['max_ms']:.0f}",
            f"{total['avg_latency_ms']:.2f}",
            f"{total['rps']:.2f}",
        ]
        if markdown:
            lines.append("| **" + "** | **".join(tvals) + "** |")
        else:
            lines.append("  " + " | ".join(tvals))

    # Breakdown of HTTP response codes and failures
    code_counts: Counter[tuple[str, str, str]] = Counter()
    fail_reasons: Counter[str] = Counter()
    for r in http_main + lockout_rows:
        code_counts[(r.get("label", ""), r.get("responseCode", ""), r.get("success", ""))] += 1
        if str(r.get("success", "")).strip().lower() != "true":
            msg = (r.get("failureMessage") or r.get("responseMessage") or "Unknown error").strip()
            fail_reasons[f"{r.get('label')} [{r.get('responseCode')}]: {msg}"] += 1

    lines.append("")
    lines.append("#### Response Code Summary" if markdown else "--- Response Code Summary ---")
    for (lbl, code, ok), cnt in sorted(code_counts.items()):
        if ok.lower() != "true" or lbl.startswith("Lockout_"):
            lines.append(f"- `{lbl}` -> HTTP `{code}` (success={ok}): {cnt}")
    if fail_reasons:
        lines.append("- **Top Failure Reasons:**")
        for msg, cnt in fail_reasons.most_common(10):
            lines.append(f"  - ({cnt}x) {msg}")
    else:
        lines.append("- Zero failed assertions across HTTP Main & Lockout samples.")

    return "\n".join(lines)


def main() -> int:
    parser = argparse.ArgumentParser(description="Analyze JMeter CSV .jtl logs.")
    parser.add_argument("jtl_files", nargs="+", type=Path, help="Path(s) to .jtl CSV file(s)")
    parser.add_argument("--markdown", action="store_true", help="Format output as Markdown tables")
    args = parser.parse_args()

    outputs = []
    for path in args.jtl_files:
        if not path.exists():
            print(f"[ERROR] File not found: {path}")
            return 1
        outputs.append(analyze_file(path, markdown=args.markdown))

    print("\n\n".join(outputs))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
