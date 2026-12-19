from docx import Document
from docx.shared import Mm,Pt
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.enum.text import WD_TAB_ALIGNMENT as Tab,WD_TAB_LEADER as Lead
from pathlib import Path
import re
d=Document('build/sto/original.docx');a=d.paragraphs;s=d.sections[0]
s.left_margin=Mm(25);s.top_margin=s.bottom_margin=s.right_margin=Mm(20)
def node(tag,**attrs):
 x=OxmlElement('w:'+tag)
 for k,v in attrs.items():x.set(qn('w:'+k),str(v))
 return x
d.settings.element.append(node('autoHyphenation',val=1))
d.styles['Normal'].element.get_or_add_rPr().append(node('lang',val='ru-RU'))
def fmt(p,t,size=14,align=0,after=0,b=False,lh=1,before=0,indent=0):
 p.clear();p.alignment=align
 pf=p.paragraph_format;pf.first_line_indent=Mm(indent);pf.line_spacing=float(lh);pf.space_before=Pt(before);pf.space_after=Pt(after)
 r=p.add_run(t);r.font.name='Times New Roman';r.font.size=Pt(size);r.bold=b
 return p
def nohy(p):p._p.get_or_add_pPr().append(node('suppressAutoHyphens'))
def tab(p,w,kind=Tab.LEFT,leader=Lead.SPACES):p.paragraph_format.tab_stops.add_tab_stop(Mm(w),kind,leader)
def cover(i,t,sz=14,after=0,b=False,before=0,align=1):
 p=fmt(a[i],t,sz,align,after,b,1,before);nohy(p);return p
cover(0,'МИНИСТЕРСТВО НАУКИ И ВЫСШЕГО ОБРАЗОВАНИЯ РФ',12,12,True)
cover(1,'ФЕДЕРАЛЬНОЕ ГОСУДАРСТВЕННОЕ БЮДЖЕТНОЕ\nОБРАЗОВАТЕЛЬНОЕ УЧРЕЖДЕНИЕ ВЫСШЕГО ОБРАЗОВАНИЯ\n«ЛИПЕЦКИЙ ГОСУДАРСТВЕННЫЙ ТЕХНИЧЕСКИЙ УНИВЕРСИТЕТ»',12,56,True)
p=cover(2,'Институт (факультет)\tИнститут компьютерных наук\nКафедра\tАвтоматизированные системы управления',14,68,False,0,0);tab(p,57)
cover(3,'ИНДИВИДУАЛЬНОЕ ДОМАШНЕЕ ЗАДАНИЕ',15,17,True)
cover(4,'По дисциплине: «Системы искусственного интеллекта»',14,6)
cover(5,'На тему: «Выбор оптимальной структуры нейронной сети для оценки риска банкротства компаний по финансовым показателям»',14,68)
def sign(i,rows):
 t=d.add_table(rows=2,cols=4);t.autofit=False
 widths=[38,26,47,54]
 for j,v in enumerate(widths):t.columns[j].width=Mm(v)
 for k,r in enumerate(t.rows):
  for j,c in enumerate(r.cells):c.width=Mm(widths[j])
  if i==7:r.cells[0].merge(r.cells[1])
  for j,c in enumerate(r.cells):
   if i==7 and j==1:continue
   p=fmt(c.paragraphs[0],rows[k][j],10 if k else 14,0 if i==6 and j==0 else 1,0,False,1,1);nohy(p)
   if not k and (i==7 or j):
    br=node('pBdr');br.append(node('bottom',val='single',sz=5,space=1,color='000000'));p._p.get_or_add_pPr().append(br)
 a[i]._p.addprevious(t._tbl)
sign(6,[['Студент','ПИ-23-2','','Волокитин И. Э.'],['','группа','подпись, дата','фамилия, инициалы']])
cover(6,'Руководитель',14,0,False,32,0)
sign(7,[['ассистент','','','Первушин О.С.'],['ученая степень, ученое звание','','подпись, дата','фамилия, инициалы']])
cover(7,'',1)
cover(8,'Липецк 2026',14,0,False,166)
for p in a[9:]:p.paragraph_format.widow_control=False
heads=[23,30,38,45,52,59,67,75,83,89,96,102,108]
for i in [9]+heads:
 p=a[i];t={9:'Оглавление',23:'Введение',96:'Заключение',102:'Список использованных источников',108:'Приложение А\n(справочное)\nТексты функций и скриптов'}.get(i,p.text)
 fmt(p,t,14,int(i==108),12,True,1.5,0,0 if i==108 else 1.25);nohy(p)
 p.style=d.styles['Heading 1']
 p.runs[0].font.color.rgb=__import__('docx').shared.RGBColor(0,0,0)
 p.paragraph_format.page_break_before=True
