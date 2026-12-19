"""Проверка сохранённых файлов после запуска prepare.py."""
import csv
import json
import math
from statistics import mean, pstdev
from prepare import DATA, FEATURES, fit, transform, latest

def read(name):
    with (DATA / name).open(encoding="utf-8") as f:
        return list(csv.DictReader(f))

info = json.loads((DATA / "preprocessing.json").read_text())
raw, count = latest()
assert count == 78682
rows = {r["company_id"]: r for r in raw}
companies = read("companies.csv")
assert len(companies) == len(rows) == 8971
parts = {r["company_id"]: r["split"] for r in companies}
assert parts.keys() == rows.keys()
params = fit([r for k, r in rows.items() if parts[k] == "train"])
assert info["parameters"] == params
seen = set()
for part in ("train", "validation", "test"):
    records = read(part + ".csv")
    assert abs(mean(int(r["target"]) for r in records) - 609/8971) < .001
    for r in records:
        key = r["company_id"]
        assert key not in seen and parts[key] == part
        seen.add(key)
        assert int(r["target"]) == rows[key]["target"]
        for k, value in transform(rows[key], params).items():
            assert math.isfinite(value) and float(r[k]) == value
    if part == "train":
        for k in FEATURES:
            values = [float(r[k]) for r in records]
            assert abs(mean(values)) < 1e-10 and abs(pstdev(values)-1) < 1e-10
assert seen == rows.keys()
print("OK", len(seen))
