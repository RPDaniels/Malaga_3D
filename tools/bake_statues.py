# Bronze and marble figures: CC0 MakeHuman bodies posed on the full skeleton after photographs, with their props
# usage: python3 -I bake_statues.py <assets dir of ara3d-data> <out dir> [ids]      then simplify_statues.mjs
import sys, os, json
import numpy as np
AS, OUTD, WANT = sys.argv[1], sys.argv[2], (sys.argv[3].split(',') if len(sys.argv) > 3 else None)
sys.argv = ['x', AS, OUTD, 'none']; exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'bake_people.py')).read())
CH = {}
JT = lambda p: {b['name']: (p[BM['joints'][b['head']]].mean(0), p[BM['joints'][b['tail']]].mean(0)) for b in BM['bones']}
ORDER = []
def _add(n):
    if n in ORDER: return
    if PAR[n]: _add(PAR[n])
    ORDER.append(n)
for n in BN: _add(n)
eul = lambda r: rot([0, 1, 0], r[1]) @ rot([1, 0, 0], r[0]) @ rot([0, 0, 1], r[2])
NEXT = {'upperarm01': 'lowerarm01', 'lowerarm01': 'wrist', 'upperleg01': 'lowerleg01', 'lowerleg01': 'foot'}; KEY = {'upperarm01': 'ua', 'lowerarm01': 'la', 'upperleg01': 'ul', 'lowerleg01': 'll'}
DEF = {'ua.L': [.16, -1, 0], 'ua.R': [-.16, -1, 0], 'la.L': [.08, -1, .2], 'la.R': [-.08, -1, .2], 'ul.L': [.06, -1, .02], 'ul.R': [-.06, -1, .02], 'll.L': [.03, -1, -.05], 'll.R': [-.03, -1, -.05]}
def pose(p, P):
    J = JT(p); Mx = {}; P = {**DEF, **P}
    for n in ORDER:
        h = J[n][0]; pr = PAR[n]; PR, Pt = Mx[pr] if pr else (np.eye(3), np.zeros(3)); r, sd = n[:-2], n[-2:]; s = 1 if sd == '.L' else -1; R = np.eye(3)
        world = None
        if n in P: world = eul(P[n]) @ PR  # extra turn of a trunk bone, in world axes
        elif r in NEXT and sd in ('.L', '.R'):
            world = between(PR @ (J[NEXT[r] + sd][0] - h), np.array(P[KEY[r] + sd], float)) @ PR
            if 'tw.' + KEY[r] + sd in P: d = np.array(P[KEY[r] + sd], float); world = rot(d, P['tw.' + KEY[r] + sd]) @ world
        elif r == 'wrist' and ('hd' + sd in P or 'ht' + sd in P):
            world = PR; cur = PR @ (J['finger3-1' + sd][0] - h)
            if 'hd' + sd in P: world = between(cur, np.array(P['hd' + sd], float)) @ world; cur = np.array(P['hd' + sd], float)
            if 'ht' + sd in P: world = rot(cur, P['ht' + sd]) @ world
        elif r == 'foot':
            t = J['toe2-1' + sd][0] - h; yaw = P.get('ft' + sd, .22) * s; world = rot([0, 1, 0], yaw - np.arctan2(t[0], t[2])); world = rot(world @ [1, 0, 0] if 0 else [np.cos(yaw), 0, -np.sin(yaw)], P.get('fp' + sd, 0)) @ world
        elif r.startswith('finger') and r[6] != '1' and r[-1] != '0':
            f = r[6]; side = J['finger2-1' + sd][0] - J['finger5-1' + sd][0]; c = P.get('curl' + sd, 1.); R = rot(side, -s * {'1': .34, '2': .46, '3': .32}[r[-1]] * c)
        elif r in ('finger1-2', 'finger1-3'): side = J['finger2-1' + sd][0] - J['finger5-1' + sd][0]; R = rot(side, -s * .22 * P.get('curl' + sd, 1.))
        M = world if world is not None else PR @ R; Mx[n] = (M, PR @ h + Pt - M @ h)
    j = {n: Mx[n][0] @ J[n][0] + Mx[n][1] for n in BN}; j['top'] = Mx['head'][0] @ J['head'][1] + Mx['head'][1]
    for sd in ('.L', '.R'): j['grip' + sd] = (j['finger3-1' + sd] + j['finger3-2' + sd]) / 2; j['palm' + sd] = Mx['wrist' + sd][0]
    j['headR'] = Mx['head'][0]; j['chestR'] = Mx['spine02'][0]; j['hipR'] = Mx['root'][0]
    return np.stack([Mx[n][0] for n in BN]), np.stack([Mx[n][1] for n in BN]), j
