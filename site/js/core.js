// Shared state, atmosphere and GLSL used by every material
import * as T from '../lib/three.module.min.js';
export { T };
export const BOX = { x0: -1650, x1: 1700, z0: -1300, z1: 1300 };
const v3 = () => ({ value: new T.Vector3() }), c3 = () => ({ value: new T.Color() });
export const U = {
  uT: { value: 0 }, uSun: v3(), uSunC: c3(), uNight: { value: 0 }, uZen: c3(), uHor: c3(), uGlow: c3(), uDen: { value: 1.2e-4 },
  uNoise: { value: null }, uLight: { value: null }, uCls: { value: null }, uEdge: { value: null }, uWarm: { value: 0 }, uFar: { value: 1 }, uEye: v3(), uDet: { value: 135 },
};

export const NOISE = /* glsl */`
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
`;
export const ATMO = /* glsl */`
uniform vec3 uSun,uSunC,uZen,uHor,uGlow;uniform float uDen,uNight,uT,uWarm;
uniform sampler2D uNoise,uLight;
vec3 skyBase(vec3 d){
  float y=max(d.y,0.);float a=1.-pow(1.-min(y,1.),3.2);
  vec3 c=mix(uHor,uZen,a);
  float s=max(dot(d,uSun),0.);
  c+=uGlow*(pow(s,5.)*.35+pow(s,40.)*.45)*(1.-y*.6);
  c+=uGlow*.16*exp(-y*7.)*(.5+.5*s);
  return c;
}
vec3 aerial(vec3 col,vec3 d,float L){
  float H=750.;float k=d.y/H;float o=uDen*exp(-max(cameraPosition.y,0.)/H)*(abs(k*L)<1e-3?L:(1.-exp(-min(k*L,40.)))/k);
  float f=1.-exp(-max(o,0.));
  return mix(col,skyBase(normalize(vec3(d.x,max(d.y,0.02),d.z))),clamp(f,0.,1.));
}
vec2 lightUV(vec2 p){return vec2((p.x+1650.)/3350.,(p.y+1300.)/2600.);}
`;
// every lit material goes through three's fog hooks, so the haze is shared
T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying vec3 vFogV;\n#endif';
T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogV=mvPosition.xyz;\n#endif';
T.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nvarying vec3 vFogV;\n#endif';
T.ShaderChunk.fog_fragment = '#ifdef USE_FOG\n{vec3 fd=(vec4(vFogV,0.)*viewMatrix).xyz;float fl=length(fd);gl_FragColor.rgb=aerial(gl_FragColor.rgb,fd/fl,fl);}\n#endif';

// patch(material, {vp, v, fp, f, e}) : vertex declarations / code, fragment declarations / colour code / code after lights
export function patch(m, o = {}) {
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U, o.u || {});
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uT;\n' + (o.vp || ''))
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n' + (o.v || ''))
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n' + (o.vn || ''));
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + ATMO + NOISE + (o.fp || ''))
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (o.f || ''))
      .replace('#include <opaque_fragment>', (o.e || '') + '\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => o.key || JSON.stringify([o.vp, o.v, o.fp, o.f, o.e, o.vn]);
  return m;
}
export const lam = (p = {}, o) => patch(new T.MeshLambertMaterial(p), o);

export function noiseTexture() {
  const n = 256, d = new Uint8Array(n * n * 4), oct = (cells, seed) => {
    const g = new Float32Array(cells * cells).map((_, i) => { let s = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453; return s - Math.floor(s); });
    return (x, y) => { x = x / n * cells; y = y / n * cells; const i = x | 0, j = y | 0; let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const q = (u, v) => g[(u % cells) + (v % cells) * cells]; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; };
  };
  const ch = [0, 1, 2, 3].map(c => [4, 8, 16, 32, 64, 128].map((k, i) => oct(k, c * 7 + i)));
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) for (let c = 0; c < 4; c++) {
    let s = 0, w = 0; const st = c === 3 ? 3 : 0;
    for (let i = st; i < 6; i++) { const a = c === 3 ? 1 : Math.pow(.56, i); s += ch[c][i](x, y) * a; w += a; }
    d[(y * n + x) * 4 + c] = Math.max(0, Math.min(255, ((s / w - .5) * 1.7 + .5) * 255));
  }
  const t = new T.DataTexture(d, n, n); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ---------- time of day
