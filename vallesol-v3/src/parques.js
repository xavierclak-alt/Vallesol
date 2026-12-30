/* Vallesol v3 — parques libres (estilo Cities: Skylines): se dibuja el área, se trazan caminos (concreto, grava, adoquín) y se colocan elementos
   (bancas, farolas, juegos, canchas, estanque, quiosco…). Cada elemento suma puntos: el parque sube de nivel y cubre más lejos y a más gente.
   Es un servicio más (id 'parqueLibre', def.libre): comparte cobertura, mantenimiento, inspector, demolición y guardado. Datos en it.pk = { paths, props }
   con coordenadas locales (u a lo largo del parque, v hacia adentro, origen en el centro). Se redibuja entero con cada cambio (parques pequeños). */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, S = V3.Servicios, C = (h) => new T.Color(h), $ = (id) => document.getElementById(id);
  const F = (n) => Math.round(n).toLocaleString('es');
  const GRUPOS = { desc: ['🪑', 'Descanso y paisaje'], juego: ['🛝', 'Juegos y deporte'], serv: ['🏪', 'Servicios y agua'] };
  /* id, nombre, icono, grupo, ancho, fondo, costo, mantenimiento/día, puntos, personas que atiende de más, pequeño (puede ir pegado al camino) */
  const CAT = {};
  const add = (id, n, ic, g, w, d, costo, mant, pts, cap, peq, desc) => { CAT[id] = { id, n, ic, g, w, d, costo, mant, pts, cap: cap || 0, peq: !!peq, desc }; };
  add('banca', 'Banca', '🪑', 'desc', 1.8, 0.7, 150, 0.2, 0.4, 20, 1, 'Un asiento junto al camino (se pega solo al borde y mira al camino).');
  add('farola', 'Farola', '💡', 'desc', 0.5, 0.5, 220, 0.5, 0.4, 10, 1, 'Alumbra el camino de noche.');
  add('papelera', 'Papelera', '🗑️', 'desc', 0.7, 0.7, 60, 0.15, 0.2, 5, 1, 'Mantiene limpio el parque.');
  add('mesa', 'Mesa de picnic', '🧺', 'desc', 2.4, 2.4, 400, 0.5, 0.8, 40, 1, 'Mesa con dos bancos.');
  add('arbol', 'Roble', '🌳', 'desc', 2.2, 2.2, 90, 0.1, 0.3, 8, 0, 'Árbol de sombra.');
  add('conifera', 'Conífera', '🌲', 'desc', 2.2, 2.2, 90, 0.1, 0.3, 8, 0, 'Árbol de hoja perenne.');
  add('palma', 'Palmera', '🌴', 'desc', 2, 2, 110, 0.1, 0.3, 8, 0, 'Palmera tropical.');
  add('arboleda', 'Arboleda', '🌳', 'desc', 10, 10, 700, 0.8, 1.6, 60, 0, 'Grupo de seis árboles propios del lugar, con arbustos.');
  add('flores', 'Jardín de flores', '🌷', 'desc', 6, 6, 600, 1.2, 1.4, 70, 0, 'Parterre de flores de colores.');
  add('seto', 'Seto', '🌿', 'desc', 6, 1.1, 180, 0.3, 0.4, 10, 1, 'Seto bajo para separar zonas.');
  add('pergola', 'Pérgola', '⛩️', 'desc', 8, 3.6, 1500, 1.5, 1.8, 90, 0, 'Sombra con vigas de madera.');
  add('glorieta', 'Glorieta', '🛖', 'desc', 7, 7, 2400, 2.5, 2.6, 120, 0, 'Quiosco hexagonal con techo.');
  add('estatua', 'Monumento', '🗿', 'desc', 4, 4, 3000, 1.5, 2.6, 60, 0, 'Estatua sobre pedestal: da identidad al parque.');
  add('plaza', 'Plaza de losas', '▦', 'desc', 12, 12, 1800, 1, 1.2, 150, 0, 'Pavimento abierto para reunirse.');
  add('infantil', 'Zona infantil', '🛝', 'juego', 11, 8, 3800, 4, 3.5, 220, 0, 'Arenero con columpios, tobogán y balancín.');
  add('baloncesto', 'Cancha de baloncesto', '🏀', 'juego', 15, 28, 4500, 5, 3.8, 260, 0, 'Cancha con dos aros.');
  add('futbol', 'Cancha de fútbol', '⚽', 'juego', 24, 40, 7500, 8, 5.5, 420, 0, 'Campo con rayas de césped y porterías.');
  add('patinaje', 'Pista de patinaje', '🛹', 'juego', 18, 13, 5200, 4.5, 3.8, 220, 0, 'Pista de concreto con rampas.');
  add('gimnasio', 'Gimnasio al aire libre', '🏋️', 'juego', 9, 5, 2800, 2.5, 2.6, 130, 0, 'Barras y paralelas para ejercitarse.');
  add('canino', 'Parque canino', '🐕', 'juego', 15, 11, 3200, 3, 3, 150, 0, 'Área cercada con obstáculos para perros.');
  add('estanque', 'Estanque', '🦆', 'serv', 13, 13, 3500, 3, 3.2, 150, 0, 'Estanque con orilla de piedra y juncos.');
  add('fuente', 'Fuente', '⛲', 'serv', 7, 7, 3000, 3.5, 3, 130, 0, 'Fuente de dos niveles.');
  add('quiosco', 'Quiosco de comida', '🍦', 'serv', 4.6, 3.6, 2600, 3, 2, 110, 0, 'Puesto de bebidas y helados con toldo.');
  add('banos', 'Baños públicos', '🚻', 'serv', 6, 4, 2200, 3, 2, 140, 0, 'Servicios sanitarios.');
  const IDS = Object.keys(CAT);
  const CAMINOS = { concreto: { n: 'Camino de concreto', ic: '🛤️', w: 2.6, c: 6, col: V3.PAL.c_c9c5ba, d: 'Camino liso y ancho.' }, grava: { n: 'Camino de grava', ic: '🪨', w: 2.2, c: 3, col: V3.PAL.c_b69f7c, d: 'Barato y de aspecto natural.' }, adoquin: { n: 'Camino de adoquín', ic: '🧱', w: 3.2, c: 10, col: V3.PAL.c_a5806a, d: 'Elegante: sube el valor del parque.' } };
  const NIVELES = ['Jardín', 'Parque de barrio', 'Parque urbano', 'Gran parque', 'Parque emblemático'], UMBRAL = [0, 5, 12, 22, 36];
  const NIVELES_C = ['Instituto', 'Colegio universitario', 'Universidad', 'Gran universidad', 'Universidad insigne'];
  const MIN = 16, MAX = 140, PCOSTO = 2.5;

  /* ---------- geometría local ---------- */
  const aLocal = (it, x, z) => { const c = Math.cos(it.rot), s = Math.sin(it.rot), dx = x - it.x, dz = z - it.z; return [c * dx + s * dz, -s * dx + c * dz]; };
  const aMundo = (it, u, v) => { const c = Math.cos(it.rot), s = Math.sin(it.rot); return [it.x + c * u - s * v, it.z + s * u + c * v]; };
  /* contorno del parque en coordenadas locales: rectángulo, o it.poly si se dibujó a mano */
  const polyDe = (it) => it.poly || [[-it.w / 2, -it.d / 2], [it.w / 2, -it.d / 2], [it.w / 2, it.d / 2], [-it.w / 2, it.d / 2]];
  const shoelace = (P) => { let a = 0; for (let i = 0; i < P.length; i++) { const q = P[(i + 1) % P.length]; a += P[i][0] * q[1] - q[0] * P[i][1]; } return a / 2; };
  function puntoEnSeg(a, b, u, v) { const dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-9; let t = ((u - a[0]) * dx + (v - a[1]) * dz) / L2; t = t < 0 ? 0 : t > 1 ? 1 : t; const qu = a[0] + dx * t, qv = a[1] + dz * t; return [qu, qv, Math.hypot(u - qu, v - qv)]; }
  function distBorde(P, u, v) { let m = 1e9; for (let i = 0; i < P.length; i++) { const q = puntoEnSeg(P[i], P[(i + 1) % P.length], u, v); if (q[2] < m) m = q[2]; } return m; }
  const dentro = (it, u, v, m) => { const P = polyDe(it); return V3.insidePoly(P, u, v) && distBorde(P, u, v) >= (m || 0) - 1e-6; };
  const enRect = dentro, enBorde = (it, u, v) => distBorde(polyDe(it), u, v) < 0.6;
  function clamp(it, u, v) { const P = polyDe(it); if (V3.insidePoly(P, u, v)) return [u, v]; let b = null; for (let i = 0; i < P.length; i++) { const q = puntoEnSeg(P[i], P[(i + 1) % P.length], u, v); if (!b || q[2] < b[2]) b = q; } return [b[0], b[1]]; }
  const chaikinCerrado = (P, n) => { for (let k = 0; k < n; k++) { const o = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } P = o; } return P; };
  /* Douglas-Peucker sobre una poligonal abierta (para el trazo a mano alzada) */
  function dp(P, tol) { if (P.length < 3) return P; let mx = 0, mi = 0; const a = P[0], b = P[P.length - 1]; for (let i = 1; i < P.length - 1; i++) { const d = puntoEnSeg(a, b, P[i][0], P[i][1])[2]; if (d > mx) { mx = d; mi = i; } } if (mx <= tol) return [a, b]; return dp(P.slice(0, mi + 1), tol).slice(0, -1).concat(dp(P.slice(mi), tol)); }
  /* rectángulo de área mínima que envuelve el contorno (será el recinto del parque) */
  function cajaMin(P) { let best = null; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], ang = Math.atan2(b[1] - a[1], b[0] - a[0]), c = Math.cos(ang), s = Math.sin(ang); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const q of P) { const u = q[0] * c + q[1] * s, v = -q[0] * s + q[1] * c; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } const ar = (u1 - u0) * (v1 - v0); if (!best || ar < best.ar) { const mu = (u0 + u1) / 2, mv = (v0 + v1) / 2; best = { ar, rot: ang, w: u1 - u0, d: v1 - v0, x: c * mu - s * mv, z: s * mu + c * mv }; } } return best; }
  /* suaviza la poligonal (Chaikin) sin mover los extremos */
  function suavizar(pts) {
    let p = pts.map((q) => [q[0], q[1]]); if (p.length < 3) return p;
    for (let k = 0; k < 2; k++) { const o = [p[0]]; for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1]; o.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25], [a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]); } o.push(p[p.length - 1]); p = o; }
    return p;
  }
  const largo = (p) => { let l = 0; for (let i = 0; i + 1 < p.length; i++) l += Math.hypot(p[i + 1][0] - p[i][0], p[i + 1][1] - p[i][1]); return l; };
  function cercaDeTrazo(p, u, v) { /* punto más cercano de una poligonal: { d, u, v, tu, tv } */
    let best = null;
    for (let i = 0; i + 1 < p.length; i++) { const a = p[i], b = p[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L2 = dx * dx + dz * dz || 1e-9; let t = ((u - a[0]) * dx + (v - a[1]) * dz) / L2; t = Math.max(0, Math.min(1, t)); const qu = a[0] + dx * t, qv = a[1] + dz * t, d = Math.hypot(u - qu, v - qv); if (!best || d < best.d) { const L = Math.sqrt(L2); best = { d, u: qu, v: qv, tu: dx / L, tv: dz / L }; } }
    return best;
  }
  const trazos = (it) => (it._sm && it._smN === it.pk.paths.length ? it._sm : ((it._smN = it.pk.paths.length), (it._sm = it.pk.paths.map((p) => ({ pts: suavizar(p.pts), hw: CAMINOS[p.m].w / 2, m: p.m })))));

  /* ---------- puntos, nivel y efectos ---------- */
  function medir(it) {
    const pk = it.pk, area = it.area || it.w * it.d; const cam = !!it.def.campus; let pts = 0, cap = area * (cam ? 0.25 : 0.9), mant = area * 0.012; const gr = new Set();
    for (const p of pk.props) { const c = CAT[p.e]; if (!c) continue; pts += c.pts; cap += c.cap; mant += c.mant; gr.add(c.g); }
    let len = 0; for (const t of trazos(it)) { len += largo(t.pts); if (t.m === 'adoquin') pts += largo(t.pts) / 60; }
    const ap = area / (cam ? 700 : 250), sc = ap + pts + gr.size * 1.5 + Math.min(8, len / 25); let nivel = 1; for (let i = 1; i < UMBRAL.length; i++) if (sc >= UMBRAL[i]) nivel = i + 1;
    return { area, ap, pts, sc, cam, nivel, cap: cap * (1 + 0.12 * (nivel - 1)), mant, cal: (nivel - 1) * 0.05, r: cam ? 140 + Math.sqrt(area) * 1.6 + (nivel - 1) * 45 : 60 + Math.sqrt(area) * 1.2 + (nivel - 1) * 14, len, grupos: gr.size, sig: nivel < 5 ? UMBRAL[nivel] - sc : 0 };
  }

  /* ---------- dibujo del parque ---------- */
  function dibujar(J, it) {
    const lote = { id: 900000 + it.uid, y0: it.y0, poly: V3.obbCorners(it, 0), semilla: it.uid * 31 }, E = V3.Edif.ctx(lote, J.mundo, J.arboles), y0 = E.y0, hw = it.w / 2, hd = it.d / 2, rng = V3.rng(it.uid * 131 + 7);
    const P = (u, v) => aMundo(it, u, v), R = (u0, u1, v0, v1) => [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)];
    const verde = V3.tint('hojaClara', -0.1), sm = trazos(it), PL = polyDe(it), PW = PL.map((q) => P(q[0], q[1])), area = it.area || it.w * it.d;
    /* césped en baldosas con variación leve */
    const nu = Math.max(1, Math.round(it.w / 6)), nv = Math.max(1, Math.round(it.d / 6));
    if (it.poly) { E.flat(PW, y0 + 0.05, verde); for (let i = 0, n = Math.min(60, Math.round(area / 110)); i < n; i++) { const u = (rng() - 0.5) * it.w, v = (rng() - 0.5) * it.d, r = 2.5 + rng() * 4; if (!dentro(it, u, v, r)) continue; const o = []; for (let k = 0; k < 12; k++) o.push(P(u + Math.cos(k / 12 * 6.2832) * r, v + Math.sin(k / 12 * 6.2832) * r * 0.8)); E.flat(o, y0 + 0.055, V3.tint('hojaClara', -0.1 + (rng() - 0.5) * 0.16)); } }
    else for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const k = ((i * 7 + j * 13 + it.uid) % 5) / 5 - 0.4; E.flat(R(-hw + it.w * i / nu, -hw + it.w * (i + 1) / nu, -hd + it.d * j / nv, -hd + it.d * (j + 1) / nv), y0 + 0.05, V3.tint('hojaClara', -0.1 + k * 0.1)); }
    /* bordillo con huecos donde llegan los caminos */
    const huecoEn = (u, v) => { for (const t of sm) for (const q of [t.pts[0], t.pts[t.pts.length - 1]]) if (Math.hypot(q[0] - u, q[1] - v) < t.hw + 1.2 && enBorde(it, q[0], q[1])) return true; return false; };
    const bord = V3.tint('concreto', 0.1);
    const bordePoly = () => { const sg = shoelace(PL) >= 0 ? 1 : -1; for (let i = 0; i < PL.length; i++) { const a = PL[i], b = PL[(i + 1) % PL.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.2) continue; const tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L, nx = -tz * sg * 0.4, nz = tx * sg * 0.4, n = Math.max(1, Math.round(L / 2.5)); for (let k = 0; k < n; k++) { const p0 = [a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n], p1 = [a[0] + (b[0] - a[0]) * (k + 1) / n, a[1] + (b[1] - a[1]) * (k + 1) / n]; if (huecoEn((p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2)) continue; E.box([P(p0[0], p0[1]), P(p1[0], p1[1]), P(p1[0] + nx, p1[1] + nz), P(p0[0] + nx, p0[1] + nz)], y0 + 0.02, y0 + 0.22, bord); } } };
    if (it.poly) bordePoly(); else for (const [a, b, fij, hor] of [[-hw, hw, -hd, 1], [-hw, hw, hd, 1], [-hd, hd, -hw, 0], [-hd, hd, hw, 0]]) { const n = Math.max(1, Math.round((b - a) / 2.5)); for (let i = 0; i < n; i++) { const s0 = a + (b - a) * i / n, s1 = a + (b - a) * (i + 1) / n, m = (s0 + s1) / 2; if (hor ? huecoEn(m, fij) : huecoEn(fij, m)) continue; const q = hor ? R(s0, s1, fij - (fij < 0 ? 0 : 0.4), fij + (fij < 0 ? 0.4 : 0)) : R(fij - (fij < 0 ? 0 : 0.4), fij + (fij < 0 ? 0.4 : 0), s0, s1); E.box(q, y0 + 0.02, y0 + 0.22, bord); } }
    /* caminos */
    for (const t of sm) {
      const w = t.hw * 2, base = C(CAMINOS[t.m].col), pts = t.pts;
      for (let i = 0; i + 1 < pts.length; i++) { const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.05) continue; const nx = -dz / L * t.hw, nz = dx / L * t.hw; const col = t.m === 'adoquin' ? base.clone().multiplyScalar(i % 2 ? 0.93 : 1.04) : t.m === 'grava' ? base.clone().multiplyScalar(0.96 + (i % 3) * 0.03) : base; E.flat([P(a[0] + nx, a[1] + nz), P(b[0] + nx, b[1] + nz), P(b[0] - nx, b[1] - nz), P(a[0] - nx, a[1] - nz)], y0 + 0.09, col); }
      for (let i = 1; i + 1 < pts.length; i++) { const o = []; for (let k = 0; k < 8; k++) o.push(P(pts[i][0] + Math.cos(k * 0.7854) * t.hw, pts[i][1] + Math.sin(k * 0.7854) * t.hw)); E.flat(o, y0 + 0.09, base); }
      if (t.m !== 'grava') for (const q of pts) if (enBorde(it, q[0], q[1])) { const o = []; for (let k = 0; k < 8; k++) o.push(P(q[0] + Math.cos(k * 0.7854) * t.hw, q[1] + Math.sin(k * 0.7854) * t.hw)); E.flat(o, y0 + 0.09, base); }
    }
    /* árboles de relleno: pocos y lejos de caminos y elementos (el jugador añade el resto) */
    const ocup = (u, v, r) => { for (const t of sm) { const c = cercaDeTrazo(t.pts, u, v); if (c && c.d < t.hw + r) return true; } for (const p of it.pk.props) { const c = CAT[p.e]; if (c && Math.hypot(u - p.u, v - p.v) < Math.max(c.w, c.d) / 2 + r) return true; } return false; };
    const sembrados = []; let intentos = Math.min(240, Math.round(it.w * it.d / 40)), nmax = it.def.campus ? Math.min(16, Math.round(area / 500)) : Math.min(60, Math.round(area / 160));
    while (intentos-- > 0 && sembrados.length < nmax) { const u = (rng() - 0.5) * (it.w - 4), v = (rng() - 0.5) * (it.d - 4), kind = V3.Flora.jardin(rng()); if (!dentro(it, u, v, 2.2) || ocup(u, v, 2.2)) continue; if (sembrados.some((q) => Math.hypot(q[0] - u, q[1] - v) < 5)) continue; sembrados.push([u, v]); const w = P(u, v); J.arboles.add(w[0], w[1], kind, kind === 5 ? 0.8 : 0.85 + rng() * 0.3, it.ownerId); }
    /* elementos */
    for (const p of it.pk.props) { try { dibujarElemento(J, it, E, p); } catch (e) { console.error('[Vallesol] elemento de parque', p.e, e); } }
    return E;
  }

  function dibujarElemento(J, it, E, p) {
    const y0 = E.y0, th = it.rot + (p.a || 0), cs = Math.cos(th), sn = Math.sin(th), w0 = aMundo(it, p.u, p.v);
    const Q = (lu, lv) => [w0[0] + cs * lu - sn * lv, w0[1] + sn * lu + cs * lv], Rr = (u0, u1, v0, v1) => [Q(u0, v0), Q(u1, v0), Q(u1, v1), Q(u0, v1)];
    const box = (u0, u1, v0, v1, h0, h1, col) => E.box(Rr(u0, u1, v0, v1), y0 + h0, y0 + h1, col), flat = (u0, u1, v0, v1, h, col) => E.flat(Rr(u0, u1, v0, v1), y0 + h, col);
    const disc = (lu, lv, r, h, col, n) => { const o = []; n = n || 14; for (let k = 0; k < n; k++) o.push(Q(lu + Math.cos(k / n * 6.2832) * r, lv + Math.sin(k / n * 6.2832) * r)); E.flat(o, y0 + h, col); };
    const cyl = (lu, lv, r, h, col, rt, h0) => { const q = Q(lu, lv); E.cyl(q[0], y0 + (h0 || 0), q[1], r, h, col, rt); };
    const arbol = (lu, lv, kind, s) => { const q = Q(lu, lv); J.arboles.add(q[0], q[1], kind, s, it.ownerId); };
    const madera = C(V3.PAL.c_7a5a3a), metal = C(V3.PAL.c_5c636b), blanco = C(V3.PAL.blanco), c = CAT[p.e], rng = V3.rng((it.uid * 977 + Math.round(p.u * 10) * 31 + Math.round(p.v * 10)) | 0), hw = c.w / 2, hd = c.d / 2;
    if (V3.ParqueObj && V3.ParqueObj.dibujar(p.e, { E, y0, Q, th, rng, hw, hd, c, p })) return; /* forma de cada objeto: parquesobjetos.js */
    switch (p.e) {
      case 'banca': box(-0.9, 0.9, -0.22, 0.22, 0.4, 0.5, madera); box(-0.9, 0.9, 0.2, 0.28, 0.5, 1.0, madera); for (const u of [-0.7, 0.7]) box(u - 0.07, u + 0.07, -0.2, 0.2, 0, 0.4, metal); break;
      case 'farola': cyl(0, 0, 0.09, 4.2, C(V3.PAL.c_3b4046)); cyl(0, 0, 0.2, 0.3, C(V3.PAL.c_3b4046)); box(-0.28, 0.28, -0.28, 0.28, 4.2, 4.5, C(V3.PAL.c_fff0b0)); box(-0.36, 0.36, -0.36, 0.36, 4.5, 4.6, C(V3.PAL.c_3b4046)); break;
      case 'papelera': cyl(0, 0, 0.3, 0.85, C(V3.PAL.c_2f6a46), 0.34); cyl(0, 0, 0.35, 0.08, C(V3.PAL.c_23503a), 0.35, 0.85); break;
      case 'mesa': box(-1.2, 1.2, -0.42, 0.42, 0.72, 0.8, madera); for (const s of [-1, 1]) { box(-1.2, 1.2, s * 0.9 - 0.18, s * 0.9 + 0.18, 0.42, 0.5, madera); for (const u of [-0.9, 0.9]) box(u - 0.06, u + 0.06, s * 0.9 - 0.14, s * 0.9 + 0.14, 0, 0.42, metal); } for (const u of [-0.9, 0.9]) box(u - 0.07, u + 0.07, -0.3, 0.3, 0, 0.72, madera); break;
      case 'arbol': arbol(0, 0, 0, 1.05 + rng() * 0.2); break;
      case 'conifera': arbol(0, 0, 1, 1.05 + rng() * 0.2); break;
      case 'palma': arbol(0, 0, 2, 1.0 + rng() * 0.2); break;
      case 'arboleda': for (let i = 0; i < 7; i++) { const a = i * 2.4 + rng(), r = i === 0 ? 0 : 2.4 + rng() * 2.2, k = i > 5 ? 5 : V3.Flora.copa(rng()); arbol(Math.cos(a) * r, Math.sin(a) * r, k, k === 5 ? 0.8 : 0.85 + rng() * 0.3); } break;
      case 'flores': { flat(-hw, hw, -hd, hd, 0.1, C(V3.PAL.c_5a4030)); box(-hw, hw, -hd, -hd + 0.25, 0, 0.3, C(V3.PAL.c_b7b2a4)); box(-hw, hw, hd - 0.25, hd, 0, 0.3, C(V3.PAL.c_b7b2a4)); box(-hw, -hw + 0.25, -hd, hd, 0, 0.3, C(V3.PAL.c_b7b2a4)); box(hw - 0.25, hw, -hd, hd, 0, 0.3, C(V3.PAL.c_b7b2a4)); const cols = [V3.PAL.c_e0507a, V3.PAL.c_f2c94c, V3.PAL.c_b06ae0, V3.PAL.c_ff8a3c, V3.PAL.c_f4f0e6]; for (let i = 0; i < 26; i++) { const u = (rng() - 0.5) * (c.w - 1.2), v = (rng() - 0.5) * (c.d - 1.2); cyl(u, v, 0.28, 0.36, C(cols[(i * 3 + (rng() * 3 | 0)) % 5]), 0.34, 0.1); } break; }
      case 'seto': box(-hw, hw, -hd, hd, 0, 1.05, C(V3.PAL.c_2f6a36)); break;
      case 'pergola': for (const u of [-3.4, -1.1, 1.1, 3.4]) for (const v of [-1.5, 1.5]) box(u - 0.14, u + 0.14, v - 0.14, v + 0.14, 0, 2.7, madera); for (const v of [-1.5, 1.5]) box(-3.7, 3.7, v - 0.14, v + 0.14, 2.7, 2.95, madera); for (let u = -3.6; u <= 3.7; u += 0.7) box(u - 0.1, u + 0.1, -1.8, 1.8, 2.95, 3.1, madera); box(-3.2, 3.2, -0.4, 0.4, 0.4, 0.5, madera); break;
      case 'glorieta': { disc(0, 0, 3.4, 0.12, C(V3.PAL.c_cfc9ba), 12); const rp = []; for (let k = 0; k < 6; k++) { const a = k / 6 * 6.2832; cyl(Math.cos(a) * 3, Math.sin(a) * 3, 0.14, 3.2, blanco); rp.push(k); } const q = Q(0, 0); E.cone(q[0], y0 + 3.2, q[1], 4.3, 1.9, C(V3.PAL.c_4a8f8a)); cyl(0, 0, 0.08, 0.9, metal, 0.08, 5.1); for (const a of [0.5, 2.6, 4.7]) box(Math.cos(a) * 2.4 - 0.5, Math.cos(a) * 2.4 + 0.5, Math.sin(a) * 2.4 - 0.2, Math.sin(a) * 2.4 + 0.2, 0.4, 0.5, madera); break; }
      case 'estatua': box(-1.5, 1.5, -1.5, 1.5, 0, 0.35, C(V3.PAL.c_cfc9ba)); box(-1, 1, -1, 1, 0.35, 1.9, C(V3.PAL.c_d8d2c4)); cyl(0, 0, 0.42, 1.6, C(V3.PAL.c_5f8a72), 0.3, 1.9); { const q = Q(0, 0); E.dome(q[0], y0 + 3.5, q[1], 0.38, C(V3.PAL.c_5f8a72)); } break;
      case 'plaza': for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) flat(-hw + i * 3, -hw + (i + 1) * 3, -hd + j * 3, -hd + (j + 1) * 3, 0.1, (i + j) % 2 ? C(V3.PAL.c_cfc5b0) : C(V3.PAL.c_b9ad98)); break;
      case 'infantil': { flat(-hw, hw, -hd, hd, 0.1, C(V3.PAL.c_d9c48f)); box(-hw, hw, -hd, -hd + 0.2, 0, 0.25, madera); box(-hw, hw, hd - 0.2, hd, 0, 0.25, madera); box(-hw, -hw + 0.2, -hd, hd, 0, 0.25, madera); box(hw - 0.2, hw, -hd, hd, 0, 0.25, madera);
        for (const u of [-4.2, -1.8]) for (const v of [-2.4, 2.4]) { box(u - 0.07, u + 0.07, v - 0.07, v + 0.07, 0, 2.6, C(V3.PAL.c_d9453a)); } box(-4.3, -1.7, -2.5, -2.3, 2.6, 2.75, C(V3.PAL.c_d9453a)); box(-4.3, -1.7, 2.3, 2.5, 2.6, 2.75, C(V3.PAL.c_d9453a)); box(-4.3, -4.15, -2.4, 2.4, 2.6, 2.75, C(V3.PAL.c_d9453a)); /* marco: dos columpios */
        for (const v of [-0.9, 0.9]) { box(-3.1, -2.9, v - 0.02, v + 0.02, 0.9, 2.6, metal); box(-3.3, -2.7, v - 0.22, v + 0.22, 0.75, 0.85, C(V3.PAL.c_2a6fb0)); }
        box(1.0, 3.6, 1.0, 1.9, 0.2, 0.28, C(V3.PAL.c_f2c94c)); box(3.6, 4.4, 0.9, 2.0, 0, 2.2, C(V3.PAL.c_2a6fb0)); box(3.6, 4.4, 1.0, 1.9, 2.2, 2.35, C(V3.PAL.c_e0507a)); for (let k = 0; k < 6; k++) { const t = k / 6; box(1.0 + t * 2.6, 1.0 + (t + 0.17) * 2.6, 1.15, 1.75, 2.2 * (1 - t) - 0.1, 2.2 * (1 - t) + 0.1, C(V3.PAL.c_f2c94c)); }
        box(-1, 1, -3.1, -2.7, 0.35, 0.45, C(V3.PAL.c_2a9d5a)); box(-0.1, 0.1, -3.0, -2.8, 0, 0.35, metal); break; }
      case 'baloncesto': { flat(-hw, hw, -hd, hd, 0.1, C(V3.PAL.c_3c6e9a)); flat(-hw + 1, hw - 1, -hd + 1, hd - 1, 0.11, C(V3.PAL.c_4f86b4)); const L = (u0, u1, v0, v1) => flat(u0, u1, v0, v1, 0.13, blanco); L(-hw + 1, hw - 1, -hd + 1, -hd + 1.15); L(-hw + 1, hw - 1, hd - 1.15, hd - 1); L(-hw + 1, -hw + 1.15, -hd + 1, hd - 1); L(hw - 1.15, hw - 1, -hd + 1, hd - 1); L(-hw + 1, hw - 1, -0.07, 0.07); disc(0, 0, 2, 0.13, blanco, 16); disc(0, 0, 1.85, 0.135, C(V3.PAL.c_4f86b4), 16);
        for (const s of [-1, 1]) { const v = s * (hd - 1.4); L(-2.4, 2.4, v - 0.07 + (s > 0 ? -4.6 : 4.6) * 0.0, v + 0.07); cyl(0, s * (hd - 0.6), 0.09, 3.3, metal); box(-0.9, 0.9, s * (hd - 1.15) - 0.05, s * (hd - 1.15) + 0.05, 2.9, 4.0, C(V3.PAL.c_e8eef2)); disc(0, s * (hd - 1.55), 0.3, 3.05, C(V3.PAL.c_ff7a2a), 10); } break; }
      case 'futbol': { for (let i = 0; i < 8; i++) flat(-hw, hw, -hd + i * 5, -hd + (i + 1) * 5, 0.1, i % 2 ? C(V3.PAL.c_3d8f3f) : C(V3.PAL.c_46a047)); const L = (u0, u1, v0, v1) => flat(u0, u1, v0, v1, 0.13, blanco); L(-hw, hw, -hd, -hd + 0.15); L(-hw, hw, hd - 0.15, hd); L(-hw, -hw + 0.15, -hd, hd); L(hw - 0.15, hw, -hd, hd); L(-hw, hw, -0.07, 0.07); disc(0, 0, 3.2, 0.13, blanco, 18); disc(0, 0, 3.05, 0.135, C(V3.PAL.c_43994a), 18);
        for (const s of [-1, 1]) { L(-5, 5, s * (hd - 5) - 0.07, s * (hd - 5) + 0.07); L(-5, -4.86, s > 0 ? hd - 5 : -hd, s > 0 ? hd : -hd + 5); L(4.86, 5, s > 0 ? hd - 5 : -hd, s > 0 ? hd : -hd + 5); const v = s * (hd - 0.15); for (const u of [-3.6, 3.6]) box(u - 0.06, u + 0.06, v - 0.06, v + 0.06, 0, 2.4, blanco); box(-3.66, 3.66, v - 0.06, v + 0.06, 2.4, 2.5, blanco); } break; }
      case 'patinaje': { flat(-hw, hw, -hd, hd, 0.1, C(V3.PAL.c_9a9a98)); box(-hw, hw, -hd, -hd + 0.25, 0, 0.35, C(V3.PAL.c_7a7a78)); box(-hw, hw, hd - 0.25, hd, 0, 0.35, C(V3.PAL.c_7a7a78)); box(-hw, -hw + 0.25, -hd, hd, 0, 0.35, C(V3.PAL.c_7a7a78)); box(hw - 0.25, hw, -hd, hd, 0, 0.35, C(V3.PAL.c_7a7a78));
        const mb = E.mb('plain'), rampa = (u0, u1, v0, v1, h) => { const a = Q(u0, v0), b = Q(u1, v0), c2 = Q(u1, v1), d = Q(u0, v1), g = C(V3.PAL.c_8a8a88), y = y0 + 0.1; mb.quad([a[0], y, a[1]], [b[0], y, b[1]], [c2[0], y + h, c2[1]], [d[0], y + h, d[1]], g, 1, 1); const s1 = C(V3.PAL.c_7a7a78); mb.quad([d[0], y + h, d[1]], [c2[0], y + h, c2[1]], [c2[0], y, c2[1]], [d[0], y, d[1]], s1, 1, 1); };
        rampa(-7, -3, -4.5, -1.5, 1.1); rampa(3, 7, 1.5, 4.5, 1.1); box(-2, 2, -0.1, 0.1, 0.5, 0.6, metal); box(-2, 2, 3.1, 3.4, 0, 0.9, C(V3.PAL.c_8a8a88)); box(-6, -2, 2, 3.2, 0, 0.45, C(V3.PAL.c_8a8a88)); break; }
      case 'gimnasio': flat(-hw, hw, -hd, hd, 0.1, C(V3.PAL.c_6c7a8a)); for (const u of [-3, 0, 3]) { for (const s of [-1, 1]) box(u + s * 0.8 - 0.06, u + s * 0.8 + 0.06, -0.06, 0.06, 0, 2.3, C(V3.PAL.c_2a6fb0)); box(u - 0.9, u + 0.9, -0.05, 0.05, 2.25, 2.35, C(V3.PAL.c_2a6fb0)); } box(-3.5, 3.5, 1.4, 1.6, 1.0, 1.1, metal); for (const u of [-3.4, 3.4]) box(u - 0.06, u + 0.06, 1.4, 1.6, 0, 1.0, metal); break;
      case 'canino': { flat(-hw, hw, -hd, hd, 0.1, C(V3.PAL.c_8fae6a)); for (const [a, b, v0, v1] of [[-hw, hw, -hd, -hd + 0.08], [-hw, hw, hd - 0.08, hd], [-hw, -hw + 0.08, -hd, hd], [hw - 0.08, hw, -hd, hd]]) box(a, b, v0, v1, 0.1, 1.25, C(V3.PAL.c_6f7a84)); for (let u = -hw; u <= hw + 0.1; u += 3.7) { box(u - 0.08, u + 0.08, -hd - 0.08, -hd + 0.12, 0, 1.4, metal); box(u - 0.08, u + 0.08, hd - 0.12, hd + 0.08, 0, 1.4, metal); }
        for (let v = -hd; v <= hd + 0.1; v += 3.7) { box(-hw - 0.08, -hw + 0.12, v - 0.08, v + 0.08, 0, 1.4, metal); box(hw - 0.12, hw + 0.08, v - 0.08, v + 0.08, 0, 1.4, metal); } box(-1.2, 1.2, -0.2, 0.2, 0, 0.8, C(V3.PAL.c_d9453a)); box(3, 5.5, 2, 2.3, 0.45, 0.55, C(V3.PAL.c_2a6fb0)); cyl(-3.5, -2, 0.45, 0.9, C(V3.PAL.c_f2c94c), 0.45); box(-hw + 0.5, -hw + 2.5, hd - 1.4, hd - 0.5, 0.4, 0.5, madera); break; }
      case 'estanque': { const r = 6.2, o = [], a = []; for (let k = 0; k < 18; k++) { const t = k / 18 * 6.2832, rr = r * (1 + 0.1 * Math.sin(t * 3 + p.u)), q = Q(Math.cos(t) * rr, Math.sin(t) * rr), q2 = Q(Math.cos(t) * (rr - 0.8), Math.sin(t) * (rr - 0.8)); o.push(q); a.push(q2); } E.flat(o, y0 + 0.1, C(V3.PAL.c_9d9a90)); E.flat(a, y0 + 0.13, C(V3.PAL.c_3a8fb0)); for (let k = 0; k < 7; k++) { const t = k * 0.9 + rng(), rr = 4.2 + rng() * 1.2; cyl(Math.cos(t) * rr, Math.sin(t) * rr, 0.06, 1.2 + rng() * 0.6, C(V3.PAL.c_6f8a3c), 0.03, 0.1); } disc(1.5, 0.5, 0.5, 0.15, C(V3.PAL.c_4f9a52), 8); disc(-1.8, -1.5, 0.4, 0.15, C(V3.PAL.c_4f9a52), 8); break; }
      case 'fuente': { cyl(0, 0, 3.2, 0.7, C(V3.PAL.c_d8d6ce), 3.2); cyl(0, 0, 2.8, 0.1, C(V3.PAL.c_4aa8c8), 2.8, 0.7); cyl(0, 0, 0.5, 1.4, C(V3.PAL.c_d8d6ce), 0.4, 0.7); cyl(0, 0, 1.5, 0.2, C(V3.PAL.c_d8d6ce), 1.5, 2.1); cyl(0, 0, 1.25, 0.12, C(V3.PAL.c_4aa8c8), 1.25, 2.3); cyl(0, 0, 0.18, 1.4, C(V3.PAL.c_d8d6ce), 0.12, 2.3); { const q = Q(0, 0); E.dome(q[0], y0 + 3.5, q[1], 0.28, C(V3.PAL.c_9fd8ff)); } break; }
      case 'quiosco': box(-hw + 0.4, hw - 0.4, -hd + 0.5, hd - 0.2, 0, 2.7, C(V3.PAL.c_e9d9b0)); box(-hw + 0.8, hw - 0.8, -hd + 0.4, -hd + 0.52, 1.0, 2.1, C(V3.PAL.c_3a4a58)); box(-hw, hw, -hd, hd, 2.7, 2.95, C(V3.PAL.c_d9453a)); for (let u = -hw + 0.6; u < hw - 0.5; u += 1.2) box(u, u + 0.6, -hd, -hd + 1.0, 2.55, 2.7, blanco); box(-hw + 1.2, hw - 1.2, -hd + 0.3, -hd + 0.5, 0.95, 1.05, madera); break;
      case 'banos': box(-hw + 0.3, hw - 0.3, -hd + 0.3, hd - 0.3, 0, 3.0, C(V3.PAL.c_d8d2c4)); box(-hw, hw, -hd, hd, 3.0, 3.25, C(V3.PAL.c_6f7a84)); for (const u of [-1.5, 1.5]) box(u - 0.5, u + 0.5, -hd + 0.2, -hd + 0.34, 0, 2.2, u < 0 ? C(V3.PAL.c_2a6fb0) : C(V3.PAL.rojo)); break;
      default: if (V3.Campus && V3.Campus.elem) V3.Campus.elem(p.e, { E, y0, Q, Rr, box, flat, disc, cyl, arbol, c, rng, hw, hd, madera, metal, blanco }); break;
    }
  }

  /* ---------- servicio: crear, medir, guardar ---------- */
  Object.assign(S.prototype, {
    _crearParque(s) {
      const J = this.j, base = this.def(s.id === 'campusLibre' ? 'campusLibre' : 'parqueLibre'), w = Math.max(MIN, Math.min(200, +s.w || 40)), d = Math.max(MIN, Math.min(200, +s.d || 40)), area = w * d, pc = base.campus ? 4 : PCOSTO;
      const it = { uid: this.nid++, id: base.id, def: { ...base, w, d, costo: Math.round(area * pc), mant: area * 0.012, r: 100 }, x: s.x, z: s.z, rot: s.rot, w, d, y0: s.y0, group: new T.Group(), mods: [], veh: 0, pk: { paths: [], props: [] } };
      it.ownerId = 1000000 + 900000 + it.uid;
      if (s.pk) { for (const p of s.pk.paths || []) if (p && CAMINOS[p.m] && Array.isArray(p.pts) && p.pts.length >= 2) it.pk.paths.push({ m: p.m, pts: p.pts.map((q) => [+q[0], +q[1]]) }); for (const p of s.pk.props || []) if (p && CAT[p.e] && Number.isFinite(p.u) && Number.isFinite(p.v)) it.pk.props.push({ e: p.e, u: +p.u, v: +p.v, a: +p.a || 0 }); }
      if (Array.isArray(s.poly) && s.poly.length >= 3) { it.poly = s.poly.map((q) => [+q[0], +q[1]]); it.area = Math.abs(shoelace(it.poly)); it.pw = it.poly.map((q) => aMundo(it, q[0], q[1])); it.def.costo = Math.round(it.area * pc); }
      V3.Sitio.talar(J, it, 1, 5);
      J.scene.add(it.group); this.items.push(it); V3.Sitio.ocupar(J, it); this._pintarParque(it, true); return it;
    },
    _pintarParque(it, sinCalc) {
      const J = this.j; for (const ch of [...it.group.children]) { it.group.remove(ch); if (ch.geometry) ch.geometry.dispose(); }
      J.arboles.removeOwner(it.ownerId); it._sm = null;
      const E = dibujar(J, it); it.plazas = E.info && Array.isArray(E.info.plazas) ? E.info.plazas : null; /* parqueos del campus: los llenan los autos del juego */
      for (const [k, mb] of Object.entries(E.mbs)) { if (mb.empty) continue; const me = new T.Mesh(mb.geometry(), k === 'plain' ? V3.mat.plain : V3.mat.facade[k]); me.castShadow = me.receiveShadow = true; it.group.add(me); }
      J.arboles.dirty = true; const m = medir(it); it.st = m; it.def.mant = m.mant; it.def.r = m.r; it._mt = { cap: m.cap, cal: m.cal, r: 0, prod: 0, mant: 0, esp: 0, n: 0 }; it._d = undefined; this._cm = null; this.modV = (this.modV || 0) + 1;
      if (!sinCalc) this.calcular(J.sim.pop, J.sim.empleos);
    },
    _mx() { return this.j.tool && this.j.tool.campus ? 180 : MAX; }, _pc() { return this.j.tool && this.j.tool.campus ? 4 : PCOSTO; },
    parqueDe(x, z, g) { for (const i of this.items) if (i.def.libre && V3.inObb(i, x, z, g == null ? 1 : g)) return i; return null; },

    /* ---------- parque de forma libre: clic por vértice (cierra en el primero, Enter, ✓ o doble clic) o trazo a mano alzada con el dedo/ratón ---------- */
    _cierreR() { return Math.max(6, (this.j.camDist || 150) * 0.035); },
    _libreClic(h, t) {
      const J = this.j, L = this._pkL || (this._pkL = { pts: [], curvo: !!t.curvo }); L.curvo = !!t.curvo; const P = L.pts;
      if (P.length >= 3 && (Math.hypot(h.x - P[0].x, h.z - P[0].z) < this._cierreR() || Math.hypot(h.x - P[P.length - 1].x, h.z - P[P.length - 1].z) < 1.5)) { this._libreCerrar(); return; }
      if (P.length && Math.hypot(h.x - P[P.length - 1].x, h.z - P[P.length - 1].z) < 1.5) return;
      P.push({ x: h.x, z: h.z }); J.aviso(P.length < 3 ? 'Sigue marcando el contorno (' + P.length + ' punto' + (P.length > 1 ? 's' : '') + ')' : 'Toca el primer punto, pulsa ✓ o Enter para cerrar el parque; o sigue añadiendo puntos'); this.parqueFantasma(h);
    },
    _libreCerrar() {
      const L = this._pkL, J = this.j; if (!L || L.pts.length < 3) { J.aviso('Marca al menos 3 puntos'); return; }
      const r = this._parquePoly(L.pts, L.curvo, false); if (r.mal) { J.aviso(r.mal); return; } this._pkL = null; this._colocarParque(r); this._pkEtiquetaOff(); this.ocultarFantasma();
    },
    parqueFin() { if (this._pkPath) this._pkCaminoFin(); else if (this._pkL) this._libreCerrar(); },
    parqueDown(h) { const t = this.j.tool; this._pkTr = t && t.m === 'libre' ? { pts: [{ x: h.x, z: h.z }] } : null; },
    parqueDrag(h) {
      const tr = this._pkTr; if (!tr) return; const l = tr.pts[tr.pts.length - 1]; if (Math.hypot(h.x - l.x, h.z - l.z) < 3) return;
      if (this._pkL) this._pkL = null; tr.pts.push({ x: h.x, z: h.z }); this.parqueFantasma(h);
    },
    /* suelta el dedo: si fue un trazo (no un toque) cierra el contorno y crea el parque */
    parqueUp(click, h) {
      const tr = this._pkTr; this._pkTr = null; if (!tr || click || tr.pts.length < 4) { if (tr && !click && tr.pts.length >= 2) { this.j.aviso('Traza un contorno más grande, o toca para marcar puntos uno a uno'); this.ocultarFantasma(); this._pkEtiquetaOff(); return true; } return false; }
      const r = this._parquePoly(tr.pts, !!this.j.tool.curvo, true); this.ocultarFantasma(); this._pkEtiquetaOff(); if (r.mal) { this.j.aviso(r.mal); return true; } this._colocarParque(r); return true;
    },
    /* contorno (puntos del mundo) → datos del parque: caja mínima, polígono local, área */
    _parquePoly(pts, curvo, mano) {
      let P = []; for (const q of pts) { const l = P[P.length - 1]; if (!l || Math.hypot(q.x - l[0], q.z - l[1]) >= 0.5) P.push([q.x, q.z]); }
      if (P.length > 3 && Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1]) < 1) P.pop();
      if (mano) { P = dp(P.concat([P[0]]), 2.2); P.pop(); } if (P.length < 3) return { mal: 'Marca al menos 3 puntos' };
      if (curvo) P = chaikinCerrado(P, P.length > 24 ? 1 : 2);
      if (!V3.simplePoly(P)) return { mal: 'El contorno se cruza a sí mismo' };
      const area = Math.abs(shoelace(P)), b = cajaMin(P), it0 = { x: b.x, z: b.z, rot: b.rot };
      return { x: b.x, z: b.z, rot: b.rot, w: b.w, d: b.d, area, pw: P, poly: P.map((q) => aLocal(it0, q[0], q[1])) };
    },
    /* comprueba el contorno completo (no la caja): terreno, calles, agua, otros servicios y lotes que derriba */
    _parqueVerPoly(r, paso) {
      const J = this.j, m = J.mundo, Cc = J.calles, SZ = V3.CFG.SZ, WL = V3.CFG.WL, P = r.pw, S0 = { ...r }; let mal = '', hmin = 1e9, hmax = -1e9, suma = 0, n = 0; const mx = this._mx();
      if (r.area < 150) mal = 'Muy pequeño (mínimo 150 m²)'; else if (r.w > mx || r.d > mx) mal = 'Muy grande (máximo ' + mx + ' m de largo)';
      const pts = P.slice(); const st = paso || 3, x0 = Math.min(...P.map((q) => q[0])), x1 = Math.max(...P.map((q) => q[0])), z0 = Math.min(...P.map((q) => q[1])), z1 = Math.max(...P.map((q) => q[1]));
      if (!mal) for (let x = x0; x <= x1; x += st) for (let z = z0; z <= z1; z += st) if (V3.insidePoly(P, x, z)) pts.push([x, z]);
      if (!mal) for (const q of pts) { const h = m.heightAt(q[0], q[1]); hmin = Math.min(hmin, h); hmax = Math.max(hmax, h); suma += h; n++; if (q[0] < 4 || q[1] < 4 || q[0] > SZ - 4 || q[1] > SZ - 4) { mal = 'Fuera del mapa'; break; } if (!m.propia(q[0], q[1])) { mal = 'Terreno sin comprar'; break; } if (Cc.holgura(q[0], q[1]) < -0.2) { mal = 'Hay una calle encima'; break; } }
      if (!mal && hmin < WL + 0.5) mal = 'No se puede construir en el agua'; if (!mal && hmax - hmin > 6) mal = 'Terreno demasiado empinado';
      if (!mal) for (const o of this.items) { const cs = [o, ...o.mods]; for (const c of cs) { if (pts.some((q) => V3.inObb(c, q[0], q[1], 1.2)) || V3.obbCorners(c, 0).some((q) => V3.inPolyGrow(P, q[0], q[1], 1.2))) { mal = 'Choca con otro servicio'; break; } } if (mal) break; }
      const ps = new Set(); let nl = 0; if (!mal) { for (const l of J.edificios.lotes.values()) { if (!l.poly) continue; let hit = V3.insidePoly(P, l.cx, l.cz); if (!hit) for (const q of l.poly) if (V3.insidePoly(P, q[0], q[1])) { hit = true; break; } if (hit) { nl++; for (const p of l.parcelas) ps.add(p); } } for (const q of J.manz.parcelas) if ((q.estado !== 'vacio' || q.zona > 0) && V3.insidePoly(P, q.cx, q.cz)) ps.add(q); }
      S0.derriba = ps.size ? { parcelas: [...ps], lotes: nl } : null; S0.y0 = (n ? suma / n : m.heightAt(r.x, r.z)) + 0.2; S0.ok = !mal; S0.razon = mal; S0.costo = Math.round(r.area * this._pc()); return S0;
    },

    /* ---------- herramienta ---------- */
    parqueReset() { this._pkA = null; this._pkPath = null; this._pkL = null; this._pkTr = null; this.ocultarFantasma && this.ocultarFantasma(); const c = $('costo'); if (c) c.classList.add('oculto'); },
    parqueAtras() { if (this._pkL && this._pkL.pts.length) { this._pkL.pts.pop(); if (!this._pkL.pts.length) this._pkL = null; this.j.aviso('Punto quitado'); this.parqueFantasma(this.j.hoverPt); return; } if (this._pkPath && this._pkPath.pts.length > 1) { this._pkPath.pts.pop(); this.j.aviso('Punto quitado'); } else if (this._pkPath || (this._pkA && this._pkA.length)) { this._pkPath = null; this._pkA = null; this.j.aviso('Cancelado'); } this.parqueFantasma(this.j.hoverPt); },
    parqueClic(h) {
      const J = this.j, t = J.tool; if (!t || t.k !== 'parque' || !h) return;
      if (t.m === 'area') {
        const a = this._pkA || (this._pkA = []); a.push({ x: h.x, z: h.z });
        if (a.length === 3) { const r = this._parqueRect(a); this._pkA = null; if (r) this._colocarParque(r); } else if (a.length === 1) J.aviso('Haz clic en el otro extremo de un lado del parque');
        else J.aviso('Ahora marca hasta dónde llega el fondo del parque');
        this.parqueFantasma(h); return;
      }
      if (t.m === 'libre') { this._libreClic(h, t); return; }
      if (t.m === 'camino') { this._pkCaminoClic(h, t.mat); return; }
      if (t.m === 'elem') { this._pkPoner(h, t.e); return; }
      if (t.m === 'quitar') { this._pkQuitar(h); return; }
    },
    /* rectángulo desde dos puntos de un lado y un tercero que marca el fondo */
    _parqueRect(a) {
      const [A, B, Cc] = a, dx = B.x - A.x, dz = B.z - A.z, w = Math.hypot(dx, dz); if (w < 1) return null;
      const ux = dx / w, uz = dz / w; let nx = -uz, nz = ux; const dp = (Cc.x - A.x) * nx + (Cc.z - A.z) * nz; if (dp < 0) { nx = -nx; nz = -nz; } const d = Math.abs(dp);
      const rot = Math.atan2(dz, dx), W = Math.min(this._mx(), w), D = Math.min(this._mx(), d), mx = (A.x + B.x) / 2 + nx * D / 2, mz = (A.z + B.z) / 2 + nz * D / 2;
      return { x: mx, z: mz, rot: dp < 0 ? Math.atan2(-dz, -dx) : rot, w: W, d: D, ang: rot };
    },
    _parqueVer(r) {
      const J = this.j, S0 = { x: r.x, z: r.z, rot: r.rot, w: r.w, d: r.d }; let mal = '';
      if (r.w < MIN || r.d < MIN) mal = 'Muy pequeño (mínimo ' + MIN + ' m por lado)'; else if (r.w > this._mx() || r.d > this._mx()) mal = 'Muy grande (máximo ' + this._mx() + ' m por lado)';
      if (!mal) mal = this._motivo(S0, this.def('parqueLibre')); if (mal === 'Hay una calle encima') mal = 'Hay una calle encima'; const m = J.mundo;
      S0.y0 = m.heightAt(r.x, r.z) + 0.2; S0.ok = !mal; S0.razon = mal; S0.costo = Math.round(r.w * r.d * this._pc()); return S0;
    },
    _colocarParque(r) {
      const J = this.j, S0 = r.poly ? this._parqueVerPoly(r) : this._parqueVer(r); if (!S0.ok) { J.aviso(S0.razon || 'No se puede crear el parque aquí'); return false; }
      if (!J.sim.puede(S0.costo)) { J.aviso('No tienes Ⓥ suficiente (' + V3.fmtMoney(S0.costo) + ')'); return false; }
      const foto = J._foto(S0.costo); let nd = 0; if (S0.derriba) { nd = S0.derriba.lotes; J._quitarZona(0, 0, 0, S0.derriba.parcelas); }
      J.sim.gasto(S0.costo); V3.Sitio.nivelar(J, S0, S0.y0 - 0.05, { mas: 2 * J.mundo.CS + 4, margen: 6 }); /* el terreno son nodos cada CS m: se nivela un nodo más allá del borde, o la cuesta de fuera asoma sobre el césped */
      const it = this._crearParque({ id: J.tool && J.tool.campus ? 'campusLibre' : 'parqueLibre', x: S0.x, z: S0.z, rot: S0.rot, w: S0.w, d: S0.d, y0: S0.y0, poly: S0.poly }); J.manz.recalc(); J.edificios.dirtyOverlay = true; this.calcular(J.sim.pop, J.sim.empleos);
      J.aviso((J.tool && J.tool.campus ? 'Campus de ' : 'Parque de ') + (S0.poly ? Math.round(S0.area) + ' m²' : Math.round(S0.w) + '×' + Math.round(S0.d) + ' m') + ' creado' + (nd ? ' (derribó ' + nd + ' edificio' + (nd > 1 ? 's' : '') + ')' : '') + ' · traza caminos y coloca elementos para que suba de nivel');
      J._obraServicio('Parque', foto, it);
      if (this.vista) this._vistaMalla(); return true;
    },
    _pkEtiqueta(txt, mal) { const el = $('costo'); if (!el) return; el.classList.remove('oculto'); el.textContent = txt; el.classList.toggle('mal', !!mal); const p = this.j._lastScreen; if (p) { el.style.left = p.x + 'px'; el.style.top = p.y + 'px'; } },
    /* camino: clic para cada punto; doble clic, Enter o clic en el último punto lo termina */
    _pkCaminoClic(h, mat) {
      const J = this.j; let pp = this._pkPath;
      if (!pp) { const it = this.parqueDe(h.x, h.z, 3); if (!it) { J.aviso('Empieza el camino dentro de un parque (o en su borde)'); return; } const [u, v] = aLocal(it, h.x, h.z), q = clamp(it, u, v); this._pkPath = { it, mat, pts: [q] }; J.aviso('Haz clic para cada punto; doble clic o Enter termina el camino'); return; }
      const [u, v] = aLocal(pp.it, h.x, h.z), q = clamp(pp.it, u, v), last = pp.pts[pp.pts.length - 1];
      if (Math.hypot(q[0] - last[0], q[1] - last[1]) < 2.5) { this._pkCaminoFin(); return; }
      pp.pts.push(q); if (Math.abs(Math.abs(q[0]) - pp.it.w / 2) < 0.01 || Math.abs(Math.abs(q[1]) - pp.it.d / 2) < 0.01) { if (pp.pts.length >= 2 && Math.hypot(u - q[0], v - q[1]) < 0.01) { /* dentro: sigue */ } }
      this.parqueFantasma(h);
    },
    _pkCaminoFin() {
      const J = this.j, pp = this._pkPath; this._pkPath = null; const el = $('costo'); if (el) el.classList.add('oculto'); if (!pp || pp.pts.length < 2 || !this.items.includes(pp.it)) return;
      const cm = CAMINOS[pp.mat], L = largo(suavizar(pp.pts)), costo = Math.round(L * cm.c);
      if (pp.it.pk.paths.length >= 40) { J.aviso('Ya tiene demasiados caminos'); return; } if (!J.sim.puede(costo)) { J.aviso('No tienes Ⓥ suficiente (' + V3.fmtMoney(costo) + ')'); return; }
      J.sim.gasto(costo); const it = pp.it, tr = { m: pp.mat, pts: pp.pts.map((q) => [+q[0].toFixed(2), +q[1].toFixed(2)]) }; it.pk.paths.push(tr); this._pintarParque(it);
      J.aviso(cm.n + ': ' + Math.round(L) + ' m por ' + V3.fmtMoney(costo)); J._undoPush && J._undoPush('Camino', () => { const i = it.pk.paths.indexOf(tr); if (i >= 0 && this.items.includes(it)) { it.pk.paths.splice(i, 1); this._pintarParque(it); J.sim.devuelve(costo); } });
    },
    /* dónde cae un elemento: pegado al borde de un camino si es pequeño y está cerca; dentro del parque y sin chocar */
    _pkPose(it, e, h) {
      const c = CAT[e]; let [u, v] = aLocal(it, h.x, h.z), a = this._pkRot || 0, pegado = false;
      if (c.peq) { let best = null; for (const t of trazos(it)) { const q = cercaDeTrazo(t.pts, u, v); if (q && q.d < t.hw + 4.5 && (!best || q.d < best.q.d)) best = { q, t }; } if (best) { const { q, t } = best, nu = u - q.u, nv = v - q.v, L = Math.hypot(nu, nv) || 1, off = t.hw + 0.35 + c.d / 2; u = q.u + nu / L * off; v = q.v + nv / L * off; a = Math.atan2(-nv, -nu) - Math.PI / 2; pegado = true; } }
      u = Math.round(u * 2) / 2; v = Math.round(v * 2) / 2; const th = it.rot + a, w = aMundo(it, u, v), fp = { x: w[0], z: w[1], rot: th, w: c.w, d: c.d }; let mal = '';
      for (const q of V3.obbCorners(fp, 0)) { const l = aLocal(it, q[0], q[1]); if (!enRect(it, l[0], l[1], 0.25)) { mal = 'Debe quedar dentro del parque'; break; } }
      if (!mal) for (const p of it.pk.props) { const cc = CAT[p.e], w2 = aMundo(it, p.u, p.v); if (V3.obbOverlap(fp, { x: w2[0], z: w2[1], rot: it.rot + (p.a || 0), w: cc.w, d: cc.d }, 0.1)) { mal = 'Choca con otro elemento'; break; } }
      if (!mal && !c.peq) for (const t of trazos(it)) { const q = cercaDeTrazo(t.pts, u, v); if (q && q.d < t.hw + Math.min(c.w, c.d) / 2 - 0.2) { mal = 'Está sobre un camino'; break; } }
      if (!mal && c.campus && !it.def.campus) mal = 'Solo dentro de un campus universitario'; if (!mal && it.pk.props.length >= 220) mal = 'Demasiados elementos';
      return { u, v, a, fp, mal, ok: !mal, pegado };
    },
    _pkPoner(h, e) {
      const J = this.j, it = this.parqueDe(h.x, h.z, 0.5), c = CAT[e]; if (!it) { J.aviso('Coloca los elementos dentro de un parque'); return; }
      const q = this._pkPose(it, e, h); if (!q.ok) { J.aviso(q.mal); return; } if (!J.sim.puede(c.costo)) { J.aviso('No tienes Ⓥ suficiente (' + V3.fmtMoney(c.costo) + ')'); return; }
      J.sim.gasto(c.costo); const p = { e, u: q.u, v: q.v, a: +q.a.toFixed(4) }, n0 = it.st ? it.st.nivel : 1; it.pk.props.push(p); this._pintarParque(it);
      if (it.st.nivel > n0) J.aviso('¡El parque subió a «' + NIVELES[it.st.nivel - 1] + '»! Ahora vienen de hasta ' + V3.Alcance.texto(it.def, this.minDe(it))); else J.aviso(c.n + ' colocado · ' + NIVELES[it.st.nivel - 1] + ' (' + it.st.sc.toFixed(1) + ' puntos' + (it.st.sig ? ', faltan ' + it.st.sig.toFixed(1) + ' para subir' : '') + ')');
      J._undoPush && J._undoPush(c.n, () => { const i = it.pk.props.indexOf(p); if (i >= 0 && this.items.includes(it)) { it.pk.props.splice(i, 1); this._pintarParque(it); J.sim.devuelve(c.costo); } });
    },
    _pkQuitar(h) {
      const J = this.j, it = this.parqueDe(h.x, h.z, 0.5); if (!it) { J.aviso('Haz clic sobre un elemento o camino de un parque'); return; } const [u, v] = aLocal(it, h.x, h.z);
      let bi = -1, bd = 1e9; it.pk.props.forEach((p, i) => { const c = CAT[p.e], d = Math.hypot(u - p.u, v - p.v); if (d < Math.max(c.w, c.d) / 2 + 0.6 && d < bd) { bd = d; bi = i; } });
      if (bi >= 0) { const p = it.pk.props[bi], c = CAT[p.e]; it.pk.props.splice(bi, 1); this._pintarParque(it); J.sim.devuelve(Math.round(c.costo * 0.5)); J.aviso(c.n + ' quitado (se recupera el 50 %)'); J._undoPush && J._undoPush('Quitar ' + c.n, () => { if (this.items.includes(it)) { J.sim.gasto(Math.round(c.costo * 0.5)); it.pk.props.push(p); this._pintarParque(it); } }); return; }
      const tr = trazos(it); let bt = -1; bd = 1e9; tr.forEach((t, i) => { const q = cercaDeTrazo(t.pts, u, v); if (q && q.d < t.hw + 0.4 && q.d < bd) { bd = q.d; bt = i; } });
      if (bt >= 0) { const p = it.pk.paths[bt], cm = CAMINOS[p.m]; it.pk.paths.splice(bt, 1); this._pintarParque(it); J.sim.devuelve(Math.round(largo(suavizar(p.pts)) * cm.c * 0.5)); J.aviso('Camino quitado (se recupera el 50 %)'); return; }
      J.aviso('Ahí no hay ningún elemento ni camino');
    },

    /* ---------- vista previa ---------- */
    parqueFantasma(h) {
      const J = this.j, t = J.tool; if (!t || t.k !== 'parque' || !h) { this.ocultarFantasma(); return; }
      const m = J.mundo, mb = new V3.MB(), ok = C(V3.PAL.c_6ee08a), mal = C(V3.PAL.c_ff6a5a), blanco = C(V3.PAL.c_ffffff);
      const cinta = (A, B, y, col, w0) => { const dx = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L * w0, nz = dx / L * w0; mb.quad([A[0] + nx, y, A[1] + nz], [B[0] + nx, y, B[1] + nz], [B[0] - nx, y, B[1] - nz], [A[0] - nx, y, A[1] - nz], col, 1, 1); };
      const rectFant = (cx, cz, rot, w, d, col, y) => { const cs = Math.cos(rot), sn = Math.sin(rot), P = (u, v) => [cx + cs * u - sn * v, cz + sn * u + cs * v]; const N = 6; for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) { const q = (a, b) => { const p = P(-w / 2 + w * a / N, -d / 2 + d * b / N); return [p[0], (y == null ? m.heightAt(p[0], p[1]) + 0.9 : y), p[1]]; }; mb.quad(q(i, j), q(i + 1, j), q(i + 1, j + 1), q(i, j + 1), col, 1, 1); } };
      const resalta = (it, col, y) => { if (it.pw) it.pw.forEach((p, i) => cinta(p, it.pw[(i + 1) % it.pw.length], y + 0.4, col, 0.5)); else rectFant(it.x, it.z, it.rot, it.w, it.d, col, y); };
      if (t.m === 'libre') {
        const L = this._pkL, tr = this._pkTr, mano = !!(tr && tr.pts.length > 1), pts = mano ? tr.pts : (L ? L.pts : []), y = (x, z) => m.heightAt(x, z) + 1, w = pts.map((p) => [p.x, p.z]); this.ghostInfo = null;
        if (!mano) w.push([h.x, h.z]); const cur = L ? L.curvo : !!t.curvo;
        for (let i = 0; i + 1 < w.length; i++) cinta(w[i], w[i + 1], y(w[i][0], w[i][1]), blanco, 0.35);
        if (pts.length) { const f = pts[0], rc = Math.min(this._cierreR(), 4); mb.quad([f.x - rc, y(f.x, f.z) + 0.2, f.z - rc], [f.x + rc, y(f.x, f.z) + 0.2, f.z - rc], [f.x + rc, y(f.x, f.z) + 0.2, f.z + rc], [f.x - rc, y(f.x, f.z) + 0.2, f.z + rc], C(V3.PAL.c_ffd24a), 1, 1); }
        if (w.length >= 3) { const r = this._parquePoly(w.map((p) => ({ x: p[0], z: p[1] })), cur, mano); if (r.mal) { this._pkEtiqueta(r.mal, true); } else { const S0 = this._parqueVerPoly(r, 5), col = S0.ok ? (S0.derriba ? C(V3.PAL.c_ffc24a) : ok) : mal; r.pw.forEach((p, i) => cinta(p, r.pw[(i + 1) % r.pw.length], y(p[0], p[1]) + 0.3, col, 0.6)); this._pkEtiqueta(Math.round(r.area) + ' m² · ' + V3.fmtMoney(S0.costo) + (S0.ok ? ' · toca el primer punto, ✓ o Enter para crear' : ' · ' + S0.razon), !S0.ok || !J.sim.puede(S0.costo)); } }
        else { this._pkEtiqueta(pts.length ? 'Sigue marcando el contorno · o arrastra para dibujarlo a mano' : 'Toca puntos o arrastra para dibujar el contorno', false); if (!pts.length) { const cs = 6, g = (dx, dz) => [h.x + dx, m.heightAt(h.x + dx, h.z + dz) + 1, h.z + dz]; mb.quad(g(-cs, -0.5), g(cs, -0.5), g(cs, 0.5), g(-cs, 0.5), blanco, 1, 1); mb.quad(g(-0.5, -cs), g(0.5, -cs), g(0.5, cs), g(-0.5, cs), blanco, 1, 1); } }
      } else if (t.m === 'area') {
        const a = this._pkA || []; this.ghostInfo = null;
        if (a.length === 0) { const cs = 6, g = (dx, dz) => [h.x + dx, m.heightAt(h.x + dx, h.z + dz) + 1, h.z + dz]; mb.quad(g(-cs, -0.5), g(cs, -0.5), g(cs, 0.5), g(-cs, 0.5), blanco, 1, 1); mb.quad(g(-0.5, -cs), g(0.5, -cs), g(0.5, cs), g(-0.5, cs), blanco, 1, 1); this._pkEtiquetaOff(); }
        else if (a.length === 1) { const B = { x: h.x, z: h.z }; cinta([a[0].x, a[0].z], [B.x, B.z], m.heightAt(B.x, B.z) + 1, blanco, 0.5); this._pkEtiqueta('Ancho ' + Math.round(Math.hypot(B.x - a[0].x, B.z - a[0].z)) + ' m'); }
        else { const r = this._parqueRect([a[0], a[1], { x: h.x, z: h.z }]); if (r) { const S0 = this._parqueVer(r); rectFant(r.x, r.z, r.rot, r.w, r.d, S0.ok ? (S0.derriba ? C(V3.PAL.c_ffc24a) : ok) : mal); this._pkEtiqueta(Math.round(r.w) + '×' + Math.round(r.d) + ' m · ' + V3.fmtMoney(S0.costo) + (S0.ok ? '' : ' · ' + S0.razon), !S0.ok || !J.sim.puede(S0.costo)); } }
      } else if (t.m === 'camino') {
        const pp = this._pkPath, it = pp ? pp.it : this.parqueDe(h.x, h.z, 3); this._pkEtiquetaOff();
        if (!it) { this.ocultarFantasma(); return; } const cm = CAMINOS[t.mat], w0 = cm.w / 2, y = it.y0 + 0.5; let pts = pp ? pp.pts.slice() : []; const [u, v] = aLocal(it, h.x, h.z), q = clamp(it, u, v); pts.push(q);
        if (pts.length === 1) { const w = aMundo(it, q[0], q[1]); cinta([w[0] - 1, w[1]], [w[0] + 1, w[1]], y, ok, w0); } else { const sm = suavizar(pts).map((p) => aMundo(it, p[0], p[1])); for (let i = 0; i + 1 < sm.length; i++) cinta(sm[i], sm[i + 1], y, ok, w0); this._pkEtiqueta(cm.n + ' · ' + Math.round(largo(suavizar(pts))) + ' m · ' + V3.fmtMoney(largo(suavizar(pts)) * cm.c)); }
        resalta(it, C(V3.PAL.c_9fd8ff), it.y0 + 0.3);
      } else if (t.m === 'elem') {
        const it = this.parqueDe(h.x, h.z, 0.5), c = CAT[t.e]; this._pkEtiquetaOff(); if (!it) { this.ocultarFantasma(); return; }
        const q = this._pkPose(it, t.e, h), w = aMundo(it, q.u, q.v); rectFant(w[0], w[1], it.rot + q.a, c.w, c.d, q.ok ? ok : mal, it.y0 + 0.6); cinta(w, [w[0] + Math.cos(it.rot + q.a + Math.PI / 2) * (c.d / 2 + 1.2), w[1] + Math.sin(it.rot + q.a + Math.PI / 2) * (c.d / 2 + 1.2)], it.y0 + 0.8, blanco, 0.12);
        this._pkEtiqueta(c.n + ' · ' + V3.fmtMoney(c.costo) + ' · +' + c.pts + ' pts' + (q.ok ? '' : ' · ' + q.mal) + ' (R gira)', !q.ok || !J.sim.puede(c.costo));
      } else if (t.m === 'quitar') { this._pkEtiquetaOff(); const it = this.parqueDe(h.x, h.z, 0.5); if (!it) { this.ocultarFantasma(); return; } resalta(it, C(V3.PAL.c_ff8a7a), it.y0 + 0.3); }
      this.ghost.geometry.dispose(); this.ghost.geometry = mb.geometry(); this.ghost.visible = true;
    },
    _pkEtiquetaOff() { const el = $('costo'); if (el) el.classList.add('oculto'); },

    /* ---------- inspector ---------- */
    panelParque(it) {
      const st = it.st || medir(it), cnt = {}; for (const p of it.pk.props) cnt[p.e] = (cnt[p.e] || 0) + 1;
      const barra = Math.min(100, Math.round(100 * (st.sc - UMBRAL[st.nivel - 1]) / ((UMBRAL[st.nivel] || st.sc + 1) - UMBRAL[st.nivel - 1])));
      const lista = Object.keys(cnt).map((e) => CAT[e].ic + ' ' + CAT[e].n + (cnt[e] > 1 ? ' ×' + cnt[e] : '')).join(' · ') || 'Aún sin elementos';
      return '<div class="mods"><b>' + (st.cam ? '🎓 ' + NIVELES_C[st.nivel - 1] : '🌳 ' + NIVELES[st.nivel - 1]) + ' · nivel ' + st.nivel + '/5</b><div style="height:6px;background:#334;border-radius:3px;margin:4px 0"><div style="height:6px;width:' + (st.nivel >= 5 ? 100 : barra) + '%;background:#6ee08a;border-radius:3px"></div></div><small>' + st.sc.toFixed(1) + ' puntos (superficie ' + (st.ap).toFixed(1) + ', elementos ' + st.pts.toFixed(1) + ', variedad ' + (st.grupos * 1.5).toFixed(1) + ', caminos ' + Math.min(8, st.len / 25).toFixed(1) + ')' + (st.sig ? ' · faltan ' + st.sig.toFixed(1) + ' para el siguiente nivel' : ' · nivel máximo') + '</small><br><small>' + lista + '</small><br><small>Servicio → Parque libre: caminos y elementos.</small></div>';
    },
  });
  /* ---------- guardado: el servicio guarda tamaño y contenido ---------- */
  S.parqueGuardar = (it) => (it.pk ? { w: +it.w.toFixed(2), d: +it.d.toFixed(2), pk: it.pk } : {});

  /* ---------- menú ---------- */
  S.menuParques = () => {
    const subs = [];
    subs.push({ icon: '🌳', nombre: 'Parque libre', items: [
      { id: 'pk_libre_c', icon: '🫧', nombre: 'Parque libre (curvo)', desc: 'Dibuja el contorno que quieras: toca puntos (toca el primero, ✓ o Enter cierra) o arrastra el dedo/ratón para trazarlo a mano alzada. Los bordes salen redondeados. Costo ' + PCOSTO + ' Ⓥ por m².', tool: { k: 'parque', m: 'libre', curvo: true } },
      { id: 'pk_libre_e', icon: '🔷', nombre: 'Parque libre (esquinas)', desc: 'Contorno de forma libre con esquinas rectas: toca punto por punto (cierra en el primero, ✓ o Enter) o arrastra a mano alzada.', tool: { k: 'parque', m: 'libre', curvo: false } },
      { id: 'pk_area', icon: '🟩', nombre: 'Parque rectangular', desc: 'Dos clics marcan un lado y un tercero el fondo (cualquier ángulo, ' + MIN + '–' + MAX + ' m). Costo ' + PCOSTO + ' Ⓥ por m². Luego traza caminos y coloca elementos: suben el nivel del parque.', tool: { k: 'parque', m: 'area' } },
      { id: 'pk_quitar', icon: '🧹', nombre: 'Quitar elemento', desc: 'Clic en un elemento o camino de un parque lo quita (devuelve el 50 %). Para demoler todo el parque usa Demoler.', tool: { k: 'parque', m: 'quitar' } }] });
    subs.push({ icon: '🛤️', nombre: 'Caminos de parque', items: Object.keys(CAMINOS).map((k) => ({ id: 'pk_cam_' + k, icon: CAMINOS[k].ic, nombre: CAMINOS[k].n, desc: CAMINOS[k].d + ' ' + CAMINOS[k].c + ' Ⓥ por metro. Clic para cada punto; doble clic o Enter termina. Pueden llegar al borde para dejar una entrada.', tool: { k: 'parque', m: 'camino', mat: k } })) });
    for (const g of Object.keys(GRUPOS)) subs.push({ icon: GRUPOS[g][0], nombre: GRUPOS[g][1], items: IDS.filter((e) => CAT[e].g === g).map((e) => ({ id: 'pk_' + e, icon: CAT[e].ic, nombre: CAT[e].n, desc: CAT[e].desc + ' ' + V3.fmtMoney(CAT[e].costo) + ' · +' + CAT[e].pts + ' puntos · R gira. Debe ir dentro de un parque.', tool: { k: 'parque', m: 'elem', e } })) });
    return subs;
  };
  S.PARQUE = { CAT, CAMINOS, NIVELES, NIVELES_C, medir, MIN, add };

  /* R gira el elemento; Enter termina el camino; Retroceso quita el último punto */
  addEventListener('keydown', (e) => {
    const tg = e.target; if (tg && (tg.tagName === 'INPUT' || tg.tagName === 'TEXTAREA' || tg.tagName === 'SELECT' || tg.isContentEditable)) return;
    const j = window.vallesol; if (!j || !j.tool || j.tool.k !== 'parque' || !j.servicios || e.ctrlKey || e.metaKey) return; const sv = j.servicios, k = e.key.toLowerCase();
    if (k === 'r' && j.tool.m === 'elem') { sv._pkRot = ((sv._pkRot || 0) + (e.shiftKey ? -1 : 1) * Math.PI / 4); sv.parqueFantasma(j.hoverPt); }
    else if (k === 'enter' && (sv._pkPath || sv._pkL)) sv.parqueFin();
    else if (k === 'backspace' && (sv._pkPath || sv._pkA || sv._pkL)) { e.preventDefault(); sv.parqueAtras(); }
  });
})();
