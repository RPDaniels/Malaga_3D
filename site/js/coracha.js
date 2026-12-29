// The little tunnel of Mundo Nuevo: the drive that climbs from the Aduana goes under the walls of the Coracha and comes out over the Plaza de la Merced.
// Line and length from the map; the mouths, a round arch of pale and brown stones in a rough stone face between sloping walls, after street-level photographs
import { T, lam } from './core.js';
import { Kit, kitMat } from './kit.js';
import { NEW } from './pit.js';
import { sheet, join, steps } from './tunnel.js';
import { NOTREE } from './muelle.js';
export const CORACHA_SIGNS = [[-16, -276, 9, 'Mirador de la Alcazaba', 'Pasarela de acero cortén en la ladera, sobre el teatro romano. Se sube por las escaleras que salen junto a la calle Alcazabilla.'], [...NEW.at(0).slice(0, 2), 11, 'Túnel de Mundo Nuevo', 'Pasa bajo la muralla de la Coracha y baja por el paseo de Don Juan Temboury hasta la Aduana.'], [...NEW.at(55).slice(0, 2), 11, 'Túnel de Mundo Nuevo', 'Pasa bajo la muralla de la Coracha. Al otro lado, la calle Mundo Nuevo baja hacia la plaza de la Merced.']];
const { W, road: R, walk: C, a: A, b: B, s0, s1, floor, vault, at } = NEW, STONE = ['#b39c78', '#a99170', '#bba583', '#b0987a'], CAP = '#cdbb98';
export function newTunnel(scene, S) {
  const OUT = new Kit(), IN = new Kit(), pt = (s, t, y) => { const p = at(s, t); return [p[0], y, p[1]]; }, gr = (s, t) => { const p = at(s, t); return S.raw(p[0], p[1]); }, pick = (i, j) => STONE[(i * 7 + j * 3 + (i * j) % 5) % 4];
  const deck = (K, a, b) => { const L = steps(a, b, 2), f = (s, t) => { if (s >= A && s <= B) return floor(s); const p = at(s, t); return S.h(p[0], p[1]) - (Math.abs(t) > R ? C * Math.min(1, Math.min(s - s0, s1 - s) / 1.5) : 0); };
    join(K, sheet(L.map(s => [-R, 0, R].map(t => pt(s, t, f(s, t * .99) + .014))), K === IN ? '#68686a' : '#77777a', 0));
    for (const q of [-1, 1]) { const e = s => Math.min(1, Math.max(.05, Math.min(s - s0, s1 - s) / 1.5)); join(K, sheet(L.map(s => [[R, 0], [R, 1], [R + .16, 1], [W + .03, 1]].map(([t, u]) => pt(s, q * t, f(s, q * R * .99) + .016 + u * C * e(s)))), (i, j) => j === 1 ? '#c9c2b4' : j ? '#a59c8d' : '#bdb6a8', 0)); } };
  deck(OUT, s0, A); deck(IN, A, B); deck(OUT, B, s1);
  { const n = 14, prof = [[-W, 0], [-W, 1.1], [-W, vault(W)]]; for (let i = 1; i < n; i++) { const t = -W * Math.cos(Math.PI * i / n); prof.push([t, vault(t)]); } prof.push([W, vault(W)], [W, 1.1], [W, 0]); const m = prof.length - 2;
    join(IN, sheet(steps(A - .1, B + .1, 2.2).map(s => prof.map(([t, y]) => pt(s, t, floor(s) + y))), (i, j) => j === 0 || j === m ? '#8f8b83' : i % 2 ? '#a8a49b' : '#a19d94', 0)); }
  for (let s = A + 4; s < B - 2; s += 9.6) for (const q of [-1, 1]) { const p = at(s, q * (W - .1)), r = Math.atan2(NEW.u[0], NEW.u[1]); IN.box(p[0], floor(s) + 2.3, p[1], .16, .34, .3, '#ffd9a0', r, 1); IN.box(p[0], floor(s) + 2.66, p[1], .24, .05, .4, '#3b3a36', r); }
  // the banks beside the open ends
  for (const [a, b] of [[s0, A - .1], [B + .1, s1]]) for (const q of [-1, 1]) { const L = steps(a, b, .8), G = L.map(s => Math.max(gr(s, q * (W + .5)), gr(s, q * (W + .15)))), F = L.map(s => floor(s)), i0 = L.findIndex((s, i) => G[i] - F[i] > .22); if (i0 < 0) continue; let i1 = L.length - 1; while (i1 > i0 && G[i1] - F[i1] <= .22) i1--; if (i1 <= i0) continue;
    const I = L.map((_, i) => i).slice(i0, i1 + 1), top = i => { const o = G.slice(Math.max(i0, i - 1), Math.min(i1, i + 1) + 1); return Math.max(G[i], o.reduce((x, y) => x + y) / o.length) + .28; };
    join(OUT, sheet(I.map(i => [[0, 0], [0, .5], [0, 1], [.42, 1], [.42, -1]].map(([d, u]) => pt(L[i], q * (W + d), u < 0 ? F[i] - .6 : F[i] - .4 * (u ? 0 : 1) + (top(i) - F[i]) * u))), (i, j) => j === 2 ? CAP : pick(i, j), 0)); for (const i of [i0, i1]) join(OUT, sheet([[pt(L[i], q * W, F[i] - .5), pt(L[i], q * W, top(i))], [pt(L[i], q * (W + .42), F[i] - .5), pt(L[i], q * (W + .42), top(i))]], STONE[0], 0));
    for (const i of I.slice(1)) { const p = pt(L[i - 1], q * (W + .21), 0), e = pt(L[i], q * (W + .21), 0); S.seg(p[0], p[2], e[0], e[2], .2, Math.max(top(i - 1), top(i))); } }
  // mouths: a face of rough stone under the wall, with an arch of brick
  const mouth = (s, d, deep) => { const p = at(s), F = floor(s), sh = new T.Shape(), tl = Math.max(F + 5.5, gr(s - d * .4, -d * (W + 1)) + .4), tr = Math.max(F + 5.5, gr(s - d * .4, d * (W + 1)) + .4), half = W + 1.5, hi = [d > 0 ? gr(s - 2.5, 4) : gr(s + 1.5, -4), d > 0 ? gr(s - 2.5, -4) : gr(s + 1.5, 4)], top = Math.max(F + 5.7, Math.min(F + 7.4, (hi[0] + hi[1]) / 2 + .5));
    OUT.push(p[0], F, p[1], Math.atan2(p[2] * d, p[3] * d)); sh.moveTo(-half, -1); sh.lineTo(-half, top - F); sh.lineTo(half, top - F); sh.lineTo(half, -1); sh.closePath(); const h = new T.Path(); const e = .04; h.moveTo(-W - e, -.98); for (let i = 0; i <= 20; i++) { const x = -W * Math.cos(Math.PI * i / 20); h.lineTo(x * (1 + e / W), vault(x) + e); } h.lineTo(W + e, -.98); h.closePath(); sh.holes.push(h);
    OUT.geo(new T.ExtrudeGeometry(sh, { depth: deep, bevelEnabled: false }), STONE[0], .12, 0, 0, -deep); const N = 15, Y0 = vault(W), RP = W + .36; for (let i = 0; i < N; i++) { const g = Math.PI * (i + .5) / N; OUT.geo(new T.BoxGeometry(Math.PI * RP / N - .02, .72, .18), i % 2 ? '#8d6047' : '#ddd3bf', .1, RP * Math.cos(g), Y0 + RP * Math.sin(g), .04, 0, 0, g - Math.PI / 2); }
    for (const q of [-1, 1]) for (let k = 0; k < 3; k++) OUT.box(q * (W + .36), k * .5, .04, .72, .48, .18, k % 2 ? '#ddd3bf' : '#8d6047', 0, .1); OUT.box(0, top - F, -deep / 2, 2 * half + .3, .22, deep + .3, CAP);
    OUT.pop();
    for (const q of [-1, 1]) { const x = at(s, q * (W + .1)), e = at(s, q * half); S.seg(x[0], x[1], e[0], e[1], .3, top); } };
  mouth(A, -1, 1.6); mouth(B, 1, 3.6); scene.add(OUT.mesh(kitMat(.45)));
  const [ea, eb] = [at(A), at(B)].map(p => `vec2(${p[0].toFixed(2)},${p[1].toFixed(2)})`);
  const o = IN.mesh(lam({ vertexColors: true, side: T.DoubleSide }, { vp: 'attribute float aE;varying float vE;varying vec3 vW;', v: 'vE=aE;vW=transformed;', fp: 'varying float vE;varying vec3 vW;', f: `{float day=1.-smoothstep(1.,17.,min(distance(vW.xz,${ea}),distance(vW.xz,${eb})));float n=texture2D(uNoise,vW.xz*.09+vW.y*.07).r;vec3 c=diffuseColor.rgb*(.72+.46*n);totalEmissiveRadiance+=vE>.5?diffuseColor.rgb*2.2:c*vec3(1.,.86,.66)*.5*mix(1.,.5,day*(1.-uNight));diffuseColor.rgb=c*mix(.06,.75,day);}` })); o.castShadow = true; scene.add(o);
  for (const s of [-3, 0, 3, 6, 9, 46, 49, 52, 55, 58]) NOTREE.push([...at(s).slice(0, 2), 5.6]);
}
// The look-out on the slope over the Roman theatre (OAM, 2010): folded weathering steel; its railing carries sheets with round holes, like the stair that climbs in a pierced box
const DECK = [-21.6, -14.4, -278.3, -271.6];
export const onDeck = (x, z, m = 0) => x > DECK[0] - m && x < DECK[1] + m && z > DECK[2] - m && z < DECK[3] + m;
// no hedge grows over the look-out and its paths, whose edges are steel
export const steelEdge = (x, z) => x > -25 && x < -9.5 && z > -293 && z < -269 || x > -37 && x < -12 && z > -314 && z < -296;
export function corten(scene, S) {
  const K = new Kit(), P = [], N = [], V = [], DK = '#5e3a24', RUST = '#7d4d2f', pane = (a, b, ya, yb, h0, h1, nx, nz, u0) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), q = [[a, ya + h0, 0, 0], [b, yb + h0, L, 0], [b, yb + h1, L, h1 - h0], [a, ya + h1, 0, h1 - h0]]; for (const i of [0, 1, 2, 0, 2, 3]) { const [p, y, u, v] = q[i]; P.push(p[0], y, p[1]); N.push(nx, 0, nz); V.push(u0 + u, v); } };
  let u = 0, last = null, n = 0;
  S.rib.edges((x, z) => S.base(x, z), (ax, az, bx, bz, ya, yb, ga, gb, sx, sz, way) => {
    if (way || onDeck((ax + bx) / 2, (az + bz) / 2, 3.1) || ax < -56 || ax > -8 || az < -319 || az > -268 || ya > 36.5) return; const mx = (ax + bx) / 2, mz = (az + bz) / 2, L = Math.hypot(bx - ax, bz - az); if (L < .05) return;
    const drop = (ya + yb) / 2 - Math.min(S.h(mx + sx * 1.3, mz + sz * 1.3), S.h(mx + sx * .5, mz + sz * .5)), box = ax < -23 && ax > -36 && az < -301 && ya < 27.9 && ya > 22.3; if (drop < .3 && !box && [.4, .9, 1.5, 2.2].some(d => Math.abs((S.rib.h(mx + sx * d, mz + sz * d) ?? 99) - ya) < 1.2)) return; if (S.top(mx + sx * .4, mz + sz * .4) > ya + 2.2 || [.2, .6, 1.1].some(d => Math.abs((S.rib.h(mx + sx * d, mz + sz * d) ?? 99) - ya) < .6)) return; // where another way joins, it stays open
    (box ? rail : fold)([ax + sx * .17, az + sz * .17], [bx + sx * .17, bz + sz * .17], ya, yb, sx, sz, box ? 2.5 : Math.min(1.02, .42 + Math.max(0, drop - .3) * 2)); });
  // the last platform, level with the path, and its benches
  { const [x0, x1, z0, z1] = DECK, Y = 35.42; for (let x = x0; x < x1 - .1; x += 1.2) for (let z = z0; z < z1 - .1; z += 1.12) K.box(x + .6, Y - .1, z + .56, 1.185, .1, 1.105, Math.round(x * 3 + z * 5) % 3 ? '#b3a58e' : '#a99b85'); K.box((x0 + x1) / 2, 30, (z0 + z1) / 2, x1 - x0 + .1, Y - 30.06, z1 - z0 + .1, RUST); S.solid([[[x0, z0], [x1, z0], [x1, z1], [x0, z1]]], -50, Y);
    const C = [[x1, z0], [x0, z0], [x0, z1], [x1 + 2.6, z1]]; for (let i = 1; i < 4; i++) { const [a, b] = [C[i - 1], C[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 1.1), sx = -(b[1] - a[1]) / L, sz = (b[0] - a[0]) / L; for (let k = 0; k < n; k++) { const q = t => [a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n], p = q(k), e = q(k + 1); rail(p, e, Y, Y, sx, sz, 1.08); } }
    for (const z of [z0 + 1.6, z1 - 1.6]) { K.box(x1 - 1.6, Y, z, 2.2, .42, .5, RUST); K.box(x1 - 1.6, Y + .42, z, 2.3, .06, .56, DK); S.solid([[[x1 - 2.7, z - .25], [x1 - .5, z - .25], [x1 - .5, z + .25], [x1 - 2.7, z + .25]]], -50, Y + .48); } }
  // the walk up is a trough of folded plate: solid sides that lean outwards, as in the photographs
  function fold(a, b, ya, yb, sx, sz, hi) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, ex = (b[0] - a[0]) / L, ez = (b[1] - a[1]) / L, C = [[0, -.4], [0, 0], [.29 * hi, hi], [.29 * hi + .1, hi], [.29 * hi + .1, hi - .1], [.12, -.4]], at = (p, y, k) => C.map(([d, h]) => [p[0] + sx * d + ex * k * Math.max(0, d) * .3, y + h, p[1] + sz * d + ez * k * Math.max(0, d) * .3]);
    join(K, sheet([at(a, ya, -1), at(b, yb, 1)], (i, j) => j === 2 ? '#94603d' : j > 2 ? DK : RUST, 0)); n++; S.seg(a[0], a[1], b[0], b[1], .1, Math.max(ya, yb) + hi, Math.min(ya, yb) - .5); }
  function rail(a, b, ya, yb, sx, sz, hi) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), r = Math.atan2(-(b[1] - a[1]), b[0] - a[0]); pane(a, b, ya, yb, .12, hi - .03, sx, sz, u);
    K.bar([a[0], ya + hi, a[1]], [b[0], yb + hi, b[1]], .035, DK, 0, 6); K.bar([a[0], ya + .1, a[1]], [b[0], yb + .1, b[1]], .03, DK, 0, 4); if (!last || Math.hypot(last[0] - a[0], last[1] - a[1]) > 1.05) { last = a; K.box(a[0] + sx * .05, ya - .35, a[1] + sz * .05, .07, hi + .33, .1, RUST, r); } u += L; n++; S.seg(a[0], a[1], b[0], b[1], .08, Math.max(ya, yb) + hi, Math.min(ya, yb) - .5); }
  if (!n) return; S.corten = n; K.full = true; scene.add(K.mesh(kitMat(.4, {}, .02))); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aP', new T.Float32BufferAttribute(V, 2));
  const m = new T.Mesh(g, lam({ color: 0x86522f, side: T.DoubleSide }, { vp: 'attribute vec2 aP;varying vec2 vP;varying vec3 vW;', v: 'vP=aP;vW=transformed;', fp: 'varying vec2 vP;varying vec3 vW;', f: `{vec2 g=vP/.105;vec2 c=floor(g);float w=max(fwidth(g.x),fwidth(g.y)),h=fract(sin(dot(c,vec2(12.9898,78.233)))*43758.5453),r=.16+.22*h,d=length(fract(g)-.5);float n=texture2D(uNoise,vP*.21).r,k=texture2D(uNoise,vP*.9).a;if(w<.45){if(d<r)discard;}else diffuseColor.rgb*=.8;diffuseColor.rgb*=.62+.55*n+.25*(k-.5);totalEmissiveRadiance+=diffuseColor.rgb*uNight*vec3(1.,.64,.32)*.35;}` })); m.castShadow = m.receiveShadow = true; scene.add(m);
}
