// The sardine grill of the beach bars: an old rowing boat full of sand, olive wood embers and a row of espetos
import { T, LITE } from './core.js';
const beam = t => .74 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t < 0 ? t * .86 : t), 2.7)), .72), rim = t => .80 + (t > 0 ? .34 * t * t : .12 * t * t), keel = t => .10 + (t > 0 ? .52 * t ** 5 : .10 * t ** 4);
// a point of the hull: t from stern (-1) to bow (1), u from one gunwale (-1) over the keel (0) to the other (1)
export const hullAt = (t, u, out = 0) => { const a = Math.abs(u), b = beam(t), y = keel(t) + (rim(t) - keel(t)) * Math.pow(a, 1.9), w = b * Math.pow(Math.sin(Math.min(1, a) * 1.5708), .8); return [t * 2.35 + (t > 0 ? .16 * t * Math.pow(a, 1.5) : 0), y, Math.sign(u) * (w + out)]; };
const skin = (f, n, m) => { const p = [], q = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) p.push(...f(i / n, j / m)); for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; q.push(a, b, b + 1, a, b + 1, a + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(q); g.computeVertexNormals(); return g; };
const rnd = s => { let q = s; return () => (q = q * 16807 % 2147483647) / 2147483647; };
let F; const fish = () => F || (F = [0, 1].map(k => skin((i, j) => { // half of a sardine, back or belly, along z
  const h = .031 * Math.pow(Math.sin(Math.min(1, i * 1.02 + .05) * 3.05), .62) * (i > .85 ? .8 : 1), a = (k ? Math.PI : 0) + j * Math.PI, z = (i - .5) * .25; return [Math.cos(a) * h * .55, Math.sin(a) * h * (k ? 1.1 : .9), z]; }, 9, 5)));
// one espeto: a split cane with its sardines, standing in the sand and leaning along +z
export function espeto(P, n = 6, seed = 7, len = .86) {
  const r = rnd(seed * 7919 + 13); P.box(0, 0, 0, .030, len, .010, '#c9a56a'); P.gable(0, len, 0, .030, .06, .010, '#b98f52');
  for (let i = 0; i < n; i++) { const y = len * .36 + i * .070, a = Math.PI / 2 + (r() - .5) * .16, tilt = (r() - .5) * .14; P.push(0, y, .006, a); const [b, c] = fish(); P.geo(b, ['#7c8b98', '#8d8068', '#a5824c'][Math.floor(r() * 3)], 0, 0, 0, 0, 0, tilt); P.geo(c, ['#f0f1ec', '#eadcb8', '#e8c27e'][Math.floor(r() * 3)], 0, 0, 0, 0, 0, tilt);
    if (!LITE) { for (const s of [-1, 1]) P.geo(new T.ConeGeometry(.026, .050, 4).rotateX(-Math.PI / 2).scale(.25, 1, 1), '#6d6a60', 0, 0, s * .009 - Math.sin(tilt) * .11, 0.138, 0, tilt); P.ball(.011, .004 + Math.sin(tilt) * .08, -.105, .0055, '#14130f'); P.ball(-.011, .004 + Math.sin(tilt) * .08, -.105, .0055, '#14130f'); }
    P.pop(); }
}
export function grill(P, seed = 1, count = 9) {
  const r = rnd(seed * 104729 + 7), N = LITE ? 14 : 34, band = (u0, u1, c) => { for (const s of [-1, 1]) P.geo(skin((i, j) => hullAt(-1 + 2 * i, s * (u0 + (u1 - u0) * j)), N, LITE ? 3 : 7), c); };
  band(0, .62, '#f3efe4'); band(.62, .66, '#b5402f'); band(.66, .90, '#f3efe4'); band(.90, 1, '#1f58a0');
  P.geo(skin((i, j) => { const p = hullAt(-1, j * 2 - 1); return [p[0] + i * .001, p[1] + (rim(-1) - p[1]) * i, p[2]]; }, 1, 14), '#ece7da'); // transom
  for (const s of [-1, 1]) for (let i = 0; i < N; i++) { const a = hullAt(-1 + 2 * i / N, s, .012), b = hullAt(-1 + 2 * (i + 1) / N, s, .012); P.bar(a, b, .034, '#1f58a0'); } { const a = hullAt(-1, -1), b = hullAt(-1, 1); P.bar(a, b, .036, '#1f58a0'); } P.bar([2.42, .80, 0], [2.54, rim(1) + .10, 0], .045, '#1f58a0'); P.ball(2.54, rim(1) + .10, 0, .045, '#1f58a0');
  // sand up to the rim, with a hollow for the fire
  P.geo(skin((i, j) => { const t = -.96 + 1.88 * i, u = j * 2 - 1, w = beam(t) * .95 * u; return [t * 2.35, rim(t) - .10 + .055 * Math.cos(u * 1.5) + .022 * Math.sin(i * 37 + j * 9) * Math.sin(j * 23 + i * 5), w]; }, LITE ? 12 : 44, LITE ? 4 : 16), '#8a7357');
  P.geo(skin((i, j) => { const a = j * 6.2832, k = i; return [-.25 + Math.cos(a) * k * 1.5, rim(0) - .02 + .03 * (1 - k) + .012 * Math.sin(a * 9 + k * 20), -.24 + Math.sin(a) * k * .27]; }, 5, 28), '#4a443f'); // ash
  for (let i = 0; i < (LITE ? 16 : 90); i++) { const x = -.25 + (r() - .5) * 2.6, z = -.24 + (r() - .5) * .38, s = .035 + r() * .055, hot = r(); P.geo(new T.DodecahedronGeometry(s, 0), hot > .5 ? '#ff5a14' : hot > .3 ? '#c23a10' : hot > .15 ? '#2b2623' : '#8f8880', hot > .3 ? 2.6 : 0, x, rim(0) + .02 + r() * .05, z, r() * 6, r() * 6); }
  for (const [x, z, a, l] of [[-1.25, -.27, .12, .75], [-.55, -.36, -.1, .8], [.2, -.34, .08, .7], [.75, -.26, -.18, .6], [-.2, -.24, .3, .55], [-.95, -.18, -.25, .5]]) { P.push(x, rim(0) + .10 + r() * .05, z, a); P.geo(new T.CylinderGeometry(.052, .062, l, 8).rotateZ(Math.PI / 2), '#3a2d25'); for (const s of [-1, 1]) P.geo(new T.CylinderGeometry(.047, .047, .012, 8).rotateZ(Math.PI / 2), '#a98a63', 0, s * l / 2, 0, 0); P.geo(new T.CylinderGeometry(.056, .060, l * .4, 8).rotateZ(Math.PI / 2), '#e8480f', 2.4, l * .1, -.012, 0); P.pop(); }
  for (let i = 0; i < count; i++) { const x = -1.42 + i * (2.35 / (count - 1)) + (r() - .5) * .04; P.push(x, rim(0) - .14, .20 + (r() - .5) * .03, 0); P.geo && lean(P, -.36 - r() * .10, () => espeto(P, 5 + Math.floor(r() * 2), seed * 31 + i)); P.pop(); }
  for (const x of [-1.25, 1.05]) { P.box(x, 0, 0, .16, .16, 1.15, '#6b4a30'); for (const s of [-1, 1]) P.bar([x, .05, s * .50], [x, .50, s * .52], .055, '#7a5637'); } // cradle
}
const lean = (P, a, f) => { P.s.push(P.m.clone()); P.m.multiply(new T.Matrix4().makeRotationX(a)); f(); P.pop(); };
