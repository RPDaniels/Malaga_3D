# CC0 MakeHuman data -> dressed, posed and weighted people in out/people/ (then simplify_people.mjs)
# usage: python3 -I bake_people.py <assets dir of the ara3d-data npm package> <out dir> [ids]
import json, gzip, struct, sys, os
import numpy as np
from PIL import Image, ImageFilter
A, OUT = sys.argv[1] + '/', sys.argv[2] + '/'
os.makedirs(OUT, exist_ok=True)
TY = {'Uint32Array': '<u4', 'Uint16Array': '<u2', 'Uint8Array': 'u1', 'Float32Array': '<f4'}
def pack(f):
    b = gzip.decompress(open(A + f, 'rb').read()); n = struct.unpack('<I', b[4:8])[0]; j = json.loads(b[8:8 + n]); o = (8 + n + 3) // 4 * 4
    return j['meta'], {x['name']: np.frombuffer(b, TY[x['type']], x['length'], o + x['offset']) for x in j['arrays']}
BM, B = pack('base.pack'); TM, TA = pack('targets.pack'); TT = TM['targets']; CAT = json.load(open(A + 'catalog.json'))
P0 = B['positions'].reshape(-1, 3).astype(float); NV = len(P0)
def target(n):
    o, c, s = TT[n][:3]; d = np.zeros((NV, 3))
    if c:
        ix = np.cumsum(TA['idx'][o:o + c], dtype=np.uint16).astype(int)
        for k, a in enumerate('xyz'):
            v = TA[a + 'lo'][o:o + c].astype(np.uint16) | (TA[a + 'hi'][o:o + c].astype(np.uint16) << 8); d[ix, k] = np.cumsum(v, dtype=np.uint16).astype(np.int16) * s
    return d
def shape(sex, age, mus, wei, extra, race='caucasian'):  # age 0 young .. 1 old; mus, wei -1..1
    p = P0.copy()
    for an, aw in (('child', 1),) if age < 0 else (('young', 1 - age), ('old', age)):
        if not aw: continue
        p += aw * target(f'macrodetails/{race}-{sex}-{an}')
        for mn, mw in (('minmuscle', max(0, -mus)), ('averagemuscle', 1 - abs(mus)), ('maxmuscle', max(0, mus))):
            for wn, ww in (('minweight', max(0, -wei)), ('averageweight', 1 - abs(wei)), ('maxweight', max(0, wei))):
                n = f'macrodetails/universal-{sex}-{an}-{mn}-{wn}'
                if aw * mw * ww and n in TT: p += aw * mw * ww * target(n)
    for n, w in extra.items(): p += w * target(n)
    return p
# ---- skeleton: 163 bones for posing, 21 kept for the game
BN = [b['name'] for b in BM['bones']]; PAR = {b['name']: b['parent'] for b in BM['bones']}
KEEP = ['root', 'spine', 'chest', 'neck', 'head'] + [f'{n}.{s}' for s in 'LR' for n in ('clav', 'uarm', 'farm', 'hand', 'thigh', 'shin', 'foot', 'toe')]
HEAD = {'root': 'root', 'spine': 'spine04', 'chest': 'spine02', 'neck': 'neck01', 'head': 'head'}
for s in 'LR':
    for k, v in dict(clav='clavicle', uarm='upperarm01', farm='lowerarm01', hand='wrist', thigh='upperleg01', shin='lowerleg01', foot='foot', toe='toe2-1').items(): HEAD[f'{k}.{s}'] = f'{v}.{s}'
def keep(b):
    while b:
        r, s = (b[:-2], b[-2:]) if b[-2:] in ('.L', '.R') else (b, '')
        if r == 'root' or r == 'pelvis' or r == 'spine05': return 'root'
        if r in ('spine04', 'spine03'): return 'spine'
        if r in ('spine02', 'spine01', 'breast'): return 'chest'
        if r in ('neck01', 'neck02'): return 'neck'
        if r in ('neck03', 'head'): return 'head'
        for p, k in (('clavicle', 'clav'), ('shoulder01', 'clav'), ('upperarm', 'uarm'), ('lowerarm', 'farm'), ('wrist', 'hand'), ('upperleg', 'thigh'), ('lowerleg', 'shin'), ('foot', 'foot'), ('toe', 'toe')):
            if r.startswith(p): return k + s
        b = PAR[b]
KI = np.array([KEEP.index(keep(b)) for b in BN]); W = np.zeros((NV, len(BN)), np.float32)
W[np.repeat(np.arange(NV), np.diff(B['wOff'].astype(int))), B['wBone']] = B['wVal']; W /= np.maximum(W.sum(1, keepdims=True), 1e-6)
def rot(ax, a):
    ax = np.asarray(ax, float); ax = ax / np.linalg.norm(ax); K = np.array([[0, -ax[2], ax[1]], [ax[2], 0, -ax[0]], [-ax[1], ax[0], 0]]); return np.eye(3) + np.sin(a) * K + (1 - np.cos(a)) * K @ K