for j,i in enumerate(heads):
 name='Section'+str(j)
 q=a[i]._p;q.insert(1,node('bookmarkStart',id=j,name=name));q.append(node('bookmarkEnd',id=j))
 p=a[10+j];label=p.text.split('\t')[0];fmt(p,label+'\t',14,0,3,False,1.5)
 p.paragraph_format.tab_stops.clear_all();tab(p,163,Tab.RIGHT,Lead.DOTS)
 p.add_run()._r.append(node('fldChar',fldCharType='begin'))
 el=node('instrText');el.text=' PAGEREF '+name+' '+chr(92)+'h ';p.add_run()._r.append(el)
 p.add_run()._r.append(node('fldChar',fldCharType='separate'));p.add_run(str(3+j));p.add_run()._r.append(node('fldChar',fldCharType='end'))
for i in range(24,108):
 p=a[i]
 if i in heads:continue
 if p.text.startswith('Таблица '):
  fmt(p,p.text,14,0,4,False,1.15,5);p.paragraph_format.keep_with_next=True;nohy(p)
 elif p.text.strip() and i!=63:
  p.paragraph_format.first_line_indent=Mm(1.25)
  if i>=103:
   p.alignment=3;p.paragraph_format.space_after=Pt(5)
   p.runs[0].text=re.sub(r'^(\d)\. ',r'\1 ',p.text).replace('(дата обращения ','(дата обращения: ')
for i,t in {34:'Распределение компаний приведено в таблице 1.',46:'Состав серий приведён в таблице 3.',53:'Число параметров приведено в таблице 4.',68:'В таблице 6 приведены результаты победителей.',88:'Код программы приведён в приложении А.',90:'Оценки обеих компаний приведены в таблице 10.'}.items():a[i].add_run(' '+t)
a[62].add_run(' F1 вычисляют по формуле (1).')
p=fmt(a[63],'\tF1 = 2TP / (2TP + FP + FN).\t(1)',14,0,5,False,1.5,5)
tab(p,82.5,Tab.CENTER);tab(p,164,Tab.RIGHT)
for t in d.tables[:10]:
 for k,r in enumerate(t.rows):
  tr=r._tr.get_or_add_trPr();tr.append(node('cantSplit'))
  if not k:tr.append(node('tblHeader'))
  for c in r.cells:
   c.vertical_alignment=1
   for sh in c._tc.xpath('./w:tcPr/w:shd'):sh.getparent().remove(sh)
   for p in c.paragraphs:
    nohy(p);p.paragraph_format.line_spacing=1.0;p.paragraph_format.space_before=p.paragraph_format.space_after=Pt(2)
a[109].paragraph_format.first_line_indent=Mm(1.25)
for i,p in enumerate(a[110:],110):
 nohy(p)
 if i%2==0:
  p.paragraph_format.keep_with_next=True;p.paragraph_format.first_line_indent=Mm(1.25)
 else:
  p.paragraph_format.line_spacing=Pt(11)
  for r in p.runs:r.font.size=Pt(9)
for p in s.footer.paragraphs:
 p.paragraph_format.line_spacing=1.0;p.alignment=1
def eq(p,t,num):
 fmt(p,'\t'+t+'\t('+str(num)+')',14,0,3,False,1.15,3)
 tab(p,82.5,Tab.CENTER);tab(p,164,Tab.RIGHT)
def add(p,t,indent=0):
 q=p.insert_paragraph_before()
 fmt(q,t,14,0,0,False,1.15,0,indent)
 return q
p=a[53]
add(p,'Скрытый слой сети вычисляет вектор признаков по формуле (1).',1.25)
eq(p.insert_paragraph_before(),'h = ReLU(xW + b),',1)
add(p,'где x — вектор входных значений,\n       W — матрица весов,\n       b — вектор смещений,\n       ReLU(u) = max(0, u) — функция активации.')
fmt(p,'Выход сети p = 1 / (1 + exp(−z)) сравнивают с порогом. Число параметров приведено в таблице 4.',14,3,0,False,1.5,0,1.25)
p=a[58]
add(p,'Потери вычисляют по формуле бинарной кросс-энтропии (2).',1.25)
eq(p.insert_paragraph_before(),'L = −y ln(p) − (1 − y) ln(1 − p),',2)
add(p,'где y — фактический класс,\n       p — выход сети.')
fmt(p,'Градиенты вычисляют обратным распространением ошибки. Веса обновляют методом Adam [4] с шагом 0,002, β₁ = 0,9, β₂ = 0,999 и ε = 10⁻⁸. Размер группы — до 64 примеров.',14,3,0,False,1.5,0,1.25)
a[62].runs[-1].text=' F1 вычисляют по формуле (3).'
eq(a[63],'F1 = 2TP / (2TP + FP + FN).',3)
for p in a[23:102]:
 for r in p.runs:
  r.text=re.sub(r'(таблиц[аеуы]|формуле) (\d+|\()',r'\1 \2',r.text)
for i in range(111,len(a),2):
 import textwrap
 src=Path(a[i-1].text.split()[-1])
 t='\n'.join(x for l in src.read_text().splitlines() for x in (textwrap.wrap(l,83,replace_whitespace=False,drop_whitespace=False,subsequent_indent='  ') or ['']))
 a[i].runs[0].text=t

d.save('build/sto/Report.docx')
