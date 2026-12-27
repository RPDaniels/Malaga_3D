// node bake_rooms.cjs <out dir> <first> <last>   room index = kind*2+variant; raw RGBA slices for pack_rooms.py
const { chromium } = require('/opt/node22/lib/node_modules/playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), ty = { '.html': 'text/html', '.js': 'text/javascript' };
(async () => { const [, , out, a = 0, b = 26] = process.argv; fs.mkdirSync(out, { recursive: true });
  const srv = http.createServer((q, r) => { const f = path.join(root, q.url.split('?')[0]); if (!fs.existsSync(f)) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': ty[path.extname(f)] || 'text/plain' }); fs.createReadStream(f).pipe(r); }).listen(0);
  const br = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox'] }), p = await br.newPage(); p.on('pageerror', e => console.log('ERR', e.stack.slice(0, 500))); p.on('console', m => m.type() === 'error' && console.log(m.text().slice(0, 800)));
  await p.goto(`http://localhost:${srv.address().port}/tools/rooms.html`); await p.waitForFunction(() => self.ready, null, { timeout: 20000 });
  for (let i = +a; i < +b; i++) { const t = Date.now(); try { const r = await p.evaluate(i => bake(i >> 1, i & 1), i); r.forEach((s, j) => fs.writeFileSync(`${out}/${i}_${j}.raw`, Buffer.from(s, 'base64'))); console.log(i, Date.now() - t); } catch (e) { console.log(i, e.message.slice(0, 400)); } } await br.close(); srv.close(); })();
