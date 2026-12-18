import sys,os,numpy as np
sys.path.insert(0,'outils')
from pixelize import *
from PIL import Image
src='planches originales/planche_p1_terrain_nature_camp.png'
img=np.asarray(Image.open(src).convert('RGB'))
bg=auto_bg(img)
diff=np.abs(img.astype(int)-np.array(bg)).sum(axis=2)
mask=diff>110
lab,_=ndi.label(ndi.binary_dilation(mask,iterations=3))
boxes=[]
for i,sl in enumerate(ndi.find_objects(lab),1):
    part=mask[sl]&(lab[sl]==i)
    if part.sum()<25: continue
    ys,xs=np.where(part)
    boxes.append((xs.min()+sl[1].start,ys.min()+sl[0].start,xs.max()+sl[1].start+1,ys.max()+sl[0].start+1))
heroes=[b for b in boxes if b[0]>1440 and b[3]-b[1]>80]
boxes=[b for b in boxes if b not in heroes]
hh=np.median([b[3]-b[1] for b in heroes]);scale=64/hh
print('hero h',hh,'scale',scale,'n',len(boxes))
# rows by y center
boxes.sort(key=lambda b:(b[1]+b[3])/2)
rows=[];cur=[boxes[0]]
for b in boxes[1:]:
    if (b[1]+b[3])/2-np.mean([(c[1]+c[3])/2 for c in cur])<35: cur.append(b)
    else: rows.append(cur);cur=[b]
rows.append(cur)
pal=palette_image(sys.argv[1]) if len(sys.argv)>1 and sys.argv[1] else None
outl=np.array(hex2rgb('#18141a'),dtype='uint8')
out=sys.argv[2] if len(sys.argv)>2 else 'pack pixel/p1_brut';os.makedirs(out,exist_ok=True)
for r,row in enumerate(rows,1):
    row.sort(key=lambda b:b[0])
    for c,(x0,y0,x1,y1) in enumerate(row,1):
        crop=img[y0:y1,x0:x1].copy();ci=crop.astype(int);mag=(ci[...,0]>140)&(ci[...,2]>130)&(ci[...,1]<130)&(ci[...,0]-ci[...,1]>90)&(ci[...,2]-ci[...,1]>90)
        m=ndi.binary_fill_holes(mask[y0:y1,x0:x1])&~mag;m=ndi.binary_opening(m,iterations=1)|(m&ndi.binary_erosion(m,iterations=2));crop[~m]=outl
        w=max(1,round((x1-x0)*scale));h=max(1,round((y1-y0)*scale))
        sm=Image.fromarray(crop).resize((w,h),Image.BOX)
        al=Image.fromarray((m*255).astype('uint8')).resize((w,h),Image.BOX).point(lambda v:255 if v>140 else 0)
        sm=sm.quantize(palette=pal,dither=Image.NONE).convert('RGB') if pal is not None else sm
        o=sm.convert('RGBA');o.putalpha(al);o.save(f'{out}/r{r:02d}_c{c:02d}.png')
    print(r,len(row))
