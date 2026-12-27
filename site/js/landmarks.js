// Monuments modelled by hand over their real footprints
import { cathedral } from './cathedral.js';
import { muelle, marina } from './muelle.js';
import { heroes } from './heroes.js';
import { theatre } from './teatro.js';
import { T, U, lam, patch } from './core.js';
import { Kit, kitMat } from './kit.js';
import { grill } from './espeto.js';
import { ST, tower } from './city.js';
const STONE = '#cdb796', STONE2 = '#dccbad', DARK = '#2a2520', WHITE = '#e9e4d8', TILE = '#a4583a';

export async function landmarks(scene, S, Q, anim, D, calm = async () => 0) {
  const stone = kitMat(.62), plain = kitMat(.12); const K = new Kit(), P = new Kit();
  cathedral(K, S); await calm(); bullring(P, K, S); await calm(); lighthouse(P, S, scene, anim); await calm(); pompidou(scene, S, P); await calm(); pergola(P, S); await calm(); theatre(scene, S); await calm(); market(P, K, S); await calm(); squares(P, K, S, scene, anim); await calm(); await calm(); beach(P, S, anim); await calm(); port(P, S); await calm(); muelle(scene, S, P, Q.dress, D); await calm(); marina(scene, S, P, K);
  // Alcazaba and Gibralfaro main towers
  tower(S, Q, 81, -284, 12, .45, 15, 705); tower(S, Q, 58, -262, 8, .45, 11, 703); tower(S, Q, 20, -222, 7, .6, 10, 704); tower(S, Q, 330, -505, 9, .2, 13, 706); tower(S, Q, 425, -520, 8, .2, 12, 707);
  scene.add(K.mesh(stone), P.mesh(plain)); await calm(); larios(scene, S); await calm(); await heroes(scene, S, Q, D, calm);
}

function bullring(P, K, S) {
  const x = 465, z = -150, g = S.h(x, z - 40), n = 16; P.push(x, g, z, .1); const ring = (r0, r1, y0, y1, c, em = -1) => { const s = new T.Shape(); for (let i = 0; i <= n; i++) { const a = i / n * 6.28319; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r1, Math.sin(a) * r1); } const h = new T.Path(); for (let i = 0; i <= 32; i++) { const a = i / 32 * 6.28319; h[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r0, Math.sin(a) * r0); } s.holes.push(h); const e = new T.ExtrudeGeometry(s, { depth: y1 - y0, bevelEnabled: false }); e.rotateX(-Math.PI / 2); P.geo(e, c, em, 0, y0, 0); };
  P.cyl(0, .05, 0, 25.5, 25.5, .5, '#d9a85c', 40, -1); ring(25.5, 25.9, .5, 1.9, '#9c2b20'); ring(27.4, 27.8, .5, 2.2, '#e8dcc0'); for (const r of [9, 17]) ring(r, r + .22, .55, .6, '#f3ead8');
  for (let i = 0; i < 13; i++) ring(27.8 + i * 1.05, 29 + i * 1.05, .5, 2.6 + i * .52, i % 2 ? '#c9b79a' : '#bba888'); ring(41.5, 47.6, .2, 9, '#c58a58'); ring(47, 48, 9, 9.8, '#ead9bc'); ring(42, 47.5, 13.2, 13.7, '#a4583a'); ring(46.6, 47.4, 9, 13.2, '#c58a58');
  for (let i = 0; i < 32; i++) { const a = (i + .5) / 32 * 6.28319; P.cyl(Math.cos(a) * 42.3, 9, Math.sin(a) * 42.3, .2, .2, 4.2, '#e8dcc0', 8); }
  const R = 47.6 * Math.cos(Math.PI / n); for (let i = 0; i < n; i++) { const a = (i + .5) / n * 6.28319; P.push(Math.cos(a) * R, 0, -Math.sin(a) * R, a + Math.PI / 2); for (const k of [-6, 0, 6]) { P.arch(k, k || i % 4 ? .8 : 0, .05, 3.2, 4.4, '#ead9bc', 0, .12); P.arch(k, k || i % 4 ? .9 : 0, .12, 2.5, 3.9, i % 4 || k ? '#3a3029' : '#7a2a1e', 0, .12, .5); P.arch(k, 5.6, .05, 2.2, 2.7, '#ead9bc', 0, .12); P.arch(k, 5.7, .12, 1.6, 2.3, '#3a3029', 0, .12, .6); P.arch(k, 10.2, -.35, 1.9, 2.5, '#3a3029', 0, .12, .5); } P.box(9.2, 0, .1, 1.2, 9.6, .8, '#ead9bc'); P.pop(); }
  P.pop(); S.circle(x, z, 48, -50, g + 9.8, 41.5); for (let i = 0; i < 13; i++) S.circle(x, z, 29 + i * 1.05, -50, g + 2.6 + i * .52, 27.6 + i * 1.05); S.circle(x, z, 25.5, -50, g + .55);
}

