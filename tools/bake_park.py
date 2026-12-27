# The planting of the Paseo del Parque: a dense wood of palms, figs and planes over beds full of shrubs -> site/data/park.json
from common import *
import json,random,math
src=open('tools/bake_street.py').read();exec(src[:src.index("def sdf(")]) # roadway, beds and paths, exactly as the ground shows them
random.seed(9)
city=__import__('gzip').decompress(__import__('base64').b64decode(json.load(open('site/data/city.json'))['gzip']));n=int(np.frombuffer(city,'<u4',1)[0]);h=json.loads(city[4:4+n]);k=h['a']['trees'];old=np.frombuffer(city,'<i2',k[2],4+n+k[1]).reshape(-1,4)
from math import hypot
class Near:
    def __init__(s,c=6):s.c=c;s.g={}
    def add(s,x,z):s.g.setdefault((int(x//s.c),int(z//s.c)),[]).append((x,z))
    def hit(s,x,z,r):
        k=int(r//s.c)+1;i,j=int(x//s.c),int(z//s.c)
        return any(hypot(x-a,z-b)<r for u in range(i-k,i+k+1) for v in range(j-k,j+k+1) for a,b in s.g.get((u,v),()))
PZ=shapely.Polygon([(-332,38),(-345,150),(330,-82),(335,-120),(222,-168),(100,-108),(-60,-62),(-225,-10)])
soil=unary_union([g.buffer(0) for g in [grass]]).intersection(PZ).difference(road.buffer(.4)).difference(unary_union(P(U,'pitch','playground'))).difference(lanes)
blg=unary_union([r['g'].buffer(1.2) for r in B if r['g'].intersects(PZ)]);wet=unary_union([r['g'] for r in W if r['g'].geom_type!='Point' and r['g'].intersects(PZ)]);walk=unary_union([g.buffer(1.0) for g in cross if g.intersects(PZ)])
soil=soil.difference(blg).difference(wet);print('soil',round(soil.area))
big=soil.buffer(-.9);T=[];N=Near()
for x,z,k,s in old:
    x,z=x/16,z/16
    if PZ.contains(shapely.Point(x,z)):N.add(x,z)
def tryput(x,z,k,s,r):
    if N.hit(x,z,r):return False
    N.add(x,z);T.append((round(x,2),round(z,2),k,round(s*100)));return True
# the planes along Paseo de los Curas, two or three deep
cur=unary_union([r['g'] for r in S if r['n']=='Paseo de los Curas']);hard=unary_union([road.buffer(1.1),blg,wet]);shapely.prepare(hard);shapely.prepare(walk)
for off,ph in((2.2,0),(8.4,4),(14.6,0)):
    ring=[l for g in polys(road.buffer(off)) for q in [g.exterior,*g.interiors] for l in lines(q.intersection(cur.buffer(9+off+5)).intersection(PZ.buffer(4)))]
    for l in ring:
        d=ph
        while d<l.length:
            p=l.interpolate(d);d+=8.3
            if hard.contains(p) or MUELLE.contains(p):continue
            tryput(p.x+random.uniform(-.5,.5),p.y+random.uniform(-.4,.4),6,random.uniform(.78,1.02),4.6)
nplane=len(T)
# both pavements of the avenue: a date palm every nine metres and a young tree between
ax=[r['g'] for r in S if r['n']=='Paseo del Parque' and r['class']!='pedestrian' and r['g'].length>300][0]
for sd in(-1,1):
    for off,ks in((12.3,(1,0)),(17.4,(1,1))):
        l=ax.parallel_offset(off,'left' if sd>0 else 'right');d=5 if off<15 else 9;i=0
        while d<l.length-4:
            p=l.interpolate(d);d+=4.7;i+=1
            if hard.contains(p) or walk.contains(p):continue
            tryput(p.x,p.y,ks[i%2],random.uniform(.95,1.3) if ks[i%2]==1 else random.uniform(.6,.75),3.2)
nrow=len(T)-nplane
# the beds: figs, palms, tall fan palms, jacarandas
x0,z0,x1,z1=big.bounds;shapely.prepare(big);c=0
for _ in range(70000):
    x=random.uniform(x0,x1);z=random.uniform(z0,z1)
    if not big.contains(shapely.Point(x,z)) or walk.contains(shapely.Point(x,z)):continue
    k=random.choices([0,1,5,6,7,2],[18,34,7,20,18,3])[0];r={6:5.6,0:4.4,5:4.6,2:4.4}.get(k,3.1)
    tryput(x,z,k,random.uniform(.8,1.15),r)
print('planes',nplane,'rows',nrow,'beds',len(T)-nplane-nrow)
s=[];M=Near(2);edge=soil.buffer(-.75);core=soil.buffer(-1.7);shapely.prepare(edge);shapely.prepare(core);x0,z0,x1,z1=edge.bounds
st=json.load(open('site/data/street.json'));pl=np.array(st['plant']).reshape(-1,4)
for x,z,*_ in pl:M.add(x/50,z/50)
for _ in range(330000):
    x=random.uniform(x0,x1);z=random.uniform(z0,z1);p=shapely.Point(x,z)
    if not edge.contains(p):continue
    q=(math.sin(x*.19+z*.07)+math.sin(z*.23-x*.11))*.5;inn=core.contains(p);k=random.choices([0,1,2,3,4,5,6],[20,8,10,0,9,14,24] if inn else [16,14,10,34,8,3,0])[0] # drifts of one plant, the tall ones behind
    r={6:1.5,5:1.3,4:1.35,2:1.2,3:.75}.get(k,1.0)*(1 if q<.3 else .9)
    if M.hit(x,z,r):continue
    M.add(x,z);s+=[round(x*50),round(z*50),k,random.randint(80,125)]
print('plants',len(s)//4)
json.dump(dict(trees=[v for t in T for v in t],plant=s),open('site/data/park.json','w'),separators=(',',':'));print(os.path.getsize('site/data/park.json'))
