/* Valletrópolis v3 — landmarks de Santo Domingo (servicios únicos, a escala 1:1).
   Son servicios normales (cat 'un', unico): se colocan con Servicios.colocar / colocarEn, cubren por calle, se mueven, giran y se demuelen como los demás.
   Se dibujan con las piezas comunes del juego (E.block, E.box, tornos de V3.Props.G) y la paleta; nada de modelos aparte.
   Referencias: Faro a Colón (cruz de hormigón de 210 × 59 m, J. L. Gleave 1931, terminado en 1992), Obelisco Hembra del Malecón (1944),
   Palacio Nacional (neoclásico, Guido D'Alessandro 1944-47, 18.000 m² construidos), Fortaleza Ozama (Torre del Homenaje, 1502), Alcázar de Colón (1510-14).
   Los puentes (Flotante, Mella = celosía, Juan Bosch = atirantado con dos torres de 63 m) son estilos de puentes.js, no servicios.
   Cada modelo: local u = a lo largo del frente, v = hacia el fondo (el frente mira a -v, hacia la calle). */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, S = V3.Servicios, PI = Math.PI, C = (h) => new T.Color(K(h));
  /* colores exactos nuevos (c_RRGGBB) para los modelos: se registran en la paleta del juego */
  function K(h) { const k = 'c_' + h; if (V3.PAL[k] === undefined) V3.PAL[k] = parseInt(h, 16); return V3.PAL[k]; }

  /* huellas reales (Overture Maps 2026-12-16 © OpenStreetMap contributors, ODbL): polígonos en metros, u = eje largo girado `rot` (rad, x este, z sur), centrados en su caja; lat/lon = centro real */
  const HUELLAS = {"faroColon":{"rot":2.9922,"lat":18.478639,"lon":-69.867489,"w":208.9,"d":51.6,"polys":[[[104.5,1.5],[104.4,-7.3],[82.0,-7.4],[82.0,-25.8],[69.7,-25.8],[59.7,-25.8],[59.8,-6.9],[-104.5,-7.0],[-104.5,1.6],[-104.4,10.5],[60.7,10.6],[60.7,25.8],[72.6,25.8],[82.0,25.8],[82.0,11.9],[104.5,11.9]]]},"palacioNacional":{"rot":-0.3131,"lat":18.474573,"lon":-69.897802,"w":106.8,"d":62.5,"polys":[[[36.5,-27.4],[6.9,-27.4],[6.8,-30.0],[-5.6,-30.0],[-5.5,-27.9],[-34.3,-27.9],[-34.3,-31.2],[-53.2,-31.3],[-53.1,-13.6],[-50.4,-13.6],[-50.3,9.3],[-53.4,9.3],[-53.3,31.3],[-35.0,31.3],[-35.0,28.4],[-10.9,28.4],[-10.9,30.4],[10.9,30.4],[10.9,28.0],[33.2,28.0],[33.2,30.6],[53.4,30.6],[53.3,10.7],[50.4,10.7],[50.3,-11.3],[53.4,-11.3],[53.3,-29.9],[36.4,-29.9]],[[-34.3,-31.2],[-53.2,-31.3],[-53.1,-13.6],[-50.4,-13.6],[-50.3,9.3],[-53.4,9.3],[-53.3,31.3],[-35.0,31.3],[-35.0,28.4],[-10.9,28.4],[-10.9,30.4],[10.9,30.4],[10.9,28.0],[33.2,28.0],[33.2,30.6],[53.4,30.6],[53.3,10.7],[50.4,10.7],[50.3,-11.3],[53.4,-11.3],[53.3,-29.9],[36.4,-29.9],[36.5,-27.4],[6.9,-27.4],[6.8,-30.0],[-5.6,-30.0],[-5.5,-27.9],[-34.3,-27.9]]]},"alcazarColon":{"rot":1.3035,"lat":18.477423,"lon":-69.882713,"w":46.6,"d":17.1,"polys":[[[-23.3,-8.6],[-23.3,8.6],[23.3,8.6],[23.3,-8.6]]]},"catedral":{"rot":2.9511,"lat":18.472994,"lon":-69.883974,"w":74.1,"d":40.1,"polys":[[[37.0,-7.5],[36.9,-19.8],[-37.0,-20.0],[-36.8,5.8],[-31.8,5.8],[-31.7,20.0],[23.7,20.0],[23.4,-7.4]]]}};
  const L0 = (id, n, ic, w, d, costo, mant, cob, r, cap, tipo, extra) => ({ id, cat: 'un', n, ic, w, d, costo, mant, cob, r, m: 'landmark', c: Object.assign({ tipo }, extra || {}), unico: true, _cap: cap });
  const LISTA = [
    L0('faroColon', 'Faro a Colón', '✝️', 240, 110, 260000, 1500, 'cul', 700, 16000, 'faro'),
    L0('obelisco', 'Obelisco del Malecón', '🗿', 40, 40, 30000, 120, 'cul', 260, 3000, 'obelisco'),
    L0('fortalezaOzama', 'Fortaleza Ozama', '🏰', 150, 110, 120000, 800, 'cul', 420, 6000, 'fortaleza'),
    L0('alcazarColon', 'Alcázar de Colón', '🏛️', 80, 60, 70000, 450, 'cul', 320, 3500, 'alcazar'),
    L0('vallaPuerto', 'Muelle con valla y silos', '🌾', 170, 70, 90000, 700, 'ind', 300, 3000, 'vallaPuerto'),
    Object.assign(L0('manzanaColonial', 'Manzana colonial', '🏘️', 60, 60, 40000, 260, 'cul', 220, 2000, 'colonial'), { unico: false }),
    L0('muroCaamano', 'Muralla de la Av. Caamaño', '🧱', 150, 40, 45000, 300, 'cul', 200, 1000, 'muroCaamano'),
    L0('catedralPrimada', 'Catedral Primada de América', '⛪', 110, 100, 90000, 600, 'cul', 340, 5000, 'catedral'),
    L0('palacioNacional', 'Palacio Nacional', '🏛️', 140, 120, 190000, 1300, 'gob', 620, 14000, 'palacioNac', { flag: K('2a6fb0') }),
  ];
  const DESC = {
    faroColon: 'Monumento en forma de cruz de 210 × 59 m, de hormigón, con 157 reflectores que proyectan una cruz de luz en el cielo de noche. Solo uno por ciudad.',
    obelisco: 'Obelisco de piedra de 40 m sobre el Malecón, con su mural pintado en las cuatro caras. Solo uno por ciudad.',
    palacioNacional: 'Sede del gobierno: palacio neoclásico de piedra clara con pórtico de columnas, cúpula central y dos alas, rodeado de jardines. Solo uno por ciudad.',
    manzanaColonial: 'Manzana de la Zona Colonial: casas de uno y dos pisos de colores pastel con techo de teja, balcones, zaguán y patio interior con árboles. Se puede poner varias.',
    muroCaamano: 'Muralla alta de piedra con garitas que sigue la curva de la avenida frente al puerto, con acera y árboles. Solo una por ciudad.',
    catedralPrimada: 'Primera catedral de América (1512-40), de piedra coralina, con fachada de tres portadas y campanario, frente al Parque Colón y su estatua. Huella real de 2.500 m². Solo una por ciudad.',
    fortalezaOzama: 'Fortaleza de 1502 sobre el río Ozama: muralla almenada con garitas, Torre del Homenaje, puerta de Carlos III y plaza de armas. Solo una por ciudad.',
    alcazarColon: 'Palacio colonial de coral de 1510-14, de dos plantas con galerías de arcos hacia la plaza. Solo uno por ciudad.',
    vallaPuerto: 'Borde del puerto junto a la avenida: valla de postes con malla y alambre de púas, contenedores y el conjunto de silos de grano. Solo uno por ciudad.',
  };
  for (const d of LISTA) { S.CAP[d.id] = d._cap; delete d._cap; S.registrar(d); }

  /* ---------- caja de herramientas de un sitio ---------- */
  function kit(E, SV, H) {
    const { x, z, rot } = SV, y0 = H.y0, mb = E.mb('plain'), G = V3.Props.G, P = H.P, R = H.R;
    const q = new T.Quaternion(), eu = new T.Euler(), sc = new T.Vector3(), ps = new T.Vector3();
    /* g: pone una geometría en (u, altura, v) con giro ry y color hex */
    const g = (geo, u, y, v, ry, hex, s, sy) => { eu.set(0, -rot + (ry || 0), 0); q.setFromEuler(eu); const p = P(u, v); ps.set(p[0], y0 + y, p[1]); sc.set(s || 1, sy || s || 1, s || 1); V3.addGeo(mb, geo, new T.Matrix4().compose(ps, q, sc), C(hex)); };
    const box = (u0, u1, v0, v1, ya, yb, hex) => E.box(R(u0, u1, v0, v1), y0 + ya, y0 + yb, C(hex));
    const flat = (u0, u1, v0, v1, y, hex) => E.flat(R(u0, u1, v0, v1), y0 + y, C(hex));
    const tree = (u, v, s) => { const p = P(u, v); E.tree(p[0], p[1], s || 0.9); };
    /* objeto del catálogo común (V3.Props): fuente, banca, farola, estatua… */
    const prop = (id, u, v, phi, o) => V3.Props.local(E, P, y0, id, u, v, phi || 0, o);
    const palma = (u, v, s) => { const p = P(u, v); E.tree(p[0], p[1], s || 1, 2); };
    const cyl = (u, v, r, h, hex, ya, rt) => { const p = P(u, v); E.cyl(p[0], y0 + (ya || 0), p[1], r, h, C(hex), rt); };
    /* polígono local → mundo */
    const W = (poly) => poly.map((a) => P(a[0], a[1]));
    const blk = (poly, ya, yb, o) => { try { E.block(W(poly), y0 + ya, y0 + yb, o); } catch (er) { console.error('[Vallesol] landmark block', er); } };
    const encoge = (p, f) => { const cx = p.reduce((s, a) => s + a[0], 0) / p.length, cz = p.reduce((s, a) => s + a[1], 0) / p.length; return p.map((a) => [cx + (a[0] - cx) * f, cz + (a[1] - cz) * f]); };
    /* columna clásica: basa, fuste con éntasis y capitel acampanado (r = radio del fuste abajo) */
    const columna = (u, v, r, h, ya, hex) => g(G.lathe([[r * 1.35, 0], [r * 1.35, h * 0.025], [r * 1.12, h * 0.04], [r, h * 0.06], [r * 1.02, h * 0.4], [r * 0.9, h * 0.9], [r * 1.0, h * 0.91], [r * 1.35, h * 0.94], [r * 1.5, h * 0.95], [r * 1.5, h * 0.985], [r * 1.6, h * 0.985], [r * 1.6, h], [0, h]], 12, true), u, ya || 0, v, 0, hex || 'efe9da');
    const fila = (n, u0, u1, v, r, h, ya, hex) => { for (let i = 0; i < n; i++) columna(n === 1 ? (u0 + u1) / 2 : u0 + (u1 - u0) * i / (n - 1), v, r, h, ya, hex); };
    /* escalinata en v decreciente hacia el frente */
    const gradas = (u0, u1, v0, n, alto, prof, hex) => { for (let i = 0; i < n; i++) box(u0 - i * 0.4, u1 + i * 0.4, v0 - (n - i) * prof, v0 + 0.2, 0, alto * (i + 1) / n, hex || 'cfc9bb'); };
    /* frontón triangular sobre un pórtico entre u0 y u1, con base en y */
    const fronton = (u0, u1, v0, v1, y, alto, hex) => { const pts = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], w = W(pts); E.gable([w[0], w[1], w[2], w[3]].map((a) => a), y0 + y, alto, C(hex), C(hex)); };
    const mastil = (u, v, h, hexBandera) => { cyl(u, v, 0.12, h, '9aa3ab'); const a = P(u, v), b = P(u + 2.6, v); E.mb('plain').quad([a[0], y0 + h - 0.1, a[1]], [b[0], y0 + h - 0.1, b[1]], [b[0], y0 + h - 1.8, b[1]], [a[0], y0 + h - 1.8, a[1]], C(hexBandera), 1, 1); };
    /* muro grueso entre dos puntos locales (con almenas opcionales) */
    const muro = (a, b, h, t, hex, ya, almenas) => { const dx = b[0] - a[0], dv = b[1] - a[1], l = Math.hypot(dx, dv) || 1, nx = -dv / l * t / 2, nv = dx / l * t / 2; ya = ya || 0;
      E.box([P(a[0] - nx, a[1] - nv), P(b[0] - nx, b[1] - nv), P(b[0] + nx, b[1] + nv), P(a[0] + nx, a[1] + nv)], y0 + ya, y0 + ya + h, C(hex));
      if (almenas) for (let d = 0.6; d < l - 0.6; d += almenas * 2) { const c0 = d / l, c1 = Math.min(l, d + almenas) / l, p0 = [a[0] + dx * c0, a[1] + dv * c0], p1 = [a[0] + dx * c1, a[1] + dv * c1];
        E.box([P(p0[0] - nx, p0[1] - nv), P(p1[0] - nx, p1[1] - nv), P(p1[0] + nx, p1[1] + nv), P(p0[0] + nx, p0[1] + nv)], y0 + ya + h, y0 + ya + h + almenas * 0.9, C(hex)); } };
    /* pared con hueco de arco: ancho w × alto h, arco de ancho aw y alto ah (con imposta), grosor dp; centrada en u, base y */
    const arcoMuro = (u, v, w, h, aw, ah, dp, ya, hex, ry) => { const sh = new T.Shape(), r = aw / 2, yb = ah - r; sh.moveTo(-w / 2, 0); sh.lineTo(-r, 0); sh.lineTo(-r, yb); sh.absarc(0, yb, r, PI, 0, true); sh.lineTo(r, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h); sh.lineTo(-w / 2, 0);
      const geo = new T.ExtrudeGeometry(sh, { depth: dp, bevelEnabled: false, curveSegments: 10 }); geo.translate(0, 0, -dp / 2); g(geo, u, ya, v, ry || 0, hex); };
    /* tejado a cuatro aguas fijo (no depende del estilo de la región): cumbrera a lo largo del lado mayor */
    const teja = (u0, u1, v0, v1, ya, rise, hex, alero) => { alero = alero == null ? 0.6 : alero; u0 -= alero; u1 += alero; v0 -= alero; v1 += alero;
      const c = C(hex), y = y0 + ya, lu = (u1 - u0) >= (v1 - v0), kk = Math.min(u1 - u0, v1 - v0) / 2, h = Math.min(rise, kk * 0.9), um = (u0 + u1) / 2, vm = (v0 + v1) / 2;
      const A = [u0, v0, 0], B = [u1, v0, 0], Cc = [u1, v1, 0], D = [u0, v1, 0], r0 = lu ? [u0 + kk, vm, h] : [um, v0 + kk, h], r1 = lu ? [u1 - kk, vm, h] : [um, v1 - kk, h];
      const Q = (a, b, cc, d) => { const w = [a, b, cc, d].map((q) => { const pp = P(q[0], q[1]); return [pp[0], y + q[2], pp[1]]; }); mb.quad(w[0], w[1], w[2], w[3], c, 1, 1); };
      if (lu) { Q(A, B, r1, r0); Q(B, Cc, r1, r1); Q(Cc, D, r0, r1); Q(D, A, r0, r0); } else { Q(A, B, r0, r0); Q(B, Cc, r1, r0); Q(Cc, D, r1, r1); Q(D, A, r0, r1); } };
    return { x, z, rot, y0, P, R, prop, muro, arcoMuro, teja, g, box, flat, tree, palma, cyl, W, blk, encoge, columna, fila, gradas, fronton, mastil, G, mb, E, SV };
  }

  /* ---------- Faro a Colón: huella real de 209 × 52 m (brazo largo de ~16 m y brazo corto de 52 m a un cuarto del extremo) ---------- */
  function faroGeom() { const F = HUELLAS.faroColon.polys[0], us = F.map((q) => q[0]), cr = F.filter((q) => Math.abs(q[1]) > 12).map((q) => q[0]); return [Math.min(...cr), Math.max(...cr), Math.min(...us), Math.max(...us)]; }
  function faro(k, def, SV) {
    const { box, flat, encoge, palma, tree } = k, hw = SV.w / 2, hd = SV.d / 2, F = HUELLAS.faroColon.polys[0], us = F.map((q) => q[0]), umin = Math.min(...us), umax = Math.max(...us);
    const cruz = F.filter((q) => Math.abs(q[1]) > 12).map((q) => q[0]), cu0 = Math.min(...cruz), cu1 = Math.max(...cruz);
    flat(-hw + 1, hw - 1, -hd + 1, hd - 1, 0.05, '5d7f3c'); flat(-hw + 6, hw - 6, -hd + 3, -hd + 30, 0.09, 'bdb8ab');
    for (const s of [-1, 1]) for (let u = -hw + 12; u < hw - 10; u += 13) palma(u, s < 0 ? -hd + 6 : hd - 6, 1.1);
    for (let u = -hw + 10; u < hw - 8; u += 22) for (const v of [-hd + 9, hd - 9]) tree(u + 4, v + (v < 0 ? 8 : -8), 0.95);
    flat(umin - 6, umax + 6, -14, 14, 0.07, 'b4afa2'); flat(cu0 - 6, cu1 + 6, -34, 34, 0.07, 'b4afa2'); flat(-8, 8, -hd + 3, -30, 0.11, 'd2cdbf');
    /* terrazas de hormigón macizo, sin ventanas: perfil escalonado que se estrecha hacia la cumbre */
    const tiers = [[1, 0, 5], [0.975, 5, 9.5], [0.95, 9.5, 13.5], [0.925, 13.5, 17.3], [0.9, 17.3, 20.8], [0.875, 20.8, 24], [0.85, 24, 26.6]], tono = ['b3ae9f', 'b9b4a6', 'bfbaac', 'c4bfb1', 'c9c4b6', 'cdc8ba', 'd1ccbe'];
    tiers.forEach(([f, ya, yb], i) => { try { k.E.box(k.W(encoge(F, f)), k.y0 + ya + (i ? 0 : 0.2), k.y0 + yb, C(tono[i])); } catch (er) { console.error(er); } });
    /* aletas verticales en las caras largas y en los extremos del brazo corto */
    for (let u = umin + 6; u <= umax - 6; u += 5) if (u < cu0 - 1 || u > cu1 + 1) for (const s of [-1, 1]) box(u - 0.35, u + 0.35, s * 8.2, s * 9.0, 0.2, 24.5, 'a39e90');
    for (let v = -24; v <= 24; v += 3) if (Math.abs(v) > 10) for (const uu of [cu0, cu1]) box(uu - 0.4, uu + 0.4, v - 0.35, v + 0.35, 0.2, 24.5, 'a39e90');
    for (let u = umin + 10; u <= umax - 10; u += 10) if (u < cu0 - 3 || u > cu1 + 3) box(u - 2.4, u + 2.4, -1, 1, 26.6, 27.8, '8b877b');
    box(cu0 + 3, cu1 - 3, -22, 22, 26.6, 27.6, '8b877b');
    /* portada del brazo corto y lámparas de la cumbre (los haces se animan en animarFaro) */
    const cm = (cu0 + cu1) / 2; box(cm - 6, cm + 6, -29, -26.4, 0.2, 5, '7d796e'); box(cm - 4.5, cm + 4.5, -26.5, -26.1, 0.2, 4.2, '2b2d31');
    for (let u = umin + 6; u <= umax - 6; u += 6) if (u < cu0 - 2 || u > cu1 + 2) box(u - 0.45, u + 0.45, -0.45, 0.45, 27.8, 28.7, 'e9e4c6');
  }
  function animarFaro(it, J, ancla, rec) {
    /* los 157 reflectores de la cumbre: columnas de luz que se pierden en el cielo (de noche), y un haz giratorio */
    const [cu0, cu1, umin, umax] = faroGeom(), cm = (cu0 + cu1) / 2, g = ancla(0, 0, it.y0 + 28.7), pos = [], col = [], idx = [], N = 52, H = 380;
    const colm = (u, v, w) => { for (const [dx, dz] of [[w, 0], [0, w]]) { const o = pos.length / 3; pos.push(u - dx, 0, v - dz, u + dx, 0, v + dz, u + dx, H, v + dz, u - dx, H, v - dz); col.push(1, 1, 1, 1, 1, 1, 0, 0, 0, 0, 0, 0); idx.push(o, o + 1, o + 2, o, o + 2, o + 3); } };
    for (let i = 0; i < N; i++) { const t = i / (N - 1); colm(umin + 6 + t * (umax - umin - 12), 0, 0.55); }
    for (let i = 0; i < 12; i++) colm(cm, -24 + i * 48 / 11, 1.0);
    const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(col, 3)); geo.setIndex(idx);
    const mat = new T.MeshBasicMaterial({ color: K('fff4c0'), vertexColors: true, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
    const me = new T.Mesh(geo, mat); me.frustumCulled = false; g.add(me);
    const grp = new T.Group(); grp.position.set(cm, 0, 0); g.add(grp); const hm = new T.MeshBasicMaterial({ color: K('fff4c0'), transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide, fog: false });
    const haz = new T.Mesh(new T.PlaneGeometry(500, 2.2), hm); haz.position.set(250, 3, 0); haz.rotation.x = 0; grp.add(haz);
    rec.tareas.push((t, dt, V) => { const n = Math.max(0, (1 - V.dia) - 0.05); mat.opacity = n * 0.3; hm.opacity = n * 0.5; grp.rotation.y += dt * 0.5; });
  }

  /* ---------- Obelisco ---------- */
  function obeliscoM(k, def, SV) {
    const { g, flat, G, cyl } = k, H = 40, B = 3.0; /* media base del fuste, m */
    flat(-19, 19, -19, 19, 0.05, 'c3bfb2'); flat(-19, 19, -19, -16, 0.06, '5d7f3c');
    /* plaza circular de piedra con bancas y escalones */
    g(G.lathe([[0, 0], [15, 0], [15, 0.16], [0, 0.16]], 36), 0, 0, 0, 0, 'cfcabd');
    g(G.lathe([[4.6, 0.16], [4.6, 0.5], [4.2, 0.5], [4.2, 0.16]], 24), 0, 0, 0, 0, 'aaa597');
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4; k.prop('banca', Math.cos(a) * 12, Math.sin(a) * 12, a + PI / 2); }
    for (let i = 0; i < 4; i++) { const a = i * PI / 2; k.prop('farola', Math.cos(a) * 16, Math.sin(a) * 16, 0); }
    /* zócalo en tres escalones y fuste cuadrado que se afina; la punta es una pirámide */
    g(G.lathe([[7.4, 0], [7.4, 0.5], [6.7, 0.5], [6.7, 1.0], [5.9, 1.0], [5.9, 1.5], [5.3, 1.5], [5.3, 4.2], [5.0, 4.2], [4.3, 4.6], [0, 4.6]], 4, false), 0, 0.16, 0, PI / 4, 'd9d5c8');
    g(G.lathe([[B * 1.414 * 1.15, 4.6], [B * 1.414, 5.2], [B * 1.414 * 0.6, H], [B * 1.414 * 0.58, H + 0.02], [B * 1.414 * 0.62, H - 0.5], [0, H + 3.6]], 4, true), 0, 0.16, 0, PI / 4, 'e2ded1');
    /* mural: franjas y figuras de colores pegadas a cada cara (ligeramente separadas del fuste) */
    const col = ['7a3b2e', '2a6f8f', 'f2ede0', '3a7d44', '1f3f6b', 'c8513a', 'e8b33b'], cielo = ['c8513a', 'd9733a', 'e8933a', 'e8b33b', 'f0cf6a', 'b9d3c6', '7fb7c9', '4f8fc0', '2f6fb0'], rng = V3.rng(11);
    for (let f = 0; f < 4; f++) {
      const a = f * PI / 2, cx = Math.cos(a), cz = Math.sin(a), half = (h) => B * (1 - 0.42 * (h - 5.2) / (H - 5.2)) + 0.04; /* semiancho de la cara a la altura h */
      const cara = (du, dv, w2, yb, yt, hex) => { const hh = (yb + yt) / 2, s = half(hh); g(G.caja(w2, yt - yb, 0.08), cx * (s + 0.02) - cz * du, 0.16 + (yb + yt) / 2, cz * (s + 0.02) + cx * du, -a + PI / 2, hex); };
      for (let yb = 6; yb < H - 3; yb += 2.2) { const w2 = B * (1 - 0.42 * (yb - 5.2) / (H - 5.2)) * 1.6; cara(0, 0, w2, yb, yb + 2.2, cielo[Math.min(cielo.length - 1, Math.floor((yb - 6) / (H - 9) * cielo.length))]); }
      for (let n = 0; n < 16; n++) { const yb = 7 + rng() * (H - 14), w2 = 0.4 + rng() * 0.9; cara((rng() - 0.5) * 1.8, 0, w2, yb, yb + 1.2 + rng() * 2.6, col[Math.floor(rng() * col.length)]); }
      cara(0, 0, B * 1.2, 5.3, 6.4, '3a3f46');
    }
    cyl(0, 0, 0.1, 0.1, 'fff', 0);
  }

  /* ---------- Palacio Nacional: huella real de 107 × 62 m; color crema, pórtico con frontón y escudo, cúpula crema con óculos, galerías de arcos en los extremos, jardín de parterres y verja de hierro ---------- */
  function palacioNac(k, def, SV) {
    const { box, flat, blk, columna, fila, gradas, mastil, g, G, tree, palma, cyl, arcoMuro } = k, hw = SV.w / 2, hd = SV.d / 2;
    const crema = 'ecd9a8', claro = 'f3e8c8', sombra = '8a6e4a', seto = '2f6a36', seto2 = '3f7f3c';
    const Hp = HUELLAS.palacioNacional.polys.slice().sort((a, b) => Math.abs(polyA(b)) - Math.abs(polyA(a)))[0], vs = Hp.map((q) => q[1]), v0 = Math.min(...vs), v1 = Math.max(...vs), us = Hp.map((q) => q[0]), u0 = Math.min(...us), u1 = Math.max(...us);
    flat(-hw + 1, hw - 1, -hd + 1, hd - 1, 0.05, '6f9a45'); flat(-hw + 1, hw - 1, -hd + 1, -hd + 7, 0.08, '6b6e72');
    /* cuerpo de tres plantas con la huella real, en crema, con techo plano y balaustrada */
    blk(Hp, 0.2, 21, { fac: 'piedra', tint: C('fff0c4'), floorH: 6.0, roof: C(crema), parapeto: true, azotea: false });
    for (let u = u0 + 1; u < u1 - 0.5; u += 1.8) { box(u - 0.25, u + 0.25, v0 + 0.2, v0 + 0.7, 21, 22.1, claro); box(u - 0.25, u + 0.25, v1 - 0.7, v1 - 0.2, 21, 22.1, claro); }
    box(u0, u1, v0 - 0.3, v0 + 0.5, 20.6, 21.3, claro); box(u0, u1, v0 - 0.2, v0 + 0.3, 7.0, 7.5, claro); /* cornisa e imposta entre plantas */
    /* galerías de arcos en los dos extremos de la planta alta (como en las fotos) */
    for (const sg of [-1, 1]) { const ua = sg < 0 ? u0 + 1 : u1 - 19, ub = ua + 18, n = 6, pa = (ub - ua) / n; box(ua, ub, v0 - 0.4, v0 + 0.1, 7.5, 16, sombra);
      for (let i = 0; i < n; i++) { const uc = ua + pa * (i + 0.5); arcoMuro(uc, v0 - 0.3, pa, 8.0, pa - 1.0, 6.6, 0.6, 7.6, crema); } box(ua, ub, v0 - 0.7, v0 + 0.1, 15.6, 16.4, claro); }
    /* pórtico central: 6 columnas sobre el zócalo, frontón con escudo; cuerpo central más alto con ático bajo la cúpula */
    box(-16, 16, v0 - 9, v0, 0, 1.4, 'e0d0a0'); gradas(-7, 7, v0 - 9, 7, 1.4, 1.2, 'e8dab0');
    fila(6, -11.5, 11.5, v0 - 4.2, 0.95, 12.6, 1.4, 'f3e6c0'); box(-13, 13, v0 - 6.4, v0 - 1.4, 14.0, 15.0, claro);
    try { const w = [[-13, v0 - 6.4], [13, v0 - 6.4], [13, v0 - 1.4], [-13, v0 - 1.4]].map((a) => k.P(a[0], a[1])); k.E.gable([w[1], w[2], w[3], w[0]], k.y0 + 15.0, 3.8, C(claro), C(crema)); } catch (er) { /* sin frontón */ }
    for (let u = -10; u <= 10; u += 5) { try { const w = [[u - 1.5, v0 - 0.7], [u + 1.5, v0 - 0.7], [u + 1.5, v0 + 0.1], [u - 1.5, v0 + 0.1]].map((a) => k.P(a[0], a[1])); k.E.gable([w[1], w[2], w[3], w[0]], k.y0 + 13.4, 0.9, C(claro), C(crema)); } catch (er) { /* sin frontón */ } }
    box(-13, 13, v0 - 0.6, v0 + 3.4, 21, 25.6, crema); for (let u = -12.6; u < 13; u += 1.8) box(u - 0.25, u + 0.25, v0 - 0.4, v0 + 0.2, 25.6, 26.6, claro);
    g(G.lathe([[2.3, 0], [2.0, 0.5], [1.8, 1.4], [1.0, 2.2], [0, 2.3]], 16, true), 0, 18.4, v0 - 1.8, PI / 2, 'b8955a'); /* escudo nacional sobre el pórtico */
    /* tambor, cúpula crema acostillada con dos óculos y linterna con cupulín */
    const cz = v0 + 20;
    g(G.lathe([[12.4, 0], [12.4, 1.2], [11.2, 1.2], [11.2, 7.6], [11.8, 7.8], [11.8, 8.8], [0, 8.8]], 32), 0, 21.0, cz, 0, crema);
    for (let i = 0; i < 16; i++) { const a = i / 16 * PI * 2; box(Math.sin(a) * 11.5 - 0.4, Math.sin(a) * 11.5 + 0.4, cz + Math.cos(a) * 11.5 - 0.4, cz + Math.cos(a) * 11.5 + 0.4, 22.2, 28.6, claro); }
    g(G.lathe([[10.6, 0], [10.4, 1.4], [9.6, 3.8], [8.0, 6.8], [5.8, 9.6], [3.2, 11.6], [1.8, 12.4], [1.2, 12.9], [0, 13.2]], 32, true), 0, 29.8, cz, 0, crema);
    for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; g(G.caja(0.22, 13, 0.18), Math.sin(a) * 6.0, 29.8 + 4.6, cz + Math.cos(a) * 6.0, -a, 'dcc894', 1, 1); }
    for (const sx of [-1, 1]) g(G.bola(0.95, 10), sx * 4.6, 33.4, cz - 8.6, 0, sombra, 1, 0.8);
    g(G.lathe([[2.6, 0], [2.6, 3.0], [2.9, 3.1], [2.9, 3.5], [2.0, 3.6], [1.5, 5.0], [0.4, 6.0], [0.05, 6.8]], 12, true), 0, 42.5, cz, 0, claro);
    /* jardín: escalinata central ancha entre parterres de setos recortados, bolas topiarias y macizos de flores */
    const vj = -hd + 8, vf = v0 - 20;
    flat(-5, 5, vj, v0 - 9, 0.1, 'd8c89a'); flat(-hw + 8, hw - 8, vf - 1.2, vf + 1.3, 0.1, 'd8c89a');
    for (const sg of [-1, 1]) {
      box(Math.min(sg * 6.5, sg * 50), Math.max(sg * 6.5, sg * 50), vj + 2, v0 - 10, 0.05, 0.5, 'c9b98a'); box(Math.min(sg * 7.5, sg * 48), Math.max(sg * 7.5, sg * 48), vj + 5, v0 - 12, 0.5, 1.0, 'c9b98a');
      flat(sg * 8, sg * 46, vj + 6, v0 - 13, 1.05, '6fa045');
      for (let r = 0; r < 3; r++) { const ua = sg * (9 + r * 13), ub = sg * (18 + r * 13), lo = Math.min(ua, ub), hi = Math.max(ua, ub), va = vj + 4, vb = v0 - 13;
        box(lo, hi, va, va + 0.9, 1.0, 2.0, seto); box(lo, hi, vb - 0.9, vb, 1.0, 2.0, seto); box(lo, lo + 0.9, va, vb, 1.0, 2.0, seto); box(hi - 0.9, hi, va, vb, 1.0, 2.0, seto);
        flat(lo + 1, hi - 1, va + 1, vb - 1, 1.12, r % 2 ? 'c8503a' : 'e0b030');
        for (let q = va + 2; q < vb - 1; q += 5) { g(G.bola(0.8, 10), (lo + hi) / 2, 2.7, q, 0, seto2); cyl((lo + hi) / 2, q, 0.12, 0.9, '5a4a30', 1.2); } }
      for (let v = vj + 10; v < v0 - 12; v += 7) palma(sg * 52, v, 1.3);
    }
    /* verja: pilares de crema con globo blanco cada 12 m, barrotes de hierro negro, portada con arco de hierro forjado y escudo */
    const vz = -hd + 3.2;
    for (let u = -hw + 3; u <= hw - 3; u += 12) if (Math.abs(u) > 9) { box(u - 0.6, u + 0.6, vz - 0.6, vz + 0.6, 0.1, 4.0, crema); box(u - 0.8, u + 0.8, vz - 0.8, vz + 0.8, 4.0, 4.4, claro); g(G.bola(0.6, 10), u, 5.0, vz, 0, 'f4f4ee'); }
    for (let u = -hw + 3; u < hw - 3; u += 0.7) if (Math.abs(u) > 8.5) box(u - 0.04, u + 0.04, vz - 0.04, vz + 0.04, 0.3, 3.4, '1b1d22');
    box(-hw + 3, -8.5, vz - 0.06, vz + 0.06, 3.3, 3.5, '1b1d22'); box(8.5, hw - 3, vz - 0.06, vz + 0.06, 3.3, 3.5, '1b1d22');
    for (const sg of [-1, 1]) { box(sg * 8.5 - 1.0, sg * 8.5 + 1.0, vz - 1.0, vz + 1.0, 0.1, 5.4, crema); box(sg * 8.5 - 1.3, sg * 8.5 + 1.3, vz - 1.3, vz + 1.3, 5.4, 5.9, claro); g(G.bola(0.8, 10), sg * 8.5, 6.7, vz, 0, 'f4f4ee'); }
    g(G.arco(0, 4.2, 7.2, 0, PI, 0.1, 24, 6), 0, 0, vz, 0, '1b1d22'); g(G.arco(0, 4.2, 6.2, 0, PI, 0.06, 24, 6), 0, 0, vz, 0, '1b1d22'); for (let a = 0.15; a < PI; a += 0.2) g(G.barra([Math.cos(a) * 6.2, 4.2 + Math.sin(a) * 6.2, 0], [Math.cos(a) * 7.2, 4.2 + Math.sin(a) * 7.2, 0], 0.05, 4), 0, 0, vz, 0, '1b1d22'); box(-1.4, 1.4, vz - 0.2, vz + 0.2, 11.3, 12.2, '1b1d22');
    for (const u of [-14, 14]) k.prop('farola', u, vz + 3, 0);
    mastil(-18, vf + 4, 21, 'c83a3a'); mastil(-14, vf + 4, 21, '2a6fb0'); mastil(14, vf + 4, 21, '2a6fb0'); mastil(18, vf + 4, 21, 'c83a3a');
  }
  function polyA(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; }

  /* ---------- Fortaleza Ozama ---------- */
  function fortaleza(k, def, SV) {
    const { box, flat, muro, arcoMuro, teja, g, G, tree, palma, mastil, cyl } = k, hw = SV.w / 2, hd = SV.d / 2, pie = 'b9ae93', pie2 = 'a89d83', pat = 'c7bca0';
    /* explanada: césped, plaza de armas empedrada, aceras hacia la calle (frente = -v) */
    flat(-hw + 1, hw - 1, -hd + 1, hd - 1, 0.05, '62803f'); flat(-hw + 1, hw - 1, -hd + 1, -hd + 7, 0.08, 'b8b3a6');
    const x0 = -62, x1 = 62, z0 = -30, z1 = 36; /* muralla: 124 × 66 m */
    flat(x0 + 3, x1 - 3, z0 + 3, z1 - 3, 0.09, '6f9147'); flat(-5, 5, z0 + 3, z1 - 3, 0.1, 'b9b0a0'); flat(x0 + 3, x1 - 3, 2, 8, 0.1, 'b9b0a0'); flat(-16, 16, -8, 16, 0.1, 'b9b0a0');
    /* cortinas de 9 m con almenas y parapeto; la del frente tiene la puerta de Carlos III */
    muro([x0, z1], [x1, z1], 9, 2.6, pie, 0, 1.2); muro([x0, z0], [x0, z1], 9, 2.6, pie, 0, 1.2); muro([x1, z0], [x1, z1], 8, 2.6, pie, 0, 1.2);
    muro([x0, z0], [-8, z0], 9, 2.6, pie, 0, 1.2); muro([8, z0], [x1, z0], 9, 2.6, pie, 0, 1.2);
    /* puerta de Carlos III: dos pilares con arco de medio punto, dintel, escudo y puente levadizo de madera */
    arcoMuro(0, z0, 16, 10.5, 6, 6.6, 3.2, 0, pat); box(-8.6, 8.6, z0 - 1.9, z0 + 1.9, 10.5, 11.6, pat); box(-1.4, 1.4, z0 - 2.0, z0 - 1.6, 8, 9.6, '7a5a3a');
    box(-3, 3, z0 - 7, z0 - 1.6, 0, 0.35, '6b4e36');
    /* garitas: torretas cilíndricas en las esquinas con techo cónico, y en los lados mayores cada 30 m */
    const garita = (u, v) => { cyl(u, v, 1.6, 2.8, pat, 9); g(G.lathe([[2.1, 0], [2.1, 0.3], [1.8, 0.4], [1.8, 3.0], [2.3, 3.1], [0, 5.0]], 10, true), u, 11.8, v, 0, 'a9613f'); cyl(u, v, 0.65, 1.1, pie2, 7.9); };
    for (const [u, v] of [[x0, z0], [x1, z0], [x0, z1], [x1, z1], [-31, z0], [31, z0], [-31, z1], [31, z1], [0, z1]]) garita(u, v);
    /* Torre del Homenaje: torreón cuadrado de 15 × 15 m con cuatro torretas de esquina, galería y almenas (s. XVI) */
    const tu = -38, tv = 22;
    box(tu - 7.5, tu + 7.5, tv - 7.5, tv + 7.5, 0, 19, pie); box(tu - 8.2, tu + 8.2, tv - 8.2, tv + 8.2, 17.2, 18.4, pat);
    muro([tu - 7.5, tv - 7.5], [tu + 7.5, tv - 7.5], 0.01, 0.01, pie, 19, 1.3); muro([tu + 7.5, tv - 7.5], [tu + 7.5, tv + 7.5], 0.01, 0.01, pie, 19, 1.3); muro([tu + 7.5, tv + 7.5], [tu - 7.5, tv + 7.5], 0.01, 0.01, pie, 19, 1.3); muro([tu - 7.5, tv + 7.5], [tu - 7.5, tv - 7.5], 0.01, 0.01, pie, 19, 1.3);
    for (const [du, dv] of [[-7.5, -7.5], [7.5, -7.5], [7.5, 7.5], [-7.5, 7.5]]) { cyl(tu + du, tv + dv, 1.7, 3.4, pie2, 19); g(G.lathe([[2.1, 0], [1.4, 1.6], [0, 3.6]], 8, true), tu + du, 22.4, tv + dv, 0, 'a9613f'); }
    for (const [u, v, w2, h2] of [[-3, -7.55, 0.8, 1.6], [3, -7.55, 0.8, 1.6], [0, -7.55, 0.8, 2.0]]) box(tu + u - w2 / 2, tu + u + w2 / 2, tv + v - 0.2, tv + v + 0.1, 6, 6 + h2 * 2, '5a4a3a'); /* aspilleras */
    mastil(tu, tv, 30, 'c83a3a');
    /* cuartel de planta baja con techo de teja roja contra la cortina este, y casa del alcaide */
    box(28, 56, 6, 22, 0, 5.2, 'd9c9a4'); teja(28, 56, 6, 22, 5.2, 4.0, 'a85a3e', 0.8);
    box(-56, -20, -26, -16, 0, 4.6, 'd9c9a4'); teja(-56, -20, -26, -16, 4.6, 3.2, 'a85a3e', 0.8);
    /* árboles y cañones en las troneras del frente */
    for (const u of [-24, -14, 14, 24]) { cyl(u, z0 + 3.6, 0.35, 2.2, '3b3f46', 9.2); }
    for (const [u, v] of [[-8, 12], [40, 28], [12, -10], [-44, -2]]) tree(u, v, 1.1);
    palma(8, 20, 1.2); palma(-12, 8, 1.2);
    /* escalinata y verja de la entrada al frente */
    for (let i = 0; i < 4; i++) box(-6 - i * 0.6, 6 + i * 0.6, z0 - 1.6 - (4 - i) * 0.9 - 0.2, z0 - 1.6, 0, 0.3 * (i + 1), 'c7bca0');
    for (let u = -hw + 6; u < hw - 4; u += 22) tree(u, -hd + 4, 0.9);
    k.prop('estatua', 0, 6, 0, { s: 1.3 }); for (const u of [-10, 10]) { k.prop('banca', u, 14, PI); k.prop('banca', u, -2, 0); }
  }

  /* ---------- Alcázar de Colón: huella real de 47 × 17 m, dos plantas con galería de nueve arcos hacia la plaza ---------- */
  function alcazar(k, def, SV) {
    const { box, flat, arcoMuro, teja, g, G, tree, palma, mastil, cyl } = k, hw = SV.w / 2, hd = SV.d / 2, cor = 'dfcf9f', cor2 = 'cdbd8c', A = HUELLAS.alcazarColon;
    const u0 = -A.w / 2, u1 = A.w / 2, v0 = -A.d / 2, v1 = A.d / 2;
    flat(-hw + 1, hw - 1, -hd + 1, hd - 1, 0.05, 'b9b3a4'); flat(-hw + 1, hw - 1, -hd + 1, v0 - 2, 0.08, 'c4bcaa');
    box(u0, u1, v0, v1, 0, 11.4, cor); box(u0 - 0.5, u1 + 0.5, v0 - 0.4, v1 + 0.5, 11.4, 12.2, cor2);
    for (let u = u0 + 0.5; u < u1 - 0.5; u += 2.0) { box(u, u + 1.0, v0 - 0.3, v0 + 0.4, 12.2, 13.1, cor2); box(u, u + 1.0, v1 - 0.4, v1 + 0.3, 12.2, 13.1, cor2); }
    const n = 9, paso = (u1 - u0) / n; box(u0, u1, v0 - 2.6, v0 - 2.4, 0, 0.5, cor2);
    for (let i = 0; i < n; i++) { const uc = u0 + paso * (i + 0.5); arcoMuro(uc, v0 - 1.2, paso, 5.4, paso - 1.2, 4.4, 2.4, 0, cor); arcoMuro(uc, v0 - 1.2, paso, 5.4, paso - 1.6, 3.6, 2.4, 5.6, cor); }
    box(u0, u1, v0 - 2.4, v0, 5.4, 5.7, cor2); box(u0, u1, v0 - 2.4, v0, 11.0, 11.4, cor2);
    box(u0 + 0.6, u1 - 0.6, v0 - 0.2, v0 + 0.05, 0.3, 5.0, '8a7656'); box(u0 + 0.6, u1 - 0.6, v0 - 0.2, v0 + 0.05, 5.8, 10.6, '8a7656');
    box(u1 - 0.5, u1 + 5, v0 + 3, v0 + 12, 0, 9.5, cor); teja(u1 - 0.5, u1 + 5, v0 + 3, v0 + 12, 9.5, 3.4, 'a85a3e', 0.6);
    flat(-18, 18, v1 + 1, v1 + 14, 0.09, '6f9147'); for (const u of [-10, -4, 4, 10]) palma(u, v1 + 7, 1.1); cyl(0, v1 + 7, 1.3, 0.9, 'b7b09f', 0);
    for (const u of [-32, -24, 24, 32]) tree(u, v0 - 14, 1.0);
    k.prop('fuente', 0, v0 - 14, 0, { s: 1.2 });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) k.prop('banca', s * (14 + i * 5), v0 - 20, PI);
    for (const u of [-16, 16]) k.prop('farola', u, v0 - 10, 0);
    mastil(-4, v0 - 6, 16, 'c83a3a');
  }

  /* ---------- Catedral Primada de América: huella real de 74 × 40 m (L), piedra coralina, tres portadas y campanario ---------- */
  function catedral(k, def, SV) {
    const { box, flat, arcoMuro, teja, g, G, tree, palma, cyl, E } = k, hw = SV.w / 2, hd = SV.d / 2, Cp = HUELLAS.catedral.polys[0], cor = 'cdb98a', cor2 = 'bca872';
    const vs = Cp.map((q) => q[1]), v0 = Math.min(...vs), v1 = Math.max(...vs), us = Cp.map((q) => q[0]), u0 = Math.min(...us), u1 = Math.max(...us);
    flat(-hw + 1, hw - 1, -hd + 1, hd - 1, 0.05, 'b9b3a4'); flat(-hw + 1, hw - 1, -hd + 1, v0 - 2, 0.08, 'c4bcaa');
    try { E.box(k.W(Cp), k.y0 + 0.2, k.y0 + 17, C(cor)); E.box(k.W(k.encoge(Cp, 0.96)), k.y0 + 17, k.y0 + 18.2, C(cor2)); } catch (er) { console.error(er); }
    /* fachada al frente: tres portadas con arco (la central mayor), ventana circular y cornisa */
    const fw = Math.min(u1 - u0, 40), fu = -fw / 2 + 5;
    for (const [du, w2, h2, aw] of [[-11, 7, 9, 4.2], [0, 9, 12, 5.4], [11, 7, 9, 4.2]]) arcoMuro(fu + fw / 2 + du, v0 - 0.3, w2, h2, aw, h2 - 1.4, 0.8, 0, cor2);
    box(fu, fu + fw, v0 - 0.6, v0 + 0.2, 17, 17.6, cor2);
    for (let i = 0; i <= 8; i++) box(fu + i * fw / 8 - 0.5, fu + i * fw / 8 + 0.5, v0 - 0.7, v0 + 0.1, 0.2, 17, cor2);
    for (let i = 0; i < 8; i++) if (![3, 4].includes(i) || true) { const uc = fu + (i + 0.5) * fw / 8; if (Math.abs(uc - (fu + fw / 2)) > 6) arcoMuro(uc, v0 - 0.2, 2.4, 3.6, 1.5, 3.2, 0.5, 11, cor2); }
    for (const v of [v0 + 6, v0 + 14, v0 + 22, v0 + 30]) for (const sx of [u1, u0]) if (v < v1 - 2) arcoMuro(sx, v, 2.2, 5, 1.4, 4.4, 0.5, 6, cor2, PI / 2);
    g(G.lathe([[2.2, 0], [2.2, 0.35], [1.7, 0.35], [1.7, 0.2], [0.0, 0.2]], 20), fu + fw / 2, 13.4, v0 - 0.4, PI / 2, '7a5a3a');
    /* campanario de cuatro cuerpos y remate; cubierta de la nave a dos aguas (teja) */
    const tu = u0 + 6, tv = v0 + 5; box(tu - 4, tu + 4, tv - 4, tv + 4, 0, 30, cor); box(tu - 4.4, tu + 4.4, tv - 4.4, tv + 4.4, 30, 31, cor2); box(tu - 3, tu + 3, tv - 3, tv + 3, 31, 35, cor); g(G.lathe([[3.6, 0], [3.0, 1.6], [1.6, 3.6], [0, 5.4]], 8, true), tu, 35, tv, 0, 'a85a3e');
    teja(u0 + 12, u1 - 14, v0 + 4, v0 + 24, 18.2, 6.4, 'a85a3e', 0.6);
    /* Parque Colón: estatua de Colón sobre pedestal, árboles y bancas de piedra frente a la catedral */
    const pu = 0, pv = v0 - 16; k.prop('estatua', pu, pv, 0, { s: 1.6 }); k.prop('fuente', pu - 12, pv, 0, { s: 0.9 }); k.prop('fuente', pu + 12, pv, 0, { s: 0.9 });
    for (const u of [-24, -14, 14, 24]) tree(u, pv, 1.0); for (const u of [-8, 8]) k.prop('banca', u, pv + 6, PI);
    for (const u of [-18, 18]) k.prop('farola', u, pv + 6, 0);
  }

  /* ---------- Muelle con valla y silos (Av. Caamaño) ---------- */
  function vallaPuerto(k, def, SV) {
    const { box, flat, muro, g, G, cyl } = k, hw = SV.w / 2, hd = SV.d / 2;
    flat(-hw, hw, -hd, hd, 0.04, '8a8a86'); flat(-hw, hw, -hd, -hd + 6, 0.08, '4a4d52'); flat(-hw, hw, -hd + 5.6, -hd + 6.4, 0.1, 'e6b422'); /* calle y bordillo amarillo */
    flat(-hw, hw, -hd + 6.4, -hd + 9, 0.08, 'b7b3a8');
    /* valla: postes de hormigón cada 5 m, malla verde oscuro y alambre de púas (espiral de tubo) arriba, con curva leve */
    const vz = -hd + 9.6; muro([-hw, vz], [hw, vz], 1.0, 0.5, '2b2d31', 0.4); box(-hw, hw, vz - 0.32, vz + 0.32, 0, 0.5, 'e6b422');
    for (let u = -hw + 1; u <= hw - 1; u += 5) box(u - 0.17, u + 0.17, vz - 0.2, vz + 0.2, 0.4, 3.9, 'cfcac0');
    for (let u = -hw + 1; u < hw - 1; u += 5) { const a = u, b = u + 5; box(a + 0.2, b - 0.2, vz - 0.04, vz + 0.04, 1.4, 3.3, '1b2420'); const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40; pts.push([a + (b - a) * t, 3.95 + Math.sin(t * 6.283 * 3) * 0.28, vz + Math.cos(t * 6.283 * 3) * 0.28]); } g(G.tubo(pts, 0.035, 4), 0, 0, 0, 0, 'b9bdc1'); }
    /* patio de contenedores (tres pilas) y grúa pórtico */
    const cols = ['b5402a', '2f62a8', 'd9a52a', '3f8a5a', '8a8f94', 'c9c5ba'];
    for (let b = 0; b < 3; b++) for (let i = 0; i < 5; i++) for (let lvl = 0; lvl < 3 - (i % 2); lvl++) box(-hw + 6 + i * 2.5, -hw + 6 + i * 2.5 + 2.4, -hd + 16 + b * 14, -hd + 16 + b * 14 + 12, lvl * 2.6, lvl * 2.6 + 2.55, cols[(i * 5 + b * 3 + lvl) % 6]);
    /* silos de grano: dos hileras de 6 celdas de 40 m con galería superior, y torre de carga central de 58 m */
    const sx0 = 8, sz = -hd + 40;
    for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) { const u = sx0 + i * 9.4, v = sz + r * 9.4; g(G.lathe([[4.7, 0], [4.7, 40], [4.9, 40.3], [4.9, 41.6], [0, 41.6]], 20), u, 0, v, 0, 'dcd9d0'); }
    box(sx0 - 5, sx0 + 6 * 9.4 - 4.2, sz - 5, sz + 14.6, 41.6, 44, 'c9c6bc');
    box(sx0 + 18, sx0 + 34, sz + 8.6, sz + 22, 0, 58, 'e6e3da'); box(sx0 + 17, sx0 + 35, sz + 7.6, sz + 23, 58, 63, 'c9c6bc'); box(sx0 + 22, sx0 + 30, sz + 12, sz + 18, 63, 66, 'b2afa5');
    for (let i = 0; i < 6; i++) box(sx0 + 18 + i * 2.6, sx0 + 18.6 + i * 2.6, sz + 8.5, sz + 8.62, 4, 56, 'b2afa5');
    /* galpón de almacén y grúa */
    box(-hw + 6, -hw + 50, hd - 24, hd - 4, 0, 9, 'c9c5ba'); box(-hw + 5, -hw + 51, hd - 25, hd - 3, 9, 9.8, '7d8a92');
    cyl(-hw + 66, hd - 14, 0.5, 20, 'e6b422'); cyl(-hw + 66 + 22, hd - 14, 0.5, 20, 'e6b422'); box(-hw + 65, -hw + 66 + 23, hd - 15, hd - 13, 20, 21.2, 'e6b422');
  }

  /* ---------- Manzana colonial (Zona Colonial: manzanas de 40-60 m con patios, teja y balcones) ---------- */
  function colonial(k, def, SV) {
    const { box, flat, teja, g, G, tree, palma, cyl, arcoMuro } = k, hw = SV.w / 2, hd = SV.d / 2, rng = V3.rng((SV.x * 7 + SV.z * 13) | 0), pas = ['e8d4a8', 'd9a9a0', 'b9d0c0', 'e6c27a', 'c7d4e2', 'e2b88a', 'f0e6c8'];
    flat(-hw, hw, -hd, hd, 0.05, 'aaa598'); flat(-hw + 5, hw - 5, -hd + 5, hd - 5, 0.07, 'b8b2a2');
    /* anillo de casas de 5 m de profundidad alrededor de un patio; cada casa con su color, zaguán con arco y balcón en la planta alta */
    const fr = hw - 5, ff = hd - 5, ancho = 7.5;
    const casa = (u, v, w2, d2, lado) => { const altas = rng() < 0.5, h = altas ? 9 : 5.2, col = pas[Math.floor(rng() * pas.length)];
      box(u - w2 / 2, u + w2 / 2, v - d2 / 2, v + d2 / 2, 0, h, col); teja(u - w2 / 2, u + w2 / 2, v - d2 / 2, v + d2 / 2, h, 2.2, 'a85a3e', 0.5);
      /* fachada hacia la calle: zaguán con arco y balcón de madera */
      const sx = lado === 'S' ? -1 : lado === 'N' ? 1 : 0, sz = lado === 'W' ? -1 : lado === 'E' ? 1 : 0, ry = lado === 'S' || lado === 'N' ? 0 : PI / 2;
      const fu = u + sz * (w2 / 2) * 0 + (lado === 'W' ? -w2 / 2 : lado === 'E' ? w2 / 2 : 0), fv = v + (lado === 'S' ? -d2 / 2 : lado === 'N' ? d2 / 2 : 0), n = lado === 'S' || lado === 'W' ? -1 : 1;
      arcoMuro(fu + (ry ? n * 0.16 : 0), fv + (ry ? 0 : n * 0.16), 2.4, 3.2, 1.8, 2.7, 0.3, 0, '7a5a3a', ry);
      if (altas) { if (ry) box(fu + (n > 0 ? 0 : -1.2), fu + (n > 0 ? 1.2 : 0), v - 1.2, v + 1.2, 5.2, 5.5, '7a5a3a'); else box(u - 1.2, u + 1.2, fv + (n > 0 ? 0 : -1.2), fv + (n > 0 ? 1.2 : 0), 5.2, 5.5, '7a5a3a'); } };
    for (let u = -fr + ancho / 2; u < fr; u += ancho) { casa(u, -ff + 2.5, ancho - 0.4, 5, 'S'); casa(u, ff - 2.5, ancho - 0.4, 5, 'N'); }
    for (let v = -ff + 5 + ancho / 2; v < ff - 5; v += ancho) { casa(-fr + 2.5, v, 5, ancho - 0.4, 'W'); casa(fr - 2.5, v, 5, ancho - 0.4, 'E'); }
    /* patio interior: empedrado, pozo, flamboyán y palmas */
    flat(-fr + 6, fr - 6, -ff + 6, ff - 6, 0.09, 'a59a84'); cyl(0, 0, 1.0, 0.9, 'b7b09f', 0); cyl(0, 0, 0.7, 0.5, '2a3a44', 0.85);
    tree(-8, -6, 1.3); tree(9, 7, 1.1); palma(7, -8, 1.2); palma(-9, 8, 1.2);
    for (const [u, v] of [[-hw + 2, -hd + 2], [hw - 2, -hd + 2], [-hw + 2, hd - 2], [hw - 2, hd - 2]]) k.prop('farola', u, v, 0);
    k.prop('fuente', 0, 0, 0, { s: 0.8 });
  }

  /* ---------- Muralla de la Av. Caamaño: arco de 150 m con garitas, frente al puerto ---------- */
  function muroCaamano(k, def, SV) {
    const { box, flat, muro, g, G, tree, cyl } = k, hw = SV.w / 2, hd = SV.d / 2, R = 190, a0 = -0.40, a1 = 0.40, pie = 'b9ae93', pat = 'c7bca0';
    flat(-hw, hw, -hd, hd, 0.04, '7d8a55');
    const pt = (a, r) => [R * Math.sin(a), -hd + 6 + R * (1 - Math.cos(a)) + (r || 0)]; /* el arco se curva hacia +v en los extremos */
    const N = 30, pts = Array.from({ length: N + 1 }, (_, i) => a0 + (a1 - a0) * i / N);
    /* acera curva de piedra, bordillo y muralla de 11 m con almenas en la cima y contrafuertes cada 12 m */
    for (let i = 0; i < N; i++) { const A = pt(pts[i], 0), B = pt(pts[i + 1], 0); muro(pt(pts[i], 5.5), pt(pts[i + 1], 5.5), 0.3, 3.2, 'b8b3a6', 0); muro(A, B, 0.01, 0.01, pie, 0); muro(pt(pts[i], 10), pt(pts[i + 1], 10), 11, 2.8, pie, 0, i % 2 ? 1.1 : 1.1); }
    for (let i = 0; i <= N; i += 2) { const c = pt(pts[i], 10), c2 = pt(pts[i], 7.6); muro(c2, c, 9, 1.4, pat, 0); }
    /* garitas: torretas con techo cónico sobresaliendo de la cima cada 25 m (muro de la fortaleza con garitas) */
    for (let i = 3; i <= N - 3; i += 6) { const c = pt(pts[i], 7.6); cyl(c[0], c[1], 1.5, 2.6, pat, 11); g(G.lathe([[2.0, 0], [2.0, 0.3], [1.7, 0.4], [1.7, 2.6], [2.2, 2.7], [0, 4.6]], 10, true), c[0], 13.6, c[1], 0, 'a85a3e'); cyl(c[0], c[1], 0.6, 1.2, '8f8672', 9.8); }
    for (let i = 1; i < N; i += 4) { const c = pt(pts[i], 3); tree(c[0], c[1], 0.9); }
    for (let i = 0; i <= N; i += 3) { const c = pt(pts[i], 5.5); k.prop('farola', c[0], c[1], 0); if (i % 6 === 0) k.prop('banca', pt(pts[i], 4)[0], pt(pts[i], 4)[1], PI); }
  }

  /* ---------- parques emblemáticos: se arman con la herramienta de parque libre (parques.js) ---------- */
  const anillo = (cx, cz, rx, rz, n, m) => Array.from({ length: n + 1 }, (_, i) => { const a = i / n * PI * 2; return [cx + Math.cos(a) * rx, cz + Math.sin(a) * rz]; });
  const PARQUES = {
    /* Plaza Juan Barón (Malecón, junto a la desembocadura del Ozama): ~3.900 m² con feria, pistas de carritos y quioscos de karaoke, frente al mar.
       El frente (-v) es el lado de la avenida; el mar queda detrás (+v). */
    plazaJuanBaron: { n: 'Plaza Juan Barón', w: 78, d: 50,
      pk: {
        paths: [{ m: 'adoquin', pts: [[-36, -18], [36, -18]] }, { m: 'adoquin', pts: [[-36, 2], [36, 2]] }, { m: 'adoquin', pts: [[0, -18], [0, 22]] }, { m: 'adoquin', pts: [[-36, 20], [36, 20]] }, { m: 'adoquin', pts: anillo(0, 0, 13, 9, 20) }],
        props: [
          { e: 'noria', u: -26, v: 10, a: 0 }, { e: 'barcopirata', u: 24, v: 12, a: 0 }, { e: 'carrusel', u: -4, v: 10, a: 0 }, { e: 'tazas', u: 10, v: 10, a: 0 },
          { e: 'chocones', u: 25, v: -6, a: 0 }, { e: 'chocones', u: -25, v: -7, a: 0 }, { e: 'torrecaida', u: -33, v: 15, a: 0 },
          { e: 'fuente', u: 0, v: -6, a: 0 }, { e: 'quiosco', u: -8, v: -20, a: 0 }, { e: 'quiosco', u: 8, v: -20, a: 0 }, { e: 'quiosco', u: 0, v: -22, a: 0 }, { e: 'banos', u: 33, v: -20, a: 0 },
          { e: 'banca', u: -18, v: -16, a: 0 }, { e: 'banca', u: 18, v: -16, a: 0 }, { e: 'banca', u: -16, v: 4, a: 0 }, { e: 'banca', u: 16, v: 4, a: 0 },
          { e: 'farola', u: -30, v: -17, a: 0 }, { e: 'farola', u: 30, v: -17, a: 0 }, { e: 'farola', u: -12, v: 2, a: 0 }, { e: 'farola', u: 12, v: 2, a: 0 }, { e: 'farola', u: -30, v: 21, a: 0 }, { e: 'farola', u: 30, v: 21, a: 0 },
          { e: 'palma', u: -36, v: -22, a: 0 }, { e: 'palma', u: -24, v: -22, a: 0 }, { e: 'palma', u: 24, v: -22, a: 0 }, { e: 'palma', u: 36, v: -22, a: 0 }, { e: 'palma', u: -36, v: 22, a: 0 }, { e: 'palma', u: -14, v: 22, a: 0 }, { e: 'palma', u: 14, v: 22, a: 0 }, { e: 'palma', u: 36, v: 22, a: 0 },
          { e: 'flores', u: -16, v: -12, a: 0 }, { e: 'flores', u: 16, v: -12, a: 0 }, { e: 'papelera', u: -6, v: 4, a: 0 }, { e: 'papelera', u: 6, v: 4, a: 0 }],
      } },
    /* Parque Eugenio María de Hostos (Ciudad Nueva): estanque ovalado con fuente, caminos curvos en espiral, arboleda densa y monumento */
    parqueHostos: { n: 'Parque Eugenio María de Hostos', w: 150, d: 90,
      pk: {
        paths: [{ m: 'adoquin', pts: anillo(0, 0, 50, 27, 28) }, { m: 'concreto', pts: [[-72, 0], [-50, 0]] }, { m: 'concreto', pts: [[50, 0], [72, 0]] }, { m: 'concreto', pts: [[0, -43], [0, -27]] }, { m: 'concreto', pts: [[0, 27], [0, 43]] },
          { m: 'grava', pts: [[-60, -30], [-38, -16], [-20, -30], [0, -38], [22, -30], [44, -16], [62, -30]] }, { m: 'grava', pts: [[-60, 30], [-38, 16], [-20, 30], [0, 38], [22, 30], [44, 16], [62, 30]] }],
        props: [
          { e: 'estanque', u: -7, v: 0, a: 0 }, { e: 'estanque', u: 7, v: 0, a: 0 }, { e: 'fuente', u: 0, v: 0, a: 0 }, { e: 'estatua', u: -58, v: 0, a: 0 }, { e: 'glorieta', u: 58, v: 0, a: 0 }, { e: 'pergola', u: -34, v: -36, a: 0 }, { e: 'pergola', u: 34, v: 36, a: 0 },
          { e: 'arboleda', u: -55, v: -30, a: 0 }, { e: 'arboleda', u: -40, v: 32, a: 0 }, { e: 'arboleda', u: -20, v: -36, a: 0 }, { e: 'arboleda', u: 20, v: 34, a: 0 }, { e: 'arboleda', u: 45, v: -32, a: 0 }, { e: 'arboleda', u: 62, v: 28, a: 0 }, { e: 'arboleda', u: 66, v: -8, a: 0 }, { e: 'arboleda', u: -66, v: 14, a: 0 },
          { e: 'banca', u: -30, v: -20, a: 0 }, { e: 'banca', u: 30, v: -20, a: 0 }, { e: 'banca', u: -30, v: 20, a: PI }, { e: 'banca', u: 30, v: 20, a: PI }, { e: 'banca', u: 0, v: -22, a: 0 }, { e: 'banca', u: 0, v: 22, a: PI },
          { e: 'farola', u: -40, v: 0, a: 0 }, { e: 'farola', u: 40, v: 0, a: 0 }, { e: 'farola', u: 0, v: -30, a: 0 }, { e: 'farola', u: 0, v: 30, a: 0 }, { e: 'papelera', u: -26, v: -8, a: 0 }, { e: 'papelera', u: 26, v: 8, a: 0 },
          { e: 'infantil', u: 50, v: 28, a: 0 }, { e: 'flores', u: -44, v: 10, a: 0 }, { e: 'flores', u: 44, v: -10, a: 0 }, { e: 'palma', u: -68, v: -38, a: 0 }, { e: 'palma', u: 68, v: 38, a: 0 }, { e: 'quiosco', u: 66, v: -32, a: 0 }],
      } },
  };
  /* Colocar un parque emblemático en un punto y giro exactos (como Servicios.colocarEn): V3.Landmarks.colocarParque(J, 'plazaJuanBaron', x, z, rot, true) */
  function colocarParque(J, clave, x, z, rot, forzar) {
    const sp = PARQUES[clave], SVS = J.servicios; if (!sp) return false;
    const def = SVS.def('parqueLibre'), Q = { x, z, rot, w: sp.w, d: sp.d }; let razon = SVS._motivo(Q, def);
    if (razon && forzar && /calle encima|sin comprar|empinado|Choca/.test(razon)) { razon = ''; const ps = new Set(); let nl = 0;
      for (const l of J.edificios.lotes.values()) { if (!l.poly) continue; let hit = V3.inObb(Q, l.cx, l.cz, 2); if (!hit) for (const q of l.poly) if (V3.inObb(Q, q[0], q[1], 0.5)) { hit = true; break; } if (hit) { nl++; for (const p of l.parcelas) ps.add(p); } }
      for (const q of J.manz.parcelas) if ((q.estado !== 'vacio' || q.zona > 0) && V3.inObb(Q, q.cx, q.cz, 1)) ps.add(q);
      if (ps.size) J._quitarZona(0, 0, 0, [...ps]); }
    if (razon) { J.aviso(razon); return false; }
    Q.y0 = J.mundo.heightAt(x, z) + 0.2; V3.Sitio.nivelar(J, { x, z, rot, w: sp.w, d: sp.d }, Q.y0 - 0.05);
    const it = SVS._crearParque({ id: 'parqueLibre', x, z, rot, w: sp.w, d: sp.d, y0: Q.y0, pk: sp.pk }); it.nombre = sp.n; it.emblema = clave; J.manz.recalc(); J.edificios.dirtyOverlay = true; return it;
  }

  /* ---------- despacho de modelos ---------- */
  const TIPOS = { faro, obelisco: obeliscoM, palacioNac, fortaleza, alcazar, catedral, vallaPuerto, colonial, muroCaamano };
  const M = (V3.ModelosServ = V3.ModelosServ || {});
  M.landmark = (E, def, SV, H) => {
    const f = TIPOS[def.c.tipo]; if (!f) return;
    SV.def = def; try { f(kit(E, SV, H), def, SV); } catch (e) { console.error('[Vallesol] landmark', def.id, e); }
  };

  /* animaciones: se enganchan al servicio igual que reales.js */
  const A = V3.Anim;
  if (A) {
    const base = A.servicio;
    A.servicio = function (it, J) {
      const def = it.def; if (!def || def.m !== 'landmark') return base.call(A, it, J);
      const cs = Math.cos(it.rot), sn = Math.sin(it.rot), W = (u, v) => [it.x + cs * u - sn * v, it.z + sn * u + cs * v];
      const ancla = (u, v, y) => { const g = new T.Group(), p = W(u, v); g.position.set(p[0], y, p[1]); g.rotation.y = -it.rot; it.group.add(g); return g; };
      const rec = { it, J, tareas: [] }; A.it.push(rec);
      if (def.c.tipo === 'faro') animarFaro(it, J, ancla, rec);
      return rec;
    };
  }
  /* Sitios reales (lat, lon, giro) para colocarlos en un mapa. Los cuatro con huella salen de Overture; el resto son aproximados (aprox:true) y se ajustan en el mapa. */
  const POS = {
    faroColon: { lat: HUELLAS.faroColon.lat, lon: HUELLAS.faroColon.lon, rot: HUELLAS.faroColon.rot }, palacioNacional: { lat: HUELLAS.palacioNacional.lat, lon: HUELLAS.palacioNacional.lon, rot: HUELLAS.palacioNacional.rot },
    alcazarColon: { lat: HUELLAS.alcazarColon.lat, lon: HUELLAS.alcazarColon.lon, rot: HUELLAS.alcazarColon.rot }, catedralPrimada: { lat: HUELLAS.catedral.lat, lon: HUELLAS.catedral.lon, rot: HUELLAS.catedral.rot },
    fortalezaOzama: { lat: 18.4787, lon: -69.8823, rot: 0, aprox: true }, obelisco: { lat: 18.4612, lon: -69.9071, rot: 0, aprox: true },
    plazaJuanBaron: { lat: 18.4686, lon: -69.8835, rot: 0, aprox: true, parque: true }, parqueHostos: { lat: 18.4700, lon: -69.8855, rot: 0, aprox: true, parque: true },
  };
  /* Proyección simple lat/lon → metros del mapa: origen (lat0, lon0) en la esquina noroeste más el desplazamiento (dx, dz) */
  const proyeccion = (lat0, lon0, dx, dz) => { const ky = 110574, kx = 111320 * Math.cos(lat0 * PI / 180); return (lat, lon) => ({ x: (lon - lon0) * kx + (dx || 0), z: (lat0 - lat) * ky + (dz || 0) }); };
  /* Coloca todos los landmarks con posición en el mapa: colocarTodos(J, proyeccion(lat0, lon0, dx, dz)); devuelve la lista de lo que se puso */
  function colocarTodos(J, proy, solo) {
    const hecho = [];
    for (const [id, q] of Object.entries(POS)) { if (solo && !solo.includes(id)) continue; const p = proy(q.lat, q.lon); const it = q.parque ? colocarParque(J, id, p.x, p.z, q.rot, true) : J.servicios.colocarEn(id, p.x, p.z, q.rot, true); hecho.push([id, !!it, !!q.aprox]); }
    return hecho;
  }
  V3.Landmarks = { LISTA, DESC, TIPOS, kit, HUELLAS, PARQUES, colocarParque, POS, proyeccion, colocarTodos };
  if (V3.Guia && V3.Guia.DESC_SERV) Object.assign(V3.Guia.DESC_SERV, DESC);
})();
