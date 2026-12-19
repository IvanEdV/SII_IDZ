from docx import Document
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
import json,openpyxl
from pathlib import Path
pdfmetrics.registerFont(TTFont('Arial','/System/Library/Fonts/Supplemental/Arial.ttf'))
d=json.loads(Path('src/examples.ts').read_text().split('=',1)[1])[0]
fields=['Выручка 2110','Чистая прибыль 2400','Активы 1600','Оборотные активы 1200','Краткосрочные обязательства 1500','Все обязательства','Запасы 1210','Дебиторская задолженность 1230','Долгосрочный долг 1410','Валовая прибыль 2100','Нераспределённая прибыль 1370','EBIT']
for j,row in enumerate(d['values']):
 year=d['year']-j
 name='examples/C_4586'+('_'+str(year) if j else '')
 doc=Document()
 pdf=Canvas(name+'.pdf')
 wb=openpyxl.Workbook()
 wb.active.column_dimensions['A'].width=60
 lines=[f'Компания C_4586. Отчёт за {year} год','Учебный пример. Все суммы приведены в одной единице.','']+[k+' '+v.replace('.',',') for k,v in zip(fields,row)]
 for i,line in enumerate(lines):
  pdf.setFont('Arial',21 if not i else 13)
  pdf.drawString(55,770-i*40,line)
  if i==0:doc.add_heading(line,1)
  else:doc.add_paragraph(line)
  wb.active.append([line])
 pdf.save()
 doc.save(name+'.docx')
 wb.save(name+'.xlsx')
