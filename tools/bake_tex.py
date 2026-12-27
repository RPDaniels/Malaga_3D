# Ground classes, light/occlusion map, minimap and walkable mask
from common import *
from scipy import ndimage as nd
from PIL import ImageFilter
from shapely.ops import unary_union
S=rows('segment');U=rows('land_use');L=rows('land');W=rows('water');I=rows('infra');B=[r for r in rows('building') if not r['is_underground']];PT=[r for r in rows('part') if not r['is_underground']]
RES=.625
parks=unary_union([r['g'].buffer(0) for r in U if r['class'] in('park','garden','grass') and r['g'].area>1500 and r['g'].geom_type!='Point']+[r['g'].buffer(0) for r in L if r['class'] in('wood','scrub','heath')])
shapely.prepare(parks)
A=[] # (classbits rgb, geoms) painted in order
P=lambda rs,*c:[r['g'] for r in rs if r['class'] in c]
A.append(((1,1,1),P(U,'brownfield','greenfield','construction')+P(L,'bare_rock')))
A.append(((1,0,1),[r['g'] for r in I if r['class'] in('quay','breakwater','pier') and not(r['n'] and 'Muelle 1' in r['n'])]))
A.append(((0,0,1),[r['g'] for r in I if r['class']=='quay' and r['n'] and 'Muelle 1' in r['n']]+P(U,'plaza','pedestrian')))
A.append(((1,1,1),P(L,'wood','scrub','heath')))
A.append(((1,1,0),P(L,'sand','beach')))
A.append(((0,1,0),P(U,'park','garden','grass')))
A.append(((0,1,1),P(U,'pitch','playground','dog_park')))
road=[];ped=[];path=[];rail=[]
for r in S:
    if r['subtype']!='road' or flag(r,'is_tunnel') and (r['road_flags'][0]['between'] is None or r['class'] in('primary','secondary')) or flag(r,'is_indoor'):continue
    c=r['class'];w=WID.get(c,4)/2
    if c in('footway','path','steps','cycleway','track'):
        if shapely.intersects(parks,r['g']):path.append(r['g'].buffer(w/1.6))
    elif c=='pedestrian':ped.append(r['g'].buffer(w))
    else:road.append(r['g'].buffer(w))
A+=[((0,1,1),path),((0,0,1),ped),((1,0,0),road)]
chan=[]
for k in range(3):
    im=Image.new('L',(5360,4160))
    w=None
    for bits,g in A:
        m=raster(g,RES);v=255 if bits[k] else 0
        im.paste(v,(0,0),m)
    chan.append(im)
cls=Image.merge('RGB',chan).filter(ImageFilter.GaussianBlur(.8));cls.save('out/ground.webp',quality=86,method=4)
# occlusion, lamp light, distance to shore (2.5 m per pixel)
R=2.5
f=Image.new('F',(1340,1040));d=ImageDraw.Draw(f)
for r in B+PT:
    for p in polys(r['g']):d.polygon([((x-X0)/R,(z-Z0)/R) for x,z in np.asarray(p.exterior.coords)[:,:2]],fill=min(8,(r['num_floors'] or 3)))
