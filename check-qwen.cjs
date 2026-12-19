// Optional live integration smoke test. Node.js >= 20, local Ollama only.
const fs=require('node:fs'),path=require('node:path')
const read=file=>fs.readFileSync(path.join(__dirname,file),'utf8')
const script=read('delivery/FinModel.html').split('<script>').slice(1).join('<script>').split('</script>')[0]
const functions=script.slice(script.indexOf('const DB='),script.indexOf('const { useState'))
const {extractAI,available}=new Function('location',functions+';return {extractAI,available}')({protocol:'http:'})
;(async()=>{
 const signal=AbortSignal.timeout(180000)
 await available(signal)
 const {values}=await extractAI(read('examples/FreeReport.txt').split(/\r?\n/),signal,console.log)
 console.log('Результат Qwen:',values)
 const expected=['150','12','200','80','35','95','20','28','45','60','19','16']
 if(expected.some((s,i)=>s!==values[i]))throw Error('Сверьте с примером: '+expected.join(', '))
 console.log('Все 12 значений извлечены верно.')
})().catch(e=>{console.error(e.message,e.cause?.message||'');process.exitCode=1})
