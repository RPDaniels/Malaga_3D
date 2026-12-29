# Streets made level from side to side on the hills: python3 tools/level.py  (after relief.py, before bake_walk.cjs; needs numpy, scipy, pyproj)
# The 10 m grid drapes roads over the slope. Near streets each cell is cut into 2 m steps: the roadway and its pavements take the height of the middle of the street, and what is left becomes a bank or a wall.
# Adds to city.json: fi = refined cells (j*NX+i), fh = 36 heights a cell (1/32 m over the plain grid, each less the one before)
import json,base64,gzip,math,os,sys,numpy as np
from scipy import ndimage as nd
from scipy.linalg import solveh_banded
from scipy.spatial import cKDTree
from pyproj import Transformer
HERE=os.path.dirname(os.path.abspath(__file__))
LON,LAT,MX,MY=-4.4160,36.7190,89230,110990;X0,Z0,C,NX,NZ=-1650,-1300,10,336,261;M=5;ST=C/M;FX,FZ=(NX-1)*M+1,(NZ-1)*M+1
TY=dict(Int16='i2',Uint16='u2',Uint32='u4',Uint8='u1');BT={v:k for k,v in TY.items()}
def load(f):
    b=gzip.decompress(base64.b64decode(json.load(open(f))['gzip']));n=int(np.frombuffer(b[:4],'u4')[0]);m=json.loads(b[4:4+n]);o=b[4+n:]
    return m,{k:np.frombuffer(o,TY[t],c,off).copy() for k,(t,off,c) in m['a'].items()}
def save(f,m,A):
    o=bytearray();old=m['a'];m['a']={}
    for k,a in A.items():
        while len(o)%4:o.append(0)
        t=old[k][0] if k in old else BT[a.dtype.str[1:]];a=a.astype(TY[t]);m['a'][k]=[t,len(o),a.size];o+=a.tobytes()
    h=json.dumps(m,ensure_ascii=False).encode();h+=b' '*(-(len(h)+4)%4);json.dump({'gzip':base64.b64encode(gzip.compress(np.uint32(len(h)).tobytes()+h+bytes(o),9)).decode()},open(f,'w'))
def tri(H,u,v): # same split as the mesh
    u=np.clip(u,0,H.shape[1]-1.001);v=np.clip(v,0,H.shape[0]-1.001);i=u.astype(int);j=v.astype(int);a=u-i;b=v-j;p,q,r,t=H[j,i],H[j,i+1],H[j+1,i],H[j+1,i+1]
    return np.where(a+b<1,p+(q-p)*a+(r-p)*b,t+(r-t)*(1-a)+(q-t)*(1-b))
def surface(H,cells,fh): # height of the refined ground
    ix=np.full(H.size,-1);ix[cells]=np.arange(len(cells));fh=fh.reshape(-1,M+1,M+1)
    def g(x,z):
        u=np.clip((np.asarray(x,float)-X0)/C,0,NX-1.001);v=np.clip((np.asarray(z,float)-Z0)/C,0,NZ-1.001);o=tri(H,u,v);i=u.astype(int);j=v.astype(int);k=ix[j*NX+i];s=np.maximum(k,0);a=np.clip((u-i)*M,0,M-.001);b=np.clip((v-j)*M,0,M-.001);ii=a.astype(int);jj=b.astype(int);a=a-ii;b=b-jj;p,q,r,t=fh[s,jj,ii],fh[s,jj,ii+1],fh[s,jj+1,ii],fh[s,jj+1,ii+1]
        return np.where(k>=0,np.where(a+b<1,p+(q-p)*a+(r-p)*b,t+(r-t)*(1-a)+(q-t)*(1-b)),o)
    return g
sm=lambda t:(lambda t:t*t*(3-2*t))(np.clip(t,0,1))
AX=np.array([[-93.4,-404.6],[-60.7,-386.6],[-34.1,-372.3],[-3.7,-355.7],[33.2,-339.6],[227.6,-257.8],[268.3,-242.6],[283.4,-237.5]]);CU=np.r_[0,np.cumsum(np.hypot(*np.diff(AX,axis=0).T))]
def tun(x,z):
    x=np.asarray(x,float);z=np.asarray(z,float);d=np.full(x.shape,1e9);S=np.zeros(x.shape)
    for i in range(7):
        a=AX[i];L=CU[i+1]-CU[i];u=(AX[i+1]-a)/L;q=np.clip((x-a[0])*u[0]+(z-a[1])*u[1],0,L);r=np.hypot(x-a[0]-u[0]*q,z-a[1]-u[1]*q);k=r<d;d=np.where(k,r,d);S=np.where(k,CU[i]+q,S)
    return S,d
