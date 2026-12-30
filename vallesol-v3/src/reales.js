/* Vallesol v3 — tamaños reales de los servicios, negocios, industrias y edificios únicos.
   Cada entrada de REAL da el terreno (w a lo largo de la calle, d hacia adentro, en metros) y, si hace falta, cómo se reparte:
   s  = [ancho, fondo, u, v, escala] del edificio dentro del terreno (sin s, el modelo ocupa todo el terreno)
   m  = [ancho, fondo] del edificio en los negocios (V3.Edif.pieza)
   x  = lo que lo rodea: P parqueo, C cancha, F campo de fútbol, J juegos, T tanques, K clarificadores, Q pilas, H helipuerto, A hilera de árboles, G asfalto, L césped, V verja
   Medidas y fuentes: datos-barrios/edificios-reales.md. Lo construido antes conserva su tamaño viejo (w0, d0; ver Servicios.fromSave). */
(function () {
  const S = V3.Servicios, T = window.THREE, C = (h) => new T.Color(h);
  const REAL = {
    /* energía, agua y basura */
    eolica: { w: 44, d: 36 }, solar: { w: 118, d: 58 }, bateria: { w: 48, d: 34 },
    gas: { w: 98, d: 66, s: [46, 34, -9, 3, 1.6], x: [['G', 28, 48, -32, 32], ['P', 30, 46, -31, -12], ['T', 38, 6, 6, 10], ['T', 38, 22, 6, 10], ['V']] },
    petroleo: { w: 120, d: 80, s: [50, 36, -15, 7, 1.7], x: [['G', 29, 59, -39, 39], ['T', 44, -2, 10, 13], ['T', 44, 24, 10, 13], ['P', 30, 58, -38, -18], ['V']] },
    carbon: { w: 200, d: 130, s: [56, 40, -28, 12, 2.3], x: [['G', 40, 99, -64, 64], ['Q', 68, 38, 24, 14], ['Q', 72, 4, 19, 11], ['P', 44, 96, -62, -38], ['A', -96, 30, -62], ['V']] },
    nuclear: { w: 230, d: 180, s: [70, 56, -12, 12, 2.6], x: [['P', 82, 112, -86, -30], ['L', 82, 112, -26, 86], ['A', -110, 70, -86], ['A', -110, 110, 87], ['V']] },
    depuradora: { w: 130, d: 86, s: [36, 28, -31, -16, 1.7], x: [['K', 20, -20, 12], ['K', 48, -20, 12], ['K', 20, 14, 12], ['K', 48, 14, 12], ['K', -50, 26, 10], ['K', -26, 26, 10], ['K', -2, 32, 8], ['A', -62, 62, 41], ['V']] },
    vertedero: { w: 160, d: 92, s: [56, 44, -22, 1, 2], x: [['Q', 58, 22, 18, 11, V3.PAL.c_6f6a5a], ['P', 40, 76, -44, -26], ['A', -76, 76, 44], ['V']] },
    transferencia: { w: 74, d: 54, s: [54, 46, -8, 2], x: [['P', 20, 36, -26, 24], ['V']] },
    reciclaje: { w: 78, d: 46, s: [60, 42, -8, 1], x: [['P', 23, 38, -22, 21], ['V']] },
    incineradora: { w: 132, d: 94, s: [56, 42, -11, 6, 1.8], x: [['P', 42, 64, -45, -12], ['G', 42, 64, -10, 45], ['A', -64, 34, -44], ['V']] },
    geotermica: { w: 106, d: 78, s: [50, 38, -4, 1, 1.8], x: [['P', 42, 52, -38, 10], ['A', -51, 40, 37], ['V']] },
    /* seguridad, educación y salud */
    policia: { w: 70, d: 46, s: [52, 44, -8, 0], x: [['P', 19, 34, -22, 21], ['A', -33, 33, 22]] },
    bomberos: { w: 46, d: 40, s: [35, 38, -5, 0], x: [['P', 13, 22, -19, 18]] },
    caseta: { w: 14, d: 13 }, reten: { w: 24, d: 20 },
    transito: { w: 60, d: 44, s: [36, 26, -10, -5], x: [['P', 10, 29, -20, 20], ['A', -28, 8, 18]] },
    cuartel: { w: 112, d: 76, s: [66, 50, -20, -8], x: [['P', 16, 54, -36, 34], ['A', -52, 14, 34], ['A', -52, 14, 24]] },
    forestal: { w: 62, d: 52, s: [32, 28, -12, -9], x: [['P', 8, 29, -24, -4], ['L', 6, 30, 0, 25], ['A', -28, 29, 23, 1.1, 6], ['A', -28, 29, 15, 1, 7]] },
    rescate: { w: 72, d: 52, s: [46, 34, -11, -6], x: [['P', 15, 35, -24, 22], ['G', -34, 13, 12, 24]] },
    central: { w: 102, d: 66, s: [68, 46, -15, -6], x: [['P', 22, 50, -31, 30], ['A', -48, 18, 29]] },
    primaria: { w: 104, d: 66, s: [58, 48, -21, -8], x: [['P', 10, 50, -32, -12], ['C', 24, 6], ['J', 42, 6], ['L', -50, 50, 17, 32], ['A', -50, 50, 31]] },
    secundaria: { w: 150, d: 98, s: [88, 54, -28, -21], x: [['P', 18, 73, -47, -17], ['C', 27, 2], ['C', 45, 2], ['C', 63, 2], ['F', -28, 28, 88, 36], ['A', 20, 73, 24], ['A', 20, 73, 40]] },
    consultorio: { w: 30, d: 28 },
    clinica: { w: 60, d: 42, s: [40, 40, -9, 0], x: [['P', 12, 29, -20, 14], ['A', 13, 28, 17]] },
    hospital: { w: 142, d: 96, s: [96, 72, -21, -10], x: [['P', 29, 69, -46, 24], ['P', -68, 20, 28, 46], ['H', 48, 36], ['A', 30, 70, 26]] },
    /* parques y edificios únicos */
    plaza: { w: 56, d: 34, s: [56, 34, 0, 0], x: [['A', -24, 24, -13.5, 0.7, 8], ['A', -24, 24, 13.5, 0.7, 8]] }, parque: { w: 98, d: 62 }, jardin: { w: 200, d: 100 },
    ayuntamiento: { w: 60, d: 46 }, estadio: { w: 200, d: 156 },
    bibliotecaP: { w: 46, d: 42 }, cine: { w: 62, d: 46 }, juzgado: { w: 66, d: 56 }, museo: { w: 62, d: 44 },
    cementerio: { w: 80, d: 56 },
    /* correo e industria */
    c_correo: { w: 58, d: 46, s: [44, 44, -6, 0], x: [['P', 17, 28, -22, 21]] },
    c_centro: { w: 142, d: 92, s: [56, 42, -10, 2, 2], x: [['P', 48, 70, -44, 42], ['V']] },
    i_alimentos: { w: 48, d: 44 }, i_muebles: { w: 64, d: 52 },
    i_mina: { w: 126, d: 118, s: [60, 56, 0, 0, 2], x: [['V']] },
    i_fundicion: { w: 130, d: 92, s: [56, 46, -11, 2, 1.8], x: [['P', 42, 63, -44, -14], ['G', 42, 63, -12, 44], ['Q', 52, 8, 9, 6], ['Q', 52, 30, 9, 6], ['V']] },
    i_refineria: { w: 170, d: 102, s: [60, 50, -28, 2, 1.8], x: [['G', 28, 84, -50, 50], ['T', 42, -2, 11, 13], ['T', 68, -2, 11, 13], ['T', 42, 26, 11, 13], ['T', 68, 26, 11, 13], ['P', 30, 82, -49, -22], ['V']] },
    /* negocios */
    n_rest: { w: 28, d: 38, m: [22, 14] }, n_gas: { w: 44, d: 38, m: [24, 0] }, n_garaje: { w: 76, d: 46, m: [69, 37] }, n_super: { w: 74, d: 74, m: [55, 32] }, n_autos: { w: 70, d: 70, m: [52, 29] },
    n_cine: { w: 46, d: 40, m: [39, 24] }, n_hotel: { w: 50, d: 42, m: [39, 21] }, n_mall: { w: 130, d: 110, m: [112, 52] },
    /* transporte */
    aeropuerto: { w: 560, d: 226, s: [280, 150, 0, 0, 1.5], x: [['R', 62]] },
  };
  for (const [id, r] of Object.entries(REAL)) { const d = S.DEFS.find((q) => q.id === id); if (!d) continue; d.w0 = d.w; d.d0 = d.d; d.w = r.w; d.d = r.d; if (r.s || r.x) d.rs = r; if (r.m) d.md = r.m; }

  /* centro del edificio dentro del terreno, en el mundo */
  const centro = (it, s) => { const c = Math.cos(it.rot), n = Math.sin(it.rot); return [it.x + c * s[2] - n * s[3], it.z + n * s[2] + c * s[3]]; };
  const usa = (it) => !!(it.def && it.def.rs && it.w === it.def.w && it.d === it.def.d && !it.sub);

  /* parqueo común: asfalto, rayas de 2,7 m, filas con pasillos de 6,2 m y plazas registradas (E.info.plazas) donde la simulación pone autos según la hora.
     Lo usan los servicios de tamaño real, el aeródromo, el embarcadero y el polideportivo; P(u, v) pasa del lado del edificio al mundo. */
  function parqueo(E, P, u0, u1, v0, v1, rn) {
    const y0 = E.y0, R = (a, b, c, d) => [P(a, c), P(b, c), P(b, d), P(a, d)], pl = (a, b, c, d, y, co) => E.flat(R(a, b, c, d), y0 + y, co), asf = V3.col('asfalto'), bl = V3.col('lineaBlanca'), rr = rn || V3.rng(Math.round(P(0, 0)[0] * 7 + P(0, 0)[1] * 13));
    const o = P(0, 0), tu = [P(1, 0)[0] - o[0], P(1, 0)[1] - o[1]], nv = [P(0, 1)[0] - o[0], P(0, 1)[1] - o[1]];
    pl(u0, u1, v0, v1, 0.1, asf); const giro = v1 - v0 > (u1 - u0) * 1.05, A = giro ? v0 : u0, B = giro ? v1 : u1, F0 = giro ? u0 : v0, F1 = giro ? u1 : v1, q = (a, b, c, d) => (giro ? pl(c, d, a, b, 0.13, bl) : pl(a, b, c, d, 0.13, bl));
    const filas = []; let f = F0 + 0.3; while (f + 5.2 <= F1 + 0.01) { filas.push(f); f += filas.length % 2 ? 11.4 : 5.2; }
    for (const f0 of filas) for (let a = A + 1.6, i = 0; a + 1.4 <= B; a += 2.7, i++) { q(a - 1.35, a - 1.23, f0, f0 + 5.2); if (rr() < 0.8) { const p = giro ? P(f0 + 2.6, a) : P(a, f0 + 2.6), t = giro ? nv : tu, n = giro ? tu : nv; (E.info.plazas = E.info.plazas || []).push({ x: p[0], z: p[1], tx: t[0], tz: t[1], nx: n[0], nz: n[1] }); } }
  }

  function dibujar(E, def, SV, modelar) {
    const r = def.rs, y0 = E.y0, cs = Math.cos(SV.rot), sn = Math.sin(SV.rot), hw = SV.w / 2, hd = SV.d / 2;
    const P = (u, v) => [SV.x + cs * u - sn * v, SV.z + sn * u + cs * v], R = (a, b, c, d) => [P(a, c), P(b, c), P(b, d), P(a, d)];
    const s = r.s || [SV.w, SV.d, 0, 0], k = s[4] || 1, [cx, cz] = centro(SV, s);
    const verde = ['se', 'ed', 'sa', 'pa', 'cm'].includes(def.cat) || def.id === 'aeropuerto' || def.id === 'aerodromo';
    E.flat(R(-hw, hw, -hd, hd), y0 - 0.02, V3.tint(verde ? 'hojaClara' : 'grava', verde ? -0.05 : 0.02));
    /* el edificio, escalado alrededor de su centro si el modelo base era una miniatura */
    const n0 = {}, np = E.puertas.length, nr = (E.rampas || []).length, na = ((E.info || {}).plazas || []).length, ar = E.tree, sc = (x, c) => c + (x - c) * k;
    for (const q in E.mbs) n0[q] = E.mbs[q].p.length;
    if (k !== 1) E.tree = (x, z, e) => ar.call(E, sc(x, cx), sc(z, cz), e || 0.9);
    try { modelar(E, def, { ...SV, x: cx, z: cz, w: s[0], d: s[1], sub: true }); } finally { E.tree = ar; }
    if (k !== 1) {
      const rep = Math.round(k); /* al crecer el muro caben más ventanas, no ventanas más grandes */
      if (rep > 1) for (const q in E.mbs) { const b = E.mbs[q], uv = b.uv, I = b.i, v0 = (n0[q] || 0) / 3; if (!b.fach) continue; for (let i = 0; i + 5 < I.length; i++) { const a = I[i]; if (a < v0 || I[i + 3] !== a || I[i + 1] !== a + 1 || I[i + 5] !== a + 3) continue; const u = uv[a * 2], w = uv[a * 2 + 1]; for (let e = 1; e < 4; e++) { uv[(a + e) * 2] = u + (uv[(a + e) * 2] - u) * rep; uv[(a + e) * 2 + 1] = w + (uv[(a + e) * 2 + 1] - w) * rep; } i += 5; } }
      for (const q in E.mbs) { const p = E.mbs[q].p; for (let i = n0[q] || 0; i < p.length; i += 3) { p[i] = sc(p[i], cx); p[i + 1] = sc(p[i + 1], y0); p[i + 2] = sc(p[i + 2], cz); } }
      for (const o of [...E.puertas.slice(np), ...(E.rampas || []).slice(nr), ...((E.info || {}).plazas || []).slice(na)]) { o.x = sc(o.x, cx); o.z = sc(o.z, cz); }
    }
    entorno(E, r.x || [], { P, R, y0, hw, hd, cs, sn, s, k, sem: Math.round(SV.x * 7 + SV.z * 13) >>> 0 });
  }

  /* parqueos, canchas, tanques y árboles alrededor del edificio */
  function entorno(E, X, H) {
    const { P, R, y0, hw, hd, cs, sn } = H, rn = V3.rng(H.sem + 5), asf = V3.col('asfalto'), bl = V3.col('lineaBlanca'), pl = (a, b, c, d, y, co) => E.flat(R(a, b, c, d), y0 + y, co);
    const borde = (a, b, c, d, y, co) => { for (const q of [[a, b, c, c + 0.12], [a, b, d - 0.12, d], [a, a + 0.12, c, d], [b - 0.12, b, c, d]]) pl(...q, y, co); };
    const anillo = (u, v, ra, y, co, g) => { for (let i = 0; i < 20; i++) { const a = i / 20 * 6.2832, b = (i + 1) / 20 * 6.2832, q = (t, l) => P(u + Math.cos(t) * l, v + Math.sin(t) * l); E.flat([q(a, ra - g), q(a, ra), q(b, ra), q(b, ra - g)], y0 + y, co); } };
    const cil = (u, v, ra, h, co, rt, y) => { const p = P(u, v); E.cyl(p[0], y0 + (y || 0), p[1], ra, h, co, rt); };
    const L = {
      /* filas de plazas de 2,7 × 5,2 m con pasillos de 6,2 m; las filas corren por el lado largo */
      P(u0, u1, v0, v1) { parqueo(E, P, u0, u1, v0, v1, rn); },
      G(a, b, c, d) { pl(a, b, c, d, 0.05, V3.tint('asfalto', 0.06)); },
      L(a, b, c, d) { pl(a, b, c, d, 0.05, V3.tint('hojaClara', 0.02)); },
      C(u, v) { pl(u - 8.5, u + 8.5, v - 15, v + 15, 0.09, C(V3.PAL.c_b8623f)); borde(u - 7.5, u + 7.5, v - 14, v + 14, 0.12, bl); pl(u - 7.5, u + 7.5, v - 0.06, v + 0.06, 0.12, bl); anillo(u, v, 1.8, 0.12, bl, 0.12); for (const g of [-1, 1]) { pl(u - 2.45, u + 2.45, v + g * 11.1 - 2.9, v + g * 11.1 + 2.9, 0.11, C(V3.PAL.c_8f4630)); cil(u, v + g * 14.6, 0.1, 3.9, V3.col('metal')); E.box(R(u - 0.9, u + 0.9, v + g * 13.6 - 0.05, v + g * 13.6 + 0.05), y0 + 2.9, y0 + 3.95, bl); } }, /* baloncesto, 28 × 15 m */
      F(u, v, w, d) { const a = w / 2, b = d / 2; pl(u - a - 2, u + a + 2, v - b - 1.5, v + b + 1.5, 0.05, V3.tint('hojaClara', 0.02)); for (let i = 0; i < 8; i++) pl(u - a + i * w / 8, u - a + (i + 1) * w / 8, v - b, v + b, 0.08, C(i % 2 ? V3.PAL.c_4d9a48 : V3.PAL.c_458f41)); borde(u - a, u + a, v - b, v + b, 0.12, bl); pl(u - 0.06, u + 0.06, v - b, v + b, 0.12, bl); anillo(u, v, Math.min(9.15, b * 0.5), 0.12, bl, 0.12);
        for (const g of [-1, 1]) { const x = u + g * a, h = Math.min(16.5, w * 0.16); borde(Math.min(x, x - g * h), Math.max(x, x - g * h), v - b * 0.6, v + b * 0.6, 0.12, bl); for (const t of [-3.66, 3.66]) cil(x, v + t, 0.08, 2.44, bl); E.box(R(x - 0.07, x + 0.07, v - 3.7, v + 3.7), y0 + 2.4, y0 + 2.52, bl); } },
      J(u, v) { pl(u - 7, u + 7, v - 14, v + 9, 0.09, C(V3.PAL.c_d9b98a)); E.box(R(u - 4, u - 1, v - 6, v - 4), y0 + 1.6, y0 + 1.8, C(V3.PAL.c_e0a020)); for (const a of [-4, -1]) for (const b of [-6, -4]) cil(u + a, v + b, 0.1, 2.8, C(V3.PAL.rojo)); E.hip(R(u - 4.4, u - 0.6, v - 6.4, v - 3.6), y0 + 2.8, 1, C(V3.PAL.c_2a7ab0)); { const a = P(u - 1, v - 5.5), b = P(u - 1, v - 4.5), c = P(u + 3, v - 4.5), d = P(u + 3, v - 5.5); E.mb('plain').quad([a[0], y0 + 1.8, a[1]], [b[0], y0 + 1.8, b[1]], [c[0], y0 + 0.3, c[1]], [d[0], y0 + 0.3, d[1]], C(V3.PAL.rojo), 1, 1); } for (const a of [-3, 0, 3]) cil(u + a, v + 3, 0.08, 2.4, C(V3.PAL.c_2a7ab0)); E.box(R(u - 3, u + 3, v + 2.94, v + 3.06), y0 + 2.35, y0 + 2.5, C(V3.PAL.c_2a7ab0)); for (const a of [-1.5, 1.5]) E.box(R(u + a - 0.25, u + a + 0.25, v + 2.8, v + 3.2), y0 + 0.5, y0 + 0.58, C(V3.PAL.c_2b2b2b)); },
      T(u, v, ra, h) { anillo(u, v, ra + 1.8, 0.1, V3.col('concreto'), 1.8); cil(u, v, ra, h, C(V3.PAL.c_e4e6e4)); cil(u, v, ra + 0.12, 0.5, C(V3.PAL.c_b9c0c4), ra + 0.12, h - 0.5); { const p = P(u, v); E.cone(p[0], y0 + h, p[1], ra, 1.2, C(V3.PAL.c_d4d8d8)); } for (let i = 0; i < 14; i++) { const a = i * 0.13, x = u + Math.cos(a) * (ra + 0.5), z = v + Math.sin(a) * (ra + 0.5); E.box(R(x - 0.5, x + 0.5, z - 0.5, z + 0.5), y0 + h * (i + 1) / 15, y0 + h * (i + 1) / 15 + 0.12, V3.col('metal')); } },
      K(u, v, ra) { cil(u, v, ra, 2.4, C(V3.PAL.c_cfd2d4)); cil(u, v, ra - 0.6, 0.15, C(ra > 11 ? V3.PAL.c_3a8f9a : V3.PAL.c_4a8a6a), ra - 0.6, 2.4); E.box(R(u - ra, u + ra, v - 0.6, v + 0.6), y0 + 3, y0 + 3.2, V3.col('metal')); for (const t of [-0.6, 0.55]) E.box(R(u - ra, u + ra, v + t, v + t + 0.06), y0 + 3.9, y0 + 3.98, C(V3.PAL.c_e0a020)); cil(u, v, 0.9, 1.6, V3.col('metal'), 0.9, 2.4); },
      Q(u, v, ra, h, co) { const p = P(u, v); E.cone(p[0], y0, p[1], ra, h, C(co || (H.k > 2 ? V3.PAL.c_26262a : V3.PAL.c_4a3f3a))); },
      H(u, v) { pl(u - 10, u + 10, v - 10, v + 10, 0.09, V3.tint('concreto', -0.15)); anillo(u, v, 8.5, 0.12, bl, 0.35); for (const a of [-2.2, 2.2]) pl(u + a - 0.4, u + a + 0.4, v - 3, v + 3, 0.12, C(V3.PAL.rojo)); pl(u - 2.2, u + 2.2, v - 0.4, v + 0.4, 0.12, C(V3.PAL.rojo)); },
      A(u0, u1, v, sz, paso) { const n = Math.max(1, Math.round((u1 - u0) / (paso || 9))); for (let i = 0; i <= n; i++) { const p = P(u0 + (u1 - u0) * i / n, v); E.tree(p[0], p[1], (sz || 0.9) * (0.92 + rn() * 0.16)); } },
      V() { const g = 0.6, m = C(V3.PAL.c_9aa2a8), b = (a, c, d, e) => E.box(R(a, c, d, e), y0, y0 + 2.4, m), x = hw - g, z = hd - g; b(-x, -6, -z, -z + 0.1); b(6, x, -z, -z + 0.1); b(-x, x, z - 0.1, z); b(-x, -x + 0.1, -z, z); b(x - 0.1, x, -z, z); pl(-6, 6, -hd, Math.min(-hd + 6, H.s[3] - H.s[1] * H.k / 2 + 1), 0.08, asf); },
      /* aeropuerto: la pista sigue más allá de los umbrales, con flechas de umbral desplazado */
      R(l) { const v = (H.s[1] / 2 - 26) * H.k, a = H.s[0] / 2 * H.k; for (const g of [-1, 1]) { const x0 = g * (a - 19), x1 = g * (a - 19 + l + 10), lo = Math.min(x0, x1), hi = Math.max(x0, x1); pl(lo, hi, v - 22.5, v + 22.5, 0.12, C(V3.PAL.c_34383c)); for (const t of [-22, 22]) pl(lo, hi, v + t - 0.4, v + t + 0.4, 0.16, bl); for (let u = lo + 8; u < hi - 8; u += 22) { pl(u, u + 12, v - 0.4, v + 0.4, 0.16, bl); } } const h = 2.4, m = C(V3.PAL.c_9aa2a8), z = hd - 0.6, x = hw - 0.6; for (const q of [[-x, x, z - 0.1, z], [-x, -x + 0.1, -z, z], [x - 0.1, x, -z, z], [-x, -a, -z, -z + 0.1], [a, x, -z, -z + 0.1]]) E.box(R(...q), y0, y0 + h, m); },
    };
    for (const [t, ...a] of X) L[t](...a);
  }

  /* las piezas móviles (humo, banderas, aspas, aviones) siguen al edificio dentro del terreno */
  const A = V3.Anim, base = A.servicio;
  A.servicio = function (it, J) {
    if (!usa(it)) return base.call(A, it, J);
    const s = it.def.rs.s; if (!s) return base.call(A, it, J);
    const k = s[4] || 1, [cx, cz] = centro(it, s), g = new T.Group(), n = A.em.length, m = A.it.length; g.position.set(cx, it.y0, cz); g.rotation.y = -it.rot; g.scale.setScalar(k); it.group.add(g);
    const sub = Object.create(it, Object.fromEntries(Object.entries({ x: 0, z: 0, y0: 0, rot: 0, w: s[0], d: s[1], group: g, sub: true }).map(([q, v]) => [q, { value: v, writable: true }])));
    const o = base.call(A, sub, J), c = Math.cos(it.rot), e = Math.sin(it.rot); for (const q of A.it.slice(m)) q.it = it;
    for (const q of A.em.slice(n)) { const x = q.x * k, z = q.z * k; q.x = cx + c * x - e * z; q.z = cz + e * x + c * z; q.y = it.y0 + q.y * k; q.r0 *= k; }
    return o;
  };
  V3.Reales = { REAL, dibujar, usa, parqueo };
})();
