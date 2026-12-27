import math,urllib.request,io,numpy as np
from PIL import Image
W,S,E,N=-4.4350,36.7070,-4.3960,36.7310;Z=15
def xy(lo,la):
    n=2**Z;return (lo+180)/360*n,(1-math.asinh(math.tan(math.radians(la)))/math.pi)/2*n
x0,y0=xy(W,N);x1,y1=xy(E,S);X0,Y0,X1,Y1=map(int,(x0,y0,x1,y1))
a=np.zeros(((Y1-Y0+1)*256,(X1-X0+1)*256))
for y in range(Y0,Y1+1):
  for x in range(X0,X1+1):
    im=np.asarray(Image.open(io.BytesIO(urllib.request.urlopen(f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png').read())).convert('RGB')).astype(float)
    a[(y-Y0)*256:(y-Y0+1)*256,(x-X0)*256:(x-X0+1)*256]=im[...,0]*256+im[...,1]+im[...,2]/256-32768
np.savez('data/dem.npz',a=a,X0=X0,Y0=Y0,Z=Z);print(a.shape,a.min(),a.max())
def h(lo,la):
    x,y=xy(lo,la);return a[int((y-Y0)*256),int((x-X0)*256)]
for n,lo,la in [('gibralfaro',-4.4108,36.7236),('alcazaba',-4.4157,36.7212),('catedral',-4.4196,36.7202),('muelle1',-4.4135,36.7180),('mar',-4.405,36.712)]:print(n,h(lo,la))
