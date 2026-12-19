const {JSDOM}=require('../sandbox/node_modules/jsdom'),fs=require('fs')
let w=new JSDOM(fs.readFileSync('delivery/FinModel.html','utf8'),{runScripts:'dangerously',beforeParse(w){Object.assign(w,{TextDecoder,TextEncoder,Uint8Array})}}).window
;(async()=>{for(const path of process.argv.slice(2)){
let lines=await w.documentLines({name:path,arrayBuffer:async()=>fs.readFileSync(path),text:async()=>fs.readFileSync(path,'utf8')})
let rows=w.statementRows(lines)
console.log(path,w.resolveRows(rows).values)
console.log(rows.filter(r=>r.key>=0).slice(0,30).map(r=>[r.line,r.value,r.rank,r.unit].join(' / ')).join('\n'))
}w.close()})()
