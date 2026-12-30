// Pantalla completa: solo el juego, sin el navegador alrededor. Botón de la barra, botón de la portada y tecla P.
// Al entrar se pide la tecla Esc (keyboard.lock, Chrome y Edge): así Esc sigue cerrando el mapa o soltando el ratón y solo sale
// de la pantalla completa cuando no queda nada que cerrar. En los demás navegadores, Esc sale directamente.
const D = document, el = D.documentElement;
export const isFull = () => !!(D.fullscreenElement || D.webkitFullscreenElement);
export function fullScreen({ bar, cover, toast, touch }) {
  const enter = el.requestFullscreen || el.webkitRequestFullscreen, can = !!enter && (D.fullscreenEnabled ?? D.webkitFullscreenEnabled) !== false;
  const name = cover.querySelector('span'), leave = () => (D.exitFullscreen || D.webkitExitFullscreen).call(D);
  const paint = () => { const f = isFull(), t = f ? 'Salir de la pantalla completa' : 'Pantalla completa'; bar.title = t + ' (P)'; bar.ariaLabel = cover.ariaLabel = name.textContent = t; for (const b of [bar, cover]) b.classList.toggle('full', f); };
  const sorry = () => { const t = touch ? 'Aquí no se puede poner a pantalla completa.' : 'Aquí no se puede. Abre el juego en el navegador y pulsa F11.'; name.textContent = t; toast(t, 6000); };
  const flip = async () => {
    if (isFull()) { try { await leave(); } catch { } return; }
    if (!can) return sorry();
    try { await enter.call(el, { navigationUI: 'hide' }); } catch { return sorry(); }
    try { await navigator.keyboard?.lock?.(['Escape']); } catch { }
  };
  bar.onclick = cover.onclick = flip; bar.hidden = cover.hidden = touch && !can; // en el iPhone no existe
  for (const e of ['fullscreenchange', 'webkitfullscreenchange']) D.addEventListener(e, () => { if (!isFull()) navigator.keyboard?.unlock?.(); paint(); });
  addEventListener('keydown', e => { if (e.code === 'KeyP' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && !/^(INPUT|TEXTAREA)$/.test(e.target.tagName)) flip(); });
  paint(); return { flip, leave };
}
