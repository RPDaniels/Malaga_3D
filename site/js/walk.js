// Where people may walk: pavements, footways, paved streets and zebra crossings (data/walk.json, from tools/bake_walk.cjs), and the roadway they keep off
import { BOX, LITE } from './core.js';
import { CYCLE } from './signals.js';
const G = 40, W = LITE ? 1340 : 2680, H = LITE ? 1040 : 2080;
export class Walk {
  constructor(d, edge) {
    this.lines = d.l.map(([rank, n, q, z]) => { const pts = [], cum = [0]; let x = 0, y = 0; for (let i = 0; i < q.length; i += 2) { x += q[i]; y += q[i + 1]; pts.push([x / 8, y / 8]); if (i) { const a = pts[pts.length - 2], b = pts[pts.length - 1]; cum.push(cum[cum.length - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); } } return { rank, name: d.n[n], pts, cum, len: cum[cum.length - 1], sig: z && z.length ? z : null }; });
    this.lines.forEach((l, i) => { l.k = [0, 1].map(e => d.k[i * 2 + e].map(q => [this.lines[q >> 1], q & 1 ? -1 : 1])); }); // what goes on from either end, and which way
    this.sg = new Map(); this.zg = new Map(); const put = (m, x, z, l) => { const k = Math.floor(x / G) * 4096 + Math.floor(z / G); let s = m.get(k); s || m.set(k, s = new Set()); s.add(l); };
    for (const l of this.lines) for (let j = 1; j < l.pts.length; j++) { const a = l.pts[j - 1], b = l.pts[j], c = Math.max(1, Math.ceil((l.cum[j] - l.cum[j - 1]) / 20)); for (let t = 0; t <= c; t++) put(this.sg, a[0] + (b[0] - a[0]) * t / c, a[1] + (b[1] - a[1]) * t / c, l); }
    for (const l of this.lines) if (!l.rank) { const [a, b] = l.pts; Object.assign(l, { cx: (a[0] + b[0]) / 2, cz: (a[1] + b[1]) / 2, ux: (b[0] - a[0]) / l.len, uz: (b[1] - a[1]) / l.len }); for (const s of [-12, 12]) for (const t of [-12, 12]) put(this.zg, l.cx + s, l.cz + t, l); }
    // signed distance to the roadway, positive on it, read in strips to spare the memory
    const M = this.m = new Uint8Array(W * H), n = 8, h = H / n, c = document.createElement('canvas'); c.width = W; c.height = h; const g = c.getContext('2d', { willReadFrequently: true }); for (let i = 0; i < n; i++) { g.drawImage(edge, 0, edge.height * i / n, edge.width, edge.height / n, 0, 0, W, h); const q = g.getImageData(0, 0, W, h).data; for (let j = 0, k = i * h * W; j < q.length; j += 4) M[k++] = q[j]; } c.width = c.height = 1;
  }
  near(x, z, f, R = 1) { const o = new Set(), i = Math.floor(x / G), j = Math.floor(z / G); for (let a = -R; a <= R; a++) for (let b = -R; b <= R; b++) for (const l of this.sg.get((i + a) * 4096 + j + b) || []) if (!f || f(l)) o.add(l); return [...o]; }
  sd(x, z) { const u = (x - BOX.x0) / (BOX.x1 - BOX.x0) * W - .5, v = (z - BOX.z0) / (BOX.z1 - BOX.z0) * H - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j; if (i < 0 || j < 0 || i >= W - 1 || j >= H - 1) return -2; const M = this.m, k = j * W + i; return ((M[k] * (1 - a) + M[k + 1] * a) * (1 - b) + (M[k + W] * (1 - a) + M[k + W + 1] * a) * b) / 63.75 - 2; }
  zebra(x, z) { const s = this.zg.get(Math.floor(x / G) * 4096 + Math.floor(z / G)); if (s) for (const l of s) { const a = x - l.cx, b = z - l.cz; if (Math.abs(a * l.uz - b * l.ux) < 1.9 && Math.abs(a * l.ux + b * l.uz) < l.len / 2 + .3) return l; } return null; }
  road(x, z) { return this.sd(x, z) > -.12 && !this.zebra(x, z); }
  // a step from (x, z) to (X, Z) that would end on the roadway slides along the kerb, or along the side of the crossing
  step(x, z, X, Z) {
    if (!this.road(X, Z)) return [X, Z]; const l = this.zebra(x, z); if (l && this.sd(x, z) > -.2) { const a = X - l.cx, b = Z - l.cz, s = a * l.ux + b * l.uz, t = Math.max(-1.85, Math.min(1.85, b * l.ux - a * l.uz)); const p = [l.cx + l.ux * s - l.uz * t, l.cz + l.uz * s + l.ux * t]; return this.road(...p) ? [x, z] : p; }
    for (let i = 0; i < 3; i++) { const d = this.sd(X, Z) + .16, gx = this.sd(X + .4, Z) - this.sd(X - .4, Z), gz = this.sd(X, Z + .4) - this.sd(X, Z - .4), q = Math.hypot(gx, gz); if (q < .05 || d > .6) return [x, z]; X -= gx / q * d; Z -= gz / q * d; if (!this.road(X, Z)) return [X, Z]; } return [x, z];
  }
  // may somebody set off across now? with lights, while the walking figure is green; without, when no car is close
  may(l, t, cars, wait) { if (l.sig) { const c = (((t + l.sig[0] + l.sig[1] * 20) % CYCLE) + CYCLE) % CYCLE; return c > 20 && c < 33 - Math.min(9, l.len / 1.3 - 2); } if (wait > 7 || !cars) return true; for (const a of cars) if (a.l && a.v > 1.2) { const x = l.cx - a.x, z = l.cz - a.z, d = x * Math.sin(a.yaw) + z * Math.cos(a.yaw); if (d > -2 && d < 6 + a.v * 1.8 && Math.abs(x * Math.cos(a.yaw) - z * Math.sin(a.yaw)) < l.len / 2 + 1) return false; } return true; }
}
