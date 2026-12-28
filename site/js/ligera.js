// The light version for modest computers (site/?ligera, shared as /ligera/): the same city, drawn with far less work.
// Far trees become flat pictures, what is hidden behind buildings is not drawn, shadows are renewed every few frames
// and the resolution follows the speed of the machine. Nothing here runs in the full version.
import { T, U, lam } from './core.js';

export const FAR = 110; // metres from the middle of a tile of trees at which they turn into pictures
const TW = 256, TH = 256, COLS = 4, ROWS = 2;

// ---------- far trees: one upright picture each, the whole city in a single draw
export function flatTrees(ren, scene, forest) {
  const kinds = new Map(), P = [], C = [], W = [], K = [], M = new T.Matrix4(), p = new T.Vector3(), q = new T.Quaternion(), s = new T.Vector3();
  for (const t of forest.t) {
    const g = t.o[0].geometry; let k = kinds.get(g); if (!k) { g.computeBoundingBox(); const b = g.boundingBox; kinds.set(g, k = { i: kinds.size, r: Math.max(-b.min.x, b.max.x, -b.min.z, b.max.z), h: b.max.y, g: t.o[1].geometry }); }
    for (let i = 0; i < t.o[0].count; i++) { t.o[0].getMatrixAt(i, M); M.decompose(p, q, s); P.push(p.x, p.y, p.z); C.push(t.x, t.z); W.push(k.r * s.x, k.h * s.y); K.push(k.i); }
  }
  // the pictures, taken from the simple models when the game starts
  const rt = new T.WebGLRenderTarget(TW * COLS, TH * ROWS, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter }); rt.texture.colorSpace = T.SRGBColorSpace; rt.texture.anisotropy = 2;
  const st = new T.Scene(), mat = new T.MeshBasicMaterial({ map: forest.mat.map, vertexColors: true, alphaTest: .42, side: T.DoubleSide, fog: false }), old = ren.getClearColor(new T.Color()), oa = ren.getClearAlpha(), auto = ren.autoClear;
  ren.setRenderTarget(rt); ren.setClearColor(0x3d4a24, 0); ren.clear(); ren.autoClear = false;
  for (const [g, k] of kinds) { const o = new T.Mesh(k.g, mat), c = new T.OrthographicCamera(-k.r, k.r, k.h, 0, .1, 200); c.position.set(0, 0, 100); st.add(o); rt.viewport.set(k.i % COLS * TW, Math.floor(k.i / COLS) * TH, TW, TH); ren.setRenderTarget(rt); ren.render(st, c); st.remove(o); }
  rt.viewport.set(0, 0, TW * COLS, TH * ROWS); ren.setRenderTarget(null); ren.setClearColor(old, oa); ren.autoClear = auto; mat.dispose();
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setAttribute('normal', new T.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
  const at = (n, a, w) => g.setAttribute(n, new T.InstancedBufferAttribute(new Float32Array(a), w)); at('iP', P, 3); at('iC', C, 2); at('iW', W, 2); at('iK', K, 1); g.instanceCount = K.length;
  const m = lam({ map: rt.texture, alphaTest: .55, side: T.DoubleSide }, {
    key: 'flat trees', vp: 'attribute vec3 iP;attribute vec2 iC,iW;attribute float iK;uniform vec3 uEye;varying vec3 vW;',
    vn: 'vec3 toEye=normalize(cameraPosition-iP);vec3 sideways=normalize(vec3(toEye.z,1e-5,-toEye.x));objectNormal=normalize(sideways*position.x*.8+vec3(0.,position.y*1.1-.1,0.)+toEye*.6);',
    // seen from the air the picture leans back, so that it never shows its edge
    v: `{float d=length(vec3(iC-uEye.xz,uEye.y*.8));vec3 up=normalize(mix(vec3(0.,1.,0.),cross(toEye,sideways),.75));transformed=d<${FAR.toFixed(1)}?iP:iP+sideways*position.x*iW.x+up*position.y*iW.y;vW=transformed;vec2 t=vec2(mod(iK,${COLS}.),floor(iK/${COLS}.));vMapUv=(t+clamp(uv,.01,.99))/vec2(${COLS}.,${ROWS}.);}`,
    fp: 'varying vec3 vW;', f: '{vec3 lt=texture2D(uLight,lightUV(vW.xz)).rgb;float k=h21(floor(vW.xz/9.));diffuseColor.rgb*=(.86+.3*k)*1.12;diffuseColor.rgb*=mix(.7,1.,lt.r);vec3 V=normalize(vW-cameraPosition);totalEmissiveRadiance+=diffuseColor.rgb*uSunC*pow(max(dot(V,uSun),0.),4.)*.55*(1.-uNight);totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.66,.33)*lt.g*uNight*.42;}'
  });
  const o = new T.Mesh(g, m); o.frustumCulled = false; o.name = 'flat trees'; scene.add(o); return o;
}

