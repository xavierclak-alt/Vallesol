/* Vallesol v3 — guardado: registro de los módulos de la ciudad que guardan su estado dentro de sim (muertes, industria, tratos, vecinas, calzada,
   correo, desastres, invierno, calendario, ciudadano, elecciones). Cada módulo se anota con V3.Guardado.registrar(clave, módulo) (debe tener toSave y fromSave)
   y sim.js los recorre al guardar y al cargar: un módulo nuevo ya no obliga a tocar dos listas. La clave es la que va en el .json de la partida. */
(function () {
  'use strict';
  const V3 = window.V3, L = new Map();
  V3.Guardado = {
    registrar(clave, mod) { if (L.has(clave)) console.error('[Vallesol] guardado: clave repetida ' + clave); L.set(clave, mod); return mod; },
    guardar() { const o = {}; for (const [k, m] of L) o[k] = m.toSave(); return o; },
    cargar(d) { for (const [k, m] of L) m.fromSave(d ? d[k] : undefined); },
    claves() { return [...L.keys()]; },
  };
})();
