// Arranque: en la web publicada pide cada archivo con la huella de su contenido (versions.json, de tools/versions.py), así el navegador
// solo vuelve a descargar lo que ha cambiado y nunca mezcla archivos viejos y nuevos. Sin huellas, el juego arranca igual.
(async () => {
  const go = () => { const s = document.createElement('script'); s.type = 'module'; s.src = 'js/main.js'; document.body.append(s); };
  try {
    if (!/(\.github\.io|^localhost)$/.test(location.hostname) || !HTMLScriptElement.supports?.('importmap')) return go();
    const net = self.fetch.bind(self), c = new AbortController(), t = setTimeout(() => c.abort(), 5000);
    const V = await (await net('versions.json', { cache: 'no-cache', signal: c.signal })).json(); clearTimeout(t);
    const m = document.createElement('script'); m.type = 'importmap';
    m.textContent = JSON.stringify({ imports: Object.fromEntries(Object.keys(V).filter(f => f.endsWith('.js')).map(f => ['./' + f, './' + f + '?v=' + V[f]])) });
    document.head.append(m);
    self.fetch = (u, o) => net(typeof u === 'string' && Object.hasOwn(V, u) ? u + '?v=' + V[u] : u, o);
    const s = document.createElement('script'); s.type = 'module'; s.src = 'js/main.js?v=' + V['js/main.js']; document.body.append(s);
  } catch (e) { console.warn('versions.json', e); go(); }
})();
