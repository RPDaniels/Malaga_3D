// Auditorio Eduardo Ocón, in the Paseo del Parque: the concrete arch with its forked feet, the thin roof hung from it, the gulls, the stage and the benches, after photographs and the aerial view
import { T, LITE } from './core.js';
import { Kit, kitMat } from './kit.js';
// own axes: s along the arch (to the west), t towards the audience
const C = [44.5, -16], X = [-.9475, .32], Z = [-.32, -.9475], RY = Math.atan2(Z[0], Z[1]), W = (s, t) => [C[0] + X[0] * s + Z[0] * t, C[1] + X[1] * s + Z[1] * t], loc = (x, z) => [(x - C[0]) * X[0] + (z - C[1]) * X[1], (x - C[0]) * Z[0] + (z - C[1]) * Z[1]];
const px = (a, b) => [44.6 + (a - 605) * .05, -20 + (b - 454) * .05]; // read off the aerial view
const FLOOR = [[19.3, -32], [34.6, -36.8], [44, -39.4], [52, -38.3], [57, -34], [57.8, -26.3], [57.6, -21.6], [55.2, -17.4], [50, -14], [38, -10.5], [31, -8.8], [28.6, -13.5], [28.1, -16.5]];
const HULL = [[12.7, .5], [8.6, 3.2], [4, 4.6], [-4, 4.6], [-8.6, 3.2], [-12.7, .5], [-12.5, -2.7], [-7.2, -6.6], [-3, -8.4], [3, -8.4], [7.2, -6.6], [12.5, -2.7]].map(p => W(...p));
const pip = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const p = r[i], q = r[j]; if (p[1] > z !== q[1] > z && x < (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]) + p[0]) c = !c; } return c; };
const gap = (r, x, z) => { if (pip(r, x, z)) return 0; let g = 99; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [a, b] = r[j], u = r[i][0] - a, v = r[i][1] - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); g = Math.min(g, Math.hypot(x - a - u * t, z - b - v * t)); } return g; };
const far = (x, z) => x < 5 || x > 72 || z < -52 || z > 8;
// is this spot, or something of radius r standing there, on the ground of the auditorium?
export const inOcon = (x, z, r = 0) => !far(x, z) && (gap(FLOOR, x, z) <= r || gap(HULL, x, z) <= r);
// a tree of kind k and scale c: its crown stays clear of the arch and the roof altogether, and not among the benches
const REACH = [3.6, 3.4, 3.2, 1.5, 1.05, 3.3, 4.8, 2.1];
export const treeOcon = (x, z, k, c, r = REACH[k] * c) => !far(x, z) && (gap(HULL, x, z) < r + .3 || gap(FLOOR, x, z) < 1);
// low hedges round the seats, in the steps of data/street.json
export const OCON_HEDGES = [[[18.9, -33], [34.4, -37.9]], [[18.4, -34.3], [34, -39.3]], [[19.6, -29.6], [23.4, -23.5], [27.2, -17.5]], [[58.5, -31.4], [58.6, -26.6]]].map(l => { let a = 0, b = 0; return l.flatMap(([x, z]) => { x = Math.round(x * 50); z = Math.round(z * 50); const o = [x - a, z - b]; a = x; b = z; return o; }); });
// the bed of strap-leaved plants behind the stage, between the steps and the bust: x, z in 2 cm, kind, size
export const OCON_PLANTS = (() => { const o = []; for (let r = 0; r < 3; r++) for (let i = 0; i < 13 + r * 3; i++) { const a = -.62 + 1.75 * (i + .5 * (r % 2)) / (12 + r * 3), R = 6.6 + r * 1.15, h = Math.abs(Math.sin(i * 12.9 + r * 78.2) * 43758.5) % 1, [x, z] = W(Math.sin(a) * R * .93, -1.2 - Math.cos(a) * R); o.push(Math.round((x + h * .4) * 50), Math.round(z * 50), h > .8 ? 5 : 2, 85 + Math.round(h * 45)); } return o; })();
export const OCON_SIGNS = [[...W(0, 7), 12, 'Auditorio Eduardo Ocón', 'Escenario al aire libre de los años sesenta. La cubierta de hormigón cuelga del gran arco, y entre los dos vuelan las gaviotas de Jaime Pimentel. Lleva el nombre del compositor malagueño Eduardo Ocón, cuyo busto está a un lado.']];

