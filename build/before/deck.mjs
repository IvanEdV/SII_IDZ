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
slide('Почему общей точности недостаточно','Из 78 682 годовых отчётов компаний США за 1999–2018 годы в выборку вошёл последний доступный отчёт каждой компании.')
table([['Выборка','Компании','Банкротства','Доля'],['Обучение','5 742','390','6,79 %'],['Валидация','1 435','97','6,76 %'],['Тест','1 794','122','6,80 %'],['Всего','8 971','609','6,79 %']],[360,244,300,252],216,294,4)
end('Постоянный ответ «нет банкротства» даёт 93,21 % верных ответов, но пропускает все 609 банкротств.')
slide('Шесть коэффициентов для сравнения компаний','Относительные показатели позволяют сопоставить отчёты компаний разного масштаба. Все исходные суммы относятся к одному периоду.')
table([['Показатель','Расчёт'],['Рентабельность продаж','Чистая прибыль / выручка'],['Рентабельность активов','Чистая прибыль / активы'],['Оборачиваемость активов','Выручка / активы'],['Текущая ликвидность','Оборотные активы / краткосрочные обязательства'],['Доля обязательств','Обязательства / активы'],['Доля оборотного капитала','Оборотный капитал / активы']],[445,711],210,344)
text('Параметры стандартизации определяет только обучающая выборка.',62,579,1150,88,20,true,teal)
const ms=JSON.parse(await fs.readFile('results/experiment.json','utf8')).models
const fmt=(x,n=4)=>x.toFixed(n).replace('.',',')
slide('Семь структур для проверки ширины и глубины','Каждая сеть получает шесть коэффициентов и выдаёт одну оценку. Для каждой структуры проведено пять запусков по 80 эпох.')
table([['Сеть','Скрытые слои','Параметры','Среднее время обучения'],...ms.map((m,i)=>['MLP-'+(i+1),m.shape.slice(1,-1).join(' и ').replace('64 и 32 и 16','64, 32 и 16'),String(m.params),fmt(m.time,3)+' с'])],[180,300,245,431],203,367)
text('У MLP-3 и MLP-5 по 257 параметров. Их сравнение показывает, как меняется F1 при другом распределении нейронов по слоям.',62,587,1156,98,19,true,teal)
slide('MLP-2 показала лучший средний F1 на валидации','Сеть с 16 нейронами в одном скрытом слое также показала наименьший разброс F1 между пятью запусками.')
table([['Сеть','Точность сигнала','Полнота','Средний F1','Станд. отклонение'],...ms.map((m,i)=>['MLP-'+(i+1),fmt(m.precision*100,2)+' %',fmt(m.recall*100,2)+' %',fmt(m.f1),fmt(m.sd)])],[140,270,190,224,332],203,367,2)
text('MLP-2 опередила MLP-3 по F1 на 0,0033. При этом у неё почти вдвое меньше параметров.',62,587,1156,98,19,true,teal)
slide('У MLP-6 появились признаки переобучения','У MLP-6 в запуске с медианным F1 минимум потерь на валидации пришёлся на 13-ю эпоху. К 80-й эпохе потери выросли с 0,232 до 0,247.')
const curve=JSON.parse(await fs.readFile('results/experiment.json','utf8')).models[5].curve
const ids=[5,10,15,20,25,30,35,40,45,50,55,60,65,70,75,80]
const chart=s.charts.add('line',{position:{left:62,top:210,width:1140,height:385},categories:ids.map(String),series:['Обучение','Валидация'].map((name,i)=>({name,values:ids.map(k=>+curve[k-1][i].toFixed(5)),line:{fill:i?'#C86523':'#08786D',width:4,style:'solid'}})),hasLegend:true,legend:{position:'top',textStyle:{typeface:'Arial',fontSize:20}},yAxis:{min:0.19,max:0.25,majorUnit:0.01,numberFormatCode:'0.00',textStyle:{typeface:'Arial',fontSize:18}},xAxis:{textStyle:{typeface:'Arial',fontSize:18}}})
text('По горизонтали показан номер эпохи, по вертикали — бинарная кросс-энтропия.',62,610,1150,62,17,false,ink)
slide('MLP-2 выявила 71 из 122 банкротств на тесте','При пороге 0,11 модель выдала 374 предупреждения. Из них 71 совпало с меткой банкротства, а 303 оказались ложными.')
table([['Фактический статус','Ниже порога','Выше или на пороге','Всего'],['Без банкротства','1 369','303','1 672'],['Банкротство','51','71','122'],['Всего','1 420','374','1 794']],[348,245,338,225],217,265,2)
end('Полнота составила 58,20 %, точность предупреждений 18,98 %, F1 равен 0,2863. Каждый сигнал требует дополнительной проверки.')
slide('Как программа оценивает два отчёта','Браузер обрабатывает суммы локально по сохранённым весам MLP-2. Для обоих отчётов порог предупреждения равен 11 %.')
table([['Показатель','C_4586, 2009 год','C_4676, 2015 год'],['Текущая ликвидность','0,097','2,220'],['Обязательства / активы','1,418','0,531'],['Оценка сети','25,93 %','2,80 %'],['Решение','Повышенный риск','Ниже порога']],[460,348,348],211,302,3)
end('Оба решения совпали с метками тестовой выборки. Проценты отражают выход сети без калибровки вероятностей.')
slide()
text('Какую структуру выбрать?',62,60,1150,95,36,true,white,'Title')
text('Один скрытый слой из 16 нейронов',62,192,1160,78,30,true,'#84E0CF')
text('У MLP-2 лучший средний F1 на валидации и наименьший разброс среди семи структур.',62,291,1115,111,23,false,white)
text('На тесте MLP-2 также получила лучший F1 среди семи сетей (0,2863). MLP-1 обнаружила ещё 13 банкротств, но дала на 122 ложных сигнала больше.',62,422,1140,155,21,false,white)
text('Для применения в России нужна проверка на российской отчётности.',62,603,1158,65,18,false,'#BFD4E8')
const candidatePath=process.cwd()+'/build/candidate.pptx'
await (await PresentationFile.exportPptx(p)).save(candidatePath)
const dir='/Users/volokitinivan/.codex/plugins/cache/openai-primary-runtime/presentations/26.1130.10127/skills/presentations/container_tools/'
await finalizePresentation({materializeLiteralChartWorkbooks:true,chartSources:{'ppt/slides/charts/chart1.xml':'results/experiment.json, models[5].curve, MLP-6, seed 44, эпохи 5–80 с шагом 5'},workspaceDir:process.cwd(),candidatePath,finalPath:process.cwd()+'/build/final/seven.pptx',pythonExecutable:process.env.PY,integrityValidatorPath:dir+'inspect_presentation_package_integrity.py',layoutValidatorPath:dir+'inspect_presentation_layout_geometry.py',layoutArgs:[2,3,4,5,7,8].flatMap(i=>['--require-native-table-slide',String(i)]),requiredNativeTableOwnerSlides:[2,3,4,5,7,8],fontPolicy,verifyArtifactToolImport:true,receiptPath:process.cwd()+'/build/seven.json'})
