declare const React:any,ReactDOM:any
const {useState}=React
const fmt=(x:number,n=2)=>x.toFixed(n).replace('.',',')
const pct=(x:number)=>fmt(x*100)+' %'
function download(s:string,name:string){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff',s],{type:'text/csv'}))
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function Chart({m}:{m:Model}){
 const low=Math.min(...m.curve.flat()),high=Math.max(...m.curve.flat())
 const y=(v:number)=>160-135*(v-low)/(high-low)
 return <section><h2>Потери по эпохам · 80 эпох</h2><p><b>Обучение</b>　<span>Валидация</span>　 Лучшая эпоха {m.epoch}</p>
 <svg viewBox="0 0 540 190">{[low,(low+high)/2,high].map(v=><g key={v}><text x="0" y={y(v)+4}>{fmt(v,3)}</text><path d={'M52 '+y(v)+'h480'} stroke="#dce4ec"/></g>)}
 <path d={'M'+(52+6*(m.epoch-1))+' 20v140'} stroke="#8495ae" strokeDasharray="4"/>
 {[0,1].map(j=><polyline key={j} stroke={j?'#d37533':'#1267bb'} strokeWidth="2" fill="none" points={m.curve.map((v,i)=>[52+i*6,y(v[j])].join(',')).join(' ')}/>)}
 {[1,20,40,60,80].map(i=><text key={i} x={48+(i-1)*6} y="182">{i}</text>)}</svg></section>
}
function App(){
 const [tab,T]=useState(0),[n,N]=useState(DB.best),[idx,I]=useState(DB.groups[DB.best].winner)
 const [history,H]=useState(demo[0].values),[slot,S]=useState(0)
 const [message,M]=useState(''),[batch,B]=useState([]),[origin,O]=useState(demo[0].id),[files,Files]=useState(['','',''])
 const [example,Example]=useState(true),[batchMsg,BM]=useState('')
 const group=DB.groups[n],m=group.models[idx],test=m.test
 const period=(j:number)=>'Год '+(j+1)
 const rangeLabel=(count:number)=>count===1?'Год 1':'Годы 1–'+count
 const [calculation,save]=useState(null)
 const current=calculation?.history===history&&calculation?.model===m
 const result=current?calculation.result:null
 const error=current?calculation.error:''
 function calculate(){
   try{
     const result=predict(history,m)
     save({history,model:m,result})
     Review(false);M('')
   }catch(e){save({history,model:m,error:e.message})}
 }
 const blank=()=>[empty(),empty(),empty()]
 function changePeriod(i:number){save(null);N(i);I(DB.groups[i].winner);S(0)}
 function V(a:string[]){H(prev=>(example?blank():prev).map((r,j)=>slot===j?a:r))}
 const rows=batch.map(({id,records})=>{
   const range=records.length<n?'—':rangeLabel(n)
   try{const p=runBatch(records,m);return [id,range,pct(p.score),p.flag?'Повышенный':'Ниже порога']}
   catch(e){return [id,range,'—',e.message]}
 })
 const [mode,Mode]=useState('auto'),[busy,Busy]=useState(false),[review,Review]=useState(false)
 const [evidence,storeEvidence]=useState([[],[],[]]),[status,Status]=useState(''),task=React.useRef(null)
 const sources=evidence[slot]
 function Sources(rows:string[]){storeEvidence(prev=>prev.map((r,i)=>i===slot?rows:r))}
 function resetImport(){
   task.current?.abort();task.current=null;Busy(false);Review(false);M('')
 }
 async function checkAI(){
   const ctl=new AbortController()
   const timer=setTimeout(()=>ctl.abort(),4000)
   Status('Проверка…')
   try{await available(ctl.signal);Status('Модель доступна в Ollama')}
   catch(e){Status(e instanceof TypeError||ctl.signal.aborted?'Нет связи с Ollama. Запустите Start-Qwen.command.':e.message)}
   finally{clearTimeout(timer)}
 }
 async function upload(f:File,group:boolean){
  if(!f)return
  if(!group)resetImport()
  const ctl=new AbortController()
  task.current=ctl;Busy(true);(group?BM:M)('Чтение файла…')
  if(!group){Sources([]);V(empty());Example(false);Files(prev=>prev.map((name,j)=>j===slot?f.name:name));O('Документы')}
  let timer
  try{
   if(f.size>60000000)throw Error('Размер файла превышает 60 МБ.')
   if(group){B(csv(await f.text()));BM(f.name);return}
   const lines=await documentLines(f)
   if(ctl.signal.aborted)return
   const rows=statementRows(lines)
   const tableMode=rows.filter(r=>r.key>=0).length>=4||lines.length>300||rows.length>0&&lines.some(l=>l.includes('|'))
   const rules=resolveRows(rows)
   const fallback=rules.values
   let evidenceRows=rules.sources
   let a=fallback,source='Шаблоны'
   if(mode!=='rules'){
     try{
       timer=setTimeout(()=>ctl.abort(),5000)
       await available(ctl.signal)
       clearTimeout(timer)
       timer=setTimeout(()=>ctl.abort(),180000)
       const progress=(s:string)=>{if(task.current===ctl)M(s)}
       const parsed=tableMode?await readStatementAI(rows,ctl.signal,progress):await extractAI(lines,ctl.signal,progress)
       if(task.current!==ctl)return
       a=parsed.values;source='Qwen2.5 1.5B'
       if(mode==='auto')a=a.map((value,i)=>{
         // Prefer an unambiguous statement or calculation over an unrelated AI guess.
         if(!fallback[i]||value===fallback[i])return value
         parsed.sources[i]='Шаблон · '+rules.sources[i]
         source='Qwen2.5 1.5B и шаблоны'
         return fallback[i]
       })
       evidenceRows=parsed.sources
       Status('Модель доступна в Ollama')
     }catch(e){
       if(task.current!==ctl)return
       const why=ctl.signal.aborted?'Время ожидания истекло.':e instanceof TypeError?'Нет связи с Ollama. Запустите Start-Qwen.command.':e.message
       Status(why)
       if(mode==='ai')throw Error(why+' Повторите загрузку или выберите «Шаблоны».')
       source='Шаблоны (резервный режим)'
     }
   }
   Sources(evidenceRows)
   V(a);Review(true)
  M(source+' · заполнено '+a.filter(Boolean).length+' из 12. Проверьте год, знаки и единицы в разделе «Строки документа» под таблицей.'+(a.some(v=>!v)?' Заполните пропуски.':''))
  }catch(e){if(task.current===ctl){(group?BM:M)(e.message);if(group)B([])}}
  finally{clearTimeout(timer);if(task.current===ctl){task.current=null;Busy(false)}}
 }
 const file=(g:boolean)=><label className="upload">{g?'Выбрать CSV':'Загрузить отчёт'}<input type="file" disabled={busy} accept={g?'.csv':'.pdf,.docx,.xlsx,.html,.htm,.txt'} onChange={e=>{upload(e.target.files[0],g);e.target.value=''}}/></label>
 return <><header><nav><strong>Фин<span>Модель</span></strong>{['Анализ компании','Пакетный анализ','Исследование'].map((s,i)=><button key={i} className={tab===i?'on':''} disabled={busy} onClick={()=>{T(i);if(!review)M('')}}>{s}</button>)}</nav></header>
 <main><div className="top"><h1>{['Оценка риска банкротства','Проверка компаний','Сравнение архитектур'][tab]}</h1>
 <select aria-label="Структура сети" value={idx} onChange={e=>{save(null);I(+e.target.value)}}>{group.models.map((a,i)=><option key={i} value={i}>MLP-{i+1}　{a.shape.join(' → ')}{i===group.winner?'　★ выбор по F1':''}</option>)}</select></div>
 <div className="periods">{[1,2,3].map(i=><button key={i} disabled={busy} className={n===i?'active':''} onClick={()=>changePeriod(i)}>{i} {i===1?'год':'года'} · {i*12} входов</button>)}
 <small>Год 1 — последний отчёт, год 2 — предыдущий, год 3 — самый ранний.</small></div>
 {tab===0?<><div className="grid"><section><div className="line"><h2>Финансовые показатели</h2></div>
 <div className="line"><select aria-label="Год загрузки" disabled={busy} value={slot} onChange={e=>{S(+e.target.value)}}>{Array.from({length:n},(_,i)=><option key={i} value={i}>{period(i)}</option>)}</select>{file(false)}</div>
 <div className="extract"><label>Чтение отчёта <select aria-label="Способ извлечения" disabled={busy} value={mode} onChange={e=>{Mode(e.target.value);Status('')}}>
 <option value="auto">Авто · Qwen или шаблоны</option><option value="ai">Qwen2.5 1.5B</option><option value="rules">Шаблоны</option></select></label>
 {mode!=='rules'&&<button disabled={busy} onClick={checkAI}>Проверить Qwen</button>}</div>
 {mode!=='rules'&&<small>{status||(location.protocol==='file:'?'Для Qwen запустите Start-Qwen.command. Сейчас доступны шаблоны.':'Текст обрабатывается локально через Ollama. В автоматическом режиме при ошибке используются шаблоны.')}</small>}
 <p aria-live="polite">{origin}　{message||'Загрузите исходный отчёт за выбранный год.'}</p>
 {busy&&<button onClick={()=>{resetImport();O('');M('Чтение отменено.')}}>Отменить</button>}
 <div className="entry"><table><thead><tr><th>Показатель</th>{history.slice(0,n).map((r,j)=><th key={j} title={files[j]}>{period(j)}{files[j]?' ✓':''}</th>)}</tr></thead>
 <tbody>{labels.map((s,i)=><tr key={s}><td>{s}</td>{history.slice(0,n).map((r,j)=><td key={j}><input aria-label={s+' '+period(j)} disabled={busy} placeholder={files[j]&&!busy?'Ввести':''} value={r[i]} inputMode="decimal" onChange={e=>{
 const val=e.target.value
 storeEvidence(prev=>prev.map((row,k)=>k===j&&row.length?row.map((v,h)=>h===i?'Введено вручную':v):row))
 H(history.map((a,k)=>j===k?a.map((x,h)=>i===h?val:x):a));O('Ручной ввод');M('')
 }}/></td>)}</tr>)}</tbody></table></div>
 {files.some(Boolean)&&<small>{files.slice(0,n).map((f,i)=>f?period(i)+' · '+f:'').filter(Boolean).join(' / ')}</small>}
 {sources.length>0&&<details open={review&&history[slot].some(v=>!v)}><summary>Строки документа · {period(slot)}</summary>{labels.map((s,i)=><p key={i}>{s} — {sources[i]||'не найдено, введите вручную'}</p>)}</details>}
 <button className="confirm" disabled={busy} onClick={calculate}>Рассчитать финансовые показатели</button>
 {error&&<p role="alert">{error}</p>}
 <div className="line"><b>Примеры</b>{demo.map(d=><button key={d.id} onClick={()=>{resetImport();storeEvidence([[],[],[]]);save(null);H(d.values);Example(true);S(0);Files(['','','']);O(d.id)}}>{d.id}</button>)}<button onClick={()=>{resetImport();storeEvidence([[],[],[]]);save(null);H(blank());Example(false);Files(['','','']);O('');S(0)}}>Очистить</button></div>
 <p></p><small>PDF с текстом, DOCX, XLSX, HTML или TXT. До 60 МБ. Для сканов требуется распознавание текста.</small></section>
 <section className="dark"><h2>MLP-{idx+1} · {m.shape.join(' → ')}</h2>{busy?<p>Идёт обработка документа…</p>:result?<><div className={result.flag?'warn':'ok'}>{result.flag?'Повышенный риск':'Оценка ниже порога'}</div>
 <div className="big">{pct(result.score)}</div><div className="bar"><i style={{width:pct(result.score).replace(',','.').replace(' ','')}}/><em style={{left:m.threshold*100+'%'}}/></div>
 <p>Порог модели　{pct(m.threshold)}</p><div className="line">Класс «без банкротства»<b>{pct(1-result.score)}</b></div>
 <p>Это учебная оценка без калибровки вероятностей.</p>
 <h2>Сравнение по длине истории</h2><p>Для каждого периода взята лучшая по валидации структура.</p>
 {DB.groups.slice(1,n+1).map((g,j)=>{
 const best=g.models[g.winner],p=predict(history,best)
 return <div key={j} className="line compare"><div>{rangeLabel(j+1)} · MLP-{g.winner+1}<small>Порог {pct(best.threshold)}</small></div><b style={{color:p.flag?'#ffbd83':'#69d5cc'}}>{pct(p.score)}<small>{p.flag?'Повышенный':'Ниже порога'}</small></b></div>})}
 <p>Все оценки относятся к концу периода «Год 1». Меняется только длина истории.</p></>:<p aria-live="polite">{error||(review?'Сверьте суммы из отчётов и нажмите «Рассчитать финансовые показатели».':'Заполните таблицу или выберите пример и нажмите «Рассчитать финансовые показатели».')}</p>}</section></div>
 {!review&&result&&<section><h2>Расчётные коэффициенты</h2><table><thead><tr><th>Коэффициент</th>{history.slice(0,n).map((r,j)=><th key={j}>{period(j)}</th>)}</tr></thead><tbody>{names.map((s,i)=><tr key={s}><td>{s}</td>{history.slice(0,n).map((r,j)=><td key={j}>{result.raw[j*12+i]===null?'Медиана':fmt(result.raw[j*12+i],3)}</td>)}</tr>)}</tbody></table></section>}</>
 :tab===1?<section><div className="line">{file(true)}<button onClick={()=>download(['company_id,year,'+fields.join(','),...demo.flatMap(d=>d.values.map((v,i)=>[d.id,i+1,...v].join(',')))].join('\n'),'example.csv')}>Скачать образец</button>
 {!!rows.length&&<button onClick={()=>download(['Компания;Годы;Оценка;Результат',...rows.map(r=>r.map(s=>'"'+String(s).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(';'))].join('\n'),'result.csv')}>Сохранить результат</button>}</div>
 <p>CSV в UTF-8. Одна строка на компанию и год. В столбце year укажите 1 для последнего отчёта, 2 и 3 для предыдущих. Можно использовать и календарные годы. Используйте названия столбцов из образца. Разделитель — запятая или точка с запятой.</p><p>{batchMsg}</p>
 <h2>Компаний в таблице: {rows.length}</h2><table><thead><tr><th>Компания</th><th>Годы</th><th>Оценка риска</th><th>Результат</th></tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></section>
 :<><section><h2>Сравнение наборов данных</h2><p>7 101 компания с тремя последовательными отчётами. Для каждого набора показан победитель по среднему F1 на валидации.</p>
 <table><thead><tr>{['История','Входы','Лучшая сеть','F1 валидации','F1 теста','Выявлено из 116','Ложные сигналы'].map(t=><th key={t}>{t}</th>)}</tr></thead><tbody>
 {DB.groups.map((g,i)=>{const a=g.models[g.winner];return <tr key={i} className={i===n?'pick':i?'click':''} onClick={()=>i&&changePeriod(i)}>
 <td>{i?i===1?'1 год':i+' года':'Контроль · 1 год'}</td><td>{g.width}</td><td>MLP-{g.winner+1}</td><td>{fmt(a.f1,4)}</td><td>{fmt(a.test.f1,4)}</td><td>{a.test.tp}</td><td>{a.test.fp}</td></tr>})}
 </tbody></table><small>Контроль использует исходные шесть коэффициентов. Тестовые метрики относятся к одному запуску с медианным F1 на валидации.</small></section>
 <section><h2>Валидация на 1 128 компаниях · {group.width} входов</h2><p>Среднее по пяти запускам. Звезда отмечает наибольший средний F1. Выберите строку для просмотра сети.</p>
 <table><thead><tr>{['Сеть','Структура','Параметры','Accuracy','Precision','Recall','F1 ± σ*','Обучение, с'].map(s=><th key={s}>{s}</th>)}</tr></thead><tbody>{group.models.map((a,i)=><tr key={i} className={i===idx?'pick':'click'} onClick={()=>{save(null);I(i)}}><td>MLP-{i+1} {group.winner===i?'★':''}</td><td>{a.shape.join(' → ')}</td><td>{a.params}</td>{['accuracy','precision','recall'].map(k=><td key={k}>{pct(a[k])}</td>)}<td>{fmt(a.f1,4)} ± {fmt(a.sd,4)}</td><td>{fmt(a.time,3)} с</td></tr>)}</tbody></table>
 <small>* Выборочное стандартное отклонение. Время одного обучения, 80 эпох.</small></section><div className="grid"><Chart m={m}/><section><h2>MLP-{idx+1} на тесте</h2><p>1 422 компании · порог {pct(m.threshold)} · F1 {fmt(test.f1,4)}</p>
 <table><thead><tr><th>Факт / прогноз</th><th>Нет</th><th>Да</th></tr></thead><tbody><tr><td>Нет банкротства</td><td>{test.tn}</td><td>{test.fp}</td></tr><tr><td>Банкротство</td><td>{test.fn}</td><td>{test.tp}</td></tr></tbody></table>
 <p>Accuracy {pct(test.accuracy)}　 Полнота {pct(test.recall)}　 Точность сигнала {pct(test.precision)}</p></section></div></>}
 </main></>
}
ReactDOM.createRoot(document.getElementById('root')).render(<App/>)