# ---- props, in metres
class Mesh:
    def __init__(s): s.v = []; s.f = []; s.n = 0
    def add(s, v, f): s.v.append(np.asarray(v, float)); s.f.append(np.asarray(f, int) + s.n); s.n += len(v)
    def grid(s, pts, wrap=False, face=1):  # rows x cols x 3; face: 1 outwards from the axis, -1 inwards, 0 as given
        a, b = pts.shape[:2]; f = []
        for i in range(a - 1):
            for j in range(b if wrap else b - 1): k = (j + 1) % b; f += [(i * b + j, i * b + k, (i + 1) * b + k), (i * b + j, (i + 1) * b + k, (i + 1) * b + j)]
        v = pts.reshape(-1, 3); f = np.array(f); c = pts.mean(1); c = np.repeat(c[:, None], b, 1).reshape(-1, 3); n = np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]])
        if face and (n * (v - c)[f].mean(1)).sum() * face < 0: f = f[:, ::-1]
        s.add(v, f)
    def tube(s, P, r, n=10, flat=1.):
        P = np.array(P, float); r = np.broadcast_to(np.array(r, float), (len(P),)); rows = []; up = np.array([.13, .2, .97])
        for i in range(len(P)): d = P[min(i + 1, len(P) - 1)] - P[max(i - 1, 0)]; d = d / np.linalg.norm(d); a = np.cross(up, d); a /= np.linalg.norm(a); b = np.cross(d, a); t = np.arange(n) / n * 2 * np.pi; rows.append(P[i] + r[i] * (np.cos(t)[:, None] * a + flat * np.sin(t)[:, None] * b))
        e = lambda q: np.repeat(q[None], n, 0); s.grid(np.stack([e(P[0])] + rows + [e(P[-1])])[:, ::-1], True)
    def ball(s, c, r, R=np.eye(3), n=14):
        t = np.arange(n) / n * 2 * np.pi; a = np.linspace(0, np.pi, 9); s.grid(np.stack([np.array(c) + (np.stack([np.sin(x) * np.cos(t), np.full(n, np.cos(x)), np.sin(x) * np.sin(t)], 1) * r) @ R.T for x in a])[:, ::1], True)
    def lathe(s, c, prof, R=np.eye(3), n=24, sq=(1, 1), fold=0, k=9, seed=0):
        t = np.arange(n) / n * 2 * np.pi; s.grid(np.stack([np.array(c) + np.stack([r * sq[0] * np.cos(t) * (1 + fold * i / len(prof) * np.sin(k * t + seed)), np.full(n, y), r * sq[1] * np.sin(t) * (1 + fold * i / len(prof) * np.sin(k * t + seed))], 1) @ R.T for i, (r, y) in enumerate(prof)]), True)
    def box(s, c, d, R=np.eye(3)):
        q = np.array([[x, y, z] for x in (-.5, .5) for y in (-.5, .5) for z in (-.5, .5)]) * d; F = [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)]
        for f in F: s.add(q[list(f)] @ R.T + c, [(0, 1, 2), (0, 2, 3)])
