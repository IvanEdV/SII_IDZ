"""Подготовка выборок без внешних зависимостей. Python 3.10+."""
import csv
import hashlib
import json
import math
import random
from pathlib import Path
from statistics import median, mean, pstdev, quantiles

DATA = Path(__file__).resolve().parent / "data"
RAW = DATA / "raw/american_bankruptcy.csv"
SEED = 42
FIELDS = dict(revenue="X16", net_income="X6", assets="X10", current_assets="X1",
              current_liabilities="X14", liabilities="X17", inventory="X5",
              receivables="X7", long_debt="X11", gross_profit="X13",
              retained_earnings="X15", ebit="X12")
FEATURES = ["net_margin", "return_on_assets", "asset_turnover", "current_ratio",
            "liabilities_to_assets", "working_capital_to_assets",
            "inventory_share", "receivables_share", "long_debt_share",
            "gross_margin", "retained_share", "ebit_share"]


def number(value):
    if value in ("", None, "NA", "?"):
        return None
    x = float(value)
    return x if math.isfinite(x) else None


def ratios(row):
    revenue, profit, assets, current, short, total, inv, ar, debt, gross, re, ebit = [number(row[k]) for k in FIELDS]

    def divide(a, b):
        return a / b if a is not None and b is not None and b > 0 else None

    capital = current - short if None not in (current, short) else None
    return [divide(profit, revenue), divide(profit, assets), divide(revenue, assets),
            divide(current, short), divide(total, assets), divide(capital, assets),
            divide(inv, assets), divide(ar, assets), divide(debt, assets),
            divide(gross, revenue), divide(re, assets), divide(ebit, assets)]


def latest():
    records, seen = {}, {}
    with RAW.open(encoding="utf-8-sig", newline="") as stream:
        for r in csv.DictReader(stream):
            key, year = r["company_name"], int(r["year"])
            label = {"alive": 0, "failed": 1}[r["status_label"]]
            if not key or (key, year) in seen:
                raise ValueError(f"Некорректный ключ {key}, {year}")
            seen[key, year] = {k: number(r[v]) for k, v in FIELDS.items()}
            if key in records:
                if label != records[key]["target"]:
                    raise ValueError(f"Разные метки для {key}")
                if year < records[key]["year"]:
                    continue
            records[key] = dict(company_id=key, year=year, target=label,
                                **{k: number(r[v]) for k, v in FIELDS.items()})
    return list(records.values()), seen


def split(rows):
    rng = random.Random(SEED)
    parts = {"train": [], "validation": [], "test": []}
    for label in (0, 1):
        group = [r for r in rows if r["target"] == label]
        rng.shuffle(group)
        test, val = round(len(group)*.20), round(len(group)*.16)
        parts["test"].extend(group[:test])
        parts["validation"].extend(group[test:test+val])
        parts["train"].extend(group[test+val:])
    for part in parts.values():
        rng.shuffle(part)
    return parts


def clip(x, p):
    return min(p["upper"], max(p["lower"], p["median"] if x is None else x))


def fit(train):
    params = {}
    for name, col in zip(FEATURES, zip(*(ratios(r) for r in train))):
        values = [x for x in col if x is not None]
        q = quantiles(values, n=100, method="inclusive")
        p = dict(median=median(values), lower=q[0], upper=q[-1])
        clean = [clip(x, p) for x in col]
        p.update(mean=mean(clean), scale=pstdev(clean) or 1)
        params[name] = p
    return params


def transform(row, params):
    result = {}
    for name, value in zip(FEATURES, ratios(row)):
        p = params[name]
        result[name] = (clip(value, p) - p["mean"]) / p["scale"]
    return result


def write_csv(name, rows):
    with (DATA / name).open("w", newline="", encoding="utf-8") as stream:
        writer = csv.DictWriter(stream, fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)


def main():
    rows, history = latest()
    original = split(rows)
    parts = {}
    years = []
    info = dict(seed=SEED, raw_rows=len(history), companies=len(rows),
                sha256=hashlib.sha256(RAW.read_bytes()).hexdigest(),
                features=FEATURES, parameters=[], splits={})
    for name, group in original.items():
        parts[name] = []
        for r in group:
            key, t = r['company_id'], r['year']
            if not all((key,t-i) in history for i in range(3)):
                continue
            parts[name].append(r)
            for i in (2,1,0):
                years.append(dict(company_id=key, year=t-i, split=name,
                                  **history[key,t-i]))
        info['splits'][name] = dict(rows=len(parts[name]),
            failed=sum(r['target'] for r in parts[name]))
    for i in range(3):
        info['parameters'].append(fit([history[r['company_id'],r['year']-i]
                                       for r in parts['train']]))
    for name, group in parts.items():
        data = []
        for r in group:
            key, t = r['company_id'],r['year']
            record = dict(company_id=key)
            for i,p in enumerate(info['parameters']):
                values = transform(history[key,t-i],p)
                record.update({f't{i}_{k}':v for k,v in values.items()})
            data.append(dict(**record,target=r['target']))
        write_csv(name+'.csv',data)
    write_csv('companies.csv',years)
    (DATA/'preprocessing.json').write_text(json.dumps(info,indent=2,allow_nan=False))
    print(info['splits'])

if __name__ == '__main__':
    main()