const WHITE = '#fbf6ea', ROOF = '#f1ebdd', STAIN = '#b3ab9b', STEEL = '#a9adae', DARK = '#1e2021', MARB = '#dcd6c9', WOOD = ['#8c5134', '#975a3a', '#80482d'], SAND = '#d8b897', BRONZE = '#3a3530', ALU = '#e9ecec';
const HALF = 12.27, TOP = 9.2, KA = 9.4, archY = s => TOP - KA * (Math.cosh(s / KA) - 1), sm = v => { v = Math.max(0, Math.min(1, v)); return v * v * (3 - 2 * v); };
const hw = t => t >= -1 ? 8.8 * Math.sqrt(Math.max(0, 1 - ((t + 1) / 5) ** 2)) : t > -2.4 ? 8.8 + (5.15 - 8.8) * sm((-1 - t) / 1.4) : 5.25 * Math.sqrt(Math.max(0, 1 - ((t + 1.2) / 5.65) ** 2)); // half the width of the stage
const T0 = -6.84, T1 = 3.99, rim = (() => { const ts = []; for (let i = 0; i <= 44; i++) ts.push(T0 + (T1 - T0) * (.5 - .5 * Math.cos(Math.PI * i / 44))); return [...ts.map(t => [hw(t), t]), ...ts.reverse().map(t => [-hw(t), t])]; })();
const POST = Array.from({ length: 8 }, (_, i) => { const a = -Math.PI / 2 + Math.PI * i / 7; return [4.8 * Math.sin(a), -1.2 - 5.2 * Math.cos(a), Math.atan2(4.8 * Math.sin(a), -5.2 * Math.cos(a))]; });
// the roof: a rounded triangle, nearly straight in front and drawn out behind, rising towards the audience
const PLAN = (() => { const P = [[8.7, .1], [6.4, 1.35], [3.3, 1.9], [0, 2.05], [-3.3, 1.9], [-6.4, 1.35], [-8.7, .1], [-8.5, -1.9], [-6.9, -4.7], [-4.2, -7], [0, -8.1], [4.2, -7], [6.9, -4.7], [8.5, -1.9]].map(p => new T.Vector3(p[0], 0, p[1])); return new T.CatmullRomCurve3(P, true, 'centripetal').getPoints(LITE ? 36 : 72).slice(0, -1).map(p => [p.x, p.z]); })();
const under = t => 3.95 + .13 * t; // above the stage

