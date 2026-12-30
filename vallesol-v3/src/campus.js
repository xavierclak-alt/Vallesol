/* Vallesol v3 — campus de la universidad: edificio rectoría con torre del reloj, cuadrángulo con fuente y caminos en diagonal, seis facultades de
   distinto material y techo, biblioteca con rotonda, residencias, estadio con pista, avenidas de árboles, bancos, farolas y cerca perimetral.
   Se llama desde servicios.modelar (caso 'civico', tipo 'universidad'). Coordenadas locales: u a lo largo de la calle, v hacia adentro, frente en v = -d/2. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, C = (h) => new T.Color(h);
  const Campus = (V3.Campus = {});
  const ell = (cu, cv, a, b, n) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [cu + Math.cos(t) * a, cv + Math.sin(t) * b]; });
  /* k = contexto de servicios.modelar: E, P, R, cil, hw, hd, y0, fy, blanco, asf, pas, gris, met, puerta */
  Campus.dibujar = function (k) {
    const { E, P, R, hw, hd, y0, blanco, met } = k, gris = k.gris;
    const L = (arr) => arr.map(([u, v]) => P(u, v));
    const flat = (u0, u1, v0, v1, y, col) => E.flat(R(u0, u1, v0, v1), y0 + y, col);
    const cam = V3.tint('concreto', 0.32), camB = V3.tint('concreto', 0.12), cesped = V3.tint('hojaClara', -0.02), cesped2 = V3.tint('hojaClara', -0.14);
    const cil = (u, v, r, h, col, rt, y) => { const p = P(u, v); E.cyl(p[0], y0 + (y || 0), p[1], r, h, col, rt); };
    const arbol = (u, v, s) => { const p = P(u, v); E.tree(p[0], p[1], s || 0.95); };
    const door = (poly, t, op) => { try { E.door(poly, 0, t == null ? 0.5 : t, { w: 2.4, h: 2.7, vidrio: true, col: C(V3.PAL.c_2b3a4a), marquesina: true, techo: met, ...op }); } catch (e) { /* sin puerta */ } };
    /* polígono rotado para que la arista 0 (la de la puerta) mire al lado pedido: 'f' frente (-v), 'r' derecha (+u), 'l' izquierda (-u) */
    const rect = (u0, u1, v0, v1, mira) => { const p = R(u0, u1, v0, v1); return mira === 'l' ? [p[3], p[0], p[1], p[2]] : mira === 'r' ? [p[1], p[2], p[3], p[0]] : p; };
    /* camino: banda de ancho w entre dos puntos locales */
    const banda = (a, b, w, y, col) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2; E.flat(L([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]]), y0 + y, col); };
    const banco = (u, v, horiz) => { const a = horiz ? [1.1, 0.35] : [0.35, 1.1]; E.box(R(u - a[0], u + a[0], v - a[1], v + a[1]), y0 + 0.4, y0 + 0.55, C(V3.PAL.c_7a5a3a)); for (const s of [-1, 1]) E.box(R(u + s * (a[0] - 0.12) - 0.08, u + s * (a[0] - 0.12) + 0.08, v - a[1], v + a[1]), y0, y0 + 0.4, gris); };
    const farola = (u, v) => { cil(u, v, 0.1, 4.2, C(V3.PAL.c_3a4046)); E.box(R(u - 0.28, u + 0.28, v - 0.28, v + 0.28), y0 + 4.2, y0 + 4.6, C(V3.PAL.c_f6e8b8)); };
    const tejaR = C(V3.PAL.c_8a4a38), tejaV = C(V3.PAL.c_4f6f62), tejaG = C(V3.PAL.c_6c6f75);

    /* ---- suelo: cuadrángulo de césped, caminos y plaza de la fuente ---- */
    flat(-hw + 1, hw - 1, -hd + 12, hd - 1, 0.07, cesped);
    flat(-27, 27, -19, 17, 0.08, cesped2);
    banda([0, -hd + 11], [0, 40], 4, 0.11, cam); /* eje central desde la entrada hasta la biblioteca */
    banda([-hw + 3, -1], [hw - 3, -1], 3.4, 0.11, cam); /* eje transversal */
    for (const [a, b] of [[[-26, -18], [26, 16]], [[26, -18], [-26, 16]]]) banda(a, b, 2.6, 0.115, camB); /* diagonales del cuadrángulo */
    E.flat(L(ell(0, -1, 9.4, 9.4, 24)), y0 + 0.12, cam); E.flat(L(ell(0, -1, 8.6, 8.6, 24)), y0 + 0.125, V3.tint('concreto', 0.05));
    cil(0, -1, 4.6, 0.8, C(V3.PAL.c_d8d6ce)); cil(0, -1, 4.0, 0.15, C(V3.PAL.c_4aa8c8), 4.0, 0.8); cil(0, -1, 1.5, 1.8, C(V3.PAL.c_d8d6ce), 1.0, 0.8); cil(0, -1, 0.8, 3.6, C(V3.PAL.c_d8d6ce), 0.4, 1.4);
    for (const a of [0, 1, 2, 3, 4, 5, 6, 7]) { const t = a * Math.PI / 4; banco(Math.cos(t) * 11.2, -1 + Math.sin(t) * 11.2, Math.abs(Math.cos(t)) < 0.5); }
    for (const u of [-1, 1]) { banda([u * 33, -33], [u * 33, 44], 3, 0.11, camB); } /* paseos laterales hacia las facultades */

    /* ---- entrada y parqueo (el parqueo delantero lo dibuja servicios) ---- */
    for (const u of [-1, 1]) for (let v = -32; v <= 30; v += 6) { if (Math.abs(v + 1) < 5) continue; arbol(u * 29.5, v, 0.9); farola(u * 27.8, v + 3); } /* avenidas de árboles a los lados del cuadrángulo */
    for (const u of [-30, -22, 22, 30]) arbol(u, -hd + 9.5, 0.9);

    /* ---- rectoría: edificio central con pórtico, torre del reloj y alas ---- */
    const centro = rect(-20, 20, -35, -20, 'f');
    E.block(centro, y0, y0 + 14.4, { fac: 'piedra', tint: C(V3.PAL.c_f4ece0), floorH: 3.6, azotea: false, parapeto: false }); E.base(centro, y0); E.hip(centro, y0 + 14.4, 3.4, tejaV); door(centro, 0.5, { w: 3.4, h: 3.6 });
    for (const s of [-1, 1]) { const ala = rect(s > 0 ? 20 : -34, s > 0 ? 34 : -20, -33, -23, 'f'); E.block(ala, y0, y0 + 10.8, { fac: 'piedra', tint: C(V3.PAL.c_f4ece0), floorH: 3.6, azotea: false, parapeto: false }); E.base(ala, y0); E.hip(ala, y0 + 10.8, 2.6, tejaV); door(ala, 0.5); }
    for (let i = -3; i <= 3; i++) cil(i * 2.6, -37.2, 0.32, 5.6, blanco, 0.32); E.box(R(-9.4, 9.4, -37.9, -35.4), y0 + 5.6, y0 + 6.4, C(V3.PAL.c_e6dccb)); flat(-10, 10, -38.4, -35, 0.13, V3.tint('concreto', 0.1)); /* pórtico con columnata y escalinata */
    E.box(R(-6, 6, -38.8, -37.4), y0, y0 + 0.4, gris); E.box(R(-7, 7, -39.8, -38.8), y0, y0 + 0.2, gris);
    E.block(R(-4.2, 4.2, -30, -22), y0 + 14.4, y0 + 26, { fac: 'piedra', tint: C(V3.PAL.c_f4ece0), floorH: 3.9, azotea: false, parapeto: false }); /* torre del reloj */
    { const p = P(0, -26); E.cone(p[0], y0 + 26, p[1], 5.6, 6.5, C(V3.PAL.c_4f6f62)); cil(0, -26, 0.12, 4, C(V3.PAL.c_b8bec4), 0.12, 32.4); for (const t of [R(-1.7, 1.7, -30.15, -30.05)]) E.flat(t, y0 + 21.4, C(V3.PAL.blanco)); E.box(R(-1.6, 1.6, -30.35, -30.05), y0 + 20.2, y0 + 23.2, C(V3.PAL.blanco)); E.box(R(-0.1, 0.1, -30.4, -30.34), y0 + 21.6, y0 + 22.9, C(V3.PAL.c_2a2e32)); }
    E.box(R(-4.2, 4.2, -22.4, -22), y0 + 14.4, y0 + 15.2, C(V3.PAL.c_e6dccb));

    /* ---- facultades: tres a cada lado, mirando al cuadrángulo ---- */
    const fac = (lado, v0, v1, o) => {
      const u0 = lado < 0 ? -56 : 33, u1 = lado < 0 ? -33 : 56, mira = lado < 0 ? 'r' : 'l', p = rect(u0, u1, v0, v1, mira);
      E.block(p, y0, y0 + o.p * 3.6, { fac: o.fac, tint: C(o.tint), floorH: 3.6, azotea: !o.hip, parapeto: !o.hip, roof: o.roof }); E.base(p, y0);
      if (o.hip) E.hip(p, y0 + o.p * 3.6, 2.4, o.hip); door(p, 0.5, { w: 3 });
      if (o.col) for (let i = 0; i < 5; i++) { const v = v0 + 3 + i * ((v1 - v0 - 6) / 4); cil(lado < 0 ? u1 + 1.1 : u0 - 1.1, v, 0.28, o.p * 3.6 - 0.6, blanco, 0.28); } /* columnata */
      if (o.col) E.box(R(lado < 0 ? u1 : u0 - 2.2, lado < 0 ? u1 + 2.2 : u0, v0 + 1, v1 - 1), y0 + o.p * 3.6 - 0.6, y0 + o.p * 3.6, C(V3.PAL.c_e6dccb));
      if (o.aula) { const q = P(lado < 0 ? u0 + 6 : u1 - 6, (v0 + v1) / 2); E.dome(q[0], y0 + o.p * 3.6, q[1], 3.4, C(V3.PAL.c_e6e6ee)); } /* cúpula de observatorio */
      if (o.ant) for (let i = 0; i < 3; i++) cil((u0 + u1) / 2 + (i - 1) * 4, (v0 + v1) / 2, 0.15, 4 + i, C(V3.PAL.metal), 0.1, o.p * 3.6);
      const mu = lado < 0 ? u1 + 3 : u0 - 3; for (let v = v0 + 4; v < v1; v += 8) arbol(mu - (lado < 0 ? -1 : 1) * 0.6 * 0, v, 0.75);
    };
    fac(-1, -34, -17, { fac: 'vidrio', tint: V3.PAL.vidrioAzul, p: 4, ant: 1 });
    fac(-1, -13, 5, { fac: 'concreto', tint: V3.PAL.c_e4e0d8, p: 5, aula: 1 });
    fac(-1, 9, 26, { fac: 'piedra', tint: V3.PAL.c_f2e8d6, p: 3, hip: tejaR, col: 1 });
    fac(1, -34, -17, { fac: 'ladrillo', tint: V3.PAL.c_ffffff, p: 4, hip: tejaG });
    fac(1, -13, 5, { fac: 'piedra', tint: V3.PAL.c_f4ece0, p: 3, hip: tejaV, col: 1 });
    fac(1, 9, 26, { fac: 'estuco', tint: V3.PAL.c_f4e7c4, p: 3, roof: C(V3.PAL.c_b8bec4) });

    /* ---- biblioteca central con rotonda ---- */
    { const bib = rect(-17, 17, 24, 38, 'f'); E.block(bib, y0, y0 + 11, { fac: 'ladrillo', tint: C(V3.PAL.c_f2e4d2), floorH: 3.6, azotea: false, parapeto: false }); E.base(bib, y0); E.hip(bib, y0 + 11, 3, tejaR); door(bib, 0.5, { w: 3.2, h: 3.4 });
      const p = P(0, 38); E.cyl(p[0], y0, p[1], 8.4, 13, C(V3.PAL.c_e6dccb), 8.4); E.dome(p[0], y0 + 13, p[1], 8.4, C(V3.PAL.c_5c97c8)); for (let i = 0; i < 7; i++) cil(-6.5 + i * 2.2, 22.6, 0.3, 4.6, blanco, 0.3);
      E.box(R(-8, 8, 21.4, 23), y0 + 4.6, y0 + 5.2, C(V3.PAL.c_e6dccb)); arbol(-22, 30, 1.0); arbol(22, 30, 1.0); arbol(-22, 40, 1.0); arbol(22, 40, 1.0); banda([0, 23], [0, 24], 4, 0.115, cam); }

    /* ---- residencias de estudiantes ---- */
    for (const [u0, u1] of [[-57, -45], [-43, -31]]) { const r = rect(u0, u1, 31, 45, u0 < -50 ? 'r' : 'f'); E.block(r, y0, y0 + 18, { fac: 'ladrillo', tint: C(V3.PAL.c_e8d2b8), floorH: 3.6, azotea: true, parapeto: true }); E.base(r, y0); door(r, 0.5); }
    flat(-44.4, -43.6, 30, 46, 0.12, camB); for (const [u, v] of [[-50, 28], [-38, 28], [-38, 47]]) arbol(u, v, 0.85);

    /* ---- estadio: pista de atletismo, cancha y gradas ---- */
    { const cu = 44, cv = 38, a = 15, b = 9; E.flat(L(ell(cu, cv, a + 1.2, b + 1.2, 28)), y0 + 0.09, C(V3.PAL.c_8a8478)); E.flat(L(ell(cu, cv, a, b, 28)), y0 + 0.1, C(V3.PAL.c_b5523a)); E.flat(L(ell(cu, cv, a - 3.4, b - 3.4, 28)), y0 + 0.11, C(V3.PAL.c_4f9a48));
      E.flat(L(ell(cu, cv, a - 3.2, b - 3.2, 28)), y0 + 0.1, C(V3.PAL.c_b5523a)); E.flat(L(ell(cu, cv, a - 3.4, b - 3.4, 28)), y0 + 0.115, C(V3.PAL.c_4f9a48));
      flat(cu - 0.1, cu + 0.1, cv - b + 3.4, cv + b - 3.4, 0.13, blanco); flat(cu - a + 3.4, cu + a - 3.4, cv - 0.1, cv + 0.1, 0.0, blanco);
      for (let i = 0; i < 4; i++) E.box(R(cu - 12 + i * 0, cu + 12, cv + b + 2 + i * 1.2, cv + b + 3.2 + i * 1.2), y0, y0 + 0.8 + i * 0.8, C(V3.PAL.c_c8c4b8)); /* gradas */
      for (const s of [-1, 1]) { cil(cu + s * (a - 3.5), cv, 0.1, 3.2, blanco); E.box(R(cu + s * (a - 3.5) - 0.05, cu + s * (a - 3.5) + 0.05, cv - 1.4, cv + 1.4), y0 + 3.0, y0 + 3.1, blanco); }
      for (const [u, v] of [[cu - 18, cv - 10], [cu + 17, cv - 10]]) arbol(u, v, 0.9); banda([33, 24], [33, 28], 3, 0.115, camB); }

    /* ---- cerca perimetral con portón (deja libre el frente y el portón) ---- */
    const hierro = C(V3.PAL.c_2e3338);
    for (const [a, b] of [[[-hw + 0.5, -hd + 12], [-hw + 0.5, hd - 0.5]], [[hw - 0.5, -hd + 12], [hw - 0.5, hd - 0.5]], [[-hw + 0.5, hd - 0.5], [hw - 0.5, hd - 0.5]]]) E.cerca(P(a[0], a[1]), P(b[0], b[1]), hierro, 1.9);
    for (const s of [-1, 1]) { E.box(R(s * 4.2 - 0.6, s * 4.2 + 0.6, -hd + 11.4, -hd + 12.6), y0, y0 + 3.4, C(V3.PAL.c_d8d2c4)); E.box(R(s * 4.2 - 0.8, s * 4.2 + 0.8, -hd + 11.2, -hd + 12.8), y0 + 3.4, y0 + 3.7, C(V3.PAL.c_d8d2c4)); }
  };
  /* ================= campus libre (estilo Cities: Skylines): elementos que se colocan dentro del área dibujada ================= */
  const S = V3.Servicios, PK = () => S.PARQUE;
  const ELEM = [
    /* id, nombre, icono, grupo, ancho, fondo, costo, mant, puntos, alumnos, descripción */
    ['facultad', 'Facultad', '🏛️', 'aca', 26, 17, 14000, 110, 5, 300, 'Edificio de aulas de 4 pisos; el material cambia por facultad. Su entrada mira hacia el lado «abajo» al colocarlo (R gira).'],
    ['facultadAlta', 'Facultad en torre', '🏢', 'aca', 20, 16, 26000, 200, 8, 600, 'Torre de 8 pisos sobre un basamento: muchos alumnos en poco terreno.'],
    ['rectoria', 'Rectoría', '🏫', 'aca', 34, 20, 22000, 180, 8, 250, 'Edificio de gobierno con pórtico y torre del reloj. Da identidad al campus.'],
    ['bibliotecaU', 'Biblioteca central', '📚', 'aca', 26, 20, 13000, 120, 6, 350, 'Biblioteca con atrio de vidrio y cúpula.'],
    ['aulaMagna', 'Aula Magna', '🎭', 'aca', 24, 24, 18000, 140, 7, 500, 'Auditorio redondo con cúpula para actos y conferencias.'],
    ['laboratorios', 'Laboratorios', '🔬', 'aca', 24, 16, 15000, 150, 5, 300, 'Edificio de vidrio con extractores en la azotea.'],
    ['residencia', 'Residencia estudiantil', '🛏️', 'vida', 22, 14, 9000, 80, 4, 400, 'Cinco pisos de dormitorios con balcones.'],
    ['cafeteria', 'Cafetería', '☕', 'vida', 18, 13, 4500, 45, 2.5, 150, 'Comedor con toldos y mesas afuera.'],
    ['gimnasioU', 'Pabellón deportivo', '🏀', 'vida', 32, 24, 11000, 100, 4.5, 250, 'Pabellón cubierto con techo abovedado.'],
    ['pistaU', 'Pista de atletismo', '🏃', 'vida', 52, 32, 8000, 60, 4, 300, 'Pista oval con campo de césped.'],
    ['anfiteatro', 'Anfiteatro al aire libre', '🎶', 'vida', 18, 14, 3200, 20, 2.4, 120, 'Gradas en semicírculo frente a un escenario.'],
    ['parqueoU', 'Parqueo de estudiantes', '🅿️', 'vida', 22, 14, 2500, 15, 1.2, 60, 'Estacionamiento con líneas pintadas.'],
    ['bicicletero', 'Bicicletero', '🚲', 'vida', 4.2, 1.6, 400, 1, 0.5, 20, 'Soporte para bicicletas.'],
  ];
  for (const [id, n, ic, g, w, d, costo, mant, pts, cap, desc] of ELEM) { PK().add(id, n, ic, g, w, d, costo, mant, pts, cap, id === 'bicicletero', desc); PK().CAT[id].campus = true; }
  const GR = { aca: ['🎓', 'Edificios académicos'], vida: ['🧑‍🎓', 'Vida universitaria'] };
  S.menuCampus = () => {
    const CAT = PK().CAT, CAM = PK().CAMINOS, subs = [];
    subs.push({ icon: '🎓', nombre: 'Campus libre', items: [
      { id: 'cp_libre_c', icon: '🫧', nombre: 'Campus libre (curvo)', desc: 'Dibuja el contorno que quieras: toca puntos (toca el primero, ✓ o Enter cierra) o arrastra el dedo/ratón a mano alzada. Bordes redondeados. Costo 4 Ⓥ por m².', tool: { k: 'parque', m: 'libre', curvo: true, campus: true } },
      { id: 'cp_libre_e', icon: '🔷', nombre: 'Campus libre (esquinas)', desc: 'Contorno libre con esquinas rectas: punto por punto o a mano alzada.', tool: { k: 'parque', m: 'libre', curvo: false, campus: true } },
      { id: 'cp_area', icon: '🟩', nombre: 'Campus rectangular', desc: 'Dos clics marcan un lado y un tercero el fondo (16–180 m). Costo 4 Ⓥ por m². Luego traza caminos y coloca facultades, biblioteca, residencias y deporte: cada pieza sube el nivel del campus y atiende a más alumnos.', tool: { k: 'parque', m: 'area', campus: true } },
      { id: 'cp_quitar', icon: '🧹', nombre: 'Quitar elemento', desc: 'Clic en un elemento o camino del campus lo quita (devuelve el 50 %). Para demoler todo el campus usa Demoler.', tool: { k: 'parque', m: 'quitar', campus: true } }] });
    subs.push({ icon: '🛤️', nombre: 'Caminos de campus', items: Object.keys(CAM).map((k) => ({ id: 'cp_cam_' + k, icon: CAM[k].ic, nombre: CAM[k].n, desc: CAM[k].d + ' ' + CAM[k].c + ' Ⓥ por metro. Clic para cada punto; doble clic o Enter termina.', tool: { k: 'parque', m: 'camino', mat: k, campus: true } })) });
    for (const g of Object.keys(GR)) subs.push({ icon: GR[g][0], nombre: GR[g][1], items: Object.keys(CAT).filter((e) => CAT[e].g === g).map((e) => ({ id: 'cp_' + e, icon: CAT[e].ic, nombre: CAT[e].n, desc: CAT[e].desc + ' ' + V3.fmtMoney(CAT[e].costo) + ' · +' + CAT[e].pts + ' puntos · R gira. Debe ir dentro de un campus.', tool: { k: 'parque', m: 'elem', e, campus: true } })) });
    subs.push({ icon: '🌴', nombre: 'Paisaje del campus', items: ['arbol', 'palma', 'arboleda', 'banca', 'farola', 'fuente', 'plaza', 'estatua', 'pergola', 'flores'].map((e) => ({ id: 'cp_' + e, icon: CAT[e].ic, nombre: CAT[e].n, desc: CAT[e].desc + ' ' + V3.fmtMoney(CAT[e].costo) + ' · +' + CAT[e].pts + ' puntos.', tool: { k: 'parque', m: 'elem', e, campus: true } })) });
    return subs;
  };

  /* dibujo de cada elemento: H trae los ayudantes locales de parques.js (el frente mira a v negativo) */
  Campus.elem = function (id, H) {
    const { E, y0, Rr, box, flat, cyl, arbol, c, rng, hw, hd, blanco, metal } = H, hh = Math.round(rng() * 1000);
    const fachs = [['piedra', V3.PAL.c_f4ece0], ['ladrillo', V3.PAL.c_ffffff], ['concreto', V3.PAL.c_e4e0d8], ['estuco', V3.PAL.c_f4e7c4]], F = fachs[hh % 4];
    const door = (poly, t, op) => { try { E.door(poly, 0, t == null ? 0.5 : t, { w: 2.4, h: 2.7, vidrio: true, col: C(V3.PAL.c_2b3a4a), marquesina: true, techo: metal, ...op }); } catch (e) { /* sin puerta */ } };
    const gris = V3.col('concreto'), tejas = [C(V3.PAL.c_8a4a38), C(V3.PAL.c_4f6f62), C(V3.PAL.c_6c6f75)], ell2 = (cu, cv, a, b, n, Qf) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return Qf(cu + Math.cos(t) * a, cv + Math.sin(t) * b); });
    const Qm = (u, v) => Rr(u, u, v, v)[0], disc = H.disc;
    switch (id) {
      case 'facultad': { const p = Rr(-hw + 1, hw - 1, -hd + 1.6, hd - 1); E.block(p, y0, y0 + 14.4, { fac: F[0], tint: C(F[1]), floorH: 3.6, azotea: hh % 3 === 0, parapeto: hh % 3 === 0 }); E.base(p, y0); if (hh % 3) E.hip(p, y0 + 14.4, 2.4, tejas[hh % 3]); door(p, 0.5, { w: 3 });
        for (let i = -2; i <= 2; i++) cyl(i * 2.4, -hd + 0.8, 0.26, 4.2, blanco, 0.26); box(-5.4, 5.4, -hd + 0.3, -hd + 1.7, 4.2, 4.6, C(V3.PAL.c_e6dccb)); break; }
      case 'facultadAlta': { const b = Rr(-hw + 0.8, hw - 0.8, -hd + 1, hd - 1); E.block(b, y0, y0 + 7.2, { fac: 'concreto', tint: C(V3.PAL.c_e4e0d8), floorH: 3.6 }); E.base(b, y0); door(b, 0.5, { w: 3.2 });
        const t = Rr(-hw + 3, hw - 3, -hd + 4, hd - 2); E.block(t, y0 + 7.2, y0 + 7.2 + 28.8, { fac: 'vidrio', tint: C(V3.PAL.vidrioAzul), floorH: 3.6 }); break; }
      case 'rectoria': { const p = Rr(-hw + 1, hw - 1, -hd + 3, hd - 1), alas = Rr(-hw + 1, hw - 1, -hd + 3, hd - 5); E.block(p, y0, y0 + 10.8, { fac: 'piedra', tint: C(V3.PAL.c_f4ece0), floorH: 3.6, azotea: false, parapeto: false }); E.base(p, y0); E.hip(p, y0 + 10.8, 3, tejas[1]); door(p, 0.5, { w: 3.4, h: 3.5 });
        for (let i = -3; i <= 3; i++) cyl(i * 2.3, -hd + 1.6, 0.3, 5, blanco, 0.3); box(-8, 8, -hd + 0.6, -hd + 2.6, 5, 5.7, C(V3.PAL.c_e6dccb));
        E.block(Rr(-3.6, 3.6, -3, 4), y0 + 10.8, y0 + 21, { fac: 'piedra', tint: C(V3.PAL.c_f4ece0), floorH: 3.4, azotea: false, parapeto: false }); { const q = Qm(0, 0.5); E.cone(q[0], y0 + 21, q[1], 5, 5.5, tejas[1]); } break; }
      case 'bibliotecaU': { const p = Rr(-hw + 1, hw - 1, -hd + 3, 3); E.block(p, y0, y0 + 14.4, { fac: 'ladrillo', tint: C(V3.PAL.c_f2e4d2), floorH: 3.6, azotea: false, parapeto: false }); E.base(p, y0); E.hip(p, y0 + 14.4, 3, tejas[0]); door(p, 0.5, { w: 3.2, h: 3.4 });
        const q = Qm(0, 3 + (hd - 3) / 2 - 0.5), r = Math.min(hw - 2, hd - 4.5); E.cyl(q[0], y0, q[1], r, 11, C(V3.PAL.c_dfe9ee), r); E.dome(q[0], y0 + 11, q[1], r, C(V3.PAL.c_5c97c8)); for (let i = -2; i <= 2; i++) cyl(i * 2.4, -hd + 1.6, 0.26, 4.4, blanco, 0.26); box(-6.4, 6.4, -hd + 0.8, -hd + 2.4, 4.4, 4.9, C(V3.PAL.c_e6dccb)); break; }
      case 'aulaMagna': { const r = hw - 1.2, q = Qm(0, 0.8); E.cyl(q[0], y0, q[1], r, 9, C(V3.PAL.c_e9e3d6), r); E.cyl(q[0], y0 + 9, q[1], r + 0.5, 0.6, C(V3.PAL.c_7a2a3a), r + 0.5); E.dome(q[0], y0 + 9.6, q[1], r - 1.5, C(V3.PAL.c_cfd6dc));
        box(-5, 5, -hd + 0.3, -hd + 4, 0, 4.2, C(V3.PAL.c_d8d2c4)); box(-6, 6, -hd + 0.2, -hd + 4.8, 4.2, 4.6, C(V3.PAL.c_7a2a3a)); for (const u of [-4.4, 4.4]) cyl(u, -hd + 4.2, 0.22, 4.2, blanco, 0.22); box(-2, 2, -hd + 3.9, -hd + 4.1, 0.1, 2.6, C(V3.PAL.c_2b3a4a)); break; }
      case 'laboratorios': { const p = Rr(-hw + 1, hw - 1, -hd + 2, hd - 1); E.block(p, y0, y0 + 10.8, { fac: 'vidrio', tint: C(V3.PAL.vidrioAzul), floorH: 3.6 }); E.base(p, y0); door(p, 0.5, { w: 3 }); for (let i = 0; i < 3; i++) cyl(-hw + 5 + i * 6, hd - 4, 0.8, 3.2, C(V3.PAL.c_b8bec4), 0.6, 10.8); break; }
      case 'residencia': { const p = Rr(-hw + 1, hw - 1, -hd + 1.4, hd - 1); E.block(p, y0, y0 + 18, { fac: 'ladrillo', tint: C(V3.PAL.c_e8d2b8), floorH: 3.6, azotea: true, parapeto: true }); E.base(p, y0); door(p, 0.5); for (let k = 1; k < 5; k++) box(-hw + 1, hw - 1, -hd + 0.5, -hd + 1.4, k * 3.6, k * 3.6 + 0.14, blanco); break; }
      case 'cafeteria': { const p = Rr(-hw + 1, hw - 1, -hd + 5, hd - 1); E.block(p, y0, y0 + 4.2, { fac: 'estuco', tint: C(V3.PAL.c_f4e7c4), floorH: 4.2, roof: C(V3.PAL.c_b8bec4) }); E.base(p, y0); door(p, 0.5, { w: 3 }); box(-hw + 1, hw - 1, -hd + 2.4, -hd + 4.8, 3.2, 3.4, C(V3.PAL.c_d9453a));
        for (let i = 0; i < 4; i++) { const u = -hw + 3.2 + i * ((2 * hw - 6.4) / 3); cyl(u, -hd + 2, 0.55, 0.75, C(V3.PAL.c_e9e2d0), 0.55); cyl(u, -hd + 2, 0.05, 2.4, metal); } break; }
      case 'gimnasioU': { const p = Rr(-hw + 1, hw - 1, -hd + 2, hd - 1); E.block(p, y0, y0 + 8, { fac: 'metal', tint: C(V3.PAL.c_d8dce0), floorH: 8, roof: C(V3.PAL.c_5a6a78) }); E.base(p, y0); door(p, 0.5, { w: 3.4, h: 3.4 }); const mb = E.mb('plain'), n = 8, pt = (k, v) => { const an = Math.PI * k / n, q = Qm(-Math.cos(an) * (hw - 1), v); return [q[0], y0 + 8 + Math.sin(an) * 3.6, q[1]]; };
        for (let k = 0; k < n; k++) mb.quad(pt(k, hd - 1), pt(k + 1, hd - 1), pt(k + 1, -hd + 2), pt(k, -hd + 2), C(V3.PAL.c_5a6a78), 1, 1); box(-4, 4, -hd + 0.4, -hd + 2, 3.4, 3.7, C(V3.PAL.c_2a6fb0)); break; }
      case 'pistaU': { const a = hw - 1, b = hd - 1, Qf = Qm; flat(-hw, hw, -hd, hd, 0.07, V3.tint('hojaClara', -0.1)); E.flat(ell2(0, 0, a, b, 32, Qf), y0 + 0.09, C(V3.PAL.c_b5523a)); E.flat(ell2(0, 0, a - 3.8, b - 3.8, 32, Qf), y0 + 0.1, C(V3.PAL.c_4f9a48));
        flat(-0.1, 0.1, -b + 3.8, b - 3.8, 0.12, blanco); flat(-a + 3.8, a - 3.8, -0.1, 0.1, 0.12, blanco); for (const s of [-1, 1]) for (const u of [-1.4, 1.4]) box(s * (a - 3.9) - 0.05, s * (a - 3.9) + 0.05, u - 0.05, u + 0.05, 0, 2.6, blanco); for (let i = 0; i < 3; i++) box(-9, 9, b + 0.2 + i * 0.0, b + 0.2, 0, 0.0, blanco); break; }
      case 'anfiteatro': { const n = 5; flat(-hw, hw, -hd, hd, 0.07, C(V3.PAL.c_c9c5ba)); for (let k = 0; k < n; k++) { const r0 = 4 + k * 1.9, r1 = r0 + 1.7, pts = []; for (let i = 0; i <= 10; i++) { const t = Math.PI * (0.05 + 0.9 * i / 10); pts.push([Math.cos(t) * r1, Math.sin(t) * r1 + 1]); } for (let i = 10; i >= 0; i--) { const t = Math.PI * (0.05 + 0.9 * i / 10); pts.push([Math.cos(t) * r0, Math.sin(t) * r0 + 1]); } E.box(pts.map((q) => Qm(q[0], q[1] - hd * 0.5)), y0, y0 + 0.35 + k * 0.4, k % 2 ? C(V3.PAL.c_cfc5b0) : C(V3.PAL.c_b9ad98)); }
        box(-5, 5, -hd + 0.5, -hd + 4.2, 0, 0.9, C(V3.PAL.c_7a5a3a)); box(-5, 5, -hd + 0.5, -hd + 0.8, 0.9, 4.2, C(V3.PAL.c_7a2a3a)); break; }
      case 'parqueoU': { flat(-hw, hw, -hd, hd, 0.07, C(V3.PAL.asfalto)); for (let u = -hw + 1.8; u < hw - 0.5; u += 2.7) flat(u - 0.06, u + 0.06, -hd + 1, -1.2, 0.1, blanco), flat(u - 0.06, u + 0.06, 1.2, hd - 1, 0.1, blanco); { const pl = (E.info.plazas = E.info.plazas || []); for (let u = -hw + 1.8; u < hw - 3.2; u += 2.7) for (const [v0, v1] of [[-hd + 1, -1.2], [1.2, hd - 1]]) { const v = (v0 + v1) / 2, a = Qm(u + 1.35, v), b = Qm(u + 1.35, v + 1), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; pl.push({ x: a[0], z: a[1], tx: (b[1] - a[1]) / l, tz: -(b[0] - a[0]) / l, nx: (b[0] - a[0]) / l, nz: (b[1] - a[1]) / l }); } } break; }
      case 'bicicletero': for (let i = 0; i < 6; i++) box(-1.9 + i * 0.7, -1.8 + i * 0.7, -0.6, 0.6, 0, 0.7, metal); box(-2, 2, -0.6, -0.5, 0.7, 0.75, metal); break;
      default: break;
    }
  };

  /* ================= UASD — Ciudad Universitaria (recreación estilizada, edificio único de 200×150 m) =================
     Modernismo tropical dominicano: bloques de concreto blanco con brise-soleil, mural de mosaico, Plaza Alma Mater, Biblioteca «Pedro Mir»,
     Aula Magna redonda, Facultad de Humanidades en losa alta, palmas reales y flamboyanes. Coordenadas locales: frente (avenida) en v = -d/2. */
  Campus.uasd = function (k) {
    const { E, P, R, hw, hd, y0, blanco, met } = k, gris = k.gris, L = (a) => a.map(([u, v]) => P(u, v));
    const flat = (u0, u1, v0, v1, y, col) => E.flat(R(u0, u1, v0, v1), y0 + y, col), box = (u0, u1, v0, v1, h0, h1, col) => E.box(R(u0, u1, v0, v1), y0 + h0, y0 + h1, col);
    const cil = (u, v, r, h, col, rt, y) => { const p = P(u, v); E.cyl(p[0], y0 + (y || 0), p[1], r, h, col, rt); };
    const arbol = (u, v, kind, s) => { const p = P(u, v); try { E.tree(p[0], p[1], s || 1); } catch (e) { /* sin árbol */ } };
    const door = (poly, t, op) => { try { E.door(poly, 0, t == null ? 0.5 : t, { w: 3, h: 3, vidrio: true, col: C(V3.PAL.c_2b3a4a), marquesina: true, techo: met, ...op }); } catch (e) { /* sin puerta */ } };
    const blancoC = C(V3.PAL.c_efece4), azul = C(V3.PAL.c_2a5ea8), cam = V3.tint('concreto', 0.32), camB = V3.tint('concreto', 0.14), cesped = V3.tint('hojaClara', -0.04), cesped2 = V3.tint('hojaClara', -0.15);
    const rect = (u0, u1, v0, v1, m) => { const p = R(u0, u1, v0, v1); return m === 'l' ? [p[3], p[0], p[1], p[2]] : m === 'r' ? [p[1], p[2], p[3], p[0]] : m === 'b' ? [p[2], p[3], p[0], p[1]] : p; };
    const banda = (a, b, w, y, col) => { const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2; E.flat(L([[a[0] + nx, a[1] + nz], [b[0] + nx, b[1] + nz], [b[0] - nx, b[1] - nz], [a[0] - nx, a[1] - nz]]), y0 + y, col); };
    const ell = (cu, cv, a, b, n) => Array.from({ length: n }, (_, i) => { const t = (i / n) * Math.PI * 2; return [cu + Math.cos(t) * a, cv + Math.sin(t) * b]; });
    const banco = (u, v) => { box(u - 1.1, u + 1.1, v - 0.35, v + 0.35, 0.4, 0.55, C(V3.PAL.c_7a5a3a)); for (const s of [-1, 1]) box(u + s * 0.9 - 0.08, u + s * 0.9 + 0.08, v - 0.3, v + 0.3, 0, 0.4, gris); };
    const farola = (u, v) => { cil(u, v, 0.1, 4.4, C(V3.PAL.c_3a4046)); box(u - 0.3, u + 0.3, v - 0.3, v + 0.3, 4.4, 4.8, C(V3.PAL.c_f6e8b8)); };
    /* losa de concreto con brise-soleil: aletas verticales delante de la fachada que mira a `m` */
    const losa = (u0, u1, v0, v1, pisos, m, o) => {
      o = o || {}; const H = pisos * 3.8, p = rect(u0, u1, v0, v1, m); E.block(p, y0, y0 + H, { fac: o.fac || 'concreto', tint: C(o.tint || V3.PAL.c_efece4), floorH: 3.8, azotea: true, parapeto: true }); E.base(p, y0); door(p, 0.5, o.puerta);
      const largo = m === 'l' || m === 'r' ? v1 - v0 : u1 - u0, n = Math.floor(largo / 2.6);
      for (let i = 0; i <= n; i++) { const t = -largo / 2 + largo * i / n; let r; if (m === 'f' || !m) r = R(((u0 + u1) / 2) + t - 0.12, ((u0 + u1) / 2) + t + 0.12, v0 - 0.85, v0 + 0.02); else if (m === 'b') r = R(((u0 + u1) / 2) + t - 0.12, ((u0 + u1) / 2) + t + 0.12, v1 - 0.02, v1 + 0.85); else if (m === 'r') r = R(u1 - 0.02, u1 + 0.85, ((v0 + v1) / 2) + t - 0.12, ((v0 + v1) / 2) + t + 0.12); else r = R(u0 - 0.85, u0 + 0.02, ((v0 + v1) / 2) + t - 0.12, ((v0 + v1) / 2) + t + 0.12); E.box(r, y0 + 3.8, y0 + H - 0.6, blanco); }
      if (o.acento) { const a = m === 'l' ? R(u0 - 0.1, u0 + 0.05, v0 + 1, v1 - 1) : m === 'r' ? R(u1 - 0.05, u1 + 0.1, v0 + 1, v1 - 1) : R(u0 + 1, u1 - 1, v0 - 0.1, v0 + 0.05); E.box(a, y0 + H - 1.1, y0 + H, o.acento); }
      return H; };
    const palma = (u, v) => arbol(u, v, 2, 1.05), flam = (u, v) => arbol(u, v, 3, 1.1);

    /* terreno: césped general, cuadrángulo central y plazas */
    flat(-hw + 1, hw - 1, -hd + 1, hd - 1, 0.07, cesped); flat(-46, 46, -20, 22, 0.08, cesped2);
    /* plaza Alma Mater (frente) */
    flat(-48, 48, -hd + 2, -hd + 34, 0.1, cam); for (let i = -4; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) flat(i * 12, i * 12 + 12, -hd + 2 + j * 8, -hd + 10 + j * 8, 0.115, V3.tint('concreto', 0.2));
    cil(0, -hd + 18, 6, 0.7, C(V3.PAL.c_d8d6ce)); cil(0, -hd + 18, 5.4, 0.15, C(V3.PAL.c_4aa8c8), 5.4, 0.7); cil(0, -hd + 18, 1.4, 5.5, C(V3.PAL.c_d8d6ce), 0.9, 0.7); { const p = P(0, -hd + 18); E.dome(p[0], y0 + 6.2, p[1], 1.1, C(V3.PAL.c_c8a24a)); }
    for (const u of [-30, -22, 22, 30]) { cil(u, -hd + 6, 0.08, 9, C(V3.PAL.c_c8c8c8)); box(u + 0.05, u + 2.4, -hd + 5.95, -hd + 6.05, 7, 8.7, u < 0 ? C(V3.PAL.c_2a5ea8) : C(V3.PAL.blanco)); }
    /* arco de entrada */
    for (const s of [-1, 1]) box(s * 7 - 1, s * 7 + 1, -hd + 1, -hd + 3, 0, 6.5, blancoC); box(-8, 8, -hd + 1, -hd + 3, 6.5, 8.4, azul);
    for (let i = -6; i <= 6; i++) { if (Math.abs(i) < 2) continue; palma(i * 7.2, -hd + 4.5); } for (const u of [-38, -26, 26, 38]) palma(u, -hd + 24);
    for (let i = 0; i < 6; i++) banco(-30 + i * 12, -hd + 28);
    /* rectoría y edificio administrativo, al fondo de la plaza */
    losa(-34, 34, -hd + 38, -hd + 54, 6, 'f', { tint: V3.PAL.c_f2eee4, acento: azul, puerta: { w: 5, h: 3.8 } }); box(-9, 9, -hd + 35, -hd + 38, 3.8, 4.2, blancoC); for (const u of [-8, -4, 0, 4, 8]) cil(u, -hd + 36, 0.3, 3.8, blanco, 0.3);
    box(-2, 2, -hd + 46, -hd + 50, 22.8, 30, blancoC); box(-2.4, 2.4, -hd + 45.6, -hd + 50.4, 30, 30.6, azul);
    /* ejes y caminos */
    banda([0, -hd + 34], [0, hd - 28], 6, 0.12, cam); banda([-hw + 6, 2], [hw - 6, 2], 5, 0.12, cam);
    for (const [a, b] of [[[-44, -18], [44, 20]], [[44, -18], [-44, 20]]]) banda(a, b, 3, 0.125, camB);
    E.flat(L(ell(0, 2, 9, 9, 24)), y0 + 0.13, cam); cil(0, 2, 4.4, 0.6, C(V3.PAL.c_d8d6ce)); cil(0, 2, 3.8, 0.12, C(V3.PAL.c_4aa8c8), 3.8, 0.6); cil(0, 2, 0.5, 3.2, C(V3.PAL.c_d8d6ce), 0.3, 0.6);
    for (let i = 0; i < 8; i++) { const t = i * Math.PI / 4; banco(Math.cos(t) * 11, 2 + Math.sin(t) * 11); }
    for (const s of [-1, 1]) for (let v = -18; v <= 22; v += 8) { if (Math.abs(v - 2) < 4) continue; palma(s * 24, v); flam(s * 36, v + 4); farola(s * 20, v + 4); }
    /* facultades en losas a los costados, mirando a la plaza central */
    losa(-96, -58, -hd + 34, -hd + 54, 7, 'r', { tint: V3.PAL.c_f2eee4, puerta: { w: 4 } }); /* Humanidades */
    { const mu = [V3.PAL.c_d9453a, V3.PAL.c_f2c94c, V3.PAL.c_2a6fb0, V3.PAL.c_2a9d5a, V3.PAL.c_e08a3a, V3.PAL.blanco]; for (let i = 0; i < 7; i++) for (let j = 0; j < 3; j++) E.box(R(-58 - 0.05, -58 + 0.18, -hd + 38 + i * 2.2, -hd + 38 + i * 2.2 + 2, ), y0 + 3.6 + j * 3.6, y0 + 3.6 + j * 3.6 + 3.2, C(mu[(i * 2 + j * 3) % 6])); } /* mural de mosaico */
    losa(-96, -58, -hd + 60, -hd + 80, 5, 'r', { tint: V3.PAL.c_e8e4da, acento: azul }); losa(-96, -58, -hd + 86, -hd + 104, 4, 'r', { tint: V3.PAL.c_f2eee4 });
    losa(58, 96, -hd + 34, -hd + 54, 6, 'l', { tint: V3.PAL.c_e4e0d8, acento: azul }); losa(58, 96, -hd + 60, -hd + 80, 5, 'l', { tint: V3.PAL.c_f2eee4 }); losa(58, 96, -hd + 86, -hd + 104, 5, 'l', { tint: V3.PAL.c_e8e4da, acento: azul });
    for (const s of [-1, 1]) { banda([s * 52, -hd + 34], [s * 52, hd - 20], 4, 0.12, camB); for (let v = -hd + 40; v < hd - 24; v += 9) { palma(s * 54, v); } }
    /* biblioteca «Pedro Mir» al fondo del eje */
    { const H = losa(-28, 28, hd - 62, hd - 36, 5, 'f', { fac: 'vidrio', tint: V3.PAL.c_b8d4ea, puerta: { w: 5, h: 3.8 } }); box(-30, 30, hd - 64, hd - 62, H - 0.4, H + 0.6, blancoC); box(-12, 12, hd - 66, hd - 62, 0, 4.2, blancoC); for (const u of [-10, -5, 0, 5, 10]) cil(u, hd - 64.6, 0.3, 4.2, blanco, 0.3); }
    /* aula magna redonda y teatro */
    { const cu = -64, cv = hd - 22; cil(cu, cv, 15, 10, blancoC, 15); { const p = P(cu, cv); E.dome(p[0], y0 + 10, p[1], 14, C(V3.PAL.c_d6dbe0)); } cil(cu, cv, 15.4, 1, azul, 15.4, 10); box(cu - 6, cu + 6, cv - 20, cv - 13, 0, 4.4, blancoC); box(cu - 7, cu + 7, cv - 20.4, cv - 12.6, 4.4, 4.9, azul); for (const u of [-5, 5]) cil(cu + u, cv - 19.4, 0.3, 4.4, blanco, 0.3); banda([cu, cv - 20], [cu, cv - 30], 4, 0.12, camB); }
    losa(-38, -8, hd - 22, hd - 6, 3, 'f', { tint: V3.PAL.c_e8e4da }); losa(8, 38, hd - 22, hd - 6, 3, 'f', { tint: V3.PAL.c_e8e4da, acento: azul }); /* salud y bellas artes */
    /* deportes: pabellón, cancha y piscina */
    { const p = rect(54, 96, hd - 30, hd - 8, 'f'); E.block(p, y0, y0 + 9, { fac: 'metal', tint: C(V3.PAL.c_dfe3e6), floorH: 9, roof: C(V3.PAL.c_5a6a78) }); E.base(p, y0); door(p, 0.5, { w: 4 }); box(54, 96, hd - 31, hd - 30, 9, 9.6, azul); }
    { const u0 = 56, u1 = 94, v0 = hd - 62, v1 = hd - 36; flat(u0, u1, v0, v1, 0.09, C(V3.PAL.c_3c6e9a)); flat(u0 + 1, u1 - 1, v0 + 1, v1 - 1, 0.1, C(V3.PAL.c_4f86b4)); for (const [a, b, e, f] of [[u0 + 1, u1 - 1, v0 + 1, v0 + 1.15], [u0 + 1, u1 - 1, v1 - 1.15, v1 - 1], [u0 + 1, u0 + 1.15, v0 + 1, v1 - 1], [u1 - 1.15, u1 - 1, v0 + 1, v1 - 1], [(u0 + u1) / 2 - 0.08, (u0 + u1) / 2 + 0.08, v0 + 1, v1 - 1]]) flat(a, b, e, f, 0.12, blanco); }
    flat(40, 54, hd - 62, hd - 40, 0.09, C(V3.PAL.c_6bb4d4)); box(39.6, 54.4, hd - 62.4, hd - 62, 0, 0.5, blancoC); box(39.6, 54.4, hd - 40, hd - 39.6, 0, 0.5, blancoC);
    /* parqueos laterales y árboles de relleno */
    for (const [u0, u1] of [[-98, -62], [62, 98]]) { flat(u0, u1, -hd + 2, -hd + 30, 0.09, C(V3.PAL.asfalto)); for (let u = u0 + 1.6; u < u1 - 0.5; u += 2.7) flat(u - 0.06, u + 0.06, -hd + 3, -hd + 9, 0.12, blanco), flat(u - 0.06, u + 0.06, -hd + 23, -hd + 29, 0.12, blanco); }
    for (const [u, v] of [[-40, 40], [40, 40], [-76, hd - 50], [76, hd - 4], [-90, hd - 6], [0, hd - 8], [-48, hd - 28], [48, hd - 28]]) flam(u, v);
    const hierro = C(V3.PAL.c_2e3338); for (const [a, b] of [[[-hw + 0.5, -hd + 0.5], [-hw + 0.5, hd - 0.5]], [[hw - 0.5, -hd + 0.5], [hw - 0.5, hd - 0.5]], [[-hw + 0.5, hd - 0.5], [hw - 0.5, hd - 0.5]]]) E.cerca(P(a[0], a[1]), P(b[0], b[1]), hierro, 2);
    for (const s of [-1, 1]) E.cerca(P(s * 9, -hd + 0.5), P(s * (hw - 0.5), -hd + 0.5), hierro, 2);
  };
})();
