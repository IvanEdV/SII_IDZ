type Model={shape:number[],weights:any[],threshold:number,curve:number[][],
  test:any,params:number,time:number,epoch:number,f1:number,sd:number}
declare const DB:{models:Model[],pre:any,winner:number}
const fields=['revenue','net_income','assets','current_assets','current_liabilities','liabilities']
const labels=['Выручка','Чистая прибыль','Активы','Оборотные активы','Краткосрочные обязательства','Все обязательства']
const names=['Рентабельность продаж','Рентабельность активов','Оборачиваемость активов',
'Текущая ликвидность','Обязательства / активы','Оборотный капитал / активы']
function num(s:string){
 const v=s.replace(/[\s\u00a0]/g,'').replace(',','.').replace('−','-').replace(/^\((.*)\)$/,'-$1')
 return /^[-+]?\d+(\.\d+)?$/.test(v)?Number(v):NaN
}
function predict(values:string[],m:Model,validate=true){
 const a=values.map(num),[r,p,t,c,b,d]=a
 if(a.length!==6||!a.every(Number.isFinite))throw Error('Заполните все шесть полей числами.')
 if(validate&&(t<=0||c<0||b<0||d<0||c>t||b>d))
   throw Error('Проверьте баланс. Активы должны быть положительными, части баланса не могут превышать итоги.')
 const raw=[r>0?p/r:null,p/t,r/t,b>0?c/b:null,d/t,(c-b)/t]
 let x=raw.map((v,i)=>{
   const q=DB.pre.parameters[DB.pre.features[i]]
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
 return lines.filter(s=>s.trim()).map((line,i)=>{
   const a=cells(line)
   return {id:a[head.indexOf('company_id')]||String(i+1),values:ids.map(j=>a[j]??'')}
 })
}
