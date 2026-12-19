from pathlib import Path
p=Path('src/import.ts')
s=p.read_text().replace("let loc='',unit='',years:string[]=[],section='',age=0","let loc='',unit='',years:string[]=[],section='',age=0,sectionAge=0").replace("const plain=line.replace", "if(++sectionAge>60)section=''\n   const plain=line.replace")
s=s.replace("if(/^(?:consolidated )?", "if(plain.length<90&&/^(?:consolidated )?")
for k in ['income','cash','balance']:
 s=s.replace("test(plain))section='"+k+"'", "test(plain)){section='"+k+"';sectionAge=0}")
s=s.replace("if(!/\\d/.test(line))continue","if(!/\\d/.test(line))continue")
s=s.replace("const ru=/[а-яё]/i.test(line)", "const ru=/[а-яё]/i.test(line)")
s=s.replace("const code=ru?line.match", "const code=ru&&!/^(?:EBIT|[А-Яа-яё ]+\\s[0-9]+[.,])/i.test(line)?line.match")
s=s.replace("if(code){","if(code&&/[а-яё]/i.test(line.slice(0,code.index))){")
s=s.replace("if(key<0&&/^debt$/i.test(label)&&section==='balance')key=8","if(key<0&&/^debt$/i.test(label)&&section==='balance')key=8")
s=s.replace("if(!Number.isFinite(nums[col]))continue","""if(!Number.isFinite(nums[col]))continue
   if(!year&&years.length>1&&nums.length<years.length&&nums.length>1)continue""")
s=s.replace(" return rows\n}", """ // Exclude older comparative tables in notes when the current statements supply a year.
 const periods=rows.filter(r=>r.year&&r.rank>=5&&[0,2,3,4,5].includes(r.key)).map(r=>r.year)
 const latest=periods.sort().pop()
 return latest&&periods.filter(y=>y===latest).length>=2?rows.filter(r=>!r.year||r.year===latest):rows
}""")
s=s.replace("const code=ru&&!/^(?:EBIT|[А-Яа-яё ]+\\s[0-9]+[.,])/i.test(line)?line.match","const code=ru?line.match")
s=s.replace("const parts=tail.replace", """if(/^[ |]*[—–-](?:[ |]|$)/.test(tail)&&!tail.includes('|'))continue
   const parts=tail.replace""")
p.write_text(s)
p=Path('src/qwen.ts')
s=p.read_text().replace("const allowed=keys.map(k=>[0,...candidates.flatMap((c,j)=>c.key<0||c.key===k?[j+1]:[])])","""const allowed=keys.map(k=>{
     const strong=all.filter(c=>c.key===k)
     if(!strong.length)return [0,...candidates.flatMap((c,j)=>c.key<0?[j+1]:[])]
     const best=Math.max(...strong.map(c=>c.rank))
     return [0,...candidates.flatMap((c,j)=>c.key===k&&c.rank===best?[j+1]:[])]
   })""")
p.write_text(s)
