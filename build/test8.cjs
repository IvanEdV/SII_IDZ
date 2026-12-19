const fs=require('fs'),assert=require('assert'),{JSDOM}=require('./sandbox/node_modules/jsdom')
const w=new JSDOM(fs.readFileSync('delivery/FinModel.html','utf8'),{url:'file:///FinModel.html',runScripts:'dangerously',beforeParse(w){Object.assign(w,{TextDecoder,TextEncoder,Uint8Array})}}).window
const d=w.document, wait=()=>new Promise(r=>setTimeout(r,55))
async function change(sel,v){sel.value=v;sel.dispatchEvent(new w.Event('change',{bubbles:true}));await wait()}
async function click(sel,i=0){d.querySelectorAll(sel)[i].click();await wait()}
async function load(name){
 let f=d.querySelector('input[type=file]'),b=fs.readFileSync('examples/'+name)
 Object.defineProperty(f,'files',{configurable:true,value:[{name,size:b.length,text:async()=>b.toString(),arrayBuffer:async()=>new Uint8Array(b)}]})
 f.dispatchEvent(new w.Event('change',{bubbles:true}));await wait()
}
;(async()=>{
 await wait()
 for(let n=1;n<=3;n++){
 await click('.periods button',n-1)
 assert.equal(d.querySelectorAll('.entry input').length,n*12)
 assert(!d.querySelector('.big'))
 assert.deepEqual([...d.querySelectorAll('.entry th')].slice(1).map(e=>e.textContent),['Год 1','Год 2','Год 3'].slice(0,n))
 await click('.confirm')
 assert.equal(d.querySelector('.big').textContent,['40,83 %','18,89 %','20,67 %'][n-1])
 for(let i=0;i<8;i++){
 await change(d.querySelector('select'),i)
 await click('.confirm');assert(d.querySelector('.big'))
 }
 }
 await click('.periods button',2)
 for(let i=0;i<3;i++){
 await change(d.querySelector('[aria-label="Год загрузки"]'),i)
 await load('C_4586'+(i?'_'+(2009-i):'')+'.xlsx')
 assert.equal(d.querySelectorAll('.entry input').length,36)
 if(i!==2){await click('.confirm');assert(d.querySelector('[role=alert]'));assert(!d.querySelector('.big'))}
 }
 await click('.confirm');assert.equal(d.querySelector('.big').textContent,'20,67 %')
 const box=d.querySelector('.entry input')
 Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype,'value').set.call(box,'300')
 box.dispatchEvent(new w.Event('input',{bubbles:true}));await wait()
 assert(!d.querySelector('.big'));await click('.confirm');assert(d.querySelector('.big'))
 await click('nav button',1);await load('companies.csv')
 assert.equal(d.querySelectorAll('tbody tr').length,3)
 for(let i=0;i<3;i++){await click('.periods button',i);assert(d.querySelector('tbody').textContent.includes(['40,83','18,89','20,67'][i]))}
 await click('nav button',2)
 for(let i=0;i<3;i++){
 await click('.periods button',i)
 for(let j=0;j<8;j++){
 await click('.click, .pick',j+3)
 assert(d.body.textContent.includes('MLP-'+(j+1)+' на тесте'))
 }}
 w.close();console.log('All 3 periods, 24 MLPs, file uploads, batch and research OK')
})()