// ---------- what cannot be seen is not drawn. The card itself is asked: after each frame it tests the box round a hidden
// thing against what has been drawn, and answers a frame or two later. Layer 0 is seen; layer 1 only casts its shadow.
const PAD = 1.5, VS = '#version 300 es\nin vec3 p;uniform mat4 m;uniform vec3 a,b;void main(){gl_Position=m*vec4(mix(a,b,p),1.);}', FS = '#version 300 es\nprecision lowp float;out vec4 c;void main(){c=vec4(1.);}';
export class Hide {
  constructor(ren, scene, cam, sun, skip, cars) {
    this.cars = cars; this.ball = new T.Sphere(new T.Vector3(), 7);
    this.ren = ren; this.cam = cam; this.f = 0; this.L = []; const no = new Set(skip); scene.updateMatrixWorld(true); const one = new T.Matrix4(), b1 = new T.Box3(), v = new T.Vector3();
    const walk = o => {
      if (no.has(o)) return; if (o.isMesh) { const g = o.geometry, m = o.material; if (!g.isInstancedBufferGeometry && !m.transparent && (o.isInstancedMesh || o.frustumCulled)) {
        const A = g.attributes.position; if (!g.boundingBox && A.array.length) g.computeBoundingBox(); let box = g.boundingBox, s = g.boundingSphere; if (!box || !isFinite(box.min.x)) { if (!s || !(s.radius > 0)) return; box = s.getBoundingBox(new T.Box3()); } let size = box.getSize(v).length() / 2, n = (g.index ? g.index.count : A.count) / 3;
        if (o.isInstancedMesh) { const B = new T.Box3(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, one); B.union(b1.copy(box).applyMatrix4(one)); } box = B; n *= o.count; o.frustumCulled = true; o.boundingSphere = B.getBoundingSphere(new T.Sphere()); }
        if (o.isInstancedMesh && size < 1.7) o.castShadow = false; // benches, bollards and the like
        this.L.push({ o, box: box.clone(), size, n, w: new T.Box3(), x: NaN, z: NaN, r: NaN, vis: true, q: null, wait: 0, i: this.L.length, tiny: false, was: false });
      } } for (const c of o.children) walk(c);
    }; walk(scene);
    const um = sun.shadow.updateMatrices; sun.shadow.updateMatrices = function (l) { cam.layers.enable(1); um.call(this, l); }; // the shadow pass comes after the choice of what to draw: here the hidden things count again
    const gl = this.gl = ren.getContext(), sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; }, pr = this.pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr); this.ok = gl.getProgramParameter(pr, gl.LINK_STATUS); this.u = ['m', 'a', 'b'].map(n => gl.getUniformLocation(pr, n));
    this.va = gl.createVertexArray(); gl.bindVertexArray(this.va); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 1, 1, 0, 1, 1, 1, 1, 0, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array([0, 1, 2, 0, 2, 3, 4, 5, 6, 4, 6, 7, 0, 1, 5, 0, 5, 4, 3, 2, 6, 3, 6, 7, 0, 3, 7, 0, 7, 4, 1, 2, 6, 1, 6, 5]), gl.STATIC_DRAW); gl.bindVertexArray(null); ren.resetState(); this.fr = new T.Frustum(); this.pv = new T.Matrix4();
  }
  before(c) { // choose what to draw
    const f = ++this.f, gl = this.gl; this.cam.layers.set(0); this.cam.updateMatrixWorld(); this.pv.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.pv); this.ask = [];
    for (const o of this.cars) { let seen = false, near = false; const A = o.instanceMatrix.array, p = this.ball.center; for (let i = 0; i < o.count; i++) { p.set(A[i * 16 + 12], A[i * 16 + 13], A[i * 16 + 14]); const d = p.distanceTo(c); near ||= d < 60; seen ||= d < 420 && this.fr.intersectsSphere(this.ball); } o.layers.mask = seen ? 1 : 2; o.castShadow = near; } // each kind of car is one draw: skipped when none is about
    for (const e of this.L) {
      const o = e.o; if (!o.visible) { e.was = false; continue; } const m = o.matrixWorld.elements; if (m[12] !== e.x || m[14] !== e.z || m[0] !== e.r) { e.x = m[12]; e.z = m[14]; e.r = m[0]; e.w.copy(e.box).applyMatrix4(o.matrixWorld).expandByScalar(PAD); }
      if ((f + e.i) % 8 === 0 || !e.was) e.tiny = e.size * Math.abs(m[0] * m[0] + m[1] * m[1] + m[2] * m[2]) ** .5 < e.w.distanceToPoint(c) * .008;
      if (e.q && gl.getQueryParameter(e.q, gl.QUERY_RESULT_AVAILABLE)) { if (!e.void) e.vis = !!gl.getQueryParameter(e.q, gl.QUERY_RESULT); gl.deleteQuery(e.q); e.q = null; }
      const inside = this.fr.intersectsBox(e.w); if (!inside || !e.was) { e.vis = true; e.void = true; } // on coming into view it is drawn at once, and only then tested
      if (inside && !e.tiny && e.n > 60 && this.ok) { if (e.w.distanceToPoint(c) < 2.5) { e.vis = true; e.void = true; } else if (!e.q && (!e.vis || (f + e.i) % 6 === 0 || !e.was)) this.ask.push(e); } e.was = inside && !e.tiny; // hidden things are asked about at every chance, seen ones now and then
      o.layers.mask = e.tiny ? 0 : e.vis ? 1 : 2;
    }
  }
  after() { // put the questions
    const gl = this.gl; if (!this.ask.length) return; gl.useProgram(this.pr); gl.bindVertexArray(this.va); gl.colorMask(false, false, false, false); gl.depthMask(false); gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL); gl.disable(gl.CULL_FACE); gl.disable(gl.BLEND); gl.disable(gl.POLYGON_OFFSET_FILL); gl.uniformMatrix4fv(this.u[0], false, this.pv.elements); const T1 = gl.ANY_SAMPLES_PASSED_CONSERVATIVE;
    for (const e of this.ask) { e.q = gl.createQuery(); e.void = false; const a = e.w.min, b = e.w.max; gl.uniform3f(this.u[1], a.x, a.y, a.z); gl.uniform3f(this.u[2], b.x, b.y, b.z); gl.beginQuery(T1, e.q); gl.drawElements(gl.TRIANGLES, 36, gl.UNSIGNED_BYTE, 0); gl.endQuery(T1); }
    gl.bindVertexArray(null); gl.colorMask(true, true, true, true); gl.depthMask(true); this.ren.resetState();
  }
}

