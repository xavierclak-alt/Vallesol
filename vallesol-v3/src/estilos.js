/* Vallesol v3 — movimientos de arquitectura (art déco, moderno, brutalista, colonial…).
   Cada región mezcla varios; cada barrio tiene uno dominante. edificios.js los aplica al generar. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, C = (h) => new T.Color(h), BLANCO = C(0xf4f1ea);
  const PIEDRA = [0xffffff, 0xf2ead8, 0xe6dccb], CREMA = [0xf4ecd8, 0xefe2c4, 0xf6f1e6, 0xe9dcc0];
  /* fac: fachadas · pint: pinturas · tejas · corona: remates posibles · rel: relieve · plano: sin tejados inclinados
     est: ajustes de casa (igual que V3.ESTILOS) · tipos: edificios propios por zona+densidad · altas: torres preferidas */
  const MOV = {
    tradicional: { n: 'Tradicional de la región', base: true },
    deco: { n: 'Art déco', fac: ['deco', 'deco', 'estuco'], pint: { deco: [0xf3e6c8, 0xe9d3a8, 0xe6d9cc, 0xd9c7b0, 0xf4f0e6], estuco: CREMA, ladrillo: [0xf1e2d8, 0xe9d2c6] }, acentos: [0x2f6f6a, 0xb08a3a, 0x7a2e2e, 0x2b3a4a], corona: ['cuerpos', 'plano', 'atico'], rel: 'deco', plano: true, alta: true, altas: [['escalonada', 7], ['octogonal', 2], ['gemelas', 1]], est: { garaje: 0.3, porche: 0 } },
    decoTropical: { n: 'Art déco tropical', fac: ['cinta', 'estuco', 'cinta'], pint: { cinta: [0xf8f2ea, 0xf9cfd6, 0xbfe6df, 0xf8e6a6, 0xc4def2, 0xf9d2b4], estuco: [0xf8f2ea, 0xf9cfd6, 0xbfe6df, 0xf8e6a6], concreto: [0xf8f2ea, 0xf9cfd6] }, acentos: [0x3aa6a0, 0xe0708a, 0xe89a4a, 0x4a86c0], corona: ['plano', 'plano', 'cuerpos'], rel: 'decoTropical', plano: true, alta: true, altas: [['escalonada', 4], ['losa', 2], ['cilindrica', 2]], est: { garaje: 0.2, porche: 0, cerca: 0.3 } },
    moderno: { n: 'Moderno internacional', fac: ['cinta', 'cinta', 'vidrio'], pint: { cinta: [0xffffff, 0xf4f1ea, 0xe9e6de], estuco: [0xffffff, 0xf4f1ea], concreto: [0xf4f1ea, 0xe0ddd6] }, acentos: [0xc8503a, 0x2f62b8, 0xe0b23a, 0x3a3f45], corona: ['plano', 'atico', 'plano'], rel: 'moderno', plano: true, alta: true, tipos: { 11: [['villaModerna', 5]] }, altas: [['losa', 6], ['heli', 2], ['vidrio', 2], ['gemelas', 2]], est: { garaje: 0.5, porche: 0, cerca: 0.3 } },
    brutalista: { n: 'Brutalista', fac: ['concreto', 'bruto', 'bruto'], pint: { concreto: [0xd2cec6, 0xc0bcb4, 0xdad4c8], bruto: [0xd8d4ca, 0xc6c1b7, 0xe0d9cb], estuco: [0xcfcac0, 0xdad4c8] }, acentos: [0x8a5a3a, 0x5a6268], corona: ['plano', 'cuerpos', 'cuerpos'], rel: 'brutalista', plano: true, alta: true, altas: [['losa', 5], ['trebol', 3], ['octogonal', 3], ['ushape', 2]], est: { garaje: 0.4, porche: 0 } },
    contemporaneo: { n: 'Contemporáneo', fac: ['panel', 'panel', 'vidrio'], pint: { panel: [0xffffff, 0xf0ece4, 0xc9ccce, 0x8c9094, 0xe6d8c4], estuco: [0xffffff, 0xe9e6de, 0xb9bcbe], ladrillo: [0xb9a698, 0xffffff], vidrio: [0xa9cdee, 0xb6d4cf, 0x8d98a6] }, acentos: [0x9a6a42, 0xb07f50, 0x3a3f45, 0xf4f1ea], corona: ['atico', 'cuerpos', 'plano'], rel: 'contemporaneo', plano: true, alta: true, tipos: { 11: [['villaModerna', 6]] }, altas: [['giro', 4], ['prisma', 3], ['cilindrica', 2], ['heli', 2], ['trebol', 2]], est: { garaje: 0.6, porche: 0, cerca: 0.3 } },
    fabril: { n: 'Ladrillo industrial', fac: ['taller'], pint: { taller: [0xffffff, 0xe3cbbd, 0xd2b3a2, 0xf1dccf], ladrillo: [0xffffff, 0xd9b9a6] }, acentos: [0x2b2f33], corona: ['plano', 'plano', 'atico'], rel: 'fabril', plano: true, est: { casaFac: ['ladrillo'], garaje: 0.4 } },
    victoriano: { n: 'Victoriano', fac: ['madera', 'madera', 'ladrillo'], pint: { madera: [0xa9c4b4, 0xd8a7a0, 0xb8b2d0, 0xe8d59a, 0x9ab6cc, 0xf1ead9, 0xc98f7a], estuco: [0xa9c4b4, 0xd8a7a0, 0xe8d59a, 0x9ab6cc], ladrillo: [0xffffff, 0xe3cbbd] }, tejas: [0x4a4540, 0x5a4a48, 0x3f4a52], acentos: [0x7a2e3a, 0x2f4f5a, 0x4a3a5a], corona: ['tejado'], rel: 'victoriano', est: { casaFac: ['madera'], gableK: 1.7, hipK: 1.5, forma: [0.3, 0.8, 0.9], pisos2: 0.9, porche: 0.95, garaje: 0.1 } },
    victorianoCaribe: { n: 'Victoriano caribeño', fac: ['madera'], pint: { madera: [0xf6b8c4, 0x8fd6cc, 0xf7dc7a, 0xf4a07e, 0xb4e09c, 0x92c0ee, 0xffffff], estuco: [0xf6b8c4, 0x8fd6cc, 0xf7dc7a] }, tejas: [0xa8453a, 0x7f8a8e, 0x3f7a6a], acentos: [0xffffff, 0x2f7a7a, 0xc8503a], corona: ['tejado'], rel: 'victoriano', est: { casaFac: ['madera'], gableK: 1.2, hipK: 1, forma: [0.45, 0.75, 0.95], pisos2: 0.5, porche: 1, garaje: 0 } },
    colonial: { n: 'Colonial', fac: ['arco', 'estuco'], pint: { arco: [0xf3d9a4, 0xe9b48a, 0xf4ecd8, 0xd98f74, 0xa9c8d6, 0xf0c46a], estuco: [0xf3d9a4, 0xf4ecd8, 0xe9b48a, 0xf0c46a], piedra: PIEDRA }, tejas: [0xb0583a, 0xa04e34, 0xbb6a48], acentos: [0x7a3a2a, 0x2f4f6b, 0x5a6a3a], corona: ['tejado', 'tejado', 'cuerpos'], rel: 'colonial', tipos: { 11: [['casaPatio', 5]], 12: [['claustro', 5]] }, est: { casaFac: ['estuco', 'arco'], gableK: 0.6, hipK: 0.6, garaje: 0, porche: 0.4, cerca: 0.1 } },
    mediterraneo: { n: 'Mediterráneo', fac: ['estuco', 'estuco', 'arco'], pint: { estuco: [0xffffff, 0xf8efdd, 0xf2d8b4, 0xecc0a0], arco: [0xffffff, 0xf8efdd, 0xf2d8b4], piedra: PIEDRA }, tejas: [0xc07048, 0xb0603c, 0xcc8458], acentos: [0x2f6fa8, 0x3f7a62, 0x6a4a34], corona: ['tejado', 'cuerpos', 'tejado'], rel: 'contraventanas', tipos: { 11: [['casaPatio', 4]], 12: [['claustro', 3]] }, est: { casaFac: ['estuco'], gableK: 0.6, hipK: 0.55, garaje: 0, porche: 0.5, cerca: 0.2 } },
    neoclasico: { n: 'Neoclásico', fac: ['piedra', 'piedra', 'arco'], pint: { piedra: [0xffffff, 0xf6eedf, 0xefe2c8], arco: [0xf6eedf, 0xefe2c8], estuco: CREMA }, tejas: [0x5c5f66, 0x6a7a74], acentos: [0xf8f4ea], corona: ['plano', 'mansarda', 'atico'], rel: 'neoclasico', est: { casaFac: ['piedra', 'estuco'], hipK: 0.8, forma: [0, 0.1, 1], pisos2: 1, porche: 0.8, garaje: 0 } },
    nouveau: { n: 'Modernismo floral', fac: ['arco', 'piedra'], pint: { arco: [0xf0e4cc, 0xd9e2cc, 0xf2d6c4, 0xe2dcec], piedra: [0xf6eedf, 0xe9e2d0], estuco: CREMA }, tejas: [0x4f7a6a, 0x5a6a72, 0x8a5a44], acentos: [0x3f8a78, 0xb9883a, 0x7a4a6a], corona: ['mansarda', 'tejado', 'plano'], rel: 'nouveau', est: { casaFac: ['estuco'], gableK: 1.3, garaje: 0, pisos2: 0.9 } },
    entramado: { n: 'Entramado de madera', fac: ['entramado'], pint: { entramado: [0xffffff, 0xf6e8cc, 0xf1d9b8, 0xe9d0c0], estuco: [0xffffff, 0xf6e8cc] }, tejas: [0x8e4a3a, 0x7a4636, 0x5a4a42], acentos: [0x4a3426], corona: ['tejado'], rel: 'entramado', bajo: true, est: { casaFac: ['entramado'], gableK: 2, hipK: 1.6, forma: [0.35, 0.95, 1], pisos2: 1, garaje: 0 } },
    gabletes: { n: 'Gabletes escalonados', fac: ['ladrillo', 'ladrillo', 'arco'], pint: { ladrillo: [0xffffff, 0xd8b2a0, 0xb89a90, 0xf0d2c0], arco: [0xd9b08c, 0xe9d2b0], estuco: CREMA }, tejas: [0x8e4a3a, 0x464a52], acentos: [0xf4efe2], corona: ['plano'], rel: 'gabletes', bajo: true, est: { casaFac: ['ladrillo'], gableK: 1.8, forma: [0.1, 0.95, 1], pisos2: 1, garaje: 0 } },
    tejasNegras: { n: 'Tradicional de madera', curvo: true, fac: ['celosia', 'celosia', 'estuco'], pint: { celosia: [0xffffff, 0xf0e2cc, 0xe0cdb2], estuco: [0xf8f5ec, 0xefe8d8] }, tejas: [0x3d4a52, 0x2f3b44, 0x454b4e], acentos: [0x5a3a28, 0x7a2e24], corona: ['tejado', 'cuerpos'], rel: 'aleros', bajo: true, tipos: { 11: [['casaTrad', 7]] }, est: { casaFac: ['celosia'], hipK: 0.9, forma: [0, 0.1, 1], pisos2: 0.5, garaje: 0, cerca: 0.9 } },
    tejaVidriada: { n: 'Muro blanco y teja vidriada', curvo: true, fac: ['estuco', 'celosia', 'estuco'], pint: { estuco: [0xf8f4ea, 0xf3e6d2, 0xe9d2bc], celosia: [0xf6e8d0, 0xe9cdb0] }, tejas: [0x2f6f5c, 0x3d7a6a, 0x8a6a34, 0x3a4650], acentos: [0xa8321f, 0x8a2e24], corona: ['tejado', 'tejado', 'cuerpos'], rel: 'aleros', bajo: true, tipos: { 11: [['casaTrad', 4], ['casaPatio', 4]], 12: [['claustro', 4]] }, est: { casaFac: ['estuco'], hipK: 1, forma: [0, 0.1, 1], pisos2: 0.6, garaje: 0, cerca: 1 } },
    coloniaColor: { n: 'Casas de colores', fac: ['estuco', 'arco', 'estuco'], pint: { estuco: [0xe05a4a, 0xf0b030, 0x3a9ab0, 0x7ab86a, 0xe88ab0, 0xf4ecd8], arco: [0xf0b030, 0xe9886a, 0x6ab0c0] }, tejas: [0xb0583a, 0xa04e34], acentos: [0xf8f4ea, 0x2f4f6b], corona: ['plano', 'tejado', 'plano'], rel: 'colonial', bajo: true, tipos: { 11: [['casaPatio', 4]], 12: [['claustro', 2]] }, est: { casaFac: ['estuco'], garaje: 0.1, porche: 0.2, pisos2: 0.6, cerca: 0.3 } },
    tiendaCasa: { n: 'Casas tienda', fac: ['arco', 'estuco'], pint: { arco: [0xf4c9b0, 0xa9d6cc, 0xf3e0a0, 0xc6d8ee, 0xe9b8b8, 0xf8f2e6], estuco: [0xf4c9b0, 0xa9d6cc, 0xf3e0a0, 0xf8f2e6] }, tejas: [0xa85a40, 0x8f4e3a], acentos: [0x2f7a6a, 0x8a3a30, 0x2f5a86], corona: ['tejado', 'plano'], rel: 'contraventanas', arcada: true, bajo: true, est: { casaFac: ['estuco'], garaje: 0, pisos2: 0.9 } },
    metabolista: { n: 'Metabolista de cápsulas', fac: ['concreto', 'cinta'], pint: { concreto: [0xe6e4dd, 0xd3d1ca], cinta: [0xf2f0ea, 0xdedbd2], estuco: [0xf2f0ea] }, acentos: [0xf6f4ee, 0xe9dcc4, 0xd86a3a], corona: ['cuerpos', 'plano'], rel: 'capsulas', plano: true, alta: true, altas: [['gemelas', 4], ['octogonal', 3], ['trebol', 3]], est: { garaje: 0.2, porche: 0 } },
    islamico: { n: 'Arquitectura del desierto', fac: ['arco', 'arco', 'estuco'], pint: { arco: [0xf0dcb4, 0xe6c898, 0xf6ead0, 0xdfb98c], estuco: [0xf0dcb4, 0xe6c898, 0xf6ead0], piedra: [0xf0dcb4, 0xf6ead0] }, tejas: [0x4f8a86, 0xb98a5a], acentos: [0x6a4028, 0x2f7f86], corona: ['plano', 'cuerpos', 'plano'], rel: 'islamico', plano: true, tipos: { 11: [['casaPatio', 6]], 12: [['claustro', 4]] }, est: { garaje: 0, porche: 0, cerca: 0.05, pisos2: 0.7 } },
  };
  /* peso de cada movimiento en cada región */
  const REG = {
    norte: { tradicional: 3, deco: 3, fabril: 3, victoriano: 3, moderno: 2, brutalista: 1, contemporaneo: 3 },
    caribe: { tradicional: 3, victorianoCaribe: 3, decoTropical: 3, colonial: 3, moderno: 1, contemporaneo: 2 },
    europa: { tradicional: 3, neoclasico: 3, nouveau: 2, entramado: 2, gabletes: 2, moderno: 1, brutalista: 1, contemporaneo: 2 },
    asia: { tradicional: 2, tejasNegras: 5, tejaVidriada: 4, tiendaCasa: 4, metabolista: 2, moderno: 1, contemporaneo: 2 },
    mediterraneo: { mediterraneo: 5, neoclasico: 2, nouveau: 2, colonial: 1, moderno: 1, contemporaneo: 2 },
    latino: { colonial: 6, coloniaColor: 4, neoclasico: 2, deco: 2, moderno: 1, brutalista: 1, contemporaneo: 1 },
    desierto: { islamico: 6, moderno: 1, deco: 1, brutalista: 1, contemporaneo: 3 },
  };
  const hash = (a, b, s) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const BARRIO = 230;
  V3.MOV = MOV; V3.MOV_REG = REG;
  /* movimiento de un lote: el de su barrio (55 %) o uno al azar de la región. Depende solo de la posición y la semilla: al cargar sale igual */
  V3.movimiento = function (lote) {
    if (V3.movForzado) return MOV[V3.movForzado];
    if (lote.zona === 3) return MOV.tradicional;
    const W = REG[V3.estiloKey] || REG.norte, sg = V3.semillaReg | 0, alto = lote.dens === 3, lujo = (lote.estilo | 0) === 3, eco = (lote.estilo | 0) === 1;
    const elige = (r) => { let tot = 0; const L = []; for (const k in W) { const m = MOV[k]; let w = W[k]; if (alto && m.bajo) w = 0; if (alto && m.alta) w *= 2; if (lujo && (k === 'neoclasico' || k === 'contemporaneo' || k === 'nouveau')) w *= 2; if (eco && (k === 'neoclasico' || k === 'nouveau')) w *= 0.3; if (lote.dens === 1 && (k === 'brutalista' || k === 'metabolista')) w *= 0.25; if (w > 0) { L.push([k, w]); tot += w; } } r *= tot; for (const [k, w] of L) { r -= w; if (r <= 0) return MOV[k]; } return MOV[L[L.length - 1][0]]; };
    const s = lote.semilla | 0, jx = (hash(s, 1, sg) - 0.5) * 70, jz = (hash(s, 2, sg) - 0.5) * 70; /* borde de barrio irregular */
    return hash(s, 3, sg) < 0.55 ? elige(hash(Math.floor((lote.cx + jx) / BARRIO), Math.floor((lote.cz + jz) / BARRIO), sg + 11)) : elige(hash(s, 4, sg));
  };

  /* ---------- relieves. K trae la arista (u a lo largo, d hacia fuera), sus pisos y las piezas:
     tira = banda horizontal · nervio = pieza vertical · cuadro = plano pegado · balc = balcón ---------- */
  V3.RELIEVE = {
    deco(K) {
      const { len, bays, un, y0, y1, H, ac, mold, top, frente } = K, paso = bays > 9 ? 2 : 1, m = len / 2;
      if (!top) { K.tira(0, len, y1 - 0.3, y1, 0.3, mold); return; }
      for (let i = 0; i <= bays; i += frente ? paso : bays) K.nervio(Math.max(0.2, Math.min(len - 0.2, un * i)), 0.36, y0, y1 + (frente && Math.abs(un * i - m) < un * 1.3 ? 2 : 0.95), 0.42, mold);
      for (const k of frente ? [0.35, 0.8, 1.25] : [0.35]) K.tira(0, len, y1 - k - 0.14, y1 - k, 0.2, ac);
      if (frente && len > 8) { K.caja(m - un, m + un, y1, y1 + 1.7, 0.3, mold); K.caja(m - un * 0.55, m + un * 0.55, y1 + 1.7, y1 + 2.8, 0.3, mold); K.caja(m - 0.2, m + 0.2, y1 + 0.2, y1 + 4.6, 0.55, ac); }
      if (H > 8) K.tira(0, len, y0 + K.fh - 0.1, y0 + K.fh + 0.16, 0.24, ac);
    },
    decoTropical(K) {
      const { len, un, y0, y1, fl, fh, ac, top, frente } = K, m = len * (K.v1 < 0.5 ? 0.5 : 0.28);
      const st = fl > 10 ? 2 : 1; for (let f = 1; f <= fl; f += st) K.tira(0, len, y0 + f * fh - 0.5, y0 + f * fh - 0.34, frente ? 0.65 : 0.3, BLANCO); /* cejas de sombra */
      if (!top) return; K.tira(0, len, y1 - 0.12, y1 + 0.12, 0.3, ac);
      if (frente && len > 7) { const w = Math.min(un * 0.55, 1.6); K.caja(m - w, m + w, K.libre(m - w, m + w, y0), y1 + 2.6, 0.55, BLANCO); K.caja(m - 0.22, m + 0.22, y0 + fh * 1.2, y1 + 4.2, 0.95, ac); for (const s of [-1, 1]) K.nervio(m + s * w * 0.62, 0.14, y0 + fh * 1.2, y1 + 2.2, 0.68, ac); }
    },
    moderno(K) {
      const { len, y0, y1, fl, fh, ac, top, frente, bays, un } = K, st = fl > 12 ? 3 : 1;
      for (let f = 1; f < fl; f += st) K.tira(0, len, y0 + f * fh - 0.14, y0 + f * fh + 0.12, frente ? 0.5 : 0.22, BLANCO);
      if (top) K.tira(-0.1, len + 0.1, y1 - 0.1, y1 + 0.32, 0.7, BLANCO);
      if (frente && K.v1 < 0.6 && fl > 2) { const b = K.v2 < 0.5 ? 0 : bays - 1; K.nervio(un * (b + 0.5), Math.min(un * 0.9, 2.8), y0, y1 + 0.3, 0.55, ac); } /* paño de color de la escalera */
      if (frente && K.v2 > 0.35) for (let i = 1; i < bays; i += 3) K.nervio(un * i, 0.16, y0, y1, 0.5, BLANCO);
    },
    brutalista(K) {
      const { len, y0, y1, fl, fh, tint, top, bays, un, frente } = K, c = tint.clone().multiplyScalar(0.8), c2 = tint.clone().multiplyScalar(0.92), st = fl > 9 ? 3 : fl > 5 ? 2 : 1;
      const p = frente ? (bays > 10 ? 2 : 1) : Math.max(2, Math.round(bays / 2)); for (let i = 0; i <= bays; i += p) K.nervio(Math.max(0.22, Math.min(len - 0.22, un * i)), 0.44, y0, y1 + (top ? 0.5 : 0), 0.85, c);
      for (let f = 1; f < fl; f += st) K.tira(0, len, y0 + f * fh - 0.3, y0 + f * fh + 0.2, 0.62, c2);
      if (top) K.tira(-0.2, len + 0.2, y1 - 0.9, y1 + 0.95, 1.0, c2);
    },
    contemporaneo(K) {
      const { len, y0, y1, fl, fh, ac, ac2, top, bays, un, frente } = K, osc = C(0x33383d);
      if (top && !K.r.sinPretil) K.tira(0, len, y1 + 0.7, y1 + 1.02, 0.3, K.v1 < 0.5 ? osc : BLANCO);
      if (!frente) { if (bays > 2) K.nervio(un * 1.5, un * 0.5, y0, y1, 0.12, ac); return; }
      let n = 0; for (let f = 1; f < fl; f += 2) for (let i = K.R() < 0.5 ? 0 : 1; i < bays - 0.5; i += 2 + (K.R() < 0.4 ? 1 : 0)) { /* marcos volados de una o dos plantas */
        if (n++ > 9 || K.R() < 0.28) continue; const w = K.R() < 0.35 && i + 2 <= bays ? 2 : 1, h = f + 2 <= fl && K.R() < 0.5 ? 2 : 1, a = un * i + 0.18, b = un * (i + w) - 0.18, ya = y0 + f * fh + 0.12, yb = y0 + (f + h) * fh - 0.12, c = K.R() < 0.5 ? BLANCO : K.R() < 0.6 ? ac : osc; if (K.libre(a, b, ya) > ya) continue;
        K.tira(a, b, ya, ya + 0.2, 0.95, c); K.tira(a, b, yb - 0.2, yb, 0.95, c); K.nervio(a + 0.1, 0.2, ya, yb, 0.95, c); K.nervio(b - 0.1, 0.2, ya, yb, 0.95, c); if (K.R() < 0.6) K.cuadro(a + 0.2, b - 0.2, ya + 0.2, ya + 1.1, 0.88, C(0x8fb4c4)); }
      for (let i = 0; i < bays; i += 2) if (K.R() < 0.7) K.nervio(un * (i + 1), 0.7, y0, y1, 0.09, K.R() < 0.7 ? ac : ac2);
    },
    fabril(K) {
      const { len, y0, y1, fl, fh, tint, top, bays, un, frente } = K, c = C(0xb9674d).multiply(tint).multiplyScalar(0.86), hi = C(0x26292d);
      for (let i = 0; i <= bays; i += frente || bays < 4 ? 1 : 2) K.nervio(Math.max(0.3, Math.min(len - 0.3, un * i)), 0.55, y0, y1 + (top ? 0.95 : 0), 0.3, c);
      for (let f = 1; f < fl; f += fl > 6 ? 2 : 1) K.tira(0, len, y0 + f * fh - 0.16, y0 + f * fh + 0.12, 0.16, c);
      if (!top) return; K.tira(0, len, y1 - 0.5, y1, 0.4, c); if (!K.r.sinPretil) K.tira(0, len, y1 + 0.8, y1 + 1.05, 0.4, C(0xcfc8ba));
      if (frente && bays >= 3 && fl >= 3 && !K.E.escalera) { K.E.escalera = 1; const i = Math.min(bays - 2, 1), a = un * i + 0.2, b = un * (i + 1) - 0.2; for (let f = 1; f < fl; f++) { const y = y0 + f * fh; if (K.libre(a, b, y) > y) continue; K.balc(a, b, y, 1.15, hi, hi); if (f < fl - 1) K.rampa(a + 0.3, b - 0.3, y + 0.1, y + fh, 0.75, hi); } } /* escalera de incendios */
    },
    victoriano(K) {
      const { len, y0, y1, fl, fh, ac, top, bays, un, frente } = K;
      K.nervio(0.16, 0.3, y0, y1, 0.14, BLANCO); K.nervio(len - 0.16, 0.3, y0, y1, 0.14, BLANCO); for (let f = 1; f < fl; f++) K.tira(0, len, y0 + f * fh - 0.12, y0 + f * fh + 0.12, 0.16, BLANCO);
      if (frente) K.contraventanas(ac);
      if (!top) return; K.tira(0, len, y1 - 0.3, y1, 0.45, BLANCO);
      const n = Math.min(26, Math.round(len / 0.65)); if (frente) for (let i = 0; i < n; i++) K.tri(len * i / n, len * (i + 1) / n, y1 - 0.3, y1 - 0.8, 0.42, BLANCO); /* encaje de madera del alero */
      if (frente && fl >= 2 && bays >= 3 && K.v1 < 0.75) { const i = K.v2 < 0.5 ? 0 : Math.floor(bays) - 1; K.mirador(un * i + 0.25, un * (i + 1) - 0.25, y0 + (K.H > 7 ? fh : 0.2), y1 - 0.4, 0.95, ac); }
    },
    colonial(K) {
      const { len, y0, y1, fl, fh, ac, top, bays, un, frente, H } = K, mad = C(0x5a3a26);
      if (y0 < K.E.y0 + 0.5) K.zocalo(1.05, 0.1, ac);
      K.nervio(0.22, 0.44, y0, y1, 0.12, BLANCO); K.nervio(len - 0.22, 0.44, y0, y1, 0.12, BLANCO); if (top) { K.tira(0, len, y1 - 0.34, y1, 0.36, BLANCO); K.tira(0, len, y1 - 0.62, y1 - 0.34, 0.18, BLANCO); } else K.tira(0, len, y1 - 0.2, y1, 0.16, BLANCO);
      if (!frente) return; const a0 = y0 < K.E.y0 + 0.5 ? 1 : 0; for (let f = a0; f < Math.min(fl, a0 + 3); f++) for (let i = (f + (K.v1 < 0.5 ? 1 : 0)) % 2; i < bays; i += 2) { const a = un * i + 0.3, b = un * (i + 1) - 0.3, y = y0 + f * fh + 0.1; if (b > len || K.libre(a, b, y) > y) continue; K.balc(a, b, y, 0.95, mad, mad); if (f === a0 && fh > 2.6) K.tejadillo(a - 0.1, b + 0.1, y + fh - 0.35, 1.05, 0.4, K.teja); }
    },
    contraventanas(K) {
      const { len, y0, y1, fl, fh, ac, top, bays, un, frente } = K, hi = C(0x2b2f33);
      if (top) K.tira(0, len, y1 - 0.26, y1, 0.34, BLANCO); if (fl > 2) K.tira(0, len, y0 + fh - 0.1, y0 + fh + 0.1, 0.12, BLANCO);
      K.contraventanas(ac); if (!frente) return;
      for (let f = 1; f < Math.min(fl, 6); f++) for (let i = (K.v1 < 0.5 ? f % 2 : 1); i < bays; i += 2) { const a = un * i + 0.45, b = un * (i + 1) - 0.45, y = y0 + f * fh + 0.08; if (K.libre(a, b, y) <= y) K.balc(a, b, y, 0.7, BLANCO, hi); }
    },
    neoclasico(K) {
      const { len, y0, y1, H, fl, fh, top, bays, un, frente } = K, c = K.mold, ya = y0 + (H > fh * 1.8 && y0 < K.E.y0 + 0.5 ? fh : 0), m = len / 2;
      if (ya > y0) K.tira(0, len, ya - 0.18, ya + 0.16, 0.3, c);
      const p = frente ? (bays > 10 ? 2 : 1) : bays; for (let i = 0; i <= bays; i += p) { const u = Math.max(0.3, Math.min(len - 0.3, un * i)); K.nervio(u, 0.46, ya, y1 - 0.7, 0.24, c); if (frente && top) K.caja(u - 0.36, u + 0.36, y1 - 1.0, y1 - 0.7, 0.34, c); }
      if (!top) return; K.tira(-0.1, len + 0.1, y1 - 0.7, y1 - 0.35, 0.36, c); K.tira(-0.2, len + 0.2, y1 - 0.35, y1, 0.75, c); if (!K.r.sinPretil) K.tira(0, len, y1 + 0.85, y1 + 1.05, 0.2, c);
      if (frente && len > 9) { const w = Math.min(len * 0.24, un * 2); K.fronton(m - w, m + w, y1, w * 0.42, 0.7, c); }
    },
    nouveau(K) {
      const { len, y0, y1, H, fl, fh, ac, ac2, top, bays, un, frente } = K, hi = C(0x2f4a44);
      K.nervio(0.25, 0.5, y0, y1, 0.16, K.mold); K.nervio(len - 0.25, 0.5, y0, y1, 0.16, K.mold); if (!top) { K.tira(0, len, y1 - 0.2, y1, 0.2, K.mold); return; }
      K.tira(0, len, y1 - 0.95, y1 - 0.42, 0.08, ac); K.tira(0, len, y1 - 0.42, y1, 0.5, K.mold); if (!frente) return;
      const n = bays >= 6 ? 2 : 1; for (let q = 0; q < n; q++) { const i = Math.max(0, Math.min(Math.floor(bays) - 1, Math.round(bays * (q + 0.5) / n - 0.5))), a = un * i + 0.15, b = un * (i + 1) - 0.15; if (fl > 1) K.mirador(a, b, K.libre(a, b, y0 + 0.2) + 0.1, y1 - 0.95, 1.05, ac); K.arcoTop((a + b) / 2, un * 0.95, y1, 0.45, K.mold, ac2); }
      for (let f = 1; f < Math.min(fl, 5); f++) for (let i = 0; i < bays; i += 3) { const a = un * i + 0.4, b = un * (i + 1) - 0.4, y = y0 + f * fh + 0.06; if (K.libre(a, b, y) <= y) K.balc(a, b, y, 0.6, K.mold, hi); }
    },
    entramado(K) {
      const { len, y0, y1, fl, fh, ac, bays, un, frente } = K; for (let f = 1; f <= fl; f++) K.tira(0, len, y0 + f * fh - 0.24, y0 + f * fh, frente ? 0.3 : 0.14, ac);
      for (let i = 0; i <= bays; i += frente ? 1 : bays) K.nervio(Math.max(0.13, Math.min(len - 0.13, un * i)), 0.24, y0, y1, 0.16, ac);
      if (frente) for (let i = 0; i < bays; i += 2) { const y = y0 + fh * 0.18; if (fl > 1 || K.v1 < 0.5) K.jardinera(un * i + un * 0.28, un * i + un * 0.72, y0 + (fl - 1) * fh + fh * 0.2, K.R() < 0.5 ? C(0xb8453a) : C(0xd88a9a)); }
    },
    gabletes(K) {
      const { len, y0, y1, fl, fh, top, bays, un, frente, mold } = K;
      for (let f = 1; f < fl; f++) K.tira(0, len, y0 + f * fh - 0.1, y0 + f * fh + 0.1, 0.1, mold); if (!top || !frente) { if (top) K.tira(0, len, y1 - 0.2, y1 + 0.1, 0.25, mold); return; }
      const n = Math.max(1, Math.min(5, Math.round(len / 7))), w = len / n, cl = K.fac === 'ladrillo' ? C(0xb9674d).multiply(K.tint) : K.tint; /* un hastial por casa */
      for (let q = 0; q < n; q++) { const m = w * (q + 0.5), h = Math.min(4.4, w * 0.62), st = 5, curvo = ((q + (K.v1 * 10 | 0)) % 3) === 2; for (let s = 0; s < st; s++) { const k = curvo ? Math.sqrt(1 - Math.pow((s + 0.15) / st, 2)) : 1 - s / st, hw = w * 0.48 * k; K.caja(m - hw, m + hw, y1 + h * s / st, y1 + h * (s + 1) / st, 0.12, cl, true); K.tira(m - hw - 0.08, m + hw + 0.08, y1 + h * (s + 1) / st - 0.02, y1 + h * (s + 1) / st + 0.14, 0.24, mold); } K.cuadro(m - 0.45, m + 0.45, y1 + h * 0.2, y1 + h * 0.52, 0.18, C(0x2d3a48)); }
    },
    aleros(K) {
      const { len, y0, y1, fl, fh, ac, top, bays, un, frente } = K; for (let f = 1; f < fl; f += fl > 6 ? 2 : 1) K.tejadillo(-0.7, len + 0.7, y0 + f * fh + 0.18, frente ? 1.25 : 0.8, 0.55, K.teja);
      for (let i = 0; i <= bays; i += frente ? 1 : Math.max(1, bays)) K.nervio(Math.max(0.12, Math.min(len - 0.12, un * i)), 0.22, y0, y1, 0.14, ac); if (top) K.tira(0, len, y1 - 0.3, y1, 0.3, ac);
      if (frente && y0 < K.E.y0 + 0.5) for (const t of [0.16, 0.84]) K.farol(len * t, y0 + 2.1, 0.75, C(0xd8482e));
    },
    capsulas(K) {
      const { len, y0, y1, fl, fh, ac, ac2, top, bays, un, frente } = K; if (top) K.tira(0, len, y1 - 0.2, y1 + 0.2, 0.3, BLANCO);
      let n = 0; const lim = frente ? 26 : 8; for (let f = 1; f < fl; f++) for (let i = 0; i < bays; i++) { if ((f + i) % 2 || K.R() < 0.14 || n >= lim) continue; const a = un * i + 0.3, b = un * (i + 1) - 0.3, ya = y0 + f * fh + 0.2, yb = ya + fh * 0.86; if (K.libre(a, b, ya) > ya) continue; n++; const d = 1.0 + K.R() * 0.5; K.caja(a, b, ya, yb, d, K.R() < 0.88 ? BLANCO : ac2, true); K.disco((a + b) / 2, (ya + yb) / 2, Math.min(fh * 0.28, (b - a) * 0.36), d + 0.03, C(0x2b3a48)); }
      K.nervio(0.3, 0.6, y0, y1 + (top ? 2 : 0), 0.6, C(0x8a8780));
    },
    islamico(K) {
      const { len, y0, y1, fl, fh, ac, ac2, top, bays, un, frente } = K, mad = C(0x6a4028); if (K.H > fh * 1.7) K.tira(0, len, y0 + fh - 0.1, y0 + fh + 0.14, 0.14, K.mold);
      if (top) { K.tira(0, len, y1 - 0.9, y1 - 0.5, 0.07, C(0x2f7f86)); K.tira(0, len, y1 - 0.3, y1, 0.22, K.mold); const n = K.r.sinPretil ? 0 : Math.min(frente ? 22 : 9, Math.round(len / 1.3)); for (let i = 0; i < n; i++) K.almena(len * (i + 0.5) / n, Math.min(0.42, len / n * 0.36), y1 + 0.9, 0.62, K.mold); }
      if (frente) { let q = 0; for (let f = 1; f < Math.min(fl, 6); f++) for (let i = (f + (K.v1 < 0.5 ? 1 : 0)) % 2; i < bays && q < 9; i += 2) { const a = un * i + 0.5, b = un * (i + 1) - 0.5, ya = y0 + f * fh + 0.25, yb = ya + fh * 0.76; if (K.libre(a, b, ya) > ya) continue; q++; K.caja(a, b, ya, yb, 0.75, mad, true); for (let k = 1; k < 4; k++) K.cuadro(a + (b - a) * k / 4 - 0.05, a + (b - a) * k / 4 + 0.05, ya + 0.15, yb - 0.15, 0.78, C(0xb98a5a)); K.cuadro(a, b, (ya + yb) / 2 - 0.05, (ya + yb) / 2 + 0.05, 0.79, C(0xb98a5a)); } } /* celosías de madera voladas */
    },
  };
  /* arma K para una arista. saliente/P/libre vienen de E.cerrar */
  V3.relieveMov = function (MV, E, r, q) {
    const { P, libre, mbp, a, b, len, bays, y0, y1, tint, fac, nx, nz, un } = q, lote = E.lote, H = y1 - y0, S = E.movS || (E.movS = (() => { const R = V3.rng((lote.semilla | 0) + 4441), A = MV.acentos || [0x4a525a]; return { R, v1: R(), v2: R(), ac: C(A[(R() * A.length) | 0]), ac2: C(A[(R() * A.length) | 0]), teja: C(V3.TEJAS[(R() * V3.TEJAS.length) | 0]), tris: 0 }; })());
    const TOPE = 1300, fl = Math.max(1, Math.round(H / r.floorH)), fh = H / fl, frente = nx * lote.nM[0] + nz * lote.nM[1] < -0.45;
    const top = !E.rel.some((o) => o !== r && Math.abs(o.y0 - y1) < 0.05 && Math.hypot(o.a[0] - a[0], o.a[1] - a[1]) < 0.2 && Math.hypot(o.b[0] - b[0], o.b[1] - b[1]) < 0.2);
    const cabe = (d) => { if (frente) return true; const p = P(len / 2, d + 0.2, 0); return V3.insidePoly(lote.poly, p[0], p[2]); }, vuelo = cabe(1.3) ? 9 : 0.3, Q = (p0, p1, p2, p3, c) => { mbp.quad(p0, p1, p2, p3, c, 1, 1); S.tris += 2; };
    const K = { E, r, len, bays, un, y0, y1, H, fl, fh, tint, fac, frente, top, R: S.R, v1: S.v1, v2: S.v2, ac: S.ac, ac2: S.ac2, teja: S.teja, mold: tint.clone().lerp(new T.Color(1, 1, 1), 0.4), libre,
      tira(u0, u1, ya, yb, d, c) { if (S.tris > TOPE) return; d = Math.min(d, vuelo); const y = libre(u0, u1, ya); if (y > ya) { ya = y; yb = Math.max(yb, y + 0.12); if (yb > y1 + 0.4) return; } Q(P(u0, d, ya), P(u1, d, ya), P(u1, d, yb), P(u0, d, yb), c); Q(P(u0, d, yb), P(u1, d, yb), P(u1, 0, yb), P(u0, 0, yb), c); if (d > 0.15) { Q(P(u0, 0, ya), P(u1, 0, ya), P(u1, d, ya), P(u0, d, ya), c); Q(P(u0, 0, ya), P(u0, d, ya), P(u0, d, yb), P(u0, 0, yb), c); Q(P(u1, d, ya), P(u1, 0, ya), P(u1, 0, yb), P(u1, d, yb), c); } },
      nervio(u, w, ya, yb, d, c) { if (S.tris > TOPE) return; d = Math.min(d, vuelo); const u0 = Math.max(0, u - w / 2), u1 = Math.min(len, u + w / 2); ya = libre(u0, u1, ya); if (yb - ya < 0.6) return; Q(P(u0, d, ya), P(u1, d, ya), P(u1, d, yb), P(u0, d, yb), c); Q(P(u0, 0, ya), P(u0, d, ya), P(u0, d, yb), P(u0, 0, yb), c); Q(P(u1, d, ya), P(u1, 0, ya), P(u1, 0, yb), P(u1, d, yb), c); Q(P(u0, d, yb), P(u1, d, yb), P(u1, 0, yb), P(u0, 0, yb), c); if (yb > y1 + 0.05) Q(P(u1, 0, y1), P(u0, 0, y1), P(u0, 0, yb), P(u1, 0, yb), c); },
      caja(u0, u1, ya, yb, d, c, vol) { if (S.tris > TOPE || (vol && d > vuelo)) return; d = Math.min(d, vuelo); if (yb - ya < 0.05) return; Q(P(u0, d, ya), P(u1, d, ya), P(u1, d, yb), P(u0, d, yb), c); Q(P(u0, 0, ya), P(u0, d, ya), P(u0, d, yb), P(u0, 0, yb), c); Q(P(u1, d, ya), P(u1, 0, ya), P(u1, 0, yb), P(u1, d, yb), c); Q(P(u0, d, yb), P(u1, d, yb), P(u1, 0, yb), P(u0, 0, yb), c); if (ya > y0 + 0.5 && ya < y1 - 0.1) Q(P(u0, 0, ya), P(u1, 0, ya), P(u1, d, ya), P(u0, d, ya), c); if (yb > y1 + 0.05) Q(P(u1, 0, Math.max(ya, y1)), P(u0, 0, Math.max(ya, y1)), P(u0, 0, yb), P(u1, 0, yb), c); },
      cuadro(u0, u1, ya, yb, d, c) { if (S.tris <= TOPE && d <= vuelo) Q(P(u0, d, ya), P(u1, d, ya), P(u1, d, yb), P(u0, d, yb), c); },
      balc(u0, u1, y, d, cs, cr) { if (S.tris > TOPE || d > vuelo) return; K.caja(u0, u1, y - 0.12, y + 0.05, d, cs); const h = y + 0.98; Q(P(u0, d, y), P(u1, d, y), P(u1, d, h), P(u0, d, h), cr); Q(P(u0, 0, y), P(u0, d, y), P(u0, d, h), P(u0, 0, h), cr); Q(P(u1, d, y), P(u1, 0, y), P(u1, 0, h), P(u1, d, h), cr); },
      rampa(u0, u1, ya, yb, d, c) { Q(P(u0, d, ya), P(u0 + 0.35, d, ya), P(u1, d, yb), P(u1 - 0.35, d, yb), c); },
      tejadillo(u0, u1, y, d, h, c) { if (S.tris > TOPE) return; d = Math.min(d, vuelo); if (d < 0.25) return; y = Math.max(y, libre(u0, u1, y - h) + h); const e = Math.min(d, 0.9); Q(P(u0, d, y - h), P(u1, d, y - h), P(u1 - e, 0, y), P(u0 + e, 0, y), c); const o = c.clone().multiplyScalar(0.7); Q(P(u0, d, y - h - 0.12), P(u1, d, y - h - 0.12), P(u1, d, y - h), P(u0, d, y - h), o); Q(P(u0, 0, y - h - 0.1), P(u1, 0, y - h - 0.1), P(u1, d, y - h - 0.1), P(u0, d, y - h - 0.1), o); },
      tri(u0, u1, y, yp, d, c) { if (S.tris > TOPE || d > vuelo) return; mbp.tri(P(u0, d, y), P((u0 + u1) / 2, d, yp), P(u1, d, y), c); S.tris++; },
      fronton(u0, u1, y, h, d, c) { const m = (u0 + u1) / 2, o = c.clone().multiplyScalar(0.82); d = Math.min(d, vuelo); mbp.tri(P(u0, d, y), P(u1, d, y), P(m, d, y + h), c); mbp.tri(P(u0 + 0.6, d + 0.02, y + 0.18), P(u1 - 0.6, d + 0.02, y + 0.18), P(m, d + 0.02, y + h - 0.35), o); mbp.tri(P(u1, -0.6, y), P(u0, -0.6, y), P(m, -0.6, y + h), c); Q(P(u0, d, y), P(m, d, y + h), P(m, -0.6, y + h), P(u0, -0.6, y), c); Q(P(m, d, y + h), P(u1, d, y), P(u1, -0.6, y), P(m, -0.6, y + h), c); S.tris += 3; },
      arcoTop(u, rad, y, d, c, c2) { const n = 8; for (let i = 0; i < n; i++) { const t0 = Math.PI * i / n, t1 = Math.PI * (i + 1) / n, g = (t, k) => [u + Math.cos(t) * rad * k, y + 0.9 * 0 + Math.sin(t) * rad * k]; const p = g(t0, 1), q2 = g(t1, 1), p2 = g(t0, 0.55), q3 = g(t1, 0.55); mbp.tri(P(u, d, y), P(p[0], d, p[1]), P(q2[0], d, q2[1]), c); mbp.tri(P(u, d + 0.04, y), P(p2[0], d + 0.04, p2[1]), P(q3[0], d + 0.04, q3[1]), c2); Q(P(p[0], d, p[1]), P(p[0], -0.2, p[1]), P(q2[0], -0.2, q2[1]), P(q2[0], d, q2[1]), c); S.tris += 2; } },
      almena(u, w, y, h, c) { if (S.tris > TOPE) return; Q(P(u - w, 0.06, y), P(u + w, 0.06, y), P(u + w, 0.06, y + h * 0.55), P(u - w, 0.06, y + h * 0.55), c); mbp.tri(P(u - w, 0.06, y + h * 0.55), P(u + w, 0.06, y + h * 0.55), P(u, 0.06, y + h), c); S.tris++; },
      disco(u, y, rad, d, c) { if (S.tris > TOPE || d > vuelo) return; for (let i = 0; i < 6; i++) { const t0 = i * Math.PI / 3, t1 = t0 + Math.PI / 3; mbp.tri(P(u, d, y), P(u + Math.cos(t0) * rad, d, y + Math.sin(t0) * rad), P(u + Math.cos(t1) * rad, d, y + Math.sin(t1) * rad), c); } S.tris += 6; },
      farol(u, y, d, c) { K.caja(u - 0.2, u + 0.2, y, y + 0.55, Math.min(d, 0.5), c); },
      jardinera(u0, u1, y, c) { if (S.tris > TOPE || libre(u0, u1, y - 0.3) > y - 0.3) return; K.caja(u0, u1, y - 0.3, y, 0.4, C(0x5a3f2c)); K.caja(u0 + 0.05, u1 - 0.05, y, y + 0.22, 0.42, c); },
      /* mirador ochavado: tres caras con ventanas y techito */
      mirador(u0, u1, ya, yb, d, c) { if (S.tris > TOPE || d > vuelo || yb - ya < 2.2) return; ya = libre(u0, u1, ya); if (yb - ya < 2.2) return; const e = Math.min(0.7, (u1 - u0) * 0.28), n = Math.max(1, Math.round((yb - ya) / fh)), m = E.mb(fac), k = [[u0, 0], [u0 + e, d], [u1 - e, d], [u1, 0]]; for (let i = 0; i < 3; i++) { const p = k[i], w = k[i + 1]; m.quad(P(p[0], p[1], ya), P(w[0], w[1], ya), P(w[0], w[1], yb), P(p[0], p[1], yb), tint, 0.25, n / 4); const um = (u0 + u1) / 2; mbp.tri(P(p[0], p[1] + 0.1, yb), P(w[0], w[1] + 0.1, yb), P(um, 0.1, yb + 1.1), c); mbp.tri(P(w[0], w[1], ya), P(p[0], p[1], ya), P(um, 0, ya - 0.6), K.mold); } S.tris += 12; },
      /* franja de color al pie, cortada en puertas y escaparates */
      zocalo(h, d, c) { let u = 0; const N = Math.max(2, Math.round(len / 0.9)); for (let i = 0; i < N; i++) { const a0 = len * i / N, b0 = len * (i + 1) / N; if (libre(a0, b0, y0) > y0 || i === N - 1) { const fin = libre(a0, b0, y0) > y0 ? a0 : b0; if (fin - u > 0.3) K.caja(u, fin, y0, y0 + h, d, c); u = b0; } } },
      contraventanas(c) { const w = V3.FACWIN[fac]; if (!w || S.tris > TOPE) return; let n = 0; for (let f = 0; f < fl; f++) for (let i = 0; i < bays && n < 34; i++) { const ua = un * (i + w[0]), ub = un * (i + w[0] + w[2]), ya = y0 + (f + 1 - w[1] - w[3]) * fh, yb = y0 + (f + 1 - w[1]) * fh, an = Math.min(0.5, un * w[0] * 0.8); if (libre(ua - an, ub + an, ya) > ya) continue; K.cuadro(ua - an, ua - 0.04, ya, yb, 0.07, c); K.cuadro(ub + 0.04, ub + an, ya, yb, 0.07, c); n++; } },
    };
    V3.RELIEVE[MV.rel](K);
  };
})();
