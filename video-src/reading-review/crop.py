import json,os
from PIL import Image,ImageDraw
C=json.load(open('crops.json'));os.makedirs('art',exist_ok=True)
for k,d in C.items():
    im=Image.open(f'ref/{k}.png').convert('RGB');W=1500;sheet=Image.new('RGB',(W,640),'white');dr=ImageDraw.Draw(sheet);x=y=0;rh=0
    for n,(a,b,w,h) in d.items():
        c=im.crop((a,b,a+w,b+h));c.resize((w*2,h*2),Image.LANCZOS).save(f'art/{k}-{n}.png')
        if x+w>W:x=0;y+=rh+16;rh=0
        sheet.paste(c,(x,y+12));dr.text((x,y),n,fill='red');x+=w+8;rh=max(rh,h)
    sheet.crop((0,0,W,y+rh+16)).save(f'sheet-{k}.png')
