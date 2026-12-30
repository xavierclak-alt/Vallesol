/* Vallesol v3 — módulos de los servicios: cada servicio crece por piezas (aulas, canchas, cocheras, celdas, alas…) que se colocan pegadas a él y
   amplían su terreno, y por vehículos (autobuses, patrullas, camiones, ambulancias) que alargan su alcance por calle.
   cap = personas de más que atiende · cal = calidad (más cobertura por persona) · r = metros de alcance · prod = fracción de producción · esp = plazas de vehículo */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, S = V3.Servicios, C = (h) => new T.Color(h), F = (n) => Math.round(n).toLocaleString('es');
  const M = {
    aulas: { n: 'Aulas', ic: '🏫', w: 18, d: 14 }, cancha: { n: 'Cancha', ic: '🏀', w: 18, d: 28, cal: 0.1, costo: 2500, mant: 15, max: 2 },
    biblioteca: { n: 'Biblioteca', ic: '📚', w: 16, d: 14, cal: 0.12, costo: 5000, mant: 45, max: 1 }, gimnasio: { n: 'Gimnasio', ic: '🏋️', w: 20, d: 24, cal: 0.12, costo: 7000, mant: 50, max: 1 },
    laboratorio: { n: 'Laboratorios', ic: '🔬', w: 22, d: 16, cal: 0.15, costo: 14000, mant: 110, max: 2 },
    cochera: { n: 'Cochera', ic: '🅿️', w: 18, d: 18, esp: 4, calle: true /* los vehículos necesitan salida a la vía */, costo: 3500, mant: 25, max: 3 },
    carcel: { n: 'Cárcel', ic: '⛓️', w: 24, d: 22, cap: 1200, costo: 9000, mant: 90, max: 3 }, detectives: { n: 'Detectives', ic: '🕵️', w: 14, d: 14, cal: 0.15, costo: 6000, mant: 70, max: 1 },
    heli: { n: 'Helipuerto', ic: '🚁', w: 18, d: 18, r: 90, costo: 16000, mant: 140, max: 1 },
    cargaApt: { n: 'Terminal de carga', ic: '📦', w: 34, d: 22, ing: 520, costo: 24000, mant: 220, max: 2 }, hangarApt: { n: 'Hangar de avionetas', ic: '🛩️', w: 28, d: 24, ing: 160, costo: 12000, mant: 90, max: 3 },
    cuartel: { n: 'Dormitorios', ic: '🛏️', w: 16, d: 14, cap: 1200, costo: 5500, mant: 60, max: 2 }, entreno: { n: 'Torre de prácticas', ic: '🧗', w: 14, d: 16, cal: 0.15, costo: 5000, mant: 35, max: 1 },
    ala: { n: 'Ala de pacientes', ic: '🛌', w: 20, d: 16 }, urgencias: { n: 'Urgencias', ic: '🚨', w: 16, d: 14, cal: 0.15, costo: 9000, mant: 100, max: 1 },
    juegos: { n: 'Juegos infantiles', ic: '🛝', w: 16, d: 16, cap: 400, cal: 0.05, costo: 1500, mant: 8, max: 2 }, kiosco: { n: 'Kiosco', ic: '🍦', w: 12, d: 12, cal: 0.08, costo: 1200, mant: 5, max: 1 }, estanque: { n: 'Estanque', ic: '🦆', w: 22, d: 20, r: 25, cal: 0.05, costo: 3000, mant: 12, max: 1 },
    aerogen: { n: 'Aerogeneradores', ic: '🌬️', w: 34, d: 18, prod: 1, costo: 5200, mant: 55, max: 4 }, paneles: { n: 'Campo solar', ic: '☀️', w: 30, d: 44, prod: 0.5, costo: 10000, mant: 60, max: 4 },
    caldera: { n: 'Otro generador', ic: '🏭', w: 22, d: 26, prod: 0.35, costo: 19000, mant: 280, max: 2 }, reactor: { n: 'Otro reactor', ic: '☢️', w: 30, d: 40, prod: 0.5, costo: 65000, mant: 850, max: 2 }, racks: { n: 'Más baterías', ic: '🔋', w: 16, d: 20, prod: 0.5, costo: 14000, mant: 70, max: 4 },
    pozo: { n: 'Otro pozo', ic: '💧', w: 12, d: 14, prod: 0.6, costo: 5000, mant: 50, max: 3 }, tanque: { n: 'Otro tanque', ic: '🗼', w: 16, d: 16, prod: 0.9, costo: 4200, mant: 35, max: 3 }, clarif: { n: 'Clarificador', ic: '♻️', w: 14, d: 28, prod: 0.4, costo: 9000, mant: 80, max: 3 },
    celda: { n: 'Terreno de relleno', ic: '🗑️', w: 30, d: 44, prod: 0.6, costo: 7000, mant: 60, max: 4 }, nichos: { n: 'Nichos', ic: '⚱️', w: 22, d: 12, tum: 600, costo: 4000, mant: 25, max: 4 }, linea: { n: 'Línea de reciclaje', ic: '⚙️', w: 18, d: 22, prod: 0.5, costo: 9000, mant: 80, max: 3 },
  };
  for (const k in M) M[k].id = k;
  const aulas = (cap, costo, mant, max, extra) => ({ m: 'aulas', cap, costo, mant, max, ...extra });
  /* qué admite cada servicio. Una entrada es el id del módulo o { m, ...cambios } */
  const PLAN = {
    primaria: [aulas(150, 3000, 30, 4), 'cancha', 'biblioteca', 'gimnasio', 'cochera'], secundaria: [aulas(250, 5500, 55, 5), 'cancha', 'biblioteca', 'gimnasio', { m: 'laboratorio', max: 1 }, 'cochera'],
    universidad: [aulas(400, 16000, 130, 6, { n: 'Facultad', ic: '🎓', w: 26, d: 18 }), 'cancha', 'biblioteca', 'gimnasio', 'laboratorio', 'cochera'],
    aerodromo: ['heli', 'hangarApt', 'cargaApt'], aeropuerto: ['heli', 'hangarApt', { m: 'cargaApt', max: 4, ing: 700 }], policia: ['cochera', 'carcel', 'detectives', 'heli'], bomberos: ['cochera', 'cuartel', 'entreno', 'heli'],
    consultorio: [{ m: 'ala', n: 'Más consultas', ic: '🩺', cap: 250, costo: 3500, mant: 45, max: 2, w: 14, d: 14 }, 'cochera'], clinica: [{ m: 'ala', cap: 700, costo: 10000, mant: 110, max: 3 }, 'urgencias', 'cochera', 'heli'], hospital: [{ m: 'ala', cap: 1800, costo: 22000, mant: 220, max: 4, w: 26, d: 20 }, 'urgencias', 'cochera', 'heli'],
    plaza: ['juegos', 'kiosco'], parque: ['juegos', 'cancha', 'kiosco', 'estanque'], jardin: ['juegos', 'cancha', 'kiosco', 'estanque'],
    eolica: ['aerogen'], solar: ['paneles'], gas: ['caldera'], petroleo: ['caldera'], carbon: ['caldera'], nuclear: ['reactor'], bateria: ['racks'], bomba: ['pozo'], torre: ['tanque'], depuradora: ['clarif'], vertedero: ['celda'], cementerio: ['nichos', 'cochera'], crematorio: ['cochera'], taller: ['cochera'], reciclaje: ['linea'],
  };
  for (const k in PLAN) PLAN[k] = PLAN[k].map((e) => (typeof e === 'string' ? M[e] : { ...M[e.m], ...e, id: e.m }));
  /* vehículos: base = los que trae el servicio; r = alcance que añade (alcance.js lo pasa a tiempo) cada uno de más */
  const bus = { n: 'Autobuses', uno: 'autobús escolar', ic: '🚌', base: 1, costo: 1200, mant: 12, r: 15, col: V3.PAL.c_e8b020, t: 'bus' }, amb = { n: 'Ambulancias', uno: 'ambulancia', ic: '🚑', base: 1, costo: 1800, mant: 18, r: 15, col: V3.PAL.blanco, t: 'amb' };
  const VEH = { primaria: bus, secundaria: bus, universidad: { ...bus, r: 20 }, policia: { n: 'Patrullas', uno: 'patrulla', ic: '🚓', base: 2, costo: 1500, mant: 15, r: 12, col: V3.PAL.c_22406e, t: 'pol' }, bomberos: { n: 'Camiones', uno: 'camión de bomberos', ic: '🚒', base: 2, costo: 4000, mant: 30, r: 12, col: V3.PAL.c_c8281e, t: 'bom' }, consultorio: amb, clinica: amb, hospital: { ...amb, base: 2, r: 20 } };
  VEH.cementerio = VEH.crematorio = { n: 'Carros fúnebres', uno: 'carro fúnebre', ic: '⚰️', base: 1, costo: 1500, mant: 12, r: 15, col: V3.PAL.c_1c1d20, t: 'fun' };
  VEH.taller = { n: 'Camiones de obra', uno: 'camión de obra', ic: '🚚', base: 2, costo: 2600, mant: 22, r: 25, col: V3.PAL.c_e8842a, t: 'obra' };
  const mas = (d, r) => { const x = V3.Alcance.extra(d, r); return V3.Alcance.modo(d) === 'red' ? Math.round(x) + ' m de alcance' : x < 1 ? Math.round(x * 60) + ' s de alcance' : V3.Alcance.texto(d, x).split(' ')[0] + ' min de alcance'; };
  const UNI = { fun: 'habitantes', edu: 'alumnos', sal: 'pacientes', pol: 'habitantes', bom: 'habitantes', par: 'visitantes', cul: 'visitantes', gob: 'ciudadanos', cor: 'personas', net: 'usuarios', ref: 'personas', cal: 'personas', qn: 'personas' };

  /* ---------- modelos ---------- */
  function modelar(E, id, o, it, nveh) {
    const cs = Math.cos(o.rot), sn = Math.sin(o.rot), y0 = E.y0, hw = o.w / 2, hd = o.d / 2, c = it.def.c || { fac: 'concreto', tint: V3.PAL.c_ffffff, acento: V3.PAL.c_3d5f8a, pisos: 1 };
    const P = (u, v) => [o.x + cs * u - sn * v, o.z + sn * u + cs * v], R = (a, b, e, f) => [P(a, e), P(b, e), P(b, f), P(a, f)], fl = (a, b, e, f, y, k) => E.flat(R(a, b, e, f), y0 + y, k), bx = (a, b, e, f, y, y2, k) => E.box(R(a, b, e, f), y0 + y, y0 + y2, k);
    const cil = (u, v, r, h, k, rt, y) => { const p = P(u, v); E.cyl(p[0], y0 + (y || 0), p[1], r, h, k, rt); };
    const V = it.reg, tint = V ? V.tinte : C(c.tint), ac = C(c.acento), bl = C(V3.PAL.blanco), gris = V3.col('concreto'), met = V3.col('metal'), asf = V3.col('asfalto'), ces = V3.tint('hojaClara', -0.05), teja = V ? V.tejaC : C(c.tipo === 'escuela' ? V3.PAL.c_4f8580 : c.tipo === 'universidad' ? V3.PAL.c_7a5548 : V3.PAL.c_6c6f75);
    const arbol = (u, v, s) => { const p = P(u, v); E.tree(p[0], p[1], s || 0.8); }, puerta = (r, op) => E.door(r, 0, 0.5, { w: 1.8, h: 2.5, vidrio: true, col: C(V3.PAL.c_2b3a4a), marquesina: true, techo: met, ...op });
    const cerca = (u0, v0, u1, v1, h, k) => E.cerca(P(u0, v0), P(u1, v1), k || C(V3.PAL.c_9aa2a8), h || 1.6), vallado = (h, k) => { cerca(-hw + 0.4, -hd + 0.4, hw - 0.4, -hd + 0.4, h, k); cerca(hw - 0.4, -hd + 0.4, hw - 0.4, hd - 0.4, h, k); cerca(hw - 0.4, hd - 0.4, -hw + 0.4, hd - 0.4, h, k); cerca(-hw + 0.4, hd - 0.4, -hw + 0.4, -hd + 0.4, h, k); };
    const ala = (r, h, fh, techo) => { if (V && !techo) { E.base(r, y0); E.block(r, y0, y0 + h, { fac: c.fac, tint, floorH: fh }); return; } E.facade(r, y0, y0 + h, c.fac, tint, fh); E.base(r, y0); if (techo) E.hip(r, y0 + h, 2, teja); else { E.flat(r, y0 + h, V3.tint('concreto', -0.1)); E.plainWalls(r, y0 + h, y0 + h + 0.9, V3.tint('concreto', 0.1)); E.azotea(r, y0 + h, {}); } };
    const linea = (a, b, e, f) => fl(a, b, e, f, 0.13, bl);
    fl(-hw, hw, -hd, hd, 0.04, ['cochera', 'heli', 'cargaApt', 'hangarApt', 'carcel', 'racks', 'caldera', 'linea', 'reactor', 'clarif', 'pozo', 'tanque'].includes(id) ? V3.tint('concreto', -0.05) : ces);
    switch (id) {
      case 'aulas': { const n = c.tipo === 'escuela' ? c.pisos : 3, r = R(-hw + 1.5, hw - 1.5, -hd + 3, hd - 1.5); ala(r, n * 3.6, 3.6, true); puerta(r); arbol(-hw + 2, -hd + 1.5, 0.6); arbol(hw - 2, -hd + 1.5, 0.6); break; }
      case 'cancha': { /* baloncesto o fútbol sala con gradas */
        const a = -hw + 1.6, b = hw - 1.6, e = -hd + 1.6, f = hd - 1.6; fl(a - 0.8, b + 0.8, e - 0.8, f + 0.8, 0.07, C(V3.PAL.c_3f7a5c)); fl(a, b, e, f, 0.1, C(V3.PAL.c_b0623c));
        for (const u of [a, b - 0.14]) linea(u, u + 0.14, e, f); for (const v of [e, f - 0.14, -0.07]) linea(a, b, v, v + 0.14); for (const s of [-1, 1]) { const v = s > 0 ? f : e; linea(-2.4, -2.28, Math.min(v, v - s * 5.6), Math.max(v, v - s * 5.6)); linea(2.28, 2.4, Math.min(v, v - s * 5.6), Math.max(v, v - s * 5.6)); linea(-2.4, 2.4, v - s * 5.6 - 0.06, v - s * 5.6 + 0.06); cil(0, v + s * 0.4, 0.12, 3.6, met); bx(-0.95, 0.95, v - s * 0.4 - 0.05, v - s * 0.4 + 0.05, 2.9, 4.1, bl); bx(-0.06, 0.06, Math.min(v + s * 0.4, v - s * 0.4), Math.max(v + s * 0.4, v - s * 0.4), 3.4, 3.55, met); bx(-0.28, 0.28, v - s * 1.0 - 0.28, v - s * 1.0 + 0.28, 3.02, 3.08, C(V3.PAL.c_d8602a)); }
        vallado(2.2); break; }
      case 'biblioteca': { const r = R(-hw + 1.5, hw - 1.5, -hd + 3.4, hd - 1.5); ala(r, 6.4, 3.2, true); puerta(r); for (const u of [-3.6, -1.6, 1.6, 3.6]) cil(u, -hd + 1.9, 0.26, 4.6, bl); bx(-4.4, 4.4, -hd + 1.4, -hd + 3.4, 4.6, 5.1, bl); break; }
      case 'gimnasio': { const r = R(-hw + 1.2, hw - 1.2, -hd + 3, hd - 1.2), h = 7.5; E.facade(r, y0, y0 + h, c.fac, tint, h / 2); E.base(r, y0); const n = 8, mb = E.mb('plain'), pt = (k, v) => { const an = Math.PI * k / n, p = P(-Math.cos(an) * (hw - 1), v); return [p[0], y0 + h + Math.sin(an) * 3.4, p[1]]; };
        for (let k = 0; k < n; k++) mb.quad(pt(k, hd - 1), pt(k + 1, hd - 1), pt(k + 1, -hd + 2.8), pt(k, -hd + 2.8), teja, 1, 1); for (const v of [-hd + 3, hd - 1.2]) for (let k = 1; k < n - 1; k++) mb.tri(pt(0, v), pt(k, v), pt(k + 1, v), tint); mb.tri(pt(0, -hd + 3), pt(n - 1, -hd + 3), pt(n, -hd + 3), tint); mb.tri(pt(0, hd - 1.2), pt(n - 1, hd - 1.2), pt(n, hd - 1.2), tint); puerta(r, { w: 3 }); break; }
      case 'laboratorio': { const a = R(-hw + 1.5, 1, -hd + 3, hd - 1.5), b = R(1, hw - 1.5, -hd + 5, hd - 1.5); ala(a, 7.2, 3.6); E.block(b, y0, y0 + 10.8, { fac: 'vidrio', tint: C(V3.PAL.vidrioAzul), floorH: 3.6 }); E.base(b, y0); puerta(a); const p = P(hw - 5, hd - 5); E.dome(p[0], y0 + 10.8, p[1], 2.4, bl); break; }
      case 'cochera': { const r = R(-hw + 0.8, hw - 0.8, hd - 7.5, hd - 0.8); fl(-hw + 0.4, hw - 0.4, -hd, hd - 7.5, 0.07, asf); E.facade(r, y0, y0 + 4.4, 'concreto', bl, 4.4); E.base(r, y0); E.plainWalls(R(-hw + 0.5, hw - 0.5, hd - 7.8, hd - 0.5), y0 + 4.4, y0 + 5.2, ac); E.flat(r, y0 + 4.7, V3.tint('concreto', -0.1));
        const pw = (o.w - 2) / 4; for (let i = 0; i < 4; i++) { const u = -hw + 1 + pw * (i + 0.5); E.door(r, 0, (u + hw - 0.8) / (o.w - 1.6), { w: Math.min(3.2, pw - 0.8), h: 3.4, col: C(V3.PAL.c_6a737b), step: false, y: y0 }); linea(u - pw / 2 - 0.05, u - pw / 2 + 0.05, -hd + 2, hd - 8); if (i < nveh) vehiculo(E, P, u, -1.6, y0 + 0.08, it); } linea(hw - 1.05, hw - 0.95, -hd + 2, hd - 8); break; }
      case 'carcel': { const g = V3.tint('concreto', -0.12), r = R(-hw + 5, hw - 5, -hd + 8, hd - 4); E.block(r, y0, y0 + 9.6, { fac: 'concreto', tint: C(V3.PAL.c_d8d3c8), floorH: 3.2 }); E.base(r, y0); puerta(r, { vidrio: false, col: C(V3.PAL.c_3a4046) });
        for (const [a, b, e, f] of [[-hw + 0.6, -3, -hd + 0.6, -hd + 1], [3, hw - 0.6, -hd + 0.6, -hd + 1], [hw - 1, hw - 0.6, -hd + 0.6, hd - 0.6], [-hw + 0.6, hw - 0.6, hd - 1, hd - 0.6], [-hw + 0.6, -hw + 1, -hd + 0.6, hd - 0.6]]) { bx(a, b, e, f, 0, 4.2, g); bx(a, b, e, f, 4.45, 4.55, met); bx(a, b, e, f, 4.75, 4.85, met); }
        for (const [u, v] of [[-hw + 1.8, -hd + 1.8], [hw - 1.8, hd - 1.8]]) { cil(u, v, 0.9, 7, g); bx(u - 1.6, u + 1.6, v - 1.6, v + 1.6, 7, 9.2, C(V3.PAL.c_8fb0c4)); const p = R(u - 1.8, u + 1.8, v - 1.8, v + 1.8); E.hip(p, y0 + 9.2, 1, teja); } bx(-3, 3, -hd + 0.7, -hd + 0.9, 0, 3.4, C(V3.PAL.c_5a626a)); break; }
      case 'detectives': case 'cuartel': case 'urgencias': { const r = R(-hw + 1.2, hw - 1.2, -hd + 3.6, hd - 1.2), n = id === 'urgencias' ? 1 : 2; ala(r, n * 3.6, 3.6, id === 'cuartel'); puerta(r, { w: id === 'urgencias' ? 3.4 : 1.8 });
        if (id === 'urgencias') { bx(-5, 5, -hd + 0.4, -hd + 3.8, 3.3, 3.7, ac); for (const u of [-4.6, 4.6]) cil(u, -hd + 0.8, 0.18, 3.3, bl); fl(-5, 5, -hd, -hd + 3.6, 0.07, asf); vehiculo(E, P, 0, -hd + 1.6, y0 + 0.08, it, true); }
        else { const q = P(hw - 3, hd - 3); cil(hw - 3, hd - 3, 0.12, n * 3.6 + 7, met); E.dome(q[0], y0 + n * 3.6 + 5, q[1], 0.7, bl); } break; }
      case 'cargaApt': { bx(-hw + 2, hw - 2, -hd + 2, hd - 7, 0, 7, C(V3.PAL.c_c9ced4)); bx(-hw + 1.6, hw - 1.6, -hd + 1.6, hd - 6.6, 7, 7.5, C(V3.PAL.c_7a828a)); for (let u = -hw + 4; u < hw - 6; u += 6.2) bx(u, u + 4.2, hd - 7, hd - 6.8, 0, 4.6, C(V3.PAL.c_3a4048)); bx(-hw + 4, hw - 4, -hd + 1.4, -hd + 2, 3.2, 5.2, C(V3.PAL.c_2a5aa0)); bx(-hw + 3, -hw + 12, hd - 5, hd - 2.4, 0.4, 2.2, C(V3.PAL.c_e0b030)); bx(-hw + 12.4, -hw + 17, hd - 4.8, hd - 2.6, 0.4, 3.2, C(V3.PAL.blanco)); for (let i = 0; i < 4; i++) bx(hw - 14 + (i % 2) * 5.6, hw - 9 + (i % 2) * 5.6, hd - 5 + (i >> 1) * 0, hd - 2.6, 0.2 + (i >> 1) * 2.4, 2.6 + (i >> 1) * 2.4, C([V3.PAL.rojo, V3.PAL.c_2a5aa0, V3.PAL.c_2e8a5a, V3.PAL.c_e08a30][i])); break; }
      case 'hangarApt': { const c0 = C(V3.PAL.c_b7c0c8); bx(-hw + 2, hw - 2, -hd + 2, hd - 2, 0, 3.4, c0); bx(-hw + 4, hw - 4, -hd + 2, hd - 2, 3.4, 5.2, c0); bx(-hw + 7, hw - 7, -hd + 2, hd - 2, 5.2, 6.4, C(V3.PAL.c_a8b2ba)); bx(-hw + 4, hw - 4, hd - 2, hd - 1.8, 0, 4.2, C(V3.PAL.c_4a525a)); bx(-0.2, 0.2, hd - 2, hd - 1.75, 0, 4.2, C(V3.PAL.c_2a2e32)); bx(-hw + 5, hw - 5, hd - 2, hd - 1.7, 4.2, 5, C(V3.PAL.c_2a5aa0)); break; }
      case 'heli': { fl(-hw + 1, hw - 1, -hd + 1, hd - 1, 0.08, C(V3.PAL.c_4a525a)); const p = P(0, 0), an = (r) => Array.from({ length: 20 }, (_, i) => [p[0] + Math.cos(i * 0.31416) * r, p[1] + Math.sin(i * 0.31416) * r]); E.flat(an(6.6), y0 + 0.1, bl); E.flat(an(6.1), y0 + 0.12, C(V3.PAL.c_4a525a)); fl(-2.2, -1.5, -2.6, 2.6, 0.14, bl); fl(1.5, 2.2, -2.6, 2.6, 0.14, bl); fl(-1.5, 1.5, -0.35, 0.35, 0.14, bl);
        const k = c.tipo === 'salud' ? C(V3.PAL.blanco) : ac, q = P(0, -0.6); bx(-1.1, 1.1, -2.6, 1.6, 0.9, 2.7, k); bx(-0.95, 0.95, -3.2, -2.6, 1.1, 2.3, C(V3.PAL.c_2b3a4a)); bx(-0.22, 0.22, 1.6, 6, 1.9, 2.4, k); bx(-0.1, 0.1, 5.4, 6.2, 2, 3.6, k); E.cyl(q[0], y0 + 2.7, q[1], 0.12, 0.5, met); bx(-5.2, 5.2, -0.75, -0.45, 3.2, 3.26, C(V3.PAL.c_2a2e32)); bx(-0.15, 0.15, -5.8, 4.6, 3.2, 3.26, C(V3.PAL.c_2a2e32)); for (const u of [-1.2, 1.2]) bx(u - 0.08, u + 0.08, -2.8, 1.8, 0.3, 0.45, met); for (const u of [-1.1, 1.1]) for (const v of [-1.8, 0.8]) cil(u, v, 0.06, 0.6, met, 0.06, 0.4); for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) cil(u * (hw - 1.6), v * (hd - 1.6), 0.2, 0.6, C(V3.PAL.c_e8b020)); break; }
      case 'entreno': { for (let k = 0; k < 4; k++) { bx(-3.2, 3.2, -1, 5, k * 3.2 + 2.9, k * 3.2 + 3.2, gris); for (const [u, v] of [[-3, -0.8], [3, -0.8], [-3, 4.8], [3, 4.8]]) cil(u, v, 0.18, 2.9, C(V3.PAL.c_b0443a), 0.18, k * 3.2); if (k < 3) bx(-3.2, 3.2, 4.8, 5, k * 3.2 + 3.2, k * 3.2 + 6.1, C(V3.PAL.c_b0623c)); } bx(-0.5, 0.5, -1.2, -1.05, 0, 13, met); fl(-hw + 1, hw - 1, -hd + 1, -2, 0.07, asf); vallado(1.4); break; }
      case 'nichos': { const pi = V3.tint('concreto', 0.22), os = C(V3.PAL.c_6a6560); for (const [a, b] of [[-hd + 1.5, 1], [hd - 1.5, -1]]) { const e = Math.min(a, a + b * 1.8), f = e + 1.8; bx(-hw + 1.5, hw - 1.5, e, f, 0, 4.4, pi); bx(-hw + 1.2, hw - 1.2, e - 0.3, f + 0.3, 4.4, 4.8, C(V3.PAL.c_8a4a38)); const v = b > 0 ? f : e; for (let u = -hw + 2.2; u < hw - 2.2; u += 1.5) for (let y = 0.4; y < 4; y += 1.25) { bx(u, u + 1.1, v - 0.05, v + 0.05, y, y + 0.9, (u * 7 + y * 3 | 0) % 4 ? C(V3.PAL.c_e6e2d8) : os); } } fl(-1.5, 1.5, -hd, hd, 0.08, V3.tint('concreto', 0.2)); arbol(-hw + 5, 0, 0.5); arbol(hw - 5, 0, 0.5); break; }
      case 'ala': { const n = Math.max(1, Math.min(4, c.pisos)), r = R(-hw + 1.2, hw - 1.2, -hd + 2.6, hd - 1.2); ala(r, n * 3.6, 3.6); puerta(r); E.plainWalls(R(-hw + 0.9, hw - 0.9, -hd + 2.3, hd - 0.9), y0 + n * 3.6 - 0.2, y0 + n * 3.6 + 0.4, ac, (i) => i === 0); break; }
      case 'juegos': { fl(-hw + 1, hw - 1, -hd + 1, hd - 1, 0.08, C(V3.PAL.c_d8c090)); bx(-4.6, -2.4, 1, 3.2, 1.6, 1.8, C(V3.PAL.c_3d5f8a)); for (const [u, v] of [[-4.5, 1.1], [-2.5, 1.1], [-4.5, 3.1], [-2.5, 3.1]]) cil(u, v, 0.1, 3.4, C(V3.PAL.c_c08a3e)); E.hip(R(-4.8, -2.2, 0.8, 3.4), y0 + 3.4, 1, C(V3.PAL.c_9c4238), 0.1);
        { const mb = E.mb('plain'), a = P(-4.1, 1), b = P(-2.9, 1), e = P(-2.9, -2.6), f = P(-4.1, -2.6); mb.quad([a[0], y0 + 1.75, a[1]], [b[0], y0 + 1.75, b[1]], [e[0], y0 + 0.25, e[1]], [f[0], y0 + 0.25, f[1]], C(V3.PAL.c_e0b83a), 1, 1); }
        bx(1.4, 5.8, 0.9, 1.05, 2.6, 2.75, C(V3.PAL.c_3f7a5c)); for (const u of [1.4, 5.8]) { cil(u, 0.4, 0.09, 2.7, C(V3.PAL.c_3f7a5c)); cil(u, 1.6, 0.09, 2.7, C(V3.PAL.c_3f7a5c)); } for (const u of [2.6, 4.6]) { bx(u - 0.35, u + 0.35, 0.8, 1.15, 0.6, 0.68, C(V3.PAL.c_9c4238)); for (const k of [-0.3, 0.3]) bx(u + k - 0.02, u + k + 0.02, 0.95, 1, 0.68, 2.6, met); } cil(3.6, -4, 1.5, 0.35, C(V3.PAL.c_c08a3e)); vallado(0.9, C(V3.PAL.c_c08a3e)); arbol(-hw + 2.5, hd - 2.5); break; }
      case 'kiosco': { fl(-hw + 1, hw - 1, -hd + 1, hd - 1, 0.08, V3.tint('concreto', 0.2)); const p = P(0, 1); E.cyl(p[0], y0, p[1], 2.4, 2.8, C(V3.PAL.c_e9dfc8)); E.cone(p[0], y0 + 2.8, p[1], 3.4, 1.8, teja); bx(-1.1, 1.1, -1.6, -1.2, 1, 1.15, C(V3.PAL.c_7a5a3a)); for (const u of [-3.6, 3.6]) { cil(u, -3.2, 0.55, 0.75, C(V3.PAL.c_e9e2d0)); cil(u, -3.2, 0.05, 2.3, met); cil(u, -3.2, 1.4, 0.4, C(V3.PAL.c_9c4238), 0.15, 2.2); } break; }
      case 'estanque': { const p = P(0, 0), an = (r) => Array.from({ length: 22 }, (_, i) => { const a = i / 22 * 6.2832, q = P(Math.cos(a) * r * (1 + 0.1 * Math.sin(a * 3)), Math.sin(a) * r * 0.82); return q; }); E.flat(an(9.4), y0 + 0.08, C(V3.PAL.c_c9bd98)); E.flat(an(8.4), y0 + 0.12, C(V3.PAL.c_3a8fb0)); cil(0, 0, 0.5, 0.7, gris); bx(-hw + 2, -hw + 4.2, -1, -0.3, 0, 0.5, C(V3.PAL.c_7a5a3a)); arbol(hw - 2.4, hd - 2.4); arbol(-hw + 2.6, hd - 2.6); arbol(hw - 2.6, -hd + 2.6, 0.7); break; }
      case 'aerogen': for (const u of [-hw * 0.45, hw * 0.45]) { cil(u, 0, 1.1, 36, bl, 0.5); bx(u - 0.9, u + 0.9, -3, 1.8, 35.1, 36.9, C(V3.PAL.c_e6e6e2)); } break;
      case 'paneles': { fl(-hw + 1, hw - 1, -hd + 1, hd - 1, 0.07, V3.col('grava')); const n = Math.max(2, Math.floor((o.d - 8) / 5.5)), mb = E.mb('plain'); for (let i = 0; i < n; i++) { const v = -hd + 6 + i * 5.5, a = P(-hw + 3, v), b = P(hw - 3, v), e = P(hw - 3, v + 3.2), f = P(-hw + 3, v + 3.2); mb.quad([a[0], y0 + 0.7, a[1]], [b[0], y0 + 0.7, b[1]], [e[0], y0 + 2.4, e[1]], [f[0], y0 + 2.4, f[1]], C(V3.PAL.c_1f3f72), 1, 1); mb.quad([f[0], y0, f[1]], [e[0], y0, e[1]], [e[0], y0 + 2.4, e[1]], [f[0], y0 + 2.4, f[1]], C(V3.PAL.metal), 1, 1); } break; }
      case 'caldera': { const t = it.def.t || { fac: 'metal' }, r = R(-hw + 1.5, hw - 1.5, -hd + 3, hd - 9); E.block(r, y0, y0 + 14, { fac: t.fac, tint: bl, floorH: 7 }); E.base(r, y0); E.door(r, 0, 0.5, { w: 4, h: 4, col: C(V3.PAL.c_4a525a), step: false }); cil(0, hd - 5, 2, 22, C(V3.PAL.c_e9e5dc), 1.5); cil(0, hd - 5, 1.6, 18, C(t.pila ? V3.PAL.c_7a3a2a : V3.PAL.rojo), 1.1, 22); break; }
      case 'reactor': { cil(0, -hd + 11, 8.5, 18, C(V3.PAL.c_d8d6ce)); const p = P(0, -hd + 11); E.dome(p[0], y0 + 18, p[1], 8.5, C(V3.PAL.c_cfcdc5)); cil(0, hd - 11, 10, 42, C(V3.PAL.c_e2e0d8), 7); cil(0, hd - 11, 7.3, 0.8, C(V3.PAL.c_bdbab0), 7.3, 42); break; }
      case 'racks': for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) { const u = -hw + 1.2 + i * 7, v = -hd + 1.6 + k * 8.8; bx(u, u + 6, v, v + 7, 0, 3.2, C((i + k) % 2 ? V3.PAL.c_3f8f5a : V3.PAL.c_4a6a8a)); bx(u + 1, u + 5, v + 1, v + 6, 3.2, 3.6, C(V3.PAL.metal)); } break;
      case 'pozo': { const b = R(-hw + 1.4, hw - 1.4, -hd + 2, 1); ala(b, 4.2, 4.2, true); E.door(b, 0, 0.5, {}); cil(0, hd - 3.4, 2.2, 5, C(V3.PAL.c_4a79a8)); bx(-0.3, 0.3, 1, hd - 5, 0.8, 1.4, C(V3.PAL.c_6f8fb0)); break; }
      case 'tanque': { cil(0, 0, 2.3, 17, C(V3.PAL.c_d6d9dc), 2); cil(0, 0, 6, 6.5, C(V3.PAL.c_5c97c8), 6, 17); const p = P(0, 0); E.cone(p[0], y0 + 23.5, p[1], 6.4, 3, C(V3.PAL.c_d6d9dc)); break; }
      case 'clarif': for (const v of [-hd * 0.47, hd * 0.47]) { cil(0, v, 5.4, 2.6, C(V3.PAL.c_cfd2d4)); cil(0, v, 4.9, 0.2, C(V3.PAL.c_2f8fa8), 4.9, 2.6); bx(-5.2, 5.2, v - 0.25, v + 0.25, 3, 3.2, met); } break;
      case 'celda': { fl(-hw + 1, hw - 1, -hd + 1, hd - 1, 0.06, V3.col('tierraOscura')); for (const [u, v, r, h] of [[-3, 6, 12, 7], [4, -8, 10, 5]]) { const p = P(u, v); E.cone(p[0], y0, p[1], r, h, C(V3.PAL.c_6f6a5a)); } bx(-hw + 3, -hw + 7, -hd + 3, -hd + 5.4, 0.6, 2.6, C(V3.PAL.c_e0a020)); bx(-hw + 4, -hw + 6, -hd + 3.2, -hd + 5.2, 2.6, 3.8, C(V3.PAL.c_2b3a4a)); vallado(2); break; }
      case 'linea': { const r = R(-hw + 1.2, hw - 1.2, -hd + 3, 4); E.facade(r, y0, y0 + 7, 'metal', C(V3.PAL.c_cfe2d0), 7); E.base(r, y0); E.gable(r, y0 + 7, 2, C(V3.PAL.c_5a7a5a), C(V3.PAL.c_cfe2d0)); E.door(r, 0, 0.5, { w: 4, h: 4, col: C(V3.PAL.c_4a525a), step: false }); [V3.PAL.c_2a7ab0, V3.PAL.c_3d9a4a, V3.PAL.c_e0a020].forEach((k, i) => bx(-hw + 2 + i * 5, -hw + 6 + i * 5, 6, 9.4, 0, 2.4, C(k))); break; }
    }
  }
  /* vehículo aparcado: morro hacia la calle */
  function vehiculo(E, P, u, v, y, it, giro) {
    /* el modelo real se añade en _mallaMod; aquí solo se anota dónde va y hacia dónde mira */
    const ve = VEH[it.id]; if (!ve) return; const a = P(u, v), b = giro ? P(u - 1, v) : P(u, v - 1); (E.info.veh = E.info.veh || []).push({ id: { bus: 'escolar', pol: 'patrulla', bom: 'bomberos', amb: 'ambulancia', fun: 'funebre', obra: 'camion', cor: 'furgon', qn: 'camion' }[ve.t], x: a[0], z: a[1], y, r: Math.atan2(b[0] - a[0], b[1] - a[1]) });
  }

  /* ---------- cuentas ---------- */
  const CERO = { ing: 0, cap: 0, cal: 0, r: 0, prod: 0, mant: 0, esp: 0, n: 0 };
  Object.assign(S.prototype, {
    planMod(it) { return PLAN[it.id] || []; }, vehDe(it) { return VEH[it.id] || null; },
    /* suma de lo que aportan los módulos y vehículos de un servicio (vale para objetos sin módulos) */
    mod(it) {
      if (!it.mods) return CERO; if (it._mt) return it._mt; const t = { ...CERO }; for (const m of it.mods) { for (const k of ['cap', 'cal', 'r', 'prod', 'mant', 'esp', 'ing']) t[k] += m.def[k] || 0; t.n++; }
      const v = VEH[it.id]; if (v) { t.esp += v.base; const ex = Math.max(0, (it.veh || 0) - v.base); t.r += ex * v.r; t.mant += ex * v.mant; } return (it._mt = t);
    },
    /* multiplicador de producción: nivel de partidas antiguas × módulos */
    fprod(it) { return ((it.nivel || 1) > 1 ? 1.5 : 1) * (1 + this.mod(it).prod); },
    mantDe(it) { return it.def.mant * ((it.nivel || 1) > 1 ? 1.5 : 1) + this.mod(it).mant; },
    _cambioMod(it) { it._mt = null; it._d = undefined; this.modV = (this.modV || 0) + 1; this._cm = null; this._vt = null; const s = this.j.sim; this.calcular(s.pop, s.empleos); },
    /* ---------- dónde cabe: pegado a los lados o al fondo del servicio y de sus módulos ---------- */
    _pose(it, u, v, w, d) { const c = Math.cos(it.rot), s = Math.sin(it.rot); return { u, v, x: it.x + c * u - s * v, z: it.z + s * u + c * v, rot: it.rot, w, d, y0: it.y0 }; },
    sitiosMod(it, def) {
      const key = it.uid + def.id + ':' + (this.modV || 0) + ':' + this.nid + ':' + this.j.calles.version; if (this._cm && this._cm.key === key && performance.now() - this._cm.t < 1500) return this._cm.l;
      const G = 0, pz = [{ u: 0, v: 0, w: it.w, d: it.d }, ...it.mods], hw = def.w / 2, hd = def.d / 2, fr = -it.d / 2, out = [], vis = new Set(), m = this.j.mundo;
      const prueba = (u, v) => { u = Math.round(u * 10) / 10; v = Math.round(v * 10) / 10; const k = u + ',' + v; if (vis.has(k) || v - hd < fr - 0.11 || (def.calle && v - hd > fr + 0.11)) return; vis.add(k);
        for (const p of pz) if (Math.abs(u - p.u) < hw + p.w / 2 + G - 0.15 && Math.abs(v - p.v) < hd + p.d / 2 + G - 0.15) return;
        const q = this._pose(it, u, v, def.w, def.d); q.padre = it; if (this._motivo(q, {})) return; if (Math.abs(m.heightAt(q.x, q.z) - it.y0) > 5) return; out.push(q); };
      for (const p of pz) { const du = p.w / 2 + G + hw, dv = p.d / 2 + G + hd; for (const s of [-1, 1]) for (const v of [p.v - p.d / 2 + hd, p.v + p.d / 2 - hd, p.v, fr + hd]) prueba(p.u + s * du, v); for (const u of [p.u, p.u - p.w / 2 + hw, p.u + p.w / 2 - hw]) prueba(u, p.v + dv); if (p.v - p.d / 2 > fr + 1) for (const u of [p.u - p.w / 2 + hw, p.u + p.w / 2 - hw]) prueba(u, p.v - dv); }
      this._cm = { key, t: performance.now(), l: out }; return out;
    },
    _sitioCerca(it, def, h) { let b = null, bd = 1e9; for (const q of this.sitiosMod(it, def)) { const d = Math.hypot(q.x - h.x, q.z - h.z); if (d < bd) { bd = d; b = q; } } return b; },
    mostrarFantasmaMod(h, t) {
      const def = this.planMod(t.it).find((d) => d.id === t.m); if (!h || !def || !this.items.includes(t.it)) { this.ghost.visible = false; return; }
      const L = this.sitiosMod(t.it, def), sel = this._sitioCerca(t.it, def, h), m = this.j.mundo, mb = new V3.MB();
      const suelo = (q, g, k, y) => { const N = 6, p = (i, j) => { const s = this._pose(q, (i / N - 0.5) * (q.w - g), (j / N - 0.5) * (q.d - g), 0, 0); return [s.x, Math.max(m.heightAt(s.x, s.z), q.y0) + y, s.z]; }; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) mb.quad(p(i, j), p(i + 1, j), p(i + 1, j + 1), p(i, j + 1), k, 1, 1); };
      for (const q of L) if (q !== sel) suelo(q, Math.min(q.w, q.d) * 0.3, C(V3.PAL.c_2f9bff), 0.7); if (sel) suelo(sel, 0, sel.derriba ? C(V3.PAL.c_ffc24a) : C(V3.PAL.c_6ee08a), 1); 
      this.ghost.geometry.dispose(); this.ghost.geometry = mb.geometry(); this.ghost.visible = true;
    },
    colocarMod(it, mid, h) {
      const J = this.j, def = this.planMod(it).find((d) => d.id === mid); if (!def || !this.items.includes(it)) return false;
      if (it.mods.filter((m) => m.id === mid).length >= def.max) { J.aviso('Ya tiene el máximo de ' + def.n.toLowerCase()); return false; }
      const q = this._sitioCerca(it, def, h); if (!q) { J.aviso((def.calle ? 'No queda sitio con salida a la calle para ' : 'No hay terreno libre junto a este edificio para ') + def.n.toLowerCase()); return false; }
      if (!J.sim.puede(def.costo)) { J.aviso('No tienes Ⓥ suficiente (' + V3.fmtMoney(def.costo) + ')'); return false; }
      const nd = q.derriba ? q.derriba.lotes : 0; if (q.derriba) J._quitarZona(0, 0, 0, q.derriba.parcelas);
      J.sim.gasto(def.costo); V3.Sitio.nivelar(J, q, q.y0 - 0.05);
      const mo = this._crearMod(it, def, q.u, q.v); J.manz.recalc(); J.edificios.dirtyOverlay = true; this._cambioMod(it); V3.Ev && V3.Ev.emit && V3.Ev.emit('servicio', { id: it.id, cat: it.def.cat });
      J.aviso(it.def.n + ': ' + def.n.toLowerCase() + ' construido' + (nd ? ' (derribó ' + nd + ' edificio' + (nd > 1 ? 's' : '') + ')' : ''));
      J._undoPush && J._undoPush(def.n, () => { if (it.mods.includes(mo)) { const n = it.veh; this.quitarMod(mo); J.sim.devuelve(def.costo + (VEH[it.id] ? (n - it.veh) * VEH[it.id].costo * 0.5 : 0)); } }); return true;
    },
    _crearMod(it, def, u, v) {
      const J = this.j, q = this._pose(it, u, v, def.w, def.d), mo = { uid: this.nid++, id: def.id, def, ...q, padre: it, group: new T.Group() }; mo.ownerId = 1900000 + mo.uid;
      /* junto a la calle el suelo no se nivela: el módulo sube sobre un zócalo hasta quedar encima del terreno */
      { const n = Math.ceil(mo.w / 2), k = Math.ceil(mo.d / 2); for (let i = 0; i <= n; i++) for (let l = 0; l <= k; l++) { const p = this._pose(it, u + (i / n - 0.5) * mo.w, v + (l / k - 0.5) * mo.d, 0, 0); mo.y0 = Math.max(mo.y0, J.mundo.heightAt(p.x, p.z) + 0.03); } }
      V3.Sitio.talar(J, mo); J.scene.add(mo.group); it.mods.push(mo); it._mt = null; V3.Sitio.ocupar(J, mo); this._mallaMod(mo); V3.Regional.despejar(it, J); this._repintarVeh(it);
      const am = { aerogen: { m: 'eolica' }, paneles: { m: 'solar' } }[def.id]; if (am && V3.Anim) { try { V3.Anim.servicio({ ...mo, def: am, group: mo.group }, J); } catch (e) { console.error('[Vallesol] animación de módulo', e); } }
      if (V3.Anim && (def.id === 'caldera' || def.id === 'reactor')) { const g = def.id === 'caldera', p = this._pose(mo, 0, def.d / 2 - (g ? 5 : 11), 0, 0), pila = it.def.t && it.def.t.pila; V3.Anim.em.push({ rec: { it: mo }, x: p.x, y: mo.y0 + (g ? 41 : 43), z: p.z, vy: g ? 3.2 : 2.4, color: g ? (pila ? V3.PAL.c_4a4a4e : V3.PAL.c_d8d8d4) : V3.PAL.c_f6f6f6, r0: g ? 1.5 : 5, tasa: g ? 1 : 1.4 }); }
      return mo;
    },
    _mallaMod(mo, nv) {
      const J = this.j; J.arboles.removeOwner(mo.ownerId); for (const c of mo._ms || []) { mo.group.remove(c); c.geometry.dispose(); } mo._ms = [];
      const lote = { id: mo.ownerId - 1000000, semilla: mo.uid * 7919, y0: mo.y0, poly: V3.obbCorners(mo, 0) }, E = V3.Edif.ctx(lote, J.mundo, J.arboles);
      try { if (mo.y0 > mo.padre.y0 + 0.05) E.base(lote.poly, mo.y0); V3.Regional.dibujar(E, { ...mo, def: mo.padre.def, es: mo.padre.es, va: mo.padre.va }, () => { modelar(E, mo.id, mo, mo.padre, nv || 0); V3.Regional.enlazar(E, mo); }); } catch (e) { console.error('[Vallesol] módulo', mo.id, e); }
      for (const [k, mb] of Object.entries(E.mbs)) { if (mb.empty) continue; const me = new T.Mesh(mb.geometry(), k === 'plain' ? V3.mat.plain : V3.mat.facade[k]); me.castShadow = me.receiveShadow = true; mo.group.add(me); mo._ms.push(me); }
      for (const me of V3.Veh.colocar(mo.group, E.info.veh)) mo._ms.push(me); J.arboles.dirty = true;
    },
    /* los vehículos de más se ven aparcados en las cocheras */
    _repintarVeh(it) { const v = VEH[it.id]; if (!v) return; let n = Math.max(0, it.veh - v.base); for (const m of it.mods) if (m.id === 'cochera') { const k = Math.min(4, n); n -= k; if (m._nv !== k) { m._nv = k; this._mallaMod(m, k); } } },
    enMod(x, z, g) { for (const it of this.items) for (const m of it.mods) if (V3.inObb(m, x, z, g || 0)) return m; return null; },
    _soltarMod(mo) { const J = this.j; J.scene.remove(mo.group); mo.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); }); J.arboles.removeOwner(mo.ownerId); J.arboles.dirty = true; V3.Sitio.liberar(J, mo); },
    quitarMod(mo) { const it = mo.padre, v = VEH[it.id]; this._soltarMod(mo); it.mods = it.mods.filter((m) => m !== mo); V3.Regional.despejar(it, this.j); it._mt = null; if (v) { it.veh = Math.min(it.veh, this.mod(it).esp); this._repintarVeh(it); } this.j.manz.recalc(); this.j.edificios.dirtyOverlay = true; this._cambioMod(it); return true; },
    /* n = +1 compra un vehículo, −1 lo vende por la mitad */
    vehiculo(it, n) {
      const J = this.j, v = VEH[it.id]; if (!v) return false;
      if (n > 0) { if (it.veh >= this.mod(it).esp) { J.aviso('No quedan plazas de ' + v.n.toLowerCase() + ': construye una cochera'); return false; } if (!J.sim.puede(v.costo)) { J.aviso('No tienes Ⓥ suficiente (' + V3.fmtMoney(v.costo) + ')'); return false; } J.sim.gasto(v.costo); it.veh++; }
      else { if (it.veh <= v.base) return false; it.veh--; J.sim.gasto(-v.costo * 0.5); }
      it._mt = null; this._repintarVeh(it); this._cambioMod(it); return true;
    },
    modsToSave(it) { const v = VEH[it.id]; return { m: it.mods.length ? it.mods.map((m) => [m.id, m.u, m.v]) : undefined, v: v && it.veh !== v.base ? it.veh : undefined }; },
    modsFromSave(it, s) { if (Array.isArray(s.m)) for (const a of s.m) { const def = Array.isArray(a) && this.planMod(it).find((d) => d.id === a[0]); if (def && Number.isFinite(a[1]) && Number.isFinite(a[2])) this._crearMod(it, def, a[1], a[2]); } const v = VEH[it.id]; if (v && Number.isFinite(s.v)) { it._mt = null; it.veh = Math.max(v.base, Math.min(s.v, this.mod(it).esp)); it._mt = null; this._repintarVeh(it); } },
    /* ---------- panel del inspector ---------- */
    efectoMod(it, d) { const p = [], k = it.def; if (d.cap) p.push('+' + F(d.cap) + ' ' + (UNI[k.cob] || '')); if (d.prod) p.push('+' + Math.round(d.prod * 100) + ' % ' + (k.bat ? 'carga' : k.ba ? 'recogida' : 'producción')); if (d.r) p.push('+' + mas(k, d.r)); if (d.cal) p.push('+' + Math.round(d.cal * 100) + ' % calidad'); if (d.esp) p.push('+' + d.esp + ' plazas'); return p.join(' · '); },
    panelMods(it) {
      if (it.def && it.def.libre) return this.panelParque(it); const P = this.planMod(it), v = VEH[it.id]; if (!P.length) return ''; const t = this.mod(it), act = this.j.tool && this.j.tool.k === 'modulo' && this.j.tool.it === it ? this.j.tool.m : ''; let a = it.w * it.d; for (const m of it.mods) a += m.w * m.d;
      let h = '<div class="mods"><h5>Ampliar</h5>'; if (v) h += `<div class="veh"><span>${v.ic} ${v.n} <b>${it.veh}</b> / ${t.esp}</span><button data-v="-1" title="Vender uno por ${V3.fmtMoney(v.costo * 0.5)}" ${it.veh <= v.base ? 'disabled' : ''}>−</button><button data-v="1" title="${V3.fmtMoney(v.costo)} · +${mas(it.def, v.r)}" ${it.veh >= t.esp ? 'disabled' : ''}>+</button></div>` + `<p>${it.veh >= t.esp ? 'Sin plazas libres: añade una cochera.' : V3.fmtMoney(v.costo) + ' cada uno · +' + mas(it.def, v.r)}</p>`;
      h += P.map((d) => { const n = it.mods.filter((m) => m.id === d.id).length; return `<button class="mod${act === d.id ? ' act' : ''}" data-m="${d.id}" ${n >= d.max ? 'disabled' : ''}><i>${d.ic}</i><span><b>${d.n}</b> ${n}/${d.max}<br><small>${this.efectoMod(it, d)}</small></span><em>${V3.fmtMoney(d.costo)}</em></button>`; }).join('');
      return h + `<p>Terreno: ${F(a)} m²${act ? ' · Haz clic en un sitio azul junto al edificio' : ''}</p></div>`;
    },
  });
  S.MODULOS = M; S.PLAN_MOD = PLAN; S.VEHICULOS = VEH;
})();
