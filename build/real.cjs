require("../src/compat.js")
const fs=require('fs')
Object.assign(global,require('@napi-rs/canvas'))
const script=fs.readFileSync('delivery/FinModel.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0]
const core=script.slice(script.indexOf('const DB='),script.indexOf('const { useState'))
const {report,DB,csv,runBatch}=new Function(core.replace('import(url(PDF))','import(process.cwd()+"/vendor/pdf.min.mjs")').replace('url(WORKER)','process.cwd()+"/vendor/pdf.worker.min.mjs"')+';return {report,DB,csv,runBatch}')()
const dir='examples/AnnualReports/',assert=require('assert')
;(async()=>{
for(const {id,records} of csv(fs.readFileSync(dir+'Companies.csv','utf8'))){
for(let i=0;i<3;i++){
const name=id+'_'+(i+1)+'_'+(2025-i-(id=='BeyondMeat'))+'.pdf'
const vals=await report({name,arrayBuffer:()=>new Uint8Array(fs.readFileSync(dir+name))})
assert.deepEqual(vals,records[i].values);console.log(name,'12 OK')
const g=DB.groups[i+1],m=g.models[g.winner],r=runBatch(records,m)
console.log(r.score,r.flag)
}}})()
