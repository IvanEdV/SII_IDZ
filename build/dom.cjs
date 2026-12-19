const {JSDOM}=require('./sandbox/node_modules/jsdom'),fs=require('fs')
let html=fs.readFileSync('delivery/FinModel.html','utf8')
let w=new JSDOM(html,{runScripts:'dangerously',beforeParse(w){Object.assign(w,{TextDecoder,TextEncoder,Uint8Array})}}).window
let d=w.document,wait=()=>new Promise(r=>setTimeout(r,90))
;(async()=>{await wait();console.log(d.querySelector('.big').textContent)
for(const f of ['docx','xlsx']){
 let path='examples/C_4586.'+f
 console.log(await w.report({name:path,arrayBuffer:async()=>fs.readFileSync(path)}))
}
for(const t of ['C_4676','Пакетный анализ','Исследование']){
 Array.from(d.querySelectorAll('button')).find(b=>b.textContent===t).click();await wait()
 console.log(d.querySelector('h1').textContent,d.querySelector('.big')?.textContent,d.querySelector('table')?.textContent)
}
w.close()})()
