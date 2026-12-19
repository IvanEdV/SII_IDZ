"""Verify histories, labels, splits, normalization and metrics."""
import numpy as np
from prepare import *
from train import forward, score, read, loss

def rows(name):
    with (DATA/name).open() as f:
        return list(csv.DictReader(f))

info=json.loads((DATA/'preprocessing.json').read_text())
raw,hist=latest()
original=split(raw)
assert len(hist)==78682 and len(raw)==8971
reports=rows('companies.csv')
assert len(reports)==21303
seen=set()
for name,group in original.items():
    expected={r['company_id']:r for r in group
              if all((r['company_id'],r['year']-j) in hist for j in range(3))}
    data=rows(name+'.csv')
    assert set(expected)=={r['company_id'] for r in data}
    assert not seen.intersection(expected)
    seen.update(expected)
    if name=='train':
        for j in range(3):
            assert fit([hist[k,r['year']-j] for k,r in expected.items()])==info['parameters'][j]
    for r in data:
        k=r['company_id']
        assert int(r['target'])==expected[k]['target']
        for j,p in enumerate(info['parameters']):
            vals=transform(hist[k,expected[k]['year']-j],p)
            for f,v in vals.items():
                assert float(r[f't{j}_{f}'])==v and math.isfinite(v)
    print(name,len(data),sum(int(r['target']) for r in data))
assert len(seen)==7101
x,y=read('train')
assert np.max(abs(x.mean(0)))<1e-10 and np.max(abs(x.std(0)-1))<1e-10
db=json.loads((DATA.parent/'results/experiment.json').read_text())
assert db['pre']==info
for part,key in [('validation','val'),('test','test')]:
    x,y=read(part)
    for g in db['groups']:
        assert len(g['models'])==7
        assert g['winner']==max(range(7),key=lambda j:g['models'][j]['f1'])
        for m in g['models']:
            assert len(m['runs'])==5 and len(m['curve'])==80
            p=forward(x[:,:g['width']],list(map(np.array,m['weights'])))[-1]
            assert score(y,p,m['threshold'])==m[key]
            if key=='val':
                assert abs(loss(y,p)-min(t[1] for t in m['curve']))<1e-10
print('OK')
