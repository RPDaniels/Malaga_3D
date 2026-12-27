# Plays the score of guitar.mjs with a real nylon-string guitar recorded string by string: "Meta Nylon Guitar" (CC0 1.0,
# github.com/facebookincubator/meta-open-sound, systems/instruments/meta-nylon-guitar).
# python3 tools/nylon.py <folder with its .ogg files> score.json out.wav [tune]
import sys,re,glob,os,json,wave,subprocess
from concurrent.futures import ThreadPoolExecutor
import numpy as np
SR=48000;src,score,out=sys.argv[1:4];PC=dict(C=0,D=2,E=4,F=5,G=7,A=9,B=11);OPEN=dict(LowE=40,A=45,D=50,G=55,B=59,HighE=64);STR=list(OPEN)
rng=np.random.default_rng(5)
def load(f):
    m=re.search(r'String(\w+?)_Vel0(\d)\w+?_([A-G])(s?)(\d)_',f);x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,'f4')
    n=12*(int(m[5])+1)+PC[m[3]]+(m[4]=='s');f0=440*2**((n-69)/12);a=np.abs(x);on=int((a>a.max()*.12).argmax())
    s=x[on+4000:on+4000+SR];w=np.abs(np.fft.rfft(s*np.hanning(len(s)),1<<19));fr=np.arange(len(w))*SR/(1<<19);c=t=0
    for h in(1,2,3): # how far the string was from pitch: some are a third of a semitone flat
        k=np.where((fr>f0*h*.965)&(fr<f0*h*1.02))[0];p=k[w[k].argmax()];c+=1200*np.log2(fr[p]/f0/h)*w[p];t+=w[p]
    x=x[max(0,on-160):].copy();x[:100]*=np.linspace(0,1,100)[:len(x[:100])];b=x[:int(SR*.35)];rms=np.sqrt((b**2).mean())
    return (m[1],int(m[2]),n),(x,c/t,rms)
with ThreadPoolExecutor(6) as ex: LIB=dict(ex.map(load,sorted(glob.glob(src+'/*.ogg'))))
# one hard pluck among soft ones sounds like a click: attacks far sharper than their layer's are rounded off, and no peak sticks out
sharp=lambda x,r:np.abs(np.diff(x[:3000],n=2)).max()/r
med={l:np.median([sharp(v[0],v[2]) for k,v in LIB.items() if k[1]==l]) for l in(1,2,3)};soft=0
for k,(x,c,r) in LIB.items():
    r=max(r,np.abs(x[:9000]).max()/4.4);lim=1.35*med[k[1]];n0=0
    while sharp(x,r)>lim and n0<40:
        y=np.convolve(x[:3400],[.08,.84,.08],'same');f=np.clip((3300-np.arange(3400))/900,0,1);x=x.copy();x[:3400]=x[:3400]*(1-f)+y*f;n0+=1
    soft+=n0>0;LIB[k]=(x,c,r)
print(soft,'attacks rounded')
print(len(LIB),'samples; tuning corrected by up to',round(max(abs(v[1]) for v in LIB.values())),'cents')
E=json.load(open(score));tune=len(sys.argv)>4
if tune:E=[[.5+i*1.2,40+i,.7,1.1,i%2,0] for i in range(43)]
# which string plays each note: low positions, a free string first
ring=[None]*6;ev=[]
for t,m,v,L,vo,sl in E:
    best=None
    for s,name in enumerate(STR):
        f=m-OPEN[name]
        if f<0 or ('%s'%name,1,m) not in LIB:continue
        q=ring[s];c=f*.22+(f>12)*2
        if vo==1:c+=[6,5,4,1.5,0,0][s]+(.8 if f==0 else 0)
        if q and q['t']+.045>t and q['m']!=m:c+=60
        elif q and q['end']>t+.05 and q['m']!=m:c+=1.6+(3 if q['vo']==1 else 0)
        if sl and q and q['vo']==1 and abs(q['m']-m)<=4:c-=8
        if best is None or c<best[0]:best=(c,s)
    if best is None:raise SystemExit(f'no string for {m}')
    s=best[1];q=ring[s]
    if q and q['end']>t:q['end']=t
    e=dict(t=t,m=m,v=v,end=t+(L*1.5 if vo==0 else L),vo=vo,sl=sl,s=s);ring[s]=e;ev.append(e)
N=int((max(e['end'] for e in ev)+6)*SR);dry=np.zeros((N,2),'f4');last={}
def cubic(x,p):
    i=p.astype('i8');f=(p-i).astype('f4');a,b,c,d=x[i-1],x[i],x[i+1],x[i+2];return b+.5*f*(c-a+f*(2*a-5*b+4*c-d+f*(3*(b-c)+d-a)))
