from pathlib import Path
import re
p=Path('src/app.tsx')
s=p.read_text().replace(',[year,Y]=useState(String(demo[0].year))','').replace('Y(String(d.year));','')
s=s[:s.index(' const period=')]+''' const period=(j:number)=>'Год '+(j+1)
 const rangeLabel=(count:number)=>count===1?'Год 1':'Годы 1–'+count
 const [calculation,save]=useState(null)
 const current=calculation?.history===history&&calculation?.model===m
 const result=current?calculation.result:null
 const error=current?calculation.error:''
 function calculate(){
   try{
     const result=predict(history,m)
     save({history,model:m,result})
     Review(false);M('');Sources([])
   }catch(e){save({history,model:m,error:e.message})}
 }
'''+s[s.index(' const blank='):]
s=s.replace('function changePeriod(i:number){N','function changePeriod(i:number){save(null);N')
s=s[:s.index(' let result,error')]+s[s.index(' const rows='):]
s=re.sub(r"const range=records.*","const range=records.length<n?'—':rangeLabel(n)",s)
s=s.replace("busy||(!g&&!validYear)","busy").replace("'Загрузить за '+period(slot)","'Загрузить отчёт'").replace('onChange={e=>I(+e.target.value)}','onChange={e=>{save(null);I(+e.target.value)}}').replace('onClick={()=>I(i)}','onClick={()=>{save(null);I(i)}}')
s=s.replace('История до последнего отчёта включительно','Год 1 — последний отчёт, год 2 — предыдущий, год 3 — самый ранний.')
s=re.sub(r'<label>Последний год .*?</label>','',s).replace('Отчёт за {period(i)}','{period(i)}').replace('Строки документа за ','Строки документа · ')
s=re.sub(r' \{review&&<button className="confirm".*', ''' <button className="confirm" disabled={busy} onClick={calculate}>Рассчитать финансовые показатели</button>
 {error&&<p role="alert">{error}</p>}''',s)
s=s.replace('resetImport();H(d.values)','resetImport();save(null);H(d.values)').replace('resetImport();H(blank())','resetImport();save(null);H(blank())')
s=s.replace(':review?<p>{error||"Проверьте извлечённые значения и подтвердите расчёт."}</p>:result?',':result?').replace('<p>{error}</p>}</section></div>',"""<p aria-live="polite">{error||(review?'Сверьте суммы из отчётов и нажмите «Рассчитать финансовые показатели».':'Заполните таблицу или выберите пример и нажмите «Рассчитать финансовые показатели».')}</p>}</section></div>""")
s=s.replace("{period(j)}{j?'–'+year:''}","{rangeLabel(j+1)}").replace('Меняется глубина истории. Во всех строках оценивается одна компания на конец {year} года.','Все оценки относятся к концу периода «Год 1». Меняется только длина истории.').replace('d.year-i','i+1').replace('Берутся последние {n} из последовательных лет.','В столбце year укажите 1 для последнего отчёта, 2 и 3 для предыдущих. Можно использовать и календарные годы.')
p.write_text(s)
p=Path('src/core.ts')
s=p.read_text().replace("['Последний год','Годом ранее','Двумя годами ранее'][i]","'Год '+(i+1)").replace(r'!/^\d{4}$/.test(year)',r'!/^(?:[123]|\d{4})$/.test(year)').replace('year:+year','year:year.length===1?1-Number(year):+year')
s=s.replace(" if(new Set(records", """ if(records.some(r=>r.year<=0)&&records.some(r=>r.year>0))throw Error('Не смешивайте номера и календарные годы')
 if(records[0].year<0)throw Error('Отсутствует год 1')
 if(new Set(records""")
p.write_text(s)
p=Path('src/style.css')
p.write_text(p.read_text()+"""
button.confirm{width:100%;margin:16px 0;padding:14px 10px;font-size:16px;font-weight:650;white-space:normal}
button.confirm:hover{background:#055f58;color:white}
[role=alert]{color:#972d12}
""")
p=Path('examples/companies.csv')
lines=p.read_text().splitlines()
p.write_text(lines[0]+'\n'+'\n'.join(','.join([v[0],str(3-i%3),*v[2:]]) for i,v in enumerate([l.split(',') for l in lines[1:]]))+'\n')
