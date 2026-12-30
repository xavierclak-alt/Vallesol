/* Vallesol v3 — objetos de parque con forma real: fuente de piedra de dos tazas con chorros, banca de listones con costados de hierro,
   farola de fundición con linterna, papelera, mesa de pícnic, juegos infantiles (columpios con cadenas, tobogán curvo con escalera,
   balancín, caballito de resorte), monumento, glorieta, pérgola con enredadera, jardín de flores, seto, estanque con rocas y juncos, quiosco.
   Solo define la FORMA de cada objeto: parques.js sigue encargándose de dónde van, cuánto cuestan y qué hace la gente con ellos.
   Todo color sale de V3.PAL (c_RRGGBB); mallas hechas con tornos (lathe) y tubos propios porque three.bundle.js no trae esas geometrías. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, PI = Math.PI;
  const col = (h) => { const v = V3.PAL['c_' + h]; if (v == null) throw new Error('color fuera de la paleta: c_' + h); return new T.Color(v); };

  const { mk, lathe, tubo, barra, arco, caja, bola, canal } = V3.Props.G; /* herramientas de forma: props.js */

  /* d = { E, y0, Q, th, p, rng, hw, hd, c } ; devuelve true si dibujó el elemento */
  V3.ParqueObj = {
    dibujar(e, d) {
      const { E, y0, Q, th, rng, hw, hd } = d, mb = E.mb('plain'), qy = new T.Quaternion(), qe = new T.Quaternion(), eu = new T.Euler();
      const g = (geo, u, h, v, o, c) => { o = o || {}; const q = Q(u, v); qy.setFromAxisAngle(new T.Vector3(0, 1, 0), -th); eu.set(o.rx || 0, -(o.ry || 0), o.rz || 0, 'YXZ'); qe.setFromEuler(eu); V3.addGeo(mb, geo, new T.Matrix4().compose(new T.Vector3(q[0], y0 + h, q[1]), qy.clone().multiply(qe), new T.Vector3(1, 1, 1)), c); };
      const madera = col('7a5a3a'), maderaO = col('6b4e36'), hierro = col('3b4046'), metal = col('5c636b'), blanco = col('e8eef2');
      const piedra = col('d8d6ce'), piedraO = col('b7b2a4'), piedraC = col('cfc9ba'), agua = col('4aa8c8'), chorro = col('bfe8ff'), bronce = col('5f8a72');
      const pp = (id, u, v, phi, o) => { const q = Q(u, v); V3.Props.poner(mb, id, q[0], y0, q[1], -th + (phi || 0), o); };
      const hoja = (k) => col(['2f6a36', '2f8a3a', '3a8a5a', '4f9a48'][k % 4]);
      switch (e) {
        case 'banca': pp('banca', 0, 0, PI); return true;
        case 'farola': pp('farola', 0, 0, 0); return true;
        case 'papelera': pp('papelera', 0, 0, 0); return true;
        case 'mesa': pp('mesa', 0, 0, 0); return true;
        case 'fuente': case 'estatua': case 'glorieta': case 'pergola': case 'quiosco': pp(e, 0, 0, 0); return true;
        case 'infantil': { infantil(d, g, { madera, maderaO, metal }); return true; }
        case 'flores': { /* parterre con borde de piedra redondeado, mata verde y flores sobre tallos */
          const c = d.c, W = c.w - 0.2, D = c.d - 0.2;
          for (const [u, v, w, dd] of [[0, -D / 2, W, 0.3], [0, D / 2, W, 0.3], [-W / 2, 0, 0.3, D], [W / 2, 0, 0.3, D]]) g(caja(w + 0.1, 0.34, dd + 0.1), u, 0, v, 0, piedraO);
          g(caja(W - 0.3, 0.3, D - 0.3), 0, 0, 0, 0, col('5a4030'));
          const cols = [col('e0507a'), col('f2c94c'), col('b06ae0'), col('ff8a3c'), col('f4f0e6')];
          for (let i = 0; i < 70; i++) { const u = (rng() - 0.5) * (W - 0.6), v = (rng() - 0.5) * (D - 0.6), h = 0.28 + rng() * 0.45; g(barra([0, 0.28, 0], [0, h + 0.28, 0], 0.012, 4), u, 0, v, 0, hoja(1)); g(bola(0.09 + rng() * 0.05, 5), u, h + 0.3, v, 0, cols[(i * 7 + ((rng() * 3) | 0)) % 5]); if (i % 3 === 0) g(bola(0.2, 6), u + 0.1, 0.35, v, 0, hoja(i)); }
          return true; }
        case 'seto': { /* cadena de matas redondeadas sobre un núcleo, no un bloque */
          const L = d.c.w, ne = Math.max(2, Math.round(L / 0.8)); g(caja(L - 0.4, 0.6, d.c.d * 0.7), 0, 0.2, 0, 0, hoja(0));
          for (let i = 0; i < ne; i++) { const u = -L / 2 + 0.4 + (L - 0.8) * i / (ne - 1), r = 0.55 + rng() * 0.12; g(bola(r, 8), u, 0.65 + rng() * 0.12, (rng() - 0.5) * 0.15, 0, hoja(i)); }
          return true; }
        case 'estanque': { /* orilla de rocas, agua con nenúfares y juncos con espigas */
          const r = 6.2, o = [], a = []; for (let k = 0; k < 18; k++) { const t = k / 18 * PI * 2, rr = r * (1 + 0.1 * Math.sin(t * 3 + d.p.u)); o.push(Q(Math.cos(t) * rr, Math.sin(t) * rr)); a.push(Q(Math.cos(t) * (rr - 0.8), Math.sin(t) * (rr - 0.8))); }
          E.flat(o, y0 + 0.1, col('9d9a90')); E.flat(a, y0 + 0.13, col('3a8fb0'));
          for (let k = 0; k < 26; k++) { const t = k / 26 * PI * 2 + rng() * 0.1, rr = r * (1 + 0.1 * Math.sin(t * 3 + d.p.u)) - 0.1 + rng() * 0.5, s = 0.35 + rng() * 0.35; g(bola(1, 6), Math.cos(t) * rr, 0.15, Math.sin(t) * rr, { ry: rng() * 6 }, [piedraO, piedraC, col('9d9a90')][k % 3]); const gg = bola(1, 6); gg.scale(s * 1.3, s * 0.7, s); g(gg, Math.cos(t) * rr, 0.1 + s * 0.3, Math.sin(t) * rr, { ry: rng() * 6 }, [piedraO, piedraC, col('9d9a90')][k % 3]); }
          for (let k = 0; k < 9; k++) { const t = k * 0.85 + rng(), rr = 4.0 + rng() * 1.3, h = 1.3 + rng() * 0.7, u = Math.cos(t) * rr, v = Math.sin(t) * rr; g(barra([0, 0.1, 0], [(rng() - 0.5) * 0.2, h, (rng() - 0.5) * 0.2], 0.03, 4), u, 0, v, 0, col('6f8a3c')); if (k % 2 === 0) g(barra([0, h - 0.05, 0], [0, h + 0.3, 0], 0.07, 5), u, 0, v, 0, col('6b4e36')); }
          for (const [u, v, s] of [[1.5, 0.5, 0.5], [-1.8, -1.5, 0.42], [0.4, -2.4, 0.38]]) { const lp = lathe([[0, 0], [s, 0], [s, 0.03]], 10); g(lp, u, 0.15, v, 0, col('4f9a52')); g(bola(0.1, 5), u + 0.1, 0.2, v, 0, col('f4f0e6')); }
          return true; }
        default: return false;
      }
    },
  };

  /* zona infantil: arenero con troncos, columpios con cadenas, tobogán con escalera, balancín y caballito de resorte */
  function infantil(d, g, M) {
    const { hw, hd, E, y0, Q, th } = d, mb = E.mb('plain'), pp = (id, u, v, phi, o) => { const q = Q(u, v); V3.Props.poner(mb, id, q[0], y0, q[1], -th + (phi || 0), o); }, { madera, maderaO, metal } = M, rojo = col('d9453a'), azul = col('2a6fb0'), amar = col('f2c94c'), verde = col('2a9d5a'), rosa = col('e0507a'), negro = col('1c1c1e');
    E.flat([Q(-hw, -hd), Q(hw, -hd), Q(hw, hd), Q(-hw, hd)], y0 + 0.1, col('d9c48f'));
    for (let u = -hw + 0.5; u < hw; u += 1.0) { g(barra([-0.5, 0, 0], [0.5, 0, 0], 0.13, 7), u, 0.15, -hd + 0.1, 0, maderaO); g(barra([-0.5, 0, 0], [0.5, 0, 0], 0.13, 7), u, 0.15, hd - 0.1, 0, maderaO); }
    for (let v = -hd + 0.5; v < hd; v += 1.0) { g(barra([0, 0, -0.5], [0, 0, 0.5], 0.13, 7), -hw + 0.1, 0.15, v, 0, maderaO); g(barra([0, 0, -0.5], [0, 0, 0.5], 0.13, 7), hw - 0.1, 0.15, v, 0, maderaO); }
    /* columpios y tobogán: modelos comunes (props.js) */
    for (const v of [-1.1, 1.1]) pp('columpio', -2.8, v, PI / 2);
    pp('tobogan', 3.0, 1.6, PI / 2);
    /* balancín */
    g(caja(0.3, 0.45, 0.3), 0, 0.1, -3.0, 0, metal); g(caja(0.12, 0.7, 0.1), 0, 0.1, -3.0, 0, metal);
    g(caja(3.0, 0.09, 0.3), 0, 0.55, -3.0, { rz: 0.17 }, verde);
    for (const s of [-1, 1]) { g(caja(0.3, 0.04, 0.3), s * 1.3, 0.55 + s * -0.21 + 0.25, -3.0, 0, madera); g(barra([0, 0, 0], [0, 0.28, 0], 0.015, 4), s * 1.05, 0.55 - s * 0.19 + 0.12, -3.0, 0, metal); }
    /* caballito de resorte */
    const cu = 0.2, cv = 2.7;
    g(lathe([[0.3, 0], [0.28, 0.04], [0.1, 0.06]], 10), cu, 0.1, cv, 0, rojo);
    for (let i = 0; i < 4; i++) g(arco(0, 0.18 + i * 0.1, 0.09, 0, PI * 2, 0.018, 8, 4, 'xz'), cu, 0.1, cv, 0, metal);
    g(barra([-0.35, 0.62, 0], [0.35, 0.68, 0], 0.15, 7), cu, 0.1, cv, 0, amar); g(barra([0.35, 0.68, 0], [0.55, 1.0, 0], 0.09, 7), cu, 0.1, cv, 0, amar); g(bola(0.12, 7), cu + 0.6, 1.1, cv, 0, amar);
    g(caja(0.3, 0.04, 0.3), cu - 0.05, 0.78, cv, 0, azul); g(barra([0, 0, -0.18], [0, 0, 0.18], 0.015, 4), cu + 0.45, 1.05, cv, 0, metal);
  }
})();
