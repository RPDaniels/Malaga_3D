# Traffic lights: every mapped signal is tied to the street it controls -> site/data/signals.json
# post: [x, z, heading of the head (faces the traffic), arm?, offset of the cycle in s, group 0/1]; stop: [x, z, dx, dz, offset, group] (dx, dz = direction of travel)
from common import *
import json,math,shapely
S=[r for r in rows('segment') if r['subtype']=='road'];CAR={'motorway','trunk','primary','secondary','tertiary','residential','living_street','unclassified'}
cars=[r for r in S if r['class'] in CAR and not(flag(r,'is_tunnel') and 'Alcazaba' not in (r['n'] or ''))];g=[r['g'] for r in cars];t=shapely.STRtree(g)
road=[a.buffer(width(r,6)/2) for a,r in zip(g,cars)];rt=shapely.STRtree(road);bl=[r['g'] for r in rows('building') if not r['is_underground']];bt=shapely.STRtree(bl)
one=lambda r:(lambda h:1 if 'backward' in h else -1 if 'forward' in h else 0)([ (a.get('when') or {}).get('heading') for a in (r.get('access_restrictions') or []) if a['access_type']=='denied' and not ((a.get('when') or {}).get('using') or (a.get('when') or {}).get('mode') or (a.get('when') or {}).get('during'))])
node={}
for r in cars:
    for c in r['connectors']:node.setdefault(c['connector_id'],[]).append((r,c['at']))
J=[]
for k,v in node.items():
    deg=sum(1 if a in(0,1) else 2 for _,a in v)
    if deg>2:
        r,a=v[0];p=r['g'].interpolate(a,normalized=True);J.append((p.x,p.y))
P=[shapely.Point(p) for p in {(round(r['g'].centroid.x,1),round(r['g'].centroid.y,1)) for r in rows('infra') if r['class']=='traffic_signals'} if -1640<p[0]<1690 and -1290<p[1]<1290]
sig=[]
for p in P:
    i=int(t.nearest(p));r=cars[i]
    if g[i].distance(p)>6:continue
    u=g[i].project(p);L=g[i].length;a=g[i].interpolate(max(0,u-2));b=g[i].interpolate(min(L,u+2));d=math.dist((a.x,a.y),(b.x,b.y))
    if d<.5:continue
    dx,dz=(b.x-a.x)/d,(b.y-a.y)/d;o=one(r);dirs=[o] if o else [1,-1]
    if not o: # two-way: it holds back whoever is about to reach the junction
        near=sorted(J,key=lambda q:math.dist(q,(p.x,p.y)))[:1]
        if near and 2<math.dist(near[0],(p.x,p.y))<38:
            s=(near[0][0]-p.x)*dx+(near[0][1]-p.y)*dz
            if abs(s)>1.5:dirs=[1 if s>0 else -1]
    for s in dirs:sig.append(dict(x=p.x,z=p.y,dx=dx*s,dz=dz*s,w=width(r,6),k=r['class'],one=bool(o),n=r['n']))
# junctions: signals closer than 48 m share a cycle; the two groups are the two axes of the crossing
par=list(range(len(sig)))
def f(i):
    while par[i]!=i:i=par[i]
    return i
for i,a in enumerate(sig):
    for j in range(i):
        if math.dist((a['x'],a['z']),(sig[j]['x'],sig[j]['z']))<48:par[f(i)]=f(j)
grp={}
for i,a in enumerate(sig):grp.setdefault(f(i),[]).append(a)
posts=[];stops=[]
def clear(x,z):q=shapely.Point(x,z);return not len(rt.query(q,predicate='intersects')) and not len(bt.query(q.buffer(.35),predicate='intersects'))
for k,(_,G) in enumerate(sorted(grp.items())):
    G.sort(key=lambda a:-a['w']);m=G[0];off=(k*13)%40
    for a in G:
        a['g']=0 if abs(a['dx']*m['dx']+a['dz']*m['dz'])>.7 else 1;stops.append([round(a['x'],1),round(a['z'],1),round(a['dx'],3),round(a['dz'],3),off,a['g']]);nx,nz=-a['dz'],a['dx'] # right-hand side
        for side in ([1,-1] if a['one'] and a['w']>=10 else [1]):
            for e in [x*.5 for x in range(0,19)]:
                q=a['w']/2+.55+e;x=a['x']+nx*q*side;z=a['z']+nz*q*side
                if clear(x,z):
                    if not any(math.dist((x,z),o[:2])<1.2 and o[4:]==[off,a['g']] for o in posts):posts.append([round(x,1),round(z,1),round(math.atan2(-a['dx'],-a['dz']),2),int(side==1 and a['w']>=10 and e<2),off,a['g']])
                    break
json.dump(dict(posts=posts,stops=stops),open('site/data/signals.json','w'),separators=(',',':'));print(len(P),'signals',len(sig),'stops',len(grp),'junctions',len(posts),'posts',sum(p[3] for p in posts),'arms')
