# Heights of the Avenida de Cánovas del Castillo and la Malagueta after the IGN's survey (tools/mdt05.npz) -> the table T of site/js/avenida.js
# python3 tools/avenue.py prints it: metres x 100 in base 36, two characters a node, 10 m apart, row by row from the north-west
import os,numpy as np
from scipy import ndimage as nd
from pyproj import Transformer
d=np.load(os.path.join(os.path.dirname(os.path.abspath(__file__)),'mdt05.npz'));G=nd.gaussian_filter(nd.median_filter(d['a'].astype(float),9),2.5)
x,z=np.meshgrid(np.arange(220,631,10.),np.arange(-210,191,10.));e,n=Transformer.from_crs(4326,25830,always_xy=True).transform(-4.4160+x/89230,36.7190-z/110990)
v=nd.map_coordinates(G,[(d['y0']-n)/d['c']-.5,(e-d['x0'])/d['c']-.5],order=1,mode='nearest');# west of x = 430 the survey dips into yards between the blocks: the side streets go down evenly instead
v=np.where((x<=430)&(z>-60),np.maximum(v,np.interp(z,[-60,-40,0,60,100],[5.9,5.6,4.8,4.2,4.])),v);D='0123456789abcdefghijklmnopqrstuvwxyz'
print(''.join(D[k//36]+D[k%36] for k in np.clip(np.round(v*100),0,1295).astype(int).ravel()))
