import numpy as np,shapely,math,os,pyarrow.parquet as pq
from PIL import Image,ImageDraw
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','data')
LON,LAT,MX,MY=-4.4160,36.7190,89230,110990          # local frame: metres, x east, z south
X0,X1,Z0,Z1,C=-1650,1700,-1300,1300,10              # baked area and terrain cell
NX,NZ=(X1-X0)//C+1,(Z1-Z0)//C+1
loc=lambda g:shapely.transform(g,lambda c:np.c_[(c[:,0]-LON)*MX,-(c[:,1]-LAT)*MY])
BOX=shapely.box(X0,Z0,X1,Z1)
def rows(k):
    r=pq.read_table(f'{D}/{k}.parquet').to_pylist()
    for q in r:
        q['g']=loc(shapely.from_wkb(q['geometry']));q['n']=(q.get('names') or {}).get('primary')
    return r
def polys(g):
    if g.is_empty:return []
    if g.geom_type=='Polygon':return [g]
    return [p for h in getattr(g,'geoms',[]) for p in polys(h)]
def lines(g):
    if g.is_empty:return []
    if g.geom_type in('LineString','LinearRing'):return [g]
    return [p for h in getattr(g,'geoms',[]) for p in lines(h)]
def flag(r,f):return any(f in (q['values'] or []) for q in (r.get('road_flags') or []))
WID=dict(primary=13,secondary=10,tertiary=8,residential=6,unclassified=6,living_street=5,service=4,unknown=4,pedestrian=6,footway=2.4,steps=2.6,path=2,cycleway=2,track=3)
def width(r,d=4): # carriageway in metres; the avenue of the park has three lanes each way, the Alameda two
    if r['n']=='Alameda Principal' and r['class'] in('secondary','tertiary'):return 15.5
    return 20 if r['n']=='Paseo del Parque' and r['class'] in('secondary','tertiary') and r['g'].length>300 else WID.get(r['class'],d)
def raster(geoms,res,val=1.0,ss=1):
    w,h=int((X1-X0)/res),int((Z1-Z0)/res);im=Image.new('L',(w*ss,h*ss));d=ImageDraw.Draw(im);s=ss/res
    for g in geoms:
        for p in polys(g):
            f=lambda c:[((x-X0)*s,(z-Z0)*s) for x,z in np.asarray(c.coords)[:,:2]]
            if p.interiors:
                x,z,a,b=p.bounds;o=(int((x-X0)*s)-2,int((z-Z0)*s)-2);t=Image.new('L',(int((a-x)*s)+5,int((b-z)*s)+5));e=ImageDraw.Draw(t)
                sh=lambda c:[(u-o[0],v-o[1]) for u,v in f(c)]
                e.polygon(sh(p.exterior),fill=255)
                for i in p.interiors:e.polygon(sh(i),fill=0)
                im.paste(255,o,t)
            else:d.polygon(f(p.exterior),fill=255)
    return im
class Ground:
    def __init__(s):s.H=np.load(f'{D}/H.npy')
    def __call__(s,x,z):
        u=np.clip((np.asarray(x,'f8')-X0)/C,0,NX-1.001);v=np.clip((np.asarray(z,'f8')-Z0)/C,0,NZ-1.001)
        i=u.astype(int);j=v.astype(int);a=u-i;b=v-j;H=s.H;p,q,r,t=H[j,i],H[j,i+1],H[j+1,i],H[j+1,i+1]
        return np.where(a+b<1,p+(q-p)*a+(r-p)*b,t+(r-t)*(1-a)+(q-t)*(1-b))   # same split as the mesh
