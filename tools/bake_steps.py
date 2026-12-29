# Flights of steps -> site/data/steps.json. Needs data/segment.parquet (fetch.py segment) and node with playwright (shot.cjs).
# Every "steps" line of the map that rises in the game's relief, and the paved footways over 27 %, which cannot be ramps: the map lacks their steps.
# Coordinates in sixteenths of a metre; the first number of each line: 0 from the map, 1 deduced from the slope or set by hand.
import pyarrow.parquet as pq,struct,json,math,os,subprocess
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');CAND=R+'/site/data/_cand.json'
def g(w):
    n=struct.unpack('<I',w[5:9])[0];return [[round((struct.unpack('<2d',w[9+16*i:25+16*i])[0]+4.4160)*89230,2),round((36.7190-struct.unpack('<2d',w[9+16*i:25+16*i])[1])*110990,2)] for i in range(n)]
C=[]
for r in pq.read_table(R+'/data/segment.parquet').to_pylist():
    c=r['class']
    if c not in('steps','footway','pedestrian','living_street'):continue
    fl=[v for a in r['road_flags'] or [] for v in a['values']];su=[a['value'] for a in r['road_surface'] or []]
    if any(v in('is_tunnel','is_covered','is_indoor') for v in fl) or c!='steps' and any(v in('unpaved','dirt','gravel') for v in su):continue
    C.append(dict(k='s' if c=='steps' else 'f',p=g(r['geometry']),b=int('is_bridge' in fl)))
json.dump(C,open(CAND,'w'))
JS="return fetch('data/_cand.json').then(r=>r.json()).then(C=>{const S=m.S(),out=[];C.forEach((c,ci)=>{const p=c.p,cum=[0];for(let i=1;i<p.length;i++)cum.push(cum[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]));const L=cum[cum.length-1];if(L<1.2)return;if(p.some(q=>q[0]<-1640||q[0]>1690||q[1]<-1290||q[1]>1290))return;const n=Math.max(2,Math.round(L/1)),H=[],F=[];for(let k=0,i=1;k<=n;k++){const s=L*k/n;while(i<cum.length-1&&cum[i]<s)i++;const t=(s-cum[i-1])/(cum[i]-cum[i-1]||1),x=p[i-1][0]+(p[i][0]-p[i-1][0])*t,z=p[i-1][1]+(p[i][1]-p[i-1][1])*t,h=S.h(x,z);H.push(+h.toFixed(2));F.push((S.rib.h(x,z)!==undefined?1:0)|(S.open.road(x,z)?2:0)|(S.top(x,z)>h+.4?4:0)|(S.open(x,z)?8:0))}let mx=0;for(let k=1;k<=n;k++)mx=Math.max(mx,Math.abs(H[k]-H[k-1])/(L/n));if(c.k==='s'||mx>.17)out.push([ci,c.k,+L.toFixed(1),+mx.toFixed(2),H,F.map(v=>v.toString(16)).join('')])});return out})"
out=subprocess.run(['node',R+'/tools/shot.cjs','/tmp/st_',json.dumps([dict(n='R',q=1,js=JS)]),'600','400'],capture_output=True,text=True).stdout;os.remove(CAND)
L=[l for l in out.split('\n') if l.startswith('R ')][0];P=json.loads(L[L.index('['):]);o=[]
for i,k,ln,mx,H,F in P:
    c=C[i];n=len(H)-1;d=ln/n;p=c['p']
    if k=='s':
        if max(H)-min(H)>=.35:o.append([0]+[v for q in p for v in q])
        continue
    if c['b']:continue
    cum=[0]
    for a,b in zip(p,p[1:]):cum.append(cum[-1]+math.dist(a,b))
    def at(s):
        for j in range(1,len(cum)):
            if cum[j]>=s-1e-6:
                t=(s-cum[j-1])/((cum[j]-cum[j-1]) or 1);return [p[j-1][q]+(p[j][q]-p[j-1][q])*t for q in(0,1)]
        return p[-1]
    a=1
    while a<=n:
        b=a
        while b<=n and abs(H[b]-H[b-1])/d>.27:b+=1
        S=F[a-1:b]
        if (b-a)*d>=2 and abs(H[b-1]-H[a-1])>=.8 and (not all(h in '89ab' for h in S) or '9' in S):
            u,v=max(0,(a-2)*d),min(ln,b*d);o.append([1]+[w for q in [at(u)]+[p[j] for j in range(len(p)) if u<cum[j]<v]+[at(v)] for w in q])
        a=max(b,a+1)
# by hand: the flight between the Plaza de la Merced and Mundo Nuevo (its platform is EXTRA in site/js/ribbon.js) in place of what the map line gives there
near=lambda q,x0,x1,z0,z1:any(x0<q[i]<x1 and z0<q[i+1]<z1 for i in range(1,len(q),2))
o=[q for q in o if not(q[0]==1 and (near(q,-52,-26,-406,-383) or near(q[:3],-62,-56,-374,-368)))]+[[1,-47,-404.55,-32.7,-388.2]]
json.dump(dict(s=[[q[0]]+[round(v*16) for v in q[1:]] for q in o]),open(R+'/site/data/steps.json','w'),separators=(',',':'));print(len(o),'flights')
