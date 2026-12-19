from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
from pathlib import Path
import csv
root=Path("examples/AnnualReports")
for f,k in [('A','Arial'),('B','Arial Bold')]:pdfmetrics.registerFont(TTFont(f,'/System/Library/Fonts/Supplemental/'+k+'.ttf'))
labels=['Выручка','Чистая прибыль','Активы','Оборотные активы','Краткосрочные обязательства','Все обязательства','Запасы','Дебиторская задолженность','Долгосрочный долг','Валовая прибыль','Нераспределённая прибыль','EBIT']
data={
'BeyondMeat':[
[326452,-160278,678146,286456,61453,61453+1217901,113444,26862,1141476,41699,-1241531,-160231,4097],
[343376,-338144,774450,372844,74354,74354+1213464,130336,31730,1137542,-82655,-1081253,-334237,3955],
[418933,-366137,1062224,606459,75841,75841+1189931,235696,34198,1133608,-23743,-743109,-347157,3966]],
'Microsoft':[
[281724,101832,619003,191131,141218,275524,938,69905,40152,193893,237731,123627,2385],
[245122,88136,512163,159734,125286,243686,1246,56924,42688,171008,173144,107787,2935],
[211915,72361,411976,184257,104149,205753,2500,48688,41990,146052,118848,89311,1968]],
'Intel':[
[52853,26,211429,63688,31575,211429-126360,11618,3839,44086,18375,48983,1557,1091],
[53101,-19233,196485,47324,35666,196485-105032,12198,3478,46282,17345,49032,-11210,1034],
[54228,1675,191572,43269,28053,191572-109965,11127,3402,46978,21711,69156,762,878]]}
links=[]
out=open(root/'Companies.csv','w',newline='')
out.write(Path('examples/companies.csv').read_text().splitlines()[0]+'\n')
for name,rows in data.items():
 for i,row in enumerate(rows):
  y=2025-i
  intel=name=='Intel'
  date=['1227','1228','1230'][i] if intel else '0630'
  url='https://www.sec.gov/Archives/edgar/data/50863/'+['000005086326000011','000005086325000009','000005086324000010'][i]+f'/intc-{y}{date}.htm' if intel else f'https://www.microsoft.com/investor/reports/ar{y%100}/index.html'
  by=name=='BeyondMeat'
  if by:
   y-=1
   date='1231'
   url='https://www.sec.gov/Archives/edgar/data/1655210/'+('000165521025000020' if i==0 else '000165521024000017')+'/ex991pressrelease-q4andful.htm'
  links.append(f'{name} {y}   {url}')
  a,b=row[-2:]; vals=row[:-2]+[a+b]
  csv.writer(out).writerow([name,i+1,*vals])
  p=Canvas(str(root/f'{name}_{i+1}_{y}.pdf'),pagesize=(595,842))
  p.setTitle(f'{name} • {y} • Выписка из годового отчёта')
  ink='#162F48';teal='#07675E';gray='#455C6C'
  def txt(x,y,s,size=11,bold=False,col=ink,right=False):
   p.setFillColor(col);p.setFont('B' if bold else 'A',size)
   (p.drawRightString if right else p.drawString)(x,y,str(s))
  def rect(x,y,w,h,col):
   p.setFillColor(col);p.rect(x,y,w,h,stroke=0,fill=1)
  rect(0,833,595,9,teal)
  txt(40,789,'ВЫПИСКА ИЗ ГОДОВОГО ОТЧЁТА',10,True,teal)
  txt(555,789,'ГОД '+str(i+1),10,True,teal,True)
  txt(40,742,('Beyond Meat' if by else name)+'  /  '+str(y),29,True)
  txt(40,715,f'Финансовый год завершён {date[2:]}.{date[:2]}.{y}   •   Консолидированные данные',11,False,gray)
  rect(40,657,515,32,ink)
  txt(53,668,'Показатель',11,True,'white');txt(542,668,'тыс. долл. США' if by else 'млн долл. США',11,True,'white',True)
  for j,(k,v) in enumerate(zip(labels,vals)):
   yy=657-31*(j+1)
   rect(40,yy,515,31,'#EFF4F7' if j%2==0 else '#FAFBFC')
   txt(53,yy+11,k,11);txt(542,yy+11,f'{v:,}'.replace(',',' '),11,True,ink,True)
  txt(40,253,'Как получены значения',12,True,teal)
  txt(40,231,f'EBIT = прибыль до налога + процентные расходы = {a} + {b} = {a+b}.',10)
  txt(40,213,f'Обязательства = краткосрочные + долгосрочные = {vals[4]} + {vals[5]-vals[4]} = {vals[5]}.' if by else f'Обязательства = активы − собственный капитал = {vals[2]} − {vals[2]-vals[5]} = {vals[5]}.' if intel else 'Валовая прибыль соответствует строке Gross margin в денежном выражении.',10)
  txt(40,195,'Накопленный дефицит указан со знаком минус. Долг взят по строке Convertible senior notes, net.' if by else 'Чистая прибыль приведена до распределения между владельцами долей.' if intel else 'Дебиторская задолженность приведена за вычетом резерва.',10)
  txt(40,177,'Долгосрочный долг указан без части, подлежащей погашению в течение года.',10)
  rect(40,146,515,1,'#C6D6DF')
  txt(40,121,f'Открыть первоисточник    /    {name}  '+('Form 10-K' if intel else ('Full Year Results' if by else 'Annual Report'))+f'  {2023 if by and i==2 else y}',11,True,teal)
  txt(40,101,url,8.5,False,gray);p.linkURL(url,(40,93,556,138),relative=0)
  txt(40,76,'Данные по итогам года. Для 2022 года использована сравнительная колонка за 2022 год.' if by and i==2 else 'Сверка по отчёту о прибыли, балансу и примечанию о процентных расходах.',10,False,gray)
  txt(40,46,'Учебная выписка для «ФинМодели». Оригинал опубликован по ссылке выше.',9,False,gray)
  p.save()
out.close()
(root/'Sources.txt').write_text('\n'.join(links))
