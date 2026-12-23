"""Optional poster maker. Requires Python 3, reportlab and Pillow."""
import sys
from urllib.parse import urlsplit
from reportlab.pdfgen.canvas import Canvas
from reportlab.lib.pagesizes import A4
from reportlab.graphics.barcode import qrencoder
from PIL import Image, ImageDraw
if len(sys.argv)!=2:raise SystemExit("Supply the new public https URL")
u=urlsplit(sys.argv[1])
if u.scheme!='https' or not u.hostname or u.path not in ('','/') or u.query or u.fragment or u.username or u.password:raise SystemExit("Use the site's public HTTPS root address")
url='https://'+u.netloc+'/'
q=qrencoder.QRCode(None,qrencoder.QRErrorCorrectLevel.Q)
q.addData(url)
q.make()
n=q.getModuleCount()
g='#10382e'
im=Image.new('RGB',((n+10)*24,)*2,'white')
d=ImageDraw.Draw(im)
for y in range(n):
 for x in range(n):
  if q.isDark(y,x):d.rectangle(((x+5)*24,(y+5)*24,(x+6)*24-1,(y+6)*24-1),fill=g)
im.save('HiddenCreekQR.png')
w,h=A4
c=Canvas('HiddenCreekPoster.pdf',pagesize=A4)
c.setTitle('Hidden Creek Resort | Zipline registration')
def line(y,t,size,bold=True,color=g):
 font='Helvetica-Bold' if bold else 'Helvetica'
 c.setFont(font,min(size,size*(w-60)/c.stringWidth(t,font,size)))
 c.setFillColor(color)
 c.drawCentredString(w/2,y,t)
c.setFillColor(g);c.rect(0,684,w,h-684,fill=1,stroke=0)
line(800,'H I D D E N   C R E E K   R E S O R T',14,True,'#daefda')
line(748,'Karibu Hidden Creek!',37,True,'white')
line(709,'ZIPLINE    /    CHEPSEON, KERICHO    /    KSh 1,000',13,True,'#ffe3aa')
line(641,'Scan here to register',23)
line(615,'Changanua hapa ili ujisajili',18,False)
c.drawImage('HiddenCreekQR.png',(w-306)/2,306,306,306)
c.linkURL(url,(42,265,w-42,680))
line(296,'Show your number and receipt to our team.',16)
line(273,'Onyesha mhudumu namba yako na risiti.',15,False)
c.setFillColor('#e6f1e9');c.roundRect(26,79,w-52,165,13,fill=1,stroke=0)
line(214,'Registering a rider aged 7 to 17?',17)
line(190,'A parent or legal guardian must come along, give permission',14,False)
line(171,'in person and stay until the ride ends.',14,False)
line(141,'Unamsajili mtoto wa miaka 7 hadi 17?',15)
line(117,'Mzazi au mlezi halali lazima aje na mtoto, atoe ruhusa ana kwa ana',13,False)
line(99,'na abaki hadi safari iishe.',13,False)
line(49,'Check with us before paying.  /  Tuulize kabla ya kulipa.',14)
line(20,'0700 514 164',16)
c.save()