const C = h => new T.Color(h);
//  sun elevation, zenith, horizon, sun colour, sun power, hemi sky, hemi ground, hemi power, glow, haze, exposure
const KEYS = [
  [-18, '#060b1f', '#141c38', '#8fa6e0', .32, '#33457e', '#1c1c2a', .75, '#0a0f20', 1.2, 1.25],
  [-7, '#142654', '#5a4a74', '#8f9ee0', .22, '#5a68a4', '#33283a', 1.0, '#b0523a', 1.4, 1.2],
  [-1, '#2f5590', '#e29a6e', '#ff8a4c', .7, '#a59dc0', '#805a50', 1.7, '#ff7a36', 1.6, 1.12],
  [6, '#3f78b8', '#f2c79a', '#ffb066', 2.9, '#cfc9d6', '#b98d6c', 2.15, '#ff9a4e', 1.5, 1.0],
  [16, '#3a7cc6', '#d9dcd6', '#ffd9a4', 3.7, '#ccd6e4', '#bd9c78', 2.1, '#ffc283', 1.15, .95],
  [40, '#2a6cc0', '#bcd9ea', '#fff0d4', 4.1, '#cbdcee', '#c2a884', 2.05, '#ffe4b8', .9, .9],
  [80, '#2464b8', '#b2d4ea', '#fff6e6', 4.3, '#cbdef2', '#c6ae8c', 2.05, '#fff0d0', .85, .88]].map(k => k.map((v, i) => typeof v === 'string' ? C(v) : v));
export class Day {
  constructor(scene) {
    this.sun = new T.DirectionalLight(0xffffff, 3); this.hemi = new T.HemisphereLight(0xffffff, 0x888888, 1);
    scene.add(this.sun, this.sun.target, this.hemi); this.hour = 19.4; this.exposure = 1;
    const s = this.sun.shadow; this.sun.castShadow = true; s.mapSize.set(3072, 3072); s.camera.near = 10; s.camera.far = 2600; s.bias = -.0004; s.normalBias = .35; this.R = 0;
  }
  set(h) {
    this.hour = h = (h % 24 + 24) % 24;
    const lat = 36.72 * Math.PI / 180, dec = 15 * Math.PI / 180, H = (h - 14.2) * Math.PI / 12; // mid-May, Spanish clock time
    const el = Math.asin(Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(H)), az = Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(lat) - Math.tan(dec) * Math.cos(lat));
    const e = el * 180 / Math.PI; let i = 0; while (i < KEYS.length - 2 && e > KEYS[i + 1][0]) i++;
    const a = KEYS[i], b = KEYS[i + 1], t = T.MathUtils.clamp((e - a[0]) / (b[0] - a[0]), 0, 1), mx = k => typeof a[k] === 'number' ? a[k] + (b[k] - a[k]) * t : a[k].clone().lerp(b[k], t);
    this.night = T.MathUtils.smoothstep(-e, -3, 6); U.uNight.value = this.night; U.uWarm.value = 1 - T.MathUtils.smoothstep(e, 4, 30);
    const d = U.uSun.value.set(-Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).normalize();
    this.dir = d.clone(); if (e < -4) { this.dir.set(.45, .72, .42).normalize(); }
    else this.dir.y = Math.max(this.dir.y, .07), this.dir.normalize();
    U.uZen.value.copy(mx(1)); U.uHor.value.copy(mx(2)); U.uSunC.value.copy(mx(3)); U.uGlow.value.copy(mx(8)); U.uDen.value = 1.05e-4 * mx(9);
    this.sun.color.copy(mx(3)); this.sun.intensity = mx(4) * (e > -4 ? T.MathUtils.smoothstep(e, -4, 1) * .999 + .001 : T.MathUtils.smoothstep(-e, 4, 9));
    this.hemi.color.copy(mx(5)); this.hemi.groundColor.copy(mx(6)); this.hemi.intensity = mx(7); this.exposure = mx(10); this.e = e;
  }
  follow(p, R) { // shadow box around the point of interest, snapped to texels
    R = Math.round(R / 40) * 40; const s = this.sun.shadow, c = s.camera; s.normalBias = .09 * R / 80; s.bias = -.00003 * R / 80; // about one texel, so shadows stay joined to the feet
    if (R !== this.R) { this.R = R; c.left = c.bottom = -R; c.right = c.top = R; c.updateProjectionMatrix(); }
    const q = 2 * R / s.mapSize.x * 8; const t = this.sun.target.position.set(Math.round(p.x / q) * q, Math.round(p.y / q) * q, Math.round(p.z / q) * q);
    this.sun.position.copy(t).addScaledVector(this.dir, 1200); this.sun.target.updateMatrixWorld();
  }
}