FL=lambda s:15.4+(8.1-15.4)*s/404
HALF={3.5:2.6,6:6.5,5:5,4:4,3:3,2:3,0:2,1:1.2};SIDE={3.5:1.6,6:2.4,5:2.4,4:2.4,3:2.2,2:.6,0:.8,1:.5}
WIDE={3.5:3.7,6:7,5:5.6,4:4.6,3:3.6,2:3.1,0:2.3,1:1.5}
# Paseo Don Juan Temboury: leaves Calle Alcazabilla by the Aduana, turns round its corner and climbs along the south wall. The survey gives an even
# climb of some 8 %, which the grid of 10 m broke into a dip and a leap; the lower part is set by hand, the rest is traced from the picture
LOW_=np.array([[-104,-168],[-101,-165.5],[-95.5,-161.3],[-87.8,-155.1],[-77.8,-147.2],[-69.1,-140.1],[-63.1,-134.9],[-58.7,-131.4],[-54.5,-129.2],[-50.3,-128.7],[-46.3,-129.6],[-42.4,-133.3],[-40.1,-140.4],[-37.9,-146.8],[-34.1,-153.7]])
RISE=np.array([[0,11.4],[8,11.5],[40,13.5],[90,17.0],[145,22.3],[205,26.3],[262,29.6],[300,31.8]])
def drive(up):
    from scipy.interpolate import PchipInterpolator
    q=np.r_[LOW_,up[np.hypot(*(up-LOW_[-1]).T).argmin()+4:]];l=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];s=np.linspace(0,l[-1],int(l[-1])+1);x,z=[nd.gaussian_filter1d(np.interp(s,l,q[:,i]),2.2,mode='nearest') for i in(0,1)]
    return x,z,s,nd.gaussian_filter1d(PchipInterpolator(*RISE.T,extrapolate=True)(s),6,mode='nearest')
