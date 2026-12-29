// Heights, collisions and street look-ups
import { BOX } from './core.js';
import { PIT, inPit, drop, tunnel, inCut, TUN, NEW, pom, POM, ger, lift, far } from './pit.js';
import { Ribbons } from './ribbon.js';
import { levelStation } from './solar.js';
import { levelAvenue, levelMouth } from './avenida.js';
import { layCallao, replaced, PATHS } from './callao.js';
const G = 20;
export class Space {
  constructor(D, water) { this.D = D; this.H = D.H; [, , , , this.C, this.NX, this.NZ] = D.box; this.cells = new Map(); this.refine(D); this.raise(D); levelStation(this, D); levelAvenue(this, D); levelMouth(this, D); this.rib = new Ribbons(D); layCallao(this); this.water = water; this.streets(); }
  // near the streets of the hills a cell of the grid is cut into 5 x 5 (tools/level.py), so that the roadway is level from side to side
  refine(D) {
    const N = 5, R = N + 1, n = this.NX, C = this.C, { fi, fh, landV: V, landT: Q } = D; if (!fi) return; const ix = this.fi = new Int32Array(D.H.length).fill(-1), F = this.fh = new Float32Array(fh.length), id = new Map(), v = Array.from(V), t = [], W = (this.NX - 1) * N + 1;
    for (let i = 0; i < V.length; i += 3) { const a = (V[i] / 16 - BOX.x0) / C * N, b = (V[i + 2] / 16 - BOX.z0) / C * N; if (a % N === 0 && b % N === 0) id.set(b * W + a, i / 3); } // the corners are shared with the ground around
    for (let c = 0; c < fi.length; c++) {
      const k = fi[c], i = k % n, j = (k - i) / n, p = D.H[k], q = D.H[k + 1], r = D.H[k + n], s = D.H[k + n + 1], w = []; ix[k] = c * R * R; let d = 0;
      for (let b = 0; b < R; b++) for (let a = 0; a < R; a++) { const e = a / N, f = b / N, o = c * R * R + b * R + a; d += fh[o]; const y = F[o] = (e + f < 1 ? p + (q - p) * e + (r - p) * f : s + (r - s) * (1 - e) + (q - s) * (1 - f)) + d * 2, g = (j * N + b) * W + i * N + a; let m = id.get(g); if (m === undefined) { id.set(g, m = v.length / 3); v.push((BOX.x0 + (i + e) * C) * 16, y, (BOX.z0 + (j + f) * C) * 16); } else v[m * 3 + 1] = y; w.push(m); }
      for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const o = b * R + a; t.push(w[o], w[o + R], w[o + 1], w[o + 1], w[o + R], w[o + R + 1]); }
    }
    const T = new Uint32Array(Q.length + t.length); T.set(Q); T.set(t, Q.length); D.landV = v; D.landT = T;
  }
  // plants keep off the walls of the map, the low walls of the paths and the paths themselves
  tight(x, z, r) {
    if (!this.wl) { this.wl = new Map(); const add = (ax, az, bx, bz, t) => { const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / 6)); for (let i = 0; i < n; i++) { const p = [ax + (bx - ax) * i / n, az + (bz - az) * i / n, ax + (bx - ax) * (i + 1) / n, az + (bz - az) * (i + 1) / n, t], k = Math.floor((p[0] + p[2]) / 16) * 4096 + Math.floor((p[1] + p[3]) / 16); let l = this.wl.get(k); l || this.wl.set(k, l = []); l.push(p); } }; const W = this.D.walls; for (let i = 0; i < W.length; i += 5) if (W[i + 4] < 2) add(W[i] / 16, W[i + 1] / 16, W[i + 2] / 16, W[i + 3] / 16, W[i + 4] ? .8 : .13); for (const m of this.murets || []) add(m[0], m[1], m[2], m[3], .17); }
    for (let i = Math.floor(x / 8) - 1; i <= Math.floor(x / 8) + 1; i++) for (let j = Math.floor(z / 8) - 1; j <= Math.floor(z / 8) + 1; j++) for (const [ax, az, bx, bz, t] of this.wl.get(i * 4096 + j) || []) { const dx = bx - ax, dz = bz - az, u = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(x - ax - dx * u, z - az - dz * u) < t + r) return true; }
    return false;
  }
  fine(x, z) { const i = Math.floor((x - BOX.x0) / this.C), j = Math.floor((z - BOX.z0) / this.C); return !!this.fi && i >= 0 && j >= 0 && i < this.NX && j < this.NZ && this.fi[j * this.NX + i] >= 0; }
  raise(D) { // the platform of the lighthouse, on the grid, on the land drawn from it and under the buildings
    const n = this.NX, F = this.F = new Float32Array(this.H.length), f = new Map(); for (let k = 0; k < F.length; k++) { const v = lift(BOX.x0 + k % n * this.C, BOX.z0 + Math.floor(k / n) * this.C); if (v > .01) { F[k] = v; f.set(k, v); } }
    for (const N of ['land', 'deck']) { const V = D[N + 'V'] = Float32Array.from(D[N + 'V']); for (let i = 0; i < V.length; i += 3) V[i + 1] += this.up(V[i] / 16, V[i + 2] / 16) * 64; } this.H = Float32Array.from(this.H); for (const [k, v] of f) this.H[k] += v * 64;
  }
  up(x, z) { if (x < 60 || x > 300 || z < 390 || z > 650) return 0; const u = (x - BOX.x0) / this.C, v = (z - BOX.z0) / this.C, i = u | 0, j = v | 0, a = u - i, b = v - j, F = this.F, k = j * this.NX + i, p = F[k], q = F[k + 1], r = F[k + this.NX], t = F[k + this.NX + 1]; return a + b < 1 ? p + (q - p) * a + (r - p) * b : t + (r - t) * (1 - a) + (q - t) * (1 - b); }
  // y, when given, is the height of whoever asks: it tells the road in the tunnel from the hill above it
  h(x, z, y) { if (inPit(x, z)) return PIT.y; const g = this.raw(x, z); if (z > 488 && z < 592 && x > 74 && x < 141) return far(x, z, g, this.up(x, z)); const t = tunnel(x, z, y); return t ? t.in ? t.F : t.cut ? g + (t.F - g) * t.e * t.e * (3 - 2 * t.e) : Math.max(g, t.hill) : x > 184 && x < 333 && z < 30 && z > -38 && (x < 262 || x > 325 || z > -14 && x < 279 || z < -14 && x < 280) ? ger(x, z, pom(x, z, g, y), y) : pom(x, z, g - drop(x, z), y); }
  roof(x, z, y) { const t = tunnel(x, z, y); return t?.in ? t.T.floor(t.s) + t.T.vault(t.t) : 1e9; }
  raw(x, z) { return this.rib.h(x, z) ?? this.base(x, z); }
  base(x, z) { const u = Math.min(Math.max((x - BOX.x0) / this.C, 0), this.NX - 1.001), v = Math.min(Math.max((z - BOX.z0) / this.C, 0), this.NZ - 1.001), i = u | 0, j = v | 0, k = j * this.NX + i, o = this.fi ? this.fi[k] : -1; let a = u - i, b = v - j, H = this.H, p, q, r, t; if (o >= 0) { a *= 5; b *= 5; const c = Math.min(a | 0, 4), d = Math.min(b | 0, 4), m = o + d * 6 + c; a -= c; b -= d; H = this.fh; p = H[m]; q = H[m + 1]; r = H[m + 6]; t = H[m + 7]; } else { p = H[k]; q = H[k + 1]; r = H[k + this.NX]; t = H[k + this.NX + 1]; } return (a + b < 1 ? p + (q - p) * a + (r - p) * b : t + (r - t) * (1 - a) + (q - t) * (1 - b)) / 64; }
  wet(x, z) { const i = Math.floor(x - BOX.x0), j = Math.floor(z - BOX.z0); if (i < 0 || j < 0 || i >= 3350 || j >= 2600) return true; const k = j * 3350 + i; return (this.water[k >> 3] >> (k & 7) & 1) === 1; }
  add(x0, z0, x1, z1, o) { for (let i = Math.floor(x0 / G); i <= Math.floor(x1 / G); i++) for (let j = Math.floor(z0 / G); j <= Math.floor(z1 / G); j++) { const k = i * 4096 + j; let c = this.cells.get(k); c || this.cells.set(k, c = []); c.push(o); } }
  solid(rings, lo, hi, st = 0) { const o = { rings, lo, hi, st }; let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of rings[0]) { a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[1]); } this.add(a, b, c, d, Object.assign(o, { a, b, c, d })); return o; }
  circle(x, z, r, lo, hi, r0 = 0) { this.add(x - r, z - r, x + r, z + r, { x, z, r, r0, lo, hi }); }
  seg(ax, az, bx, bz, t, hi, lo = -50) { this.add(Math.min(ax, bx) - t, Math.min(az, bz) - t, Math.max(ax, bx) + t, Math.max(az, bz) + t, { ax, az, bx, bz, t, lo, hi }); }
  inPoly(rings, x, z) { let c = false; for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const p = r[i], q = r[j]; if (p[1] > z !== q[1] > z && x < (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]) + p[0]) c = !c; } return c; }
  hit(o, x, z, m = 0) {
    if (o.rings) return x > o.a && x < o.c && z > o.b && z < o.d && this.inPoly(o.rings, x, z);
    if (o.r) { const d = Math.hypot(x - o.x, z - o.z); return d < o.r + m && d > o.r0 - m; }
    const dx = o.bx - o.ax, dz = o.bz - o.az, t = Math.max(0, Math.min(1, ((x - o.ax) * dx + (z - o.az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - o.ax - dx * t, z - o.az - dz * t) < o.t + m;
  }
  // floor under a body at height y, and whether something blocks it
  probe(x, z, y, step = .55, m = 0) { let f = this.h(x, z, y), b = false; const q = tunnel(x, z, y); if (q?.in) return { f, b: Math.abs(q.t) > q.T.W - .2 - m }; if (q && !q.cut && q.s > q.T.a - .5 && q.s < q.T.b + .5 && y < f - 2.6 && y < q.T.floor(q.s) + (q.T === TUN ? 7 : 4.4)) return { f, b: true }; const c = this.cells.get(Math.floor(x / G) * 4096 + Math.floor(z / G)); if (c) for (const o of c) if (o.hi > f && this.hit(o, x, z, m)) { if (o.hi <= y + step) f = Math.max(f, o.hi); else if (o.lo < y + 1.7) b = true; } return { f, b }; }
  // what stands at (x, z) from the pavement up, and the lowest storey that only hangs over it: [top, underside, its top]
  over(x, z, y) { const g = this.h(x, z); let f = Math.max(0, g), lo = 1e9, hi = 0; const c = this.cells.get(Math.floor(x / G) * 4096 + Math.floor(z / G)); if (c) for (const o of c) if (o.hi > f && this.hit(o, x, z)) { if (o.st !== undefined && o.lo > g + 3.5) { lo = Math.min(lo, o.lo); hi = Math.max(hi, o.hi); } else f = o.hi; } return [f, lo, hi]; }
  top(x, z, y) { let f = Math.max(0, this.h(x, z, y)); if (tunnel(x, z, y)?.in) return f; const c = this.cells.get(Math.floor(x / G) * 4096 + Math.floor(z / G)); if (c) for (const o of c) if (o.hi > f && this.hit(o, x, z)) f = o.hi; return f; }
  // tree crowns: nothing stops at them, but the gull goes over or under
  crown(x, z, r, lo, hi) { this.crowns ||= new Map(); const o = { x, z, r, lo, hi }; for (let i = Math.floor((x - r) / 12); i <= Math.floor((x + r) / 12); i++) for (let j = Math.floor((z - r) / 12); j <= Math.floor((z + r) / 12); j++) { const k = i * 4096 + j; let c = this.crowns.get(k); c || this.crowns.set(k, c = []); c.push(o); } }
  leafy(x, z, y) { let t = -1e9; const c = this.crowns?.get(Math.floor(x / 12) * 4096 + Math.floor(z / 12)); if (c) for (const o of c) if (y > o.lo && y < o.hi && o.hi > t && Math.hypot(x - o.x, z - o.z) < o.r) t = o.hi; return t; }
  streets() {
    const { si, sp, names } = this.D; this.lines = []; this.sg = new Map(); let p = 0; const index = l => { this.lines.push(l); const { pts, cum } = l; for (let j = 1; j < pts.length; j++) { const a = pts[j - 1], b = pts[j], c = Math.ceil((cum[j] - cum[j - 1]) / 30); for (let t = 0; t <= c; t++) { const k = Math.floor((a[0] + (b[0] - a[0]) * t / c) / 40) * 4096 + Math.floor((a[1] + (b[1] - a[1]) * t / c) / 40); let q = this.sg.get(k); q || this.sg.set(k, q = new Set()); q.add(l); } } };
    { const pts = [...TUN.ax.slice(0, 6), [229.9, -256.8]], cum = [0]; for (let j = 1; j < pts.length; j++) cum.push(cum[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1])); index({ name: 'Túnel de la Alcazaba', rank: 5, one: 0, pts, cum, len: cum[cum.length - 1], ring: false, tun: true }); }
    { const pts = [[76.5, -321.9], NEW.at(0).slice(0, 2), NEW.at(51.8).slice(0, 2), [118.7, -273.3]], cum = [0]; for (let j = 1; j < pts.length; j++) cum.push(cum[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1])); index({ name: 'Túnel de Mundo Nuevo', rank: 0, one: 0, pts, cum, len: cum[3], ring: false, tun: true }); }
    for (const pts of PATHS) { const cum = [0]; for (let j = 1; j < pts.length; j++) cum.push(cum[j - 1] + Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1])); index({ name: '', rank: 1, one: 0, pts, cum, len: cum[cum.length - 1], ring: false }); }
    for (let i = 0; i < si.length; i += 4) {
      let n = si[i + 3]; const pts = []; for (let j = 0; j < n; j++, p += 2) pts.push([sp[p] / 16, sp[p + 1] / 16]); if (n < 2 || si[i + 1] < 3 && !names[si[i]] && replaced(pts)) continue; if (!/Túnel/.test(names[si[i]])) { while (pts.length && inCut(...pts[0])) pts.shift(); while (pts.length && inCut(...pts[pts.length - 1])) pts.pop(); n = pts.length; if (n < 2) continue; if (si[i + 1] < 4 && pts.some(q => { if (q[0] < 225 || q[0] > 292 || q[1] < -285 || q[1] > -235) return false; const [s, t] = TUN.st(...q); return s > 356 && s < 410 && t < -7 && t > -25; })) continue; } if (/Carrillo/.test(names[si[i]])) { while (pts.length && pts[pts.length - 1][0] > 320) pts.pop(); while (pts.length && pts[0][0] > 320) pts.shift(); n = pts.length; if (n < 2) continue; } let len = 0; const cum = [0]; for (let j = 1; j < n; j++) cum.push(len += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]));
      let one = si[i + 2], turn = 0; for (let j = 2; j < n; j++) { const a = pts[j - 2], b = pts[j - 1], c = pts[j]; let q = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); if (q > Math.PI) q -= 2 * Math.PI; if (q < -Math.PI) q += 2 * Math.PI; turn += q; }
      const ring = si[i + 1] >= 3 && Math.abs(turn) > (/^Glorieta/.test(names[si[i]]) ? .3 : .9) && len / Math.abs(turn) < 21 && /^$|Glorieta|Plaza|Sefonias/.test(names[si[i]]); if (ring && !one) { one = 1; if (turn > 0) { pts.reverse(); for (let j = 1, s = 0; j < n; j++) cum[j] = s += Math.hypot(pts[j][0] - pts[j - 1][0], pts[j][1] - pts[j - 1][1]); } } // a roundabout is always driven anticlockwise
      const l = { name: names[si[i]], rank: si[i + 1], one, pts, cum, len, ring }; if (l.name === 'Paseo del Parque' && !one && l.rank >= 4) l.lanes = 6; if (l.name === 'Alameda Principal' && !one && l.rank >= 4) l.lanes = 4; index(l);
    }
  }
  at(l, d) { let i = 1; while (i < l.cum.length - 1 && l.cum[i] < d) i++; const a = l.pts[i - 1], b = l.pts[i], s = l.cum[i] - l.cum[i - 1] || 1, t = (d - l.cum[i - 1]) / s; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, (b[0] - a[0]) / s, (b[1] - a[1]) / s]; }
  near(x, z, f, R = 1) { const o = new Set(); const i = Math.floor(x / 40), j = Math.floor(z / 40); for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) for (const l of this.sg.get((i + a) * 4096 + j + b) || []) if (!f || f(l)) o.add(l); return [...o]; }
  street(x, z, y) { const u = tunnel(x, z, y); if (u?.in) return u.T === TUN ? 'Túnel de la Alcazaba' : 'Túnel de Mundo Nuevo'; let bd = 26, bn = ''; for (const l of this.near(x, z, l => l.name && !l.tun)) for (let j = 1; j < l.pts.length; j++) { const a = l.pts[j - 1], b = l.pts[j], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < bd) { bd = d; bn = l.name; } } return bn; }
}
