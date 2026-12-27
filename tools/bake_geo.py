# Terrain, buildings, trees, streets -> one gzip-compressed binary
from common import *
import shapely.ops,json,gzip,zlib,mapbox_earcut as ec,random
from shapely.ops import unary_union,split,nearest_points
from shapely import STRtree
g=Ground();random.seed(7)
S=rows('segment');U=rows('land_use');L=rows('land');W=rows('water');I=rows('infra');B=rows('building');PT=rows('part')
arr={};meta={}
def put(n,a,t):arr[n]=np.ascontiguousarray(a,dtype=t)
# ---- terrain mesh, clipped to the coast and the river
q=unary_union([r['g'].buffer(0) for r in I if r['class'] in('quay','breakwater','pier') and r['g'].geom_type!='LineString']+[r['g'].buffer(1.4) for r in I if r['class']=='pier' and r['g'].geom_type=='LineString'])
sand=unary_union([r['g'].buffer(0) for r in L if r['class'] in('sand','beach')])
ocean=unary_union([r['g'].buffer(0).intersection(BOX.buffer(50)) for r in W if r['class'] in('ocean','dock')])
river=unary_union([r['g'].buffer(0).intersection(BOX.buffer(50)) for r in W if r['class'] in('river','stream') and r['g'].geom_type!='LineString'])
wadd=sand.buffer(45).intersection(ocean)          # the beach carries on under the water
land=BOX.difference(ocean.difference(q)).difference(river).union(wadd.difference(q).intersection(BOX)).simplify(.25).buffer(0)
bridge=unary_union([r['g'].buffer(.4) for r in I if r['class'] in('bridge','viaduct') and r['g'].geom_type=='Polygon']+[r['g'].buffer(WID.get(r['class'],4)/2+1,cap_style='flat') for r in S if flag(r,'is_bridge') and r['subtype']=='road']).intersection(river.buffer(1.5)).simplify(.2)
def mesh(poly,hf,skirt,drop):
    V=[];T=[];key={};cell={}
    def v(x,z):
        k=(round(x*20),round(z*20))
        if k not in key:key[k]=len(V);V.append((x,z))
        return key[k]
    shapely.prepare(poly);x0,z0,x1,z1=poly.bounds
    ii,jj=np.meshgrid(np.arange(max(0,int((x0-X0)//C)),min(NX-1,int((x1-X0)//C)+1)),np.arange(max(0,int((z0-Z0)//C)),min(NZ-1,int((z1-Z0)//C)+1)))
    cx,cz=X0+ii.ravel()*C,Z0+jj.ravel()*C;cb=shapely.box(cx,cz,cx+C,cz+C);full=shapely.contains_properly(poly,cb)|shapely.covers(poly,cb);hit=shapely.intersects(poly,cb)
    for x,z,f,h in zip(cx,cz,full,hit):
        x=float(x);z=float(z)
        if f:
            a,b,c,d=v(x,z),v(x+C,z),v(x,z+C),v(x+C,z+C);T+=[(a,c,b),(b,c,d)]
        elif h:
            k_=(int((x-X0)//100),int((z-Z0)//100))
            if k_ not in cell:cell[k_]=poly.intersection(shapely.box(X0+k_[0]*100-1,Z0+k_[1]*100-1,X0+k_[0]*100+101,Z0+k_[1]*100+101))
            near=cell[k_]
            for tri in(((x,z),(x,z+C),(x+C,z)),((x+C,z),(x,z+C),(x+C,z+C))):
                for p in polys(shapely.Polygon(tri).intersection(near)):
                    if p.area<.01:continue
                    p=shapely.orient_polygons(p) if hasattr(shapely,'orient_polygons') else shapely.geometry.polygon.orient(p)
                    rs=[np.asarray(p.exterior.coords)[:-1,:2]]+[np.asarray(k.coords)[:-1,:2] for k in p.interiors];pts=np.vstack(rs);idx=ec.triangulate_float64(pts,np.cumsum([len(k) for k in rs]).astype('u4')).reshape(-1,3)
                    for t in idx:
                        a,b,c=pts[t];cr=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
                        if abs(cr)<1e-3:continue
                        k=[v(*pts[q_]) for q_ in(t if cr<0 else t[::-1])];T.append(tuple(k))
    V=np.array(V);y=hf(V[:,0],V[:,1])
    SK=[]
    if skirt:
        for p in polys(poly):
            for r in[p.exterior]+list(p.interiors):
                c=np.asarray(shapely.segmentize(r,10).coords)[:,:2]
                for a,b in zip(c[:-1],c[1:]):
                    if min(a[0],b[0])<X0+.1 or max(a[0],b[0])>X1-.1 or min(a[1],b[1])<Z0+.1 or max(a[1],b[1])>Z1-.1:continue
                    SK.append((*a,*b))
    SK=np.array(SK or np.zeros((0,4)))
    return np.c_[V[:,0],y,V[:,1]],np.array(T),np.c_[SK[:,0],hf(SK[:,0],SK[:,1]),SK[:,1],SK[:,2],hf(SK[:,2],SK[:,3]),SK[:,3],np.full(len(SK),drop)] if len(SK) else np.zeros((0,7))
bed=lambda x,z:np.maximum(g(x,z)-4.5,-1.2)
for n,p,h,d in(('land',land,g,7),('bed',river.intersection(BOX).simplify(.25),bed,0),('deck',bridge,lambda x,z:g(x,z)+.06,1.3)):
    V,T,K=mesh(p,h,d>0,d);put(n+'V',np.round(V*[16,64,16]),'i2');put(n+'T',T,'u4');put(n+'K',np.round(K*[16,64,16,16,64,16,16]),'i2');print(n,len(V),len(T),len(K))
put('H',np.round(np.load(f'{D}/H.npy')*64),'i2')
# ---- buildings
skip={r['id'] for r in B if r['n'] in('Catedral de Málaga','La Farola de Málaga','El Cubo') or r['class']=='stadium' or r['n'] is None and any(math.hypot(r['g'].centroid.x-x,r['g'].centroid.y-z)<14 and r['g'].area>500 for x,z in((-88,-253),(-65,-244),(246,-5)))}
old=shapely.Polygon([(-860,-700),(-880,250),(-400,200),(-240,20),(-40,-50),(-20,-330),(-60,-560),(-250,-800)])
fort=shapely.box(-60,-345,190,-160)
par={}
for r in PT:par.setdefault(r['building_id'],[]).append(r)
info=[];ring=[];pts=[];nb=0
def emit(r,poly,fl,mf,top=None,b=None):
    global nb
    poly=poly.simplify(.22)
    if poly.is_empty or poly.geom_type!='Polygon' or poly.area<5:return
    c=poly.representative_point()
    if not(X0+3<c.x<X1-3 and Z0+3<c.y<Z1-3):return
    P=shapely.geometry.polygon.orient(poly,1);e=np.asarray(P.exterior.coords)[:-1,:2]
    y=float(np.mean(g(e[:,0],e[:,1])));lowest=float(g(e[:,0],e[:,1]).min())
    h=(top if top else .9+fl*3.15 if fl>1 else 3.9);kl=b.get('class') if b else None
    st=0 # 0 modern 1 historic 2 villa 3 civic 4 fortress 5 kiosk/pavilion 6 industrial
    nm=(b.get('n') if b else None) or ''
    if fort.contains(c):st=4
    elif kl in('church','cathedral','chapel') or nm in('Palacio de la Aduana','Ayuntamiento de Málaga','Edificio del Banco de España','Hotel Miramar','Antiguo Edificio de Correos y Telégrafos') :st=3
    elif old.contains(c) and fl<=7:st=1
    elif kl in('kiosk','pavilion','retail','service','roof','supermarket') and fl<=2:st=5
    elif kl in('industrial','warehouse','hangar','silo') or c.y>850 and c.x>-840:st=6
    elif fl<=3 and(kl in('house','detached','terrace','villa','semidetached_house') or c.x>550):st=2
    elif fl<=5 and c.x<-860 and random.random()<.35:st=1
    seed=zlib.crc32((b or r)['id'].encode())%65536
    info.append((round(y*64),round(lowest*64),round(h*64),round(mf*3.15*64),st,min(30,int(fl)),seed-32768,1+len(P.interiors)))
    for R in[P.exterior]+list(P.interiors):
        q_=np.asarray(R.coords)[:-1,:2];ring.append(len(q_));pts.append(np.round(q_*16))
    nb+=1
for b in B:
    if b['id'] in skip or b['is_underground']:continue
    ps=par.get(b['id']) if b['has_parts'] else None
    if ps and sum(p['g'].area for p in ps)>.5*b['g'].area:
        for p in ps:
            if p['is_underground']:continue
            f=p['num_floors'] or (1 if not p['height'] else max(1,round(p['height']/3.1)))
            for k in polys(p['g'].buffer(0)):emit(p,k,f,(p['min_floor'] or 0) if (p['min_floor'] or 0)<f else 0,None,b)
    else:
        f=b['num_floors'] or(1 if b['g'].area<60 else 2)
        for k in polys(b['g'].buffer(0)):emit(b,k,f,0,b['height'],b)
put('bi',info,'i2');put('br',ring,'u1' if max(ring)<256 else 'u2');put('bp',np.vstack(pts),'i2');print('buildings',nb,len(np.vstack(pts)),'max ring',max(ring))
# ---- walls and fences
paths=[r['g'] for r in S if r['subtype']=='road' and not flag(r,'is_tunnel')]
gates=[r['g'].buffer(2) for r in I if 'gate' in(r['class'] or '')]
gtree=STRtree(gates)
ptree=STRtree(paths);wl=[]
for r in I:
    k={'city_wall':1,'wall':0,'retaining_wall':0,'hedge':2,'fence':3}.get(r['class'])
    if k is None:continue
    for l in lines(r['g'])+[x for p in polys(r['g']) for x in[p.exterior]]:
        near=[paths[i].buffer(2.6 if k==1 else 2.1) for i in ptree.query(l,predicate='dwithin',distance=3)]+([] if k==1 else [gates[i] for i in gtree.query(l)])
        if near:l=l.difference(unary_union(near))
        for s in lines(l):
            c=np.asarray(s.simplify(.3).coords)[:,:2]
            for a,b_ in zip(c[:-1],c[1:]):
                if math.hypot(*(a-b_))>.6 and X0<a[0]<X1 and Z0<a[1]<Z1 and X0<b_[0]<X1 and Z0<b_[1]<Z1:wl.append((*a*16,*b_*16,k))
put('walls',np.round(wl),'i2');print('walls',len(wl))
# ---- trees
btree=STRtree([r['g'] for r in B+PT]);roads=[r for r in S if r['subtype']=='road' and r['class'] in('primary','secondary','tertiary','residential','living_street','pedestrian')]
rt=STRtree([r['g'] for r in roads]);pt=STRtree([r['g'].buffer(1.6) for r in S if r['subtype']=='road' and not flag(r,'is_tunnel')])
wide=STRtree([r['g'].buffer(WID.get(r['class'],3)/2+.8) for r in S if r['subtype']=='road' and r['class'] not in('footway','steps','path') and not flag(r,'is_tunnel')])
tr=[];hit=lambda t,p:len(t.query(p,predicate='intersects'))>0
def tree(x,z,k,s=1):
    if X0+4<x<X1-4 and Z0+4<z<Z1-4:tr.append((x*16,z*16,k,random.uniform(.82,1.2)*s*100))
palmeral=shapely.Polygon([(-310,140),(-290,175),(200,60),(180,0)]);m1=[r['g'] for r in I if r['n'] and 'Muelle 1' in(r['n'] or '') and r['g'].geom_type=='Polygon'][0]
SP={'Ficus microcarpa':0,'Ficus macrophylla':0,'Citrus aurantium':3,'Jacaranda mimosifolia':5,'Olea europaea':3,'Araucaria heterophylla':4,'Araucaria':4}
for r in L:
    p=r['g']
    if r['class']=='tree':
        t=dict(r['source_tags'] or []);k=SP.get(t.get('species') or t.get('genus'))
        if hit(btree,p):continue
        if k is None:
            if palmeral.contains(p) or m1.contains(p):k=1
            elif t.get('leaf_type')=='broadleaved':k=0
            else:
                n=rt.nearest(p);h=zlib.crc32((roads[n]['n'] or str(n)).encode())%10;k=(0,3,1,0,5,0,3,1,0,3)[h] if p.x<550 else (1,0,1,5,0,1,3,1,0,1)[h]
        tree(p.x,p.y,k)
    elif r['class']=='tree_row':
        for d in np.arange(3,p.length,8):q_=p.interpolate(d);tree(q_.x,q_.y,1 if q_.x>200 else 0)
def scatter(poly,den,kinds,gap=0,t2=None):
    for p in polys(poly.intersection(BOX)):
        a,b,c,d=p.bounds;shapely.prepare(p)
        for _ in range(int((c-a)*(d-b)*den)):
            q_=shapely.Point(random.uniform(a,c),random.uniform(b,d))
            if p.contains(q_) and not hit(btree,q_) and not hit(wide,q_) and not hit(t2 or pt,q_):tree(q_.x,q_.y,random.choice(kinds))
woods=unary_union([r['g'].buffer(0) for r in L if r['class']=='wood']);scr=unary_union([r['g'].buffer(0) for r in L if r['class'] in('scrub','heath')])
gib=unary_union([r['g'].buffer(0) for r in I if r['class']=='city_wall' and r['g'].geom_type=='Polygon']+[fort]).buffer(6)
scatter(woods.difference(gib),.013,[2,2,2,2,0,4]);scatter(scr.difference(gib),.004,[2,2,0,3])
have=STRtree([shapely.Point(t[0]/16,t[1]/16) for t in tr]);seen=set()
for r in U:
    if r['class'] in('park','garden') and r['g'].geom_type!='Point' and r['g'].area>120:
        n0=len(have.query(r['g'],predicate='intersects'))
        if n0/r['g'].area>.004 or r['n']=='Palmeral de las Sorpresas':continue
        if r['n']=='Parque de Málaga' or r['n'] is None and shapely.Polygon([(-330,20),(-330,130),(330,-110),(330,-200),(200,-130)]).contains(r['g'].representative_point()):
            k=r['id']
            scatter(r['g'],.011,[0,0,1,1,1,5,0,3],0)
        else:scatter(r['g'],.006 if r['g'].area>600 else .012,[0,1,3,5,3,4] if r['g'].centroid.x>300 else [0,0,3,5,1])
beach=sand.intersection(shapely.box(150,-400,X1,650))
bw=[]
sea=ocean;inner=beach.buffer(-9)
for p in polys(inner):
    a,b,c,d=p.bounds
    for _ in range(150):
        q_=shapely.Point(random.uniform(a,c),random.uniform(b,d))
        if p.contains(q_) and p.exterior.distance(q_)<9:
            for _ in range(3):tree(q_.x+random.uniform(-4,4),q_.y+random.uniform(-4,4),1,.95)
mid=beach.buffer(-22);ang=-.75
u=np.array([math.cos(ang),math.sin(ang)]);v_=np.array([-u[1],u[0]])
for p in polys(mid):
    shapely.prepare(p)
    for i in range(-400,400):
        for j in range(-200,200):
            q_=u*i*5.2+v_*j*5+[700,0]
            if (i//7)%3 and p.contains(shapely.Point(q_)):bw.append((*np.round(q_*16),zlib.crc32(b'%d'%(i//7))%5))
put('umb',bw,'i2');put('trees',np.round(tr),'i2');print('trees',len(tr),np.bincount([t[2] for t in tr]),'umbrellas',len(bw))
# ---- streets: polylines with name, class
names=[''];nid={'':0};off=[0];sp=[];si=[];rank=dict(primary=6,secondary=5,tertiary=4,residential=3,living_street=3,unclassified=3,pedestrian=2,footway=1,steps=1,service=0,path=1,track=0,cycleway=0,unknown=0)
for r in S:
    if r['subtype']!='road' or flag(r,'is_indoor') or flag(r,'is_tunnel'):continue
    one=0
    for a in r['access_restrictions'] or []:
        w=a.get('when') or {}
        if a.get('access_type')=='denied' and w.get('heading') and not w.get('mode'):one=1 if w['heading']=='backward' else 2
    ru=[(x['between'][0],x['between'][1],x['value']) for x in((r['names'] or {}).get('rules') or []) if x.get('between') and x['variant'] in(None,'common')]
    cutp=sorted({0.,1.,*[q for a,b,_ in ru for q in(a,b)]});seg_=[]
    for a,b in zip(cutp[:-1],cutp[1:]):
        if b-a>1e-6:seg_.append((next((v for x,y,v in ru if x-1e-9<=a and b<=y+1e-9 and not v.endswith(' Street')),'' if ru else r['n'] or ''),shapely.ops.substring(r['g'],a,b,normalized=True)))
    for n,l in((n,l) for n,g_ in seg_ for l in lines(g_.intersection(BOX))):
        if n not in nid:nid[n]=len(names);names.append(n)
        c=np.asarray(l.simplify(.4).coords)[:,:2]
        if one==2:c=c[::-1]
        si.append((nid[n],rank.get(r['class'],0),1 if one else 0,len(c)));sp.append(np.round(c*16))
put('si',si,'u2');put('sp',np.vstack(sp),'i2');meta['names']=names;print('streets',len(si),len(np.vstack(sp)),len(names))
# ---- markings: zebra crossings and centre lines, as flat quads (centre, half vectors)
mk=[];big=[r for r in S if r['subtype']=='road' and r['class'] in('primary','secondary','tertiary','residential') and not flag(r,'is_tunnel')];bt=STRtree([r['g'] for r in big])
cr=[]
for r in I:
    if r['class']=='crossing':
        i=bt.nearest(r['g']);l=big[i]['g']
        if l.distance(r['g'])>3:continue
        d=l.project(r['g']);a=l.interpolate(max(0,d-1));b=l.interpolate(d+1);t=np.array([b.x-a.x,b.y-a.y]);t/=np.hypot(*t) or 1;n=np.array([-t[1],t[0]]);c=np.array([l.interpolate(d).x,l.interpolate(d).y]);w=WID[big[i]['class']]/2-.4;cr.append(shapely.Point(c))
        k=-w+.3
        while k<w:mk.append((*(c+n*k),*(t*1.7),*(n*.26)));k+=1.05
ct=STRtree(cr)
for r in big:
    if r['class']=='residential':continue
    l=r['g'];d=3
    while d<l.length-3:
        a=l.interpolate(d);b=l.interpolate(d+2.2);t=np.array([b.x-a.x,b.y-a.y])/2;c=np.array([a.x,a.y])+t;L_=np.hypot(*t)
        if L_>.5 and not len(ct.query(shapely.Point(c),predicate='dwithin',distance=4.5)):mk.append((*c,*t,*(np.array([-t[1],t[0]])/L_*.07)))
        d+=5.5
mk=np.array(mk);mk=mk[(mk[:,0]>X0+5)&(mk[:,0]<X1-5)&(mk[:,1]>Z0+5)&(mk[:,1]<Z1-5)]
put('mk',np.round(mk*[16,16,128,128,128,128]),'i2');print('marks',len(mk))
# ---- small things
lp=np.load('data/lamps.npy');put('lamps',np.round(lp*[16,16,1]),'i2')
bn=[]
for r in I:
    if r['class']=='bench' and BOX.contains(r['g']):
        p=r['g'].centroid;i=pt.nearest(p);q_=nearest_points(paths[i] if i<len(paths) else p,p)[0];bn.append((p.x*16,p.y*16,math.atan2(q_.x-p.x,q_.y-p.y)*1000))
put('bench',np.round(bn),'i2')
pv=[];pn=[]
for r in W+I:
    if (r['class'] in('swimming_pool','fountain','pond','basin','water')) and r['g'].geom_type=='Polygon' and r['g'].area>3 and BOX.contains(r['g']) and not r['g'].intersects(river):
        c=np.asarray(shapely.geometry.polygon.orient(r['g'].simplify(.2)).exterior.coords)[:-1,:2]
        if 2<len(c)<200:pn.append((len(c),1 if r['class']!='swimming_pool' else 0));pv.append(np.round(c*16))
put('pn',pn,'u1');put('pv',np.vstack(pv),'i2');print('pools',len(pn),'bench',len(bn),'lamps',len(lp))
o=bytearray();idx={}
for n,a in arr.items():
    while len(o)%4:o.append(0)
    idx[n]=[{'i2':'Int16','u2':'Uint16','u4':'Uint32','u1':'Uint8'}[a.dtype.str[1:]],len(o),a.size];o+=a.tobytes()
meta['a']=idx;meta['box']=[X0,X1,Z0,Z1,C,NX,NZ];h=json.dumps(meta,ensure_ascii=False).encode();h+=b' '*(-(len(h)+4)%4)
z=gzip.compress(np.uint32(len(h)).tobytes()+h+bytes(o),9);open('out/city.bin','wb').write(z);print('city.bin',len(o),len(z))
