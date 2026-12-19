const {JSDOM}=require('./sandbox/node_modules/jsdom'),fs=require('fs'),assert=require('node:assert/strict')
let calls=[],offline=false,ids={revenue:1,net_income:2,assets:3,current_assets:4,current_liabilities:5,liabilities:6,inventory:7,receivables:8,long_debt:9,gross_profit:10,retained_earnings:11,ebit:12,long_term_liabilities:0}
const fake=async(url,opt)=>{
 assert(url.startsWith('http://127.0.0.1:11434/'))
 if(offline)throw Error('offline')
 if(url.endsWith('/api/tags'))return {ok:true,json:async()=>({models:[{name:'qwen2.5:1.5b'}]})}
 const body=JSON.parse(opt.body);calls.push(body)
 return {ok:true,json:async()=>({message:{content:JSON.stringify(ids)}})}
}
const w=new JSDOM(fs.readFileSync('delivery/FinModel.html','utf8'),{url:'http://127.0.0.1:7234/',runScripts:'dangerously',beforeParse(w){Object.assign(w,{TextDecoder,TextEncoder,Uint8Array,fetch:fake})}}).window
const d=w.document,wait=()=>new Promise(r=>setTimeout(r,80))
const input=()=>Array.from(d.querySelectorAll('.entry input'),e=>e.value)
async function load(text){
 const f=d.querySelector('input[type=file]')
 Object.defineProperty(f,'files',{configurable:true,value:[{name:'report.txt',size:text.length,text:async()=>text}]})
 f.dispatchEvent(new w.Event('change',{bubbles:true}));await wait()
}
;(async()=>{
 await wait()
 d.querySelector(".periods button").click();await wait()
 const text=fs.readFileSync('examples/FreeReport.txt','utf8')
 await load(text)
 console.log(calls[0].messages[1].content)
 assert.deepEqual(input(),['150','12','200','80','35','95','20','28','45','60','19','16'])
 assert.equal(d.querySelector('.big'),null)
 assert.equal(calls[0].keep_alive,0)
 assert.equal(calls[0].options.num_ctx,4096)
 assert.equal(calls[0].model,'qwen2.5:1.5b')
 assert.equal(d.querySelectorAll('details p').length,12)
 d.querySelector('.confirm').click();await wait()
 assert(d.querySelector('.big'))
 assert(w.annotate(['Выручка 2110 134,049'])[0].amounts[0].value===134.049);const ctl=new AbortController()
 for (let k in ids) if(ids[k]>6)ids[k]=0
 ids.liabilities=0;ids.long_term_liabilities=6
 const a=await w.extractAI(['Выручка 150','Прибыль (12)','Имущество 200','Оборотные 80','Краткосрочные 35','Долгосрочные 60'],ctl.signal,()=>{})
 assert.equal(a.values[1],'-12');assert.equal(a.values[5],'95')
 ids.assets=600
 await assert.rejects(w.extractAI([text],ctl.signal,()=>{}),/номер суммы/)
 offline=true
 await load('Выручка 2110 150\nЧистая прибыль 2400 12\nБаланс 1600 200\nОборотные активы 1200 80\nКраткосрочные обязательства 1500 35\nДолгосрочные обязательства 1400 60')
 assert.deepEqual(input().slice(0,6),['150','12','200','80','35','95'])
 assert(d.body.textContent.includes('резервный режим'))
 const mode=d.querySelector('.extract select')
 mode.value='ai';mode.dispatchEvent(new w.Event('change',{bubbles:true}));await wait()
 await load(text)
 assert(input().every(v=>v===''));assert(!d.querySelector('.big'))
 console.log('Mock Ollama and UI checks passed')
 w.close()
})()
