// Run with Node and jsdom. Exercise the built UI with actual DOCX files and mocked Ollama.
const {JSDOM}=require('jsdom'),fs=require('node:fs'),assert=require('node:assert/strict')
const read=p=>fs.readFileSync(p,'utf8')
const expected=read('examples/AnnualReports/Companies.csv').trim().split(/\r?\n/).filter(s=>s.startsWith('Microsoft,')).map(s=>s.split(',').slice(2))
const wait=()=>new Promise(r=>setTimeout(r,25))
let calls=0
const dom=new JSDOM(read('delivery/FinModel.html'),{url:'http://127.0.0.1:8080/',runScripts:'dangerously',beforeParse(w){
 Object.assign(w,{TextDecoder,TextEncoder,fetch:async(url,options)=>{
  if(url.endsWith('/api/tags'))return {ok:true,json:async()=>({models:[{name:'qwen2.5:1.5b'}]})}
  calls++
  const props=JSON.parse(options.body).format.properties
  const result=Object.fromEntries(Object.entries(props).map(([k,v])=>[k,['net_income','receivables'].includes(k)?0:v.enum[1]||0]))
  return {ok:true,json:async()=>({message:{content:JSON.stringify(result)}})}
 }})
}})
const w=dom.window,d=w.document
async function test(){
 await wait()
 d.querySelector('.periods button:nth-child(3)').click()
 await wait()
 assert.equal(d.querySelector('[aria-label="Способ извлечения"]').value,'auto')
 for(const [i,name] of fs.readdirSync('examples/Originals').filter(n=>n.endsWith('.docx')).sort().reverse().entries()){
  const select=d.querySelector('[aria-label="Год загрузки"]')
  select.value=String(i);select.dispatchEvent(new w.Event('change',{bubbles:true}));await wait()
  const file=d.querySelector('input[type=file]'),bytes=fs.readFileSync('examples/Originals/'+name)
  Object.defineProperty(file,'files',{configurable:true,value:[{name,size:bytes.length,arrayBuffer:async()=>bytes}]})
  file.dispatchEvent(new w.Event('change',{bubbles:true}))
  await wait()
  for(let n=0;file.disabled&&n<100;n++)await wait()
  const values=Array.from(d.querySelectorAll('.entry tbody tr'),r=>r.querySelectorAll('input')[i].value)
  console.log(name,d.querySelector('[aria-live]').textContent,values.join(','))
  assert.deepEqual(values,expected[i])
  assert.match(d.querySelector('[aria-live]').textContent,/и шаблоны/)
 }
 assert.equal(calls,9)
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>w.close())
