/* Vallesol v3 — sitio: lo que hace falta al poner cualquier cosa sobre el terreno (servicio, parque, módulo, acceso de metro, estación elevada):
   nivelar el suelo, talar los árboles (con su copa), anotarla como obstáculo para calles y parcelas, y comprobar que no pisa nada.
   Un solo sitio para que todos lo hagan igual. */
(function () {
  'use strict';
  const V3 = window.V3;
  const Sitio = (V3.Sitio = {
    /* nivela bajo un rectángulo orientado {x, z, rot, w, d}; mas = holgura extra (m), margen = faldón de la cuesta, tope: solo baja lo que asome */
    nivelar(j, o, y, opc) { opc = opc || {}; const mas = opc.mas == null ? 2 : opc.mas; j.mundo.levelObb({ x: o.x, z: o.z, rot: o.rot, w: o.w + mas, d: o.d + mas }, y, opc.margen == null ? 2.5 : opc.margen, opc.tope); },
    /* tala los árboles (del terreno, dueño 0) dentro del rectángulo y los que su copa taparía: margen + copa × tamaño */
    talar(j, o, margen, copa) { if (!j.arboles) return; margen = margen == null ? 2 : margen; copa = copa == null ? 6 : copa; j.arboles.removeIf((x, z, d, s) => d === 0 && V3.inObb(o, x, z, margen + copa * s)); j.arboles.dirty = true; },
    /* avisa a calles y parcelas de que ahí hay algo (manz.obstaculos) */
    ocupar(j, o) { const L = j.manz.obstaculos; if (!L.includes(o)) L.push(o); },
    liberar(j, o) { const L = j.manz.obstaculos, i = L.indexOf(o); if (i >= 0) L.splice(i, 1); },
    /* ¿choca el rectángulo B con algo ya puesto (servicios, parques, módulos, accesos, estaciones) o con un lote? */
    choca(j, B, margen) {
      margen = margen == null ? 0.5 : margen;
      for (const o of j.manz.obstaculos) if (V3.obbOverlap(o, B, margen)) return true;
      const E = j.edificios; if (!E) return false;
      const P = V3.obbCorners(B, 0);
      for (const l of E.lotes.values()) { if (!l.poly || Math.abs(l.cx - B.x) > 80 || Math.abs(l.cz - B.z) > 80) continue; if (V3.insidePoly(l.poly, B.x, B.z) || l.poly.some((p) => V3.inObb(B, p[0], p[1], margen)) || P.some((p) => V3.insidePoly(l.poly, p[0], p[1]))) return true; }
      return false;
    },
    /* lo de siempre al colocar: nivelar + talar + anotar */
    preparar(j, o, y, opc) { Sitio.nivelar(j, o, y, opc); Sitio.talar(j, o, 2, 6); Sitio.ocupar(j, o); },
  });
})();
