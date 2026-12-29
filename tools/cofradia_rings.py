# contornos de cofradias.js: une los edificios del mapa; lee /tmp/bld.json, volcado desde el juego
import json,math
d=json.load(open('/tmp/bld.json'));B={o[0]:o for o in d['o']}
H=dict(sepul=([6655,6656,6652,6653,6654],(-123.4,-203.6),(-121.7,-223)),estud=([6657],(-124.9,-187.2),(-123.4,-203.6)),
paloma=([11196,11197,11201,11193,11194,11192,11191],(-588.4,-585.3),(-594.3,-574)),
penas=([4478],(-708.4,-352.9),(-721.6,-360.2)),penaso=([4479,4480],(-721.4,-360.6),(-725,-362.9)),
cena=([4413],(-777.8,-284.9),(-767.3,-280.3)),dolores=([5172],(-696.8,-127.7),(-697.5,-131.2)),
pasion=([5855,5854],(-506.2,-373.9),(-495.1,-384.3)),vineros=([4617,4618,4619,4655,4656,4657],(-728.9,-478.6),(-728.1,-477.3)),
rico=([7667,7666],(-31.2,-501.2),(-38.7,-488.8)),sentencia=([13598,13599],(-205.7,-688.4),(-210.4,-693)),columna=([13601,13602],(-210.4,-693),(-216.7,-699.4)),
sangre=([12916],(-417.7,-640.2),(-419.4,-631.8)),humildad=([15083],(148.4,-750.9),(141.7,-754.4)),rescate=([15025],(183.7,-741.9),(192.4,-736.6)),
rocio=([14128],(98.6,-910.8),(97.1,-923.7)),amor=([14501,14502,14503,14504,14505],(163.7,-1281.6),(166.5,-1269.9)),calvario=([14437],(183.7,-1201.5),(185.8,-1193)),
prendi=([12349],(-354.2,-1110.4),(-351.1,-1110.3)),crucif=([13461,13462,13463,13464,13465],(-187.8,-853.6),(-212.6,-855.2)),pollinica=([12705],(-541.6,-766.7),(-536.9,-764.4)),
piedad=([11361,11364],(-618.8,-896.6),(-625.1,-914.9)),salud=([4286],(-919.6,-434.7),(-929.9,-435.2)),traslado=([2213,2214],(-1204.1,-518.6),(-1195.2,-514.6)),
cautivo=([9778,9779,9780],(-1366.9,-573.1),(-1355.2,-572.4)),zamarrilla=([1839,1840],(-1419.9,-259.4),(-1432.7,-258.9)),mena=([4023],(-937.1,-17.2),(-929.1,-29.9)),
miseri=([618],(-1188.1,572.6),(-1197,564.4)),esperanza=([3994],(-994.1,112.6),(-978.2,113.9)),huerto=([4069,4070,4071,4072],(-903.5,-247.9),(-907.9,-265.4)),humilla=([4075,4078],(-901.1,-233.1),(-902.9,-244.5)),fusion=([5212],(-801.9,-96.6),(-796.9,-86.2)))
def area(r): return sum(r[i][0]*r[(i+1)%len(r)][1]-r[(i+1)%len(r)][0]*r[i][1] for i in range(len(r)))/2
def ring(o):
    r=o[6][0] if isinstance(o[6][0][0],list) else o[6]; return [tuple(round(a,1) for a in p) for p in r]
def dseg(p,a,b):
    L=math.hypot(b[0]-a[0],b[1]-a[1]); 
    if L<.01: return 9,0
    t=((p[0]-a[0])*(b[0]-a[0])+(p[1]-a[1])*(b[1]-a[1]))/L/L; return math.hypot(a[0]+(b[0]-a[0])*t-p[0],a[1]+(b[1]-a[1])*t-p[1]),t
def uni(ids):
    R=[ring(B[i]) for i in ids]; R=[r if area(r)>0 else r[::-1] for r in R]; V={v for r in R for v in r}; E=set()
    for r in R:
        for i in range(len(r)):
            a,b=r[i],r[(i+1)%len(r)]; m=[(0,a),(1,b)]
            for v in V:
                if v in(a,b): continue
                e,t=dseg(v,a,b)
                if e<.13 and .001<t<.999: m.append((t,v))
            m=[v for _,v in sorted(m)]
            for p,q in zip(m,m[1:]):
                if (q,p) in E: E.discard((q,p))
                else: E.add((p,q))
    nx={}
    for a,b in E: nx.setdefault(a,[]).append(b)
    loops=[]
    while nx:
        s=next(iter(nx)); l=[s]; c=s
        while True:
            if c not in nx: break
            n=nx[c].pop(); 
            if not nx[c]: del nx[c]
            if n==s: break
            l.append(n); c=n
        loops.append(l)
    return sorted(loops,key=lambda l:-abs(area(l)))
out={}
for k,(ids,A,Z) in H.items():
    ls=uni(ids); r=ls[0]
    if area(r)>0: r=r[::-1]
    def idx(p): return min(range(len(r)),key=lambda i:math.hypot(r[i][0]-p[0],r[i][1]-p[1]))
    i,j=idx(A),idx(Z); r=r[i:]+r[:i]; j=(j-i)%len(r)
    mid=r[1:j]; r=[r[0]]+r[j:]
    # drop collinear in the rest
    ch=True
    while ch:
        ch=False
        for q in range(2,len(r)):
            a,b,c=r[q-1],r[q],r[(q+1)%len(r)]
            if dseg(b,a,c)[0]<.35 and 0<dseg(b,a,c)[1]<1: r.pop(q); ch=True; break
    out[k]=r; print(k,'loops',[round(abs(area(l)),1) for l in ls],'dropped',mid,'A off',math.dist(r[0],A),math.dist(r[1],Z)); print('  ',[list(p) for p in r])
    print('   L',[round(math.dist(r[q],r[(q+1)%len(r)]),1) for q in range(len(r))])
json.dump(out,open('/tmp/rings.json','w'))
