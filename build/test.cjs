const {chromium}=require('playwright'),assert=require('assert'),fs=require('fs')
;(async()=>{
let b=await chromium.launch({channel:'chrome',headless:true,args:['--no-sandbox']})
try{
let p=await b.newPage({viewport:{width:1280,height:920}})
p.on('pageerror',console.error)
p.setDefaultTimeout(4000)
await p.goto('file://'+process.cwd()+'/delivery/FinModel.html')
let click=t=>p.getByText(t,{exact:true}).first().click()
console.log(await p.locator('body').innerText())
await p.screenshot({path:'build/app.png',fullPage:true})
await click('C_4676')
console.log(await p.locator('.big').innerText())
for(const f of fs.readdirSync('examples').filter(x=>!x.endsWith('csv'))){
 await p.setInputFiles('input[type=file]','examples/'+f)
 await p.waitForFunction(()=>!document.body.innerText.includes('Чтение файла'))
 console.log(f,await p.locator('section p').nth(1).innerText(),await p.locator('.big').allInnerTexts())
}
await click('Пакетный анализ')
await p.setInputFiles('input[type=file]','examples/companies.csv')
await p.waitForSelector('td')
console.log(await p.locator('table').innerText())
await click('Исследование')
await p.screenshot({path:'build/study.png',fullPage:true})
let data=fs.readFileSync('data/companies.csv','utf8').trim().split(/\r?\n/).filter(s=>s.endsWith(',test')).map(s=>s.split(',').slice(2,9))
console.log(await p.evaluate(data=>DB.models.map(m=>{
 let a=[0,0,0,0]
 for(let [y,...v] of data)a[2*y+Number(predict(v,m).flag)]++
 return a
}),data))
}finally{await b.close()}
})()
