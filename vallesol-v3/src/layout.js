/* Vallesol v3 — distribución de la interfaz: ningún panel se solapa con otro.
   Cada 250 ms (y al cambiar el tamaño) se miden los paneles visibles y se apilan:
   arriba al centro (barra, economía, herramientas), izquierda (estado), derecha (menú, inspector) y abajo (riel y submenús). */
(function () {
  'use strict';
  const V3 = window.V3, $ = (id) => document.getElementById(id);
  const vis = (e) => !!e && !e.classList.contains('oculto') && e.getClientRects().length > 0 && getComputedStyle(e).display !== 'none';
  const G = 8;
  function distribuir() {
    const hud = $('hud'); if (!hud || hud.classList.contains('oculto')) return;
    const W = innerWidth, H = innerHeight;
    const sup = $('barraSup'), inf = $('barraInf'), menu = $('menuBtn'), insp = $('inspector'), riel = $('riel'), n2 = $('nivel2'), n3 = $('nivel3'), aviso = $('aviso');
    /* 1) barra central: no pasa del botón de menú ni del borde */
    if (sup && menu) { const mw = menu.offsetWidth + 2 * G + 12; sup.style.maxWidth = Math.max(260, W - 2 * mw) + 'px'; sup.style.overflow = 'hidden'; }
    const rs = sup ? sup.getBoundingClientRect() : { left: W / 2, right: W / 2, bottom: 44, top: 10 };
    let y = rs.bottom + G;
    /* 2) barra de estado a la izquierda: solo ocupa lo que queda libre a la izquierda de la barra central; si no cabe, va debajo */
    let infBottom = 0, infRight = 0;
    if (vis(inf)) {
      const libre = rs.left - 12 - G;
      if (libre >= 300) { inf.style.top = '10px'; inf.style.maxWidth = libre + 'px'; }
      else { inf.style.top = y + 'px'; inf.style.maxWidth = Math.min(W - 24, 560) + 'px'; }
      const ri = inf.getBoundingClientRect(); infBottom = ri.bottom; infRight = ri.right;
      if (libre < 300) y = ri.bottom + G;
    }
    /* 3) derecha: menú e inspector */
    let derW = 0, derB = 0;
    for (const insp of [$('inspector'), $('ficha'), $('consejo')]) if (vis(insp)) { const ym = menu ? menu.getBoundingClientRect().bottom + G : 60; insp.style.top = ym + 'px'; insp.style.maxHeight = Math.max(120, H - ym - 110) + 'px'; insp.style.overflow = 'auto'; derW = insp.offsetWidth + 14 + G; derB = insp.getBoundingClientRect().bottom; }
    /* 4) abajo primero (riel, submenú 2 y 3 apilados hacia arriba) para saber cuánto espacio queda en el centro */
    let top = H - 64; /* el riel va a la izquierda; abajo queda la ficha de herramienta */
    const libre = Math.max(120, top - y);
    for (const e of [n2, n3]) {
      if (!vis(e) || (e.parentNode && e.parentNode.id === 'fly')) continue;
      e.style.bottom = (H - top + G) + 'px';
      e.style.maxWidth = ''; if (e === n3 && derW && W - derW > 340 && e.getBoundingClientRect().top < derB + G) e.style.maxWidth = Math.min(W - derW - 2 * G, 700) + 'px';
      if (e === n3) e.style.maxHeight = Math.max(80, Math.min(libre * 0.4, top - G - y - 90)) + 'px';
      const r = e.getBoundingClientRect(), mw = e.offsetWidth;
      let L = r.left + r.width / 2; const min = mw / 2 + G, max = W - mw / 2 - G - (derW && W - derW > 340 && r.top < derB + G ? derW : 0); if (min <= max) L = Math.max(min, Math.min(max, L));
      e.style.left = L + 'px'; top = e.getBoundingClientRect().top;
    }
    { const tu = $('tuto'); if (vis(tu)) { const t = Math.max(60, infBottom && infBottom < H / 2 ? infBottom + G : 0); tu.style.top = t + 'px'; tu.style.maxHeight = Math.max(160, H - t - 90) + 'px'; tu.style.overflowY = 'auto'; tu.classList.remove('mini'); for (const e of [n2, n3]) if (vis(e)) { const a = tu.getBoundingClientRect(), b = e.getBoundingClientRect(); if (a.right > b.left && a.bottom > b.top - G) { tu.classList.add('mini'); tu.style.maxHeight = Math.max(120, b.top - G - t) + 'px'; } } } }
    const limite = top - G;
    /* 5) pila central: herramientas primero y la economía al final; todo se estrecha y se desplaza (scroll) para caber */
    const maxW = Math.max(300, W - 2 * Math.max(derW, 12) - 8);
    for (const id of ['estiloZona', 'panelEco', 'panelTraf']) { /* nivelVia va fijo a la derecha (CSS) */
      const e = $(id); if (!vis(e)) continue;
      e.style.maxWidth = maxW + 'px'; e.style.overflowY = 'auto';
      let t0 = y; const r0 = e.getBoundingClientRect();
      if (infBottom && r0.left < infRight + G && t0 < infBottom + G && inf.style.top === '10px') t0 = infBottom + G;
      if (limite - t0 < 90) { e.style.visibility = 'hidden'; continue; } e.style.visibility = ''; /* sin espacio libre no se dibuja encima de otro panel: reaparece al haber sitio */
      e.style.top = t0 + 'px'; e.style.maxHeight = (limite - t0) + 'px';
      const r = e.getBoundingClientRect(); y = r.bottom + G;
    }
    if (aviso) { aviso.style.top = 'auto'; aviso.style.bottom = '14px'; aviso.style.left = '12px'; aviso.style.transform = 'none'; aviso.style.left = '84px'; aviso.style.maxWidth = Math.max(140, W - 84 - 24 - 200) + 'px'; aviso.style.bottom = '78px'; }
    { const g = $('globo'); if (g) { const rl = riel && vis(riel) ? riel.getBoundingClientRect() : { left: W, top: H }, t = Math.min(rl.left > 354 ? H : top, H); g.style.bottom = Math.max(aviso && vis(aviso) && aviso.textContent && getComputedStyle(aviso).opacity !== '0' ? aviso.offsetHeight + 22 : 12, H - t + G) + 'px'; } } /* los avisos salen abajo a la izquierda, fuera de todo panel */
  }
  V3.Layout = { distribuir };
  setInterval(distribuir, 250); addEventListener('resize', distribuir);
})();
