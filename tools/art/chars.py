from lib import *
from PIL import Image
FRONT=BODY[:]
def back(rows):
    out=list(rows)
    for j in range(5,10): out[j]=out[j].replace('s','h').replace('e','h').replace('c','h').replace('S','h')
    for j in range(12,15): out[j]=out[j].replace('w','j')
    return out
BACK=back(FRONT)
def step_fb(rows):
    r=list(rows); r[18]="....kppkkppk...."; r[19]="....kbbkkppk...."; r[20]="........kbbk...."; return r
SIDE=[
"......kkkkk.....",
"....kkhhhhhkk...",
"...khhhhhhhhhk..",
"...khhhhhhhhhhk.",
"..kssshhhhhhhhk.",
"..kssssshhhhhhk.",
"..ksssssshhhhhk.",
"..ksesssssshhk..",
"..ksessssshhhk..",
"...kcsssshhhk...",
"....ksssskkk....",
".....kkkkk......",
".....kjjjjk.....",
"....kjjjjjjk....",
"....kjjkjjjk....",
"....kjjkjjjk....",
"....kjsskjjk....",
".....kppppk.....",
".....kppppk.....",
".....kppppk.....",
".....kbbbbk.....",
]
SIDE2=SIDE[:17]+["....kppppppk....","...kppk..kppk...","..kbbk....kppk..","..........kbbk.."]
def pal(hair,shirt,pants,skin='#f4c7a1'):
    return {'k':'#2a1c2e','h':hair,'H':hair,'s':skin,'S':skin,'e':'#2a1c2e','c':'#ee9d90','j':shirt,'w':'#f6f1e8','p':pants,'b':'#2a2230'}
def sheet(path,scale,hair='#2e2436',shirt='#e05a3a',pants='#2f3f66'):
    """columns: frame A, frame B; rows: down, up, left, right"""
    cv=Canvas(32,84); P=pal(hair,shirt,pants)
    for row,(a,b,flip) in enumerate([(FRONT,step_fb(FRONT),False),(BACK,step_fb(BACK),False),(SIDE,SIDE2,False),(SIDE,SIDE2,True)]):
        cv.sprite(0,row*21,a,P,flip); cv.sprite(16,row*21,b,P,flip)
    cv.save(path,scale)
def draw(cv,x,y,rows=FRONT,hair='#2e2436',shirt='#e05a3a',pants='#2f3f66',shadow=True,flip=False):
    if shadow: cv.blendell(x+1,y+18,14,5,'#1a1030',80)
    cv.sprite(x,y,rows,pal(hair,shirt,pants),flip)
