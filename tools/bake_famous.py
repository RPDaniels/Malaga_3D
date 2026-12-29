# Five people of Málaga as affectionate look-alikes: same CC0 bodies, with cuts and paint done in space. No photographs are used.
# usage: python3 bake_famous.py <assets dir> <out dir> [ids], then IDS='["picasso",...]' OUT=famous.json simplify_people.mjs
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from bake_people import make
N = np.random.default_rng(7)
def mix(a, col, k): return a * (1 - k[..., None]) + np.array(col, np.float32) * k[..., None]
def sm(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def lum(a): return a @ np.array([.3, .59, .11], np.float32)
def dye(a, m, col, k=1.): l = lum(a); l = l / max(np.median(l[m]), 1); a[m] = (np.clip(1 + (l - 1) * k, .3, 1.7)[..., None] * np.array(col, np.float32))[m]; return a
def noise(p, f): return (np.sin(p[..., 0] * f + 1.3) * np.sin(p[..., 1] * f * 1.1 + .4) * np.sin(p[..., 2] * f * .9 + 2.) + .5 * np.sin(p[..., 0] * f * 2.3) * np.sin(p[..., 1] * f * 2.1 + 1.) * np.sin(p[..., 2] * f * 2.6))
def strands(s): return N.random((s, s))
# p: centimetres from between the eyes; x to the left of the face, y up, z forward
def stubble(a, p, m, col, k): g = .75 + .25 * strands(len(a)); return mix(a, col, np.clip(m * k * g, 0, 1))
def jaw(p): # beard: a line from the sideburn to the corner of the mouth, a moustache, clear lips
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; top = np.interp(x, [0, 2.6, 3.4, 4.6, 6.2, 7.4], [-4.75, -4.75, -5.6, -5.2, -3.4, 1.]); side = sm(-7.4, -6.2, z)
    return sm(.35, -.35, y - top) * sm(-13.6, -11.6, y) * side * (1 - np.exp(-((x / 2.45) ** 4 + ((y + 6.3) / .72) ** 4))) * (1 - .55 * np.exp(-(((x - 0) / 9) ** 2 + ((y + 11.8) / 1.) ** 2)))
def ring(p, hi=2.4): # the hair left round a bald head
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; return sm(hi + 1.4, hi - .6, y) * sm(-9.5, -7., y) * sm(-6.8, -8.6, z)
def scalp(a, p, lo=2.5): # shaved stubble of the skin sheet back to plain skin
    f = (np.abs(p[..., 0]) < 4) & (np.abs(p[..., 1] - 3.6) < 1.) & (p[..., 2] > -3); c = np.median(a[f], 0); k = sm(lo, lo + 2.2, p[..., 1] - .25 * np.minimum(p[..., 2] + 2, 0)) * (p[..., 0] < 900); return mix(a, c, k * .93) * (1 + (.035 * noise(p, .9) * k)[..., None])
def soft(col, k): # calmer hair: less contrast than the sheet
    def f(a, p, uv): l = lum(a); m = l[l > 0].mean(); return np.array(col, np.float32) * np.clip(1 + (l / m - 1) * k, .45, 1.35)[..., None]
    return f
def feet(shoe, leg):
    def f(a, p, uv): y = p[..., 1]; q = y < 900; lo = y[q].min(); l = np.clip(lum(a) / max(lum(a)[q].mean(), 1), .75, 1.25)[..., None]; return np.where((y > lo + 8.2)[..., None], np.array(leg, np.float32), np.array(shoe, np.float32) * l)
    return f
def horseshoe(hi, back=-99): return dict(hair=lambda q, uv: ((q[:, 1] < hi - .10 * (q[:, 2] + 10)) | (q[:, 2] < back)) & (q[:, 2] < -5.2))
def breton(a, p, uv):
    top = uv[1] < .42; y = p[..., 1]; f = (y / 3.1) % 1; s = sm(.44, .50, f) * sm(1., .94, f); l = np.clip(lum(a) / 80, .8, 1.15)[..., None]
    b = np.array([238, 234, 222.]) * (1 - s[..., None]) + np.array([24, 32, 62.]) * s[..., None]; a = np.where(top[..., None], b * (.9 + .1 * l), a); return dye(a, ~top, (176, 160, 132), .55)
def flowers(a, p, uv):
    red = (a[..., 0] - a[..., 2] > 12); jeans = (uv[1] < .6) & (uv[0] > .08) & (uv[0] < .81) & ((a[..., 2] - a[..., 0]) > 4) | (uv[1] < .56) & (uv[0] > .11) & (uv[0] < .43) | (uv[1] < .56) & (uv[0] > .455) & (uv[0] < .79); a = dye(a, jeans, (30, 30, 34), .5); sh = ~jeans; b = np.zeros_like(a) + np.array([20, 19, 24.])
    C = N.uniform([-34, -78, -34], [34, -8, 14], (900, 3)); K = N.integers(0, 4, 900); COL = np.array([[196, 32, 40], [232, 222, 205], [214, 84, 44], [170, 24, 52.]]); G = np.array([44, 92, 62.]); idx = np.argwhere(sh & (p[..., 0] < 900)); P = p[idx[:, 0], idx[:, 1]]; d = np.full(len(P), 99.); w = np.zeros(len(P), int); an = np.zeros(len(P))
    for i, c in enumerate(C): v = P - c; r = np.sqrt((v ** 2).sum(1)); t = np.arctan2(v[:, 1], v[:, 0] + v[:, 2] * .7); e = r / (2.5 + (i % 5) * .25) / (.72 + .28 * np.abs(np.cos(t * 2.5 + i))); q = e < d; d[q] = e[q]; w[q] = i; an[q] = r[q]
    o = np.tile(np.array([20, 19, 24.]), (len(P), 1)); lf = (d > 1.0) & (d < 1.32) & (np.sin(w * 7. + P[:, 1] * 1.4) > .1); o[lf] = G; f = d < 1; o[f] = COL[K[w[f]]] * (.72 + .28 * d[f])[:, None]; o[an < .55] = [236, 190, 70]; b[idx[:, 0], idx[:, 1]] = o; a[sh] = b[sh]; return a
def suit(col, shirt=(240, 240, 238), sx=.74, sy=.24):
    def f(a, p, uv):
        s = (uv[0] > sx) & (uv[1] < sy); s2 = lum(a) > 150; a = dye(a, ~s, col, .8); a[s] = shirt; return a
    return f
def f_picasso(a, p, uv): return stubble(scalp(a, p) * [1.03, .97, .91], p, ring(p, 1.4), (206, 200, 192), .6)
def f_banderas(a, p, uv): a = a * [1.0, .93, .86]; m = np.clip(jaw(p) * (.78 + .22 * strands(len(a))), 0, 1) * .84; x, y = np.abs(p[..., 0]), p[..., 1]; w = np.clip(np.exp(-(x / 3.2) ** 2) * sm(-7.2, -9, y) + .25, 0, 1)[..., None]; g = np.array([74, 66, 61.]) * (1 - w) + np.array([176, 170, 163.]) * w; return a * (1 - m[..., None]) + g * (.8 + .4 * strands(len(a)))[..., None] * m[..., None]
def quiff(x, y, z): # Chiquito's hair as a signed distance (cm, > 0 inside): bald front, sides over the ears, long nape and wide sideburns
    x = np.abs(x); low = 2.4 - 16.8 * sm(-10.4, -11.8, z); front = -5.0 - 1.45 * np.maximum(y - 4.6, 0) + .5 * np.sin(y * 1.1); a = np.minimum(front - z, y - low)
    w = sm(2, -5, y); burn = np.minimum(np.minimum(z + 7.5, -4.5 + 1.9 * w - z), np.minimum(y + 7.4 - .5 * (z + 6), 5.4 - y)); burn = np.where(x > 4.4, burn, -9)
    ear = np.where(x > 6.6, (np.sqrt(((y + 1.4) / 4.1) ** 2 + ((z + 9.2) / 1.9) ** 2) - 1) * 2.4, 9); return np.minimum(np.maximum(a, burn), ear), burn > a
def chiquito_hair(q):
    x, y, z = q.T; f, burn = quiff(x, y, z); T = np.where(burn, .6 + .55 * sm(1, -5, y), .62 + .55 * sm(-11, -15, z) + .75 * sm(-4, -11, y) * sm(-11, -13, z)); wav = 1 + .13 * np.sin(np.arctan2(x, -(z + 9)) * 26 + y * .8); th = np.where(f > 0, T * sm(-.15, 1.5, f) * wav, np.maximum(f * .35, -.2))
    an = np.arctan2(x, -(z + 9)) / 6.2832 + .5; return th, np.stack([np.clip(.04 + .92 * an + .012 * y / 10, 0, 1), np.clip((y + 16) / 29, .01, .99)], 1)
def hair_sheet(col): # opaque strands, combed downwards and back
    def f(s):
        r = np.random.default_rng(3); n = r.random((8, s)); g = np.zeros((s, s)); yy = np.linspace(0, 1, s)[:, None]; xx = np.arange(s)
        for i, k in enumerate((3, 7, 17, 41)): c = r.random(s // k + 3); g += np.interp((xx + 26 * np.sin(yy * 5 + i) + s) / k % (s // k), np.arange(len(c)), c) * (.36, .3, .2, .14)[i]
        g = (g - g.min()) / (g.max() - g.min()); a = np.array(col, float) * (.45 + 1.15 * g[..., None] ** 1.4); from PIL import Image; return Image.fromarray(np.dstack([np.clip(a, 0, 255), np.full((s, s), 255.)]).astype(np.uint8), 'RGBA')
    return f
def f_chiquito(a, p, uv):
    a = scalp(a, p, 3.2) * [1.05, .95, .90]; x, y, z = p[..., 0], p[..., 1], p[..., 2]; ok = x < 900; k = np.where(ok, quiff(np.where(ok, x, 0), np.where(ok, y, 0), np.where(ok, z, 0))[0], -9); a = stubble(a, p, sm(-.5, .4, k), (44, 35, 30), .95)
    comb = sm(4, 7, y) * sm(-4.5, -8, z) * sm(.1, .9, np.sin(x * 21 + np.sin(z * .8) * .9 + 2 * np.sin(x * 3.1))) * ok; a = mix(a, (62, 50, 42), comb * (.22 + .3 * sm(-7, -11, z))); rosy = np.exp(-(((np.abs(x) - 4.4) / 1.9) ** 2 + ((y + 3.8) / 1.7) ** 2)) * ok; return mix(a, (206, 112, 92), rosy * .28)
def f_zambrano(a, p, uv): neck = sm(-11.4, -12., p[..., 1] + .12 * (p[..., 2] + 6)) * (p[..., 1] > -34) * (np.abs(p[..., 0]) < 16); a = mix(a * [1.02, 1., .97], (236, 232, 222), neck); return mix(a, (196, 160, 138), (p[..., 1] < -75) * .75)
two = lambda n, w: {n.replace('@', s): w for s in 'lr'}
# Marisol, young adult of the late sixties (Rafa: natural figure, neither tall nor thin): long fringed hair, white lace minidress, black sash
def m_hair(q, X): # the fringed bob let down: long straight hair that falls behind the shoulders
    x, y, z = q.T.copy(); k = 3.1; t = np.maximum(-4 - y, 0); y2 = np.where(y < -4, -4 - t * k, y)
    body = np.vstack([X['skin'], X['outfit']]); body = body[(np.abs(body[:, 0]) < 14) & (body[:, 1] > -60)]
    f = sm(-9, -20, y2); back = np.array([(lambda b: b.min() if len(b) else 0)(body[(np.abs(body[:, 1] - v) < 1.5) & (np.abs(body[:, 0] - u) < 1.5)][:, 2]) if w > 0 else 99 for u, v, w in zip(x, y2, f)])
    zt = np.where(f > 0, np.minimum(z, back - .9), z); z2 = z * (1 - f) + zt * f; x2 = x * (1 - .12 * f)
    y2 = y2 + sm(3, 8, y) * (1.3 * np.exp(-((z + 11.5) / 4) ** 2 - (x / 7) ** 2) - 1.6 * sm(-14, -18.5, z)); return np.stack([x2, y2, z2], 1)
MSKIN = np.array([232,190,166.])

def m_lace(a, p): # white cotton lace: small flowers in soft relief; round the arms it follows the arm
    x,y,z=p[...,0],p[...,1],p[...,2]; arm=np.abs(x)>15.5; u=np.where(arm,np.arctan2(np.abs(x)-19.5,z+7)*4.5,np.arctan2(x,z+9)*13); S=1.5; r=(np.floor(y/S)%2)*.5; cx=((u/S+r)%1-.5)*S; cy=(y/S%1-.5)*S; d=np.hypot(cx,cy); an=np.arctan2(cy,cx)
    pet=sm(.10,-.10,d-(.50+.13*np.cos(an*5)))*sm(.08,.2,d); return np.array([250,248,242.])*(.925+.075*pet)[...,None]
def f_marisol(a, p, uv):
    x,y,z=np.abs(p[...,0]),p[...,1],p[...,2]; ok=p[...,0]<900; a=a*[1.03,1.,.96]; fr=(z>-5)*ok
    g=lambda cx,cy,rx,ry: np.exp(-(((x-cx)/rx)**2+((y-cy)/ry)**2))*fr
    a=mix(a,(238,196,172),g(0,-3,8,8)*.35); a=mix(a,(226,126,112),g(4.5,-3.7,1.8,1.3)*.30); a=mix(a,(205,84,90),np.exp(-((x/2.05)**4+((y+6.15)/.78)**4))*(z>-3)*ok*.55)
    e=np.hypot((x-3.25)/1.75,(y+.05)/.86); liner=np.exp(-((e-1)/.13)**2)*sm(-.25,.35,y)*fr*(x<5.3); a=mix(a,(58,42,38),liner*.85); shade=np.exp(-((e-1.5)/.35)**2)*sm(.2,.8,y)*fr; a=mix(a,(158,132,126),shade*.28)
    by=1.85-.10*(x-3.2)**2*(x>3.2)-.16*(x-3.2)*(x<3.2)*-1; bw=np.clip(.30-.05*(x-1.6),.1,.3); br=np.exp(-((y-by)/bw)**2)*sm(1.35,1.9,x)*sm(5.6,4.4,x)*fr; a=mix(a,(118,82,56),br*(.62+.2*strands(len(a)))); dress=sm(-14.2,-14.7,y+.10*(z+8))*sm(-65.5,-65,y)*ok; L=m_lace(a,p); L[(y<-48.8)&(y>-53.4)&(x<12.5)]=[26,25,30]; a=a*(1-dress[...,None])+L*dress[...,None]
    return mix(a,MSKIN,((y<-68)&(x<17)&ok)*(.6+.4*sm(-106,-126,y)))
def m_dress(a, p, uv):
    b=m_lace(a,p); y=p[...,1]; w=(y<-48.8)&(y>-53.4); b[w]=np.array([26,25,30.]); return b
def m_skirt(q, X): x,y,z=q.T; k=.17*sm(-54,-62,y)*sm(-86,-66,y); return np.stack([x*(1-k),y,(z+9)*(1-k*.4)-9],1)
def m_shoe(a,p,uv): y=p[...,1]; q=y<900; lo=y[q].min(); return np.where((y>lo+7.6)[...,None],MSKIN,np.array([244,242,236.])*np.clip(lum(a)/max(lum(a)[q].mean(),1),.93,1.05)[...,None]).astype(np.float32)
MARISOL = {'expression/units/caucasian/mouth-corner-puller': .5, 'eyebrows/eyebrows-trans-up': .3, 'nose/nose-point-up': .4, 'nose/nose-volume-decr': .4, 'nose/nose-scale-vert-decr': .3, 'nose/nose-scale-horiz-decr': .45, 'nose/nose-scale-depth-decr': .4, 'nose/nose-width3-decr': .3, 'head/head-oval': .5, 'head/head-round': .3, 'head/head-age-decr': .4, 'chin/chin-width-decr': .4, 'chin/chin-height-decr': .3, 'mouth/mouth-trans-up': .2, 'mouth/mouth-upperlip-volume-incr': .6, 'mouth/mouth-upperlip-height-incr': .5, **two('eyes/@-eye-height2-incr', .6), **two('eyes/@-eye-scale-incr', .8), **two('cheek/@-cheek-bones-incr', .5),
 'armslegs/upperlegs-height-incr': .25, 'armslegs/lowerlegs-height-incr': .25, 'neck/neck-scale-vert-incr': .1, 'neck/neck-scale-horiz-decr': .3, 'torso/torso-scale-horiz-decr': .5, 'torso/torso-scale-vert-decr': .2, 'hip/hip-scale-horiz-decr': .25, 'stomach/stomach-tone-incr': .5, 'breast/breast-volume-vert-down': .2, 'breast/female-young-averagemuscle-averageweight-mincup-averagefirmness': .4, **two('armslegs/@-upperarm-shoulder-muscle-decr', .6), **two('armslegs/@-upperarm-fat-decr', .4), **two('armslegs/@-lowerleg-fat-decr', .3), **two('armslegs/@-hand-scale-decr', .3), **two('armslegs/@-foot-scale-decr', .3)}
FAMOUS = [
 dict(id='picasso', sex='male', age=.9, mus=.1, wei=.3, skin='old_caucasian_male', outfit='male_casualsuit04', raw=1, shoes='shoes03', hair='short03', hairColor=[226, 223, 216], eye='blackbrown', brow='eyebrow003', height=1.64, extra={'expression/units/caucasian/mouth-corner-puller': 0.35, 'eyebrows/eyebrows-trans-up': 0.3, 'head/head-round': .7, 'nose/nose-scale-horiz-incr': .5, 'nose/nose-volume-incr': .3, **two('eyes/@-eye-scale-incr', .6), 'mouth/mouth-scale-horiz-incr': .3}, cut=horseshoe(2.2), paint=dict(skin=f_picasso, outfit=breton)),
 dict(id='banderas', sex='male', age=.45, mus=.25, wei=-.1, skin='middleage_caucasian_male', outfit='toigo_suit_with_jacket_and_bowtie', raw=1, shoes='shoes03', hair='short01', hairColor=[72, 65, 60], eye='darkbrown', brow='eyebrow001', height=1.74, extra={'expression/units/caucasian/mouth-corner-puller': 0.5, 'eyebrows/eyebrows-trans-up': 0.1, 'head/head-square': .35, 'chin/chin-width-incr': .3, 'chin/chin-cleft-incr': .5, **two('cheek/@-cheek-bones-incr', .5), 'eyebrows/eyebrows-angle-down': .3}, cut=dict(outfit=lambda q, uv: ~((uv[:, 0] > .78) & (uv[:, 0] < .97) & (1 - uv[:, 1] > .22) & (1 - uv[:, 1] < .46))), paint=dict(skin=f_banderas, outfit=suit((30, 41, 70)))),
 dict(id='zambrano', sex='female', age=.85, mus=-.3, wei=-.1, skin='old_caucasian_female', outfit='toigo_female_suit', raw=1, shoes='shoes03', hair='toigo_curled_under_bob', hairColor=[224, 221, 214], eye='darkbrown', brow='eyebrow001', height=1.60, extra={'expression/units/caucasian/mouth-corner-puller': 0.3, 'eyebrows/eyebrows-trans-up': 0.3, 'nose/nose-scale-vert-incr': .5, 'head/head-oval': .4, 'head/head-rectangular': .2}, cut=dict(hair=lambda q, uv: q[:, 1] > -5.2 + .25 * np.minimum(q[:, 2] + 9, 0), outfit=lambda q, uv: ~((uv[:, 0] > .71) & (1 - uv[:, 1] > .28) & (1 - uv[:, 1] < .92))), paint=dict(hair=soft((206, 203, 197), .4), shoes=feet((40, 33, 30), (196, 160, 138)), skin=f_zambrano, outfit=suit((112, 92, 72), (236, 232, 222), .63, .31))),
 dict(id='chiquito', sex='male', age=.5, mus=-.1, wei=.6, skin='middleage_caucasian_male', outfit='male_casualsuit03', raw=1, shoes='shoes03', shell=chiquito_hair, sheet=hair_sheet((52, 40, 33)), hairColor=[70, 56, 47], eye='darkbrown', brow='eyebrow001', height=1.68, extra={'expression/units/caucasian/mouth-corner-puller': .7, 'eyebrows/eyebrows-trans-up': .5, 'head/head-fat-incr': .7, 'head/head-round': .35, 'nose/nose-volume-incr': .35, 'nose/nose-scale-horiz-incr': .25, 'chin/chin-width-incr': .4, 'forehead/forehead-scale-vert-incr': .4, 'mouth/mouth-scale-horiz-incr': .3, **two('cheek/@-cheek-volume-incr', .5), **two('eyes/@-eye-scale-decr', .3)}, paint=dict(skin=f_chiquito, outfit=flowers)),
 dict(id='marisol', sex='female', age=.05, mus=-.2, wei=-.4, skin='young_caucasian_female2', outfit='toigo_bodice_dress_with_lace_ruffle_skirt', raw=1, shoes='shoes04', hair='toigo_blunt_bob_with_bangs', hairColor=[176, 126, 80], eye='blue', height=1.66, leg=-.045, arm=.175, extra=MARISOL, warp=dict(hair=m_hair, outfit=m_skirt), cut=dict(brow=lambda q, uv: np.arange(len(q)) < 1), paint=dict(hair=soft((172, 130, 84), .6), shoes=m_shoe, skin=f_marisol, outfit=m_dress))]
if __name__ == '__main__':
    for c in FAMOUS:
        if len(sys.argv) < 4 or c['id'] in sys.argv[3].split(','): make({'S': 2048, 'q': 80, 'famous': 1, **c}, 2048)