for e in ev:
    name=STR[e['s']];m,v=e['m'],e['v'];lay=1 if e['vo']!=1 and v<.62 or e['vo']==1 and v<.2 else 2
    # the same note again: borrow the neighbouring fret, so that no two plucks are identical
    opt=[d for d in(0,1,-1) if (name,lay,m+d) in LIB];k=(name,m);last[k]=last.get(k,-1)+1;d=0 if tune else opt[last[k]%len(opt)]
    x,cents,rms=LIB[(name,lay,m+d)];n=int((e['end']-e['t']+.09)*SR);tt=np.arange(n)/SR
    st=2**(-d/12-cents/1200)*(1+.0004*rng.normal()*(not tune));r=np.full(n,st)
    if e['vo']==1 and e['end']-e['t']>.7 and not tune:r*=1+.0028*np.sin(2*np.pi*5.1*(tt-.3))*np.clip((tt-.3)/.4,0,1) # a little vibrato on held notes
    off=1400 if e['sl'] else 1;p=off+np.cumsum(r)-st;ok=p<len(x)-3;y=np.zeros(n,'f4');y[ok]=cubic(x,p[ok])
    y*=.085/max(rms,.0012)*(v**1.25)*10**(-(max(0,m-64)*.10)/20)*(1.0 if m>=52 else .82)*(1 if e['vo'] else .8)
    rel=int(.07*SR);a=max(0,n-int(.09*SR));env=np.ones(n,'f4');env[a:a+rel]=.5+.5*np.cos(np.linspace(0,np.pi,len(env[a:a+rel])));env[a+rel:]=0
    if e['sl']:env[:380]*=np.linspace(0,1,380)[:n]
    y*=env;s0=int((e['t']+.05)*SR);pan=(e['s']-2.5)*.07;y=y[:N-s0];dry[s0:s0+len(y),0]+=y*np.cos((pan+1)*np.pi/4);dry[s0:s0+len(y),1]+=y*np.sin((pan+1)*np.pi/4)
# a small stone hall: early reflections and a dense tail that darkens as it fades
def conv(x,h):
    n=1<<int(np.ceil(np.log2(len(x)+len(h))));return np.fft.irfft(np.fft.rfft(x,n)*np.fft.rfft(h,n),n)[:len(x)]
T=int(2.6*SR);tt=np.arange(T)/SR;wet=np.zeros_like(dry);mid=dry.mean(1)
for c in(0,1):
    ir=np.zeros(T);nz=rng.normal(size=T);F=np.fft.rfft(nz);fr=np.fft.rfftfreq(T,1/SR)
    for lo,hi,rt in((90,400,1.9),(400,1500,1.7),(1500,4000,1.2),(4000,9000,.7)):
        w=1/(1+(lo/np.maximum(fr,1))**4)/(1+(fr/hi)**4);ir+=np.fft.irfft(F*w,T)*10**(-3*tt/rt)
    ir*=np.clip((tt-.018)/.03,0,1);ir/=np.sqrt((ir**2).sum())
    for _ in range(9):ir[int(rng.uniform(.009,.05)*SR)]+=rng.uniform(.06,.16)*rng.choice([-1,1])
    wet[:,c]=conv(.75*mid+.25*dry[:,c],ir)
def peq(x,f0,g,q): # one bell of equalisation on the whole mix
    n=1<<int(np.ceil(np.log2(len(x))));f=np.fft.rfftfreq(n,1/SR);h=10**(g/20*np.exp(-.5*(np.log2(np.maximum(f,1)/f0)*q)**2));h*=1/(1+(38/np.maximum(f,1))**6);return np.fft.irfft(np.fft.rfft(x,n)*h,n)[:len(x)]
mix=dry+.30*wet
for c in(0,1):
    y=mix[:,c]
    if not tune:y=peq(peq(y,210,-1.5,1.4),5200,2.0,.9)
    mix[:,c]=y
# gentle levelling, slow, then a soft ceiling
e=np.sqrt(np.convolve((mix**2).mean(1)[::480],np.hanning(300)/np.hanning(300).sum(),'same'));e=np.interp(np.arange(N),np.arange(len(e))*480,e);mix*=(1/np.maximum(e,.25*e.max())**.35)[:,None]
k=np.percentile(np.abs(mix),99.97);mix=np.tanh(mix/k*.85)*.93;mix[-3*SR:]*=np.linspace(1,0,3*SR)[:,None]
w=wave.open(out,'wb');w.setnchannels(2);w.setsampwidth(2);w.setframerate(SR);w.writeframes((mix*32767).astype('<i2').tobytes());w.close()
use={};[use.__setitem__(STR[e['s']],use.get(STR[e['s']],0)+1) for e in ev];print(round(N/SR,1),'s, notes per string',use)
