require("../src/compat.js")
const fs=require('fs')
Object.assign(global,require('@napi-rs/canvas'))
const script=fs.readFileSync('delivery/FinModel.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0]
const core=script.slice(script.indexOf('const DB='),script.indexOf('const { useState'))
const report=new Function(core.replace('import(url(PDF))','import(process.cwd()+"/vendor/pdf.min.mjs")').replace('url(WORKER)','process.cwd()+"/vendor/pdf.worker.min.mjs"')+';return report')()
report({name:'file.pdf',arrayBuffer:()=>new Uint8Array(fs.readFileSync('examples/C_4586.pdf'))}).then(console.log)
