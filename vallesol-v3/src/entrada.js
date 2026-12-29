/* Vallesol v3 — entrada: Escape en un solo lugar. Los modos que ocupan la pantalla (foto, manejar, recorrido automático, diseñador, tablero, mover)
   se anotan aquí con cierra(nombre, ¿está abierto?, cerrar). Al pulsar Escape solo cierra el último que se abrió; el resto (menús, herramienta activa)
   sigue con sus propios oyentes. Así ya no depende de qué archivo se cargó primero ni de stopImmediatePropagation repartido. */
(function () {
  'use strict';
  const V3 = window.V3, L = [];
  V3.Entrada = {
    /* prio: el de mayor número manda sobre los demás cuando hay varios abiertos */
    cierra(nombre, activo, cerrar, prio) { const i = L.findIndex((q) => q.nombre === nombre); const q = { nombre, activo, cerrar, prio: prio || 0 }; if (i >= 0) L[i] = q; else L.push(q); },
    abierto() { return L.some((q) => q.activo()); },
  };
  addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return; const t = e.target || {}, tag = t.tagName || '';
    if (/TEXTAREA|SELECT/.test(tag) || (tag === 'INPUT' && t.type !== 'range')) return;
    let m = null; for (const q of L) { let on = false; try { on = !!q.activo(); } catch (x) { /* modo sin iniciar */ } if (on && (!m || q.prio >= m.prio)) m = q; }
    if (!m) return; e.preventDefault(); e.stopImmediatePropagation(); m.cerrar();
  }, true);
})();