function lighthouse(P, S, scene, anim) {
  const x = 130.2, z = 536, g = S.h(x, z), r = -.285; P.push(x, g, z, r); P.box(0, 0, 0, 14.4, 4.6, 14, WHITE); P.box(0, 4.6, 0, 15, .4, 14.6, '#c9b797'); P.box(0, 5, 0, 10.5, 3.8, 10.5, WHITE); P.box(0, 8.8, 0, 11, .4, 11, '#c9b797');
  for (let f = 0; f < 4; f++) { P.push(0, 0, 0, f * Math.PI / 2); for (const a of [-4.6, 0, 4.6]) { P.box(a, f || a ? 1.2 : 0, 7.02, f || a ? 1.1 : 1.6, f || a ? 2 : 3, .1, f || a ? '#30383e' : '#5a3d28', 0, .6); } for (const a of [-3, 0, 3]) P.box(a, 6, 5.28, .9, 1.7, .1, '#30383e', 0, .6); P.pop(); }
  P.cyl(0, 9.2, 0, 3.1, 2.25, 19.5, '#f1ece1', 24); for (const y of [15, 22]) P.cyl(0, y, 0, y < 20 ? 2.9 : 2.62, y < 20 ? 2.88 : 2.6, .35, '#c9b797', 24); for (const y of [12.5, 18, 24.5]) P.box(0, y, 2.62 - (y - 12.5) * .035, .7, 1.4, .5, '#30383e', 0, .8);
  P.cyl(0, 28.7, 0, 2.3, 3.2, .9, '#d8cbb0', 24); P.cyl(0, 29.6, 0, 3.25, 3.25, .15, '#c9b797', 24); for (let i = 0; i < 20; i++) { const a = i / 20 * 6.283; P.cyl(Math.cos(a) * 3.1, 29.7, Math.sin(a) * 3.1, .035, .035, 1.05, '#39424a', 5); } P.geo(new T.TorusGeometry(3.1, .05, 6, 28), '#39424a', -1, 0, 30.75, 0, 0, Math.PI / 2);
  P.cyl(0, 29.7, 0, 1.6, 1.6, 1, WHITE, 16); P.cyl(0, 30.7, 0, 1.4, 1.4, 2.6, '#f7ecc4', 12, 3.4); for (let i = 0; i < 8; i++) { const a = i / 8 * 6.283; P.cyl(Math.cos(a) * 1.5, 30.7, Math.sin(a) * 1.5, .06, .06, 2.6, '#39424a', 5); } P.cyl(0, 33.3, 0, 1.75, 1.75, .25, '#39424a', 16); P.dome(0, 33.5, 0, 1.6, '#4c565d', .85); P.cyl(0, 34.8, 0, .06, .03, 2.6, '#39424a', 5); P.pop();
  S.solid([[[134.9, 545.1], [138.8, 531.5], [125.4, 527.6], [121.4, 541.1]]], -50, g + 5); S.circle(x, z, 3.3, -50, g + 29.8);
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, uniforms: { uNight: U.uNight }, vertexShader: 'varying vec3 q;varying vec3 n;varying vec3 v;void main(){q=position;n=normalMatrix*normal;vec4 m=modelViewMatrix*vec4(position,1.);v=m.xyz;gl_Position=projectionMatrix*m;}', fragmentShader: 'uniform float uNight;varying vec3 q;varying vec3 n;varying vec3 v;void main(){float f=pow(abs(dot(normalize(n),normalize(v))),1.6);gl_FragColor=vec4(vec3(1.,.9,.65)*f*exp(-q.z/210.)*.34*uNight*smoothstep(0.,6.,q.z),1.);}' });
  const b = new T.Group(); for (const s of [0, Math.PI]) { const c = new T.CylinderGeometry(13, .6, 420, 20, 1, true); c.rotateX(Math.PI / 2); c.translate(0, 0, 210); c.rotateY(s); if (s) { const p = c.attributes.position; } const h = new T.Mesh(s ? c.rotateY(-s) : c, m); h.rotation.y = s; b.add(h); } b.position.set(x, g + 32, z); scene.add(b); anim.push(t => { b.rotation.y = t * .55; b.visible = U.uNight.value > .05; });
}

