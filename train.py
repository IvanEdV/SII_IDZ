"""Offline experiment. Python 3.10+ and NumPy."""
import csv, json, time
from pathlib import Path
import numpy as np

ROOT = Path(__file__).resolve().parent
DATA = ROOT / 'data'
PRE = json.loads((DATA / 'preprocessing.json').read_text())
OUT = ROOT / 'results'
OUT.mkdir(exist_ok=True)

def read(part):
    with (DATA / (part+'.csv')).open() as f:
        rows = list(csv.DictReader(f))
    x = [[float(r[k]) for i in range(3) for k in [f"t{i}_{f}" for f in PRE["features"]]] for r in rows]
    return np.array(x), np.array([int(r['target']) for r in rows])[:,None]

def forward(x, weights):
    a = [x]
    for w,b in zip(weights[::2],weights[1::2]):
        z = a[-1] @ w + b
        a.append(np.maximum(0,z))
    a[-1] = 1/(1+np.exp(-np.clip(z,-60,60)))
    return a

def loss(y,p):
    return float(-np.mean(y*np.log(p+1e-15)+(1-y)*np.log(1-p+1e-15)))

def score(y,p,t):
    pred = (p >= t).astype(int)
    tn,fp,fn,tp = map(int,np.bincount((2*y+pred).ravel(),minlength=4))
    return dict(tn=tn,fp=fp,fn=fn,tp=tp,accuracy=(tn+tp)/y.size,
                precision=tp/max(tp+fp,1),recall=tp/(tp+fn),
                f1=2*tp/max(2*tp+fp+fn,1))

def train(shape,seed,train_set,val_set):
    x,y = train_set
    vx,vy = val_set
    rng = np.random.default_rng(seed)
    start = time.perf_counter()
    weights = []
    for i,j in zip(shape,shape[1:]):
        weights.extend([rng.normal(0,(2/i)**.5,(i,j)),np.zeros(j)])
    m,v = [np.zeros_like(w) for w in weights],[np.zeros_like(w) for w in weights]
    step, best_loss, curve = 0, float('inf'), []
    for epoch in range(1,81):
        order = rng.permutation(len(y))
        for start_idx in range(0,len(order),64):
            idx = order[start_idx:start_idx+64]
            a = forward(x[idx],weights)
            delta = (a[-1]-y[idx])/len(idx)
            step += 1
            for l in reversed(range(len(shape)-1)):
                grad = [a[l].T @ delta,delta.sum(axis=0)]
                delta = (delta @ weights[2*l].T)*(a[l]>0)
                for k,g in enumerate(grad,2*l):
                    m[k] = .9*m[k]+.1*g
                    v[k] = .999*v[k]+.001*g*g
                    weights[k] -= .002*m[k]/(1-.9**step)/(
                        np.sqrt(v[k]/(1-.999**step))+1e-8)
        error = loss(vy,forward(vx,weights)[-1])
        curve.append([loss(y,forward(x,weights)[-1]),error])
        if error < best_loss:
            best_loss, best_epoch = error,epoch
            best = [w.copy() for w in weights]
    p = forward(vx,best)[-1]
    t = max(range(1,100),key=lambda j: score(vy,p,j/100)['f1'])/100
    return dict(seed=seed,shape=shape,params=sum(w.size for w in best),
                seconds=time.perf_counter()-start,epoch=best_epoch,curve=curve,
                threshold=t,val=score(vy,p,t),weights=[w.tolist() for w in best])

def compare(width,tr,va):
    models = []
    for hidden in [[8],[16],[32],[64],[16,8],[32,16],[64,32,16],[64,32]]:
        shape = [width,*hidden,1]
        runs = [train(shape,s,tr,va) for s in range(41,46)]
        runs.sort(key=lambda r:r['val']['f1'])
        model = runs[2].copy()
        model['runs'] = [{k:v for k,v in r.items() if k not in ('weights','curve')}
                         for r in runs]
        for field in ('f1','recall','precision','accuracy'):
            values = [r['val'][field] for r in runs]
            model[field] = float(np.mean(values))
            if field == 'f1':
                model['sd'] = float(np.std(values,ddof=1))
        model['time'] = float(np.mean([r['seconds'] for r in runs]))
        models.append(model)
    winner = max(range(len(models)),key=lambda i:models[i]['f1'])
    print(width, winner+1, [round(m['f1'],4) for m in models],flush=True)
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
