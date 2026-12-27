// Now and then somebody from Málaga strolls by: affectionate look-alikes, one at a time, loaded only when they are about to appear.
// It is a wink to be discovered: nothing in the game announces them, names them or points at them.
import { T, LITE } from './core.js';
import { loadPeople, materials, solve, gait, stand, blob } from './people.js';
const NB = 21, L = 5, RR = 13, R = Math.random, sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }, turn = (a, b) => ((a - b + 9.42478) % 6.28319 + 6.28319) % 6.28319 - 3.14159;
export const CAST = {
  picasso: { v: .85, st: { stoop: .06, swing: .7 }, amp: .8 },
  banderas: { v: 1.25, st: { swing: .9 }, amp: 1 },
  zambrano: { v: .72, st: { stoop: .12, swing: .55 }, amp: .7 },
  chiquito: { v: .74, st: {}, amp: 1, moon: 1 },
  marisol: { v: 1.2, st: { swing: 1.05 }, amp: .95 },
};
// The moonwalk: one foot stands on its toes while the flat one glides back, then they swap. Legs are solved from where the feet must be.
function moonwalk(j, r, o, p) {
  const a = Math.abs(j[L + 5][1] - j[L + 4][1]), b = Math.abs(j[L + 6][1] - j[L + 5][1]), ank = j[L + 6][1], fz = j[L + 7][2] - j[L + 6][2], fy = j[L + 6][1] - j[L + 7][1], S = .235, e2 = p * 2 - Math.floor(p * 2), xf = S - 2 * S * e2, H = Math.sqrt((a + b) * (a + b) * .994 - xf * xf) + ank, s2 = Math.PI * 2;
  for (const [i, q0, sd] of [[L, p, 1], [RR, p + .5, -1]]) {
    const q = q0 - Math.floor(q0), toe = q < .5, u = toe ? q * 2 : q * 2 - 1, lift = toe ? .72 * (1 - sm(.8, 1, u)) * sm(-.02, .1, u) : 0, x = toe ? -S + 2 * S * u : S - 2 * S * u; // x: where the ball of the foot is, forward of the hip
    const ay = fy * Math.cos(lift) + fz * Math.sin(lift) + (ank - fy), ax = x + fz * (1 - Math.cos(lift)), h = H - ay, d = Math.min(a + b - .0005, Math.hypot(ax, h)), k = Math.PI - Math.acos((a * a + b * b - d * d) / (2 * a * b)), f = Math.atan2(ax, h) + Math.acos((a * a + d * d - b * b) / (2 * a * d));
    r[(i + 4) * 3] = -f; r[(i + 5) * 3] = k; r[(i + 6) * 3] = lift + f - k; r[(i + 7) * 3] = -lift; r[(i + 4) * 3 + 2] = -sd * .05; r[(i + 6) * 3 + 2] = sd * .05;
  }
  const s = Math.sin(s2 * p), c = Math.cos(s2 * p), n = Math.sin(s2 * p * 2);
  r[0] = .05; r[1] = c * .07; r[2] = s * .05; r[3] = .10; r[6] = .07 + n * .02; r[7] = -c * .12; r[8] = -s * .05; r[9] = -.06; r[12] = -.12 + n * .06; r[13] = c * .10; r[14] = s * .05;
  // one hand on the small of the back, as he did, and the other in front keeping time
  r[(RR + 1) * 3] = .62; r[(RR + 1) * 3 + 2] = -.42; r[(RR + 1) * 3 + 1] = 1.25; r[(RR + 2) * 3] = -1.35; r[RR * 3 + 2] = .05;
  r[(L + 1) * 3] = -.42 + s * .16; r[(L + 1) * 3 + 2] = .16; r[(L + 1) * 3 + 1] = -.2; r[(L + 2) * 3] = -1.35 + n * .18; r[(L + 3) * 3] = -.25 + n * .3; o[0] = s * .012;
}
export class Famous {
  constructor(scene, S, ren, cam, load) { Object.assign(this, { scene, S, ren, cam, load }); this.next = 22 + R() * 15; this.t = 0; this.bag = []; this.buf = new Float32Array(NB * 12); this.r = new Float32Array(NB * 3); this.o = [0, 0]; }
  draw() { // shuffled, never the same one twice running
    if (!this.bag.length) { this.bag = Object.keys(CAST).sort(() => R() - .5); if (this.bag[0] === this.last) this.bag.push(this.bag.shift()); } return this.last = this.bag.shift();
  }
  free(x, z) { const S = this.S, y = S.h(x, z); return !S.walk.road(x, z) && !S.probe(x, z, y + .3, .3, .25).b && !S.wet(x, z); }
  sees(c, x, z) { // in front of the camera, with nothing in between
    const S = this.S, f = this.cam.getWorldDirection(this.dir ||= new T.Vector3()), q = this.cam.position, X = x - q.x, Z = z - q.z, e = Math.hypot(X, Z), k = Math.hypot(f.x, f.z) || 1; if ((X * f.x + Z * f.z) / k < e * .86) return false; const y = S.h(x, z) + 1.4; for (let d = 2; d < e - 1; d += 1.5) { const u = d / e, h = q.y + (y - q.y) * u; if (S.top(q.x + X * u, q.z + Z * u, h) > h) return false; } return true;
  }
  place(c) { // a street nearby: best of all ahead and in plain sight, coming towards you
    const near = this.S.walk.near(c.x, c.z, l => (l.rank === 2 || l.rank === 1 && l.name) && l.len > 12, 2), cars = this.S.near(c.x, c.z, l => l.rank >= 3 && !l.tun, 1); let best = null, top = -1; const to = (l, x, z) => { let b = [1e9, 0]; for (let d = 0; d <= l.len; d += 3) { const q = this.S.at(l, d), e = Math.hypot(q[0] - x, q[1] - z); if (e < b[0]) b = [e, d]; } return b; };
    const f = this.cam.getWorldDirection(new T.Vector3()), yaw = Math.atan2(f.x, f.z);
    for (let i = 0; near.length && i < 30; i++) { const w = yaw + (R() - .5) * .8, e = 25 + R() * 18, x = c.x + Math.sin(w) * e, z = c.z + Math.cos(w) * e; if (!this.free(x, z) || Math.abs(this.S.h(x, z) - this.S.h(c.x, c.z)) > 3 || !this.sees(c, x, z) || cars.some(l => to(l, x, z)[0] < 7)) continue; let l = null, b = [60, 0]; for (const n of near) { const q = to(n, x, z); if (q[0] < b[0]) { b = q; l = n; } } if (l) return { l, d: b[1], s: R() < .5 ? 1 : -1, x, z }; }
    for (let i = 0; near.length && i < 160 && top < 3; i++) { const l = near[R() * near.length | 0], d = R() * l.len, [x, z, dx, dz] = this.S.at(l, d), X = x - c.x, Z = z - c.z, e = Math.hypot(X, Z); if (e < 15 || e > 55 || !this.free(x, z)) continue; const s = -(X * dx + Z * dz) >= 0 ? 1 : -1; let ok = 1; for (let k = 2; k < 10; k += 2) { const q = this.S.at(l, Math.max(0, Math.min(l.len, d + s * k))); ok &= this.free(q[0], q[1]); } if (!ok) continue; const n = this.sees(c, x, z) ? e < 32 ? 3 : 2 : e < 35 ? 1 : 0; if (n > top) { top = n; best = { l, d, s }; } } return best;
  }
  async call(c, id = null, at = null) {
    if (this.busy) return; const p = at || this.place(c); if (!p) { this.next = this.t + 5; return; } this.busy = true; if (this.a) this.leave();
    try {
      id = id || this.draw(); const { pack, tex } = await this.load(id); if (!this.cast) this.cast = Object.fromEntries(loadPeople(pack, {}).map(h => [h.id, h])); const h = this.cast[id], [m, dm] = materials(tex, `uniform vec4 uB[${NB * 3}];mat4 bone(int i){return mat4(uB[i*3],uB[i*3+1],uB[i*3+2],vec4(0.));}`, '', {}, { uB: { value: this.buf } }, 'famous');
      const o = new T.Mesh(h.g, m), g = new T.Group(), sh = new T.Mesh(...blob()); o.customDepthMaterial = dm; o.castShadow = o.receiveShadow = true; o.frustumCulled = false; sh.position.y = .025; g.add(o, sh); this.a = { id, h, g, m, dm, sh, tex, ...p, ph: 0, w: 1, off: (R() - .5) * 1.6, t0: this.t, ...CAST[id] }; this.move(0, c); g.visible = false; this.scene.add(g); await Promise.race([this.ren.compileAsync(g, this.cam, this.scene), new Promise(r => setTimeout(r, 2500))]).catch(() => 0); g.visible = true; this.a.seen = this.t;
    } catch (e) { console.warn(e); this.a = null; this.next = this.t + 15; } this.busy = false;
  }
  leave() { const a = this.a; this.a = null; if (!a) return; this.scene.remove(a.g); a.tex.dispose(); a.m.dispose(); a.dm.dispose(); a.sh.geometry.dispose(); a.sh.material.dispose(); a.h.g.dispose(); this.next = this.t + 40 + R() * 50; }
  move(dt, c) {
    const a = this.a, S = this.S, e = k => 1 - Math.exp(-k * dt); const f = this.cam.getWorldDirection(this.dir ||= new T.Vector3()), k = Math.hypot(f.x, f.z) || 1, fx = f.x / k, fz = f.z / k, spot = [c.x + fx * 3.5 - fz * 2.6, c.z + fz * 3.5 + fx * 2.6]; // the way past you: ahead and to the right, where you do not hide them
    const dist = Math.hypot((a.x ?? 1e3) - c.x, (a.z ?? 1e3) - c.z); if (!a.done && (dist < 3 || Math.hypot(a.x - spot[0], a.z - spot[1]) < 1.2)) a.done = 1; a.w += ((c.walk && dist < 1.1 ? 0 : 1) - a.w) * e(5); const v = a.v * a.w; if (a.x === undefined) [a.x, a.z] = S.at(a.l, a.d);
    // first their stroll brings them past you, then they carry on along the street
    const come = c.walk && !a.done && dist < 48, [lx, lz, dx, dz] = S.at(a.l, a.d); let X = lx - dz * a.off * a.s, Z = lz + dx * a.off * a.s; if (come) { X = spot[0]; Z = spot[1]; } else if (Math.hypot(X - a.x, Z - a.z) < 2.2) { a.d += v * a.s * dt * 1.3; if (a.d < .4 || a.d > a.l.len - .4) { a.s *= -1; a.d = Math.max(.4, Math.min(a.l.len - .4, a.d)); } }
    if ((this.tick = (this.tick || 0) + 1) % 8 === 1 || a.dir === undefined) { const w = Math.atan2(X - a.x, Z - a.z); let best = null; for (const t of [0, .5, -.5, 1, -1, 1.6, -1.6]) { const q = w + t * (a.side || 1); if (this.free(a.x + Math.sin(q) * .7, a.z + Math.cos(q) * .7) && this.free(a.x + Math.sin(q) * 1.6, a.z + Math.cos(q) * 1.6)) { best = q; if (t) a.side = Math.sign(t * (a.side || 1)); break; } } if (best === null) { a.stuck = (a.stuck || 0) + 1; best = w + Math.PI; if (!come) a.s *= -1; } a.want = best; a.dir ??= best; }
    a.dir += turn(a.want, a.dir) * e(5); const nx = a.x + Math.sin(a.dir) * v * dt, nz = a.z + Math.cos(a.dir) * v * dt; if (this.free(nx, nz) || !this.free(a.x, a.z)) { a.x = nx; a.z = nz; }
    const fw = a.dir + (a.moon ? Math.PI : 0); a.yaw = a.yaw === undefined ? fw : a.yaw + turn(fw, a.yaw) * e(4); a.y = S.probe(a.x, a.z, S.h(a.x, a.z) + .3, .3).f;
    a.g.position.set(a.x, a.y, a.z); a.g.rotation.y = a.yaw; a.ph += a.moon ? v * dt / .94 : v * dt / (1.42 * a.amp); const r = this.r.fill(0), o = this.o; o[0] = o[1] = 0;
    if (a.moon) { moonwalk(a.h.j, r, o, a.ph); if (a.w < .99) { for (let i = 0; i < r.length; i++) r[i] *= a.w; o[0] *= a.w; } } else gait(r, o, a.ph, a.amp, 0, a.w, a.st); stand(r, o, this.t / 5.5, 1 - a.w, 0, a.st); solve(a.h.j, r, o, this.buf, 0, 1); return dist;
  }
  bump(g, ok) { const a = this.a; if (!a || Math.abs(g.y - a.y) > 1.6) return; const x = a.x - g.x, z = a.z - g.z, d = Math.hypot(x, z); if (d > .56 || d < 1e-4) return; const n = Math.hypot(g.vx, g.vz), k = .56 - d, t = n > .2 && x * -g.vz + z * g.vx < 0 ? -1 : 1; let X = x / d, Z = z / d; if (n > .2) { X = X * .35 - g.vz / n * t; Z = Z * .35 + g.vx / n * t; const q = Math.hypot(X, Z) || 1; X /= q; Z /= q; } if (ok(a.x + X * k, a.z + Z * k)) { a.x += X * k; a.z += Z * k; } } // steps aside, like everybody
  update(dt, c) { // c: the player's x, y, z and whether on foot
    this.t += dt; if (!this.a) { if (this.t > this.next && !this.busy && c.y < this.S.h(c.x, c.z) + 45) { this.next = this.t + 6; this.call(c); } return; }
    if (this.busy) return; const a = this.a, e = this.move(dt, c), high = c.y > a.y + 90; a.g.children[0].castShadow = e < 45; if (this.tick % 15 === 0 && e < 60 && this.sees(c, a.x, a.z)) a.seen = this.t; if (e < 14 && this.t - a.seen < 1) a.met = 1; if (e > 95 || high || this.t - a.t0 > 150 && e > 40) this.leave(); else if (this.t - a.seen > (a.met ? 30 : 18) && e > 12) { const id = a.id, again = !a.met; this.leave(); if (again) { if (this.bag.length) this.bag.push(id); this.next = this.t + 6; } } // nobody saw them: somebody else soon, and this one again at the end of the round
  }
}
