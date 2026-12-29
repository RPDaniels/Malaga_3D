// The street finder of the map: type a name, pick one, and off you go. Accents, capitals, abbreviations and small slips do not matter
import { BOX } from './core.js';
import { PLACES } from './places.js';
import { SITIOS } from './sitios.js';
const $ = id => document.getElementById(id), plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const KIND = { c: 'calle', cl: 'calle', av: 'avenida', avd: 'avenida', avda: 'avenida', pza: 'plaza', pl: 'plaza', plz: 'plaza', pso: 'paseo', pje: 'pasaje', psje: 'pasaje', cjon: 'callejon', gta: 'glorieta' };
const TYPE = /^(calle|avenida|plaza|plazuela|plazoleta|paseo|pasaje|callejon|camino|carril|carrera|glorieta|pasillo|puente|subida|travesia|jardin|jardines|parque)$/, SMALL = /^(de|del|la|las|los|el|y|a)$/;
const ALSO = { larios: 'Calle Marqués de Larios' }; // the full name of a place of the map
// does the start of word w spell q with at most n slips?
const near = (q, w, n) => { let r = Array.from({ length: w.length + 1 }, (_, i) => i); for (let i = 1; i <= q.length; i++) { const p = r; r = [i]; for (let j = 1; j <= w.length; j++) r[j] = Math.min(p[j] + 1, r[j - 1] + 1, p[j - 1] + (q[i - 1] !== w[j - 1])); if (Math.min(...r) > n) return 0; } return r.some((v, j) => v <= n && j >= q.length - n); };

