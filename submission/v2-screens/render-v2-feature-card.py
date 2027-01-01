from PIL import Image, ImageDraw, ImageFont, ImageOps
from pathlib import Path
p=Path(__file__).parent
fonts=Path('/usr/share/fonts/truetype/artifacts')
def ft(name,size): return ImageFont.truetype(str(fonts/name),size)
ser='playfair-display/PlayfairDisplay_400Regular.ttf'; reg='inter/Inter_400Regular.ttf'; bold='inter/Inter_700Bold.ttf'
bg='#F7F4EA'; green='#12392F'; gold='#B87939'; muted='#48685B'
im=Image.new('RGB',(1920,1080),bg); d=ImageDraw.Draw(im)
def text(pt,t,size,f=reg,c=green): d.text(pt,t,font=ft(f,size),fill=c)
d.ellipse((78,63,126,111),fill=gold); d.ellipse((96,52,134,91),fill=bg)
text((150,66),'08 / WHAT’S NEW',27,bold,gold)
d.line((80,139,1840,139),fill='#DEDCD0',width=3)
text((80,180),'From a night to ongoing care',73,ser)
text((84,280),'Live v2 demo — every action is simulated.',33,reg,muted)
left=Image.open(p/'v2-rescue-journey.jpg')
right=Image.open(p/'v2-monthly-ledger.jpg')
# Crop the actual rescue photo and story panel, and the active monthly pledge.
for box,source,crop,heading,detail in [
 ((80,365,635,905),left,(168,145,800,1265),'Rescue journey','Operator-written care notes'),
 ((682,365,1237,905),right,(888,359,1548,964),'Monthly care','Explicit rollover consent'),
 ((1284,365,1839,905),right,(165,971,1546,1449),'Public ledger','Net gifts, fees and match')
]:
 x,y,x2,y2=box
 d.rounded_rectangle(box,radius=24,fill='#FFFEF8',outline='#DEDCD0',width=2)
 text((x+25,y+23),heading,36,ser)
 shot=source.crop(crop); shot.thumbnail((x2-x-44,390),Image.Resampling.LANCZOS)
 im.paste(shot,(x+(x2-x-shot.width)//2,y+91+(395-shot.height)//2))
 text((x+25,y2-53),detail,24,bold,muted)
   
# Highlight the simulated ledger amount without making the screenshot unreadable.
text((1309,766),'RM56.10 allocated to care',27,bold,gold)
d.line((80,968,1840,968),fill='#DEDCD0',width=3)
text((80,988),'pet.aivet.work',26,bold)
text((1424,988),'V2 · NO REAL CHARGES',26,bold,gold)
im.save(p/'v2-feature-card.png',optimize=True)
