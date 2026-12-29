/* Vallesol v3 — puerto de carga y aeropuerto (menú Transporte → Puertos y aeropuertos).
   Son servicios normales (Servicios.registrar, m:'cultural', cat 'tp'); el dibujo está en Puertos.modelar (lo llama civicos.js).
   Puerto: debe tener el muelle sobre la costa (la fila trasera en el agua). Aeropuerto: gran solar plano con pista, terminal y torre.
   Ambos dan ingresos diarios fijos (def.ing) y cuestan mantenimiento. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, S = V3.Servicios, C = (h) => new T.Color(h);
  const LISTA = [
    { id: 'puerto', cat: 'tp', n: 'Puerto de carga', ic: '⚓', w: 130, d: 100, costo: 90000, mant: 700, ing: 1300, costero: true, r: 0, m: 'cultural', c: { tipo: 'puerto' } },
    { id: 'aerodromo', cat: 'tp', n: 'Aeródromo', ic: '🛩️', w: 150, d: 90, costo: 30000, mant: 260, ing: 420, r: 0, m: 'cultural', c: { tipo: 'aeropuerto', sub: 'peq' } },
    { id: 'embarcadero', cat: 'tp', n: 'Embarcadero pesquero', ic: '🎣', w: 76, d: 54, costo: 22000, mant: 190, ing: 300, costero: true, r: 0, m: 'cultural', c: { tipo: 'puerto', sub: 'peq' } },
    { id: 'aeropuerto', cat: 'tp', n: 'Aeropuerto internacional', ic: '✈️', w: 280, d: 150, costo: 160000, mant: 1100, ing: 2100, r: 0, m: 'cultural', c: { tipo: 'aeropuerto' } },
  ];
  /* bóveda de medio punto: arco elíptico de 'alto' m sobre el plano (u0..u1 a lo largo, v0..v1 de lado) con franjas de chapa y tapas en los extremos */
  V3.Boveda = function (E, P, u0, u1, v0, v1, y, alto, col, N, sw) { /* sw: el arco cruza u (el largo va en v) */
    if (sw) return V3.Boveda(E, (a, b) => P(b, a), v0, v1, u0, u1, y, alto, col, N);
    const mb = E.mb('plain'), n = N || 12, K = col.clone ? col : new T.Color(col), osc = K.clone().multiplyScalar(0.86), V = (u, v, yy) => { const p = P(u, v); return [p[0], yy, p[1]]; };
    for (let i = 0; i < n; i++) {
      const t0 = i / n, t1 = (i + 1) / n, va = v0 + (v1 - v0) * t0, vb = v0 + (v1 - v0) * t1, ya = y + alto * Math.sqrt(Math.max(0, 1 - Math.pow(2 * t0 - 1, 2))), yb = y + alto * Math.sqrt(Math.max(0, 1 - Math.pow(2 * t1 - 1, 2))), k = i % 2 ? osc : K;
      const a = V(u0, va, ya), b = V(u1, va, ya), c = V(u1, vb, yb), d = V(u0, vb, yb); mb.quad(a, b, c, d, k, 1, 1); mb.quad(d, c, b, a, k, 1, 1);
      for (const u of [u0, u1]) { const e = V(u, va, y), f = V(u, vb, y), g = V(u, vb, yb), h = V(u, va, ya); mb.quad(e, f, g, h, osc, 1, 1); mb.quad(h, g, f, e, osc, 1, 1); }
    }
  };
  const DESC = {
    puerto: 'Muelle con grúas pórtico, un buque de carga, patio de contenedores y almacén. Va en la costa: el frente en tierra junto a una calle y el muelle sobre el agua. Genera ingresos por comercio exterior.',
    aerodromo: 'Aeropuerto pequeño: pista de 130 m, terminal, torre, hangar y dos avionetas. Es el que se regala al empezar. Admite un helipuerto como ampliación (Inspeccionar > Ampliar). Genera pocos ingresos y poco ruido.',
    embarcadero: 'Puerto pequeño: muelle de pescadores con lonjas, nave frigorífica, grúa ligera, lanchas y faro. Va en la costa. Es el primer escalón antes del puerto de carga.',
    aeropuerto: 'Pista de 240 m con señalización, calle de rodaje, plataforma con aviones, terminal, torre de control y hangares. Necesita un solar grande y plano junto a una calle. Genera ingresos por vuelos y turismo.',
  };
  for (const d of LISTA) { S.CAP[d.id] = 0; S.registrar(d); }

  /* ---------- dibujo ---------- */
  const PINTURAS = [0x2a5aa0, 0xc8372d, 0x2e8a5a, 0xe08a30, 0x6a3a8a];
  /* avión de pasillo único visto desde arriba: fuselaje con morro y cola afilados, alas en flecha con aletas, motores bajo las alas, deriva y estabilizadores.
     (U, V) = centro; ax 'u' o 'v' = eje del fuselaje; dir = hacia dónde mira el morro (+1/-1) */
  function avion(E, H, U, V, ax, dir, k, esc, y) {
    const { P } = H, F = (f, l) => { f *= esc; l *= esc; return ax === 'v' ? P(U + l, V + dir * f) : P(U + dir * f, V + l); }, Q = (a, b, c, d) => [F(...a), F(...b), F(...c), F(...d)], R2 = (f0, f1, l0, l1) => Q([f0, l0], [f1, l0], [f1, l1], [f0, l1]);
    const bl = C(0xf2f2ee), az = C(PINTURAS[k % PINTURAS.length]), gris = C(0xb8bec4), osc = C(0x1c2630), y0 = y, h = (v) => y0 + v * esc;
    E.box(R2(-15, 12, -1.8, 1.8), h(1.9), h(5.6), bl); E.box(R2(12, 16.5, -1.3, 1.3), h(2.4), h(5.0), bl); E.box(R2(16.5, 18.2, -0.8, 0.8), h(3.0), h(4.4), bl);
    E.box(R2(-22, -15, -1.3, 1.3), h(3.0), h(5.2), bl); E.box(R2(-26, -22, -0.7, 0.7), h(3.6), h(5.0), bl);
    E.box(R2(-14, 11, -1.83, 1.83), h(2.2), h(2.7), az); E.box(R2(-14, 11, -1.83, 1.83), h(3.9), h(4.3), osc); E.box(R2(12.5, 15.5, -1.31, 1.31), h(3.9), h(4.5), osc); /* franja de color, ventanillas y cabina */
    for (const s of [-1, 1]) {
      E.box(Q([3, 1.7 * s], [-4, 1.7 * s], [-11, 17.5 * s], [-8, 17.5 * s]), h(2.5), h(2.9), gris); E.box(R2(-11.5, -8, 17.5 * s - 0.2, 17.5 * s + 0.2), h(2.9), h(4.4), az); /* ala en flecha y aleta */
      E.box(R2(-2.5, 4, 6 * s - 1.15, 6 * s + 1.15), h(1.3), h(3.4), gris); E.box(R2(4, 4.4, 6 * s - 1.0, 6 * s + 1.0), h(1.5), h(3.2), osc); /* motor y entrada de aire */
      E.box(Q([-19, 1.3 * s], [-22, 1.3 * s], [-26, 6.5 * s], [-24, 6.5 * s]), h(4.3), h(4.6), gris); /* estabilizador */
    }
    E.box(R2(-23, -16, -0.25, 0.25), h(5.2), h(8.6), az); E.box(R2(-21, -17.5, -0.25, 0.25), h(8.6), h(11), az);
  }
  /* cifra de pista con siete segmentos (para «09» y «27»): (u0, vc) = pie y centro; arr = +1 si «arriba» apunta a +u */
  function cifra(E, H, d, u0, vc, arr, y) {
    const { R } = H, S = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' }[d], w = 3.6, h = 8, g = 0.9, col = C(0xf4f4f0);
    const seg = (x0, x1, y0, y1) => { const a = u0 + arr * y0, b = u0 + arr * y1; E.flat(R(Math.min(a, b), Math.max(a, b), vc + arr * (x0 - w / 2), vc + arr * (x1 - w / 2) > vc + arr * (x0 - w / 2) ? vc + arr * (x1 - w / 2) : vc + arr * (x0 - w / 2)), y, col); };
    const sg = (x0, x1, y0, y1) => { const ua = u0 + arr * y0, ub = u0 + arr * y1, va = vc + arr * (x0 - w / 2), vb = vc + arr * (x1 - w / 2); E.flat(R(Math.min(ua, ub), Math.max(ua, ub), Math.min(va, vb), Math.max(va, vb)), y, col); };
    const m = { a: [0, w, h - g, h], b: [w - g, w, h / 2, h], c: [w - g, w, 0, h / 2], d: [0, w, 0, g], e: [0, g, 0, h / 2], f: [0, g, h / 2, h], g: [0, w, h / 2 - g / 2, h / 2 + g / 2] };
    for (const c of S) sg(...m[c]);
  }
  function modelar(E, def, SV, H) {
    const { w, d } = SV, { P, R, y0 } = H, hw = w / 2, hd = d / 2, tipo = def.c.tipo;
    const conc = V3.tint('concreto', 0.12), asf = V3.col('asfalto'), blanco = C(0xf4f4f0), amar = C(0xe6c030), gris = C(0x8a9097);
    const base = (v0, v1, col, h) => E.box(R(-hw, hw, v0, v1), y0 - 12, y0 + (h || 0.1), col || conc);
    const mastil = (u, v, hh) => { const q = P(u, v); E.cyl(q[0], y0, q[1], 0.22, hh, C(0x6a727a), 0.16); E.box(R(u - 1.4, u + 1.4, v - 0.5, v + 0.5), y0 + hh, y0 + hh + 0.6, C(0x3a4048)); E.box(R(u - 1.2, u + 1.2, v - 0.4, v + 0.4), y0 + hh - 0.1, y0 + hh, C(0xfff1c8)); };
    const valla = (u0, v0, u1, v1, hh) => { const a = P(u0, v0), b = P(u1, v1), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * 0.08, nz = dx / l * 0.08; E.box([[a[0] - nx, a[1] - nz], [b[0] - nx, b[1] - nz], [b[0] + nx, b[1] + nz], [a[0] + nx, a[1] + nz]], y0, y0 + (hh || 2.2), C(0x7a828a)); };
    const auto = (u, v, c) => { E.box(R(u - 2.2, u + 2.2, v - 0.9, v + 0.9), y0 + 0.2, y0 + 1.0, C(c)); E.box(R(u - 1.2, u + 1.0, v - 0.8, v + 0.8), y0 + 1.0, y0 + 1.5, C(0x1c2630)); };
    if (tipo === 'puerto' && def.c.sub === 'peq') {
      const yb = y0 + 0.1, vq = hd - 14, bx = (u0, u1, v0, v1, a, b2, c) => E.box(R(u0, u1, v0, v1), yb + a, yb + b2, C(c)), fl = (u0, u1, v0, v1, a, c) => E.flat(R(u0, u1, v0, v1), yb + a, C(c));
      base(-hd, vq + 4, conc, 0.1);
      fl(-hw + 1, hw - 1, -hd + 1, -hd + 9, 0.06, 0x3a3e42); for (let u = -hw + 4; u < hw - 4; u += 3) fl(u, u + 0.12, -hd + 2, -hd + 6, 0.08, 0xf4f4f0);
      bx(-hw + 4, -hw + 8.4, -hd + 9, -hd + 12, 0, 2.6, 0xe8e4da); bx(-hw + 3.6, -hw + 8.8, -hd + 8.6, -hd + 12.4, 2.6, 2.9, 0xc8372d); bx(-hw + 8.6, hw - 1, -hd + 10.4, -hd + 10.7, 0, 1.3, 0x7a828a); /* garita y reja */
      /* nave frigorífica a dos aguas con puertas y rótulo */
      { const n0 = -hw + 12, n1 = -hw + 40, v0 = -hd + 14, v1 = -hd + 32; bx(n0, n1, v0, v1, 0, 4.2, 0xd8dde2); V3.Boveda(E, P, n0 - 0.3, n1 + 0.3, v0 - 0.3, v1 + 0.3, y0 + 4.3, 5.2, C(0xc8d0d6), 12);
        for (let u = n0 + 3; u < n1 - 3; u += 7) bx(u, u + 4, v1, v1 + 0.25, 0, 3.8, 0x2a5aa0); bx(n0 + 3, n1 - 3, v1, v1 + 0.2, 4.2, 5, 0xf4f4f0); bx(n0 + 5, n1 - 5, v1, v1 + 0.25, 4.3, 4.9, 0x2a5aa0); }
      /* lonja: mostrador abierto con toldo a rayas, cajas de pescado y hielo */
      { const l0 = -hw + 46, l1 = -hw + 66, v0 = -hd + 16, v1 = -hd + 26; bx(l0, l1, v0, v1, 0, 3.2, 0xe9dfc8); bx(l0 - 0.6, l1 + 0.6, v1 - 0.2, v1 + 4.4, 3.4, 3.7, 0xf4f4f0); for (let u = l0 - 0.6; u < l1 + 0.6; u += 1.6) bx(u, u + 0.8, v1 - 0.2, v1 + 4.4, 3.45, 3.75, 0xc8372d); for (const u of [l0, l1]) bx(u - 0.1, u + 0.1, v1 + 4, v1 + 4.2, 0, 3.4, 0x6a727a);
        for (let i = 0; i < 6; i++) bx(l0 + 1 + i * 2.8, l0 + 3 + i * 2.8, v1 + 0.8, v1 + 2.2, 0, 0.7 + (i % 2) * 0.3, [0x2a6fb0, 0xf4f4f0][i % 2]); }
      /* grúa ligera sobre rieles junto al muelle, depósito de combustible, redes y camiones */
      { const gu = hw - 16; bx(gu - 1.2, gu + 1.2, vq - 4, vq - 1.6, 0, 8, 0xe0b030); bx(gu - 0.5, gu + 0.5, vq - 3.4, vq + 6, 8, 8.8, 0xe0b030); bx(gu - 0.1, gu + 0.1, vq + 5.4, vq + 5.6, 3.8, 8, 0x3a4048); bx(gu - 0.6, gu + 0.6, vq + 5.0, vq + 6.2, 3.2, 3.8, 0x3a4048); }
      { const q = P(hw - 10, -hd + 20); E.cyl(q[0], y0, q[1], 2.6, 4, C(0xe8e4da), 2.6); E.cyl(q[0], y0 + 4, q[1], 2.7, 0.3, C(0xc0392b)); }
      for (let i = 0; i < 4; i++) bx(-hw + 4 + i * 2.6, -hw + 6.4 + i * 2.6, vq - 9, vq - 7, 0, 0.9, [0x2a7a8a, 0x3a6a4a][i % 2]); /* montones de red */
      bx(hw - 44, hw - 41.4, -hd + 12, -hd + 14.2, 0.4, 2.4, 0xf4f4f0); bx(hw - 41.2, hw - 34, -hd + 12.1, -hd + 14.1, 0.5, 2.2, 0x2a6fb0); bx(hw - 44, hw - 34, -hd + 11.9, -hd + 14.3, 0, 0.5, 0x2a2e32);
      /* muelle: losa con bitas, defensas de neumático y pantalán en T con escalera */
      bx(-hw + 2, hw - 2, vq, vq + 4, -0.1, 0.5, 0x8a9097); for (let u = -hw + 6; u < hw - 4; u += 8) { bx(u, u + 0.7, vq + 0.4, vq + 1.1, 0.5, 1.2, 0x2a2e32); bx(u, u + 1.2, vq + 4, vq + 4.4, -0.6, 0, 0x1c1c1e); }
      bx(-hw + 18, -hw + 21, vq + 4, hd + 6, -0.1, 0.4, 0x7a5a3a); bx(-hw + 12, -hw + 38, hd - 5, hd - 2, -0.1, 0.4, 0x7a5a3a); for (let v = vq + 5; v < hd + 5; v += 2) bx(-hw + 17.7, -hw + 18, v, v + 0.3, 0, 1.1, 0x5a4028), bx(-hw + 21, -hw + 21.3, v, v + 0.3, 0, 1.1, 0x5a4028);
      /* lanchas de pesca: casco con proa, cabina, mástil y franja de color */
      [[-hw + 26, 0, 0xc8372d], [-hw + 44, 1, 0x2a5aa0], [-hw + 58, 0, 0x2e8a5a], [hw - 8, 1, 0xe0a030]].forEach(([u, k, c], i) => { const v = vq + 7 + (i % 2) * 2; E.box([P(u - 2.2, v), P(u + 2.2, v), P(u + 2.2, v + 7.2), P(u + 0.5, v + 10.6), P(u - 0.5, v + 10.6), P(u - 2.2, v + 7.2)], yb - 0.3, yb + 0.9, C(c)); E.box([P(u - 1.9, v + 0.2), P(u + 1.9, v + 0.2), P(u + 1.9, v + 6.8), P(u + 0.3, v + 9.8), P(u - 0.3, v + 9.8), P(u - 1.9, v + 6.8)], yb + 0.9, yb + 1.05, C(0xb9824a)); bx(u - 1.5, u + 1.5, v + 1.5, v + 4.2, 0.9, 3.0, 0xf4f4f0); bx(u - 1.55, u + 1.55, v + 2.0, v + 3.2, 1.8, 2.4, 0x1c2630); bx(u - 0.1, u + 0.1, v + 3, v + 3.2, 3, 6, 0x6a727a); bx(u - 2.25, u + 2.25, v + 0.2, v + 8.8, 0.5, 0.65, 0xf4f4f0); });
      /* faro de 14 m al final del muelle y bandera */
      { const fu = hw - 2.5, fv = vq + 2; E.cyl(P(fu, fv)[0], y0, P(fu, fv)[1], 1.7, 9, C(0xf4f4f0), 1.1); E.cyl(P(fu, fv)[0], y0 + 3, P(fu, fv)[1], 1.5, 1.6, C(0xc8372d), 1.4); E.cyl(P(fu, fv)[0], y0 + 6, P(fu, fv)[1], 1.25, 1.6, C(0xc8372d), 1.2); E.cyl(P(fu, fv)[0], y0 + 9, P(fu, fv)[1], 1.5, 0.4, C(0x3a4048), 1.5); bx(fu - 0.9, fu + 0.9, fv - 0.9, fv + 0.9, 9.4, 11.4, 0xfff1c8); bx(fu - 1.3, fu + 1.3, fv - 1.3, fv + 1.3, 11.4, 11.9, 0xc8372d); }
      /* cabaña-bar con techo de palma, mesas con sombrilla, barriles, cajas de pescado, secadero de redes, boyas y gaviotas */
      { const bu = hw - 30, bv = -hd + 24; bx(bu - 4, bu + 4, bv - 3, bv + 3, 0, 3.0, 0xe9dfc8); const q = P(bu, bv); E.cone(q[0], y0 + 3.0, q[1], 6.2, 3.0, C(0xb59a5a)); bx(bu - 1, bu + 1, bv - 3.05, bv - 2.9, 0, 2.2, 0x6a4a2a); bx(bu - 3, bu - 1.6, bv - 3.05, bv - 2.9, 1.0, 2.0, 0x2a7a8a);
        for (const [mu, mv, k] of [[bu - 7, bv + 6, 0xc8372d], [bu, bv + 8, 0x2a5aa0], [bu + 7, bv + 6, 0xe0b030]]) { bx(mu - 0.9, mu + 0.9, mv - 0.9, mv + 0.9, 0.7, 0.85, 0x7a5a3a); bx(mu - 0.08, mu + 0.08, mv - 0.08, mv + 0.08, 0, 2.4, 0x6a727a); const s = P(mu, mv); E.cone(s[0], yb + 2.4, s[1], 1.9, 0.5, C(k)); for (const du of [-1.4, 1.4]) bx(mu + du - 0.35, mu + du + 0.35, mv - 0.35, mv + 0.35, 0, 0.5, 0x2a2e32); } }
      for (let i = 0; i < 5; i++) { const q = P(-hw + 6 + (i % 3) * 1.3, -hd + 33 + (i >> 1) * 1.3); E.cyl(q[0], y0, q[1], 0.5, 1.1, C(i % 2 ? 0x2a5aa0 : 0xc8372d), 0.5); }
      for (let i = 0; i < 6; i++) bx(-hw + 14 + (i % 3) * 1.4, -hw + 15.2 + (i % 3) * 1.4, vq - 4.5 + (i >> 1) * 1.1, vq - 3.5 + (i >> 1) * 1.1, 0, 0.55, i % 2 ? 0xf4f4f0 : 0x6aa0c8);
      for (const u of [-hw + 46, -hw + 54]) bx(u, u + 0.2, vq - 11, vq - 10.8, 0, 3.2, 0x7a5a3a); bx(-hw + 46, -hw + 54.2, vq - 11, vq - 10.8, 3.0, 3.2, 0x7a5a3a); for (let k = 0; k < 7; k++) bx(-hw + 46.3 + k * 1.1, -hw + 46.9 + k * 1.1, vq - 10.95, vq - 10.85, 0.8, 3.0, 0x2a7a8a);
      for (let i = 0; i < 7; i++) { const u = -hw + 6 + i * 9.5; bx(u, u + 0.5, vq + 0.3, vq + 0.8, 1.2, 1.6, 0xf4f4f0); if (i % 2) { const q = P(u + 3, vq + 5.2); E.cyl(q[0], y0 - 0.1, q[1], 0.4, 0.7, C(i % 4 === 1 ? 0xe05a20 : 0xf4f4f0), 0.4); } }
      for (const [u, v] of [[-hw + 3, -hd + 16], [hw - 4, -hd + 6], [hw - 4, -hd + 36]]) E.tree(P(u, v)[0], P(u, v)[1], 1);
      return;
    }
    if (tipo === 'puerto') {
      /* --- utilidades con geometría real: vigas inclinadas, cilindros de 20 lados, extrusiones, ruedas --- */
      const mbp = E.mb('plain'), MB = new T.Matrix4().makeRotationY(-SV.rot).setPosition(SV.x, 0, SV.z), ONE = new T.Vector3(1, 1, 1), QI = new T.Quaternion(), EJEX = new T.Vector3(1, 0, 0);
      const put = (geo, u, y, v, q, col) => { V3.addGeo(mbp, geo, MB.clone().multiply(new T.Matrix4().compose(new T.Vector3(u, y0 + y, v), q || QI, ONE)), col); };
      const viga = (a, b, w, col, h2) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(); if (L < 0.01) return; put(new T.BoxGeometry(L, w, h2 || w), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, new T.Quaternion().setFromUnitVectors(EJEX, d.normalize()), col); };
      const cil = (u, y, v, r, h, col, rt, seg) => put(new T.CylinderGeometry(rt == null ? r : rt, r, h, seg || 20), u, y + h / 2, v, null, col);
      const rueda = (u, y, v, r, ancho, eje) => put(new T.CylinderGeometry(r, r, ancho, 14), u, y, v, new T.Quaternion().setFromAxisAngle(new T.Vector3(eje === 'u' ? 0 : 0, 0, 1), eje === 'u' ? 0 : Math.PI / 2).multiply(eje === 'u' ? new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), Math.PI / 2) : QI), C(0x15171a));
      const vq = hd - 17, col = [0xc0392b, 0x2a6fb0, 0xe0a030, 0x2e8a5a, 0xe8e4da, 0x7a3a8a, 0x3a4a5a, 0xd8661c, 0x1d7a8a], jit = (c, k) => { const o = new T.Color(c); o.offsetHSL(0, 0, ((k * 37) % 11 - 5) * 0.008); return o; };
      /* contenedor de 12 m: caja con nervaduras verticales, marcos de esquina, puertas en un extremo y barras de cierre */
      const contenedor = (u, y, v, k, largo) => {
        const L = largo || 12.2, c = jit(col[k % col.length], k), oscuro = new T.Color(c).multiplyScalar(0.72);
        E.box(R(u, u + L, v, v + 2.5), y0 + y, y0 + y + 2.6, c);
        for (let r = 0.4; r < L - 0.3; r += 0.55) { put(new T.BoxGeometry(0.16, 2.2, 0.1), u + r, y + 1.3, v - 0.04, null, oscuro); put(new T.BoxGeometry(0.16, 2.2, 0.1), u + r, y + 1.3, v + 2.54, null, oscuro); }
        put(new T.BoxGeometry(0.3, 2.62, 2.64), u + 0.15, y + 1.3, v + 1.25, null, new T.Color(0x2a2e32)); put(new T.BoxGeometry(0.3, 2.62, 2.64), u + L - 0.15, y + 1.3, v + 1.25, null, new T.Color(0x2a2e32));
        for (const z of [0.7, 1.8]) put(new T.BoxGeometry(0.06, 2.3, 0.07), u + L + 0.02, y + 1.3, v + z, null, new T.Color(0x9aa0a6));
      };
      base(-hd, hd, conc, 0.1);
      /* acceso: calzada, garita con barrera, vallado */
      E.flat(R(-hw + 1, hw - 1, -hd + 1, -hd + 12), y0 + 0.14, asf); for (let u = -hw + 4; u < -hw + 44; u += 3) E.flat(R(u, u + 0.12, -hd + 2, -hd + 7), y0 + 0.17, blanco);
      E.box(R(-hw + 50, -hw + 53, -hd + 4, -hd + 7), y0, y0 + 2.8, C(0xd8d4c8)); put(new T.BoxGeometry(4.2, 0.3, 4.2), -hw + 51.5, 2.95, -hd + 5.5, null, C(0x5a626a)); put(new T.BoxGeometry(0.1, 1.2, 3), -hw + 50, 1.6, -hd + 5.5, null, C(0xbfe0ea)); viga([-hw + 53.5, 1.1, -hd + 5.5], [-hw + 60.5, 1.1, -hd + 5.5], 0.14, C(0xe05a20)); for (let s = 0; s < 6; s++) put(new T.BoxGeometry(0.5, 0.14, 0.16), -hw + 54 + s * 1.2, 1.1, -hd + 5.5, null, C(0xf4f4f0));
      valla(-hw + 0.5, -hd + 1.5, -hw + 48, -hd + 1.5, 2.4); valla(-hw + 62, -hd + 1.5, hw - 0.5, -hd + 1.5, 2.4); valla(-hw + 0.5, -hd + 1.5, -hw + 0.5, vq - 2, 2.4); valla(hw - 0.5, -hd + 1.5, hw - 0.5, vq - 2, 2.4);
      for (let u = -hw + 0.5; u < hw; u += 6) { viga([u, 2.2, -hd + 1.5], [u + 0.8, 3.0, -hd + 2.3], 0.08, C(0x6a727a)); }
      /* vía de servicio con rieles, durmientes y vagones tolva */
      const vr = -hd + 18; E.box(R(-hw, hw, vr - 1.6, vr + 1.6), y0 + 0.1, y0 + 0.2, C(0x6e6a60)); for (const s of [-0.72, 0.72]) E.box(R(-hw, hw, vr + s - 0.06, vr + s + 0.06), y0 + 0.2, y0 + 0.32, C(0x8a8e94)); for (let u = -hw + 1; u < hw; u += 1.1) E.box(R(u, u + 0.3, vr - 1.3, vr + 1.3), y0 + 0.14, y0 + 0.2, C(0x4a3a2e));
      for (const [u, c] of [[-hw * 0.5, 0x7a3a2a], [-hw * 0.5 + 15, 0x2a6fb0], [-hw * 0.5 + 30, 0x3a4a5a]]) { E.box(R(u, u + 13, vr - 1.2, vr + 1.2), y0 + 0.7, y0 + 1.0, C(0x30363c)); const sh = new T.Shape(); sh.moveTo(0, 0); sh.lineTo(13, 0); sh.lineTo(13, 2.2); sh.lineTo(12.4, 2.8); sh.lineTo(0.6, 2.8); sh.lineTo(0, 2.2); sh.closePath(); const ge = new T.ExtrudeGeometry(sh, { depth: 2.5, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 1 }); put(ge, u, 1.0, vr - 1.25, null, C(c)); for (const du of [1.6, 3.2, 9.8, 11.4]) for (const s of [-1.05, 1.05]) rueda(u + du, 0.5, vr + s, 0.45, 0.14, 'v'); }
      /* patio de contenedores con pilas corrugadas */
      let kk = 0; for (let v = -hd + 24; v < vq - 6; v += 8.2) for (let u = -hw + 8; u < hw - 28; u += 14.6) { const n = 1 + ((kk * 7 + (u | 0)) % 3); kk++; for (let l = 0; l < n; l++) contenedor(u, 0.1 + l * 2.6, v, kk + l * 3); }
      for (let v = -hd + 24; v < vq - 6; v += 8.2) E.flat(R(-hw + 5, hw - 25, v - 2.4, v - 0.1), y0 + 0.12, V3.tint('concreto', -0.1));
      /* grúas de patio (RTG): pórtico con patas en celosía, travesaño, carro, cabina, ruedas y contenedor colgado */
      for (const [u, v, rr] of [[-hw + 22, -hd + 24, 0], [-hw + 62, -hd + 40, 1]]) {
        const am = C(0xe0b030), W = 13.5, H = 10.5;
        for (const du of [0, W]) for (const dv of [-0.6, 3.6]) { viga([u + du, 0.4, v + dv], [u + du, H, v + dv], 0.36, am); rueda(u + du, 0.4, v + dv, 0.5, 0.5, 'v'); }
        for (const dv of [-0.6, 3.6]) { viga([u, 0.8, v + dv], [u + W, H - 0.4, v + dv], 0.14, am); viga([u + W, 0.8, v + dv], [u, H - 0.4, v + dv], 0.14, am); }
        for (const du of [0, W]) { viga([u + du, H, v - 0.6], [u + du, H, v + 3.6], 0.5, am); viga([u + du, 5, v - 0.6], [u + du, 5, v + 3.6], 0.14, am); }
        viga([u - 0.4, H + 0.25, v - 0.3], [u + W + 0.4, H + 0.25, v - 0.3], 0.5, am); viga([u - 0.4, H + 0.25, v + 3.3], [u + W + 0.4, H + 0.25, v + 3.3], 0.5, am);
        put(new T.BoxGeometry(3.2, 0.9, 4.6), u + 4 + rr * 3, H + 0.9, v + 1.5, null, C(0x555d66)); put(new T.BoxGeometry(1.4, 1.6, 1.4), u + 3 + rr * 3, H + 1.9, v + 3.8, null, C(0xbfe0ea));
        viga([u + 4 + rr * 3, H + 0.4, v + 0.2], [u + 4 + rr * 3, H - 5.2, v + 0.2], 0.05, C(0x30363c)); viga([u + 4 + rr * 3, H + 0.4, v + 2.8], [u + 4 + rr * 3, H - 5.2, v + 2.8], 0.05, C(0x30363c)); contenedor(u + 4 + rr * 3 - 6, H - 8.4, v + 0.2, kk + 3 + rr);
      }
      /* almacén con tejado a dos aguas, lucernarios y muelles de carga; oficina de aduana; torre de control cilíndrica */
      const al = R(hw - 28, hw - 4, -hd + 22, -hd + 62); E.block(al, y0, y0 + 9, { fac: 'concreto', tint: C(0xd8d4c8), floorH: 9, parapeto: false }); E.gable([al[1], al[2], al[3], al[0]], y0 + 9, 4, C(0x7a828a), C(0xd8d4c8));
      for (let v = -hd + 26; v < -hd + 60; v += 7) { E.box(R(hw - 28.05, hw - 27.95, v, v + 4), y0, y0 + 4.2, C(0x5a626a)); E.box(R(hw - 29.5, hw - 27.9, v - 0.2, v + 4.2), y0 + 4.4, y0 + 4.6, C(0x4a5058)); } for (let v = -hd + 28; v < -hd + 58; v += 9) put(new T.BoxGeometry(5, 0.4, 2), hw - 16, 12.2, v, null, C(0xbfe0ea));
      const ob = R(-hw + 4, -hw + 26, -hd + 2, -hd + 12); E.block(ob, y0, y0 + 9, { fac: 'vidrio', tint: C(0xbfe0f0), floorH: 4.5, roof: C(0x5a626a) }); try { E.door(ob, 0, 0.5, { porche: true }); } catch (e) { /* sin puerta */ }
      cil(-hw + 32, 0, vq - 13, 2.6, 22, C(0xe8e4da), 2.0, 16); put(new T.CylinderGeometry(4.6, 3.2, 3.6, 16), -hw + 32, y0 > -99 ? 23.8 : 0, vq - 13, null, C(0x3a8aa8)); cil(-hw + 32, 25.6, vq - 13, 4.9, 0.5, C(0xf4f4f0), 4.9, 16); cil(-hw + 32, 26.1, vq - 13, 0.14, 7, C(0xc83a3a), 0.14, 6);
      /* tanques de graneles: cilindros de 28 lados, techo cónico, pasarela en espiral y tubería */
      for (const [u, v] of [[hw - 14, vq - 18], [hw - 14, vq - 33]]) { cil(u, 0, v, 5.6, 9.4, C(0xe8e4da), 5.6, 28); put(new T.ConeGeometry(5.7, 1.6, 28), u, 10.2, v, null, C(0x8a9097)); cil(u, 4.6, v, 5.72, 0.22, C(0xc0392b), 5.72, 28); cil(u, 9.3, v, 5.9, 0.2, C(0x555d66), 5.9, 28);
        for (let a = 0; a < 9; a++) { const t0 = a / 9 * Math.PI * 2 * 1.2, t1 = (a + 1) / 9 * Math.PI * 2 * 1.2; viga([u + Math.cos(t0) * 5.8, 0.3 + a * 1.0, v + Math.sin(t0) * 5.8], [u + Math.cos(t1) * 5.8, 0.3 + (a + 1) * 1.0, v + Math.sin(t1) * 5.8], 0.12, C(0x9aa0a6), 0.9); }
        viga([u - 5.9, 0.4, v], [u - 8, 0.4, v], 0.34, C(0x7a828a)); viga([u - 8, 0.4, v], [u - 8, 0.4, v - 12], 0.34, C(0x7a828a)); }
      /* mástiles de iluminación: poste cónico con corona de focos */
      const mastil2 = (u, v, hh) => { cil(u, 0, v, 0.34, hh, C(0x6a727a), 0.16, 12); put(new T.CylinderGeometry(1.1, 0.5, 0.5, 8), u, hh + 0.2, v, null, C(0x3a4048)); for (let a = 0; a < 6; a++) { const an = a / 6 * Math.PI * 2; put(new T.BoxGeometry(0.7, 0.18, 0.5), u + Math.cos(an) * 0.9, hh + 0.55, v + Math.sin(an) * 0.9, new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 1, 0), -an), C(0xfff1c8)); } };
      for (const u of [-hw * 0.7, -hw * 0.3, hw * 0.05, hw * 0.4]) mastil2(u, vq - 3, 22); for (const u of [-hw + 6, hw - 6]) mastil2(u, -hd + 20, 16);
      /* muelle: grúas pórtico (STS) con patas en celosía, pluma en celosía con tirantes, casa de máquinas, cabina y carro; defensas semicilíndricas y bolardos */
      for (const u of [-hw * 0.5, hw * 0.1, hw * 0.55]) {
        const og = C(0xe05a20), og2 = C(0xc84a18), H1 = 24, H2 = 25.4;
        for (const du of [-5, 5]) for (const dv of [-0.4, 4.2]) { viga([u + du, 0, vq + dv], [u + du, H1, vq + dv], 0.7, og); }
        for (const du of [-5, 5]) { viga([u + du, 1, vq - 0.4], [u + du, 12, vq + 4.2], 0.22, og2); viga([u + du, 1, vq + 4.2], [u + du, 12, vq - 0.4], 0.22, og2); viga([u + du, 12, vq - 0.4], [u + du, H1 - 1, vq + 4.2], 0.22, og2); viga([u + du, 12, vq + 4.2], [u + du, H1 - 1, vq - 0.4], 0.22, og2); viga([u + du, 12, vq - 0.4], [u + du, 12, vq + 4.2], 0.3, og2); viga([u + du, H1, vq - 0.4], [u + du, H1, vq + 4.2], 0.6, og); }
        viga([u - 5.4, H1 + 0.4, vq - 0.4], [u + 5.4, H1 + 0.4, vq - 0.4], 0.7, og); viga([u - 5.4, H1 + 0.4, vq + 4.2], [u + 5.4, H1 + 0.4, vq + 4.2], 0.7, og); for (const dv of [-0.4, 4.2]) rueda(u - 5, 0.5, vq + dv, 0.6, 0.6, 'v'), rueda(u + 5, 0.5, vq + dv, 0.6, 0.6, 'v');
        /* pluma delantera en celosía (sobre el buque) y trasera, con tirantes desde el vértice del pórtico */
        const ap = [u, H1 + 6.5, vq + 1.9]; for (const dv of [-0.3, 4.1]) { viga([u, H1 + 1.2, vq + dv], [u, H1 + 1.2, vq + dv + (dv < 1 ? 0 : 0)], 0.1, og); }
        for (let k = 0; k < 14; k++) { const v0 = vq - 0.4 + k * 1.35, v1 = v0 + 1.35; viga([u - 0.9, H2 + 1.6, v0], [u - 0.9, H2 + 1.6, v1], 0.18, og); viga([u + 0.9, H2 + 1.6, v0], [u + 0.9, H2 + 1.6, v1], 0.18, og); viga([u - 0.9, H2, v0], [u - 0.9, H2, v1], 0.18, og); viga([u + 0.9, H2, v0], [u + 0.9, H2, v1], 0.18, og); viga([u - 0.9, H2, v0], [u - 0.9, H2 + 1.6, v1], 0.12, og2); viga([u + 0.9, H2, v0], [u + 0.9, H2 + 1.6, v1], 0.12, og2); viga([u - 0.9, H2 + 1.6, v0], [u + 0.9, H2, v0], 0.1, og2); }
        for (let k = 0; k < 7; k++) { const v0 = vq - 0.4 - k * 1.7, v1 = v0 - 1.7; viga([u - 0.9, H2 + 1.6, v0], [u - 0.9, H2 + 1.6, v1], 0.18, og); viga([u + 0.9, H2 + 1.6, v0], [u + 0.9, H2 + 1.6, v1], 0.18, og); viga([u - 0.9, H2, v0], [u - 0.9, H2, v1], 0.18, og); viga([u + 0.9, H2, v0], [u + 0.9, H2, v1], 0.18, og); }
        viga([u - 0.9, H2 + 1.6, vq + 17], [u, H1 + 11, vq + 2.2], 0.2, og2); viga([u + 0.9, H2 + 1.6, vq + 17], [u, H1 + 11, vq + 2.2], 0.2, og2); viga([u, H1 + 11, vq + 2.2], [u, H1 + 11, vq + 2.2], 0.1, og); viga([u - 0.9, H2 + 1.6, vq - 12], [u, H1 + 11, vq + 2.2], 0.2, og2); viga([u + 0.9, H2 + 1.6, vq - 12], [u, H1 + 11, vq + 2.2], 0.2, og2);
        viga([u, H2 + 1.6, vq + 1.0], [u, H1 + 11, vq + 2.2], 0.6, og); put(new T.BoxGeometry(3.6, 2.6, 5.4), u, H2 + 2.7, vq - 8.5, null, C(0x555d66)); put(new T.BoxGeometry(2.0, 1.6, 2.0), u, H2 + 0.4, vq + 12.6, null, C(0xbfe0ea));
        put(new T.BoxGeometry(2.6, 1.3, 3.2), u, H2 - 0.5, vq + 6, null, C(0x3a4048)); viga([u - 0.7, H2 - 1.1, vq + 5], [u - 1.2, 11, vq + 5], 0.04, C(0x30363c)); viga([u + 0.7, H2 - 1.1, vq + 5], [u + 1.2, 11, vq + 5], 0.04, C(0x30363c)); put(new T.BoxGeometry(2.6, 0.4, 5.6), u, 10.8, vq + 5, null, C(0x555d66));
      }
      for (let u = -hw + 2; u < hw - 2; u += 4) put(new T.CylinderGeometry(0.4, 0.4, 1.5, 8, 1, false, 0, Math.PI), u + 0.8, -0.4, vq + 0.5, new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0), 0), C(0x15171a)); /* defensas */
      for (let u = -hw + 6; u < hw - 6; u += 12) { cil(u, 0.1, vq + 0.6, 0.38, 0.7, C(0x2a2e32), 0.28, 12); put(new T.CylinderGeometry(0.44, 0.44, 0.12, 12), u, 0.82, vq + 0.6, null, C(0x2a2e32)); }
      E.flat(R(-hw, hw, vq - 0.3, vq + 0.2), y0 + 0.15, amar);
      /* camiones de contenedor con cabina, parabrisas inclinado y ruedas */
      for (let i = 0; i < 4; i++) { const u = -hw + 66 + i * 9, v = -hd + 9; E.box(R(u, u + 7, v - 1.2, v + 1.2), y0 + 0.5, y0 + 0.9, C(0x30363c)); contenedor(u + 0.3, 0.9, v - 1.25, i + 2, 6.4); const cab = new T.Shape(); cab.moveTo(0, 0); cab.lineTo(2.4, 0); cab.lineTo(2.4, 2.1); cab.lineTo(1.5, 2.9); cab.lineTo(0, 2.9); cab.closePath(); put(new T.ExtrudeGeometry(cab, { depth: 2.2, bevelEnabled: false }), u + 7.2, 0.5, v - 1.1, null, C(0xe8e4da)); put(new T.BoxGeometry(0.06, 1.1, 1.8), u + 9.62, 2.0, v, new T.Quaternion().setFromAxisAngle(new T.Vector3(0, 0, 1), -0.5), C(0x1c2630)); for (const du of [1, 2.2, 5.6, 8.6]) for (const s of [-1.15, 1.15]) rueda(u + du, 0.55, v + s, 0.55, 0.3, 'v');
        for (const du of [1, 2.2, 5.6]) for (const s of [-0.75, 0.75]) rueda(u + du, 0.55, v + s, 0.55, 0.3, 'v'); /* ruedas dobles */
        for (const s of [-1, 1]) { put(new T.BoxGeometry(0.08, 0.2, 0.35), u + 9.64, 1.35, v + s * 0.8, null, C(0xfff2c0)); put(new T.BoxGeometry(1.0, 0.7, 0.05), u + 8.7, 2.0, v + s * 1.13, null, C(0x1c2630)); put(new T.BoxGeometry(0.12, 0.55, 0.12), u + 9.3, 2.1, v + s * 1.4, null, C(0x15171a)); put(new T.BoxGeometry(1.5, 0.6, 0.6), u + 7.0, 0.8, v + s * 1.0, null, C(0x9aa0a6)); put(new T.BoxGeometry(0.06, 0.2, 0.4), u - 0.02, 0.8, v + s * 0.9, null, C(0xc8201a)); }
        put(new T.BoxGeometry(0.1, 0.8, 1.7), u + 9.65, 1.0, v, null, C(0x70747a)); put(new T.BoxGeometry(0.35, 0.3, 2.3), u + 9.75, 0.75, v, null, C(0x2a2e32)); put(new T.BoxGeometry(0.4, 0.08, 2.3), u + 8.4, 3.0, v, null, C(0x15171a)); cil(u + 7.15, 0.9, v + 1.25, 0.09, 2.2, C(0x8d949a), 0.09, 8); }
      /* carretilla pórtico (straddle carrier) */
      { const u = hw - 40, v = vq - 28, am = C(0xe0b030); for (const du of [0, 4.2]) for (const dv of [-0.2, 3.2]) { viga([u + du, 0.4, v + dv], [u + du, 7.6, v + dv], 0.3, am); rueda(u + du, 0.6, v + dv, 0.6, 0.45, 'v'); } viga([u - 0.4, 7.8, v - 0.2], [u + 4.6, 7.8, v - 0.2], 0.4, am); viga([u - 0.4, 7.8, v + 3.2], [u + 4.6, 7.8, v + 3.2], 0.4, am); put(new T.BoxGeometry(2, 1.2, 1.4), u + 2.1, 8.6, v + 3.4, null, C(0xbfe0ea)); }
      return;
    }
    /* ---------- aeropuerto pequeño (aeródromo): campo regional con avionetas de hélice, medidas de un campo de pista corta ---------- */
    if (def.c.sub === 'peq') {
      const ya = y0 + 0.1, vr = hd - 26, vt = vr - 26, vf = -hd + 19, bx = (u0, u1, v0, v1, a, b2, c) => E.box(R(u0, u1, v0, v1), ya + a, ya + b2, C(c)), fl = (u0, u1, v0, v1, a, c) => E.flat(R(u0, u1, v0, v1), ya + a, C(c));
      base(-hd, hd, V3.tint('hojaClara', -0.1), 0.06);
      if (!SV.sub) { valla(-hw + 1, -hd + 1, hw - 1, -hd + 1, 2.2); valla(-hw + 1, -hd + 1, -hw + 1, hd - 1, 2.2); valla(hw - 1, -hd + 1, hw - 1, hd - 1, 2.2); valla(-hw + 1, hd - 1, hw - 1, hd - 1, 2.2); }
      /* pista de 23 m (norma para aviones pequeños): bordes, eje, umbrales, zonas de toma, números y luces */
      fl(-hw + 8, hw - 8, vr - 11.5, vr + 11.5, 0, 0x34383c); fl(-hw + 8, hw - 8, vr - 11.8, vr - 11.5, 0.01, 0x2e3236); fl(-hw + 8, hw - 8, vr + 11.5, vr + 11.8, 0.01, 0x2e3236);
      for (let u = -hw + 30; u < hw - 30; u += 10) fl(u, u + 5, vr - 0.3, vr + 0.3, 0.04, 0xf4f4f0);
      for (const sg of [-1, 1]) { const ue = sg < 0 ? -hw + 10 : hw - 10; for (let i = -3; i <= 3; i++) if (i) fl(Math.min(ue, ue - sg * 9), Math.max(ue, ue - sg * 9), vr + i * 2.8 - 0.5, vr + i * 2.8 + 0.5, 0.04, 0xf4f4f0); fl(Math.min(ue - sg * 14, ue - sg * 15.2), Math.max(ue - sg * 14, ue - sg * 15.2), vr - 11, vr + 11, 0.04, 0xf4f4f0); }
      cifra(E, H, 0, -hw + 26, vr + 2, 1, ya + 0.045); cifra(E, H, 9, -hw + 26, vr - 2, 1, ya + 0.045); cifra(E, H, 2, hw - 26, vr - 2, -1, ya + 0.045); cifra(E, H, 7, hw - 26, vr + 2, -1, ya + 0.045);
      for (let u = -hw + 12; u < hw - 11; u += 12) for (const s2 of [-12.4, 12.4]) bx(u, u + 0.4, vr + s2 - 0.2, vr + s2 + 0.2, 0, 0.45, 0xf4f4e8);
      for (let u = -hw + 14; u < hw - 13; u += 12) { bx(u, u + 0.4, vt + 3.6, vt + 4.0, 0, 0.35, 0x2a6ad8); bx(u, u + 0.4, vt - 4.0, vt - 3.6, 0, 0.35, 0x2a6ad8); }
      { const u = -hw + 38; for (let i = 0; i < 4; i++) bx(u + i * 1.6, u + i * 1.6 + 1.0, vr - 15.5, vr - 14.5, 0, 0.9, i < 2 ? 0xd8342a : 0xf4f4f0); } /* PAPI: dos rojas, dos blancas */
      /* calle de rodaje y enlaces */
      fl(-hw + 14, hw - 14, vt - 3, vt + 3, 0, 0x42464a); fl(-hw + 14, hw - 14, vt - 0.15, vt + 0.15, 0.04, 0xe6c030);
      for (const u of [-hw + 22, hw - 22]) { fl(u - 3, u + 3, vt, vr - 11.5, 0, 0x42464a); fl(u - 0.15, u + 0.15, vt, vr - 11.5, 0.04, 0xe6c030); fl(u - 3, u + 3, vr - 14.5, vr - 14.2, 0.04, 0xf4f4f0); }
      bx(-hw + 15, -hw + 17.4, vt + 4.5, vt + 5.1, 0, 1.3, 0xe6c030); bx(hw - 17.4, hw - 15, vt + 4.5, vt + 5.1, 0, 1.3, 0xe6c030); /* rótulos de rodaje */
      /* plataforma: hormigón claro con juntas, líneas de guía y calzos */
      fl(-hw + 20, hw - 52, vf, vt - 3, 0.02, 0x9a9ea2); for (let u = -hw + 26; u < hw - 52; u += 7) fl(u, u + 0.12, vf, vt - 3, 0.04, 0x80858a); for (let v = vf + 7; v < vt - 3; v += 7) fl(-hw + 20, hw - 52, v, v + 0.12, 0.04, 0x80858a);
      const pl = [-hw + 40, -hw + 66, -hw + 92];
      const turbo = (u, v, k) => { const col = [0x2a5aa0, 0xc8372d, 0x2e8a5a][k % 3];
        bx(u - 0.9, u + 0.9, v - 5.2, v + 4.2, 1.1, 3.4, 0xf4f4f0); bx(u - 0.92, u + 0.92, v - 5.0, v + 4.0, 1.9, 2.3, col); bx(u - 0.93, u + 0.93, v - 3.9, v - 2.2, 2.5, 3.0, 0x1c2630); bx(u - 0.8, u + 0.8, v - 5.9, v - 5.1, 1.3, 2.9, 0xe9e9e4);
        bx(u - 0.45, u + 0.45, v + 4.2, v + 6.2, 1.9, 3.1, 0xf4f4f0); bx(u - 0.12, u + 0.12, v + 4.6, v + 6.0, 3.1, 5.4, col); bx(u - 3.0, u + 3.0, v + 5.0, v + 6.0, 3.3, 3.5, 0xf4f4f0); /* cola */
        bx(u - 8.0, u + 8.0, v - 2.2, v + 0.2, 3.4, 3.65, 0xf4f4f0); bx(u - 8.0, u - 6.6, v - 2.2, v + 0.2, 3.4, 3.7, col); bx(u + 6.6, u + 8.0, v - 2.2, v + 0.2, 3.4, 3.7, col); /* ala alta con puntas de color */
        bx(u - 0.12, u + 0.12, v - 6.1, v - 5.9, 0.7, 3.5, 0x2a2e32); bx(u - 1.6, u + 1.6, v - 6.1, v - 5.9, 2.0, 2.2, 0x2a2e32); bx(u - 0.3, u + 0.3, v - 6.2, v - 5.8, 1.7, 2.5, 0x6a727a); /* hélice y buje */
        for (const sx of [-1, 1]) { bx(u + sx * 1.5 - 0.1, u + sx * 1.5 + 0.1, v - 1.4, v - 1.2, 0.5, 3.4, 0x6a727a); bx(u + sx * 1.5 - 0.2, u + sx * 1.5 + 0.2, v - 1.7, v - 0.9, 0, 0.6, 0x1c1c1e); }
        bx(u - 0.2, u + 0.2, v - 4.4, v - 4.1, 0.4, 1.2, 0x6a727a); bx(u - 0.25, u + 0.25, v - 4.6, v - 3.9, 0, 0.5, 0x1c1c1e); };
      pl.forEach((u, i) => { turbo(u, vf + 12, i); fl(u - 0.15, u + 0.15, vf + 1, vf + 5.5, 0.05, 0xe6c030); bx(u - 1.9, u - 1.4, vf + 17, vf + 17.4, 0, 0.3, 0xe6c030); bx(u + 1.4, u + 1.9, vf + 17, vf + 17.4, 0, 0.3, 0xe6c030); });
      /* terminal de dos pisos con fachada acristalada, marquesina, cubierta con lucernario y rótulo */
      const tm = R(-hw + 24, -hw + 68, -hd + 3, vf - 2); E.block(tm, y0, y0 + 8.4, { fac: 'vidrio', tint: C(0xbfd8e8), floorH: 4.2, roof: C(0xd8dce0) }); try { E.door(tm, 0, 0.5, { porche: true }); } catch (e) { /* sin puerta */ }
      bx(-hw + 22, -hw + 70, vf - 2, vf + 3.5, 4.3, 4.7, 0xf2f2ee); for (const u of [-hw + 23, -hw + 36, -hw + 50, -hw + 63, -hw + 69]) bx(u, u + 0.4, vf + 3, vf + 3.4, 0, 4.3, 0x6a727a);
      { const rq = P(-hw + 22, vf + 1); E.cyl(rq[0], ya, rq[1], 6.2, 6.0, C(0xbfd8e8), 6.2); E.cyl(rq[0], ya + 6, rq[1], 6.9, 0.5, C(0xf2f2ee), 6.9); E.cone(rq[0], ya + 6.5, rq[1], 6.5, 2.4, C(0xd8dce0)); }
      bx(-hw + 26, -hw + 66, -hd + 7, -hd + 13, 8.3, 9.9, 0xbcc4cc); bx(-hw + 26, -hw + 66, -hd + 7.2, -hd + 12.8, 9.9, 10.1, 0x3a5a6a); bx(-hw + 30, -hw + 56, vf - 2.3, vf - 2.0, 7.0, 8.0, 0x2a5aa0); bx(-hw + 30, -hw + 56, vf - 2.35, vf - 2.1, 7.7, 7.9, 0xf4f4f0);
      for (const u of [-hw + 30, -hw + 44, -hw + 58]) bx(u, u + 2.4, -hd + 14, -hd + 16, 8.4, 9.2, 0x8a9097); /* climatizadores */
      /* torre de control de 25 m con cabina inclinada, baliza y antena */
      const tu = hw - 40, tv = -hd + 14; { const tq = P(tu, tv); E.cyl(tq[0], ya, tq[1], 2.4, 20, C(0xe8e4da), 1.7); E.cyl(tq[0], ya + 8, tq[1], 2.0, 0.5, C(0xd8342a), 2.0); E.cyl(tq[0], ya + 14, tq[1], 1.85, 0.5, C(0xf4f4f0), 1.85); E.cyl(tq[0], ya + 19.5, tq[1], 3.4, 1.2, C(0x9aa2a8), 3.0); E.cyl(tq[0], ya + 20.7, tq[1], 4.0, 3.3, C(0x3a5a6a), 3.5); E.cyl(tq[0], ya + 24, tq[1], 4.7, 0.6, C(0xc4cad0), 4.7); E.cone(tq[0], ya + 24.6, tq[1], 4.1, 1.4, C(0x8a949c)); } bx(tu - 0.1, tu + 0.1, tv - 0.1, tv + 0.1, 25.5, 29, 0x8a9097); bx(tu - 0.3, tu + 0.3, tv - 0.3, tv + 0.3, 28, 28.5, 0xd8342a);
      /* hangar abovedado de chapa: cuatro capas que forman el arco, portón y rótulo */
      { const h0 = hw - 33, h1 = hw - 7, v0 = -hd + 6, v1 = -hd + 28, c = 0xb7c0c8; bx(h0, h1, v0, v1, 0, 0.4, c); V3.Boveda(E, P, h0, h1, v0, v1, y0 + 0.5, 8.4, C(c), 14, true);
        bx(h0 + 2, h1 - 2, v1, v1 + 0.2, 0, 4.4, 0x4a525a); bx(h0 + 12.8, h0 + 13.2, v1, v1 + 0.25, 0, 4.4, 0x2a2e32); bx(h0 + 3, h1 - 3, v1, v1 + 0.2, 4.4, 5.2, 0x2a5aa0); fl(h0 + 2, h1 - 2, v1 + 0.2, v1 + 9, 0.02, 0x8a8e92); }
      /* depósito de combustible, camión cisterna, carrito de equipaje y vehículo de apoyo */
      { const q = P(hw - 8, vt - 20); E.cyl(q[0], y0, q[1], 2.6, 4.2, C(0xe8e4da), 2.6); E.cyl(q[0], y0 + 4.2, q[1], 2.7, 0.3, C(0xc0392b)); }
      bx(hw - 66, hw - 63.4, vt + 7, vt + 9, 0.5, 2.6, 0xf4f4f0); bx(hw - 63.2, hw - 55, vt + 7.1, vt + 8.9, 0.6, 2.5, 0xc0392b); bx(hw - 66, hw - 55, vt + 6.9, vt + 9.1, 0, 0.6, 0x2a2e32); bx(hw - 65.6, hw - 64.4, vt + 7.1, vt + 8.9, 1.8, 2.3, 0x1c2630);
      bx(-hw + 95, -hw + 98.4, vf + 6, vf + 7.6, 0.3, 1.2, 0xe0b030); bx(-hw + 98.6, -hw + 101, vf + 6.1, vf + 7.5, 0.3, 1.0, 0x6a727a); bx(-hw + 82, -hw + 85.2, vf + 4, vf + 6, 0.2, 1.7, 0xe0b030);
      /* estacionamiento con líneas y coches, y árboles */
      fl(-hw + 3, -hw + 22, -hd + 3, -hd + 31, 0.0, 0x4a4e52); for (let v = -hd + 5; v < -hd + 30; v += 2.7) fl(-hw + 4, -hw + 11, v, v + 0.12, 0.04, 0xf4f4f0), fl(-hw + 14, -hw + 21, v, v + 0.12, 0.04, 0xf4f4f0);
      const cc = [0xc0392b, 0x2a5aa0, 0xe8e4da, 0x2a2e32, 0x7a828a, 0xe0b030]; for (let i = 0; i < 7; i++) { auto(-hw + 7.5, -hd + 6.4 + i * 2.7, cc[i % 6]); if (i % 3 !== 1) auto(-hw + 17.5, -hd + 6.4 + i * 2.7, cc[(i + 2) % 6]); }
      for (const [u, v] of [[-hw + 3.5, vf + 4], [-hw + 3.5, vf + 14], [hw - 4, -hd + 33], [hw - 4, vt + 2]]) E.tree(P(u, v)[0], P(u, v)[1], 1);
      for (let i = 0; i < 3; i++) { const u = -hw + 25.5 + i * 2.2; E.cyl(P(u, vf - 0.2)[0], y0, P(u, vf - 0.2)[1], 0.07, 7.5, C(0xc4cad0), 0.06); bx(u + 0.1, u + 1.5, vf - 0.3, vf - 0.2, 5.2 + (i % 2) * 0.1, 7.2, [0xc8372d, 0xf4f4f0, 0x2a5aa0][i]); } /* mástiles con banderas */
      for (let i = 0; i < 3; i++) bx(-hw + 40 + i * 6, -hw + 42.4 + i * 6, vf + 3.6, vf + 4.2, 0, 0.9, 0x7a5a3a); /* bancos */
      bx(hw - 66, hw - 60, vt - 9, vt - 6.6, 0.4, 2.3, 0xc8372d); bx(hw - 65.5, hw - 61.5, vt - 9.05, vt - 8.9, 1.2, 2.0, 0x9ad0e8); bx(hw - 66, hw - 60, vt - 9, vt - 6.6, 0, 0.4, 0x2a2e32); bx(hw - 58.8, hw - 56.8, vt - 8.6, vt - 7, 0.5, 1.4, 0xe0b030); /* camión de bomberos de aeródromo y su bomba */
      for (let i = 0; i < 4; i++) { bx(-hw + 10 + i * 0.2, -hw + 10.4 + i * 0.2, vr - 11.9 + i * 6.4, vr - 11.5 + i * 6.4, 0, 0.5, 0x2e8a5a); bx(hw - 10.4 - i * 0.2, hw - 10, vr - 11.9 + i * 6.4, vr - 11.5 + i * 6.4, 0, 0.5, 0xd8342a); } /* luces verdes y rojas de los umbrales */
      for (let k = 0; k < 6; k++) bx(-hw + 80 + k * 1.8, -hw + 81.2 + k * 1.8, vt + 7, vt + 8.4, 0, 0.5, [0x2a5aa0, 0xf4f4f0][k % 2]);
      mastil(-hw + 12, vr + 15, 6); const mv = P(-hw + 12, vr + 15); E.box(R(-hw + 12.2, -hw + 16, vr + 14.8, vr + 15.2), y0 + 5, y0 + 5.8, C(0xe05a20));
      return;
    }
    /* ---------- aeropuerto ---------- */
    const ya = y0 + 0.1, vr = hd - 26, vt = vr - 30;
    base(-hd, hd, V3.tint('hojaClara', -0.1), 0.06);
    if (!SV.sub) { valla(-hw + 1, -hd + 1, hw - 1, -hd + 1, 2.4); valla(-hw + 1, -hd + 1, -hw + 1, hd - 1, 2.4); valla(hw - 1, -hd + 1, hw - 1, hd - 1, 2.4); valla(-hw + 1, hd - 1, hw - 1, hd - 1, 2.4); }
    /* pista: asfalto, bordes, eje discontinuo, umbrales, zonas de toma, punto de mira y números */
    E.flat(R(-hw + 12, hw - 12, vr - 15, vr + 15), ya, C(0x34383c));
    E.flat(R(-hw + 12, hw - 12, vr - 15.3, vr - 15), ya, C(0x2e3236)); E.flat(R(-hw + 12, hw - 12, vr + 15, vr + 15.3), ya, C(0x2e3236));
    for (let u = -hw + 62; u < hw - 62; u += 14) E.flat(R(u, u + 7, vr - 0.35, vr + 0.35), ya + 0.04, blanco);
    for (const sg of [-1, 1]) { const ue = sg < 0 ? -hw + 14 : hw - 14, dd = (a) => ue - sg * a; /* dd(a) = distancia a a metros del umbral, hacia adentro */
      for (let i = -5; i <= 5; i++) if (i) { const a = dd(0), b = dd(12); E.flat(R(Math.min(a, b), Math.max(a, b), vr + i * 2.4 - 0.5, vr + i * 2.4 + 0.5), ya + 0.04, blanco); }
      for (const o of [24, 36]) for (const s of [-1, 1]) { const a = dd(o), b = dd(o + 9); E.flat(R(Math.min(a, b), Math.max(a, b), vr + s * 5.5 - 0.7, vr + s * 5.5 + 0.7), ya + 0.04, blanco); E.flat(R(Math.min(a, b), Math.max(a, b), vr + s * 7.6 - 0.7, vr + s * 7.6 + 0.7), ya + 0.04, blanco); }
      for (const s of [-1, 1]) { const a = dd(52), b = dd(66); E.flat(R(Math.min(a, b), Math.max(a, b), vr + s * 7 - 1.1, vr + s * 7 + 1.1), ya + 0.04, blanco); }
    }
    cifra(E, H, 0, -hw + 28, vr + 2.4, 1, ya + 0.045); cifra(E, H, 9, -hw + 28, vr - 2.4, 1, ya + 0.045); cifra(E, H, 2, hw - 28, vr - 2.4, -1, ya + 0.045); cifra(E, H, 7, hw - 28, vr + 2.4, -1, ya + 0.045);
    for (let u = -hw + 16; u < hw - 16; u += 14) for (const s2 of [-14.6, 14.6]) E.box(R(u, u + 0.5, vr + s2 - 0.25, vr + s2 + 0.25), ya, ya + 0.5, C(0xf0e060));
    for (const v of [vr - 18.5, vr + 18.5]) for (let u = -hw + 20; u < hw - 20; u += 30) E.flat(R(u, u + 20, v - 0.15, v + 0.15), ya + 0.02, amar);
    /* calle de rodaje paralela, enlaces a la pista, línea de eje amarilla y líneas de espera */
    E.flat(R(-hw + 30, hw - 30, vt - 5, vt + 5), ya, C(0x42464a)); E.flat(R(-hw + 30, hw - 30, vt - 0.2, vt + 0.2), ya + 0.04, amar);
    for (const u of [-hw + 44, hw - 44]) { E.flat(R(u - 5, u + 5, vt, vr - 15), ya, C(0x42464a)); E.flat(R(u - 0.2, u + 0.2, vt, vr - 15), ya + 0.04, amar); for (let i = 0; i < 4; i++) E.flat(R(u - 5, u + 5, vr - 19 + i * 0.5, vr - 18.75 + i * 0.5), ya + 0.04, amar); }
    /* plataforma de estacionamiento de aviones, con líneas de guía hacia cada puerta */
    const vf = -hd + 22; E.flat(R(-hw + 36, hw - 70, vf, vt - 5), ya + 0.02, C(0x4a4e52)); for (const u of [-hw + 36, hw - 70]) E.flat(R(u - 0.15, u + 0.15, vf, vt - 5), ya + 0.04, blanco);
    const puertas = [-hw + 64, -hw + 100, -hw + 136, -hw + 172];
    puertas.forEach((u, i) => { E.flat(R(u - 0.2, u + 0.2, vf + 1, vt - 8), ya + 0.04, amar); E.flat(R(u - 6, u + 6, vf + 6, vf + 6.3), ya + 0.04, blanco);
      avion(E, H, u, vf + 21, 'v', -1, i, 1, ya);
      /* puente de embarque telescópico con cabina giratoria, soporte con ruedas y escalera al terminal */
      E.box(R(u - 3.6, u - 1.4, vf - 0.4, vf + 11.5), ya + 3.4, ya + 5.2, C(0xc4cad0)); E.box(R(u - 3.5, u - 1.5, vf - 0.3, vf + 11.4), ya + 3.9, ya + 4.5, C(0x2a3a4a)); E.box(R(u - 3.9, u - 1.1, vf + 11.5, vf + 13.5), ya + 3.0, ya + 5.6, C(0x8a929a)); E.box(R(u - 2.9, u - 2.1, vf + 9, vf + 9.8), ya, ya + 3.4, C(0x555d66)); E.box(R(u - 3.2, u - 1.8, vf + 8.8, vf + 10), ya, ya + 0.5, C(0x1a1b1d)); });
    for (const [u, v, c] of [[-hw + 70, vf + 45, 0xe0b030], [-hw + 140, vf + 48, 0xe0b030], [-hw + 100, vf + 50, 0xc8372d]]) { E.box(R(u, u + 5, v, v + 2.2), ya + 0.4, ya + 1.6, C(c)); E.box(R(u + 5.2, u + 8, v + 0.1, v + 2.1), ya + 0.4, ya + 1.1, C(0x3a4048)); E.box(R(u + 8.2, u + 11, v + 0.1, v + 2.1), ya + 0.4, ya + 1.1, C(0x3a4048)); }
    /* terminal: cuerpo acristalado, cubierta ondulada, marquesina y cartel */
    const tm = R(-hw + 36, hw - 80, -hd + 4, vf); E.block(tm, y0, y0 + 12, { fac: 'vidrio', tint: C(0xbfd8e8), floorH: 6, roof: C(0xd8dce0) }); try { E.door(tm, 0, 0.5, { porche: true }); } catch (e) { /* sin puerta */ }
    for (let k = 0; k < 6; k++) E.box(R(-hw + 34 + k * 20, -hw + 34 + k * 20 + 17, -hd + 3, vf + 1), y0 + 12 + (k % 2) * 0.8, y0 + 13.6 + (k % 2) * 0.8, C(k % 2 ? 0xe8ecef : 0xd0d6da));
    E.box(R(-hw + 36, hw - 80, -hd + 0.5, -hd + 4.5), y0 + 5.2, y0 + 5.6, C(0x5a626a)); for (let u = -hw + 40; u < hw - 76; u += 14) E.box(R(u, u + 0.5, -hd + 1, -hd + 1.5), y0, y0 + 5.2, C(0x3a4048));
    E.box(R(-hw + 50, hw - 94, -hd + 0.4, -hd + 0.8), y0 + 8.4, y0 + 10.6, C(0x2a5aa0)); E.box(R(-hw + 50, hw - 94, -hd + 0.3, -hd + 0.5), y0 + 10.4, y0 + 10.6, C(0xf4f4f0));
    /* torre de control: fuste, cabina de cristal inclinada, techo y antena; radar */
    const tu = hw - 90, tv = -hd + 40; E.box(R(tu - 2.3, tu + 2.3, tv - 2.3, tv + 2.3), y0, y0 + 34, C(0xe8e4da)); E.box(R(tu - 2.6, tu + 2.6, tv - 2.6, tv + 2.6), y0 + 20, y0 + 20.4, C(0xb8bec4)); E.box(R(tu - 5.2, tu + 5.2, tv - 5.2, tv + 5.2), y0 + 34, y0 + 35, C(0x5a626a)); E.box(R(tu - 4.8, tu + 4.8, tv - 4.8, tv + 4.8), y0 + 35, y0 + 38.6, C(0x3a6a8a)); E.box(R(tu - 4.6, tu + 4.6, tv - 4.6, tv + 4.6), y0 + 36.5, y0 + 36.7, C(0x1c2630)); E.box(R(tu - 5.4, tu + 5.4, tv - 5.4, tv + 5.4), y0 + 38.6, y0 + 39.4, C(0xe8e8e4)); const tc = P(tu, tv); E.cyl(tc[0], y0 + 39.4, tc[1], 0.15, 7, C(0xc83a3a)); E.cyl(tc[0] + 3, y0 + 39.4, tc[1], 0.9, 1.6, C(0xb8bec4));
    const rd = P(hw - 40, vt + 14); E.cyl(rd[0], y0, rd[1], 0.4, 7, C(0x8a9097)); E.box(R(hw - 43, hw - 37, vt + 13.7, vt + 14.3), y0 + 7, y0 + 9.4, C(0xc4cad0));
    /* hangares con tejado a dos aguas y puerta grande; depósito de combustible; estacionamiento con coches */
    for (const u of [hw - 62, hw - 38, hw - 14]) { const hg = R(u - 9, u + 9, -hd + 14, -hd + 38); E.block(hg, y0, y0 + 9, { fac: 'concreto', tint: C(0xcfd2d6), floorH: 9, parapeto: false }); E.gable([hg[1], hg[2], hg[3], hg[0]], y0 + 9, 4.5, C(0x7a828a), C(0xcfd2d6)); E.box(R(u - 7.5, u + 7.5, -hd + 37.9, -hd + 38.1), y0, y0 + 7.4, C(0x5a626a)); E.flat(R(u - 9, u + 9, -hd + 38, vf), ya, C(0x42464a)); }
    for (const [u, v] of [[hw - 24, vt - 20], [hw - 14, vt - 20], [hw - 24, vt - 32]]) { const q = P(u, v); E.cyl(q[0], y0, q[1], 3.4, 5.5, C(0xe8e4da), 3.4); E.cyl(q[0], y0 + 5.5, q[1], 3.5, 0.3, C(0xc0392b)); }
    E.flat(R(-hw + 6, -hw + 34, -hd + 3, -hd + 26), y0 + 0.14, asf); for (let u = -hw + 8; u < -hw + 33; u += 2.7) E.flat(R(u, u + 0.12, -hd + 5, -hd + 12), y0 + 0.17, blanco); for (let u = -hw + 8; u < -hw + 33; u += 2.7) E.flat(R(u, u + 0.12, -hd + 15, -hd + 22), y0 + 0.17, blanco);
    const cc = [0xc0392b, 0x2a5aa0, 0xe8e4da, 0x2a2e32, 0x7a828a, 0xe0b030, 0x2e8a5a]; for (let i = 0; i < 16; i++) auto(-hw + 10 + (i % 8) * 2.7 + 0.1, -hd + (i < 8 ? 8.5 : 18.5), cc[(i * 3) % cc.length]);
    for (const [u, v] of [[-hw + 6, -hd + 30], [-hw + 6, -hd + 46], [hw - 8, -hd + 6]]) E.tree(P(u, v)[0], P(u, v)[1], 1);
    /* manga de viento y luces de aproximación al final de la pista */
    const mv = P(-hw + 14, vr + 22); E.cyl(mv[0], y0, mv[1], 0.12, 7, C(0xe8e8e4)); E.box(R(-hw + 14.2, -hw + 19, vr + 21.8, vr + 22.2), y0 + 6.2, y0 + 7, C(0xe05a20));
    for (let i = 0; i < 5; i++) for (const sg of [-1, 1]) { const u = sg < 0 ? -hw + 10 - i * 2 : hw - 10 + i * 2; if (Math.abs(u) < hw - 1) E.box(R(u, u + 0.3, vr - 0.15, vr + 0.15), ya, ya + 1.2, C(0xf0e060)); }
  }
  V3.Puertos = { LISTA, modelar, DESC };
  if (V3.Guia && V3.Guia.DESC_SERV) Object.assign(V3.Guia.DESC_SERV, DESC);
})();