// triangles wound to agree with their normals: the material is two-sided and lights the back of a face from the other side
const solid = (K, P, N, col, em = 0) => { for (let i = 0; i < P.length; i += 9) { const u = [P[i + 3] - P[i], P[i + 4] - P[i + 1], P[i + 5] - P[i + 2]], v = [P[i + 6] - P[i], P[i + 7] - P[i + 1], P[i + 8] - P[i + 2]]; if ((u[1] * v[2] - u[2] * v[1]) * N[i] + (u[2] * v[0] - u[0] * v[2]) * N[i + 1] + (u[0] * v[1] - u[1] * v[0]) * N[i + 2] < 0) for (const A of [P, N]) for (let k = 3; k < 6; k++) [A[i + k], A[i + k + 3]] = [A[i + k + 3], A[i + k]]; } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); K.geo(g, col, em); };
function roof(K, y) {
  const put = (P, N, col) => solid(K, P, N, col), n = PLAN.length, TH = .26;
  const tri = T.ShapeUtils.triangulateShape(PLAN.map(p => new T.Vector2(...p)), []); for (const [h, up, col] of [[TH, 1, STAIN], [0, -1, ROOF]]) { const P = [], N = []; for (const f of tri) for (const i of f) { P.push(PLAN[i][0], y + under(PLAN[i][1]) + h, PLAN[i][1]); N.push(0, up, -.13 * up); } put(P, N, col); }
  for (const [a, b, col] of [[0, .19, WHITE], [.19, TH + .05, STAIN]]) { const P = [], N = []; for (let i = 0; i < n; i++) { const p = PLAN[i], q = PLAN[(i + 1) % n], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; let u = (q[1] - p[1]) / L, v = -(q[0] - p[0]) / L; if (u * p[0] + v * (p[1] + 3) < 0) { u = -u; v = -v; } const A = [p[0], y + under(p[1]) + a, p[1]], B = [q[0], y + under(q[1]) + a, q[1]], D = [q[0], y + under(q[1]) + b, q[1]], E = [p[0], y + under(p[1]) + b, p[1]]; P.push(...A, ...B, ...D, ...A, ...D, ...E); for (let k = 0; k < 6; k++) N.push(u, 0, v); } put(P, N, col); }
}
// a concrete member of rectangular section swept along points [s, y, t]
function limb(K, pts, w, h, col) { const P = [], N = [], R = pts.map((p, i) => { const a = new T.Vector3(...pts[Math.max(0, i - 1)]), b = new T.Vector3(...pts[Math.min(pts.length - 1, i + 1)]), d = b.sub(a).normalize(), side = new T.Vector3(0, 0, 1).addScaledVector(d, -d.z).normalize(), up = new T.Vector3().crossVectors(side, d).normalize(), k = 1 + .25 * Math.max(0, 1 - Math.max(0, p[1]) / 5), c = new T.Vector3(...p), q = [[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([e, f]) => c.clone().addScaledVector(side, e * w / 2 * k).addScaledVector(up, f * h / 2 * k)); return { q, n: [up, side.clone().negate(), up.clone().negate(), side] }; });
  for (let i = 0; i + 1 < R.length; i++) for (let j = 0; j < 4; j++) { const a = R[i].q[j], b = R[i].q[(j + 1) % 4], c = R[i + 1].q[(j + 1) % 4], d = R[i + 1].q[j]; for (const [v, r] of [[a, i], [b, i], [c, i + 1], [a, i], [c, i + 1], [d, i + 1]]) { P.push(v.x, v.y, v.z); N.push(...R[r].n[j].toArray()); } }
  solid(K, P, N, col); }
function bird(K, x, y, z, ry, lift, c = 1) { // gliding, looking along +z
  K.push(x, y, z, ry, c); const g = new T.SphereGeometry(1, 10, 7); g.scale(.085, .08, .3); K.geo(g, ALU, 0, 0, 0, 0, 0, -.12); K.ball(0, .05, .29, .062, ALU); K.geo(new T.ConeGeometry(.022, .12, 5), '#c9b27a', 0, 0, .04, .39, 0, Math.PI / 2); K.geo(new T.ConeGeometry(.1, .24, 4), ALU, 0, 0, -.02, -.36, 0, Math.PI / 2);
  for (const s of [-1, 1]) { const J = [[.04, .03, .13, -.1], [.3, .03 + lift * .22, .17, -.05], [.62, .03 + lift * .2, .06, -.12], [.86, .03 + lift * .1, -.13, -.17]], P = []; for (let i = 0; i < 3; i++) { const a = J[i], b = J[i + 1], A = [s * a[0], a[1], a[2]], B = [s * b[0], b[1], b[2]], D = [s * b[0], b[1], b[3]], E = [s * a[0], a[1], a[3]]; P.push(...A, ...B, ...D, ...A, ...D, ...E); } const w = new T.BufferGeometry(); w.setAttribute('position', new T.Float32BufferAttribute(P, 3)); w.computeVertexNormals(); K.geo(w, ALU); } K.pop();
}
// rows of benches: two ends on the aerial view, and what stands along them: W timber with a back, m bare marble
const ROWS = [...Array.from({ length: 9 }, (_, i) => [160 + 13.5 * i, 303 + 27 * i, 240 + 18 * i, 268 + 20 * i, i % 2 ? 'WmW' : i % 4 ? 'mWm' : 'mW']),
  [175, 225, 285, 170, 'Wm'], [225, 225, 435, 125, 'WmWmW'], [260, 235, 455, 142, 'mWmWm'], [300, 240, 455, 162, 'mWm'], [328, 245, 462, 180, 'WmW'], [355, 260, 468, 200, 'mW'], [387, 265, 480, 225, 'Wm'], [440, 265, 480, 247, 'm'],
  [390, 403, 520, 348, 'WmW'], [522, 348, 676, 310, 'mWmW'], [382, 376, 525, 312, 'WmW'], [530, 311, 674, 280, 'mWm'], [363, 344, 440, 311, 'mW'], [578, 263, 665, 238, 'Wm'],
  [712, 326, 845, 322, 'WmW'], [710, 304, 842, 299, 'mW'], [706, 283, 838, 277, 'WmW'], [742, 262, 835, 256, 'mW'], [698, 240, 832, 236, 'Wm'], [698, 220, 772, 214, 'm'],
  [515, 238, 562, 221, 'm'], [508, 216, 600, 192, 'mW'], [497, 192, 588, 169, 'Wm'], [484, 168, 575, 146, 'mW'], [500, 140, 590, 118, 'Wm'], [608, 165, 692, 147, 'Wm'], [604, 140, 690, 122, 'mW'], [600, 115, 684, 97, 'Wm'], [712, 192, 790, 184, 'mW'], [708, 168, 780, 160, 'Wm'], [704, 144, 768, 136, 'mW']];
function benches(K, S) {
  ROWS.forEach(([a, b, c, d, seq], r) => {
    const [x0, z0] = px(a, b), [x1, z1] = px(c, d), L = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / L, uz = (z1 - z0) / L, wt = [...seq].map(q => q === 'W' ? 1.75 : 1), sum = wt.reduce((p, q) => p + q); let f = 0, ry = Math.atan2(-uz, ux); { const nx = Math.sin(ry), nz = Math.cos(ry); if (nx * (C[0] - x0) + nz * (C[1] - z0) < 0) ry += Math.PI; } // +z looks at the stage
    [...seq].forEach((q, i) => { const w = L * wt[i] / sum, m = f + w / 2, x = x0 + ux * m, z = z0 + uz * m, y = S.h(x, z); f += w; K.push(x, y, z, ry); const l = w - .1;
      K.box(0, -.2, 0, l, .2 + .42, .56, MARB); let hi = y + .44; if (q === 'W') { for (let j = 0; j < 3; j++) K.box(0, .42, .2 - j * .17, l - .06, .05, .15, WOOD[(j + r + i) % 3]); for (let j = 0; j < 3; j++) K.geo(new T.BoxGeometry(l - .06, .13, .04), WOOD[(j + r) % 3], 0, 0, .56 + j * .15, -.25 - j * .035, 0, -.22); for (const s of [-1, 1]) K.box(s * (l / 2 - .3), .42, -.3, .05, .5, .05, STEEL); }
      K.pop(); S.seg(x - ux * (l / 2 - .28), z - uz * (l / 2 - .28), x + ux * (l / 2 - .28), z + uz * (l / 2 - .28), .28, hi); });
  });
}
function sails(K, V, S) { // steel masts and the cream awnings stretched between them
  const at = (a, b, h) => { const [x, z] = px(a, b); return new T.Vector3(x, S.h(x, z) + h, z); };
  const mast = p => { const y = S.h(p.x, p.z); K.cyl(p.x, y, p.z, .09, .065, p.y - y + .25, STEEL, 10); K.cyl(p.x, y, p.z, .2, .2, .04, STEEL, 10); S.circle(p.x, p.z, .12, -50, p.y); };
  const A = at(318, 276, 6.8), B = at(497, 268, 5.2), D = at(357, 372, 6.2), E = at(690, 258, 7), F = at(690, 336, 5.4), G = at(480, 205, 7), H = at(600, 205, 5.6); [A, B, D, E, F, G, H].forEach(mast);
  for (const Q of [[A, B, D], [B, E, F], [G, B, A]]) { const n = LITE ? 7 : 14, c = Q[0].clone().add(Q[1]).add(Q[2]).multiplyScalar(1 / 3), q = (i, j) => { const a = i / n, b = j / n, w = [1 - a - b, a, b], p = new T.Vector3(); Q.forEach((v, k) => p.addScaledVector(v, w[k])); const e = w[0] * w[1] * (1 - w[2]) + w[1] * w[2] * (1 - w[0]) + w[2] * w[0] * (1 - w[1]); p.lerp(c, .42 * e * (1 - 9 * w[0] * w[1] * w[2])); p.y -= 6 * w[0] * w[1] * w[2]; return p.toArray(); }, P = []; for (let i = 0; i < n; i++) for (let j = 0; j < n - i; j++) { P.push(...q(i, j), ...q(i + 1, j), ...q(i, j + 1)); if (j < n - i - 1) P.push(...q(i + 1, j), ...q(i + 1, j + 1), ...q(i, j + 1)); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.computeVertexNormals(); V.geo(g, '#f3e5c0'); }
}
function paving(K, S) { // sandy concrete, laid on the ground
  const P = [], N = [], v = p => [p[0], S.h(p[0], p[1]) + .045, p[1]], cut = (a, b, c) => { const d = [[a, b, c], [b, c, a], [c, a, b]].map(q => [Math.hypot(q[0][0] - q[1][0], q[0][1] - q[1][1]), q]).sort((p, q) => q[0] - p[0])[0]; if (d[0] > 1.6) { const [p, q, r] = d[1], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; cut(p, m, r); cut(m, q, r); return; } const s = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); P.push(...v(a), ...(s > 0 ? [...v(c), ...v(b)] : [...v(b), ...v(c)])); N.push(0, 1, 0, 0, 1, 0, 0, 1, 0); };
  for (const f of T.ShapeUtils.triangulateShape(FLOOR.map(p => new T.Vector2(...p)), [])) cut(...f.map(i => FLOOR[i])); solid(K, P, N, SAND);
}
export function ocon(scene, S) {
  const st = kitMat(.35, {}, 0), K = new Kit(), [fx, fz] = W(0, 4.2), g = S.h(fx, fz), y = .95, F = g + y; K.full = true; K.push(C[0], g, C[1], RY);
  const gy = (s, t) => S.h(...W(s, t)) - g, ring = r => [r.map(p => W(...p))];
  // stage: white upstand, boards along it
  K.prism(rim, -1, y - .06, WHITE); K.prism(rim.map(([s, t]) => [s * 1.012, t + (t > 0 ? .06 : -.04)]), y - .14, y - .02, '#a9785a'); S.solid(ring(rim), -50, F);
  { const d = LITE ? .42 : .2, n = Math.floor((T1 - T0) / d); for (let i = 0; i < n; i++) { const t = T0 + (i + .5) * (T1 - T0) / n, h = Math.min(hw(t - d / 2), hw(t + d / 2)) - .03; if (h > .2) K.box(0, y - .05, t, h * 2, .06 + .002 * (i % 3), d - .018, ['#b8aa99', '#aea08f', '#c1b3a2', '#a69887'][i * 7 % 4]); } }
  // posts round the back, tapering, and the white panels between them; one bay stays open
  POST.forEach(([s, t, a], i) => { const h = y + under(t); const G = new T.CylinderGeometry(.2, .27, h + .9, 4, 1, false, Math.PI / 4); G.scale(.8, 1, 1.25); K.geo(G, WHITE, 0, s, (h - .9) / 2, t, a); const p = W(s, t); S.circle(p[0], p[1], .24, -50, F + under(t)); if (i === 7) return;
    const [u, v] = POST[i + 1], L = Math.hypot(u - s, v - t), ry = Math.atan2(-(v - t), u - s), mx = (s + u) / 2, mt = (t + v) / 2, q = W(u, v); if (i === 1) { K.bar([s, y + 1, t], [u, y + 1, v], .025, STEEL); K.bar([s, y + .55, t], [u, y + .55, v], .018, STEEL); S.seg(...p, ...q, .06, F + 1.1); return; }
    K.box(mx, y, mt, L - .2, under(mt) - .12, .09, '#f1eee6', ry); for (const e of [-1, 1]) K.box(mx + Math.cos(ry) * e * L / 6, y, mt - Math.sin(ry) * e * L / 6, .03, under(mt) - .12, .11, '#cfcabf', ry); S.seg(...p, ...q, .1, F + 2.8); });
  for (const i of [2, 4]) { const [s, t] = POST[i], [u, v] = POST[i + 1], ry = Math.atan2(-(v - t), u - s), c = [(s + u) / 2, (t + v) / 2], l = Math.hypot(c[0], c[1] + 1.2), o = [c[0] * (1 + .52 / l), c[1] + (c[1] + 1.2) * .52 / l]; K.box(o[0], y - .92, o[1], 1.3, .6, .1, DARK, ry); for (let j = -4; j <= 4; j++) K.box(o[0] + Math.cos(ry) * j * .15, y - .92, o[1] - Math.sin(ry) * j * .15, .03, .6, .15, STEEL, ry); } // the grilles of the rooms below
  // steps at the back, on the east side
  { const s0 = -6.05, t0 = -1.75, n = 8, d = .33, b = gy(s0, t0 - n * d); for (let i = 0; i < n; i++) { const h = y - (y - b) * (i + 1) / (n + 1), t = t0 - (i + .5) * d; K.box(s0, b - .4, t, 1.5, h - b + .4, d + .01, i % 2 ? '#cfc8b9' : '#d6cfc1'); S.solid(ring([[s0 - .75, t - d / 2], [s0 + .75, t - d / 2], [s0 + .75, t + d / 2], [s0 - .75, t + d / 2]]), -50, g + h); }
    const e = t0 - n * d; for (const s of [s0 - .78, s0 + .78]) { K.box(s, b - .4, (t0 + e) / 2, .1, .4, n * d, WHITE); for (const h of [.95, .5]) K.bar([s, y + h, t0 + .1], [s, b + h, e], .022, STEEL); for (const f of [0, .5, 1]) K.bar([s, y + (b - y) * f - .2, t0 + (e - t0) * f], [s, y + (b - y) * f + .95, t0 + (e - t0) * f], .022, STEEL); S.seg(...W(s, t0), ...W(s, e), .06, F + .9); } }
  // roof, lamps under it, arch, second feet, hangers
  roof(K, y); S.solid(ring(PLAN), F + 2.85, F + 4.45);
  for (const [s, t] of [[-6, .5], [-2.1, .9], [2.1, .9], [6, .5], [-3.6, -2], [0, -2], [3.6, -2], [-1.3, -4.6], [1.3, -4.6]]) { const h = y + under(t); K.cyl(s, h - .32, t, .12, .12, .33, DARK, 12, -1); K.cyl(s, h - .335, t, .095, .095, .02, '#fff1cf', 12, 4); }
  { const n = LITE ? 26 : 60, base = Math.min(gy(HALF, 0), gy(-HALF, 0)), q = []; for (let i = 0; i <= n; i++) { const s = -HALF + 2 * HALF * i / n; q.push([s, archY(s), 0]); } const e = q[0], f = q[n]; q.unshift([e[0] - .55, base - .6, 0]); q.push([f[0] + .55, base - .6, 0]); limb(K, q, .42, .56, WHITE); }
  for (const e of [-1, 1]) { const a = 8.7, b = gy(e * 12.1, -2.35); limb(K, [[e * a, archY(a) - .02, -.05], [e * 10.6, archY(a) * .52, -1.25], [e * 12.3, b - .5, -2.45]], .36, .46, WHITE); const h = y + under(0) + .13; K.box(e * 8.72, h - .16, -.05, 1.1, .32, .4, WHITE);
    S.seg(...W(e * 12.4, 0), ...W(e * 10.9, 0), .3, g + 2.6); S.seg(...W(e * 12.2, -2.4), ...W(e * 11.2, -1.7), .28, g + 2.3); }
  for (const s of [-5.6, -3.4, -1.15, 1.15, 3.4, 5.6]) K.bar([s, y + under(0) + .2, 0], [s, archY(s), 0], .018, '#8d9293');
  for (const [s, v, t, ry, l, c] of [[-1.15, .75, .1, 1.9, .9, 1.05], [-.3, .5, .15, 1.6, .3, 1], [1.15, .82, .1, 1.35, 1.1, 1], [1.9, .56, .1, 1.7, .5, 1.05], [3.4, .62, .1, 1.5, .9, 1], [2.7, .3, .12, 1.3, .2, .95]]) { const a = y + under(0) + .3; bird(K, s, a + (archY(s) - a) * v, t, ry, l, c); }
  K.bar([0, TOP, 0], [0, TOP + .55, 0], .02, STEEL); bird(K, 0, TOP + .62, 0, 1.75, 1, 1.35);
  // the bust, on its tapered pedestal
  { const s = 9.3, t = -4.6, b = gy(s, t); K.push(s, b, t, .15); K.cyl(0, -.3, 0, .62, .62, .42, '#b9b1a2', 4, 0, false, Math.PI / 4); K.cyl(0, .12, 0, .38, .46, 1.3, '#cbc4b6', 4, 0, false, Math.PI / 4); K.box(0, 1.42, 0, .72, .1, .72, '#bdb5a6'); K.box(0, .72, .335, .3, .34, .02, BRONZE);
    const e = (x, h, z, a, c, d) => { const q = new T.SphereGeometry(1, LITE ? 9 : 16, LITE ? 7 : 12); q.scale(a, c, d); K.geo(q, BRONZE, 0, x, h, z); }; e(0, 1.6, 0, .27, .2, .17); K.cyl(0, 1.7, .01, .09, .08, .17, BRONZE, 12); e(0, 2, .02, .115, .155, .135); e(0, 2.06, -.02, .125, .125, .13); e(0, 1.98, .15, .02, .035, .03); e(0, 1.91, .11, .08, .07, .06); e(0, 1.95, .145, .055, .014, .02); for (const u of [-1, 1]) e(u * .118, 1.99, .01, .018, .036, .026); K.pop(); const p = W(s, t); S.circle(p[0], p[1], .5, -50, g + b + 2); }
  K.pop(); scene.add(K.mesh(st));
  const A = new Kit(); paving(A, S); const pv = new T.Mesh(A.geometry(), st); pv.receiveShadow = true; scene.add(pv);
  const B = new Kit(), V = new Kit(); V.full = true; benches(B, S); sails(B, V, S); scene.add(B.mesh(st)); const vela = new T.Mesh(V.geometry(), st); vela.castShadow = true; scene.add(vela); // thin cloth: it would only shade itself in stripes
}
