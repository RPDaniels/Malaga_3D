// Callejón Callao and the terraced square beside it, after the aerial photograph and the heights of the IGN: three level floors
// (about 30, 27 and 24 m) joined by two flights between planters. The map only has loose bits of path there, each at a height of its own
import { T, LITE, BOX } from './core.js';
import { Kit, kitMat } from './kit.js';
import { shrub, greenMat } from './street.js';
// s climbs along the square, t goes across it, towards the hill; metres from the middle of its lower end
const O = [-10.5, -409], U = [.4906, -.8714], V = [.8714, .4906], RY = -Math.atan2(V[1], V[0]);
const pt = (s, t) => [O[0] + U[0] * s + V[0] * t, O[1] + U[1] * s + V[1] * t], st = (x, z) => [(x - O[0]) * U[0] + (z - O[1]) * U[1], (x - O[0]) * V[0] + (z - O[1]) * V[1]];
const TOP = 29.8, MID = 26.9, LOW = 23.9, F1 = [26.4, 31.6], F2 = [12.2, 17.4], WAY = [-3.2, 4.2], FOOT = -1.7;
const inSquare = (x, z) => { const [s, t] = st(x, z); return s > -1.5 && s < 95 && t > -7 && t < (s > 51 ? 17 : s > 33 ? 8 : s > 18.7 ? 15.8 : 7); };
const inAlley = (x, z) => { const [s, t] = st(x, z); return s > -7.5 && s < 56 && t > -19 && t < -11.5; };
// what the map lays here and this file replaces: platforms, lines of the network, flights, and a hut drawn where the square is open
export const replaced = P => P.some(p => inSquare(p[0], p[1])) || P.every(p => inAlley(p[0], p[1]));
export const openSquare = (S, rings) => S.inPoly(rings, 14.3, -451.3);
export const PATHS = [[[60, -1], [F1[1] + 2, -1], [F1[0] - 1, -1], [F2[1] + 1, -1], [F2[0] - 2, -1], [-2.6, -1]].map(p => pt(...p)), [pt(22, -1), pt(24, 11), pt(30, 12)]];
const ALLEY = [[-6.9, 19.9], [0, 21], [6.1, 21.9], [12.2, 22.8], [18.2, 23.6], [24.4, 24.5], [29.3, 25.2], [35.4, 25.8], [43.5, 26.3], [51.5, 26.9], [54.5, 26.9]];
const alley = s => { let i = 1; while (i < ALLEY.length - 1 && ALLEY[i][0] < s) i++; const [a, p] = ALLEY[i - 1], [b, q] = ALLEY[i]; return p + (q - p) * (s - a) / (b - a); };
// the ground between the roadway and the houses takes the height of the roadway in front of it, level before the steps, and the mouth of the alley climbs evenly from there
function grade(S) {
  const cut = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a))), road = Array.from({ length: 33 }, (_, i) => S.raw(...pt(-5.4, i - 22))), at = t => { const v = Math.max(0, Math.min(31.99, t + 22)), i = v | 0; return road[i] + (road[i + 1] - road[i]) * (v - i); }, V = S.D.landV, F = S.fh, N = S.NX, foot = (at(WAY[0]) + at((WAY[0] + WAY[1]) / 2) + at(WAY[1])) / 3;
  const level = (x, z, y) => { const [s, t] = st(x, z); if (s < -4.6 || s > 8 || t < -21 || t > 8.4 || t > -10.2 && s > 1) return y; const r = at(t), g = t < -10.2 ? r + (alley(s) - r) * cut(s, -2.5, 4) : r + (foot - r) * cut(s, -4.4, -2.4) * cut(t, WAY[0] - 2.6, WAY[0] - .6) * (1 - cut(t, WAY[1] + .6, WAY[1] + 2.6)), w = cut(t, -21, -19) * (1 - cut(t, 6.4, 8.4)); return y + (g * 64 - y) * w; };
  for (let i = 0; i < V.length; i += 3) V[i + 1] = level(V[i] / 16, V[i + 2] / 16, V[i + 1]);
  for (let k = 0; k < S.fi.length; k++) { const o = S.fi[k]; if (o < 0) continue; const x = BOX.x0 + k % N * S.C, z = BOX.z0 + Math.floor(k / N) * S.C; if (x < -50 || x > 20 || z < -430 || z > -380) continue; for (let b = 0; b < 6; b++) for (let a = 0; a < 6; a++) F[o + b * 6 + a] = level(x + a * S.C / 5, z + b * S.C / 5, F[o + b * 6 + a]); }
}
// strips of floor, [s, from t, to t, height] at each point; they run on under the houses, so that no sliver of bank shows along the walls
export function layCallao(S) {
  grade(S);
  const low = (s, a, b) => { let y = 0, n = 0; for (let t = a; t <= b; t += .5) { y += S.raw(...pt(s, t)); n++; } return y / n; }, R = S.rib, lay = Q => { const P = Q.map(([s, , , y]) => [...pt(s, 0), y]); R.put(P, Q.map(([s, a, b]) => [pt(s, b), pt(s, a)]), (Q[0][2] - Q[0][1]) / 2); };
  const foot = low(FOOT - .3, WAY[0] + .5, WAY[1] - .5), d = LOW - foot, n = d > .25 ? Math.round(d / .165) : 0, up = FOOT + n * .3, far = low(95.5, -3, 3);
  lay([[F1[1], -8, 8.7, TOP], [51.3, -8, 8.7, TOP]]); lay([[51.3, -8, 18.5, TOP], [90, -8, 18.5, TOP], [95, -8, 18.5, Math.abs(far - TOP) < .6 ? far : TOP]]);
  lay([[F1[0], -8, 7, MID], [F1[1], -8, 7, TOP]]); lay([[F2[1], -8, 7, MID], [F1[0], -8, 7, MID]]); lay([[18.5, 7, 17.3, MID], [34, 7, 17.3, MID]]);
  lay([[F2[0], -8.5, 8, LOW], [F2[1], -8.5, 8, MID]]); lay([[Math.max(up, 1.8), -8.5, 8, LOW], [F2[0], -8.5, 8, LOW]]);
  if (n) { lay([[FOOT, ...WAY, foot], [up, ...WAY, LOW]]); for (const q of [[-8, WAY[0]], [WAY[1], 6.3]]) lay([[FOOT, ...q, LOW], [up, ...q, LOW]]); } if (up < 1.8) lay([[up, -8, 6.3, n ? LOW : foot], [1.8, -8, 6.3, LOW]]);
  lay([[4, -19.6, -11.6, alley(4)], ...ALLEY.filter(q => q[0] > 4).map(([s, h]) => [s, -19.6, -11.6, h])]);
  S.callao = { foot, up, n };
}
const STONE = '#c9bda6', NOSE = '#e6dcc8', RISE = '#a99b85', CAP = '#ddd3bf', EARTH = '#5d4a35', BAND = '#a58f7e', IRON = '#2b2f31';
export function callao(scene, S) {
  const K = new Kit(), D = new Kit(), { foot, up, n: nf } = S.callao; K.full = D.full = true;
  const box = (k, s0, s1, t0, t1, y0, y1, col) => { const [x, z] = pt((s0 + s1) / 2, (t0 + t1) / 2); k.box(x, y0, z, t1 - t0, y1 - y0, s1 - s0, col, RY, k === D ? -1 : 0); }, ring = (s0, s1, t0, t1) => [[pt(s0, t0), pt(s1, t0), pt(s1, t1), pt(s0, t1)]];
  const flight = (sa, sb, ya, yb, n) => { const d = (sb - sa) / n, r = (yb - ya) / n; for (let i = 0; i < n; i++) { const a = sa + d * i, y = ya + r * (i + 1) + .012; box(K, a, a + d, ...WAY, y - r - .4, y - .045, RISE); box(K, a + .05, a + d + .02, ...WAY, y - .045, y - .002, STONE); box(K, a - .02, a + .06, ...WAY, y - .045, y, NOSE); S.solid(ring(a, a + d, ...WAY), -50, y); }
    // the handrail in the middle
    const m = (WAY[0] + WAY[1]) / 2, P = [[sa - .25, ya], [sa + d / 2, ya + r], [sb - d / 2, yb], [sb + .35, yb]].map(([s, y]) => { const [x, z] = pt(s, m); return [x, y, z]; }); for (const h of [.5, .92]) for (let i = 1; i < 4; i++) K.bar([P[i - 1][0], P[i - 1][1] + h, P[i - 1][2]], [P[i][0], P[i][1] + h, P[i][2]], h > .6 ? .028 : .016, IRON, -1); for (const p of [P[0], P[1], P[2], P[3]]) K.bar([p[0], p[1] - .1, p[2]], [p[0], p[1] + .92, p[2]], .022, IRON, -1); S.seg(P[0][0], P[0][2], P[3][0], P[3][2], .05, yb + .92, ya - .2); };
  flight(...F1, MID, TOP, 17); flight(...F2, LOW, MID, 18); if (nf) flight(FOOT, up, foot, LOW, nf);
  if (nf) for (const [a, b] of [[-6.6, WAY[0] - .1], [WAY[1] + .1, 6.2]]) { // a railing where the lower floor stands over the pavement
    const m = Math.max(2, Math.round((b - a) / 1.2)), q = i => pt(FOOT + .1, a + (b - a) * i / m); for (let i = 0; i <= m; i++) { const [x, z] = q(i); K.bar([x, LOW - .1, z], [x, LOW + .95, z], .02, IRON, -1); if (i) { const [u, v] = q(i - 1); for (const h of [.35, .65, .95]) K.bar([u, LOW + h, v], [x, LOW + h, z], h > .9 ? .026 : .014, IRON, -1); } } S.seg(...q(0), ...q(m), .05, LOW + .95, LOW - .2); }
  // planters: stone walls with a coping, earth and bushes
  const beds = [[], []], rnd = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5; return v - Math.floor(v); };
  const bed = (s0, s1, t0, t1, y0, y1) => { const w = .24; box(K, s0, s1, t0, t1, y0 - .3, y1 - .09, STONE); for (const q of [[s0, s0 + w, t0, t1], [s1 - w, s1, t0, t1], [s0 + w, s1 - w, t0, t0 + w], [s0 + w, s1 - w, t1 - w, t1]]) { const e = .04; box(K, q[0] - (q[0] === s0 ? e : 0), q[1] + (q[1] === s1 ? e : 0), q[2] - (q[2] === t0 ? e : 0), q[3] + (q[3] === t1 ? e : 0), y1 - .09, y1, CAP); } box(D, s0 + w, s1 - w, t0 + w, t1 - w, y1 - .1, y1 - .05, EARTH); S.solid(ring(s0, s1, t0, t1), -50, y1);
    const a = Math.max(1, Math.round((s1 - s0 - .7) / .85)), b = Math.max(1, Math.round((t1 - t0 - .7) / .85)); for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const q = rnd(s0 + i, t0 + j); beds[q < .74 ? 0 : 1].push([...pt(s0 + .35 + (s1 - s0 - .7) * (i + .5) / a + (q - .5) * .2, t0 + .35 + (t1 - t0 - .7) * (j + .5) / b), y1 - .12, .72 + .4 * rnd(t0 + j, s1 + i), q * 6]); } };
  for (const [[a, b], y0, y1] of [[F1, MID, TOP], [F2, LOW, MID]]) { const m = (a + b) / 2, h = (y0 + y1) / 2; for (const [t0, t1] of [[a > 20 ? -5.75 : -6.3, WAY[0]], [WAY[1], a > 20 ? 7.4 : 6.75]]) { bed(a, m, t0, t1, y0, h + .45); bed(m, b, t0, t1, h, y1 + .42); } }
  bed(Math.max(up + 1.6, 3), 5.6, 2.4, 5.1, LOW, LOW + .5); bed(7.2, 10, 2.4, 5.1, LOW, LOW + .5);
  // where the upper floor stands over the corner of the middle one: a parapet
  { const t = 7, y = TOP; box(K, F1[1], 33.2, t, t + .4, MID - .3, y + .95, STONE); box(K, F1[1] - .03, 33.2, t - .04, t + .44, y + .95, y + 1.04, CAP); const a = pt(F1[1], t + .11), b = pt(33.2, t + .11); S.seg(...a, ...b, .11, y + 1.04, MID - 1); }
  // bands of darker stone let into the paving, one rectangle inside another
  const inlay = (s0, s1, t0, t1, y, n) => { for (let i = 0; i < n; i++) { const e = i * 1.15, w = .3, a = s0 + e, b = s1 - e, c = t0 + e, d = t1 - e; if (b - a < 1 || d - c < 1) break; for (const q of [[a, a + w, c, d], [b - w, b, c, d], [a + w, b - w, c, c + w], [a + w, b - w, d - w, d]]) box(D, ...q, y - .05, y + .008, BAND); } };
  inlay(34, 49.5, -3.6, 5.6, TOP, 3); inlay(20.2, 31, 8.4, 14.4, MID, 3); inlay(18.6, 25.2, -4.6, 5.4, MID, 2); for (const t of [-3.6, 7.6]) { inlay(54, 65.5, t, t + 7.4, TOP, 3); inlay(78.5, 89, t, t + 7.4, TOP, 3); }
  const mat = kitMat(.2, {}, .02), a = K.mesh(mat), b = D.mesh(kitMat(.2, { polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, .0)); scene.add(a, b); b.castShadow = false;
  // bushes, coarse from afar
  const M = new T.Matrix4(), Q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), G = greenMat(), [cx, cz] = pt(16, 0), near = [], away = []; beds.forEach((l, i) => { if (!l.length) return; for (const f of [0, 1]) { const o = new T.InstancedMesh(shrub(i ? 3 : 0, (r => () => (r = r * 16807 % 2147483647) / 2147483647)(97 + i), f), G, l.length); l.forEach(([x, z, y, c, r], j) => { M.compose(new T.Vector3(x, y, z), Q.setFromAxisAngle(Y, r), new T.Vector3(c, c, c)); o.setMatrixAt(j, M); }); o.computeBoundingSphere(); o.receiveShadow = true; o.castShadow = !LITE && !f; scene.add(o); (f ? away : near).push(o); } });
  const lod = o => { o.onBeforeRender = (r, s, cam) => { const d = Math.hypot(cam.position.x - cx, cam.position.z - cz, cam.position.y - 27) > (LITE ? 30 : 60); for (const q of near) q.visible = !d; for (const q of away) q.visible = d; }; }; for (const o of away) o.visible = false; if (a.isMesh) { const f = a.onBeforeRender; lod(a); const g = a.onBeforeRender; a.onBeforeRender = (...q) => { f(...q); g(...q); }; } else for (const m of a.children) lod(m);
}
