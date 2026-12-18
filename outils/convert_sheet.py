"""Usage: convert_sheet.py SRC OUTDIR REF PAL [--keepref]
REF = wmin,wmax,hmin,hmax[,ymin,ymax]  (boite du perso de reference, composante dilatee)
PAL = fichier palette ou '' (sans quantification)"""
import sys,os,numpy as np
sys.path.insert(0,os.path.dirname(__file__))
from pixelize import palette_image,hex2rgb
from scipy import ndimage as ndi
from PIL import Image
src,out,ref,palp=sys.argv[1:5];keep='--keepref' in sys.argv
img=np.asarray(Image.open(src).convert('RGB'));ii=img.astype(int)
magm=(ii[...,0]>200)&(ii[...,2]>200)&(ii[...,1]<40)
bg=np.median(ii[magm],axis=0)
mask=np.abs(ii-bg).sum(2)>110
white=((ii.min(2)>205)&((ii.max(2)-ii.min(2))<45))|((ii[...,0]>215)&(ii[...,2]>215)&(ii[...,1]>40))
# dividers: long white lines
hl=ndi.binary_opening(white,structure=np.ones((1,70)));vl=ndi.binary_opening(white,structure=np.ones((70,1)))
div=ndi.binary_dilation(hl|vl,iterations=2)
mask&=~div
lab,_=ndi.label(ndi.binary_dilation(mask,iterations=2))
boxes=[]
for i,sl in enumerate(ndi.find_objects(lab),1):
    part=mask[sl]&(lab[sl]==i)
    if part.sum()<25: continue
    ys,xs=np.where(part);x0,y0,x1,y1=xs.min()+sl[1].start,ys.min()+sl[0].start,xs.max()+sl[1].start+1,ys.max()+sl[0].start+1
    wf=white[y0:y1,x0:x1][part[ys.min():ys.max()+1,xs.min():xs.max()+1]].mean()
    if (y1-y0)<=18 and wf>0.35: continue   # texte
    if part.sum()<70 and (y1-y0)<16: continue
    boxes.append((x0,y0,x1,y1))
r=[float(v) for v in ref.split(',')]
def isref(b):
    w,h=b[2]-b[0]+4,b[3]-b[1]+4
    ok=r[0]<=w<=r[1] and r[2]<=h<=r[3]
    if len(r)>4: ok&=r[4]<=b[1]<=r[5]
    return ok
refs=[b for b in boxes if isref(b)]
hh=float(np.median([b[3]-b[1] for b in refs]));scale=64/hh
print('refs',len(refs),'h',hh,'scale',round(scale,3),'total',len(boxes))
sp=[b for b in boxes if keep or b not in refs]
sp.sort(key=lambda b:(b[1]+b[3])/2)
rows=[];cur=[sp[0]]
for b in sp[1:]:
    if (b[1]+b[3])/2-np.mean([(c[1]+c[3])/2 for c in cur])<45: cur.append(b)
    else: rows.append(cur);cur=[b]
rows.append(cur)
pal=palette_image(palp) if palp else None
outl=np.array(hex2rgb('#18141a'),dtype='uint8');os.makedirs(out,exist_ok=True);n=0
for row in rows:
    row.sort(key=lambda b:b[0])
    for (x0,y0,x1,y1) in row:
        n+=1
        crop=img[y0:y1,x0:x1].copy();ci=crop.astype(int)
        mag=(ci[...,0]>140)&(ci[...,2]>130)&(ci[...,1]<130)&(ci[...,0]-ci[...,1]>90)&(ci[...,2]-ci[...,1]>90)
        m=ndi.binary_fill_holes(mask[y0:y1,x0:x1])&~mag
        m=ndi.binary_opening(m,iterations=1)|(m&ndi.binary_erosion(m,iterations=2));crop[~m]=outl
        w=max(1,round((x1-x0)*scale));h=max(1,round((y1-y0)*scale))
        sm=Image.fromarray(crop).resize((w,h),Image.BOX)
        al=Image.fromarray((m*255).astype('uint8')).resize((w,h),Image.BOX).point(lambda v:255 if v>140 else 0)
        if pal is not None: sm=sm.quantize(palette=pal,dither=Image.NONE).convert('RGB')
        o=sm.convert('RGBA');o.putalpha(al);o.save(f'{out}/s{n:03d}.png')
print('sprites',n)