// ---------- the resolution goes down when the machine cannot keep up, and up again when it has time to spare
export class Pace {
  constructor(q, resize, shadows, tired) { Object.assign(this, { q, resize, shadows, tired }); this.top = Math.min(devicePixelRatio || 1, Math.max(.6, Math.sqrt(1.1e6 / (innerWidth * innerHeight)))); q.pr = this.top; this.low = Math.min(this.top, .5); this.a = 0; this.n = 0; this.good = 0; this.fell = 0; this.cap = this.top; this.lvl = 0; this.bad = 0; }
  tick(ms) {
    if (document.hidden || ms > 1500) return; this.a += ms; if (++this.n < 45 && this.a < 1800) return; const m = this.a / this.n; this.a = this.n = 0; this.ms = m; const q = this.q;
    if (m > 26) { this.good = 0; if (this.rose) this.cap = Math.max(this.low, this.rose - .01); this.rose = 0; if (q.pr > this.low + .01) { q.pr = Math.max(this.low, q.pr * (m > 45 ? .75 : .87)); this.resize(); } else if (this.lvl < 2) this.shadows(++this.lvl); else if (m > 45 && ++this.bad === 4) this.tired(); }
    else if (m < 18.5 && q.pr < this.cap - .02) { if (++this.good > 5) { this.good = 0; this.rose = q.pr = Math.min(this.cap, q.pr * 1.1); this.resize(); } } else { this.good = 0; this.rose = 0; }
  }
}
// a browser without graphics acceleration draws with the processor: no setting of the game can make up for that
export const noCard = ren => { try { const gl = ren.getContext(), x = gl.getExtension('WEBGL_debug_renderer_info'); return /swiftshader|llvmpipe|software|basic render/i.test(gl.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : gl.RENDERER)); } catch { return false; } };
