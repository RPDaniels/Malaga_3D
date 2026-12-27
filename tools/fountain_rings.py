# Outlines of the larger fountains and the points of the small drinking fountains -> site/data/fountains.json
from common import *
import json,shapely
KEY={'Coracha':'coracha','Amorcillos':'amorcillos','Américas':'americas','Solidaridad':'solidaridad','Enrique Nav':'navarro','Lex Flavia':'lex','Palmeral':'palmeral','Malagueta':'malagueta','Bailén':'bailen','Tres Gitanillas':'gitanillas'}
I=rows('infra');o={'rings':{}}
for r in I:
    if r['class']!='fountain' or r['g'].geom_type=='Point':continue
    c=r['g'].centroid;n=r['n'] or ''
    k=next((v for q,v in KEY.items() if q in n),'larga' if abs(c.x-249.5)<1 and abs(c.y-226.2)<1 else None)
    if k:
        g=r['g'].simplify(.12);g=max(polys(g),key=lambda p:p.area);p=shapely.get_coordinates(shapely.geometry.polygon.orient(shapely.Polygon(g.exterior)))[:-1];o['rings'][k]=[[round(a,1),round(b,1)] for a,b in p]
road=[r['g'].buffer(WID.get(r['class'],4)/2) for r in rows('segment') if r['subtype']=='road' and r['class'] not in('footway','steps','path','pedestrian','cycleway','living_street') and not flag(r,'is_tunnel')];t=shapely.STRtree(road)
o['drink']=[[round(r['g'].centroid.x,1),round(r['g'].centroid.y,1)] for r in I if r['class']=='drinking_water' and -1640<r['g'].centroid.x<1690 and -1290<r['g'].centroid.y<1290 and not len(t.query(r['g'].centroid,predicate='intersects'))]
json.dump(o,open('site/data/fountains.json','w'),separators=(',',':'));print({k:len(v) for k,v in o['rings'].items()},len(o['drink']))
