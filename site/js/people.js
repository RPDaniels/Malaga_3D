// People: MakeHuman bodies (CC0) with a 21-bone skeleton, a gait built from joint-angle curves, and crowds skinned on the GPU
import { T, U, lam, patch } from './core.js';
const R = Math.random, D = Math.PI / 180, NB = 21, FR = 40, CLIPS = 5; // clips: walk, stand, talk, sit and eat, sit and chat
const PAR = [-1, 0, 1, 2, 3, 2, 5, 6, 7, 0, 9, 10, 11, 2, 13, 14, 15, 0, 17, 18, 19]; // root spine chest neck head, then clavicle arm forearm hand thigh shin foot toe for left and right
const L = 5, RR = 13, sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const curve = v => p => { const n = v.length, x = (p - Math.floor(p)) * n, i = x | 0, f = x - i, a = v[(i + n - 1) % n], b = v[i % n], c = v[(i + 1) % n], d = v[(i + 2) % n]; return (b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))) * D; };
const G = { // degrees over one cycle, 0 = heel strike
  wh: curve([28, 24, 14, 4, -6, -11, -4, 14, 27, 31]), wk: curve([4, 16, 14, 7, 5, 12, 38, 60, 44, 13]), wa: curve([0, -6, 3, 7, 10, 5, -16, -6, 1, 2]), wt: curve([0, 0, 0, 0, 8, 26, 18, 0, 0, 0]),
  rh: curve([36, 29, 12, -7, -17, -9, 16, 41, 51, 46]), rk: curve([16, 38, 37, 20, 24, 58, 96, 94, 58, 22]), ra: curve([4, 17, 20, -4, -22, -14, 0, 4, 5, 5]), rt: curve([0, 0, 4, 22, 18, 0, 0, 0, 0, 0]),
};
export const stride = v => v < 3 ? .85 + .4 * v : 2.05 + (Math.min(v, 9) - 3) * .32;

