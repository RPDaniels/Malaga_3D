# Calle Mundo Nuevo, from the Merced up to the drive of Gibralfaro: python3 tools/mundo_nuevo.py  (once, after level.py and before bake_steps.py and bake_walk.cjs)
# The street has no line on the map, so level.py took its height from the terraces beside it and it climbed in leaps of 3.5 m.
# Its axis is traced from the picture; the climb follows the survey (MDT05), eased to meet the streets at either end: never over 17 %
import sys,os;sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from level import *
from scipy.interpolate import PchipInterpolator
Q=np.array([[-71.4,-434.5],[-67.5,-432.3],[-63.6,-430.0],[-59.7,-427.8],[-55.8,-425.6],[-51.9,-423.3],[-47.0,-422.8],[-43.0,-420.6],[-39.1,-418.1],[-35.3,-415.6],[-31.4,-413.2],[-27.6,-410.7],[-23.9,-408.2],[-20.2,-405.5],[-16.8,-402.6],[-13.1,-399.8],[-9.4,-397.2],[-5.9,-394.4],[-2.1,-392.0],[1.5,-389.2],[4.8,-386.1],[8.2,-383.1],[12.3,-381.0],[16.1,-378.5],[19.6,-375.6],[22.0,-371.7],[25.6,-368.9],[28.8,-365.6],[32.3,-362.8],[35.5,-359.7],[39.2,-357.0],[42.4,-353.8],[45.6,-350.7],[49.6,-348.3]])
RISE=np.array([[0,17.2],[14,17.05],[23,17.0],[35,18.55],[47,20.25],[62,22.1],[77,23.5],[92,24.9],[107,26.6],[122,28.6],[137,30.8],[150,32.7],[160,32.75]])
CARRIL=np.array([[37,-377],[40,-374],[42,-371],[45,-368],[47,-364],[50,-361],[52,-358],[55,-355],[57,-352],[60,-349],[62,-345]],float)
m,A=load('site/data/city.json');assert 'mundo' not in m,'already done';m["mundo"]=1
L=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))];s=np.arange(0,L[-1],.5);x,z=[nd.gaussian_filter1d(np.interp(s,L,Q[:,i]),4,mode='nearest') for i in(0,1)];y=nd.gaussian_filter1d(PchipInterpolator(*RISE.T)(np.minimum(s+1.5,160)),7,mode='nearest')
print('steepest',np.abs(np.gradient(y,s)).max().round(3),'length',s[-1])
T=cKDTree(np.c_[x,z]);D=np.concatenate([a+(b-a)*np.linspace(0,1,8)[:,None] for a,b in zip(CARRIL[:-1],CARRIL[1:])]);TC=cKDTree(D);FULL=4.3
H=A['H'].reshape(NZ,NX)/64;ids=A['fi'].astype(int);n0=len(ids)
# whole cells of the grid beside the street are cut into steps too, as level.py does
V=A['landT'].reshape(-1,3);P=(A['landV'].reshape(-1,3)/[16,64,16])[V][:,:,[0,2]];mn=P.min(1);mx=P.max(1);full=np.all(np.abs(mx-mn-C)<1e-6,1)&np.all(np.abs((mn-[X0,Z0])/C-np.round((mn-[X0,Z0])/C))<1e-6,1);cid=(np.round((mn[:,1]-Z0)/C)*NX+np.round((mn[:,0]-X0)/C)).astype(int);cnt=np.bincount(cid[full],minlength=NX*NZ)
c=np.setdiff1d(np.flatnonzero(cnt==2),ids);cx,cz=X0+(c%NX)*C,Z0+(c//NX)*C;near=np.array([T.query(np.c_[np.linspace(a,a+C,6).repeat(6),np.tile(np.linspace(b,b+C,6),6)])[0].min()<9 if abs(a+15)<90 and abs(b+385)<70 else False for a,b in zip(cx,cz)]);new=c[near];print('cells added',len(new));A['landT']=V[~(full&np.isin(cid,new))].astype('u4').ravel();ids=np.r_[ids,new];A['fi']=ids.astype('u4');A['fh']=np.r_[A['fh'],np.zeros(36*len(new),'i2')];n=len(ids);gz_,gx_=np.meshgrid(np.arange(M+1),np.arange(M+1),indexing='ij');jj,ii=np.divmod(ids,NX);PX=X0+(ii[:,None]+gx_.ravel()/M)*C;PZ=Z0+(jj[:,None]+gz_.ravel()/M)*C
cf=tri(H,(PX-X0)/C,(PZ-Z0)/C);old=cf+np.cumsum(A['fh'].reshape(n,-1).astype(float),1)/32;go=surface(H,ids,old);fh=old.copy()
d,i=T.query(np.c_[PX.ravel(),PZ.ravel()],distance_upper_bound=16);d=d.reshape(PX.shape);i=np.minimum(i.reshape(PX.shape),len(x)-1);t=y[i];dy=t-old
ends=np.minimum(sm((s[i])/12),sm((s[-1]-s[i])/12)) # the two ends stay as they are
keep=sm((TC.query(np.c_[PX.ravel(),PZ.ravel()])[0].reshape(PX.shape)-3.2)/2.2)
reach=np.clip(np.abs(dy)*1.5,2,6);w=np.where(np.isfinite(d),1-sm((d-FULL)/reach),0)*ends*keep;fh=old+dy*w
# corners shared with ground that is not refined cannot move
un=np.ones((NZ,NX),bool);un.ravel()[ids]=False
def edge(j,i,a,b):
    r=np.zeros(j.shape,bool)
    for dj in(-1,0,1):
        for di in(-1,0,1):
            if dj==di==0:continue
            r|=un[np.clip(j+dj,0,NZ-1),np.clip(i+di,0,NX-1)]&((dj==0)|(a==(0 if dj<0 else M)))&((di==0)|(b==(0 if di<0 else M)))
    return r
bd=edge(np.repeat(jj[:,None],36,1),np.repeat(ii[:,None],36,1),np.broadcast_to(gz_.ravel(),PX.shape),np.broadcast_to(gx_.ravel(),PX.shape));print('stuck in the street',int((bd&(w>.5)&(np.abs(dy)>.2)).sum()),'nodes moved',int((np.abs(fh-old)>.05).sum()),'up to',np.abs(fh-old).max().round(2));fh=np.where(bd,old,fh)
dl=np.round((fh-cf)*32).astype('i4');A['fh']=np.c_[dl[:,:1],np.diff(dl,axis=1)].astype('i2').ravel();gn=surface(H,ids,cf+dl/32)
# the paths that run into it come down (or up) to it over a dozen metres
rn=A['rn'];rp=A['rp'].reshape(-1,3).astype(float);p=0
for k in range(0,len(rn),2):
    c=int(rn[k]);q=rp[p:p+c];X=q[:,0]/16;Z=q[:,1]/16;d,i=T.query(np.c_[X,Z]);j=int(d.argmin())
    if d[j]<FULL+.6 and TC.query([X[j],Z[j]])[0]>5:
        e=min(1,sm(s[i[j]]/12),sm((s[-1]-s[i[j]])/12));l=np.r_[0,np.cumsum(np.hypot(np.diff(X),np.diff(Z)))];o=q[:,2]/32;dd=(y[i[j]]-o[j])*e;nw=o+dd*(1-sm((np.abs(l-l[j])-1)/12));inn=d<FULL-.3;nw=np.where(inn,o+(y[i]-o)*e,nw);print('path',X[j].round(),Z[j].round(),'by',round(float(dd),2));q[:,2]=np.round(nw*32)
    p+=c
A['rp']=rp.astype('i2').ravel()
info=A['bi'].reshape(-1,8);P=A['bp'].reshape(-1,2)/16;ri=p=mv=0
for b in info:
    nr=int(b[7]);k=A['br'][ri:ri+nr];c=P[p:p+int(k[0])];ri+=nr;p+=int(k.sum())
    if T.query(c)[0].min()>13:continue
    g,o=gn(c[:,0],c[:,1]),go(c[:,0],c[:,1])
    if np.abs(g-o).max()>.02:b[1]=round(g.min()*64);mv+=1;print('building',c.mean(0).round(),'base',o.min().round(1),'->',g.min().round(1),'mean',(b[0]/64).round(1))
A['bi']=info.ravel();save('site/data/city.json',m,A)
