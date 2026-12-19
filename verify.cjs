const fs=require('fs'),assert=require('assert')
const script=fs.readFileSync('delivery/FinModel.html','utf8').split('<script>').slice(1).join('<script>').split('</script>')[0]
new Function(script)
const core=script.slice(script.indexOf('const DB='),script.indexOf('const { useState'))
const {predict,DB,csv,runBatch}=new Function(core+';return {predict,DB,csv,runBatch}')()
const data=csv(fs.readFileSync('data/companies.csv','utf8'))
const targets=new Map(fs.readFileSync('data/test.csv','utf8').trim().split(/\r?\n/).slice(1).map(l=>[l.split(',')[0],+l.split(',').pop()]))
const examples=csv(fs.readFileSync('examples/companies.csv','utf8'))
for(const g of DB.groups){
 for(const m of g.models){
  let a=[0,0,0,0]
  for(const {id,records} of data)if(targets.has(id)){
   const v=records.map(r=>r.values)
   a[2*targets.get(id)+Number(predict(v,m,false).flag)]++
  }
  const {tn,fp,fn,tp}=m.test
  assert.deepStrictEqual(a,[tn,fp,fn,tp])
 }
 if(g.width>=12){
  const m=g.models[g.winner]
  console.log(g.width,examples.map(e=>runBatch(e.records,m).score))
  if(g.width>12)assert.throws(()=>runBatch(examples[0].records.slice(0,1),m))
 }
}
console.log('32 matrices OK')
