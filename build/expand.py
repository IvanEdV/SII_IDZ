from pathlib import Path
s=Path('build/before/prepare.py').read_text()
s=s.replace('liabilities="X17")','''liabilities="X17", inventory="X5",
              receivables="X7", long_debt="X11", gross_profit="X13",
              retained_earnings="X15", ebit="X12")''').replace('capital_to_assets"]','''capital_to_assets",
            "inventory_share", "receivables_share", "long_debt_share",
            "gross_margin", "retained_share", "ebit_share"]''')
s=s.replace('revenue, profit, assets, current, short, total =','revenue, profit, assets, current, short, total, inv, ar, debt, gross, re, ebit =').replace('divide(capital, assets)]','''divide(capital, assets),
            divide(inv, assets), divide(ar, assets), divide(debt, assets),
            divide(gross, revenue), divide(re, assets), divide(ebit, assets)]''')
s=s.replace('records, seen = {}, set()','records, seen = {}, {}').replace('seen.add((key, year))','seen[key, year] = {k: number(r[v]) for k, v in FIELDS.items()}').replace('return list(records.values()), len(seen)','return list(records.values()), seen')
s=s[:s.index('def main():')]+'''def main():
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
'''
Path('prepare.py').write_text(s)
s=Path('build/before/train.py').read_text().replace('for k in PRE[\'features\']','for i in range(3) for k in [f"t{i}_{f}" for f in PRE["features"]]')
s=s[:s.index('def main():')]+'''def compare(width,tr,va):
    models = []
    for hidden in [[8],[16],[32],[64],[16,8],[32,16],[64,32,16]]:
        shape = [width,*hidden,1]
'''+s[s.index('        runs ='):s.index("    x,y = read('test')")]+'''    print(width, winner+1, [round(m['f1'],4) for m in models],flush=True)
    return dict(models=models,winner=winner,width=width)

def main():
    tr,va = read('train'),read('validation')
    groups = []
    for width in [6,12,24,36]:
        groups.append(compare(width,(tr[0][:,:width].copy(),tr[1]),
                             (va[0][:,:width].copy(),va[1])))
    best = max(range(1,4),key=lambda j: groups[j]['models'][groups[j]['winner']]['f1'])
    x,y = read('test')
    for group in groups:
        for model in group['models']:
            p = forward(x[:,:group['width']],list(map(np.array,model['weights'])))[-1]
            model['test'] = score(y,p,model['threshold'])
    result = dict(groups=groups,best=best,pre=PRE)
    (OUT/'experiment.json').write_text(json.dumps(result,allow_nan=False))

if __name__ == '__main__':
    main()
'''
Path('train.py').write_text(s)
