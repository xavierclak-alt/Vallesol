/* Vallesol v3 — tradiciones de arquitectura por lugar concreto. En vez de un «asiático» o un «latino» para medio mundo, cada estilo parte de una
   o dos ciudades: predomina lo que hoy se construye y se habita allí, y lo histórico aparece en la proporción de un barrio antiguo.
  */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, C = (h) => new T.Color(h), BL = C(V3.PAL.c_f4f1ea), O = Object.assign, E = V3.ESTILOS;
  const l = (s) => s.split('|');

  /* ---------- relieves cotidianos ---------- */
  O(V3.RELIEVE, {
    /* bloque corriente: cornisa fina, línea de losa y balcones sueltos */
    cotidiano(K) {
      const { len, y0, y1, fl, fh, ac, top, bays, un, frente } = K; if (top) K.tira(0, len, y1 - 0.22, y1, 0.2, K.mold);
      if (fl > 1) K.tira(0, len, y0 + fh - 0.08, y0 + fh + 0.08, 0.1, K.mold); if (!frente) return;
      for (let f = 1; f < Math.min(fl, 9); f++) for (let i = K.v1 < 0.5 ? 0 : 1; i < bays; i += 3) { const a = un * i + 0.35, b = un * (i + 1) - 0.35, y = y0 + f * fh + 0.08; if (K.libre(a, b, y) <= y) K.balc(a, b, y, 0.85, K.mold, ac); }
    },
    /* balcón corrido en cada planta, con antepecho macizo */
    corrido(K) {
      const { len, y0, y1, fl, fh, ac, top, frente } = K; if (top) K.tira(0, len, y1 - 0.2, y1 + 0.1, 0.35, K.mold);
      if (!frente) { for (let f = 1; f < fl; f += 2) K.tira(0, len, y0 + f * fh - 0.08, y0 + f * fh + 0.08, 0.12, K.mold); return; }
      const st = fl > 14 ? 2 : 1; for (let f = 1; f < fl; f += st) { const y = y0 + f * fh + 0.06; if (K.libre(0.3, len - 0.3, y) <= y) K.balc(0.3, len - 0.3, y, 1.1, BL, K.v2 < 0.35 ? ac : K.mold); }
    },
    /* parasoles verticales y losas voladas: modernismo tropical */
    parasol(K) {
      const { len, y0, y1, fl, fh, ac, top, frente } = K; for (let f = 1; f <= fl; f += fl > 12 ? 2 : 1) K.tira(-0.1, len + 0.1, y0 + f * fh - 0.16, y0 + f * fh + 0.04, frente ? 0.8 : 0.35, BL);
      if (!frente || !top) return; const n = Math.min(24, Math.round(len / 1.5)), ya = y0 + (K.H > fh * 1.6 ? fh : 0) + 0.1; for (let i = 1; i < n; i++) K.nervio(len * i / n, 0.13, ya, y1 - 0.16, 0.6, i % 6 === 3 ? ac : BL);
    },
    /* columnas de balcones cerrados con vidrio, una sobre otra */
    galeriaCerrada(K) {
      const { len, y0, y1, fl, fh, ac, top, bays, un, frente } = K, vi = C(V3.PAL.c_7d9aa6); if (top) K.tira(0, len, y1 - 0.25, y1 + 0.05, 0.3, ac); if (!frente) return;
      for (let i = K.v1 < 0.5 ? 0 : 1; i < bays; i += 2) for (let f = 1; f < Math.min(fl, 16); f++) { const a = un * i + 0.2, b = un * (i + 1) - 0.2, y = y0 + f * fh; if (K.libre(a, b, y) > y) continue; K.caja(a, b, y - 0.05, y + fh * 0.36, 1, K.mold, true); K.caja(a + 0.06, b - 0.06, y + fh * 0.36, y + fh * 0.86, 0.94, vi, true); K.cuadro((a + b) / 2 - 0.05, (a + b) / 2 + 0.05, y + fh * 0.36, y + fh * 0.86, 0.97, BL); K.caja(a, b, y + fh * 0.86, y + fh - 0.05, 1, K.mold, true); }
    },
    /* corredor abierto por planta y franja vertical de color con el núcleo de escaleras */
    franjaColor(K) {
      const { len, y0, y1, fl, fh, ac, ac2, top, frente } = K; if (!frente) { if (top) K.tira(0, len, y1 - 0.5, y1, 0.12, ac); return; }
      const w = Math.min(3, len * 0.24), m = len * (K.v1 < 0.5 ? 0.2 : 0.8), a = Math.max(0.1, m - w / 2), b = Math.min(len - 0.1, m + w / 2); K.caja(a, b, y0 + (y0 < K.E.y0 + 0.5 ? fh : 0), y1 + (top ? 1.6 : 0), 1.25, ac);
      for (let f = 1; f < fl; f += fl > 16 ? 2 : 1) { const y = y0 + f * fh + 0.05; for (const [p, q] of [[0.1, a], [b, len - 0.1]]) if (q - p > 1.5 && K.libre(p, q, y) <= y) K.balc(p, q, y, 1, BL, f % 3 ? BL : ac2); }
    },
    /* visera de hormigón sobre cada ventana y balcones alternos */
    visera(K) {
      const { len, y0, y1, fl, fh, ac, top, bays, un, frente } = K; if (top) K.tira(0, len, y1 - 0.2, y1, 0.25, K.mold); const st = frente ? 1 : 2;
      for (let f = fl > 1 ? 1 : 0; f < Math.min(fl, 10); f++) for (let i = 0; i < bays; i += st) { const a = un * i + 0.25, b = un * (i + 1) - 0.25, y = y0 + f * fh; K.caja(a, b, y + fh * 0.82, y + fh * 0.86, 0.75, BL); if (frente && (i + f) % 2 === 0 && K.libre(a, b, y + 0.08) <= y) K.balc(a, b, y + 0.08, 0.95, BL, f % 2 ? ac : K.mold); }
    },
    /* terrazas corridas con toldos de tela, unos abiertos y otros recogidos */
    toldos(K) {
      const { len, y0, y1, fl, fh, ac, ac2, top, bays, un, frente } = K; if (top) K.tira(0, len, y1 - 0.2, y1 + 0.05, 0.4, BL); if (!frente) return; const te = [ac, ac2, C(V3.PAL.c_e6dcc4)];
      for (let f = 1; f < Math.min(fl, 12); f++) { const y = y0 + f * fh + 0.05; if (K.libre(0.2, len - 0.2, y) > y) continue; K.balc(0.2, len - 0.2, y, 1.2, BL, C(V3.PAL.c_59636a)); for (let i = 0; i < bays; i++) if (K.R() < 0.45) K.cuadro(un * i + 0.1, un * (i + 1) - 0.1, y + fh * (K.R() < 0.5 ? 0.34 : 0.6), y + fh * 0.93, 1.16, te[(K.R() * 3) | 0]); }
    },
    /* celosía de bloque calado en la escalera y losas voladas */
    calado(K) {
      const { len, y0, y1, H, fl, fh, ac, top, frente } = K; for (let f = 1; f <= fl; f++) K.tira(-0.1, len + 0.1, y0 + f * fh - 0.18, y0 + f * fh + 0.02, frente ? 0.9 : 0.4, BL); if (!frente || !top || len < 7) return;
      const w = Math.min(4, len * 0.32), a = len * (K.v1 < 0.5 ? 0.12 : 0.56), b = a + w, ya = y0 + (H > fh * 1.6 ? fh : 0.3) + 0.05, n = Math.round(w / 0.62), m = Math.min(16, Math.round((y1 - ya) / 0.62)); K.cuadro(a, b, ya, y1 - 0.2, 0.3, C(V3.PAL.c_4a4640));
      for (let i = 0; i <= n; i++) K.cuadro(a + w * i / n - 0.09, a + w * i / n + 0.09, ya, y1 - 0.2, 0.42, ac); for (let j = 0; j <= m; j++) K.cuadro(a, b, ya + (y1 - 0.38 - ya) * j / m, ya + (y1 - 0.38 - ya) * j / m + 0.18, 0.42, ac);
    },
    /* portada de piedra y bandas de ladrillo rojo sobre el gris */
    portada(K) {
      const { len, y0, y1, fl, fh, top, bays, un, frente } = K, ro = C(V3.PAL.c_9a4a38), pi = C(V3.PAL.c_d8d0c0); for (let f = 1; f <= fl; f++) for (const d of [0.5, 0.05]) K.tira(0, len, y0 + f * fh - d - 0.14, y0 + f * fh - d, 0.07, ro); if (top) K.tira(0, len, y1 - 0.05, y1 + 0.12, 0.25, pi); if (!frente) return;
      for (let i = 0; i < bays; i += 2) { const m = un * (i + 0.5), w = Math.min(1.1, un * 0.42); for (const s of [-1, 1]) K.nervio(m + s * w, 0.3, y0, y0 + fh * 0.82, 0.22, pi); K.caja(m - w - 0.25, m + w + 0.25, y0 + fh * 0.8, y0 + fh * 0.9, 0.3, pi); K.fronton(m - w - 0.2, m + w + 0.2, y0 + fh * 0.9, 0.55, 0.26, pi); }
    },
    /* tres arcos en el centro de la planta noble */
    triple(K) {
      const { len, y0, y1, fl, fh, ac, top, frente } = K; if (top) K.tira(0, len, y1 - 0.25, y1, 0.28, BL); if (!frente || len < 6) return;
      const m = len / 2, r = Math.min(0.85, len * 0.09), vid = C(V3.PAL.c_4a6474); for (let f = fl > 1 ? 1 : 0; f < Math.min(fl, 3); f++) { const y = y0 + f * fh + 0.25, h = fh * 0.45; if (K.libre(m - 3.4 * r, m + 3.4 * r, y) > y) continue; for (const s of [-1, 0, 1]) { const u = m + s * r * 2.2; K.cuadro(u - r * 0.88, u + r * 0.88, y, y + h, 0.09, vid); K.arcoTop(u, r, y + h, 0.12, BL, vid); } if (f) K.balc(m - 3.4 * r, m + 3.4 * r, y - 0.12, 0.9, BL, ac); }
    },
  });

  /* ---------- movimientos propios de cada lugar ---------- */
  const casa = (o) => O({ garaje: 0.25, porche: 0, cerca: 0.5, pisos2: 0.8, forma: [0, 0.1, 0.9], gableK: 0.7, hipK: 0.7 }, o), torres = [['losa', 6], ['gemelas', 2], ['cilindrica', 1]];
  const pin = (L, o) => O({ estuco: L, concreto: L, cinta: L, piedra: L, arco: L, panel: L }, o);
  const mv = (n, fac, L, ac, rel, o) => { o = o || {}; return O({ n, fac, pint: pin(L, o.pint), acentos: ac, corona: ['plano', 'plano', 'atico'], rel, plano: true, alta: !o.bajo, altas: torres }, o, { pint: pin(L, o.pint), est: casa(O({ casaFac: [fac[0]] }, o.est)) }); };
  O(V3.MOV, {
    mxFuncional: mv('Funcionalismo mexicano', ['estuco', 'cinta', 'concreto'], [V3.PAL.c_f0ece2, V3.PAL.c_c4694a, V3.PAL.c_b8503c, V3.PAL.c_d8b070, V3.PAL.c_8fa8a4, V3.PAL.c_d9b8a8], [V3.PAL.c_5a4a42, V3.PAL.c_3a5a5a, V3.PAL.c_9a4a3a], 'cotidiano'),
    mxTezontle: mv('Cantera y tezontle', ['piedra', 'estuco'], [V3.PAL.c_b07a6a, V3.PAL.c_c49484, V3.PAL.c_e0d2bc, V3.PAL.c_a87262], [V3.PAL.c_e9e0cc, V3.PAL.c_4a3a34], 'neoclasico', { bajo: true, tipos: { 11: [['casaPatio', 4]], 12: [['claustro', 4]] } }),
    plItaliana: mv('Italianizante rioplatense', ['arco', 'estuco'], [V3.PAL.c_eee4d0, V3.PAL.c_e2d6c0, V3.PAL.c_d6ccba, V3.PAL.c_e9dccb], [V3.PAL.c_3f4a44, V3.PAL.c_4a4038], 'neoclasico', { bajo: true, tipos: { 11: [['casaPatio', 3]] }, est: { cerca: 0.1, garaje: 0.1 } }),
    plRacional: mv('Racionalismo porteño', ['cinta', 'estuco', 'cinta'], [V3.PAL.c_f2efe8, V3.PAL.c_dedad0, V3.PAL.c_cfc8ba, V3.PAL.c_e6dccb], [V3.PAL.c_3f5a4a, V3.PAL.c_8a5a3a], 'toldos'),
    anLadrillo: mv('Ladrillo bogotano', ['ladrillo'], [V3.PAL.c_f0d8c8, V3.PAL.c_e0bfa8], [V3.PAL.c_e6dccb, V3.PAL.c_3a3f45], 'cotidiano', { pint: { ladrillo: [V3.PAL.c_ffffff, V3.PAL.c_ffd8bc, V3.PAL.c_f0c4a4, V3.PAL.c_e0b094] }, est: { casaFac: ['ladrillo'] } }),
    anTerraza: mv('Conjunto de ladrillo con terrazas', ['ladrillo'], [V3.PAL.c_e6dccb], [V3.PAL.c_4a5a3a, V3.PAL.c_5a4a40], 'corrido', { corona: ['cuerpos', 'cuerpos', 'plano'], pint: { ladrillo: [V3.PAL.c_ffe0c4, V3.PAL.c_f0c4a4, V3.PAL.c_ffffff] }, est: { casaFac: ['ladrillo'] } }),
    jpCasa: mv('Casa urbana japonesa actual', ['panel', 'estuco'], [V3.PAL.c_f4f2ee, V3.PAL.c_d9d6d0, V3.PAL.c_b8b4ac, V3.PAL.c_8c8a86, V3.PAL.c_cdbfa8], [V3.PAL.c_4a4a4c, V3.PAL.c_7a5a42], 'cotidiano', { bajo: true, est: { garaje: 0.6, cerca: 0.3, pisos2: 1 } }),
    jpBloque: mv('Apartamentos con galería', ['cinta', 'concreto', 'cinta'], [V3.PAL.c_d9d0c2, V3.PAL.c_b8a48e, V3.PAL.c_9a7c68, V3.PAL.c_c4c6c6, V3.PAL.c_f2f0ea], [V3.PAL.c_9aa2a6, V3.PAL.c_6a5a4e], 'corrido'),
    jpMachiya: mv('Casa de madera de Kioto', ['celosia'], [V3.PAL.c_f4efe2], [V3.PAL.c_4a3426], 'cotidiano', { bajo: true, plano: false, corona: ['tejado'], tejas: [V3.PAL.c_4a5054, V3.PAL.c_3f464a, V3.PAL.c_565a5c], pint: { celosia: [V3.PAL.c_f0e2cc, V3.PAL.c_d9c4a6, V3.PAL.c_e6d2b6] }, est: { casaFac: ['celosia'], garaje: 0, cerca: 0.2, hipK: 0.6 } }),
    cnBloque: mv('Conjunto residencial', ['estuco', 'estuco', 'concreto'], [V3.PAL.c_e6cdb8, V3.PAL.c_d8b49c, V3.PAL.c_e9e0d2, V3.PAL.c_c89a84, V3.PAL.c_c4ccd0], [V3.PAL.c_6a7278, V3.PAL.c_8a5a48], 'galeriaCerrada', { altas: [['gemelas', 4], ['losa', 4], ['octogonal', 2]] }),
    cnLilong: mv('Casas lilong de Shanghái', ['ladrillo', 'ladrillo', 'arco'], [V3.PAL.c_d9d2c6, V3.PAL.c_c9c2b6], [V3.PAL.c_e6dfd0, V3.PAL.c_3a3634], 'portada', { bajo: true, plano: false, corona: ['tejado', 'plano'], tejas: [V3.PAL.c_5a5c5e, V3.PAL.c_7a4a3e], pint: { ladrillo: [V3.PAL.c_8fa0a4, V3.PAL.c_9aa4a4, V3.PAL.c_c8b8b0] }, est: { casaFac: ['ladrillo'], cerca: 0.7, garaje: 0 } }),
    cnJiangnan: mv('Muro blanco y teja gris', ['estuco'], [V3.PAL.c_f6f4ee, V3.PAL.c_ecebe6], [V3.PAL.c_4a4a4c, V3.PAL.c_5a4436], 'cotidiano', { bajo: true, plano: false, corona: ['tejado'], tejas: [V3.PAL.c_4a4e52, V3.PAL.c_565a5e], tipos: { 11: [['casaPatio', 5]], 12: [['claustro', 3]] }, est: { garaje: 0, cerca: 0.8 } }),
    sgHdb: mv('Vivienda pública de Singapur', ['estuco', 'concreto', 'cinta'], [V3.PAL.c_f6f4ee, V3.PAL.c_e9e6de, V3.PAL.c_dfe6e6, V3.PAL.c_f0e2cc], [V3.PAL.c_c86a4a, V3.PAL.c_3f7a9a, V3.PAL.c_5a8a6a, V3.PAL.c_d0a04a], 'franjaColor', { altas: [['losa', 9], ['ushape', 2]] }),
    sgTropical: mv('Tropical contemporáneo', ['panel', 'concreto'], [V3.PAL.c_f0ede6, V3.PAL.c_cfc8bc, V3.PAL.c_a8a29a, V3.PAL.c_b59472], [V3.PAL.c_6a4a34, V3.PAL.c_3f4a44], 'parasol', { est: { garaje: 0.6, cerca: 0.8 } }),
    inDeco: mv('Art déco de Bombay', ['cinta', 'estuco'], [V3.PAL.c_f4ecd8, V3.PAL.c_f0dcb8, V3.PAL.c_e6d6c8, V3.PAL.c_d6dfd6, V3.PAL.c_f2e4d6], [V3.PAL.c_8a4a3a, V3.PAL.c_3f6a6a, V3.PAL.c_a8803a], 'decoTropical', { altas: [['escalonada', 4], ['losa', 3]] }),
    inModerno: mv('Modernismo de Ahmedabad', ['ladrillo', 'bruto', 'concreto'], [V3.PAL.c_d2cabe, V3.PAL.c_c2bab0], [V3.PAL.c_6a4a3a, V3.PAL.c_3f4a50], 'parasol', { pint: { ladrillo: [V3.PAL.c_ffffff, V3.PAL.c_f0d2c0], bruto: [V3.PAL.c_d8d2c6, V3.PAL.c_c6c0b4] }, est: { casaFac: ['ladrillo', 'estuco'] } }),
    inPisos: mv('Pisos con balcones', ['estuco', 'concreto'], [V3.PAL.c_f0e0b8, V3.PAL.c_e6c8a0, V3.PAL.c_b8ccc4, V3.PAL.c_e4bca8, V3.PAL.c_f2efe6, V3.PAL.c_c4c8d8], [V3.PAL.c_6a5a4a, V3.PAL.c_4a6a72], 'visera'),
    lvPiedra: mv('Piedra caliza de Amán', ['piedra'], [V3.PAL.c_fffaf0, V3.PAL.c_f6ead2, V3.PAL.c_eedcc0], [V3.PAL.c_4a4f54, V3.PAL.c_6a5a48], 'cotidiano', { est: { casaFac: ['piedra'], cerca: 0.8 } }),
    lvBeirut: mv('Casa beirutí de tres arcos', ['estuco'], [V3.PAL.c_f0dfba, V3.PAL.c_e9cdb4, V3.PAL.c_f4ecdc, V3.PAL.c_d9ddd2], [V3.PAL.c_4a6a62, V3.PAL.c_3f5a6a], 'triple', { bajo: true, plano: false, corona: ['tejado'], tejas: [V3.PAL.c_b8583e, V3.PAL.c_a84e38], est: { hipK: 0.8, garaje: 0, pisos2: 1 } }),
    lvPisos: mv('Pisos beirutíes', ['estuco', 'cinta', 'concreto'], [V3.PAL.c_f0e9da, V3.PAL.c_e0d6c4, V3.PAL.c_d9d9d4, V3.PAL.c_e9dcc6], [V3.PAL.c_4a7a6a, V3.PAL.c_b87a4a, V3.PAL.c_5a7a9a], 'toldos'),
    mgDeco: mv('Art déco de Casablanca', ['estuco', 'deco', 'cinta'], [V3.PAL.c_f8f6f0, V3.PAL.c_f4f0e6, V3.PAL.c_eeeae0], [V3.PAL.c_3f4a4e, V3.PAL.c_5a7a72], 'deco', { pint: { deco: [V3.PAL.c_f8f6f0, V3.PAL.c_f4f0e6] }, altas: [['escalonada', 6], ['losa', 2]] }),
    mgPisos: mv('Vivienda moderna marroquí', ['estuco', 'cinta'], [V3.PAL.c_f8f6ee, V3.PAL.c_f0e2cc, V3.PAL.c_e0b8a0, V3.PAL.c_f4f0e8], [V3.PAL.c_4a7a7a, V3.PAL.c_7a5a44], 'cotidiano'),
    mgPatio: mv('Casa de medina', ['estuco'], [V3.PAL.c_f8f6f0, V3.PAL.c_f4efe4, V3.PAL.c_ead6c4], [V3.PAL.c_3f7a86, V3.PAL.c_5a4434, V3.PAL.c_4a7a5a], 'cotidiano', { bajo: true, tipos: { 11: [['casaPatio', 7]], 12: [['claustro', 4]] }, est: { garaje: 0, cerca: 0, pisos2: 0.9 } }),
    gfVilla: mv('Residencial del Golfo', ['estuco', 'panel', 'piedra'], [V3.PAL.c_f0e2c8, V3.PAL.c_dcc8a8, V3.PAL.c_f6f3ec, V3.PAL.c_c4b498], [V3.PAL.c_5a5048, V3.PAL.c_3f4a50], 'cotidiano', { est: { garaje: 0.7, cerca: 1 } }),
    gfTorre: mv('Torre de vidrio y parasoles', ['vidrio', 'panel', 'vidrio'], [V3.PAL.c_f4f2ec, V3.PAL.c_d9d6ce], [V3.PAL.c_d8d2c4, V3.PAL.c_5a6a72], 'parasol', { pint: { vidrio: [V3.PAL.c_a9c4d6, V3.PAL.c_8fb0c0, V3.PAL.c_b8c8cc] }, altas: [['giro', 4], ['prisma', 3], ['cilindrica', 3], ['vidrio', 3]] }),
    ghTropical: mv('Modernismo tropical de Accra', ['concreto', 'estuco', 'cinta'], [V3.PAL.c_f0ece0, V3.PAL.c_e0d8c8, V3.PAL.c_e9dfc6, V3.PAL.c_d2d6cc], [V3.PAL.c_7a5a3a, V3.PAL.c_3f6a5a, V3.PAL.c_a8603a], 'calado'),
    ghCasa: mv('Casa de compound', ['estuco'], [V3.PAL.c_f4dca8, V3.PAL.c_e6bc8c, V3.PAL.c_f4f0e6, V3.PAL.c_b8d0c0, V3.PAL.c_e0a488], [V3.PAL.c_5a4a3e, V3.PAL.c_3f5a52], 'cotidiano', { bajo: true, plano: false, corona: ['tejado', 'plano'], tejas: [V3.PAL.c_8a4a3c, V3.PAL.c_7f868a, V3.PAL.c_4a6a5a], est: { hipK: 0.8, cerca: 1, porche: 0.6, pisos2: 0.55, forma: [0.05, 0.15, 1] } }),
  });
  O(V3.MOV_REG, {
    mexico: { mxFuncional: 6, mxTezontle: 2, deco: 2, moderno: 1, contemporaneo: 2, coloniaColor: 1 },
    plata: { plItaliana: 4, plRacional: 5, neoclasico: 2, deco: 2, nouveau: 1, contemporaneo: 2 },
    andes: { anLadrillo: 6, anTerraza: 3, colonial: 1.5, neoclasico: 1, moderno: 1, contemporaneo: 2 },
    japon: { jpCasa: 7, jpBloque: 6, jpMachiya: 1.2, metabolista: 0.5, contemporaneo: 2 },
    china: { cnBloque: 7, cnLilong: 2.5, cnJiangnan: 1.5, deco: 1, moderno: 1, contemporaneo: 2 },
    singapur: { sgHdb: 6, sgTropical: 5, tiendaCasa: 2.5, moderno: 1, contemporaneo: 2 },
    india: { inPisos: 6, inDeco: 3, inModerno: 3, contemporaneo: 2 },
    levante: { lvPisos: 5, lvPiedra: 5, lvBeirut: 2, contemporaneo: 2 },
    marruecos: { mgPisos: 6, mgDeco: 4, mgPatio: 2.5, moderno: 1, contemporaneo: 2 },
    golfo: { gfVilla: 6, gfTorre: 5, moderno: 1, contemporaneo: 2 },
    ghana: { ghTropical: 5, ghCasa: 6, moderno: 1, contemporaneo: 2 },
  });

  /* ---------- paleta base, clima [media, oscilación], nombre y ciudades de referencia ---------- */
  const est = (b, n, k, o) => O({}, E[b], { nombre: n, garaje: 0.3, porche: 0.2, pisosK: k }, o), P = (L) => ({ estuco: L, concreto: L, piedra: L }), F = { casaFac: ['estuco'], medio: ['estuco', 'concreto'], torre: 'concreto' };
  O(E, {
    mexico: est('norte', 'México', 0.8, { ...F, pint: P([V3.PAL.c_f0ece2, V3.PAL.c_d8c3a4, V3.PAL.c_c9907a]) }),
    plata: est('norte', 'Río de la Plata', 0.95, { ...F, pint: P([V3.PAL.c_eee4d0, V3.PAL.c_d6ccba, V3.PAL.c_f2efe8]) }),
    andes: est('norte', 'Andes', 0.85, { casaFac: ['ladrillo'], medio: ['ladrillo'], torre: 'ladrillo' }),
    japon: est('norte', 'Japón', 0.95, { ...F, pint: P([V3.PAL.c_f4f2ee, V3.PAL.c_d9d6d0, V3.PAL.c_cfc4b2]), tejas: [V3.PAL.c_4a5054, V3.PAL.c_565a5c] }),
    china: est('norte', 'China', 1.1, { ...F, pint: P([V3.PAL.c_eae0d0, V3.PAL.c_e9e6e0, V3.PAL.c_d9c8b4]), tejas: [V3.PAL.c_4a4e52, V3.PAL.c_5a5c5e] }),
    singapur: est('norte', 'Singapur y Penang', 1.1, { ...F, pint: P([V3.PAL.c_f6f4ee, V3.PAL.c_dfe6e6, V3.PAL.c_f0e2cc]), tropical: true }),
    india: est('norte', 'India', 0.85, { ...F, pint: P([V3.PAL.c_f0e6d2, V3.PAL.c_e2d2ba, V3.PAL.c_f2efe6]), tropical: true }),
    levante: est('norte', 'Líbano y Jordania', 0.85, { casaFac: ['piedra', 'estuco'], medio: ['piedra', 'estuco'], torre: 'piedra', pint: P([V3.PAL.c_f8f2e4, V3.PAL.c_e9dfca, V3.PAL.c_f0e8d6]), tejas: [V3.PAL.c_b8583e, V3.PAL.c_a84e38] }),
    marruecos: est('norte', 'Marruecos', 0.8, { ...F, pint: P([V3.PAL.c_f8f6f0, V3.PAL.c_eee6d6, V3.PAL.c_ead6c4]) }),
    golfo: est('norte', 'Golfo Pérsico', 1.1, { ...F, torre: 'vidrio', pint: P([V3.PAL.c_f0e8da, V3.PAL.c_e2d8c8, V3.PAL.c_f6f3ec]) }),
    ghana: est('norte', 'Ghana', 0.7, { ...F, pint: P([V3.PAL.c_f2e6cc, V3.PAL.c_f4f0e6, V3.PAL.c_e6cfae]), tejas: [V3.PAL.c_8a4a3c, V3.PAL.c_7f868a, V3.PAL.c_4a6a5a], tropical: true }),
  });
  const LUGAR = V3.LUGARES = [
    ['norte', 'Norteamérica', 'Chicago, Toronto'], ['mexico', 'México', 'CDMX, Puebla'], ['caribe', 'Caribe', 'Santo Domingo, San Juan'],
    ['andes', 'Andes', 'Bogotá, Quito'], ['plata', 'Río de la Plata', 'Buenos Aires, Montevideo'], ['europa', 'Europa occidental', 'París, Ámsterdam'],
    ['mediterraneo', 'Mediterráneo', 'Valencia, Nápoles'], ['marruecos', 'Marruecos', 'Casablanca, Rabat'], ['ghana', 'Ghana', 'Accra, Kumasi'],
    ['levante', 'Líbano y Jordania', 'Beirut, Amán'], ['golfo', 'Golfo', 'Dubái, Doha'], ['india', 'India', 'Bombay, Ahmedabad'],
    ['china', 'China', 'Shanghái, Suzhou'], ['japon', 'Japón', 'Tokio, Kioto'], ['singapur', 'Singapur y Penang', 'Singapur, George Town'],
  ];
  V3.CLIMA_LUGAR = { mexico: [17, 4], plata: [17, 8], andes: [14, 1], japon: [15, 11], china: [16, 12], singapur: [28, 1], india: [27, 3], levante: [18, 8], marruecos: [18, 5], golfo: [28, 9], ghana: [27, 2] };
  for (const [k, n] of LUGAR) V3.Region.ESTILOS[k] = n;

  /* ---------- edificios públicos ---------- */
  const R = V3.Regional, G = V3.PAL.c_5c6268, pub = (n, mov, fac, tint, frente, torre, plantas, colu, o) => O({ n, mov, fac, tint, techo: 'plano', teja: G, colu, frente, torre, plantas }, o);
  const P1 = ['barra', 'pabellones', 'l'], P2 = ['patio', 'u'], P3 = ['patio', 'l', 'barra'];
  O(R.REG, {
    mexico: [
      pub('Funcionalista de color', 'mxFuncional', 'estuco', [V3.PAL.c_c4694a, V3.PAL.c_d8b070, V3.PAL.c_e8dccb], 'parasol', 'mural', P1, V3.PAL.c_f0ece2, { pal: [V3.PAL.c_f0ece2, V3.PAL.c_b8503c] }),
      pub('De cantera, con patio', 'mxTezontle', 'piedra', [V3.PAL.c_b07a6a, V3.PAL.c_c49484], 'arcada', 'nada', P2, V3.PAL.c_e9e0cc),
      pub('De tabique y concreto', 'mxFuncional', 'ladrillo', [V3.PAL.c_ffffff, V3.PAL.c_f0d2c0], 'volado', 'calada', P3, V3.PAL.c_d8d2c6, { pal: [V3.PAL.c_c98a6a] })],
    plata: [
      pub('Academicista', 'neoclasico', 'piedra', [V3.PAL.c_eee4d0, V3.PAL.c_e2d6c0], 'portico', 'linterna', ['patio', 'barra'], V3.PAL.c_f4eee0, { techo: 'pizarra' }),
      pub('Racionalista', 'moderno', 'cinta', [V3.PAL.c_f2efe8, V3.PAL.c_d6d0c2], 'volado', 'reloj', ['barra', 'l'], V3.PAL.c_dedad0),
      pub('Hormigón de los años 60', 'brutalista', 'bruto', [V3.PAL.c_d2cec6, V3.PAL.c_c6c1b7], 'parasol', 'franja', ['pabellones', 'patio'], V3.PAL.c_c0bcb4, { pal: [V3.PAL.c_b8573c, V3.PAL.c_d8d4ca] })],
    andes: [
      pub('De ladrillo, con patio', 'anLadrillo', 'ladrillo', [V3.PAL.c_ffffff, V3.PAL.c_ffd8bc], 'volado', 'nada', P3, V3.PAL.c_e6dccb),
      pub('De ladrillo calado', 'anTerraza', 'ladrillo', [V3.PAL.c_ffe0c4, V3.PAL.c_f0c4a4], 'parasol', 'calada', ['pabellones', 'l'], V3.PAL.c_e0d2c0, { pal: [V3.PAL.c_b8644a] }),
      pub('Republicana', 'neoclasico', 'piedra', [V3.PAL.c_f0e8d8, V3.PAL.c_e6dccb], 'portico', 'nada', ['patio', 'barra'], V3.PAL.c_faf6ec, { techo: 'teja', teja: V3.PAL.c_a05a40 })],
    japon: [
      pub('Hormigón con reloj', 'jpBloque', 'cinta', [V3.PAL.c_f2f0ea, V3.PAL.c_e0dacc], 'volado', 'reloj', ['barra', 'l'], V3.PAL.c_e0ddd6),
      pub('Madera contemporánea', 'jpMachiya', 'celosia', [V3.PAL.c_f0e2cc, V3.PAL.c_e0cdb2], 'parasol', 'nada', ['pabellones', 'patio'], V3.PAL.c_b58a62, { techo: 'zinc', teja: V3.PAL.c_565a5c, pal: [V3.PAL.c_b58a62, V3.PAL.c_a87c56] }),
      pub('Azulejo y vidrio', 'jpCasa', 'panel', [V3.PAL.c_b8a48e, V3.PAL.c_d9d0c2], 'volado', 'franja', ['barra', 'u'], V3.PAL.c_e9e6de, { pal: [V3.PAL.c_7a5a46] })],
    china: [
      pub('Campus de ladrillo rojo', 'moderno', 'ladrillo', [V3.PAL.c_ffffff, V3.PAL.c_f0d8cc], 'volado', 'reloj', ['u', 'barra'], V3.PAL.c_e9e0d2),
      pub('Muro blanco y teja gris', 'cnJiangnan', 'estuco', [V3.PAL.c_f6f4ee], 'columnas', 'nada', ['patio', 'pabellones'], V3.PAL.c_5a4a40, { techo: 'teja', teja: V3.PAL.c_4a4e52 }),
      pub('Pública contemporánea', 'contemporaneo', 'panel', [V3.PAL.c_e9e0d2, V3.PAL.c_d8b49c], 'parasol', 'franja', P1, V3.PAL.c_f4f1ea, { pal: [V3.PAL.c_c87a50, V3.PAL.c_f4f1ea] })],
    singapur: [
      pub('Tropical con lamas', 'sgTropical', 'concreto', [V3.PAL.c_f4f1ea, V3.PAL.c_e9e6de], 'parasol', 'franja', ['pabellones', 'patio', 'barra'], V3.PAL.c_f4f1ea, { pal: [V3.PAL.c_3f8a9a, V3.PAL.c_e0a04a, V3.PAL.c_f4f1ea] }),
      pub('Cívica de los años 30', 'neoclasico', 'piedra', [V3.PAL.c_f6f2e8, V3.PAL.c_eae4d6], 'portico', 'linterna', ['u', 'barra'], V3.PAL.c_faf6ec, { techo: 'teja', teja: V3.PAL.c_a05a44 }),
      pub('Terrazas verdes', 'contemporaneo', 'panel', [V3.PAL.c_b59472, V3.PAL.c_d8ccb8], 'volado', 'nada', ['patio', 'l'], V3.PAL.c_e9e6de)],
    india: [
      pub('Ladrillo y hormigón', 'inModerno', 'ladrillo', [V3.PAL.c_ffffff, V3.PAL.c_f0d2c0], 'parasol', 'calada', ['patio', 'pabellones', 'l'], V3.PAL.c_d2cabe, { pal: [V3.PAL.c_d2cabe] }),
      pub('Art déco', 'inDeco', 'cinta', [V3.PAL.c_f4e2b4, V3.PAL.c_e8c8a4], 'volado', 'reloj', ['barra', 'u'], V3.PAL.c_f4ecd8),
      pub('Con viseras y terraza', 'inPisos', 'estuco', [V3.PAL.c_f0d8a4, V3.PAL.c_b8ccc4, V3.PAL.c_e4bca8], 'galeria', 'nada', ['barra', 'patio'], V3.PAL.c_f4f0e6)],
    levante: [
      pub('Piedra caliza', 'lvPiedra', 'piedra', [V3.PAL.c_fffaf0, V3.PAL.c_f6ead2], 'arcada', 'nada', P2, V3.PAL.c_f4ecda),
      pub('Piedra y teja', 'lvBeirut', 'piedra', [V3.PAL.c_f6ead2, V3.PAL.c_eedcc0], 'arcada', 'nada', ['u', 'patio'], V3.PAL.c_f8f2e4, { techo: 'teja', teja: V3.PAL.c_b8583e }),
      pub('Moderna de los años 60', 'moderno', 'concreto', [V3.PAL.c_f0e6d2, V3.PAL.c_d9d0bc], 'parasol', 'franja', ['barra', 'l'], V3.PAL.c_e9e2d4, { pal: [V3.PAL.c_4a7a6a, V3.PAL.c_e9e2d4] })],
    marruecos: [
      pub('Déco blanca', 'mgDeco', 'estuco', [V3.PAL.c_f8f6f0, V3.PAL.c_f4f0e6], 'arcada', 'reloj', ['patio', 'u', 'barra'], V3.PAL.c_f8f6f0),
      pub('Moderna con parasoles', 'mgPisos', 'concreto', [V3.PAL.c_e0b8a0, V3.PAL.c_f0e2cc], 'parasol', 'calada', ['barra', 'pabellones'], V3.PAL.c_f8f4ea, { pal: [V3.PAL.c_f8f4ea] }),
      pub('Terracota contemporánea', 'mgPisos', 'estuco', [V3.PAL.c_c98a6c, V3.PAL.c_d8a488], 'volado', 'nada', ['l', 'patio'], V3.PAL.c_e9dccb)],
    golfo: [
      pub('Piedra clara con patio', 'gfVilla', 'piedra', [V3.PAL.c_f0e2c8, V3.PAL.c_dcc8a8], 'toldos', 'nada', P2, V3.PAL.c_f4eee0, { pal: [V3.PAL.c_f4eee0, V3.PAL.c_d8c4a0] }),
      pub('Vidrio y lamas', 'gfTorre', 'vidrio', [V3.PAL.c_a9c4d6, V3.PAL.c_b8c8cc], 'parasol', 'nada', ['barra', 'l'], V3.PAL.c_f4f2ec, { pal: [V3.PAL.c_c8a878, V3.PAL.c_e0c8a0] }),
      pub('Modernista de los años 70', 'brutalista', 'concreto', [V3.PAL.c_f0e6d2, V3.PAL.c_e2d2b4], 'volado', 'franja', ['pabellones', 'barra'], V3.PAL.c_f0e8d8, { pal: [V3.PAL.c_b08a5a] })],
    ghana: [
      pub('Modernismo tropical', 'ghTropical', 'concreto', [V3.PAL.c_f4f0e6, V3.PAL.c_e9dfc6], 'parasol', 'calada', ['pabellones', 'patio', 'barra'], V3.PAL.c_f4f0e6, { pal: [V3.PAL.c_f4f0e6, V3.PAL.c_b06a3c] }),
      pub('Pabellones de techo metálico', 'ghCasa', 'estuco', [V3.PAL.c_f4dca8, V3.PAL.c_e6bc8c], 'galeria', 'nada', ['pabellones', 'u'], V3.PAL.c_f4f0e6, { techo: 'zinc', teja: V3.PAL.c_8a4a3c }),
      pub('Contemporánea de tierra y vidrio', 'contemporaneo', 'panel', [V3.PAL.c_c88a64, V3.PAL.c_b87a58], 'toldos', 'nada', ['l', 'patio'], V3.PAL.c_e9dcc8, { pal: [V3.PAL.c_e9dcc8] })],
  });
  O(R.NOMBRE, Object.fromEntries(LUGAR.map(([k, n]) => [k, n])));

  /* ---------- nombres de calles, barrios y gente ---------- */
  const ES = { pre: { calle: 'Calle ', avenida: 'Avenida ', bulevar: 'Bulevar ', paseo: 'Paseo ', carretera: 'Carretera ' }, suf: {}, num: ['Calle ', 'Avenida '], main: 'Calle Principal', aut: 'Autopista', carr: 'Carretera' };
  const suf = (n, s, aut, carr) => ({ n: l(n), pre: {}, suf: s, num: [], numP: 0, main: '', aut: aut || 'Expressway', carr: carr || 'Route' }), rd = { calle: ' Road', avenida: ' Avenue', bulevar: ' Boulevard', paseo: ' Walk', carretera: ' Road' };
  V3.CALLES_LUGAR = {}; V3.BARRIOS_LUGAR = {}; V3.GENTE_LUGAR = {};
  O(V3.CALLES_LUGAR, {
    mexico: { ...ES, numP: 0.1, n: l('Juárez|Hidalgo|Morelos|Madero|Insurgentes|Independencia|Reforma|Allende|Aldama|Guerrero|Zaragoza|5 de Mayo|16 de Septiembre|20 de Noviembre|Álvaro Obregón|Ámsterdam|Tamaulipas|Durango|Orizaba|Jalapa|Colima|Tabasco|Frida Kahlo|Rosario Castellanos|Octavio Paz|Sor Juana|Leona Vicario|Josefa Ortiz|División del Norte|Universidad|Revolución|Patriotismo|Eje Central|Río Lerma|Río Tíber|Jacarandas|Ahuehuetes|Fresnos|Popocatépetl|Iztaccíhuatl') },
    plata: { ...ES, numP: 0, n: l('Rivadavia|Belgrano|San Martín|Sarmiento|Corrientes|Córdoba|Santa Fe|Callao|Entre Ríos|Independencia|Mitre|Moreno|Alsina|Lavalle|Tucumán|Viamonte|Paraguay|Uruguay|Artigas|18 de Julio|Rivera|Colonia|Mercedes|Defensa|Bolívar|Perú|Chacabuco|Piedras|Tacuarí|Alfonsina Storni|Juana Azurduy|Borges|Cortázar|Gardel|Scalabrini Ortiz|Medrano|Gascón|Acevedo|Thames|Gurruchaga') },
    andes: { ...ES, numP: 0.45, n: l('Bolívar|Sucre|Nariño|Caldas|Santander|Jiménez|Séptima|Caracas|El Dorado|Boyacá|Pichincha|Amazonas|10 de Agosto|6 de Diciembre|Eloy Alfaro|Manuela Sáenz|Policarpa Salavarrieta|Guayasamín|García Moreno|Venezuela|Guayaquil|Cuenca|Chile|Los Andes|Los Nogales|Los Cedros|Las Acacias|El Bosque|La Esperanza|Universidad|Circunvalar|Las Orquídeas') },
    japon: suf('Sakura|Aoba|Asahi|Midori|Hinode|Fujimi|Yanagi|Matsuba|Kaede|Icho|Keyaki|Ekimae|Chuo|Honcho|Daigaku|Shiyakusho|Kawabata|Hashimoto|Teramachi|Kiyosumi|Nakano|Izumi|Hikari|Mizuho|Wakaba|Yamate|Kaigan|Minato|Higashi|Nishi|Minami|Kita|Showa|Meiji', { calle: '-dori', avenida: ' Odori', bulevar: ' Odori', paseo: ' Yuhodo', carretera: ' Kaido' }, 'Autopista metropolitana', 'Ruta nacional'),
    china: suf('Renmin|Zhongshan|Jiefang|Heping|Jianshe|Wenhua|Xinhua|Huaihai|Nanjing|Beijing|Fuxing|Hengshan|Huashan|Yan’an|Changning|Wuyi|Xueyuan|Hubin|Binjiang|Gongyuan|Yulan|Meihua|Guihua|Wutong|Lianhua|Pingjiang|Guanqian|Shaanxi|Sichuan|Yunnan|Tianshan|Taihu', { calle: ' Lu', avenida: ' Dadao', bulevar: ' Dadao', paseo: ' Jie', carretera: ' Gonglu' }, 'Autopista G', 'Carretera S'),
    singapur: suf('Orchard|Bukit Timah|Serangoon|Geylang|East Coast|Tanjong Katong|Upper Thomson|Balestier|Jalan Besar|Beach|Victoria|North Bridge|South Bridge|Holland|Clementi|Alexandra|Tampines|Bedok|Pasir Panjang|Tiong Bahru|Joo Chiat|Marine Parade|Rangoon|Race Course|Angsana|Tembusu|Rain Tree|Frangipani|Macalister|Burma|Penang|Kelawai', rd),
    india: suf('Mahatma Gandhi|Nehru|Ambedkar|Tagore|Sardar Patel|Sarojini Naidu|Savitribai Phule|Station|College|Hospital|Market|Hill|Lake|Linking|Marine|Link|Temple|Church|Mosque|Garden|University|Museum|Ashram|Relief|Ring|Gulmohar|Banyan|Neem|Peepal|Tilak|Azad|C. V. Raman|Sarabhai|Kalidas', { ...rd, calle: ' Road', avenida: ' Marg', bulevar: ' Marg' }, 'Expressway', 'State Highway'),
    levante: suf('Hamra|Bliss|Gouraud|Al Arz|Monot|Badaro|Clemenceau|Sursock|Verdun|Damascus|Al Rainbow|Gibran|Fairouz|Al Quds|Al Jami’a|Prince Hassan|Queen Noor|Al Madina|King Talal|Wasfi Al Tal|Zahran|Mecca|Al Zaytoun|Al Yasmin|Al Sanawbar|Mar Mikhael|Mar Elias|Al Istiqlal|Al Hurriya|Al Corniche', { calle: ' Street', avenida: ' Avenue', bulevar: ' Boulevard', paseo: ' Promenade', carretera: ' Road' }, 'Highway', 'Road'),
    marruecos: { n: l('Mohammed V|Hassan II|de la Liberté|de l’Indépendance|des Orangers|des Oliviers|du Port|de la Gare|de l’Université|Ibn Battouta|Ibn Rochd|Ibn Khaldoun|Al Massira|Al Qods|de Fès|de Tanger|de Marrakech|d’Agadir|d’Essaouira|de l’Atlas|du Souss|de la Corniche|des Palmiers|des Jasmins|Fatima El Fihriya|Allal Ben Abdellah|Moulay Youssef|Zerktouni|Anfa|Ghandi|du Marché|des Arts'), pre: { calle: 'Rue ', avenida: 'Avenue ', bulevar: 'Boulevard ', paseo: 'Promenade ', carretera: 'Route ' }, suf: {}, num: [], numP: 0, main: '', aut: 'Autoroute A', carr: 'Route nationale' },
    golfo: suf('Al Wasl|Al Khaleej|Al Corniche|Al Maktoum|Al Rigga|Al Safa|Al Manara|Al Thanya|Al Sadd|Al Waab|Al Rayyan|Al Marina|Al Mina|Al Noor|Al Nakheel|Al Ghaf|Al Sidr|Al Lulu|Al Bahar|Al Matar|Al Jami’a|Al Souq|Al Muntazah|Al Diwan|Al Bidda|Al Furjan|Al Jumhuriya|Al Istiqlal|Al Salam|Al Mustaqbal', { calle: ' Street', avenida: ' Avenue', bulevar: ' Boulevard', paseo: ' Walk', carretera: ' Road' }, 'Highway E', 'Road'),
    ghana: suf('Independence|Liberation|Nkrumah|Oxford|Ring|Castle|High|Cantonments|Asafoatse|Osu|Labadi|Danquah|Yaa Asantewaa|Efua Sutherland|Ama Ata Aidoo|Kofi Annan|Volta|Tema|Kaneshie|Nima|Station|Market|Harbour|University|Achimota|Kumasi|Cape Coast|Odum|Adum|Prempeh|Neem|Mango|Palm|Odum Tree', { ...rd, calle: ' Street' }, 'Motorway', 'Road'),
  });
  const ba = (a, centro, cos, alt, pre) => ({ a: l(a), centro, cos: l(cos), alt: l(alt), pre: pre || [''] });
  O(V3.BARRIOS_LUGAR, {
    mexico: ba('Roma Norte|Condesa|Del Valle|Narvarte|Escandón|Santa María la Ribera|San Rafael|Juárez|Cuauhtémoc|Doctores|Portales|Coyoacán|San Ángel|Mixcoac|Tacubaya|Anzures|Polanco|Lindavista|Clavería|Analco|El Carmen|La Paz|Xonaca|Santiago|Guadalupe Inn|Nápoles', 'Centro Histórico', 'El Puerto|Malecón|La Playa|Muelle Viejo', 'Las Lomas|El Mirador|Loma Alta|El Pedregal'),
    plata: ba('Palermo|Caballito|Almagro|Villa Crespo|Boedo|San Telmo|Belgrano|Colegiales|Flores|Balvanera|Monserrat|Chacarita|Parque Patricios|Barracas|Villa Urquiza|Núñez|Saavedra|Pocitos|Cordón|Parque Rodó|La Blanqueada|Palermo Viejo|Aguada|Prado|Malvín|Villa Devoto', 'Centro', 'Costanera|Puerto Viejo|La Rambla|Punta Brava', 'Parque Chas|El Cerro|La Loma|Barrio Parque'),
    andes: ba('Chapinero|Teusaquillo|La Macarena|Usaquén|Cedritos|La Soledad|Palermo|Santa Bárbara|Modelia|Kennedy|Suba|Galerías|La Mariscal|La Floresta|González Suárez|Bellavista|Iñaquito|San Marcos|San Blas|La Tola|El Batán|Quinta Camacho|El Recreo|La Carolina', 'La Candelaria', 'La Ribera|El Muelle|La Laguna|El Embarcadero', 'Rosales|El Mirador|Loma Grande|Alto de la Cruz'),
    japon: ba('Aoba-dai|Asahigaoka|Midorigaoka|Sakuragaoka|Honcho|Ekimae|Nakamachi|Teramachi|Kawaramachi|Wakabacho|Matsubara|Izumi|Hinode|Mizuho|Hikarigaoka|Fujimidai|Shimizu|Kitamachi|Minamimachi|Higashiyama|Nishijin|Kiyosumi|Yanagimachi|Daigakumae|Koen-dori', 'Chuo', 'Minatomachi|Kaigan-dori|Hamamachi|Shiosai', 'Yamate|Takadai|Okanoue|Miharashidai'),
    china: ba('Xujiahui|Jing’an|Hongkou|Changning|Yangpu|Putuo|Tianzifang|Xintiandi|Gusu|Pingjiang|Shantang|Hubin|Xincheng|Laochengqu|Wenhua Yuan|Heping Li|Xingfu Li|Guihua Yuan|Wutong Li|Lianhua Yuan|Dongcheng|Xicheng|Nancheng|Beicheng', 'Shi Zhongxin', 'Binjiang|Waitan|Hubin Xincheng|Matou', 'Shanshui Yuan|Gaodi|Cuihu|Dongshan'),
    singapur: ba('Tiong Bahru|Toa Payoh|Queenstown|Ang Mo Kio|Bishan|Clementi|Bedok|Tampines|Serangoon|Katong|Joo Chiat|Kampong Glam|Bukit Merah|Kallang|Novena|Punggol|Sengkang|Yishun|Pulau Tikus|Air Itam|Jelutong|Balestier|Holland Village|Dover', 'Downtown Core', 'Marina|Tanjong Rhu|East Coast|Gurney', 'Mount Faber|Bukit Timah|Hillview|Penang Hill'),
    india: ba('Bandra|Dadar|Matunga|Chembur|Andheri|Fort|Colaba|Byculla|Vile Parle|Mulund|Powai|Navrangpura|Paldi|Ellisbridge|Maninagar|Satellite|Vastrapur|Bodakdev|Shivaji Park|Gandhi Nagar|Nehru Nagar|Shanti Nagar|Ashok Nagar|Lakshmi Nagar', 'City Centre', 'Marine Lines|Worli|Versova|Riverfront', 'Malabar Hill|Pali Hill|Antop Hill|Hilltop'),
    levante: ba('Hamra|Achrafieh|Gemmayzeh|Mar Mikhael|Badaro|Verdun|Ras Beirut|Furn el Chebbak|Jabal Amman|Jabal Al Weibdeh|Shmeisani|Abdoun|Sweifieh|Rabieh|Tla Al Ali|Khalda|Zokak el Blat|Bachoura|Karm el Zeitoun|Sodeco|Al Rawda|Al Yasmin', 'Wasat al-Balad', 'Raouché|Al Mina|Manara|Zaitunay', 'Jabal Al Qalaa|Al Rabwa|Al Tallé|Jabal Al Hussein'),
    marruecos: ba('Maârif|Gauthier|Racine|Habous|Bourgogne|Palmier|Oasis|Belvédère|Hay Hassani|Derb Omar|Roches Noires|Agdal|Hassan|Océan|Hay Riad|Souissi|Les Orangers|Aviation|Yacoub El Mansour|Polo|CIL|Hay Salam|Al Fida|Mers Sultan', 'Centre-ville', 'Aïn Diab|La Corniche|Le Port|Anfa Plage', 'Anfa Supérieur|Californie|Les Hauteurs|Belle Vue'),
    golfo: ba('Al Karama|Al Barsha|Al Satwa|Al Quoz|Mirdif|Al Mankhool|Al Nahda|Al Qusais|Al Rashidiya|Al Sadd|Al Waab|Msheireb|Al Dafna|Al Hilal|Najma|Al Mansoura|Old Airport|Al Garhoud|Oud Metha|Al Jafiliya|Bin Omran|Al Wakrah', 'Downtown', 'Marina|Al Corniche|Al Mina|Jumeirah', 'The Heights|The Greens|Al Barari|Hilltop'),
    ghana: ba('Osu|Labone|Cantonments|Adabraka|Asylum Down|Kokomlemle|Airport Residential|East Legon|Dzorwulu|Achimota|Dansoman|Kaneshie|Madina|Teshie|Nungua|Adenta|Tesano|Bantama|Asokwa|Nhyiaeso|Ahodwo|Adum|Kwadaso|Ridge', 'Central', 'Labadi Beach|Jamestown|Chorkor|Harbour Area', 'Ridge Hills|Aburi|Peduase|McCarthy Hill'),
  });
  const ge = (f, m, a) => [l(f), l(m), l(a)];
  O(V3.GENTE_LUGAR, {
    mexico: ge('Ximena|Guadalupe|Fernanda|Regina|Alejandra|Leticia|Itzel|Mariana|Lorena|Daniela', 'Emiliano|Santiago|Jorge|Arturo|Rodrigo|Ricardo|Iván|Sergio|Gerardo|Memo', 'Hernández|García|Ramírez|Cruz|Flores|Mendoza|Aguilar|Salgado|Ibarra|Olvera|Rosales|Zepeda'),
    plata: ge('Florencia|Martina|Agustina|Valentina|Graciela|Micaela|Silvina|Julieta|Romina|Delfina', 'Facundo|Joaquín|Nicolás|Ezequiel|Matías|Gonzalo|Horacio|Lautaro|Ignacio|Bruno', 'Pereyra|Ferrari|Sosa|Acosta|Romano|Silva|Suárez|Benítez|Russo|Ledesma|Grinberg|Olivera'),
    andes: ge('Valentina|Mariana|Catalina|Luz|Gabriela|Paola|Marcela|Yolanda|Camila|Natalia', 'Camilo|Santiago|Sebastián|Andrés|Germán|Édgar|Wilson|Julián|Esteban|Freddy', 'Rodríguez|Rojas|Quispe|Castro|Moreno|Pabón|Guamán|Cárdenas|Suárez|Cevallos|Beltrán|Ospina'),
    japon: ge('Aiko|Naoko|Sakura|Yui|Haruka|Keiko|Misaki|Rin|Tomoko|Emi', 'Kenji|Haruto|Daiki|Takumi|Hiroshi|Ren|Shota|Makoto|Yuto|Kazuo', 'Sato|Suzuki|Takahashi|Tanaka|Watanabe|Ito|Yamamoto|Nakamura|Kobayashi|Kato|Yoshida|Mori'),
    china: ge('Mei|Xiuying|Yan|Jing|Lihua|Xinyi|Yutong|Fang|Na|Qian', 'Wei|Jun|Haoran|Lei|Zihan|Tao|Bo|Jianguo|Peng|Yichen', 'Wang|Li|Zhang|Liu|Chen|Yang|Zhao|Huang|Zhou|Wu|Xu|Sun'),
    /* ciudades de varias comunidades: nombre y apellido salen del mismo grupo */
    singapur: { grupos: [ge('Hui Min|Li Ting|Mei Ling|Xin Yi|Siew Lan', 'Wei Jie|Kok Wah|Jun Hao|Boon Keng|Zhi Wei', 'Tan|Lim|Lee|Ng|Goh|Ong|Teo'), ge('Nurul|Aisyah|Siti|Farah|Hidayah', 'Hafiz|Firdaus|Azlan|Rahmat|Syafiq', 'Ismail|Rahman|Yusof|Hassan|Osman|Salleh'), ge('Priya|Kavitha|Shanti|Anjali|Meena', 'Ravi|Suresh|Arjun|Kumar|Vijay', 'Nair|Pillai|Krishnan|Menon|Raju|Subramaniam')] },
    india: { grupos: [ge('Ananya|Priya|Sneha|Kavita|Asha', 'Rohan|Amit|Sanjay|Aditya|Nikhil', 'Patil|Joshi|Kulkarni|Deshpande|Shinde|Pawar'), ge('Hetal|Nisha|Kinjal|Bhavna|Jaya', 'Harsh|Mehul|Jignesh|Chirag|Kiran', 'Patel|Shah|Mehta|Desai|Trivedi|Parmar'), ge('Ayesha|Zoya|Sana|Nasreen|Farida', 'Imran|Salim|Faisal|Arif|Zaid', 'Khan|Shaikh|Ansari|Qureshi|Merchant|Sayyed')] },
    levante: ge('Layla|Rania|Maya|Nour|Hala|Yara|Dana|Samar|Joumana|Rima', 'Karim|Ziad|Omar|Fadi|Rami|Elias|Marwan|Tarek|Samir|Laith', 'Haddad|Khoury|Mansour|Nassar|Saab|Farah|Najjar|Karam|Tannous|Zureikat|Majali|Hijazi'),
    marruecos: ge('Khadija|Salma|Imane|Zineb|Hajar|Meryem|Naïma|Loubna|Ghita|Siham', 'Youssef|Mehdi|Hamza|Rachid|Driss|Anas|Said|Amine|Brahim|Khalid', 'Benali|El Amrani|Bennani|Alaoui|Tazi|Berrada|Idrissi|Chraibi|Ouazzani|Lahlou|Aït Ahmed|Mansouri'),
    golfo: { grupos: [ge('Maryam|Shamma|Hessa|Noura|Moza', 'Saeed|Hamad|Khalifa|Rashid|Majid', 'Al Mansoori|Al Suwaidi|Al Kuwari|Al Marri|Al Ketbi|Al Hajri'), ge('Priya|Anita|Reema|Deepa|Lakshmi', 'Rajesh|Anil|Thomas|Vinod|Joseph', 'Nair|Menon|Varghese|Kumar|Pillai|Mathew'), ge('Maricel|Grace|Joy|Rowena|Liza', 'Jerome|Ramon|Mark|Rodel|Paolo', 'Santos|Reyes|Cruz|Bautista|Garcia|Mendoza')] },
    ghana: ge('Ama|Akosua|Abena|Efua|Adwoa|Esi|Yaa|Naa|Akua|Dzifa', 'Kwame|Kofi|Kwesi|Yaw|Kojo|Kwabena|Nii|Selorm|Ebo|Kwaku', 'Mensah|Owusu|Boateng|Asante|Osei|Appiah|Addo|Quaye|Lartey|Agyeman|Amoah|Tetteh'),
  });
})();
