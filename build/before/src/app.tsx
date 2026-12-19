declare const React:any,ReactDOM:any
const {useState}=React
const fmt=(x:number,n=2)=>x.toFixed(n).replace('.',',')
const pct=(x:number)=>fmt(x*100)+' %'
const demo=[['134.049','-24.859','198.95','27.402','281.909','282.023'],['8782','501','11500','7118','3206','6110']]
function download(s:string,name:string){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff',s],{type:'text/csv'}))
 a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function Chart({m}:{m:Model}){
 const low=Math.min(...m.curve.flat()),high=Math.max(...m.curve.flat())
 const y=(v:number)=>160-135*(v-low)/(high-low)
 return <section><h2>Потери по эпохам</h2><p><b>Обучение</b>　<span>Валидация</span>　 Лучшая эпоха {m.epoch}</p>
 <svg viewBox="0 0 540 190">{[low,(low+high)/2,high].map(v=><g key={v}><text x="0" y={y(v)+4}>{fmt(v,3)}</text><path d={'M52 '+y(v)+'h480'} stroke="#dce4ec"/></g>)}
 <path d={'M'+(52+6*(m.epoch-1))+' 20v140'} stroke="#8495ae" strokeDasharray="4"/>
 {[0,1].map(j=><polyline key={j} stroke={j?'#d37533':'#1267bb'} strokeWidth="2" fill="none" points={m.curve.map((v,i)=>[52+i*6,y(v[j])].join(',')).join(' ')}/>)}
 {[1,20,40,60,80].map(i=><text key={i} x={48+(i-1)*6} y="182">{i}</text>)}</svg></section>
}
function App(){
 const [tab,T]=useState(0),[idx,I]=useState(DB.winner),[v,V]=useState(demo[0]),
 [message,M]=useState(''),[batch,B]=useState([]),[origin,O]=useState('C_4586 · 2009')
 const m=DB.models[idx],test=m.test
 let result,error
 try{result=predict(v,m)}catch(e){error=e.message}
 const rows=batch.map(({id,values})=>{
   try{return [id,pct(predict(values,m).score),predict(values,m).flag?'Повышенный':'Ниже порога']}
   catch(e){return [id,'—',e.message]}
 })
 const [mode,Mode]=useState('auto'),[busy,Busy]=useState(false),[review,Review]=useState(false)
 const [sources,Sources]=useState([]),[status,Status]=useState(''),task=React.useRef(null)
 function resetImport(){
   task.current?.abort();task.current=null;Busy(false);Review(false);Sources([]);M('')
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
  resetImport()
  const ctl=new AbortController()
  task.current=ctl;Busy(true);M('Чтение файла…')
  if(!group){V(empty());O(f.name)}
  let timer
  try{
   if(f.size>15000000)throw Error('Размер файла превышает 15 МБ.')
   if(group){B(csv(await f.text()));M(f.name);return}
   const lines=await documentLines(f)
   if(ctl.signal.aborted)return
   const fallback=templates(lines)
   let a=fallback,source='Шаблоны'
   if(mode!=='rules'){
     try{
       timer=setTimeout(()=>ctl.abort(),5000)
       await available(ctl.signal)
       clearTimeout(timer)
       timer=setTimeout(()=>ctl.abort(),180000)
       const parsed=await extractAI(lines,ctl.signal,s=>{if(task.current===ctl)M(s)})
       if(task.current!==ctl)return
       a=parsed.values;source='Qwen2.5 1.5B'
       if(mode==='auto')a=a.map((value,i)=>{
         if(value||!fallback[i])return value
         parsed.sources[i]='По шаблону · сверьте с документом'
         source='Qwen2.5 1.5B и шаблоны'
         return fallback[i]
       })
       Sources(parsed.sources)
       Status('Модель доступна в Ollama')
     }catch(e){
       if(task.current!==ctl)return
       const why=ctl.signal.aborted?'Время ожидания истекло.':e instanceof TypeError?'Нет связи с Ollama. Запустите Start-Qwen.command.':e.message
       Status(why)
       if(mode==='ai')throw Error('Выберите режим «Шаблоны» или повторите загрузку после запуска Ollama.')
       source='Шаблоны (резервный режим)'
     }
   }
   V(a);Review(true)
   M(source+' · заполнено '+a.filter(Boolean).length+' из 6. Сверьте период и приведите все суммы к одной единице.')
  }catch(e){if(task.current===ctl){M(e.message);if(group)B([])}}
  finally{clearTimeout(timer);if(task.current===ctl){task.current=null;Busy(false)}}
 }
 const file=(g:boolean)=><label className="upload">{g?'Выбрать CSV':'Загрузить отчёт'}<input type="file" disabled={busy} accept={g?'.csv':'.pdf,.docx,.xlsx,.txt'} onChange={e=>{upload(e.target.files[0],g);e.target.value=''}}/></label>
 return <><header><nav><strong>Фин<span>Модель</span></strong>{['Анализ компании','Пакетный анализ','Исследование'].map((s,i)=><button key={i} className={tab===i?'on':''} disabled={busy} onClick={()=>{T(i);if(!review)M('')}}>{s}</button>)}</nav></header>
 <main><div className="top"><h1>{['Оценка риска банкротства','Проверка компаний','Сравнение архитектур'][tab]}</h1>
 <select aria-label="Структура сети" value={idx} onChange={e=>I(+e.target.value)}>{DB.models.map((a,i)=><option key={i} value={i}>MLP-{i+1}　{a.shape.join(' → ')}{i===DB.winner?'　★ выбор по F1':''}</option>)}</select></div>
 {tab===0?<><div className="grid"><section><div className="line"><h2>Финансовые показатели</h2>{file(false)}</div>
 <div className="extract"><label>Чтение отчёта <select aria-label="Способ извлечения" disabled={busy} value={mode} onChange={e=>{Mode(e.target.value);Status('')}}>
 <option value="auto">Авто · Qwen или шаблоны</option><option value="ai">Qwen2.5 1.5B</option><option value="rules">Шаблоны</option></select></label>
 {mode!=='rules'&&<button disabled={busy} onClick={checkAI}>Проверить Qwen</button>}</div>
 {mode!=='rules'&&<small>{status||(location.protocol==='file:'?'Для Qwen запустите Start-Qwen.command. Сейчас доступны шаблоны.':'Текст обрабатывается локально через Ollama. В автоматическом режиме при ошибке используются шаблоны.')}</small>}
 <p aria-live="polite">{origin}　{message||'Введите суммы в одинаковых единицах.'}</p>
 {busy&&<button onClick={()=>{resetImport();O('');M('Чтение отменено.')}}>Отменить</button>}
 <div className="inputs">{labels.map((s,i)=><label key={s}>{s}<input disabled={busy} value={v[i]} inputMode="decimal" onChange={e=>{V(v.map((x,j)=>i===j?e.target.value:x));if(!review){O('Ручной ввод');M('')}}}/>{sources.length>0&&<small className="source">{sources[i]||'Проверьте и заполните вручную'}</small>}</label>)}</div>
 {review&&<button className="confirm" disabled={!result} onClick={()=>{Review(false);M('Данные подтверждены.');Sources([])}}>Подтвердить и рассчитать</button>}
 <div className="line"><b>Примеры</b>{['C_4586','C_4676'].map((s,i)=><button key={s} onClick={()=>{resetImport();V(demo[i]);O(s+(i?' · 2015':' · 2009'));M('')}}>{s}</button>)}<button onClick={()=>{resetImport();V(fields.map(()=>''));O('');M('')}}>Очистить</button></div>
 <p></p><small>PDF с текстом, DOCX, XLSX или TXT. До 15 МБ. Для сканов требуется распознавание текста.</small></section>
 <section className="dark"><h2>Результат расчёта</h2>{busy?<p>Идёт обработка документа…</p>:review?<p>{error||"Проверьте извлечённые значения и подтвердите расчёт."}</p>:result?<><div className={result.flag?'warn':'ok'}>{result.flag?'Повышенный риск':'Оценка ниже порога'}</div>
 <div className="big">{pct(result.score)}</div><div className="bar"><i style={{width:pct(result.score).replace(',','.').replace(' ','')}}/><em style={{left:m.threshold*100+'%'}}/></div>
 <p>Порог модели　{pct(m.threshold)}</p><div className="line">Класс «без банкротства»<b>{pct(1-result.score)}</b></div>
 <p>Оценки классов меняются при вводе данных. Это учебная модель без калибровки вероятностей.</p></>:<p>{error}</p>}</section></div>
 {!review&&result&&<section><h2>Расчётные коэффициенты</h2><div className="ratios">{names.map((s,i)=><div key={s}>{s}<b>{result.raw[i]===null?'Медиана':fmt(result.raw[i],3)}</b></div>)}</div></section>}</>
 :tab===1?<section><div className="line">{file(true)}<button onClick={()=>download(['company_id,'+fields.join(','),...demo.map((v,i)=>(i?'C_4676':'C_4586')+','+v.join(','))].join('\n'),'example.csv')}>Скачать образец</button>
 {!!rows.length&&<button onClick={()=>download(['Компания;Оценка;Результат',...rows.map(r=>r.map(s=>'"'+String(s).replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(';'))].join('\n'),'result.csv')}>Сохранить результат</button>}</div>
 <p>CSV в UTF-8. Используйте названия столбцов из образца. Разделитель — запятая или точка с запятой.</p><p>{message}</p>
 <h2>Компаний в таблице: {rows.length}</h2><table><thead><tr><th>Компания</th><th>Оценка риска</th><th>Результат</th></tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></section>
 :<><section><h2>Валидация на 1 435 компаниях</h2><p>Среднее по пяти запускам. Звезда отмечает наибольший средний F1. Выберите строку для просмотра сети.</p>
 <table><thead><tr>{['Сеть','Структура','Параметры','Accuracy','Precision','Recall','F1 ± σ*','Время'].map(s=><th key={s}>{s}</th>)}</tr></thead><tbody>{DB.models.map((a,i)=><tr key={i} className={i===idx?'pick':'click'} onClick={()=>I(i)}><td>MLP-{i+1} {DB.winner===i?'★':''}</td><td>{a.shape.join(' → ')}</td><td>{a.params}</td>{['accuracy','precision','recall'].map(k=><td key={k}>{pct(a[k])}</td>)}<td>{fmt(a.f1,4)} ± {fmt(a.sd,4)}</td><td>{fmt(a.time,3)} с</td></tr>)}</tbody></table>
 <small>* Выборочное стандартное отклонение. Время одного обучения, 80 эпох.</small></section><div className="grid"><Chart m={m}/><section><h2>MLP-{idx+1} на тесте</h2><p>1 794 компании · порог {pct(m.threshold)} · F1 {fmt(test.f1,4)}</p>
 <table><thead><tr><th>Факт / прогноз</th><th>Нет</th><th>Да</th></tr></thead><tbody><tr><td>Нет банкротства</td><td>{test.tn}</td><td>{test.fp}</td></tr><tr><td>Банкротство</td><td>{test.fn}</td><td>{test.tp}</td></tr></tbody></table>
 <p>Полнота {pct(test.recall)}　 Точность сигнала {pct(test.precision)}</p></section></div></>}
 <footer>ЛГТУ　/　Системы искусственного интеллекта　 /　 Тема № 10　　 Данные обрабатываются локально</footer></main></>
}
ReactDOM.createRoot(document.getElementById('root')).render(<App/>)
