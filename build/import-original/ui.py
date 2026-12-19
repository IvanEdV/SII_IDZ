from pathlib import Path
p=Path('src/app.tsx')
s=Path('build/import-original/src/app.tsx').read_text()
s=s.replace("Review(false);M('');Sources([])","Review(false);M('')").replace('S(0);Sources([])','S(0)').replace('S(+e.target.value);Sources([])','S(+e.target.value)')
s=s.replace('const [sources,Sources]=useState([])','const [evidence,storeEvidence]=useState([[],[],[]])').replace(' function resetImport(){',''' const sources=evidence[slot]
 function Sources(rows:string[]){storeEvidence(prev=>prev.map((r,i)=>i===slot?rows:r))}
 function resetImport(){''').replace("Review(false);Sources([]);M('')","Review(false);M('')")
s=s.replace('resetImport();save(null)','resetImport();storeEvidence([[],[],[]]);save(null)')
s=s.replace('if(!group){V(empty());','if(!group){Sources([]);V(empty());')
s=s.replace('const fallback=templates(lines)',"""const rows=statementRows(lines)
   const tableMode=rows.filter(r=>r.key>=0).length>=4||lines.length>300
   const rules=resolveRows(rows)
   const fallback=rules.values
   let evidenceRows=rules.sources""")
s=s.replace('const parsed=await extractAI(lines,ctl.signal,s=>{if(task.current===ctl)M(s)})',"""const progress=(s:string)=>{if(task.current===ctl)M(s)}
       const parsed=tableMode?await readStatementAI(rows,ctl.signal,progress):await extractAI(lines,ctl.signal,progress)""")
s=s.replace("parsed.sources[i]='По шаблону · сверьте с документом'","parsed.sources[i]='Шаблон · '+rules.sources[i]").replace('Sources(parsed.sources)','evidenceRows=parsed.sources').replace("if(mode==='ai')throw Error('Выберите режим «Шаблоны» или повторите загрузку после запуска Ollama.')","if(mode==='ai')throw Error(why+' Поля не заполнены. Повторите загрузку или выберите «Шаблоны».')")
s=s.replace('   V(a);Review(true)',"""   Sources(evidenceRows)
   V(a);Review(true)""")
s=s.replace('15000000','60000000').replace('15 МБ','60 МБ').replace('.xlsx,.txt','.xlsx,.html,.htm,.txt').replace('DOCX, XLSX или TXT','DOCX, XLSX, HTML или TXT')
s=s.replace('{sources.length>0&&<details>',"{sources.length>0&&<details open={review&&history[slot].some(v=>!v)}>").replace("s} — {sources[i]||'нет данных'","s} — {sources[i]||'не найдено, введите вручную'")
s=s.replace('disabled={busy} value={r[i]}','disabled={busy} placeholder={files[j]&&!busy?\'Ввести\':\'\'} value={r[i]}')
s=s.replace("const val=e.target.value","const val=e.target.value\n storeEvidence(prev=>prev.map((row,k)=>k===j&&row.length?row.map((v,h)=>h===i?'Введено вручную':v):row))")
s=s.replace('По одному отчёту на год. Укажите все суммы в одинаковых единицах.', 'Загрузите исходный отчёт за выбранный год. Для сравнения за несколько лет загрузите по одному файлу на год. Сверьте суммы и единицы.')
s=s.replace("Сверьте период и приведите все суммы к одной единице.","Сверьте год, знаки и единицы по строкам документа. Пустые поля заполните вручную.")
p.write_text(s)
