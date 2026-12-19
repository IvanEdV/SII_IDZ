$PY build/task/change.py && sh build/lo.sh build/Report.docx && $PY build/view.py Report 129 6
$PY - <<'PY'
import pypdfium2 as p
d=p.PdfDocument('build/Report.pdf');o=p.PdfDocument('build/task/Report.pdf')
print(o[0].render().to_pil().tobytes()==d[0].render().to_pil().tobytes())
for i,page in enumerate(d):
 t=page.get_textpage().get_text_bounded()
 print(i+1,t[:430 if i in (1,2) or 13<=i<16 else 22].replace('\r\n',' '))
PY
