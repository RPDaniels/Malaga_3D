# Plazas, parques, jardines y calles peatonales con nombre que no están entre las calles de city.json -> site/js/sitios.js (para el buscador del mapa).
# Uso, desde la carpeta que tiene data/*.parquet (fetch.py land_use infra land segment): python bake_sitios.py salida.js site/data/city.json
import base64,gzip,json,re,sys,pyarrow.parquet as pq,shapely
LON,LAT,MX,MY=-4.4160,36.7190,89230,110990
OK=re.compile(r'(Plaza|Plazuela|Plazoleta|Glorieta|Jardín|Jardines|Parque|Playa|Mirador|Cementerio) ')
VIA=re.compile(r'(Calle|Callejón|Pasaje|Paseo|Avenida|Camino|Plaza|Travesía|Subida|Cuesta|Pasillo) ')
CL={'land_use':{'plaza','pedestrian','park','garden','cemetery'},'infra':{'viewpoint'},'land':{'beach'}} # sin paradas de autobús ni colegios
NO={'Plaza de Toros de La Malagueta','Jardines de Gibralfaro'} # la plaza de toros ya es un lugar del mapa; lo otro es una urbanización
b=gzip.decompress(base64.b64decode(json.load(open(sys.argv[2]))['gzip']));i=b.index(b'"names":');have=set(json.JSONDecoder().raw_decode(b[i+8:].decode('utf8','replace').lstrip())[0])
o={}
for k in('land_use','infra','land','segment'):
    for r in pq.read_table(f'data/{k}.parquet',columns=['names','class','subtype','geometry']).to_pylist():
        n=(r['names'] or {}).get('primary')
        if not n or n in o or n in have or n in NO or(r['subtype']!='road' or not VIA.match(n) if k=='segment' else r['class'] not in CL[k] or not OK.match(n)):continue
        g=shapely.from_wkb(r['geometry']);c=g.interpolate(.5,normalized=True) if g.geom_type=='LineString' else g.representative_point()
        x,z=round((c.x-LON)*MX),round(-(c.y-LAT)*MY)
        if -1625<x<1675 and -1275<z<1275:o[n]=(x,z)
open(sys.argv[1],'w').write('// Generado por tools/bake_sitios.py: nombre, x, z\nexport const SITIOS = [\n'+''.join(f"  {json.dumps([n,*p],ensure_ascii=False)},\n" for n,p in sorted(o.items()))+'];\n');print(len(o))
