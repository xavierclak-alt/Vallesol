/* Vallesol v3 — servicios públicos y de la ciudad: energía, agua, basura, seguridad, educación, salud, parques y únicos.
   Se colocan junto a una vía (el frente mira a la calle), nivelan el terreno, ocupan su espacio (las parcelas y las calles los esquivan),
   cuestan dinero, tienen mantenimiento y producen o cubren: la ciudad consume energía, agua y basura, y los servicios cubren a los vecinos por distancia. */
(function () {
  'use strict';
  const SIN_VAL = { fun: 1, cor: 1, net: 1, ref: 1, cal: 1, qn: 1 }; /* coberturas que no suben por sí solas el valor del suelo */
  const T = THREE, V3 = window.V3, { WL } = V3.CFG;
  const C = (h) => new T.Color(h);
  const DEFS = [
    { id: 'eolica', cat: 'en', n: 'Eólica', ic: '🌬️', w: 34, d: 18, costo: 6000, mant: 60, en: 12, m: 'eolica' },
    { id: 'solar', cat: 'en', n: 'Solar', ic: '☀️', w: 60, d: 44, costo: 22000, mant: 120, en: 60, m: 'solar' },
    { id: 'gas', cat: 'en', n: 'Gas', ic: '🔥', w: 46, d: 34, costo: 48000, mant: 700, en: 400, m: 'termica', t: { chim: 2, tanques: 0, pila: 0, fac: 'metal' } },
    { id: 'petroleo', cat: 'en', n: 'Petróleo', ic: '🛢️', w: 50, d: 36, costo: 62000, mant: 900, en: 500, m: 'termica', t: { chim: 2, tanques: 3, pila: 0, fac: 'concreto' } },
    { id: 'carbon', cat: 'en', n: 'Carbón', ic: '⚫', w: 56, d: 40, costo: 58000, mant: 1000, en: 600, m: 'termica', t: { chim: 3, tanques: 0, pila: 1, fac: 'ladrillo' } },
    { id: 'nuclear', cat: 'en', n: 'Nuclear', ic: '☢️', w: 70, d: 56, costo: 140000, mant: 1800, en: 2000, m: 'nuclear' },
    { id: 'bateria', cat: 'en', n: 'Baterías', ic: '🔋', w: 30, d: 20, costo: 30000, mant: 150, bat: { cap: 240, rate: 60 }, m: 'bateria' },
    { id: 'bomba', cat: 'ag', n: 'Bomba', ic: '💧', w: 14, d: 14, costo: 9000, mant: 80, ag: 15000, m: 'bomba' },
    { id: 'torre', cat: 'ag', n: 'Torre de agua', ic: '🗼', w: 16, d: 16, costo: 5000, mant: 40, ag: 3000, m: 'torre' },
    { id: 'depuradora', cat: 'ag', n: 'Depuradora', ic: '♻️', w: 36, d: 28, costo: 26000, mant: 220, al: 25000, m: 'depuradora' },
    { id: 'vertedero', cat: 'ba', n: 'Vertedero', ic: '🗑️', w: 56, d: 44, costo: 14000, mant: 120, ba: 8000, m: 'vertedero' },
    { id: 'transferencia', cat: 'ba', n: 'Estación de transferencia', ic: '🚛', w: 44, d: 30, costo: 90000, mant: 900, ba: 60000, m: 'reciclaje' }, /* recoge mucha basura y la manda en camiones a un vertedero fuera de la ciudad */
    { id: 'reciclaje', cat: 'ba', n: 'Reciclaje', ic: '♻️', w: 36, d: 28, costo: 20000, mant: 180, ba: 5000, m: 'reciclaje' },
    { id: 'policia', cat: 'se', n: 'Policía', ic: '🚓', w: 26, d: 18, costo: 12000, mant: 150, cob: 'pol', r: 170, m: 'civico', c: { fac: 'ladrillo', pisos: 2, tint: V3.PAL.c_d9c0b0, acento: V3.PAL.c_2a5ea8, tipo: 'policia' } },
    { id: 'bomberos', cat: 'se', n: 'Bomberos', ic: '🚒', w: 30, d: 22, costo: 14000, mant: 170, cob: 'bom', r: 190, m: 'civico', c: { fac: 'ladrillo', pisos: 2, tint: V3.PAL.c_f0d8cc, acento: V3.PAL.rojo, tipo: 'bomberos' } },
    { id: 'primaria', cat: 'ed', n: 'Primaria', ic: '🏫', w: 40, d: 28, costo: 9000, mant: 110, cob: 'edu', r: 150, m: 'civico', c: { fac: 'estuco', pisos: 2, tint: V3.PAL.c_f4e7c4, acento: V3.PAL.c_e0a020, tipo: 'escuela' } },
    { id: 'secundaria', cat: 'ed', n: 'Secundaria', ic: '🎓', w: 48, d: 32, costo: 18000, mant: 200, cob: 'edu', r: 220, m: 'civico', c: { fac: 'ladrillo', pisos: 3, tint: V3.PAL.c_ffffff, acento: V3.PAL.c_2a7ab0, tipo: 'escuela' } },
    { id: 'universidad', cat: 'ed', n: 'Universidad (campus)', ic: '🏛️', w: 120, d: 96, costo: 120000, mant: 760, cob: 'edu', r: 420, m: 'civico', c: { fac: 'piedra', pisos: 4, tint: V3.PAL.c_ffffff, acento: V3.PAL.c_7a2a3a, tipo: 'universidad' } },
    { id: 'consultorio', cat: 'sa', n: 'Consultorio', ic: '🩺', w: 20, d: 16, costo: 7000, mant: 90, cob: 'sal', r: 130, m: 'civico', c: { fac: 'estuco', pisos: 1, tint: V3.PAL.c_ffffff, acento: V3.PAL.rojo, tipo: 'salud' } },
    { id: 'clinica', cat: 'sa', n: 'Clínica', ic: '🏥', w: 34, d: 24, costo: 24000, mant: 260, cob: 'sal', r: 230, m: 'civico', c: { fac: 'concreto', pisos: 3, tint: V3.PAL.blanco, acento: V3.PAL.rojo, tipo: 'salud' } },
    { id: 'hospital', cat: 'sa', n: 'Hospital', ic: '🏥', w: 56, d: 40, costo: 70000, mant: 650, cob: 'sal', r: 400, m: 'civico', c: { fac: 'concreto', pisos: 6, tint: V3.PAL.c_ffffff, acento: V3.PAL.rojo, tipo: 'salud' } },
    { id: 'plaza', cat: 'pa', n: 'Plaza', ic: '⛲', w: 28, d: 28, costo: 3000, mant: 20, cob: 'par', r: 90, m: 'parque', p: { tipo: 'plaza' } },
    { id: 'parque', cat: 'pa', n: 'Parque', ic: '🌳', w: 52, d: 52, costo: 9000, mant: 60, cob: 'par', r: 170, m: 'parque', p: { tipo: 'parque' } },
    { id: 'jardin', cat: 'pa', n: 'Jardín grande', ic: '🌷', w: 84, d: 64, costo: 20000, mant: 110, cob: 'par', r: 240, m: 'parque', p: { tipo: 'jardin' } },
    { id: 'parqueLibre', cat: 'pa', n: 'Parque libre', ic: '🌳', w: 40, d: 40, costo: 0, mant: 0, cob: 'par', r: 120, m: 'parqueLibre', libre: true }, /* se dibuja a mano (parques.js): tamaño, caminos y elementos propios */
    { id: 'campusLibre', cat: 'ed', n: 'Campus libre', ic: '🎓', w: 60, d: 60, costo: 0, mant: 0, cob: 'edu', r: 300, m: 'parqueLibre', libre: true, campus: true }, /* campus dibujado a mano (parques.js + campus.js) */
    { id: 'uasd', cat: 'un', n: 'UASD — Ciudad Universitaria', ic: '🎓', w: 200, d: 150, costo: 160000, mant: 1400, cob: 'edu', r: 650, m: 'uasd', unico: true },
    { id: 'ayuntamiento', cat: 'un', n: 'Ayuntamiento', ic: '🏛️', w: 44, d: 32, costo: 40000, mant: 40, cob: 'gob', r: 260, m: 'ayuntamiento', unico: true },
    { id: 'polideportivo', cat: 'un', n: 'Polideportivo', ic: '🏀', w: 72, d: 52, costo: 26000, mant: 150, m: 'estadio', desc: 'Estadio de barrio: gradas en anillo y campo. Atrae algunos visitantes; el estadio grande atrae muchos más.' },
    { id: 'estadio', cat: 'un', n: 'Estadio', ic: '🏟️', w: 90, d: 70, costo: 90000, mant: 600, m: 'estadio', unico: true },
    { id: 'torreV', cat: 'un', n: 'Torre Valletrópolis', ic: '🗼', w: 36, d: 36, costo: 120000, mant: 400, m: 'torreV', unico: true },
  ];
  const S_PARQUE = (i) => ({ w: +i.w.toFixed(2), d: +i.d.toFixed(2), pk: i.pk, poly: i.poly ? i.poly.map((q) => [+q[0].toFixed(2), +q[1].toFixed(2)]) : undefined });
  const POR_ID = {}; for (const d of DEFS) POR_ID[d.id] = d;
  const CAP = { ayuntamiento: 6000, policia: 4000, bomberos: 5000, primaria: 600, secundaria: 1000, universidad: 1200, uasd: 9000, consultorio: 600, clinica: 2500, hospital: 5000, plaza: 800, parque: 2500, jardin: 6000, parqueLibre: 0, campusLibre: 0 };
  const COB = { pol: 'Policía', bom: 'Bomberos', edu: 'Educación', sal: 'Salud', par: 'Parques', cul: 'Cultura', gob: 'Gobierno', fun: 'Funerario' };
  const fmt = (n) => Math.round(n).toLocaleString('es');
  function descripcion(d) {
    if (d.neg) return d.desc + ' Permiso y terreno: ' + V3.fmtMoney(d.costo) + '.';
    const p = [V3.fmtMoney(d.costo), 'mantenimiento Ⓥ ' + fmt(d.mant) + '/día']; if (d.ind) return d.desc + ' ' + p.join(' · ') + ' · ' + d.ind.emp + ' empleos'; if (d.tumbas) p.push(fmt(d.tumbas) + ' tumbas'); if (d.crem) p.push(d.crem + ' cremaciones al día');
    if (d.en) p.push('produce ' + (d.quema || d.hidro || d.geo ? 'hasta ' : '') + fmt(d.en) + ' MW'); if (d.al) p.push('trata ' + fmt(d.al) + ' m³/día de aguas negras'); if (d.ag) p.push('suministra ' + fmt(d.ag) + ' m³/día'); if (d.ba) p.push('recoge ' + fmt(d.ba) + ' kg/día');
    if (d.bat) p.push('almacena ' + fmt(d.bat.cap) + ' MWh y entrega hasta ' + fmt(d.bat.rate) + ' MW en déficit'); if (d.cob) p.push('llega en ' + V3.Alcance.texto(d) + ' (~' + V3.Alcance.lejos(d) + ')'); if (d.unico) p.push('solo uno por ciudad');
    return p.join(' · ');
  }
  const MATS = (k) => (k === 'plain' ? V3.mat.plain : V3.mat.facade[k]);
  const circ = (cx, cz, r, n, a0) => { const o = []; for (let i = 0; i < n; i++) { const a = (a0 || 0) + (i / n) * Math.PI * 2; o.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return o; };

  /* ---------- modelos (coordenadas locales: u a lo largo de la calle, v hacia adentro; el frente está en v = -d/2) ---------- */
  function modelar(E, def, S) {
    if (def.rs && !S.sub && S.w === def.w && S.d === def.d) return V3.Reales.dibujar(E, def, S, modelar); /* edificio de tamaño real dentro de un terreno mayor (reales.js) */
    const { x, z, rot, w, d } = S, cs = Math.cos(rot), sn = Math.sin(rot), y0 = E.y0, mb = E.mb('plain');
    const P = (u, v) => [x + cs * u - sn * v, z + sn * u + cs * v];
    const R = (u0, u1, v0, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
    const hw = w / 2, hd = d / 2, gris = V3.col('concreto'), met = V3.col('metal'), asf = V3.col('asfalto'), pas = V3.tint('hojaClara', -0.1);
    const quad3 = (a, b, c2, d2, col) => mb.quad(a, b, c2, d2, col, 1, 1);
    const cil = (u, v, r, h, col, rt, yy) => { const p = P(u, v); E.cyl(p[0], yy == null ? y0 : yy, p[1], r, h, col, rt); };
    /* puerta con entrada a nivel (E.door) + zona de ascenso accesible 2,4 × 1,5 m azul con símbolo junto a la puerta (ADA 503) */
    const puerta = (poly) => { try { const c = E.door(poly, 0, 0.5, {}), dr = E.puertas[E.puertas.length - 1]; if (c && dr && !E.alzado) { const tx = dr.nz, tz = -dr.nx, pt = (u, v) => [dr.x + tx * u + dr.nx * v, dr.z + tz * u + dr.nz * v]; E.flat([pt(2.2, 0.9), pt(4.6, 0.9), pt(4.6, 2.4), pt(2.2, 2.4)], E.y0 + 0.09, C(V3.PAL.c_2f6fd0)); E.flat([pt(3.3, 1.3), pt(3.5, 1.3), pt(3.5, 2.0), pt(3.3, 2.0)], E.y0 + 0.1, C(V3.PAL.c_ffffff)); } } catch (e) { /* sin puerta */ } };
    const civ = def.m === 'civico' || def.m === 'ayuntamiento', fy = civ ? V3.clamp(d * 0.28, 5, 12) : 0, blanco = C(V3.PAL.blanco);
    const arbolEn = (u, v, sc) => { const p = P(u, v); E.tree(p[0], p[1], sc || 0.9); };
    if (S.sub && !civ && def.m !== 'parque') { /* el terreno lo pone reales.js */ } else if (!(civ || def.m === 'estadio' || def.m === 'eolica' || def.m === 'parque')) V3.Suelos.plano(E, R(-hw, hw, -hd, hd), y0 + 0.04, V3.tint('concreto', -0.1), V3.Suelos.PATIO, { m: P(0, 0), t: [cs, sn], n: [-sn, cs] }); else E.flat(R(-hw, hw, -hd, hd), y0 + 0.04, civ || def.m === 'estadio' || def.m === 'eolica' ? V3.tint('hojaClara', -0.05) : def.m === 'parque' ? pas : V3.tint('grava', 0.05)); /* terreno del predio */
    const parqueo = (u0, u1, v0, v1) => { E.flat(R(u0, u1, v0, v1), y0 + 0.08, asf); for (let u = u0 + 1.4; u < u1 - 0.5; u += 2.7) E.flat(R(u - 0.06, u + 0.06, v0 + 0.5, v1 - 0.5), y0 + 0.1, blanco); };
    const cerca = (u0, v0, u1, v1) => { const a = P(u0, v0), b = P(u1, v1), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * 0.07, nz = dx / l * 0.07; E.box([[a[0] - nx, a[1] - nz], [b[0] - nx, b[1] - nz], [b[0] + nx, b[1] + nz], [a[0] + nx, a[1] + nz]], y0, y0 + 2.2, C(V3.PAL.c_9aa2a8)); };
    const vallaIndustrial = () => { cerca(-hw + 0.8, -hd + 0.8, -5, -hd + 0.8); cerca(5, -hd + 0.8, hw - 0.8, -hd + 0.8); cerca(hw - 0.8, -hd + 0.8, hw - 0.8, hd - 0.8); cerca(hw - 0.8, hd - 0.8, -hw + 0.8, hd - 0.8); cerca(-hw + 0.8, hd - 0.8, -hw + 0.8, -hd + 0.8); E.flat(R(-4.5, 4.5, -hd, -hd + 3), y0 + 0.09, asf); };
    const torreElectrica = (u, v) => { for (const [du, dv] of [[-1.2, -1.2], [1.2, -1.2], [-1.2, 1.2], [1.2, 1.2]]) cil(u + du, v + dv, 0.22, 26, C(V3.PAL.metal), 0.12); E.box(R(u - 4.5, u + 4.5, v - 0.25, v + 0.25), y0 + 22.5, y0 + 23, C(V3.PAL.metal)); E.box(R(u - 3.2, u + 3.2, v - 0.25, v + 0.25), y0 + 18, y0 + 18.5, C(V3.PAL.metal)); };
    if (civ) { if (def.m !== 'ayuntamiento' && (!S.reg || fy > 8)) parqueo(-hw + 3, hw - 3, -hd + 1, -hd + fy - (S.reg ? 3.6 : 1.3)); E.flat(R(-1.3, 1.3, -hd, -hd + fy), y0 + 0.11, V3.tint('concreto', 0.3)); for (const [u, v] of def.c && def.c.tipo === 'universidad' ? [] : [[-hw + 3, -hd + fy + 3], [hw - 3, -hd + fy + 3], [-hw + 3, hd - 4], [hw - 3, hd - 4], [0, hd - 2.5]]) arbolEn(u, v, 0.95); }
    if (['termica', 'nuclear', 'vertedero', 'reciclaje', 'depuradora', 'bomba'].includes(def.m) && !S.sub) vallaIndustrial();
    switch (def.m) {
      case 'eolica': {
        if (w > 40) { /* aerogenerador de tamaño real: buje a 90 m y rotor de 100 m */
          E.flat(R(-hw + 2, hw - 2, -hd, hd - 4), y0 + 0.07, V3.col('grava')); cil(0, 2, 6.5, 0.6, gris); cil(0, 2, 2.3, 88, C(V3.PAL.blanco), 1.4, y0 + 0.5); E.box(R(-2, 2, -3, 8.5), y0 + 88, y0 + 92, C(V3.PAL.c_e6e6e2)); E.box(R(-0.6, 0.6, -0.5, -0.2), y0 + 0.6, y0 + 3, C(V3.PAL.c_5a626a)); E.box(R(hw - 11, hw - 5, 4, 8), y0, y0 + 2.8, C(V3.PAL.c_7f9a80)); break;
        }
        for (const u of [-hw * 0.45, hw * 0.45]) {
          cil(u, 0, 1.1, 36, C(V3.PAL.blanco), 0.5); const hubY = y0 + 36, hp = P(u, -1.6); E.box(R(u - 0.9, u + 0.9, -1.6 - 1.4, 1.8), hubY - 0.9, hubY + 0.9, C(V3.PAL.c_e6e6e2));
          /* las aspas giran: V3.Anim las crea como objetos móviles */
        }
        E.box(R(-hw * 0.9, -hw * 0.5, -3, 3), y0, y0 + 2.4, gris); break;
      }
      case 'solar': {
        E.flat(R(-hw + 1, hw - 1, -hd + 1, hd - 1), y0 + 0.07, V3.col('grava'));
        const filas = Math.max(2, Math.floor((d - 8) / 5.5));
        for (let i = 0; i < filas; i++) { const v = -hd + 6 + i * 5.5, a = P(-hw + 3, v), b = P(hw - 3, v), c2 = P(hw - 3, v + 3.2), d2 = P(-hw + 3, v + 3.2);
          quad3([a[0], y0 + 0.7, a[1]], [b[0], y0 + 0.7, b[1]], [c2[0], y0 + 2.4, c2[1]], [d2[0], y0 + 2.4, d2[1]], C(V3.PAL.c_1f3f72)); quad3([a[0], y0 + 0.7, a[1]], [b[0], y0 + 0.7, b[1]], [b[0], y0, b[1]], [a[0], y0, a[1]], C(V3.PAL.metal));
          for (let k = 1; k < 8; k++) { const t = k / 8, p0 = [a[0] + (b[0] - a[0]) * t, y0 + 0.72, a[1] + (b[1] - a[1]) * t], p1 = [d2[0] + (c2[0] - d2[0]) * t, y0 + 2.42, d2[1] + (c2[1] - d2[1]) * t]; quad3(p0, [p0[0] + 0.12, p0[1], p0[2]], [p1[0] + 0.12, p1[1], p1[2]], p1, C(V3.PAL.c_b8c4d6)); } }
        E.box(R(hw - 9, hw - 3, -hd + 1, -hd + 5), y0, y0 + 3, gris); break;
      }
      case 'termica': {
        const t = def.t, fr = R(-hw + 3, hw - 3, -hd + 4, -hd + 4 + d * 0.38); E.block(fr, y0, y0 + 13, { fac: t.fac, tint: C(V3.PAL.c_ffffff), floorH: 6.5, parapeto: false }); puerta(fr);
        E.block(R(-hw * 0.5, hw * 0.4, -hd + d * 0.42, hd - 4), y0, y0 + 20, { fac: 'metal', tint: C(V3.PAL.c_ffffff), floorH: 10, parapeto: false });
        for (let i = 0; i < t.chim; i++) { const u = -hw * 0.55 + (i + 0.5) * (hw * 1.1 / t.chim), v = hd - 7; cil(u, v, 2.0, 22, C(V3.PAL.c_e9e5dc), 1.5); cil(u, v, 1.6, 14, C(t.pila ? V3.PAL.c_7a3a2a : V3.PAL.rojo), 1.2, y0 + 22); cil(u, v, 1.15, 6, C(V3.PAL.blanco), 1.0, y0 + 36); }
        for (let i = 0; i < t.tanques; i++) cil(-hw + 8 + i * 11, -hd + d * 0.3 + 11, 4.6, 8.5, C(V3.PAL.c_dcdcd6), 4.4);
        if (t.pila) for (let i = 0; i < 2; i++) { const p = P(hw - 11, hd - 9 - i * 12); E.cone(p[0], y0, p[1], 8, 7, C(V3.PAL.c_26262a)); }
        torreElectrica(hw * 0.78, hd - 4); torreElectrica(-hw * 0.78, hd - 4);
        if (!t.pila && !t.tanques) for (let i = 0; i < 2; i++) E.box(R(hw - 16, hw - 5, -hd + 6 + i * 9, -hd + 12 + i * 9), y0, y0 + 6, C(V3.PAL.c_b9c0c8)); break;
      }
      case 'nuclear': {
        const sala = R(-hw + 4, hw * 0.1, -hd + 5, -hd + 24); E.block(sala, y0, y0 + 16, { fac: 'concreto', tint: C(V3.PAL.c_ffffff), floorH: 8, parapeto: false }); puerta(sala);
        const p = P(hw * 0.45, -hd + 14); const hc = S.sub ? 13 : 20; E.cyl(p[0], y0, p[1], 10, hc, C(V3.PAL.c_d8d6ce)); E.dome(p[0], y0 + hc, p[1], 10, C(V3.PAL.c_cfcdc5));
        for (const u of [-hw * 0.45, hw * 0.05]) { const q = P(u, hd - 15); E.cyl(q[0], y0, q[1], 11, 46, C(V3.PAL.c_e2e0d8), 7.5); E.cyl(q[0], y0 + 46, q[1], 7.9, 0.8, C(V3.PAL.c_bdbab0), 7.9); }
        E.box(R(hw * 0.2, hw - 4, 4, 14), y0, y0 + 5, gris); torreElectrica(hw - 6, hd - 4); break;
      }
      case 'bateria': {
        const nu = Math.max(2, Math.round((w - 4) / 6.5)), nv = Math.max(1, Math.round((d - 4) / 8)), cu = (w - 4) / nu, cv = (d - 4) / nv;
        for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) { const u0 = -hw + 2 + i * cu, v0 = -hd + 2 + k * cv; E.box(R(u0, u0 + cu - 1, v0, v0 + cv - 1.2), y0, y0 + 3.2, C((i + k) % 2 ? V3.PAL.c_3f8f5a : V3.PAL.c_4a6a8a)); E.box(R(u0 + 1, u0 + cu - 2, v0 + 1, v0 + cv - 2.2), y0 + 3.2, y0 + 3.6, C(V3.PAL.metal)); }
        break;
      }
      case 'bomba': {
        const b = R(-hw + 2, hw - 2, -hd + 2, 1); E.block(b, y0, y0 + 4.4, { fac: 'concreto', tint: C(V3.PAL.c_ffffff), floorH: 4.4, roof: C(V3.PAL.c_5a6a78) }); puerta(b);
        cil(hw - 4, hd - 4, 2.2, 5.5, C(V3.PAL.c_4a79a8), 2.2); cil(-hw + 4, hd - 4, 0.8, 7, C(V3.PAL.metal)); E.box(R(-hw + 2, hw - 2, 1.5, 3), y0, y0 + 0.9, C(V3.PAL.c_6f8fb0)); break;
      }
      case 'torre': {
        cil(0, 0, 2.3, 17, C(V3.PAL.c_d6d9dc), 2.0); cil(0, 0, 6.4, 6.5, C(V3.PAL.c_5c97c8), 6.4, y0 + 17); { const pt = P(0, 0); E.cone(pt[0], y0 + 23.5, pt[1], 6.8, 3, C(V3.PAL.c_d6d9dc)); } E.box(R(-4, 4, -hd + 1, -hd + 5), y0, y0 + 2.6, gris);
        for (const [u, v] of [[-hw + 1.2, -hd + 1.2], [hw - 1.2, -hd + 1.2], [-hw + 1.2, hd - 1.2], [hw - 1.2, hd - 1.2]]) cil(u, v, 0.15, 1.6, C(V3.PAL.metal)); break;
      }
      case 'depuradora': {
        const b = R(-hw + 3, -hw + 17, -hd + 3, -hd + 13); E.block(b, y0, y0 + 6, { fac: 'concreto', tint: C(V3.PAL.c_ffffff), floorH: 6, roof: C(V3.PAL.c_4a79a8) }); puerta(b);
        for (let i = 0; i < 3; i++) { const u = -hw * 0.1 + i * 9.5 - 4, v = hd - 9.5; cil(u, v, 4.6, 2.6, C(V3.PAL.c_cfd2d4), 4.6); cil(u, v, 4.1, 0.2, C(V3.PAL.c_2f8fa8), 4.1, y0 + 2.6); }
        for (let i = 0; i < 2; i++) cil(-hw + 8 + i * 9.5, hd - 9, 4.6, 2.6, C(V3.PAL.c_cfd2d4), 4.6), cil(-hw + 8 + i * 9.5, hd - 9, 4.1, 0.2, C(V3.PAL.c_3a8f6a), 4.1, y0 + 2.6); break;
      }
      case 'vertedero': {
        E.flat(R(-hw + 1, hw - 1, -hd + 1, hd - 1), y0 + 0.06, V3.col('tierraOscura'));
        for (const [u, v, r, h] of [[-hw * 0.25, hd * 0.2, 17, 9], [hw * 0.3, hd * 0.1, 14, 7], [0, hd * 0.55, 11, 5.5]]) { const p = P(u, v); E.cone(p[0], y0, p[1], r, h, C(V3.PAL.c_6f6a5a)); }
        const sh = R(-hw + 3, -hw + 17, -hd + 3, -hd + 11); E.block(sh, y0, y0 + 4, { fac: 'metal', tint: C(V3.PAL.c_ffffff), floorH: 4, roof: C(V3.PAL.c_5a6068) }); puerta(sh); break;
      }
      case 'reciclaje': {
        const b = R(-hw + 3, hw - 3, -hd + 3, 4); E.block(b, y0, y0 + 8, { fac: 'metal', tint: C(V3.PAL.c_cfe2d0), floorH: 8, roof: C(V3.PAL.c_5a7a5a) }); puerta(b);
        [V3.PAL.c_2a7ab0, V3.PAL.c_3d9a4a, V3.PAL.c_e0a020, V3.PAL.rojo].forEach((c, i) => E.box(R(-hw + 4 + i * 6, -hw + 8.5 + i * 6, 7, 11), y0, y0 + 2.6, C(c))); break;
      }
      case 'uasd': V3.Campus.uasd({ E, P, R, hw, hd, y0, blanco, met, gris }); break;
      case 'civico': {
        const c = def.c, fh = 3.6, H = c.pisos * fh, tint = C(c.tint), ac = C(c.acento), fac = R(-hw + 2, hw - 2, -hd + fy, hd - 3), dd = d - fy - 3;
        if (c.tipo === 'universidad' && w >= 110 && d >= 88) { V3.Campus.dibujar({ E, P, R, hw, hd, y0, blanco, met, gris }); break; }
        if (S.reg && c.tipo === 'escuela' && V3.Regional.planta(E, def, S, { P, R, y0, hw, hd, fy, puerta })) break;
        if (c.tipo === 'escuela' || c.tipo === 'universidad') {
          const ala = R(-hw + 2, hw - 2, -hd + fy, -hd + fy + dd * 0.4); const teja = C(c.tipo === 'escuela' ? V3.PAL.c_4f8580 : V3.PAL.c_7a5548), ala2 = (p) => { E.facade(p, y0, y0 + H, c.fac, tint, fh); E.hip(p, y0 + H, 2.6, teja); }; ala2(ala); puerta(ala);
          { const p = R(-3.6, 3.6, -hd + fy - 2.4, -hd + fy + 0.6); E.gable([p[1], p[2], p[3], p[0]], y0 + 4.2, 1.7, teja, tint); for (const u of [-3.2, 3.2]) cil(u, -hd + fy - 2.1, 0.28, 4.2, blanco); } /* pórtico de entrada */
          ala2(R(-hw + 2, -hw + 2 + w * 0.22, -hd + fy + dd * 0.3, hd - 3)); ala2(R(hw - 2 - w * 0.22, hw - 2, -hd + fy + dd * 0.3, hd - 3));
          E.flat(R(-hw + 2 + w * 0.22, hw - 2 - w * 0.22, -hd + fy + dd * 0.4, hd - 3), y0 + 0.08, C(c.tipo === 'escuela' ? V3.PAL.c_d0764a : V3.PAL.c_7fae5a)); if (c.tipo === 'escuela') { const u0 = -hw + 2 + w * 0.22 + 1, u1 = hw - 2 - w * 0.22 - 1, v0 = -hd + fy + dd * 0.4 + 1, v1 = hd - 4; for (const [a, b, e, f2] of [[u0, u1, v0, v0 + 0.12], [u0, u1, v1 - 0.12, v1], [u0, u0 + 0.12, v0, v1], [u1 - 0.12, u1, v0, v1], [(u0 + u1) / 2 - 0.06, (u0 + u1) / 2 + 0.06, v0, v1]]) E.flat(R(a, b, e, f2), y0 + 0.1, blanco); }
          if (c.tipo === 'universidad') { const p = P(0, -hd + fy + dd * 0.2); E.cyl(p[0], y0 + H, p[1], 5, 6, C(V3.PAL.c_e6dccb)); E.dome(p[0], y0 + H + 6, p[1], 5, C(V3.PAL.c_5c97c8)); }
        } else {
          E.block(fac, y0, y0 + H, { fac: c.fac, tint, floorH: fh, azotea: c.tipo !== 'salud' }); puerta(fac);
          if (c.tipo === 'salud') { const dr = E.puertas[E.puertas.length - 1]; if (dr) { const tx = dr.nz, tz = -dr.nx, pt = (u, v) => [dr.x + tx * u + dr.nx * v, dr.z + tz * u + dr.nz * v]; E.flat([pt(-9, 0.5), pt(-3.5, 0.5), pt(-3.5, 6), pt(-9, 6)], E.y0 + 0.08, C(V3.PAL.c_c9333a)); E.flat([pt(-9, 0.5), pt(-3.5, 0.5), pt(-3.5, 1), pt(-9, 1)], E.y0 + 0.09, C(V3.PAL.c_ffffff)); E.box([pt(-9.2, 0.4), pt(-3.3, 0.4), pt(-3.3, 6.2), pt(-9.2, 6.2)], y0 + 4.2, y0 + 4.5, C(V3.PAL.c_dadde0)); } } /* bahía de ambulancias cubierta, 5,5 × 5,5 m, junto a la entrada (urgencias) */
                    if (c.tipo === 'salud') E.block(R(-hw + 4, hw * 0.45, hd * 0.42, hd - 4), y0 + H, y0 + H + fh * 2, { fac: c.fac, tint, floorH: fh }); /* torre de hospitalización retranqueada */
          else if (c.pisos > 1) E.block(R(-hw * 0.72, hw * 0.3, -hd + fy + 2.5, hd * 0.05), y0 + H, y0 + H + fh, { fac: c.fac, tint, floorH: fh });
        }
        if (c.tipo !== 'escuela' && c.tipo !== 'universidad' && !(c.sub && c.pisos === 1) && c.sub !== 'cuartel') for (let i = 0; i < 3; i++) E.box(R(-hw * 0.5 + i * hw * 0.5 - 1.4, -hw * 0.5 + i * hw * 0.5 + 1.4, hd * 0.2 - 1, hd * 0.2 + 1), y0 + H + 0.9, y0 + H + 2.1, C(V3.PAL.c_b8bec4)); /* equipos de azotea */
        /* acento de color en el frente y detalle propio */
        if (c.tipo !== 'escuela' && c.tipo !== 'universidad') { const a0 = P(-hw + 2, -hd + fy - 0.42), a1 = P(hw - 2, -hd + fy - 0.42); quad3([a0[0], y0 + H - 0.2, a0[1]], [a1[0], y0 + H - 0.2, a1[1]], [a1[0], y0 + H + 0.9, a1[1]], [a0[0], y0 + H + 0.9, a0[1]], ac); }
        if (c.tipo === 'salud') { E.box(R(-2.6, 2.6, -0.7, 0.7), y0 + H + 1, y0 + H + 1.4, ac); E.box(R(-0.7, 0.7, -2.6, 2.6), y0 + H + 1, y0 + H + 1.4, ac); E.box(R(-6, 6, -hd + fy - 4.5, -hd + fy + 0.2), y0 + 3.4, y0 + 3.7, gris); for (const u of [-5.5, 5.5]) cil(u, -hd + fy - 4.2, 0.2, 3.4, gris); const hp = P(hw * 0.35, 0); E.flat(circ(hp[0], hp[1], 4.2, 16), y0 + H + 0.12, C(V3.PAL.c_3a4a58)); E.box(R(hw * 0.35 - 2, hw * 0.35 - 1.5, -1.8, 1.8), y0 + H + 0.12, y0 + H + 0.2, blanco); E.box(R(hw * 0.35 + 1.5, hw * 0.35 + 2, -1.8, 1.8), y0 + H + 0.12, y0 + H + 0.2, blanco); E.box(R(hw * 0.35 - 2, hw * 0.35 + 2, -0.25, 0.25), y0 + H + 0.12, y0 + H + 0.2, blanco); }
        if (c.tipo === 'bomberos') { const np = c.ptas || 3, a0 = c.sub === 'reten' ? 9 : 5, an = (w - 5 - a0) / np; for (let i = 0; i < np; i++) E.box(R(-hw + a0 + i * an, -hw + a0 + i * an + an - 1.4, -hd + fy - 0.4, -hd + fy + 0.2), y0, y0 + 3.6, ac); if (!c.sub) cil(hw - 5, 0, 1.8, H + 7, C(V3.PAL.c_d8d2c4), 1.5); }
        if (c.tipo === 'policia') { cil(hw * 0.5, 0, 0.18, H + 6, C(V3.PAL.metal)); E.box(R(-hw * 0.3, hw * 0.3, -hd + fy - 0.5, -hd + fy), y0 + 2.4, y0 + 3.1, ac); }
        if (c.tipo === 'escuela' || c.tipo === 'universidad') { cil(0, -hd + 1.4, 0.16, 7, C(V3.PAL.metal)); }
        if (c.sub) V3.Seg.dibuja(c.sub, { E, P, R, y0, hw, hd, fy, H, ac });
        else if (S.reg) V3.Regional.adorno(E, def, S, { P, R, y0, hw, hd, fy });
        break;
      }
      case 'parque': {
        V3.parqueLugar(E, def, { P, R, y0, hw, hd, w, d, x: P(0, 0)[0], z: P(0, 0)[1] }); /* verdelugar.js */
        break;
      }
      case 'ayuntamiento': {
        if (S.reg && V3.Regional.planta(E, def, S, { P, R, y0, hw, hd, fy, puerta })) break;
        const b = R(-hw + 3, hw - 3, -hd + fy, hd - 3); E.block(b, y0, y0 + 14, { fac: 'piedra', tint: C(V3.PAL.c_ffffff), floorH: 4.6 }); puerta(b);
        for (let i = 0; i < 6; i++) cil(-hw + 8 + i * ((w - 16) / 5), -hd + fy - 1.2, 0.9, 9, C(V3.PAL.c_efe9da)); E.box(R(-hw + 6, hw - 6, -hd + fy - 2.8, -hd + fy + 0.2), y0 + 9, y0 + 10, C(V3.PAL.c_d8d2c0)); E.box(R(-hw + 5, hw - 5, -hd + fy - 2.8, -hd + fy - 1.8), y0, y0 + 0.5, C(V3.PAL.c_d8d2c0));
        const p = P(0, 0); E.cyl(p[0], y0 + 14, p[1], 6, 4, C(V3.PAL.c_e6dccb)); E.dome(p[0], y0 + 18, p[1], 6, C(V3.PAL.c_4a8f8a)); cil(0, 0, 0.15, 8, C(V3.PAL.metal), 0.15, y0 + 23); break;
      }
      case 'estadio': {
        if (def.id === 'polideportivo') { /* pabellón cubierto (bóveda de chapa, lucernario y portada de vidrio) con cancha exterior cercada, medidas de un polideportivo municipal */
          const bx = (a0, a1, v0, v1, y1, y2, k) => E.box(R(a0, a1, v0, v1), y0 + y1, y0 + y2, k), cc = (k) => C(k);
          E.flat(R(-hw + 1, hw - 1, -hd + 1, hd - 1), y0 + 0.06, V3.tint('concreto', 0.05));
          const h0 = -hw + 3, h1 = hw - 27, v0 = -hd + 9, v1 = hd - 4, cuerpo = R(h0, h1, v0, v1); E.plainWalls(cuerpo, y0, y0 + 9, cc(V3.PAL.c_e4e0d6)); bx(h0 - 0.06, h1 + 0.06, v0 - 0.06, v1 + 0.06, 0, 1.5, cc(V3.PAL.metal)); bx(h0 - 0.06, h1 + 0.06, v0 - 0.06, v1 + 0.06, 7.2, 8.0, cc(V3.PAL.c_2a5aa0)); for (let u = h0 + 4; u < h1 - 3; u += 7) bx(u, u + 0.35, v0 - 0.1, v1 + 0.1, 1.5, 7.2, cc(V3.PAL.c_cfcac0));
          V3.Boveda(E, P, h0 - 0.4, h1 + 0.4, v0 - 0.4, v1 + 0.4, y0 + 9, 7.5, cc(V3.PAL.c_b7c0c8), 14); bx(h0 + 4, h1 - 4, (v0 + v1) / 2 - 1.4, (v0 + v1) / 2 + 1.4, 16.2, 16.9, cc(V3.PAL.c_4a7a9a)); for (const u of [h0 + 8, (h0 + h1) / 2, h1 - 8]) bx(u, u + 0.3, v0 - 0.3, v1 + 0.3, 9, 9.3, cc(V3.PAL.c_8a949c));
          bx(h0 + 2, h1 - 2, v0 - 0.15, v0 + 0.05, 4.5, 8.2, cc(V3.PAL.c_2a3a4a)); /* franja de ventanas altas */
          const ent = R(-hw + 12, -hw + 32, -hd + 3.5, v0 + 0.4); E.block(ent, y0, y0 + 4.6, { fac: 'vidrio', tint: cc(V3.PAL.c_bfd8e8), floorH: 4.6, roof: cc(V3.PAL.c_d8dce0) }); try { E.door(ent, 0, 0.5, { porche: true }); } catch (e) { /* sin puerta */ } bx(-hw + 10, -hw + 34, -hd + 1, -hd + 6, 4.7, 5.0, cc(V3.PAL.blanco)); for (const u of [-hw + 10.5, -hw + 33.5]) bx(u, u + 0.4, -hd + 1, -hd + 1.4, 0, 4.7, cc(V3.PAL.c_6a727a));
          bx(-hw + 14, -hw + 30, v0 - 0.3, v0 + 0.1, 6.5, 8.4, cc(V3.PAL.c_2a5aa0));
          /* cancha exterior: piso de color, líneas, aros, cerca y reflectores */
          const c0 = hw - 24, c1 = hw - 3, w0 = -hd + 10, w1 = hd - 5; E.flat(R(c0, c1, w0, w1), y0 + 0.12, cc(V3.PAL.c_b5543a)); E.flat(R(c0 + 1.5, c1 - 1.5, w0 + 2, w1 - 2), y0 + 0.14, cc(V3.PAL.c_3a6a9a));
          const ln = (a0, a1, v00, v11) => E.flat(R(a0, a1, v00, v11), y0 + 0.16, blanco), mu = (c0 + c1) / 2, mv = (w0 + w1) / 2; ln(c0 + 1.5, c1 - 1.5, mv - 0.08, mv + 0.08); ln(c0 + 1.5, c0 + 1.65, w0 + 2, w1 - 2); ln(c1 - 1.65, c1 - 1.5, w0 + 2, w1 - 2); ln(c0 + 1.5, c1 - 1.5, w0 + 2, w0 + 2.15); ln(c0 + 1.5, c1 - 1.5, w1 - 2.15, w1 - 2);
          for (const sg of [-1, 1]) { const vv = sg < 0 ? w0 + 3 : w1 - 3; bx(mu - 0.06, mu + 0.06, vv - 0.06, vv + 0.06, 0, 3.0, cc(V3.PAL.c_6a727a)); bx(mu - 0.9, mu + 0.9, vv + sg * 0.1 - 0.05, vv + sg * 0.1 + 0.05, 2.9, 3.9, cc(V3.PAL.blanco)); bx(mu - 0.25, mu + 0.25, vv + sg * 0.15, vv + sg * 0.55, 2.95, 3.0, cc(V3.PAL.c_d8661c)); }
          for (const [a0, a1, b0, b1] of [[c0, c1, w0, w0 + 0.1], [c0, c1, w1 - 0.1, w1], [c0, c0 + 0.1, w0, w1], [c1 - 0.1, c1, w0, w1]]) bx(a0, a1, b0, b1, 0, 3.2, cc(V3.PAL.c_7a828a));
          for (const [u, v] of [[c0 - 0.5, w0 + 3], [c0 - 0.5, w1 - 3], [c1 + 0.2, mv]]) { cil(u, v, 0.18, 10, C(V3.PAL.metal), 0.14); bx(u - 1.2, u + 1.2, v - 0.6, v + 0.6, 10, 10.5, cc(V3.PAL.c_3a4048)); bx(u - 1.0, u + 1.0, v - 0.5, v + 0.5, 9.9, 10, cc(V3.PAL.c_fff1c8)); }
          /* costillas de la bóveda, paneles solares, equipos, marcador, banderas, gradas, estacionamiento con coches y bicicletero */
          
          bx(h1 - 14, h1 - 3, v0 - 0.4, v0 - 0.1, 5.6, 8.0, cc(V3.PAL.c_15181c)); for (let i = 0; i < 8; i++) bx(h1 - 13 + i * 1.3, h1 - 12.2 + i * 1.3, v0 - 0.5, v0 - 0.4, 6.2 + (i % 3) * 0.3, 7.4, cc(V3.PAL.c_e04a2a));
          for (let i = 0; i < 3; i++) { const u = -hw + 10 + i * 8; cil(u, -hd + 8.2, 0.1, 8.2, C(V3.PAL.metal), 0.08); bx(u + 0.1, u + 1.9, -hd + 8.1, -hd + 8.25, 5.6 + i * 0.1, 8.0, cc([V3.PAL.rojo, V3.PAL.c_2a5aa0, V3.PAL.c_e0b030][i])); }
          bx(c0 + 2, c1 - 2, w1 - 1.6, w1 - 0.3, 0, 0.5, cc(V3.PAL.c_9a9ea2)); bx(c0 + 2, c1 - 2, w1 - 0.9, w1 - 0.3, 0.5, 1.0, cc(V3.PAL.c_9a9ea2)); bx(c0 + 2, c1 - 2, w1 - 0.6, w1 - 0.3, 1.0, 1.5, cc(V3.PAL.c_b8bec4));
          V3.Reales.parqueo(E, P, -hw + 36, c0 - 1, -hd + 1.5, -hd + 8); /* parqueo común: las plazas las llena la simulación con autos reales */
          for (let i = 0; i < 5; i++) bx(-hw + 2 + i * 1.0, -hw + 2.1 + i * 1.0, -hd + 2, -hd + 4.2, 0, 0.9, cc(V3.PAL.c_6a727a)); bx(-hw + 2, -hw + 6.1, -hd + 2, -hd + 2.1, 0.8, 0.9, cc(V3.PAL.c_6a727a));
          for (const [u, v] of [[-hw + 4, -hd + 6], [hw - 2.5, -hd + 6], [-hw + 36, -hd + 9.5]]) { const q = P(u, v); E.tree(q[0], q[1], 0.9); }
          break; }
        if (w > 150) { /* campo reglamentario de 105 × 68 m con gradas en anillo y cubierta */
          const n = 48, an = (rx, rz) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a); return P(Math.sign(c) * Math.sqrt(Math.abs(c)) * rx, Math.sign(s) * Math.sqrt(Math.abs(s)) * rz); }), H = 24;
          const aro = (a, b, h0, h1, c) => { for (let i = 0; i < n; i++) { const j = (i + 1) % n; quad3([a[i][0], y0 + h0, a[i][1]], [a[j][0], y0 + h0, a[j][1]], [b[j][0], y0 + h1, b[j][1]], [b[i][0], y0 + h1, b[i][1]], c); } };
          const o = an(hw - 6, hd - 6), g3 = an(hw - 8, hd - 8), g2 = an(hw - 21, hd - 21), g1 = an(hw - 22, hd - 22), g0 = an(61, 41.5), te = an(hw - 24, hd - 24), oc = an(hw - 5, hd - 5), ac = C(V3.PAL.c_a04a3a), gr2 = C(V3.PAL.c_7a8691);
          E.flat(R(-hw + 1, hw - 1, -hd + 1, hd - 1), y0 + 0.06, V3.tint('concreto', 0.05)); E.facade(o, y0, y0 + H, 'concreto', C(V3.PAL.c_e8e6e0), 6); aro(o, g3, H, H, gris);
          for (let k = 0; k < 6; k++) { const a = an(hw - 8 - k * 2.17, hd - 8 - k * 2.17), b = an(hw - 8 - (k + 1) * 2.17, hd - 8 - (k + 1) * 2.17); aro(a, b, H - k * 1.6, H - (k + 1) * 1.6 + 0.4, k % 2 ? gr2 : C(V3.PAL.c_8a96a1)); } aro(g2, g1, H - 9.4, H - 11, C(V3.PAL.c_c9ccc8));
          for (let k = 0; k < 6; k++) { const q = (t) => an((hw - 22) + (61 - hw + 22) * t, (hd - 22) + (41.5 - hd + 22) * t); aro(q(k / 6), q((k + 1) / 6), 12 - k * 1.8, 12 - (k + 1) * 1.8 + 0.4, k % 2 ? ac : C(V3.PAL.c_b55a48)); }
          aro(oc, te, H + 5, H + 7.5, C(V3.PAL.c_eef0ee)); aro(te, oc, H + 7.1, H + 4.6, C(V3.PAL.c_b8bec4)); for (let i = 0; i < n; i += 2) { const q = oc[i]; E.cyl(q[0], y0, q[1], 0.5, H + 5, C(V3.PAL.c_d8dadc)); }
          E.flat(g0, y0 + 0.2, C(V3.PAL.c_3f9a44)); for (let i = 0; i < 10; i += 2) E.flat(R(-52.5 + i * 10.5, -42 + i * 10.5, -34, 34), y0 + 0.24, C(V3.PAL.c_4aa84e));
          const li = (a, b, c, e) => E.flat(R(a, b, c, e), y0 + 0.28, blanco), rec = (a, b, c, e) => { li(a, b, c, c + 0.15); li(a, b, e - 0.15, e); li(a, a + 0.15, c, e); li(b - 0.15, b, c, e); };
          rec(-52.5, 52.5, -34, 34); li(-0.08, 0.08, -34, 34); for (const s of [-1, 1]) { rec(Math.min(s * 52.5, s * 36), Math.max(s * 52.5, s * 36), -20.15, 20.15); rec(Math.min(s * 52.5, s * 47), Math.max(s * 52.5, s * 47), -9.16, 9.16); for (const t of [-3.66, 3.66]) cil(s * 52.6, t, 0.08, 2.44, blanco); E.box(R(s * 52.6 - 0.07, s * 52.6 + 0.07, -3.7, 3.7), y0 + 2.4, y0 + 2.52, blanco); }
          for (let i = 0; i < 28; i++) { const t = (k) => { const a = k / 28 * 6.2832; return [Math.cos(a), Math.sin(a)]; }, a = t(i), b = t(i + 1); E.flat([P(a[0] * 9, a[1] * 9), P(a[0] * 9.15, a[1] * 9.15), P(b[0] * 9.15, b[1] * 9.15), P(b[0] * 9, b[1] * 9)], y0 + 0.28, blanco); }
          for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { cil(u * (hw - 5), v * (hd - 5), 0.8, 42, C(V3.PAL.metal), 0.5); E.box(R(u * (hw - 5) - 3.5, u * (hw - 5) + 3.5, v * (hd - 5) - 0.4, v * (hd - 5) + 0.4), y0 + 40, y0 + 45, C(V3.PAL.c_f4f4ea)); for (let k = 0; k < 3; k++) arbolEn(u * (hw - 12 - k * 8), v * (hd - 3), 0.9); }
          puerta(R(-9, 9, -hd + 4.5, -hd + 7)); break;
        }
        const n = 18, mk = (r, k) => circ(x, z, r, n, 0), ex = hw, ez = hd;
        const ell = (rx, rz) => { const o = []; for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2, u = Math.cos(a) * rx, v = Math.sin(a) * rz; o.push(P(u, v)); } return o; };
        const outer = ell(ex - 2, ez - 2), mid = ell(ex * 0.8, ez * 0.8), inner = ell(ex * 0.56, ez * 0.56), campo = ell(ex * 0.5, ez * 0.5);
        E.facade(outer, y0, y0 + 16, 'concreto', C(V3.PAL.c_e8e6e0), 5.3);
        for (const [a, b2, h0, h1, col] of [[outer, mid, 16, 11, V3.PAL.c_7a8691], [mid, inner, 11, 5, V3.PAL.c_a04a3a]]) for (let i = 0; i < n; i++) { const j2 = (i + 1) % n; quad3([a[i][0], y0 + h0, a[i][1]], [a[j2][0], y0 + h0, a[j2][1]], [b2[j2][0], y0 + h1, b2[j2][1]], [b2[i][0], y0 + h1, b2[i][1]], C(col)); }
        for (let i = 0; i < n; i++) { const j2 = (i + 1) % n; quad3([inner[i][0], y0 + 5, inner[i][1]], [inner[j2][0], y0 + 5, inner[j2][1]], [campo[j2][0], y0 + 0.4, campo[j2][1]], [campo[i][0], y0 + 0.4, campo[i][1]], C(V3.PAL.c_8f98a0)); }
        E.flat(campo, y0 + 0.4, C(V3.PAL.c_3f9a44)); for (const u of [-ex * 0.92, ex * 0.92]) for (const v of [-ez * 0.92, ez * 0.92]) cil(u, v, 0.5, 26, C(V3.PAL.metal)); break;
      }
      case 'torreV': {
        const b = R(-hw + 5, hw - 5, -hd + 5, hd - 5); E.block(b, y0, y0 + 14, { fac: 'vidrio', tint: C(V3.PAL.vidrioAzul), floorH: 4 }); puerta(b);
        const t1 = R(-9, 9, -9, 9); E.block(t1, y0 + 14, y0 + 82, { fac: 'vidrio', tint: C(V3.PAL.vidrioAzul), floorH: 3.8, parapeto: false }); E.block(R(-6, 6, -6, 6), y0 + 82, y0 + 120, { fac: 'vidrio', tint: C(V3.PAL.c_8fd0e8), floorH: 3.8, parapeto: false });
        const p = P(0, 0); E.cone(p[0], y0 + 120, p[1], 3.5, 22, C(V3.PAL.c_dfe7ec)); break;
      }
      default: if (V3.ModelosServ && V3.ModelosServ[def.m]) V3.ModelosServ[def.m](E, def, S, { P, R, y0, mb }); else if (V3.Civicos && V3.Civicos.modelar) V3.Civicos.modelar(E, def, S, { P, R, y0, mb }); break;
    }
  }

  class Servicios {
    constructor(j) {
      this.j = j; this.items = []; this.nid = 1; this.res = this._vacio();
      this.ghost = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthTest: false, side: T.DoubleSide })); this.ghost.renderOrder = 28; this.ghost.frustumCulled = false; this.ghost.visible = false; j.scene.add(this.ghost);
      this.ghostInfo = null;
    }
    _vacio() { return { en: { prod: 0, dem: 0 }, ag: { prod: 0, dem: 0 }, ba: { prod: 0, dem: 0 }, al: { prod: 0, dem: 0 }, compra: { en: 0, ag: 0, al: 0 }, cobCompra: 0, cob: {}, mant: 0, ingreso: 0 }; }
    static items(cat) { return DEFS.filter((d) => d.cat === cat && !d.libre).map((d) => ({ id: d.id, icon: d.ic, nombre: d.n, desc: descripcion(d), tool: { k: 'servicio', s: d.id } })); }
    def(id) { return POR_ID[id]; }
    /* ---------- colocación: junto a una vía, con el frente hacia la calle ---------- */
    colocacion(x, z, def) {
      const J = this.j, C = J.calles, m = J.mundo, w = def.w, d = def.d;
      const near = C.cercano(x, z, 110, (c) => c.cls === 'via' && !c.nivel && !V3.esCallejon(c));
      if (!near) return { ok: false, razon: 'Debe estar junto a una calle', x, z, rot: 0, w, d, y0: m.heightAt(x, z) + 0.2 };
      const p = near.p, ch = near.ch, ln = [-p.tz, p.tx], lado = ((x - p.x) * ln[0] + (z - p.z) * ln[1]) >= 0 ? 1 : -1, rot = lado > 0 ? Math.atan2(p.tz, p.tx) : Math.atan2(-p.tz, -p.tx), vx = lado * ln[0], vz = lado * ln[1];
      const mk = (extra) => { const off = ch.hw + 0.8 + d / 2 + extra; return { x: p.x + vx * off, z: p.z + vz * off, rot, w, d }; };
      let S = null, razon = '';
      for (let extra = 0; extra <= (def.hidro ? 70 : 5); extra += def.hidro ? 2 : 1) { S = mk(extra); razon = this._motivo(S, def); if (!razon) break; if (razon !== 'Hay una calle encima' && !(def.hidro && S._orilla)) break; } /* la represa baja hasta la orilla */
      const ty = p.y, hc = m.heightAt(S.x, S.z); S.y0 = (Math.abs(ty - hc) > 4 ? hc : ty) + 0.2;
      S.ok = !razon; S.razon = razon; S.def = def; return S;
    }
    _motivo(S, def) {
      const J = this.j, m = J.mundo, C = J.calles; const cs = Math.cos(S.rot), sn = Math.sin(S.rot); let hmin = 1e9, hmax = -1e9;
      const P = (u, v) => [S.x + cs * u - sn * v, S.z + sn * u + cs * v];
      for (let u = -S.w / 2; u <= S.w / 2 + 0.01; u += S.w / 4) for (let v = -S.d / 2; v <= S.d / 2 + 0.01; v += S.d / 4) { const q = P(u, v), h = m.heightAt(q[0], q[1]); hmin = Math.min(hmin, h); hmax = Math.max(hmax, h); if (q[0] < 4 || q[1] < 4 || q[0] > V3.CFG.SZ - 4 || q[1] > V3.CFG.SZ - 4) return 'Fuera del mapa'; if (!m.propia(q[0], q[1])) return 'Terreno sin comprar'; }
      if (def.hidro) { /* represa: el frente en tierra y la parte de atrás ya en el agua */ let ag = 0, tt = 0, fr = 0, h0 = 1e9, h1 = -1e9; for (let u = -S.w / 2; u <= S.w / 2 + 0.01; u += S.w / 4) for (let v = -S.d / 2; v <= S.d / 2 + 0.01; v += S.d / 4) { const q = P(u, v), h = m.heightAt(q[0], q[1]); tt++; if (h < WL + 0.3) { ag++; if (v < -S.d / 2 + 1) fr++; } else { h0 = Math.min(h0, h); h1 = Math.max(h1, h); } }
        S._orilla = !fr && ag < tt * 0.2; if (fr || S._orilla || ag > tt * 0.7) return 'La represa va en la orilla de un río, cerca de una calle'; if (h1 - h0 > 9) return 'Terreno demasiado empinado';
      } else if (def.costero) { /* puerto: el frente en tierra, el muelle sobre el agua */
        let ag = 0, tt = 0, fr = true, hl = [1e9, -1e9]; for (let u = -S.w / 2; u <= S.w / 2 + 0.01; u += S.w / 4) for (let v = -S.d / 2; v <= S.d / 2 + 0.01; v += S.d / 4) { const q = P(u, v), h = m.heightAt(q[0], q[1]); tt++; if (h < WL + 0.5) { ag++; if (v < -S.d / 2 + 1) fr = false; } else { hl[0] = Math.min(hl[0], h); hl[1] = Math.max(hl[1], h); } }
        if (!fr || ag < tt * 0.25 || ag > tt * 0.6) return 'El puerto va en la costa: el frente en tierra junto a una calle y el muelle sobre el agua'; if (hl[1] - hl[0] > 6) return 'Terreno demasiado empinado';
      } else { if (hmin < WL + 0.5) return 'No se puede construir en el agua';
      if (hmax - hmin > 6 + Math.max(0, Math.max(S.w, S.d) - 60) * 0.03) return 'Terreno demasiado empinado'; }
      const pu = S.w / Math.ceil(S.w / 3), pv = S.d / Math.ceil(S.d / 3); /* pasos exactos: las cuatro esquinas también se comprueban */
      for (let u = -S.w / 2; u <= S.w / 2 + 0.01; u += pu) for (let v = -S.d / 2; v <= S.d / 2 + 0.01; v += pv) { const q = P(u, v); if (C.holgura(q[0], q[1]) < -0.2) return 'Hay una calle encima'; }
      for (const o of this.items) { if (o !== S.padre && V3.obbOverlap(S, o, 1.2)) return 'Choca con otro servicio'; for (const q of o.mods) if (V3.obbOverlap(S, q, o === S.padre ? -0.1 : 1.2)) return 'Choca con otro servicio'; }
      /* los servicios y edificios únicos derriban los edificios y zonas que haya debajo */
      const ps = new Set(); let nl = 0;
      for (const l of J.edificios.lotes.values()) { if (!l.poly) continue; let hit = V3.inObb(S, l.cx, l.cz, 2); if (!hit) for (const q of l.poly) if (V3.inObb(S, q[0], q[1], 0.5)) { hit = true; break; } if (hit) { nl++; for (const p of l.parcelas) ps.add(p); } }
      for (const q of J.manz.parcelas) if ((q.estado !== 'vacio' || q.zona > 0) && V3.inObb(S, q.cx, q.cz, 1)) ps.add(q);
      S.derriba = ps.size ? { parcelas: [...ps], lotes: nl } : null;
      if (def.unico && this.items.some((i) => i.id === def.id)) return 'Solo se permite uno';
      if (def.hidro) return V3.Plantas.sitio(J, S);
      return '';
    }
    /* ---------- vista previa ---------- */
    mostrarFantasma(h, def, Sx) {
      if (!h || !def) { this.ocultarFantasma(); return; }
      const S = Sx || this.colocacion(h.x, h.z, def); this.ghostInfo = S; const J = this.j, m = J.mundo, mb = new V3.MB(), col = S.ok ? (S.derriba ? C(V3.PAL.c_ffc24a) : C(V3.PAL.c_6ee08a)) : C(V3.PAL.c_ff6a5a), cs = Math.cos(S.rot), sn = Math.sin(S.rot);
      const P = (u, v) => { const x = S.x + cs * u - sn * v, z = S.z + sn * u + cs * v; return [x, m.heightAt(x, z) + 0.9, z]; };
      const hw = S.w / 2, hd = S.d / 2, N = 8;
      for (let i = 0; i < N; i++) for (let j2 = 0; j2 < N; j2++) mb.quad(P(-hw + S.w * i / N, -hd + S.d * j2 / N), P(-hw + S.w * (i + 1) / N, -hd + S.d * j2 / N), P(-hw + S.w * (i + 1) / N, -hd + S.d * (j2 + 1) / N), P(-hw + S.w * i / N, -hd + S.d * (j2 + 1) / N), col, 1, 1);
      if (S.L) { const q = (u, v) => { const x = S.x + cs * u - sn * v, z = S.z + sn * u + cs * v; return [x, Math.max(m.heightAt(x, z), WL) + 6, z]; }; mb.quad(q(9, hd), q(21, hd), q(21, hd + S.L), q(9, hd + S.L), col, 1, 1); if (S.ac > 1) mb.quad(P(-3, -hd - S.ac), P(3, -hd - S.ac), P(3, -hd), P(-3, -hd), col, 1, 1); } /* muro y acceso de la represa */
      const bor = C(V3.PAL.c_ffffff), ln = (a, b) => { const A = P(a[0], a[1]), B = P(b[0], b[1]); mb.quad([A[0], A[1] + 0.3, A[2]], [B[0], B[1] + 0.3, B[2]], [B[0], B[1] + 1.6, B[2]], [A[0], A[1] + 1.6, A[2]], bor, 1, 1); };
      ln([-hw, -hd], [hw, -hd]); ln([hw, -hd], [hw, hd]); ln([hw, hd], [-hw, hd]); ln([-hw, hd], [-hw, -hd]);
      if (def.cob) { const u = S.ok && this.alcanceEn(S.x, S.z, def); if (u) this.pintaTiempo(u.a); else this.quitaTiempo(); } else if (def.r && S.ok) { const n = 48; for (let i = 0; i < n; i++) { const a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, q = (a, r) => { const x = S.x + Math.cos(a) * r, z = S.z + Math.sin(a) * r; return [x, m.heightAt(x, z) + 0.8, z]; }; mb.quad(q(a0, def.r - 0.7), q(a1, def.r - 0.7), q(a1, def.r), q(a0, def.r), C(V3.PAL.c_9fd8ff), 1, 1); } }
      this.ghost.geometry.dispose(); this.ghost.geometry = mb.geometry(); this.ghost.visible = true;
    }
    /* vista de cobertura: manchas con degradado por las vías alcanzadas (alcance real por calle, cae con la distancia y la saturación) */
    vistaSiguiente() { const ORD = [null, 'pol', 'bom', 'edu', 'sal', 'par', 'cul', 'gob', 'fun', 'cor', 'net', 'ref', 'cal', 'qn', 'en', 'ag', 'al', 'tr', 'cont', 'ruido', 'val', 'soc', 'cri', 'rec', 'desg', 'lim']; this.vista = ORD[(ORD.indexOf(this.vista || null) + 1) % ORD.length]; this._vistaMalla(); return this.vista; }
    _vistaMalla() {
      const J = this.j; if (this.vistaMesh) { J.scene.remove(this.vistaMesh); this.vistaMesh.geometry.dispose(); this.vistaMesh = null; }
      if (!this.vista) return; this._grafo();
      if (['en', 'ag', 'al', 'tr', 'desg', 'lim'].includes(this.vista)) { /* flujo de la red: verde = abastecida, rojo = falta */
        const pos = [], col = [], idx = [], m = J.mundo, k = this.vista, CS = this.CS || new Map();
        const vi = k === 'tr' || k === 'desg' || k === 'lim', PT = vi ? [] : this.G.pt; if (vi) for (const ch of J.calles.chains) if (ch.tp.carriles > 0) for (const p of ch.pts) if (!p.tunel) PT.push({ x: p.x, z: p.z, ra: k === 'desg' ? (ch.ds == null ? -1 : 1 - Math.min(1, ch.ds * 1.15)) : k === 'lim' ? Math.max(0, Math.min(1, 1 - ((ch.vl || V3.Calzada.nominal(ch)) - 30) / 80)) : ch._rat == null ? -1 : 1 - Math.min(1, ch._rat) }); /* tráfico: también autopistas y rampas */
        PT.forEach((q, n) => { let ra; if (vi) ra = q.ra; else { const o = CS.get(this.G.comp[n]); ra = o && (o[k].dem > 0 || o[k].prod > 0) ? o[k].ratio : -1; } const b = pos.length / 3; const c = ra < 0 ? [0.55, 0.55, 0.6] : [1 - ra * 0.8, 0.25 + 0.6 * ra, 0.25];
          pos.push(q.x, Math.max(m.heightAt(q.x, q.z), V3.CFG.WL) + 1.1, q.z); col.push(c[0], c[1], c[2], 0.6); for (let a2 = 0; a2 < 6; a2++) { const ang = a2 / 6 * Math.PI * 2, x = q.x + Math.cos(ang) * 14, z = q.z + Math.sin(ang) * 14; pos.push(x, Math.max(m.heightAt(x, z), V3.CFG.WL) + 1.1, z); col.push(c[0], c[1], c[2], 0.15); } for (let a2 = 0; a2 < 6; a2++) idx.push(b, b + 1 + a2, b + 1 + (a2 + 1) % 6); });
        if (!idx.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 4)); g.setIndex(idx);
        this.vistaMesh = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: T.DoubleSide, fog: false })); this.vistaMesh.renderOrder = 5; this.vistaMesh.frustumCulled = false; J.scene.add(this.vistaMesh); return;
      }
      if (this.vista === 'val' || this.vista === 'soc' || this.vista === 'com' || this.vista === 'cri') { /* mapas de datos: cada edificio se pinta con su valor del suelo / su movilidad social (rojo = bajo, verde = alto) */
        const pos = [], col = [], idx = [], m = J.mundo, emp = Math.min(1, (J.sim.empleos || 0) / Math.max(1, J.sim.pop || 1));
        for (const l of J.edificios.lotes.values()) {
          if (!l.poly || l.poly.length < 3 || (l.estado !== 'listo' && l.estado !== 'obra')) continue; let v;
          if (this.vista === 'com') { if (!l.info || !l.info.pop) continue; v = 0; for (const s of this.items) if (s.id === this.vistaNeg && s.abierto !== false) v = Math.max(v, 1 - Math.hypot(l.cx - s.x, l.cz - s.z) / s.def.r); v = Math.min(1, v * 1.6); }
          else if (this.vista === 'cri') { if (l.cri == null) continue; v = 1 - l.cri / 0.7; } else if (this.vista === 'val') v = l.vivo != null ? l.vivo : (l.valor != null ? l.valor : 0.5); else { if (!l.info || l.info.zona !== 1) continue; v = l.mov != null ? l.mov : V3.movilidad(l, emp); }
          v = Math.max(0, Math.min(1, v)); const y = (l.y0 != null ? l.y0 : m.heightAt(l.cx, l.cz)) + ((l.info && l.info.h) || 6) + 0.6, b = pos.length / 3;
          for (const q of l.poly) { pos.push(q[0], y, q[1]); col.push(0.9 * Math.min(1, 2 * (1 - v)), 0.85 * Math.min(1, 2 * v), 0.03, 0.82); } for (let i = 1; i + 1 < l.poly.length; i++) idx.push(b, b + i, b + i + 1);
        }
        if (!idx.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 4)); g.setIndex(idx);
        this.vistaMesh = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, fog: false })); this.vistaMesh.renderOrder = 5; this.vistaMesh.frustumCulled = false; J.scene.add(this.vistaMesh); return;
      }
      if (this.vista === 'cont' || this.vista === 'ruido' || this.vista === 'rec') { const am = J.ambiente, ge = this.vista === 'rec' ? V3.Ind.capa(J, V3.Ind.ver) : am && am.malla(this.vista); if (!ge) return; this.vistaMesh = new T.Mesh(ge, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: T.DoubleSide, fog: false })); this.vistaMesh.renderOrder = 5; this.vistaMesh.frustumCulled = false; J.scene.add(this.vistaMesh); return; }
      const COL = { pol: [0.29, 0.5, 0.88], bom: [0.88, 0.33, 0.23], edu: [0.88, 0.76, 0.23], sal: [0.88, 0.29, 0.6], par: [0.29, 0.82, 0.42], cul: [0.72, 0.36, 0.86], gob: [0.9, 0.66, 0.24], fun: [0.62, 0.62, 0.78], cor: [0.95, 0.76, 0.12], net: [0.18, 0.72, 0.9], ref: [0.35, 0.6, 0.95], cal: [0.95, 0.5, 0.2], qn: [0.6, 0.85, 1] }[this.vista], pos = [], col = [], idx = [], m = J.mundo, NS = 8, RD = 30;
      const acc = new Map(); /* nodo -> mejor intensidad */
      for (const it of this.items) { if (it.def.cob !== this.vista) continue; const a = this._alcance(it); if (!a) continue; const dz = V3.Distr.de(J, it); a.cada(22, (n, t) => { if (dz && J.ambiente.distritoEn(this.G.pt[n].x, this.G.pt[n].z) !== dz) return; const w = this._caida(t, a.R) * this._plaza(it, t / a.R); if (w > (acc.get(n) || 0)) acc.set(n, w); }); }
      for (const [n, w] of acc) { const q = this.G.pt[n], b = pos.length / 3; if (w < 0.03) continue;
        pos.push(q.x, Math.max(m.heightAt(q.x, q.z), V3.CFG.WL) + 1.1, q.z); col.push(COL[0], COL[1], COL[2], 0.5 * w);
        for (let a2 = 0; a2 < NS; a2++) { const ang = a2 / NS * Math.PI * 2, x = q.x + Math.cos(ang) * RD, z = q.z + Math.sin(ang) * RD; pos.push(x, Math.max(m.heightAt(x, z), V3.CFG.WL) + 1.1, z); col.push(COL[0], COL[1], COL[2], 0); }
        for (let a2 = 0; a2 < NS; a2++) idx.push(b, b + 1 + a2, b + 1 + (a2 + 1) % NS); }
      /* tejados: verde = el servicio llega, rojo = no llega */
      for (const l of J.edificios.lotes.values()) { if (!l.poly || l.poly.length < 3 || !l.info || l.estado !== 'listo') continue; const v = Math.max(0, Math.min(1, ((l.srv && l.srv[this.vista]) || 0) * 1.7)), y = (l.y0 != null ? l.y0 : m.heightAt(l.cx, l.cz)) + (l.info.h || 6) + 0.6, b = pos.length / 3; for (const q of l.poly) { pos.push(q[0], y, q[1]); col.push(0.9 * Math.min(1, 2 * (1 - v)), 0.85 * Math.min(1, 2 * v), 0.03, 0.75); } for (let i = 1; i + 1 < l.poly.length; i++) idx.push(b, b + i, b + i + 1); }
      if (!idx.length) return;
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 4)); g.setIndex(idx);
      this.vistaMesh = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3, side: T.DoubleSide, fog: false })); this.vistaMesh.renderOrder = 5; this.vistaMesh.frustumCulled = false; J.scene.add(this.vistaMesh);
    }
    ocultarFantasma() { this.ghost.visible = false; if (this.ghostInfo) this.quitaTiempo(); this.ghostInfo = null; }
    /* ---------- construir / demoler ---------- */
    colocar(x, z, id) {
      const J = this.j, def = POR_ID[id]; if (!def) return false;
      const S = this.colocacion(x, z, def); if (!S.ok) { J.aviso(S.razon || 'No se puede construir aquí'); return false; }
      const pr = V3.Premios.tiene(J, id), costo = V3.Premios.costo(J, def); if (!J.sim.puede(costo)) { J.aviso('No tienes Ⓥ suficiente (' + V3.fmtMoney(costo) + ')'); return false; }
      const foto = J._foto(costo); let nd = 0; if (S.derriba) { nd = S.derriba.lotes; J._quitarZona(0, 0, 0, S.derriba.parcelas); }
      J.sim.gasto(costo); this._nivelar(S, def);
      const it = this._crear({ id, x: S.x, z: S.z, rot: S.rot, y0: S.y0, L: S.L, ac: S.ac }); J.manz.recalc(); J.edificios.dirtyOverlay = true; J.aviso(def.n + ' construido' + (this.planMod(it).length ? ' · tócalo para ampliarlo' : '') + (nd ? ' (derribó ' + nd + ' edificio' + (nd > 1 ? 's' : '') + ')' : (S.derriba ? ' (quitó la zona)' : ''))); J._obraServicio(def.n, foto, it);
      if (pr) { /* regalo: se gasta al colocarlo y vuelve si se deshace; el siguiente ya costaría, así que se suelta la herramienta */ const u = J.undo[J.undo.length - 1], f = u.fn; V3.Premios.suma(J, id, -1); u.fn = () => { const h = this.items.includes(it); f(); if (h) V3.Premios.suma(J, id, 1); }; if (!V3.Premios.tiene(J, id)) J.setTool(null); }
      return true;
    }
    _nivelar(S, def) { const m = this.j.mundo; if (def && def.costero) { const c = Math.cos(S.rot), s = Math.sin(S.rot), q = S.d / 4; m.levelObb({ x: S.x + s * q, z: S.z - c * q, rot: S.rot, w: S.w + 2, d: S.d * 0.5 + 2 }, S.y0 - 0.05, 2.5); } else { m.levelObb({ x: S.x, z: S.z, rot: S.rot, w: S.w + 2, d: S.d + 2 }, S.y0 - 0.05, 2.5);
      if (def && (def.cat === 'in' || def.cat === 'fu' || S.w > 60)) { /* terrenos grandes en ladera: se aplana también la casilla de alrededor para que la cuesta no tape el patio, sin tocar calles ni edificios vecinos */
        const J = this.j, p0 = m.protegido; m.protegido = (x, z) => (p0 && p0(x, z)) || !!J._loteEn(x, z) || !!this.en(x, z, 2); try { m.levelObb({ x: S.x, z: S.z, rot: S.rot, w: S.w + 18, d: S.d + 18 }, S.y0 - 0.05, 8); } finally { m.protegido = p0; } }
      if (S.w > 60) { const p0 = m.protegido; m.protegido = null; try { m.levelObb({ x: S.x, z: S.z, rot: S.rot, w: S.w, d: S.d }, S.y0 - 0.05, 5, true); } finally { m.protegido = p0; } } /* con un frente largo la calle puede subir: su borde no debe tapar el parqueo */
      /* entre dos terrenos pegados con alturas algo distintas manda el más bajo: así la tierra no asoma sobre el piso de ninguno */
      const al = Math.hypot(S.w, S.d) / 2; for (const o of this.items) if (o !== S.padre && Math.hypot(o.x - S.x, o.z - S.z) < al + Math.hypot(o.w, o.d) / 2 + 16 && V3.obbOverlap(S, o, 9)) for (const q of [o, S]) m.levelObb({ x: q.x, z: q.z, rot: q.rot, w: q.w, d: q.d }, q.y0 - 0.05, 8, true); } }
    _crear(s) {
      if (POR_ID[s.id] && POR_ID[s.id].libre) return this._crearParque(s);
      const J = this.j, def = POR_ID[s.id], it = { uid: this.nid++, id: s.id, def, es: s.es, va: Number.isFinite(s.va) ? s.va : V3.Regional.azar(def, s.x, s.z), x: s.x, z: s.z, rot: s.rot, w: s.W || def.w, d: s.D || def.d, y0: s.y0, group: new T.Group(), mods: [], veh: this.vehDe(s) ? this.vehDe(s).base : 0 }; if (def.hidro) { it.L = s.L || 60; it.ac = s.ac || 0; }
      V3.Sitio.talar(J, it); /* las copas grandes no deben tapar el servicio */
      const lote = { id: 900000 + it.uid, y0: s.y0, poly: V3.obbCorners(it, 0) }, E = (def.neg || def.pieza) && !def.imp ? V3.Edif.pieza(def.neg || def.pieza, { ...lote, y0: s.y0 + 0.22, x: it.x, z: it.z, rot: it.rot, w: it.w, d: it.d, md: it.w === def.w0 ? null : def.md }, J.mundo, J.arboles) : V3.Edif.ctx(lote, J.mundo, J.arboles);
      try { if ((!def.neg && !def.pieza) || def.imp) { V3.Regional.dibujar(E, it, () => modelar(E, def, it)); it.cu = V3.Regional.cuerpos(E, it); } } catch (e) { console.error('[Vallesol] modelo de servicio', def.id, e); }
      if (E.info && Array.isArray(E.info.plazas)) it.plazas = E.info.plazas; it.puertas = E.puertas || [];
      if (E.info && Array.isArray(E.info.veh)) V3.Veh.colocar(it.group, E.info.veh); /* vehículos fijos del modelo (aviones, camiones…) */
      for (const [k, mb] of Object.entries(E.mbs)) { if (mb.empty) continue; const me = new T.Mesh(mb.geometry(), MATS(k)); me.castShadow = me.receiveShadow = true; it.group.add(me); }
      J.scene.add(it.group); try { V3.Anim && V3.Anim.servicio(it, J); } catch (e) { console.error('[Vallesol] animación de servicio', def.id, e); } it.ownerId = 1000000 + lote.id; this.items.push(it); V3.Sitio.ocupar(J, it); return it;
    }
    en(x, z, g) { g = g == null ? 1 : g; for (const it of this.items) { if (V3.inObb(it, x, z, g)) return it; for (const m of it.mods) if (V3.inObb(m, x, z, g)) return it; } return null; }
    demoler(it) {
      const J = this.j; for (const m of it.mods) this._soltarMod(m); it.mods = []; J.scene.remove(it.group); it.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      J.arboles.removeOwner(it.ownerId); J.arboles.dirty = true;
      this.items = this.items.filter((o) => o !== it); V3.Sitio.liberar(J, it);
      J.manz.recalc(); J.edificios.dirtyOverlay = true; return true;
    }
    limpiar() { this.apagon = 0; for (const it of [...this.items]) { this.j.scene.remove(it.group); for (const m of it.mods) this.j.scene.remove(m.group); } this.items = []; this._cm = null; this._L = null; this.tarifas = { en: 100, ag: 100, ba: 100, pk: 100 }; this.felicidad = null; this.G = null; this.presupuesto = { se: 1, ed: 1, sa: 1, pa: 1, cu: 1, go: 1, ba: 1, cl: 1, tr: 1 }; this.vista = null; this._vistaMalla(); }
    toSave() { return this.items.map((i) => ({ i: i.id, x: +i.x.toFixed(2), z: +i.z.toFixed(2), r: +i.rot.toFixed(4), y: +i.y0.toFixed(2), W: i.def.w0 && i.w !== i.def.w0 ? i.w : undefined, D: i.def.w0 && i.w !== i.def.w0 ? i.d : undefined, es: i.es || undefined, va: V3.Regional.vale(i.def) ? i.va : undefined, n: i.nivel > 1 ? i.nivel : undefined, ...(i.pk ? S_PARQUE(i) : {}), c: i.carga ? +i.carga.toFixed(1) : undefined, tu: i.tum ? +i.tum.toFixed(1) : undefined, L: i.L, ac: i.ac || undefined, di: i.dis || undefined, ...this.modsToSave(i) })); }
    fromSave(a) { if (!Array.isArray(a)) return; for (const s of a) { if (s && POR_ID[s.i] && Number.isFinite(s.x) && Number.isFinite(s.z)) { try { const it = this._crear({ id: s.i, x: s.x, z: s.z, rot: s.r || 0, es: s.es, va: s.va, y0: Number.isFinite(s.y) ? s.y : this.j.mundo.heightAt(s.x, s.z) + 0.2, w: s.w, d: s.d, W: s.W || POR_ID[s.i].w0, D: s.D || POR_ID[s.i].d0, /* sin medida guardada = de antes de reales.js: conserva su tamaño */ pk: s.pk, poly: s.poly, L: Number.isFinite(s.L) ? s.L : undefined, ac: Number.isFinite(s.ac) ? s.ac : undefined }); if (s.n > 1) it.nivel = s.n; this.modsFromSave(it, s); if (s.c) it.carga = s.c; if (Number.isFinite(s.tu)) it.tum = s.tu; if (s.di >= 1 && s.di <= 6) it.dis = s.di | 0; } catch (e) { console.error('[Vallesol] servicio', e); } } } }
    /* ---------- red de vías: alcance por calle ---------- */
    _grafo() {
      const C = this.j.calles; if (this.G && this.G.v === C.version) return this.G;
      const key = new Map(), pt = [], adj = []; const nodo = (k, p) => { let i = key.get(k); if (i === undefined) { i = pt.length; key.set(k, i); pt.push(p); adj.push([]); } return i; };
      const ids = new Map(), chs = [];
      for (const ch of C.chains) { if (ch.cls !== 'via' || ch.pts.length < 2) continue; chs.push(ch); const n = ch.pts.length, ix = [];
        for (let i = 0; i < n; i++) { const p = ch.pts[i]; ix.push(nodo(i === 0 ? 'n' + ch.na : i === n - 1 ? 'n' + ch.nb : ch.id + ':' + i, p)); }
        ids.set(ch.id, ix); for (let i = 0; i + 1 < n; i++) { const a = ix[i], b = ix[i + 1]; if (a === b) continue; const d = Math.hypot(ch.pts[i].x - ch.pts[i + 1].x, ch.pts[i].z - ch.pts[i + 1].z) + 0.01; adj[a].push([b, d, ch, 1]); adj[b].push([a, d, ch, -1]); /* el 4.º valor es el sentido respecto a la cadena (para la rotonda de un solo sentido) */ } }
      const comp = new Int32Array(pt.length).fill(-1); let nc = 0; for (let i = 0; i < pt.length; i++) { if (comp[i] >= 0) continue; const st = [i]; comp[i] = nc; while (st.length) { const n = st.pop(); for (const [b] of adj[n]) if (comp[b] < 0) { comp[b] = nc; st.push(b); } } nc++; }
      this.G = { v: C.version, key, pt, adj, ids, comp, nc, chs }; for (const it of this.items) { it._d = undefined; it._ne = undefined; } for (const l of this.j.edificios.lotes.values()) l._cn = null; return this.G;
    }
    _nodoDe(x, z) { const u = this._nu, C = this.j.calles; if (u && u.x === x && u.z === z && u.G === this.G && u.v === C.version && u.h === C.chains) return u.r; const c = C.cercano(x, z, 90, (ch) => ch.cls === 'via'); let r = null; if (c) { const ix = this.G.ids.get(c.ch.id); if (ix) r = { n: ix[c.i], i: c.i, d: c.d, ch: c.ch }; } this._nu = { x, z, G: this.G, v: C.version, h: C.chains, r }; return r; } /* recuerda la última consulta: al evaluar una parcela se pregunta lo mismo por cada servicio */
    _sat(it) { return it.sat === undefined ? 1 : it.sat; }
    _eficiencia(it) { const o = this.CS && this.CS.get(it._c), pr = (this.presupuesto || {})[it.def.cat], rt = (k) => (o && o[k].dem > 0 ? o[k].ratio : 1); return { luz: 0.5 + 0.5 * rt('en'), agua: 0.5 + 0.5 * rt('ag'), pres: Math.max(0.5, Math.min(1.3, 0.5 + 0.5 * (pr == null ? 1 : pr))) * ((this.j.sim && this.j.sim.nivelRojo) === 2 ? 0.6 : (this.j.sim && this.j.sim.nivelRojo) === 1 ? 0.8 : 1) }; }
    /* red de calle (componente conexa) de un punto: sin calle conectada a una central no hay servicio */
    _compDe(x, z, l) { this._grafo(); let e; if (l) { if (!l._cn || l._cn.v !== this.G.v) l._cn = { v: this.G.v, e: this._nodoDe(x, z) }; e = l._cn.e; } else e = this._nodoDe(x, z); return e ? this.G.comp[e.n] : -2; }
    /* valor vivo del lote (0-1) según los servicios que realmente le llegan */
    valorLote(l) { const sr = l.srv; if (!sr) return l.valor == null ? 0.5 : l.valor; const so = ((V3.SOCIO_VAL || [])[l.estilo | 0] || 0) + (l.info && l.info.mezcla && V3.mezclaEfectos ? V3.mezclaEfectos(l.info).dv : 0); let n = 0; for (const k of Object.keys(COB)) if (!SIN_VAL[k] && sr[k] > 0.25) n++; let v = 0.45 + 0.11 * n + 0.05 * (sr.net || 0) + V3.Distr.valor(V3.Distr.politica(this.j, l.cx, l.cz)) - 0.2 * (1 - sr.luz) - 0.15 * (1 - sr.agua) - 0.08 * (1 - sr.alc) - 0.18 * (l.poll || 0) - 0.1 * (l.ruido || 0); if (this.j.sim.pop > 150) { if (!(sr.pol > 0.25)) v -= 0.07; if (!(sr.sal > 0.25)) v -= 0.05; } v += so; { const mal = 0.12 * (l.cri || 0) + 0.05 * (l.muK || 0); if (mal) v = Math.max(Math.min(v, 0.2), v - mal); } /* el crimen y los difuntos sin recoger abaratan el barrio, pero por sí solos no lo dejan abandonado */ return Math.max(0, Math.min(1, v)); }
    srvLocal(x, z) { const o = this.CS && this.CS.get(this._compDe(x, z, null)), rt = (k) => (!o || o[k].dem <= 0 ? (o ? 1 : 1) : o[k].ratio); return { luz: rt('en'), agua: rt('ag'), alc: rt('al') }; }
    /* ---------- economía de servicios ---------- */
    calcular(pop, emp) {
      const r = this._vacio(), L = []; for (const l of this.j.edificios.lotes.values()) if (l.info && (l.estado === 'listo' || l.estado === 'abandonado')) L.push(l);
      if (!this.presupuesto) this.presupuesto = { se: 1, ed: 1, sa: 1, pa: 1, cu: 1, go: 1, ba: 1, cl: 1, tr: 1 };
      const pb = this.presupuesto; this.res = r; this._grafo(); V3.Com.antes(this.items);
      /* redes por componente: lo que produce una central o bomba solo llega a las calles conectadas con ella */
      const CS = new Map(), K = ['en', 'ag', 'al'], get = (c) => { let o = CS.get(c); if (!o) { o = {}; for (const k of K) o[k] = { prod: 0, dem: 0, ratio: 1, imp: 0 }; CS.set(c, o); } return o; };
      for (const it of this.items) { const d = it.def, nm = this.fprod(it) * (d.id === 'bomba' && this.j.ambiente && this.j.ambiente.acuK != null && this.j.ambiente.acuK < 0.15 ? 0.3 : 1); r.mant += this.mantDe(it) * (pb[d.cat] == null ? 1 : pb[d.cat]); if (it._ne === undefined) it._ne = this._nodoDe(it.x, it.z); it._c = it._ne ? this.G.comp[it._ne.n] : -3; const o = get(it._c);
        if (d.en) { const w = d.en * nm * V3.Plantas.k(this, it); r.en.prod += w; o.en.prod += w; } if (d.ag) { r.ag.prod += d.ag * nm; o.ag.prod += d.ag * nm; } if (d.al) { r.al.prod += d.al * nm; o.al.prod += d.al * nm; } if (d.ba) r.ba.prod += nm * d.ba * Math.max(0.5, 0.5 + 0.5 * (pb.ba == null ? 1 : pb.ba)); }
      const am = this.j.ambiente, sO = this.j.sim, oEn = V3.Ord.k(sO, 'en'), oAg = V3.Ord.k(sO, 'ag'); let recic = 0, mpol = 0; for (const l of L) { const i = l.info, p = i.pop || 0, e = i.emp || 0; l._c = this._compDe(l.cx, l.cz, l); const dp = am ? am.distritoEn(l.cx, l.cz) : 0, pl = dp ? am.politicas(dp) : null; if (pl) { mpol += V3.Distr.coste(pl) * p; if (pl.recicla) recic += (p * 1.2 + e * 0.5) * 0.3; } const o = get(l._c), en = (p * 1.5 + e * 4) / 1000 * (am ? am.kEn : 1) * (pl && pl.ahorro ? 0.85 : 1) * oEn, ag = (p * 0.25 + e * 0.06) * (am ? am.kAg : 1) * oAg; o.en.dem += en; o.ag.dem += ag; o.al.dem += ag * 0.8; r.en.dem += en; r.ag.dem += ag; r.al.dem += ag * 0.8; }
      for (const it of this.items) if ((it.def.neg && it.empN) || it.empI) { const e = it.empN || it.empI, o = get(it._c), en = e * 6 / 1000, ag = e * 0.1; o.en.dem += en; r.en.dem += en; o.ag.dem += ag; r.ag.dem += ag; o.al.dem += ag * 0.8; r.al.dem += ag * 0.8; }
      r.ba.dem = (pop * 1.2 + emp * 0.5 - recic) * V3.Ord.k(sO, 'ba'); r.mantPol = mpol; r.mant += mpol;
      /* baterías: guardan el excedente y lo entregan en déficit (dentro de su red de calles) */
      r.bat = { carga: 0, cap: 0 };
      for (const it of this.items) { const b = it.def.bat; if (!b) continue; const q = get(it._c).en, nm = this.fprod(it), cap = b.cap * nm, rate = b.rate * nm, h = 0.12; it.carga = Math.min(cap, it.carga || 0);
        if (q.prod > q.dem) { const ch = Math.max(0, Math.min(rate, q.prod - q.dem, (cap - it.carga) / h)); it.carga += ch * h; q.dem += ch; it.fl = -ch; }
        else { const g = Math.max(0, Math.min(rate, q.dem - q.prod, it.carga / h)); it.carga -= g * h; q.prod += g; r.en.prod += g; it.fl = g; }
        r.bat.carga += it.carga; r.bat.cap += cap; }
      V3.Tratos.aplicar(this, CS, get, r); r.mant += r.tratos.gasto; r.vec = V3.Vecindad.calcular(this.j);
      const PREC = { en: 90, ag: 0.06, al: 0.05 }; /* comprar a la red vecina: caro y limitado al 40 % de la demanda (en ciudades importadas, la red regional cubre todo hasta que construyas tus propias centrales) */
      for (const o of CS.values()) for (const k of K) { const q = o[k]; if (q.dem <= 0) { q.ratio = 1; continue; } const falta = Math.max(0, q.dem - q.prod); q.imp = Math.min(falta, (this.j.red ? 1 : 0.4) * q.dem); q.ratio = Math.min(1, (q.prod + q.imp) / q.dem); r.compra[k] += q.imp; r.cobCompra += q.imp * PREC[k]; }
      r.mant += r.cobCompra; this.CS = CS;
      let fw = 0, ft = 0; const sr = { luz: 1, agua: 1, alc: 1 };
      for (const l of L) { const o = CS.get(l._c) || get(l._c), lu = (o.en.dem > 0 ? o.en.ratio : 1) * (this.apagon > 0 ? 0.3 : 1), ag = o.ag.dem > 0 ? o.ag.ratio : 1, al = o.al.dem > 0 ? o.al.ratio : 1; l.srv = { luz: lu, agua: ag, alc: al, pol: 0, bom: 0, edu: 0, sal: 0, par: 0, cul: 0, gob: 0, fun: 0, cor: 0, net: 0, ref: 0, cal: 0, qn: 0 }; const w = (l.info.pop || 0) + 0.5 * (l.info.emp || 0) || 1; fw += w * (0.4 + 0.6 * Math.min(lu, ag)) * (al < 0.5 ? 0.9 : 1); ft += w; }
      const tp = this.j.transporte; if (tp) { for (const l of L) l.srv.bus = tp.cobBus(l.cx, l.cz); const te = tp.economia(L, pb); r.transporte = { riders: te.rider, lineas: tp.lineas.length }; r.mant += te.mant; r.mantTr = te.mant; r.ingTr = te.ing; r.pasajesPleno = te.pleno; this._L = L; }
      { let mc = 0; for (const ch of this.G.chs) mc += (ch.tp.mant || 0) * ch.len * 3; mc *= (pb.cl == null ? 1 : pb.cl); r.mant += mc; r.mantCalles = mc; }
      this.factorIng = ft ? fw / ft : 1; r.ingreso = (this.j.sim && this.j.sim.ingreso ? this.j.sim.ingreso() : pop * 1.1 + emp * 0.9) + (r.ingTr || 0) + this.items.reduce((a, i) => a + ((i.def.ing || 0) + (this.mod && i.mods ? (this.mod(i).ing || 0) : 0)) * (i.conTren ? 1.6 : 1), 0);
      { const t = this.tarifas || (this.tarifas = { en: 100, ag: 100, ba: 100, pk: 100 }); let pk = 0; for (const l of L) pk += Array.isArray(l.info.plazas) ? l.info.plazas.length : 0; const sv = (g) => Math.min(1, g); const tr = { en: r.en.dem * 60 * t.en / 100 * this.factorIng, ag: r.ag.dem * 0.7 * t.ag / 100, ba: r.ba.dem * 0.04 * t.ba / 100, pk: pk * 0.5 * t.pk / 100 }; r.tarifa = tr; r.ingTar = tr.en + tr.ag + tr.ba + tr.pk; r.ingreso += r.ingTar; const sm = this.j.sim; r.deuda = sm.deudaPago ? sm.deudaPago() : 0; r.mant += r.deuda; }
      const DEM = { pol: (i) => (i.pop || 0) + 0.5 * (i.emp || 0), bom: (i) => (i.pop || 0) + 0.5 * (i.emp || 0), edu: (i) => 0.2 * (i.pop || 0), sal: (i) => (i.pop || 0) + 0.3 * (i.emp || 0), par: (i) => i.pop || 0, cul: (i) => (i.pop || 0) + 0.3 * (i.emp || 0), gob: (i) => (i.pop || 0) + 0.5 * (i.emp || 0), fun: (i) => i.pop || 0, cor: (i) => (i.pop || 0) + (i.emp || 0), net: (i) => (i.pop || 0) + (i.emp || 0), ref: (i) => (i.pop || 0) + 0.5 * (i.emp || 0), cal: (i) => (i.pop || 0) + 0.5 * (i.emp || 0), qn: (i) => (i.pop || 0) + 0.5 * (i.emp || 0) };
      const kw = this.G.v + ':' + this.nid + ':' + this.items.length + ':' + (this.modV || 0) + ':' + (this.disV || 0) + ':' + ((am && am.distV) || 0) + ':' + this._fluidez();
      for (const k of Object.keys(COB)) {
        const sv = this.items.filter((i) => i.def.cob === k); if (!sv.length) continue; const W = L.map(() => null); for (const s of sv) this._cuenta(s);
        L.forEach((l, li) => { const dm = DEM[k](l.info) || 0; let tw = 0; if (l._wk !== kw) { l._wk = kw; l._w = {}; } let ws = l._w[k]; if (!ws) { ws = l._w[k] = []; for (const s of sv) { const t = this._tarda(s, l.cx, l.cz, l), w = this._caida(t, 1); if (w > 0) ws.push([s, w, t]); } } /* qué servicios llegan a cada edificio solo cambia si cambian las calles o los servicios */ for (const q of ws) tw += q[1] * q[1]; W[li] = ws; if (tw > 0) for (let i = 0; i < ws.length; i++) this._suma(ws[i][0], ws[i][2], dm * ws[i][1] * ws[i][1] / tw); }); /* se llama antes al que está más cerca */
        for (const s of sv) { const e = this._eficiencia(s), cap = ((k === 'fun' ? V3.Muertes.cap(s) : k === 'cor' ? V3.Com.cap(s) : CAP[s.id] || 1000) * ((s.nivel || 1) > 1 ? 1.6 : 1) + this.mod(s).cap) * e.luz * e.agua * e.pres, u = s._us; s.usado = u; s.cap = cap; s.ef = e; s.sat = u > 0 ? Math.min(1, cap / u) : 1; this._reparte(s, cap); }
        this._desvia(sv, W, L, DEM[k]);
        let tot = 0, cub = 0; for (const s of sv) s._ca = 1 + this.mod(s).cal;
        L.forEach((l, li) => { let q = 1; const ws = W[li]; for (let i = 0; i < ws.length; i++) q *= 1 - Math.min(1, ws[i][1] * ws[i][0]._ca * this._plaza(ws[i][0], ws[i][2])); const v = V3.Distr.cob(V3.Distr.politica(this.j, l.cx, l.cz), k, V3.Ord.cob(sO, k, 1 - q)); l.srv[k] = v; const dm = DEM[k](l.info) || 1; tot += dm; cub += dm * v; });
        r.cob[k] = tot ? Math.round(100 * cub / tot) : 100;
      }
      this.calcularNegocios(L, r, kw);
      if (am) am.calcular(L, r, pop);
      V3.Muertes.calcular(this.j, L, r, pop); V3.Ind.calcular(this.j, r, pop); V3.Calzada.calcular(this.j, L, r, pop); V3.Com.calcular(this.j, L, r, pop); V3.Plantas.calcular(this.j, r); V3.Distr.calcular(this.j, L, r); V3.Des.calcular(this.j, L, r, pop); V3.Inv.calcular(this.j, L, r, pop);
      V3.Crimen.calcular(this.j, L, pop, emp); /* antes del valor del suelo, la felicidad y el turismo, que lo usan */
      { const q = V3.Ord.cuentas(sO, pop); r.ordG = q.gasto; r.ordI = q.ingreso; r.mant += q.gasto; r.ingreso += q.ingreso + r.tratos.ing + r.vec.ing; const t = V3.Turismo.calcular(this.j, r); r.tur = t; r.ingreso += t.ing; } if (V3.Pub) V3.Pub.calcular(this.j, r);
      const hg = [0, 0, 0]; for (const l of L) { l.vivo = this.valorLote(l); if (l.v0 == null) l.v0 = l.valor == null ? l.vivo : l.valor; if ((l.info.zona === 1) && l.info.pop) hg[l.vivo < 0.4 ? 0 : l.vivo < 0.6 ? 1 : 2] += l.info.pop; } r.hogares = hg;
      { /* movilidad social: escuelas, salud y empleo. Mueve la demanda residencial por nivel (sim._demanda) y las mejoras de cada barrio (sim._evolucion) */
        const er = Math.min(1, emp / Math.max(1, pop)); let sm = 0, sp = 0; for (const l of L) { if (l.info.zona !== 1) { l.mov = null; continue; } l.mov = V3.movilidad(l, er); const w = l.info.pop || 0; sm += l.mov * w; sp += w; } this.movilidad = sp ? sm / sp : null; }
      if (V3.Etapas) V3.Etapas.calcular(this, L, r, pop, emp);
      for (const l of L) if (l.srv && !V3.Conexion.lote(this.j, l)) { l.srv.pol *= 0.25; l.srv.bom *= 0.25; l.srv.sal *= 0.25; } /* sin calle conectada no llegan patrullas, bomberos ni ambulancias */
      this._felicidad(L, r, pop); V3.Elec.ingresos(r); V3.Elec.calcular(this.j, pop); V3.Civ.calcular(this.j, L, pop);
      this.problemas = this._problemas(L, pop);
      const kv = this.G.v + ':' + this.items.length + (this.vista ? ':' + this.j.edificios.lotes.size + ':' + (this.j.sim.fecha | 0) : ''); if (this.vista && this._vt !== kv) { this._vt = kv; this._vistaMalla(); }
      V3.Gob.refrescar();
      return r;
    }
    /* felicidad 0-100 con sus causas: cada servicio, tarifa e impuesto suma o resta */
    _felicidad(L, r, pop) {
      const c = [], add = (n, v) => { if (Math.abs(v) >= 0.4) c.push([n, Math.round(v * 10) / 10]); }; let w = 0, lu = 0, ag = 0, al = 0, bu = 0, va = 0;
      for (const l of L) { if (!l.srv) continue; const q = (l.info.pop || 0) + 1; w += q; lu += q * l.srv.luz; ag += q * l.srv.agua; al += q * l.srv.alc; bu += q * (l.srv.bus || 0); va += q * (l.vivo == null ? 0.45 : l.vivo); }
      if (w) { lu /= w; ag /= w; al /= w; bu /= w; va /= w; } else { lu = ag = al = 1; bu = 0; va = 0.45; }
      add('Energía', (lu - 0.85) * 40); add('Agua', (ag - 0.85) * 30); add('Alcantarillado', (al - 0.85) * 10);
      for (const [k, n, f] of [['pol', 'Policía', 12], ['bom', 'Bomberos', 8], ['sal', 'Salud', 20], ['edu', 'Educación', 10], ['par', 'Parques', 10], ['cul', 'Cultura', 8], ['gob', 'Gobierno', 6]]) add(n, r.cob[k] != null ? (r.cob[k] / 100 - 0.5) * f : (pop > 150 ? -f / 2 : 0));
      { const sm = this.j.sim, paro = pop > 150 ? Math.min(1, Math.max(0, 1 - (sm.empleos || 0) / (pop * 0.45))) : 0, sin = pop > 150 ? Math.round(pop * Math.min(0.06, Math.max(0, (paro - 0.25) * 0.2))) : 0; /* sin trabajo y sin dinero para el alquiler: quedan sin hogar y duermen en los parques */
        if (sm.sinHogar !== sin && sin > pop * 0.01 && !(sm.sinHogar > pop * 0.01) && this.j.aviso) this.j.aviso('Hay ' + sin + ' personas sin hogar: faltan empleos'); sm.sinHogar = sin; if (sin) add('Gente sin hogar (' + sin + ')', -Math.min(8, sin / pop * 130)); }
      const tf = this.j.transporte && this.j.transporte.flujo; if (tf) add('Tráfico', -Math.min(15, Math.max(0, tf.max - 0.8) * 15));
      const T = this.j.sim.impuestos[1]; { const fp = V3.Pub && V3.Pub.fel; if (fp) add('Carteles', fp); } { const fo = V3.Ord.fel(this.j.sim); if (fo) add('Leyes', fo); } add('Impuestos', -((T[0] + T[1] + T[2]) / 3 - 9) * 1.5);
      const t = this.tarifas || { en: 100, ag: 100, ba: 100, pk: 100 }; add('Tarifas', -((t.en + t.ag + t.ba + t.pk) / 4 - 100) / 100 * 12);
      if (r.ba.dem > r.ba.prod * 1.02 && pop > 150) add('Basura', -Math.min(10, (r.ba.prod > 0 ? r.ba.dem / r.ba.prod - 1 : 1) * 10));
      { const am = this.j.ambiente; if (am) { add('Contaminación', -am.mp * 15); add('Ruido', -am.mr * 8); if (am.acuK != null && am.acuK < 0.2) add('Agua subterránea agotada', -8); } }
      if (pop > 300 && r.cobCom != null) add('Comercios cerca', (r.cobCom - 0.3) * 10);
      add('Autobuses', 8 * bu); add('Riqueza de los barrios', (va - 0.45) * 20);
      { const c = V3.Crimen.res; if (c && c.indice) add('Crimen', Math.max(-8, (0.2 - c.indice) * 30)); } V3.Muertes.felicidad(add); V3.Conexion.felicidad(add); V3.Calzada.felicidad(add, pop); V3.Com.felicidad(add); V3.Des.felicidad(add); V3.Inv.felicidad(add); V3.Cal.felicidad(add);
      if (V3.Etapas) V3.Etapas.felicidad(add); V3.Civ.felicidad(add);
      let f = 50; for (const x of c) f += x[1]; this.felicidad = Math.max(0, Math.min(100, Math.round(f))); this.felCausas = c.sort((a, b) => Math.abs(b[1]) - Math.abs(a[1]));
    }
    _problemas(L, pop) {
      const P = [], r = this.res, N = { en: ['⚡', 'energía'], ag: ['💧', 'agua'], al: ['🚰', 'alcantarillado'] };
      for (const [c, o] of this.CS) for (const k of ['en', 'ag', 'al']) { const q = o[k]; if (q.dem > 0.01 && q.ratio < 0.97) { const l = L.find((x) => x._c === c); const sobra = r[k].prod >= r[k].dem && this.CS.size > 1; if (l) P.push({ ic: N[k][0], t: (sobra ? 'Sector sin conexión por calle a tus instalaciones. ' : '') + 'Falta ' + N[k][1] + ': llega ' + Math.round(q.ratio * 100) + '%' + (q.imp > 0 ? ' (compras a la red vecina)' : ''), x: l.cx, z: l.cz, g: q.ratio < 0.5 ? 2 : 1 }); } }
      for (const it of this.items) if (it.cap != null && it.usado > it.cap * 1.05 && !V3.Muertes.lleno(it)) P.push({ ic: it.def.ic, t: it.def.n + ' saturado (' + Math.round(100 * it.usado / Math.max(1, it.cap)) + '%): amplíalo desde Inspeccionar', x: it.x, z: it.z, g: 1 });
      for (const it of this.items) if (it.def.neg && it.abierto === false && pop > 0) P.push({ ic: it.def.ic, t: it.def.n + ' cerrado: no tiene clientes', x: it.x, z: it.z, g: 1 });
      const NAM = { pol: 'policía', bom: 'bomberos', sal: 'salud', edu: 'educación', par: 'parques' };
      for (const k of ['pol', 'bom', 'sal']) { const sv = this.items.filter((i) => i.def.cob === k); if (!sv.length) { if (pop > 150) P.push({ ic: '❗', t: 'La ciudad no tiene ' + NAM[k], g: 1 }); continue; } const sin = L.filter((l) => l.srv && l.srv[k] < 0.05); if (sin.length > 3) P.push({ ic: '❗', t: sin.length + ' edificios sin ' + NAM[k], x: sin[0].cx, z: sin[0].cz, g: 1 }); }
      if (r.ba.dem > r.ba.prod * 1.02) P.push({ ic: '🗑️', t: 'La basura supera la capacidad', g: 1 });
      { const am = this.j.ambiente; if (am && am.acuK != null && am.acuK < 0.25) P.push({ ic: '🌊', t: 'El acuífero está al ' + Math.round(am.acuK * 100) + '%: las bombas rinden menos', g: 2 }); if (am && am.mp > 0.5) P.push({ ic: '🏭', t: 'Contaminación alta en los barrios (' + Math.round(am.mp * 100) + '%)', g: 1 }); }
      { const c = V3.Crimen.res; if (c && c.indice >= 0.4 && pop > 150) { let m = null; for (const l of L) if (l.delitos && (!m || l.delitos > m.delitos)) m = l; if (m) P.push({ ic: '🚨', t: 'Crimen alto (' + Math.round(c.indice * 100) + ' de 100): mira ⚖️ Gobierno → Crimen', x: m.cx, z: m.cz, g: c.indice > 0.55 ? 2 : 1 }); } if (c && c.llena > 0.1) P.push({ ic: '⛓️', t: 'Las celdas están llenas: añade una cárcel a una comisaría', g: 1 }); }
      P.push(...V3.Muertes.problemas(this.j), ...V3.Ind.problemas(this.j), ...V3.Tratos.problemas(this.j), ...V3.Calzada.problemas(this.j), ...V3.Com.problemas(this.j), ...V3.Des.problemas(this.j), ...V3.Inv.problemas(this.j), ...V3.Elec.problemas(this.j));
      if (r.cobCompra > 0) P.push({ ic: '💸', t: 'Comprando a la red vecina: Ⓥ ' + fmt(r.cobCompra) + '/día', g: 1 });
      if (this.j.transporte) P.push(...this.j.transporte.problemas());
      return P.sort((a, b) => b.g - a.g).slice(0, 14);
    }
    /* cobertura booleana (>25 %) para quien solo necesita saber si hay servicio */
    cobertura(x, z) { const s = this.srvEn(x, z), o = {}; for (const k in s) o[k] = s[k] > 0.25; return o; }
    /* cobertura numérica 0-1 por tipo en un punto (solo tipos con servicios construidos) */
    srvEn(x, z) { const o = {}; this._grafo(); for (const k of Object.keys(COB)) { const sv = this.items.filter((i) => i.def.cob === k); if (!sv.length) continue; let q = 1; for (const s of sv) q *= 1 - Math.min(1, this._llega(s, x, z, null) * (1 + this.mod(s).cal)); o[k] = 1 - q; } return o; }
    resumenHud() {
      const r = this.res, f = (a, b) => (a >= b ? '' : ' mal'), p = [];
      p.push(`<span class="chip${f(r.en.prod, r.en.dem)}" title="Energía: producción ${fmt(r.en.prod)} MW, consumo ${fmt(r.en.dem)} MW">⚡ ${fmt(r.en.prod)}/${fmt(r.en.dem)} MW</span>`,
        `<span class="chip${f(r.ag.prod, r.ag.dem)}" title="Agua: producción ${fmt(r.ag.prod)} m³/día, consumo ${fmt(r.ag.dem)}">💧 ${fmt(r.ag.prod)}/${fmt(r.ag.dem)} m³</span>`,
        `<span class="chip${f(r.al.prod, r.al.dem)}" title="Alcantarillado: la depuradora trata ${fmt(r.al.prod)} de ${fmt(r.al.dem)} m³/día de aguas negras">🚰 ${fmt(r.al.prod)}/${fmt(r.al.dem)}</span>`,
        `<span class="chip${f(r.ba.prod, r.ba.dem)}" title="Basura: capacidad ${fmt(r.ba.prod)} kg/día, generada ${fmt(r.ba.dem)}">🗑️ ${fmt(r.ba.prod)}/${fmt(r.ba.dem)} kg</span>`);
      const ic = { pol: '👮', bom: '🚒', edu: '🎓', sal: '🏥', par: '🌳', cul: '🎭', gob: '🏛️', fun: '⚰️', cor: '📮', net: '📡', ref: '🛡️', cal: '♨️', qn: '🚜' };
      for (const k of Object.keys(COB)) { if (k === 'fun' && r.cob.fun === undefined && !(r.mue && !r.mue.fuera)) continue; /* hasta 500 habitantes no hace falta */ if (SIN_VAL[k] && k !== 'fun' && r.cob[k] === undefined) continue; const v = r.cob[k]; p.push(`<span class="chip${v !== undefined && v >= 60 ? '' : ' mal'}" title="Cobertura de ${COB[k].toLowerCase()}${v === undefined ? ': sin servicios construidos' : ''}">${ic[k]} ${v === undefined ? '0' : v}%</span>`); }
      const bal = r.ingreso - r.mant; p.push(`<span class="chip${bal >= 0 ? '' : ' mal'}" title="Balance diario: ingresos ${fmt(r.ingreso)} − mantenimiento ${fmt(r.mant)}">${bal >= 0 ? '+' : '−'}Ⓥ ${fmt(Math.abs(bal))}/día</span>`);
      if (this.j.ambiente) p.push(this.j.ambiente.chip()); p.push(V3.Elec.chip());
      if (r.merc) { const d = r.merc.prod - r.merc.dem; p.push(`<span class="chip" title="Mercancías: producción ${fmt(r.merc.prod)}, consumo ${fmt(r.merc.dem)} (la diferencia se exporta o importa)">📦 ${d >= 0 ? '+' : '−'}${fmt(Math.abs(d))}</span>`); }
      if (r.transporte && r.transporte.lineas) p.push(`<span class="chip" title="Autobús: ${r.transporte.lineas} líneas, ${fmt(r.transporte.riders)} viajeros/día">🚌 ${fmt(r.transporte.riders)}</span>`);
      { const tf = this.j.transporte && this.j.transporte.flujo; if (tf && tf.max > 0) p.push(`<span class="chip${tf.max > 0.9 ? ' mal' : ''}" id="chipTraf" title="Tráfico: la calle más cargada está al ${Math.round(tf.max * 100)}% de su capacidad. Toca para ver los atascos y cómo aliviarlos">🚗 ${Math.round(tf.max * 100)}%</span>`); }
      if (V3.Etapas && V3.Etapas.res && V3.Etapas.res.hay) { const R = V3.Etapas.res, ic = V3.Etapas.ETAPAS.map((e, k) => e.ic + Math.round(R.sat[k] * 100)).join(' '); const mn = Math.min(...R.sat); p.push(`<span class="chip${mn < 0.4 ? ' mal' : ''}" id="chipEtapas" title="Etapas de vida: satisfacción de niños, adolescentes, jóvenes, adultos y ancianos. Toca para ver sus necesidades">👪 ${ic}</span>`); }
      if (r.tur && r.tur.vis >= 1) p.push(`<span class="chip" id="chipTur" title="Turismo: ${fmt(r.tur.vis)} visitantes al día, ${fmt(r.tur.noche)} se quedan a dormir. Dejan Ⓥ ${fmt(r.tur.ing)} al día">🧳 ${fmt(r.tur.vis)}</span>`);
      if (this.felicidad != null) { const f = this.felicidad; p.push(`<span class="chip${f < 40 ? ' mal' : ''}" title="Felicidad de los ciudadanos: toca para ver las causas" id="chipFel">${f >= 65 ? '😀' : f >= 40 ? '😐' : '😠'} ${f}%</span>`); }
      if (r.bat && r.bat.cap) p.push(`<span class="chip" title="Baterías: ${fmt(r.bat.carga)} de ${fmt(r.bat.cap)} MWh">🔋 ${Math.round(100 * r.bat.carga / r.bat.cap)}%</span>`);
      const np = (this.problemas || []).length; if (np) p.push(`<span class="chip mal" id="chipProb" title="Problemas de la ciudad: toca para ver y ir a ellos">⚠ ${np}</span>`);
      return p.join('');
    }
  }
  Servicios.registrar = (d) => { DEFS.push(d); POR_ID[d.id] = d; };
  /* modelo suelto de un servicio, para las miniaturas de la ficha */
  Servicios.modelo = (def, y0, mundo) => { const it = { x: 0, z: 0, rot: 0, w: def.w, d: def.d, def }, lote = { id: 899999, y0, poly: V3.obbCorners(it, 0) }; if ((def.neg || def.pieza) && !def.imp) return V3.Edif.pieza(def.neg || def.pieza, { ...lote, ...it, md: def.md }, mundo, null); const E = V3.Edif.ctx(lote, mundo, null); V3.Regional.dibujar(E, it, () => modelar(E, def, it)); return E; };
  Servicios.CAP = CAP; Servicios.DEFS = DEFS; Servicios.COB = COB; Servicios.descripcion = descripcion;
  /* movilidad social de un lote residencial, 0 a 1 */
  V3.movilidad = (l, empleo) => { const c = l.srv || {}; return 0.5 * (c.edu || 0) + 0.2 * (c.sal || 0) + 0.3 * empleo; };
  V3.Servicios = Servicios;
})();
