// Portraits: ordinary old-town buildings whose fronts follow street photographs instead of the generic rules.
// One row of numbers per building, read by the façade shader (city.js) and by the relief (dressing.js), so paint and ironwork agree.
import { T } from './core.js';
// building in the map: [length of the front it describes, bays, wall, lower storeys, how many of them, shutters (0 none), how many are open,
// storeys from the first floor up, last one repeated before a final attic, extras]. Bays count from the left as seen from the street.
// storeys: m wide window, n wide window with a low rail, w window, b french window with its balcony, L one long balcony, a attic
// extras: br bays faced in brick (1 all), mi glazed bays and mf their storeys, fr frames (0 dark, 1 wood, 2 white), t the street's rules for shops
const ROWS = {
  // Larios
  5733: [48, 15, '#d2d2bf', '#e6dcc6', 2, '#66756a', .95, 'nbba', { br: [4, 5, 6, 7, 8, 9, 10], fr: 2, t: 1 }],
  5725: [36.6, 11, '#f0e3c6', '#e3d6bb', 2, '#6b4630', .9, 'mLba', { fr: 1, t: 1 }],
  5459: [34.8, 11, '#efdfba', '#e2cdb6', 2, '#6d4a34', .9, 'nbba', { br: [4, 5, 6, 7, 8, 9, 10], mi: [3], fr: 2, t: 1 }],
  5724: [24.4, 8, '#f0d9cb', '#cfc8ba', 2, '#6a4433', .95, 'mLba', { fr: 2, t: 1 }],
  5429: [24.2, 7, '#eee1c4', '#e8dcc2', 1, '#2f4a3a', .95, 'nbb', { br: [0, 1, 2], mi: [6], fr: 2, t: 1 }],
  5470: [23.4, 7, '#ecd4bd', '#e2d8c4', 1, '#cbbfa8', .85, 'nbb', { mi: [3], fr: 2, t: 1 }],
  6856: [22.9, 7, '#f0dcae', '#efeade', 1, '#80705c', .9, 'bLba', { mi: [3, 4], fr: 2, t: 1 }],
  5484: [21.5, 7, '#e9cf9c', '#d6cebf', 2, '#3f4445', .95, 'mLba', { br: [0, 1, 2, 3, 4], mi: [5, 6], fr: 2, t: 1 }],
  6875: [20.3, 6, '#f1e6cf', '#e6dcc8', 2, '#5b4a3a', .8, 'nbba', { br: [1, 2, 3, 4], mi: [0, 5], fr: 2, t: 1 }],
  5493: [18.9, 6, '#dad4d6', '#ece2cc', 1, '#cfc9bd', .9, 'bLbba', { fr: 1, t: 1 }],
  5435: [17.4, 5, '#c2cbcd', '#e3d4b4', 1, '#6a4a34', .9, 'bLba', { mi: [2], fr: 2, t: 1 }],
  5465: [11, 3, '#ecd8b4', '#e2d8c4', 2, '#6b5038', .9, 'nbba', { fr: 2, t: 1 }],
  // plaza de la Merced
  6505: [33.3, 11, '#f1ebdc', '#dcd6c8', 1, 0, 0, 'Lbb', { mi: [1, 9], fr: 2, t: 3 }],
  7645: [24.4, 7, '#efe4c4', '#e6dcc0', 1, 0, 0, 'wLbbbb', { fr: 1, t: 3 }],
  6545: [20.8, 6, '#ead2b2', '#dccaae', 1, '#4b4d4a', 1, 'bww', { fr: 0, t: 3 }],
  6558: [16.7, 5, '#eedfbb', '#e9dcbd', 1, 0, 0, 'bbb', { mi: [2], mf: [2, 3], fr: 2, t: 3 }],
  6553: [15.9, 5, '#eedfbb', '#e9dcbd', 1, 0, 0, 'bb', { mi: [2], mf: [2, 2], fr: 2, t: 3 }],
  7655: [15.2, 5, '#f3e6c2', '#ead7a8', 1, '#24493a', 1, 'bbba', { fr: 2, t: 3 }],
  7654: [14.9, 5, '#f3e6c2', '#ead7a8', 1, '#24493a', 1, 'bbba', { fr: 2, t: 3 }],
  6549: [13.6, 4, '#f2deb6', '#ece0bd', 1, '#3f6b55', 1, 'bb', { mi: [0], fr: 2, t: 3 }],
  // Molina Lario, Santa María, San Agustín, Strachan
  5566: [29.4, 8, '#dcc9a2', '#d8c59f', 1, 0, 0, 'wwbwb', { fr: 0, t: 2 }],
  5627: [25.3, 8, '#e6dcca', '#eadba6', 1, '#5d4434', 1, 'Lbb', { fr: 1, t: 2 }],
  5633: [21, 6, '#f0dbb0', '#efdf9f', 1, '#6b4b36', 1, 'bbb', { mi: [3], fr: 2, t: 2 }],
  5628: [14.5, 5, '#eec88f', '#e8bd80', 1, 0, 0, 'bbba', { fr: 2, t: 2 }],
  6704: [23.4, 6, '#ead6bd', '#d6bd98', 1, 0, 0, 'ww', { fr: 1, t: 2 }],
  6726: [16, 5, '#f3e8cd', '#efe3c6', 1, 0, 0, 'Lbba', { fr: 1, t: 2 }],
  5583: [25.3, 8, '#efd9a8', '#efe4c6', 1, '#3d2f27', 1, 'bbba', { mi: [3], fr: 2, t: 2 }],
  5556: [18.1, 6, '#eee3d6', '#ede6d8', 1, '#6d4a37', 1, 'bbba', { br: [1, 2, 3, 4, 5], mi: [0], fr: 2, t: 2 }],
  // Alcazabilla
  6658: [20.8, 7, '#f3dfb6', '#ece2cf', 1, '#94644f', 1, 'bbb', { mi: [0, 5], fr: 2, t: 3 }],
  6655: [19.5, 6, '#e4dccb', '#e9e2d3', 2, 0, 0, 'wba', { br: 1, fr: 0, t: 3 }],
  6657: [16.4, 5, '#e4dccb', '#e9e2d3', 2, 0, 0, 'wbba', { br: 1, fr: 0, t: 3 }],
  7636: [17.9, 6, '#f2cf97', '#efc98f', 1, 0, 0, 'bbbw', { fr: 2, t: 3 }],
  // Granada, Nueva
  6561: [18.2, 6, '#ecd3bb', '#e6cfb6', 1, '#877464', 1, 'bbb', { fr: 1, t: 3 }],
  5684: [27.4, 8, '#e9c37c', '#d9c49c', 1, '#6f665b', 1, 'Lbba', { mi: [6], fr: 2, t: 3 }],
  6282: [23.8, 7, '#f0dfc0', '#efe4c6', 1, 0, 0, 'bbb', { mi: [6], fr: 1, t: 3 }],
  6565: [17.6, 5, '#e8dcc2', '#d9cfba', 1, 0, 0, 'b', { fr: 1, t: 3 }],
  6584: [17.3, 5, '#e3dac6', '#ddd3bd', 1, '#46586a', 1, 'bbbb', { fr: 2, t: 3 }],
  4922: [34.5, 9, '#e6cbb4', '#e2c6ae', 1, 0, 0, 'mmmm', { fr: 2, t: 3 }],
};
const KEYS = Object.keys(ROWS), W = 7, d = new Float32Array(W * KEYS.length * 4), TY = '-mnwbLa', c = new T.Color();
export const POR = 8, portrait = new Map(); // map building -> its number, which takes the place of the seed
export const LOOKS = KEYS.map((k, i) => {
  const [L, n, wall, base, bf, sh, open, st, o] = ROWS[k], bits = a => a === 1 ? 65535 : (a || []).reduce((s, b) => s + 2 ** (n - 1 - b), 0), [lo, hi] = o.mf || [bf < 2 ? 1 : 2, st.length], q = { L, bay: L / (n + .02), bf, sh, open, st, br: bits(o.br), mi: bits(o.mi), lo, hi, t: o.t, fr: o.fr };
  portrait.set(+k, i); const put = (t, a, w) => d.set([...a, w], (i * W + t) * 4), rgb = h => c.set(h || '#000000').toArray(); put(0, rgb(wall), bf); put(1, rgb(base), q.bay); put(2, rgb(sh), sh ? open : 0); put(3, [q.br, q.mi, lo], hi); const ty = f => TY.indexOf(st[Math.min(f - 1, st.length - 1)]); put(4, [ty(1), ty(2), ty(3)], ty(4)); put(5, [ty(5), ty(6), ty(7)], st.length); put(6, [L, o.fr, st.endsWith('a') ? 1 : 0], 0); return q;
});
export const uPor = { value: new T.DataTexture(d, W, KEYS.length, T.RGBAFormat, T.FloatType) }; uPor.value.needsUpdate = true;
// what one storey is: the same reading as por() in the shader
export const storey = (q, f, fl) => { const n = q.st.length, a = q.st.endsWith('a'); if (a && f === fl - 1) return 'a'; return q.st[Math.min(f - 1, a ? n - 2 : n - 1)]; };
export const OPENING = { m: [.36, 1.05, .5, 2.4], n: [.36, 1.05, .12, 2.45], w: [.3, .56, .75, 2.45], b: [.3, .56, .12, 2.45], L: [.3, .56, .12, 2.45], a: [.3, .56, .95, 1.95] };
