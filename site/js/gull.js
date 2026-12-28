// The yellow-legged gull: a rounded body, two-jointed wings of separate feathers that lag, bend and spread as they beat
import { T, U, lam, patch } from './core.js';
import { Kit } from './kit.js';
const C = { w: '#f7f5ef', g: '#9ea7b0', g2: '#b4bbc2', k: '#1d2024', t: '#fbfaf6' };
const PRIM = 10, SEC = 9, SH = .30, EL = .36, HA = .30; // feathers, then the three lengths of the arm
// material: each vertex knows which wing, which joint and which feather it belongs to
const VP = 'attribute vec4 aW;attribute vec3 aP;uniform vec4 uF;mat2 r2(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}', FLAP = `if(aW.x!=0.){
    float a=uF.y,ph=uF.x,sd=aW.x,j=aW.y,u=aW.z,l=aW.w; // side, joint 0..2, place along the wing 0..1, distance from the root of the feather 0..1
    vec3 q=vec3(transformed.x*sd,transformed.y,transformed.z);
    float up=sin(ph),vel=cos(ph),fold=a*max(0.,vel)*.5; // on the way up the wing closes a little
    float A=up*.60*a+.15,B=sin(ph-.75)*.42*a-.10-.05*(1.-a),D=sin(ph-1.35)*.46*a-.07;
    // the feather bends against the air and trembles in it: a wave runs from the shoulder to the tip
    float fl=l*l,lag=-cos(ph-1.1-u*1.3)*a*(.10+.17*u)*fl,wave=sin(ph*1.0-u*5.2-l*1.7)*.062*a*l*(.4+u)+sin(uF.z*17.+u*23.+l*3.)*.011*fl*(.5+uF.w);
    q.y+=lag*.62+wave+(j>1.5?.10*fl*(.35+.65*u)*(1.-.5*a*vel):.0);
    q.xz=r2(j>1.5?(.20-.32*fold)*(u-.6)*(1.-a*.25)*-1.:0.)*(q.xz-aP.xz)+aP.xz; // the hand spreads its fingers
    vec3 n=vec3(0.,1.,0.);
#ifdef VN
n=objectNormal;
#endif
n.x*=sd;
    vec2 e=vec2(${(SH + EL).toFixed(3)},0.),s1=vec2(${SH.toFixed(3)},0.);
    if(j>1.5){q.xy=r2(D)*(q.xy-e)+e;n.xy=r2(D)*n.xy;q.xz=r2(-fold*.55)*(q.xz-vec2(e.x,.1))+vec2(e.x,.1);}
    if(j>.5){q.xy=r2(B)*(q.xy-s1)+s1;n.xy=r2(B)*n.xy;q.xz=r2(fold*.32)*(q.xz-vec2(s1.x,.06))+vec2(s1.x,.06);}
    q.xy=r2(A)*q.xy;n.xy=r2(A)*n.xy;q.x+=.075;q.y+=.075;q.x*=sd;n.x*=sd;transformed=q;
#ifdef VN
vNormal=normalize(normalMatrix*n);
#endif

  }else if(aW.y>2.5){ // tail: closes on the power stroke, opens when gliding, and its tip trails the body
    float l=aW.w,b=aW.z,a=uF.y;vec3 q=transformed;q.xz=r2(-b*(.10-.16*a*max(0.,-cos(uF.x))))*(q.xz-aP.xz)+aP.xz;
    q.y+=l*l*(.05*sin(uF.x-1.9)*a+.006*sin(uF.z*13.+b*5.)*uF.w);transformed=q;
  }`;
const gullMat = uF => lam({ vertexColors: true, side: T.DoubleSide }, { key: 'gull', u: { uF }, vp: '#define VN\nattribute float aE;varying float vE;varying vec3 vW;' + VP, v: FLAP + 'vE=aE;vW=(modelMatrix*vec4(transformed,1.)).xyz;',
  fp: 'varying float vE;varying vec3 vW;', f: 'if(!gl_FrontFacing){float y=dot(diffuseColor.rgb,vec3(.33));diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.93,.93,.90)*(.55+.62*y),smoothstep(.05,.3,y));totalEmissiveRadiance+=diffuseColor.rgb*(uSunC*.10+vec3(.10,.13,.17))*(1.-uNight);}totalEmissiveRadiance+=diffuseColor.rgb*(vec3(1.,.7,.42)*texture2D(uLight,lightUV(vW.xz)).g*uNight*.55+max(vE,0.)*uNight+uNight*.08);' });
