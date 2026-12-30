/* Vallesol v3 — espaldas al callejón: el frente de un edificio siempre da a una calle; hacia el callejón solo salen la puerta de servicio,
   la cortina de carga o la cochera y los contenedores de basura. Se dibuja con el suelo del lote, así aparece también si el callejón se abre después. */
(function () {
  'use strict';
  const V3 = window.V3, T = THREE, col = (h) => new T.Color(h);
  V3.esCallejon = (ch) => /^callejon/.test(ch.tipo); /* también sus variantes de carriles */
  V3.viaFrente = (ch) => V3.TIPOS_VIA[ch.tipo].lotes && !V3.esCallejon(ch); /* vías a las que puede dar el frente de un edificio */
  const K = { marco: col(V3.PAL.c_8d9094), puerta: [V3.PAL.c_4f5a60, V3.PAL.c_5b6b5a, V3.PAL.c_6a4a3a, V3.PAL.c_3d4a5c].map(col), cortina: col(V3.PAL.c_a7abad), raya: col(V3.PAL.c_7e8386), oscuro: col(V3.PAL.c_2a2d30), luz: col(V3.PAL.c_f4dc9a), basura: [V3.PAL.c_2f5f3e, V3.PAL.c_35557a, V3.PAL.c_5a5f63].map(col), losa: col(V3.PAL.c_8f8d88), rojo: col(V3.PAL.c_c79a28) };
  const area = (P) => { let s = 0; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; s += a[0] * b[1] - b[0] * a[1]; } return s / 2; };
  function lados(P) { const s = Math.sign(area(P)) || 1; return P.map((a, i) => { const b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { l, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n: [(b[1] - a[1]) / l * s, -(b[0] - a[0]) / l * s] }; }); } /* n = hacia fuera */
  function dibujar(mb, calles, mundo, l) {
    const pies = l.E && l.E.pies; if (!pies || !pies.length || l.E.info.tipo === 'manzana' && l.manzanaCompleta) return 0; let hechos = 0;
    for (const e of lados(l.poly)) {
      if (e.l < 3) continue; const c = calles.cercano(e.m[0], e.m[1], 14, V3.esCallejon); if (!c || c.borde > 7 || c.p.bridge || c.p.tunel) continue;
      const dx = c.p.x - e.m[0], dz = c.p.z - e.m[1]; if ((dx * e.n[0] + dz * e.n[1]) < 0.75 * Math.hypot(dx, dz)) continue;
      const L = [], u0 = [e.n[1], -e.n[0]];
      for (const q of pies) {
        if (!(q.h >= 2.3)) continue;
        for (const w of lados(q.p)) {
          if (w.l < 2.4 || w.n[0] * e.n[0] + w.n[1] * e.n[1] < 0.85) continue; const s = (e.m[0] - w.m[0]) * e.n[0] + (e.m[1] - w.m[1]) * e.n[1], u = (w.m[0] - e.m[0]) * u0[0] + (w.m[1] - e.m[1]) * u0[1];
          if (s < -0.6 || s > 30 || Math.abs(u) > e.l / 2) continue; let libre = true; for (let t = 0.5; t < s && libre; t += 0.8) for (const o of pies) if (o !== q && o.h > 0.6 && V3.insidePoly(o.p, w.m[0] + w.n[0] * t, w.m[1] + w.n[1] * t)) { libre = false; break; } if (!libre) continue;
          L.push({ v: s - Math.min(w.l, 14) * 0.5, w, s, h: q.h });
        }
      }
      const coch = L.filter((q) => q.h < 3.2 && q.w.l < 4.2 && q.s < 4), otros = L.filter((q) => !coch.includes(q)).sort((a, b) => a.v - b.v);
      for (const q of coch) cochera(mb, l, q, c); /* cocheras del patio: abren al callejón */
      if (otros.length && !coch.length) espalda(mb, mundo, l, otros[0], c, pies);
      if (coch.length || !otros.length || otros[0].s > 9) verja(mb, l, e, c, pies); /* edificio lejos del callejón: verja de servicio y cubos en el límite del lote */
      hechos++;
    }
    return hechos;
  }
  const marco = (m, n) => { const t = [n[1], -n[0]], P = (u, d, y) => [m[0] + t[0] * u + n[0] * d, y, m[1] + t[1] * u + n[1] * d], q = (a, b, c, d, k) => mb0.quad(a, b, c, d, k, 1, 1); let mb0 = null;
    return { P, en(mb) { mb0 = mb; return this; }, pared: (u0, u1, d, y0, y1, k) => q(P(u0, d, y0), P(u1, d, y0), P(u1, d, y1), P(u0, d, y1), k), piso: (u0, u1, d0, d1, ya, yb, k) => q(P(u0, d0, ya), P(u0, d1, yb), P(u1, d1, yb), P(u1, d0, ya), k),
      caja(u0, u1, d0, d1, y0, y1, k, tapa) { this.pared(u0, u1, d1, y0, y1, k); q(P(u1, d0, y0), P(u0, d0, y0), P(u0, d0, y1), P(u1, d0, y1), k); q(P(u1, d1, y0), P(u1, d0, y0), P(u1, d0, y1), P(u1, d1, y1), k); q(P(u0, d0, y0), P(u0, d1, y0), P(u0, d1, y1), P(u0, d0, y1), k); this.piso(u0, u1, d0, d1, y1, y1, tapa || k); } }; };
  function cochera(mb, l, { w, s }, c) {
    const M = marco(w.m, w.n).en(mb), y = l.y0 + 0.04, a = Math.min(2.5, w.l - 0.5) / 2, yc = Math.min(c.p.y + 0.12, y + 0.05); M.pared(-a - 0.1, a + 0.1, 0.05, y, y + 2.16, K.marco); M.pared(-a, a, 0.08, y, y + 2.06, K.cortina); for (let v = 0.5; v < 2; v += 0.5) M.pared(-a, a, 0.095, y + v, y + v + 0.05, K.raya); M.piso(-a - 0.2, a + 0.2, 0.02, Math.max(0.4, s + c.borde + 0.35), y + 0.04, yc, K.losa);
  }
  function verja(mb, l, e, c, pies) {
    const M = marco(e.m, e.n).en(mb), y = l.y0 + 0.04, k0 = ((l.semilla % 97) / 97 - 0.5) * Math.max(0, e.l - 6), libre = (u, d) => { const q = M.P(u, d, 0); return !pies.some((o) => o.h > 0.3 && V3.insidePoly(o.p, q[0], q[2])); };
    let u = null; for (const o of [0, 2, -2, 4, -4, 6, -6]) { const v = k0 + o; if (Math.abs(v) + 2.4 < e.l / 2 && [-0.8, 0.8, 1.9].every((q) => libre(v + q, -0.5) && libre(v + q, -1))) { u = v; break; } } if (u == null) return;
    const yc = Math.min(c.p.y + 0.12, y + 0.05); for (const p of [-0.72, 0.62]) M.caja(u + p, u + p + 0.1, -0.35, -0.25, y - 0.1, y + 1.75, K.marco); M.pared(u - 0.62, u + 0.62, -0.28, y + 0.12, y + 1.65, K.puerta[l.semilla & 3]); M.piso(u - 0.7, u + 0.7, -1.6, Math.max(0.3, c.borde + 0.35), y + 0.04, yc, K.losa);
    for (let k = 0; k < 2; k++) M.caja(u + 0.95 + k * 0.7, u + 1.5 + k * 0.7, -0.9, -0.35, y - 0.05, y + 1, K.basura[k], K.oscuro);
  }
  function espalda(mb, mundo, l, { w, s, h }, c, pies) {
    const n = w.n, t = [n[1], -n[0]], y = l.y0 + 0.04, h0 = (k) => { const v = Math.sin((l.semilla % 9973) * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
    const P = (u, d, yy) => [w.m[0] + t[0] * u + n[0] * d, yy, w.m[1] + t[1] * u + n[1] * d];
    const pared = (u0, u1, d, y0, y1, k) => mb.quad(P(u0, d, y0), P(u1, d, y0), P(u1, d, y1), P(u0, d, y1), k, 1, 1);
    const piso = (u0, u1, d0, d1, ya, yb, k) => mb.quad(P(u0, d0, ya), P(u0, d1, yb), P(u1, d1, yb), P(u1, d0, ya), k, 1, 1);
    const caja = (u0, u1, d0, d1, y0, y1, k, tapa) => { pared(u0, u1, d1, y0, y1, k); mb.quad(P(u1, d0, y0), P(u0, d0, y0), P(u0, d0, y1), P(u1, d0, y1), k, 1, 1); mb.quad(P(u1, d1, y0), P(u1, d0, y0), P(u1, d0, y1), P(u1, d1, y1), k, 1, 1); mb.quad(P(u0, d0, y0), P(u0, d1, y0), P(u0, d1, y1), P(u0, d0, y1), k, 1, 1); piso(u0, u1, d0, d1, y1, y1, tapa || k); };
    const libre = (u0, u1, d0, d1) => [[u0, d0], [u1, d0], [u1, d1], [u0, d1], [(u0 + u1) / 2, (d0 + d1) / 2]].every(([u, d]) => { const q = P(u, d, 0); return !pies.some((o) => o.h > 0.3 && V3.insidePoly(o.p, q[0], q[2])); });
    const L = w.l / 2, viv = l.zona === 1 && l.dens === 1, fin = Math.max(0.3, s + c.borde + 0.35), yc = Math.min(c.p.y + 0.1, y + 0.02), yS = (d) => y + 0.02 + (yc - y - 0.02) * Math.min(1, Math.max(0, (d - Math.max(0, s - 0.4)) / Math.max(0.6, fin - Math.max(0, s - 0.4)))), senda = (u0, u1, k) => { if (s > 9) { piso(u0, u1, 0.02, 1.6, y + 0.03, y + 0.03, k); return; } const m = Math.max(0.1, s - 0.4); if (m > 0.15) piso(u0, u1, 0.02, m, y + 0.03, y + 0.03, k); piso(u0, u1, m > 0.15 ? m : 0.02, fin, y + 0.03, yc + 0.02, k); };
    /* puerta de servicio con su marco, manija y luz */
    const up = -L + Math.min(1.1, L * 0.5), pk = K.puerta[h0(1) * 4 | 0]; pared(up - 0.62, up + 0.62, 0.05, y, y + 2.22, K.marco); pared(up - 0.5, up + 0.5, 0.08, y, y + 2.1, pk); pared(up + 0.28, up + 0.38, 0.1, y + 0.95, y + 1.1, K.luz); if (h > 2.75) caja(up - 0.16, up + 0.16, 0, 0.22, y + 2.36, y + 2.52, K.luz); senda(up - 0.65, up + 0.65, K.losa);
    /* cortina de carga (comercio, industria, edificios grandes) o cochera (casas) */
    let ug = up + 0.9; const an = viv ? 2.6 : l.zona === 3 || l.dens === 3 ? 3.6 : 3, al = Math.min(viv ? 2.15 : l.zona === 3 ? 3.6 : 3, h - 0.4);
    if (al > 2 && L * 2 > an + 3 && (!viv || h0(2) < 0.6 && s > 0.5 && s < 9)) {
      const u0 = ug + 0.35, u1 = u0 + an; pared(u0 - 0.14, u1 + 0.14, 0.05, y, y + al + 0.14, K.marco); pared(u0, u1, 0.08, y, y + al, K.cortina); for (let v = 0.35; v < al - 0.05; v += 0.35) pared(u0, u1, 0.095, y + v, y + v + 0.05, K.raya); senda(u0 - 0.2, u1 + 0.2, K.losa);
      if (!viv) for (const u of [u0 - 0.26, u1 + 0.26]) caja(u - 0.09, u + 0.09, 0.35, 0.53, y, y + 0.95, K.rojo); ug = u1 + 0.3;
    }
    /* basura: contenedores contra la pared, o cubos junto al callejón en las casas */
    if (viv) { const d = Math.max(0.25, s - 1.0); if (s <= 9) for (let k = 0; k < 2; k++) { const u = up + 1.05 + k * 0.72; if (u + 0.3 < L && libre(u - 0.28, u + 0.28, d, d + 0.55)) caja(u - 0.28, u + 0.28, d, d + 0.55, y - 0.02, y + 1, K.basura[k], K.oscuro); } }
    else if (fin > 1.6) for (let k = 0; k < (L > 9 ? 2 : 1); k++) { const u = ug + 0.35 + k * 2.1; if (u + 1.7 < L && libre(u, u + 1.7, 0.2, 1.25)) { const b = K.basura[(h0(5) * 3 | 0)]; caja(u, u + 1.7, 0.2, 1.25, y + 0.08, y + 1.25, b, K.oscuro); caja(u - 0.05, u + 1.75, 0.15, 0.5, y + 1.25, y + 1.33, K.oscuro); } }
  }
  V3.Traseras = { dibujar, lados };
})();
