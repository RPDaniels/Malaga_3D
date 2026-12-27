# Crisp street edges: signed distances to the real outlines of roads, beds, paths and paved streets, plus kerbs, hedges and planting
from common import *
import json,random,time
from shapely.ops import unary_union,substring
from shapely import STRtree
from scipy import ndimage as nd
random.seed(5);t0=time.time()
S=rows('segment');U=rows('land_use');L=rows('land');W=rows('water');I=rows('infra');B=[r for r in rows('building') if not r['is_underground']]
RES=.625;NW,NH=5360,4160;REACH=2.0
P=lambda rs,*c:[r['g'].buffer(0) for r in rs if r['class'] in c and r['g'].geom_type!='Point']
parks=unary_union([r['g'].buffer(0) for r in U if r['class'] in('park','garden','grass') and r['g'].area>1500 and r['g'].geom_type!='Point']+P(L,'wood','scrub','heath'));shapely.prepare(parks)
def above(r): # the part of a street that is not in a tunnel
    g=r['g']
    for f in r.get('road_flags') or []:
        if 'is_tunnel' in(f['values'] or []):
            if f['between'] is None:return None
            a,b=f['between'];g=g.difference(substring(r['g'],a,b,normalized=True).buffer(.05))
    return None if g.is_empty else g
road=[];ped=[];path=[];cross=[]
for r in S:
    if r['subtype']!='road' or flag(r,'is_indoor'):continue
    g=above(r)
    if g is None:continue
    c=r['class'];w=width(r)/2
    if c in('footway','path','steps','cycleway','track'):
        cross.append(g)
        if shapely.intersects(parks,g):path.append(g.buffer(w/1.6))
    elif c=='pedestrian':ped.append(g.buffer(w));cross.append(g)
    else:road.append(g.buffer(w))
