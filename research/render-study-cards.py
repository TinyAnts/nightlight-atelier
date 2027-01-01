"""Render reviewer-ready visual summaries from the dated aggregate study CSV."""
from pathlib import Path
import csv
from PIL import Image, ImageDraw, ImageFont

HERE=Path(__file__).parent
rows=list(csv.DictReader((HERE/'2027-01-01-study-aggregate.csv').open()))
a,b=rows
n=sum(int(r['completed']) for r in rows)
fonts=Path('/usr/share/fonts/truetype/artifacts')
def font(name,size):
    return ImageFont.truetype(str(fonts/name),size)
SER='playfair-display/PlayfairDisplay_400Regular.ttf'
BODY='inter/Inter_400Regular.ttf'
BOLD='inter/Inter_700Bold.ttf'
BG='#F7F4EA'; GREEN='#12392F'; ACC='#B87939'; MUTED='#48685B'; LIGHT='#DEDCD0'; WHITE='#FFFEF8'
def text(draw,xy,s,size,fontname=BODY,color=GREEN,anchor=None):
    draw.text(xy,s,font=font(fontname,size),fill=color,anchor=anchor)
def base(kicker,title,subtitle):
    im=Image.new('RGB',(1920,1080),BG); d=ImageDraw.Draw(im)
    d.ellipse((78,63,126,111),fill=ACC); d.ellipse((96,52,134,91),fill=BG)
    text(d,(150,87),kicker.upper(),27,BOLD,ACC,'lm')
    d.line((80,139,1840,139),fill=LIGHT,width=3)
    text(d,(80,184),title,75,SER)
    text(d,(84,289),subtitle,31,BODY,MUTED)
    d.line((80,968,1840,968),fill=LIGHT,width=3)
    text(d,(80,1009),'pet.aivet.work/study',27,BOLD,anchor='lm')
    text(d,(1840,1009),'INTERIM  ·  1 JAN 2027',26,BOLD,ACC,'rm')
    return im,d
def panel(d,box):
    d.rounded_rectangle(box,radius=26,fill=WHITE,outline=LIGHT,width=2)
def bar(d,x,y,w,maximum,value,color):
    d.rounded_rectangle((x,y,x+w,y+20),10,fill='#E9E8DD')
    d.rounded_rectangle((x,y,x+int(w*value/maximum),y+20),10,fill=color)
im,d=base('08 / supporter study','Does a portrait change the offer?','25 submissions  ·  12 care-only and 13 care + portrait')
for x,heading,field,maximum,formatter,delta in [
    (80,'Hypothetical gift','mean_intended_gift_rm',20,lambda v:f'RM{v:.2f}','+RM1.09'),
    (980,'Confidence rating','mean_confidence_1_5',5,lambda v:f'{v:.2f}/5','+1.60 points')
]:
    panel(d,(x,360,x+860,820))
    text(d,(x+36,391),heading,42,SER)
    for i,(r,label,c) in enumerate([(a,'Care only',MUTED),(b,'Care + portrait',GREEN)]):
        v=float(r[field]); yy=485+i*111
        text(d,(x+38,yy),label,30,BODY)
        text(d,(x+822,yy),formatter(v),36,BOLD,anchor='ra')
        bar(d,x+38,yy+50,784,maximum,v,c)
    text(d,(x+38,751),delta,38,BOLD,ACC)
text(d,(84,856),'Exploratory convenience sample. Hypothetical choices, no real payments.',33,BODY)
text(d,(84,904),'Both groups: 100% considered a gift. No statistical or generalizable uplift claim.',26,BODY,MUTED)
im.save(HERE/'2027-01-01-study-comparison.png',optimize=True)

im,d=base('09 / product feedback','What should we improve next?','Keepsake preferences and self-reported usability')
panel(d,(80,360,940,898));panel(d,(980,360,1840,898))
text(d,(118,395),'Preferred keepsake',43,SER)
for i,(field,label) in enumerate([('format_framed','Framed portrait'),('format_print','Unframed print'),('format_digital','Digital image')]):
    v=sum(int(r[field]) for r in rows); y=482+i*104
    text(d,(120,y),label,29)
    text(d,(902,y),f'{v}/{n}  ·  {v/n:.0%}',32,BOLD,anchor='ra')
    bar(d,120,y+47,780,n,v,GREEN if i==0 else MUTED)
text(d,(120,825),'22 of 25 preferred a physical format.',29,BOLD,ACC)
text(d,(1018,395),'Where people needed help',43,SER)
for i,(field,label) in enumerate([('calendar_alone','Calendar completed alone'),('fee_understood','Fee understood'),('portrait_alone','Portrait task completed alone')]):
    v=sum(int(r[field]) for r in rows); y=482+i*104
    text(d,(1020,y),label,29)
    text(d,(1802,y),f'{v}/{n}  ·  {v/n:.0%}',32,BOLD,anchor='ra')
    bar(d,1020,y+47,780,n,v,ACC if i==0 else GREEN)
text(d,(1020,825),'Next: clearer calendar and fee breakdown.',27,BOLD,ACC)
text(d,(84,929),'Voluntary sample; self-reported task completion. Preferences are not purchases.',27,BODY,MUTED)
im.save(HERE/'2027-01-01-study-product-feedback.png',optimize=True)
