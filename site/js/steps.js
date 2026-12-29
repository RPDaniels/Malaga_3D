// Steps. Where the map has a flight of stairs, or a paved footway climbs more than any ramp could, the slope is laid out in treads with a stone nosing (data/steps.json, from tools/bake_steps.py)
import { Kit, kitMat } from './kit.js';
import { corten } from './coracha.js';
const TOP = '#d2c7b4', NOSE = '#ece4d3', FACE = '#aa9c87', SIDE = '#b5a68d';
// one face, straight into the lists; faces of a flight share one entry, so that a flight comes and goes as a whole
function face(K, a, b, c, d, col, nx, ny, nz) { const [r, g, l] = col; for (const p of [a, b, c, a, c, d]) { K.p.push(p[0], p[1], p[2]); K.n.push(nx, ny, nz); K.c.push(r, g, l); K.e.push(0); } }
export function flights(scene, S, D, T) {
  const K = new Kit(), C = Object.fromEntries(Object.entries({ TOP, NOSE, FACE, SIDE, top: '#80532f', nose: '#a06c42', face: '#5c3b24', side: '#6e472b' }).map(([k, v]) => { const c = new T.Color(v); return [k, [c.r, c.g, c.b]]; })), G = .25; let treads = 0, n = 0;
  for (const L of D.s) {
    const p = []; for (let i = 1; i < L.length; i += 2) p.push([L[i] / 16, L[i + 1] / 16]); const cum = [0]; for (let i = 1; i < p.length; i++) cum.push(cum[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const len = cum[cum.length - 1]; if (len < 1) continue;
    const at = s => { let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const l = cum[i] - cum[i - 1] || 1, t = (s - cum[i - 1]) / l, dir = j => { const m = cum[j] - cum[j - 1] || 1; return [(p[j][0] - p[j - 1][0]) / m, (p[j][1] - p[j - 1][1]) / m]; }; let [u, v] = dir(i); for (const [j, q] of [[i - 1, s - cum[i - 1]], [i + 1, cum[i] - s]]) if (j > 0 && j < cum.length && q < .8) { const o = dir(j), w = .5 + q / 1.6; if (o[0] * u + o[1] * v > -.2) { u = u * w + o[0] * (1 - w); v = v * w + o[1] * (1 - w); } } const m = Math.hypot(u, v) || 1; return [p[i - 1][0] + (p[i][0] - p[i - 1][0]) * t, p[i - 1][1] + (p[i][1] - p[i - 1][1]) * t, u / m, v / m]; };
    const N = Math.max(4, Math.round(len / G)), d = len / N, Q = Array.from({ length: N + 1 }, (_, i) => at(i * d)), h0 = Q.map(q => S.h(q[0], q[1])), ok = Q.map((q, i) => !S.open.road(q[0], q[1]) && S.top(q[0], q[1]) < h0[i] + .45 && !S.wet(q[0], q[1]));
    const H = h0.map((_, i) => { let a = 0, w = 0; for (let j = Math.max(0, i - 2); j <= Math.min(N, i + 2); j++) { a += h0[j]; w++; } return i && i < N ? a / w : h0[i]; });
    // stretches that rise or fall without a break
    for (let i = 0; i < N;) {
      const g = k => (H[k + 1] - H[k]) / d; if (!ok[i] || !ok[i + 1] || Math.abs(g(i)) < .1) { i++; continue; } const up = Math.sign(g(i)); let j = i, flat = 0, last = i + 1; while (j < N && ok[j + 1] && g(j) * up > -.03) { if (Math.abs(g(j)) < .07) flat += d; else { flat = 0; last = j + 1; } if (flat > 1.1) break; j++; }
      const a = up > 0 ? i : last, b = up > 0 ? last : i, rise = H[b] - H[a], run = Math.abs(b - a) * d; i = Math.max(i + 1, last); if (rise < .3 || run < .5) continue; const m = Math.max(2, Math.min(Math.round(rise / .17), Math.floor(run / .25))), r = rise / m; if (r > .42) continue;
      // as wide as the way itself
      const s = up, half = []; for (let k = Math.min(a, b); k <= Math.max(a, b); k += 2) { const [x, z, u, v] = Q[k], rb = S.rib.h(x, z) !== undefined; let w = rb ? .5 : 1.1; for (const e of [-1, 1]) for (let t = .5; t <= (rb ? 6 : 1.1); t += .2) { const X = x - v * t * e, Z = z + u * t * e, y = S.h(X, Z); if (rb && (S.rib.h(X, Z) === undefined || Math.abs(y - h0[k]) > .3) || S.top(X, Z) > y + .5 || S.open.road(X, Z)) { if (e < 0) w = t - .2; else w = Math.min(w, t - .2); break; } if (e < 0) w = t; else if (t + .2 > w) break; } half.push(w); } half.sort((x, y) => x - y); const W = Math.max(.7, half[Math.floor(half.length * .35)]) + (S.rib.h(Q[a][0], Q[a][1]) !== undefined ? .16 : 0);
      const cut = [a]; for (let k = 1, q = a; k < m; k++) { const y = H[a] + r * k; while (q !== b && H[q + s] < y) q += s; const t = q === b ? 0 : (y - H[q]) / (H[q + s] - H[q] || 1); cut.push(q + s * Math.max(0, Math.min(1, t))); } cut.push(b);
      for (let k = 1; k <= m; k++) cut[k] = s > 0 ? Math.max(cut[k], cut[k - 1] + .2 / d * .9) : Math.min(cut[k], cut[k - 1] - .2 / d * .9);
      const over = (cut[m] - b) * s; if (over > 0) for (let k = 1; k <= m; k++) cut[k] -= over * s * k / m;
      const x0 = Q[a], steel = x0[0] > -36 && x0[0] < -8 && x0[1] < -290 && x0[1] > -318, c = steel ? [C.top, C.nose, C.face, C.side] : [C.TOP, C.NOSE, C.FACE, C.SIDE], from = K.p.length / 3, E = cut.map(q => { const [x, z, u, v] = at(q * d); return { l: [x + v * W, z - u * W], r: [x - v * W, z + u * W], u: u * s, v: v * s }; });
      for (let k = 0; k < m; k++) { const e = E[k], f = E[k + 1], y = H[a] + r * (k + 1) + .012, y0 = y - r - .02, V = (q, h) => [q[0], h, q[1]], mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t], t = Math.min(.45, .055 / Math.max(.1, Math.hypot(f.l[0] - e.l[0] + f.r[0] - e.r[0], f.l[1] - e.l[1] + f.r[1] - e.r[1]) / 2)), nl = mix(e.l, f.l, t), nr = mix(e.r, f.r, t), low = y0 - .35;
        face(K, V(e.l, y), V(e.r, y), V(nr, y), V(nl, y), c[1], 0, 1, 0); face(K, V(nl, y), V(nr, y), V(f.r, y), V(f.l, y), c[0], 0, 1, 0); face(K, V(e.l, y0), V(e.r, y0), V(e.r, y - .045), V(e.l, y - .045), c[2], -e.u, 0, -e.v); face(K, V(e.l, y - .045), V(e.r, y - .045), V(e.r, y), V(e.l, y), c[1], -e.u, 0, -e.v);
        face(K, V(e.l, low), V(f.l, low), V(f.l, y), V(e.l, y), c[3], e.v * s, 0, -e.u * s); face(K, V(e.r, low), V(f.r, low), V(f.r, y), V(e.r, y), c[3], -e.v * s, 0, e.u * s); S.solid([[e.l, e.r, f.r, f.l]], -50, y); }
      { const e = E[m], y = H[b] + .012; face(K, [e.l[0], y - r - .3, e.l[1]], [e.r[0], y - r - .3, e.r[1]], [e.r[0], y, e.r[1]], [e.l[0], y, e.l[1]], c[2], e.u, 0, e.v); }
      K.q.push(from, K.p.length / 3 - from); treads += m; n++; (S.stairs ||= []).push([x0[0], x0[1], x0[2] * s, x0[3] * s, rise, W, m, run]);
    }
  }
  if (n) scene.add(K.mesh(kitMat(.35, {}, .02))); S.treads = [n, treads]; corten(scene, S);
}
