import sys,numpy as np
from PIL import Image
from scipy import ndimage as ndi
img=np.array(Image.open(sys.argv[1]).convert('RGB')).astype(int)
bg=np.median(np.concatenate([img[3:30,3:30].reshape(-1,3)]),axis=0)
print('bg',bg)
d=np.abs(img-bg).sum(2);m=d>110
lab,n=ndi.label(ndi.binary_dilation(m,iterations=2))
for i,s in enumerate(ndi.find_objects(lab),1):
    h=s[0].stop-s[0].start;w=s[1].stop-s[1].start
    if 50<=h<=110 and 22<=w<=60: print(s[1].start,s[0].start,w,h)
