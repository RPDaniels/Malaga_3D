// Teatro del Soho, in Calle Córdoba: a box of perforated bronze hung on a brick block of flats, a white window of seven fins and a red canopy
import { T, LITE } from './core.js';
import { BRICK, win, block, on, glass, rnd } from './heroes.js';
export const tsohoSites = [['tsoho', 10, [[-529.8, 290.7], [-495.6, 279.4], [-493, 287.6], [-518, 295.6], [-511.4, 315.9], [-520.7, 319]]], ['tsojog', 1, [[-526, 303], [-522.7, 313], [-524.6, 313.4], [-527.6, 303.4]]]]; // the second is a sliver that the box covers
const BZ = '#85635b', RED = '#cf2620', W = '#f4f2ee', GL = '#25282b', SO = '#2f7fc4', GR = '#3f9a45', RD = '#d8342c', YE = '#e2ac35';
const tube = (K, p, x, y, z, s, r, col, em, closed = false) => K.geo(new T.TubeGeometry(new T.CatmullRomCurve3(p.map(([a, b, c = 0]) => new T.Vector3(a * s, b * s, c * s)), closed, 'centripetal'), LITE ? 14 : 36, r * s, LITE ? 4 : 7, closed), col, em, x, y, z);
const loop = (a, b, t = 0, n = 10) => [...Array(n)].map((_, i) => { const q = i / n * 6.2832, u = Math.cos(q) * a, v = Math.sin(q) * b; return [.45 + u * Math.cos(t) - v * Math.sin(t), .5 + u * Math.sin(t) + v * Math.cos(t), .05 * Math.sin(q * 2)]; });
function logo(K, x, y, z, s, em) { // the four painted letters, each with its own hand, and the lines below
  tube(K, [[.72, .84], [.45, 1], [.12, .82], [.24, .58], [.6, .44], [.68, .16], [.34, 0], [0, .1]], x, y, z, s, .085, SO, em); tube(K, [[.66, .74, .05], [.42, .88, .05], [.24, .76, .05]], x, y, z, s, .04, SO, em);
  tube(K, loop(.40, .42), x + .98 * s, y, z, s, .11, GR, em, true); tube(K, loop(.47, .36, .5), x + .98 * s, y, z, s, .03, GR, em, true);
  tube(K, [[.05, 1.02], [.12, .5], [.08, -.04]], x + 2.02 * s, y, z, s, .08, RD, em); tube(K, [[.68, .98], [.62, .5], [.72, -.02]], x + 2.02 * s, y, z, s, .08, RD, em); tube(K, [[.0, .5], [.4, .56], [.82, .48]], x + 2.02 * s, y, z, s, .055, RD, em);
  for (const [a, b, t, r] of [[.46, .40, 0, .045], [.52, .33, .7, .028], [.40, .50, -.4, .028]]) tube(K, loop(a, b, t), x + 3.02 * s, y, z, s, r, YE, em, true); tube(K, [[.1, 1.1], [.7, .5], [1.1, .05]], x + 3.02 * s, y, z, s, .025, YE, em);
}
const star = (K, x, y, z, s, em) => { for (const [a, l] of [[.3, .55], [1.6, .5], [2.75, .55], [4.05, .5], [5.35, .55]]) K.geo(new T.ConeGeometry(.15 * s, l * s, 4), '#1f8fd0', em, x + Math.cos(a) * l * s / 2, y + Math.sin(a) * l * s / 2, z, 0, 0, a - Math.PI / 2); };
// bronze sheet: panels with seams and drops of every size, denser in waves
function sheet(K, x, y, z, w, h, s, ry = 0) {
  K.push(x, y, z, ry); const st = LITE ? .52 : .29, nx = Math.max(1, Math.round(w / st)), ny = Math.round(h / st), px = Math.max(1, Math.round(w / 1.5)); for (let i = 1; i < px; i++) K.box(-w / 2 + i * w / px, 0, .005, .035, h, .02, '#42292a'); for (let j = 1; j < h / 2.35; j++) K.box(0, j * 2.35, .005, w, .035, .02, '#42292a');
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = rnd(i + s, j), b = rnd(j + s, i + 5), u = (i + .5 + (a - .5) * .5) * st - w / 2, v = (j + .5 + (b - .5) * .5) * st, d = .5 + .5 * Math.sin((u + x) * .9 + 1.7 * Math.sin((v + y) * .55 + s)); const r = (.03 + .085 * d * rnd(a * 90, b * 70)) * (LITE ? 1.5 : 1); if (r < .045 || Math.abs(u) > w / 2 - r || v > h - r) continue; K.geo(new T.CircleGeometry(r, LITE ? 5 : 7), '#1a0f0f', 0, u, v, .02); }
  K.pop();
}
const bill = (K, x, y, z, w, h, s) => { const c = [['#2a1230', '#ff5fa2', '#ffd1e6'], ['#10253a', '#ffb52e', '#ffe9b8'], ['#3a1012', '#ff6a45', '#ffe0d2'], ['#0f2a24', '#56d6a4', '#d8fff0']][s % 4]; K.box(x, y, z, w, h, .06, '#121214'); K.box(x, y + .06, z + .035, w - .12, h - .12, .02, c[0], 0, .25); K.geo(new T.CircleGeometry(w * .33, 24), c[1], .7, x, y + h * .56, z + .05); K.geo(new T.CircleGeometry(w * .27, 24), c[0], .2, x, y + h * .56, z + .055); K.ball(x, y + h * .64, z + .05, w * .075, c[2], .5); K.geo(new T.ConeGeometry(w * .14, h * .22, 12), c[2], .5, x, y + h * .5, z + .05); K.text(['MÚSICA', 'TEATRO', 'DANZA', 'ESTRENO'][s % 4], x, y + h * .15, z + .06, h * .1, c[2], { em: .7, w: w * .7 }); K.box(x, y + h * .09, z + .05, w * .6, .03, .01, c[1], 0, .6); };
export const tsoho = {
  tsojog() {},
  tsoho(K, S, h) {
    const gh = 4.9, H = 32.6, y = h.y; h.H = H; const west = e => e.nx < -.8 && e.L > 25, X0 = -5.15, X1 = 13.85, CX = 4.35, top = 14.7;
    const enclose = (K, x, Y, w, fh, d, s) => { K.box(x, Y - .22, d / 2, w, .24, d, W); K.box(x, Y, d - .05, w, .95, .1, s % 3 ? W : '#d9d5cb'); if (s % 3) { K.box(x, Y + .95, d - .08, w, fh - 1.3, .05, '#ffffff', 0, glass(x, Y)); const n = Math.round(w / .85); for (let i = 0; i <= n; i++) K.box(x - w / 2 + i * w / n, Y + .95, d - .04, .06, fh - 1.3, .07, W); K.box(x, Y + .95 + (fh - 1.3) * .55, d - .04, w, .05, .06, W); for (const q of [-1, 1]) K.box(x + q * w / 2, Y, d / 2, .06, fh - .3, d, W); } else { K.box(x, Y + .1, .03, w - .4, fh - .7, .05, '#ffffff', 0, glass(x, Y + 1)); K.box(x, Y + 1.0, d - .04, w, .05, .08, '#3b3f42'); } };
    block(K, S, h, { gh, fl: 10, wall: '#ab7351', em: BRICK, trim: '#e6e0d4', base: '#8b857c', sock: .5, par: .9, cap: 1, bay: 3.3, top: '#a9a196',
      win: (K, X, Y, c, fh, f, i, n, e, L) => { if (west(e)) { if (X > X0 - 1.6) { if (Y > top - 1 && X < X1 && i % 1 === 0) { if (X - c / 2 > X0 - 1.7 && X + c / 2 < X1 + 1.2) enclose(K, X, Y + .2, c, fh, 1.35, f * 5 + (i >> 1)); } return; } if (X < -L / 2 + c) { enclose(K, X, Y + .1, c, fh, 1.1, f + 1); return; } } else if (e.nz < -.8 && X > L / 2 - c * 2) { enclose(K, X, Y + .1, c, fh, 1.1, f + 1); return; } win(K, X, Y + 1, 1.25, 1.35, { fr: '#e8e4da', n: 2, trim: '#c9a888' }); },
      ground: (K, X, c, gh, i, n, e) => { if (west(e) || !(e.nz < -.8)) return; K.box(X, .1, .03, c - .5, 3.3, .08, '#dedbd3'); } });
    for (const e of h.E.filter(e => west(e) || e.nz < -.8 && e.L > 15)) on(K, e, y, L => { // the red canopy runs round the corner
      const w = west(e) ? L + .2 : 19, x = west(e) ? 0 : L / 2 - 7.4; K.box(x, 4.42, 1.05, w, .4, 2.1, RED, 0, .25); K.box(x, 4.38, 1.03, w - .1, .05, 2, '#f7f4ec', 0, .4); K.box(x, 4.82, 1.0, w, .05, 2, '#8e1c18');
      if (!west(e)) { K.text('HOTEL ALAMEDA', L / 2 - 6, 4.87, 1.95, .5, '#d9d5cc', { em: .6, w: 4.6 }); return; } });
    const E = h.E.find(west); if (!E) return; on(K, E, y, L => {
      const G0 = 4.87, D = 1.45, fw = 10.4, fy = 11.75, a = CX - fw / 2, b = CX + fw / 2; // the box, open in the middle for the window
      const slab = (x0, x1, y0, y1) => K.box((x0 + x1) / 2, y0, D / 2, x1 - x0, y1 - y0, D, BZ); slab(X0, a, G0, top); slab(b, X1, G0, top); slab(a, b, fy, top); sheet(K, (X0 + a) / 2, G0, D, a - X0, top - G0, 1); sheet(K, (b + X1) / 2, G0, D, X1 - b, top - G0, 2); sheet(K, CX, fy, D, fw, top - fy, 3); sheet(K, X0, G0, D / 2, D, top - G0, 4, -Math.PI / 2); sheet(K, X1, G0, D / 2, D, top - G0, 5, Math.PI / 2);
      // white frame, seven fins and the tall panes behind them
      K.box(CX, G0, .12, fw, fy - G0, .1, '#e9e3d4', 0, .35); const z = D + .08; for (const s of [-1, 1]) K.box(CX + s * (fw / 2 - .28), G0, z / 2 + .12, .56, fy - G0, z, W, 0, .25); K.box(CX, fy - .5, z / 2 + .12, fw, .5, z, W, 0, .25); K.box(CX, G0, z / 2 + .1, fw, .28, z, W, 0, .25);
      const iw = fw - 1.12, c = iw / 6; for (let i = 0; i < 6; i++) { const x = CX - iw / 2 + (i + .5) * c; K.box(x, G0 + .28, .62, c, 6.1, .05, '#ffffff', 0, -2.95 + .02 * i); for (const v of [.28, 2.35, 3.15, 5.0, 6.05]) K.box(x, G0 + v, .67, c, .07, .08, GL); K.box(x, G0 + 2.42, .68, c, .72, .06, '#efe9dc', 0, .5); if (i) K.box(x - c / 2, G0 + .28, .98, .36, 6.1, .95, W, 0, .25); }
      logo(K, 3.3, 5.32, 1.98, 1.42, .75); star(K, 9.95, 5.55, 1.98, .85, .7); K.text('CaixaBank', 11.95, 5.27, 2.0, .62, '#f4f2ee', { font: '700 92px Arial,sans-serif', em: .7, w: 2.9 }); K.box(6.2, 4.87, 1.9, 6.3, .34, .04, '#f4f2ee', 0, .3); K.text('TEATRO  MÚSICA  DANZA  MÁLAGA', 6.2, 4.91, 1.93, .26, '#17191c', { em: .1, w: 5.9 });
      // ground floor: white walls, the glass foyer, steps and posters
      for (const [x, w] of [[-5.45, 8.5], [12.4, 4.9]]) K.box(x, 0, .1, w, 4.4, .2, W, 0, .2); logo(K, -8.9, 3.3, .3, .72, .3); star(K, -5.35, 3.45, .3, .4, .3); K.text('CaixaBank', -4.3, 3.28, .24, .3, '#17191c', { w: 1.45 }); K.text('TEATRO  MÚSICA  DANZA  MÁLAGA', -7.3, 2.93, .24, .17, '#17191c', { w: 3.2 });
      K.box(-5.3, .05, .2, 2.2, 2.6, .1, GL); for (const s of [-1, 1]) K.box(-5.3 + s * .52, .12, .27, .94, 2.44, .03, '#ffffff', 0, -2.9); bill(K, -8.2, .35, .24, 1.7, 2.3, 2); bill(K, -2.55, .35, .24, 2, 2.45, 1);
      const f0 = -1.2, f1 = 9.95, fm = (f0 + f1) / 2, n = 6, q = (f1 - f0) / n; K.box(fm, .5, .06, f1 - f0, 3.9, .1, '#c9ae72', 0, .6); for (let i = 0; i < 46; i++) K.box(f0 + .3 + rnd(i) * (f1 - f0 - .6), 1.5 + rnd(i, 4) * 1.6, .125, .1 + .35 * rnd(i, 8), .06, .02, '#fff0c4', 0, 1.2); // golden wall of the foyer
      for (let i = 0; i < n; i++) { const x = f0 + (i + .5) * q; if (i === 1 || i === 3 || i === 5) bill(K, x, .75, .5, q - .35, 2.9, (i >> 1) + 1); else K.box(x, .55, .46, q - .08, 3.75, .03, '#ffffff', 0, -2.96); } for (let i = 0; i <= n; i++) K.box(f0 + i * q, .5, .5, .07, 3.9, .1, GL); for (const v of [.5, 3.0, 4.3]) K.box(fm, v, .5, f1 - f0, .07, .1, GL);
      for (let i = 0; i < 4; i++) K.box(fm, -.4, .3 + (.95 + i * .32) / 2, f1 - f0 + .1, .9 - i * .125, .95 + i * .32, i % 2 ? '#e2dfd6' : '#efece4'); for (const x of [f0 + 1.9, f1 - 1.9]) { K.bar([x, .5, .7], [x, 1.4, .7], .02, '#8d9194'); K.bar([x, 0, 1.85], [x, .95, 1.85], .02, '#8d9194'); K.bar([x, 1.4, .7], [x, .95, 1.85], .025, '#8d9194'); }
      bill(K, 12.2, .4, .24, 2.7, 3.2, 0); for (let i = 0; i < 14; i++) K.geo(new T.CylinderGeometry(.09, .09, .03, 10), '#fff6dc', 1.6, -13.8 + i * 2.1, 4.365, 1.3);
    });
  }
};