def coat(m, j, y0, y1, r0, r1, gap=.5, back=0., sq=.78, folds=7, R=None, n=110, fd=.05):  # open skirt of a coat, both sides
    c = (j['upperleg01.L'] + j['upperleg01.R']) / 2; R = np.eye(3) if R is None else R; t = np.linspace(gap, 2 * np.pi - gap, n); rows = []
    for u in np.linspace(0, 1, 16): r = r0 + (r1 - r0) * u ** .8; w = 1 + (.03 + fd * u) * np.sin(folds * t + .8 * np.sin(2 * t) + u) + fd * .5 * u * np.sin(folds * 2.3 * t + 2 * u); rows.append(np.stack([np.sin(t) * r * w, np.full(n, y0 + (y1 - y0) * u), np.cos(t) * r * sq * w - back * u + .02], 1) @ R.T + [c[0], 0, c[2]])
    G = np.stack(rows); m.grid(G); I = G.copy(); I[..., [0, 2]] = (I[..., [0, 2]] - c[[0, 2]]) * .955 + c[[0, 2]]; m.grid(I, face=-1); [m.grid(np.stack(q), face=0) for q in ([G[-1], I[-1]], [I[-1], G[-1]], [G[:, 0], I[:, 0]], [I[:, 0], G[:, 0]], [G[:, -1], I[:, -1]], [I[:, -1], G[:, -1]])]
def loin(m, j, drop=.20, r=.172):
    c = (j['upperleg01.L'] + j['upperleg01.R']) / 2; a = j['hipR']; t = np.arange(40) / 40 * 2 * np.pi; rows = []
    for u in np.linspace(0, 1, 7): f = 1 + .07 * np.sin(9 * t + 2 * u + np.sin(3 * t)) * (.3 + u) + .035 * np.sin(17 * t); rows.append((np.stack([np.sin(t) * r * (1 + .1 * u) * f, np.full(40, .10 - (drop + .1) * u - (.06 * np.sin(t + 1) + .02 * np.sin(5 * t)) * u), np.cos(t) * r * .92 * (1 + .1 * u) * f + .035], 1)) @ a.T + c)
    m.grid(np.stack(rows), True)
def dog(m, at, yaw, leap=0.):
    R = rot([0, 1, 0], yaw) @ rot([1, 0, 0], -leap); h = .42; dy = -min(0, (R @ np.array([.07, 0, .19 + leap * .5]))[1], (R @ np.array([.08, 0, -.32]))[1]); T = lambda *q: (R @ np.array(q)) + at + [0, dy, 0]
    m.tube([T(0, h - .02, -.34), T(0, h + .02, -.22), T(0, h, -.02), T(0, h + .02, .16), T(0, h + .10, .27), T(0, h + .21, .35)], [.055, .1, .088, .115, .085, .06], 14)
    m.ball(T(0, h + .25, .40), [.066, .066, .085], R); m.tube([T(0, h + .245, .42), T(0, h + .225, .56)], [.05, .028], 10); m.tube([T(0, h, -.34), T(0, h + .10, -.46), T(0, h + .24, -.50)], [.026, .018, .008], 8)
    for s in (-1, 1):
        m.tube([T(s * .035, h + .29, .37), T(s * .055, h + .38, .34)], [.026, .006], 8); g = leap
        m.tube([T(s * .06, h - .02, .17), T(s * .07, h - .22, .15 + g * .3), T(s * .07, 0, .19 + g * .5)], [.052, .028, .024], 9); m.tube([T(s * .06, h - .01, -.26), T(s * .08, h - .2, -.20), T(s * .08, h - .26, -.36), T(s * .08, 0, -.32)], [.07, .036, .024, .026], 9)
