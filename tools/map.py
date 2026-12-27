import pyarrow.parquet as pq,shapely,sys
from PIL import Image,ImageDraw
LON,LAT,MX,MY=-4.4160,36.7190,89230,110990
R=lambda k:pq.read_table(f'data/{k}.parquet').to_pylist()
nm=lambda r:(r['names'] or {}).get('primary')
x0,z0,x1,z1,s=map(float,sys.argv[1:6]);out=sys.argv[6]
im=Image.new('RGB',(int((x1-x0)*s),int((z1-z0)*s)),'#efe6d2');d=ImageDraw.Draw(im)
P=lambda c:[(((q[0]-LON)*MX-x0)*s,(-(q[1]-LAT)*MY-z0)*s) for q in c]
def dr(g,f,w=1,o=None):
    for h in getattr(g,'geoms',[g]):
        if h.geom_type=='Polygon':
            d.polygon(P(h.exterior.coords),fill=f,outline=o)
        elif h.geom_type=='LineString':d.line(P(h.coords),fill=f,width=w)
        else:
            q=P(h.coords)[0];d.ellipse([q[0]-2,q[1]-2,q[0]+2,q[1]+2],fill=f)
G=lambda r:shapely.from_wkb(r['geometry'])
L=[]
col={'garden':'#b7d59a','grass':'#a9d08a','park':'#c5e0a8','plaza':'#fff','pedestrian':'#fff','wood':'#7fae6b','scrub':'#b3c48f','heath':'#c5c892','sand':'#f6dd9a','beach':'#f6dd9a','pitch':'#d99a70'}
for k in('water','land_use','land'):
    for r in R(k):
        c=r['class'];g=G(r)
        if k=='water' and g.geom_type!='LineString':dr(g,'#7fbfe0')
        elif c in col and g.geom_type!='Point':dr(g,col[c])
for r in R('segment'):
    if r['subtype']!='water':dr(G(r),'#999',2 if r['class'] in('footway','steps')else 4)
for k in('building','part'):
    for r in R(k):
        dr(G(r),'#c98' if k=='building' else '#dba',o='#853')
for r in R('infra'):
    if r['class'] in('wall','city_wall','retaining_wall','fence','pier','bridge','quay','breakwater'):dr(G(r),{'city_wall':'#e00'}.get(r['class'],'#555'),2)
    if r['class']=='fountain':dr(G(r),'#08f')
for r in R('land'):
    if r['class']=='tree':dr(G(r),'#2a7a2a')
for k in('water','land_use','land','building','infra','part'):
    for r in R(k):
        n=nm(r)
        if n:
            g=G(r);c=g.representative_point() if g.geom_type!='LineString' else g.centroid
            q=P([(c.x,c.y)])[0]
            if 0<q[0]<im.width and 0<q[1]<im.height and (s>1.5 or g.area*1e10>4000):d.text(q,n[:26],fill='#00a' if k!='building' else '#400',anchor='mm')
im.save(out)
