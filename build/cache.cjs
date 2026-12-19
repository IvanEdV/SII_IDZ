const cache=require('/usr/local/lib/node_modules/npm/node_modules/cacache'),dir=process.env.HOME+'/.npm/_cacache',fs=require('fs'),semver=require('/usr/local/lib/node_modules/npm/node_modules/semver'),cp=require('child_process');
(async()=>{
const keys=Object.keys(await cache.ls(dir))
async function get(name,range,base){
const prefix='make-fetch-happen:request-cache:https://registry.npmjs.org/'+name+'/-/'+name.split('/').pop()+'-'
let vs=keys.filter(k=>k.startsWith(prefix)).map(k=>k.slice(prefix.length,-4))
let v=semver.maxSatisfying(vs,range)
if(!v){console.log(name,range,vs);return}
let local=base+'/node_modules/'+name,root='build/sandbox/node_modules/'+name
if(fs.existsSync(root+'/package.json')){
 if(semver.satisfies(require(process.cwd()+'/'+root+'/package.json').version,range))return
}else local=root
if(fs.existsSync(local+'/package.json'))return
fs.mkdirSync(local,{recursive:true})
cp.execSync('tar xzf - --strip-components=1 -C '+local,{input:(await cache.get(dir,prefix+v+'.tgz')).data,stdio:['pipe','ignore','ignore']})
for(const [n,r] of Object.entries(JSON.parse(fs.readFileSync(local+'/package.json')).dependencies||{}))await get(n,r,local)
}
await get('jsdom','26.1.0','build/sandbox')
})()
