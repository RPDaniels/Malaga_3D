// Ave Quiromántica (José Seguiri, 2001, after a drawing by Rafael Pérez Estrada), calle Bolsa: half dove, half open hand.
// Local axes: +x the beak, +z the back of the hand, -z the palm; y = 0 is the top of the pedestal. Measured by eye on photographs.
import { T, LITE } from './core.js';
import { Kit } from './kit.js';
const { hypot, min, max, abs, sqrt, exp } = Math, PH = .62;
const cone = (a, b, ra, rb) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = d[0] ** 2 + d[1] ** 2 + d[2] ** 2; return (x, y, z) => { const t = min(1, max(0, ((x - a[0]) * d[0] + (y - a[1]) * d[1] + (z - a[2]) * d[2]) / L)); return hypot(x - a[0] - d[0] * t, y - a[1] - d[1] * t, z - a[2] - d[2] * t) - ra - (rb - ra) * t; }; };
const ball = (c, r) => (x, y, z) => { const q = hypot((x - c[0]) / r[0], (y - c[1]) / r[1], (z - c[2]) / r[2]); return (q - 1) * min(r[0], r[1], r[2]); };
const sm = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * .25; }, all = (F, k) => (x, y, z) => { let d = 9; for (const f of F) d = sm(d, f(x, y, z), k); return d; };
// fingers: knuckle, middle joint, last joint, tip, radii
const FIN = [
  [[-.48, .85, .22], [-.76, .895, .37], [-.94, .915, .43], [-1.085, .925, .46], .132, .108],
  [[-.52, .615, .16], [-.80, .64, .28], [-.98, .65, .32], [-1.115, .655, .335], .130, .107],
  [[-.50, .385, .08], [-.76, .40, .17], [-.92, .40, .19], [-1.05, .395, .195], .122, .10],
  [[-.42, .19, -.02], [-.62, .175, .04], [-.76, .17, .05], [-.87, .175, .05], .108, .086]];
