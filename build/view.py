from PIL import Image,ImageDraw
import pypdfium2 as pdf,sys
d=pdf.PdfDocument('build/'+sys.argv[1]+'.pdf')
w=int(sys.argv[2]); cols=int(sys.argv[3])
h=round(w*d[0].get_height()/d[0].get_width())
print(len(d))
a=Image.new('RGB',((w+4)*cols,(h+4)*((len(d)+cols-1)//cols)),'#999999')
for i,page in enumerate(d):
 im=page.render(scale=w/page.get_width()).to_pil()
 a.paste(im,((i%cols)*(w+4),(i//cols)*(h+4)))
a.save('build/'+sys.argv[1]+'.png')