export class Finder {
  // go(entry) travels; the list holds the places of the map, the squares and gardens, and every street with a name
  constructor(S, go) {
    this.S = S; this.go = go; const m = new Map(), add = (n, o) => { const k = plain(n); if (k && !m.has(k)) m.set(k, { n, ...o }); return m.get(k); }, inside = ([x, z]) => x > BOX.x0 + 25 && x < BOX.x1 - 25 && z > BOX.z0 + 25 && z < BOX.z1 - 25;
    for (const p of PLACES) add(p.n, { place: p, also: ALSO[p.id] });
    const skip = new Set([plain(ALSO.larios)]); for (const l of [...S.lines, ...S.walk.lines]) if (l.name && !skip.has(plain(l.name)) && l.pts.some(inside)) { const e = add(l.name, { ls: [], len: 0 }); if (e.ls) { e.ls.push(l); e.len += l.len; } }
    for (const [n, x, z] of SITIOS) add(n, { x, z });
    this.all = [...m.values()].map(e => { const w = plain(e.n).split(' '), core = w.filter((t, i) => !(i === 0 && TYPE.test(t)) && !SMALL.test(t)); return { ...e, w, core: core.join(' '), first: core[0], more: e.also ? plain(e.also).split(' ') : [] }; });
    this.wire();
  }
  find(text, max = 8) {
    let q = plain(text.replace(/(^|\s)c\s*\//gi, '$1calle ').replace(/(^|\s)p\s*º/gi, '$1paseo ')).split(' ').filter(Boolean); if (!q.length) return [];
    q = q.map((t, i) => i === 0 && q.length > 1 && KIND[t] || t); const big = q.filter(t => !SMALL.test(t)); if (big.length) q = big; const last = q[q.length - 1]; if (q.length > 1 && /^\d+$/.test(last)) q.pop(); // the game has no house numbers
    const run = (q, slips) => { const a = [], c = q.filter((t, i) => i || !TYPE.test(t)).join(' '); for (const e of this.all) { let bad = 0; const hit = w => q.every(t => w.some(v => v.startsWith(t)) || slips && t.length > 3 && w.some(v => near(t, v, t.length > 6 ? 2 : 1)) && ++bad); if (!hit(e.w) && !(e.more.length && (bad = 0, hit(e.more)))) continue;
      a.push([(c && e.core === c ? 0 : c && e.core.startsWith(c) ? 2 : c && e.first?.startsWith(c.split(' ')[0]) ? 4 : 6) + bad * 3 - (e.place ? 1 : 0) - (e.len || 60) / ((e.len || 60) + 1000), e]); } return a.sort((a, b) => a[0] - b[0]).slice(0, max).map(v => v[1]); };
    const bare = q.filter((t, i) => i || !TYPE.test(t)); for (const s of [0, 1]) for (const k of bare.length && bare.length < q.length ? [q, bare] : [q]) { const r = run(k, s); if (r.length) return r; } return [];
  }
  // where to stand in a street: near its middle, off the roadway, where the sign will show its name; and looking along it
  spot(e, free) {
    const S = this.S, W = S.walk, c = [], tn = e.ls.find(l => l.tun); if (tn) { const [x, z, dx, dz] = S.at(tn, 0), c = [x - dx * 9, z - dz * 9], p = free(...c); return p && { p, c, a: Math.atan2(x + dx * 9 - p[0], z + dz * 9 - p[2]) }; } // a tunnel is seen from its mouth
     let sx = 0, sz = 0, sl = 0; for (const l of e.ls) for (let d = Math.min(4, l.len / 2); d <= l.len; d += 6) { const [x, z, dx, dz] = S.at(l, d); if (x > BOX.x0 + 22 && x < BOX.x1 - 22 && z > BOX.z0 + 22 && z < BOX.z1 - 22) { c.push([x, z, Math.atan2(dx, dz)]); sx += x; sz += z; sl++; } } if (!sl) return null; sx /= sl; sz /= sl;
    c.sort((a, b) => Math.hypot(a[0] - sx, a[1] - sz) - Math.hypot(b[0] - sx, b[1] - sz)); let best = null; const step = Math.max(1, c.length / 24);
    for (let i = 0; i < c.length; i += step) { const [x, z, a] = c[i | 0]; let X = x, Z = z; if (W.road(x, z)) { let bd = 26; for (const l of W.near(x, z, l => l.rank)) for (let d = 0; d <= l.len; d += 2) { const p = S.at(l, d), h = Math.hypot(p[0] - x, p[1] - z); if (h < bd && !W.road(p[0], p[1])) { bd = h; X = p[0]; Z = p[1]; } } }
      const p = free(X, Z); if (!p) continue; const far = Math.hypot(p[0] - x, p[2] - z), bad = (S.street(p[0], p[2], p[1]) === e.n ? 0 : 40) + (W.road(p[0], p[2]) ? 20 : 0) + far; if (!best || bad < best.bad) best = { bad, p, a, c: [x, z] }; if (bad < 14) break; } return best;
  }
  wire() {
    const q = $('mq'), ul = $('ml'); this.on = -1; this.hits = [];
    const mark = i => { this.on = i; [...ul.children].forEach((b, k) => b.setAttribute('aria-selected', k === i)); ul.children[i]?.scrollIntoView({ block: 'nearest' }); i >= 0 && this.hits.length ? q.setAttribute('aria-activedescendant', 'mo' + i) : q.removeAttribute('aria-activedescendant'); };
    const pick = i => { const e = this.hits[i]; if (!e) return; this.go(e); };
    const list = () => { this.hits = this.find(q.value); ul.replaceChildren(...this.hits.map((e, i) => { const b = document.createElement('li'); b.id = 'mo' + i; b.setAttribute('role', 'option'); b.textContent = e.n; if (e.also) { const s = document.createElement('small'); s.textContent = e.also; b.append(s); } b.onclick = () => pick(i); return b; })); const none = !this.hits.length && plain(q.value); if (none) { const b = document.createElement('li'); b.className = 'none'; b.textContent = 'No encuentro ese nombre en el mapa. Prueba con menos letras.'; ul.append(b); } ul.hidden = !ul.children.length; q.setAttribute('aria-expanded', !ul.hidden); mark(this.hits.length ? 0 : -1); };
    q.oninput = list; $('mf').onsubmit = e => { e.preventDefault(); pick(Math.max(0, this.on)); };
    // while typing, letters are letters: none of the keys of the game
    q.onkeydown = e => { if (e.key === 'Escape' && !q.value) return; e.stopPropagation(); const n = this.hits.length; if (e.key === 'Escape') { e.preventDefault(); this.clear(); } else if (n && /^Arrow(Up|Down)$/.test(e.key)) { e.preventDefault(); mark((this.on + (e.key === 'ArrowDown' ? 1 : n - 1)) % n); } else if (e.repeat && this.held) e.preventDefault(); if (!e.repeat) this.held = false; };
  }
  clear() { $('mq').value = ''; $('ml').hidden = true; $('ml').replaceChildren(); this.hits = []; this.on = -1; $('mq').setAttribute('aria-expanded', false); $('mq').removeAttribute('aria-activedescendant'); }
  open(type) { this.clear(); this.held = true; if (type) $('mq').focus({ preventScroll: true }); } // held: a key still down from walking does not write
}