function pompidou(scene, S, P) {
  const x = 298.4, z = 16.2, g = S.h(x, z), w = 13, r = -.115; const m = lam({ side: T.DoubleSide }, { vp: 'attribute float aF;varying vec2 q;varying float vF;varying vec3 vW;varying vec3 vN0;', v: 'q=uv;vF=aF;vW=(modelMatrix*vec4(transformed,1.)).xyz;vN0=normal;', fp: 'varying vec2 q;varying float vF;varying vec3 vW;varying vec3 vN0;', f: `{vec2 c=floor(q*5.),f=abs(fract(q*5.)-.5);float a=fwidth(q.x)*5.;float k=mod(c.x+c.y*2.+vF*3.,5.);vec3 l=k<1.?vec3(.02,.22,.72):k<2.?vec3(.95,.70,.02):k<3.?vec3(.02,.46,.22):k<4.?vec3(.82,.05,.06):vec3(.88,.90,.90);
    float st=step(.5,fract((q.x*5.)*3.))*step(3.9,k);l=mix(l,l*.72,st);float fr=smoothstep(.455-a,.455+a,max(f.x,f.y));vec3 V=normalize(vW-cameraPosition);diffuseColor.rgb=mix(l*.75,vec3(.86),fr);totalEmissiveRadiance+=mix(l*(uNight*1.15+.16),vec3(0.),fr)+skyBase(reflect(V,normalize(vN0)))*(1.-fr)*(.05+.6*pow(1.-abs(dot(V,normalize(vN0))),4.));}` });
  const b = new T.BoxGeometry(w, w, w); b.setAttribute('aF', new T.Float32BufferAttribute([...Array(24)].map((_, i) => i >> 2), 1)); const o = new T.Mesh(b, m); o.position.set(x, g + w / 2 + .2, z); o.rotation.y = r; o.castShadow = true; scene.add(o); P.box(x, g, z, 15.4, .16, 15.4, '#b9b6ac', r, -1); S.solid([[[291.2, 21.8], [304.1, 23.3], [305.5, 10.7], [292.6, 9.2]]], -50, g + w + .2);
}

