"""Draws the launcher's logo and icons and writes them into the script as packed Zen images.

Run: python tools/oled_images.py   (needs Pillow, and Yu Gothic Bold from Windows)
Replaces everything between the IMAGES markers in scripts/vaporsoft-launcher.gpc.
"""
from pathlib import Path
from PIL import ImageFont
from PIL import Image,ImageDraw
import math
K=16
class P:
    def __init__(s,n): s.n=n; s.k=n/24*K; s.im=Image.new('L',(n*K,n*K),0); s.d=ImageDraw.Draw(s.im)
    def q(s,*a): return [v*s.k for v in a]
    def ell(s,cx,cy,r,f=255): s.d.ellipse(s.q(cx-r,cy-r,cx+r,cy+r),fill=f)
    def rect(s,x,y,w,h,f=255,r=0): s.d.rounded_rectangle([v-(1 if i>1 else 0) for i,v in enumerate(s.q(x,y,x+w,y+h))],radius=r*s.k,fill=f)
    def poly(s,p,f=255): s.d.polygon([(x*s.k,y*s.k) for x,y in p],fill=f)
    def line(s,p,w,f=255):
        s.d.line([(x*s.k,y*s.k) for x,y in p],fill=f,width=round(w*s.k),joint='curve')
        for x,y in p: s.ell(x,y,w/2,f)
    def out(s,th=127): return s.im.resize((s.n,s.n),Image.BOX).point(lambda v:255 if v>th else 0)
def aim(p):
    p.ell(12,12,9); p.ell(12,12,7,0)
    for a in ((11,0,2,8),(11,16,2,8),(0,11,8,2),(16,11,8,2)): p.rect(*a)
    p.rect(11,11,2,2)
def recoil(p): # the climb above, the pull down below
    p.line([(4,6),(12,1.6),(20,6)],2); p.rect(9,7,6,8); p.poly([(3,14),(21,14),(12,23.5)])
def fire(p): # three rounds in flight
    for x,y,t in ((9,1,6),(14,9,11),(9,17,6)):
        p.rect(x,y,2,6); p.rect(x+3,y,3,6); p.poly([(x+6,y),(x+7.5,y),(x+10.4,y+3),(x+7.5,y+6),(x+6,y+6)]); p.rect(x-1-t+2,y+1,t-3,1); p.rect(x-t+3,y+4,t-4,1)
def macro(p): p.poly([(14.5,0),(3.5,13.4),(10.6,13.4),(8,24),(20.5,9.4),(13.4,9.4),(17.5,0)])
def move(p): # boot with speed lines
    p.poly([(7,3),(14,3),(14.5,8.5),(18,11.5),(23,13),(23.6,17),(5,17),(6,10)]); p.rect(5,18,19,3); p.rect(14,10,3,1,0); p.rect(12,8,3,1,0)
    p.rect(1,5,4,2); p.rect(0,10,4,2); p.rect(1,15,3,2)
def setup(p):
    for i in range(8):
        a=i*math.pi/4; c,s=math.cos(a),math.sin(a); r=11.4 if i%2==0 else 11.9; t=2.1 if i%2==0 else 2.4; q=lambda r,t:(12+r*c-t*s,12+r*s+t*c)
        p.poly([q(6,-t),q(r,-t),q(r,t),q(6,t)])
    p.ell(12,12,8.2); p.ell(12,12,3.9,0)
def guns(p): # pistol, side view
    p.rect(1,4,22,7); p.rect(2,3,2,1); p.rect(20,3,2,1)
    for x in (4,6,8): p.rect(x,6,1,3,0)
    p.rect(3,12,16,2); p.poly([(3,12),(10.5,12),(7.5,22),(0.5,22)]); p.rect(9,12,8,7); p.rect(11,14,4,3,0); p.rect(12,14,1,2)
def slots(p): # backpack
    p.rect(8,0,8,5,255,2.5); p.rect(10,2,4,3,0); p.rect(3,3,18,20,255,5); p.rect(6,12,12,1.4,0); p.rect(6,12,1.4,8,0); p.rect(16.6,12,1.4,8,0)
    p.rect(11,11,2,5); p.rect(0,11,2,9); p.rect(22,11,2,9); p.rect(8,7,8,1.4,0)
def game(p): # controller
    p.poly([(5,5),(19,5),(22,9),(24,18),(22,20.5),(19.5,20.5),(16,15.5),(8,15.5),(4.5,20.5),(2,20.5),(0,18),(2,9)])
    p.rect(5,9,6,2,0); p.rect(7,7,2,6,0); p.rect(17,7,2,2,0); p.rect(15,10,2,2,0); p.rect(19,10,2,2,0); p.rect(6,3,4,1); p.rect(14,3,4,1)
