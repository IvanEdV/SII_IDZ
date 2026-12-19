from docx import Document
from docx.oxml.ns import qn
from copy import deepcopy
from io import BytesIO
s=Document('delivery/SII_lab_4.docx');d=Document('build/cover/Report.docx')
b=d._element.body
els=[deepcopy(x) for x in list(s._element.body)[:34]]
for i,j in [(11,3),(14,5)]:els[i].xpath('.//w:t')[0].text=d.paragraphs[j].text
for style in s.styles:
 if style.style_id in ('6','7'):d.styles.element.append(deepcopy(style.element))
rid=d.part.get_or_add_image(BytesIO(s.part.rels['rId5'].target_part.blob))[0]
for el in els:
 for x in el.iter():
  for k in (qn('r:id'),qn('r:embed')):
   if x.get(k)=='rId5':x.set(k,rid)
for x in els[33].xpath('.//w:br'):x.getparent().remove(x)
for x in list(b)[:11]:b.remove(x)
for i,x in enumerate(els):
 if i!=20:b.insert(b.index(next(e for e in b if e.xpath('.//w:t[text()="Оглавление"]'))),x)
d.save('build/Report.docx')
