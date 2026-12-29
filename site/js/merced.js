// Plaza de la Merced: the low stone wall with its iron railing, and the eight ways in between stone pillars topped with urns or lions, after photographs
import { T, LOW, LITE } from './core.js';
import { Kit, kitMat } from './kit.js';
// the four sides, each through two points, and the radius of the corner at its end: north-west, north-east, south-east, south-west
const SIDES = [[[-173.6, -490.7], [-152.2, -521.7], 3.4], [[-142.2, -520.7], [-104.5, -496.7], 5.5], [[-98.3, -484.3], [-128.6, -439.7], 3], [[-141.5, -442], [-181.5, -467.5], 5]];
const GATES = [[-167.9, -499.8, 4, 1], [-144, -521.9, 4.6], [-123, -508.6, 5], [-102.8, -495.2, 4.6], [-113.8, -463.7, 4.4, 1], [-137.5, -439.4, 4.3], [-158.9, -453.1, 4.3], [-179.5, -466.2, 4.6]]; // x, z, width, lions
const HW = .24, WALL = .5, TOP = 1.1, IRON = '#2b2f31', CREAM = '#e2d8c3', CAP = '#d9cdb3';
const PATH = (() => { // the outline as closely spaced points: [x, z, distance along]
  const cross = ([a, b], [c, d]) => { const ux = b[0] - a[0], uz = b[1] - a[1], vx = d[0] - c[0], vz = d[1] - c[1], t = ((c[0] - a[0]) * vz - (c[1] - a[1]) * vx) / (ux * vz - uz * vx); return [a[0] + ux * t, a[1] + uz * t]; }, C = SIDES.map((s, i) => cross(s, SIDES[(i + 1) % 4])), P = [];
  C.forEach((c, i) => { const R = SIDES[i][2], a = C[(i + 3) % 4], b = C[(i + 1) % 4], u = [a[0] - c[0], a[1] - c[1]], v = [b[0] - c[0], b[1] - c[1]], lu = Math.hypot(...u), lv = Math.hypot(...v); for (let j = 0; j <= 10; j++) { const t = j / 10, p = (1 - t) * (1 - t) * R, q = t * t * R; P.push([c[0] + u[0] / lu * p + v[0] / lv * q, c[1] + u[1] / lu * p + v[1] / lv * q]); } });
  const o = []; let s = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.ceil(L / .25)); for (let j = 0; j < n; j++) o.push([p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n, s + L * j / n]); s += L; }); o.len = s; return o;
})();
const at = s => { s = (s % PATH.len + PATH.len) % PATH.len; let a = 0, b = PATH.length - 1; while (a < b) { const m = (a + b + 1) >> 1; PATH[m][2] <= s ? a = m : b = m - 1; } const p = PATH[a], q = PATH[(a + 1) % PATH.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, t = (s - p[2]) / L; return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t, (q[0] - p[0]) / L, (q[1] - p[1]) / L]; };
const DOORS = GATES.map(([x, z, w, lion]) => { let b = PATH[0], d = 1e9; for (const p of PATH) { const e = Math.hypot(p[0] - x, p[1] - z); if (e < d) { d = e; b = p; } } return { s: b[2], w, lion }; }).sort((a, b) => a.s - b.s);
const RUNS = DOORS.map((d, i) => { const e = DOORS[(i + 1) % DOORS.length]; return [d.s + d.w / 2, e.s - e.w / 2 + (i === DOORS.length - 1 ? PATH.len : 0)]; }); // stretches of wall from pillar to pillar
// is there a wall or a pillar within r of this point?
export const byWall = (x, z, r = .8) => { if (x < -192 || x > -90 || z < -530 || z > -432) return false; return PATH.some(p => Math.hypot(p[0] - x, p[1] - z) < r + HW && !DOORS.some(d => Math.abs((p[2] - d.s + PATH.len * 1.5) % PATH.len - PATH.len / 2) < d.w / 2 - .4)); };

