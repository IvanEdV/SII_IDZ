import fs from 'node:fs/promises'
import {Presentation,PresentationFile} from '@oai/artifact-tool'
import {finalizePresentation} from '/Users/volokitinivan/.codex/plugins/cache/openai-primary-runtime/presentations/26.1130.10127/skills/presentations/container_tools/artifact_tool_utils.mjs'
const p=Presentation.create({slideSize:{width:1280,height:720}})
const notes=(await fs.readFile('build/talk.txt','utf8')).trim().split('\n\n')
const fontFamily='Arial',ink='#10294D',teal='#08786D',white='#FFFFFF'
const fontPolicy={basis:'design',families:[fontFamily]}
let s,n=0
function text(str,x,y,w,h,size=21,bold=false,color=ink,name='Text'){
 const a=s.shapes.add({name,geometry:'textbox',position:{left:x,top:y,width:w,height:h},fill:'none',line:{fill:'none',width:0}})
 a.text=str;a.text.style={typeface:fontFamily,fontSize:size+'pt',color,bold,verticalAlignment:'middle',insets:{left:0,right:0,top:0,bottom:0},wrap:'square'}
}
function slide(title,sub){
 s=p.slides.add();s.background.fill=title?white:ink
 s.speakerNotes.text=notes[n].split('\n')[1]+'\n\nИсточник данных: https://github.com/piyushsalvi4191/company-bankruptcy/blob/main/american_bankruptcy.csv\nРезультаты расчётов: results/experiment.json.'
 n++
 if(title){text(title,62,38,1160,68,31,true,ink,'Title');text(sub.slice(0,-1),62,117,1150,80,19,false,'#425977','Subtitle')}
}
function table(rows,widths,top=227,h=268,highlight=-1){
 const t=s.tables.add({rows:rows.length,columns:widths.length,left:62,top,width:1156,height:h,columnWidths:widths,values:rows})
 t.borders.assign({fill:'#FFFFFF',width:2,style:'solid'})
 rows.forEach((row,i)=>row.forEach((_,j)=>{
 const cell=t.getCell(i,j)
 cell.fill=i===0?ink:i===highlight?'#C9EFE7':i%2?'#EDF3F9':'#F5F8FC'
 cell.text.style={typeface:fontFamily,fontSize:'18pt',bold:i===0||i===highlight,color:i?ink:white,alignment:j?'right':'left',verticalAlignment:'middle'}
 }))
}
const end=(str)=>text(str,62,538,1150,112,21,true,teal)
slide()
text('Липецкий государственный технический университет',65,55,1150,52,19,false,'#9ADDD3')
text('Выбор структуры нейронной сети\nдля оценки риска банкротства\nкомпаний',62,162,1170,273,42,true,white,'Title')
text('Иван Волокитин, ПИ-23-2',66,516,1120,54,23,true,white)
text('Системы искусственного интеллекта, тема № 10. Липецк, 2026',66,588,1140,52,17,false,'#BCD0E6')
slide('Какие компании вошли в исследование','Из 8 971 компании США у 7 101 есть отчёты за три последних года подряд. Во всех сериях состав выборок одинаков.')
table([['Выборка','Компании','Банкротства','Без банкротства'],['Обучение','4 551','359','4 192'],['Валидация','1 128','89','1 039'],['Тест','1 422','116','1 306'],['Всего','7 101','564','6 537']],[330,225,275,326],216,294,4)
end('По методике авторов оценивается риск подачи заявления в следующем финансовом году. Точных дат в данных нет.')
slide('Как история компании меняет число входов','К шести показателям добавлены запасы, дебиторская задолженность, долгосрочный долг, валовая и нераспределённая прибыль, а также EBIT.')
table([['Серия','Отчёты C_4586','Коэффициентов за год','Входов'],['Контроль','2009','6','6'],['Один год','2009','12','12'],['Два года','2009, 2008','12','24'],['Три года','2009, 2008, 2007','12','36']],[260,333,365,198],216,294)
end('Во всех случаях последний отчёт относится к одному году. Меняется только объём доступной истории.')
const groups=JSON.parse(await fs.readFile('results/experiment.json','utf8')).groups
const ms=groups[1].models
const fmt=x=>x.toFixed(4).replace('.',',')
slide('Семь структур с разной шириной и глубиной','В таблице показано число обучаемых параметров каждой сети. В четырёх сериях меняется размер входного слоя.')
table([['Сеть','Скрытые слои','12 входов','24 входа','36 входов'],...ms.map((m,i)=>['MLP-'+(i+1),m.shape.slice(1,-1).join(' → '),...groups.slice(1).map(g=>String(g.models[i].params))])],[180,286,230,230,230],203,367)
text('Для каждой структуры в каждой серии выполнено пять запусков по 80 эпох. Всего проведено 140 запусков.',62,582,1156,105,19,true,teal)
slide('MLP-7 с 36 входами лидирует на валидации','В каждой ячейке приведён средний F1 по пяти запускам. Метрика учитывает и точность предупреждений, и полноту выявления банкротств.')
table([['Сеть','Контроль','Один год','Два года','Три года'],...ms.map((m,i)=>['MLP-'+(i+1),...groups.map(g=>fmt(g.models[i].f1))])],[180,241,245,245,245],203,367,7)
text('Лучший средний F1 вырос с 0,2848 до 0,2900 после расширения набора показателей и до 0,3025 при добавлении двух лет истории.',62,582,1156,105,19,true,teal)
slide('После пятой эпохи MLP-7 переобучается','В запуске с медианным F1 для трёх лет истории потери на валидации выросли с 0,245 до 0,680. Для расчёта сохранены веса пятой эпохи.')
const curve=groups[3].models[6].curve
const ids=[5,10,15,20,25,30,35,40,45,50,55,60,65,70,75,80]
const chart=s.charts.add('line',{position:{left:62,top:210,width:1140,height:385},categories:ids.map(String),series:['Обучение','Валидация'].map((name,i)=>({name,values:ids.map(k=>+curve[k-1][i].toFixed(5)),line:{fill:i?'#C86523':'#08786D',width:4,style:'solid'}})),hasLegend:true,legend:{position:'top',textStyle:{typeface:'Arial',fontSize:20}},yAxis:{min:0,max:0.7,majorUnit:0.1,numberFormatCode:'0.00',textStyle:{typeface:'Arial',fontSize:18}},xAxis:{textStyle:{typeface:'Arial',fontSize:18}}})
text('По горизонтали показан номер эпохи, по вертикали — бинарная кросс-энтропия.',62,610,1150,62,17,false,ink)
slide('На тесте самый высокий F1 у двухлетней модели','Сравнение четырёх победителей валидации на 1 422 компаниях. Из них у 116 есть метка банкротства.')
table([['Серия','Сеть','Выявлено','Пропуски','Ложные сигналы','F1'],...groups.map((g,i)=>{const a=g.models[g.winner].test;return [['Контроль','Один год','Два года','Три года'][i],'MLP-'+(g.winner+1),String(a.tp),String(a.fn),String(a.fp),fmt(a.f1)]})],[190,140,175,169,308,174],215,296,3)
end('Сеть с тремя годами истории выявила на 4 банкротства больше, чем двухлетняя, но выдала ещё 56 ложных предупреждений.')
slide('Как меняется оценка при добавлении отчётов','Для каждого периода программа применяет свою сеть и порог. Оценка выше порога или на его уровне вызывает предупреждение.')
table([['История','Сеть','Порог','C_4586','C_4676'],['Один год','MLP-7','13 %','29,64 %','1,96 %'],['Два года','MLP-5','12 %','18,46 %','2,96 %'],['Три года','MLP-7','9 %','20,67 %','1,98 %']],[255,205,204,246,246],213,287)
end('Для C_4586 все три сети выдали предупреждение. Для C_4676 все оценки ниже порога. Эти оценки не проходили калибровку.')
slide()
text('Какую структуру выбрать?',62,60,1150,95,36,true,white,'Title')
text('По валидации выбрана MLP-7 с 36 входами',62,185,1160,78,29,true,'#84E0CF')
text('Три скрытых слоя из 64, 32 и 16 нейронов дали лучший средний F1 на валидации. На тесте преимущество по F1 не подтвердилось.',62,281,1140,137,22,false,white)
text('Три года истории позволили выявить 80 из 116 банкротств. Из 415 предупреждений 335 оказались ложными. Каждый сигнал требует проверки.',62,429,1140,155,21,false,white)
text('Для применения в России нужна проверка на российской отчётности.',62,603,1158,65,18,false,'#BFD4E8')
const candidatePath=process.cwd()+'/build/candidate.pptx'
await (await PresentationFile.exportPptx(p)).save(candidatePath)
const dir='/Users/volokitinivan/.codex/plugins/cache/openai-primary-runtime/presentations/26.1130.10127/skills/presentations/container_tools/'
await finalizePresentation({materializeLiteralChartWorkbooks:true,chartSources:{'ppt/slides/charts/chart1.xml':'results/experiment.json, groups[3].models[6].curve, MLP-7, seed 45, эпохи 5–80 с шагом 5'},workspaceDir:process.cwd(),candidatePath,finalPath:process.cwd()+'/build/final/periods.pptx',pythonExecutable:process.env.PY,integrityValidatorPath:dir+'inspect_presentation_package_integrity.py',layoutValidatorPath:dir+'inspect_presentation_layout_geometry.py',layoutArgs:[2,3,4,5,7,8].flatMap(i=>['--require-native-table-slide',String(i)]),requiredNativeTableOwnerSlides:[2,3,4,5,7,8],fontPolicy,verifyArtifactToolImport:true,receiptPath:process.cwd()+'/build/periods.json'})