function pergola(P, S) { // Palmeral de las Sorpresas: a white ribbon that swells, narrows and rises like the sea beside it
  const A = [-196, 181], D = [.948, -.321], N = [.321, .948], C = '#f5f3ec', r = Math.atan2(-D[1], D[0]), T0 = 6.2832, LEN = 337, st = .72, n = Math.floor(LEN / st), fr = i => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };
  const mid = s => Math.sin(s / 47 * T0 + .6) * 2.1, half = (s, k) => 5.1 + 1.55 * Math.sin(s / 43 * T0 + (k > 0 ? 0 : 2.3)) + .5 * Math.sin(s / 19 * T0 + k), top = s => 5.25 + .95 * Math.sin(s / 41 * T0 + 1) + .4 * Math.sin(s / 23 * T0), hy = (s, v) => top(s) + .55 * Math.sin(v * .42 + s / 31 * T0) + .012 * v * v;
  const at = (s, v) => { const m = mid(s) + v, x = A[0] + D[0] * s + N[0] * m, z = A[1] + D[1] * s + N[1] * m; return [x, z]; };
  for (let i = 0; i < n; i++) { const s = i * st, e = (i % 3 - 1) * .28 + (fr(i) - .5) * .3, a = -half(s, -1) - e, b = half(s, 1) + e, M = 14, sh = new T.Shape(), g = S.h(...at(s, 0)), hi = v => hy(s, v), dp = v => .30 + .17 * Math.sin(v * .95 + s * .21) * Math.cos(v * .3) + .1 * Math.sin(s / 11 * T0); // each blade is cut with a wavy lower edge
    sh.moveTo(a, hi(a)); for (let j = 1; j <= M; j++) { const v = a + (b - a) * j / M; sh.lineTo(v, hi(v)); } for (let j = M; j >= 0; j--) { const v = a + (b - a) * j / M, q = Math.min(1, Math.min(v - a, b - v) / .9); sh.lineTo(v, hi(v) - .1 - Math.max(.05, dp(v)) * q); } sh.closePath(); const q = new T.ExtrudeGeometry(sh, { depth: .13, bevelEnabled: false }); q.translate(0, 0, -.065); const [x, z] = at(s, 0); P.geo(q, i % 2 ? C : '#ece9e0', .26, x, g, z, r - Math.PI / 2); }
  const rib = (f, w, h, d, c) => { for (let i = 0; i < 168; i++) { const q = j => { const s = Math.min(LEN - 1, j * 2), v = f(s), [x, z] = at(s, v); return [x, S.h(...at(s, 0)) + hy(s, v) + d, z]; }, a = q(i), b = q(i + 1), l = Math.hypot(b[0] - a[0], b[2] - a[2]); if (l < .1) continue; const g = new T.BoxGeometry(l + .04, h, w); P.geo(g, c, .26, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(-(b[2] - a[2]), b[0] - a[0]), 0, Math.atan2(b[1] - a[1], l)); } };
  rib(() => 0, .34, .3, -.42, '#e4e1d7'); rib(s => -half(s, -1) * .56, .1, .16, -.24, C); rib(s => half(s, 1) * .56, .1, .16, -.24, C);
  for (let c = 0, s = 6; s < LEN - 4; s += 14.5 + fr(c) * 3, c++) { const m = 5 + Math.floor(fr(c + 7) * 4), o = (fr(c + 3) - .5) * 3; for (let j = 0; j < m; j++) { const a = j / m * T0 + fr(c * 9 + j) * .7, R = 1.1 + fr(c * 5 + j) * 1.3, ds = Math.cos(a) * R * 1.3, v = o + Math.sin(a) * R, [x, z] = at(s + ds, v + mid(s) - mid(s + ds)), y = S.h(x, z), vv = v + mid(s) - mid(s + ds); P.cyl(x, y, z, .085, .085, S.h(...at(s + ds, 0)) - y + hy(s + ds, vv) - .3, C, 9, .2); P.cyl(x, y, z, .15, .15, .04, '#c9c6bd', 9); S.circle(x, z, .13, -50, y + 4.5); } }
}

function market(P, K, S) { // Atarazanas
  const c = [-719, 65.6], r = Math.atan2(-43.6, 28.4), g = S.h(c[0], c[1]), y = 9.2, u = [28.4 / 52, 43.6 / 52], n = [50.6 / 60.3, -32.9 / 60.3]; P.push(c[0], g, c[1], r);
  for (const [k, w, h] of [[-17, 15, 3.4], [0, 19, 5.6], [17, 15, 3.4]]) { P.gable(0, y + (k ? 0 : 1.4), k, w, h, 53, '#6d7f86', Math.PI / 2); if (!k) P.box(0, y, k, 53, 1.5, w, '#39444a'); }
  P.pop(); for (const s of [-1, 1]) { const x = c[0] + u[0] * 26.7 * s, z = c[1] + u[1] * 26.7 * s, a = Math.atan2(u[0] * s, u[1] * s); P.push(x, g, z, a); P.arch(0, .1, 0, 12.5, 12.6, '#3d484d', 0, .3); const pc = ['#2b6cb0', '#d9a520', '#b23a2e', '#3f8f5a', '#e8e0cc']; for (let i = 0; i < 9; i++) for (let j = 0; j < 5; j++) { const X = -4.8 + i * 1.2, Y = 5.2 + j * 1.35; if (Math.hypot(X, Math.max(0, Y - 6.2)) < 5.6) P.box(X, Y, .3, 1.02, 1.18, .08, pc[(i * 2 + j * 3) % 5], 0, 1.3); } P.box(0, .1, .3, 9, 4.6, .1, '#2b2a28', 0, .5); P.pop(); }
  // Nasrid marble gate on the south side
  const sx = c[0] - n[0] * 30.4, sz = c[1] - n[1] * 30.4, a = Math.atan2(-n[0], -n[1]); K.push(sx, g, sz, a); K.box(0, 0, -.6, 13, 11.5, 1.6, '#ddd3c0'); K.arch(0, 0, .22, 7.4, 8.8, '#efe8da', 0, .2, 0, 1); K.arch(0, 0, .4, 5.4, 7.2, '#2f2a26', 0, .12, 0, 1); for (const q of [-4.9, 4.9]) K.geo(new T.CircleGeometry(.7, 16), '#a88f6a', 0, q, 8.7, .23); for (let i = 0; i < 9; i++) K.box(-5.8 + i * 1.45, 11.5, -.6, .8, 1, 1.4, '#ddd3c0'); K.pop();
}