def between(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); c = np.cross(a, b); s = np.linalg.norm(c); return rot(c, np.arctan2(s, a @ b)) if s > 1e-6 else np.eye(3)
def relax(p, arm, leg=.0):  # arms down by the sides and fingers half closed, on the full skeleton
    J = {b['name']: (p[BM['joints'][b['head']]].mean(0), p[BM['joints'][b['tail']]].mean(0)) for b in BM['bones']}; Mx = {}; order = []
    def add(n):
        if n in order: return
        if PAR[n]: add(PAR[n])
        order.append(n)
    for n in BN: add(n)
    for n in order:
        h = J[n][0]; pr = PAR[n]; R = np.eye(3); s = 1 if n.endswith('.L') else -1; PR, Pt = Mx[pr] if pr else (np.eye(3), np.zeros(3)); r = n[:-2]
        def aim(tail, d): return PR.T @ between(PR @ (J[tail][0] - h), np.array(d, float)) @ PR
        if r == 'upperarm01': R = aim('lowerarm01' + n[-2:], [s * arm, -1, -.02])
        elif r == 'lowerarm01': R = aim('wrist' + n[-2:], [s * (arm * .25), -1, .16])
        elif r == 'upperleg01': R = aim('lowerleg01' + n[-2:], [s * leg, -1, .02])
        elif r == 'lowerleg01': R = aim('foot' + n[-2:], [s * leg * .6, -1, -.045])
        elif r == 'foot': R = PR.T @ rot([0, 1, 0], s * (.09 - np.arctan2(s * (J['toe2-1' + n[-2:]][0] - h)[0], (J['toe2-1' + n[-2:]][0] - h)[2])))
        elif r.startswith('finger') and r[6] != '1':
            f = r[6]; ax = np.cross(J[n][1] - h, J['finger5-1' + n[-2:]][0] - J['finger2-1' + n[-2:]][0]); side = J['finger2-1' + n[-2:]][0] - J['finger5-1' + n[-2:]][0]; R = rot(side, -s * {'1': .30, '2': .42, '3': .3}[r[-1]] * (1 + .1 * int(f)))
        elif r == 'finger1-2': side = J['finger2-1' + n[-2:]][0] - J['finger5-1' + n[-2:]][0]; R = rot(side, -s * .2)
        M = PR @ R; Mx[n] = (M, PR @ h + Pt - M @ h)
    R = np.stack([Mx[n][0] for n in BN]); t = np.stack([Mx[n][1] for n in BN])
    return R, t, {k: Mx[v][0] @ J[v][0] + Mx[v][1] for k, v in HEAD.items()}
def fit(f, p):
    m, a = pack(f); r = a['refs'].reshape(-1, 3).astype(int); w = a['weights'].reshape(-1, 3); sc = [abs(p[s[0], k] - p[s[1], k]) / s[2] if s else 1. for k, s in enumerate(m['scale'])]
    return m, a, (p[r] * w[..., None]).sum(1) + a['offsets'].reshape(-1, 3) * sc, r, w
def tris(sizes, fv, fu, mask=None):
    v, u, o = [], [], 0
    for i, n in enumerate(map(int, sizes)):
        if mask is None or mask[i]:
            for k in range(1, n - 1): v.append((fv[o], fv[o + k], fv[o + k + 1])); u.append((fu[o], fu[o + k], fu[o + k + 1]))
        o += n
    return np.array(v), np.array(u)
def tex(n, s, tint=None, mode='RGB'):
    im = Image.open(A + 'textures/' + n).convert(mode).resize((s, s), Image.LANCZOS)
    if mode == 'RGBA':  # grow hair colour under the transparent parts so mipmaps do not get pale edges
        a = np.asarray(im).astype(np.float32); al = a[..., 3:] / 255; mean = (a[..., :3] * al).sum((0, 1)) / max(al.sum(), 1); a[..., :3] = a[..., :3] * np.minimum(1, al * 3) + mean * (1 - np.minimum(1, al * 3))
        if tint: g = a[..., :3].mean(-1, keepdims=True) / max(mean.mean(), 1); a[..., :3] = np.clip(g * np.array(tint), 0, 255)
        im = Image.fromarray(a.astype(np.uint8), 'RGBA')
    elif tint: im = Image.fromarray(np.clip(np.asarray(im) * np.array(tint), 0, 255).astype(np.uint8))
    return im
BLUE = dict(male_casualsuit02=lambda x, y: (y < .4) | (x > .785) | ((x > .73) & (y > .58)), male_casualsuit04=lambda x, y: y < .4, male_casualsuit06=lambda x, y: (y < .425) | (x > .77), female_casualsuit01=lambda x, y: (y < .42) | (x > .77) | ((x > .715) & (y > .63)), female_casualsuit02=lambda x, y: (y < .4) | ((x > .755) & (y > .5)) | ((x > .72) & (y > .64)), female_sportsuit01=lambda x, y: (y < .42) | (x > .77) | ((x > .715) & (y > .62)))
def cloth(name, m, s, solid):  # plain tops: prints removed, cloth kept as light grey and marked in alpha so the game can dye it
    im = Image.open(A + 'textures/' + (m['solid'] if solid else m['diffuse'])).convert('RGB').resize((s, s), Image.LANCZOS); a = np.asarray(im).astype(np.float32); al = np.full((s, s), 255, np.uint8)
    y, x = (np.mgrid[0:s, 0:s] + .5) / s; z = BLUE[name](x, y) if name in BLUE else np.ones((s, s), bool) if solid else None
    if z is not None:
        l = a @ [.3, .59, .11]; ok = z & ((a[..., 2] > a[..., 0] + 45) if name in BLUE and name != 'male_casualsuit06' else (a.max(-1) - a.min(-1) < 14) & (l > 175) if name in BLUE else z); ok = np.asarray(Image.fromarray((ok * 255).astype(np.uint8)).filter(ImageFilter.MinFilter(9 if name in BLUE else 1))) > 0; med = np.median(l[ok]); l = np.where(ok, np.clip(l / med, .55, 1.25), 1.) * 205; a[z] = np.repeat(np.clip(l, 0, 255)[..., None], 3, 2)[z]; al[z] = 200
    return Image.fromarray(np.dstack([a.astype(np.uint8), al]), 'RGBA')
def posmap(P, U, s):  # texture sheet of 3D positions, so patterns and beards can be painted in space, across seams
    M = np.full((s, s, 3), np.nan, np.float32); Q = np.stack([U[..., 0], 1 - U[..., 1]], -1) * s
    for a, p in zip(Q, P):
        x0, y0 = np.maximum(np.floor(a.min(0)).astype(int) - 1, 0); x1, y1 = np.minimum(np.ceil(a.max(0)).astype(int) + 2, s)
        if x1 <= x0 or y1 <= y0: continue
        gy, gx = np.mgrid[y0:y1, x0:x1] + .5; d = (a[1, 0] - a[0, 0]) * (a[2, 1] - a[0, 1]) - (a[2, 0] - a[0, 0]) * (a[1, 1] - a[0, 1])
        if abs(d) < 1e-9: continue
        u = ((gx - a[0, 0]) * (a[2, 1] - a[0, 1]) - (a[2, 0] - a[0, 0]) * (gy - a[0, 1])) / d; v = ((a[1, 0] - a[0, 0]) * (gy - a[0, 1]) - (gx - a[0, 0]) * (a[1, 1] - a[0, 1])) / d
        e = .9 / max(1, abs(d) ** .5); m = (u >= -e) & (v >= -e) & (u + v <= 1 + e); M[y0:y1, x0:x1][m] = p[0] + u[m][:, None] * (p[1] - p[0]) + v[m][:, None] * (p[2] - p[0])
    return M
