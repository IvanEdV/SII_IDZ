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
     let y=Infinity
     for(const it of items)if(it.str?.trim()){
       if(Math.abs(y-it.transform[5])>3){lines.push('');y=it.transform[5]}
       lines[lines.length-1]+=' '+it.str
     }
   }
   await doc.destroy()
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
     lines=Array.from(doc.getElementsByTagNameNS('*','*')).filter(e=>e.localName==='tr'||(e.localName==='p'&&!e.closest('w\\:tr')))
       .map(e=>Array.from(e.getElementsByTagNameNS('*','t'),t=>t.textContent).join(' '))
   }else{
     const ss=z.file('xl/sharedStrings.xml')?Array.from((await read('xl/sharedStrings.xml')).querySelectorAll('si'),e=>e.textContent):[]
     for(const file of z.file(/^xl\/worksheets\/sheet\d+\.xml$/)){
       const doc=await read(file.name)
       for(const row of doc.querySelectorAll('row'))lines.push(Array.from(row.querySelectorAll('c'),c=>{
         const v=c.textContent||''
         return c.getAttribute('t')==='s'?ss[+v]:v
       }).join(' '))
     }
   }
 }else lines=(await f.text()).split(/\r?\n/)
 if(!lines.some(s=>s.trim()))throw Error('Нет текстового слоя. Для сканов требуется распознавание текста.')
 return lines
}
async function report(f:File){return templates(await documentLines(f))}
function templates(lines:string[]){
 const keys=[/выручка|revenue/i,/чистая прибыль|net income/i,/^активы|итого активов|total assets/i,
 /оборотные активы|current assets/i,/краткосрочные обязательства|current liabilities/i,
 /все обязательства|итого обязательств|total liabilities/i,/запасы|inventor/i,/дебиторская задолженность|receivables/i,
 /долгосрочн(?:ый долг|ые за[её]мные средства)|long.term debt/i,/валовая прибыль|gross profit/i,
 /нераспредел[её]нная прибыль|retained earnings/i,/\bebit\b|прибыль до (?:уплаты )?процентов и налогов/i,
 /долгосрочные обязательства/i]
 const res=['2110','2400','1600','1200','1500','','1210','1230','1410','2100','1370','','1400'].map((code,i)=>{
   for(const s of lines){
     const token=code&&s.match(new RegExp('(?:^|\\s)'+code+'(?=\\s|$)'))
     const match=token||s.trim().replace(/внеоборотные активы|non-current assets/ig,'').match(keys[i])
     if(!match)continue
     const tail=match.input!.slice(match.index!+match[0].length).trim()
     const value=tail.match(/[(−-]?\d+(?:[ \u00a0]\d{3}\b)*(?:[.,]\d+)?\)?/)
     if(value)return String(num(value[0]))
   }
   return ''
 })
 if(!res[5]&&res[4]&&res[12])res[5]=String(+(num(res[4])+num(res[12])).toPrecision(12))
 return res.slice(0,12)
}
