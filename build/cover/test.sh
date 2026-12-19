$PY build/cover/c.py && sh build/lo.sh build/Report.docx && $PY - <<'PY'
import pypdfium2 as p
d=p.PdfDocument('build/Report.pdf');o=p.PdfDocument('build/cover/Report.pdf')
print(len(d),len(o))
print([i+1 for i in range(1,len(o)) if o[i].render(scale=1).to_pil().tobytes()!=d[i].render(scale=1).to_pil().tobytes()])
d[0].render(scale=0.8).to_pil().save('build/cover/new.png')
PY
