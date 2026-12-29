// The giant figs of the Alameda Principal: buttressed trunks, wide limbs and crowns that meet over the promenades
import { T } from './core.js';
import { G, crown } from './trees.js';
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647, BK = [.84, .90, 1.0];
// a limb: a tube that follows a curve; `lobe` swells it into the fused roots of an old fig
export function limb(g, pts, rad, sides, lobe) {
  const R = (i, a) => rad[i] * (lobe ? 1 + lobe[i] * (.55 * Math.pow(Math.abs(Math.cos(a * 2.5 + i * .16)), 2) - .22 + .12 * Math.sin(a * 7 + i)) : 1), P = (i, a) => { const r = R(i, a), A = pts[Math.max(0, i - 1)], B = pts[Math.min(pts.length - 1, i + 1)], d = new T.Vector3(B[0] - A[0], B[1] - A[1], B[2] - A[2]).normalize(), u = new T.Vector3(1, 0, 0).addScaledVector(d, -d.x).normalize(), v = new T.Vector3().crossVectors(d, u); return [pts[i][0] + (u.x * Math.cos(a) + v.x * Math.sin(a)) * r, pts[i][1] + (u.y * Math.cos(a) + v.y * Math.sin(a)) * r, pts[i][2] + (u.z * Math.cos(a) + v.z * Math.sin(a)) * r]; };
  for (let i = 0; i < pts.length - 1; i++) for (let s = 0; s < sides; s++) {
    const a = s / sides * 6.2832, b = (s + 1) / sides * 6.2832, q = [P(i, a), P(i + 1, a), P(i + 1, b), P(i, b)], N = q.map((k, j) => { const c = pts[j === 0 || j === 3 ? i : i + 1]; return new T.Vector3(k[0] - c[0], (k[1] - c[1]) * .5, k[2] - c[2]).normalize().toArray(); });
    const sh = q.map((k, j) => { const e = R(j === 0 || j === 3 ? i : i + 1, j < 2 ? a : b) / rad[j === 0 || j === 3 ? i : i + 1], t = (lobe ? .52 + .5 * Math.min(1, Math.max(0, (e - .75) * 1.5)) : .82) * (k[1] > 7 ? .8 : 1); return BK.map(c => c * t); });
    g.quad(...q, N, [3, 0], sh, [[s / sides, 0], [s / sides, 1], [(s + 1) / sides, 1], [(s + 1) / sides, 0]]);
  }
}
function model(seed, far) {
  const g = new G(), r = rnd(seed), lean = [(r() - .5) * 1.4, (r() - .5) * 1.4], n = 5, top = [], y0 = 3 + r() * .8;
  limb(g, [[0, -.7, 0], [0, .25, 0], [lean[0] * .15, 1, lean[1] * .15], [lean[0] * .45, 2.2, lean[1] * .45], [lean[0], y0 + .6, lean[1]]], [1.75, 1.32, .92, .74, .7], far ? 6 : 20, far ? 0 : [1.1, 1, .85, .5, .3]);
  if (!far) for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + r() * .5, l = 1.7 + r() * 1.5, w = .16 + r() * .1; limb(g, [[Math.cos(a) * .7, .55, Math.sin(a) * .7], [Math.cos(a + .1) * l * .6, .16, Math.sin(a + .1) * l * .6], [Math.cos(a + .3) * l, -.12, Math.sin(a + .3) * l]], [w * 1.5, w, w * .4], 6); } // surface roots
  const blobs = [[lean[0], 14.2, lean[1], 3.9, 1.45]];
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283 + (r() - .5) * .6, L = 5.6 + r() * 1.5, h = 9.6 + r() * 2, c = Math.cos(a), s = Math.sin(a), q = [lean[0] + c * L, h, lean[1] + s * L]; blobs.push([q[0], h + .9, q[2], 2.9 + r() * .7, 1.35]); top.push([a, L, h]);
    limb(g, [[lean[0] * .9, y0 - .5, lean[1] * .9], [lean[0] + c * L * .22, y0 + 2.2, lean[1] + s * L * .22], [lean[0] + c * L * .55, y0 + 4.3, lean[1] + s * L * .55], q], [.5, .4, .28, .1], far ? 3 : 8);
    if (!far) for (const k of [-1, 1]) { const b = a + k * (.42 + r() * .25), l = L * (.95 + r() * .3); limb(g, [[lean[0] + c * L * .4, y0 + 3.4, lean[1] + s * L * .4], [lean[0] + Math.cos(b) * l * .72, y0 + 4.9, lean[1] + Math.sin(b) * l * .72], [lean[0] + Math.cos(b) * l, h - .4, lean[1] + Math.sin(b) * l]], [.23, .16, .06], 5); }
    if (!far && i % 2) for (let k = 0; k < 5; k++) { const t = .3 + r() * .3, x = lean[0] + c * L * t, z = lean[1] + s * L * t, y = y0 + 2 + t * 4; limb(g, [[x, y, z], [x + .1, y - 1.2 - r() * 1.6, z + (r() - .5) * .3]], [.035, .012], 3); } // aerial roots
  }
  for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .6; blobs.push([lean[0] + Math.cos(a) * 3.4, 13.4 + r(), lean[1] + Math.sin(a) * 3.4, 2.7 + r() * .5, 1.35]); }
  crown(g, r, blobs, far ? 70 : 1150, far ? 3.4 : 1.7, [0, 1], [.42, .42, .36], [1.12, 1.04, .86], far ? 0 : 2, far); return g.build();
}
// a long bed of bare earth with a granite edge for each pair of roots
function bed() {
  const p = [], n = [], c = [], col = new T.Color(), add = (g, h, x, y, z) => { const q = g.index ? g.toNonIndexed() : g, a = q.attributes.position, m = q.attributes.normal; col.set(h); for (let i = 0; i < a.count; i++) { p.push(a.getX(i) + x, a.getY(i) + y, a.getZ(i) + z); n.push(m.getX(i), m.getY(i), m.getZ(i)); const f = .9 + .2 * Math.abs(Math.sin(a.getX(i) * 9 + a.getZ(i) * 5)); c.push(col.r * f, col.g * f, col.b * f); } };
  const L = 3.1, W = 1.75; for (const s of [-1, 1]) { add(new T.BoxGeometry(L * 2 + .24, .36, .22), '#a89f8f', 0, -.06, s * W); add(new T.BoxGeometry(.22, .36, W * 2 - .2), '#a89f8f', s * L, -.06, 0); }
  const g = new T.PlaneGeometry(L * 2, W * 2, 14, 8); g.rotateX(-Math.PI / 2); const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, .07 + .2 * Math.exp(-.7 * (a.getX(i) ** 2 + a.getZ(i) ** 2)) + .025 * Math.sin(i * 3.7)); g.computeVertexNormals(); add(g, '#7a5b3d', 0, 0, 0);
  const G_ = new T.BufferGeometry(); G_.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G_.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); G_.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return G_;
}
const AX = [[-456, 105], [-585, 150], [-804, 226], [-850, 231]], OFF = 11.6;
// [distance along the avenue, side] with side 1 = south
export function figSpots(S) {
  const cum = [0]; for (let i = 1; i < AX.length; i++) cum.push(cum[i - 1] + Math.hypot(AX[i][0] - AX[i - 1][0], AX[i][1] - AX[i - 1][1]));
  const at = (d, o) => { let i = 1; while (i < AX.length - 1 && cum[i] < d) i++; const a = AX[i - 1], b = AX[i], l = cum[i] - cum[i - 1], u = (b[0] - a[0]) / l, v = (b[1] - a[1]) / l, s = d - cum[i - 1]; return [a[0] + u * s + v * o, a[1] + v * s - u * o, Math.atan2(-v, u)]; }, out = [];
  for (const side of [-1, 1]) for (let d = side < 0 ? 46 : 74; d < 372; d += 14.6) {
    if (d > 113 && d < 166) { if (d < 150) d = 166 - 14.6; continue; } // the crossing of Puerta del Mar and Calle Córdoba
    let best; for (const e of [0, 2, -2, 4, -4, 5.5]) { const [x, z, a] = at(d + e, side * OFF); let ok = true; for (let i = 0; i < 10 && ok; i++) { const t = i * .628; for (const R of [0, 1.6, 3.2]) if (S.top(x + Math.cos(t) * R, z + Math.sin(t) * R) > S.h(x + Math.cos(t) * R, z + Math.sin(t) * R) + .7) ok = false; } if (ok) { best = [x, z, a]; break; } }
    if (best) out.push(best);
  }
  return out;
}
export function figs(scene, S, spots, leaf, earth) {
  const M = [11, 29].map(s => [0, 1].map(f => model(s, f))), B = bed(), bins = new Map(), m = new T.Matrix4(), q = new T.Quaternion(), Y = new T.Vector3(0, 1, 0), v = new T.Vector3(), p = new T.Vector3(), out = [];
  spots.forEach(([x, z, a], i) => { const k = Math.floor(x / 60) * 2 + i % 2; bins.has(k) || bins.set(k, []); bins.get(k).push([x, z, a, i]); S.circle(x, z, 1.05, -50, S.h(x, z) + 6); S.crown(x, z, 9, S.h(x, z) + 5.5, S.h(x, z) + 16); });
  for (const [k, l] of bins) {
    const o = M[Math.abs(k % 2)].map(g => new T.InstancedMesh(g, leaf, l.length)), e = new T.InstancedMesh(B, earth, l.length);
    l.forEach(([x, z, a, i], j) => { const h = Math.abs(Math.sin(i * 12.9 + 4) * 43758.5) % 1, y = S.h(x, z); p.set(x, y, z); q.setFromAxisAngle(Y, a); m.compose(p, q, v.set(1, 1, 1)); e.setMatrixAt(j, m); q.setFromAxisAngle(Y, h * 6.283); m.compose(p, q, v.set(.92 + h * .14, .94 + h * .2, .92 + h * .14)); o.forEach(w => w.setMatrixAt(j, m)); });
    o.forEach(w => { w.castShadow = true; w.receiveShadow = true; w.computeBoundingSphere(); scene.add(w); }); e.receiveShadow = true; e.computeBoundingSphere(); scene.add(e); out.push({ o, e, x: l.reduce((s, w) => s + w[0], 0) / l.length, z: l.reduce((s, w) => s + w[1], 0) / l.length });
  }
  return (c, near) => { for (const t of out) { const d = Math.hypot(t.x - c.x, t.z - c.z, c.y * .8), n = d < near + 25; t.o[0].visible = n; t.o[1].visible = !n; t.e.visible = d < 260; } };
}
