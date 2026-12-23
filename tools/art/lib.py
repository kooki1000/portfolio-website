import random, math
from PIL import Image, ImageDraw

def C(h, a=255):
    h=h.lstrip('#'); h=''.join(c*2 for c in h) if len(h)==3 else h; return (int(h[0:2],16),int(h[2:4],16),int(h[4:6],16),a)

BAYER=[[0,8,2,10],[12,4,14,6],[3,11,1,9],[15,7,13,5]]

class Canvas:
    def __init__(s,w,h,bg=None):
        s.w,s.h=w,h
        s.im=Image.new('RGBA',(w,h),C(bg) if bg else (0,0,0,0))
        s.d=ImageDraw.Draw(s.im)
    def px(s,x,y,c):
        if 0<=x<s.w and 0<=y<s.h: s.im.putpixel((int(x),int(y)),C(c) if isinstance(c,str) else c)
    def rect(s,x,y,w,h,c):
        if w<=0 or h<=0: return
        s.d.rectangle([x,y,x+w-1,y+h-1],fill=C(c) if isinstance(c,str) else c)
    def box(s,x,y,w,h,c,o):
        s.rect(x,y,w,h,o); s.rect(x+1,y+1,w-2,h-2,c)
    def poly(s,pts,c,o=None):
        s.d.polygon(pts,fill=C(c) if c else None,outline=C(o) if o else None)
    def line(s,pts,c,w=1):
        s.d.line(pts,fill=C(c),width=w)
    def ell(s,x,y,w,h,c,o=None):
        s.d.ellipse([x,y,x+w-1,y+h-1],fill=C(c),outline=C(o) if o else None)
    def blend(s,x,y,w,h,c,a):
        ov=Image.new('RGBA',(s.w,s.h),(0,0,0,0))
        ImageDraw.Draw(ov).rectangle([x,y,x+w-1,y+h-1],fill=C(c,a))
        s.im.alpha_composite(ov); s.d=ImageDraw.Draw(s.im)
    def blendpoly(s,pts,c,a):
        ov=Image.new('RGBA',(s.w,s.h),(0,0,0,0))
        ImageDraw.Draw(ov).polygon(pts,fill=C(c,a))
        s.im.alpha_composite(ov); s.d=ImageDraw.Draw(s.im)
    def blendell(s,x,y,w,h,c,a):
        ov=Image.new('RGBA',(s.w,s.h),(0,0,0,0))
        ImageDraw.Draw(ov).ellipse([x,y,x+w-1,y+h-1],fill=C(c,a))
        s.im.alpha_composite(ov); s.d=ImageDraw.Draw(s.im)
    def gradient(s,y0,y1,stops,x0=0,x1=None):
        """stops: list of (pos 0..1, hex); ordered dithering between neighbours"""
        x1=s.w if x1 is None else x1
        for y in range(y0,y1):
            t=(y-y0)/max(1,(y1-y0-1))
            for i in range(len(stops)-1):
                p0,c0=stops[i]; p1,c1=stops[i+1]
                if p0<=t<=p1: break
            f=(t-p0)/max(1e-6,p1-p0)
            a,b=C(c0),C(c1)
            for x in range(x0,x1):
                # 3 dithered sub-steps between stops
                k=f*4; base=int(k); frac=k-base
                if frac>(BAYER[y%4][x%4]+0.5)/16: base+=1
                m=min(4,base)/4
                s.im.putpixel((x,y),tuple(int(a[j]+(b[j]-a[j])*m) for j in range(3))+(255,))
    def sprite(s,x,y,rows,pal,flip=False):
        for j,row in enumerate(rows):
            if flip: row=row[::-1]
            for i,ch in enumerate(row):
                if ch!='.' and ch in pal: s.px(x+i,y+j,pal[ch])
    def save(s,path,scale=1):
        im=s.im
        if scale!=1: im=im.resize((s.w*scale,s.h*scale),Image.NEAREST)
        im.save(path)

