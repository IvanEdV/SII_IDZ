from pathlib import Path
import csv,json
s=Path('build/before/src/core.ts').read_text()
s=s.replace('declare const DB:{models:Model[],pre:any,winner:number}','declare const DB:{groups:any[],pre:any,best:number}')
s=s.replace("'liabilities']","'liabilities','inventory','receivables','long_debt','gross_profit','retained_earnings','ebit']")
s=s.replace("'Все обязательства']","'Все обязательства','Запасы','Дебиторская задолженность','Долгосрочный долг','Валовая прибыль','Нераспределённая прибыль','EBIT (до процентов и налогов)']")
s=s.replace("'Оборотный капитал / активы']","""'Оборотный капитал / активы',
'Запасы / активы','Дебиторская задолженность / активы','Долгосрочный долг / активы',
'Валовая маржа','Нераспределённая прибыль / активы','EBIT / активы']""")
s=s.replace('function predict(values:string[],m:Model,validate=true){','function ratios(values:string[],validate=true){').replace('r,p,t,c,b,d]=a','r,p,t,c,b,d,inv,ar,debt,gross,re,ebit]=a').replace('a.length!==6','a.length!==12').replace('шесть','12')
s=s.replace('const raw=[r>0?p/r:null,p/t,r/t,b>0?c/b:null,d/t,(c-b)/t]',"""return [r>0?p/r:null,p/t,r/t,b>0?c/b:null,d/t,(c-b)/t,inv/t,ar/t,debt/t,
         r>0?gross/r:null,re/t,ebit/t]
}
// The first block always represents the latest report.
function predict(history:string[][],m:Model,validate=true){
 const width=m.shape[0],years=Math.ceil(width/12)
 if(history.length<years)throw Error('Недостаточно годовых отчётов.')
 const raw=history.slice(0,years).flatMap((values,i)=>{
   try{return ratios(values,validate)}
   catch(e){throw Error(['Последний год','Годом ранее','Двумя годами ранее'][i]+'. '+e.message)}
 }).slice(0,width)""").replace('DB.pre.parameters[DB.pre.features[i]]','DB.pre.parameters[Math.floor(i/12)][DB.pre.features[i%12]]')
s=s[:s.index(' return lines.filter')]+""" const groups=new Map<string,any[]>()
 if(!head.includes('year')||!head.includes('company_id'))throw Error('Нужны столбцы company_id и year.')
 lines.filter(s=>s.trim()).forEach((line,i)=>{
   const a=cells(line),id=a[head.indexOf('company_id')],year=a[head.indexOf('year')]
   if(!id||!/^\\d{4}$/.test(year)||a.length!==head.length)throw Error('Проверьте строку '+(i+2))
   if(!groups.has(id))groups.set(id,[])
   groups.get(id).push({year:+year,values:ids.map(j=>a[j])})
 })
 return Array.from(groups,([id,records])=>({id,records:records.sort((a,b)=>b.year-a.year)}))
}
function runBatch(records:any[],m:Model){
 const n=m.shape[0]/12
 if(new Set(records.map(r=>r.year)).size!==records.length)throw Error('Повтор года')
 if(records.length<n||records.slice(0,n).some((r,i)=>r.year!==records[0].year-i))
   throw Error('Нужны последовательные годы: '+n)
 return predict(records.map(r=>r.values),m)
}
"""
Path('src/core.ts').write_text(s)
s=Path('build/before/src/qwen.ts').read_text().replace('[6]','[12]').replace('slice(0,6)','slice(0,12)').replace('1400|1500','1400|1500|1210|1230|1410|2100|1370').replace('long_term_liabilities — долгосрочные обязательства 1400.', 'inventory — запасы 1210, receivables — дебиторская задолженность 1230, long_debt — долгосрочные заёмные средства 1410, gross_profit — валовая прибыль 2100, retained_earnings — нераспределённая прибыль 1370, ebit — прибыль до процентов и налогов, long_term_liabilities — долгосрочные обязательства 1400.')
Path('src/qwen.ts').write_text(s)
s=Path('build/before/src/import.ts').read_text().replace('/долгосрочные обязательства/i]', '''/запасы|inventor/i,/дебиторская задолженность|receivables/i,
 /долгосрочн(?:ый долг|ые за[её]мные средства)|long.term debt/i,/валовая прибыль|gross profit/i,
 /нераспредел[её]нная прибыль|retained earnings/i,/\\bebit\\b|прибыль до (?:уплаты )?процентов и налогов/i,
 /долгосрочные обязательства/i]''').replace("'','1400'","'','1210','1230','1410','2100','1370','','1400'").replace('res[6]','res[12]').replace('slice(0,6)','slice(0,12)')
Path('src/import.ts').write_text(s)
rows=list(csv.DictReader(open('data/companies.csv')))
ids=['C_4586','C_4676','C_4764']
examples=[r for k in ids for r in rows if r['company_id']==k]
keys=list(rows[0])[3:]
with open('examples/companies.csv','w') as f:
 w=csv.DictWriter(f,fieldnames=['company_id','year']+keys,extrasaction='ignore')
 w.writeheader();w.writerows(examples)
demo=[dict(id=k,year=int(years[-1]['year']),values=[[r[j] for j in keys] for r in years[::-1]]) for k in ids[:2] for years in [[r for r in examples if r['company_id']==k]]]
Path('src/examples.ts').write_text('const demo='+json.dumps(demo)+'\n')
