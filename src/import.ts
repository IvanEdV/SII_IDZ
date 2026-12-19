declare const fflate:any,PDF:string,WORKER:string
const xml=(s:string)=>new DOMParser().parseFromString(s,'application/xml')
async function documentLines(f:File){
 let lines:string[]=[]
 if(/pdf$/i.test(f.name)){
   const url=(s:string)=>URL.createObjectURL(new Blob([s],{type:'text/javascript'}))
   const pdf=await import(url(PDF))
   pdf.GlobalWorkerOptions.workerSrc=url(WORKER)
   const doc=await pdf.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}).promise
   for(let i=1;i<=doc.numPages;i++){
     const page=await doc.getPage(i),items=(await page.getTextContent()).items
     lines.push('§page '+i)
     const groups=new Map<number,any[]>()
     for(const it of items)if(it.str?.trim()){
       const y=Math.round(it.transform[5])
       const key=[y,y-1,y+1,y-2,y+2].find(k=>groups.has(k))??y
       if(!groups.has(key))groups.set(key,[])
       groups.get(key)!.push(it)
     }
     for(const [,row] of [...groups].sort((a,b)=>b[0]-a[0])){
       let end=0,line=''
       for(const item of row.sort((a,b)=>a.transform[4]-b.transform[4])){
         const gap=item.transform[4]-end
         if(line)line+=gap>11?' | ':gap>1?' ':''
         line+=item.str.trim()
         end=item.transform[4]+item.width
       }
       lines.push(line)
     }
     page.cleanup()
   }
   await doc.destroy()
 }else if(/\.html?$/i.test(f.name)){
   // Inert template: no scripts, navigation or downloads from the uploaded report.
   const tpl=document.createElement('template')
   tpl.innerHTML=await f.text()
   const root=tpl.content
   root.querySelectorAll('script,style,noscript,svg,iframe,[hidden],ix\\:hidden,[style*="display:none"],[style*="display: none"]').forEach(e=>e.remove())
   for(const e of root.querySelectorAll('tr,h1,h2,h3,h4,p,caption')){
     if(e.closest('td,th')&&e.localName!=='tr')continue
     if(e.localName==='tr'&&e.querySelector('tr'))continue
     const cells=e.localName==='tr'?Array.from(e.children):[e]
     const row=cells.map(c=>c.textContent?.replace(/\s+/g,' ').trim()).filter(Boolean).join(' | ')
     if(row)lines.push(row)
   }
   if(!lines.length)lines=(root.textContent||'').split(/\r?\n/)
 }else if(/docx|xlsx/i.test(f.name)){
   let size=0
   const files=fflate.unzipSync(new Uint8Array(await f.arrayBuffer()),{filter:entry=>{
     if(!/^(word\/document|xl\/sharedStrings|xl\/worksheets\/sheet\d+)\.xml$/.test(entry.name))return false
     size+=entry.originalSize
     if(size>40000000)throw Error('Документ слишком большой после распаковки.')
     return true
   }})
   const z={file:(n:any):any=>typeof n==="string"?files[n]:Object.keys(files).filter(k=>n.test(k)).map(name=>({name}))}
   const read=async(n:string)=>xml(fflate.strFromU8(files[n]))
   if(z.file('word/document.xml')){
     const doc=await read('word/document.xml')
     // XML prefixes vary. Read each table row once, without re-reading cell paragraphs.
     const walker=doc.createTreeWalker(doc,NodeFilter.SHOW_ELEMENT)
     const text=(node:Element)=>Array.from(node.getElementsByTagNameNS('*','t'),t=>t.textContent).join('')
     // Skip descendants of a processed row, including paragraphs in each cell.
     for(let e=walker.nextNode() as Element|null;e;){
       if(e.localName==='tr')lines.push(Array.from(e.getElementsByTagNameNS('*','tc'),text).join(' | '))
       else if(e.localName==='p')lines.push(text(e))
       else {e=walker.nextNode() as Element|null;continue}
       while(!walker.nextSibling()){
         if(!walker.parentNode()){walker.currentNode=doc;break}
       }
       e=walker.currentNode===doc?null:walker.currentNode as Element
     }
   }else{
     const ss=z.file('xl/sharedStrings.xml')?Array.from((await read('xl/sharedStrings.xml')).querySelectorAll('si'),e=>e.textContent):[]
     for(const file of z.file(/^xl\/worksheets\/sheet\d+\.xml$/)){
       lines.push('§sheet '+file.name.split('/').pop()); const doc=await read(file.name)
       for(const row of doc.querySelectorAll('row'))lines.push(Array.from(row.querySelectorAll('c'),c=>{
         const v=c.querySelector('v')?.textContent??c.textContent??''
         return c.getAttribute('t')==='s'?ss[+v]:v
       }).join(' | '))
     }
   }
 }else lines=(await f.text()).split(/\r?\n/)
 if(!lines.some(s=>s.trim()&&!s.startsWith("§")))throw Error('Нет текстового слоя. Для сканов требуется распознавание текста.')
 return lines
}
// Detect financial statements in long reports. Keep evidence for the review screen.
const reportKeys=[...fields,'long_term_liabilities','pretax','interest_expense','equity','cost_of_sales']
const rowNames=[
 /^(?:total revenue[s]?|net revenues?|net sales|sales revenue|revenue[s]?|выручка(?: от продаж)?)$/i,
 /^(?:net (?:income|loss|earnings)(?: \((?:loss|income)\))?|profit (?:or loss )?for the (?:year|period)|чистая прибыль(?: \(убыток\))?|чистый убыток|прибыль за (?:год|период))$/i,
 /^(?:итого активов|всего активов|активы|total assets|assets total)$/i,
 /^(?:итого оборотных активов|оборотные активы|total current assets|current assets)$/i,
 /^(?:(?:итого )?краткосрочные обязательства|total current liabilities|current liabilities)$/i,
 /^(?:все обязательства|обязательства всего|итого обязательств[а]?|всего обязательств|total liabilities)$/i,
 /^(?:запасы|товарно-материальные запасы|inventor(?:y|ies)(?:,? net)?)$/i,
 /^(?:(?:торговая и прочая )?дебиторская задолженность|(?:trade and other |trade |accounts )?receivables?(?:,? net.*)?)$/i,
 /^(?:долгосрочн(?:ый долг|ые (?:за[её]мные средства|кредиты и займы))|long.term (?:debt|borrowings)(?:,? net.*)?|non.current borrowings|convertible senior notes, net)$/i,
 /^(?:валовая прибыль(?: \(убыток\))?|gross (?:profit|margin|loss)(?: \(loss\))?|gross \(loss\) profit)$/i,
 /^(?:нераспредел[её]нная прибыль(?: \(непокрытый убыток\))?|непокрытый убыток|retained earnings(?: \(accumulated deficit\))?|accumulated deficit)$/i,
 /^(?:ebit|прибыль до (?:уплаты )?процентов и налогов|earnings before interest and taxes)$/i,
 /^(?:долгосрочные обязательства|total (?:non.current|long.term) liabilities)$/i,
 /^(?:(?:income|loss|profit)(?: \(loss\)| or loss)? before (?:income )?tax(?:es|ation)?|прибыль(?: \(убыток\))? до налогообложения)$/i,
 /^(?:interest expense|проценты к уплате|процентные расходы)$/i,
 /^(?:total (?:stockholders.|shareholders.) equity|total equity|итого капитал|итого собственного капитала)$/i,
 /^(?:total cost of revenue|cost of (?:goods sold|sales|revenue)|себестоимость продаж)$/i
]
const codes=['2110','2400','1600','1200','1500','','1210','1230','1410','2100','1370','','1400','2300','2330','1300','2120']
type Evidence={line:string,label:string,value:number,where:string,unit:string,year:string,rank:number,key:number}
function statementRows(lines:string[]){
 const rows:Evidence[]=[]
 let loc='',unit='',years:string[]=[],section='',age=0,sectionAge=0
 for(let idx=0;idx<lines.length;idx++){
   const line=lines[idx].replace(/[\u00a0\u202f\t]/g,' ').replace(/ +/g,' ').trim()
   if(/^§(page|sheet) /.test(line)){loc=line.replace('§page ','стр. ').replace('§sheet ','');years=[];unit='';section='';continue}
   if(!line||line.length>500)continue
   if(++sectionAge>60)section=''
   const plain=line.replace(/[|#]/g,' ').trim()
   if(plain.length<90&&/^(?:consolidated )?(?:balance sheets?|statements? of financial position|бухгалтерский баланс|отчет о финансовом положении)/i.test(plain)){section='balance';sectionAge=0}
   if(plain.length<90&&/^(?:consolidated )?(?:income statements?|statements? of (?:operations|income|earnings)|отч[её]т о финансовых результатах)/i.test(plain)){section='income';sectionAge=0}
   if(plain.length<90&&/^(?:consolidated )?(?:statements? of (?:cash flows|changes)|cash flows|отч[её]т о движении)/i.test(plain)){section='cash';sectionAge=0}
   const scale=plain.match(/(?:in |в |^|\()((?:thousands?|millions?|billions?|млн|тыс\.?|млрд)(?: (?:руб\.?|USD|EUR))?)/i)
   if(scale&&line.length<125)unit=scale[1]
   const ys=plain.match(/\b(?:19|20)\d{2}\b/g)||[]
   if(ys.length>=2&&line.length<160&&!/\d,\d{3}/.test(line)&&!/[а-я]{12,}/i.test(plain)){
     years=ys;age=0;continue
   }
   if(++age>75)years=[]
   if(!/\d/.test(line))continue
   const ru=/[а-яё]/i.test(line)||/^ebit\b/i.test(line)&&lines.some(v=>/[а-яё]/i.test(v))
   let code=ru?line.match(/(?:^|[\s|])(2110|2400|1600|1200|1500|1210|1230|1410|2100|1370|1400|2300|2330|1300|2120)(?=[\s|])/):null
   if(code){
     const before=line.slice(0,code.index).replace(/[|:]/g,' ').trim()
     const known=rowNames.findIndex(r=>r.test(before))
     if(known>=0&&known!==codes.indexOf(code[1]))code=null
   }
   let label='',tail='',key=-1
   const cells=line.split(/\s*\|+\s*/).filter(Boolean)
   if(code&&/[а-яё]/i.test(line.slice(0,code.index))){
     key=codes.indexOf(code[1]);label=line.slice(0,code.index).replace(/\|/g,' ').trim()+' '+code[1]
     tail=line.slice(code.index!+code[0].length)
   }else{
     let start=cells.findIndex(c=>/[a-zа-яё]/i.test(c))
     if(start<0)continue
     const cell=cells[start]
     if(cells.length>start+1&&!/^[\d$() .,-]+$/.test(cell)&&!/\d$/.test(cell.replace(/net of allowance.*/i,''))){
       label=cell;tail=cells.slice(start+1).join(' | ')
     }else{
       const split=cell.search(/\s+(?=[($−\d-])/)
       if(split<0)continue
       label=cell.slice(0,split);tail=[cell.slice(split),...cells.slice(start+1)].join(' | ')
     }
     label=label.replace(/[:*]+$/,'').replace(/\s+\(\d+\)$/,'').trim()
     key=rowNames.findIndex(r=>r.test(label))
     if(key<0&&/^debt$/i.test(label)&&section==='balance')key=8
   }
   if(!label||label.length>160||/%/.test(tail)&&!tail.includes('|'))continue
   if(key<0&&!/(?:profit|revenue|income|receivables|borrowings|liabilities|earnings|inventor|debt|equity|assets|sales|выруч|актив|прибыл|задолжен|запас|за[её]м|обязательств|процент|капитал)/i.test(label))continue
   if(section==='cash'&&[6,7,8].includes(key))continue
   if(/^[ |]*[—–-](?:[ |]|$)/.test(tail)&&!tail.includes('|'))continue
   // Accounting tables may place the closing parenthesis in a separate cell.
   const parts=tail.replace(/[$€₽]/g,'').replace(/(\([\d.,\s]+)\|\s*\)/g,'$1)').replace(/\(\s+/g,'(').replace(/\s+\)/g,')').split('|').map(v=>v.trim()).filter(Boolean)
   const nums=parts.flatMap(v=>{
     if(/%/.test(v))return []
     if(/^[—–-]$/.test(v))return [NaN]
     const raw=ru?v:v.replace(/(\d),(?=\d{3}(?:\D|$))/g,'$1')
     return (raw.match(ru?/[(−-]?\d+(?: \d{3}\b)*(?:[.,]\d+)?\)?/g:/[(−-]?\d+(?:\.\d+)?\)?/g)||[]).map(num)
   })
   if(!nums.length)continue
   let col=0,year=''
   if(years.length&&nums.length>=years.length){
     const latest=years.reduce((a,b)=>a>b?a:b)
     // Repeated years usually indicate quarterly and full-year columns. Don't guess.
     if(years.indexOf(latest)!==years.lastIndexOf(latest))continue
     col=years.indexOf(latest);year=latest
     if(nums.length===years.length+1&&nums[0]<100&&nums[0]>0)col++
   }
   if(!Number.isFinite(nums[col]))continue
   if(ru&&parts.length===1&&years.length>1&&nums.length===1&&/^[(−-]?\d+ \d{3}\)?$/.test(parts[0]))continue
   if(!year&&years.length>1&&nums.length<years.length&&nums.length>1)continue
   const rank=(code?10:0)+(year?2:0)+(section==='balance'&&[2,3,4,5,6,7,8,10,12,15].includes(key)||section==='income'&&[0,1,9,11,13,16].includes(key)?5:0)+(/^total /i.test(label)?1:0)
   rows.push({line,label,value:nums[col],where:loc||'строка '+(idx+1),unit,year,rank,key})
 }
 // Exclude older comparative tables in notes when the current statements supply a year.
 const periods=rows.filter(r=>r.year&&r.rank>=5&&[0,2,3,4,5].includes(r.key)).map(r=>r.year)
 const latest=periods.sort().pop()
 return latest&&periods.filter(y=>y===latest).length>=2?rows.filter(r=>!r.year||r.year===latest):rows
}
function resolveRows(rows:Evidence[]){
 const picks=reportKeys.map((k,i)=>{
   const list=rows.filter(r=>r.key===i).sort((a,b)=>b.rank-a.rank)
   const best=list[0]
   return best&&!list.some(r=>r.rank===best.rank&&(r.value!==best.value||r.year!==best.year))?best:null
 })
 const values=picks.map(r=>r?String(r.value):'')
 const sources=picks.map((r,i)=>r?[r.where,r.year,r.unit,r.line,'→ '+r.value].filter(Boolean).join(' · '):rows.some(t=>t.key===i)?'Несколько значений, проверьте вручную':'')
 function derive(to:number,a:number,b:number,sign:string,fn:(x:number,y:number)=>number){
   const l=picks[a],r=picks[b]
   if(values[to]||sources[to]||!l||!r||l.year&&r.year&&l.year!==r.year||l.unit.toLowerCase()!==r.unit.toLowerCase())return
   values[to]=String(+fn(l.value,r.value).toPrecision(12))
   sources[to]='Расчёт '+l.value+' '+sign+' '+r.value+' = '+values[to]+' · '+sources[a]+' / '+sources[b]
 }
 derive(5,4,12,'+',(a,b)=>a+b)
 derive(5,2,15,'−',(a,b)=>a-b)
 derive(11,13,14,'+ модуль',(a,b)=>a+Math.abs(b))
 derive(9,0,16,'− модуль',(a,b)=>a-Math.abs(b))
 return {values:values.slice(0,12),sources:sources.slice(0,12)}
}
function templates(lines:string[]){return resolveRows(statementRows(lines)).values}
async function report(f:File){return templates(await documentLines(f))}