round_=lambda g,a,b:g.buffer(a).buffer(-a-b).buffer(b)
road=round_(unary_union(road),3.2,.9).simplify(.04)
MUELLE=shapely.Polygon([(240,163),(262,174),(66,558),(44,548)]) # the promenade of Muelle Uno is for walking
PALMERAL=shapely.Polygon([(-196+.948*s+.321*v,181-.321*s+.948*v) for s,v in((-5,-1),(345,-1),(345,10),(-5,10))]) # nor is the paving beside the undulating pergolas a road
MUELLE=MUELLE.union(PALMERAL);road=road.difference(MUELLE)
road=unary_union([shapely.Polygon(p.exterior,[h for h in p.interiors if shapely.Polygon(h).area>7]) for p in polys(road) if p.area>25])
PARK=shapely.Polygon([(-345,20),(-345,150),(345,-75),(345,-190),(275,-215),(170,-150),(-60,-75),(-130,-85),(-240,-45)]) # el Parque and its beds
MARINA=shapely.Polygon([(-450,60),(-450,235),(-385,215),(-340,140),(-340,70)])
big=[r for r in U if r['class'] in('park','garden','grass') and r['g'].geom_type!='Point']
beds=[r['g'].buffer(0) for r in big if r['g'].area<6500 and (PARK.contains(r['g'].representative_point()) or MARINA.contains(r['g'].representative_point()))]
beds=unary_union(beds).buffer(.6).buffer(-.6)
whole=[r['g'].buffer(0) for r in big if r['n'] in('Parque de Málaga',) or r['g'].area>=6500 and PARK.contains(r['g'].representative_point())]
print('whole parks',[(r['n'],round(r['g'].area)) for r in big if r['g'].area>=6500 and PARK.contains(r['g'].representative_point())])
whole=unary_union(whole)
grass=unary_union([r['g'].buffer(0) for r in big]).simplify(.04)
lanes=unary_union(path+P(U,'pitch','playground','dog_park')+[whole.difference(beds)]).buffer(.15).buffer(-.15).simplify(.04)
lanes=lanes.difference(MARINA).difference(MUELLE)
flat=unary_union(P(U,'plaza','pedestrian')+[r['g'].buffer(0) for r in I if r['class']=='quay' and r['n'] and 'Muelle 1' in r['n']])
# the square of la Marina: paved all over, with its beds
marinaPl=[r for r in U if r['n']=='Plaza de la Marina'];marina=unary_union([r['g'].buffer(0) for r in marinaPl]) if marinaPl else MARINA
grass=grass.difference(marina).union(beds.intersection(marina.buffer(3)));stone=unary_union([unary_union(ped),flat.union(marina).union(MUELLE).difference(grass)]).buffer(1.2).buffer(-1.2).simplify(.04)
print('outlines',round(time.time()-t0))
def sdf(g):
    m=np.asarray(raster([g.buffer(REACH+.7)],RES))>0;m&=~(np.asarray(raster([g.buffer(-REACH-.7)],RES))>0)
    out=np.where(np.asarray(raster([g],RES))>0,255,0).astype('u1');j,i=np.nonzero(m);x=X0+(i+.5)*RES;z=Z0+(j+.5)*RES
    seg=[]
    for l in lines(g.boundary):
        c=np.asarray(l.coords)[:,:2];seg.append(np.stack([c[:-1],c[1:]],1))
    seg=np.concatenate(seg);ls=shapely.linestrings(seg);t=STRtree(ls);d=np.zeros(len(x))
    pt=shapely.points(x,z)
    ix,dd=t.query_nearest(pt,return_distance=True,all_matches=False);d[ix[0]]=dd
    # inside or not: small pieces, so that each test is quick
    cell=80;ins=np.zeros(len(x),bool);key=(x//cell).astype(int)*1000+(z//cell).astype(int);o=np.argsort(key,kind='stable');k=key[o];st=np.flatnonzero(np.r_[True,k[1:]!=k[:-1]]);en=np.r_[st[1:],len(k)]
    ps=polys(g);pt_=STRtree(ps)
    for a,b in zip(st,en):
        q=o[a:b];bx=shapely.box(x[q].min()-1,z[q].min()-1,x[q].max()+1,z[q].max()+1);c=unary_union([ps[n].intersection(bx) for n in pt_.query(bx,predicate='intersects')])
        if not c.is_empty:shapely.prepare(c);ins[q]=shapely.contains_xy(c,x[q],z[q])
    d=np.where(ins,d,-d);out[j,i]=np.clip(np.round(127.5+d/REACH*127.5),0,255);return out
r_=sdf(road);g_=sdf(grass);p_=sdf(lanes);s_=sdf(stone);print('distances',round(time.time()-t0))
Image.fromarray(np.dstack([r_,g_,p_])).save('site/data/edges.webp',lossless=True,quality=60,method=4)
# soft natural ground: sand 10, dry hillside 11, harbour concrete 01
Q=[r['g'] for r in I if r['class'] in('quay','breakwater','pier') and not(r['n'] and 'Muelle 1' in r['n'])]
A=[((1,1),P(U,'brownfield','greenfield','construction')+P(L,'bare_rock')),((0,1),Q),((1,1),P(L,'wood','scrub','heath')),((1,0),P(L,'sand','beach'))]
ch=[]
for k in range(2):
    im=Image.new('L',(NW,NH))
    for bits,g in A:im.paste(255 if bits[k] else 0,(0,0),raster(g,RES))
    ch.append(nd.gaussian_filter(np.asarray(im),1.0)//17*17)
Image.fromarray(np.dstack([s_,*ch])).save('site/data/ground.webp',lossless=True,quality=60,method=4)
print('images',os.path.getsize('site/data/edges.webp'),os.path.getsize('site/data/ground.webp'),round(time.time()-t0))
# ---- kerbs: outline of the roadway, road on the left, with dropped stretches where people cross
bt=unary_union([r['g'].buffer(.25) for r in B if r['g'].area>4]+[r['g'] for r in W if r['class'] in('ocean','dock') and r['g'].geom_type!='Point']);bp=polys(bt);btree=STRtree(bp)
cx=STRtree([r['g'] for r in I if r['class']=='crossing']+cross)
ctr=[r['g'] for r in I if r['class']=='crossing']+cross
kerb=[];nk=0;tot=0
for p in polys(road):
    p=shapely.geometry.polygon.orient(p)
    for ring in [p.exterior,*p.interiors]:
        l=shapely.LineString(ring.coords).intersection(BOX.buffer(-6))
        for l in lines(l):
            hit=[bp[i] for i in btree.query(l,predicate='intersects')]
            if hit:l=l.difference(unary_union(hit))
            for s in lines(l):
                if s.length<1.5:continue
                # split where a crossing meets the edge
                cuts=[]
                for i in cx.query(s,predicate='dwithin',distance=.6):
                    q=ctr[i].intersection(s.buffer(.05)) if ctr[i].geom_type!='Point' else ctr[i]
                    for u in ([q] if not hasattr(q,'geoms') else q.geoms):
                        if not u.is_empty:cuts.append(s.project(u.representative_point() if u.geom_type!='Point' else u))
                for i in cx.query(s,predicate='dwithin',distance=8):
                    if ctr[i].geom_type=='Point':cuts.append(s.project(ctr[i]))
                pts={0.:0,s.length:0}
                c=np.asarray(s.coords)[:,:2];cum=np.r_[0,np.cumsum(np.hypot(*np.diff(c,axis=0).T))]
                for d in cum:pts[float(d)]=0
                for d in cuts:
                    for e in(-2.3,-1.7,1.7,2.3):
                        if 0<d+e<s.length:pts[float(d+e)]=0
                ds=sorted(pts);ds=[d for k,d in enumerate(ds) if k==0 or d-ds[k-1]>.03 or d==s.length];cu=np.array(cuts)
                low=[1 if len(cu) and np.abs(cu-d).min()<1.75 else 0 for d in ds]
                xy=[s.interpolate(d) for d in ds];kerb.append([(round(q.x*50),round(q.y*50),h) for q,h in zip(xy,low)]);nk+=len(ds);tot+=s.length
print('kerbs',len(kerb),nk,'points',round(tot/1000,1),'km',round(time.time()-t0))
# ---- low hedges round the beds, open where a path comes in, and what grows inside
named=unary_union([r['g'].buffer(1) for r in U if r['class'] in('park','garden') and r['g'].geom_type!='Point' and r['g'].area<30000]);shapely.prepare(named)
GARD=[r['g'].buffer(0) for r in big if 50<r['g'].area<4000 and shapely.box(-700,-640,430,330).contains(r['g'].representative_point()) and not PARK.contains(r['g'].representative_point()) and (r['class']!='grass' or named.contains(r['g'].representative_point()))] # clipped hedges edge the gardens of the centre too
AV=unary_union([r['g'] for r in S if r['n'] and 'Andaluc' in r['n'] and 'Avenida' in r['n']]);palm=[];busy=STRtree([b['g'] for b in B])
for p in polys(road.buffer(2.1)):
    for ring in [p.exterior,*p.interiors]:
        l=shapely.LineString(ring.coords);d=6
        while d<l.length:
            q=l.interpolate(d);d+=1
            if AV.distance(q)>34 or q.x<-1640 or q.x>-880 or road.distance(q)<1.6 or len(busy.query(q,predicate='dwithin',distance=4)) or any(abs(q.x-a)+abs(q.y-b)<13 for a,b in palm):continue
            if any(g.distance(q)<1.6 for g in cross if g.distance(q)<3):continue
            palm.append((round(q.x,1),round(q.y,1)));d+=10
print('gardens',len(GARD),'palms',len(palm),AV.length)
HB=unary_union([beds]+[r['g'].buffer(0) for r in big if 30<r['g'].area<4000 and shapely.box(120,-265,262,-130).contains(r['g'].representative_point()) or r['n'] and ('Catedral' in r['n'] or 'Alfonso Canales' in r['n']) and r['g'].area<6000]+GARD).buffer(.4).buffer(-.4)
allp=unary_union([g.buffer(1.1) for g in cross]);no=unary_union([allp,road.buffer(.5),bt]);hedge=[];hl=0
for p in polys(HB):
    if p.area<14:continue
    for q in polys(p.buffer(-.45)):
        for ring in [q.exterior,*q.interiors]:
            l=shapely.LineString(ring.coords).simplify(.12).difference(no)
            if l.geom_type=='MultiLineString':l=shapely.line_merge(l)
            for s in lines(l):
                if s.length<1.2:continue
                hedge.append([[round(x*50),round(z*50)] for x,z in np.asarray(s.coords)[:,:2]]);hl+=s.length
plant=[];tr=[]
gone=unary_union([no,shapely.Point(-384,123).buffer(13)])
for p in polys(HB.buffer(-1.3).difference(gone)):
    if p.area<3:continue
    a,b,c,d=p.bounds;shapely.prepare(p);mix=random.choice([(0,0,1,3),(0,1,1,2),(0,2,2,3),(0,0,2,1),(3,3,0,1)])
    for _ in range(int((c-a)*(d-b)*(.2 if PARK.intersects(p) or MARINA.intersects(p) else .07))):
        q=shapely.Point(random.uniform(a,c),random.uniform(b,d))
        if p.contains(q):plant.append((round(q.x*50),round(q.y*50),random.choice(mix),round(random.uniform(.75,1.3)*100)))
print('hedges',len(hedge),round(hl/1000,1),'km, plants',len(plant))
fl=lambda a:[v for r in a for q in r for v in q]
delta=lambda a:[[*r[0],*(v for i in range(1,len(r)) for v in(*(r[i][k]-r[i-1][k] for k in(0,1)),*r[i][2:]))] for r in a]
m=[[round(x*50),round(z*50)] for x,z in np.asarray(polys(marina)[0].exterior.coords)[:,:2]]
json.dump(dict(kerb=delta(kerb),hedge=delta(hedge),plant=[v for q in plant for v in q],palm=[v for q in palm for v in q],marina=m),open('site/data/street.json','w'),separators=(',',':'))
print('street.json',os.path.getsize('site/data/street.json'),round(time.time()-t0))