# ---- figures
def make(c):
    p = shape(c['sex'], c.get('age', .4), c.get('mus', 0), c.get('wei', 0), c.get('extra', {})); parts = []; gone = np.zeros(NV, bool); R, t, j = pose(p, c.get('pose', {})); layers = []
    for k in ('outfit', 'shoes', 'hair', 'hat'):
        if c.get(k): layers.append((k, cat({'outfit': 'outfits', 'shoes': 'shoes', 'hair': 'hair', 'hat': 'hats'}[k], c[k])['file']))
    got = []
    for k, f in layers:
        m, a, v, r, w = fit(f, p); gone[a['deleteVerts']] = True; ww = np.maximum(np.einsum('nk,nkb->nb', w, W[r]), 0); ww /= np.maximum(ww.sum(1, keepdims=True), 1e-6)
        if k == 'hat': ww[:] = 0; ww[:, BN.index('head')] = 1; v = (v - v.mean(0)) * c.get('hatS', [1, 1, 1]) + v.mean(0)
        got.append((v, ww, tris(a['faceSizes'], a['faceVerts'], a['faceVerts'])[0]))
    body = B['faceVerts'].reshape(-1, 4).astype(int); fm = ~(gone[body].all(1)) & (B['regions'][body] != 255).all(1); got.insert(0, (p, W, tris(np.full(len(body), 4), B['faceVerts'], B['faceVerts'], fm)[0]))
    m, a, v, r, w = fit('proxies/eyes_low-poly.pack', p); ww = np.maximum(np.einsum('nk,nkb->nb', w, W[r]), 0); got.append((v, ww / ww.sum(1, keepdims=True), tris(a['faceSizes'], a['faceVerts'], a['faceVerts'])[0]))
    P = [(np.einsum('nb,bij,nj->ni', ww, R, v) + ww @ t, f) for v, ww, f in got]
    q0 = np.concatenate([p[np.unique(got[0][2])]] + [g[0] for g in got[1:2]]); H = np.ptp(q0[:, 1]); sc = c['h'] / H; used = np.concatenate([x[np.unique(f)] for x, f in P]); lo = used[:, 1].min(); ctr = np.array([j['root'][0], lo, j['root'][2]])
    m = Mesh()
    for x, f in P: u, inv = np.unique(f, return_inverse=True); m.add((x[u] - ctr) * sc, inv.reshape(-1, 3))
    J = {k: (v if k.endswith('R') and np.ndim(v) == 2 or np.ndim(v) == 2 else (v - ctr) * sc) for k, v in j.items()}
    if c.get('props'): c['props'](m, J)
    return m, J
def save(id, m, J, J2={}):
    V = np.concatenate(m.v); F = np.concatenate(m.f)
    key = np.round(V * 2000).astype(int); _, first, inv = np.unique(key, axis=0, return_index=True, return_inverse=True); inv = inv.reshape(-1); V = V[first]; F = inv[F]; F = F[(F[:, 0] != F[:, 1]) & (F[:, 1] != F[:, 2]) & (F[:, 0] != F[:, 2])]
    n = np.zeros_like(V); fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]])
    for i in range(3): np.add.at(n, F[:, i], fn)
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    from scipy.spatial import cKDTree  # hollows: how much of the neighbourhood rises above the surface
    T = cKDTree(V); cav = np.zeros(len(V)); 
    for rad, k in ((.03, 24), (.1, 48)):
        d, ix = T.query(V, k=k, distance_upper_bound=rad); ok = np.isfinite(d); ix = np.where(ok, ix, 0); q = V[ix] - V[:, None]; e = np.einsum('nkj,nj->nk', q, n) / np.maximum(d, 1e-5) * ok; cav += np.where(ok.sum(1) > 1, (np.where(ok, e, 0)).sum(1) / np.maximum(ok.sum(1) - 1, 1), 0)
    a = np.clip(.5 + cav * 1.1, 0, 1); json.dump(dict(id=id, nv=len(V), ni=int(F.size), lo=V.min(0).round(3).tolist(), hi=V.max(0).round(3).tolist(), j={k: np.round(v, 3).tolist() for k, v in J.items() if np.ndim(v) == 1 and k in ('grip.L', 'grip.R', 'top', 'root')}), open(OUTD + '/' + id + '.json', 'w'))
    open(OUTD + '/' + id + '.raw', 'wb').write(V.astype('<f4').tobytes() + n.astype('<f4').tobytes() + a.astype('<f4').tobytes() + F.astype('<u4').tobytes()); print(id, len(V), len(F), V.min(0).round(2), V.max(0).round(2))
