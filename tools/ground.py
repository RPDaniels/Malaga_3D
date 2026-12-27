# Bare-ground heights: the source relief includes rooftops, so take buildings off and smooth the streets
from common import *
from scipy import ndimage as nd
d=np.load(f'{D}/dem.npz');a=d['a'];n=2**15
B=rows('building');PT=rows('part');W=rows('water');L=rows('land')
xs=np.arange(X0,X1+1,C);zs=np.arange(Z0,Z1+1,C);gx,gz=np.meshgrid(xs,zs)
lo=LON+gx/MX;la=np.radians(LAT-gz/MY)
px=((lo+180)/360*n-d['X0'])*256-.5;py=((1-np.arcsinh(np.tan(la))/math.pi)/2*n-d['Y0'])*256-.5
dem=nd.map_coordinates(nd.gaussian_filter(a,3),[py,px],order=1,mode='nearest')
hs=np.zeros((520,670));pb={}
im=Image.new('F',(670,520));dr=ImageDraw.Draw(im)
for r in B+PT:
    f=r['num_floors'] or (0 if r['has_parts'] else 2) if 'has_parts' in r else (r['num_floors'] or 1)
    for p in polys(r['g']):dr.polygon([((x-X0)/5,(z-Z0)/5) for x,z in np.asarray(p.exterior.coords)[:,:2]],fill=f*3.1)
bh=nd.gaussian_filter(np.asarray(im),8)          # 40 m footprint of the radar relief
bh=nd.map_coordinates(bh,[(gz-Z0)/5,(gx-X0)/5],order=1,mode='nearest')
wood=np.asarray(raster([r['g'] for r in L if r['class'] in('wood','scrub','heath')],10).filter(__import__('PIL.ImageFilter',fromlist=['x']).GaussianBlur(3)),'f4')/255
wood=nd.map_coordinates(wood,[(gz-Z0)/10,(gx-X0)/10],order=1,mode='nearest')
G=dem-.95*bh
hill=np.clip(wood*1.6,0,1);lowp=nd.percentile_filter(G,35,size=9)
S=nd.gaussian_filter(lowp,2.6);T=nd.gaussian_filter(dem-.6*bh,.8);H=S*(1-hill)+T*hill
sea=raster([r['g'] for r in W if r['class'] in('ocean','dock')]+[r['g'] for r in W if r['class']=='river' and r['g'].geom_type=='Polygon' and r['g'].bounds[1]>300],5)
import shapely.ops
q=rows('infra');qu=raster([r['g'] for r in q if r['class'] in('quay','breakwater','pier')],5)
wat=(np.asarray(sea)>0)&~(np.asarray(qu)>0);sand=np.asarray(raster([r['g'] for r in L if r['class'] in('sand','beach')],5))>0
dist=nd.distance_transform_edt(~wat)*5;dist=nd.map_coordinates(dist,[(gz-Z0)/5,(gx-X0)/5],order=1,mode='nearest')
cap=1.9+np.maximum(0,dist-40)*.035;H=np.where(hill<.3,np.minimum(H,cap+hill*60),H)
H=np.maximum(nd.gaussian_filter(H,1.2)*(1-hill)+H*hill,1.7)
# beaches slope into the water
ds=nd.distance_transform_edt(~sand)*5;ds=nd.map_coordinates(ds,[(gz-Z0)/5,(gx-X0)/5],order=1,mode='nearest')
inw=nd.distance_transform_edt(wat)*5;inw=nd.map_coordinates(inw,[(gz-Z0)/5,(gx-X0)/5],order=1,mode='nearest')
nears=(ds<12)&(dist<260);prof=np.where(inw>0,-.055*inw,np.minimum(1.75,dist*.055));H=np.where(nears,np.minimum(H,prof),H)
H=np.where((inw>0)&(ds>=12)&(ds<60),-2.5,H)
np.save(f'{D}/H.npy',H.astype('f4'))
g=Ground();P=dict(catedral=(-306,-70),constitucion=(-535,-225),merced=(-141,-482),larios=(-490,0),aduana=(-160,-90),alcazaba=(100,-300),alc_top=(80,-290),gibralfaro=(390,-480),toros=(465,-150),farola=(130,536),muelle1=(200,250),playa=(500,260),teatro=(-85,-250),marina=(-393,141),nw=(-1500,-1200),nor=(-300,-1200),limonar=(1500,-900),paseoSancha=(900,-300))
for k,v in P.items():print(k,round(float(g(*v)),1))
Image.fromarray(np.uint8(np.clip(H*1.8+10,0,255))).resize((1340,1040)).save('/tmp/H.png')
