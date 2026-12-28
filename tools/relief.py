# Hills from the IGN's LiDAR terrain (MDT05, CC BY 4.0 scne.es) put into the baked data: python3 tools/relief.py  (from the working copy, needs numpy, pyproj, scipy, pillow)
# The old relief (radar, 30 m) flattened the small hills. Where both agree within about 3 m (the flat city, tuned by hand) nothing moves.
# tools/mdt05.npz: a = metres, x0/y0 = upper left corner in EPSG:25830, c = cell, from the WCS servicios.idee.es/wcs-inspire/mdt, coverage Elevacion25830_5
import json,base64,gzip,math,os,numpy as np
from scipy import ndimage as nd
from pyproj import Transformer
from PIL import Image
LON,LAT,MX,MY=-4.4160,36.7190,89230,110990;X0,X1,Z0,Z1,C=-1650,1700,-1300,1300,10;NX,NZ=336,261
TY=dict(Int16='i2',Uint16='u2',Uint32='u4',Uint8='u1')
def load(f):
    b=gzip.decompress(base64.b64decode(json.load(open(f))['gzip']));n=int(np.frombuffer(b[:4],'u4')[0]);m=json.loads(b[4:4+n]);o=b[4+n:]
    return m,{k:np.frombuffer(o,TY[t],c,off).copy() for k,(t,off,c) in m['a'].items()}
def save(f,m,A):
    o=bytearray()
    for k,(t,_,c) in list(m['a'].items()):
        while len(o)%4:o.append(0)
        a=A[k].astype(TY[t]);assert a.size==c;m['a'][k]=[t,len(o),c];o+=a.tobytes()
    h=json.dumps(m,ensure_ascii=False).encode();h+=b' '*(-(len(h)+4)%4);json.dump({'gzip':base64.b64encode(gzip.compress(np.uint32(len(h)).tobytes()+h+bytes(o),9)).decode()},open(f,'w'))
def ground(H):
    def g(x,z):
        u=np.clip((np.asarray(x,'f8')-X0)/C,0,NX-1.001);v=np.clip((np.asarray(z,'f8')-Z0)/C,0,NZ-1.001);i=u.astype(int);j=v.astype(int);a=u-i;b=v-j;p,q,r,t=H[j,i],H[j,i+1],H[j+1,i],H[j+1,i+1]
        return np.where(a+b<1,p+(q-p)*a+(r-p)*b,t+(r-t)*(1-a)+(q-t)*(1-b))
    return g
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
m,A=load('site/data/city.json');assert 'relief' not in m,'already done: start again from the city.json before it'
O=A['H'].reshape(NZ,NX)/64;gx,gz=np.meshgrid(np.arange(X0,X1+1,C,dtype=float),np.arange(Z0,Z1+1,C,dtype=float))
d=np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'mdt05.npz'));e,n=Transformer.from_crs(4326,25830,always_xy=True).transform(LON+gx/MX,LAT-gz/MY)
N=nd.map_coordinates(nd.gaussian_filter(d['a'].astype(float),.7),[(d['y0']-n)/d['c']-.5,(e-d['x0'])/d['c']-.5],order=1,mode='nearest')
# where: a real hill or hollow, not the port, the beaches, the river, nor the old town
keep=(gz>-20)|(O<3)|((gx>-950)&(gx<-810))|((gx<-65)&(gx>-760)&(gz>-560))
D=np.abs(nd.gaussian_filter(N-O,1));core=nd.binary_dilation((D>3)&~keep,iterations=3)&~keep;core=nd.binary_opening(core,iterations=2)
w=nd.gaussian_filter(core.astype(float),1.3);w=np.where(keep,w*sm(1-nd.distance_transform_edt(keep)*C/30),np.clip(w*1.25,0,1));w[(O<3)]=0
H=O+(N-O)*w
# the tunnel: its western half lies under made ground that the survey shows as a trench; its eastern mouth needs the hill closed over the vault
AX=np.array([[-93.4,-404.6],[-60.7,-386.6],[-34.1,-372.3],[-3.7,-355.7],[33.2,-339.6],[227.6,-257.8],[268.3,-242.6],[283.4,-237.5]]);CU=np.r_[0,np.cumsum(np.hypot(*np.diff(AX,axis=0).T))]
bd=np.full(H.shape,1e9);S=np.zeros(H.shape);T=np.zeros(H.shape)
for i in range(7):
    a=AX[i];L=CU[i+1]-CU[i];u=(AX[i+1]-a)/L;q=np.clip((gx-a[0])*u[0]+(gz-a[1])*u[1],0,L);px=gx-a[0]-u[0]*q;pz=gz-a[1]-u[1]*q;r=np.hypot(px,pz);k=r<bd;bd[k]=r[k];S[k]=CU[i]+q[k];T[k]=r[k]
