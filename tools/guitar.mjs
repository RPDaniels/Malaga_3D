// Background music: an original alegría in E major with a silencio in E minor. This file is the score: it writes every note as
// [time, midi, velocity, length, voice (0 inner and bass, 1 melody, 2 lower third), slurred]; nylon.py plays it with a recorded guitar.
// node tools/guitar.mjs score.json   (then python3 tools/nylon.py, see there)
import fs from 'fs';
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd();
const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }, midi = s => { const m = /^([a-g])(#?)(\d)$/.exec(s); if (!m) throw Error('note ' + s); return 12 * (+m[3] + 1) + PC[m[1]] + (m[2] ? 1 : 0); };
// chords as fingered on the guitar: bass strings first
const CH = { E: 'e2 b2 e3 g#3 b3 e4', E9: 'e2 b2 f#3 g#3 b3 e4', 'E/g': 'g#2 b2 e3 g#3 b3 e4', B7: 'b2 f#3 a3 d#4 f#4', B4: 'b2 f#3 a3 e4 f#4', 'B7/f': 'f#2 b2 d#3 a3 b3 f#4', A: 'a2 e3 a3 c#4 e4', A9: 'a2 e3 a3 b3 e4', Am: 'a2 e3 a3 c4 e4', 'C#m': 'c#3 g#3 b3 e4 g#4', 'G#7': 'g#2 d#3 f#3 c4 d#4', 'F#m': 'f#2 c#3 e3 a3 c#4', 'F#7': 'f#2 c#3 e3 a#3 c#4', Em: 'e2 b2 e3 g3 b3 e4', Em9: 'e2 b2 f#3 g3 b3 e4', D: 'd3 a3 d4 f#4', C: 'c3 e3 g3 b3 e4', G: 'g2 b2 d3 g3 b3', B7b: 'b2 d#3 a3 c4 f#4' };
for (const k in CH) CH[k] = CH[k].split(' ').map(midi);
// each compás: 12 beats, beat 0 is the "twelve"; accents 0 3 6 8 10. Harmony, then melody as note/length in beats ("~" ornament, "=" doubled a third or sixth below)
const BARS = {
  a1: ['E:0 B7:3 E9:10', 'r/.5 b4/.5 e5/.5 ~g#5/1.5 f#5/.5 e5/.5 d#5/1 c#5/1 d#5/.5 e5/.5 f#5/1 a4/.5 b4/.5 c#5/.5 d#5/.5 e5/2'],
  a2: ['E/g:0 A9:3 B7:6 E:10', 'r/.5 g#4/.5 b4/.5 ~e5/1.5 d#5/.5 c#5/1.5 b4/.5 a4/.5 b4/.5 a4/.5 g#4/.5 f#4/.5 a4/.5 c#5/.5 b4/.5 d#5/.5 e5/.5 b4/.5 g#4/1'],
  a3: ['E:0 B7:3 B7/f:6 E9:10', 'b5/1.5 a5/.5 g#5/1 ~f#5/1 g#5/.5 a5/.5 f#5/1 e5/.33333 d#5/.33333 c#5/.33334 b4/.33333 a4/.33333 g#4/.33334 f#4/.5 a4/.5 c#5/.5 d#5/.5 e5/2'],
  a4: ['A:0 E/g:3 B7:6 E:10', 'c#5/.5 e5/.5 a5/1 g#5/.5 e5/.5 g#5/1 f#5/.5 e5/.5 b4/1 a4/.25 b4/.25 c#5/.25 d#5/.25 e5/.25 f#5/.25 g#5/.25 a5/.25 f#5/.5 d#5/.5 c#5/.5 d#5/.5 ~e5/1 r/1'],
  a5: ['E:0 B4:3 B7:6 E9:10', 'r/.5 b4/.25 c#5/.25 e5/.5 ~g#5/1.25 a5/.25 g#5/.25 f#5/.75 e5/.5 d#5/.5 c#5/1 b4/.5 d#5/.25 e5/.25 f#5/.75 e5/.25 d#5/.5 c#5/.5 b4/.5 a4/.5 g#4/2'],
  b1: ['C#m:0 G#7:3 C#m:6 A9:8 C#m:10', 'r/.5 g#4/.5 c#5/.5 =e5/1.5 =d#5/.5 =c#5/.5 =c5/1 =d#5/1 =c#5/.5 e5/.5 =g#5/1.5 =f#5/.5 =e5/.5 =c#5/.5 g#4/2'],
  b2: ['A9:0 E/g:3 F#m:6 B7:8 E:10', 'r/.5 a4/.5 c#5/.5 =e5/1.5 =c#5/.5 =b4/.5 =e5/1.5 =g#4/.5 =a4/.5 =c#5/.5 =e5/1 =d#5/.5 =c#5/.5 =a4/.5 =f#4/.5 g#4/.5 b4/.5 e5/1'],
  b3: ['C#m:0 B7:3 A9:6 G#7:8 G#7:10', '~g#5/1.5 =f#5/.5 =e5/1 =f#5/1.5 =e5/.5 =d#5/1 =e5/1 =c#5/.5 =a4/.5 c5/.5 d#5/.5 f#5/.5 a5/.5 ~g#5/2'],
  b4: ['A:0 E/g:3 F#7:6 B7:8 E9:10', 'a5/.5 g#5/.5 e5/.5 c#5/1.5 b4/.5 e5/.5 g#5/1 =e5/1 a#4/.5 c#5/.5 e5/.5 g5/.5 f#5/.33333 d#5/.33333 b4/.33334 a4/.33333 c#5/.33333 d#5/.33334 e5/2'],
  // silencio: tremolo, held notes
  c1: ['Em:0 Em9:6', 'b4/3 e5/3 ~f#5/2 g5/2 f#5/1 e5/1'], c2: ['Am:0 D:6 D:10', 'e5/3 c5/3 a4/2 d5/2 f#5/2'], c3: ['G:0 C:6', 'g5/3 d5/2 e5/1 ~e5/2 g5/2 b4/2'], c4: ['B7:0 B7b:6', 'd#5/3 f#5/3 a5/2 g5/1 f#5/1 d#5/2'],
  c5: ['Em9:0 D:3 C:6 B7b:10', 'b5/3 a5/3 g5/2 e5/2 ~f#5/2'], c6: ['Am:0 Em:6', 'c5/2 e5/1 a5/3 g5/2 f#5/1 e5/1 b4/2'], c7: ['C:0 G:3 F#m:6 B7:8', 'g5/2 e5/1 d5/2 b4/1 c#5/1 e5/1 d#5/2 f#5/2'], c8: ['B7:0 E9:6', 'a5/2 f#5/2 d#5/2 e5/3 g#5/3'],
  // compás played on chords, between falsetas
  k1: ['E:0 B7:3 E9:10', ''], k2: ['A9:0 E/g:3 B4:6 B7:8 E:10', ''],
  // arpeggio falseta: the thumb sings
  d1: ['E9:0 A9:3 B7:6 E:10', 'e3/1 g#3/1 b3/1 c#4/1.5 b3/.5 a3/1 f#3/1 a3/1 d#3/1 f#3/1 e3/2'], d2: ['C#m:0 A9:3 F#m:6 B7:8 E9:10', 'g#3/1.5 e3/.5 c#3/1 e3/1 c#4/2 a3/1 f#3/1 b2/1 d#3/1 e3/2'],
  z1: ['A9:0 Am:3 E/g:6 E:10', 'c#5/1 e5/1 a5/1 c5/1 e5/1 a5/1 ~g#5/2 e5/1 b4/1 g#4/2'], z2: ['F#m:0 B4:3 B7:6 E9:9', 'a4/1 c#5/1 e5/1 f#5/2 e5/1 d#5/1 c#5/1 d#5/1 e5/3'],
};
// order: [compás, style, beats per minute, loudness]
const S = [['z1', 'free', 74, .7], ['z2', 'free', 72, .7], ['k1', 'arp', 104, .7]];
const add = (l, st, bpm, v) => l.split(' ').forEach(b => S.push([b, st, bpm, v])); add('a1 a2 a1 a3 a5 a4', 'fal', 110, .85); add('k1', 'ras', 112, .8); add('b1 b2 b1 b4', 'fal', 110, .85); add('k1', 'ras', 112, .8); add('d1 d2', 'thumb', 108, .8); add('d1 d2', 'thumb', 108, .85);
add('c1 c2 c3 c4 c5 c6 c7 c8', 'trem', 92, .8); add('k1', 'arp', 100, .7); add('a1 a5 a3 a4', 'fal', 112, .9); add('b3 b4', 'fal', 110, .9); add('k2', 'ras', 114, .85); add('a5', 'fal', 100, .75); S.push(['z1', 'free', 78, .7], ['z2', 'end', 66, .62]);
const E = []; let t = .6; const marks = []; 
const note = (T, m, v, L, br, pan, vo = 0, sl = 0) => E.push([T, m, v, L, vo, sl]);
const MAJ = [0, 2, 4, 5, 7, 9, 11], scale = m => [1, 3, 4, 6, 8, 9, 11, 0].includes(m % 12), below = (m, ch) => { for (let q = m - 3; q >= m - 9; q--) if (ch.some(c => c % 12 === q % 12)) return q; let q = m - 3; while (!scale(q)) q--; return q; };
S.forEach(([name, st, bpm, V], si) => {
  const [hs, ms] = BARS[name], H = hs.split(' ').map(h => { const i = h.lastIndexOf(':'); if (!CH[h.slice(0, i)]) throw Error(h); return [+h.slice(i + 1), CH[h.slice(0, i)]]; }), at = b => { let c = H[0][1]; for (const [s, k] of H) if (s <= b + .001) c = k; return c; };
  const M = []; let b = 0; for (const q of ms ? ms.split(' ') : []) { const m = /^([~=]?)([a-g]#?\d|r)\/([\d.]+)$/.exec(q); if (!m) throw Error(name + ' ' + q); if (m[2] !== 'r') M.push([b, midi(m[2]), +m[3], m[1]]); b += +m[3]; } if (ms && Math.abs(b - 12) > .01) throw Error(`${name} lasts ${b}`);
  // beat → time, with breathing at the close and in the free passages
  const free = st === 'free' || st === 'end', len = i => 60 / bpm * (free ? 1 + .16 * Math.sin(i * .9) + (i > 8.9 ? .35 : 0) + (st === 'end' ? i * .055 : 0) : 1 + (i >= 10 && S[si + 1] && S[si + 1][1] !== st ? .1 : 0) + .012 * Math.sin(i * 1.7 + si)); const T = [t]; for (let i = 0; i < 12; i++) T.push(T[i] + len(i)); const tm = x => { const i = Math.min(11, Math.floor(x)); return T[i] + (T[i + 1] - T[i]) * (x - i); }, hum = () => rr(-.006, .008); marks.push([+t.toFixed(1), name, st]);
  const acc = x => [0, 3, 6, 8, 10].includes(Math.round(x * 100) / 100) ? 1 : x % 1 < .01 ? .82 : .7;
  const strum = (x, ch, v, up, sp = .016) => { const L = up ? [...ch].reverse().slice(0, 4) : ch; L.forEach((m, i) => note(tm(x) + i * sp + hum() * .3, m, v * (.75 + .25 * rnd()), 1.6, .55, .12)); };
  if (st === 'trem') { // thumb on the beat, three plucks of the same note after it
    for (const [s, m, d, o] of M) for (let x = s; x < s + d - .01; x += .5) { const ch = at(x), i = Math.round(x * 2), bass = i % 6 === 0 ? ch[0] : ch[1 + (i * 2 + (i >> 2)) % Math.min(3, ch.length - 1)]; note(tm(x) + hum(), bass, V * (i % 6 === 0 ? .72 : .42), 2.4, .35, -.12); const q = (tm(x + .499) - tm(x)) / 4, sw = .8 + .2 * Math.sin((x - s) / d * 3.1); for (let j = 1; j < 4; j++) note(tm(x) + q * j + hum() * .4, m, V * sw * [0, .4, .43, .5][j], j === 3 ? .5 : .22, .3, .1, 1); if (o === '~' && x === s) note(tm(x) + q * .5, m + 1, V * .3, .1, .4, .1, 1); }
  } else if (st === 'thumb') { for (const [s, m, d] of M) note(tm(s) + hum(), m, V * .85 * acc(s), 60 / bpm * d * 1.05, .5, -.05, 1); for (let x = 0; x < 11.4; x += 1 / 3) { const i = Math.round(x * 3); if (i % 3 === 0) continue; const ch = at(x), top = [ch[ch.length - 1], ch[ch.length - 1] + 12 > 78 ? 71 : 64 + (i % 2) * 7]; note(tm(x) + hum(), i % 3 === 1 ? ch[ch.length - 2] : ch[ch.length - 1], V * .4, 1.3, .45, .15); if (i % 9 === 5) note(tm(x) + .012, top[1], V * .3, 1.4, .45, .18); }
  } else if (!M.length) { // compás alone
    for (let x = 0; x < 12; x += .5) { const ch = at(x), i = x * 2, A = [0, 6, 12, 16, 20].includes(i); if (st === 'ras') { if (A) { strum(x, ch, V * .62, false, .013); if (i === 6 || i === 16) for (let j = 0; j < 3; j++) strum(x + .5 + j / 6, ch.slice(-4), V * (.3 + j * .05), j % 2 === 1, .006); } else if (x % 1 && ![17, 13, 7, 21, 23].includes(i)) strum(x, ch, V * .26, true, .01); else if (x % 1 === 0 && x < 11) note(tm(x) + hum(), ch[(i / 2) % 2], V * .45, 1, .35, -.1); } else if (x < 10.6) { const o = [0, 2, 3, 4, 3, 2][i % 6]; note(tm(x) + hum(), ch[Math.min(o, ch.length - 1)], V * (i % 6 ? .45 : .7), 2.2, .45, 0); if (i % 6 === 3) note(tm(x) + .015, ch[ch.length - 1] + (ch[ch.length - 1] < 65 ? 7 : 0), V * .4, 2, .45, .1); } }
  } else { // falseta: melody over thumb and inner voices
    for (const [s, m, d, o] of M) { const T0 = tm(s) + hum(), D = tm(Math.min(12, s + d)) - tm(s), v = V * (.72 + .28 * acc(s)) * (.9 + (m - 64) * .008); if (o === '~') { const up = scale(m + 2) ? 2 : 1; note(T0, m, v * .8, .09, .55, .06, 1); note(T0 + .075, m + up, v * .7, .08, .35, .06, 1, 1); note(T0 + .15, m, v * .8, D * 1.05, .5, .06, 1, 1); } else note(T0, m, v, D * (d > .9 ? 1.25 : 1.02), 0, 0, 1, d < .3 && s % .5 > .1 ? 1 : 0); if (o === '=') note(T0 + .007, below(m, at(s)), v * .62, D * 1.05, .45, -.04, 2); }
    for (const x of free ? [0, 3, 6, 10] : [0, 3, 6, 8, 10]) { const ch = at(x); note(tm(x) + hum() - .004, ch[0], V * .7 * (x === 0 ? 1 : .85), free ? 3 : 1.9, .38, -.12); if (free) ch.slice(1).forEach((c, i) => note(tm(x) + .05 * (i + 1), c, V * .4, 3, .42, -.05)); }
    if (!free) for (let x = .5; x < 11.6; x += .5) { const busy = M.some(q => Math.abs(q[0] - x) < .13), ch = at(x), i = x * 2; if (busy && i % 4 !== 3) continue; if ([6, 12, 16, 20].includes(i)) continue; note(tm(x) + hum(), ch[1 + (i * 3 + (i >> 2)) % (Math.min(4, ch.length) - 1)], V * .33, 1.3, .4, -.08); }
    if (st === 'end') { [40, 47, 52, 56, 59, 64, 68, 76].forEach((m, i) => note(T[12] + .25 + i * .085, m, .5 - i * .02, 7, .42, (i - 3) * .05)); t += 6; }
  }
  t = T[12] + (st === 'end' ? 6 : 0);
});
// a voice is cut by its next note, as a finger leaves the string
for (const vo of [1, 2]) { const V = E.filter(e => e[4] === vo).sort((a, b) => a[0] - b[0]); V.forEach((e, i) => { const q = V[i + 1]; if (q && Math.abs(q[1] - e[1]) < 5) e[3] = Math.min(e[3], Math.max(.05, q[0] - e[0] + .01)); }); }
// what still rings a semitone away from a new note is damped
E.sort((a, b) => a[0] - b[0]); E.forEach((e, i) => { for (let j = i + 1; j < E.length && E[j][0] < e[0] + e[3]; j++) if (Math.abs(E[j][1] - e[1]) === 1 && E[j][0] > e[0] + .12 && E[j][3] > .15) { e[3] = E[j][0] - e[0] + .02; break; } });
console.error('notes', E.length, marks.map(m => m.join(' ')).join(' | ')); fs.writeFileSync(process.argv[2], JSON.stringify(E.map(e => e.map(x => +x.toFixed(4)))));