const TH = [[.12, .84, -.12], [-.06, 1.03, -.13], [-.30, 1.10, -.12], [-.52, 1.12, -.10], .19, .088];
const bird = all([cone([.86, 1.135, 0], [.74, .98, 0], .102, .14), cone([.74, .98, 0], [.58, .66, 0], .14, .275), ball([.47, .42, 0], [.40, .42, .37])], .16), beak = cone([.93, 1.135, 0], [1.08, 1.165, 0], .054, .013);
const finger = ([a, b, c, d, r0, r1], k) => all([cone(a, b, r0, (r0 + r1) / 2 + .002), cone(b, c, (r0 + r1) / 2 + .002, r1), cone(c, d, r1, r1 * .93)], k), F = FIN.map(f => finger(f, .08));
const palm = all([...FIN.map(([a], i) => cone([.12, .40 + (3 - i) * .06, .0], a, .27, [.15, .15, .14, .125][i])), ball([.05, .32, -.10], [.34, .29, .24])], .10), thumb = all([ball([.12, .74, -.13], [.25, .27, .2]), cone(TH[0], TH[1], .18, .135), cone(TH[1], TH[2], .135, .10), cone(TH[2], TH[3], .10, .082)], .07);
export function dist(x, y, z) {
  let h = palm(x, y, z); for (const f of F) h = sm(h, f(x, y, z), .045); h = sm(h, thumb(x, y, z), .075);
  const k = .05 + .2 * min(1, max(0, (z + .08) / .2)); return max(sm(sm(h, bird(x, y, z), k), beak(x, y, z), .05), -y); // on the palm side a crease parts breast and hand, on the back they are one
}
// how dark the metal is: nails outlined, joints creased, both only on the back of each finger
function mark(x, y, z, nz) {
  let m = 0; for (const f of [...FIN, TH]) { const up = min(1, max(0, (nz - .3) / .4)); if (!up) continue; const line = (p, q, t, w) => { const d = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], L = hypot(...d), s = ((x - p[0]) * d[0] + (y - p[1]) * d[1] + (z - p[2]) * d[2]) / L - t * L, r = hypot(x - p[0], y - p[1], z - p[2]); return r < .3 ? exp(-((s / w) ** 2)) : 0; }; m = max(m, up * .2 * line(f[1], f[2], 0, .014), up * .13 * line(f[1], f[2], .16, .012), up * .18 * line(f[2], f[3], 0, .013)); }
  return m;
}
function surface(h) { // surface nets on a narrow band
  const lo = [-1.3, -.06, -.5], n = [2.5, 1.44, 1.2].map(v => Math.ceil(v / h)), [A, B, C] = n.map(v => v + 1), V = new Float32Array(A * B * C).fill(9), at = (i, j, k) => (k * B + j) * A + i, Q = 5, reach = h * Q * .9 + .06;
  for (let k = 0; k < C; k += Q) for (let j = 0; j < B; j += Q) for (let i = 0; i < A; i += Q) { const s = h * Q / 2, d = dist(lo[0] + i * h + s, lo[1] + j * h + s, lo[2] + k * h + s), e = abs(d) < reach + h; for (let c = k; c < min(C, k + Q); c++) for (let b = j; b < min(B, j + Q); b++) for (let a = i; a < min(A, i + Q); a++) V[at(a, b, c)] = e ? dist(lo[0] + a * h, lo[1] + b * h, lo[2] + c * h) : d; }
  const id = new Int32Array(A * B * C).fill(-1), P = [], N = [], O = [], I = [];
  for (let k = 0; k < C - 1; k++) for (let j = 0; j < B - 1; j++) for (let i = 0; i < A - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0; const v = q => V[at(i + (q & 1), j + (q >> 1 & 1), k + (q >> 2))]; for (let q = 0; q < 8; q++) for (const b of [1, 2, 4]) if (!(q & b)) { const u = v(q), w = v(q | b); if (u < 0 === w < 0) continue; const t = u / (u - w); c++; x += (q & 1) + (b === 1 ? t : 0); y += (q >> 1 & 1) + (b === 2 ? t : 0); z += (q >> 2) + (b === 4 ? t : 0); }
    if (!c) continue; let X = lo[0] + (i + x / c) * h, Y = lo[1] + (j + y / c) * h, Z = lo[2] + (k + z / c) * h; const e = .006, g = () => { const a = dist(X + e, Y, Z) - dist(X - e, Y, Z), b = dist(X, Y + e, Z) - dist(X, Y - e, Z), d = dist(X, Y, Z + e) - dist(X, Y, Z - e), l = hypot(a, b, d) || 1; return [a / l, b / l, d / l]; }; let m = g();
    if (Y > .01) { const d = dist(X, Y, Z); X -= m[0] * d; Y -= m[1] * d; Z -= m[2] * d; m = g(); } let o = 0; for (const s of [.05, .11, .2]) o += max(0, s - dist(X + m[0] * s, Y + m[1] * s, Z + m[2] * s)) / s / 3; o = max(o, .55 * exp(-Y * 9)); // hollows, and the damp foot
    id[at(i, j, k)] = P.length / 3; P.push(X, Y, Z); N.push(...m); O.push(min(1, .40 + .42 * o + .45 * mark(X, Y, Z, m[2])));
  }
  const quad = (a, b, c, d, f) => { a = id[a]; b = id[b]; c = id[c]; d = id[d]; if (min(a, b, c, d) < 0) return; f ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c); };
  for (let k = 1; k < C - 1; k++) for (let j = 1; j < B - 1; j++) for (let i = 1; i < A - 1; i++) { const s = V[at(i, j, k)] < 0; if (s !== V[at(i + 1, j, k)] < 0) quad(at(i, j - 1, k - 1), at(i, j, k - 1), at(i, j, k), at(i, j - 1, k), s); if (s !== V[at(i, j + 1, k)] < 0) quad(at(i - 1, j, k - 1), at(i - 1, j, k), at(i, j, k), at(i, j, k - 1), s); if (s !== V[at(i, j, k + 1)] < 0) quad(at(i - 1, j - 1, k), at(i, j - 1, k), at(i, j, k), at(i - 1, j, k), s); }
  for (const s of [-1, 1]) { const g = new T.TorusGeometry(.024, .0065, 8, 20), q = g.attributes.position, m = g.attributes.normal, o = P.length / 3, z0 = (() => { let z = .2; for (let i = 0; i < 40; i++) z -= dist(.875, 1.155, z) * .8; return z; })(); for (let i = 0; i < q.count; i++) { P.push(.875 + q.getX(i), 1.155 + q.getY(i), s * (z0 - .001) + q.getZ(i)); N.push(m.getX(i), m.getY(i), m.getZ(i)); O.push(.62); } for (const v of g.index.array) I.push(v + o); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aA', new T.Float32BufferAttribute(O, 1)); g.setIndex(I); g.computeBoundingSphere(); return g;
}
export function ave({ site, plaque, mat, stone }) {
  const x = -452.7, z = -27.5, s = site(x, z, -2.47, 240), k = new Kit(), o = new T.Mesh(surface(LITE ? .045 : .026), mat);
  k.box(0, -.25, 0, 1.52, .31, .66, '#6f675a'); k.box(0, .06, 0, 1.68, PH - .06, .82, '#d6cab3'); k.box(0, .30, -.415, .27, .17, .02, '#2c2723', Math.PI); s.kit(k, stone);
  o.position.y = PH; o.castShadow = o.receiveShadow = true; s.g.add(o); s.wall(1.68, .82, PH); s.hit(.4, 1.9, .42, 0); s.hit(.36, 1.8, -.12, 0); s.hit(.32, 1.7, -.62, .16);
  plaque(x, z, 5, 'Ave Quiromántica', 'Mitad paloma, mitad mano abierta. José Seguiri la fundió en bronce en 2001 a partir de un dibujo del poeta malagueño Rafael Pérez Estrada, a quien rinde homenaje.', 2.5);
}