function fountain(P, x, z, S, r, h, tiers, scene, anim, col = '#d5cbb8') {
  const g = S.h(x, z); P.push(x, g, z); P.cyl(0, -.5, 0, r, r, 1.15, col, 28); P.cyl(0, .55, 0, r * .92, r * .92, .15, '#2f7f8c', 28, .35); P.cyl(0, .5, 0, .45, .3, h, col, 10); for (let i = 1; i <= tiers; i++) { const y = .5 + h * i / tiers, q = r * .55 * (1 - i / (tiers + 1.4)); P.cyl(0, y - .3, 0, q * .3, q, .4, col, 20); } P.ball(0, h + .9, 0, .38, col); P.pop(); S.circle(x, z, r, -50, g + .65); S.circle(x, z, .6, -50, g + h);
  const n = 260, p = new Float32Array(n * 3), s = new Float32Array(n); for (let i = 0; i < n; i++) { const a = i * 2.4; p.set([Math.cos(a), 1.1 + (i % 7) * .12, Math.sin(a)], i * 3); s[i] = (i * .618) % 1; } const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(p, 3)); G.setAttribute('s', new T.BufferAttribute(s, 1)); G.boundingSphere = new T.Sphere(new T.Vector3(0, h, 0), r + h);
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uT: U.uT, uNight: U.uNight, R: { value: r }, H: { value: h } }, vertexShader: 'attribute float s;uniform float uT,R,H;varying float a;void main(){float t=fract(s+uT*.62);vec3 q=vec3(position.x*t*R*.72,.7+H+(position.y*2.6)*t-(H+position.y*2.6)*t*t,position.z*t*R*.72);a=1.-t*.5;vec4 m=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;gl_PointSize=min(9.,46./-m.z);}', fragmentShader: 'varying float a;uniform float uNight;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;gl_FragColor=vec4(mix(vec3(.93,.97,1.),vec3(1.,.8,.55),uNight),a*(1.-d*2.)*.75);}' });
  const o = new T.Points(G, m); o.position.set(x, g, z); scene.add(o);
}
function squares(P, K, S, scene, anim) {
  // the Genoa, Three Graces and Marina fountains, the obelisk and the Cenachero live in statues.js
  fountain(P, -168.8, -40.5, S, 3, 3, 2, scene, anim);
}

