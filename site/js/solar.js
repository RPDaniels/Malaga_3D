// Plot of the bus station: its own frame of reference and its level ground (no imports, because space.js needs it first)
// local frame: u along the façade from its eastern corner, v from the street towards the yard
export const A = [-1559.6, 623.6], cu = [-.8577, .5141], cv = [.5141, .8577], RY = Math.atan2(-cu[1], cu[0]), W = (u, v) => [A[0] + cu[0] * u + cv[0] * v, A[1] + cu[1] * u + cv[1] * v], UV = (x, z) => [(x - A[0]) * cu[0] + (z - A[1]) * cu[1], (x - A[0]) * cv[0] + (z - A[1]) * cv[1]];
// ---- the ground: the old relief sloped five metres across a plot that the survey of the IGN (MDT05) gives as almost level
export const FL = 6.3, sm = t => (t = Math.max(0, Math.min(1, t)), t * t * (3 - 2 * t)), yard = v => v < 26 ? FL : FL - Math.min(1, (v - 26) / 58) * 2.1;
const weight = (u, v) => sm(1 - Math.max(0, -6 - u) / 14) * sm(1 - Math.max(0, u - 152) / 30) * sm(1 - Math.max(0, -10 - v) / 16) * sm(1 - Math.max(0, v - 84) / 13);
export function levelStation(S, D) {
  const n = S.NX, C = S.C, x0 = D.box[0], z0 = D.box[2], F = new Map(); for (let j = 0; j < S.NZ; j++) { const z = z0 + j * C; if (z < 570 || z > 800) continue; for (let i = 0; i < 20; i++) { const [u, v] = UV(x0 + i * C, z), w = weight(u, v), k = j * n + i; if (w > .002) F.set(k, (yard(v) * 64 - S.H[k]) * w); } }
  const up = (x, z) => { const a0 = (x - x0) / C, b0 = (z - z0) / C, i = Math.max(0, Math.floor(a0)), j = Math.floor(b0), a = a0 - i, b = b0 - j, f = k => F.get(k) || 0, k = j * n + i, p = f(k), q = f(k + 1), r = f(k + n), t = f(k + n + 1); return a + b < 1 ? p + (q - p) * a + (r - p) * b : t + (r - t) * (1 - a) + (q - t) * (1 - b); };
  const V = D.landV; for (let i = 0; i < V.length; i += 3) { const x = V[i] / 16, z = V[i + 2] / 16; if (x < -1455 && z > 570 && z < 800) V[i + 1] += up(x, z); } for (const [k, d] of F) S.H[k] += d;
}
// the plot goes on for some metres beyond the edge of the detailed map: the rough land there stays below it
export const sink = (x, z, y) => { const [u, v] = UV(x, z); return x < -1652 && x > -1712 && v > -14 && v < 100 ? Math.min(y, 2.5) : y; };