def cat(k, i): return next(x for x in CAT[k] if x['id'] == i)
# atlas cells (x, y, w, h in halves of the sheet): skin and clothes large, then hair, shoes, brows, eyes
CELL = dict(skin=(0, 0, .5, .5), outfit=(.5, 0, .5, .5), hair=(0, .5, .5, .5), shoes=(.5, .5, .25, .25), brow=(.75, .5, .25, .25), eye=(.5, .75, .25, .25), lash=(.75, .75, .25, .25))
def sm(a, b, x): x = np.clip((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x)
def jaw(p): # where a beard grows, in centimetres from between the eyes; the game decides who wears it and in what colour
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; top = np.interp(x, [0, 2.6, 3.4, 4.6, 6.2, 7.4], [-4.75, -4.75, -5.6, -5.2, -3.4, 1.])
    return sm(.35, -.35, y - top) * sm(-13.6, -11.6, y) * sm(-7.4, -6.2, z) * (1 - np.exp(-((x / 2.45) ** 4 + ((y + 6.3) / .72) ** 4)))
# ---- things to wear: glasses, sunglasses, cap, straw hat, backpack. Each is a row of swatches; the game folds away the rows a person does not wear
SW = [[(28, 26, 28), (28, 26, 28)], [(20, 18, 20), (14, 15, 18)], [(205, 205, 205, 200), (150, 150, 150, 200)], [(222, 196, 146), (70, 60, 52)], [(200, 200, 200, 200), (38, 38, 42)]]
def swatches(s):
    im = Image.new('RGBA', (s, s))
    for r, row in enumerate(SW):
        for i, q in enumerate(row): im.paste(q if len(q) == 4 else (*q, 255), (i * s // 2, r * s // 5, (i + 1) * s // 2, (r + 1) * s // 5))
    return im
def grid(P, loop=False):  # rows x columns of points -> triangles
    P = np.asarray(P, float); n, m, _ = P.shape; T = []
    for i in range(n - 1):
        for j in range(m if loop else m - 1): a, b, c, d = i * m + j, i * m + (j + 1) % m, (i + 1) * m + (j + 1) % m, (i + 1) * m + j; T += [(a, c, b), (a, d, c)]
    return P.reshape(-1, 3), np.array(T)
def extras(c, parts, XX, eye, J):
    q = lambda k: (XX[k] - eye) * 10; B0 = []; used = np.unique(parts[0][3]); sk = q('skin')[used]; hr = q('hair') if 'hair' in XX else sk; add = lambda row, col, bone, g: B0.append((row, col, bone, *g))
    e = q('eye'); ex = abs(e[e[:, 0] > 0][:, 0].mean()); ez = e[:, 2].max(); tm = np.abs(sk[(np.abs(sk[:, 1]) < 1.5) & (sk[:, 2] < -5) & (sk[:, 2] > -10) & (np.abs(sk[:, 0]) < 11)][:, 0]).max(); k = ex / 3.2
    for row, rx, ry, w in ((0, 2.45, 1.95, .2), (1, 2.75, 2.25, .3)):
        for s in (-1, 1):
            t = np.linspace(0, 2 * np.pi, 15)[:-1]; ce = np.array([s * (ex + .1), -.35, ez + 1.15 * k]); sq = lambda r, z: np.stack([ce[0] + (rx * k + r) * np.sign(np.cos(t)) * np.abs(np.cos(t)) ** .8, ce[1] + (ry * k + r) * np.sign(np.sin(t)) * np.abs(np.sin(t)) ** .8, ce[2] + z - .035 * (np.abs(ce[0] + rx * np.cos(t)) - ex) ** 2], 1)
            add(row, 0, 'head', grid(np.stack([sq(0, 0), sq(w, .12), sq(w, -.15), sq(0, 0)]), True))
            if row: o = sq(.05, 0); add(1, 1, 'head', (np.vstack([o.mean(0) + [0, 0, .15], o]), np.array([(0, i + 1, (i + 1) % 14 + 1) for i in range(14)])))
            a = np.array([s * (ex + rx * k + .1), .5, ez + .7 * k]); b = np.array([s * (tm + .35), .6, -8.5]); u = np.array([0, .28, 0]); m = np.array([s * (tm + .3), .6, ez - 2.2]); add(row, 0, 'head', grid([[a - u, a + u], [m - u, m + u], [b - u, b + u], [b + [0, -2.2, -1.2] - u, b + [0, -1.6, -1.6] + u]]))
        g = ex - rx * k; z = ez + 1.25 * k; add(row, 0, 'head', grid([[(-g - .1, .25, z), (-g - .1, .6, z)], [(0, .45, z + .25), (0, .85, z + .25)], [(g + .1, .25, z), (g + .1, .6, z)]]))
    # hats: the smallest smooth shell over skull and hair
    c0 = np.array([0, 3.5, -8.6]); H = np.vstack([sk, hr]) - c0; H = H[(H[:, 1] > -5) & (np.abs(H[:, 0]) < 16)]; HN = np.linalg.norm(H, axis=1); NA = 22; az = np.arange(NA) / NA * 2 * np.pi
    def shell(front, back, rows, off):
        lo = np.arctan2(back + (front - back) * (.5 + .5 * np.cos(az)) - c0[1], 9.5); el = lo[None] + (np.pi / 2 * .985 - lo[None]) * np.linspace(0, 1, rows)[:, None]; D = np.stack([np.sin(az) * np.cos(el), np.sin(el), np.cos(az) * np.cos(el)], -1)
        cs = np.einsum('ijk,nk->ijn', D, H) / HN; r = np.where(cs > .955, HN * cs, 0).max(-1)
        for _ in range(2): r = np.maximum(r, (np.roll(r, 1, 1) + np.roll(r, -1, 1)) / 2)
        r[-1] = r[-1].max(); r[1:-1] = np.maximum(r[1:-1], (r[:-2] + r[2:]) / 2); return c0 + D * (r + off)[..., None]
    if c.get('hats', 1):
        P = shell(6.4, .5, 7, .45); add(2, 0, 'head', grid(P, True)); f = [i for i in range(-5, 6)]; r0 = P[0][f]; w = np.cos(np.arange(-5, 6) / 5 * np.pi / 2) ** .6
        add(2, 1, 'head', grid([r0 + [0, .2, -.3], r0 * [1.02, 1, 1] + np.stack([0 * w, -.3 * w, 3.6 * w], 1), r0 * [1.0, 1, 1] + np.stack([0 * w, -1.5 * w, 7 * w], 1)]))
        P = shell(5.6, 3.2, 7, .7); add(3, 0, 'head', grid(P, True)); d = P[0] - P[0].mean(0); d[:, 1] = 0; d /= np.linalg.norm(d, axis=1, keepdims=True); add(3, 0, 'head', grid([P[0] - d * .4, P[0] + d * 4 + [0, -.5, 0], P[0] + d * 8.5 + np.stack([0 * az, -1.4 + .8 * np.cos(2 * az + 1), 0 * az], 1)], True)); add(3, 1, 'head', grid([P[0] + d * .25, P[0] + d * .2 + [0, 2.6, 0]], True))
    # backpack on the chest bone, with straps that follow the shoulders
    js = (J['uarm.L'] - eye) * 10; jh = (J['spine'] - eye) * 10; S = c.get('height', 1.7) / 1.7; O = np.vstack([sk, q('outfit')]); sh = js[1]; T = O[np.abs(O[:, 0]) < js[0] * .8]
    at = lambda x, y, s: (lambda v: v[:, 2].max() if s > 0 else v[:, 2].min())(T[(np.abs(np.abs(T[:, 0]) - x) < 3.5) & (np.abs(T[:, 1] - y) < 3.5)]) if ((np.abs(np.abs(T[:, 0]) - x) < 3.5) & (np.abs(T[:, 1] - y) < 3.5)).any() else 0
    W2, H2, D2 = 14.5 * S, 20 * S, 7.5 * S; yc = sh - 17 * S; zb = min(at(4 * S, yc + 8 * S, -1), at(4 * S, yc, -1)) - D2 + .5; th = np.linspace(-np.pi / 2, np.pi / 2, 7); ph = np.arange(14) / 14 * 2 * np.pi; pw = lambda v, e: np.sign(v) * np.abs(v) ** e
    add(4, 0, 'chest', grid([np.stack([W2 * pw(np.cos(a), .5) * pw(np.cos(ph), .5), np.full(14, yc + H2 * pw(np.sin(a), .6)), zb + D2 * pw(np.cos(a), .5) * pw(np.sin(ph), .6)], 1) for a in th], True)); add(4, 1, 'chest', grid([np.stack([W2 * .8 * pw(np.cos(a), .5) * pw(np.cos(ph), .5), np.full(14, yc - 5 * S + H2 * .45 * pw(np.sin(a), .6)), zb - D2 * .55 + D2 * .75 * pw(np.cos(a), .5) * pw(np.sin(ph), .6)], 1) for a in th[::2]], True))
    x = js[0] * .56; ys = T[(np.abs(np.abs(T[:, 0]) - x) < 3) & (T[:, 1] < sh + 9)][:, 1].max(); zs = np.mean([at(x, ys, 1), at(x, ys, -1)])
    for s in (-1, 1):
        L = [(x, ys - 6 * S, at(x, ys - 6 * S, -1) - .8), (x, ys + .4, zs - 3 * S), (x, ys + .7, zs + 1.5 * S)] + [(x + u * 1.6 * S, ys - d * S, at(x, ys - d * S, 1) + .7) for u, d in ((0, 4), (.3, 10), (1, 17), (2, 23))] + [(x + 6 * S, yc - 10 * S, zs), (W2 * .8, yc - 13 * S, zb + D2)]; L = np.array(L) * [s, 1, 1]; add(4, 1, 'chest', grid([[l - [1.9 * S, 0, 0], l + [1.9 * S, 0, 0]] for l in L]))
    V, T3, UV, WW, o = [], [], [], [], 0; ix = {'head': BN.index('head'), 'chest': BN.index('spine02')}
    for row, col, bone, v, t in B0: V.append(v); T3.append(t + o); o += len(v); UV.append(np.tile([.25 + .5 * col, 1 - (row + .5) / 5], (len(v), 1))); w = np.zeros((len(v), len(BN))); w[:, ix[bone]] = 1; WW.append(w)
    V, T3 = np.concatenate(V), np.concatenate(T3); XX['acc'] = eye + V / 10; parts.append(('acc', None, np.concatenate(WW), T3, T3, np.concatenate(UV)))
def make(c, S):
    p = shape(c['sex'], c.get('age', 0), c.get('mus', 0), c.get('wei', 0), c.get('extra', {}), c.get('race', 'caucasian')); full = c.get('hero'); parts = []; gone = np.zeros(NV, bool)
    O, H, F = cat('outfits', c['outfit']), cat('hair', c['hair']) if c.get('hair') else None, cat('shoes', c['shoes']); layers = [('outfit', O['file']), ('shoes', F['file'])]
    if H: layers.append(('hair', H['file']))
    layers += [('brow', f"proxies/eyebrows_{c.get('brow', 'eyebrow001')}.pack"), ('eye', 'proxies/eyes_low-poly.pack')]
    if full: layers.append(('lash', 'proxies/eyelashes_eyelashes01.pack'))
    if 'shorts' in c: hd = p[BM['joints'][next(b['head'] for b in BM['bones'] if b['name'] == 'head')]].mean(0)[1]; kn = p[BM['joints'][next(b['head'] for b in BM['bones'] if b['name'] == 'lowerleg01.L')]].mean(0)[1]; c = {**c, 'legs': (kn - hd) * 10 + c['shorts'] + 7}
    R, t, J = relax(p, c.get('arm', .13), c.get('leg', .012 if c['sex'] == 'male' else -.012)); done = {}
    for k, f in layers:
        m, a, v, r, w = fit(f, p); gone[a['deleteVerts']] = True; gone &= ~((p[:, 1] - p[BM['joints'][next(b['head'] for b in BM['bones'] if b['name'] == 'head')]].mean(0)[1]) * 10 < c['legs']) if 'legs' in c else True
        # pose the garment with the weights of the skin under it
        ww = np.einsum('nk,nkb->nb', w, W[r]); ww = np.maximum(ww, 0); ww /= np.maximum(ww.sum(1, keepdims=True), 1e-6); done[k] = (a, v, ww)
    body = (B['faceVerts'].reshape(-1, 4).astype(int)); fm = ~(gone[body].all(1)) & (B['regions'][body] != 255).all(1)
    v, u = tris(np.full(len(body), 4), B['faceVerts'], B['faceUVs'], fm); parts.append(('skin', p, W, v, u, B['uvs']))
    for k, (a, vv, ww) in done.items(): v, u = tris(a['faceSizes'], a['faceVerts'], a['faceUVs']); parts.append((k, vv, ww, v, u, a['uvs']))
    if 'shell' in c: # hair modelled as a raised skin: thickness in centimetres comes from a field in space, so its edge is a smooth line
        e0 = done['eye'][1].mean(0); sk = parts[0]; tv, tu = sk[3], sk[4]; q = (p - e0) * 10; th, st = c['shell'](q); nn = np.zeros_like(p); fn = np.cross(p[tv[:, 1]] - p[tv[:, 0]], p[tv[:, 2]] - p[tv[:, 0]])
        for i in range(3): np.add.at(nn, tv[:, i], fn)
        nn /= np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9); ok = (th[tv] > 0).any(1) & (np.abs(q[tv][..., 1]) < 30).all(1); parts.append(('hair', p + nn * th[:, None] / 10, W, tv[ok], tv[ok], st))
    VP, VU, VN, VJ, VW, IX, K, o = [], [], [], [], [], [], [], 0
    lo = 1e9
    XX = {k: np.einsum('nb,bij,nj->ni', vw, R, vp) + vw @ t for k, vp, vw, *_ in parts}; eye = XX['eye'].mean(0); pos = {}
    if 'shorts' in c: c = {**c, 'hem': (J['shin.L'][1] - eye[1]) * 10 + c['shorts']}
    if not full and not c.get('famous'): extras(c, parts, XX, eye, J)
    for k, f in c.get('warp', {}).items(): XX[k] = eye + f((XX[k] - eye) * 10, {n: (x - eye) * 10 for n, x in XX.items()}) / 10  # reshape a piece in space, in centimetres from between the eyes
    if 'hem' in c: XX['outfit'][:, 1] = np.maximum(XX['outfit'][:, 1], eye[1] + c['hem'] / 10)
    # cut and paint work in centimetres from between the eyes, for cuts and paint
    for k, vp, vw, tv, tu, uv in parts:
        x = XX[k]
        if k in c.get('cut', {}): q = c['cut'][k]((x[tv].mean(1) - eye) * 10, uv.reshape(-1, 2)[tu].mean(1)); tv, tu = tv[q], tu[q]
        if k == 'outfit' and 'hem' in c: q = ((x[tv][..., 1] - eye[1]) * 10 > c['hem'] + .01).any(1); tv, tu = tv[q], tu[q]
        if k in c.get('paint', {}) or (k == 'skin' and c.get('beard')): pos[k] = ((x[tv] - eye) * 10, uv.reshape(-1, 2)[tu])
        n = np.zeros_like(x); fn = np.cross(x[tv[:, 1]] - x[tv[:, 0]], x[tv[:, 2]] - x[tv[:, 0]])
        for i in range(3): np.add.at(n, tv[:, i], fn)
        n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-9)
        kw = np.zeros((len(vw), len(KEEP)))
        for b in range(len(BN)): kw[:, KI[b]] += vw[:, b]
        if k in ('brow', 'eye', 'lash', 'hair'): kw[:, KEEP.index('head')] += 4 if k != 'hair' else 0; kw /= kw.sum(1, keepdims=True)
        top = np.argsort(-kw, 1)[:, :4]; tw = np.take_along_axis(kw, top, 1); tw /= tw.sum(1, keepdims=True)
        key = tv.reshape(-1) * 200000 + tu.reshape(-1); un, inv = np.unique(key, return_inverse=True); vi, ui = un // 200000, un % 200000
        U = uv.reshape(-1, 2)[ui].astype(float); U = np.clip(U, .002, .998); cx, cy, cw, ch = CELL['lash' if k == 'acc' else k]; U = np.stack([cx + U[:, 0] * cw, cy + (1 - U[:, 1]) * ch], 1)
        VP.append(x[vi]); VN.append(n[vi]); VU.append(U); VJ.append(top[vi]); VW.append(tw[vi]); IX.append(inv.reshape(-1, 3) + o); K.append(np.full(len(un), 6 if k == 'acc' else list(CELL).index(k))); o += len(un)
        if k in ('shoes',): lo = min(lo, x[:, 1].min())
    VP = np.concatenate(VP); IX = np.concatenate(IX); h = VP[:, 1].max() - lo; print(c['id'], 'verts', len(VP), 'tris', len(IX), 'height', round(h / 10, 3), {k: len(x[3]) for k, x in zip([q[0] for q in parts], parts)})
    sc = c.get('height', h / 10) / h; VP = (VP - [0, lo, 0]) * sc; jj = np.array([(J[k] - [0, lo, 0]) * sc for k in KEEP])
    d = dict(id=c['id'], joints=np.round(jj, 4).tolist(), nv=len(VP), ni=IX.size); buf = b''.join([VP.astype('<f4').tobytes(), np.concatenate(VN).astype('<f4').tobytes(), np.concatenate(VU).astype('<f4').tobytes(), np.concatenate(VJ).astype('u1').tobytes(), np.round(np.concatenate(VW) * 255).astype('u1').tobytes(), np.concatenate(K).astype('u1').tobytes(), IX.astype('<u4').tobytes()])
    open(OUT + c['id'] + '.raw', 'wb').write(buf); json.dump(d, open(OUT + c['id'] + '.json', 'w'))
    # ---- texture sheet
    at = Image.new('RGBA', (S, S), (90, 70, 60, 255)); sz = lambda k: int(CELL[k][2] * S)
    def put(k, im):
        if k in pos: a = np.asarray(im.convert('RGBA')).astype(np.float32); m = posmap(*pos[k], sz(k)); n = np.isnan(m[..., 0]); m = np.where(n[..., None], 999., m); a[..., :3] = c['paint'][k](a[..., :3].copy(), m, np.mgrid[0:sz(k), 0:sz(k)][::-1] / sz(k)) if k in c.get('paint', {}) else a[..., :3]
        if k in pos and k == 'skin' and c.get('beard'): a[..., 3] = 255 - 105 * np.clip(jaw(m) * (m[..., 0] < 900) * (.72 + .28 * np.random.default_rng(4).random(n.shape)), 0, 1)
        if k in pos: im = Image.fromarray(np.clip(a, 0, 255).astype(np.uint8), 'RGBA')
        put0(k, im)
    put0 = lambda k, im: at.paste(im.convert('RGBA') if im.mode != 'RGBA' else im, (int(CELL[k][0] * S), int(CELL[k][1] * S)))
    M = cat('skins', c['skin'])['material']; put('skin', tex(M['bare'] if c.get('bare') else M['diffuse'], sz('skin'), c.get('skinTint')))
    M = O['material']; ot = tex(M['diffuse'], sz('outfit')) if c.get('raw') else cloth(c['outfit'], M, sz('outfit'), c.get('solid')); put('outfit', ot); put('shoes', tex(F['material']['diffuse'], sz('shoes'), c.get('shoeTint')))
    if 'sheet' in c: put('hair', c['sheet'](sz('hair')))
    if H: put('hair', tex(H['material']['diffuse'], sz('hair'), c.get('hairColor'), 'RGBA'))
    put('brow', tex(f"eyebrows_{c.get('brow', 'eyebrow001')}.png", sz('brow'), c.get('browColor') or c.get('hairColor') and [x * .6 for x in c['hairColor']], 'RGBA')); put('eye', tex(f"eyes_{c.get('eye', 'brown')}.png", sz('eye'))); put('lash', tex('eyelashes_eyelashes01.png', sz('lash'), None, 'RGBA') if full or c.get('famous') else swatches(sz('lash')))
    at.save(OUT + c['id'] + '.webp', quality=c.get('q', 80), method=6, exact=True)
    if full and M.get('normal'): nm = Image.new('RGB', (S // 2, S // 2), (128, 128, 255)); [nm.paste(tex(m, int(CELL[k][2] * S / 2)), (int(CELL[k][0] * S / 2), int(CELL[k][1] * S / 2))) for k, m in (('outfit', M['normal']),)]; h = S // 4; nm.paste((128, 128, 255), (h + int(.49 * h), int(.09 * h), h + int(.63 * h), int(.24 * h))); nm.save(OUT + c['id'] + '_n.webp', quality=88, method=6)

def f_hera(a, p, uv):  # warmer skin, a little blush, rosy lips and freckles
    x, y, z = np.abs(p[..., 0]), p[..., 1], p[..., 2]; f = z > -6; mx = lambda a, col, k: a * (1 - k[..., None]) + np.array(col, np.float32) * k[..., None]
    a = a * np.array([1.05, 1.0, .95], np.float32); a = mx(a, (222, 128, 108), np.exp(-(((x - 4.1) / 1.7) ** 2 + ((y + 3.4) / 1.5) ** 2)) * f * .30); a = mx(a, (212, 120, 100), np.exp(-((x / 1.1) ** 2 + ((y + 3.9) / 1.0) ** 2)) * f * .14)
    n = np.random.default_rng(5); k = np.zeros(x.shape); C = np.stack([n.normal(0, 2.6, 46), n.normal(-2.6, .9, 46), .05 + .05 * n.random(46)], 1)
    for cx, cy, r in C: k = np.maximum(k, np.exp(-(((p[..., 0] - cx) ** 2 + (y - cy) ** 2) / r ** 2)) * f)
    a = mx(a, (176, 112, 82), k * .38); e = y + .05 * x ** 2 + .05 * np.sin(p[..., 0] * 13.1 + 1); h = np.clip((e - 6.75) / .45, 0, 1) * (x < 900) * (y > 3)  # the hair starts a little lower, in fine strands
    return mx(a, (70, 42, 27), h * (.86 + .14 * np.sin(p[..., 0] * 31)))
pair = lambda n, w: {n.replace('@', q): w for q in 'lr'}
fat = lambda k, belly=1: {'stomach/stomach-pregnant-incr': .55 * k * belly, 'torso/torso-scale-horiz-incr': .55 * k, 'torso/torso-scale-depth-incr': .5 * k, 'hip/hip-scale-horiz-incr': .7 * k, 'hip/hip-scale-depth-incr': .6 * k, 'neck/neck-scale-horiz-incr': .4 * k, **{f'armslegs/{q}-{w}-fat-incr': .9 * k for q in 'lr' for w in ('upperarm', 'upperleg', 'lowerarm', 'lowerleg')}}
LAUGH = {'expression/units/caucasian/mouth-corner-puller': 0.8, 'expression/units/caucasian/eyebrows-left-inner-up': 0.25, 'expression/units/caucasian/eyebrows-right-inner-up': 0.25, 'expression/units/caucasian/eyebrows-left-up': 0.35, 'expression/units/caucasian/eyebrows-right-up': 0.35, 'expression/units/caucasian/eye-left-slit': 0.18, 'expression/units/caucasian/eye-right-slit': 0.12, 'mouth/mouth-upperlip-height-incr': 0.6, 'mouth/mouth-upperlip-volume-incr': 0.4, 'mouth/mouth-lowerlip-volume-incr': 0.25, 'mouth/mouth-cupidsbow-incr': 0.3, 'head/head-oval': 0.6, 'head/head-fat-decr': 0.35, 'head/head-scale-horiz-decr': 0.15, 'chin/chin-width-decr': 0.4, 'chin/chin-prominent-decr': 0.2, 'nose/nose-scale-horiz-decr': 0.35, 'nose/nose-point-up': 0.3, 'forehead/forehead-scale-vert-decr': 0.7, 'eyebrows/eyebrows-angle-up': 0.35, **pair('eyes/@-eye-scale-incr', .5), **pair('eyes/@-eye-corner2-up', .3), **pair('cheek/@-cheek-bones-incr', .25)}
PEOPLE = [
 dict(id='hero', hero=1, sex='male', age=.12, mus=.25, wei=-.15, skin='young_caucasian_male', outfit='male_casualsuit04', shoes='shoes04', hair='short02', height=1.79, q=88),
 dict(id='hera', hero=1, sex='female', age=.08, mus=.15, wei=-.2, skin='young_caucasian_female', outfit='female_casualsuit01', shoes='shoes04', hair='ponytail01', height=1.68, q=88, browColor=[96, 62, 44], extra=LAUGH, paint=dict(skin=f_hera)),
 dict(id='m1', sex='male', age=.1, mus=.1, wei=-.2, skin='young_caucasian_male2', outfit='male_casualsuit01', shoes='shoes01', hair='short01', height=1.76),
 dict(id='m2', sex='male', age=.45, wei=.45, skin='middleage_caucasian_male', outfit='male_casualsuit02', shoes='shoes03', hair='short04', extra=fat(0.35, 1.2), height=1.73),
 dict(id='m3', sex='male', age=.8, mus=-.3, wei=.5, skin='middleage_caucasian_male', outfit='male_casualsuit06', shoes='shoes03', hair='short04', extra=fat(0.4, 1.3), height=1.7),
 dict(id='m4', sex='male', age=.1, mus=.3, wei=-.1, skin='young_african_male', skinTint=[1.25, 1.2, 1.15], outfit='male_casualsuit03', shoes='shoes06', hair='afro01', height=1.82),
 dict(id='m5', sex='male', age=.4, wei=.1, skin='middleage_caucasian_male', outfit='toigo_male_double-breasted_suit', shoes='shoes02', hair='culturalibre_hair_02', height=1.77),
 dict(id='m6', sex='male', age=.1, wei=.05, skin='young_asian_male', outfit='male_casualsuit05', shoes='shoes05', hair='short02', height=1.72),
 dict(id='f1', sex='female', age=.05, wei=-.2, skin='young_caucasian_female', outfit='female_casualsuit01', shoes='shoes04', hair='ponytail01', height=1.65),
 dict(id='f2', sex='female', age=.1, wei=-.1, skin='young_caucasian_female2', outfit='toigo_halter_dress_midi', solid=1, shoes='shoes02', hair='long01', height=1.68),
 dict(id='f3', sex='female', age=.4, wei=.3, skin='middleage_caucasian_female', outfit='female_casualsuit02', shoes='shoes05', hair='bob02', height=1.62),
 dict(id='f4', sex='female', age=.7, wei=.5, mus=-.2, skin='middleage_caucasian_female', outfit='female_elegantsuit01', shoes='shoes03', hair='rehmanpolanski_hair_bun_brown', height=1.6),  # nobody here may look like the famous people of bake_famous.py
 dict(id='f5', sex='female', age=.1, wei=0, skin='young_african_female', outfit='toigo_cut_out_dress', solid=1, skinTint=[1.25, 1.2, 1.15], shoes='shoes02', hair='rehmanpolanski_hair_bun_brown', height=1.66),
 dict(id='f6', sex='female', age=.15, wei=-.1, skin='young_asian_female', outfit='toigo_female_double-breasted_suit', shoes='shoes02', hair='toigo_blunt_bob_with_bangs', height=1.64),
 # tourists, families and more kinds of body
 dict(id='m7', sex='male', age=.55, wei=1, mus=-.1, skin='middleage_caucasian_male', skinTint=[1.1, .97, .92], outfit='male_casualsuit04', shorts=5, jeans=(176, 160, 128), top='flowers', shoes='shoes06', hair='short03', height=1.81, eye='blue', extra={**fat(0.8, 1.5), 'head/head-round': .6, 'head/head-fat-incr': .6, 'nose/nose-volume-incr': .3}),
 dict(id='m8', sex='male', age=.05, wei=-.45, mus=.1, skin='young_caucasian_male', skinTint=[1.08, 1, .97], outfit='male_casualsuit06', shorts=4, jeans=(58, 66, 86), shoes='shoes05', hair='short01', height=1.95, eye='lightblue', extra={'head/head-rectangular': .5, 'nose/nose-scale-vert-incr': .3}),
 dict(id='m9', sex='male', age=.6, wei=.15, mus=-.3, race='asian', skin='middleage_asian_male', outfit='male_casualsuit02', jeans=(150, 138, 116), shoes='shoes04', hair='short02', height=1.63),
 dict(id='m10', sex='male', age=.15, wei=1, mus=0, skin='young_caucasian_male2', outfit='male_casualsuit02', jeans=(44, 46, 54), shoes='shoes05', hair='short04', height=1.76, extra={**fat(1, 1.2), 'head/head-fat-incr': .7, 'head/head-square': .4}),
 dict(id='m11', sex='male', age=.75, wei=.2, race='african', skin='old_african_male', skinTint=[1.2, 1.15, 1.1], outfit='male_casualsuit06', jeans=(120, 108, 88), shoes='shoes03', hair='short03', height=1.78),
 dict(id='m12', sex='male', age=1, wei=-.3, mus=-.6, skin='old_caucasian_male', outfit='male_casualsuit03', jeans=(92, 86, 78), shoes='shoes03', hair='short01', height=1.62, extra={'nose/nose-scale-vert-incr': .5, 'head/head-oval': .5}),
 dict(id='m13', sex='male', age=.1, wei=0, mus=.9, skin='young_asian_male', skinTint=[.86, .76, .68], outfit='male_casualsuit04', shorts=6, jeans=(40, 42, 46), shoes='shoes05', hair='short01', height=1.71, eye='blackbrown'),
 dict(id='f7', sex='female', age=.1, wei=-.25, skin='young_caucasian_female2', skinTint=[1.06, 1, .97], outfit='female_casualsuit02', shorts=11, shoes='shoes04', hair='long01', height=1.81, eye='blue', extra={'head/head-oval': .5}),
 dict(id='f8', sex='female', age=.8, wei=.95, skin='old_caucasian_female', skinTint=[1.06, .98, .95], outfit='female_casualsuit01', shorts=-9, jeans=(226, 222, 212), shoes='shoes04', hair='toigo_blunt_bob', height=1.65, eye='blue', extra={**fat(0.8, 0.9), 'head/head-round': .5}),
 dict(id='f9', sex='female', age=.15, wei=-.35, race='asian', skin='young_asian_female', outfit='toigo_halter_dress_with_fluted_skirt', solid=1, hem=-98, legs=-88, shoes='shoes02', hair='long01', height=1.56),
 dict(id='f10', sex='female', age=.2, wei=1, skin='young_caucasian_female', outfit='female_casualsuit01', jeans=(38, 40, 50), shoes='shoes05', hair='toigo_inverted_bob', height=1.64, extra={**fat(1, 0.8), 'head/head-round': .5, 'head/head-fat-incr': .5}),
 dict(id='f11', sex='female', age=.55, wei=.6, race='african', skin='middleage_african_female', skinTint=[1.2, 1.15, 1.1], outfit='toigo_halter_dress_midi', top='flowers', shoes='shoes02', hair='afro01', extra=fat(0.6, 0.8), height=1.67),
 dict(id='f12', sex='female', age=1, wei=-.1, mus=-.6, skin='old_caucasian_female', outfit='female_elegantsuit01', shoes='shoes03', hair='toigo_curled_under_bob', height=1.52, extra={'nose/nose-scale-vert-incr': .4, 'head/head-triangular': .4}),
 dict(id='f13', sex='female', age=.05, wei=.1, skin='young_caucasian_female', skinTint=[1.08, 1, .98], outfit='female_sportsuit01', shoes='shoes05', hair='elvs_french_braid_variation', height=1.71, eye='green', extra={'nose/nose-point-up': .5, 'head/head-square': .3}),
 dict(id='f14', sex='female', age=.3, wei=.05, skin='middleage_asian_female', skinTint=[.84, .74, .66], outfit='female_casualsuit02', jeans=(196, 188, 170), shoes='shoes02', hair='elvs_reverse_french_braid_bun', height=1.6, eye='blackbrown', extra={'head/head-oval': .4}),
 dict(id='c1', sex='male', age=-1, wei=-.1, skin='young_caucasian_male', skinTint=[1.06, 1, .97], outfit='male_casualsuit04', shorts=3, jeans=(70, 86, 116), shoes='shoes05', hair='short02', height=1.24, beard=0),
 dict(id='c2', sex='female', age=-1, wei=-.1, skin='young_caucasian_female', skinTint=[1.05, 1, .97], outfit='toigo_halter_dress_midi', solid=1, hem=-74, legs=-64, shoes='shoes04', hair='ponytail01', height=1.15),
 dict(id='c3', sex='male', age=-1, wei=.6, race='african', skin='young_african_male', skinTint=[1.25, 1.2, 1.15], outfit='male_casualsuit06', shorts=3, jeans=(196, 60, 52), shoes='shoes05', hair='short04', extra=fat(0.4, 1), height=1.41, beard=0),
 dict(id='c4', sex='female', age=-1, wei=.1, race='asian', skin='young_asian_female', outfit='female_casualsuit01', shoes='shoes05', hair='toigo_blunt_bob_with_bangs', height=1.36)]
def jeans(col, ot):  # trousers of another cloth: the seams and folds stay
    def f(a, p, uv): x, y = uv; m = ((x > .0) & (x < .80) & (y > .40)) if ot != 'male_casualsuit03' else ((x > .07) & (x < .83) & (y < .58)); l = a @ [.3, .59, .11]; w = m; k = np.clip(1 + (l / max(np.median(l[w]), 1) - 1) * .45, .6, 1.3); a[w] = (k[..., None] * np.array(col, float))[w]; return a
    return f
def print_(a, p, uv, m):  # a loud holiday print, painted in space so it crosses the seams
    N = np.random.default_rng(11); C = N.uniform([-34, -95, -34], [34, -8, 16], (700, 3)); COL = np.array([[236, 232, 214], [240, 190, 70], [226, 92, 70], [84, 158, 120.]]); ij = np.argwhere(m & (p[..., 0] < 900)); P = p[ij[:, 0], ij[:, 1]]; d = np.full(len(P), 99.); w = np.zeros(len(P), int)
    for i, c in enumerate(C): v = P - c; t = np.arctan2(v[:, 1], v[:, 0] + v[:, 2] * .7); e = np.sqrt((v ** 2).sum(1)) / (3.1 + i % 4 * .3) / (.68 + .32 * np.abs(np.cos(t * 2.5 + i))); q = e < d; d[q] = e[q]; w[q] = i
    o = np.tile(np.array([34, 74, 118.]), (len(P), 1)); f = d < 1; o[f] = COL[w[f] % 4] * (.75 + .25 * d[f])[:, None]; a[ij[:, 0], ij[:, 1]] = o; return a
def dress(c):
    if c.get('hero'): return c
    c = dict(c); c['hairColor'] = [128, 128, 128]; c.setdefault('beard', c['sex'] == 'male'); c['hats'] = c['hair'] not in ('afro01', 'elvs_reverse_french_braid_bun', 'rehmanpolanski_hair_bun_brown'); fs = []
    if 'jeans' in c: fs.append(jeans(c['jeans'], c['outfit']))
    if c.get('top') == 'flowers': c['raw'] = 1; fs.append(lambda a, p, uv: print_(a, p, uv, (uv[1] < .4) | (uv[0] > .78) if 'jeans' in c else np.ones(uv[0].shape, bool)))
    if fs:
        def f(a, p, uv):
            for g in fs: a = g(a, p, uv)
            return a
        c['paint'] = dict(c.get('paint', {}), outfit=f)
    return c
for c in PEOPLE if __name__ == '__main__' else []:
    if len(sys.argv) < 4 or c['id'] in sys.argv[3].split(','): make(dress(c), c.get('S', 2048 if c.get('hero') else 1024))