if __name__=='__main__':
    m,A=load('site/data/city.json');LIM=.2;assert 'relief' in m and 'fi' not in A,'run on the city.json that relief.py leaves'
    H=A['H'].reshape(NZ,NX)/64;d=np.load(HERE+'/mdt05.npz');G=nd.gaussian_filter(d['a'].astype(float),.7);tr=Transformer.from_crs(4326,25830,always_xy=True)
    def N(x,z):
        e,n=tr.transform(LON+np.asarray(x)/MX,LAT-np.asarray(z)/MY);return nd.map_coordinates(G,[(d['y0']-n)/d['c']-.5,(e-d['x0'])/d['c']-.5],order=1,mode='nearest')
    cx,cz=np.meshgrid(X0+np.arange(NX)*C,Z0+np.arange(NZ)*C);Ng=N(cx,cz);same=nd.gaussian_filter((np.abs(H-Ng)<.35).astype(float),1);same=np.where(np.abs(H-Ng)<.35,same,0);W_=sm((same-.45)/.4)
    fx,fz=np.meshgrid(X0+np.arange(FX)*ST,Z0+np.arange(FZ)*ST);uu,vv=(fx-X0)/C,(fz-Z0)/C;coarse=tri(H,uu,vv);w=tri(W_,uu,vv);Lv=np.maximum(w,np.maximum(sm((fx-700)/60),sm((fx-330)/40)*sm((fz-60)/40)));Lv=np.maximum(Lv,sm((-fz-600)/50)*sm((fx+1000)/60));F=coarse+w*(N(fx,fz)-tri(Ng,uu,vv))
    # what must stay as it is: the theatre, the tunnel and the flat city
    DT=cKDTree(LOW_[0]+(np.concatenate([a+(b-a)*np.linspace(0,1,12)[:,None] for a,b in zip(LOW_[:-1],LOW_[1:])])-LOW_[0]));dq=DT.query(np.c_[fx.ravel(),fz.ravel()],distance_upper_bound=20)[0].reshape(fx.shape);Lv=np.maximum(Lv,sm((17-np.minimum(dq,99))/8))
    TS,TD=tun(fx,fz);still=(np.hypot(fx+78,fz+243)<42)|((TD<19)&(TS<150)&(TS>0))|(Lv<.02)
    F=np.where(still,coarse,F);smp=lambda A_,x,z:nd.map_coordinates(A_,[(np.asarray(z)-Z0)/ST,(np.asarray(x)-X0)/ST],order=1,mode='nearest')
    si=A['si'].reshape(-1,4);sp=A['sp'].reshape(-1,2)/16;E=np.full(F.shape,99.);Y=np.zeros(F.shape);RK=np.full(F.shape,-1);ln=[];p=0
    for k,(n,r,o,c) in enumerate(si):
        q=sp[p:p+c];p+=c
        if c<2:continue
        L=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))]
        if L[-1]<1:continue
        s=np.linspace(0,L[-1],max(2,int(round(L[-1]/1.0))+1));x=np.interp(s,L,q[:,0]);z=np.interp(s,L,q[:,1])
        if smp(Lv,x,z).max()<.05:continue
        ts,td=tun(x,z);ok=~((td<9)&(ts>0)&(ts<411)&((ts>352)|(ts<48)))
        # a line that dips into the cutting is taken in pieces
        for a in np.split(np.arange(len(s)),np.flatnonzero(np.diff(ok.astype(int)))+1):
            if ok[a[0]] and len(a)>2:ln.append((int(r),x[a],z[a],s[a]))
    # roadway that is painted but has no line on the map (the drive along the south wall of the Alcazaba and a few more): its axis is traced from the picture
    from PIL import Image
    im=np.asarray(Image.open('site/data/edges.webp').convert('RGB'))[:,:,0].astype(float);gx_,gz_=np.arange(X0+.5,1700,1),np.arange(Z0+.5,1300,1);GX,GZ=np.meshgrid(gx_,gz_);on=nd.map_coordinates(im,[(GZ-Z0)/2600*im.shape[0]-.5,(GX-X0)/3350*im.shape[1]-.5],order=1,mode='nearest')>127
    ax_=[];p=0
    for n,r,o,c in si:
        q=sp[p:p+c];p+=c
        if r!=1:
            for a,b in zip(q[:-1],q[1:]):ax_.append(a+(b-a)*np.linspace(0,1,max(2,int(np.hypot(*(b-a))/1.5)))[:,None])
    ax_=cKDTree(np.concatenate(ax_));away=np.full(on.shape,0.);k=on;away[k]=ax_.query(np.c_[GX[k],GZ[k]])[0];lab,n=nd.label(on&(away>5.5));dep=nd.distance_transform_edt(on)
    import scipy.sparse as sps;from scipy.sparse.csgraph import dijkstra
    for i,b in enumerate(nd.find_objects(lab),1):
        k=lab[b]==i
        if k.sum()<150 or away[b][k].max()<10 or smp(Lv,GX[b][k],GZ[b][k]).min()<.5:continue
        ii=np.full(k.shape,-1);ii[k]=np.arange(k.sum());co=1/np.maximum(dep[b],.5)**3;I=[];J=[];Wt=[]
        for dj,di in((0,1),(1,0),(1,1),(1,-1)):
            A0=ii[:k.shape[0]-dj,max(0,-di):k.shape[1]-max(0,di)];B0=ii[dj:,max(0,di):k.shape[1]+min(0,di)];c0=co[:k.shape[0]-dj,max(0,-di):k.shape[1]-max(0,di)];c1=co[dj:,max(0,di):k.shape[1]+min(0,di)];m_=(A0>=0)&(B0>=0);I.append(A0[m_]);J.append(B0[m_]);Wt.append(((c0+c1)/2*math.hypot(dj,di))[m_])
        Gr=sps.csr_matrix((np.concatenate(Wt),(np.concatenate(I),np.concatenate(J))),(k.sum(),)*2);u0=int(np.nanargmax(np.where(np.isfinite(d0:=dijkstra(Gr,False,0)),d0,-1)));d1,pr=dijkstra(Gr,False,u0,return_predecessors=True);e=int(np.where(np.isfinite(d1),d1,-1).argmax());P=np.c_[GX[b][k],GZ[b][k]];path=[e]
        while path[-1]!=u0:path.append(int(pr[path[-1]]))
        q=P[path]
        for _ in range(2): # on to the street it leaves from
            dd_,j=ax_.query(q[-1]);t=ax_.data[j]
            if dd_<14:q=np.r_[q,q[-1]+(t-q[-1])*np.linspace(0,1,max(2,int(dd_)))[1:,None]]
            q=q[::-1]
        if len(q)<18:continue
        q=np.c_[nd.gaussian_filter1d(q[:,0],3,mode='nearest'),nd.gaussian_filter1d(q[:,1],3,mode='nearest')];ss=np.r_[0,np.cumsum(np.hypot(*np.diff(q,axis=0).T))];s=np.linspace(0,ss[-1],int(ss[-1])+1);ts,td=tun(q[:,0],q[:,1]);wid=np.median(dep[b][k][path])
        if ((td<10)&(ts>0)&(ts<411)).any():continue
        if np.hypot(*(q-LOW_[-1]).T).min()<4:DR=drive(q if np.hypot(*(q[0]-LOW_[-1]))<np.hypot(*(q[-1]-LOW_[-1])) else q[::-1]);ln.append((3.5,*DR[:3]));continue
        if np.median(cKDTree(LOW_).query(q)[0])<6:continue
        ln.append((4 if wid>3.2 else 3,np.interp(s,ss,q[:,0]),np.interp(s,ss,q[:,1]),s));print('  traced',q[0].round(),q[-1].round(),round(ss[-1]),'m, half width',round(wid,1))
    ln.sort(key=lambda l:({6:0,5:1,4:2,3.5:-1,3:3,2:5,0:4,1:6}[l[0]],-l[3][-1]))
    # first all the streets together: each one smooth along its length, equal where they meet or run into each other
    import scipy.sparse as sps;from scipy.sparse.linalg import splu
    ids_={};own=[];gx=[];gz=[];gr=[];gl=[];I=[];J=[];W=[];row=0
    for l,(r,x,z,s) in enumerate(ln):
        me=[]
        for i in range(len(x)):
            k=(round(x[i]*8),round(z[i]*8)) if i in(0,len(x)-1) else None;v=ids_.get(k) if k else None
            if v is None:
                v=len(gx);gx.append(x[i]);gz.append(z[i]);gr.append(r);gl.append(l)
                if k:ids_[k]=v
            me.append(v)
        me=np.array(me);own.append(me);n=len(me)
        if n>2:
            e=np.full(n-2,row)+np.arange(n-2);row+=n-2;c=46. if r>2 else 20.
            for o,q in((0,1),(1,-2),(2,1)):I.append(e);J.append(me[o:n-2+o]);W.append(np.full(n-2,q*c))
    gx,gz,gr,gl=map(np.array,(gx,gz,gr,gl));f0=smp(F,gx,gz);aw=np.ones(len(gx));me=own[[l[0] for l in ln].index(3.5)];f0[me]=DR[3];aw[me]=1e5;hv=np.vectorize(HALF.get)(gr);pr=cKDTree(np.c_[gx,gz]).query_pairs(8,output_type='ndarray');u,v=pr.T;dd=np.hypot(gx[u]-gx[v],gz[u]-gz[v]);wv=np.vectorize(WIDE.get)(gr);df=np.abs(f0[u]-f0[v]);k=(gl[u]!=gl[v])&((dd<np.maximum(.8*(hv[u]+hv[v]),1.6))&(df<2.5)|(dd<wv[u]+wv[v]+.4)&(df<1.1));u,v=u[k],v[k];n=len(u);e=row+np.arange(n);row+=n
    I+=[e,e];J+=[u,v];cw=np.where(dd[k]<1.4,14.,np.where(df[k]<1.1,7.,2.));W+=[cw,-cw];B_=sps.csr_matrix((np.concatenate(W),(np.concatenate(I),np.concatenate(J))),(row,len(gx)));g0=splu((B_.T@B_+sps.diags(aw)).tocsc()).solve(aw*f0);print('samples',len(gx),'couples',n)
    prof=[]
    for (r,x,z,s),me in zip(ln,own):
        f=g0[me];e=smp(E,x,z);set_=e<.4;n=len(s);wt=np.where(set_,60.,1.);f=np.where(set_,smp(Y,x,z),f);lam=(9 if r in(0,1,2) else 18)**4/6 if n>4 else 0 # second differences: about a dozen metres of smoothing
        lam/=3.
        if n>4:
            ab=np.zeros((3,n));D=np.array([1,-2,1.])
            for i in range(3):
                for j in range(i,3):ab[2-(j-i),j:n-2+j]+=lam/16*D[i]*D[j]
            ab[2]+=wt;f=solveh_banded(ab,wt*f)
        if r==3.5:f=DR[3].copy()
        if r==1: # a flight of steps climbs three in four at most
            q=np.abs(s[:,None]-s)*.75;f=((f[None]+q).min(1)+(f[None]-q).max(1))/2
        prof.append((r,x,z,s,f));half=HALF[r]+SIDE[r]+.8;R=half+2.5;i0,i1=int((x.min()-R-X0)//ST),int((x.max()+R-X0)//ST)+2;j0,j1=int((z.min()-R-Z0)//ST),int((z.max()+R-Z0)//ST)+2;i0,j0=max(i0,0),max(j0,0);i1,j1=min(i1,FX),min(j1,FZ);sl=(slice(j0,j1),slice(i0,i1))
        px,pz=fx[sl],fz[sl];dd,ii=cKDTree(np.c_[x,z]).query(np.c_[px.ravel(),pz.ravel()],k=min(3,n),distance_upper_bound=R)
        if dd.ndim==1:dd=dd[:,None];ii=ii[:,None]
        ed=(dd[:,0]-half).reshape(px.shape);k=np.isfinite(dd);wg=np.where(k,1/(np.where(k,dd,1)+.3)**2,0);hh=(np.r_[f,0][ii]*wg).sum(1)/np.maximum(wg.sum(1),1e-9);hh=hh.reshape(px.shape);hit=ed<2
        eo,yo=E[sl],Y[sl];new=hit&((eo>2)|(eo>=0)&(ed<eo));both=(ed<0)&(eo<0)&~new&(np.abs(hh-yo)<.6)
        # where two streets meet at nearly the same height they are eased together; otherwise the first (wider) one keeps its level
        t=np.where(both,np.clip(.5+(eo-ed)/4,0,.5 if r in(0,1,2) else .7),0);yo[both]=(yo*(1-t)+hh*t)[both];yo[new]=hh[new];eo[new]=ed[new];RK[sl][new]=r;eo[both]=np.minimum(eo,ed)[both]
    road=(E<0)&~still;print('streets',len(ln),'nodes',road.sum())
    # a pool lies level, and so does its rim
    def within(q): # even-odd rule, on the fine grid
        o=np.zeros(fx.shape,bool)
        for (x1,z1),(x2,z2) in zip(q,np.roll(q,-1,0)):
            if z1!=z2:o^=((z1>fz)!=(z2>fz))&(fx<(x2-x1)*(fz-z1)/(z2-z1)+x1)
        return o
    ponds=dict(json.load(open('site/data/fountains.json'))['rings']);p=0
    for i in range(0,len(A['pn']),2):n=int(A['pn'][i]);ponds[f'water {i//2}']=A['pv'].reshape(-1,2)[p:p+n]/16;p+=n
    for nm,q in ponds.items():
        if len(q)<3:continue
        q=np.array(q);c=q.mean(0)
        if smp(Lv,c[:1],c[1:])[0]<.6:continue
        if ((q.max(0)-q.min(0))>80).any():continue
        a=within(q);d_=cKDTree(np.concatenate([u+(v-u)*np.linspace(0,1,30)[:,None] for u,v in zip(q,np.roll(q,-1,0))]));i=np.flatnonzero((np.hypot(fx-c[0],fz-c[1])<60).ravel());a.ravel()[i]|=d_.query(np.c_[fx.ravel()[i],fz.ravel()[i]])[0]<2.2
        a&=~road&~still;h=F[a]
        if h.size and np.ptp(h)<(3.5 if nm[:5]=='water' else 2):Y[a]=np.median(h);RK[a]=9;road|=a
    # every bit of painted roadway, forks and turning places too, belongs to the level of the nearest street with traffic
    from PIL import Image
    im=np.asarray(Image.open('site/data/edges.webp').convert('RGB'))[:,:,0].astype(float);asp=nd.map_coordinates(nd.gaussian_filter(im,.6),[(fz-Z0)/2600*im.shape[0]-.5,(fx-X0)/3350*im.shape[1]-.5],order=1,mode='nearest')>127
    wide=nd.binary_dilation(asp,np.ones((3,3)));cars=road&(RK!=1)&(RK!=9);dc,ic=nd.distance_transform_edt(~cars,return_indices=True);add=wide&~cars&~still&(dc*ST<16);Y0=Y.copy();Y[add]=Y0[ic[0],ic[1]][add]
    for _ in range(12):a=nd.uniform_filter(np.where(road|add,Y,0),3);b=nd.uniform_filter((road|add).astype(float),3);Y=np.where(add,a/np.maximum(b,.1),Y)
    road|=add;print('roadway beyond the corridors',add.sum())
    # outside, the change dies away over a few metres: more change, more room
    dist,ind=nd.distance_transform_edt(~road,return_indices=True);dist*=ST;dy=(Y-F)[ind[0],ind[1]];reach=np.clip(np.abs(dy)*1.3,2,7);B=F+dy*(1-sm((dist-1)/reach));K=np.where(road,Y,np.where(dist<9,B,F))
    k=sm((Lv-.02)/.2);K=coarse+(K-coarse)*k;K=np.where(still,coarse,K)
    cover=(TS>300)&(TS<357)&(TD<10);K=np.where(cover,np.maximum(K,np.minimum(coarse,FL(TS)+7.5)),K);K=np.where((TS>=357)&(TS<404)&(TD<11),coarse,K)
    # the square before the bent gate of the Alcazaba is one level, up to the walls; the ramp to the gate and the path to the north stand above it
    gs,gt=(fx-18.4)*.66088-(fz+228.7)*.75049,-(fx-18.4)*.75049-(fz+228.7)*.66088;gd=cKDTree(np.concatenate([np.c_[l[1],l[2]] for l in ln])).query(np.c_[fx.ravel(),fz.ravel()],distance_upper_bound=5)[0].reshape(fx.shape)
    sq=(gs>-54)&(gs<np.where(gt<25,-41.5,-45.5))&(gt>18.5)&(gt<31.5)&((gd>1.45)|(gs>-46.5)&(gt>20.6)&(gt<25));K=np.where(sq,36.0,K)
    no=(gs>=-45.5)&(gs<-40)&(gt>=25)&(gt<31.5);q=np.concatenate([np.c_[l[1],l[2],l[4]] for l in prof if l[0]==1]);qt=-(q[:,0]-18.4)*.75049-(q[:,1]+228.7)*.66088;q=q[(qt>28.5)&(qt<40)];K[no]=q[cKDTree(q[:,:2]).query(np.c_[fx[no],fz[no]])[1],2];print('square before the gate',sq.sum(),'nodes')
    # cells worth cutting: near a street, wholly on land, and really changed
    T=A['landT'].reshape(-1,3);V=A['landV'].reshape(-1,3)/[16,64,16];P=V[T][:,:,[0,2]];mn=P.min(1);mx=P.max(1);full=np.all(np.abs(mx-mn-C)<1e-6,1)&np.all(np.abs((mn-[X0,Z0])/C-np.round((mn-[X0,Z0])/C))<1e-6,1);cid=(np.round((mn[:,1]-Z0)/C)*NX+np.round((mn[:,0]-X0)/C)).astype(int);cnt=np.bincount(cid[full],minlength=NX*NZ)
    near=(dist<9)&~still;ch=np.where(near,np.abs(K-coarse),0);cells=np.zeros((NZ,NX),bool)
    c5=np.zeros((NZ-1,NX-1))
    for a in range(M+1):
        for b in range(M+1):c5=np.maximum(c5,ch[a:a+(NZ-1)*M:M,b:b+(NX-1)*M:M])
    cells[:NZ-1,:NX-1]=c5>LIM;cells=nd.binary_closing(cells,iterations=1)|cells;cells&=cnt.reshape(NZ,NX)==2
    # a node touched by a cell that stays whole keeps to its plane
    bound=np.zeros((FZ,FX),bool);un=~cells[:NZ-1,:NX-1]
    for a in range(M+1):
        for b in range(M+1):bound[a:a+(NZ-1)*M:M,b:b+(NX-1)*M:M]|=un
    bound[0]=bound[-1]=True;bound[:,0]=bound[:,-1]=True;lost=np.where(bound&near,np.abs(K-coarse),0);print('refined cells',cells.sum(),'worst step lost at the rim',lost.max().round(2),'nodes over .3 m',(lost>.3).sum())
    K=np.where(bound,coarse,K);ids=np.flatnonzero(cells.ravel());jj,ii=np.divmod(ids,NX);fh=np.stack([K[jj*M+a,ii*M+b] for a in range(M+1) for b in range(M+1)],1);cf=np.stack([coarse[jj*M+a,ii*M+b] for a in range(M+1) for b in range(M+1)],1)
    # the page builds the mesh of these cells itself (Space.refine), so only the heights travel
    A['landT']=T[~(full&cells.ravel()[np.clip(cid,0,NX*NZ-1)])].astype('u4').ravel()
    dl=np.round((fh-cf)*32);fh=cf+dl/32;go=surface(H,np.zeros(0,int),np.zeros((1,36)));gn=surface(H,ids,fh);info=A['bi'].reshape(-1,8);Q=A['bp'].reshape(-1,2)/16;ri=p=mv=0
    for b in info:
        nr=int(b[7]);k=A['br'][ri:ri+nr];c=Q[p:p+int(k[0])];ri+=nr;p+=int(k.sum());o=go(c[:,0],c[:,1]);g=gn(c[:,0],c[:,1])
        if np.abs(g-o).max()>.02:b[0]=round(g.mean()*64);b[1]=round(g.min()*64);mv+=1
    A['bi']=info.ravel();A['fi']=ids.astype('u4');dl=np.round((fh-cf)*32).astype('i2');A['fh']=np.c_[dl[:,:1],np.diff(dl,axis=1)].astype('i2').ravel();fh=cf+dl/32;print('buildings moved',mv,'cells',len(ids))
    # what the 2 m steps still leave on a slant gets a platform of its own: [number of points, half width in cm] and x, z (1/16 m), y (1/32 m) of its axis
    rn=[];rp=[];tot=0
    def thin(q): # fewest points that keep the line within a few centimetres
        keep=[0,len(q)-1];st=[(0,len(q)-1)]
        while st:
            a,b=st.pop()
            if b-a<2:continue
            t=np.linspace(0,1,b-a+1)[1:-1,None];d=np.abs(q[a]+(q[b]-q[a])*t-q[a+1:b]);e=np.maximum(np.hypot(d[:,0],d[:,1])/.12,d[:,2]/.05);i=int(e.argmax())
            if e[i]>1 or b-a>7:i=i if e[i]>1 else (b-a)//2-1;keep.append(a+1+i);st+=[(a,a+1+i),(a+1+i,b)]
        return q[sorted(keep)]
    for r,x,z,s,f in prof:
        n=len(x)
        if n<4:continue
        u=np.gradient(x);v=np.gradient(z);l=np.maximum(np.hypot(u,v),1e-6);u,v=u/l,v/l;wd=WIDE[r];dev=np.zeros(n)
        for k in(-1,-.6,-.3,0,.3,.6,1):dev=np.maximum(dev,np.abs(gn(x-v*wd*k,z+u*wd*k)-f))
        ts,td=tun(x,z);free=(np.hypot(x+78,z+243)>46)&~((td<21)&(ts>0)&(ts<411))&(smp(Lv,x,z)>.6);bad=nd.binary_dilation((dev>.07)&free,iterations=4)&free;bad=nd.binary_closing(np.r_[np.zeros(8,bool),bad,np.zeros(8,bool)],iterations=6)[8:-8]&free
        if r==3.5:bad[:]=True
        lab,c=nd.label(bad)
        for i in range(1,c+1):
            k=np.flatnonzero(lab==i)
            if len(k)<4:continue
            q=thin(np.c_[x[k],z[k],f[k]]);rn+=[len(q),round(wd*100)];rp.append(np.round(q*[16,16,32]));tot+=len(k)
    A['rn']=np.array(rn,'u2');A['rp']=np.concatenate(rp).astype('i2').ravel();print('platforms',len(rn)//2,'points',len(A['rp'])//3,'metres',tot)
    save('site/data/city.json',m,A);print('bytes',os.path.getsize('site/data/city.json'))
