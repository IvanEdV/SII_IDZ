from pathlib import Path
s=Path('build/before/src/app.tsx').read_text()
s=s[:s.index('const demo=')]+s[s.index('function download'):]
s=s.replace('Потери по эпохам','Потери по эпохам · 80 эпох')
s=s[:s.index(' const [tab')]+""" const [tab,T]=useState(0),[n,N]=useState(DB.best),[idx,I]=useState(DB.groups[DB.best].winner)
 const [history,H]=useState(demo[0].values),[year,Y]=useState(String(demo[0].year)),[slot,S]=useState(0)
 const [message,M]=useState(''),[batch,B]=useState([]),[origin,O]=useState(demo[0].id),[files,Files]=useState(['','',''])
 const [example,Example]=useState(true),[batchMsg,BM]=useState('')
 const group=DB.groups[n],m=group.models[idx],test=m.test
 const period=(j:number)=>String(+year-j)
 const validYear=/^[12]\\d{3}$/.test(year)&&+year>=1002
 const blank=()=>[empty(),empty(),empty()]
 function changePeriod(i:number){N(i);I(DB.groups[i].winner);S(0);Sources([])}
 function V(a:string[]){H(prev=>(example?blank():prev).map((r,j)=>slot===j?a:r))}
 let result,error
 try{
  if(!validYear)throw Error('Укажите последний отчётный год.')
  result=predict(history,m)
 }catch(e){error=e.message}
 const rows=batch.map(({id,records})=>{
   const range=records.length<n?'—':(n>1?records[n-1].year+'–':'')+records[0].year
   try{const p=runBatch(records,m);return [id,range,pct(p.score),p.flag?'Повышенный':'Ниже порога']}
   catch(e){return [id,range,'—',e.message]}
 })
"""+s[s.index(' const [mode'):]
s=s.replace('  resetImport()','  if(!group)resetImport()').replace("Busy(true);M('Чтение файла…')","Busy(true);(group?BM:M)('Чтение файла…')").replace('V(empty());O(f.name)','V(empty());Example(false);Files(prev=>prev.map((name,j)=>j===slot?f.name:name));O(\'Документы\')').replace('B(csv(await f.text()));M(f.name)','B(csv(await f.text()));BM(f.name)').replace('из 6.', 'из 12.').replace('M(e.message);if(group)B([])','(group?BM:M)(e.message);if(group)B([])')
s=s.replace("g?'Выбрать CSV':'Загрузить отчёт'","g?'Выбрать CSV':'Загрузить за '+period(slot)").replace('type="file" disabled={busy}','type="file" disabled={busy||(!g&&!validYear)}')
s=s.replace('DB.models','group.models').replace('DB.winner','group.winner')
s=s.replace(' {tab===0?<><div',''' <div className="periods">{[1,2,3].map(i=><button key={i} disabled={busy} className={n===i?'active':''} onClick={()=>changePeriod(i)}>{i} {i===1?'год':'года'} · {i*12} входов</button>)}
 <small>История до последнего отчёта включительно</small></div>
 {tab===0?<><div''')
s=s.replace('<h2>Финансовые показатели</h2>{file(false)}','''<h2>Финансовые показатели</h2><label>Последний год <input className="year" type="number" disabled={busy} min="1002" max="2999" value={year} onChange={e=>{Y(e.target.value);if(example){H(blank());Example(false);O('Ручной ввод')}}}/></label></div>
 <div className="line"><select aria-label="Год загрузки" disabled={busy} value={slot} onChange={e=>{S(+e.target.value);Sources([])}}>{Array.from({length:n},(_,i)=><option key={i} value={i}>Отчёт за {period(i)}</option>)}</select>{file(false)}''')