FONT={
'A':"010 101 111 101 101",'B':"110 101 110 101 110",'C':"011 100 100 100 011",'D':"110 101 101 101 110",
'E':"111 100 110 100 111",'F':"111 100 110 100 100",'G':"011 100 101 101 011",'H':"101 101 111 101 101",
'I':"111 010 010 010 111",'J':"001 001 001 101 010",'K':"101 101 110 101 101",'L':"100 100 100 100 111",
'M':"101 111 111 101 101",'N':"110 101 101 101 101",'O':"010 101 101 101 010",'P':"110 101 110 100 100",
'Q':"010 101 101 110 011",'R':"110 101 110 101 101",'S':"011 100 010 001 110",'T':"111 010 010 010 010",
'U':"101 101 101 101 111",'V':"101 101 101 101 010",'W':"101 101 111 111 101",'X':"101 101 010 101 101",
'Y':"101 101 010 010 010",'Z':"111 001 010 100 111",' ':"000 000 000 000 000",'!':"010 010 010 000 010",
'4':"101 101 111 001 001",'0':"111 101 101 101 111",'2':"110 001 010 100 111",'1':"010 110 010 010 111",'$':"011 110 010 011 110",
}
def text_w(t,sc=1): return (len(t)*4-1)*sc
def text(cv,x,y,t,c,sc=1):
    for ch in t:
        g=FONT.get(ch,FONT[' ']).split()
        for j,row in enumerate(g):
            for i,b in enumerate(row):
                if b=='1': cv.rect(x+i*sc,y+j*sc,sc,sc,c)
        x+=4*sc

# ---------- characters (16 x 21) ----------
BODY=[
".....kkkkkk.....",
"...kkhhhhhhkk...",
"..khhhHHhhhhhk..",
"..khhHHhhhhhhk..",
".khhhhhhhhhhhhk.",
".khhhssshhsshhk.",
".khsssssssssshk.",
".khssessssesshk.",
"..kssessssessk..",
"..kscsssssscsk..",
"...kssssssssk...",
"....kkkkkkkk....",
"...kjjjwwjjjk...",
"..kjjjjwwjjjjk..",
".kjjkjjwwjjkjjk.",
".kjjkjjjjjjkjjk.",
".ksskjjjjjjkssk.",
"..kkkppppppkkk..",
"....kppkkppk....",
"....kppkkppk....",
"....kbbkkbbk....",
]
def person(cv,x,y,hair='#3a2a3a',hair2=None,shirt='#2f6fb0',pants='#34405e',skin='#f4c7a1',shadow=True,shoe='#2a2230'):
    if shadow: cv.blendell(x+1,y+18,14,5,'#1a1030',80)
    pal={'k':'#2a1c2e','h':hair,'H':hair2 or hair,'s':skin,'e':'#2a1c2e','c':'#ee9d90','j':shirt,'w':'#f6f1e8','p':pants,'b':shoe}
    cv.sprite(x,y,BODY,pal)

# ---------- nature ----------
def tree(cv,x,y,r=11,pal=('#2f6b3f','#3f8a48','#5aab52','#8fcf63'),trunk=True,shadow=True):
    """(x,y) = base centre"""
    o='#1f4434'
    if shadow: cv.blendell(x-r,y-4,int(r*2.1),8,'#16301f',90)
    if trunk:
        cv.rect(x-3,y-8,6,9,'#5a3a2e'); cv.rect(x-3,y-8,2,9,'#7a5238')
    cy=y-8-r+3
    blobs=[(0,0,r),(-r*0.62,r*0.32,r*0.7),(r*0.62,r*0.32,r*0.7),(0,-r*0.5,r*0.72)]
    for bx,by,br in blobs: cv.ell(int(x+bx-br-1),int(cy+by-br-1),int(br*2+2),int(br*2+2),o)
    for bx,by,br in blobs: cv.ell(int(x+bx-br),int(cy+by-br),int(br*2),int(br*2),pal[0])
    for bx,by,br in blobs: cv.ell(int(x+bx-br*0.95),int(cy+by-br),int(br*1.7),int(br*1.55),pal[1])
    for bx,by,br in [blobs[3],blobs[1],blobs[0]]:
        cv.ell(int(x+bx-br*0.75),int(cy+by-br*0.85),int(br*1.05),int(br*0.9),pal[2])
    rnd=random.Random(x*31+y)
    for _ in range(int(r*3.2)):
        a=rnd.random()*6.28; d=rnd.random()**0.5*r*0.95
        px,py=int(x+math.cos(a)*d),int(cy+math.sin(a)*d*0.9)
        c=pal[3] if (py<cy and px<x+3) else pal[0]
        cv.px(px,py,c); cv.px(px+1,py,c)
