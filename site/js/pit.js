// The Roman theatre lies some four metres below the street: the hole in the terrain, shared by the ground shader and the collisions
export const PIT = { y: 10, x: -78, z: -243, r: 18, hull: [[-76.6, -276.1], [-88.8, -278.6], [-98.3, -233.5], [-94.8, -226.6], [-87.3, -225]], edge: [[-79.8, -260.9], [-76.6, -276.1], [-88.8, -278.6], [-98.3, -233.5], [-94.8, -226.6], [-87.3, -225], [-86.8, -227.3], [-83.2, -225.8], [-79.8, -225.1], [-77.5, -225.1]] };
const E = PIT.hull.map((a, i) => { const b = PIT.hull[(i + 1) % 5]; return [b[1] - a[1], a[0] - b[0], (b[0] - a[0]) * a[1] - (b[1] - a[1]) * a[0]]; }), sg = Math.sign(E[0][0] * -88 + E[0][1] * -250 + E[0][2]);
export const inPit = (x, z) => { if (x < -99 || x > -55 || z < -279 || z > -220) return false; if (x > -74 && (x - PIT.x) ** 2 + (z - PIT.z) ** 2 < 484) return true; if ((x - PIT.x) ** 2 + (z - PIT.z) ** 2 < PIT.r ** 2) return true; for (const e of E) if ((e[0] * x + e[1] * z + e[2]) * sg < 0) return false; return true; };
// two more holes, both convex: the lower side of Plaza de Uncibay, and the way down to Atarazanas station
const RIM = [[-398, -416], [-371, -389.5], [-362, -379], [-364, -374.6]], halves = P => { const c = P.reduce((a, p) => [a[0] + p[0] / P.length, a[1] + p[1] / P.length], [0, 0]); return P.map((a, i) => { const b = P[(i + 1) % P.length], e = [b[1] - a[1], a[0] - b[0], (b[0] - a[0]) * a[1] - (b[1] - a[1]) * a[0]], s = Math.sign(e[0] * c[0] + e[1] * c[1] + e[2]); return e.map(v => v * s); }); };
const span = P => { const x = P.map(p => p[0]), z = P.map(p => p[1]); return [Math.min(...x), Math.max(...x), Math.min(...z), Math.max(...z)]; };
export const UNC = { rim: RIM, ring: [...RIM, [-364.4, -373.4], [-388.5, -384.3], [-401.4, -390.3], [-404, -404]], tread: .38, rise: .15, n: 5, deep: x => { const t = Math.max(0, Math.min(1, (x + 402) / 15)); return .75 * t * t * (3 - 2 * t); }, dist: (x, z) => { let d = 1e9; for (let i = 1; i < RIM.length; i++) { const [a, b] = RIM[i - 1], [p, q] = RIM[i], u = p - a, v = q - b, t = Math.max(0, Math.min(1, ((x - a) * u + (z - b) * v) / (u * u + v * v))); d = Math.min(d, Math.hypot(x - a - u * t, z - b - v * t)); } return d; } };
const A = [-624, 136], uu = [-.941, .338], nn = [.338, .941];
export const MET = { a: A, u: uu, n: nn, w: 2.6, L: 19, ring: [[0, -2.6], [19, -2.6], [19, 2.6], [0, 2.6]].map(([s, t]) => [A[0] + uu[0] * s + nn[0] * t, A[1] + uu[1] * s + nn[1] * t]), deep: s => 5 * Math.max(0, Math.min(1, (s - 1.2) / 11.8)) };
for (const q of [UNC, MET]) { q.E = halves(q.ring); q.b = span(q.ring); }
const inside = (q, x, z) => { const b = q.b; if (x < b[0] || x > b[1] || z < b[2] || z > b[3]) return false; for (const e of q.E) if (e[0] * x + e[1] * z + e[2] < 0) return false; return true; };
export const drop = (x, z) => { if (x > -360) return 0; if (inside(UNC, x, z)) return Math.min(UNC.deep(x), UNC.rise * Math.min(UNC.n, Math.floor(UNC.dist(x, z) / UNC.tread) + 1)); if (inside(MET, x, z)) return MET.deep((x - A[0]) * uu[0] + (z - A[1]) * uu[1]); return 0; };
// around the Pompidou: the esplanade stands above the harbour, and south of it a sunken passage leads to the shops of Muelle Uno and under the road
const TT = [[285.3, -10], [279, 37.3], [318.5, 42.1], [321.5, -10]], QQ = [[266, 37.5], [279, 37.35], [322, 42.5], [322, 58], [310, 70], [276, 76]];
export const POM = { y: 5.75, low: 1.85, tread: .38, rise: .155, n: 8, T: TT, ring: QQ, way: [322, 331, 44.6, 53.2, 2.5] };
for (const q of [POM.up = { ring: TT }, POM]) { q.E = halves(q.ring); q.b = span(q.ring); }
const sm = v => { const t = Math.max(0, Math.min(1, v)); return t * t * (3 - 2 * t); };
export const pom = (x, z, g, y) => {
  if (x < 262 || x > 332 || z < -14 || z > 77) return g; if (inside(POM.up, x, z)) return POM.y; if (inside(POM, x, z)) return g - Math.max(0, g - POM.low) * sm((x - 266) / 17) * Math.max(sm((x - 279) / 5), sm((z - 37.3) / 7));
  const w = POM.way; if (y !== undefined && y < POM.low + 2 && x >= w[0] - .1 && x < w[1] && z > w[2] && z < w[3]) return POM.low;
  if (x > 285.3 && z < 42.1) { const d = Math.max(-10 - z, (x - (321.5 - (z + 10) * 3 / 52.1)) * .9983), k = Math.floor(d / POM.tread) + 1; if (d >= 0 && k <= POM.n) return Math.max(g, POM.y - k * POM.rise); } return g; };
