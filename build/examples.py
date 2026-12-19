from docx import Document
from reportlab.pdfgen.canvas import Canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont
pdfmetrics.registerFont(TTFont('Arial','/System/Library/Fonts/Supplemental/Arial.ttf'))
doc=Document()
pdf=Canvas('examples/C_4586.pdf')
lines=['Компания C_4586','Учебный пример по данным за 2009 год','Все суммы приведены в одной единице измерения.','',
'Баланс','Активы 1600 198,950','Оборотные активы 1200 27,402','Краткосрочные обязательства 1500 281,909','Долгосрочные обязательства 1400 0,114','','Финансовые результаты','Выручка 2110 134,049','Чистая прибыль 2400 (24,859)']
for i,line in enumerate(lines):
 pdf.setFont('Arial',21 if i in (0,4,10) else 13)
 pdf.drawString(55,770-i*36,line)
 if i in (0,4,10):doc.add_heading(line,1)
 else:doc.add_paragraph(line)
pdf.save()
doc.save('examples/C_4586.docx')
import openpyxl
wb=openpyxl.Workbook()
for s in lines:wb.active.append([s])
wb.save('examples/C_4586.xlsx')
