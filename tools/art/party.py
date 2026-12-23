from lib import *
from chars import FRONT, BACK, SIDE, SIDE2, pal, step_fb
O='#2a1c2e'
ROWS=[(FRONT,step_fb(FRONT),False),(BACK,step_fb(BACK),False),(SIDE,SIDE2,False),(SIDE,SIDE2,True)]
def figure(cv,ox,oy,rows,flip,hair,shirt,pants,hat=None,cape=None,side=0):
    """a 16x25 frame: 4 rows of headroom, then the 16x21 body. side: -1 faces left, 1 faces right"""
    P=pal(hair,shirt,pants)
    cv.sprite(ox,oy+4,rows,P,flip)
    if cape:
        for y in range(16,23):
            w=(y-16)//2
            xs=(3-w//2,4-w//2,11+w//2,12+w//2) if side==0 else ((11+w,12+w) if side<0 else (3-w,4-w))
            for x in xs: cv.px(ox+x,oy+y,cape)
    if hat=='point':
        for i,(a,b) in enumerate([(7,9),(6,10),(6,11),(5,11),(4,12)]): cv.rect(ox+a,oy+1+i,b-a,1,'#5a4ab0')
        cv.rect(ox+2,oy+6,12,2,'#5a4ab0'); cv.rect(ox+2,oy+8,12,1,O); cv.rect(ox+5,oy+5,6,1,'#f0c860'); cv.rect(ox+7,oy,2,1,O)
    if hat=='helm':
        cv.rect(ox+4,oy+4,8,1,O); cv.rect(ox+3,oy+5,10,4,'#c4ccdc'); cv.rect(ox+4,oy+5,4,2,'#eef2fc'); cv.rect(ox+3,oy+9,10,1,'#7c86a4')
        cv.rect(ox+7,oy+1,3,4,'#e04848'); cv.rect(ox+8,oy,2,1,'#e04848')
    if hat=='straw':
        cv.rect(ox+5,oy+3,6,3,'#e8c060'); cv.rect(ox+2,oy+6,12,2,'#e8c060'); cv.rect(ox+2,oy+8,12,1,'#9c7430'); cv.rect(ox+5,oy+5,6,1,'#c04040')
def sheet(path,scale,**look):
    cv=Canvas(32,100)
    for r,(a,b,flip) in enumerate(ROWS):
        side=0 if r<2 else (-1 if r==2 else 1)
        figure(cv,0,r*25,a,flip,side=side,**look); figure(cv,16,r*25,b,flip,side=side,**look)
    cv.save(path,scale)
def still(cv,x,y,facing=0,shadow=True,**look):
    """draw one standing figure with its feet at y+25"""
    a,b,flip=ROWS[facing]
    if shadow: cv.blendell(x+1,y+22,14,5,'#1a1030',90)
    figure(cv,x,y,a,flip,side=0 if facing<2 else (-1 if facing==2 else 1),**look)
HERO=dict(hair='#2e2436',shirt='#d8503c',pants='#34406a',cape='#f0b040')
MAGE=dict(hair='#d8d0e8',shirt='#4a5cc0',pants='#2c2c58',hat='point')
KNIGHT=dict(hair='#a85a30',shirt='#4c8c5c',pants='#5a4a34',hat='helm')
ELDER=dict(hair='#e8e4f0',shirt='#8c5a9c',pants='#4a3a58')
CHILD=dict(hair='#8a4a28',shirt='#40a0b0',pants='#3a4468',hat='straw')
FISHER=dict(hair='#5a3a2a',shirt='#d89a38',pants='#4a4a30',hat='straw')