// the lower square beside the Pompidou: a deck with a curved edge, shops under it, and a sunken court reached by steps and a long ramp; and the way into the car park
const CV = [[190, 22], [198, 16], [212, 6], [227, -1], [237, -3], [245, -1], [253, 3], [264, 13], [266, 17]], cn = CV.map((p, i) => { const a = CV[Math.max(0, i - 1)], b = CV[Math.min(CV.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; });
export const GER = { ring: [[184, 27], [204, -13], [279, -37.5], [267, 20], [258, 26.3], [200, 29]], cv: CV, back: CV.map((p, i) => [p[0] + cn[i][0] * 3.3, p[1] + cn[i][1] * 3.3]), i0: 2, i1: 7, low: .9, y: 4.75, south: x => 29 - (x - 200) * 2.7 / 58, ramp: [225, 254, 2.5] };
export const CAR = { ring: [[328, -14], [332.2, -14.2], [330.4, 9], [326.4, 8.8]], z0: -13.5, z1: 8.8, deep: z => 3.3 * Math.max(0, Math.min(1, (z + 13.5) / 21.5)) };
for (const q of [GER, CAR]) { q.E = halves(q.ring); q.b = span(q.ring); }
GER.court = [...CV, [267, 20], [258, 26.3], [200, 29], [184, 27]]; GER.under = [...CV.slice(GER.i0, GER.i1 + 1), ...GER.back.slice(GER.i0, GER.i1 + 1).reverse()];
const pip = (r, x, z) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const p = r[i], q = r[j]; if (p[1] > z !== q[1] > z && x < (q[0] - p[0]) * (z - p[1]) / (q[1] - p[1]) + p[0]) c = !c; } return c; };
export const inGer = (x, z) => inside(GER, x, z), inCourt = (x, z) => pip(GER.court, x, z);
// k: 'court' or 'deck' asks for one of the two floors, whatever lies above or below
export const ger = (x, z, g, y, k) => {
  if (x < 184 || x > 333 || z < -38 || z > 30) return g; if (x > 325) return inside(CAR, x, z) ? g - CAR.deep(z) : g; if (x > 280 || !inside(GER, x, z)) return g; const L = GER.low;
  if (k === 'court' || k !== 'deck' && (pip(GER.court, x, z) || y !== undefined && y < L + 2.6 && pip(GER.under, x, z))) { const [a, b, w] = GER.ramp, t = GER.south(x) - z; if (x > b && z > 21.6) return g; if (t < w && x > a && x <= b) return L + (g - L) * (x - a) / (b - a); const d = (x - 197) * .949 - (z - 17) * .316; if (d < 0) return g; return Math.max(L, g - .15 * (Math.floor(d / .37) + 1)); }
  const e = GER.E, f = i => { const q = e[i]; return (q[0] * x + q[1] * z + q[2]) / Math.hypot(q[0], q[1]); }; return g + Math.max(0, GER.y - g) * sm(Math.min(f(0) / 11, f(1) / 9, f(2) / 5)); };
