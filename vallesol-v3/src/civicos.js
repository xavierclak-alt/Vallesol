/* Vallesol v3 — edificios culturales y cívicos: biblioteca, museo, teatro, galería, centro cultural, auditorio, cine, monumento,
   embajada (cultura, cobertura 'cul') y oficina municipal, juzgado, centro político, congreso y palacio de gobierno (gobierno, cobertura 'gob').
   Son servicios normales (se colocan junto a la calle, cubren por calle, tienen capacidad y mantenimiento); el dibujo está en Civicos.modelar. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, S = V3.Servicios, C = (h) => new T.Color(h);
  const C0 = (id, cat, n, ic, w, d, costo, mant, cob, r, cap, tipo, extra) => ({ id, cat, n, ic, w, d, costo, mant, cob, r, m: 'cultural', c: Object.assign({ tipo }, extra || {}), ...(extra && extra.unico ? { unico: true } : {}) , _cap: cap });
  const LISTA = [
    C0('bibliotecaP', 'cu', 'Biblioteca pública', '📚', 30, 22, 11000, 120, 'cul', 160, 1500, 'biblioteca'),
    C0('museo', 'cu', 'Museo', '🖼️', 56, 38, 42000, 380, 'cul', 280, 3000, 'museo'),
    C0('galeria', 'cu', 'Galería de arte', '🎨', 30, 24, 16000, 150, 'cul', 170, 1200, 'galeria'),
    C0('teatro', 'cu', 'Teatro', '🎭', 44, 34, 34000, 300, 'cul', 250, 2500, 'teatro'),
    C0('cine', 'cu', 'Cine', '🎬', 28, 22, 14000, 140, 'cul', 160, 1500, 'cine'),
    C0('centroCultural', 'cu', 'Centro cultural', '🏛️', 52, 36, 38000, 340, 'cul', 240, 3500, 'centroCultural'),
    C0('auditorio', 'cu', 'Auditorio de conciertos', '🎻', 60, 46, 58000, 480, 'cul', 320, 4000, 'auditorio'),
    C0('embajada', 'cu', 'Embajada', '🏳️', 28, 26, 30000, 260, 'cul', 200, 800, 'embajada', { flag: V3.PAL.c_2a8a5a }),
    C0('monumento', 'cu', 'Plaza con monumento', '🗿', 30, 30, 8000, 40, 'cul', 130, 1000, 'monumento'),
    C0('oficinaMuni', 'go', 'Oficina municipal', '🗂️', 26, 18, 12000, 130, 'gob', 180, 2500, 'oficina', { flag: V3.PAL.c_2a6fb0 }),
    C0('juzgado', 'go', 'Palacio de justicia', '⚖️', 46, 30, 36000, 330, 'gob', 300, 4000, 'juzgado', { flag: V3.PAL.c_6a2a8a }),
    C0('centroPolitico', 'go', 'Centro político', '🗳️', 36, 26, 22000, 220, 'gob', 220, 3000, 'politico', { flag: V3.PAL.c_c83a3a }),
    C0('congreso', 'un', 'Congreso', '🏛️', 92, 58, 110000, 900, 'gob', 520, 12000, 'congreso', { flag: V3.PAL.c_2a6fb0, unico: true }),
    C0('plazaCultura', 'un', 'Plaza de la Cultura', '🏛️', 440, 250, 180000, 1100, 'cul', 600, 14000, 'plazaCultura', { flag: V3.PAL.c_2a6fb0, unico: true }),
    C0('palacio', 'un', 'Palacio de gobierno', '👑', 70, 46, 85000, 700, 'gob', 420, 9000, 'palacio', { flag: V3.PAL.c_e0b030, unico: true }),
  ];
  const DESC = {
    bibliotecaP: 'Libros y salas de estudio. Sube el valor de los barrios cercanos y ayuda a la educación.', museo: 'Colecciones y exposiciones con columnas y escalinata. Atrae visitantes y sube el valor del suelo.',
    galeria: 'Sala de arte pequeña y moderna. Barata y muy buena para barrios de nivel alto.', teatro: 'Escenario con marquesina y torre de tramoya. Da vida nocturna a la zona.',
    cine: 'Pantallas y marquesina luminosa. Pequeño y barato; ideal para el centro.', centroCultural: 'Talleres, salas y terraza: el centro cultural de un barrio grande.',
    auditorio: 'Gran sala de conciertos con cúpula. Cubre una zona amplia.', embajada: 'Sede diplomática con valla y bandera. Poco aforo, mucho prestigio.',
    monumento: 'Una plaza cívica con obelisco y fuente. Barata, cubre poco.', oficinaMuni: 'Trámites y registro civil. Los vecinos cubiertos están más contentos con el gobierno.',
    juzgado: 'Palacio de justicia con columnas y frontón. Cubre una zona amplia.', centroPolitico: 'Sede de partido y centro de reuniones políticas, con banderas y balcón.',
    plazaCultura: 'Réplica 1:1 de la Plaza de la Cultura de Santo Domingo, con las plantas reales del Teatro Nacional, los museos (Arte Moderno, Historia y Geografía, Historia Natural, Hombre Dominicano), la Cinemateca y la Biblioteca Nacional. Mide 440×250 m. Solo una por ciudad.', congreso: 'El edificio político más grande: dos alas y gran cúpula. Solo uno por ciudad.', palacio: 'Residencia y sede del gobierno. Solo uno por ciudad.',
  };
  for (const d of LISTA) { S.CAP[d.id] = d._cap; delete d._cap; S.registrar(d); }

  function modelar(E, def, SV, H) {
    const { x, z, rot, w, d } = SV, { P, R, y0, mb } = H, hw = w / 2, hd = d / 2, c = def.c, tipo = c.tipo;
    const piedra = 'piedra', claro = C(V3.PAL.c_efe9da), gris = V3.col('concreto'), met = V3.col('metal'), blanco = C(V3.PAL.blanco);
    const fy = V3.clamp(d * 0.2, 4, 10), pas = V3.tint('hojaClara', -0.08), cem = V3.tint('concreto', 0.25);
    const cil = (u, v, r, h, col, rt, yy) => { const p = P(u, v); E.cyl(p[0], yy == null ? y0 : yy, p[1], r, h, col, rt); };
    const tree = (u, v, s) => { const p = P(u, v); E.tree(p[0], p[1], s || 0.9); };
    const puerta = (poly, o) => { try { E.door(poly, 0, 0.5, o || {}); } catch (e) { /* sin puerta */ } };
    const pasto = (u0, u1, v0, v1) => E.flat(R(u0, u1, v0, v1), y0 + 0.06, pas);
    const paseo = (u0, u1, v0, v1) => E.flat(R(u0, u1, v0, v1), y0 + 0.1, cem);
    const mastil = (u, v, h, col) => { cil(u, v, 0.14, h || 11, C(V3.PAL.metal)); const a = P(u, v), b = P(u + 1.7, v); mb.quad([a[0], y0 + (h || 11) - 0.1, a[1]], [b[0], y0 + (h || 11) - 0.1, b[1]], [b[0], y0 + (h || 11) - 1.7, b[1]], [a[0], y0 + (h || 11) - 1.7, a[1]], col, 1, 1); };
    const fila = (n, u0, u1, v, h, r, base) => { for (let i = 0; i < n; i++) cil(n === 1 ? (u0 + u1) / 2 : u0 + (u1 - u0) * i / (n - 1), v, r || 0.7, h, claro, null, base); };
    const escalera = (u0, u1, v0, n, alto) => { for (let i = 0; i < n; i++) E.box(R(u0 - i * 0.3, u1 + i * 0.3, v0 - (n - i) * 0.55, v0 + 0.3), y0, y0 + alto * (i + 1) / n, V3.tint('concreto', 0.32)); };
    const equipos = (u, v, n) => { for (let i = 0; i < n; i++) E.box(R(u + i * 3 - 1.2, u + i * 3 + 1.2, v - 1, v + 1), y0 + 0.2, y0 + 1.5, C(V3.PAL.c_b8bec4)); };
    if ((tipo === 'puerto' || tipo === 'aeropuerto') && V3.Puertos) { V3.Puertos.modelar(E, def, SV, H); return; }
    pasto(-hw + 0.6, hw - 0.6, -hd + 0.6, hd - 0.6); paseo(-1.6, 1.6, -hd, -hd + fy + 1);
    const pv0 = -hd + fy, dd = d - fy - 2;
    switch (tipo) {
      case 'biblioteca': {
        const b = R(-hw + 3, hw - 3, pv0, hd - 2); E.block(b, y0, y0 + 8, { fac: 'ladrillo', tint: C(V3.PAL.c_e6d2c0), floorH: 4, roof: C(V3.PAL.c_6a5a50) }); puerta(b);
        E.block(R(-5, 5, pv0 - 2.6, pv0 + 0.2), y0, y0 + 5, { fac: 'vidrio', tint: C(V3.PAL.c_bfe0f0), floorH: 5, parapeto: false }); /* vestíbulo acristalado */
        escalera(-3, 3, pv0 - 2.6, 3, 0.5); E.box(R(-hw + 3, hw - 3, pv0 + 0.3, pv0 + 1.1), y0 + 7.4, y0 + 8.4, C(V3.PAL.c_7a3a2a)); equipos(-4, hd * 0.5, 3);
        for (const u of [-hw * 0.6, hw * 0.6]) { tree(u, -hd + 3, 0.9); tree(u * 0.8, hd - 1.5, 0.8); } break;
      }
      case 'museo': {
        const b = R(-hw + 3, hw - 3, pv0, hd - 2); E.block(b, y0 + 1.2, y0 + 12, { fac: piedra, tint: C(V3.PAL.c_ffffff), floorH: 5.4, parapeto: true }); puerta(b);
        E.box(R(-hw + 2, hw - 2, pv0 - 4.2, hd - 1.5), y0, y0 + 1.2, V3.tint('concreto', 0.3)); /* podio */
        escalera(-8, 8, pv0 - 4.2, 6, 1.2); fila(6, -8.4, 8.4, pv0 - 2.3, 10.6, 0.85, y0 + 1.2);
        const pt = R(-9.4, 9.4, pv0 - 3.7, pv0 - 0.6); E.gable([pt[1], pt[2], pt[3], pt[0]], y0 + 11.8, 2.4, C(V3.PAL.c_cfc6b2), claro); /* frontón */
        const p = P(0, hd * 0.25); E.cyl(p[0], y0 + 12, p[1], 6.2, 3, claro); E.dome(p[0], y0 + 15, p[1], 6.2, C(V3.PAL.c_5a9a8a)); cil(0, hd * 0.25, 0.2, 3.5, C(V3.PAL.c_c8a24a), null, y0 + 20.6);
        for (const sg of [-1, 1]) { mastil(sg * (hw - 5), -hd + 1.8, 10, C(V3.PAL.c_c83a3a)); tree(sg * (hw - 3), hd - 1, 0.9); } break;
      }
      case 'galeria': {
        const b = R(-hw + 3, hw - 3, pv0 + 1, hd - 2); E.block(b, y0, y0 + 7, { fac: 'panel', tint: blanco, floorH: 7, roof: C(V3.PAL.c_9aa2a8) }); puerta(b, { step: false });
        E.block(R(-hw + 2, hw * 0.3, pv0 - 3, pv0 + 2.6), y0 + 4.4, y0 + 7.4, { fac: 'vidrio', tint: C(V3.PAL.c_9fd0e8), floorH: 3, parapeto: false }); /* volado acristalado */
        cil(-hw + 2.4, pv0 - 2.4, 0.3, 4.4, C(V3.PAL.c_333a40)); cil(hw * 0.3 - 0.4, pv0 - 2.4, 0.3, 4.4, C(V3.PAL.c_333a40));
        const e = P(hw * 0.55, -hd + 3.5); E.cyl(e[0], y0, e[1], 0.9, 0.5, C(V3.PAL.c_444a50)); E.cone(e[0], y0 + 0.5, e[1], 0.8, 3.4, C(V3.PAL.c_d04a3a)); E.dome(e[0] - 2.3, y0 + 0.5, e[1] + 1, 0.9, C(V3.PAL.c_e0b030)); break;
      }
      case 'teatro': {
        const fr = R(-hw + 3, hw - 3, pv0, pv0 + dd * 0.5); E.block(fr, y0, y0 + 9, { fac: 'ladrillo', tint: C(V3.PAL.c_d9b8a0), floorH: 4.5, roof: C(V3.PAL.c_5a4a44) }); puerta(fr);
        const torre = R(-hw * 0.6, hw * 0.6, pv0 + dd * 0.45, hd - 2); E.block(torre, y0, y0 + 19, { fac: 'concreto', tint: C(V3.PAL.c_cfc6bc), floorH: 6, roof: C(V3.PAL.c_5a5a5e) }); /* torre de tramoya */
        const mq = R(-hw * 0.5, hw * 0.5, pv0 - 3.2, pv0 + 0.4); E.box(mq, y0 + 3.9, y0 + 4.5, C(V3.PAL.c_b0302a)); E.box(R(-hw * 0.5, hw * 0.5, pv0 - 3.2, pv0 - 2.9), y0 + 4.5, y0 + 5.6, C(V3.PAL.c_f2d36a));
        for (const u of [-hw * 0.5 + 0.5, hw * 0.5 - 0.5]) cil(u, pv0 - 2.9, 0.22, 3.9, gris);
        for (let i = 0; i < 4; i++) E.box(R(-hw + 5 + i * (w - 10) / 4, -hw + 5 + i * (w - 10) / 4 + 2.2, pv0 + 0.1, pv0 + 0.5), y0 + 5.4, y0 + 8, C([V3.PAL.c_c83a3a, V3.PAL.c_2a6fb0, V3.PAL.c_e0b030, V3.PAL.c_3d9a4a][i])); /* carteles */
        equipos(-hw * 0.3, hd * 0.6, 3); break;
      }
      case 'cine': {
        const b = R(-hw + 3, hw - 3, pv0, hd - 2); E.block(b, y0, y0 + 9, { fac: 'concreto', tint: C(V3.PAL.c_d6d0c4), floorH: 4.5, roof: C(V3.PAL.c_555a60) }); puerta(b);
        E.box(R(-hw + 3.5, hw - 3.5, pv0 - 2.6, pv0 + 0.1), y0 + 3.6, y0 + 4.2, C(V3.PAL.c_1f2630)); E.box(R(-hw + 3.5, hw - 3.5, pv0 - 2.6, pv0 - 2.3), y0 + 4.2, y0 + 5.2, C(V3.PAL.c_f2d36a));
        E.box(R(-1.2, 1.2, pv0 - 0.6, pv0 + 0.1), y0 + 9, y0 + 15, C(V3.PAL.c_c8302a)); E.box(R(-1.6, 1.6, pv0 - 0.9, pv0 - 0.5), y0 + 12, y0 + 14.5, C(V3.PAL.c_fff2a8)); /* rótulo vertical */
        equipos(-4, hd * 0.4, 3); break;
      }
      case 'centroCultural': {
        const a = R(-hw + 3, -3, pv0 + 2, hd - 2), b = R(3, hw - 3, pv0, hd - 6); E.block(a, y0, y0 + 11, { fac: 'madera', tint: C(V3.PAL.c_e0c9a0), floorH: 5.5, roof: C(V3.PAL.c_6a5a40) }); E.block(b, y0, y0 + 8, { fac: 'ladrillo', tint: C(V3.PAL.c_e0b8a0), floorH: 4, roof: C(V3.PAL.c_6a4a40) }); puerta(b);
        const at = R(-3, 3, pv0 + 2, hd - 6); E.block(at, y0, y0 + 6, { fac: 'vidrio', tint: C(V3.PAL.c_a9d8f0), floorH: 6, parapeto: false }); /* atrio de vidrio */
        E.flat(R(3.6, hw - 3.6, hd - 6.4, hd - 3), y0 + 8.1, C(V3.PAL.c_8bbf6a)); for (const u of [6, hw - 7]) E.box(R(u - 1.5, u + 1.5, hd - 6, hd - 5), y0 + 8, y0 + 8.5, C(V3.PAL.c_7a5a3a)); /* terraza */
        const pt = R(-3.8, 3.8, pv0 - 2.4, pv0 + 2.4); E.box(pt, y0 + 4.6, y0 + 5.1, C(V3.PAL.c_2a7ab0)); cil(-3.4, pv0 - 2, 0.2, 4.6, gris); cil(3.4, pv0 - 2, 0.2, 4.6, gris);
        tree(-hw + 5, pv0 - 2, 1); tree(hw - 5, pv0 - 3, 1); break;
      }
      case 'auditorio': {
        const fo = R(-hw + 4, hw - 4, pv0, pv0 + 12); E.block(fo, y0, y0 + 8, { fac: 'vidrio', tint: C(V3.PAL.c_bfd8e6), floorH: 8, roof: C(V3.PAL.c_4a4f56) }); puerta(fo);
        const p = P(0, pv0 + 12 + (hd - 2 - pv0 - 12) * 0.5), rr = Math.min(hw - 8, (hd - 2 - pv0 - 12) * 0.5);
        E.cyl(p[0], y0, p[1], rr, 15, C(V3.PAL.c_dad4c6)); E.dome(p[0], y0 + 15, p[1], rr, C(V3.PAL.c_7a8a9a)); E.cyl(p[0], y0 + 15 + rr * 0.9, p[1], rr * 0.12, 3, C(V3.PAL.c_333a40));
        E.cyl(p[0], y0 + 6, p[1], rr + 0.4, 0.7, C(V3.PAL.c_7a8691)); /* faja */
        for (let i = -2; i <= 2; i++) cil(i * (w - 14) / 4, pv0 - 0.4, 0.5, 8, claro); break;
      }
      case 'embajada': {
        const b = R(-hw + 5, hw - 5, pv0 + 1, hd - 4); E.block(b, y0, y0 + 10, { fac: 'estuco', tint: C(V3.PAL.c_f4efe4), floorH: 3.4, roof: C(V3.PAL.c_6a5a50) }); puerta(b, { porche: true }); E.hip(b, y0 + 10, 2.6, C(V3.PAL.c_4a4a50));
        for (const [a, c2, e, f] of [[-hw + 1, -hw + 1, -hd + 1, hd - 1], [hw - 1, hw - 1, -hd + 1, hd - 1], [-hw + 1, hw - 1, hd - 1, hd - 1]]) E.box(R(Math.min(a, c2) - 0.15, Math.max(a, c2) + 0.15, Math.min(e, f) - 0.15, Math.max(e, f) + 0.15), y0, y0 + 2.4, C(V3.PAL.c_2a2e32));
        for (const [u0, u1] of [[-hw + 1, -4], [4, hw - 1]]) E.box(R(u0, u1, -hd + 0.85, -hd + 1.15), y0, y0 + 2.4, C(V3.PAL.c_2a2e32));
        for (const sg of [-1, 1]) E.box(R(sg * 3.6 - 0.5, sg * 3.6 + 0.5, -hd + 0.5, -hd + 1.5), y0, y0 + 3.4, V3.tint('piedra', 0.1));
        mastil(hw - 4, pv0 - 2, 12, C(c.flag)); mastil(hw - 8, pv0 - 2, 10, C(V3.PAL.c_eeeeee)); tree(-hw + 4, hd - 6, 1); tree(0, hd - 2, 0.8); break;
      }
      case 'monumento': {
        E.flat(R(-hw + 2, hw - 2, -hd + 2, hd - 2), y0 + 0.08, V3.tint('concreto', 0.18));
        const f = P(0, 0); E.cyl(f[0], y0, f[1], 5.6, 0.7, claro); E.cyl(f[0], y0 + 0.7, f[1], 5, 0.2, C(V3.PAL.c_4aa8c8)); E.cyl(f[0], y0 + 0.7, f[1], 1.6, 1.2, claro);
        E.cyl(f[0], y0 + 1.9, f[1], 1.1, 6.5, C(V3.PAL.c_e6dccb), 0.5); E.cone(f[0], y0 + 8.4, f[1], 0.55, 1.6, C(V3.PAL.c_c8a24a)); /* obelisco */
        for (const [u, v] of [[-10, -9], [10, -9], [-10, 9], [10, 9]]) tree(u, v, 0.8); for (const sg of [-1, 1]) E.box(R(sg * 9 - 1.1, sg * 9 + 1.1, -1, 0), y0, y0 + 0.5, C(V3.PAL.c_7a5a3a)); break;
      }
      case 'oficina': {
        const b = R(-hw + 2.5, hw - 2.5, pv0, hd - 2); E.block(b, y0, y0 + 9, { fac: 'concreto', tint: C(V3.PAL.c_e6e2d8), floorH: 4.5, roof: C(V3.PAL.c_6a6e74) }); puerta(b, { porche: true });
        E.box(R(-hw + 2.5, hw - 2.5, pv0 - 0.4, pv0 + 0.1), y0 + 8, y0 + 9.2, C(c.flag)); mastil(hw - 3, pv0 - 1, 11, C(c.flag)); equipos(-3, hd * 0.4, 2); tree(-hw + 3, pv0 - 1.5, 0.8); break;
      }
      case 'juzgado': {
        const b = R(-hw + 3, hw - 3, pv0, hd - 2); E.block(b, y0 + 1, y0 + 14, { fac: piedra, tint: C(V3.PAL.c_f4f0e6), floorH: 6.5 }); puerta(b);
        E.box(R(-hw + 2, hw - 2, pv0 - 4.5, hd - 1.5), y0, y0 + 1, V3.tint('concreto', 0.3)); escalera(-9, 9, pv0 - 4.5, 7, 1);
        fila(8, -10, 10, pv0 - 2.4, 12, 0.8, y0 + 1); const pt = R(-11, 11, pv0 - 3.9, pv0 - 0.6); E.gable([pt[1], pt[2], pt[3], pt[0]], y0 + 13.2, 2.8, C(V3.PAL.c_cfc6b2), claro);
        const p = P(0, hd * 0.2); E.cyl(p[0], y0 + 14, p[1], 4.4, 2.4, claro); E.dome(p[0], y0 + 16.4, p[1], 4.4, C(V3.PAL.c_6a8a9a));
        cil(-hw * 0.78, -hd + 1.8, 0.9, 1.8, claro); mastil(hw - 5, -hd + 1.8, 11, C(c.flag)); tree(-hw + 4, hd - 1, 0.9); tree(hw - 4, hd - 1, 0.9); break;
      }
      case 'politico': {
        const b = R(-hw + 3, hw - 3, pv0, hd - 2); E.block(b, y0, y0 + 12, { fac: 'ladrillo', tint: C(V3.PAL.c_e8c8b0), floorH: 4, roof: C(V3.PAL.c_5a4a44) }); puerta(b, { porche: true });
        E.box(R(-5, 5, pv0 - 2.4, pv0 + 0.2), y0 + 4, y0 + 4.5, C(V3.PAL.c_d8d0c0)); E.box(R(-5, 5, pv0 - 2.4, pv0 - 2.1), y0 + 4.5, y0 + 5.5, C(V3.PAL.c_d8d0c0)); for (const u of [-4.6, 4.6]) cil(u, pv0 - 2.1, 0.2, 4, claro); /* balcón de discursos */
        for (let i = 0; i < 3; i++) mastil(-hw + 5 + i * 5, pv0 - 1.4, 12, C([c.flag, V3.PAL.c_eeeeee, V3.PAL.c_2a6fb0][i]));
        for (let i = 0; i < 2; i++) E.box(R(-hw + 5 + i * (w - 12), -hw + 5 + i * (w - 12) + 2.6, pv0 - 0.1, pv0 + 0.1), y0 + 5.8, y0 + 10.2, C(c.flag)); /* pancartas */
        equipos(-3, hd * 0.5, 3); tree(hw - 4, pv0 - 3, 0.9); break;
      }
      case 'congreso': {
        const ala = (u0, u1) => { const b = R(u0, u1, pv0, hd - 3); E.block(b, y0 + 1, y0 + 14, { fac: piedra, tint: C(V3.PAL.c_f4f0e6), floorH: 6.5 }); return b; };
        const b1 = ala(-hw + 3, -9), b2 = ala(9, hw - 3); puerta(b1); puerta(b2);
        const ce = R(-9, 9, pv0 + 2, hd - 5); E.block(ce, y0 + 1, y0 + 18, { fac: piedra, tint: C(V3.PAL.c_faf6ec), floorH: 6, parapeto: false });
        E.box(R(-hw + 2, hw - 2, pv0 - 5, hd - 2), y0, y0 + 1, V3.tint('concreto', 0.3)); escalera(-11, 11, pv0 - 5, 8, 1);
        fila(10, -12, 12, pv0 - 2.6, 13.4, 0.9, y0 + 1); const pt = R(-13, 13, pv0 - 4.3, pv0 - 0.8); E.gable([pt[1], pt[2], pt[3], pt[0]], y0 + 14.4, 3, C(V3.PAL.c_cfc6b2), claro);
        const p = P(0, hd * 0.12); E.cyl(p[0], y0 + 19, p[1], 8.2, 4, claro); E.cyl(p[0], y0 + 23, p[1], 7.4, 1.2, C(V3.PAL.c_d8d0c0)); E.dome(p[0], y0 + 24.2, p[1], 7.4, C(V3.PAL.c_dde3e6)); cil(0, hd * 0.12, 0.2, 5, C(V3.PAL.c_c8a24a), null, y0 + 31.6);
        for (const sg of [-1, 1]) { mastil(sg * (hw - 7), -hd + 1.6, 14, C(c.flag)); tree(sg * (hw - 5), hd - 1.2, 1); } break;
      }
      case 'palacio': {
        const c0 = R(-hw * 0.28, hw * 0.28, pv0, hd - 3); E.block(c0, y0 + 0.8, y0 + 16, { fac: piedra, tint: C(V3.PAL.c_f6ecd8), floorH: 5 }); puerta(c0);
        for (const sg of [-1, 1]) { const al = sg < 0 ? R(-hw + 3, -hw * 0.28, pv0 + 3, hd - 3) : R(hw * 0.28, hw - 3, pv0 + 3, hd - 3); E.block(al, y0 + 0.8, y0 + 10, { fac: piedra, tint: C(V3.PAL.c_f2e6cf), floorH: 5, roof: C(V3.PAL.c_5a6a6a) }); E.hip(al, y0 + 10, 2.4, C(V3.PAL.c_4a6a68)); }
        E.box(R(-hw + 2, hw - 2, pv0 - 4, hd - 2), y0, y0 + 0.8, V3.tint('concreto', 0.3)); escalera(-6, 6, pv0 - 4, 5, 0.8); fila(6, -7, 7, pv0 - 2.2, 12, 0.75, y0 + 0.8);
        for (const sg of [-1, 1]) { const tw = R(sg * hw * 0.28 - 3, sg * hw * 0.28 + 3, pv0 + 1, pv0 + 7); E.block(tw, y0 + 16, y0 + 24, { fac: piedra, tint: C(V3.PAL.c_f6ecd8), floorH: 4, parapeto: false }); const q = P(sg * hw * 0.28, pv0 + 4); E.cone(q[0], y0 + 24, q[1], 4.2, 6, C(V3.PAL.c_4a8f8a)); }
        const ph = R(-5, 5, pv0 - 3.3, pv0 - 0.4); E.gable([ph[1], ph[2], ph[3], ph[0]], y0 + 12.8, 2.4, C(V3.PAL.c_c8a24a), claro); E.hip(c0, y0 + 16, 3, C(V3.PAL.c_4a8f8a));
        mastil(-hw + 4, -hd + 1.8, 13, C(c.flag)); mastil(hw - 4, -hd + 1.8, 13, C(c.flag)); for (const [u, v] of [[-hw + 6, hd - 1.2], [hw - 6, hd - 1.2], [-hw * 0.6, -hd + 3], [hw * 0.6, -hd + 3]]) tree(u, v, 0.9); break;
      }
      case 'plazaCultura': if (V3.PlazaCultura) V3.PlazaCultura.modelar(E, def, SV, H); break;
      default: break;
    }
  }
  /* Colocar un servicio en un punto y giro exactos (sin buscar calle), p. ej. la Plaza de la Cultura en su sitio real:
     S.colocarEn('plazaCultura', x, z, rot, true). Con forzar se salta calles, terreno sin comprar y dinero; derriba lo que haya debajo. */
  S.prototype.colocarEn = function (id, x, z, rot, forzar) {
    const J = this.j, def = this.def(id); if (!def) return false; const Q = { x, z, rot, w: def.w, d: def.d }; let razon = this._motivo(Q, def);
    if (razon && forzar && /calle encima|sin comprar|empinado|Choca/.test(razon)) { razon = ''; const ps = new Set(); let nl = 0;
      for (const l of J.edificios.lotes.values()) { if (!l.poly) continue; let hit = V3.inObb(Q, l.cx, l.cz, 2); if (!hit) for (const q of l.poly) if (V3.inObb(Q, q[0], q[1], 0.5)) { hit = true; break; } if (hit) { nl++; for (const p of l.parcelas) ps.add(p); } }
      for (const q of J.manz.parcelas) if ((q.estado !== 'vacio' || q.zona > 0) && V3.inObb(Q, q.cx, q.cz, 1)) ps.add(q);
      Q.derriba = ps.size ? { parcelas: [...ps], lotes: nl } : null; }
    if (razon) { J.aviso(razon); return false; }
    if (!forzar && !J.sim.puede(def.costo)) { J.aviso('No tienes Ⓥ suficiente'); return false; }
    Q.y0 = J.mundo.heightAt(x, z) + 0.2; if (Q.derriba) J._quitarZona(0, 0, 0, Q.derriba.parcelas); if (!forzar) J.sim.gasto(def.costo);
    V3.Sitio.nivelar(J, { x, z, rot, w: Q.w, d: Q.d }, Q.y0 - 0.05);
    const it = this._crear({ id, x, z, rot, y0: Q.y0 }); J.manz.recalc(); J.edificios.dirtyOverlay = true; return it;
  };

  V3.Civicos = { LISTA, modelar, DESC };
  if (V3.Guia && V3.Guia.DESC_SERV) Object.assign(V3.Guia.DESC_SERV, DESC);
})();
