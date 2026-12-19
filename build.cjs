const fs=require('fs'),ts=require(process.env.TS_PATH||'typescript')
const read=f=>fs.readFileSync(f,'utf8')
const js=['core.ts','examples.ts','import.ts','qwen.ts','app.tsx'].map(f=>ts.transpileModule(read('src/'+f),{fileName:f,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.React}}).outputText).join('\n')
const code=['react.production.min.js','react-dom.production.min.js','fflate.js'].map(f=>read('vendor/'+f)).join('\n;\n')+'\n;const DB='+read('results/experiment.json')+',PDF='+JSON.stringify(read('src/compat.js')+'\n'+read('vendor/pdf.min.mjs'))+',WORKER='+JSON.stringify(read('src/compat.js')+'\n'+read('vendor/pdf.worker.min.mjs'))+';\n'+js
fs.mkdirSync('delivery',{recursive:true})
fs.writeFileSync('delivery/FinModel.html','<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>ФинМодель</title><style>'+read('src/style.css')+'</style><div id="root"></div><script>'+code.replace(/<\/script/gi,'<\\/script')+'</script></html>')
