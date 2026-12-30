/* Vallesol v3 — cuadras llenas: casas en hilera (pared con pared, 5-6 m de frente) y edificios de manzana (ocupan la cuadra entera con patio, parqueo o tiendas dentro). */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, U = V3.EdifU, B = V3.Edif.TIPOS_BAJA, col = (h) => new T.Color(h);
  const pick = (R, l) => l[(R() * l.length) | 0], dist = (a, b) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const hash = (a, b) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const PUERTAS = [V3.PAL.c_6b2a22, V3.PAL.c_2f4f6b, V3.PAL.c_2f5a44, V3.PAL.c_33302c, V3.PAL.c_b8862b, V3.PAL.c_4a3a6b, V3.PAL.c_e8e2d4];
  /* material de la pared lisa que combina con cada fachada */
  const LISA = { ladrillo: V3.PAL.c_ab7460, taller: V3.PAL.c_ab7460, piedra: V3.PAL.c_d8d1c0, estuco: V3.PAL.c_e8dfcb, madera: V3.PAL.c_eeeae0, arco: V3.PAL.c_ece3cf, panel: V3.PAL.c_eceae5, concreto: V3.PAL.c_aaa8a2, entramado: V3.PAL.c_f1e8d4, celosia: V3.PAL.c_efe6d2, deco: V3.PAL.c_efe6d2, cinta: V3.PAL.c_f0ede6, bruto: V3.PAL.c_b9b4a9, vidrio: V3.PAL.c_7e9bab, metal: V3.PAL.c_9099a1 };
  const pared = V3.pared = (fac, tint) => col(LISA[fac] || V3.PAL.c_e8dfcb).multiply(tint).multiplyScalar(0.94);

  /* ---------- casas en hilera ---------- */
  B.hilera = function (E, lote, R) {
    let f = U.frameOf(lote); const y0 = E.y0, W = f.u1 - f.u0, D = f.v1; if (W < 5 || D < 13) return null;
    const MV = U.MV(), key = V3.estiloKey, bh = hash(lote.bloque | 0, 77), rl = V3.rng(((lote.bloque | 0) * 7919 + 13) | 0), socio = lote.estilo | 0;
    const md = V3.medDe(lote), vr = Math.max(f.v0, 0), vs = vr + (md ? Math.max(1.2, md[1]) : (lote.dens === 1 ? 3.2 : 1.7) + (bh < 0.35 ? 1.6 : 0)), vd = md && md[5] ? Math.min(md[4] + (md[5] - md[4]) * bh, D - vs - 3) : Math.min(12.5, Math.max(8, D * 0.42), D - vs - 3); /* medidas reales del barrio, iguales en toda la cuadra */ if (vd < 6.5) return null;
    /* franja útil: donde el fondo y el frente de las casas caben a la vez */
    const cabe = (u) => [vs + 0.2, vs + vd - 0.2].every((v) => { const p = f.P(u, v); return V3.insidePoly(lote.poly, p[0], p[1]); });
    /* las medianeras siguen los linderos: en un lote sesgado o en cuña las casas se inclinan con él, así la hilera queda cerrada y nadie sale de su lote */
    const corte = (v) => { let u0 = 1e9, u1 = -1e9; const P = lote.poly.map((q) => { const x = q[0] - f.m[0], z = q[1] - f.m[1]; return [x * f.t[0] + z * f.t[1], x * f.n[0] + z * f.n[1]]; }); P.forEach((p, i) => { const q = P[(i + 1) % P.length]; if ((p[1] - v) * (q[1] - v) > 0 || Math.abs(p[1] - q[1]) < 1e-6) return; const u = p[0] + (q[0] - p[0]) * (v - p[1]) / (q[1] - p[1]); u0 = Math.min(u0, u); u1 = Math.max(u1, u); }); return [u0 + 0.03, u1 - 0.03]; };
    const c0 = corte(vs + 0.05), c1 = corte(vs + vd - 0.05), a = c0[0], b = c0[1], ancho = b - a; if (!(ancho >= 4.4) || !(c1[1] - c1[0] >= ancho * 0.6) || Math.max(Math.abs(c1[0] - a), Math.abs(c1[1] - b)) > vd * 1.1) return null;
    { const g = f, P = (u, v) => { const k = (v - vs) / vd, A = a + (c1[0] - a) * k, B = b + (c1[1] - b) * k; return g.P(A + (u - a) / ancho * (B - A), v); }; f = { ...g, P, rect: (p, q, r, s) => [P(p, r), P(q, r), P(q, s), P(p, s)] }; }
    const n = Math.max(1, Math.round(ancho / (md && md[3] ? (md[2] + md[3]) / 2 : 5.3 + bh * 0.8))), uw = ancho / n; for (let i = 0; i <= n; i++) if (!cabe(Math.min(b - 0.02, Math.max(a + 0.02, a + i * uw)))) return null; /* lote quebrado: lo resuelve el edificio entre medianeras */
    /* la cuadra manda en el carácter; cada casa, en su color */
    const muros = MV && MV.fac ? MV.fac.map((k) => k === 'taller' ? 'ladrillo' : k).filter((k) => !['vidrio', 'cinta', 'bruto', 'concreto', 'metal'].includes(k)) : key === 'norte' || key === 'europa' ? ['ladrillo', 'ladrillo', 'ladrillo', 'estuco'] : ['estuco', 'estuco', 'ladrillo'];
    const F0 = muros.length ? muros[(rl() * muros.length) | 0] : 'ladrillo', planoOb = MV && MV.plano, remate = planoOb ? 'plano' : rl() < 0.55 ? 'cornisa' : 'dosaguas', porches = rl() < 0.42 && remate !== 'plano', base = lote.dens === 1 ? 2 : rl() < 0.6 ? 3 : 2, claro = V3.tint('piedra', 0.14);
    if (lote.dens === 2 && vs - vr > 0.8) E.flat(f.rect(a, b, vr + 0.02, vs), y0 + 0.06, V3.tint('acera', -0.04));
    const PINT = F0 === 'ladrillo' ? [V3.PAL.c_ffffff, V3.PAL.c_e6d6cc, V3.PAL.c_d2bfb2, V3.PAL.c_c4a696, V3.PAL.c_f6ebe0, V3.PAL.c_b39a8c, V3.PAL.c_e0c4a8] : V3.PINTURAS[F0] || V3.PINTURAS.estuco, mb = E.mb('plain'); let huella = 0, hmax = 0, pt = 0;
    const alt = []; for (let i = 0; i < n; i++) alt.push(U.PK(base + (R() < 0.2 ? 1 : 0) - (base > 2 && R() < 0.2 ? 1 : 0)));
    for (let i = 0; i < n; i++) {
      const u0 = a + i * uw, u1 = u0 + uw, r = f.rect(u0, u1, vs, vs + vd), pisos = alt[i], fh = 3.05, zoc = 0.55, h = zoc + pisos * fh, y1 = y0 + h, raro = R() < 0.14;
      const fac = raro && F0 === 'ladrillo' ? 'estuco' : F0, tint = E.grade(col(pick(R, raro && F0 === 'ladrillo' ? V3.PINTURAS.estuco : PINT))), liso = pared(fac, tint), techo = col(pick(R, V3.TEJAS)), uc = (u0 + u1) / 2, izq = i % 2 ? 1 : -1;
      E.base(r, y0); E.plainWalls(r, y0, y0 + zoc, V3.tint('concreto', 0.02)); 
      const m1 = E.mb(fac); { const p = r[0], q = r[1], s = r[2], t = r[3], cara = (c, d) => m1.quad([c[0], y0 + zoc, c[1]], [d[0], y0 + zoc, d[1]], [d[0], y1, d[1]], [c[0], y1, c[1]], tint, 0.5, pisos / 4), gira = U.flip(r); if (gira) { cara(q, p); cara(t, s); } else { cara(p, q); cara(s, t); } }
      /* medianeras: solo la parte que se ve */
      const lado = (k, vec) => { if (vec == null || vec < pisos || remate === 'dosaguas') E.facade(r, y0 + zoc + (vec ? Math.min(vec, pisos) * fh - 0.1 : 0), y1 + (remate === 'dosaguas' ? 0 : 0.7), V3.medianera(fac), liso, fh, (e) => e === k); }; lado(1, i < n - 1 ? alt[i + 1] : null); lado(3, i ? alt[i - 1] : null);
      /* cornisa con ménsulas / tejado con buhardilla */
      const caja = (ua, ub, va, vb, ya, yb, c) => E.box(f.rect(ua, ub, va, vb), ya, yb, c);
      let enAz = false; if (remate === 'dosaguas') {
        const rise = vd * 0.3; enAz = E.gable(f.rect(u0, u1, vs - 0.35, vs + vd + 0.35), y1, rise, techo, liso) === 0.7; /* en el Caribe muchas llevan losa plana: sin buhardilla */
        if (R() < 0.6 && !enAz) { const w = Math.min(1.05, uw * 0.2), va = vs + 0.9, vb = vs + vd * 0.42, q = f.rect(uc - w, uc + w, va, vb), yb = y1 + 0.5, yt = y1 + rise * 0.72 + 0.35; E.plainWalls(q, yb - 0.3, yt, V3.tint('piedra', 0.1)); E.gable([q[1], q[2], q[3], q[0]], yt, 0.75, techo, V3.tint('piedra', 0.1)); const g = f.rect(uc - w * 0.62, uc + w * 0.62, va - 0.05, va); E.plainWalls(g, yb + 0.25, yt - 0.12, col(V3.PAL.c_51697a), (e) => e === 0); }
      } else {
        E.flat(r, y1 + 0.05, E.techoC); const c = remate === 'plano' ? (R() < 0.6 ? claro : liso.clone().multiplyScalar(0.72)) : R() < 0.5 ? claro : col(pick(R, [V3.PAL.c_3d4a44, V3.PAL.c_5a3a30, V3.PAL.c_3a4552, V3.PAL.c_e8e2d4]));
        caja(u0, u1, vs - (remate === 'plano' ? 0.12 : 0.42), vs + 0.15, y1 - (remate === 'plano' ? 0.1 : 0.35), y1 + 0.72, c); if (remate !== 'plano') for (let k = 0; k < 4; k++) { const u = u0 + uw * (k + 0.5) / 4; caja(u - 0.1, u + 0.1, vs - 0.34, vs, y1 - 0.8, y1 - 0.35, c); }
        if (R() < 0.5) { const p = f.P(uc + (R() - 0.5) * uw * 0.4, vs + vd * (0.4 + R() * 0.3)); E.box([[p[0] - 0.6, p[1] - 0.5], [p[0] + 0.6, p[1] - 0.5], [p[0] + 0.6, p[1] + 0.5], [p[0] - 0.6, p[1] + 0.5]], y1, y1 + 0.75, V3.col('metal')); }
      }
      if (remate !== 'plano') { const cu = izq < 0 ? u0 + 0.45 : u1 - 0.45; caja(cu - 0.32, cu + 0.32, vs + vd * 0.42, vs + vd * 0.42 + 0.9, y1, y1 + (remate === 'dosaguas' && !enAz ? vd * 0.3 + 0.9 : 1.7), pared('ladrillo', col(V3.PAL.c_e0c0b0))); }
      /* puerta en alto con escalinata; porche corrido en algunas cuadras */
      const ud = uc + izq * uw * 0.25, d0 = (ud - u0) / uw, dc = col(pick(R, PUERTAS)); E.door(r, 0, d0, { w: 1.0, h: 2.3, y: y0 + zoc, col: dc, step: false, frame: claro }); if (E.info.puertas) pt++;
      const ps = porches ? Math.min(2.1, vs - vr - 0.3) : 0;
      if (ps > 1.1) { caja(u0 + 0.12, u1 - 0.12, vs - ps, vs, y0, y0 + zoc, V3.tint('concreto', 0.05)); caja(u0, u1, vs - ps - 0.15, vs, y0 + zoc + 2.75, y0 + zoc + 2.95, techo); for (const u of [u0 + 0.25, u1 - 0.25]) caja(u - 0.09, u + 0.09, vs - ps, vs - ps + 0.18, y0 + zoc, y0 + zoc + 2.75, claro); }
      { const vq = vs - ps, bq = f.rect(ud + 0.85, ud + 1.3, Math.max(vr, vq - 0.95), Math.max(vr, vq - 0.5)); if (ud + 1.3 < u1 - 0.1 && R() < 0.5 && U.inside(lote.poly, bq)) E.box(bq, y0, y0 + 1.0, col(pick(R, [V3.PAL.c_2f5f8a, V3.PAL.c_3f7a5c, V3.PAL.c_3a3a3a]))); } /* cubo de basura junto a la escalinata */
      const v1 = vs - ps; caja(ud - 0.62, ud + 0.62, v1 - 0.55, v1, y0, y0 + zoc - 0.06, V3.tint('concreto', 0.12)); caja(ud - 0.62, ud + 0.62, Math.max(vr, v1 - 0.95), v1 - 0.55, y0, y0 + zoc * 0.5, V3.tint('concreto', 0.08));
      if (pisos >= 2 && F0 !== 'estuco' && R() < 0.3 && ps < 1.1) { /* mirador */ const um = uc - izq * uw * 0.2, w = uw * 0.21; caja(um - w, um + w, vs - 0.75, vs, y0, y0 + zoc + fh * Math.min(pisos, 2) + 0.15, remate === 'plano' ? liso : claro); for (let k = 0; k < Math.min(pisos, 2); k++) { const g = f.rect(um - w * 0.8, um + w * 0.8, vs - 0.8, vs - 0.75); E.plainWalls(g, y0 + zoc + k * fh + 0.8, y0 + zoc + k * fh + 2.4, col(V3.PAL.c_5b7486), (e) => e === 0); } }
      huella += uw * vd; hmax = Math.max(hmax, h);
      /* atrás: cuerpo angosto, patio cercado y cochera o plaza junto al callejón */
      const vb = vs + vd, fondo = D - vb, ea = izq < 0 ? u0 + 0.05 : uc, eb = izq < 0 ? uc : u1 - 0.05, el = Math.min(4.6, fondo * 0.36); let vp = vb;
      if (el > 2.4) { const q = f.rect(ea, eb, vb, vb + el); if (U.inside(lote.poly, f.rect(ea + 0.2, eb - 0.2, vb, vb + el - 0.2))) { const he = zoc + fh * Math.max(1, pisos - 1); E.plainWalls(q, y0, y0 + he, liso); E.flat(q, y0 + he, E.techoC); E.base(q, y0); const g = f.rect(ea + 0.6, eb - 0.6, vb + el, vb + el + 0.05); for (let k = 0; k < Math.max(1, pisos - 1); k++) E.plainWalls(g, y0 + zoc + k * fh + 0.9, y0 + zoc + k * fh + 2.2, col(V3.PAL.c_51697a), (e) => e === 2); huella += (eb - ea) * el; vp = vb + el; } }
      if (fondo > 9) {
        const vc = D - 5.6, g = f.rect(uc - 1.6, uc + 1.6, vc, D - 0.3); 
        if (U.inside(lote.poly, g) && U.PARQ() !== 1) { if (R() < 0.45 && socio !== 1) { E.box(g, y0, y0 + 2.5, liso.clone().multiplyScalar(0.96)); E.flat(f.rect(uc - 1.75, uc + 1.75, vc - 0.15, D - 0.2), y0 + 2.6, E.techoC); } else { E.flat(g, y0 + 0.07, V3.tint('concreto', -0.06)); if (R() < 0.7) { const p = f.P(uc, vc + 2.6); U.coche(E, p[0], p[1], f.t[0], f.t[1], f.n[0], f.n[1], 0); } } }
        const p1 = f.P(u1, vb + 0.4), p2 = f.P(u1, D - 0.4); if (i < n - 1 || hash(lote.semilla, 3) < 0.5) { const c = V3.tint('tierra', hash(lote.bloque, 9) < 0.5 ? 0.25 : -0.05); if (V3.insidePoly(lote.poly, ...f.P(u1 - 0.1, D - 0.6)) && V3.insidePoly(lote.poly, ...f.P(u1 - 0.1, vb + 0.4))) mb.quad([p1[0], y0, p1[1]], [p2[0], y0, p2[1]], [p2[0], y0 + 1.5, p2[1]], [p1[0], y0 + 1.5, p1[1]], c, 1, 1); }
        if (R() < 0.3) { const p = f.P(uc - izq * uw * 0.22, Math.min(vp + 2.6, vc - 1.2)); if (V3.insidePoly(lote.poly, p[0], p[1])) E.tree(p[0], p[1], 0.5 + R() * 0.2); }
      }
    }
    if (!E.info.puertas) return null; E.info.h = hmax; E.info.tipo = 'hilera'; E.info.casas = n;
    return { huella, pisos: Math.round(alt.reduce((s, v) => s + v, 0) / n) };
  };
  V3.TIPO_NOMBRE.supertorre = 'Supertorre'; V3.TIPO_NOMBRE.hilera = 'Casas en hilera'; V3.TIPO_NOMBRE.manzana = 'Edificio de manzana';

  /* ¿este lote será de casas en hilera? Forzado por el tipo de zona del jugador o por el carácter del barrio (depende solo de la posición: al cargar sale igual) */
  const PROB = { norte: [0.3, 0.62], europa: [0.3, 0.45], mediterraneo: [0.2, 0.3], caribe: [0.08, 0.15] };
  V3.esHilera = function (lote) {
    if (lote.zona !== 1 || lote.dens > 2 || lote.esq || lote.esquina || lote.manzanaCompleta) return false; const sc = ((lote.reg | 0) >> 10) & 3; if (sc === 1) return true; if (sc) return false;
    const fl = V3.persDe(lote); if (fl && (fl.t || fl.f || fl.nh)) return false;
    if ((lote.reg & 3) >= 2 || lote.frente > 45) return false; const p = (PROB[V3.estiloKey] || PROB.norte)[lote.dens - 1];
    return hash(Math.floor(lote.cx / 170) + (V3.semillaReg | 0), Math.floor(lote.cz / 170) * 31 + lote.dens) < p;
  };

  /* ---------- edificio entre medianeras: cierra la cuadra ---------- */
  /* en densidad media y alta el edificio llega a la acera y toca a los vecinos. Solo se planta suelto si el jugador pidió retiro, huella menor o un lote muy verde */
  V3.cierraCuadra = (lote) => { if (lote.zona === 3 || lote.dens < 2 || lote.esq || lote.manzanaCompleta || lote.forma || !lote.daCalle || U.VERDE() === 3) return false; const q = V3.persDe(lote); return !(q && q.suelto); };
  B.muro = function (E, lote, R, o) {
    const f = U.frameOf(lote), com = lote.zona === 2, alta = lote.dens === 3, W = f.u1 - f.u0, D = f.v1 - f.v0; if (W < 5 || D < 9) return null;
    let P = U.despunta(limpio(lote.poly, 0.25)); const n0 = lote.nM, sg = U.flip(P) ? 1 : -1; if (P.length < 3) return null;
    const fuera = (a, b) => { const L = dist(a, b) || 1; return [(b[1] - a[1]) / L * sg, -(b[0] - a[0]) / L * sg]; }, mira = (a, b) => { const v = fuera(a, b); return v[0] * n0[0] + v[1] * n0[1]; }; /* -1 = hacia la calle principal, 1 = hacia el fondo */
    const cal = P.map((a, i) => lote.daCalle(a, P[(i + 1) % P.length]) || mira(a, P[(i + 1) % P.length]) < -0.8), esquina = P.some((a, i) => cal[i] && mira(a, P[(i + 1) % P.length]) > -0.6);
    /* fondo del cuerpo: la esquina se construye entera; entre vecinos queda patio detrás */
    const prof = alta && !(V3.medDe(lote) && D > 24) ? D - 3 : U.mide(lote, 4, com ? 19 + o.hb * 5 : 14.5 + o.hb * 2.5); if (!esquina && D - prof > 5.5 || alta && !esquina || esquina && D > 48) { const c = f.P(0, f.v0 + (esquina ? 32 : prof)), /* una esquina muy honda tampoco se llena entera */ q = U.recorte(P, [-n0[0], -n0[1]], -(c[0] * n0[0] + c[1] * n0[1])); if (q) P = limpio(q, 0.05); }
    /* cadena de lados a la calle, seguida, empezando por la principal */
    const m = P.length, C = P.map((a, i) => { const b = P[(i + 1) % m]; return lote.daCalle(a, b) || mira(a, b) < -0.8; }); let i0 = -1, bl = 0; for (let i = 0; i < m; i++) { const l = dist(P[i], P[(i + 1) % m]); if (C[i] && mira(P[i], P[(i + 1) % m]) < -0.7 && l > bl) { bl = l; i0 = i; } } if (i0 < 0) return null;
    let a = i0, b = i0; while (b - a < m - 2 && C[(((a - 1) % m) + m) % m]) a--; while (b - a < m - 2 && C[(((b + 1) % m) + m) % m]) b++;
    const V = []; for (let i = 0; i < m; i++) V.push(P[(((a + i) % m) + m) % m]); const nf = b - a + 2, poly = U.inset(V, 0.12) || V, z = R() < 0.5;
    const pie = { poly, nf, ciega: (i) => { const q = mira(poly[i], poly[(i + 1) % m]); return q < 0.7; } }, sub = { ...lote, poly, polyLote: lote.poly, fuera: (p, q) => { const v = fuera(p, q), l = dist(p, q) || 1; return { dx: (q[0] - p[0]) / l, dz: (q[1] - p[1]) / l, nx: v[0], nz: v[1], l }; } };
    const pinta = (k) => col(pick(R, V3.PINTURAS[k] || [V3.PAL.c_ffffff])), bajo = com ? { facBase: 'vidrio', tintBase: col(V3.PAL.vidrioAzul), gh: 4.6, fh: 3.6 } : { gh: 4, fh: 3.2 }, MV = U.MV();
    if (!alta) { const fk = com ? pick(R, U.FL(['piedra', 'ladrillo', 'estuco', 'concreto', 'ladrillo'])) : o.palR, bajas = o.sc === 1 || V3.esHilera({ ...lote, esquina: false, esq: false }); E.info.tipo = 'muro'; return U.perimetral(E, sub, R, { fac: fk, tint: pinta(fk), prof, pisos: bajas ? 3 : (com ? 4 : 4) + Math.floor(o.hb * 3) + (R() < 0.25 ? 1 : 0) + (com && z ? 1 : 0) + (esquina && R() < 0.5 ? 1 : 0), ...bajo, pie }); }
    /* densidad alta: basamento que llena el frente y, encima, la torre retirada de la acera */
    const cabeT = W >= 17 && D >= 19 && lote.area >= 380, fp = com ? pick(R, U.FL(['piedra', 'piedra', 'concreto', 'ladrillo', 'vidrio'])) : pick(R, U.FL(['ladrillo', 'piedra', 'estuco', 'ladrillo'])), bm = { fac: fp, tint: pinta(fp), prof, ...bajo, pie };
    if (!cabeT || R() < 0.12 || (V3.estiloKey === 'caribe' || V3.estiloKey === 'europa') && !com && !(MV && MV.alta)) { E.info.tipo = 'muro'; return U.perimetral(E, sub, R, { ...bm, pisos: (com ? 9 : 8) + Math.floor(o.hb * 4) + Math.floor(R() * 4) }); }
    const np = 3 + Math.floor(o.hb * 3) + (R() < 0.3 ? 1 : 0), rp = U.perimetral(E, sub, R, { ...bm, pisos: np, podio: true }), yP = E.info.h, y0 = E.y0, top = U.inset(poly, 1.3), pk = E.info.parking;
    if (top) {
      const fk = com ? pick(R, U.FL(['vidrio', 'vidrio', 'vidrio', 'piedra', 'metal'])) : pick(R, U.FL([V3.ESTILO.torre, V3.ESTILO.torre, 'estuco', 'concreto', 'piedra'])), oo = { fac: fk, tint: pinta(fk), pisos: com ? 13 + Math.floor(R() * 21) : Math.round((9 + Math.floor(R() * 12)) * V3.ESTILO.pisosK), fh: com ? 3.7 : 3.1, ancho: 30 }, lt = { ...sub, poly: top, area: Math.abs(V3.polyArea(top)) };
      E.alzado = true; E.y0 = y0 + yP; let rt = null; const PL = U.limites(np); try { rt = U.altaVariada(E, lt, R, oo, MV && MV.altas || (com ? U.ORDEN_COM : U.ORDEN_RES).filter((q) => q[0] !== 'ushape' && q[0] !== 'trebol'), () => { const w = Math.min(W * 0.72, 26), d = Math.min(D * 0.66, 24), v = f.v0 + prof / 2 + 0.6, u = (f.u0 + f.u1) / 2, r = [1, 0.88, 0.76, 0.64].map((k) => f.rect(u - w * k / 2, u + w * k / 2, v - d * k / 2, v + d * k / 2)).find((r) => U.inside(top, r)); if (!r) return null; const h = U.PK(oo.pisos) * oo.fh, h1 = h * (0.62 + R() * 0.2), r2 = U.inset(r, 1.8) || r; E.block(r, E.y0, E.y0 + h1, { fac: fk, tint: oo.tint, floorH: oo.fh, azotea: false }); E.block(r2, E.y0 + h1, E.y0 + h, { fac: fk, tint: oo.tint, floorH: oo.fh }); E.info.h = h; return { huella: w * d * 0.8, pisos: U.PK(oo.pisos) }; }); } finally { E.alzado = false; E.y0 = y0; U.limites(PL); }
      E.info.parking = pk; if (rt) { E.info.h += yP; const A = rp.huella * rp.pisos + rt.huella * rt.pisos; E.info.tipo = E.info.tipo || 'muro'; return { huella: rp.huella, pisos: Math.round(A / rp.huella * 10) / 10 }; } E.info.h = yP; E.azotea(poly, y0 + yP, { parapeto: false });
    }
    E.info.tipo = 'muro'; return rp;
  };
  V3.TIPO_NOMBRE.muro = 'Edificio entre medianeras';

  /* ---------- edificio de manzana ---------- */
  /* contorno con pocas aristas: funde las casi rectas y las muy cortas */
  function limpio(poly, tol) {
    let P = poly.slice(); for (let it = 0; it < 60 && P.length > 4; it++) { let bi = -1, bd = tol; for (let i = 0; i < P.length; i++) { const a = P[(i + P.length - 1) % P.length], q = P[i], b = P[(i + 1) % P.length], L = dist(a, b) || 1, d = Math.abs((b[0] - a[0]) * (a[1] - q[1]) - (a[0] - q[0]) * (b[1] - a[1])) / L; if (d < bd) { bd = d; bi = i; } } if (bi < 0) break; P.splice(bi, 1); }
    return P;
  }
  V3.esManzana = (lote) => { { const q = V3.persDe(lote); if (q && (q.suelto || q.r && !lote.manzanaCompleta)) return false; } /* barrio de edificios sueltos, o lote con medidas propias */ if (lote.dens < 2 || lote.zona === 3 || lote.area < 1500 || (((lote.reg | 0) >> 10) & 3) === 1) return false; const f = U.frameOf(lote); return Math.min(f.u1 - f.u0, f.v1 - (lote.manzanaCompleta ? f.v0 : Math.max(0, f.v0))) >= (lote.manzanaCompleta ? 32 : 36); };
  /* ¿conviene un solo edificio en esta manzana? No si es barrio de casas en hilera ni si es tan angosta que no cabe patio o basamento */
  V3.anilloSirve = (lote) => { const qp = V3.persDe(lote); if (qp && qp.suelto) return false; if (lote.area < 1500 || lote.area > 14000) return false; if (lote.zona === 3) return lote.area > 2200 && lote.area < 5500; if (V3.esHilera({ ...lote, manzanaCompleta: false, frente: 20 })) return false; return Math.min(lote.frente, lote.fondoB) >= (lote.zona === 1 ? 46 : 32); };
  B.manzana = function (E, lote, R) {
    const y0 = E.y0, com = lote.zona === 2, alta = lote.dens === 3, P0 = U.inset(limpio(lote.poly, 1.3), 0.7); if (!P0) return null;
    const prof = alta ? 17 : 14 + R() * 2, MV = U.MV(), lista = MV && MV.fac ? MV.fac : com ? ['ladrillo', 'piedra', 'concreto', 'vidrio', 'ladrillo'] : ['ladrillo', 'ladrillo', 'estuco', 'piedra'], acc = V3.tint('piedra', 0.12);
    /* cada arista larga se parte en cuerpos de ~20-26 m: la cuadra se lee como varios edificios seguidos */
    const V = [], calle = []; for (let i = 0; i < P0.length; i++) { const a = P0[i], b = P0[(i + 1) % P0.length], L = dist(a, b), k = Math.max(1, Math.round(L / 24)); for (let q = 0; q < k; q++) { V.push([a[0] + (b[0] - a[0]) * q / k, a[1] + (b[1] - a[1]) * q / k]); calle.push(lote.manzanaCompleta || (lote.calleLados ? lote.calleLados(a, b) : i === 0)); } }
    let I = U.inset(P0, prof) || null; if (!I && !com && !alta) return null; if (I && Math.abs(V3.polyArea(I)) < 160) I = null;
    /* patio con los mismos cortes que el contorno */
    let N = null; if (I) { N = []; for (let i = 0; i < P0.length; i++) { const a = I[i], b = I[(i + 1) % P0.length], L = dist(P0[i], P0[(i + 1) % P0.length]), k = Math.max(1, Math.round(L / 24)); for (let q = 0; q < k; q++) N.push([a[0] + (b[0] - a[0]) * q / k, a[1] + (b[1] - a[1]) * q / k]); } }
    const n = V.length, fh = com ? 3.6 : 3.15, gh = com ? 4.8 : 4.2, hb = hash(lote.bloque | 0, 5), alto = alta && U.limites(0)[0] > 12 /* lote de torre: los pisos mínimos los cumple la torre, no la manzana entera */, nP = Math.max(2, (alto ? Math.round : U.PK)(com ? (alta ? 5 : 3 + ((hb * 4) | 0)) : alta ? 7 + ((hb * 4) | 0) : 4 + ((hb * 2.4) | 0))), usoPatio = com ? (alta || hash(lote.semilla, 4) < 0.5 ? 'cubierto' : 'parqueo') : 'jardin';
    if (usoPatio === 'cubierto' || !N) N = null;
    const fl = U.flip(V), mb = E.mb('plain'), cuerpos = []; let grupo = 0, F, tint, dP = 0, ant = null;
    for (let i = 0; i < n; i++) { if (!i || R() < 0.72) { F = lista[(R() * lista.length) | 0]; tint = E.grade(col(pick(R, V3.PINTURAS[F] || [V3.PAL.c_ffffff]))); dP = N ? (R() < 0.3 ? 1 : 0) - (nP > 3 && R() < 0.2 ? 1 : 0) : 0; grupo++; } cuerpos.push({ F, tint, h: y0 + gh + (nP - 1 + dP) * fh, k: grupo }); }
    const cara = (a, b, ya, yb, F2, t2, fhh) => { if (dist(a, b) < 0.4) return; const L = dist(a, b), by = Math.max(1, Math.round(L / 3.2)), m = E.mb(F2), A = fl ? b : a, C = fl ? a : b; m.quad([A[0], ya, A[1]], [C[0], ya, C[1]], [C[0], yb, C[1]], [A[0], yb, A[1]], t2, by / 4, Math.max(1, Math.round((yb - ya) / fhh)) / 4); return { a: A, b: C, len: L, bays: by }; };
    const liso = (a, b, ya, yb, c) => { const A = fl ? b : a, C = fl ? a : b; mb.quad([A[0], ya, A[1]], [C[0], ya, C[1]], [C[0], yb, C[1]], [A[0], yb, A[1]], c, 1, 1); };
    const fuera = (a, b) => { const L = dist(a, b) || 1, s = fl ? -1 : 1; return [-(b[1] - a[1]) / L * s, (b[0] - a[0]) / L * s]; };
    E.base(V, y0); let techoAnt = null;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, a = V[i], b = V[j], c = cuerpos[i], prev = cuerpos[(i + n - 1) % n], sig = cuerpos[j], nx = fuera(a, b), Fb = com ? V3.medianera(c.F) : c.F, bajoT = com ? pared(c.F, c.tint).multiplyScalar(0.86) : c.tint;
      cara(a, b, y0, y0 + gh, calle[i] && com ? Fb : c.F, calle[i] && com ? bajoT : c.tint, gh); const e = cara(a, b, y0 + gh, c.h, c.F, c.tint, fh); if (e && calle[i]) E.rel.push({ ...e, y0: y0 + gh, y1: c.h, fac: c.F, tint: c.tint, floorH: fh, n: 4, calle: true });
      /* pretil, imposta sobre la planta baja y escalones entre cuerpos de distinta altura */
      liso(a, b, c.h, c.h + 0.95, c.F === 'vidrio' ? V3.tint('concreto', 0.15) : pared(c.F, c.tint)); { const o = 0.28, a1 = [a[0] + nx[0] * o, a[1] + nx[1] * o], b1 = [b[0] + nx[0] * o, b[1] + nx[1] * o]; for (const y of [y0 + gh - 0.18]) { liso(a1, b1, y, y + 0.36, acc); E.flat([a, b, b1, a1], y + 0.36, acc); } }
      if (N) {
        const p = N[i], q = N[j]; E.flat([a, b, q, p], c.h, E.techoC); const A = fl ? p : q, C = fl ? q : p; { const L = dist(p, q); if (L > 0.4) E.mb(c.F).quad([A[0], y0, A[1]], [C[0], y0, C[1]], [C[0], c.h, C[1]], [A[0], c.h, A[1]], c.tint, Math.max(1, Math.round(L / 3.2)) / 4, Math.round((c.h - y0) / fh) / 4); }
        if (sig.h !== c.h) { const lo = Math.min(sig.h, c.h), hi = Math.max(sig.h, c.h), m = sig.h > c.h ? sig : c; mb.quad([b[0], lo, b[1]], [q[0], lo, q[1]], [q[0], hi + 0.95, q[1]], [b[0], hi + 0.95, b[1]], pared(m.F, m.tint), 1, 1); }
        const tr = [a, b, q, p], ce = [(a[0] + b[0] + p[0] + q[0]) / 4, (a[1] + b[1] + p[1] + q[1]) / 4]; for (let k = 0; k < 3; k++) { const x = ce[0] + (R() - 0.5) * 12, z = ce[1] + (R() - 0.5) * 12, s = 0.7 + R() * 0.9; if ([[s, s], [-s, s], [s, -s], [-s, -s]].every((w) => V3.insidePoly(tr, x + w[0] * 1.8, z + w[1] * 1.8))) E.box([[x - s, z - s], [x + s, z - s], [x + s, z + s], [x - s, z + s]], c.h, c.h + (R() < 0.25 ? 2.6 : 1.1), R() < 0.3 ? V3.tint('concreto', 0.05) : V3.col('metal')); }
      }
      if (calle[i]) { const L = dist(a, b), t = 0.5; if (com && L > 9) { E.door(V, i, t, { w: 2.4, h: 2.9, vidrio: true, col: col(V3.PAL.c_2b3a4a), marquesina: true, techo: V3.col('metal') }); const k = L > 16 ? 2 : 1; for (let s = 0; s < 2; s++) { const x0 = s ? t + 2.6 / L : 1.2 / L, x1 = s ? 1 - 1.2 / L : t - 2.6 / L; if (x1 - x0 > 3 / L) E.vitrina(V, i, x0, x1, { h: 2.9, toldo: col(pick(R, [V3.PAL.c_9c4238, V3.PAL.c_3d5f8a, V3.PAL.c_3f7a5c, V3.PAL.c_c08a3e, V3.PAL.c_74506c, V3.PAL.c_33383d])) }); } } else if (L > 7) E.door(V, i, t, { w: 2.0, h: 2.7, vidrio: true, col: col(V3.PAL.c_2b3a4a), marquesina: true, techo: V3.col('metal') }); }
    }
    let area = Math.abs(V3.polyArea(V)), huella = area, extra = 0, top = Math.max(...cuerpos.map((c) => c.h)) - y0;
    if (N) { const ai = Math.abs(V3.polyArea(N)); huella -= ai; const g = U.inset(limpio(N, 0.6), 0.3) || N;
      if (usoPatio === 'parqueo') { E.flat(g, y0 + 0.07, V3.col('asfalto')); const f = U.frameOf({ ...lote, poly: g }); for (let v = f.v0 + 3.4; v < f.v1 - 3; v += 8.4) for (let u = f.u0 + 2; u < f.u1 - 1.5; u += 2.7) { const p = f.P(u, v); if (![[1.2, 2.6], [-1.2, 2.6], [1.2, -2.6], [-1.2, -2.6]].every((k) => V3.insidePoly(g, ...f.P(u + k[0], v + k[1])))) continue; const q = f.rect(u - 1.4, u - 1.28, v - 2.5, v + 2.5); E.flat(q, y0 + 0.1, V3.col('lineaBlanca')); if (R() < 0.6) U.coche(E, p[0], p[1], f.t[0], f.t[1], f.n[0], f.n[1], 0); } }
      else { E.flat(g, y0 + 0.07, V3.tint('pasto', 0.02)); const f = U.frameOf({ ...lote, poly: g }), uc = (f.u0 + f.u1) / 2, vc = (f.v0 + f.v1) / 2; const cam = V3.tint('acera', 0.05); for (const q of [f.rect(f.u0, f.u1, vc - 1, vc + 1), f.rect(uc - 1, uc + 1, f.v0, f.v1)]) if (U.inside(g, q.map((p) => { const c = f.P(uc, vc); return [p[0] + (c[0] - p[0]) * 0.12, p[1] + (c[1] - p[1]) * 0.12]; }))) { const r = q.map((p) => { const c = f.P(uc, vc); return [p[0] + (c[0] - p[0]) * 0.12, p[1] + (c[1] - p[1]) * 0.12]; }); E.flat(r, y0 + 0.1, cam); } for (let k = 0; k < 9; k++) { const p = f.P(f.u0 + 2.5 + R() * (f.u1 - f.u0 - 5), f.v0 + 2.5 + R() * (f.v1 - f.v0 - 5)); if (V3.insidePoly(g, p[0], p[1])) E.tree(p[0], p[1], 0.6 + R() * 0.25); } }
    } else {
      const yT = cuerpos[0].h; E.flat(V, yT, E.techoC); E.azotea(V, yT, { parapeto: false });
      if (alta) { /* torres sobre el basamento */
        const f = U.frameOf({ ...lote, poly: V }), W = f.u1 - f.u0, D = f.v1 - f.v0, k = W > 62 ? 2 : 1; for (let q = 0; q < k; q++) { const w = Math.min(k > 1 ? W * 0.36 : W * 0.6, 34), d = Math.min(D * 0.6, 32), cu = f.u0 + W * (k > 1 ? 0.27 + q * 0.46 : 0.5), cv = (f.v0 + f.v1) / 2, FT = MV && MV.fac ? pick(R, MV.fac) : pick(R, ['vidrio', 'vidrio', 'concreto', 'piedra', 'metal']), fT = FT === 'metal' ? 'vidrio' : FT, tt = E.grade(col(pick(R, V3.PINTURAS[fT] || [V3.PAL.c_ffffff]))), np = U.PK(10 + ((R() * (com ? 18 : 10)) | 0)) - (alto ? nP : 0), r = f.rect(cu - w / 2, cu + w / 2, cv - d / 2, cv + d / 2); if (!U.inside(V, r)) continue;
          const y2 = yT + np * 0.7 * 3.7, r2 = U.inset(r, 2.6) || r, y3 = yT + np * 3.7; E.block(r, yT, y2, { fac: fT, tint: tt, floorH: 3.7, azotea: false }); E.block(r2, y2, y3, { fac: fT, tint: tt, floorH: 3.7 }); const r3 = U.inset(r2, 5); if (r3) E.box(r3, y3, y3 + 4, V3.tint('metal', -0.1)); extra += w * d * np; top = Math.max(top, y3 - y0 + 4); } }
    }
    if (!E.info.puertas) return null; const kb = calle.indexOf(true); if (U.PARQ() !== 1 && kb >= 0 && usoPatio !== 'jardin') { let m = kb, l = 0; for (let i = 0; i < n; i++) { const L = dist(V[i], V[(i + 1) % n]); if (calle[i] && L > l && i !== kb) { l = L; m = i; } } E.info.parking = 'subsuelo'; if (l > 12) E.door(V, m, 0.94, { w: 4.2, h: 2.7, garaje: true }); }
    E.info.h = top; E.info.tipo = 'manzana'; E.info.area = lote.area; const eq = nP + extra / Math.max(1, huella); return { huella, pisos: Math.round(eq * 10) / 10 };
  };
})();
