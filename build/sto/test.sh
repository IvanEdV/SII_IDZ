$PY build/sto/create.py && sh build/lo.sh build/sto/Report.docx && $PY build/view.py Report 139 6
$PY - <<'PY'
import pypdfium2 as p
d=p.PdfDocument('build/Report.pdf')
for i,page in enumerate(d):
 if i<17:print(i+1,page.get_textpage().get_text_bounded()[:24].replace('\r\n',' '))
 if i in [0,1,6]:page.render(scale=1).to_pil().save(f'build/sto/{i}.png')
PY
