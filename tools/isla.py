# The traffic island of the Avenida de Cánovas del Castillo reaches east to the statue, as on the satellite picture; the map cuts it short.
# python3 tools/isla.py  (from the working copy, after bake_street.py; can be repeated)
import json,numpy as np,shapely
from PIL import Image
X0,Z0,RES,REACH=-1650,-1300,.625,2.
old=[(341.28,-92.12),(341.3,-91.16),(341.6,-90.26),(342.16,-89.5),(342.9,-88.92),(343.8,-88.6),(344.76,-88.54),(352.78,-87.7),(364,-85.9),(378.6,-83.9),(379.4,-84.4),(379.2,-85.2),(371,-93.5),(362,-98.6),(355.06,-101),(353.86,-101.2),(352.92,-101),(347.86,-99.5),(345.76,-98.4),(345.04,-97.7),(343.74,-96.22),(341.86,-93.6)]
isl=shapely.Polygon(old).buffer(0);isl=isl.buffer(-1).buffer(1.3).buffer(-.3).simplify(.03);bed=isl.buffer(-.9)
f='site/data/edges.webp';im=np.asarray(Image.open(f).convert('RGB')).copy();i0,i1,j0,j1=[int(v) for v in((335-X0)/RES,(382-X0)/RES,(-108-Z0)/RES,(-77-Z0)/RES)]
x,z=np.meshgrid(X0+(np.arange(i0,i1)+.5)*RES,Z0+(np.arange(j0,j1)+.5)*RES)
def sd(g):
    p=shapely.points(x,z);d=shapely.distance(g.exterior,p);return np.where(shapely.contains(g,p),d,-d)
enc=lambda d:np.clip(np.round(127.5+d/REACH*127.5),0,255).astype('u1');w=im[j0:j1,i0:i1]
w[...,0]=np.minimum(w[...,0],enc(-sd(isl)));w[...,1]=np.maximum(w[...,1],enc(sd(bed)));Image.fromarray(im).save(f,lossless=True,quality=60,method=4)
s=json.load(open('site/data/street.json'));n=0
for k,r in enumerate(s['kerb']):
    c=np.array(r).reshape(-1,3);p=np.cumsum(c[:,:2],0)/50
    if (p[:,0]>330).all() and (p[:,0]<385).all() and (p[:,1]>-110).all() and (p[:,1]<-75).all():
        a=np.round(np.asarray(isl.exterior.coords)[:,:2]*50).astype(int);a0=np.round(p*50).astype(int);ccw=lambda q:np.sum(q[:-1,0]*q[1:,1]-q[1:,0]*q[:-1,1])>0
        if ccw(a)!=ccw(a0):a=a[::-1]
        d=np.diff(a,axis=0,prepend=np.zeros((1,2),int));s['kerb'][k]=[int(v) for q in d for v in(*q,0)];n+=1
assert n==1,n
json.dump(s,open('site/data/street.json','w'),separators=(',',':'));print('area',round(isl.area),'statue inside',isl.contains(shapely.Point(370.4,-88.1).buffer(1.9)))
