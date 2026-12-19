const {JSDOM}=require('../sandbox/node_modules/jsdom'),fs=require('fs'),assert=require('node:assert/strict')
let calls=0
const fake=async(url,opt)=>{
 assert(url.startsWith('http://127.0.0.1:11434/'))
 if(url.endsWith('/api/tags'))return {ok:true,json:async()=>({models:[{name:'qwen2.5:1.5b'}]})}
 const body=JSON.parse(opt.body);calls++
 const ids=Object.fromEntries(Object.entries(body.format.properties).map(([k,p])=>[k,p.enum[1]||0]))
 if(calls===1)ids.ebit=0;console.log(ids)
 return {ok:true,json:async()=>({message:{content:JSON.stringify(ids)}})}
}
const w=new JSDOM(fs.readFileSync('delivery/FinModel.html','utf8'),{url:'http://127.0.0.1:7234/',runScripts:'dangerously',beforeParse(w){Object.assign(w,{TextDecoder,TextEncoder,Uint8Array,fetch:fake})}}).window
const d=w.document,wait=()=>new Promise(r=>setTimeout(r,120))
async function load(text){
 const f=d.querySelector('input[type=file]')
 Object.defineProperty(f,'files',{configurable:true,value:[{name:'financial.htm',size:text.length,text:async()=>text}]})
 f.dispatchEvent(new w.Event('change',{bubbles:true}));await wait()
}
;(async()=>{
 await wait()
 const expected=['281724','101832','619003','191131','141218','275524','938','69905','40152','193893','237731','126012']
 const raw=fs.readFileSync('build/import-original/webfull.txt','utf8')
 const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;')
 const html='<script>window.injected=true</script>'+raw.split('\n').map(l=>l.includes('|')?'<table><tr>'+l.split('|').map(v=>'<td>'+esc(v)+'</td>').join('')+'</tr></table>':'<p>'+esc(l)+'</p>').join('')
 const doc=await w.documentLines({name:'report.html',text:async()=>html})
 assert.deepEqual([...w.templates(doc)],expected)
 assert.deepEqual([...w.templates(['Revenue | 120 | 130','Revenue | 100 | 90'])].slice(0,1),[''])
 assert.equal(w.templates(['Годы | 2023 | 2024','Выручка | 2110 | 10 000 | 20 000'])[0],'20000')
 assert.equal(w.templates(['Income before income taxes | 80','Interest expense | (10)'])[11],'90')
 assert.equal(w.templates(['Gross profit | 10%'])[9],'')
 assert.equal(w.templates(['Total assets | 310','Total equity | 60'])[5],'250')
 assert.equal(w.injected,undefined)
 d.querySelector(".periods button").click();await wait()
 const mode=d.querySelector('.extract select')
 mode.value='ai';mode.dispatchEvent(new w.Event('change',{bubbles:true}));await wait()
 await load(html);await wait();console.log(d.querySelector('[aria-live]').textContent)
 assert.equal(calls,3)
 assert.deepEqual(Array.from(d.querySelectorAll('.entry input'),e=>e.value),expected)
 assert.equal(d.querySelectorAll('details p').length,12)
 assert(d.querySelector('details').textContent.includes('123627'))
 d.querySelector('.confirm').click();await wait()
 assert.equal(d.querySelector('.big').textContent,'1,26 %')
 w.close();console.log('HTML, evidence, 12 fields, local Ollama mock, 3 calls, MLP OK')
})()
