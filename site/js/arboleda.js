// The great trees round the statue of Cánovas, after Street View and the satellite picture: the rubber fig that covers most of the traffic island, on a cluster of trunks,
// the one across the avenue, the dark mass in the garden of the Hospital Noble, the giant birds of paradise by the statue, and the planes and palms round about
import { T } from './core.js';
import { G, crown } from './trees.js';
import { limb } from './ficus.js';
import { MORE, NOTREE } from './muelle.js';
const rnd = s => () => (s = (s * 16807) % 2147483647) / 2147483647, TAU = Math.PI * 2;
// x, z, half width along x and along z, height, where the crown leans to
const FIGS = [[345.8, -92.3, 19.5, 17, 18.5, 0, 0, 7], [369, -63.2, 11, 7.6, 14.5, 1.5, -2.6, 4], [377.6, -142.4, 8.6, 9.6, 15, -.6, 0, 4]];
const PLUMES = [[361.8, -94.4, 1], [359.6, -92.6, .8]];
// kinds of trees.js: 1 date palm, 2 pine, 4 cypress, 6 plane, 7 fan palm
const TREES = [[353, -129.5, 6, 1.1], [348, -138, 6, 1.25], [347.5, -146.5, 6, 1.2], [349, -165, 6, 1.15], [351, -173, 6, 1.25], [353, -181, 6, 1.1], [349.4, -153, 4, 1.15], [348, -158.6, 1, 1.2], // the walk of the Plaza del General Torrijos
  [380.6, -151.2, 1, 1.3], [367, -129.8, 1, 1.2], [378.6, -125.4, 1, 1.3], [367.6, -124, 1, 1.15], [367.2, -117.6, 1, 1.25], [374.4, -115, 1, 1.2], [383, -117.5, 1, 1.1], [367.4, -150.5, 7, 1.1], [369.4, -166, 7, 1.15], [369, -186, 1, 1.25], [377, -188.5, 7, 1], // garden of the hospital
  [322.4, -129.4, 2, 1.45], [327.6, -122.6, 2, 1.3], [385.2, -99.8, 7, .85], [388, -94.8, 7, .9], [392.4, -90.6, 7, .85]]; // the bed to the west, and the corner of the hotel
