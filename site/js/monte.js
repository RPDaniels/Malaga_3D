// The hills of the Alcazaba and Gibralfaro: grass and scrub, green with some dry patches, bare rock where it is steep, a dense pine wood on the north
// side, cypresses inside the walls, and a thicket of pines, palms and tall shrubs on the side of the Ayuntamiento
import { LOW, BOX } from './core.js';
const cl = v => Math.max(0, Math.min(1, v)), ss = (a, b, v) => { const t = cl((v - a) / (b - a)); return t * t * (3 - 2 * t); }, fr = v => v - Math.floor(v), rnd = (x, z, k = 0) => fr(Math.sin(x * 12.9898 + z * 78.233 + k * 37.719) * 43758.5453);
const seg = (x, z, a, b, c, d) => { const u = c - a, v = d - b, t = cl(((x - a) * u + (z - b) * v) / (u * u + v * v)); return Math.hypot(x - a - u * t, z - b - v * t); };
// the drive of Juan Temboury and the ramp of the Coracha: gardens lie below this line
const line = x => x < 119 ? -145 - (x + 31) * .78 : -262 - (x - 119) * .287;
export const garden = (x, z) => x > -60 && x < 335 && z > line(x) + 2;
export const inner = (x, z) => 1 - ss(24, 34, seg(x, z, -35, -190, 85, -285));
export const wild = (x, z, y) => ss(13, 19, y) * ss(-125, -112, x) * (garden(x, z) ? 0 : 1) * (z < -130 ? 1 : 0) * (1 - .6 * inner(x, z));
// the side of the Ayuntamiento, from the walls down to the gardens
export const lush = (x, z) => ss(13, 24, Math.min((x + 35) * .6207 + (z + 190) * .784, x < 119 ? 99 : (x - 119) * .669 + (z + 290) * .743 + 10)) * ss(-58, -44, x) * (1 - ss(290, 335, x)) * (1 - ss(line(x) + 40, line(x) + 52, z));
export const WILDGLSL = `float lushAt(vec2 p){float l=p.x<119.?-145.-(p.x+31.)*.78:-262.-(p.x-119.)*.287;float d=dot(p+vec2(35.,190.),vec2(.6207,.784));if(p.x>119.)d=min(d,dot(p-vec2(119.,-290.),vec2(.669,.743))+10.);return smoothstep(13.,24.,d)*smoothstep(-58.,-44.,p.x)*(1.-smoothstep(290.,335.,p.x))*(1.-smoothstep(l+40.,l+52.,p.y));}
float wildAt(vec3 w){vec2 p=w.xz;float l=p.x<119.?-145.-(p.x+31.)*.78:-262.-(p.x-119.)*.287;float g=(p.x>-60.&&p.x<335.)?smoothstep(l+4.,l,p.y):1.;vec2 s=vec2(120.,-95.),q=p-vec2(-35.,-190.);float d=length(q-s*clamp(dot(q,s)/dot(s,s),0.,1.));return smoothstep(13.,19.,w.y)*smoothstep(-125.,-112.,p.x)*g*step(p.y,-130.)*(1.-.6*(1.-smoothstep(24.,34.,d)));}`;
const theatre = (x, z) => x > -120 && x < 0 && z > -318 && z < -222, south = (x, z) => x > 119 && z > -290 - (x - 119) * .9 && z > -480;
// what grows at a point of the map, given what the map had there: [kind, size], or null
export function grows(x, z, k, c, y) {
  const r = rnd(x, z), q = rnd(x, z, 1); if (x < -120 || x > 700 || z > -130) return [k, c];
  if (inner(x, z) > .5) return k === 1 || r > .72 && k !== 5 ? [k, c] : [4, .75 + q * .45];
  if (lush(x, z) > .5) return k === 1 ? [k, c] : r < .52 ? [2, .75 + q * .45] : r < .7 ? [4, .8 + q * .5] : r < .9 ? [0, .6 + q * .4] : [1, .75 + q * .3];
  if (garden(x, z)) return z < line(x) + 48 && x < 215 && k !== 1 ? r < .62 ? [4, .9 + q * .5] : [2, .8 + q * .4] : [k, c];
  if (wild(x, z, y) < .5) return [k, c];
  if (theatre(x, z)) return z < -296 ? [2, .6 + q * .4] : r < .1 ? [4, .7 + q * .25] : null;
  if (south(x, z)) return r < .76 ? [2, .5 + q * .45] : r < .83 ? [4, .7 + q * .3] : [0, .4 + q * .3];
  return r < .92 ? [2, .85 + q * .45] : [4, .8 + q * .4];
}
// four palms of the map stand on the roadway: Paseo de la Farola, Sancha de Lara and Sierra de los Merinos. They step onto the pavement, or go
const ASTRAY = [[332, 11], [331, 17], [-353, 55.5], [1474.9, -786.3]];
function kerbside(S, x, z) {
  const free = (u, v) => [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(p => !S.open.road(u + p[0], v + p[1]) && S.top(u + p[0], v + p[1]) < S.h(u + p[0], v + p[1]) + .3); if (free(x, z)) return [x, z];
  for (let r = .5; r <= 7; r += .5) for (let i = 0; i < 16; i++) { const u = x + Math.cos(i * Math.PI / 8) * r, v = z + Math.sin(i * Math.PI / 8) * r; if (free(u, v)) return [u, v]; } return null;
}
// on the hills no trunk stands on a road, its pavement or a path: the nearest free ground within 5 m, or null
export function offRoad(S, x, z) {
  if (ASTRAY.some(p => Math.hypot(p[0] - x, p[1] - z) < 2)) return kerbside(S, x, z); if (x < -125 || x > 720 || z > -100 || z < -850) return [x, z]; const bad = (u, v) => [[0, 0], [.6, 0], [-.6, 0], [0, .6], [0, -.6]].some(p => S.rib.h(u + p[0], v + p[1]) !== undefined || S.open.road(u + p[0], v + p[1])) || S.near(u, v, l => !l.tun && l.rank < 3).some(l => l.pts.some((q, i) => i && seg(u, v, l.pts[i - 1][0], l.pts[i - 1][1], q[0], q[1]) < 1.3)); if (!bad(x, z)) return [x, z];
  for (let r = .5; r <= 5; r += .5) for (let i = 0; i < 16; i++) { const u = x + Math.cos(i * Math.PI / 8) * r, v = z + Math.sin(i * Math.PI / 8) * r; if (S.open(u, v) && !bad(u, v)) return [u, v]; } return null;
}
// true where the map has greenery, away from roads and paving; .road tells where the roadway is
export function greenery(edge) {
  const w = 1340, h = 1040, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(edge, 0, 0, w, h); const E = cx.getImageData(0, 0, w, h).data; const at = (x, z) => (Math.floor((z - BOX.z0) / (BOX.z1 - BOX.z0) * h) * w + Math.floor((x - BOX.x0) / (BOX.x1 - BOX.x0) * w)) * 4, open = (x, z) => { const i = at(x, z); return E[i + 1] > 150 && E[i] < 90; }; open.road = (x, z) => E[at(x, z)] > 90; return open;
}
// the pines that the map leaves out
export function pines(S) {
  const o = [], G = LOW ? 11 : 7.6; for (let i = 0; i < 660 / G; i++) for (let j = 0; j < 560 / G; j++) {
    const x = -20 + (i + .15 + .7 * rnd(i, j, 2)) * G, z = -800 + (j + .15 + .7 * rnd(i, j, 3)) * G; if (!S.open(x, z) || south(x, z) || theatre(x, z) || inner(x, z) > .02 || S.wet(x, z)) continue; const y = S.h(x, z); if (wild(x, z, y) < .6 || S.top(x, z) > y + .3) continue;
    if (seg(x, z, 119, -290, 330, -480) < 16 && rnd(i, j, 4) < .75 || rnd(i, j, 5) < .2) continue; /* open ground along the walls of the Coracha */ o.push(x, z, 2, .75 + .5 * rnd(i, j, 6));
  }
  const g = LOW ? 9.5 : 6.4; for (let i = 0; i < 390 / g; i++) for (let j = 0; j < 330 / g; j++) { // the thicket on the south side
    const x = -55 + (i + .1 + .8 * rnd(i, j, 11)) * g, z = -420 + (j + .1 + .8 * rnd(i, j, 12)) * g; if (lush(x, z) < .5 || !S.open(x, z) || S.wet(x, z) || rnd(i, j, 13) < .18) continue; const y = S.h(x, z); if (S.top(x, z) > y + .3) continue; const r = rnd(i, j, 14), q = rnd(i, j, 15);
    o.push(x, z, ...(r < .5 ? [2, .65 + .5 * q] : r < .74 ? [0, .5 + .45 * q] : r < .9 ? [4, .65 + .55 * q] : [1, .6 + .4 * q]));
  }
  return o;
}
// low scrub: x, z, size, kind (6 tall and dark, 7 dry, 8 green)
export function scrub(S) {
  const o = [], G = LOW ? 4.2 : 3.1; for (let i = 0; i < 780 / G; i++) for (let j = 0; j < 640 / G; j++) {
    const x = -120 + (i + rnd(i, j, 7)) * G, z = -800 + (j + rnd(i, j, 8)) * G, y = S.h(x, z), l = lush(x, z), w = Math.max(wild(x, z, y), l); if (w < .35 || [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]].some(p => !S.open(x + p[0], z + p[1])) || S.wet(x, z) || S.top(x, z) > y + .3 || [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].some(p => S.rib.h(x + p[0], z + p[1]) !== undefined)) continue; const c = .5 + .5 * Math.sin(x * .061 + Math.sin(z * .043) * 2) * Math.cos(z * .071);
    if (rnd(i, j, 9) > (l > .5 ? .55 + .35 * c : theatre(x, z) ? .32 : south(x, z) ? .3 + .5 * c : .22)) continue; const r = rnd(i, j, 16), t = rnd(i, j, 10) ** 2; if (l > .5) r < .24 ? o.push(x, z, .55 + .5 * t, 6) : o.push(x, z, .8 + 1.1 * t, r < .93 ? 8 : 7); else o.push(x, z, .7 + 1.1 * t, r < .7 ? 8 : 7);
  }
  return o;
}
