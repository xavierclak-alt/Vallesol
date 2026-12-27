/* Vallesol v3 — caja de herramientas (dock derecho, propuesta C): reúne los botones de la barra superior (vistas, calidad, ayuda, tutorial, sonido, hitos…)
   más demoler e inspeccionar. Observa la barra porque otros módulos le añaden botones después. */
(function () {
  'use strict';
  const V3 = window.V3, $ = (id) => document.getElementById(id);
  const MANTENER = new Set(['velBtns']);
  function dock() {
    let c = $('caja'); if (c) return c; const hud = $('hud'); if (!hud) return null;
    c = document.createElement('div'); c.id = 'caja'; hud.appendChild(c);
    const mk = (id, ic, tt, fn) => { const b = document.createElement('button'); b.id = id; b.textContent = ic; b.title = tt; b.className = 'cj'; b.onclick = fn; c.appendChild(b); return b; };
    mk('cjGota', '💧', 'Cuentagotas: copia las propiedades de una vía, lote o servicio', () => { const j = window.vallesol; j && j.setTool({ k: 'gota' }); if (j && V3.UI && V3.UI._chip) V3.UI._chip({ icon: '💧', nombre: 'Cuentagotas' }); if (j) j.aviso('Haz clic en una vía, lote o servicio para copiar sus propiedades'); });
    mk('cjDem', '🔥', 'Demoler', () => { const j = window.vallesol; j && j.setTool({ k: 'demoler', m: 'todo' }); if (j && V3.UI && V3.UI._chip) V3.UI._chip({ icon: '🔥', nombre: 'Demoler' }); });
    mk('cjIns', '🔍', 'Inspeccionar', () => { const j = window.vallesol; j && j.setTool({ k: 'inspeccionar' }); if (j && V3.UI && V3.UI._chip) V3.UI._chip({ icon: '🔍', nombre: 'Inspeccionar' }); });
    return c;
  }
  /* demoler también a mano en los paneles de opciones (vía y lote): cambia a la herramienta de demoler del tipo que se está usando */
  function demolerEnPaneles() {
    for (const [id, modo] of [['nivelVia', 'calle'], ['reglasZona', 'zona']]) {
      const el = $(id); if (!el || el.querySelector('.pdem')) continue;
      const b = document.createElement('button'); b.type = 'button'; b.className = 'pdem'; b.textContent = '🔥 Demoler'; b.title = 'Cambia a demoler (' + (modo === 'calle' ? 'calles' : 'zonas') + ')'; b.style.cssText = 'width:100%;margin-top:6px';
      b.onclick = () => { const j = window.vallesol; j && j.setTool({ k: 'demoler', m: modo }); if (j && V3.UI && V3.UI._chip) V3.UI._chip({ icon: '🔥', nombre: 'Demoler' }); };
      el.appendChild(b);
    }
  }
  function mover() {
    const bar = $('barraSup'), c = dock(); if (!bar || !c) return;
    [...bar.querySelectorAll(':scope > button')].forEach((b) => { if (MANTENER.has(b.id)) return; b.classList.add('cj'); b.removeAttribute('style'); c.appendChild(b); });
  }
  /* otros módulos hacen bar.insertBefore(botón, $('ayudaBtn')) y ese botón ya no está en la barra: se vuelve un simple añadir */
  const iniciar = () => { const bar = $('barraSup'); if (!bar) return setTimeout(iniciar, 200); const ib = Node.prototype.insertBefore; bar.insertBefore = function (n, ref) { return ref && ref.parentNode === this ? ib.call(this, n, ref) : this.appendChild(n); }; demolerEnPaneles(); mover(); new MutationObserver(mover).observe(bar, { childList: true }); };
  iniciar();
  V3.Caja = { mover };
})();