// the lighthouse stands on a platform some three metres above Muelle Uno: the terrain data is flat there, so the land is lifted, and the west side, with its ramp, wall and steps, is a hole of its own
export const FAR = { ring: [[92, 498], [116, 488], [137, 499], [141, 522], [118, 592], [80, 584], [74, 556]], up: 2.75, U: [[87, 556], [102.5, 510.5], [112, 514.8], [126, 514.8], [133, 508], [137.5, 499], [141.5, 522], [118.5, 592.5], [110, 588], [99, 582], [88, 574], [83, 569], [81.5, 565], [82.6, 558]], R: [[92, 511.5], [102.5, 510.5], [87, 556], [82.6, 558]], st: [115.5, 120.5, 508.68, 514.8, 17, .36], low: 1.7 };
FAR.E = halves(FAR.ring); FAR.b = span(FAR.ring);
const crest = (x, z) => FAR.up * sm((43 - Math.max(0, 7 - ((137 - x) * .45 + (z - 524) * .89))) / 43) * (1 - sm((z - 575) / 50));
export const lift = (x, z) => { // what is added to the height grid
  if (x < 60 || x > 300 || z < 400 || z > 640) return 0; const p = (x - 137) * .89 + Math.min(0, z - 524) * .45, q = Math.max(0, Math.min(1, (z - 500) / 92)), a = z < 500 ? 142 - (z - 435) * .34 : 120 - 36 * q; return crest(x, z) * (1 - sm((p - 10) / 30)) * sm((x - a) / (14 + 20 * q)); };
export const inFar = (x, z) => inside(FAR, x, z);
// zone: 'up' platform, 'ramp', 'step', 'low'
export const farZone = (x, z) => pip(FAR.U, x, z) ? 'up' : pip(FAR.R, x, z) ? 'ramp' : x > FAR.st[0] && x < FAR.st[1] && z > FAR.st[2] && z < 515 ? 'step' : 'low';
export const far = (x, z, g, l, k) => { // g: ground with the lift l
  if (!k && !inside(FAR, x, z)) return g; k ||= farZone(x, z); const o = g - l, e = FAR.E, d = i => (e[i][0] * x + e[i][1] * z + e[i][2]) / Math.hypot(e[i][0], e[i][1]);
  if (k === 'up') { const w = sm(1 - Math.min(d(2), d(3), d(4)) / 6); return o + crest(x, z) * (1 - w) + l * w; }
  if (k === 'ramp') return o + crest(87, 556) * Math.max(0, Math.min(1, ((x - 97.2) * -.2454 + (z - 511) * .9694) / 47)); const S = FAR.st; if (k === 'step') return o + crest(118, 515) / S[4] * Math.max(0, Math.min(S[4], Math.floor((z - S[2]) / S[5]) + 1)); return z > 562 ? o + l * sm((z - 562) / 10) : o; };
const n = v => v.toFixed(3);
export const PITGLSL = `if(vW.x>-99.&&vW.x<-55.&&vW.z>-279.&&vW.z<-220.){vec2 q=vW.xz;if(q.x>-74.&&distance(q,vec2(${n(PIT.x)},${n(PIT.z)}))<22.||distance(q,vec2(${n(PIT.x)},${n(PIT.z)}))<${n(PIT.r)}||${E.map(e => `(${n(e[0] * sg)}*q.x+${n(e[1] * sg)}*q.y+${n(e[2] * sg)}>0.)`).join('&&')})discard;}`
  + [UNC, MET, POM, POM.up, GER, CAR, FAR].map(q => `if(vW.x>${n(q.b[0])}&&vW.x<${n(q.b[1])}&&vW.z>${n(q.b[2])}&&vW.z<${n(q.b[3])}){vec2 q=vW.xz;if(${q.E.map(e => `(${n(e[0])}*q.x+${n(e[1])}*q.y+${n(e[2])}>0.)`).join('&&')})discard;}`).join('');
