/* Vallesol v3 — estructura: UNA sola regla de dónde puede ir un pilar o una torre de cualquier vía elevada
   (puentes, autopistas, tranvía y tren sobre puente, monorriel, teleférico) y cuánto vano sin apoyos aguanta cada estilo.
   Quien dibuje un apoyo debe preguntar aquí; no inventar reglas propias. */
(function () {
  'use strict';
  const V3 = window.V3;
  const VANO = { viga: 48, cajon: 72, def: 60 }; /* vano máximo sin pilares (m) por estilo de puente; el resto de estilos usa def */
  const SEP = 24; /* separación normal entre pilares de la viga: el vano libre real es el hueco sin pilares más un tramo normal */
  const E = V3.Estructura = {
    j: null, VANO,
    vanoMax(pu) { return VANO[pu] || VANO.def; },
    /* ¿hay un lote (parcela) en ese punto? */
    lote(x, z) { const J = E.j; return !!(J && J.manz && J.manz.parcelaEn(x, z)); },
    /* ¿puede ir un apoyo de radio r en (x,z)? propia = la vía que lo sostiene (para no confundirla con "otra calle debajo") */
    libre(x, z, r, propia) {
      const J = E.j; if (!J) return true; r = r || 0.8;
      for (const [dx, dz] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) { const a = x + dx, b = z + dz; if (E.lote(a, b)) return false; if (J.servicios && J.servicios.en(a, b, 1)) return false; }
      for (const l of J.edificios.lotes.values()) if (l.poly && Math.abs(l.cx - x) < 60 && Math.abs(l.cz - z) < 60 && V3.insidePoly(l.poly, x, z)) return false;
      const c = J.calles && J.calles.cercano(x, z, 30, (ch) => ch !== propia); /* una calzada de abajo no puede tener un pilar en medio */
      if (c && !c.p.bridge && !c.p.tunel && c.borde <= r + 0.3 && Math.abs(c.p.y - J.mundo.heightAt(x, z)) < 2.5) return false;
      return true;
    },
    /* ¿es este punto un sitio de pilar válido?; si no, el más cercano a lo largo de la vía (hasta ±max m). Devuelve el desplazamiento o null */
    desplazar(x, z, tx, tz, r, propia, max) {
      if (E.libre(x, z, r, propia)) return 0;
      for (let d = 2; d <= (max || 7); d += 1.5) for (const s of [1, -1]) if (E.libre(x + tx * d * s, z + tz * d * s, r, propia)) return d * s;
      return null;
    },
    /* al trazar un lote: ¿quedaría bajo un puente un hueco sin pilares mayor que el vano del estilo? Devuelve el texto del aviso o '' */
    vanoLibre(poly) {
      const J = E.j; if (!J || !J.calles) return ''; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of poly) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
      for (const ch of J.calles.chains) {
        const p = ch.pts, n = p.length; if (!ch.pts.some((q) => q.bridge)) continue; if (!p.some((q) => q.x > x0 - 40 && q.x < x1 + 40 && q.z > z0 - 40 && q.z < z1 + 40)) continue;
        const pu = V3.PUENTES && V3.PUENTES[ch.pu] ? ch.pu : 'viga', vmax = E.vanoMax(pu), hw = ch.hw;
        const bl = p.map((q) => { if (!q.bridge) return 0; let nuevo = 0, viejo = 0; for (const o of [0, hw * 0.55, -hw * 0.55]) { const a = q.x - q.tz * o, b = q.z + q.tx * o; if (V3.insidePoly(poly, a, b)) nuevo = 1; else if (E.lote(a, b)) viejo = 1; } return nuevo ? 2 : viejo ? 1 : 0; });
        for (let i = 0; i < n; i++) if (bl[i] === 2) { let a = i, b = i; while (a > 0 && bl[a - 1]) a--; while (b < n - 1 && bl[b + 1]) b++; const run = p[b].s - p[a].s, libre = run + SEP; if (libre > vmax) return 'Bajo el puente quedaría un vano de ' + Math.round(libre) + ' m sin pilares (máximo ' + vmax + ' m). Deja un hueco entre lotes para un pilar'; i = b; }
      }
      return '';
    }
  };
})();