// rotations (x, y, z per bone) and root offset for a moment of a movement
export function gait(r, o, p, amp, run, w, st = {}) {
  const s2 = Math.PI * 2, mix = (a, b) => a + (b - a) * run;
  for (const [b, q, sd] of [[L, p, 1], [RR, p + .5, -1]]) {
    r[(b + 4) * 3] = -mix(G.wh(q) * amp, G.rh(q)) * w; r[(b + 5) * 3] = mix(G.wk(q) * (.6 + .4 * amp), G.rk(q)) * w; r[(b + 6) * 3] = -mix(G.wa(q), G.ra(q)) * w; r[(b + 7) * 3] = -mix(G.wt(q), G.rt(q)) * w;
    { const ad = (mix(.082, .1) + .018 * Math.cos(s2 * (q - .3))) * w; r[(b + 4) * 3 + 2] = -sd * ad; r[(b + 6) * 3 + 2] = sd * ad * .9; r[(b + 6) * 3 + 1] = sd * mix(.03, 0) * w; } // each foot lands near the line of travel, not under its own hip
    const c = Math.cos(s2 * (q - .02)), sw = -c; // the arm swings against the leg on its side
    r[(b + 1) * 3] = -(mix(sw * .36 * amp * (st.swing ?? 1) + .02, sw * .62 - .12)) * w; r[(b + 1) * 3 + 2] = sd * mix(-.055, .05) * w; r[(b + 1) * 3 + 1] = -sd * run * .25 * w; r[(b + 2) * 3] = -mix(.15 + Math.max(0, sw) * .22 * amp, 1.45 + sw * .22) * w; r[b * 3 + 1] = sd * sw * .06 * amp * w;
  }
  const c = Math.cos(s2 * p), s = Math.sin(s2 * p); r[1] = -c * mix(.07, .1) * amp * w; r[2] = s * mix(.045, .03) * amp * w; r[0] = mix(.02, .12) * w; r[3] = mix(.02, .06) * w; r[4] = c * .05 * amp * w; r[7] = c * mix(.11, .2) * amp * w; r[6] = (mix(.01, .05) + (st.stoop || 0)) * w; r[5] = -s * .035 * w; r[9] = -(mix(.02, .12) + (st.stoop || 0) * .6) * w; r[10] = -c * .06 * amp * w; r[8] = -s * .02 * w;
  o[0] = s * .018 * w * (1 - run); o[1] = run * w * .07 * Math.max(0, Math.cos(s2 * 2 * (p - .43)));
}
export function stand(r, o, p, w, talk = 0, st = {}) { // breathing, weight on one leg, and gestures when talking
  const q = p * Math.PI * 2, s = Math.sin(q), b = Math.sin(q * 2), k = .5 + .5 * Math.sin(q + .6);
  r[2] += (.05 - .02 * s) * w; r[4] += s * .03 * w; r[5] -= .05 * w; r[6] += (b * .012 + (st.stoop || 0)) * w; r[10] += Math.sin(q + 1) * .22 * w; r[12] += Math.sin(q * 2 + 2) * .04 * w; o[0] += .028 * w;
  r[(L + 4) * 3 + 2] += -.06 * w; r[(L + 6) * 3 + 2] += .05 * w; r[(RR + 4) * 3 + 2] += -.02 * w; r[(RR + 4) * 3] -= .1 * w; r[(RR + 5) * 3] += .2 * w; r[(RR + 6) * 3] -= .1 * w; r[(RR + 6) * 3 + 2] += .05 * w;
  for (const [i, sd] of [[L, 1], [RR, -1]]) { r[(i + 1) * 3] += (.03 + b * .012) * w; r[(i + 2) * 3] -= .16 * w; r[(i + 1) * 3 + 2] -= sd * .045 * w; }
  if (talk) { const a = talk * w; r[(RR + 1) * 3] -= (.2 + .12 * s) * a; r[(RR + 2) * 3] -= (1.45 + .3 * Math.sin(q * 3)) * a; r[(RR + 2) * 3 + 1] += (.35 + .3 * Math.sin(q * 2)) * a; r[(RR + 3) * 3] -= .2 * Math.sin(q * 3 + .5) * a; r[(L + 2) * 3] -= (.75 + .5 * k) * a; r[(L + 2) * 3 + 1] -= .35 * a; r[12] += Math.sin(q * 3) * .05 * a; }
}
export function sit(r, o, j, p, chat) { // on a chair of 59 cm to the hip: feet on the ground if they reach, hands at the table, and now and then a bite
  const q = p * Math.PI * 2, s = Math.sin(q), th = j[9][1] - j[10][1], dn = Math.max(-.05, Math.min(.45, Math.asin(Math.max(-1, Math.min(1, (.6 - j[10][1]) / th))))), up = Math.PI / 2 - dn; o[0] = 0; o[1] = .6 - j[9][1];
  for (const [b, sd] of [[L, 1], [RR, -1]]) { r[(b + 4) * 3] = -up; r[(b + 5) * 3] = up + (sd > 0 ? .1 : -.12); r[(b + 6) * 3] = sd > 0 ? -.05 : .06; r[(b + 4) * 3 + 2] = -sd * .02; r[(b + 4) * 3 + 1] = sd * .13; }
  const bite = chat ? 0 : sm(.12, .24, p) * (1 - sm(.36, .5, p)), sip = chat ? sm(.62, .7, p) * (1 - sm(.8, .9, p)) : 0, k = .5 + .5 * Math.sin(q * 2);
  r[3] = chat ? -.04 : .1; r[6] = (chat ? .02 : .12) + .012 * Math.sin(q * 2); r[9] = .06; r[12] = chat ? .04 * Math.sin(q * 3) : .2 - bite * .22; r[13] = chat ? .32 * Math.sin(q + 1) : .1 * s; r[10] = r[13] * .4;
  const arm = (b, sd, a, f, inn) => { r[(b + 1) * 3] = -a; r[(b + 1) * 3 + 2] = sd * .1; r[(b + 2) * 3] = -f; r[(b + 2) * 3 + 1] = -sd * inn; };
  const m = Math.max(bite, sip); arm(RR, -1, .62 + m * .35 + (chat ? .12 * s : 0), 1.05 + m * 1.25 + (chat ? (1 - sip) * .45 * k : 0), .35 + m * .25); arm(L, 1, .6 + (chat ? .1 * Math.sin(q * 2 + 1) : 0), 1.02 + (chat ? .35 * (.5 + .5 * Math.sin(q * 3)) : .06 * s), .42);
}
// forward kinematics into 21 matrices; the feet decide the height of the hips
const mA = Array.from({ length: NB }, () => new T.Matrix4()), mR = new T.Matrix4(), eu = new T.Euler(), v = new T.Vector3();
export function solve(j, r, o, out, at = 0, ground = 1) {
  for (let b = 0; b < NB; b++) { const p = PAR[b], q = p < 0 ? [0, 0, 0] : j[p]; mR.makeRotationFromEuler(eu.set(r[b * 3], r[b * 3 + 1], r[b * 3 + 2], 'YXZ')); mR.setPosition(j[b][0] - q[0] + (b ? 0 : o[0]), j[b][1] - q[1], j[b][2] - q[2]); p < 0 ? mA[b].copy(mR) : mA[b].multiplyMatrices(mA[p], mR); }
  let lo = 9; for (const b of [L, RR]) { const f = j[b + 6], t = j[b + 7]; for (const [k, x, y, z] of [[b + 6, 0, -f[1], -.055], [b + 6, 0, -f[1], t[2] - f[2]], [b + 7, 0, -t[1], .07]]) lo = Math.min(lo, v.set(x, y, z).applyMatrix4(mA[k]).y); }
  const dy = o[1] - lo * ground; for (let b = 0; b < NB; b++) { const e = mA[b].elements, [x, y, z] = j[b]; for (let i = 0; i < 3; i++) { const k = at + b * 12 + i * 4; out[k] = e[i]; out[k + 1] = e[4 + i]; out[k + 2] = e[8 + i]; out[k + 3] = e[12 + i] - e[i] * x - e[4 + i] * y - e[8 + i] * z + (i === 1 ? dy : 0); } }
}
const SKIN = get => `attribute vec4 aJ,aW;${get}mat4 bones(){mat4 m=mat4(0.);for(int k=0;k<4;k++){if(aW[k]>0.)m+=aW[k]*bone(int(aJ[k]+.5));}m[3]=vec4(0.,0.,0.,1.);return m;}`; // rows, so vectors multiply from the left
const DYE = 'vec3 dye(float k){k*=17.;return k<1.?vec3(1.,.98,.93):k<2.?vec3(.05,.08,.17):k<3.?vec3(.50,.09,.07):k<4.?vec3(.16,.30,.24):k<5.?vec3(.85,.62,.30):k<6.?vec3(.32,.50,.68):k<7.?vec3(.05,.05,.055):k<8.?vec3(.82,.48,.42):k<9.?vec3(.93,.88,.76):k<10.?vec3(.30,.32,.35):k<11.?vec3(.16,.34,.58):k<12.?vec3(.92,.90,.88):k<13.?vec3(.78,.30,.40):k<14.?vec3(.10,.46,.50):k<15.?vec3(.90,.72,.16):k<16.?vec3(.46,.38,.62):vec3(.42,.45,.24);}';
// the hair texture is painted with highlights up to five times its middle grey: hair() takes that grey as 1 and the shader below flattens the peaks, or fair hair glows
// what somebody wears travels in one number: hair colour (0-9), beard (x16, 0-3) and things to wear (x64: glasses, sunglasses, cap, straw hat, backpack)
const HAIR = 'vec3 hair(float k){return k<1.?vec3(.024,.02,.018):k<2.?vec3(.062,.037,.024):k<3.?vec3(.125,.073,.042):k<4.?vec3(.19,.095,.05):k<5.?vec3(.26,.168,.09):k<6.?vec3(.36,.24,.115):k<7.?vec3(.47,.35,.185):k<8.?vec3(.30,.11,.042):k<9.?vec3(.30,.29,.275):vec3(.56,.55,.53);}';
const FOLD = 'if(uv.x>.75&&uv.y>.75&&mod(floor(aI.w/exp2(6.+floor((uv.y-.75)*20.))),2.)<.5)transformed=vec3(0.);';
const NIGHT = 'totalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.,.7,.42)*texture2D(uLight,lightUV(vW.xz)).g*uNight*.55+uNight*.035);';
export function materials(map, get, mat, f, u, key, extra = {}) {
  const vn = 'mat4 sk=bones();objectNormal=(vec4(objectNormal,0.)*sk).xyz;', w = `vW=(modelMatrix*${mat}vec4(transformed,1.)).xyz;`;
  const m = lam({ map, alphaTest: .42, side: T.DoubleSide, ...extra }, { key, u, vp: SKIN(get) + 'varying vec3 vW;' + (f.vp || ''), vn, v: (f.v || '') + 'transformed=(vec4(transformed,1.)*sk).xyz;' + w, fp: 'varying vec3 vW;' + (f.p || ''), f: (f.c || '') + NIGHT });
  const d = patch(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }), { key: key + 'd', u, vp: SKIN(get), v: (f.dv || '') + 'mat4 sk=bones();transformed=(vec4(transformed,1.)*sk).xyz;' }); return [m, d];
}
export function loadPeople(d, tex) { // d: unpacked people.json, tex: id -> texture
  return d.people.map(({ id, j }) => { const g = new T.BufferGeometry(), at = (n, k, s, norm) => g.setAttribute(n, new T.BufferAttribute(d[id + k], s, norm)); const P = d[id + 'P'], q = new Float32Array(P.length); for (let i = 0; i < q.length; i++) q[i] = P[i] / 12000; g.setAttribute('position', new T.BufferAttribute(q, 3)); at('normal', 'N', 3, true); at('uv', 'U', 2, true); at('aJ', 'J', 4, false); at('aW', 'W', 4, true); g.setIndex(new T.BufferAttribute(d[id + 'I'], 1)); g.boundingSphere = new T.Sphere(new T.Vector3(0, .9, 0), 1.6); let far = null; if (d[id + 'L']) { far = new T.BufferGeometry(); for (const n in g.attributes) far.setAttribute(n, g.attributes[n]); far.setIndex(new T.BufferAttribute(d[id + 'L'], 1)); } return { id, j, g, far, map: tex[id] }; });
}
export function traveller(h, normalMap) {
  const girl = h.id === 'hera', st = girl ? { stoop: 0, swing: .85 } : undefined;
  const buf = new Float32Array(NB * 12), u = { uB: { value: buf } }, r = new Float32Array(NB * 3), o = [0, 0], [m, dm] = materials(h.map, `uniform vec4 uB[${NB * 3}];mat4 bone(int i){return mat4(uB[i*3],uB[i*3+1],uB[i*3+2],vec4(0.));}`, '', { c: `if(vMapUv.x>.5&&vMapUv.y<.5&&diffuseColor.a<.9)diffuseColor.rgb*=vec3(${girl ? '.10,.42,.50' : '.62,.13,.085'});` }, u, h.id, { normalMap, normalScale: new T.Vector2(.9, -.9) });
  const o3 = new T.Mesh(h.g, m), g = new T.Group(); o3.customDepthMaterial = dm; o3.castShadow = o3.receiveShadow = true; o3.frustumCulled = false; g.add(o3); const sh = new T.Mesh(...blob()); sh.position.y = .025; g.add(sh); let w = 0, a = 0, ln = 0;
  // ph cycles, sp speed, air, turn rate (rad/s)
  g.pose = (ph, sp, air, turn = 0, dt = .016) => {
    const e = k => 1 - Math.exp(-k * dt); w += (Math.min(1, Math.max(sp / 1.1, Math.min(.45, Math.abs(turn) * .3))) - w) * e(10); a += ((air ? 1 : 0) - a) * e(12); ln += (Math.max(-1, Math.min(1, turn / 2.2)) - ln) * e(7); const run = sm(3.4, 5.4, sp); r.fill(0); o[0] = o[1] = 0; gait(r, o, ph, Math.min(1.42, stride(sp) / 1.42), run, w, st); stand(r, o, U.uT.value / 5.5, 1 - w);
    r[2] -= ln * Math.min(1, sp / 6) * .12; r[10] += ln * .22; r[7] += ln * .08; // leans and looks into the turn
    if (a > .01) { const t = [-.75, 1.0, .35, 0, .25, .75, .5, 0]; for (let i = 0; i < 4; i++) { r[(L + 4 + i) * 3] += (t[i] - r[(L + 4 + i) * 3]) * a; r[(RR + 4 + i) * 3] += (t[4 + i] - r[(RR + 4 + i) * 3]) * a; } for (const [b, s] of [[L, 1], [RR, -1]]) { r[(b + 1) * 3 + 2] += s * .5 * a; r[(b + 2) * 3] -= .35 * a; } o[1] *= 1 - a; }
    solve(h.j, r, o, buf, 0, 1 - a); sh.visible = !air;
  }; g.pose(0, 0, false); return g;
}

