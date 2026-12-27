# Wider surroundings: low-detail building boxes and relief for the horizon
import numpy as np,math,io,urllib.request,pyarrow.fs as fs,pyarrow.dataset as ds,pyarrow.compute as pc,shapely,concurrent.futures as cf
from PIL import Image
LON,LAT,MX,MY=-4.4160,36.7190,89230,110990
def tiles(z,W,S,E,N,out):
    n=2**z;X=lambda lo:(lo+180)/360*n;Y=lambda la:(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n
    X0,X1,Y0,Y1=int(X(W)),int(X(E)),int(Y(N)),int(Y(S));a=np.zeros(((Y1-Y0+1)*256,(X1-X0+1)*256),'f4')
    def g(q):
        x,y=q;im=np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png').read())).convert('RGB')).astype('f4')
        a[(y-Y0)*256:(y-Y0+1)*256,(x-X0)*256:(x-X0+1)*256]=im[...,0]*256+im[...,1]+im[...,2]/256-32768
    with cf.ThreadPoolExecutor(12) as p:list(p.map(g,[(x,y) for x in range(X0,X1+1) for y in range(Y0,Y1+1)]))
    np.savez(out,a=a,X0=X0,Y0=Y0,Z=z);print(out,a.shape,a.max())
tiles(13,-4.50,36.66,-4.33,36.78,'data/dem13.npz');tiles(10,-4.95,36.45,-3.95,37.10,'data/dem10.npz')
W,S,E,N=-4.475,36.690,-4.350,36.755
f=fs.S3FileSystem(anonymous=True,region='us-west-2');b=pc.field
d=ds.dataset('overturemaps-us-west-2/release/2026-12-16.0/theme=buildings/type=building/',filesystem=f,format='parquet')
t=d.to_table(columns=['num_floors','height','geometry'],filter=(b('bbox','xmin')<E)&(b('bbox','xmax')>W)&(b('bbox','ymin')<N)&(b('bbox','ymax')>S)).to_pylist()
o=[]
for r in t:
    g=shapely.transform(shapely.from_wkb(r['geometry']),lambda c:np.c_[(c[:,0]-LON)*MX,-(c[:,1]-LAT)*MY])
    if g.area<110:continue
    c=g.centroid
    if -1675<c.x<1725 and -1325<c.y<1325:continue
    q=np.array(shapely.minimum_rotated_rectangle(g).exterior.coords);u,v=q[1]-q[0],q[2]-q[1];lu,lv=np.hypot(*u),np.hypot(*v);k=math.sqrt(min(1,g.area/(lu*lv)))
    o.append((c.x,c.y,lu*k,lv*k,math.atan2(u[1],u[0]),(r['height'] or (r['num_floors'] or 2)*3.1+1)))
o=np.array(o,'f4');np.save('data/farb.npy',o);print(len(t),len(o),o.max(0),o.min(0))
