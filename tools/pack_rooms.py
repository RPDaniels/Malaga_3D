# room slices -> site/data/rooms.webp: 8 columns (variant*4+slice), 13 rows (kinds)
import sys,numpy as np
from PIL import Image,ImageFilter
D,out=sys.argv[1],sys.argv[2];W,H=512,304;A=Image.new('RGBA',(W*8,H*13))
for i in range(26):
    for j in range(4):
        try:a=np.frombuffer(open(f'{D}/{i}_{j}.raw','rb').read(),'u1').reshape(H,W,4)[::-1].copy()
        except FileNotFoundError:continue
        im=Image.fromarray(a,'RGBA')
        if j<3: # colour under the transparent parts, so that smaller sizes get no dark rims
            al=a[...,3:].astype('f4')/255;o=a[...,:3].astype('f4');pm=Image.fromarray(np.dstack([o*al,al*255]).round().astype('u1'),'RGBA');solid=al>.6;done=solid.copy()
            for r in (3,12,50):
                b=np.asarray(pm.filter(ImageFilter.GaussianBlur(r))).astype('f4');m=~done&(b[...,3:]>8);o=np.where(m,b[...,:3]*255/np.maximum(b[...,3:],1),o);done|=m
            a[...,:3]=np.clip(o,0,255);im=Image.fromarray(a,'RGBA')
        A.paste(im,((i%2*4+j)*W,i//2*H))
A.save(out,quality=78,method=5,exact=True);print(A.size)