export const blob = () => { const g = new T.PlaneGeometry(1.15, .95); g.rotateX(-Math.PI / 2); return [g, new T.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 u;void main(){u=uv*2.-1.;vec4 p=vec4(position,1.);\n#ifdef USE_INSTANCING\np=instanceMatrix*p;\n#endif\ngl_Position=projectionMatrix*modelViewMatrix*p;}', fragmentShader: 'varying vec2 u;void main(){float d=length(u);float a=smoothstep(1.,.05,d);gl_FragColor=vec4(.02,.02,.035,a*a*.5);}' })]; };
const M = new T.Matrix4(), Q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), P = new T.Vector3(), S1 = new T.Vector3();
// sex, age (0 child, 1 adult, 2 old), the hair colours that suit them, and how often: glasses, sunglasses, cap, straw hat, backpack
const DARK = [0, 1, 1, 2, 2, 3], ANY = [1, 1, 2, 2, 3, 3, 4, 5, 5, 6, 7], FAIR = [2, 4, 4, 5, 5, 6, 7], BLACK = [0, 0, 0, 1], GREY = [8, 8, 9, 9, 2], kind = (sex, age, hair, wear, beard = 0) => ({ sex, age, hair, wear, beard });
const WHO = {
  m1: kind(1, 1, ANY, [.2, .25, .2, 0, .3], .45), m2: kind(1, 1, [1, 2, 8, 8, 4], [.3, .2, .15, .1, .2], .4), m3: kind(1, 2, GREY, [.5, .1, .15, .15, .05], .2), m4: kind(1, 1, BLACK, [.15, .3, 0, 0, .3], .3), m5: kind(1, 1, DARK, [.35, .15, 0, 0, 0], .35), m6: kind(1, 1, BLACK, [.4, .15, .15, 0, .35], .1),
  m7: kind(1, 1, [4, 5, 8, 9, 7], [.2, .5, .35, .35, .3], .35), m8: kind(1, 1, FAIR, [.15, .4, .3, .1, .6], .4), m9: kind(1, 1, [0, 0, 8], [.45, .25, .35, .15, .3], .05), m10: kind(1, 1, ANY, [.3, .25, .3, 0, .3], .75), m11: kind(1, 2, [8, 9, 0], [.4, .2, .1, .3, .1], .4), m12: kind(1, 2, [9, 9, 8], [.6, .1, .3, .15, 0], .15), m13: kind(1, 1, BLACK, [.1, .4, .35, 0, .4], .5),
  f1: kind(0, 1, ANY, [.2, .35, .1, .1, .25]), f2: kind(0, 1, DARK, [.1, .45, 0, .2, 0]), f3: kind(0, 1, ANY, [.35, .3, 0, .12, .2]), f4: kind(0, 2, [2, 3, 8, 4], [.45, .2, 0, 0, 0]), f5: kind(0, 1, BLACK, [.15, .35, 0, 0, .1]), f6: kind(0, 1, BLACK, [.4, .15, 0, 0, 0]),
  f7: kind(0, 1, FAIR, [.1, .5, .15, .2, .5]), f8: kind(0, 2, [9, 9, 8, 6], [.35, .4, .1, .4, .25]), f9: kind(0, 1, BLACK, [.15, .35, 0, .4, .1]), f10: kind(0, 1, ANY, [.4, .25, .1, .1, .25]), f11: kind(0, 1, BLACK, [.2, .4, 0, .2, 0]), f12: kind(0, 2, [8, 9, 9], [.6, .1, 0, .1, 0]), f13: kind(0, 1, [7, 7, 4, 5, 3], [.15, .35, .3, 0, .5]), f14: kind(0, 1, BLACK, [.25, .25, 0, 0, .25]),
  c1: kind(1, 0, FAIR.concat(2, 3), [.12, .08, .45, 0, .3]), c2: kind(0, 0, ANY, [.1, .08, 0, .3, .15]), c3: kind(1, 0, BLACK, [.12, 0, .3, 0, .3]), c4: kind(0, 0, BLACK, [.2, 0, .15, .1, .35]),
};
export const KINDS = Object.keys(WHO);
export function cast(n) { // a different, balanced draw every time for devices that cannot hold everybody
  const mix = f => KINDS.filter(f).map(k => [R(), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]), g = [mix(k => WHO[k].sex && WHO[k].age === 1), mix(k => !WHO[k].sex && WHO[k].age === 1), mix(k => !WHO[k].age), mix(k => WHO[k].age === 2)], o = [];
  for (let i = 0; o.length < Math.min(n, KINDS.length); i++) { const k = g[[0, 1, 2, 0, 1, 3, 0, 1][i % 8]].shift(); if (k) o.push(k); else if (i > 400) break; } return o;
}
// who goes with whom, twenty by twenty: [place in the group, size, sort of group, metres to the side, metres behind, stops to talk]
const CREW = [[0, 2, 'two', 0, 0, 0], [1, 2, 'two', .72, 0], [0, 2, 'two', 0, 0, 1], [1, 2, 'two', .72, 0], [0, 4, 'home', 0, 0, 1], [1, 4, 'home', .78, .05], [2, 4, 'kid', -.6, .1], [3, 4, 'kid', .38, .95], [0, 5, 'tour', 0, 0, 1], [1, 5, 'tour', .78, .25], [2, 5, 'tour', -.72, .5], [3, 5, 'tour', .1, 1.15], [4, 5, 'tour', .85, 1.4], [0, 2, 'old', 0, 0, 1], [1, 2, 'old', .66, 0], ...Array(5).fill([0, 1, 'one', 0, 0, 0])];
export class People {
  constructor(scene, S, n, kinds, max = KINDS.length, seats = []) {
    this.S = S; this.kinds = []; this.n = n; this.scene = scene; const wd = NB * 3, ht = FR * CLIPS * max, buf = this.buf = new Float32Array(wd * ht * 4);
    const t = this.bt = new T.DataTexture(buf, wd, ht, T.RGBAFormat, T.FloatType); t.needsUpdate = true; const u = { uBT: { value: t } };
    const fetch1 = 'uniform highp sampler2D uBT;attribute vec4 aI;', row = 'mat4 rw(int i,int y){return mat4(texelFetch(uBT,ivec2(i*3,y),0),texelFetch(uBT,ivec2(i*3+1,y),0),texelFetch(uBT,ivec2(i*3+2,y),0),vec4(0.));}';
    const near = fetch1 + row + `mat4 bone(int i){float f=floor(aI.y);int a=int(aI.x+f),b=int(aI.x+mod(f+1.,${FR}.));float k=aI.y-f;return rw(i,a)*(1.-k)+rw(i,b)*k;}`, far = fetch1 + row + 'mat4 bone(int i){return rw(i,int(aI.x+floor(aI.y)));}';
    // clothes take a colour of their own; skin, hair and shoes keep the photograph's
    const f = { vp: 'flat varying vec4 vI;', v: 'vI=aI;' + FOLD, dv: FOLD, p: 'flat varying vec4 vI;' + DYE + HAIR, c: '{vec2 q=vMapUv;float s=vI.z;vec3 hc=hair(mod(vI.w,16.)+.5);if(q.x>.5&&q.y<.5){if(diffuseColor.a<.9)diffuseColor.rgb*=dye(h11(s*917.));else diffuseColor.rgb*=.7+.75*h11(s*331.);}else if(q.y>.5&&(q.x<.5||q.x>.75&&q.y<.75)){float t=dot(diffuseColor.rgb,vec3(1.55,5.2,.52));t=1.8*(t+.3)/(t+1.5);diffuseColor.rgb=mix(vec3(dot(hc,vec3(.3,.6,.1))),hc,1.2-.15*t)*(.85+.3*h11(s*77.))*t*(q.x<.5?1.:.7);}else if(q.x>.75){if(diffuseColor.a<.9)diffuseColor.rgb*=dye(h11(s*523.));}else if(q.x<.5){diffuseColor.rgb*=1.02+.2*h11(s*41.);float b=mod(floor(vI.w/16.),4.)/3.*clamp((.985-diffuseColor.a)*2.6,0.,1.);diffuseColor.rgb=mix(diffuseColor.rgb,hc*1.15,b*.92);}}' };
    this.make = k => { const mk = (g, get, key) => { const q = new T.InstancedBufferGeometry(); for (const a in g.attributes) q.setAttribute(a, g.attributes[a]); q.setIndex(g.index); q.boundingSphere = g.boundingSphere; const ia = new T.InstancedBufferAttribute(new Float32Array(n * 4), 4); ia.setUsage(T.DynamicDrawUsage); q.setAttribute('aI', ia); const [m, d] = materials(k.map, get + ' ', 'instanceMatrix*', f, u, key); m.userData.crowd = 1; const x = new T.InstancedMesh(q, m, n); x.instanceMatrix.setUsage(T.DynamicDrawUsage); x.customDepthMaterial = d; x.castShadow = x.receiveShadow = true; x.frustumCulled = false; x.count = 0; x.ia = ia; scene.add(x); return x; }; k.near = mk(k.g, near, 'crowdN'); k.lo = mk(k.far, far, 'crowdF'); }; for (const k of kinds) this.add(k);
    this.sh = new T.InstancedMesh(...blob(), n); this.sh.frustumCulled = false; this.sh.count = 0; scene.add(this.sh);
    this.a = Array.from({ length: n }, (_, i) => { const [gi, gn, sort, side, back, stops] = CREW[i % 20]; return { l: null, k: 0, seed: R(), ph: R(), h: 1, wd: 1, w1: 0, gi, gn, sort, side, back, stops, L: i - gi, yaw: 0 }; }); this.nearD = 24; this.seats = seats; this.sat = [];
  }
  add(k) { // one more kind of person, its movements written into the shared sheet
    const i = this.kinds.length, r = new Float32Array(NB * 3), o = [0, 0]; Object.assign(k, WHO[k.id]); const old = k.age === 2 && k.id !== 'f8', st = { stoop: old ? .13 : 0, swing: old ? .6 : k.sex ? 1 : .85 }; k.amp = old ? .72 : 1; k.size = Math.min(1.08, k.j[9][1] / .9);
    for (let c = 0; c < CLIPS; c++) for (let f = 0; f < FR; f++) { r.fill(0); o[0] = o[1] = 0; const p = f / FR; c > 2 ? sit(r, o, k.j, p, c === 4) : c ? stand(r, o, p, 1, c === 2 ? 1 : 0, st) : gait(r, o, p, k.amp, 0, 1, st); solve(k.j, r, o, this.buf, ((i * CLIPS + c) * FR + f) * NB * 12, c > 2 ? 0 : 1); }
    this.bt.needsUpdate = true; this.make(k); this.kinds.push(k);
  }
  dress(a, x, z) { // somebody unlike those around: the kind least seen nearby, and their own hair, size and things
    const K = this.kinds, lead = this.a[a.L], near = new Array(K.length).fill(0), all = new Array(K.length).fill(0); for (const b of this.a) if (b !== a && b.l) { all[b.k]++; if (Math.hypot(b.x - x, b.z - z) < 45) near[b.k]++; } for (const t of this.sat) for (const b of t.who) if (b !== a) { all[b.k]++; if (Math.hypot(t.x - x, t.z - z) < 25) near[b.k]++; }
    const s = a.sort, want = s === 'kid' ? k => k.age === 0 : s === 'old' ? k => k.age === 2 || k.id === 'm9' : s === 'home' ? k => k.age === 1 && k.id !== 'm5' && k.id !== 'f6' : k => k.age > 0, to = a.gi && (s === 'home' || s === 'old' || s === 'two' && a.id < .55) ? 1 - K[lead.k].sex : -1;
    let b = -1, top = 1e9; for (const pass of [1, 0]) { K.forEach((k, i) => { if (!want(k) || pass && to >= 0 && k.sex !== to) return; const v = near[i] * 3 + all[i] * .6 + R() * 2.5 + (a.gi && s !== 'kid' && i === lead.k ? 9 : 0); if (v < top) { top = v; b = i; } }); if (b >= 0) break; }
    if (b < 0) return false; const k = K[b], sun = this.day ?? 1, W = k.wear, p = s === 'tour' ? 1.7 : 1, on = i => R() < W[i] * p * (i === 1 || i === 3 ? sun : 1), g = R() < W[0] ? 1 : on(1) ? 2 : 0, h = on(2) ? 4 : on(3) ? 8 : 0;
    a.k = b; a.seed = R(); a.h = (k.age ? .945 : .9) + R() * (k.age ? .115 : .2); a.wd = .95 + R() * .11; a.w1 = k.hair[R() * k.hair.length | 0] + 16 * (R() < k.beard ? 1 + (R() * 3 | 0) : 0) + 64 * (g + h + (on(4) ? 16 : 0)); return true;
  }
  // how many people a metre of street attracts, against the others nearby
  pull(l) { return !l.rank ? .55 : l.rank === 2 ? /Larios|Calle Granada|Alcazabilla|Constituci/.test(l.name || '') ? 2.4 : 1 : l.rank === 1 ? l.name ? .7 : .3 : .5; }
  side(l) { return (R() - .5) * [1.8, 1.6, 5, .7][l.rank]; } // off the middle of a crossing, a walk, a paved street or a pavement
  spawn(a, c, first) { // a street by its length and by how few are on it already, and a point of it out of sight
    let b = null, top = -1; for (let t = 0; t < 9; t++) { let u = R() * this.sum, k = 0; while (k < this.pool.length - 1 && (u -= this.pool[k].w) > 0) k++; const l = this.pool[k].l, d = R() * l.len, q = this.S.at(l, d), e = Math.hypot(q[0] - c.x, q[1] - c.z); if (e > this.F) continue; const v = 1 / (.4 + (this.on.get(l) || 0) / (l.len * this.pull(l) * this.den)) * (e < 70 ? 1.5 : 1) * (first || e > 34 ? 1 : .05) * (.7 + R() * .6); if (v > top) { top = v; b = [l, d]; } }
    if (!b) return false; a.l = b[0]; a.d = b[1]; this.on.set(a.l, (this.on.get(a.l) || 0) + 1); a.s = R() < .5 ? 1 : -1; a.o = this.side(a.l); a.id = R(); { const q = this.S.at(a.l, a.d); if (!this.dress(a, q[0], q[1])) { a.l = null; return false; } } a.pace = (.95 + R() * .5) * this.kinds[a.k].amp * (a.sort === 'home' || a.sort === 'tour' ? .82 : 1); a.v = a.pace; a.stop = a.stops ? R() * 40 : 1e9; a.new = 1; a.fail = 0; return true;
  }
  turn(a) { // at the end of a street: on into another one, straight ahead more often than back
    const o = a.l.k[a.s < 0 ? 0 : 1]; let b = null, top = -1; for (const e of o) { const [, , dx, dz] = this.S.at(e[0], e[1] > 0 ? 0 : e[0].len), v = (1.25 + dx * e[1] * a.dx + dz * e[1] * a.dz) * this.pull(e[0]) * R() / (1 + 3 * (this.on.get(e[0]) || 0) / (e[0].len * this.den + 1)); if (v > top) { top = v; b = e; } }
    if (!b) { a.s *= -1; a.d = Math.max(0, Math.min(a.l.len, a.d)); return; } const w = a.s; this.on.set(a.l, (this.on.get(a.l) || 1) - 1); a.l = b[0]; a.s = b[1]; a.d = a.s > 0 ? 0 : a.l.len; a.held = 0; if (a.s !== w) a.o = -a.o; if (Math.abs(a.o) > [.9, .8, 2.5, .35][a.l.rank]) a.o = this.side(a.l); this.on.set(a.l, (this.on.get(a.l) || 0) + 1);
  }
  apart(dt, c, bad) { // everybody looks a couple of metres ahead, keeps to their right of whoever comes, and nobody overlaps; only neighbours are compared
    const G = this.cells || (this.cells = new Map()), A = this.a, C = 2; for (const l of G.values()) l.length = 0; const key = (x, z) => (Math.floor(x / C) + 5e3) * 1e4 + Math.floor(z / C) + 5e3;
    for (const a of A) { a.sv = (a.sv || 0) * Math.max(0, 1 - dt * .7); a.slow = 0; if (!a.l || a.bad || a.new || Math.abs(a.x - c.x) > 75 || Math.abs(a.z - c.z) > 75) continue; const k = key(a.x, a.z); let l = G.get(k); l || G.set(k, l = []); l.push(a); }
    for (const l of G.values()) for (const a of l) { const w = a.v ? a.go : a.yaw, sx = Math.sin(w), cz = Math.cos(w); let mx = 0, mz = 0;
      for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const o = G.get(key(a.x + i * C, a.z + j * C)); if (!o) continue; for (const b of o) { if (b === a) continue; let x = b.x - a.x, z = b.z - a.z, d = Math.hypot(x, z); const f = x * sx + z * cz, u = x * cz - z * sx;
        if (a.v && a.L !== b.L && f > 0 && f < 2.6 && Math.abs(u) < .75) { const t = Math.abs(u) > .3 ? (u > 0 ? -1 : 1) : -1; a.sv = Math.max(-1.3, Math.min(1.3, a.sv + t * dt * (b.v ? 1.1 : 1.6))); if (f < .95 && Math.abs(u) < .42) a.slow = 1; }
        const r = .5; if (d < r && a.v && !(a.L === b.L && !b.v)) { /* whoever stands is never shoved: those who walk go round */ if (d < 1e-3) { x = a.seed - .5; z = b.seed - .5; d = Math.hypot(x, z) || 1; } const k = (r - Math.min(d, r)) * (b.v ? .5 : 1) / d; mx -= x * k; mz -= z * k; } } }
      const m = Math.hypot(mx, mz), q = m > dt * 2.2 ? dt * 2.2 / m : 1; if (m > 1e-4 && !bad(a.x + mx * q, a.z + mz * q)) { a.x += mx * q; a.z += mz * q; }
      if (Math.abs(a.sv) > .08 && (this.tick + a.L) % 4 === 0 && bad(a.x + cz * Math.sign(a.sv) * .35, a.z - sx * Math.sign(a.sv) * .35)) a.sv *= -.3; }
  }
  // terraces: tables near the camera fill up at the hours people eat; each party stays while anybody is about
  tables(dt, c, cam, eye, fx, fz) {
    const D = this.n < 100 ? 34 : 58, most = this.n < 100 ? 22 : 96, H = this.hour ?? 14, full = H > 12.7 && H < 16.7 || H > 19.9 ? .9 : H > 8.5 ? .55 : H < .8 ? .4 : 0;
    if (this.tick % 40 === 2 || this.full !== full) { if (this.full !== full && !full) this.sat = []; this.full = full; this.sat = this.sat.filter(t => Math.hypot(t.x - c.x, t.z - c.z) < D * 1.25 || (t.who = null)); let n = this.sat.reduce((s, t) => s + t.who.length, 0);
      if (full && this.kinds.length > 5) for (const t of this.seats.filter(t => !t.who && Math.hypot(t.x - c.x, t.z - c.z) < D && Math.abs(t.y - c.y) < 60).sort((a, b) => Math.hypot(a.x - c.x, a.z - c.z) - Math.hypot(b.x - c.x, b.z - c.z))) { if (n > most - 4) break; if (t.no && t.no > (this.clock || 0)) continue; if (R() > full) { t.no = (this.clock || 0) + 90; continue; } t.who = []; this.sat.push(t); const m = [2, 2, 2, 3, 4, 4][R() * 6 | 0], s0 = R() * 4 | 0;
        for (let i = 0; i < m; i++) { const w = { gi: 0, id: R(), sort: m > 2 && i === m - 1 && R() < .45 ? 'kid' : 'sit', seat: (s0 + (m === 2 ? i * 2 : i)) % 4, ph: R(), sp: .8 + R() * .5, chat: R() < .5 ? 1 : 0 }; if (this.dress(w, t.x, t.z)) { if (w.w1 >= 1024) w.w1 -= 1024; t.who.push(w); n++; } } if (!t.who.length) { t.who = null; this.sat.pop(); } } }
    this.clock = (this.clock || 0) + dt; for (const t of this.sat) { const X = t.x - eye.x, Z = t.z - eye.z, d = Math.hypot(X, Z), hid = cam && X * fx + Z * fz < -4; for (const w of t.who) { w.ph += dt * .12 * w.sp; if (w.ph >= 1) { w.ph -= 1; if (R() < .4) w.chat = 1 - w.chat; } if (hid) continue;
      const a = w.seat * 1.5708 + .78, r = .84 + .07 * Math.sin(w.seat * 2.3), ry = 1.5708 - a + .16 * Math.sin(w.seat * 5 + 1), lx = Math.cos(a) * r, lz = Math.sin(a) * r, cs = Math.cos(t.t), sn = Math.sin(t.t), k = this.kinds[w.k], q = Math.hypot(d, t.y + 1 - eye.y) < this.nearD * .8 ? k.near : k.lo; if (q.count >= this.n) continue; const m = q.count++;
      Q.setFromAxisAngle(UP, t.t + ry + Math.PI); q.setMatrixAt(m, M.compose(P.set(t.x + lx * cs + lz * sn, t.y, t.z - lx * sn + lz * cs), Q, S1.set(w.h * w.wd, 1, w.h * w.wd))); q.ia.setXYZW(m, (w.k * CLIPS + 3 + w.chat) * FR, Math.min(w.ph * FR, FR - .001), w.seed, w.w1); } }
  }
  bump(g, ok) { // nobody walks through anybody
    const n = Math.hypot(g.vx || 0, g.vz || 0), ux = n > .2 ? g.vx / n : 0, uz = n > .2 ? g.vz / n : 0;
    const W = this.S.walk, free = (x, z) => ok(x, z) && !W.road(x, z); for (const a of this.a) { if (!a.l || a.bad || a.y === undefined) continue; const x = a.x - g.x, z = a.z - g.z, d = Math.hypot(x, z); if (d > .56 || d < 1e-4 || Math.abs(g.y - a.y) > 1.6) continue;
      const k = .56 - d, t = x * -uz + z * ux < 0 ? -1 : 1; let X = x / d, Z = z / d; if (n > .2) { X = X * .35 - uz * t; Z = Z * .35 + ux * t; const q = Math.hypot(X, Z) || 1; X /= q; Z /= q; } // they step out of the way, never the player
      if (free(a.x + X * k, a.z + Z * k)) { a.x += X * k; a.z += Z * k; } else if (n > .2) { const w = Math.min(k, .02) * -t, px = g.x - uz * w, pz = g.z + ux * w; if (ok(px, pz)) { g.x = px; g.z = pz; } } }
  }
  update(dt, c, cam) {
    const F = this.F = this.a.length < 100 ? 70 : 95, all = this.kinds; if (c.y > 260) { for (const k of all) k.near.count = k.lo.count = 0; this.sh.count = 0; return; }
    if ((this.tick = (this.tick || 0) + 1) % 90 === 1 || !this.near) { this.near = this.S.walk.near(c.x, c.z, l => l.rank && l.len > 3, 3); this.sum = 0; this.pool = this.near.map(l => { const n = Math.ceil(l.len / 8), e = l.len / n; let k = 0; for (let d = e / 2; d < l.len; d += e) { const q = this.S.at(l, d); if (Math.hypot(q[0] - c.x, q[1] - c.z) < F) k += e; } const w = k * this.pull(l); this.sum += w; return { l, w }; }).filter(q => q.w > 0); this.cap = Math.max(20, Math.min(this.a.length, Math.round(this.sum / 70) * 10)); this.den = this.cap / Math.max(200, this.sum); } // only the stretch within reach counts
    const near = this.near; this.on = new Map(); for (const a of this.a) if (a.l) this.on.set(a.l, (this.on.get(a.l) || 0) + 1); for (const k of all) k.near.count = k.lo.count = 0; this.sh.count = 0; if (!this.pool.length) return;
    const eye = cam ? cam.position : c; if (cam) cam.getWorldDirection(P); const fx = P.x, fz = P.z, WK = this.S.walk, bad = (x, z) => WK.road(x, z) || this.S.probe(x, z, this.S.h(x, z) + .3, .3, .2).b || this.S.wet(x, z);
    this.apart(dt, c, bad);
    this.a.forEach((a, i) => {
      const lead = a.gi ? this.a[a.L] : null;
      let tx, tz; if (i >= this.cap && !lead && (!a.l || Math.hypot(a.x - c.x, a.z - c.z) > 45)) { a.l = null; return; } // few streets, few people
      if (lead) { if (!lead.l) { a.l = null; return; } if (a.id !== lead.id) { a.id = lead.id; a.new = 1; a.file = 0; a.none = !this.dress(a, lead.x, lead.z); } if (a.none) { a.l = null; return; } a.l = lead.l;
        if (lead.v) { const o = a.file ? a.side * .2 : a.side, b = a.file ? a.back * .3 + a.gi * .8 : a.back; tx = lead.x - lead.dz * o - lead.dx * b; tz = lead.z + lead.dx * o - lead.dz * b; a.v = lead.v; a.go = lead.yaw; }
        else { const r = a.gn < 3 ? .525 : .42 + a.gn * .085, t = a.gi / a.gn * 6.28319, X = lead.fx, Z = lead.fz, cx = lead.x + X * r, cz = lead.z + Z * r, ux = -X * Math.cos(t) + Z * Math.sin(t), uz = -Z * Math.cos(t) - X * Math.sin(t); tx = cx + ux * r; tz = cz + uz * r; a.v = 0; a.go = Math.atan2(-ux, -uz); } } // a ring, all facing in
      else {
        if (!a.l || a.fail > 5 || Math.hypot(a.x - c.x, a.z - c.z) > F * 1.12) { const first = a.l === null; if (a.l) this.on.set(a.l, (this.on.get(a.l) || 1) - 1); if (!this.spawn(a, c, first)) { a.l = null; return; } }
        if (a.stops && (a.stop -= dt) < 0) { if (a.v) { const q = a.l.rank === 2 && !(a.d < 4 || a.d > a.l.len - 4); if (q) { a.v = 0; a.stop = 12 + R() * 16; a.fx = -a.dz; a.fz = a.dx; a.go = Math.atan2(a.fx, a.fz); } else a.stop = 3; } else { a.v = a.pace; a.stop = 35 + R() * 50; } } // a while talking, and on again
        if (a.v) { const w = !a.l.rank && (a.s > 0 ? a.d : a.l.len - a.d) < .3 && !a.go1; if (w) { a.held += dt; if (WK.may(a.l, U.uT.value, this.cars, a.held)) a.go1 = 1; } else if (a.l.rank) a.go1 = 0; /* at the kerb: wait for the light, or for the cars */ if (!(w && !a.go1) && !(a.lag > 1.7)) a.d += a.v * a.s * dt * (a.slow ? .35 : 1); if (a.d < 0 || a.d > a.l.len) this.turn(a); }
        const [x, z, dx, dz] = this.S.at(a.l, a.d), o = a.o; tx = x - dz * o; tz = z + dx * o; a.dx = dx * a.s; a.dz = dz * a.s; if (a.v) a.go = a.yawGo = Math.atan2(a.dx, a.dz);
      }
      if (a.v && a.sv && !a.new) { tx += Math.cos(a.go) * a.sv; tz -= Math.sin(a.go) * a.sv; }
      if (c.mode === 'walk' && !a.new && Math.abs(c.x - a.x) < 5 && Math.abs(c.z - a.z) < 5) { // someone coming: open up in time, each to the side they are already on
        const w = a.v ? a.go : 0, sx = Math.sin(w), cz = Math.cos(w), rx = c.x - a.x, rz = c.z - a.z, f = rx * sx + rz * cz; if (a.v && f > -.4 && f < 4.6) { const l = rx * cz - rz * sx, m = .95 - Math.abs(l); if (m > 0) { if (!a.dg) a.dg = l > 0 ? -1 : 1; const X = tx + cz * a.dg * (m + .15), Z = tz - sx * a.dg * (m + .15); if (!bad(X, Z)) { tx = X; tz = Z; } else a.dg = -a.dg; } } else a.dg = 0; } else a.dg = 0;
      const still = !a.v && a.set && !a.new && Math.hypot(tx - a.x, tz - a.z) < .6; if (a.v) a.set = 0; // once in place, they stay put
      if (a.new) { a.x = tx; a.z = tz; a.lag = a.jam = 0; if (lead && WK.road(tx, tz)) { a.x = lead.x; a.z = lead.z; } } else if (!still) { const ex = tx - a.x, ez = tz - a.z, e = Math.hypot(ex, ez), m = Math.min(e, (a.v ? a.v * (e > 1.7 && !lead ? 1.1 : 1.55) : .9) * dt); if (e > 1e-4) { const p = WK.step(a.x, a.z, a.x + ex / e * m, a.z + ez / e * m); a.x = p[0]; a.z = p[1]; } a.lag = e; if (a.v && !lead) { a.jam = e > 1.7 && a.rs < .25 ? (a.jam || 0) + dt : 0; if (a.jam > 5) { a.jam = 0; a.s *= -1; a.d = Math.max(0, Math.min(a.l.len, a.d)); if (R() < .3) a.fail = 9; } } if (e > (a.v ? .5 : .16)) a.go = Math.atan2(ex, ez); else if (!a.v) a.set = 1; if (e > 14) a.new = 1; } // corners are rounded, never jumped
      if (a.new) a.yaw = a.go; else { let e = ((a.go - a.yaw + 9.42478) % 6.28319 + 6.28319) % 6.28319 - 3.14159; a.yaw += e * Math.min(1, dt * 4); }
      if (a.new || (this.tick + i) % 20 === 0) { a.bad = bad(a.x, a.z); if (a.bad) { a.fail = (a.fail || 0) + 1; if (!lead) { a.o *= .5; } else a.file = 1; } else a.fail = 0; a.new = 0; }
      { const q = a.new || dt <= 0 ? a.v : Math.min(3, Math.hypot(a.x - (a.px ?? a.x), a.z - (a.pz ?? a.z)) / dt); a.rs = (a.rs ?? q) + (q - (a.rs ?? q)) * Math.min(1, dt * 7); a.px = a.x; a.pz = a.z; a.step = a.v && a.rs > .1 || a.rs > (a.step ? .12 : .22); } // the feet move when the body does, and only then
      const k = all[a.k], step = 1.42 * k.amp * a.h * k.size; a.ph = (a.ph + dt * (a.step ? Math.max(.5, a.rs) / step : .16)) % 1; if (a.bad) return;
      const X = a.x - eye.x, Z = a.z - eye.z, dd = Math.hypot(X, Z); if (cam && X * fx + Z * fz < -9) return; const g0 = this.S.h(a.x, a.z), y = a.y = this.S.probe(a.x, a.z, g0 + .3, .3).f, q = Math.hypot(dd, y + 1 - eye.y) < this.nearD ? k.near : k.lo, m = q.count++;
      Q.setFromAxisAngle(UP, a.yaw); q.setMatrixAt(m, M.compose(P.set(a.x, y, a.z), Q, S1.set(a.h * a.wd, a.h, a.h * a.wd))); if (dd < 50) { M.elements[13] += .025; this.sh.setMatrixAt(this.sh.count++, M); } q.ia.setXYZW(m, (a.k * CLIPS + (a.step ? 0 : a.v ? 1 : 2)) * FR, Math.min(a.ph * FR, FR - .001), a.seed, a.w1);
    }); this.tables(dt, c, cam, eye, fx, fz); this.sh.instanceMatrix.needsUpdate = true; for (const k of all) for (const q of [k.near, k.lo]) { q.visible = q.count > 0; q.instanceMatrix.needsUpdate = q.ia.needsUpdate = true; }
  }
}