SIT = {'ul.L': [.16, -.08, 1], 'ul.R': [-.16, -.08, 1], 'll.L': [.04, -1, .06], 'll.R': [-.04, -1, -.12]}
MAN = dict(sex='male')
def p_larios(m, j):
    coat(m, j, j['spine05'][1] + .02, j['lowerleg01.L'][1] - .10, .178, .235, .42, .04); g = j['grip.R']; m.tube([g + [.02, .03, -.03], g + [-.06, -.02, .16]], [.028, .028], 10); m.tube([g + [-.02, .03, .0], g + [-.09, .03, .13]], [.022, .022], 10)
def p_trabajo(m, j):
    loin(m, j); g = j['grip.R']; s = j['shoulder01.R'] + [-.02, .125, .0]; d = (s - g) / np.linalg.norm(s - g); e = s + d * .42; m.tube([g - d * .22, g, s, e], [.03, .027, .027, .032], 10)
    x = np.array([-.35, .1, .93]); x = x - d * (x @ d); x /= np.linalg.norm(x); m.tube([e + x * .33 - d * .10, e + x * .16 - d * .02, e, e - x * .15 - d * .03, e - x * .29 - d * .12], [.008, .03, .042, .034, .02], 8)
    h = j['top']; r = np.random.default_rng(4)
    for i in range(44): a = i / 22 * np.pi; q = j['head'] + j['headR'] @ np.array([np.sin(a) * .098, .135 + r.uniform(-.02, .025), np.cos(a) * .118 + .02]); m.ball(q, [.026, .011, .017], eul([r.uniform(-1, 1), a, r.uniform(-1, 1)]), 7)
def p_caridad(m, j): coat(m, j, j['spine05'][1] + .07, .015, .148, .25, 0.001, .03, .92, 11, fd=.085)
def p_cenachero(m, j):
    for s, k in ((1, 'L'), (-1, 'R')):
        a = j['lowerarm01.' + k] + [s * .03, .03, 0]; c = np.array([a[0] + s * .10, a[1] - .52, a[2] + .02]); m.lathe(c, [(0, -.055), (.19, -.05), (.245, .0), (.25, .035), (.225, .035), (.2, -.01), (0, -.01)], n=22)
        for t in range(4): q = np.array([np.cos(t * np.pi / 2 + .6) * .235, .03, np.sin(t * np.pi / 2 + .6) * .235]); m.tube([a, c + q], [.009, .009], 5)
        for i in range(9): u = i * 2.4; m.ball(c + [np.cos(u) * .1 * (i % 3 + .3) / 1.6, .012, np.sin(u) * .1 * (i % 3 + .3) / 1.6], [.075, .014, .02], eul([0, u, 0]), 7)
def p_bizna(m, j):
    a = j['grip.L']; b = a + [.10, .26, .05]; m.tube([a - [.05, .2, .02], a, b], [.02, .024, .035], 8); m.ball(b + [.02, .06, 0], [.14, .15, .035], eul([0, .3, -.3]))
    r = np.random.default_rng(2)
    for i in range(15): d = np.array([np.sin(i * 1.3) * .17, .04 + .16 * abs(np.cos(i * .9)), np.cos(i * 2.1) * .12]); q = b + [.02, .06, 0] + d; m.tube([b + [0, .04, 0], q], [.006, .006], 5); m.ball(q, [.044] * 3, n=9)
def p_benitez(m, j):
    c = j['head'] + j['headR'] @ np.array([0, .128, .012]); R = j['headR']; m.lathe(c, [(.104, -.045), (.108, .03), (.115, .055), (0, .07)], R, 20, (1, 1.12)); m.ball(c + R @ np.array([0, -.04, .125]), [.075, .012, .06], R); g = j['grip.L']; m.tube([g + [0, .06, .05], g + [0, -.62, -.16]], [.017, .012], 8); s = j['spine05'][1]; c = j['spine05']; m.lathe([c[0], s + .02, c[2] + .01], [(.168, -.03), (.176, -.03), (.176, .03), (.168, .03)], n=26, sq=(1, .76)); m.tube([j['shoulder01.L'] + [-.02, .06, .09], (j['shoulder01.L'] + j['spine05']) / 2 + [-.03, -.02, .155], c + [-.14, .0, .09]], [.016] * 3, 6, .5)
