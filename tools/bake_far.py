# Horizon: outlying building boxes and mountains
from common import *
import gzip,json
from scipy import ndimage as nd
def sampler(f):
    d=np.load(f);n=2**int(d['Z']);a=nd.gaussian_filter(d['a'],1.2 if d['Z']==13 else .6)
    def s(x,z):
        lo=LON+x/MX;la=np.radians(LAT-z/MY);px=((lo+180)/360*n-d['X0'])*256-.5;py=((1-np.arcsinh(np.tan(la))/math.pi)/2*n-d['Y0'])*256-.5
        return nd.map_coordinates(a,[py,px],order=1,mode='nearest')
    return s
s13,s10=sampler('data/dem13.npz'),sampler('data/dem10.npz');g=Ground()
o=bytearray();idx={}
def grid(n,x0,z0,st,nx,nz,s,low):
    x,z=np.meshgrid(x0+np.arange(nx)*st,z0+np.arange(nz)*st);h=s(x.astype(float),z.astype(float))
    h=np.where(h<low,-12,h)
    if n=='near':
        inside=(x>=X0)&(x<=X1)&(z>=Z0)&(z<=Z1);h=np.where(h>0,np.maximum(h-np.clip(9-h*.03,0,9),1.2),h)
        dx=np.maximum(np.maximum(X0-x,x-X1),0);dz=np.maximum(np.maximum(Z0-z,z-Z1),0);d=np.hypot(dx,dz);gi=g(np.clip(x,X0,X1),np.clip(z,Z0,Z1));k=np.clip(1-d/260,0,1);h=np.where(h>-5,h*(1-k)+gi*k,h);h=np.where(inside,gi-14,h)
    return h
NEAR=(-4980,-3600,40,276,186);H1=grid('near',*NEAR,s13,1.0)
FAR=(-36000,-36000,400,181,171);H2=grid('far',*FAR,s10,2.0)
x,z=np.meshgrid(FAR[0]+np.arange(181)*400,FAR[1]+np.arange(171)*400);H2=np.where((x>-4900)&(x<6000)&(z>-3500)&(z<3700),-40,H2)
b=np.load('data/farb.npy');from scipy.ndimage import map_coordinates as mc
b=b[(b[:,0]>-4900)&(b[:,0]<5900)&(b[:,1]>-3500)];b=b[(b[:,2]*b[:,3]>170)|(np.hypot(b[:,0],b[:,1])<2300)]
hb=mc(H1,[(b[:,1]-NEAR[1])/40,(b[:,0]-NEAR[0])/40],order=1);b=b[hb>.5];hb=hb[hb>.5]
for n,a in(('near',np.round(H1*10)),('far',np.round(H2*10)),('box',np.round(np.c_[b[:,0]*4,hb*4,b[:,1]*4,b[:,2]*16,b[:,3]*16,b[:,4]*1000,b[:,5]*16]))):
    a=a.astype('i2');idx[n]=['Int16',len(o),a.size];o+=a.tobytes()
h=json.dumps(dict(a=idx,grid=dict(near=NEAR,far=FAR))).encode();h+=b' '*(-(len(h)+4)%4);z_=gzip.compress(np.uint32(len(h)).tobytes()+h+bytes(o),9);open('out/far.bin','wb').write(z_);print('far',len(b),len(z_))
