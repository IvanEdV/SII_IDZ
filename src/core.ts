type Model={shape:number[],weights:any[],threshold:number,curve:number[][],
  test:any,params:number,time:number,epoch:number,f1:number,sd:number}
declare const DB:{groups:any[],pre:any,best:number}
const fields=['revenue','net_income','assets','current_assets','current_liabilities','liabilities','inventory','receivables','long_debt','gross_profit','retained_earnings','ebit']
const labels=['Выручка','Чистая прибыль','Активы','Оборотные активы','Краткосрочные обязательства','Все обязательства','Запасы','Дебиторская задолженность','Долгосрочный долг','Валовая прибыль','Нераспределённая прибыль','EBIT (до процентов и налогов)']
const names=['Рентабельность продаж','Рентабельность активов','Оборачиваемость активов',
'Текущая ликвидность','Обязательства / активы','Оборотный капитал / активы',
'Запасы / активы','Дебиторская задолженность / активы','Долгосрочный долг / активы',
'Валовая маржа','Нераспределённая прибыль / активы','EBIT / активы']
function num(s:string){
 const v=s.replace(/[\s\u00a0]/g,'').replace(',','.').replace('−','-').replace(/^\((.*)\)$/,'-$1')
 return /^[-+]?\d+(\.\d+)?$/.test(v)?Number(v):NaN
}
function ratios(values:string[],validate=true){
 const a=values.map(num),[r,p,t,c,b,d,inv,ar,debt,gross,re,ebit]=a
 if(a.length!==12||!a.every(Number.isFinite))throw Error('Заполните все 12 полей числами.')
 if(validate&&(t<=0||c<0||b<0||d<0||c>t||b>d))
   throw Error('Проверьте баланс. Активы должны быть положительными, части баланса не могут превышать итоги.')
 return [r>0?p/r:null,p/t,r/t,b>0?c/b:null,d/t,(c-b)/t,inv/t,ar/t,debt/t,
         r>0?gross/r:null,re/t,ebit/t]
}
// The first block always represents the latest report.
function predict(history:string[][],m:Model,validate=true){
 const width=m.shape[0],years=Math.ceil(width/12)
 if(history.length<years)throw Error('Недостаточно годовых отчётов.')
 const raw=history.slice(0,years).flatMap((values,i)=>{
   try{return ratios(values,validate)}
   catch(e){throw Error('Год '+(i+1)+'. '+e.message)}
 }).slice(0,width)
 let x=raw.map((v,i)=>{
   const q=DB.pre.parameters[Math.floor(i/12)][DB.pre.features[i%12]]
   return (Math.min(q.upper,Math.max(q.lower,v??q.median))-q.mean)/q.scale
 })
 for(let i=0;i<m.weights.length;i+=2){
   const w=m.weights[i]
   x=m.weights[i+1].map((bias:number,j:number)=>{
     const z=x.reduce((s,v,k)=>s+v*w[k][j],bias)
     return i===m.weights.length-2?1/(1+Math.exp(-z)):Math.max(0,z)
   })
 }
 return {raw,score:x[0],flag:x[0]>=m.threshold}
}
function csv(text:string){
 const lines=text.trim().split(/\r?\n/),sep=lines[0].includes(';')?';':','
 const cells=(s:string)=>s.split(sep).map(v=>v.trim().replace(/^"|"$/g,''))
 const head=cells(lines.shift()!).map(s=>s.toLowerCase())
 const ids=fields.map((f,i)=>head.findIndex(h=>h===f||h===labels[i].toLowerCase()))
 if(ids.includes(-1)||!lines.length)throw Error('Проверьте заголовок и строки по образцу CSV.')
 const groups=new Map<string,any[]>()
 if(!head.includes('year')||!head.includes('company_id'))throw Error('Нужны столбцы company_id и year.')
 lines.filter(s=>s.trim()).forEach((line,i)=>{
   const a=cells(line),id=a[head.indexOf('company_id')],year=a[head.indexOf('year')]
   if(!id||!/^(?:[123]|\d{4})$/.test(year)||a.length!==head.length)throw Error('Проверьте строку '+(i+2))
   if(!groups.has(id))groups.set(id,[])
   groups.get(id).push({year:year.length===1?1-Number(year):+year,values:ids.map(j=>a[j])})
 })
 return Array.from(groups,([id,records])=>({id,records:records.sort((a,b)=>b.year-a.year)}))
}
function runBatch(records:any[],m:Model){
 const n=m.shape[0]/12
 if(records.some(r=>r.year<=0)&&records.some(r=>r.year>0))throw Error('Не смешивайте номера и календарные годы')
 if(records[0].year<0)throw Error('Отсутствует год 1')
 if(new Set(records.map(r=>r.year)).size!==records.length)throw Error('Повтор года')
 if(records.length<n||records.slice(0,n).some((r,i)=>r.year!==records[0].year-i))
   throw Error('Нужны последовательные годы: '+n)
 return predict(records.map(r=>r.values),m)
}
