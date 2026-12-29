// node merge_famous.mjs <new famous.json with one or more people> <site/data/famous.json>   replaces only those people, the rest stay byte for byte
import fs from 'fs'; import zlib from 'zlib';
const SZ = { Int16: 2, Uint16: 2, Uint8: 1 }, [, , src, dst] = process.argv;
const open = f => { const b = zlib.gunzipSync(Buffer.from(JSON.parse(fs.readFileSync(f)).gzip, 'base64')), n = b.readUInt32LE(0), h = JSON.parse(b.subarray(4, 4 + n)); return { h, get: k => { const [t, o, l] = h.a[k]; return b.subarray(4 + n + o, 4 + n + o + l * SZ[t]); } }; };
const N = open(src), O = open(dst), a = {}, bufs = []; let off = 0;
const people = O.h.people.map(p => { const q = N.h.people.find(x => x.id === p.id), S = q ? N : O; for (const k of 'PNUJWIL') { const n = p.id + k; if (!S.h.a[n]) continue; const b = S.get(n), pad = (4 - b.length % 4) % 4; a[n] = [S.h.a[n][0], off, S.h.a[n][2]]; bufs.push(b, Buffer.alloc(pad)); off += b.length + pad; } return q || p; });
let h = Buffer.from(JSON.stringify({ people, a })); h = Buffer.concat([h, Buffer.alloc((4 - h.length % 4) % 4, 32)]); const l = Buffer.alloc(4); l.writeUInt32LE(h.length);
fs.writeFileSync(dst, JSON.stringify({ gzip: zlib.gzipSync(Buffer.concat([l, h, ...bufs]), { level: 9 }).toString('base64') })); console.log(people.map(p => p.id).join(' '), fs.statSync(dst).size);