def p_picasso(m, j): g = (j['grip.L'] + j['grip.R']) / 2; m.box(g + [.0, -.02, .05], [.24, .018, .18], eul([.25, 0, 0])); m.tube([j['grip.R'] + [.0, -.01, .0], j['grip.R'] + [.03, .13, .03]], [.007, .006], 6)
def p_andersen(m, j):
    R = j['headR']; c = j['head'] + R @ np.array([0, .118, .012]); m.lathe(c, [(.10, 0), (.165, -.004), (.168, .008), (.112, .016), (.104, .1), (.112, .225), (.112, .235), (0, .238)], R, 26, (1, 1.12)); g = j['grip.R']; m.box(g + [-.02, -.01, .03], [.13, .03, .17], eul([0, .3, 0]))
def p_gabirol(m, j):
    coat(m, j, j['spine02'][1] - .02, .015, .185, .255, .02, .03, .86, 9, fd=.07); R = j['headR']; c = j['head'] + R @ np.array([0, .10, .0]); m.ball(c + [0, .035, 0], [.108, .085, .122], R)
    for i in range(6): a = np.linspace(0, 2 * np.pi, 25); m.tube(np.stack([c + R @ np.array([np.sin(x) * .112, -.005 + i * .02 + .02 * np.sin(x + i * 1.1), np.cos(x) * .128]) * (1 - .035 * i) for x in a]), .019, 7)
    m.box(j['grip.L'] + [-.05, .03, .06], [.2, .27, .045], eul([.2, .2, .1])); m.lathe(j['head'] + R @ np.array([0, -.03, .085]), [(.06, .035), (.06, 0), (.04, -.07), (.008, -.15)], R, 14, (1, .7), .15, 5)
def p_acteon(m, j):
    loin(m, j, .14, .185); dog(m, np.array([.62, 0, .02]), -1.75); dog(m, np.array([-.36, .02, -.28]), .9, .5); dog(m, np.array([-.02, 0, -.62]), .2, .55)