def game16(p):
    p.poly([(3,3),(13,3),(15,6),(16,12),(14.5,14),(13,14),(10.5,10.5),(5.5,10.5),(3,14),(1.5,14),(0,12),(1,6)])
    p.rect(3,6,3,1,0); p.rect(4,5,1,3,0); p.rect(11,5,1,1,0); p.rect(10,7,1,1,0); p.rect(12,7,1,1,0); p.rect(4,1,3,1); p.rect(9,1,3,1)
def slots16(p):
    p.rect(5,0,6,3); p.rect(7,1,2,2,0); p.rect(2,2,12,14,255,3); p.rect(4,8,8,1,0); p.rect(4,8,1,5,0); p.rect(11,8,1,5,0); p.rect(7,8,2,3); p.rect(0,7,1,7); p.rect(15,7,1,7); p.rect(5,5,6,1,0)
def guns16(p):
    p.rect(0,2,16,5); p.rect(1,1,1,1); p.rect(14,1,1,1); p.rect(2,3,1,3,0); p.rect(4,3,1,3,0)
    p.poly([(2,7),(7,7),(5,15),(0,15)]); p.rect(6,7,6,5); p.rect(8,8,2,2,0)
def aim16(p):
    p.ell(8,8,6.6); p.ell(8,8,5,0)
    for a in ((7,0,2,5),(7,11,2,5),(0,7,5,2),(11,7,5,2),(7,7,2,2)): p.rect(*a)
def recoil16(p):
    p.line([(2,4),(8,1),(14,4)],1.4); p.rect(6,5,4,5); p.poly([(2,9.5),(14,9.5),(8,16)])
def fire16(p):
    for x,y in ((5,2),(7,9)):
        p.rect(x,y,1,5); p.rect(x+2,y,4,5); p.rect(x+6,y+1,2,3); p.rect(x-5,y+1,4,1); p.rect(x-4,y+3,3,1)
def macro16(p): p.poly([(9.5,0),(2,9),(7,9),(5,16),(14,6.2),(9,6.2),(12,0)])
def move16(p):
    p.poly([(5,2),(9.5,2),(10,6),(15.5,8.6),(15.8,11),(4,11),(4.6,6)]); p.rect(4,12,12,2); p.rect(0,3,3,1); p.rect(0,6,3,1); p.rect(0,9,3,1); p.rect(9,7,2,1,0)
SMALL=dict(guns=guns16,slots=slots16,game=game16,aim=aim16,recoil=recoil16,fire=fire16,macro=macro16,move=move16)
D=dict(guns=guns,slots=slots,game=game,recoil=recoil,aim=aim,fire=fire,macro=macro,move=move,setup=setup)
def make(n): 
    o={}
    for k,f in D.items():
        p=P(n)
        if n==16 and k in SMALL: p.k=K; f=SMALL[k]
        f(p); o[k]=p.out()
    return o

def logo():
    f=ImageFont.truetype('C:/Windows/Fonts/YuGothB.ttc',40); im=Image.new('L',(100,80),0)
    d=ImageDraw.Draw(im); d.text((5,5),'\u4eee',fill=255,font=f); d.text((45,5),'\u60f3',fill=255,font=f)
    im=im.point(lambda v:255 if v>110 else 0); return im.crop(im.getbbox())
def body(im,pad='    '):
    w,h=im.size; b=[1 if im.getpixel((x,y)) else 0 for y in range(h) for x in range(w)]; b+=[0]*(-len(b)%8)
    v=['0x%02X'%int(''.join(map(str,b[i:i+8])),2) for i in range(0,len(b),8)]
    return pad+'%d, %d,\n'%(w,h)+',\n'.join(pad+', '.join(v[i:i+12]) for i in range(0,len(v),12))
def table(name,icons):
    return 'const image %s[] = {\n'%name+',\n'.join('    { // %s\n%s\n    }'%(k,body(im,'        ')) for k,im in icons.items())+'\n};\n'
if __name__=='__main__':
    p=Path(__file__).resolve().parents[1]/'scripts/vaporsoft-launcher.gpc'; t=p.read_text(encoding='utf-8')
    a,b='// IMAGES BEGIN\n','// IMAGES END'
    img='const image LOGO = {\n'+body(logo())+'\n};\n'+table('ICON_BIG',make(24))+table('ICON_SMALL',make(16))
    i,j=t.index(a)+len(a),t.index(b); p.write_text(t[:i]+img+t[j:],encoding='utf-8',newline='\n')