f=np.asarray(f);occ=.5*nd.gaussian_filter(f,1.3)+.5*nd.gaussian_filter(f,5);ao=np.exp(-occ*.13)
lamps=[];sid=0
seen=set()
for r in S:
    c=r['class']
    if r['subtype']!='road' or flag(r,'is_tunnel') or c in('service','track','path','cycleway') :continue
    if c in('footway','steps') and shapely.intersects(parks,r['g'])==False and r['n'] is None:continue
    off=WID.get(c,4)/2+.8 if c not in('pedestrian','footway','steps') else (2.2 if c=='pedestrian' else 1.4);step=30 if off>4 else 24
    for l in lines(r['g']):
        t=step*.4
        while t<l.length:
            a=l.interpolate(t);b=l.interpolate(min(l.length,t+1)) if t+1<l.length else l.interpolate(t-1);dx,dz=b.x-a.x,b.y-a.y;n=math.hypot(dx,dz) or 1;s=1 if len(lamps)%2 else -1
            x,z=a.x-dz/n*off*s,a.y+dx/n*off*s;k=(int(x//14),int(z//14));t+=step
            if k in seen or not(X0+5<x<X1-5 and Z0+5<z<Z1-5):continue
            if f[int((z-Z0)/R),int((x-X0)/R)]>0:continue
            seen.add(k);lamps.append((x,z,1 if c in('pedestrian','footway','steps','living_street') else 0))
np.save('data/lamps.npy',np.array(lamps,'f4'));print('lamps',len(lamps))
lm=np.zeros((1040,1340),'f4')
for x,z,k in lamps:lm[int((z-Z0)/R),int((x-X0)/R)]+=1
lm=nd.gaussian_filter(lm,2.2)*38+nd.gaussian_filter(lm,7)*110;lm=1-np.exp(-lm*.55)
H=np.load('data/H.npy')
sea=(np.asarray(raster([r['g'] for r in W if r['class'] in('ocean','dock')]+[r['g'] for r in W if r['class']=='river' and r['g'].geom_type=='Polygon'],R))>0)&~(np.asarray(raster([r['g'] for r in I if r['class'] in('quay','breakwater','pier')],R))>0)
sh=nd.distance_transform_edt(sea)*R
np.save('data/sea.npy',sea)
Image.fromarray(np.uint8(np.dstack([ao*255,lm*255,np.clip(sh,0,255)]))).save('out/light.webp',quality=90,method=4)
# not walkable: water minus quays and bridges, 1 m per pixel
wa=[r['g'] for r in W if r['class'] in('ocean','dock','river','stream','water') and r['g'].geom_type=='Polygon' and r['g'].area>60]
br=[r['g'].buffer(.6) for r in I if r['class'] in('bridge','viaduct') and r['g'].geom_type=='Polygon']+[r['g'].buffer(WID.get(r['class'],4)/2+1) for r in S if flag(r,'is_bridge')]
q=[r['g'] for r in I if r['class'] in('quay','breakwater','pier')]+[r['g'].buffer(1.4) for r in I if r['class']=='pier' and r['g'].geom_type=='LineString']
m=(np.asarray(raster(wa,1))>0)&~(np.asarray(raster(q+br,1))>0);Image.fromarray(np.uint8(m*255)).convert('1').save('out/water.png')
# illustrated map
pal=np.array([[236,222,196],[214,206,196],[150,186,120],[246,240,226],[244,214,150],[214,196,150],[200,196,192],[176,184,128]],'u1')
c=np.asarray(cls.resize((3350,2600)));ix=np.array([0,1,2,3,0,0,0,0]);code=(c[...,0]>127)*1+(c[...,1]>127)*2+(c[...,2]>127)*4
lut={0:0,1:1,2:2,4:3,3:4,6:5,5:6,7:7};M=pal[np.array([lut[i] for i in range(8)])[code]].astype('f4')
gy,gx=np.gradient(nd.zoom(H,(2600/H.shape[0],3350/H.shape[1]),order=1));M*=np.clip(1+(gx-gy)*.5,.72,1.18)[...,None]
M=np.uint8(np.clip(M,0,255));M[m]=[64,148,176]
im=Image.fromarray(M);d=ImageDraw.Draw(im)
for r in sorted(B,key=lambda r:r['num_floors'] or 0)+PT:
    f_=min(12,r['num_floors'] or 2)
    for p in polys(r['g']):
        e=[(x-X0,z-Z0) for x,z in np.asarray(p.exterior.coords)[:,:2]];d.polygon(e,fill=(218-f_*3,128-f_*3,88-f_*2))
im.resize((1675,1300),Image.LANCZOS).save('out/map.webp',quality=82,method=4)