def p_canovas(m, j): coat(m, j, j['spine05'][1] + .05, j['foot.L'][1] + .16, .185, .235, .22, .0, .85, 5)
FIG = [
 dict(id='larios', sex='male', h=1.8, age=.6, wei=.25, outfit='toigo_suit_with_dinner_jacket', shoes='shoes02', hair='short04', props=p_larios, pose={'ul.L': [.1, -1, .16], 'll.L': [.02, -1, .02], 'ul.R': [-.04, -1, -.02], 'ua.L': [.45, -1, -.28], 'la.L': [-.62, -.35, .55], 'ua.R': [-.24, -1, -.12], 'la.R': [-.12, -.8, .45], 'spine02': [-.03, .05, 0], 'neck01': [.02, .16, 0], 'curl.R': 1.4}),
 dict(id='trabajo', sex='male', h=1.85, age=.1, mus=.75, wei=-.1, hair='short02', props=p_trabajo, pose={'ul.L': [.20, -1, .22], 'll.L': [.05, -1, -.22], 'ul.R': [-.02, -1, -.02], 'll.R': [-.01, -1, -.02], 'root': [0, 0, -.05], 'spine04': [0, .04, .08], 'ua.R': [-.62, -.8, .25], 'la.R': [.16, -.15, .92], 'ua.L': [.42, -1, -.1], 'la.L': [.10, -1, .12], 'neck01': [0, -.12, 0], 'head': [0, -.12, .04], 'curl.R': 1.7}),
 dict(id='caridad', sex='female', h=1.7, age=.2, outfit='wdg_mycenaean_tunic', hair='rehmanpolanski_hair_bun_brown', props=p_caridad, pose={'ul.L': [.12, -1, .2], 'll.L': [.03, -1, -.1], 'ul.R': [-.03, -1, 0], 'ua.L': [.35, .55, .6], 'la.L': [-.1, .9, .3], 'ua.R': [-.3, -.6, .6], 'la.R': [.35, .35, .8], 'spine02': [-.08, .1, 0], 'neck01': [-.2, .15, 0], 'head': [-.15, .1, 0]}),
 dict(id='nino', sex='male', h=1.0, age=0, mus=-.5, hair='short03', props=lambda m, j: loin(m, j, .1, .12), pose={'ua.L': [.5, .7, .3], 'la.L': [.1, .8, .5], 'ua.R': [-.5, -.5, .6], 'la.R': [.1, .1, 1], 'ul.L': [.2, -.8, .5], 'll.L': [0, -1, -.4], 'head': [-.1, 0, .1]}),
 dict(id='gracia', sex='female', h=1.72, age=.1, outfit='wdg_mycenaean_tunic', hair='rehmanpolanski_hair_bun_brown', props=p_caridad, pose={'ul.L': [.1, -1, .16], 'll.L': [.02, -1, -.12], 'ua.L': [.75, -.45, -.1], 'la.L': [.6, -.3, .3], 'ua.R': [-.75, -.35, -.1], 'la.R': [-.55, .1, .5], 'root': [0, 0, .05], 'neck01': [.1, .2, 0]}),
 dict(id='picasso', sex='male', h=1.63, age=.95, wei=.35, outfit='male_casualsuit06', shoes='shoes02', props=p_picasso, pose={**SIT, 'spine04': [.08, 0, 0], 'ua.L': [.28, -1, .18], 'la.L': [-.42, -.25, .8], 'ua.R': [-.28, -1, .15], 'la.R': [.42, -.18, .8], 'neck01': [.02, .12, 0], 'curl.R': 1.3, 'ul.L': [.3, -.08, 1], 'ul.R': [-.24, -.08, 1]}),
 dict(id='andersen', sex='male', h=1.85, age=.6, wei=-.2, outfit='toigo_suit_with_dinner_jacket', shoes='shoes02', hair='short04', props=p_andersen, pose={**SIT, 'ua.L': [.3, -1, .12], 'la.L': [-.08, -.35, .9], 'ua.R': [-.45, -1, -.12], 'la.R': [-.14, -.55, .75], 'neck01': [.0, -.16, 0]}),
 dict(id='cenachero', sex='male', h=1.8, age=.15, mus=.2, wei=-.25, outfit='male_casualsuit06', hat='fedora01', hatS=[1.32, .92, 1.3], hair='short02', props=p_cenachero, pose={'ul.L': [.16, -1, .28], 'll.L': [.05, -1, -.1], 'ul.R': [-.04, -1, -.03], 'ua.L': [.78, -.72, -.42], 'la.L': [-.82, -.42, .42], 'ua.R': [-.78, -.72, -.42], 'la.R': [.82, -.42, .42], 'spine02': [-.1, 0, 0], 'neck01': [0, .3, 0], 'head': [-.06, .25, 0]}),
 dict(id='bizna', sex='male', h=1.8, age=.15, mus=.15, wei=-.2, outfit='male_casualsuit06', shoes='shoes03', hair='short02', props=p_bizna, pose={'ul.L': [.12, -1, .12], 'ua.R': [-.85, .12, .35], 'la.R': [.95, .3, -.02], 'curl.R': .7, 'ua.L': [.4, -.9, .2], 'la.L': [.1, .12, 1], 'spine02': [-.12, 0, 0], 'neck01': [-.16, -.06, 0], 'head': [-.14, -.1, 0]}),
 dict(id='benitez', sex='male', h=1.8, age=.3, outfit='toigo_male_double-breasted_suit', shoes='shoes06', props=p_benitez, pose={'ul.L': [.12, -1, .1], 'ua.L': [.3, -1, .0], 'la.L': [.05, -.75, .6], 'curl.L': 1.6, 'ua.R': [-.42, -1, -.15], 'la.R': [.55, -.35, .5], 'neck01': [0, .1, 0]}),
 dict(id='canovas', sex='male', h=1.85, age=.7, wei=-.1, outfit='toigo_male_double-breasted_suit', shoes='shoes02', hair='short03', props=p_canovas, pose={'ua.L': [.3, -1, -.42], 'la.L': [-.62, -.6, -.35], 'ua.R': [-.3, -1, -.42], 'la.R': [.62, -.52, -.42], 'spine04': [.07, 0, 0], 'neck01': [.16, .2, 0], 'head': [.05, .12, 0], 'ul.L': [.05, -1, .04], 'ul.R': [-.05, -1, .0]}),
 dict(id='gabirol', sex='male', h=1.75, age=.8, wei=-.2, outfit='mindfront_kimono', shoes='shoes03', props=p_gabirol, pose={'ua.R': [-.22, -.9, .4], 'la.R': [.42, .72, .5], 'ua.L': [.22, -1, .12], 'la.L': [-.55, -.05, .75], 'neck01': [.2, .08, 0], 'head': [.12, .05, 0], 'curl.R': 1.5}),
 dict(id='acteon', sex='male', h=1.62, age=.3, mus=.2, wei=.75, hair='short02', props=p_acteon, pose={'ua.L': [.85, .3, .25], 'la.L': [-.35, .55, .5], 'ua.R': [-.95, .12, .1], 'la.R': [-.75, .55, .1], 'hd.R': [-.5, 1, .1], 'curl.R': .1, 'ul.L': [.1, -1, .06], 'neck01': [0, -.3, 0], 'head': [-.05, -.35, 0]}),
 dict(id='rider', sex='male', h=1.74, age=.3, outfit='male_casualsuit05', shoes='shoes05', props=lambda m, j: (m.ball(j['head'] + j['headR'] @ np.array([0, .07, .02]), [.135, .15, .16], j['headR'], 20)), pose={'ul.L': [.2, -.28, 1], 'ul.R': [-.2, -.28, 1], 'll.L': [0, -1, .02], 'll.R': [0, -1, .02], 'spine04': [.1, 0, 0], 'ua.L': [.2, -.8, .75], 'la.L': [.12, -.05, 1], 'ua.R': [-.2, -.8, .75], 'la.R': [-.12, -.05, 1], 'curl.L': 1.6, 'curl.R': 1.6}),
]
A1 = dict(id='s1', sex='male', h=1.62, age=.2, mus=.3, wei=.7, hair='short02', props=lambda m, j: loin(m, j, .14, .185), pose={'ul.L': [.28, -1, .18], 'll.L': [.06, -1, -.25], 'ul.R': [-.2, -1, .12], 'll.R': [-.05, -1, -.18], 'spine04': [.18, 0, 0], 'spine02': [.12, -.1, 0], 'ua.L': [.35, -.55, .75], 'la.L': [-.75, -.05, .5], 'ua.R': [-.35, -.6, .7], 'la.R': [.75, .05, .5], 'neck01': [.1, .25, 0]})
A2 = dict(id='s2', sex='female', h=1.55, age=.1, wei=.7, hair='short01', outfit='wdg_mycenaean_tunic', props=lambda m, j: loin(m, j, .3, .19), pose={'ua.L': [.8, .15, .5], 'la.L': [.6, .3, .5], 'ua.R': [-.85, .15, -.3], 'la.R': [-.65, .35, -.2], 'curl.L': .1, 'curl.R': .1, 'ul.L': [.12, -.8, .55], 'll.L': [0, -1, -.35], 'ul.R': [-.1, -.95, .1], 'll.R': [0, -.8, -.7], 'spine04': [-.15, 0, 0]})
for c in FIG:
    if WANT is None or c['id'] in WANT: m, J = make(c); save(c['id'], m, J)
if WANT is None or 'sabinas' in WANT:  # one figure carries the other off across the body
    m, J = make(A1); q, _ = make(A2); V = np.concatenate(q.v); V = (V - [0, .85, 0]) @ (rot([0, 1, 0], .35) @ rot([0, 0, 1], 1.05) @ rot([0, 1, 0], -.5)).T + [.02, 1.0, .33]; m.add(V, np.concatenate(q.f)); save('sabinas', m, J)
