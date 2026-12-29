// Terrain, paving, bridges and road paint
import { inGate } from './palacio.js';
import { WILDGLSL } from './monte.js';
import { T, U, lam, BOX } from './core.js';
import { PITGLSL, TUNGLSL, inCut } from './pit.js';
const GL = /* glsl */`
uniform sampler2D uCls,uEdge;varying vec3 vW;
float ln(float x,float s,float w,float a){float f=abs(fract(x/s+.5)-.5)*s;return (1.-smoothstep(w,w+a,f))*clamp(1.6-a/s*3.,0.,1.);}
`;
export function groundMaterial(whole, use) {
  return lam({}, {
    vp: 'varying vec3 vW;', v: 'vW=(modelMatrix*vec4(transformed,1.)).xyz;', fp: GL + WILDGLSL,
    f: /* glsl */`{
    ${whole ? '' : PITGLSL + TUNGLSL}
    vec2 p=vW.xz;vec2 uv=lightUV(p);float a=max(length(dFdx(p)),length(dFdy(p)));
    vec3 ed=texture2D(uEdge,uv).rgb,so=texture2D(uCls,uv).rgb;float aw=clamp(a,.02,3.4);vec4 cv=clamp((vec4(ed,so.r)-.4995)*4./aw+.5,0.,1.);float dr=(ed.r-.4995)*4.;vec2 c=smoothstep(.2,.8,so.gb);vec2 o=1.-c;
    vec3 lt=texture2D(uLight,uv).rgb;
    float n1=texture2D(uNoise,p*.013).r,n2=texture2D(uNoise,p*.11).g,n3=texture2D(uNoise,p*.71).a;float fine=clamp(1.-a*2.5,0.,1.);
    vec2 q=mat2(.95,.31,-.31,.95)*p;
    // paving
    float g=max(ln(q.x,.6,.008,a),ln(q.y,.6,.008,a));vec3 pav=vec3(.60,.535,.455)*(.86+.2*n1+.14*(n3-.5)*fine)*(1.-g*.18)*(1.+(h21(floor(q/.6))-.5)*.12*fine);
    // asphalt
    vec3 asp=vec3(.20,.20,.215)*(.82+.3*n1+.3*(n3-.5)*fine);
    // grass
    vec3 gr=mix(vec3(.15,.27,.075),vec3(.33,.39,.13),smoothstep(.3,.75,n1*.6+n2*.4))*(.72+.55*mix(.5,n3,fine));
    // polished stone (Larios, squares, Muelle Uno)
    vec2 m=vec2(q.x/1.2,q.y/.8);float g2=max(ln(q.x,1.2,.006,a),ln(q.y,.8,.006,a));vec3 mar=mix(vec3(.74,.675,.59),vec3(.66,.565,.50),step(.72,h21(floor(m)))*fine)*(.92+.14*n1)*(1.-g2*.11);
    // sand
    float rip=sin(dot(p,vec2(1.7,1.1))*3.+n2*9.)*.5+.5;vec3 san=vec3(.70,.565,.40)*(.88+.16*n1+.12*(n3-.5)*fine-.07*rip*fine);san*=mix(.62,1.,smoothstep(.12,.75,vW.y+n2*.25));
    // albero path
    vec3 ear=vec3(.69,.52,.315)*(.86+.2*n2+.16*(n3-.5)*fine);
    if(p.x>-331.&&p.x<232.&&abs((p.x+293.)*.3283+(p.y-47.)*.9446)<21.){vec2 e=vec2((p.x+293.)*.9446-(p.y-47.)*.3283,(p.x+293.)*.3283+(p.y-47.)*.9446);float g4=max(ln(e.x,.4,.005,a),ln(e.y,.4,.005,a));ear=mix(vec3(.66,.60,.51),vec3(.60,.545,.46),h21(floor(e/.4))*fine)*(.86+.2*n1)*(1.-g4*.22);ear*=1.-.16*smoothstep(.5,.5+aw,abs(fract(e.y/3.2)-.5)*3.2-1.);} // cream tiles on both sides of the avenue
    // harbour concrete
    float g3=max(ln(q.x,5.,.02,a),ln(q.y,5.,.02,a));vec3 con=vec3(.50,.485,.455)*(.85+.25*n1)*(1.-g3*.3);
    // dry hillside
    vec3 dry=mix(vec3(.47,.375,.235),vec3(.27,.30,.13),smoothstep(.4,.62,n1*.5+n2*.5))*(.8+.4*mix(.5,n3,fine));
    if(p.x>-446.&&p.x<-341.&&p.y>74.&&p.y<214.){ // la Marina: brick setts with grey bands spreading from the fountain
      vec2 f=p-vec2(-384.,122.9);float r=length(f),an=atan(f.y,f.x);vec2 bk=vec2(p.x*.955-p.y*.296,p.x*.296+p.y*.955);float rw=floor(bk.y/.11);float bg=max(ln(bk.x+mod(rw,2.)*.11,.22,.005,a),ln(bk.y,.11,.005,a));vec3 br=mix(vec3(.50,.27,.20),vec3(.60,.36,.28),h21(vec2(floor(bk.x/.22+mod(rw,2.)*.5),rw))*fine)*(.88+.22*n1)*(1.-bg*.22);
      float band=min(abs(fract(an/.3927+.5)-.5)*.3927*r,abs(r-12.6));float gb=(1.-smoothstep(.42,.42+aw,band))*step(9.,r);gb=max(gb,1.-smoothstep(.4,.4+aw,abs(r-30.)));mar=mix(br,vec3(.56,.55,.52)*(.9+.16*n1),gb);}
    // a slope is never pavement: a bank is earth and scrub, and where the ground is cut to level a street it is a wall of rough stone
    vec3 gn=normalize(cross(dFdx(vW),dFdy(vW)));float gy=abs(gn.y),sy=abs((vec4(normalize(vNormal),0.)*viewMatrix).y),hh=smoothstep(12.,15.,vW.y),bank=(1.-smoothstep(mix(.90,.957,hh),mix(.95,.985,hh),sy))*step(1.,vW.y),cut=(1.-smoothstep(.58,.66,mix(sy,gy,.3)))*step(1.,vW.y);
    ${use ? 'bank=0.;' : ''}float lu=lushAt(p),wd=max(wildAt(vW),lu);vec3 wl=vec3(0.);if(wd>0.){float n4=texture2D(uNoise,p*.045).b,n5=texture2D(uNoise,p*.27).r;wl=mix(vec3(.30,.335,.115),vec3(.46,.385,.175),smoothstep(.46,.72,n1*.45+n2*.55)*(1.-.7*lu));wl=mix(wl,vec3(.155,.215,.065),smoothstep(.42,.62,n4*.6+n5*.4)*.8);wl=mix(wl,wl*vec3(.72,.86,.7),lu);wl*=.74+.52*mix(.5,n3,fine);float rk=1.-smoothstep(.70,.84,sy+(n2-.5)*.22);rk*=1.-.65*lu;if(rk>0.){float sr=sin(vW.y*5.+n1*14.+n2*5.)*.5+.5;vec3 ro=mix(vec3(.43,.36,.27),vec3(.31,.27,.215),n5)*(.72+.3*sr*mix(.5,1.,fine)+.4*(n3-.5)*fine);wl=mix(wl,ro,rk);}gr=mix(gr,wl,wd);cut*=1.-smoothstep(.05,.3,wd);bank=max(bank,wd*(1.-smoothstep(.970,.988,sy)));}vec3 flat_=mix(mix(pav,san,c.x*o.y),mix(con,dry,c.x),c.y);${use === 'way' ? 'float stp=1.-smoothstep(.945,.96,gy);if(stp>0.){float r=fract(vW.y/.16),q=clamp(.02/max(fwidth(vW.y/.16),.001),0.,1.);flat_=mix(flat_,vec3(.62,.555,.455)*(.86+.2*n1),stp*.7);float ln_=mix(.86,1.-.42*smoothstep(.62,.72,r)*(1.-smoothstep(.97,1.,r)),q);flat_*=mix(1.,ln_,stp);ear*=mix(1.,ln_,stp);}' : ''}vec3 col=mix(flat_,mix(mix(dry,gr,.35),wl,wd),bank);col=mix(col,gr,cv.g);col=mix(col,ear,cv.b);col=mix(col,mar,cv.a);
    ${use === 'stone' ? 'cut=1.;' : use === 'way' ? 'cut=0.;' : ''}if(cut>0.&&gn.y>.7&&${use === 'stone'}){col=vec3(.60,.52,.41)*(.84+.24*n1+.14*(n3-.5)*fine);}else if(cut>0.){vec2 wq=vec2(abs(gn.x)>abs(gn.z)?p.y:p.x,vW.y);float rw=floor(wq.y/.34);vec2 bq=vec2(wq.x/.62+mod(rw,2.)*.5+h21(vec2(rw,7.))*.3,wq.y/.34);vec2 bf=abs(fract(bq)-.5);float jt=max(smoothstep(.44,.49,bf.x),smoothstep(.40,.48,bf.y))*fine;vec3 sto=mix(vec3(.56,.47,.35),vec3(.47,.38,.28),h21(floor(bq))*fine+(1.-fine)*.5)*(.8+.3*n1+.16*(n3-.5)*fine)*(1.-jt*.32);col=mix(col,sto,cut);}
    // roadway: a gutter, a straight granite edge
    asp*=1.-.22*(1.-smoothstep(.28,.28+aw,dr))*clamp(1.6-a*1.5,0.,1.);col=mix(col,vec3(.60,.575,.53)*(.86+.2*n1),(1.-smoothstep(.30,.30+aw,-dr))*clamp(1.5-a*.9,0.,1.));col=mix(col,asp,cv.r);
    col*=mix(.42,1.,lt.r);
    diffuseColor.rgb=col;
    float pool=lt.g*lt.g;totalEmissiveRadiance+=col*vec3(1.,.63,.30)*(pool*1.15+lt.g*.12)*uNight;
    }`
  });
}
// The Paseo del Parque carries three lanes each way and the Alameda two: their paint is laid out afresh
function avenue(M, S) { for (const l of S.lines) if (l.lanes) M = lanes(M, S, l); return M; }
function lanes(M, S, l) {
  const six = l.lanes === 6, W = six ? 9.5 : 7.4, E = six ? [1.75, 5.05, 8.3] : [1.9, 5.6], D = six ? [3.4] : [3.75], X = six ? [6.75] : [], out = [], zeb = [], st = (x, z) => { let b = [1e9, 0, 0]; for (let i = 1; i < l.pts.length; i++) { const a = l.pts[i - 1], e = l.pts[i], L = l.cum[i] - l.cum[i - 1], u = (e[0] - a[0]) / L, v = (e[1] - a[1]) / L, s = (x - a[0]) * u + (z - a[1]) * v, t = (z - a[1]) * u - (x - a[0]) * v; if (s < -.1 || s > L + .1) continue; if (Math.abs(t) < b[0]) b = [Math.abs(t), l.cum[i - 1] + s, u, v]; } return b; };
  for (let i = 0; i < M.length; i += 6) { const q = M.slice(i, i + 6), [d, s, u, v] = st(q[0] / 16, q[1] / 16), hl = Math.hypot(q[2], q[3]) / 128, al = Math.abs(q[2] * u + q[3] * v) / 128 / hl; if (d < W - .5 && al > .96 && s > .5 && s < l.len - .5) { if (hl > 1.4 && Math.hypot(q[4], q[5]) / 128 > .15) zeb.push(s); continue; } out.push(...q); }
  const at = [...new Set(zeb.map(s => Math.round(s / 6)))].map(k => zeb.filter(s => Math.round(s / 6) === k)).map(a => a.reduce((x, y) => x + y) / a.length).filter((s, i, a) => !a.some((q, j) => j < i && Math.abs(q - s) < 9)), put = (s, t, h, w) => { const [x, z, u, v] = S.at(l, s); out.push((x - v * t) * 16, (z + u * t) * 16, u * h * 128, v * h * 128, -v * w * 128, u * w * 128); }, off = s => at.some(q => Math.abs(q - s) < 5.2);
  for (const s of at) { for (let t = .2 - W; t < W; t += 1.03) put(s, t, 1.9, .27); for (const k of [-1, 1]) for (const t of E) put(s + k * -3.6, k * t, .18, 1.55); }
  for (let s = 5; s < l.len - 5; s += 2) if (!off(s)) { for (const t of [-.13, .13]) put(s, t, 1.02, .055); for (const q of X) for (const t of [-q, q]) if (Math.floor(s / 2) % 2) put(s, t, .7, .1); } for (let s = 6; s < l.len - 6; s += 7) if (!off(s)) for (const q of D) for (const t of [-q, q]) put(s, t, 1.5, .06);
  return out;
}
function tiles(grp, mat, P, N, F) {
  const pa = new T.Float32BufferAttribute(P, 3), na = new T.Float32BufferAttribute(N, 3), bins = new Map(); for (let i = 0; i < F.length; i += 3) { const a = F[i] * 3, k = Math.floor((P[a] - BOX.x0) / 420) + 20 * Math.floor((P[a + 2] - BOX.z0) / 420); let B = bins.get(k); B || bins.set(k, B = []); B.push(F[i], F[i + 1], F[i + 2]); }
  for (const B of bins.values()) { const g = new T.BufferGeometry(), b = new T.Box3(), q = new T.Vector3(); g.setAttribute('position', pa); g.setAttribute('normal', na); g.setIndex(new T.BufferAttribute(new Uint32Array(B), 1)); for (const i of B) b.expandByPoint(q.fromArray(P, i * 3)); g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new T.Sphere()); const o = new T.Mesh(g, mat); o.receiveShadow = o.castShadow = true; grp.add(o); }
}
// low stone walls where a level street or path is cut into the hill or stands out from it
function copings(S, grp) {
  const bins = new Map(), W = .34; let n = 0;
  S.rib.edges((x, z) => S.base(x, z), (ax, az, bx, bz, ya, yb, ga, gb, sx, sz, way) => { if (inGate((ax + bx) / 2, (az + bz) / 2)) return;
    const da = ga - ya, db = gb - yb, m = (da + db) / 2; if (Math.max(Math.abs(da), Math.abs(db)) < .015) return;
    const k = Math.floor((ax - BOX.x0) / 420) + 20 * Math.floor((az - BOX.z0) / 420); let B = bins.get(k); B || bins.set(k, B = [[], []]); const [p, q] = B, quad = (a, b, c, d, nx, ny, nz) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; if ((uy * vz - uz * vy) * nx + (uz * vx - ux * vz) * ny + (ux * vy - uy * vx) * nz < 0) [b, d] = [d, b]; p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) q.push(nx, ny, nz); };
    if (Math.abs(m) < .3 || way) { if (!way) return; if (way && m > 0 && da > 0 && db > 0) { const o = S.rib.h((ax + bx) / 2 + sx * .06, (az + bz) / 2 + sz * .06); if (o !== undefined && o > (ya + yb) / 2 + .02) return; } for (const i of [-1, 1]) quad([ax, Math.min(ga, ya) - .25, az], [ax, Math.max(ga, ya), az], [bx, Math.max(gb, yb), bz], [bx, Math.min(gb, yb) - .25, bz], sx * i, 0, sz * i); return; }
    // the wall stands outside the way, so that the whole of it can be walked
    const tall = true, cap = m > 0 ? .1 : .14, ta = Math.max(ga, ya) + (tall ? cap : .015), tb = Math.max(gb, yb) + (tall ? cap : .015), la = Math.min(ga, ya) - .3, lb = Math.min(gb, yb) - .3, w = tall ? W : .1, cx = ax + sx * w, cz = az + sz * w, dx = bx + sx * w, dz = bz + sz * w;
    quad([ax, la, az], [ax, ta, az], [bx, tb, bz], [bx, lb, bz], -sx, 0, -sz); quad([ax, ta, az], [cx, ta, cz], [dx, tb, dz], [bx, tb, bz], 0, 1, 0); quad([cx, ta, cz], [cx, la - .3, cz], [dx, lb - .3, dz], [dx, tb, dz], sx, 0, sz);
    const e = Math.hypot(bx - ax, bz - az) || 1; if (tall) { quad([ax, la, az], [cx, la, cz], [cx, ta, cz], [ax, ta, az], (ax - bx) / e, 0, (az - bz) / e); quad([bx, lb, bz], [bx, tb, bz], [dx, tb, dz], [dx, lb, dz], (bx - ax) / e, 0, (bz - az) / e); n++; (S.murets ||= []).push([ax + sx * w / 2, az + sz * w / 2, bx + sx * w / 2, bz + sz * w / 2, Math.max(ta, tb), Math.min(la, lb)]); if (Math.abs(m) > .62) { const o = w / 2; S.seg(ax + sx * o, az + sz * o, bx + sx * o, bz + sz * o, o, Math.max(ta, tb), Math.min(la, lb)); } }
  });
  for (const [ax, az, bx, bz, ga, gb, ya, yb] of S.rib.gaps || []) { const k = Math.floor((ax - BOX.x0) / 420) + 20 * Math.floor((az - BOX.z0) / 420); let B = bins.get(k); B || bins.set(k, B = [[], []]); const L = Math.hypot(bx - ax, bz - az), nx = (bz - az) / L, nz = (ax - bx) / L, a = [ax, Math.min(ga, ya) - .03, az], b = [ax, Math.max(ga, ya), az], c = [bx, Math.max(gb, yb), bz], d = [bx, Math.min(gb, yb) - .03, bz]; B[0].push(...a, ...b, ...c, ...a, ...c, ...d, ...a, ...c, ...b, ...a, ...d, ...c); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) B[1].push(nx * s, 0, nz * s); }
  const mat = groundMaterial(false, 'stone'); for (const [p, q] of bins.values()) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(q, 3)); const o = new T.Mesh(g, mat); o.receiveShadow = true; o.castShadow = true; grp.add(o); } S.muretes = n;
}
export function buildGround(D, S, quads) {
  const mat = groundMaterial(), grp = new T.Group();
  for (const n of ['land', 'bed', 'deck']) {
    const v = D[n + 'V'], p = new Float32Array(v.length); for (let i = 0; i < v.length; i += 3) { p[i] = v[i] / 16; p[i + 1] = v[i + 1] / 64; p[i + 2] = v[i + 2] / 16; }
    // split into tiles so that what is behind the camera is not drawn
    let t = D[n + 'T'], P = p, nor = new Float32Array(p.length); const bins = new Map();
    for (let i = 0; i < t.length; i += 3) {
      const a = t[i] * 3, b = t[i + 1] * 3, c = t[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; for (const q of [a, b, c]) { nor[q] += nx; nor[q + 1] += ny; nor[q + 2] += nz; }
    }
    for (let i = 0; i < nor.length; i += 3) { const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1; nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l; }
    if (n === 'land') { let way; [P, nor, t, way, S.rib.gaps] = S.rib.cut(p, nor, t); if (way) tiles(grp, groundMaterial(false, 'way'), ...way); P = Float32Array.from(P); nor = Float32Array.from(nor); }
    for (let i = 0; i < t.length; i += 3) {
      const a = t[i] * 3, pit = P[a] > -125 && P[a] < -40 && P[a + 2] > -305 && P[a + 2] < -200 || P[a] > -660 && P[a] < -610 && P[a + 2] > 120 && P[a + 2] < 160 || P[a] > -110 && P[a] < 0 && P[a + 2] > -430 && P[a + 2] < -340 || P[a] > 215 && P[a] < 300 && P[a + 2] > -275 && P[a + 2] < -222, k = pit ? 9999 : Math.floor((P[a] - BOX.x0) / 420) + 20 * Math.floor((P[a + 2] - BOX.z0) / 420); let B = bins.get(k); B || bins.set(k, B = []); B.push(t[i], t[i + 1], t[i + 2]);
    }
    const pa = new T.BufferAttribute(P, 3), na = new T.BufferAttribute(nor, 3);
    for (const [key, B] of bins) {
      const g = new T.BufferGeometry(); g.setAttribute('position', pa); g.setAttribute('normal', na); g.setIndex(new T.BufferAttribute(new Uint32Array(B), 1));
      const bb = new T.Box3(), q = new T.Vector3(); for (const i of B) bb.expandByPoint(q.fromArray(P, i * 3)); g.boundingBox = bb; g.boundingSphere = bb.getBoundingSphere(new T.Sphere());
      const o = new T.Mesh(g, mat); o.receiveShadow = true; o.castShadow = n !== 'bed' && key !== 9999; /* the ground round the sunken theatre must not shade it */ grp.add(o);
    }
    const K = D[n + 'K']; for (let i = 0; i < K.length; i += 7) { const ax = K[i] / 16, ay = K[i + 1] / 64, az = K[i + 2] / 16, bx = K[i + 3] / 16, by = K[i + 4] / 64, bz = K[i + 5] / 16, d = K[i + 6] / 16; quads.wall(ax, az, bx, bz, ay - d, by - d, ay, by, 0, 10, 0, 0, d); }
  }
  copings(S, grp);
  // road paint
  let M = avenue(D.mk, S); if (self.__still) S.mk = M; if (D.bars) M = Array.from(M).concat(D.bars); const n = M.length / 6, p = new Float32Array(n * 12), ix = new Uint32Array(n * 6);
  for (let i = 0; i < n; i++) {
    const x = M[i * 6] / 16, z = M[i * 6 + 1] / 16, a = M[i * 6 + 2] / 128, b = M[i * 6 + 3] / 128, c = M[i * 6 + 4] / 128, d = M[i * 6 + 5] / 128;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([s, t], j) => { const X = x + a * s + c * t, Z = z + b * s + d * t; p.set([X, inCut(X, Z) ? -40 : S.h(X, Z) + .035, Z], (i * 4 + j) * 3); });
    ix.set([0, 2, 1, 0, 3, 2].map(k => k + i * 4), i * 6);
  }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setIndex(new T.BufferAttribute(ix, 1)); g.computeVertexNormals();
  const mk = new T.Mesh(g, lam({ color: 0xd8d5cc, side: 2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }, { vp: 'varying vec3 vW;', v: 'vW=transformed;', fp: 'varying vec3 vW;', f: 'if(distance(vW,cameraPosition)>520.)discard;{vec3 lt=texture2D(uLight,lightUV(vW.xz)).rgb;diffuseColor.rgb*=mix(.5,1.,lt.r)*(.8+.4*texture2D(uNoise,vW.xz*.4).a);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.63,.3)*lt.g*lt.g*uNight;}' }));
  mk.receiveShadow = true; grp.add(mk); return grp;
}