function lion(k) { // lying, looking along +z, about 75 cm long
  const e = (x, y, z, a, b, c, rx = 0) => { const g = new T.SphereGeometry(1, LITE ? 7 : 14, LITE ? 5 : 10); g.scale(a, b, c); k.geo(g, CREAM, 0, x, y, z, 0, rx); };
  k.geo(new T.BoxGeometry(.44, .06, .74), CREAM, 0, 0, .03, 0); e(0, .2, -.08, .14, .13, .3); e(0, .27, .12, .15, .19, .16, -.3); e(0, .45, .2, .16, .18, .13, -.15); e(0, .47, .29, .095, .11, .1); e(0, .43, .38, .055, .05, .06); // body, chest, mane, head, muzzle
  for (const s of [-1, 1]) { e(s * .13, .17, -.24, .09, .13, .14); e(s * .15, .085, -.08, .045, .035, .13); e(s * .1, .09, .3, .042, .04, .17); e(s * .1, .58, .22, .03, .035, .02); } k.geo(new T.TorusGeometry(.1, .02, 5, 10, 4), CREAM, 0, .15, .12, -.32, .4, 1.3);
}
function pillar(k, l) { // plinth, shaft, mouldings and what crowns it
  const b = (y, w, h, c) => k.geo(new T.BoxGeometry(w, h, w), c, 0, 0, y + h / 2, 0); b(-.3, .74, .84, '#cdbf9f'); b(.54, .66, .08, CAP); b(.62, .5, 1.12, CREAM); for (let i = 0; i < 4; i++) k.geo(new T.BoxGeometry(.32, .86, .02), CAP, 0, Math.sin(i * Math.PI / 2) * .252, 1.18, Math.cos(i * Math.PI / 2) * .252, i * Math.PI / 2); b(1.74, .58, .07, CAP); b(1.81, .68, .09, CREAM); b(1.9, .56, .06, CAP);
  if (l) { k.push(0, 1.96, 0); lion(k); k.pop(); } else k.geo(new T.LatheGeometry([[0, 0], [.17, 0], [.17, .05], [.08, .1], [.07, .16], [.15, .26], [.2, .38], [.19, .46], [.25, .54], [.25, .57], [.18, .57], [.15, .48], [0, .47]].map(p => new T.Vector2(...p)), LITE ? 10 : 22), CREAM, 0, 0, 1.96, 0);
}
export function merced(scene, S) {
  const st = kitMat(.3), K = new Kit(); K.full = true;
  // a bar from one point of the outline to another, sheared to follow the ground
  const bar = (k, a, b, ya, yb, y, h, w, col, off = 0) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), g = new T.BoxGeometry(L, h, w), P = g.attributes.position; for (let i = 0; i < P.count; i++) P.setY(i, P.getY(i) + P.getX(i) / L * (yb - ya)); const c = -(b[1] - a[1]) / L, d = (b[0] - a[0]) / L; k.geo(g, col, 0, (a[0] + b[0]) / 2 + c * off, (ya + yb) / 2 + y + h / 2, (a[1] + b[1]) / 2 + d * off, Math.atan2(a[1] - b[1], b[0] - a[0])); };
  RUNS.forEach(([s0, s1], r) => {
    const n = Math.round((s1 - s0) / .95), q = i => { const p = at(s0 + (s1 - s0) * i / n); return [p[0], p[1], S.h(p[0], p[1])]; }, tan = r > 4;
    for (let i = 0; i < n; i++) { const a = q(i), b = q(i + 1), v = Math.abs(Math.sin(i * 12.9 + r * 7.1) * 43758.5) % 1, c = new T.Color(tan ? '#c6ad84' : '#ad8468').multiplyScalar(.88 + .2 * v), u = (b[0] - a[0]) * .012, w = (b[1] - a[1]) * .012; bar(K, a, b, a[2], b[2], -.35, .35 + WALL - .1, HW * 2 - .05, '#8d7a62'); bar(K, [a[0] + u, a[1] + w], [b[0] - u, b[1] - w], a[2], b[2], -.35, .35 + WALL - .11, HW * 2, '#' + c.getHexString()); bar(K, a, b, a[2], b[2], WALL - .1, .1, HW * 2 + .1, CREAM); S.seg(a[0], a[1], b[0], b[1], HW, Math.max(a[2], b[2]) + TOP); }
    // the railing: what shows from afar first, then the uprights, then the scrolls
    const k = new Kit(), cut = [], m = Math.max(1, Math.round((s1 - s0 - .5) / 2.3)), D = (s1 - s0 - .5) / m, g = s => { const p = at(s); return [p[0], p[1], S.h(p[0], p[1]), Math.atan2(-p[3], p[2])]; }; k.full = true;
    for (let i = 0; i <= m; i++) { const p = g(s0 + .25 + D * i); k.geo(new T.BoxGeometry(.045, TOP - WALL + .04, .045), IRON, 0, p[0], p[2] + (TOP + WALL) / 2 + .02, p[1], p[3]); k.geo(new T.SphereGeometry(.042, 7, 5), IRON, 0, p[0], p[2] + TOP + .07, p[1]); if (i < m) for (let j = 0; j < 3; j++) { const a = g(s0 + .25 + D * (i + j / 3)), b = g(s0 + .25 + D * (i + (j + 1) / 3)); bar(k, a, b, a[2], b[2], TOP - .035, .035, .045, IRON); bar(k, a, b, a[2], b[2], WALL + .04, .022, .03, IRON); } }
    cut[0] = k.p.length / 3; const N = Math.round(D / (LITE ? .26 : .145));
    for (let i = 0; i < m; i++) for (let j = 1; j < N; j++) { const p = g(s0 + .25 + D * (i + j / N)); k.geo(new T.BoxGeometry(LITE ? .022 : .016, TOP - WALL - .08, .016), IRON, 0, p[0], p[2] + (TOP + WALL) / 2, p[1], p[3]); }
    cut[1] = k.p.length / 3; if (!LITE) for (let i = 0; i < m; i++) for (let j = 0; j < N; j++) { const p = g(s0 + .25 + D * (i + (j + .5) / N)); k.geo(new T.TorusGeometry(.046, .0075, 3, 9, 5), IRON, 0, p[0], p[2] + WALL + .115, p[1], p[3], 0, j % 2 ? .6 : 3.7); }
    const o = new T.Mesh(k.geometry(), st), w = new T.Vector3(), B = o.geometry.boundingSphere, f = LITE ? .6 : 1; cut[2] = B ? o.geometry.attributes.position.count : 0; o.castShadow = o.receiveShadow = true; o.onBeforeRender = (R, sc, cam) => { const d = w.copy(B.center).distanceTo(cam.position) - B.radius; o.geometry.setDrawRange(0, cut[d > 90 * f ? 0 : d > 26 * f ? 1 : 2]); }; o.onBeforeShadow = () => o.geometry.setDrawRange(0, cut[LOW ? 0 : 1]); scene.add(o);
  });
  for (const d of DOORS) { const c = at(d.s), out = Math.atan2(c[3], -c[2]); for (const e of [-1, 1]) { const p = at(d.s + e * d.w / 2), y = S.h(p[0], p[1]); K.push(p[0], y, p[1], out + (d.lion ? e * .5 : 0)); pillar(K, d.lion); K.pop(); S.circle(p[0], p[1], .4, -50, y + 2.4); }
    const a = at(d.s - d.w / 2 + .3), b = at(d.s + d.w / 2 - .3); bar(K, a, b, S.h(a[0], a[1]), S.h(b[0], b[1]), -.1, .115, .5, CAP); } // the threshold, worn level with the paving
  scene.add(K.mesh(st));
}