function beach(P, S, anim) {
  // MALAGUETA, in letters taller than a person
  const F = { M: [[0, 0, 0, 3], [0, 3, 1, 1.4], [1, 1.4, 2, 3], [2, 3, 2, 0]], A: [[0, 0, 1, 3], [1, 3, 2, 0], [.4, 1.1, 1.6, 1.1]], L: [[0, 3, 0, 0], [0, 0, 1.6, 0]], G: [[2, 2.6, 1.2, 3], [1.2, 3, .3, 2.5], [.3, 2.5, 0, 1.5], [0, 1.5, .3, .4], [.3, .4, 1.2, 0], [1.2, 0, 2, .4], [2, .4, 2, 1.4], [2, 1.4, 1.2, 1.4]], U: [[0, 3, 0, .8], [0, .8, .6, 0], [.6, 0, 1.4, 0], [1.4, 0, 2, .8], [2, .8, 2, 3]], E: [[0, 0, 0, 3], [0, 3, 1.7, 3], [0, 1.5, 1.4, 1.5], [0, 0, 1.7, 0]], T: [[0, 3, 2, 3], [1, 3, 1, 0]] };
  const x0 = 565, z0 = 172, g = S.h(x0, z0); P.push(x0, g + .1, z0, 2.42); let cx = -12.2; for (const ch of 'MALAGUETA') { for (const [a, b, c, d] of F[ch]) P.bar([cx + a, b + .3, 0], [cx + c, d + .3, 0], .33, '#c9a878', .35, 8); cx += 2.75; } P.pop(); for (let i = 0; i < 9; i++) { const t = (i - 4) * 2.75, a = 2.42; S.circle(x0 + Math.cos(a) * t, z0 - Math.sin(a) * t, .9, -50, g + 3.4); }
  // boats turned into sardine grills
  for (const [x, z, r] of [[487, 262, .6], [446, 306, .9], [820, 25, .3]]) { const g = S.h(x, z); P.push(x, g, z, r); grill(P, Math.round(x)); P.pop(); S.circle(x, z, 1.6, -50, g + 1.2); }
}
function port(P, S) { // container cranes of Muelle 9
  for (const [x, z] of [[-230, 1250], [-236, 1215], [-300, 1190]]) { const g = Math.max(1.7, S.h(x, z)), c = '#2f66a0'; P.push(x, g, z, 0); for (const a of [-9, 9]) for (const b of [-7, 7]) P.box(a, 0, b, 1.4, 38, 1.4, c, 0, -1); for (const b of [-7, 7]) { P.box(0, 12, b, 19, 1.3, 1.2, c, 0, -1); P.box(0, 37, b * .5, 96, 2, 1.1, c, 0, -1); } P.box(0, 36, 0, 18, 1.4, 15, c, 0, -1); P.box(-6, 39, 0, 9, 5, 8, '#e8e4da', 0, -1); for (const s of [-1, 1]) { P.bar([-9, 38, s * 4], [0, 62, 0], .5, c, -1); P.bar([9, 38, s * 4], [0, 62, 0], .5, c, -1); P.bar([0, 62, 0], [44, 39, s * 3], .22, c, -1); P.bar([0, 62, 0], [-40, 39, s * 3], .22, c, -1); } P.ball(0, 62.5, 0, .7, '#ff3020', 4); P.pop(); }
  const cols = ['#a8402c', '#2f6a92', '#d8d2c4', '#3d7a55', '#c98a2c', '#7a7f86']; let q = 5; for (let i = 0; i < 26; i++) for (let j = 0; j < 7; j++) { const h = (q = q * 16807 % 2147483647) % 4; for (let k = 0; k < h; k++) P.box(-430 - j * 7 - (j >> 1) * 5, 1.7 + k * 2.6, 1100 + i * 7, 6, 2.55, 6.1, cols[(q >> 3) % 6], 0, -1), q = q * 16807 % 2147483647; }
}

function larios(scene, S) { // Christmas vault of lights over Calle Larios, only lit after dark
  const a = [-488, 62], b = [-510, -205], L = Math.hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / L, dz = (b[1] - a[1]) / L, p = [], c = [], s = []; const col = [new T.Color('#ffd98a'), new T.Color('#fff2cf'), new T.Color('#ffb84a')];
  for (let i = 0; i * 7.5 < L; i++) { const x = a[0] + dx * i * 7.5, z = a[1] + dz * i * 7.5, g = S.h(x, z); for (let j = 0; j <= 46; j++) { const t = j / 46 * Math.PI, w = 7.4, R = [1, .84, .68]; for (let k = 0; k < 3; k++) { if (k && j % 2) continue; p.push(x - dz * Math.cos(t) * w * R[k], g + 7.2 + Math.sin(t) * 6.4 * R[k], z + dx * Math.cos(t) * w * R[k]); const q = col[k]; c.push(q.r, q.g, q.b); s.push(k === 0 ? 1.2 : .8); } } for (let j = 0; j < 40; j++) { const t = j / 40 * 6.283, r = 1.5 * (.55 + .45 * Math.abs(Math.cos(t * 2.5))); p.push(x - dz * Math.cos(t) * r, g + 9.6 + Math.sin(t) * r, z + dx * Math.cos(t) * r); c.push(1, .97, .86); s.push(1); } }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.Float32BufferAttribute(p, 3)); G.setAttribute('color', new T.Float32BufferAttribute(c, 3)); G.setAttribute('s', new T.Float32BufferAttribute(s, 1));
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uNight: U.uNight, uT: U.uT }, vertexShader: 'attribute vec3 color;attribute float s;varying vec3 c;uniform float uT,uNight;void main(){vec4 m=modelViewMatrix*vec4(position,1.);float tw=.75+.25*sin(uT*3.+position.y*4.+position.x*2.);c=color*tw*uNight;gl_Position=uNight>.02?projectionMatrix*m:vec4(2.,2.,2.,1.);gl_PointSize=clamp(s*150./-m.z,1.4,26.);}', fragmentShader: 'varying vec3 c;void main(){float d=length(gl_PointCoord-.5)*2.;float a=exp(-d*d*5.)+.8*smoothstep(.35,.1,d);gl_FragColor=vec4(c*a*1.5,1.);}' });
  scene.add(new T.Points(G, m));
}
