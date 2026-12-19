from pathlib import Path
p=Path('src/import.ts')
s=Path('build/import-original/src/import.ts').read_text()
s=s[:s.index('     let y=')]+'''     lines.push('§page '+i)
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
 }else if(/\\.html?$/i.test(f.name)){
   // Inert template: no scripts, navigation or downloads from the uploaded report.
   const tpl=document.createElement('template')
   tpl.innerHTML=await f.text()
   const root=tpl.content
   root.querySelectorAll('script,style,noscript,svg,iframe,[hidden],ix\\\\:hidden,[style*="display:none"],[style*="display: none"]').forEach(e=>e.remove())
   for(const e of root.querySelectorAll('tr,h1,h2,h3,h4,p,caption')){
     if(e.closest('td,th')&&e.localName!=='tr')continue
     if(e.localName==='tr'&&e.querySelector('tr'))continue
     const cells=e.localName==='tr'?Array.from(e.children):[e]
     const row=cells.map(c=>c.textContent?.replace(/\\s+/g,' ').trim()).filter(Boolean).join(' | ')
     if(row)lines.push(row)
   }
   if(!lines.length)lines=(root.textContent||'').split(/\\r?\\n/)
'''+s[s.index(' }else if(/docx'):]
s=s.replace("!e.closest('w\\\\:tr')","!e.parentElement?.closest('w\\\\:tr')").replace(".map(e=>Array.from(e.getElementsByTagNameNS('*','t'),t=>t.textContent).join(' '))",""" .map(e=>Array.from(e.localName==='tr'?e.getElementsByTagNameNS('*','tc'):[e],c=>Array.from(c.getElementsByTagNameNS('*','t'),t=>t.textContent).join('')).join(' | '))""")
s=s.replace("const doc=await read(file.name)","lines.push('§sheet '+file.name.split('/').pop()); const doc=await read(file.name)").replace("const v=c.textContent||''","const v=c.querySelector('v')?.textContent??c.textContent??''").replace("}).join(' '))","}).join(' | '))")
s=s[:s.index('async function report(')]
s=s.replace('if(!lines.some(s=>s.trim()))','if(!lines.some(s=>s.trim()&&!s.startsWith("§")))')
p.write_text(s)
