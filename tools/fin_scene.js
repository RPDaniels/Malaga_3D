// picture of the final screen: node tools/shot.cjs /tmp/fin_ with this file as the script (see tools/bake_fin.py)
const [{ gull }, { hullAt, espeto, grill }, { Kit, kitMat }, { T }] = await Promise.all(['/js/gull.js', '/js/espeto.js', '/js/kit.js', '/js/core.js'].map(p => import(p)));
const BX = PX, BZ = PZ, BR = RR, g0 = m.S().h(BX, BZ); m.at(BX - 14, BZ + 8, 0, 0, 'walk', null, HOUR);
const g = new T.Group(); g.position.set(BX, g0, BZ); g.rotation.y = BR; m.scene.add(g); { const K = new Kit(); grill(K, 5, 9); g.add(K.mesh(kitMat(.3))); }
// the gull, on the bow, wings up
const b = gull(true, 1), F = hullAt(.80, 1), bird = new T.Group(); b.flap(1.15, 1); b.rotation.x = -.30; b.position.set(0, .36, 0); bird.add(b);
const k = new Kit(); for (const s of [-1, 1]) { k.bar([s * .05, .26, -.02], [s * .055, .14, -.05], .016, '#f0bd3a'); k.bar([s * .055, .14, -.05], [s * .06, .012, 0], .0105, '#f0bd3a'); for (const a of [-.5, 0, .5]) k.bar([s * .06, .012, 0], [s * .06 + Math.sin(a) * .075, .006, Math.cos(a) * .075], .008, '#f0bd3a'); k.geo(new T.CircleGeometry(.07, 8, Math.PI / 2 - .5, 1).rotateX(-Math.PI / 2).rotateY(Math.PI), '#e9ad2c', 0, s * .06, .008, 0); }
bird.add(k.mesh(kitMat(.2)));
const e = new Kit(); espeto(e, 6, 3); const sk = e.mesh(kitMat(.2)), hold = new T.Group(); sk.position.set(0, -.15, 0); hold.add(sk); hold.rotation.set(.25, 0, -1.5); hold.position.set(.0, .198, .572); b.add(hold);
bird.scale.setScalar(1.45); bird.position.set(1.75, .985, .0); bird.rotation.y = GY; g.add(bird); bird.traverse(o => { o.frustumCulled = false; });
// sand mound under the feet, name on the hull
const c = document.createElement('canvas'); c.width = 1024; c.height = 150; const x = c.getContext('2d'); x.font = 'italic 700 118px Georgia,serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#1b3f8f'; x.fillText('La Biznaga', 512, 78);
const P = [], U = [], I = []; for (let i = 0; i <= 24; i++) for (let j = 0; j <= 3; j++) { P.push(...hullAt(.02 + .56 * i / 24, .70 + .18 * j / 3, .006)); U.push(i / 24, j / 3); } for (let i = 0; i < 24; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j; I.push(a, a + 4, a + 5, a, a + 5, a + 1); }
const d = new T.BufferGeometry(); d.setAttribute('position', new T.Float32BufferAttribute(P, 3)); d.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); d.setIndex(I); d.computeVertexNormals(); const tx = new T.CanvasTexture(c); tx.colorSpace = T.SRGBColorSpace; g.add(new T.Mesh(d, new T.MeshLambertMaterial({ map: tx, transparent: true, fog: false, side: T.DoubleSide })));
// glow of the embers and smoke
const puff = document.createElement('canvas'); puff.width = puff.height = 128; const y = puff.getContext('2d'), gr = y.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, '#fff'); gr.addColorStop(.4, '#ffffff66'); gr.addColorStop(1, '#fff0'); y.fillStyle = gr; y.fillRect(0, 0, 128, 128); const pt = new T.CanvasTexture(puff);
const spr = (x, y, z, s, col, op, add) => { const q = new T.Sprite(new T.SpriteMaterial({ map: pt, color: col, opacity: op, transparent: true, fog: false, depthWrite: false, blending: add ? T.AdditiveBlending : T.NormalBlending })); q.position.set(x, y, z); q.scale.set(s, s, 1); g.add(q); };
for (let i = 0; i < 9; i++) spr(-1.4 + i * .28, .92, -.22, .75, '#ff6a1c', .22, 1); for (let i = 0; i < 14; i++) spr(-.5 - i * .10 + Math.sin(i * 2.1) * .12, 1.2 + i * .16, -.3 - i * .03, .5 + i * .10, '#d9d2cc', .085 - i * .004);
for (let i = 0; i < 3; i++) m.step(.016); m.view(9); m.man().visible = false; document.getElementById('hud').style.display = 'none'; for (const i of ['card', 'sign', 'toast']) document.getElementById(i).style.display = 'none';
const at = (a, b, c) => new T.Vector3(a, b, c).applyAxisAngle(new T.Vector3(0, 1, 0), BR).add(new T.Vector3(BX, g0, BZ)); m.cam.position.copy(at(EYE)); m.cam.lookAt(at(AIM)); m.cam.fov = FOV; m.cam.updateProjectionMatrix(); m.cam.updateMatrixWorld(); m.render(); await new Promise(r => setTimeout(r, 700)); m.render();