export function makeSky() {
  const m = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false, uniforms: { ...U }, vertexShader: 'varying vec3 vD;void main(){vD=position;vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);gl_Position=p.xyww;}',
    fragmentShader: ATMO + NOISE + /* glsl */`varying vec3 vD;
    void main(){vec3 d=normalize(vD);vec3 c=skyBase(d);
      float s=dot(d,uSun);
      vec3 disc=uSunC*smoothstep(.99985,.99994,s)*14.*smoothstep(-.02,.02,d.y);
      if(d.y>.015){vec2 p=d.xz/(d.y+.09);
        float a=texture2D(uNoise,p*.045+uT*.00035).r*.62+texture2D(uNoise,p*.17-uT*.0006).g*.38;
        float b=texture2D(uNoise,p*.045+uT*.00035+uSun.xz*.012).r*.62+texture2D(uNoise,p*.17-uT*.0006+uSun.xz*.02).g*.38;
        float k=smoothstep(.52,.8,a)*smoothstep(.015,.2,d.y);
        vec3 lit=mix(uHor*1.02+.06,uSunC*(.55+.5*(1.-uNight))+uHor*.35,clamp(.5+(a-b)*4.,0.,1.));
        lit=mix(lit,uHor*1.4,uNight);disc*=1.-k;c=mix(c,lit,k*.72);
        float w=texture2D(uNoise,p*vec2(.02,.09)+vec2(.3,uT*.0002)).b;c=mix(c,mix(uHor,uSunC,.5),smoothstep(.55,.95,w)*.22*smoothstep(.05,.4,d.y)*(1.-uNight));
      }
      if(uNight>.05&&d.y>0.){vec3 q=d*170.;vec3 i=floor(q);float h=h21(i.xy+i.z*37.);vec3 f=fract(q)-.5;float st=step(.985,h)*smoothstep(.32,.0,length(f))*(.5+.5*sin(uT*2.+h*900.));c+=st*uNight*vec3(.9,.95,1.1)*smoothstep(0.,.25,d.y)*1.4;
        vec3 md=normalize(vec3(.45,.52,.42));float mm=dot(d,md);float cr=1.-smoothstep(.9990,.99915,dot(d,normalize(md+vec3(-.028,.012,0.))));c+=uNight*(smoothstep(.99895,.99915,mm)*cr*vec3(1.6,1.55,1.4)+pow(max(mm,0.),180.)*vec3(.12,.14,.2));}
      gl_FragColor=vec4(c+disc,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const o = new T.Mesh(new T.SphereGeometry(100, 48, 24), m); o.frustumCulled = false; o.renderOrder = -10; return o;
}

export function makeWater() {
  const m = new T.ShaderMaterial({
    uniforms: { ...U }, vertexShader: 'varying vec3 vP;varying vec3 vFogV;void main(){vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;vec4 v=viewMatrix*w;vFogV=v.xyz;gl_Position=projectionMatrix*v;}',
    fragmentShader: ATMO + NOISE + /* glsl */`varying vec3 vP;varying vec3 vFogV;
    vec2 nm(vec2 p,float l){vec2 e=vec2(1./256.,0.);float a=textureLod(uNoise,p,l).r;return vec2(textureLod(uNoise,p+e.xy,l).r-a,textureLod(uNoise,p+e.yx,l).r-a);}
    void main(){vec3 V=vP-cameraPosition;float L=length(V);V/=L;vec2 p=vP.xz;
      vec2 uv=lightUV(p);float in_=step(0.,uv.x)*step(uv.x,1.)*step(0.,uv.y)*step(uv.y,1.);
      vec3 lt=texture2D(uLight,clamp(uv,.002,.998)).rgb;float sh=mix(255.,lt.b*255.,in_);
      float port=in_*(1.-smoothstep(130.,240.,p.x+max(0.,(p.y-300.)*-.5)))*step(-20.,p.y);
      float calm=mix(1.,.35,port);
      float lod=clamp(log2(L*.012),0.,5.);
      vec2 n=(nm(p*.011+uT*vec2(.004,.0025),lod)*2.2+nm(p*.037-uT*vec2(.006,-.004),lod)*1.7+nm(p*.13+uT*vec2(.011,.014),lod+.5)*1.1+nm(p*.0021+uT*.0006,0.)*1.4)*calm;
      vec3 N=normalize(vec3(-n.x*3.2,1.,-n.y*3.2));
      float c=max(dot(-V,N),0.03);float F=.025+.975*pow(1.-c,5.);F*=mix(1.,.72,smoothstep(300.,3000.,L));
      vec3 R=reflect(V,N);R.y=abs(R.y)+.02;vec3 sky=skyBase(normalize(R));
      float day=max(1.-uNight,.06);
      vec3 deep=mix(vec3(.012,.07,.125),vec3(.02,.13,.17),uWarm*.0+.3),shal=vec3(.055,.27,.27);
      vec3 body=mix(shal,deep,1.-exp(-sh/mix(38.,9.,port)))*(.25+.95*clamp(uSun.y*1.6+.2,0.,1.))*day;
      vec3 col=mix(body,sky,F);
      vec3 H=normalize(uSun-V);float sp=pow(max(dot(N,H),0.),mix(420.,140.,smoothstep(100.,2500.,L)));
      col+=uSunC*sp*3.2*(1.-uNight)*smoothstep(-.03,.05,uSun.y);
      vec3 M=normalize(vec3(.45,.52,.42)-V);col+=vec3(.5,.6,.9)*pow(max(dot(N,M),0.),160.)*.7*uNight;
      float fo=0.;
      if(sh<30.&&port<.5){float q=texture2D(uNoise,p*.05+uT*.01).g;float w=sin(sh*.42+uT*.75+q*5.);
        float t2=texture2D(uNoise,p*.21-uT*.013).a;fo=smoothstep(.72,1.,w)*smoothstep(26.,4.,sh)*smoothstep(.35,.65,t2+.12);fo+=smoothstep(4.5,1.,sh+q*3.)*.6*smoothstep(.3,.6,t2+.2);}
      col=mix(col,vec3(.93,.95,.93)*(day*.9*(uSunC*.35+.6)+.05),clamp(fo,0.,.85));
      // harbour lights smeared over the water at night
      if(uNight>.01&&in_>.5){float s=texture2D(uNoise,p*vec2(.09,.09)+uT*.02).a;float g=0.;vec2 vd=normalize(V.xz);for(int i=1;i<7;i++){g+=texture2D(uLight,lightUV(p+vd*float(i)*13.+n*60.)).g*(1.-float(i)/8.);}
        col+=vec3(1.,.62,.28)*g*.16*uNight*(.35+1.1*s);}
      gl_FragColor=vec4(aerial(col,V,L),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
  const g = new T.PlaneGeometry(90000, 90000, 60, 60); g.rotateX(-Math.PI / 2); const o = new T.Mesh(g, m); o.position.set(4000, 0, 20000); return o;
}

// ---------- lighter version for phones: 0 everything, 1 light, 2 rescue, when the light one did not manage to load either
const LS = { get: k => { try { return localStorage.getItem('malaga3d.' + k); } catch { return null; } }, set: (k, v) => { try { v === null ? localStorage.removeItem('malaga3d.' + k) : localStorage.setItem('malaga3d.' + k, v); } catch { } } };
export const LOW = /[?&]ligera\b/.test(location.search), KEY = LOW ? ['ligera', 'boot.ligera'] : ['lite0', 'boot']; // LOW: the light version for modest computers, with settings of its own (see ligera.js)
export const LITE = LOW ? Math.min(2, Math.max(1, +LS.get(KEY[0]), LS.get(KEY[1]) === null ? 1 : +LS.get(KEY[1]) + 1)) : (() => { const q = +LS.get('lite0'), phone = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent), base = LS.get('lite0') === null ? phone ? 1 : 0 : q, fell = LS.get('boot'); return fell === null ? base : Math.min(2, Math.max(base, +fell + 1)); })();
export const booting = on => { LS.set(KEY[1], on ? LITE : null); }, chooseLite = v => { LS.set(KEY[0], v); LS.set(KEY[1], null); }, forced = () => LS.get(KEY[1]) !== null;
// a growing typed array: eight bytes a number in a plain list is more than a phone can spare
export class Buf {
  constructor(C = Float32Array, n = 256, s = 1) { this.C = C; this.a = new C(n); this.length = 0; this.s = s; }
  need(k) { if (this.length + k > this.a.length) { const b = new this.C(Math.max(this.length + k, Math.ceil(this.a.length * 1.6))); b.set(this.a); this.a = b; } }
  push(...v) { this.need(v.length); const s = this.s; if (s === 1) for (let i = 0; i < v.length; i++) this.a[this.length++] = v[i]; else for (let i = 0; i < v.length; i++) this.a[this.length++] = Math.max(-s, Math.min(s, Math.round(v[i] * s))); }
  out() { const r = this.a.slice(0, this.length); this.a = new this.C(0); return r; }
}
export const once = a => a.onUpload(function () { this.array = new this.array.constructor(0); }); // the copy in memory goes once the card has it
