/* Vallesol v3 — Plaza de la Cultura Juan Pablo Duarte (Santo Domingo) a escala 1:1.
   Las plantas de los edificios son las reales (Overture Maps © OpenStreetMap contributors, ODbL), giradas 13,96° para alinear el conjunto con su eje
   y centradas en el rectángulo que los contiene. Coordenadas locales en metros: u a lo largo del eje (este girado), v hacia el sur girado.
   PLAZA.x/z/rot dan su sitio real en el mapa de Santo Domingo (3840 m, centro lat 18.475 lon -69.8975): se coloca con Servicios.colocarEn. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, C = (h) => new T.Color(h);
  const DATOS = {"Museo del Hombre Dominicano":[[187.3,-99.0],[141.5,-97.8],[141.7,-90.9],[134.1,-90.7],[134.3,-85.6],[131.2,-85.5],[131.9,-62.2],[135.9,-62.3],[136.1,-53.7],[140.2,-53.8],[140.3,-49.0],[187.6,-50.3],[187.4,-57.5],[194.4,-57.7],[194.3,-62.2],[198.2,-62.3],[197.5,-87.0],[194.0,-86.9],[193.8,-93.8],[187.4,-93.7]],"Museo de Historia y Geografía":[[6.5,-95.1],[6.4,-61.9],[42.2,-61.8],[42.2,-53.0],[7.5,-53.1],[7.4,-38.1],[88.7,-37.8],[88.9,-104.1],[60.3,-104.3],[60.4,-116.3],[42.4,-116.4],[42.4,-95.0]],"Museo de Arte Moderno":[[-6.6,-55.8],[-45.3,-55.8],[-45.3,-8.6],[-6.5,-8.7]],"Cinemateca Dominicana":[[-49.9,8.2],[-56.5,8.1],[-56.6,20.0],[-49.9,20.1],[-49.9,22.4],[15.2,23.2],[15.4,1.4],[-49.8,0.6]],"Biblioteca Nacional Pedro Henríquez Ureña":[[195.4,72.8],[86.9,76.3],[87.1,81.5],[81.9,81.7],[82.6,102.3],[88.0,102.1],[88.5,116.0],[196.8,112.4],[196.5,102.6],[214.8,102.0],[214.0,79.9],[195.7,80.5]],"Teatro Nacional Eduardo Brito":[[-204.0,-15.1],[-208.9,-15.1],[-208.9,-0.4],[-214.8,-0.4],[-214.7,26.7],[-208.8,26.7],[-208.8,40.3],[-162.6,40.2],[-162.5,44.4],[-117.2,44.4],[-117.3,-20.6],[-162.7,-20.5],[-162.7,-15.1],[-191.0,-15.1],[-191.0,-20.0],[-204.0,-20.0]],"Museo de Historia Natural":[[56.4,72.0],[13.8,72.7],[14.6,116.4],[57.1,115.7]]};
  const PLAZA = { x: 662.8, z: 2327.4, rot: -0.2436, w: 440, d: 250 };
  /* estilo de cada edificio: h = altura (m), fac, tint, roof y extras. Alturas: Teatro 28 m (Overture); el resto a ojo según los pisos reales. */
  const EST = {
    'Teatro Nacional Eduardo Brito': { h: 22, fac: 'bruto', tint: V3.PAL.c_e2dccf, roof: V3.PAL.c_7a7f84, torre: [0.5, 9], dosel: [0.55, 9, 10], vidrio: true },
    'Museo de Arte Moderno': { h: 11, fac: 'panel', tint: V3.PAL.c_f2f0ea, roof: V3.PAL.c_9aa2a8, dosel: [0.5, 4.2, 6], vidrio: true },
    'Museo de Historia y Geografía': { h: 15, fac: 'concreto', tint: V3.PAL.c_e6dccb, roof: V3.PAL.c_7a7f84, dosel: [0.35, 4.4, 8], vidrio: true },
    'Museo de Historia Natural': { h: 10, fac: 'estuco', tint: V3.PAL.c_eadfc8, roof: V3.PAL.c_8a6a58, dosel: [0.4, 4, 5], hip: true },
    'Museo del Hombre Dominicano': { h: 15, fac: 'bruto', tint: V3.PAL.c_d8d0c2, roof: V3.PAL.c_7a7f84, terraza: 0.66, dosel: [0.4, 4.4, 7] },
    'Biblioteca Nacional Pedro Henríquez Ureña': { h: 19, fac: 'concreto', tint: V3.PAL.c_e4e0d6, roof: V3.PAL.c_6a7076, dosel: [0.3, 5, 8], vidrio: true, bandas: true },
    'Cinemateca Dominicana': { h: 9, fac: 'panel', tint: V3.PAL.c_efe6d4, roof: V3.PAL.c_8a8f94, dosel: [0.5, 3.6, 5] },
  };
  const area = (p) => { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; };
  const dSeg = (x, y, a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy || 1; let t = ((x - a[0]) * dx + (y - a[1]) * dy) / l2; t = Math.max(0, Math.min(1, t)); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
  const dentro = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
  const distPoly = (x, y, p) => { let m = 1e9; for (let i = 0; i < p.length; i++) m = Math.min(m, dSeg(x, y, p[i], p[(i + 1) % p.length])); return dentro(x, y, p) ? -m : m; };
  /* la fachada principal: el lado más largo cuya normal exterior mira hacia el centro de la plaza */
  function frente(p) {
    const s = area(p) > 0 ? 1 : -1; let best = null;
    for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy); if (l < 8) continue; const n = [s * dy / l, -s * dx / l], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], mm = Math.hypot(m[0], m[1]) || 1, k = -(n[0] * m[0] + n[1] * m[1]) / mm; const sc = l * (0.4 + Math.max(0, k)); if (!best || sc > best.sc) best = { sc, a, b, n, l }; }
    return best;
  }
  const encoge = (p, f) => { const cx = p.reduce((s, q) => s + q[0], 0) / p.length, cy = p.reduce((s, q) => s + q[1], 0) / p.length; return p.map((q) => [cx + (q[0] - cx) * f, cy + (q[1] - cy) * f]); };
  function modelar(E, def, SV, H) {
    const { P, R, y0 } = H, { w, d } = SV, hw = w / 2, hd = d / 2, W = (p) => p.map((q) => P(q[0], q[1])), K = V3.col, tr = (u, v, s) => { const q = P(u, v); E.tree(q[0], q[1], s); };
    const nombres = Object.keys(DATOS), polys = nombres.map((n) => DATOS[n]);
    /* suelo: gran explanada de piedra con aceras anchas, praderas y caminos */
    E.flat(R(-hw + 2, hw - 2, -hd + 2, hd - 2), y0 + 0.08, V3.tint('concreto', 0.2));
    const cam = V3.tint('concreto', 0.34), pasto = V3.tint('hojaClara', -0.1);
    for (let u = -200; u <= 200; u += 40) E.flat(R(u - 0.12, u + 0.12, -hd + 2, hd - 2), y0 + 0.1, V3.tint('concreto', 0.08));
    for (let v = -100; v <= 100; v += 40) E.flat(R(-hw + 2, hw - 2, v - 0.12, v + 0.12), y0 + 0.1, V3.tint('concreto', 0.08));
    /* praderas entre los edificios (rectángulos que no tocan ninguna planta) */
    for (let gu = -hw + 6; gu < hw - 30; gu += 34) for (let gv = -hd + 6; gv < hd - 30; gv += 34) { const cu = gu + 14, cv = gv + 14; if (polys.every((p) => distPoly(cu, cv, p) > 26 && [[gu, gv], [gu + 28, gv], [gu + 28, gv + 28], [gu, gv + 28]].every((q) => distPoly(q[0], q[1], p) > 6))) { E.flat(R(gu, gu + 28, gv, gv + 28), y0 + 0.12, pasto); } }
    /* edificios */
    nombres.forEach((n, i) => {
      const p = polys[i], e = EST[n] || { h: 12, fac: 'concreto', tint: V3.PAL.c_dddddd, roof: V3.PAL.c_777777 }, wp = W(p), fr = frente(p);
      try { E.block(wp, y0, y0 + e.h, { fac: e.fac, tint: C(e.tint), floorH: e.h > 16 ? 4.6 : e.h > 10 ? 5 : 4.6, roof: C(e.roof) }); } catch (er) { console.error('[Vallesol] plaza', n, er); }
      if (e.terraza) { try { E.block(W(encoge(p, e.terraza)), y0 + e.h, y0 + e.h + 4.8, { fac: e.fac, tint: C(e.tint), floorH: 4.8, roof: C(e.roof) }); } catch (er) { /* sin terraza */ } }
      if (e.torre) { try { E.block(W(encoge(p, e.torre[0])), y0 + e.h, y0 + e.h + e.torre[1], { fac: 'concreto', tint: C(V3.PAL.c_d2cbbd), floorH: e.torre[1], roof: C(V3.PAL.c_6a6e74) }); } catch (er) { /* sin torre */ } }
      if (fr) { const t = [(fr.b[0] - fr.a[0]) / fr.l, (fr.b[1] - fr.a[1]) / fr.l], n2 = fr.n;
        if (e.vidrio) { const f = Math.min(0.6, e.dosel ? e.dosel[0] + 0.1 : 0.5) * fr.l, c0 = [(fr.a[0] + fr.b[0]) / 2, (fr.a[1] + fr.b[1]) / 2], q = (s, o) => [c0[0] + t[0] * s + n2[0] * o, c0[1] + t[1] * s + n2[1] * o]; try { E.block(W([q(-f / 2, -2), q(f / 2, -2), q(f / 2, 0.5), q(-f / 2, 0.5)]), y0, y0 + Math.min(e.h, 8.5), { fac: 'vidrio', tint: C(V3.PAL.c_bfd8e6), floorH: 4.2, parapeto: false }); } catch (er) { /* sin vidrio */ } }
        if (e.dosel) { const [fk, hh, dep] = e.dosel, f = fk * fr.l, c0 = [(fr.a[0] + fr.b[0]) / 2, (fr.a[1] + fr.b[1]) / 2], q = (s, o) => [c0[0] + t[0] * s + n2[0] * o, c0[1] + t[1] * s + n2[1] * o]; E.box(W([q(-f / 2, 0), q(f / 2, 0), q(f / 2, dep), q(-f / 2, dep)]), y0 + hh, y0 + hh + 0.7, C(V3.PAL.c_cfc8ba));
          const nc = Math.max(2, Math.round(f / 7)); for (let k = 0; k <= nc; k++) { const s = -f / 2 + 0.5 + (f - 1) * k / nc, c = P(...q(s, dep - 0.6)); E.cyl(c[0], y0, c[1], 0.38, hh, C(V3.PAL.c_d6d0c2)); }
          for (let k = 1; k < 4; k++) E.box(W([q(-f / 2 - 0.6, -k * 1.6 + dep), q(f / 2 + 0.6, -k * 1.6 + dep), q(f / 2 + 0.6, dep + 0.05), q(-f / 2 - 0.6, dep + 0.05)].map((z, ii) => (ii < 2 ? z : z))), y0, y0 + 0.14 * (4 - k), V3.tint('concreto', 0.3)); } }
      const ctr = [p.reduce((s, q) => s + q[0], 0) / p.length, p.reduce((s, q) => s + q[1], 0) / p.length], cp = P(ctr[0], ctr[1]);
      for (let k = 0; k < Math.max(2, Math.round(Math.abs(area(p)) / 900)); k++) { const a = P(ctr[0] + (k - 1) * 7, ctr[1] + (k % 2 ? 4 : -4)); E.box([[a[0] - 1.2, a[1] - 1], [a[0] + 1.2, a[1] - 1], [a[0] + 1.2, a[1] + 1], [a[0] - 1.2, a[1] + 1]], y0 + e.h + 0.3, y0 + e.h + 1.5, C(V3.PAL.c_b8bec4)); } /* equipos de azotea */
      if (e.hip) { /* nada: techo plano con alero */ }
    });
    /* arboleda: palmeras y copas a lo largo de los ejes y los bordes, lejos de los edificios */
    let s = 7; const rnd = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (let n = 0; n < 150; n++) { const u = (rnd() * 2 - 1) * (hw - 6), v = (rnd() * 2 - 1) * (hd - 6); if (polys.every((p) => distPoly(u, v, p) > 7)) tr(u, v, 0.8 + rnd() * 0.5); }
    for (const sg of [-1, 1]) for (let u = -hw + 10; u < hw - 8; u += 14) tr(u, sg * (hd - 5), 0.9);
    for (const sg of [-1, 1]) for (let v = -hd + 10; v < hd - 8; v += 14) tr(sg * (hw - 5), v, 0.9);
    for (let u = -hw + 12; u < hw - 12; u += 36) for (const v of [-hd + 8, hd - 8]) E.box(R(u - 1.2, u + 1.2, v - 0.4, v + 0.4), y0, y0 + 0.5, C(V3.PAL.c_7a5a3a));
  }
  V3.PlazaCultura = { DATOS, PLAZA, EST, modelar };
})();