FL=lambda s:15.4+(8.1-15.4)*s/404
k=sm((S-46)/14)*sm((135-S)/20)*sm((34-T)/12);H=np.where(k>0,np.maximum(H,H*(1-k)+O*k),H)
cap=FL(S)+7.6-np.maximum(0,T-13)*.8-np.maximum(0,S-362)*1.2;H=np.where((S>300)&(S<372)&(T<30),np.maximum(H,cap),H)
# the hillside stays under the stone tiers of the Roman theatre
r=np.hypot(gx+78,gz+243);t=10.5+(np.maximum(r,11.4)-11.4)/1.25*.52;H=np.where((r<33)&(gx>-78),np.minimum(H,np.maximum(np.minimum(t-.5,20),np.minimum(O,t-.5))),H)
H=np.round(H*64)/64;go,gn=ground(O),ground(H)
def put(name,cols,k,f=lambda o,n:n-o): # moves heights by the change of the ground beneath
    a=A[name].reshape(-1,k).astype(float)
    for x,y,z in cols:a[:,y]=np.round(a[:,y]+(gn(a[:,x]/16,a[:,z]/16)-go(a[:,x]/16,a[:,z]/16))*64)
    A[name]=a.ravel()
v=A['landV'].reshape(-1,3)/[16,64,16];print('check land',np.abs(go(v[:,0],v[:,2])-v[:,1]).max())
for q in('land','deck','bed'):put(q+'V',[(0,1,2)],3);put(q+'K',[(0,1,2),(3,4,5)],7)
info=A['bi'].reshape(-1,8);P=A['bp'].reshape(-1,2)/16;ri=p=0;worst=0;mv=0
for b in info:
    nr=int(b[7]);k=A['br'][ri:ri+nr];c=P[p:p+int(k[0])];ri+=nr;p+=int(k.sum());o=go(c[:,0],c[:,1]);g=gn(c[:,0],c[:,1]);worst=max(worst,abs(o.mean()-b[0]/64))
    if np.abs(g-o).max()>.02:b[0]=round(g.mean()*64);b[1]=round(g.min()*64);mv+=1
print('check buildings',worst,'moved',mv,'of',len(info));A['bi']=info.ravel();A['H']=(H*64).ravel();m['relief']='MDT05 CC BY 4.0 scne.es';save('site/data/city.json',m,A)
# horizon: the coarse sheet that runs under the map and joins it at the edges
fm,F=load('site/data/far.json');fx,fz,st,nx,nz=fm['grid']['near'];h=F['near'].reshape(nz,nx)/10;x,z=np.meshgrid(fx+np.arange(nx)*st,fz+np.arange(nz)*st);inside=(x>=X0)&(x<=X1)&(z>=Z0)&(z<=Z1);cx,cz=np.clip(x,X0,X1),np.clip(z,Z0,Z1)
kk=np.clip(1-np.hypot(x-cx,z-cz)/260,0,1);low=ground(nd.minimum_filter(np.minimum(H,O),9))(cx,cz)-14;h2=np.where(inside,np.minimum(low,h),np.where(h>-5,h+(gn(cx,cz)-go(cx,cz))*kk,h));F['near']=np.round(h2*10).ravel();save('site/data/far.json',fm,F)
# the same shading of slopes on the paper map
sh=lambda H:(lambda g:np.clip(1+(g[1]-g[0])*.5,.72,1.18))(np.gradient(nd.zoom(H,(1300/NZ,1675/NX),order=1)*1/1,2))
im=np.asarray(Image.open('site/data/map.webp').convert('RGB')).astype(float);Image.fromarray(np.uint8(np.clip(im*(np.where(np.abs(nd.zoom(H-O,(1300/NZ,1675/NX),order=1))>.05,sh(H)/sh(O),1))[...,None],0,255))).save('site/data/map.webp',quality=86,method=4)
np.save('H_new.npy',H);np.save('w.npy',w)
i=lambda x,z:(round((z-Z0)/C),round((x-X0)/C))
print('alcazaba',O[90:125,155:190].max().round(1),'->',H[95:112,165:178].max().round(1),'| gibralfaro',O[60:110,185:215].max().round(1),'->',H[60:110,185:215].max().round(1),'| old town moved',np.abs(H-O)[(gx<-110)&(gx>-760)&(gz>-540)].max().round(2))
