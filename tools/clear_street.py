# Keeps lamps and trunks off the roadway and out of the middle of narrow streets -> site/data/clear.json
import json,gzip,base64
src=open('tools/bake_street.py').read();exec(src[:src.index("PARK=shapely")])  # the very roadway the ground shows
from shapely.ops import nearest_points
raw=gzip.decompress(base64.b64decode(json.load(open('site/data/city.json'))['gzip']));n=int(np.frombuffer(raw,'<u4',1)[0]);h=json.loads(raw[4:4+n]);base=4+n
get=lambda k:np.frombuffer(raw,{'Int16':'<i2','Uint16':'<u2'}[h['a'][k][0]],h['a'][k][2],base+h['a'][k][1]).astype(float)
lamps=get('lamps').reshape(-1,3);trees=get('trees').reshape(-1,4)
bl=[p for r in B for p in polys(r['g'].buffer(0))];bt=STRtree(bl);walk=[r['g'] for r in S if r['subtype']=='road' and r['class'] in('pedestrian','living_street','footway') and not flag(r,'is_tunnel')];wt=STRtree(walk)
xs=[g for g in cross];xt=STRtree(xs);rp=polys(road);rt=STRtree(rp);shapely.prepare(rp)
METRO=shapely.LineString([(-622,135.3),(-650,145.4)]).buffer(4)
wall=lambda q:(lambda i:(bl[i],bl[i].distance(q)))(int(bt.nearest(q)))
def onroad(q,m):return len(rt.query(q,predicate='dwithin',distance=m))>0
def off(q,gap): # nearest spot on the pavement
    c=[rp[i] for i in rt.query(q,predicate='dwithin',distance=.01)] or [rp[int(rt.nearest(q))]];p=c[0];best=[]
    for ring in [p.exterior,*p.interiors]:
        a=ring.interpolate(ring.project(q));best.append((a.distance(q),a))
    for d,a in sorted(best,key=lambda t:t[0])[:3]:
        v=np.array([a.x-q.x,a.y-q.y]);l=np.hypot(*v)
        if not p.contains(q):v=-v
        for s in (1,.75,.55):
            if l<1e-6:continue
            t=shapely.Point(a.x+v[0]/l*gap*s,a.y+v[1]/l*gap*s)
            if not onroad(t,gap*s*.8) and wall(t)[1]>.25:return t,d
    return None,99
out=[];st=dict(road=0,wall=0,lost=0,near=0);seen={}
for x,z,k in lamps:
    q=shapely.Point(x/16,z/16);k=int(k)
    if METRO.contains(q):st['lost']+=1;continue
    if onroad(q,.35):
        t,d=off(q,.6)
        if t is None or d>9:st['lost']+=1;continue
        st['road']+=1;q=t
    if k==1:
        b,d=wall(q)
        if .8<d<8:
            # width of the street here: the walls on both sides
            a=nearest_points(b,q)[0];v=np.array([q.x-a.x,q.y-a.y])/max(d,1e-6);ray=shapely.LineString([(q.x+v[0]*.1,q.y+v[1]*.1),(q.x+v[0]*22,q.y+v[1]*22)]);hit=[bl[i].distance(q) for i in bt.query(ray,predicate='intersects')];w=d+(min(hit) if hit else 99)
            g=.55 if w<13 else (2.4 if w<24 else None)
            if g and d>g:
                t=shapely.Point(a.x+v[0]*g,a.y+v[1]*g)
                if not onroad(t,.4) and wall(t)[1]>g*.6:q=t;st['wall']+=1
    c=(int(q.x//5),int(q.y//5))
    if any((c[0]+i,c[1]+j) in seen and q.distance(seen[(c[0]+i,c[1]+j)])<5 for i in(-1,0,1) for j in(-1,0,1)):st['near']+=1;continue
    seen[c]=q;out+=[round(q.x*16),round(q.y*16),k]
print('lamps',len(lamps),len(out)//3,st)
mv=[];ts=dict(moved=0,lost=0,narrow=0)
for i,(x,z,k,s) in enumerate(trees):
    q=shapely.Point(x/16,z/16)
    if METRO.contains(q):mv+=[i,0,-9999];ts['lost']+=1;continue
    if onroad(q,.3):
        t,d=off(q,.8)
        if t is None or d>4:mv+=[i,0,-9999];ts['lost']+=1
        else:mv+=[i,round(t.x*16),round(t.y*16)];ts['moved']+=1
        continue
    w=wt.query(q,predicate='dwithin',distance=1.4)
    if len(w):
        b,d=wall(q)
        if d<4.2:
            a=nearest_points(b,q)[0];v=np.array([q.x-a.x,q.y-a.y])/max(d,1e-6);ray=shapely.LineString([(q.x+v[0]*.1,q.y+v[1]*.1),(q.x+v[0]*9,q.y+v[1]*9)])
            if len(bt.query(ray,predicate='intersects')):mv+=[i,0,-9999];ts['narrow']+=1
print('trees',len(trees),ts);json.dump(dict(lamps=out,trees=mv),open('site/data/clear.json','w'),separators=(',',':'));print(round(time.time()-t0),'s')
