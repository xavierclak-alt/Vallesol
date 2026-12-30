/* Vallesol v3 — la calle de cada lugar: medidas de la vía y del lote, pintura del eje, pavimento de la acera, árbol de calle y mobiliario.
   Medidas en metros. Norteamérica y Caribe son la base y no cambian: las ciudades reales importadas están medidas con ellas. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, P = V3.PAL, O = Object.assign;
  const BASE = { acera: P.acera, bordillo: P.bordillo, adoquin: P.adoquin, lineaAmarilla: P.lineaAmarilla }, BL = P.lineaBlanca;
  /* via: [carril, acera, estacionamiento, separación de farolas] · eje: doble (dos líneas continuas) o raya (una discontinua) · amar: eje amarillo
     tactil: franja podotáctil · farola: brazo | clasica | led | poste (la luz va en el poste de los cables) · arbol: especies de calle · props: piezas y color */
  const U = V3.URB = {
    norte: { via: [3.3, 3, 2.3, 34], eje: 'doble', amar: 1, farola: 'brazo', gris: V3.PAL.c_8f979c, arbol: [0, 0, 0, 3], props: [['hidrante', V3.PAL.c_b8392e], ['buzon', V3.PAL.c_2b4f86], ['papelera', V3.PAL.c_3b4046], ['bici', V3.PAL.c_6a7278], ['puesto', V3.PAL.c_3f6a8a]], caja: V3.PAL.c_d9a92c },
    caribe: { via: [3.3, 3, 2.3, 34], eje: 'doble', amar: 1, farola: 'brazo', gris: V3.PAL.c_9aa3a0, arbol: [0, 0, 2, 0], props: [['papelera', V3.PAL.c_3f7a4a], ['banco', V3.PAL.c_7a5a3a]], caja: V3.PAL.c_23272b },
    mexico: { via: [3.1, 2.5, 2.2, 30], eje: 'raya', amar: 1, acera: V3.PAL.c_bdb6aa, bordillo: V3.PAL.c_c2bcb0, farola: 'brazo', gris: V3.PAL.c_6f7678, arbol: [0, 13, 0, 0], props: [['papelera', V3.PAL.c_7a7f82], ['bolardo', V3.PAL.c_d0b040], ['puesto', V3.PAL.c_b8503c], ['bici', V3.PAL.c_a04a6a]], caja: V3.PAL.c_23272b },
    andes: { via: [3.1, 2.8, 2.2, 32], eje: 'raya', amar: 1, acera: V3.PAL.c_b98a72, bordillo: V3.PAL.c_c4beb2, farola: 'led', gris: V3.PAL.c_7f878a, arbol: [0, 6, 0, 0], props: [['bolardo', V3.PAL.c_8f8f8a], ['papelera', V3.PAL.c_9aa0a2], ['banco', V3.PAL.c_8a8a84], ['bici', V3.PAL.c_4a7a5a]], caja: V3.PAL.c_23272b },
    plata: { via: [3, 3.2, 2.1, 30], eje: 'raya', amar: 1, acera: V3.PAL.c_d2c49a, bordillo: V3.PAL.c_a8a49a, farola: 'clasica', gris: V3.PAL.c_2f4038, arbol: [0, 0, 0, 13], sep: 9, props: [['papelera', V3.PAL.c_3a5a48], ['kiosco', V3.PAL.c_3f5a4a], ['buzon', V3.PAL.c_a83a30], ['bici', V3.PAL.c_c8a03a]], caja: V3.PAL.c_d9a92c },
    europa: { via: [3, 2.8, 2, 28], eje: 'raya', acera: V3.PAL.c_b4b0a8, bordillo: V3.PAL.c_cac5ba, farola: 'clasica', gris: V3.PAL.c_2b3430, arbol: [0], sep: 9, props: [['bolardo', V3.PAL.c_3a3f42], ['papelera', V3.PAL.c_4a6a52], ['bici', V3.PAL.c_59636a], ['banco', V3.PAL.c_4a5a44], ['buzon', V3.PAL.c_d9b02c]], caja: V3.PAL.c_23272b },
    mediterraneo: { via: [2.9, 2.3, 2, 26], eje: 'raya', acera: V3.PAL.c_cdb89a, bordillo: V3.PAL.c_d6cdbb, farola: 'clasica', gris: V3.PAL.c_3a3a38, arbol: [0, 2, 0, 15], props: [['papelera', V3.PAL.c_5a6a5a], ['banco', V3.PAL.c_7a5236], ['buzon', V3.PAL.c_d9b02c], ['bolardo', V3.PAL.c_59554c]], caja: V3.PAL.c_23272b },
    marruecos: { via: [3.1, 3.2, 2.1, 30], eje: 'raya', acera: V3.PAL.c_c7a58c, bordillo: V3.PAL.c_e0d6c6, farola: 'led', gris: V3.PAL.c_5f6a66, arbol: [2, 15, 0, 2], props: [['papelera', V3.PAL.c_4a7a5a], ['banco', V3.PAL.c_b8a890], ['buzon', V3.PAL.c_d9b02c]], caja: V3.PAL.c_23272b },
    ghana: { via: [3.4, 2.3, 2.3, 38], eje: 'raya', acera: V3.PAL.c_bfb09a, bordillo: V3.PAL.c_d8d2c6, farola: 'led', gris: V3.PAL.c_868c8c, arbol: [0, 4, 0, 2], props: [['marquesina', V3.PAL.c_7f98a4], ['bolardo', V3.PAL.c_c9c4b8], ['papelera', V3.PAL.c_4a5a6a], ['banco', V3.PAL.c_8a6a4a], ['puesto', V3.PAL.c_3f7a86]], caja: V3.PAL.c_23272b },
    levante: { via: [3, 2.2, 2.1, 30], eje: 'raya', acera: V3.PAL.c_d6cbb4, bordillo: V3.PAL.c_e6dfcf, farola: 'brazo', gris: V3.PAL.c_5a6066, arbol: [15, 0, 10, 0], props: [['bolardo', V3.PAL.c_4a4f54], ['papelera', V3.PAL.c_3f6a4a], ['banco', V3.PAL.c_6a5a48], ['kiosco', V3.PAL.c_4a7a6a]], caja: V3.PAL.c_23272b },
    golfo: { via: [3.6, 3.6, 2.5, 36], eje: 'raya', acera: V3.PAL.c_d0bfa4, bordillo: V3.PAL.c_e0dace, farola: 'led', gris: V3.PAL.c_b8b4aa, arbol: [2, 2, 11], props: [['banco', V3.PAL.c_b8a88e], ['papelera', V3.PAL.c_8a8478], ['marquesina', V3.PAL.c_7f98a4], ['bolardo', V3.PAL.c_a8a294]], caja: V3.PAL.c_23272b },
    india: { via: [3.1, 2.2, 2, 32], eje: 'raya', acera: V3.PAL.c_b8a898, bordillo: V3.PAL.c_ccc6ba, farola: 'brazo', gris: V3.PAL.c_8a9092, arbol: [0, 4, 0, 0], props: [['marquesina', V3.PAL.c_7f98a4], ['bolardo', V3.PAL.c_d8d2c0], ['buzon', V3.PAL.c_b8392e], ['papelera', V3.PAL.c_3f7a5a], ['puesto', V3.PAL.c_c88a3a], ['bici', V3.PAL.c_4a8a5a]], caja: V3.PAL.c_d9a92c, izq: 1 },
    china: { via: [3.5, 3.8, 2.3, 32], eje: 'raya', amar: 1, tactil: V3.PAL.c_d9b23c, acera: V3.PAL.c_b8aaa2, bordillo: V3.PAL.c_c9c5bc, farola: 'led', gris: V3.PAL.c_a8adb0, arbol: [0], sep: 8, props: [['bici', V3.PAL.c_3f8ab0], ['papelera', V3.PAL.c_5a7a8a], ['bici', V3.PAL.c_d9b02c], ['hidrante', V3.PAL.c_b8392e], ['bolardo', V3.PAL.c_9a9a96]], caja: V3.PAL.c_23272b },
    japon: { via: [2.75, 1.9, 2, 30], eje: 'raya', tactil: V3.PAL.c_e0b52c, acera: V3.PAL.c_a9a9a6, bordillo: V3.PAL.c_c6c6c2, farola: 'poste', gris: V3.PAL.c_a8a69e, arbol: [0, 12, 0, 3], props: [['expendedora', V3.PAL.c_e6e6e2], ['bici', V3.PAL.c_7a8288], ['expendedora', V3.PAL.c_b8392e], ['buzon', V3.PAL.c_c03a30], ['bolardo', V3.PAL.c_e0e0dc]], alto: 'tri', caja: V3.PAL.c_dedfda, semH: 1, izq: 1 },
    singapur: { via: [3.2, 2.6, 2.2, 30], eje: 'raya', tactil: V3.PAL.c_cfc8b4, acera: V3.PAL.c_b4b4aa, bordillo: V3.PAL.c_d6d4ca, farola: 'led', gris: V3.PAL.c_9aa2a0, arbol: [4, 0, 4, 2], sep: 13, props: [['papelera', V3.PAL.c_3f7a5a], ['banco', V3.PAL.c_7a6248], ['marquesina', V3.PAL.c_7aa090], ['buzon', V3.PAL.c_e6e4de], ['bici', V3.PAL.c_d98a3a]], caja: V3.PAL.c_23272b, izq: 1 },
  };

  /* ---------- lotes: [frente, fondo, retiro, casa ancho mín–máx, casa fondo mín–máx, pisos mín–máx] ---------- */
  const LOTE = {
    mexico: { '1_1': [10, 20, 2, 7, 10, 11, 15, 1, 3], '11_2': [16, 22, 0.5, 5.5, 7.5, 12, 15, 2, 3], '1_2': [15, 30, 0, 13, 17, 14, 20, 3, 6] },
    andes: { '1_1': [9, 18, 2, 7, 9, 10, 13, 2, 3], '11_2': [14, 18, 1.5, 5.5, 7, 9, 12, 2, 3], '1_2': [20, 34, 3, 16, 24, 13, 17, 4, 7] },
    plata: { '1_1': [9, 34, 0.5, 8, 9.5, 15, 22, 1, 2], '11_2': [17, 34, 0, 7.8, 8.7, 14, 20, 1, 2], '1_2': [9, 34, 0, 8.4, 12, 16, 22, 4, 9] },
    europa: { '1_1': [12, 26, 3, 7.5, 10, 9, 12, 2, 3], '11_2': [16, 24, 0.5, 5, 6.5, 10, 13, 2, 4], '1_2': [18, 30, 0, 15, 22, 12, 14, 4, 6] },
    mediterraneo: { '1_1': [11, 22, 1.5, 8, 11, 10, 14, 1, 2], '11_2': [15, 20, 0, 5, 7, 10, 13, 2, 3], '1_2': [14, 24, 0, 12, 16, 12, 16, 4, 7] },
    marruecos: { '1_1': [11, 16, 0.5, 9, 11, 11, 14, 2, 3], '11_2': [18, 14, 0, 8, 9.5, 10, 12.5, 2, 4], '1_2': [15, 20, 0, 13, 17, 13, 17, 3, 5] },
    ghana: { '1_1': [21, 30, 7, 12, 16, 11, 16, 1, 2], '11_2': [18, 26, 2, 6, 8, 10, 13, 1, 2], '1_2': [22, 34, 4, 15, 21, 11, 15, 3, 4] },
    levante: { '1_1': [16, 22, 3, 12, 14, 12, 15, 1, 3], '11_2': [16, 20, 1, 7, 8.5, 11, 14, 2, 3], '1_2': [20, 26, 3, 15, 18, 15, 19, 4, 6] },
    golfo: { '1_1': [24, 30, 5, 15, 19, 15, 19, 2, 2], '11_2': [20, 26, 3, 7.5, 9.5, 13, 16, 2, 2], '1_2': [28, 36, 3, 22, 28, 17, 22, 5, 9] },
    india: { '1_1': [10, 16, 2, 7, 9, 9, 12, 2, 3], '11_2': [15, 17, 1, 5, 6.5, 11, 14, 2, 3], '1_2': [17, 24, 3, 13, 17, 13, 17, 4, 7] },
    china: { '1_1': [13, 20, 3, 9, 11, 10, 13, 2, 3], '11_2': [16, 18, 0.5, 4.5, 6, 11, 14, 2, 3], '1_2': [40, 26, 4, 32, 40, 11, 13, 5, 7] },
    japon: { '1_1': [9, 14, 1, 6.5, 8, 8, 10.5, 2, 3], '11_2': [15, 14, 0.5, 4.5, 6, 9, 11, 2, 3], '1_2': [16, 24, 1, 12, 16, 11, 14, 3, 6] },
    singapur: { '1_1': [14, 26, 5, 9.5, 12, 13, 16, 2, 3], '11_2': [16, 26, 3, 6, 7.5, 14, 18, 2, 3], '1_2': [30, 32, 4, 24, 30, 11, 14, 5, 10] },
  };
  const n1 = (x) => String(Math.round(x * 10) / 10).replace('.', ',');
  let T0 = null;
  /* cada tamaño describe lo que de verdad se construye con él */
  function lotes(k) {
    if (!T0) T0 = JSON.parse(JSON.stringify(V3.TAMANOS)); const L = LOTE[k]; for (const q in T0) V3.TAMANOS[q] = { ...T0[q], md: T0[q].md.slice() }; if (!L) return;
    for (const q in L) { const [an, fo, re, a, b, c, d, mn, mx] = L[q], h = q === '11_2', pisos = mn === mx ? `de ${mn} plantas` : `de ${mn} a ${mx} plantas`;
      O(V3.TAMANOS[q], { an, fo, mn, mx, ll: 'fijo', md: [re, a, b, c, d], d: `${h ? 'Pared con pared, ' : q === '1_1' ? 'Casas ' : 'Edificios '}${pisos}, de ${n1(a)} a ${n1(b)} m de frente y ${n1(c)} a ${n1(d)} m de fondo${h ? `, en lotes de ${fo} m de fondo` : `, en lotes de ${an}×${fo} m`}, ${re >= 1 ? 'a ' + n1(re) + ' m de la acera' : 'pegad' + (q === '1_2' ? 'os' : 'as') + ' a la acera'}` }); }
    /* tiendas: el frente sigue al de las casas del lugar */
    const f = V3.clamp(L['1_1'][0] / 14, 0.6, 1.4), t = V3.TAMANOS['2_1'], m = T0['2_1'].md; t.an = Math.round(T0['2_1'].an * f); t.ll = 'fijo'; t.fo = Math.round(Math.min(T0['2_1'].fo, L['1_1'][1] + 6)); t.md = [0, m[1] * f, m[2] * f, Math.min(m[3], t.fo - 6), Math.min(m[4], t.fo - 3)].map((x) => Math.round(x * 10) / 10); t.d = `Locales de una o dos plantas en lotes de ${t.an}×${t.fo} m, pegados a la acera`;
  }

  /* ---------- vías: los perfiles de calle toman el ancho del lugar ---------- */
  const VIAS = ['calle', 'calle-estac', 'calle-ciclo', 'avenida', 'bulevar', 'tranvia', 'unica'], CRUDO = {}, FLAG = {};
  for (const id of VIAS) { const t = V3.TIPOS_VIA[id]; CRUDO[id] = t.franjas.map(({ o1, o2, c, ...f }) => f); FLAG[id] = t.unico; }
  const MARG = V3.TIPOS_VIA.marginal.franjas.map(({ o1, o2, c, ...f }) => f);
  V3.anchoLugar = (F) => { const v = (U[V3.medidaLugar] || U.norte).via, r = (x) => Math.round(x * 20) / 20; return F.map((f) => (f.t === 'carril' ? { ...f, w: r(f.w * v[0] / 3.3) } : f.t === 'acera' ? { ...f, w: r(f.w * v[1] / 3) } : f.t === 'estac' && !f.ang ? { ...f, w: r(f.w * v[2] / 2.3) } : f)); };
  /* en una ciudad real importada las calles ya vienen medidas: solo cambian los lotes */
  V3.manoDe = (k) => (U[k] && U[k].izq ? -1 : 1);
  V3.setMedidas = (k, real) => {
    V3.ponMano(V3.manoDe(k));
    V3.medidaLugar = U[k] && !real ? k : 'norte'; const TV = V3.TIPOS_VIA; for (const id in TV) if (/^mz-|-c\d$/.test(id)) { delete TV[id]; delete V3.PERFILES[id]; }
    for (const id of VIAS) { const a = TV[id], t = V3.definirPerfil(id, a.nombre, V3.anchoLugar(CRUDO[id]), { lotes: a.lotes, desc: a.desc }); if (FLAG[id]) t.unico = FLAG[id]; }
    { const a = TV.marginal, F = MARG.slice(); if (V3.mano < 0) F.reverse(); const t = V3.definirPerfil('marginal', a.nombre, F, { lotes: a.lotes, desc: a.desc }); t.derivado = true; t.unico = true; } /* la acera queda siempre del lado de las casas */
    lotes(k);
  };

  /* ---------- vehículos: color del taxi y de los buses, nombre del microbús y cuántos hay de cada clase (lo que no se dice queda como en el modelo base) ---------- */
  const FLOTA = {
    norte: { taxi: V3.PAL.c_e8b41c, bus: [V3.PAL.c_e6e8ea, V3.PAL.c_b5302a, V3.PAL.c_2a5a92], n: 'Microbús', w: { moto: 1, guagua: 0, pickup: 14 } },
    mexico: { taxi: V3.PAL.c_c83a6e, bus: [V3.PAL.c_b52a30, V3.PAL.c_2f7f52, V3.PAL.c_e8e8e4], n: 'Combi', w: { moto: 9, guagua: 9, taxi: 12, compacto: 30 } },
    caribe: { taxi: V3.PAL.c_e8b41c, bus: [V3.PAL.c_e0a020, V3.PAL.c_2a7ab0, V3.PAL.c_c23b2e, V3.PAL.c_2f8a5a], n: 'Guagua de ruta', w: { moto: 37, guagua: 13, taxi: 14 } },
    andes: { taxi: V3.PAL.c_e8b81c, bus: [V3.PAL.c_b8302c, V3.PAL.c_2a6ab0, V3.PAL.c_3a8a5a], n: 'Buseta', w: { moto: 16, guagua: 7, taxi: 16, compacto: 28, pickup: 5 } },
    plata: { taxi: V3.PAL.c_23252a, bus: [V3.PAL.c_2a5a9a, V3.PAL.c_b5302a, V3.PAL.c_2f7a4a, V3.PAL.c_e0a020, V3.PAL.c_5a4a7a], n: 'Combi', w: { moto: 9, guagua: 1, taxi: 14, compacto: 32, suv: 12 } },
    europa: { taxi: V3.PAL.c_e9eae6, bus: [V3.PAL.c_dfe8e4, V3.PAL.c_2f7fb0, V3.PAL.c_58a89a], n: 'Minibús', w: { moto: 5, guagua: 1, compacto: 38, sedan: 20, suv: 14, pickup: 1, furgon: 12 } },
    mediterraneo: { taxi: V3.PAL.c_f0f0ec, bus: [V3.PAL.c_b5302a, V3.PAL.c_e8e8e4, V3.PAL.c_2a6a9a], n: 'Minibús', w: { moto: 26, guagua: 1, compacto: 40, sedan: 16, suv: 10, pickup: 1 } },
    marruecos: { taxi: V3.PAL.c_b8302a, bus: [V3.PAL.c_e8e8e4, V3.PAL.c_2a7a8a, V3.PAL.c_b5302a], n: 'Minibús', w: { moto: 18, guagua: 3, taxi: 16, compacto: 32, pickup: 3 } },
    ghana: { taxi: V3.PAL.c_d9862a, bus: [V3.PAL.c_e8e8e4, V3.PAL.c_d9a52a, V3.PAL.c_2a7a4a], n: 'Trotro', w: { moto: 12, guagua: 20, taxi: 16, pickup: 11 } },
    levante: { taxi: V3.PAL.c_e2b52a, bus: [V3.PAL.c_e8e8e4, V3.PAL.c_b5302a, V3.PAL.c_3a7a5a], n: 'Servís', w: { moto: 10, guagua: 8, taxi: 14, pickup: 6 } },
    golfo: { taxi: V3.PAL.c_e4d8bc, bus: [V3.PAL.c_b5302a, V3.PAL.c_e8e8e4, V3.PAL.c_2f8a8a], n: 'Minibús', w: { moto: 5, guagua: 2, taxi: 10, suv: 38, pickup: 8, compacto: 8, deportivo: 6 } },
    india: { taxi: V3.PAL.c_23252a, bus: [V3.PAL.c_b8281f, V3.PAL.c_b8281f, V3.PAL.c_d9822a], n: 'Minibús', w: { moto: 58, guagua: 3, triciclo: 30, compacto: 30, sedan: 14, suv: 14, pickup: 2, deportivo: 0 }, tri: [V3.PAL.c_1f2124, V3.PAL.c_1f2124, V3.PAL.c_2f7a46] },
    china: { taxi: V3.PAL.c_2f8f9a, bus: [V3.PAL.c_2a7ab0, V3.PAL.c_c23b2e, V3.PAL.c_3f9a6a, V3.PAL.c_e8e8e4], n: 'Minibús', w: { moto: 24, guagua: 1, taxi: 10, sedan: 34, pickup: 1 } },
    japon: { taxi: V3.PAL.c_24262c, bus: [V3.PAL.c_2f8a5a, V3.PAL.c_e6e2cc, V3.PAL.c_2a6aa0], n: 'Minibús', w: { moto: 5, guagua: 1, taxi: 8, compacto: 50, sedan: 14, suv: 8, pickup: 1, furgon: 14, deportivo: 1 } },
    singapur: { taxi: V3.PAL.c_2a62b0, bus: [V3.PAL.c_6aa83a, V3.PAL.c_6aa83a, V3.PAL.c_b5302a], n: 'Minibús', w: { moto: 14, guagua: 1, taxi: 12, sedan: 32, pickup: 1 } },
  };
  V3.flotaLugar = () => FLOTA[V3.estiloKey] || FLOTA.norte;

  /* ---------- colores del pavimento: se cambian junto con el estilo ---------- */
  const antes = V3.setEstilo;
  V3.setEstilo = function (k, s) { antes(k, s); const u = V3.urb(); for (const q of ['acera', 'bordillo', 'adoquin']) V3.col(q).setHex(u[q] || BASE[q]); V3.col('lineaAmarilla').setHex(u.amar ? BASE.lineaAmarilla : BL); };
  V3.urb = () => U[V3.estiloKey] || U.norte;

  /* ---------- mobiliario. H = { mb, gl, caja, luz, gris } · (x, z, y) al pie · t = a lo largo de la calle · e = hacia la calzada ---------- */
  const c0 = {}, col = (h) => c0[h] || (c0[h] = new T.Color(h)), NEG = V3.PAL.c_2b2f33, CLA = V3.PAL.c_e9e7df;
  const M = V3.Mobil = {
    /* pieza que toca en este punto de la calle; siempre la misma para el mismo sitio */
    en(x, z) { const L = V3.urb().props; return L[Math.floor(V3.azar2(x, z) * L.length)]; },
    farola(H, x, z, y, tx, tz, ex, ez) {
      const u = V3.urb(), { mb, gl, caja, luz } = H, g = col(u.gris), k = u.farola;
      if (k === 'clasica') { caja(mb, x, z, y, y + 0.7, 1, 0, 0.17, 0.17, g); caja(mb, x, z, y + 0.7, y + 4.3, 1, 0, 0.06, 0.06, g); caja(mb, x, z, y + 4.3, y + 4.4, 1, 0, 0.24, 0.24, g); caja(gl, x, z, y + 4.4, y + 4.95, 1, 0, 0.18, 0.18, luz); caja(mb, x, z, y + 4.95, y + 5.08, 1, 0, 0.27, 0.27, g); caja(mb, x, z, y + 5.08, y + 5.25, 1, 0, 0.1, 0.1, g); return; }
      if (k === 'led') { caja(mb, x, z, y, y + 8, 1, 0, 0.09, 0.09, g); caja(mb, x + ex * 0.75, z + ez * 0.75, y + 7.9, y + 8.02, ex || 1, ez, 0.85, 0.05, g); caja(gl, x + ex * 1.35, z + ez * 1.35, y + 7.82, y + 7.9, ex || 1, ez, 0.42, 0.15, luz); return; }
      if (k === 'poste') { /* poste de hormigón con transformador y la luz sujeta a él */ caja(mb, x, z, y, y + 9.4, 1, 0, 0.14, 0.14, g); for (const h of [8.9, 8.1]) caja(mb, x, z, y + h, y + h + 0.1, ex || 1, ez, 0.85, 0.06, g); caja(mb, x - ex * 0.05 + tx * 0.35, z - ez * 0.05 + tz * 0.35, y + 6.6, y + 7.5, 1, 0, 0.22, 0.22, col(V3.PAL.c_8a8f90)); caja(mb, x + ex * 0.6, z + ez * 0.6, y + 5.4, y + 5.48, ex || 1, ez, 0.6, 0.04, g); caja(gl, x + ex * 1.1, z + ez * 1.1, y + 5.28, y + 5.4, ex || 1, ez, 0.32, 0.12, luz); return; }
      caja(mb, x, z, y, y + 7.2, 1, 0, 0.1, 0.1, g); caja(mb, x + ex * 0.9, z + ez * 0.9, y + 7, y + 7.2, ex || 1, ez, 1, 0.07, g); caja(gl, x + ex * 1.7, z + ez * 1.7, y + 6.78, y + 7, 1, 0, 0.42, 0.2, luz);
    },
    /* w = ancho de la acera: las piezas grandes solo van donde queda paso */
    pieza(H, k, h, x, z, y, tx, tz, ex, ez, w) {
      const { mb, caja } = H, c = col(h), n = col(NEG), b = (a, d, y0, y1, l, m, q) => caja(mb, x + tx * a + ex * d, z + tz * a + ez * d, y + y0, y + y1, tx, tz, l, m, q || c);
      switch (k) {
        case 'hidrante': b(0, 0, 0, 0.62, 0.12, 0.12); b(0, 0, 0.36, 0.5, 0.24, 0.08); b(0, 0, 0.62, 0.74, 0.08, 0.08); break;
        case 'buzon': b(0, 0, 0, 0.3, 0.05, 0.05, n); b(0, 0, 0.3, 1.25, 0.24, 0.2); b(0, 0, 1.25, 1.33, 0.27, 0.23); b(0, -0.205, 0.95, 1.02, 0.16, 0.01, n); break;
        case 'papelera': b(0, 0, 0.12, 0.92, 0.2, 0.2); b(0, 0, 0.92, 1, 0.23, 0.23, n); break;
        case 'bolardo': for (let i = -3; i <= 3; i++) { b(i * 1.5, 0.25, 0, 0.85, 0.07, 0.07); b(i * 1.5, 0.25, 0.7, 0.77, 0.075, 0.075, col(CLA)); } break;
        case 'banco': for (const a of [-0.7, 0.7]) b(a, 0, 0, 0.42, 0.05, 0.2, n); b(0, 0, 0.42, 0.5, 0.95, 0.24); b(0, 0.22, 0.62, 0.92, 0.95, 0.03); break;
        case 'bici': for (let i = -2; i <= 2; i++) { for (const d of [-0.3, 0.3]) b(i * 0.7, d, 0, 0.8, 0.025, 0.025, n); b(i * 0.7, 0, 0.76, 0.81, 0.025, 0.32, n); if (i % 2 === 0) { b(i * 0.7 + 0.2, 0, 0.5, 0.58, 0.03, 0.5); for (const d of [-0.42, 0.42]) b(i * 0.7 + 0.2, d, 0.02, 0.6, 0.025, 0.27, n); } } break;
        case 'expendedora': b(0, -0.1, 0, 1.85, 0.5, 0.36); b(0, -0.47, 0.75, 1.7, 0.42, 0.01, col(V3.PAL.c_bcd4dc)); b(0, -0.48, 0.3, 0.5, 0.36, 0.01, n); break;
        case 'puesto': if (w < 2.1) return M.pieza(H, 'papelera', h, x, z, y, tx, tz, ex, ez, w); b(0, 0, 0, 0.95, 0.9, 0.4, col(V3.PAL.c_d8d2c4)); for (const a of [-0.95, 0.95]) for (const d of [-0.4, 0.4]) b(a, d, 0, 2.2, 0.03, 0.03, n); b(0, 0, 2.2, 2.28, 1.1, 0.62); b(0, -0.62, 1.98, 2.2, 1.1, 0.02, col(CLA)); break;
        case 'kiosco': if (w < 2.9) return M.pieza(H, 'papelera', h, x, z, y, tx, tz, ex, ez, w); b(0, 0, 0, 2.3, 1.1, 0.5); b(0, -0.51, 0.8, 1.9, 0.95, 0.01, col(V3.PAL.c_d8cfb4)); b(0, 0, 2.3, 2.42, 1.3, 0.7); break;
        case 'marquesina': if (w < 2.5) return M.pieza(H, 'banco', h, x, z, y, tx, tz, ex, ez, w); for (const a of [-1.5, 1.5]) b(a, 0.35, 0, 2.5, 0.05, 0.05, n); b(0, 0.35, 0.3, 2.2, 1.45, 0.02); b(0, 0, 2.5, 2.6, 1.75, 0.62, col(CLA)); b(0, 0.12, 0.42, 0.5, 1, 0.18, n); break;
      }
    },
    /* señal de alto: octógono rojo o triángulo invertido, según el lugar */
    alto(H, x, z, y, dx, dz) {
      const { mb, gl, caja, gris, rojo, blanco } = H, tri = V3.urb().alto === 'tri'; caja(mb, x, z, y, y + 2.5, 1, 0, 0.05, 0.05, gris);
      const X = x + dx * 0.1, Z = z + dz * 0.1, L = []; if (tri) L.push([-0.44, 2.75], [0.44, 2.75], [0, 1.98]); else for (let i = 0; i < 8; i++) { const a = (i + 0.5) * Math.PI / 4; L.push([Math.cos(a) * 0.4, 2.38 + Math.sin(a) * 0.4]); }
      const v = (q) => [X - dz * q[0], q[1] + y, Z + dx * q[0]]; for (let i = 1; i < L.length - 1; i++) { mb.tri(v(L[0]), v(L[i]), v(L[i + 1]), rojo); mb.tri(v(L[0]), v(L[i + 1]), v(L[i]), rojo); } caja(gl, X + dx * 0.03, Z + dz * 0.03, y + 2.4 + (tri ? 0.08 : -0.08), y + 2.4 + (tri ? 0.18 : 0.06), dx, dz, 0.01, 0.24, blanco);
    },
  };
  V3.setMedidas('norte'); V3.setEstilo('norte');
})();