// The Alcazaba tunnel: an axis, a level road, and the two open cuts that lead to its mouths. Under the hill the ground has two floors, so whoever asks for the ground there says how high they are.
const AX = [[-93.4, -404.6], [-60.7, -386.6], [-34.1, -372.3], [-3.7, -355.7], [33.2, -339.6], [227.6, -257.8], [268.3, -242.6], [283.4, -237.5]], CU = [0]; for (let i = 1; i < AX.length; i++) CU.push(CU[i - 1] + Math.hypot(AX[i][0] - AX[i - 1][0], AX[i][1] - AX[i - 1][1]));
export const TUN = { ax: AX, cum: CU, W: 7.7, road: 6.3, walk: .2, a: 47, b: 357, s0: .5, s1: 404, vault: t => 3.1 + Math.sqrt(Math.max(0, 123.43 - t * t)) - 8.01, floor: s => 15.4 + (8.1 - 15.4) * s / 404,
  st: (x, z) => { let d = 1e9, S = 0, t = 0; for (let i = 1; i < AX.length; i++) { const [a, b] = AX[i - 1], u = AX[i][0] - a, v = AX[i][1] - b, L = CU[i] - CU[i - 1]; let q = ((x - a) * u + (z - b) * v) / L; q = Math.max(i === 1 ? -99 : 0, Math.min(i === AX.length - 1 ? L + 99 : L, q)); const px = a + u * q / L, pz = b + v * q / L, e = Math.hypot(x - px, z - pz); if (e < d) { d = e; S = CU[i - 1] + q; t = Math.sign(u * (z - pz) - v * (x - px)) * e; } } return [S, t]; },
  at: (s, t = 0) => { let i = 1; while (i < AX.length - 1 && CU[i] < s) i++; const L = CU[i] - CU[i - 1], dir = j => { const a = AX[j - 1], b = AX[j], l = CU[j] - CU[j - 1]; return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }; let [u, v] = dir(i); const q = s - CU[i - 1], k = 9; if (q < k && i > 1) { const o = dir(i - 1), w = .5 + q / k / 2; u = u * w + o[0] * (1 - w); v = v * w + o[1] * (1 - w); } else if (L - q < k && i < AX.length - 1) { const o = dir(i + 1), w = .5 + (L - q) / k / 2; u = u * w + o[0] * (1 - w); v = v * w + o[1] * (1 - w); } const l = Math.hypot(u, v); u /= l; v /= l; const c = (s - CU[i - 1]) / L; return [AX[i - 1][0] + (AX[i][0] - AX[i - 1][0]) * c - v * t, AX[i - 1][1] + (AX[i][1] - AX[i - 1][1]) * c + u * t, u, v]; },
  cor: { a: 364, w: 17.6 }, // the paved recess of the Coracha fountain, beside the eastern cutting
  // the hill made good over the western mouth, where the survey is too coarse to show it
  mound: (s, t) => s < TUN.a - .2 || s > 125 ? -99 : TUN.floor(s) + 7.1 - Math.max(0, Math.abs(t) - 9.2) * .95 };
// where Calle Guillén Sotelo comes level into the road, just outside the eastern mouth (Street View): no wall, kerb or railing between these two marks
export const LINK = [360.6, 368.6];
// The little tunnel of Mundo Nuevo: the drive of Juan Temboury goes under the Coracha and comes out on the other side (line and length from the map)
export const NEW = { O: [79.1, -319.5], u: [.6756, .7373], W: 3.1, road: 2.35, walk: .14, a: 9, b: 47.6, s0: 3, s1: 53, floor: s => 33.72 - 1.72 * Math.max(0, Math.min(1, (s - 5) / 44)), vault: t => 1.5 + Math.sqrt(Math.max(0, 9.61 - t * t)),
  st: (x, z) => { const a = x - NEW.O[0], b = z - NEW.O[1]; return [a * NEW.u[0] + b * NEW.u[1], b * NEW.u[0] - a * NEW.u[1]]; }, at: (s, t = 0) => [NEW.O[0] + NEW.u[0] * s - NEW.u[1] * t, NEW.O[1] + NEW.u[1] * s + NEW.u[0] * t, ...NEW.u], mound: () => -99 };
