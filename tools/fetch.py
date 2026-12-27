# Downloads Overture Maps features for central Malaga into data/*.parquet
import sys, concurrent.futures as cf, pyarrow.fs as fs, pyarrow.dataset as ds, pyarrow.compute as pc, pyarrow.parquet as pq, pyarrow as pa
REL='2026-12-16.0'
W,S,E,N=-4.4350,36.7070,-4.3960,36.7310
f=fs.S3FileSystem(anonymous=True,region='us-west-2')
T={'building':('buildings','building'),'part':('buildings','building_part'),'segment':('transportation','segment'),
'water':('base','water'),'land':('base','land'),'land_use':('base','land_use'),'infra':('base','infrastructure'),'place':('places','place')}
b=pc.field
flt=(b('bbox','xmin')<E)&(b('bbox','xmax')>W)&(b('bbox','ymin')<N)&(b('bbox','ymax')>S)
for k in sys.argv[1:] or T:
    th,ty=T[k]
    d=ds.dataset(f'overturemaps-us-west-2/release/{REL}/theme={th}/type={ty}/',filesystem=f,format='parquet')
    t=d.to_table(filter=flt); pq.write_table(t,f'data/{k}.parquet'); print(k,t.num_rows,t.column_names,flush=True)
