// Platforms of streets and hill paths: whatever the slope of the hill, the way itself is level from side to side.
// Each is a strip of ground cut into the terrain; where the cut leaves a step there is a low wall (tools/level.py gives the axes)
import { replaced } from './callao.js';
const CELL = 10;
// ways added by hand: the flight between the Plaza de la Merced and Mundo Nuevo, from wall to wall
export const EXTRA = [{ w: 5.3, P: [[-48.8, -406.6, 14.5], [-47.0, -404.55, 14.6], [-32.7, -388.2, 20.75], [-30.9, -386.1, 21.05], [-28.3, -383.0, 21.25]] }];
export class Ribbons {
  constructor(D, box) {
    let { rn, rp } = D; this.box = box; this.list = []; this.cells = new Map(); if (!rn) return; rn = [...rn, ...EXTRA.flatMap(e => [e.P.length, e.w * 100])]; rp = [...rp, ...EXTRA.flatMap(e => e.P.flatMap(([x, z, y]) => [x * 16, z * 16, y * 32]))];
    for (let i = 0, p = 0; i < rn.length; i += 2) {
      const n = rn[i], w = rn[i + 1] / 100, P = []; for (let k = 0; k < n; k++, p += 3) P.push([rp[p] / 16, rp[p + 1] / 16, rp[p + 2] / 32]); if (replaced(P)) continue;
      const u = [], e = []; for (let k = 1; k < n; k++) { const a = P[k - 1], b = P[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; u.push([(b[0] - a[0]) / L, (b[1] - a[1]) / L, L]); }
      for (let k = 0; k < n; k++) { const a = u[Math.max(0, k - 1)], b = u[Math.min(n - 2, k)]; let x = a[0] + b[0], z = a[1] + b[1]; const l = Math.hypot(x, z) || 1; x /= l; z /= l; const m = Math.min(1.35, 1 / Math.max(.5, x * a[0] + z * a[1])) * w; e.push([[P[k][0] - z * m, P[k][1] + x * m], [P[k][0] + z * m, P[k][1] - x * m]]); }
      // on the inside of a tight bend the edge must not run backwards
      for (let g = 0; g < 3; g++) for (let k = 1; k < n; k++) for (const s of [0, 1]) { const a = e[k - 1][s], b = e[k][s], d = u[k - 1]; if ((b[0] - a[0]) * d[0] + (b[1] - a[1]) * d[1] < .02) for (const q of [k - 1, k]) { e[q][s] = [P[q][0] + (e[q][s][0] - P[q][0]) * .5, P[q][1] + (e[q][s][1] - P[q][1]) * .5]; } }
      this.put(P, e, w, u);
    }
  }
  // one platform: its axis with the heights, and the two points of its edges at each point of the axis
  put(P, e, w, u = P.slice(1).map((b, k) => { const a = P[k], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [(b[0] - a[0]) / L, (b[1] - a[1]) / L, L]; })) {
    const n = P.length, R = { P, e, w, u }; this.list.push(R);
    for (let k = 1; k < n; k++) { const q = [e[k - 1][0], e[k - 1][1], e[k][1], e[k][0]], o = { q, R, k, a: P[k - 1][2], b: P[k][2], A: P[k - 1], d: u[k - 1], tri: [[q[0], q[1], q[2]], [q[0], q[2], q[3]]].map(ccw) }; const X = q.map(v => v[0]), Z = q.map(v => v[1]); o.bb = [Math.min(...X), Math.min(...Z), Math.max(...X), Math.max(...Z)]; this.each(o.bb, c => { let l = this.cells.get(c); l || this.cells.set(c, l = []); l.push(o); }); }
  }
  each(b, f) { for (let i = Math.floor(b[0] / CELL); i <= Math.floor(b[2] / CELL); i++) for (let j = Math.floor(b[1] / CELL); j <= Math.floor(b[3] / CELL); j++) f(i * 4096 + j); }
  // height of the platform at a point, or undefined; where two overlap, the upper one, which is the one seen
  h(x, z, but) { const c = this.cells.get(Math.floor(x / CELL) * 4096 + Math.floor(z / CELL)); let y; if (c) for (const o of c) { if (o.R === but || x < o.bb[0] || x > o.bb[2] || z < o.bb[1] || z > o.bb[3] || !o.tri.some(t => inside(t, x, z))) continue; const t = Math.max(0, Math.min(1, ((x - o.A[0]) * o.d[0] + (z - o.A[1]) * o.d[1]) / o.d[2])), v = o.a + (o.b - o.a) * t; if (y === undefined || v > y) y = v; } return y; }
  // takes out of the ground, given as triangles with normals, what lies under the platforms, and lays them in its place
  cut(p, nor, t) {
    if (!this.list.length) return [p, nor, t, null]; const V = Array.from(p), N = Array.from(nor), T = [], X = [];
    for (let i = 0; i < t.length; i += 3) {
      const k = [t[i] * 3, t[i + 1] * 3, t[i + 2] * 3], bb = [Math.min(p[k[0]], p[k[1]], p[k[2]]), Math.min(p[k[0] + 2], p[k[1] + 2], p[k[2] + 2]), Math.max(p[k[0]], p[k[1]], p[k[2]]), Math.max(p[k[0] + 2], p[k[1] + 2], p[k[2] + 2])], S = new Set();
      this.each(bb, c => { for (const o of this.cells.get(c) || []) if (o.bb[0] < bb[2] && o.bb[2] > bb[0] && o.bb[1] < bb[3] && o.bb[3] > bb[1]) S.add(o); });
      if (!S.size) { T.push(t[i], t[i + 1], t[i + 2]); continue; }
      let L = [k.map(q => [p[q], p[q + 2], p[q + 1], nor[q], nor[q + 1], nor[q + 2]])], hit = false; for (const o of S) for (const c of o.tri) { const M = []; for (const g of L) { const r = minus(g, c); if (r) { hit = true; M.push(...r); } else M.push(g); } L = M; }
      if (!hit) { T.push(t[i], t[i + 1], t[i + 2]); continue; }
      for (const g of L) { this.seam(g, X); const b = V.length / 3; for (const v of g) { V.push(v[0], v[2], v[1]); N.push(v[3], v[4], v[5]); } for (let j = 2; j < g.length; j++) T.push(b, b + j - 1, b + j); }
    }
    const A = [], M = [], F = []; for (const { P, e } of this.list) { const b = A.length / 3; P.forEach((c, k) => { const a = P[Math.max(0, k - 1)], d = P[Math.min(P.length - 1, k + 1)], L = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1, g = (d[2] - a[2]) / L, l = Math.hypot(1, g); for (const q of e[k]) { A.push(q[0], c[2], q[1]); M.push(-g * (d[0] - a[0]) / L / l, 1 / l, -g * (d[1] - a[1]) / L / l); } if (k) { const o = b + k * 2 ; for (const v of [[o - 2, o - 1, o + 1], [o - 2, o + 1, o]]) { const [i, j, k] = v.map(q => q * 3), up = (A[j + 2] - A[i + 2]) * (A[k] - A[i]) - (A[j] - A[i]) * (A[k + 2] - A[i + 2]); if (up < 0) F.push(v[0], v[2], v[1]); else F.push(...v); }; } }); }
    return [V, N, T, [A, M, F], X];
  }
  // where a cut edge of the ground does not meet the platform, the gap is closed: X gets both ends and the height of the platform
  seam(g, X) { for (let i = 0; i < g.length; i++) { const a = g[i], b = g[(i + 1) % g.length], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < .01) continue; for (const s of [1, -1]) { const ox = dz / L * .012 * s, oz = -dx / L * .012 * s, y = this.h((a[0] + b[0]) / 2 + ox, (a[1] + b[1]) / 2 + oz); if (y === undefined) continue; const y0 = this.h(a[0] + dx * .02 + ox, a[1] + dz * .02 + oz) ?? y, y1 = this.h(b[0] - dx * .02 + ox, b[1] - dz * .02 + oz) ?? y; if (Math.abs(y0 - a[2]) + Math.abs(y1 - b[2]) > .02) X.push([a[0], a[1], b[0], b[1], a[2], b[2], y0, y1]); break; } } }
  // the low walls, in pieces of about a metre: f(ax, az, bx, bz, height of the way at each end, of the ground beside it at each end)
  edges(base, f) {
    for (const R of this.list) {
      const { P, e } = R, out = (x, z) => { const v = this.h(x, z, R); return v === undefined ? base(x, z) : v; };
      const piece = (q, r, y0, y1, sx, sz, deep) => {
        const on = v => this.h(v[0] + sx * .06, v[1] + sz * .06, R) !== undefined, m = [(q[0] + r[0]) / 2, (q[1] + r[1]) / 2], A = on(q), B = on(r), C = on(m);
        if (deep && (A !== B || A !== C)) { const y = (y0 + y1) / 2; piece(q, m, y0, y, sx, sz, deep - 1); piece(m, r, y, y1, sx, sz, deep - 1); return; } // finer where one way runs into another
        const o = A || B || C || [.2, .38].some(d => [q, m, r].some(v => this.h(v[0] + sx * d, v[1] + sz * d, R) !== undefined)); f(...q, ...r, y0, y1, out(q[0] + sx * .06, q[1] + sz * .06), out(r[0] + sx * .06, r[1] + sz * .06), sx, sz, o);
      };
      const run = (a, b, ya, yb, sx, sz) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 1.1)); if (L < .03) return; const at = t => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; for (let i = 0; i < n; i++) piece(at(i / n), at((i + 1) / n), ya + (yb - ya) * i / n, ya + (yb - ya) * (i + 1) / n, sx, sz, 3); };
      for (let k = 1; k < P.length; k++) for (const s of [0, 1]) { const a = e[k - 1][s], b = e[k][s], d = R.u[k - 1], g = s ? 1 : -1; run(a, b, P[k - 1][2], P[k][2], d[1] * g, -d[0] * g); }
      const n = P.length - 1; run(e[0][0], e[0][1], P[0][2], P[0][2], -R.u[0][0], -R.u[0][1]); run(e[n][0], e[n][1], P[n][2], P[n][2], R.u[n - 1][0], R.u[n - 1][1]);
    }
  }
}
const area = t => (t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[1][1] - t[0][1]) * (t[2][0] - t[0][0]), ccw = t => area(t) < 0 ? [t[0], t[2], t[1]] : t;
const inside = (t, x, z) => { for (let i = 0; i < 3; i++) { const a = t[i], b = t[(i + 1) % 3]; if ((b[0] - a[0]) * (z - a[1]) - (b[1] - a[1]) * (x - a[0]) < -1e-6) return false; } return true; };
// polygon less a triangle: the pieces outside each side in turn, or null when they do not touch
function minus(g, t) {
  if (Math.abs(area(t)) < 1e-5) return null; const out = []; let r = g;
  for (let i = 0; i < 3; i++) {
    const a = t[i], b = t[(i + 1) % 3], s = r.map(v => (b[0] - a[0]) * (v[1] - a[1]) - (b[1] - a[1]) * (v[0] - a[0])), I = [], O = [];
    if (s.every(v => v <= 1e-7)) return null; if (s.every(v => v >= -1e-7)) continue;
    for (let j = 0; j < r.length; j++) { const k = (j + 1) % r.length, v = r[j], w = r[k]; (s[j] >= 0 ? I : O).push(v); if (s[j] >= 0 !== s[k] >= 0) { const q = s[j] / (s[j] - s[k]), m = v.map((c, n) => c + (w[n] - c) * q); I.push(m); O.push(m); } }
    if (O.length > 2) out.push(O); if (I.length < 3) return null; r = I;
  }
  return out;
}