s=s.replace("message||'Введите суммы в одинаковых единицах.'","message||'По одному отчёту на год. Укажите все суммы в одинаковых единицах.'")
s=s[:s.index(' <div className="inputs"')]+""" <div className="entry"><table><thead><tr><th>Показатель</th>{history.slice(0,n).map((r,j)=><th key={j} title={files[j]}>{period(j)}{files[j]?' ✓':''}</th>)}</tr></thead>
 <tbody>{labels.map((s,i)=><tr key={s}><td>{s}</td>{history.slice(0,n).map((r,j)=><td key={j}><input aria-label={s+' '+period(j)} disabled={busy} value={r[i]} inputMode="decimal" onChange={e=>{
 const val=e.target.value
 H(history.map((a,k)=>j===k?a.map((x,h)=>i===h?val:x):a));O('Ручной ввод');M('')
 }}/></td>)}</tr>)}</tbody></table></div>
 {files.some(Boolean)&&<small>{files.slice(0,n).map((f,i)=>f?period(i)+' · '+f:'').filter(Boolean).join(' / ')}</small>}
 {sources.length>0&&<details><summary>Строки документа за {period(slot)}</summary>{labels.map((s,i)=><p key={i}>{s} — {sources[i]||'нет данных'}</p>)}</details>}
 {review&&<button className="confirm" disabled={!result} onClick={()=>{Review(false);M('Данные подтверждены.');Sources([])}}>Подтвердить и рассчитать</button>}
 <div className="line"><b>Примеры</b>{demo.map(d=><button key={d.id} onClick={()=>{resetImport();H(d.values);Y(String(d.year));Example(true);S(0);Files(['','','']);O(d.id)}}>{d.id}</button>)}<button onClick={()=>{resetImport();H(blank());Example(false);Files(['','','']);O('');S(0)}}>Очистить</button></div>
"""+s[s.index(' <p></p><small>PDF'):]
s=s.replace('Результат расчёта','MLP-{idx+1} · {m.shape.join(\' → \')}').replace('Оценки классов меняются при вводе данных. Это учебная модель без калибровки вероятностей.</p>', '''Это учебная оценка без калибровки вероятностей.</p>
 <h2>Сравнение по длине истории</h2><p>Для каждого периода взята лучшая по валидации структура.</p>
 {DB.groups.slice(1,n+1).map((g,j)=>{
 const best=g.models[g.winner],p=predict(history,best)
 return <div key={j} className="line compare"><div>{period(j)}{j?'–'+year:''} · MLP-{g.winner+1}<small>Порог {pct(best.threshold)}</small></div><b style={{color:p.flag?'#ffbd83':'#69d5cc'}}>{pct(p.score)}<small>{p.flag?'Повышенный':'Ниже порога'}</small></b></div>})}
 <p>Меняется глубина истории. Во всех строках оценивается одна компания на конец {year} года.</p>''')
s=s[:s.index(' <div className="big">')]+s[s.index(' <div className="big">'):]
s=s[:s.index(' {!review&&result')]+''' {!review&&result&&<section><h2>Расчётные коэффициенты</h2><table><thead><tr><th>Коэффициент</th>{history.slice(0,n).map((r,j)=><th key={j}>{period(j)}</th>)}</tr></thead><tbody>{names.map((s,i)=><tr key={s}><td>{s}</td>{history.slice(0,n).map((r,j)=><td key={j}>{result.raw[j*12+i]===null?'Медиана':fmt(result.raw[j*12+i],3)}</td>)}</tr>)}</tbody></table></section>}</>
'''+s[s.index(' :tab===1?'):]
s=s.replace("['company_id,'+fields.join(','),...demo.map((v,i)=>(i?'C_4676':'C_4586')+','+v.join(','))]","['company_id,year,'+fields.join(','),...demo.flatMap(d=>d.values.map((v,i)=>[d.id,d.year-i,...v].join(',')))]").replace("Компания;Оценка;Результат","Компания;Годы;Оценка;Результат").replace('CSV в UTF-8.', 'CSV в UTF-8. Одна строка на компанию и год. Берутся последние {n} из последовательных лет.').replace('</p><p>{message}</p>','</p><p>{batchMsg}</p>').replace('<th>Компания</th><th>Оценка','<th>Компания</th><th>Годы</th><th>Оценка')
s=s.replace('<h2>Валидация на 1 435 компаниях</h2>', '''<h2>Сравнение наборов данных</h2><p>7 101 компания с тремя последовательными отчётами. Для каждого набора показан победитель по среднему F1 на валидации.</p>
 <table><thead><tr>{['История','Входы','Лучшая сеть','F1 валидации','F1 теста','Выявлено из 116','Ложные сигналы'].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>
 {DB.groups.map((g,i)=>{const a=g.models[g.winner];return <tr key={i} className={i===n?'pick':i?'click':''} onClick={()=>i&&changePeriod(i)}>
 <td>{i?i===1?'1 год':i+' года':'Контроль · 1 год'}</td><td>{g.width}</td><td>MLP-{g.winner+1}</td><td>{fmt(a.f1,4)}</td><td>{fmt(a.test.f1,4)}</td><td>{a.test.tp}</td><td>{a.test.fp}</td></tr>})}
 </tbody></table><small>Контроль использует исходные шесть коэффициентов. Тестовые метрики относятся к одному запуску с медианным F1 на валидации.</small></section>
 <section><h2>Валидация на 1 128 компаниях · {group.width} входов</h2>''').replace("'Время'","'Обучение, с'").replace('1 794 компании','1 422 компании').replace('Полнота {pct(test.recall)}','Accuracy {pct(test.accuracy)}　 Полнота {pct(test.recall)}')
Path('src/app.tsx').write_text(s)