const small = (x, z, y) => { const N = NEW, [s, t] = N.st(x, z), w = Math.abs(t); if (s < N.s0 || s > N.s1 || w > N.W + 1.6) return null; const F = N.floor(s) + (w > N.road ? N.walk : 0); if (w <= N.W) { if (s < N.a || s > N.b) return { cut: true, F, s, e: Math.min(1, Math.min(s - N.s0, N.s1 - s) / 1.5) }; if (y !== undefined && y < N.floor(s) + N.vault(t) - .1) return { in: true, F, s, t, T: N }; } return { hill: -99, s, t, T: N }; };
// how high a wall must stay over the way through, or nothing
export const spans = (x, z) => {
  if (x > 70 && x < 125 && z > -330 && z < -270) { const [s, t] = NEW.st(x, z); if (s > NEW.a - 2 && s < NEW.b + 2 && Math.abs(t) < NEW.W + 1) return NEW.floor(s) + 5; }
  if (!near(x, z)) return undefined; const [s, t] = TUN.st(x, z); return s >= TUN.a && s <= TUN.b && Math.abs(t) < TUN.W + 1.5 ? TUN.floor(s) + 6.7 : undefined; // the road tunnel: nothing hangs below its vault
};
// close to a mouth of the road tunnel, where a wall has to be cut finely to end at the edge
export const byMouth = (x, z) => { if (!near(x, z)) return false; const [s, t] = TUN.st(x, z); return Math.abs(t) < 14 && (Math.abs(s - TUN.a) < 14 || Math.abs(s - TUN.b) < 14); };
const near = (x, z) => x > -100 && x < 292 && z > -420 && z < -222;
export const tunnel = (x, z, y) => { // null away from it; otherwise the floor there, or the height of the hill above
  if (x > 70 && x < 125 && z > -330 && z < -270 && !(y < 27)) { const q = small(x, z, y); if (q) return q; } /* the road tunnel runs across it, twenty metres below */ if (!near(x, z)) return null; const [s, t] = TUN.st(x, z), w = Math.abs(t); if (s < TUN.s0 || s > TUN.s1 || w > 18) return null; const F = TUN.floor(s) + (w > TUN.road && !(t > 0 && s > LINK[0] && s < LINK[1]) ? TUN.walk : 0);
  if (w <= TUN.W) { if (s < TUN.a || s > TUN.b) return { cut: true, F, s, e: Math.min(1, Math.min(s - TUN.s0, TUN.s1 - s) / 14) }; if (y !== undefined && y < TUN.floor(s) + TUN.vault(t) - .1) return { in: true, F, s, t, T: TUN }; }
  if (t < 0 && s > TUN.cor.a && w < TUN.cor.w) return { cut: true, F, s, e: Math.min(1, (TUN.s1 - s) / 9) };
  return { hill: w > 16 ? -99 : TUN.mound(s, t), s, t, T: TUN };
};
const strips = [[TUN.s0, 0, 1], [0, 0, 2], [0, 87, 3], [TUN.b + .3, 0, 6], [0, TUN.s1, 7], [TUN.cor.a, 0, 6, 1], [0, TUN.s1, 7, 1]].map(([a, b, i, far]) => { const s0 = a || CU[i - 1], s1 = b || CU[i], e = .6; const [x0, z0] = AX[i - 1], u = (AX[i][0] - x0) / (CU[i] - CU[i - 1]), v = (AX[i][1] - z0) / (CU[i] - CU[i - 1]), P = (s, t) => [x0 + u * (s - CU[i - 1]) - v * t, z0 + v * (s - CU[i - 1]) + u * t], w = far ? TUN.cor.w : TUN.W, v1 = far ? -TUN.W + .3 : TUN.W; const q = { ring: [P(s0 - (a ? 0 : e), -w), P(s1 + (b ? 0 : e), -w), P(s1 + (b ? 0 : e), v1), P(s0 - (a ? 0 : e), v1)] }; q.E = halves(q.ring); q.b = span(q.ring); return q; });
for (const [a, b] of [[NEW.s0, NEW.a + .3], [NEW.b - 3.6, NEW.s1]]) { const q = { ring: [[a, -NEW.W], [b, -NEW.W], [b, NEW.W], [a, NEW.W]].map(p => NEW.at(...p).slice(0, 2)) }; q.E = halves(q.ring); q.b = span(q.ring); strips.push(q); }
export const TUNGLSL = strips.map(q => `if(vW.x>${n(q.b[0])}&&vW.x<${n(q.b[1])}&&vW.z>${n(q.b[2])}&&vW.z<${n(q.b[3])}){vec2 q=vW.xz;if(${q.E.map(e => `(${n(e[0])}*q.x+${n(e[1])}*q.y+${n(e[2])}>0.)`).join('&&')})discard;}`).join('');
export const inCut = (x, z) => tunnel(x, z)?.cut === true;
