const fs=require('fs'),assert=require('assert'),{JSDOM}=require('./sandbox/node_modules/jsdom')
const w=new JSDOM(fs.readFileSync('delivery/FinModel.html','utf8'),{runScripts:'dangerously',beforeParse(w){Object.assign(w,{TextDecoder,TextEncoder,Uint8Array})}}).window
const d=w.document, wait=()=>new Promise(r=>setTimeout(r,60))
;(async()=>{
 await wait()
 const select=d.querySelector('select')
 assert.equal(select.options.length,7)
 assert.equal(select.value,'1')
 for(let i=0;i<7;i++){
 select.value=String(i)
 select.dispatchEvent(new w.Event('change',{bubbles:true}));await wait()
 console.log(i,d.querySelector('.big').textContent)
 }
 d.querySelectorAll('nav button')[2].click();await wait()
 assert.equal(d.querySelectorAll('table:first-of-type tbody tr.click, tr.pick').length,7)
 for(let i=0;i<7;i++){
 d.querySelectorAll('tbody tr')[i].click();await wait()
 assert.equal(select.value,i)
 assert(d.body.textContent.includes('MLP-'+(i+1)+' на тесте'))
 }
 w.close()
})()
