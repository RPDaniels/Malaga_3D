import json,sys,subprocess
root=__import__('os').path.dirname(__import__('os').path.dirname(__import__('os').path.abspath(__file__)))+'/';src=open(root+'tools/fin_scene.js').read()
def one(n,**k):
    s=src
    for a,b in k.items(): s=s.replace(a,b) if a!='AIM' else s.replace('AIM',b)
    return {"n":n,"js":s}
B=dict(PX='466',PZ='303',RR='2.2',HOUR='9.6',GY='.30',EYE='1.5,1.55,4.7',AIM='.55,1.72,0',FOV='42')
V={'a':B,'b':dict(B,EYE='2.0,1.55,5.2',AIM='1.45,1.95,0',FOV='50')} # wide, and upright for phones
if __name__=='__main__':
    v=sys.argv[1];w,h=sys.argv[2:4];d=V[v];d.update(dict(a.split('=') for a in sys.argv[4:]))
    print(subprocess.run(['node','tools/shot.cjs','/tmp/fin_',json.dumps([one(v,**d)]),w,h],cwd=root,capture_output=True,text=True,timeout=170).stdout[:1500])