export function growGrove() { for (const [x, z, k, c] of TREES) MORE.push(x, z, k, c); for (const f of FIGS) NOTREE.push([f[0], f[1], f[7] + 1]); }
const at = (x, z, a, r) => [x + Math.cos(a) * r, z + Math.sin(a) * r];
function fig([, , A, B, H, ox, oz, nt], seed, far, ok = () => 1) {
  const g = new G(), r = rnd(seed), big = nt > 5, R0 = big ? 2.7 : 1.1, tr = [], blobs = [], e = Math.min(A, B) / 15;
  for (let i = 0; i < nt; i++) { // trunks that began as hanging roots, grown together at the foot
    const [x, z] = i ? at(0, 0, i / (nt - 1) * TAU + r() * .5, R0 * (.75 + r() * .5)) : [0, 0], w = i ? .3 + r() * .22 : big ? .95 : .6; tr.push([x, z]);
    limb(g, [[x * 1.25, -.7, z * 1.25], [x * 1.1, .3, z * 1.1], [x, 1.4, z], [x * .85, 3.4, z * .85], [x * .8, 5.6, z * .8]], [w * 1.9, w * 1.45, w * 1.05, w * .85, w * .7], far ? 5 : 14, far ? 0 : [1, 1, .8, .5, .3]);
    if (!far) for (let j = 0; j < 3; j++) { const a = Math.atan2(z, x) + (r() - .5) * (i ? 1.6 : 6), l0 = 1.6 + r() * 2.2; let l = l0; while (l > .3 && !(ok(x * 1.1 + Math.cos(a) * (l * .5 + .3), z * 1.1 + Math.sin(a) * (l * .5 + .3)) && ok(x * 1.1 + Math.cos(a + .3) * (l + .5), z * 1.1 + Math.sin(a + .3) * (l + .5)))) l -= .2; if (l > .3) limb(g, [[x * 1.1, .5, z * 1.1], [x * 1.1 + Math.cos(a) * l * .5, .15, z * 1.1 + Math.sin(a) * l * .5], [x * 1.1 + Math.cos(a + .3) * l, -.12, z * 1.1 + Math.sin(a + .3) * l]], [.26, .17, .06], 6); }
  }
  const ring = (n, k, y, q, w, ph) => { for (let i = 0; i < n; i++) {
    const a = (i + ph) / n * TAU + (r() - .5) * .3, b = q * (.88 + r() * .2), x = ox + Math.cos(a) * (A * k - b * w * .5), z = oz + Math.sin(a) * (B * k - b * w * .5), h = y * H * (.95 + r() * .1); blobs.push([x, h, z, b, w]);
    const [tx, tz] = tr[i % nt]; limb(g, [[tx * .85, 3 + r(), tz * .85], [tx + (x - tx) * .28, h * .52, tz + (z - tz) * .28], [tx + (x - tx) * .62, h * .8, tz + (z - tz) * .62], [x, h, z]], [.42 * (.7 + e * .5), .34 * (.7 + e * .5), .22, .08], far ? 3 : 7);
    if (!far && i % 2) for (let j = 0; j < 3; j++) { const t = .25 + r() * .3, X = tx + (x - tx) * t, Z = tz + (z - tz) * t, Y = h * (.5 + t * .35); limb(g, [[X, Y, Z], [X + .12, Y - 1.4 - r() * 1.8, Z + (r() - .5) * .3]], [.04, .012], 3); }
  } };
  const u = big ? 4.3 : Math.max(2.5, Math.min(A, B) * .36);
  ring(big ? 12 : 7, .93, .52, u * .92, 1.3, 0); ring(big ? 9 : 5, .62, .72, u, 1.3, .4); if (big) ring(4, .3, .8, u, 1.3, .2); blobs.push([ox * .7, H - u, oz * .7, u, 1.4]);
  if (big) for (let i = 0; i < 5; i++) { const [x, z] = at(0, 0, i / 5 * TAU + .5, 3.6 + r()); blobs.push([x, 3.6 + r() * 1.3, z, 1.7 + r() * .4, 1.1]); } // leafy shoots that hide the trunks
  crown(g, r, blobs, far ? (big ? 130 : 60) : big ? 3000 : 1000, far ? 3.6 : 1.55, [0, 1], [.34, .36, .30], [.98, .98, .78], far ? 0 : 2, far); return g.build();
}
function plume(seed, far) { // giant bird of paradise: leaning stems, each with a fan of torn leaves
  const g = new G(), r = rnd(seed), n = far ? 7 : 17, C = [[.10, .19, .055], [.13, .24, .07], [.085, .155, .05]];
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996, d = .3 + 1.5 * Math.sqrt(i / n), [x, z] = at(0, 0, a, d), h = 5 - d * 1.5 + r() * 1.3, [tx, tz] = at(x, z, a, .25 + d * .45); g.trunk([[x, -.3, z], [(x + tx) / 2, h * .5, (z + tz) / 2], [tx, h, tz]], [.13, .1, .08], far ? 3 : 6, [.5, .44, .34]);
    const f = r() * 3.14, dx = Math.cos(f), dz = Math.sin(f), m = far ? 5 : 9;
    for (let j = 0; j < m; j++) { // the fan lies in one plane; every leaf arches outwards and hangs at the tip
      const s = (j / (m - 1) - .5) * 2, t = s * 1.45, L = 2.5 + r() * .7, w = .34 + r() * .1, col = C[(i + j) % 3]; let px = tx, py = h, pz = tz, e = Math.PI / 2 - t; const seg = far ? 2 : 4;
      for (let k = 0; k < seg; k++) { const l = L / seg, q = (k + 1) / seg, W = v => w * Math.sin(Math.PI * Math.min(1, Math.max(.06, (v - .12) / .92))), nx = px + Math.cos(e) * l * dx, ny = py + Math.sin(e) * l, nz = pz + Math.cos(e) * l * dz, a0 = W(k / seg), a1 = W(q); g.quad([px - dz * a0, py, pz + dx * a0], [px + dz * a0, py, pz - dx * a0], [nx + dz * a1, ny, nz - dx * a1], [nx - dz * a1, ny, nz + dx * a1], [dx * -Math.sin(e) * .6, .75, dz * -Math.sin(e) * .6], [3, 1], col.map(c => c * (2.1 + .5 * q))); px = nx; py = ny; pz = nz; e -= Math.sign(s || 1) * (.16 + .5 * Math.abs(s)) * (4 / seg) * .55; }
    }
  } return g.build();
}
export function grove(scene, S, leaf, earth) {
  const out = [], M = new T.Matrix4(), one = (geo, x, z, s, ry) => { const o = new T.InstancedMesh(geo, leaf, 1); M.compose(new T.Vector3(x, S.h(x, z), z), new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), ry), new T.Vector3(s, s, s)); o.setMatrixAt(0, M); o.castShadow = o.receiveShadow = true; o.computeBoundingSphere(); scene.add(o); return o; };
  FIGS.forEach((f, i) => {
    const [x, z, A, B, H, ox, oz, nt] = f, y = S.h(x, z); out.push({ x, z, r: A, o: [0, 1].map(k => one(fig(f, 17 + i * 12, k, (X, Z) => !S.walk || !S.walk.road(x + X, z + Z)), x, z, 1, 0)) }); S.circle(x, z, nt > 5 ? 3.3 : 1.7, -50, y + 6); S.crown(x + ox, z + oz, Math.min(A, B) * .95, y + H * .36, y + H);
    { // bare earth with dry leaves, laid over the lawn as far as the shade is deep
      const R = nt > 5 ? 8.6 : 3, p = [], c = [], n = [], ix = [], q = rnd(5 + i), K = 28, U = 7, sd = (X, Z) => !S.walk || !S.walk.road(X, Z); p.push(x, S.h(x, z) + .1, z); n.push(0, 1, 0); c.push(.17, .10, .055);
      for (let u = 1; u <= U; u++) for (let k = 0; k < K; k++) { const a = k / K * TAU; let l = R * u / U * (1 + .13 * Math.sin(a * 3 + i) + .07 * Math.sin(a * 7)); while (l > .4 && !sd(...at(x, z, a, l + .75))) l -= .3; const [X, Z] = at(x, z, a, l), t = .8 + q() * .5, e = u === U; p.push(X, S.h(X, Z) + (e ? .005 : .05 + .03 * q()), Z); n.push(0, 1, 0); c.push(.19 * t, .115 * t, .06 * t); const b = 1 + (u - 1) * K, k1 = (k + 1) % K; if (u === 1) ix.push(0, 1 + k1, 1 + k); else ix.push(b - K + k, b - K + k1, b + k, b - K + k1, b + k1, b + k); }
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(n, 3)); g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); g.setIndex(ix); const o = new T.Mesh(g, earth); o.receiveShadow = true; scene.add(o);
    }
  });
  const P = [0, 1].map(k => plume(9, k)); PLUMES.forEach(([x, z, s], i) => { out.push({ x, z, r: 3, o: P.map(g => one(g, x, z, s, i * 2)) }); S.circle(x, z, 1.4 * s, -50, S.h(x, z) + 4); });
  return (c, near) => { for (const t of out) { const n = Math.hypot(t.x - c.x, t.z - c.z, c.y * .8) < near + 15 + t.r; t.o[0].visible = n; t.o[1].visible = !n; } };
}
