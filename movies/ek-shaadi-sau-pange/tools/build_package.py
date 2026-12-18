#!/usr/bin/env python3
"""Validate the film bible and export a production shotlist + subtitle timing scaffold.

No paid APIs are called. This script only uses Python's standard library.
Usage: python3 movies/ek-shaadi-sau-pange/tools/build_package.py
"""
from pathlib import Path
import csv, json

ROOT = Path(__file__).resolve().parents[1]
DATA = json.loads((ROOT / "production.json").read_text(encoding="utf-8"))
SCREENPLAY = ROOT / "screenplay.md"
assert DATA["runtime_s"] == 1200, "Runtime target must be exactly 1,200 seconds."
assert len(DATA["characters"]) >= 8, "Ensemble cast incomplete."
assert len(DATA["scenes"]) == 10, "Expected ten scenes."
assert DATA["scenes"][0]["start"] == 0
assert DATA["scenes"][-1]["end"] == DATA["runtime_s"]
for previous, current in zip(DATA["scenes"], DATA["scenes"][1:]):
    assert previous["end"] == current["start"], f"Timeline gap/overlap before scene {current['n']}"
for scene in DATA["scenes"]:
    assert scene["end"] > scene["start"], f"Invalid scene duration: {scene['title']}"
assert SCREENPLAY.exists() and SCREENPLAY.stat().st_size > 5000, "Full screenplay missing or unexpectedly short."

out = ROOT / "exports"
out.mkdir(exist_ok=True)
with (out / "shotlist.csv").open("w", newline="", encoding="utf-8") as f:
    writer = csv.writer(f)
    writer.writerow(["scene", "title", "start_seconds", "end_seconds", "duration_seconds", "location", "purpose", "shot_plan", "beats"])
    for s in DATA["scenes"]:
        writer.writerow([s["n"], s["title"], s["start"], s["end"], s["end"]-s["start"],
                         s["location"], s["purpose"], " | ".join(s["shots"]), " | ".join(s["beats"])])
with (out / "chapters.json").open("w", encoding="utf-8") as f:
    json.dump([{"t":s["start"],"title":s["title"],"note":s["location"]} for s in DATA["scenes"]],
              f, ensure_ascii=False, indent=2)
print(f"PASS: {len(DATA['characters'])} characters, {len(DATA['scenes'])} scenes, {DATA['runtime_s']} seconds.")
print(f"Exports: {out / 'shotlist.csv'} and {out / 'chapters.json'}")
print("No AI credits or external services used.")
