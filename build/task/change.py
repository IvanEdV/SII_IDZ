from docx.enum.text import WD_BREAK
from docx import Document
from docx.shared import Mm,Pt
from docx.oxml.ns import qn
from docx.text.paragraph import Paragraph
from copy import deepcopy
from docx.enum.table import WD_ROW_HEIGHT_RULE
d=Document('build/task/Report.docx')
a=d.paragraphs
def clone(p,anchor):
 e=deepcopy(p._p);anchor._p.addprevious(e);return Paragraph(e,anchor._parent)
def remove(e):e.getparent().remove(e)
for p in a[135:]:remove(p._p)
remove(a[43]._p)
a[115].runs[-1].text=''
h=clone(a[44],a[30])
for x in h._p.xpath('./w:bookmarkStart|./w:bookmarkEnd'):remove(x)
h.runs[0].text='Задание кафедры'
for t in ['Разработайте программное обеспечение или используйте функционал пакетов программных систем R, Python и др. Проверьте работоспособность программного обеспечения на тестовом примере.', 'Тема работы — '+a[12].text.split(': ',1)[1]+'.']:
 p=clone(a[45],a[30]);p.runs[0].text=t
pr=deepcopy(d.sections[0]._sectPr)
for x in pr.xpath('./w:footerReference'):remove(x)
p._p.get_or_add_pPr().append(pr)
a[30].paragraph_format.page_break_before=False
for x in d.sections[-1]._sectPr.xpath('./w:titlePg'):remove(x)
for j,i in enumerate([44,51,59,66,73,86,94,102,110,116]):
 title=str(j+1)+' '+(a[i].text.split(' ',1)[1] if j else 'Постановка задачи')
 a[i].runs[0].text=title
 a[31+j].runs[0].text=title+'\t';a[31+j].runs[-2].text=str(j+4)
title='11 Демонстрация работы программы'
h=clone(a[44],a[123]);h.runs[0].text=title
for e in h._p.xpath('./w:bookmarkStart|./w:bookmarkEnd'):e.set(qn('w:id'),'12')
h._p.xpath('./w:bookmarkStart')[0].set(qn('w:name'),'Section12')
entry=clone(a[31],a[41]);entry.runs[0].text=title+'\t';entry.runs[-2].text='14'
entry._p.xpath('.//w:instrText')[0].text=' PAGEREF Section12 '+chr(92)+'h '
a[41].runs[-2].text='17';a[42].runs[-2].text='18'
for j,t in enumerate(['Ввод финансовых показателей компании за три года','Оценка риска банкротства компании C_4586','Расчётные коэффициенты за три года','Результаты пакетного анализа компаний из CSV-файла','Сравнение восьми структур сети на валидационной выборке','Потери по эпохам и матрица ошибок MLP-7 на тестовой выборке'],1):
 tb=d.add_table(rows=2,cols=1);tb.autofit=False
 a[123]._p.addprevious(tb._tbl)
 top,cap=[row.cells[0].paragraphs[0] for row in tb.rows]
 tb.rows[0].height=Mm(96 if j<3 else 102);tb.rows[0].height_rule=WD_ROW_HEIGHT_RULE.AT_LEAST
 top.alignment=cap.alignment=1;top.paragraph_format.line_spacing=1.0;top.paragraph_format.keep_with_next=True
 cap.paragraph_format.line_spacing=1.15;cap.paragraph_format.space_after=Pt(6)
 cap.add_run('Рисунок '+str(j)+' – '+t)
 if j in [2,4]:
  br=a[123].insert_paragraph_before();br.paragraph_format.line_spacing=Pt(1);br.add_run().add_break(WD_BREAK.PAGE)
 elif j in [1,3,5]:
  a[123].insert_paragraph_before().paragraph_format.line_spacing=Pt(2)
d.save('build/Report.docx')