let geo, geoS;
function wings() {
  const p = [], n = [], c = [], w = [], v = [], ix = [], col = new T.Color();
  // a feather: a curved vane with a shaft, from root (x, z) towards a direction, tapering to a round tip
  const feather = (x, y, z, ang, L, W, colr, tip, j, u, o = {}) => {
    const N = o.n || 7, dx = Math.cos(ang), dz = Math.sin(ang); for (const s of [-1, 1]) { const k = p.length / 3;
      for (let i = 0; i <= N; i++) { const t = i / N, b = W * Math.min(1, .55 + t * 1.6) * (t > .72 ? Math.sqrt(Math.max(0, 1 - ((t - .72) / .28) ** 2)) * .98 + .02 : 1), bow = (o.bow ?? .1) * t * t * L;
        for (let q = 0; q < 3; q++) { const e = q / 2 * b, a = x + dx * L * t - dz * (s * e) * (q ? 1 : 0) + dz * bow, d = z + dz * L * t + dx * (s * e) - dx * bow * -1 * .6, h = y - .018 * (q / 2) ** 2 * (1 + t) + (q ? 0 : .006); p.push(a, h, d); n.push(0, 1, 0); const dark = t > tip ? 1 : 0, mirror = o.spot && t > .86 && t < .95; col.set(mirror ? C.t : dark ? C.k : t > .93 && tip > 1 ? C.t : colr); const f = q === 0 ? .86 : q === 2 ? .93 : 1; c.push(col.r * f, col.g * f, col.b * f); for (let m = 0; m < 1; m++) { w.push(0, j, u, t * (o.bend ?? 1)); v.push(x, y, z); } } }
      for (let i = 0; i < N; i++) for (let q = 0; q < 2; q++) { const a = k + i * 3 + q; s > 0 ? ix.push(a, a + 4, a + 3, a, a + 1, a + 4) : ix.push(a, a + 3, a + 4, a, a + 4, a + 1); } } };
  // leading edge of the arm, a tube that follows shoulder, elbow, wrist and hand
  const arm = [[-.03, .10, .050, 0], [.12, .15, .040, 0], [SH, .20, .032, 0], [SH, .20, .032, 1], [SH + EL * .5, .235, .027, 1], [SH + EL, .235, .024, 1], [SH + EL, .235, .024, 2], [SH + EL + HA * .5, .19, .022, 2], [SH + EL + HA, .11, .009, 2]], k0 = p.length / 3, R = 9;
  arm.forEach(([x, z, r, j], i) => { for (let q = 0; q < R; q++) { const a = q / (R - 1) * 6.283, X = x, Y = Math.sin(a) * r * .72 + (Math.sin(a) > 0 ? .008 : 0), Z = z - r * 1.1 + Math.cos(a) * r * 1.7; p.push(X, Y, Z); n.push(0, Math.sin(a), Math.cos(a)); col.set(Math.sin(a) < -.1 || Math.cos(a) > .8 ? C.w : C.g); c.push(col.r, col.g, col.b); w.push(0, j, 0, 0); v.push(0, 0, 0); } }); for (let i = 0; i < arm.length - 1; i++) for (let q = 0; q < R - 1; q++) { const a = k0 + i * R + q; ix.push(a, a + R, a + R + 1, a, a + R + 1, a + 1); }
  for (let i = 0; i < PRIM; i++) { const t = i / (PRIM - 1), x = SH + EL + .015 + HA * .86 * t, z = .225 - .115 * t * t, a = -1.50 + 1.33 * Math.pow(t, .92), L = .30 + .20 * Math.sin(Math.min(1, t * 1.12) * 1.57); feather(x, -.004 * i, z, a, L, .036 - .010 * t, t > .8 ? C.g2 : C.g, t > .28 ? 1.02 - .52 * Math.pow(t, 1.4) : 2, 2, .62 + .38 * t, { spot: t > .75, bow: .12, n: 8 }); }
  for (let i = 0; i < SEC; i++) { const t = i / (SEC - 1), x = SH + .02 + EL * t, z = .19 + .035 * t; feather(x, -.002 * i, z, -1.62 + .10 * t, .315 - .02 * t, .036, C.g, 2, 1, .3 + .3 * t, { bow: .05 }); }
  for (let i = 0; i < 7; i++) { const t = i / 6, x = .01 + (SH - .01) * t, z = .10 + .09 * t; feather(x, .002, z, -1.66 + .03 * t, .27 + .05 * t, .040, C.g, 2, 0, .3 * t, { bow: .02, bend: .7 }); }
  // coverts: two shorter rows that overlap the roots
  for (const [row, L, y, W] of [[0, .195, .012, .036], [1, .125, .022, .030], [2, .085, .031, .026]]) for (let i = 0; i < 24; i++) { const t = i / 23, x = t * (SH + EL + HA * .8), j = x < SH ? 0 : x < SH + EL ? 1 : 2, z = x < SH ? .10 + .1 * x / SH : x < SH + EL ? .20 + .035 * (x - SH) / EL : .235 - .11 * ((x - SH - EL) / HA) ** 2; feather(x, y, z - .005 + row * .012, -1.62 + (j === 2 ? (x - SH - EL) / HA * .95 : 0), L * (j === 2 ? .85 : 1), W, row ? C.g2 : (i % 2 ? '#a7afb7' : C.g), 2, j, t * .9, { n: 4, bow: .03, bend: .35 - row * .14 }); }
  const g = new T.BufferGeometry(), m = p.length / 3; const both = (a, k, f) => { const o = new Float32Array(a.length * 2); o.set(a); o.set(a, a.length); f && f(o); return new T.BufferAttribute(o, k); };
  g.setAttribute('position', both(p, 3, o => { for (let i = 0; i < o.length / 3; i++) if (i >= m) o[i * 3] *= -1; })); g.setAttribute('normal', both(n, 3, o => { for (let i = m; i < m * 2; i++) o[i * 3] *= -1; })); g.setAttribute('color', both(c, 3)); g.setAttribute('aW', both(w, 4, o => { for (let i = 0; i < m * 2; i++) o[i * 4] = i < m ? 1 : -1; })); g.setAttribute('aP', both(v, 3)); g.setAttribute('aE', new T.BufferAttribute(new Float32Array(m * 2), 1)); g.setIndex([...ix, ...ix.map((_, i) => ix[i - i % 3 + [0, 2, 1][i % 3]] + m)]); g.boundingSphere = new T.Sphere(new T.Vector3(), 1.7); return g;
}
function tail() { // twelve overlapping feathers in a shallow fan, with short coverts over their roots
  const p = [], n = [], c = [], w = [], v = [], ix = [], col = new T.Color();
  const row = (N, z0, x0, y0, L, W, fan, dip) => { for (let i = 0; i < N; i++) { const t = i / (N - 1) * 2 - 1, a = t * fan, dx = Math.sin(a), dz = -Math.cos(a), x = t * x0, y = y0 - Math.abs(t) * .020 + (i % 2) * .0015, len = L * (1 - .07 * t * t), k = p.length / 3, M = 9;
    for (let j = 0; j <= M; j++) { const l = j / M, wd = W * (.55 + .45 * Math.min(1, l * 1.7)) * (l > .86 ? Math.sqrt(1 - ((l - .86) / .14) ** 2 * .93) : 1);
      for (let q = -2; q <= 2; q++) { const e = q / 2 * wd; p.push(x + dx * len * l - dz * e, y - Math.abs(q) * .0022 - (l * dip + l * l * .10) * len - Math.abs(t) * l * .018, z0 + dz * len * l + dx * e); n.push(q * .22 + t * .18, 1, 0); const f = (q === 0 ? .66 : Math.abs(q) === 2 ? .62 : 1) * (.74 + .26 * Math.min(1, l * 1.5)); col.set(C.w); c.push(col.r * f, col.g * f, col.b * f); w.push(0, 3, t, l); v.push(x, y, z0); } }
    for (let j = 0; j < M; j++) for (let q = 0; q < 4; q++) { const o = k + j * 5 + q; ix.push(o, o + 1, o + 6, o, o + 6, o + 5); } } };
  row(12, -.45, .042, .036, .39, .040, .56, .20); row(7, -.36, .045, .050, .23, .036, .26, .10);
  const g = new T.BufferGeometry(), F = (a, k) => new T.Float32BufferAttribute(a, k); g.setAttribute('position', F(p, 3)); g.setAttribute('normal', F(n, 3)); g.setAttribute('color', F(c, 3)); g.setAttribute('aW', F(w, 4)); g.setAttribute('aP', F(v, 3)); g.setAttribute('aE', F(new Array(p.length / 3).fill(0), 1)); g.setIndex(ix); g.boundingSphere = new T.Sphere(new T.Vector3(), 1.7); return g;
}
function body(st) { // one smooth skin from bill to tail; standing, the neck goes up
  const nk = z => { const t = Math.min(1, Math.max(0, (z - .28) / .16)); return st ? t * t * (3 - 2 * t) : 0; }, up = nk(1) * .17, bk = nk(1) * .13, k = Object.assign(new Kit(), { full: true }), S = [[.60, .055, .012, .016], [.575, .058, .045, .05], [.53, .066, .078, .084], [.47, .072, .093, .098], [.41, .064, .092, .098], [.34, .042, .094, .102], [.25, .018, .122, .128], [.13, .002, .150, .152], [0, -.004, .158, .152], [-.14, 0, .140, .128], [-.27, .012, .106, .092], [-.38, .024, .078, .054], [-.47, .022, .064, .030], [-.56, .010, .046, .008]], N = 18, v = [], q = [], P = [], cc = [];
  S.forEach(([z, y, rx, ry]) => { y += up * nk(z); z -= bk * nk(z); for (let i = 0; i <= N; i++) { const a = i / N * 6.2832; P.push([Math.cos(a) * rx, y + Math.sin(a) * ry * (Math.sin(a) < 0 ? 1.06 : 1), z]); } });
  const g = new T.BufferGeometry(); for (let j = 0; j < S.length - 1; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; q.push(a, b + 1, a + 1, a, b, b + 1); } g.setAttribute('position', new T.Float32BufferAttribute(P.flat(), 3)); g.setIndex(q); g.computeVertexNormals(); const nn = g.attributes.normal; for (let j = 0; j < S.length; j++) { const a = j * (N + 1), b = a + N, x = nn.getX(a) + nn.getX(b), y = nn.getY(a) + nn.getY(b), z = nn.getZ(a) + nn.getZ(b), l = Math.hypot(x, y, z) || 1; for (const e of [a, b]) nn.setXYZ(e, x / l, y / l, z / l); }
  k.geo(g, C.w); // grey back between the wings
  { const b = new T.SphereGeometry(1, 16, 8, 0, 6.2832, 0, 1.15); b.scale(.128, .150, .27); k.geo(b, C.g, 0, 0, .012, .0); }
  k.push(0, up, -bk);
  { const b = new T.CylinderGeometry(.013, .030, .13, 10); b.rotateX(Math.PI / 2); b.scale(.8, 1.05, 1); k.geo(b, '#f2b52e', 0, 0, .056, .655); k.geo(new T.SphereGeometry(.0165, 8, 6), '#eda828', 0, 0, .049, .715); k.geo(new T.SphereGeometry(.0085, 6, 5), '#d2342a', 0, 0, .037, .706); const h = new T.ConeGeometry(.011, .035, 6); k.geo(h, '#e9a326', 0, 0, .040, .728, 0, 2.5); }
  for (const s of [-1, 1]) { k.ball(s * .077, .090, .515, .0155, '#e8c24a', 0, 10); k.ball(s * .0835, .0905, .518, .0098, '#14110e', 0, 8); k.geo(new T.TorusGeometry(.0165, .0035, 5, 12), '#c8452e', 0, s * .078, .090, .515, s * 1.35); if (st) continue; k.bar([s * .045, -.105, -.16], [s * .04, -.075, -.40], .0095, '#eebc3c'); k.geo(new T.ConeGeometry(.035, .085, 5), '#eebc3c', 0, s * .04, -.072, -.43, 0, Math.PI / 2); }
  k.pop();
  return k;
}
export function gull(shadow = true, st = 0) {
  const skin = f => { const b = body(f).mesh(gullMat({ value: new T.Vector4() })).geometry, n = b.attributes.position.count; b.setAttribute('aW', new T.BufferAttribute(new Float32Array(n * 4), 4)); b.setAttribute('aP', new T.BufferAttribute(new Float32Array(n * 3), 3)); b.setDrawRange(0, Infinity); return b; };
  geo ||= { b: skin(0), w: wings(), t: tail() }; if (st) geoS ||= skin(1);
  const g = new T.Group(), uF = { value: new T.Vector4() }, m = gullMat(uF), b = new T.Mesh(st ? geoS : geo.b, m), w = new T.Mesh(geo.w, m), t = new T.Mesh(geo.t, m); g.add(b, w, t);
  if (shadow) { w.customDepthMaterial = t.customDepthMaterial = patch(new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide }), { key: 'gulld', u: { uF }, vp: VP, v: FLAP }); b.castShadow = w.castShadow = t.castShadow = true; }
  g.flap = (ph, a) => { uF.value.set(ph, a, U.uT.value, a); b.position.y = w.position.y = t.position.y = -Math.sin(ph) * .035 * a; b.rotation.x = t.rotation.x = Math.sin(ph - .6) * .03 * a; }; g.flap(0, 0); return g;
}
