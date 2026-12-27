# Footprints of the churches, palaces and Uncibay fronts that monuments.js models one by one -> pasted into site/js/monuments.js
import pickle,json,re,sys
from common import *
B=[(r['g'],r['n']) for r in rows('building') if not r['is_underground']]+[(r['g'],r['n']) for r in rows('part')]
# id, storeys, a point inside
SEEDS=[('aduana',4,-73,-108),('ayto',3,87,-152),('bde',4,29,-132),('recto',4,-12,-117),('sagrario',4,-323,-182),('episcopal',4,-388,-170),('martires',4,-560,-345),('sjuan',4,-659,-170),('santiago',3,-135,-371),('sagustin',4,-206,-249),('concepcion',4,-581,-128),('stella',5,-676,233),('scorazon',5,-653,-316),('sfneri',4,-470,-728),('sdomingo',4,-903,-60),('sjulian',3,-560,-502),('buenavista',3,-212,-282),('cervantes',4,-228,-639),('echegaray',3,-303,-265),('stomas',3,-335,-216),('stomas2',3,-304,-213),('villalcazar',3,-166,-108),('campos',5,-138,-556),('campos',5,-140,-566),('campos',5,-123,-545),('campos',5,-112,-534),('campos',5,-98,-523),('unfin',6,-370,-415),('unred',5,-400,-381),('unmar',5,-387,-377),('unglass',7,-378,-360),('unyel',6,-362,-368),('unwood',7,-352,-363),('unnorth',5,-406,-441),('ungris',6,-353,-387),('gobierno',4,-642,118)]
A=[]
for n,f,x,z in SEEDS:
    q=shapely.Point(x,z);c=[g for g,_ in B if g.contains(q)] or [min(B,key=lambda b:b[0].distance(q))[0]];g=max(c,key=lambda g:g.area);g=max(polys(g),key=lambda t:t.area)
    g=shapely.geometry.polygon.orient(shapely.Polygon(g.exterior).simplify(.45));r=[[round(a,1),round(b,1)] for a,b in list(g.exterior.coords)[:-1]];A.append([n,f,r])
    if '-v' in sys.argv:
        print('##',n,round(g.area))
        for i,a in enumerate(r):
            b=r[(i+1)%len(r)];L=math.hypot(b[0]-a[0],b[1]-a[1])
            if L>3:print('  L%.1f mid(%.0f,%.0f) n(%.2f,%.2f)'%(L,(a[0]+b[0])/2,(a[1]+b[1])/2,(b[1]-a[1])/L,-(b[0]-a[0])/L))
p='site/js/monuments.js'
if os.path.exists(p):
    s=open(p).read();s=re.sub(r"export const sites = \[.*?\]\]\];",lambda m:"export const sites = "+json.dumps(A,separators=(',',':')).replace('],["','],\n  ["')+";",s,flags=re.S);open(p,'w').write(s)
