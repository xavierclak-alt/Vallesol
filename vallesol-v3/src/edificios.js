/* Vallesol v3 — edificios por código. Cada edificio se genera a partir del POLÍGONO de su parcela (manzana):
   fachada continua con esquinas redondeadas, patios interiores, torres retranqueadas, casas con jardín, naves, granjas.
   Materiales y colores salen de materiales.js. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, WHITE = new T.Color(1, 1, 1);
  const pick = (R, a) => a[Math.floor(R() * a.length) % a.length];
  /* reglas del lote (pisos / parqueo / paisajismo): se fijan al empezar a generar un edificio */
  let KP = 1, PARQ = 0, VERDE = 0, SOCIO = 0, PMIN = 0, PMAX = 0;
  /* límites de pisos del lote (0 = sin límite): se aplican a todo lo que calcula PK y al total de las torres */
  const PX = (v) => { if (PMAX) v = Math.min(v, PMAX); if (PMIN) v = Math.max(v, PMIN); return v; };
  const PK = (n) => PX(Math.max(1, Math.round(n * KP)));
  V3.REGLAS = { pisos: [['Automático', 1], ['Bajos', 0.6], ['Altos', 1.5], ['Muy altos', 2.2]], parqueo: ['Automático', 'Sin parqueo', 'En superficie', 'Subterráneo'], verde: [['Automático', 1], ['Sin árboles', 0], ['Jardín', 2], ['Muy verde', 3.5]],
    retr: [['Automático', 0], ['Pequeño (3 m)', 3], ['Medio (6 m)', 6], ['Grande (10 m)', 10]], huella: [['Automática', 1], ['Compacta (70 %)', 0.7], ['Reducida (50 %)', 0.5], ['Mínima (35 %)', 0.35]], socio: ['Automático', 'Económico', 'Estándar', 'Lujoso'], sec: ['Nada (solo su uso)', 'Residencial', 'Comercial / oficinas', 'Industrial / agrícola'], mezcla: [['25 % del área', 0.25], ['40 % del área', 0.4], ['50 % del área', 0.5], ['65 % del área', 0.65]] };
  /* tipos de zona del menú: uso principal + uso secundario (0 = ninguno) y proporción (índice de REGLAS.mezcla) */
  V3.TIPOS_ZONA = { 1: { zona: 1, sec: 0, pct: 1, n: 'Residencial' }, 2: { zona: 2, sec: 0, pct: 1, n: 'Comercial' }, 3: { zona: 3, sec: 0, pct: 1, n: 'Industrial' },
    4: { zona: 1, sec: 2, pct: 1, n: 'Casa sobre tienda' }, 5: { zona: 2, sec: 1, pct: 1, n: 'Oficina con vivienda' }, 6: { zona: 3, sec: 2, pct: 0, n: 'Fábrica con tienda' },
    7: { zona: 3, sec: 1, pct: 0, n: 'Taller con casa' }, 8: { zona: 2, sec: 3, pct: 0, n: 'Tienda con bodega' }, 9: { zona: 1, sec: 3, pct: 0, n: 'Casa con taller' }, 10: { zona: 2, sec: 0, pct: 1, n: 'Oficinas', dens: 3 }, 11: { zona: 1, sec: 1, pct: 0, n: 'Casas en hilera', dens: 2 } };
  /* valor mínimo del suelo (0-1) para construir cada nivel de zona: las zonas avanzadas exigen servicios y buen entorno, como en otro juego */
  V3.VALOR_MIN = { 1: [0, 0.15, 0.35], 2: [0, 0.2, 0.45], 3: [0, 0, 0.2] };
  const SOCIO_VAL = [0, -0.1, 0, 0.12]; V3.SOCIO_VAL = SOCIO_VAL;
  const col = (h) => new T.Color(h);

  /* un lote = una o más parcelas contiguas de la misma zona; se edifica sobre su polígono */
  /* dos parcelas seguidas se unen solo si miran a la misma calle: a la vuelta de la esquina saldría un edificio en L encima de la vía */
  V3.enLinea = (a, b) => !a.cuadra && !b.cuadra && a.nM[0] * b.nM[0] + a.nM[1] * b.nM[1] > 0.9 && Math.hypot(a.front[a.front.length - 1][0] - b.front[0][0], a.front[a.front.length - 1][1] - b.front[0][1]) < 3;
  V3.loteDe = function (ps, Mz, inst) {
    const p0 = ps[0], pL = ps[ps.length - 1];
    let front = [], dmin = 1e9, ar = 0; const seen = new Set();
    for (const p of ps) { for (const q of p.front) { const k = q[0].toFixed(1) + ',' + q[1].toFixed(1); if (!seen.has(k)) { seen.add(k); front.push(q); } } dmin = Math.min(dmin, p.d); ar += p.area; }
    const esq = ps.length === 1 && p0.esq;
    const lote = { id: p0.id, parcelas: ps, front, esq, nA: p0.nA, nB: pL.nB, tA: p0.tA, tB: pL.tB, nM: p0.nM, tM: p0.tM, d: dmin, area: ar, zona: p0.zona, dens: p0.dens, estilo: p0.estilo, reg: p0.reg | 0, bloque: p0.bloque, semilla: (p0.id * 2654435761) >>> 0, cx: p0.cx, cz: p0.cz, frente: ps.reduce((a, p) => a + p.frente, 0) };
    lote.poly = ps.length === 1 ? p0.poly : Mz.poligonoProf(front, false, p0.nA, pL.nB, p0.tA, pL.tB, p0.nM, dmin);
    /* alta densidad: el edificio necesita fondo; usa el terreno libre detrás (sin pisar otras parcelas ya construidas) */
    if (p0.dens >= 3 && !p0.relleno && !(p0.prev && p0.prev.esq) && !(pL.next && pL.next.esq) && !ps.some((p) => p.esq)) {
      const dd = Math.min(...ps.map((p) => Math.max(p.d, p.dalta || p.d)));
      if (dd > dmin + 1.5) { const poly = Mz.poligonoProf(front, false, p0.nA, pL.nB, p0.tA, pL.tB, p0.nM, dd);
        if (!(inst ? inst.parcelas : []).some((q) => q.relleno && q.estado !== 'vacio' && V3.insidePoly(poly, q.cx, q.cz))) { lote.poly = poly; lote.d = dd; lote.area = Math.abs(V3.polyArea(poly)); lote.extendido = true; } }
    }
    /* ningún vértice trasero del lote puede quedar sobre una calle: se acerca al centro hasta salir de la vía */
    const C = inst && inst.calles;
    if (C && lote.poly && lote.poly.length > 2) {
      let cx = 0, cz = 0; for (const p of lote.poly) { cx += p[0]; cz += p[1]; } cx /= lote.poly.length; cz /= lote.poly.length;
      const esFrente = (q) => front.some((f) => Math.abs(f[0] - q[0]) < 0.4 && Math.abs(f[1] - q[1]) < 0.4);
      let cambio = false;
      const poly = lote.poly.map((q) => {
        if (esFrente(q) || C.holgura(q[0], q[1]) >= 0.2) return q;
        for (let k = 1; k <= 24; k++) { const t = k * 0.5 / (Math.hypot(cx - q[0], cz - q[1]) || 1), x = q[0] + (cx - q[0]) * t, z = q[1] + (cz - q[1]) * t; if (t >= 0.95) break; if (C.holgura(x, z) >= 0.2) { cambio = true; return [x, z]; } }
        return q;
      });
      if (cambio) { lote.poly = poly; lote.area = Math.abs(V3.polyArea(poly)); }
    }
    /* las medianeras se tocan, como en una calle real; cada pocos lotes queda un callejón. Las torres sí se separan */
    /* ¿ese lado del lote da de verdad a una calle? (cerca y en su misma dirección) */
    if (C) lote.daCalle = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 2.5) return false; const c = C.cercano((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 40, V3.viaFrente); return !!c && c.borde < 6.5 && Math.abs((c.p.x - (a[0] + b[0]) / 2) * (b[0] - a[0]) + (c.p.z - (a[1] + b[1]) / 2) * (b[1] - a[1])) / l < 0.7 * (Math.hypot(c.p.x - (a[0] + b[0]) / 2, c.p.z - (a[1] + b[1]) / 2) || 1); };
    if (lote.daCalle && ps.length === 1 && !esq && lote.dens < 3) { const P = lote.poly, nM = lote.nM; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > 7 && Math.abs((b[1] - a[1]) * nM[0] - (b[0] - a[0]) * nM[1]) / l < 0.6 && lote.daCalle(a, b)) lote.esquina = true; } }
    lote.hilera = V3.esHilera(lote);
    if (lote.poly && lote.poly.length > 2 && front.length > 1 && lote.dens >= 2 && !lote.hilera && !ps.some((p) => p.esq || p.cuadra && p.zona !== 3) && (lote.zona === 3 || lote.dens === 2) && lote.frente > 14) {
      const f0 = front[0], f1 = front[front.length - 1], fl = Math.hypot(f1[0] - f0[0], f1[1] - f0[1]);
      if (fl > 10) {
        const tx = (f1[0] - f0[0]) / fl, tz = (f1[1] - f0[1]) / fl, mx = (f0[0] + f1[0]) / 2, mz = (f0[1] + f1[1]) / 2; let hw = 0;
        for (const q of lote.poly) hw = Math.max(hw, Math.abs((q[0] - mx) * tx + (q[1] - mz) * tz));
        const corte = (q) => { const h = Math.imul(Math.round(q[0]) * 73856093 ^ Math.round(q[1]) * 19349663, 1274126177); return ((h ^ (h >>> 15)) >>> 0) / 4294967296 < 0.1; }, gA = lote.zona === 3 ? 1.8 : corte(f0) ? 1.5 : 0, gB = lote.zona === 3 ? 1.8 : corte(f1) ? 1.5 : 0;
        if (gA || gB) { lote.poly = lote.poly.map((q) => { const u = (q[0] - mx) * tx + (q[1] - mz) * tz, g = u > 0 ? gB : gA; if (!g || Math.abs(u) < hw * 0.7) return q; const sg = u > 0 ? -1 : 1; return [q[0] + tx * g * sg, q[1] + tz * g * sg]; }); lote.area = Math.abs(V3.polyArea(lote.poly)); }
      }
    }
    if (C) lote.calleLados = (a, b) => { const c = C.cercano((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 40, (ch) => V3.TIPOS_VIA[ch.tipo].lotes); return !!c && c.borde < 12; };
    reglasForma(lote);
    return lote;
  };
  /* retranqueo (el edificio se retira de la calle) y huella (fondo del edificio): se aplican al polígono del lote; lote.d sigue siendo el fondo total (el parqueo trasero usa lo que sobra) */
  /* polígono del lote con el frente retirado rt metros y el fondo reducido al factor hu; null si no cabe */
  function formaPoly(lote, rt, hu) {
    const P = lote.poly; if (!P || P.length < 3 || !lote.front || lote.front.length < 2) return null;
    const n = lote.nM, f0 = lote.front[0], esF = (q) => lote.front.some((f) => Math.abs(f[0] - q[0]) < 0.4 && Math.abs(f[1] - q[1]) < 0.4), dep = (q) => (q[0] - f0[0]) * n[0] + (q[1] - f0[1]) * n[1];
    let dmax = 0; for (const q of P) if (!esF(q)) dmax = Math.max(dmax, dep(q)); if (dmax < rt + 9) return null;
    const k = Math.max(hu, (rt + 7) / dmax); if (k > 1) return null;
    const out = P.map((q) => { if (esF(q)) return [q[0] + n[0] * rt, q[1] + n[1] * rt]; const v = dep(q), d = v * k - v; return [q[0] + n[0] * d, q[1] + n[1] * d]; });
    if (V3.simplePoly && !V3.simplePoly(out)) return null; return Math.abs(V3.polyArea(out)) >= 45 ? out : null;
  }
  V3.reglasForma = reglasForma;
  function reglasForma(lote) {
    const rg = lote.reg | 0, md = V3.medDe(lote); if (md && (lote.hilera || lote.zona === 1 && lote.dens === 1)) return; /* las casas usan todo el lote y miden solas su retiro */
    const rt = md ? md[1] : V3.REGLAS.retr[(rg >> 6) & 3][1], hu = md ? 1 : V3.REGLAS.huella[(rg >> 8) & 3][1];
    if (!rt && hu >= 1) return; const out = formaPoly(lote, rt, hu); if (out) { lote.poly = out; lote.area = Math.abs(V3.polyArea(out)); lote.forma = 1; }
  }

  /* manzana completa: las parcelas del anillo cerrado de una manzana forman UN solo lote, con el contorno de la manzana como polígono */
  V3.loteBloque = function (ps) {
    const p0 = ps[0], pL = ps[ps.length - 1]; const front = [];
    for (const p of ps) for (const q of p.front) { const l = front[front.length - 1]; if (!l || Math.hypot(l[0] - q[0], l[1] - q[1]) > 0.3) front.push(q); }
    if (front.length > 2 && Math.hypot(front[0][0] - front[front.length - 1][0], front[0][1] - front[front.length - 1][1]) < 0.3) front.pop();
    const poly = (p0.mz || front).map((q) => [q[0], q[1]]), ar = Math.abs(V3.polyArea(poly));
    const lote = { id: p0.id, parcelas: ps, front, esq: false, nA: p0.nA, nB: pL.nB, tA: p0.tA, tB: pL.tB, nM: p0.nM, tM: p0.tM, d: Math.min(...ps.map((p) => p.d)), area: ar, zona: p0.zona, dens: p0.dens, estilo: p0.estilo, reg: p0.reg | 0, bloque: p0.bloque, semilla: (p0.id * 2654435761) >>> 0, cx: poly.reduce((a, q) => a + q[0], 0) / poly.length, cz: poly.reduce((a, q) => a + q[1], 0) / poly.length, frente: ps.reduce((a, p) => a + p.frente, 0), poly, manzanaCompleta: true };
    { let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (const q of poly) { const u = (q[0] - lote.cx) * lote.tM[0] + (q[1] - lote.cz) * lote.tM[1], v = (q[0] - lote.cx) * lote.nM[0] + (q[1] - lote.cz) * lote.nM[1]; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); } lote.frente = u1 - u0; lote.fondoB = v1 - v0; }
    return lote;
  };

  /* ---------- geometría base ---------- */
  /* true si el anillo hay que recorrerlo al revés para que quad() mire hacia fuera */
  /* movimiento de arquitectura del edificio que se está generando (null en servicios) */
  let MV = null, KEY = 'norte';
  const FL = (lista) => (MV && MV.fac ? MV.fac : lista);
  function flip(poly) { let a = 0; for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length]; a += p[0] * q[1] - q[0] * p[1]; } return a > 0; }
  function shrink(poly, e) { let cx = 0, cz = 0; for (const p of poly) { cx += p[0]; cz += p[1]; } cx /= poly.length; cz /= poly.length; return poly.map((p) => { const dx = p[0] - cx, dz = p[1] - cz, l = Math.hypot(dx, dz) || 1, k = Math.max(0, l - e) / l; return [cx + dx * k, cz + dz * k]; }); }
  /* retranqueo paralelo a cada arista (e>0 hacia dentro). Devuelve null si el polígono se cruza o queda demasiado chico */
  function inset(poly, e) {
    const n = poly.length, s = flip(poly) ? 1 : -1, out = [], A0 = V3.polyArea(poly); if (n < 3) return null;
    for (let i = 0; i < n; i++) {
      const p = poly[(i + n - 1) % n], q = poly[i], r = poly[(i + 1) % n], a = [q[0] - p[0], q[1] - p[1]], b = [r[0] - q[0], r[1] - q[1]], la = Math.hypot(a[0], a[1]), lb = Math.hypot(b[0], b[1]);
      if (la < 0.05 || lb < 0.05) { out.push([q[0], q[1]]); continue; }
      const na = [-a[1] / la * s, a[0] / la * s], nb = [-b[1] / lb * s, b[0] / lb * s], k = 1 + na[0] * nb[0] + na[1] * nb[1], m = Math.min(2.5, 1 / Math.max(0.05, k));
      out.push([q[0] + (na[0] + nb[0]) * m * e, q[1] + (na[1] + nb[1]) * m * e]);
    }
    if (e > 0) { const A1 = V3.polyArea(out); if (A0 * A1 <= 0 || Math.abs(A1) > Math.abs(A0) || Math.abs(A1) < 18) return null; for (let i = 0; i < n; i++) { const j = (i + 1) % n, d0 = [poly[j][0] - poly[i][0], poly[j][1] - poly[i][1]], d1 = [out[j][0] - out[i][0], out[j][1] - out[i][1]]; if (d0[0] * d1[0] + d0[1] * d1[1] < -0.01) return null; if (!V3.insidePoly(poly, out[i][0], out[i][1])) return null; } }
    return out;
  }
  /* contorno del alero: cada arista sale lo que diga d(a, b) */
  function vuelo(poly, d) {
    const n = poly.length, s = flip(poly) ? 1 : -1, L = poly.map((a, i) => { const b = poly[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, e = d(a, b); return { x: (b[0] - a[0]) / l, z: (b[1] - a[1]) / l, nx: (b[1] - a[1]) / l * s, nz: -(b[0] - a[0]) / l * s, e }; });
    return poly.map((q, i) => { const A = L[(i + n - 1) % n], B = L[i], k = A.x * B.z - A.z * B.x; if (Math.abs(k) < 0.12) { const e = Math.min(A.e, B.e); return [q[0] + B.nx * e, q[1] + B.nz * e]; }
      const p = [q[0] + A.nx * A.e, q[1] + A.nz * A.e], r = [q[0] + B.nx * B.e, q[1] + B.nz * B.e], t = ((r[0] - p[0]) * B.z - (r[1] - p[1]) * B.x) / k, x = p[0] + A.x * t, z = p[1] + A.z * t, m = Math.hypot(x - q[0], z - q[1]); return m > 1.4 ? [q[0] + (x - q[0]) * 1.4 / m, q[1] + (z - q[1]) * 1.4 / m] : [x, z]; });
  }
  /* contorno simple (sin cruces) y dentro del lote: lo que salga de una fachada quebrada o de un lote triangular no siempre lo es */
  function cabeEn(poly, lote) {
    const n = poly.length, cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); if (n < 3) return false;
    for (let i = 0; i < n; i++) for (let k = i + 2; k < n; k++) { if (!i && k === n - 1) continue; const a = poly[i], b = poly[i + 1], c = poly[k], d = poly[(k + 1) % n]; if (cr(a, b, c) * cr(a, b, d) < -1e-6 && cr(c, d, a) * cr(c, d, b) < -1e-6) return false; }
    const roce = (p) => { if (V3.insidePoly(lote, p[0], p[1])) return true; for (let i = 0; i < lote.length; i++) { const a = lote[i], b = lote[(i + 1) % lote.length], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t) < 0.6) return true; } return false; };
    for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; for (const t of [0, 0.25, 0.5, 0.75]) if (!roce([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t])) return false; }
    return true;
  }
  /* fondo db de la fachada, siempre dentro del lote: si la figura paralela a la calle se cruza o se sale, se corta el propio lote. nf = vértices del frente, que van primero */
  /* puntas muy agudas: se cortan donde ya hay 4 m de ancho; nadie construye una cuña de medio metro */
  function despunta(poly) {
    const n = poly.length, out = []; for (let i = 0; i < n; i++) { const q = poly[i], p = poly[(i + n - 1) % n], r = poly[(i + 1) % n], a = [p[0] - q[0], p[1] - q[1]], b = [r[0] - q[0], r[1] - q[1]], la = Math.hypot(a[0], a[1]) || 1, lb = Math.hypot(b[0], b[1]) || 1, c = (a[0] * b[0] + a[1] * b[1]) / la / lb; if (c < 0.82) { out.push(q); continue; }
      const d = 4 / Math.max(0.05, Math.sqrt(Math.max(0, 2 - 2 * c))), da = Math.min(d, la * 0.45), db = Math.min(d, lb * 0.45); out.push([q[0] + a[0] / la * da, q[1] + a[1] / la * da], [q[0] + b[0] / lb * db, q[1] + b[1] / lb * db]); }
    return Math.abs(V3.polyArea(out)) > 40 ? out : poly;
  }
  function fondoDe(lote, db, e) {
    const LP = lote.polyLote || lote.poly;
    const p0 = shrink(V3.Manzanas.poligonoProf(lote.front, lote.esq, lote.nA, lote.nB, lote.tA, lote.tB, lote.nM, db), e); if (cabeEn(p0, LP)) return { poly: p0, nf: lote.front.length };
    const N = lote.nM, f = frameOf(lote), c = f.P(0, Math.max(0, f.v0) + db), LD = despunta(LP), Q = inset(LD, e) || shrink(LD, e), P = recorte(Q, [-N[0], -N[1]], -(c[0] * N[0] + c[1] * N[1])) || Q, n = P.length, s = flip(P) ? 1 : -1;
    const cara = P.map((a, i) => { const b = P[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { l, m: ((b[1] - a[1]) * N[0] - (b[0] - a[0]) * N[1]) / l * s }; }); let i0 = 0, bl = -1; cara.forEach((q, i) => { const w = q.l * -q.m; if (w > bl) { bl = w; i0 = i; } });
    const es = (i) => cara[((i % n) + n) % n].m < -0.6; let a = i0, b = i0; while (b - a < n - 3 && es(a - 1)) a--; while (b - a < n - 3 && es(b + 1)) b++;
    return { poly: P.map((_, i) => P[(((a + i) % n) + n) % n]), nf: b - a + 2, corte: true };
  }
  /* suelo del patio hasta la profundidad db: TODO el lote recortado por una recta paralela al frente. fondoDe() desplaza la fachada con ingletes y en lotes de esquina deja una cuña sin cubrir (césped entre el asfalto y la calle lateral) */
  function suelo(lote, db, e) {
    const LP = lote.polyLote || lote.poly, N = lote.nM, f = frameOf(lote), c = f.P(0, Math.max(0, f.v0) + db), Q = inset(despunta(LP), e) || shrink(despunta(LP), e);
    return recorte(Q, [-N[0], -N[1]], -(c[0] * N[0] + c[1] * N[1])) || null;
  }
  /* parte del polígono con dir·p >= c */
  function recorte(poly, dir, c) {
    const out = [], f = (p) => p[0] * dir[0] + p[1] * dir[1] - c;
    for (let i = 0; i < poly.length; i++) { const p = poly[i], q = poly[(i + 1) % poly.length], a = f(p), b = f(q); if (a >= 0) out.push(p); if ((a > 0 && b < 0) || (a < 0 && b > 0)) { const t = a / (a - b); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }
    return out.length >= 3 && Math.abs(V3.polyArea(out)) > 20 ? out : null;
  }
  function frameOf(lote, mundo) {
    const f = lote.front, m = f[(f.length / 2) | 0], t = lote.tM, n = lote.nM;
    const P = (u, v) => [m[0] + t[0] * u + n[0] * v, m[1] + t[1] * u + n[1] * v];
    let u0 = 1e9, u1 = -1e9, v1 = -1e9, v0 = 1e9;
    for (const q of lote.poly) { const du = q[0] - m[0], dz = q[1] - m[1], u = du * t[0] + dz * t[1], v = du * n[0] + dz * n[1]; u0 = Math.min(u0, u); u1 = Math.max(u1, u); v1 = Math.max(v1, v); v0 = Math.min(v0, v); }
    return { m, t, n, P, u0, u1, v0, v1, rect: (a, b, c, d) => [P(a, c), P(b, c), P(b, d), P(a, d)] };
  }
  const inside = (poly, pts) => pts.every((p) => V3.insidePoly(poly, p[0], p[1]));
  function ctx(lote, mundo, arboles) {
    const E = { mbs: {}, info: { pop: 0, emp: 0, h: 0, humo: [], cont: 0 }, y0: lote.y0, mundo, arboles, lote };
    E.mb = (k) => { let m = E.mbs[k]; if (!m) { m = E.mbs[k] = new V3.MB(); m.fach = k !== 'plain' && k !== 'suelo' && k !== 'techo' && k !== 'local'; } return m; };
    /* lo que ya ocupa el suelo (lo usa suelos.js): pies = cuerpos, planos = superficies a ras, puertas y copas */
    { const h = (((lote.semilla | 0) * 48271) >>> 0) / 4294967296; E.techoC = h < 0.24 ? V3.tint('concreto', -0.12) : h < 0.44 ? V3.tint('concreto', 0.12) : h < 0.62 ? col(0x6f6a62) : h < 0.78 ? col(0x4f5256) : h < 0.9 ? col(0x9a8f7e) : col(0x7d5f52); }
    E.pies = []; E.planos = []; E.puertas = []; E.copas = [];
    const ocupar = (l, poly, h) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of poly) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); } l.push({ p: poly, x0, x1, z0, z1, h: h || 0 }); };
    /* valor del suelo (0 pobre … 1 rico): barrios sin servicios se ven desgastados; los bien servidos, más cuidados */
    E.grade = (c) => { let v = lote.valor == null ? 0.5 : lote.valor; const so = lote.estilo | 0; if (so === 1) v = Math.min(v, 0.26); else if (so === 2) v = Math.max(0.4, Math.min(0.6, v)); else if (so === 3) v = Math.max(v, 0.8); /* el nivel de ingresos elegido para el lote manda sobre el valor del suelo: pobre = desgastado, rico = cuidado */ if (v >= 0.34 && v <= 0.66) return c; const o = c.clone(); if (v < 0.34) { const k = 0.2 + (0.34 - v) * 0.8; o.lerp(new T.Color(0.5, 0.47, 0.43), k); o.multiplyScalar(0.88); } else { o.multiplyScalar(1 + (v - 0.66) * 0.35); o.r = Math.min(1.1, o.r); o.g = Math.min(1.1, o.g); o.b = Math.min(1.1, o.b); } return o; };
    E.facade = (poly, y0, y1, fac, tint, floorH, edgeOK) => {
      tint = E.grade(tint); if (y0 < E.y0 + 1) ocupar(E.pies, poly, y1 - y0);
      const mb = E.mb(fac), floors = Math.max(1, Math.round((y1 - y0) / floorH)), n = poly.length;
      for (let i = 0; i < n; i++) {
        if (edgeOK && !edgeOK(i)) continue;
        const fl = flip(poly), a = poly[fl ? (i + 1) % n : i], b = poly[fl ? i : (i + 1) % n], len = Math.hypot(b[0] - a[0], b[1] - a[1]); if (len < 0.25) continue;
        const bays = Math.max(1, Math.round(len / 3.2));
        mb.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], tint, bays / 4, floors / 4);
        if (y0 < E.y0 + 1) { const c = mb.c, k = c.length - 12; for (let q = 0; q < 6; q++) c[k + q] *= 0.8; }
        if (len >= 2.6 && y1 - y0 >= 2.6 && !/^med/.test(fac)) E.rel.push({ a, b, len, bays, y0, y1, fac, tint, floorH, n });
      }
    };
    /* relieve de fachada: cornisas, pilastras, impostas, miradores y costillas que rompen el plano liso. Se dibuja al final (E.cerrar) para no tapar puertas ni escaparates */
    E.rel = []; E.huecos = [];
    E.cerrar = () => {
      const Q = V3.rng((lote.semilla | 0) + 773), mbp = E.mb('plain'), vp = Q(), vm = Q(), vf = Q(), claro = Q() < 0.5; let nMir = 0;
      if (MV && MV.rel) E.rel.sort((p, q) => (q.calle ? 1 : 0) - (p.calle ? 1 : 0));
      for (const r of E.rel) {
        const { a, b, len, bays, y0, y1, fac, tint, floorH } = r, H = y1 - y0, tx = (b[0] - a[0]) / len, tz = (b[1] - a[1]) / len, nx = -tz, nz = tx, un = len / bays;
        const P = (u, d, y) => [a[0] + tx * u + nx * d, y, a[1] + tz * u + nz * d];
        const saliente = (u0, u1, ya, yb, d, c, m, uw, uh) => { const k = m || mbp; k.quad(P(u0, d, ya), P(u1, d, ya), P(u1, d, yb), P(u0, d, yb), c, uw || 1, uh || 1); mbp.quad(P(u0, 0, ya), P(u0, d, ya), P(u0, d, yb), P(u0, 0, yb), c, 1, 1); mbp.quad(P(u1, d, ya), P(u1, 0, ya), P(u1, 0, yb), P(u1, d, yb), c, 1, 1); mbp.quad(P(u0, d, yb), P(u1, d, yb), P(u1, 0, yb), P(u0, 0, yb), c, 1, 1); mbp.quad(P(u0, 0, ya), P(u1, 0, ya), P(u1, d, ya), P(u0, d, ya), c, 1, 1); };
        /* altura libre desde la que puede arrancar una pieza vertical sin cruzar un hueco */
        const libre = (u0, u1, ya) => { let y = ya; for (const h of E.huecos) { const du = (h[0] - a[0]) * tx + (h[1] - a[1]) * tz, dn = (h[0] - a[0]) * nx + (h[1] - a[1]) * nz; if (Math.abs(dn) < 0.6 && du + h[2] > u0 && du - h[2] < u1 && h[3] > y && h[4] < y1) y = h[3]; } return y; };
        if (MV && MV.rel && fac !== 'metal' && fac !== 'vidrio') { if (r.n <= 12) V3.relieveMov(MV, E, r, { P, libre, mbp, a, b, len, bays, y0, y1, tint, fac, nx, nz, un }); else saliente(0, len, y1 - 0.3, y1, 0.3, tint); continue; }
        if (fac === 'metal') {
          const c = tint.clone().multiplyScalar(0.82), cada = un * 2, k = Math.min(9, Math.max(1, Math.round(len / cada)));
          if (r.n <= 8) for (let i = 0; i <= k; i++) { const u = Math.max(0.15, Math.min(len - 0.15, len * i / k)), y = libre(u - 0.2, u + 0.2, y0); if (y1 - y > 0.8) saliente(u - 0.14, u + 0.14, y, y1, 0.16, c); }
          saliente(0, len, y1 - 0.35, y1, 0.3, c); continue;
        }
        if (fac === 'vidrio') {
          const c = V3.tint('metal', claro ? 0.25 : -0.25);
          if (vf < 0.55 && r.n <= 12) { const k = Math.min(10, Math.max(1, Math.round(len / (un * 2)))); for (let i = 0; i <= k; i++) { const u = Math.max(0.1, Math.min(len - 0.1, len * i / k)), y = libre(u - 0.15, u + 0.15, y0); if (y1 - y > 1) saliente(u - 0.09, u + 0.09, y, y1, 0.32, c); } }
          else { const st = floorH * (vf < 0.8 ? 2 : 4); for (let y = y0 + st; y < y1 - 1; y += st) saliente(0, len, y - 0.18, y + 0.12, 0.35, c); }
          saliente(0, len, y1 - 0.3, y1, 0.25, c); continue;
        }
        const moldura = fac === 'ladrillo' && claro ? V3.tint('piedra', 0.12) : tint.clone().lerp(new T.Color(1, 1, 1), claro ? 0.35 : 0.12).multiplyScalar(claro ? 1 : 0.86);
        saliente(-0.05, len + 0.05, y1 - 0.42, y1, 0.38, moldura); if (H > 9) saliente(0, len, y1 - 0.75, y1 - 0.42, 0.2, moldura);
        if (H > floorH * 1.7) { const yi = y0 + floorH; saliente(0, len, libre(0, len, yi - 0.12), libre(0, len, yi - 0.12) + 0.26, 0.18, moldura); if (vp > 0.6) for (let y = yi + floorH * 2; y < y1 - floorH; y += floorH * 2) saliente(0, len, y - 0.1, y + 0.1, 0.12, moldura); }
        if (r.n > 12) continue;
        const pil = (u, w) => { const y = libre(u - w, u + w, y0); if (y1 - y > 1) saliente(u - w / 2, u + w / 2, y, y1 - 0.42, 0.2, moldura); };
        if (len > 5) { pil(0.3, 0.6); pil(len - 0.3, 0.6); }
        const paso = vp < 0.35 ? 2 : vp < 0.7 ? 3 : 0; if (paso && H > floorH * 1.7) for (let i = paso; i < bays - 0.5; i += paso) pil(un * i, 0.4);
        /* miradores: cuerpos volados con ventanas a partir de la primera planta */
        if (vm < 0.5 && H >= floorH * 2.6 && bays >= 3 && H < 40 && nMir < 14 && !E.conBalcon) {
          const cada = bays >= 7 ? 3 : 2, d = 0.95, ya = y0 + floorH + (H > floorH * 4 ? 0 : 0.15), yb = y1 - (vm < 0.25 ? 0.42 : Math.min(floorH, H * 0.3));
          for (let i = 1; i < bays - 0.5; i += cada) { const u0 = un * i + 0.22, u1 = un * (i + 1) - 0.22; if (u1 > len - 0.4 || nMir >= 14) break; const m = P((u0 + u1) / 2, d + 0.5, 0); if (!r.calle && !V3.insidePoly(lote.poly, m[0], m[2])) break; if (E.rel.some((o) => o !== r && (o.y0 < yb && o.y1 > ya) && dentroDe(o, m))) break;
            const yy = libre(u0, u1, ya), fl = Math.max(1, Math.round((yb - yy) / floorH)); if (yb - yy < floorH) continue; saliente(u0, u1, yy, yb, d, tint, E.mb(fac), 0.25, fl / 4); saliente(u0 - 0.12, u1 + 0.12, yb, yb + 0.2, d + 0.12, moldura); nMir++; }
        }
      }
      E.rel = []; E.huecos = [];
    };
    const dentroDe = (o, m) => { const tx = (o.b[0] - o.a[0]) / o.len, tz = (o.b[1] - o.a[1]) / o.len, u = (m[0] - o.a[0]) * tx + (m[2] - o.a[1]) * tz, d = (m[0] - o.a[0]) * -tz + (m[2] - o.a[1]) * tx; return Math.abs(d) < 0.9 && u > -0.5 && u < o.len + 0.5; };
    E.plainWalls = (poly, y0, y1, c, edgeOK) => { const mb = E.mb('plain'), n = poly.length, fl = flip(poly); for (let i = 0; i < n; i++) { if (edgeOK && !edgeOK(i)) continue; const a = poly[fl ? (i + 1) % n : i], b = poly[fl ? i : (i + 1) % n]; mb.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], c, 1, 1); } };
    E.flat = (poly, y, c, key) => {
      if (y > E.y0 + 4 && poly.length >= 3) (E.techos = E.techos || []).push([poly, y]); /* cubiertas candidatas para el núcleo de escalera y ascensor */
      if (!key && y > E.y0 + 2 && lote.nM && (c === E.techoC || (c.r + c.g + c.b < 2.1 && Math.max(c.r, c.g, c.b) - Math.min(c.r, c.g, c.b) < 0.14))) key = 'techo'; /* cubiertas planas: láminas con juntas, manchas y grano */
      if (y < E.y0 + 0.5) ocupar(E.planos, poly);
      const g = new T.ShapeGeometry(new T.Shape(poly.map((p) => new T.Vector2(p[0], p[1])))), pos = g.attributes.position, mb = E.mb(key || 'plain'), base = mb.p.length / 3;
      for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), z = pos.getY(i), dx = x - lote.cx, dz = z - lote.cz; if (key === 'techo') mb.vert(x, y, z, 0, 1, 0, dx * lote.nM[1] - dz * lote.nM[0], dx * lote.nM[0] + dz * lote.nM[1], c); else mb.vert(x, y, z, 0, 1, 0, 0, 0, c); }
      for (let i = 0; i + 2 < g.index.count; i += 3) mb.i.push(base + g.index.getX(i), base + g.index.getX(i + 2), base + g.index.getX(i + 1)); /* hacia arriba */
      g.dispose();
    };
    /* puerta de entrada en la arista i (t = posición 0..1 a lo largo). Con marco, escalón y marquesina/porche */
    E.door = (poly, i, t, o) => {
      if (E.alzado) return null; /* torre sobre basamento: la entrada está abajo */
      o = o || {}; const n = poly.length, fl = flip(poly), w = o.w || 1.1;
      /* si la arista es corta (fachadas curvas = muchas aristas pequeñas) se funden las siguientes mientras sigan casi rectas */
      let e = (i + 1) % n; { const lim = o.nf || n; let k = i + 1; const dist = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]);
        while (dist(poly[i], poly[k % n]) < w + 1.8 && k + 1 < lim + (o.nf ? 0 : 1) && k + 1 <= i + 8) { const P0 = poly[i], P1 = poly[(k + 1) % n], c = dist(P0, P1) || 1; let dev = 0; for (let m = i + 1; m <= k; m++) { const q = poly[m % n]; dev = Math.max(dev, Math.abs((P1[0] - P0[0]) * (P0[1] - q[1]) - (P0[0] - q[0]) * (P1[1] - P0[1])) / c); } if (dev > 0.6) break; k++; }
        e = k % n; }
      const a = poly[fl ? e : i], b = poly[fl ? i : e];
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, tx = dx / L, tz = dz / L, nx = -dz / L, nz = dx / L;
      const h = o.h || 2.2, y = (o.y != null ? o.y : E.y0) + 0.04; if (L < w + (o.cochera ? 0.4 : 1.6)) return null; E.info.puertas = (E.info.puertas || 0) + 1;
      const mg = o.cochera ? 0.2 : 0.6, tt = Math.max((w / 2 + mg) / L, Math.min(1 - (w / 2 + mg) / L, t)), c = [a[0] + dx * tt, a[1] + dz * tt]; E.puertas.push({ x: c[0], z: c[1], nx, nz, w, h, y, vidrio: !!o.vidrio, col: o.col, garaje: !!o.garaje || h < 4.6 && w > 2.3 && !o.vidrio, fuera: o.garaje || o.step === false ? 0 : 0.5 }); E.huecos.push([c[0], c[1], w / 2 + (o.porche ? 1.5 : o.marquesina ? 1.05 : 0.3), y + h + (o.garaje ? 1.6 : 0.65), y]);
      const mb = E.mb('plain'), P = (u, d, yy) => [c[0] + tx * u + nx * d, yy, c[1] + tz * u + nz * d], q = (u, d) => [c[0] + tx * u + nx * d, c[1] + tz * u + nz * d];
      const fw = w / 2 + 0.12;
      if (o.cochera) { /* portón de casa: hojas horizontales con ventanitas arriba */
        const bl = o.frame || V3.col('lineaBlanca'), ho = o.col || col(0xe6e2d8), ra = ho.clone().multiplyScalar(0.72); mb.quad(P(-fw, 0.04, y), P(fw, 0.04, y), P(fw, 0.04, y + h + 0.12), P(-fw, 0.04, y + h + 0.12), bl, 1, 1); mb.quad(P(-w / 2, 0.08, y), P(w / 2, 0.08, y), P(w / 2, 0.08, y + h), P(-w / 2, 0.08, y + h), ho, 1, 1);
        for (let k = 1; k < 4; k++) mb.quad(P(-w / 2, 0.095, y + h * k / 4 - 0.03), P(w / 2, 0.095, y + h * k / 4 - 0.03), P(w / 2, 0.095, y + h * k / 4 + 0.03), P(-w / 2, 0.095, y + h * k / 4 + 0.03), ra, 1, 1);
        const nv = Math.max(2, Math.round(w / 0.8)), av = w / nv; for (let k = 0; k < nv; k++) { const u = -w / 2 + av * k + av * 0.18; mb.quad(P(u, 0.1, y + h * 0.8), P(u + av * 0.64, 0.1, y + h * 0.8), P(u + av * 0.64, 0.1, y + h * 0.94), P(u, 0.1, y + h * 0.94), col(0x4a5f6c), 1, 1); } return c;
      }
      if (o.garaje) { /* acceso a estacionamiento subterráneo: boca oscura con cinta amarilla y cartel P */
        mb.quad(P(-fw, 0.04, y), P(fw, 0.04, y), P(fw, 0.04, y + h + 0.12), P(-fw, 0.04, y + h + 0.12), col(0xd6b020), 1, 1);
        mb.quad(P(-w / 2, 0.08, y), P(w / 2, 0.08, y), P(w / 2, 0.08, y + h), P(-w / 2, 0.08, y + h), col(0x14181c), 1, 1);
        for (let k = 0; k < 6; k++) { const u0 = -fw + (k * 2 * fw) / 6; mb.quad(P(u0, 0.1, y + h - 0.02), P(u0 + fw / 3, 0.1, y + h - 0.02), P(u0 + fw / 3, 0.1, y + h + 0.1), P(u0, 0.1, y + h + 0.1), col(0x111111), 1, 1); }
        mb.quad(P(-0.55, 0.12, y + h + 0.5), P(0.55, 0.12, y + h + 0.5), P(0.55, 0.12, y + h + 1.5), P(-0.55, 0.12, y + h + 1.5), col(0x1f5fbf), 1, 1);
        for (const [u0, u1, a0, a1, d, c2] of [[-0.24, -0.08, 0.66, 1.34, 0.14, 0xffffff], [-0.24, 0.26, 0.94, 1.34, 0.14, 0xffffff], [-0.08, 0.12, 1.06, 1.22, 0.16, 0x1f5fbf]]) mb.quad(P(u0, d, y + h + a0), P(u1, d, y + h + a0), P(u1, d, y + h + a1), P(u0, d, y + h + a1), col(c2), 1, 1); /* letra P */
        return c;
      }
      mb.quad(P(-fw, 0.04, y), P(fw, 0.04, y), P(fw, 0.04, y + h + 0.12), P(-fw, 0.04, y + h + 0.12), o.frame || V3.col('lineaBlanca'), 1, 1);
      mb.quad(P(-w / 2, 0.08, y), P(w / 2, 0.08, y), P(w / 2, 0.08, y + h), P(-w / 2, 0.08, y + h), o.col || col(0x6b4a2f), 1, 1);
      if (o.vidrio) { mb.quad(P(-w / 2 + 0.12, 0.1, y + 0.25), P(w / 2 - 0.12, 0.1, y + 0.25), P(w / 2 - 0.12, 0.1, y + h - 0.1), P(-w / 2 + 0.12, 0.1, y + h - 0.1), col(0x4a5f6c), 1, 1); mb.quad(P(-0.03, 0.11, y + 0.25), P(0.03, 0.11, y + 0.25), P(0.03, 0.11, y + h - 0.1), P(-0.03, 0.11, y + h - 0.1), V3.col('lineaBlanca'), 1, 1); }
      else mb.quad(P(w / 2 - 0.28, 0.1, y + 1.0), P(w / 2 - 0.16, 0.1, y + 1.0), P(w / 2 - 0.16, 0.1, y + 1.12), P(w / 2 - 0.28, 0.1, y + 1.12), col(0xd4b24a), 1, 1);
      if (o.step !== false) E.box([q(-w / 2 - 0.4, 0), q(w / 2 + 0.4, 0), q(w / 2 + 0.4, 1.5), q(-w / 2 - 0.4, 1.5)], y - 0.05, y + 0.013, V3.col('concreto')); /* entrada a nivel: umbral de 1,3 cm y descanso de 1,5 m (ADA 404: máx. 1,3 cm, descanso ≥ 1,5 m); la puerta de 1,1 m deja ≥ 0,81 m libres */
      mb.quad(P(-0.3, 0.12, y + h + 0.08), P(0.3, 0.12, y + h + 0.08), P(0.3, 0.12, y + h + 0.26), P(-0.3, 0.12, y + h + 0.26), col(0x2fbf71), 1, 1); /* rótulo verde de salida sobre la puerta */
      if (o.porche) { const pd = 2.2, pw = w / 2 + 1.3; E.box([q(-pw, 0), q(pw, 0), q(pw, pd), q(-pw, pd)], y + h + 0.45, y + h + 0.6, o.techo || V3.col('tejaOscura')); for (const sd of [-1, 1]) { const px = sd * (pw - 0.15); E.box([q(px - 0.1, pd - 0.25), q(px + 0.1, pd - 0.25), q(px + 0.1, pd - 0.05), q(px - 0.1, pd - 0.05)], y, y + h + 0.45, V3.col('lineaBlanca')); } E.box([q(-pw, 0.05), q(pw, 0.05), q(pw, pd), q(-pw, pd)], y - 0.05, y + 0.12, V3.col('concreto')); }
      else if (o.marquesina) E.box([q(-w / 2 - 0.9, 0), q(w / 2 + 0.9, 0), q(w / 2 + 0.9, 1.5), q(-w / 2 - 0.9, 1.5)], y + h + 0.3, y + h + 0.42, o.techo || V3.col('metal'));
      return c;
    };
    /* escaparate comercial a lo largo de parte de una arista (planta baja) con toldo */
    E.vitrina = (poly, i, t0, t1, o) => {
      if (E.alzado) return;
      o = o || {}; const n = poly.length, fl = flip(poly), a = poly[fl ? (i + 1) % n : i], b = poly[fl ? i : (i + 1) % n];
      const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L, nz = dx / L, y = (o.y != null ? o.y : E.y0) + 0.5, h = o.h || 2.6, mb = E.mb('plain');
      /* el frente se reparte en locales de unos 6 m: cada uno con su letrero, su vitrina y, a veces, un toldo inclinado */
      const A = [a[0] + dx * t0, a[1] + dz * t0], B = [a[0] + dx * t1, a[1] + dz * t1], W = Math.hypot(B[0] - A[0], B[1] - A[1]), tx = dx / L, tz = dz / L, ya = y - 0.44, yb = y + h + 0.42, ns = Math.max(1, Math.round(W / 6.2)), ml = E.mb('local');
      const P = (u, d, yy) => [A[0] + tx * u + nx * d, yy, A[1] + tz * u + nz * d]; E.huecos.push([(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, W / 2 + 0.1, yb + 0.05, ya]);
      const Q = V3.rng((Math.imul(Math.round(A[0] * 8), 73856093) ^ Math.imul(Math.round(A[1] * 8), 19349663)) | 0); let ant = -1;
      for (let k = 0; k < ns; k++) {
        const u0 = W * k / ns, u1 = W * (k + 1) / ns; let t = (Q() * 8) | 0; if (t === ant) t = (t + 3) % 8; ant = t; const tono = 0.9 + Q() * 0.1;
        ml.celda = [(t % 2) * 0.5, (3 - (t >> 1)) * 0.25]; ml.quad(P(u0, 0.14, ya), P(u1, 0.14, ya), P(u1, 0.14, yb), P(u0, 0.14, yb), new T.Color(tono, tono, tono), 0.5, 0.25);
        for (const [u, s] of [[u0, 1], [u1, -1]]) mb.quad(P(u, 0, ya), P(u + s * 0.02, 0.24, ya), P(u + s * 0.02, 0.24, yb), P(u, 0, yb), V3.tint('concreto', -0.2), 1, 1);
        const ys = yb - (yb - ya) * 0.21, v = Q(); if (v < 0.52) { const c = k === 0 && o.toldo ? o.toldo : col([0x7d2f28, 0x2f4660, 0x2f5a45, 0xb08a4a, 0x5a3f58, 0x2c2f33, 0xd8cfba][(Q() * 7) | 0]), d = 1.25, e = 0.2, c2 = c.clone().multiplyScalar(0.82), q0 = u0 + e, q1 = u1 - e;
          mb.quad(P(q0, d, ys - 0.6), P(q1, d, ys - 0.6), P(q1, 0.15, ys), P(q0, 0.15, ys), c, 1, 1); mb.quad(P(q0, d, ys - 0.82), P(q1, d, ys - 0.82), P(q1, d, ys - 0.6), P(q0, d, ys - 0.6), c2, 1, 1); mb.tri(P(q0, 0.15, ys - 0.6), P(q0, d, ys - 0.6), P(q0, 0.15, ys), c2); mb.tri(P(q1, d, ys - 0.6), P(q1, 0.15, ys - 0.6), P(q1, 0.15, ys), c2);
          if (v < 0.2) { const n = Math.round((q1 - q0) / 0.9); for (let i = 0; i < n; i += 2) { const a0 = q0 + (q1 - q0) * i / n, a1 = q0 + (q1 - q0) * (i + 1) / n; mb.quad(P(a0, d + 0.01, ys - 0.585), P(a1, d + 0.01, ys - 0.585), P(a1, 0.16, ys + 0.015), P(a0, 0.16, ys + 0.015), col(0xe6dfd0), 1, 1); } } }
        else if (v < 0.72) { mb.quad(P(u0 + 0.5, 0.75, yb - 0.55), P(u0 + 0.5, -0.02, yb - 0.55), P(u0 + 0.5, -0.02, yb + 0.35), P(u0 + 0.5, 0.75, yb + 0.35), col([0x2f4660, 0x7d2f28, 0x2f5a45, 0x2c2f33][(Q() * 4) | 0]), 1, 1); }
      }
      ml.celda = null; { const c = V3.tint('piedra', -0.05); mb.quad(P(0, 0.3, yb), P(W, 0.3, yb), P(W, 0.3, yb + 0.16), P(0, 0.3, yb + 0.16), c, 1, 1); mb.quad(P(0, 0.3, yb + 0.16), P(W, 0.3, yb + 0.16), P(W, 0, yb + 0.16), P(0, 0, yb + 0.16), c, 1, 1); }
    };
    /* cubierta a cuatro aguas con cumbrera y alero. rc: 4 esquinas */
    /* ciudad caribeña: la mayoría de las casas de cuadra llevan azotea de concreto pintada de claro, no tejado */
    const azotea = (rc) => { if (V3.estiloKey !== 'caribe' || !lote.parcelas) return false; const h = (((lote.semilla | 0) * 69621) >>> 0) / 4294967296; if (h > 0.68) return false; let a = 0; for (let i = 0, k = rc.length - 1; i < rc.length; k = i++) a += rc[k][0] * rc[i][1] - rc[i][0] * rc[k][1]; if (Math.abs(a) < 60) return false; return h < 0.3 ? V3.tint('concreto', 0.42) : h < 0.52 ? V3.tint('concreto', 0.2) : V3.tint('concreto', -0.04); };
    /* alero: número o función(a, b) → vuelo de esa arista. Contra una medianera es 0: el tejado no pisa al vecino */
    E.hip = (rc, y, rise, roofC, alero) => {
      if (MV && MV.curvo && V3.Regional && rc.length === 4 && typeof alero !== 'function') return V3.Regional.tejado(E, rc, y, { col: roofC, vuelo: Math.max(0.6, alero || 0.6), alza: 0.45, pot: 1.6 }); /* aleros curvos asiáticos */
      { const c = azotea(rc); if (c) { E.flat(rc, y, c); E.plainWalls(rc, y, y + 0.7, V3.tint('concreto', 0.25)); return 0.7; } }
      if (MV && MV.plano) { E.flat(rc, y, V3.tint('concreto', -0.08)); E.plainWalls(rc, y, y + 0.7, V3.tint('concreto', 0.18)); return 0.7; } 
      const mb = E.mb('plain'), L = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]), md = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; let c = rc.slice(0, 4);
      if (L(c[0], c[1]) < L(c[1], c[2])) c = [c[1], c[2], c[3], c[0]]; const o = (typeof alero === 'function' ? vuelo(c, alero) : inset(c, -(alero == null ? 0.55 : alero))) || c, W = L(o[1], o[2]), D = L(o[0], o[1]), h = Math.max(rise, W * 0.2), k = Math.min(0.49, W / 2 / D) /* nunca una cumbrera de largo cero: su faldón salía negro */, m0 = md(o[3], o[0]), m1 = md(o[1], o[2]);
      const at = (t) => [m0[0] + (m1[0] - m0[0]) * t, y + h, m0[1] + (m1[1] - m0[1]) * t], r0 = at(k), r1 = at(1 - k), p = o.map((q) => [q[0], y + 0.05, q[1]]), osc = roofC.clone().multiplyScalar(0.8);
      const cara = (pts) => { let n = [(pts[1][1] - pts[0][1]) * (pts[2][2] - pts[0][2]) - (pts[1][2] - pts[0][2]) * (pts[2][1] - pts[0][1]), (pts[1][2] - pts[0][2]) * (pts[2][0] - pts[0][0]) - (pts[1][0] - pts[0][0]) * (pts[2][2] - pts[0][2]), (pts[1][0] - pts[0][0]) * (pts[2][1] - pts[0][1]) - (pts[1][1] - pts[0][1]) * (pts[2][0] - pts[0][0])]; if (n[1] < 0) { pts = pts.slice().reverse(); } if (pts.length === 3) mb.tri(pts[0], pts[1], pts[2], roofC); else mb.quad(pts[0], pts[1], pts[2], pts[3], roofC, 1, 1); };
      cara([p[0], p[1], r1, r0]); cara([p[2], p[3], r0, r1]); cara([p[1], p[2], r1]); cara([p[3], p[0], r0]); E.plainWalls(o, y - 0.18, y + 0.06, osc); return h;
    };
    /* faldón perimetral + remate plano para plantas de cualquier forma; con 4 lados hace cuatro aguas */
    E.faldon = (poly, y, roofC, fondo, rise, alero) => {
      if (MV && MV.plano) { E.flat(poly, y, V3.tint('concreto', -0.08)); E.plainWalls(poly, y, y + 0.7, V3.tint('concreto', 0.18)); return 0.7; } 
      if (poly.length === 4 && [0, 1].every((i) => { const l = (k) => Math.hypot(poly[(k + 1) % 4][0] - poly[k][0], poly[(k + 1) % 4][1] - poly[k][1]), r = l(i) / (l(i + 2) || 1); return r > 0.6 && r < 1.67; })) return E.hip(poly, y, rise || 2, roofC, alero); /* la cumbrera recta solo vale si los lados opuestos se parecen */
      const o = (alero ? vuelo(poly, alero) : inset(poly, -0.45)) || poly; let inn = null, d = fondo || 4.2; while (!inn && d > 1) { inn = inset(poly, d); if (!inn) d *= 0.72; } if (!inn) { E.flat(poly, y, roofC); return 0.2; }
      const h = rise || (d + 0.45) * 0.62, n = poly.length, fl = flip(poly), mb = E.mb('plain');
      for (let i = 0; i < n; i++) { const q = (i + 1) % n, a = fl ? q : i, b = fl ? i : q; mb.quad([o[a][0], y, o[a][1]], [o[b][0], y, o[b][1]], [inn[b][0], y + h, inn[b][1]], [inn[a][0], y + h, inn[a][1]], roofC, 1, 1); }
      E.flat(inn, y + h, roofC.clone().multiplyScalar(0.85)); E.plainWalls(o, y - 0.18, y + 0.02, roofC.clone().multiplyScalar(0.8)); return h;
    };
    /* cerca baja entre dos puntos (postes cada ~3 m + barandilla) */
    E.cerca = (a, b, c, hgt) => { const mb = E.mb('plain'), L = Math.hypot(b[0] - a[0], b[1] - a[1]); hgt = hgt || 1.0; const n = Math.max(1, Math.round(L / 3)); const y = E.y0;
      for (let k = 0; k <= n; k++) { const x = a[0] + (b[0] - a[0]) * k / n, z = a[1] + (b[1] - a[1]) * k / n; E.box([[x - 0.07, z - 0.07], [x + 0.07, z - 0.07], [x + 0.07, z + 0.07], [x - 0.07, z + 0.07]], y, y + hgt + 0.1, c); }
      for (const hh of [0.45, 0.85]) mb.quad([a[0], y + hh, a[1]], [b[0], y + hh, b[1]], [b[0], y + hh + 0.1, b[1]], [a[0], y + hh + 0.1, a[1]], c, 1, 1); };
    E.base = (poly, y0) => { if (E.alzado) return; ocupar(E.pies, poly); let yb = y0 - 6; if (mundo) for (const p of poly) yb = Math.min(yb, mundo.heightAt(p[0], p[1]) - 1); /* en laderas el muro baja hasta el terreno */ return E.plainWalls(poly, yb, y0 + 0.05, V3.tint('concreto', -0.25)); };
    /* extrusión completa: fachada + techo plano con parapeto */
    E.block = (poly, y0, y1, o) => {
      const k0 = E.rel.length; E.facade(poly, y0, y1, o.fac, o.tint || WHITE, o.floorH || 3.2, o.edgeOK); if (o.roof === false || o.parapeto === false) for (let q = k0; q < E.rel.length; q++) E.rel[q].sinPretil = true; /* sin pretil no hay dónde apoyar un remate por encima de la cubierta */
      if (o.roof !== false) {
        E.flat(poly, y1, V3.estiloKey && lote.parcelas ? E.techoC : o.roof || V3.tint('concreto', -0.12));
        if (o.parapeto !== false) { const c = o.parC || V3.tint('concreto', 0.1), n = poly.length, fl = flip(poly); for (let i = 0; i < n; i++) { if (o.edgeOK && !o.edgeOK(i)) continue; const a = poly[fl ? (i + 1) % n : i], b = poly[fl ? i : (i + 1) % n]; E.mb('plain').quad([a[0], y1, a[1]], [b[0], y1, b[1]], [b[0], y1 + 0.9, b[1]], [a[0], y1 + 0.9, a[1]], c, 1, 1); } }
        if (o.azotea !== false && V3.estiloKey) E.azotea(poly, y1, o);
      }
    };
    /* azotea con vida: remate del parapeto y equipos de aire, ventilaciones, claraboyas y caseta de escalera (como en las referencias) */
    E.azotea = (poly, y1, o) => {
      o = o || {}; const R = E.R2 || (E.R2 = V3.rng((lote.semilla | 0) + 991)), area = Math.abs(V3.polyArea(poly)); if (area < 60) return;
      const fl = flip(poly), n = poly.length, mb = E.mb('plain'), cop = V3.tint('concreto', 0.28);
      if (o.parapeto !== false) for (let i = 0; i < n; i++) { if (o.edgeOK && !o.edgeOK(i)) continue; const a = poly[fl ? (i + 1) % n : i], b = poly[fl ? i : (i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1, nx = -dz / L * 0.22, nz = dx / L * 0.22; /* losa de remate saliente */
        mb.quad([a[0] + nx, y1 + 0.9, a[1] + nz], [b[0] + nx, y1 + 0.9, b[1] + nz], [b[0] + nx, y1 + 1.0, b[1] + nz], [a[0] + nx, y1 + 1.0, a[1] + nz], cop, 1, 1);
        mb.quad([a[0], y1 + 1.0, a[1]], [b[0], y1 + 1.0, b[1]], [b[0] + nx, y1 + 1.0, b[1] + nz], [a[0] + nx, y1 + 1.0, a[1] + nz], cop, 1, 1); }
      let xmin = 1e9, zmin = 1e9, xmax = -1e9, zmax = -1e9; for (const p of poly) { xmin = Math.min(xmin, p[0]); xmax = Math.max(xmax, p[0]); zmin = Math.min(zmin, p[1]); zmax = Math.max(zmax, p[1]); }
      const cnt = Math.max(1, Math.min(30, Math.round(area / 95))), put = [], inset = (x, z, r) => [[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]].every((q) => V3.insidePoly(poly, q[0], q[1]));
      const grises = [V3.col('metal'), V3.tint('metal', 0.2), V3.tint('metal', -0.2), col(0xc9ccc9)];
      for (let t = 0, k = 0; t < 60 + cnt * 3 && k < cnt; t++) {
        const x = xmin + R() * (xmax - xmin), z = zmin + R() * (zmax - zmin), tipo = R(), r = tipo < 0.55 ? 1.1 : tipo < 0.8 ? 0.8 : 1.5;
        if (!inset(x, z, r + 1.4) || put.some((q) => Math.hypot(q[0] - x, q[1] - z) < q[2] + r + 1.6)) continue; put.push([x, z, r]); k++;
        const g = grises[(R() * grises.length) | 0];
        if (tipo < 0.55) { const h = 0.9 + R() * 0.5; E.box([[x - r, z - r * 0.8], [x + r, z - r * 0.8], [x + r, z + r * 0.8], [x - r, z + r * 0.8]], y1, y1 + h, g); E.cyl(x - r * 0.45, y1 + h, z, r * 0.42, 0.08, col(0x2a2e32)); if (r > 1) E.cyl(x + r * 0.45, y1 + h, z, r * 0.42, 0.08, col(0x2a2e32)); }
        else if (tipo < 0.8) { const ht = 2.2 + R() * 1.2; E.cyl(x, y1, z, 0.35, ht, g); E.cyl(x, y1 + ht - 0.02, z, 0.6, 0.15, V3.tint('metal', -0.3)); }
        else if (tipo < 0.92) { E.box([[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], y1, y1 + 0.35, V3.col('lineaBlanca')); E.box([[x - r + 0.2, z - r + 0.2], [x + r - 0.2, z - r + 0.2], [x + r - 0.2, z + r - 0.2], [x - r + 0.2, z + r - 0.2]], y1 + 0.35, y1 + 0.5, col(0x3a5a70)); }
        else { const q = [[x - r, z - r * 0.8], [x + r, z - r * 0.8], [x + r, z + r * 0.8], [x - r, z + r * 0.8]]; E.box(q, y1, y1 + 2.6, V3.tint('concreto', 0.05)); E.box(inset(q, -0.15) || q, y1 + 2.6, y1 + 2.75, V3.tint('metal', -0.15)); mb.quad([x - 0.45, y1, z + r * 0.8 + 0.03], [x + 0.45, y1, z + r * 0.8 + 0.03], [x + 0.45, y1 + 2.05, z + r * 0.8 + 0.03], [x - 0.45, y1 + 2.05, z + r * 0.8 + 0.03], col(0x4a5258), 1, 1); }
      }
      /* piezas grandes: tanque de agua sobre patas, conducto, paneles solares o terraza con jardineras. Una o dos por azotea, donde quepan */
      const f0 = lote.nM ? Math.atan2(lote.nM[1], lote.nM[0]) : 0, ca = Math.cos(f0), sa = Math.sin(f0), rc = (x, z, w, d) => [[-w, -d], [w, -d], [w, d], [-w, d]].map(([p, q]) => [x + p * ca - q * sa, z + p * sa + q * ca]), alto = y1 - E.y0;
      const sitio = (w, d) => { for (let t = 0; t < 14; t++) { const x = xmin + R() * (xmax - xmin), z = zmin + R() * (zmax - zmin), q = rc(x, z, w + 0.9, d + 0.9), rr = Math.hypot(w, d); if (!q.every((p) => V3.insidePoly(poly, p[0], p[1])) || put.some((p) => Math.hypot(p[0] - x, p[1] - z) < p[2] + rr * 0.85 + 0.4)) continue; put.push([x, z, rr * 0.85]); return [x, z]; } return null; };
      if (area > 130) { const v = R(); let c;
        if (v < 0.34 && alto > 14 && lote.zona !== 3 && (c = sitio(1.5, 1.5))) { const mad = col([0x6b4e36, 0x7a5a40, 0x584234][(R() * 3) | 0]), hp = 2.2 + R() * 1.4; for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) E.box(rc(c[0] + (p * ca - q * sa), c[1] + (p * sa + q * ca), 0.1, 0.1), y1, y1 + hp, col(0x3a3d40)); E.box(rc(c[0], c[1], 1.35, 1.35), y1 + hp, y1 + hp + 0.18, col(0x3a3d40)); E.cyl(c[0], y1 + hp + 0.18, c[1], 1.45, 2.7, mad); for (const e of [0.6, 1.5, 2.3]) E.cyl(c[0], y1 + hp + 0.18 + e, c[1], 1.49, 0.08, col(0x2e3033)); E.cone(c[0], y1 + hp + 2.88, c[1], 1.65, 1.0, col(0x4a4038)); }
        else if (v < 0.56 && (c = sitio(3.4, 0.5))) { E.box(rc(c[0], c[1], 3.4, 0.45), y1 + 0.35, y1 + 1.15, grises[1]); for (const e of [-2.6, 0, 2.6]) E.box(rc(c[0] + e * ca, c[1] + e * sa, 0.12, 0.45), y1, y1 + 0.35, col(0x3a3d40)); E.box(rc(c[0] + 3.4 * ca, c[1] + 3.4 * sa, 0.7, 0.8), y1, y1 + 1.7, grises[2]); }
        else if (v < 0.72 && (c = sitio(3.2, 2.6))) { for (const e of [-1.7, 0, 1.7]) { const q = rc(c[0] - e * sa, c[1] + e * ca, 3.0, 0.62); mb.quad([q[0][0], y1 + 0.3, q[0][1]], [q[1][0], y1 + 0.3, q[1][1]], [q[2][0], y1 + 0.95, q[2][1]], [q[3][0], y1 + 0.95, q[3][1]], col(0x1e2c44), 1, 1); mb.quad([q[2][0], y1, q[2][1]], [q[3][0], y1, q[3][1]], [q[3][0], y1 + 0.93, q[3][1]], [q[2][0], y1 + 0.93, q[2][1]], grises[2], 1, 1); } }
        else if (v < 0.92 && lote.zona !== 3 && (c = sitio(3.3, 2.4))) { E.flat(rc(c[0], c[1], 3.2, 2.3), y1 + 0.09, col(0x8a6a4a), 'plain'); for (const [w, d, u, e] of [[3.2, 0.32, 0, -2.0], [0.32, 1.7, 2.9, 0.3]]) { const x = c[0] + u * ca - e * sa, z = c[1] + u * sa + e * ca; E.box(rc(x, z, w, d), y1, y1 + 0.55, V3.tint('concreto', -0.1)); E.box(rc(x, z, w - 0.08, d - 0.08), y1 + 0.55, y1 + 0.95, V3.tint('hoja', -0.05 + R() * 0.15)); } for (const e of [-1.4, 0.8]) { const x = c[0] + e * ca - 0.6 * sa, z = c[1] + e * sa + 0.6 * ca; E.cyl(x, y1 + 0.09, z, 0.05, 2.1, col(0xd8d4c8)); E.cone(x, y1 + 2.05, z, 1.15, 0.45, col([0xd8cfba, 0x9a4a38, 0x3d5f7a][(R() * 3) | 0])); } }
      }
    };
    E.cyl = (x, y, z, r, h, c, rTop) => { if (r > 0.8 && y < E.y0 + 0.5) ocupar(E.pies, Array.from({ length: 8 }, (_, i) => [x + Math.cos(i * 0.7854) * r, z + Math.sin(i * 0.7854) * r])); V3.addGeo(E.mb('plain'), new T.CylinderGeometry(rTop == null ? r : rTop, r, h, 10), new T.Matrix4().makeTranslation(x, y + h / 2, z), c); };
    E.cone = (x, y, z, r, h, c) => { V3.addGeo(E.mb('plain'), new T.ConeGeometry(r, h, 10), new T.Matrix4().makeTranslation(x, y + h / 2, z), c); };
    E.dome = (x, y, z, r, c) => { V3.addGeo(E.mb('plain'), new T.SphereGeometry(r, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), new T.Matrix4().makeTranslation(x, y, z), c); };
    E.gable = (rc, y, rise, roofC, wallC) => { { const c = azotea(rc); if (c) { E.flat(rc, y, c); E.plainWalls(rc, y, y + 0.7, V3.tint('concreto', 0.25)); return 0.7; } } if (MV && MV.plano) { E.flat(rc, y, V3.tint('concreto', -0.08)); E.plainWalls(rc, y, y + 0.7, V3.tint('concreto', 0.18)); return 0.7; } /* rc: 4 esquinas (u0v0,u1v0,u1v1,u0v1), cumbrera a lo largo de u */
      const mb = E.mb('plain'), r0 = [(rc[0][0] + rc[3][0]) / 2, y + rise, (rc[0][1] + rc[3][1]) / 2], r1 = [(rc[1][0] + rc[2][0]) / 2, y + rise, (rc[1][1] + rc[2][1]) / 2];
      const P = (p) => [p[0], y, p[1]];
      /* orientación robusta: los faldones miran hacia arriba y los frontones hacia fuera, sea cual sea el giro del marco */
      const cx = (rc[0][0] + rc[1][0] + rc[2][0] + rc[3][0]) / 4, cz = (rc[0][1] + rc[1][1] + rc[2][1] + rc[3][1]) / 4;
      const nrm = (a, b, c) => [(b[1] - a[1]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[1] - a[1]), (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]), (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])];
      const poly = (pts, c, nv) => { let n = nrm(pts[0], pts[1], pts[2]); const l = Math.hypot(n[0], n[1], n[2]) || 1; n = n.map((x) => x / l); const inv = nv(n, pts); if (inv) n = n.map((x) => -x);
        const ids = pts.map((p) => mb.vert(p[0], p[1], p[2], n[0], n[1], n[2], 0, 0, c)); const m = ids.length;
        for (let k = 1; k < m - 1; k++) { if (inv) mb.i.push(ids[0], ids[k + 1], ids[k]); else mb.i.push(ids[0], ids[k], ids[k + 1]); } }; /* una sola cara: con las dos, la de atrás ganaba a veces y el tejado salía negro */
      const rq = (a, b, c, d) => poly([a, b, c, d], roofC, (n) => n[1] < 0);
      const wt = (a, b, c) => poly([a, b, c], wallC, (n, p) => n[0] * ((p[0][0] + p[1][0] + p[2][0]) / 3 - cx) + n[2] * ((p[0][2] + p[1][2] + p[2][2]) / 3 - cz) < 0);
      rq(P(rc[0]), P(rc[1]), r1, r0); rq(P(rc[2]), P(rc[3]), r0, r1);
      wt(P(rc[3]), P(rc[0]), r0); wt(P(rc[1]), P(rc[2]), r1);
    };
    E.box = (rc, y0, y1, c) => { if (y0 < E.y0 + 0.5) ocupar(E.pies, rc, y1 - y0); E.plainWalls(rc, y0, y1, c); E.flat(rc, y1, c); };
    E.tree = (x, z, s) => { if (E.alzado) return; E.copas.push([x, z]); if (arboles) arboles.add(x, z, (() => { const q = V3.azar2(x, z), car = V3.estiloKey === 'caribe'; return q < 0.07 ? (car ? 2 : 3) : q < 0.15 ? 4 : q < 0.32 ? 5 : car && q < 0.5 ? 2 : 0; })(), s || 0.75 + V3.azar2(z, x) * 0.3, 1000000 + lote.id, V3.azar2(x + 3, z) * 6.28); }; /* especie fija por posición: antes cambiaba en cada carga */
    return E;
  }

  /* ---------- tipos de edificio ---------- */
  const ALTURA_PISO = 3.2;

  /* decoración arquitectónica propia de cada estilo regional para bloques de varias plantas */
  function exterior(lote, a, b) { if (lote.fuera) return lote.fuera(a, b); const dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; let nx = -dz / l, nz = dx / l; if (nx * lote.nM[0] + nz * lote.nM[1] > 0) { nx = -nx; nz = -nz; } return { dx: dx / l, dz: dz / l, nx, nz, l }; }
  function balcon(E, lote, poly, nf, y, o) { E.conBalcon = true; /* losa + barandilla en las aristas de fachada; seg<1 = tramos sueltos por vano */
    const mb = E.mb('plain');
    for (let i = 0; i < nf - 1; i++) {
      const a = poly[i], b = poly[i + 1], x = exterior(lote, a, b); if (x.l < 3) continue;
      const bays = Math.max(1, Math.round(x.l / 3.2)), seg = o.seg || 1;
      for (let k = 0; k < bays; k++) {
        const t0 = k / bays + (1 - seg) / (2 * bays), t1 = (k + 1) / bays - (1 - seg) / (2 * bays);
        const A = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0], B = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1];
        const A2 = [A[0] + x.nx * o.d, A[1] + x.nz * o.d], B2 = [B[0] + x.nx * o.d, B[1] + x.nz * o.d];
        E.box([A, B, B2, A2], y, y + 0.16, o.slab);
        if (o.rail !== false) { mb.quad([A2[0], y + 0.16, A2[1]], [B2[0], y + 0.16, B2[1]], [B2[0], y + 1.05, B2[1]], [A2[0], y + 1.05, A2[1]], o.railC, 1, 1); mb.quad([A[0], y + 0.16, A[1]], [A2[0], y + 0.16, A2[1]], [A2[0], y + 1.05, A2[1]], [A[0], y + 1.05, A[1]], o.railC, 1, 1); mb.quad([B[0], y + 0.16, B[1]], [B2[0], y + 0.16, B2[1]], [B2[0], y + 1.05, B2[1]], [B[0], y + 1.05, B[1]], o.railC, 1, 1); }
        if (o.ac && R_ac(E, k, i, y)) { const c = [(A2[0] + B2[0]) / 2 - x.dx * 0.45, (A2[1] + B2[1]) / 2 - x.dz * 0.45], c2 = [c[0] + x.dx * 0.9, c[1] + x.dz * 0.9], c3 = [c2[0] + x.nx * 0.5, c2[1] + x.nz * 0.5], c4 = [c[0] + x.nx * 0.5, c[1] + x.nz * 0.5]; E.box([c, c2, c3, c4], y + 0.2, y + 0.75, V3.col('metal')); }
      }
    }
  }
  const R_ac = (E, k, i, y) => ((k * 7 + i * 3 + Math.round(y * 5)) % 5) < 2;
  function arcada(E, lote, poly, nf, y0, gh, o) { /* galería cubierta en planta baja: columnas + losa */
    for (let i = 0; i < nf - 1; i++) {
      const a = poly[i], b = poly[i + 1], x = exterior(lote, a, b); if (x.l < 6) continue; const n = Math.max(2, Math.round(x.l / 3.8)), d = o.d;
      const A2 = [a[0] + x.nx * d, a[1] + x.nz * d], B2 = [b[0] + x.nx * d, b[1] + x.nz * d];
      E.box([a, b, B2, A2], y0 + gh - 0.35, y0 + gh, o.slab);
      for (let k = 0; k <= n; k++) { if (k === 0 || k === n) continue; const t = k / n, c = [A2[0] + (B2[0] - A2[0]) * t, A2[1] + (B2[1] - A2[1]) * t]; E.box([[c[0] - 0.22, c[1] - 0.22], [c[0] + 0.22, c[1] - 0.22], [c[0] + 0.22, c[1] + 0.22], [c[0] - 0.22, c[1] + 0.22]], y0, y0 + gh - 0.35, o.col); }
      E.flat([a, b, B2, A2], y0 + 0.06, V3.col('concreto'));
    }
  }
  function mansarda(E, lote, poly, nf, y1, R, zinc) { /* techo mansarda con buhardillas (estilo europeo) */
    const inner = shrink(poly, 2.8), top = y1 + 2.9, mb = E.mb('plain'), n = poly.length, fl = flip(poly), c2 = V3.tint('tejaGris', -0.12);
    for (let i = 0; i < n; i++) { const j = (i + 1) % n; const a = poly[fl ? j : i], b = poly[fl ? i : j], ai = inner[fl ? j : i], bi = inner[fl ? i : j]; mb.quad([a[0], y1, a[1]], [b[0], y1, b[1]], [bi[0], top, bi[1]], [ai[0], top, ai[1]], zinc, 1, 1); }
    E.flat(inner, top, c2);
    for (let i = 0; i < nf - 1; i++) { const a = poly[i], b = poly[i + 1], x = exterior(lote, a, b); if (x.l < 5) continue; const k = Math.floor(x.l / 4.5);
      for (let q = 0; q < k; q++) { const t = (q + 0.5) / k, c = [a[0] + (b[0] - a[0]) * t - x.nx * 0.5, a[1] + (b[1] - a[1]) * t - x.nz * 0.5], w = 0.8, dd = 0.9, hh = 1.3, yb = y1 + 0.35;
        const p = (u, d, yy) => [c[0] + x.dx * u + x.nx * d, yy, c[1] + x.dz * u + x.nz * d];
        mb.quad(p(-w, 0.12, yb), p(w, 0.12, yb), p(w, 0.12, yb + hh), p(-w, 0.12, yb + hh), V3.tint('piedra', 0.05), 1, 1);
        mb.quad(p(-w + 0.18, 0.14, yb + 0.15), p(w - 0.18, 0.14, yb + 0.15), p(w - 0.18, 0.14, yb + hh - 0.1), p(-w + 0.18, 0.14, yb + hh - 0.1), col(0x2d3e50), 1, 1);
        mb.tri(p(-w - 0.15, 0.12, yb + hh), p(w + 0.15, 0.12, yb + hh), p(0, 0.12, yb + hh + 0.8), zinc); mb.tri(p(-w - 0.15, 0.12, yb + hh), p(0, 0.12, yb + hh + 0.8), p(0, -dd, yb + hh + 0.5), zinc); mb.tri(p(w + 0.15, 0.12, yb + hh), p(0, -dd, yb + hh + 0.5), p(0, 0.12, yb + hh + 0.8), zinc); } }
    for (let k = 0; k < 2 + Math.floor(R() * 2); k++) { const px = inner[(k * 3) % n][0], pz = inner[(k * 3) % n][1]; E.box([[px - 0.4, pz - 0.4], [px + 0.4, pz - 0.4], [px + 0.4, pz + 0.4], [px - 0.4, pz + 0.4]], top, top + 1.6, V3.col('ladrillo')); }
  }
  function decorarBloque(E, lote, poly, nf, y0, gh, y1, pisos, fh, R, plana) {
    const k = KEY; if (MV && MV.arcada) arcada(E, lote, poly, nf, y0, gh, { d: 2.2, slab: V3.tint('piedra', 0.2), col: col(0xf4f0e6) }); if (k === 'norte' || k === 'mv') return;
    const yb = (f) => y0 + gh + (f - 1) * fh;
    if (k === 'europa') {
      balcon(E, lote, poly, nf, yb(1) + 0.1, { d: 0.95, slab: V3.tint('piedra', 0.05), railC: col(0x23272c), seg: 0.55 });
      if (pisos >= 4) balcon(E, lote, poly, nf, yb(pisos - 1) + 0.1, { d: 0.8, slab: V3.tint('piedra', 0.0), railC: col(0x23272c), seg: 0.5 });
      for (let f = 2; f < pisos - 1; f += 2) balcon(E, lote, poly, nf, yb(f), { d: 0.35, slab: V3.tint('piedra', 0.12), railC: col(0x23272c), seg: 0.3 });
    } else if (k === 'caribe') {
      arcada(E, lote, poly, nf, y0, gh, { d: 2.3, slab: V3.tint('piedra', 0.2), col: col(0xf4f0e6) });
      for (let f = 1; f < pisos; f++) balcon(E, lote, poly, nf, yb(f), { d: 1.15, slab: col(0xf4f0e6), railC: R() < 2 ? col(0xf4f0e6) : col(0xffffff), seg: 0.85 });
      /* cisternas y parasol de azotea */
      for (let q = 0; q < 2; q++) { const p = poly[Math.min(poly.length - 1, 2 + q * 2)], c = [p[0] * 0.8 + lote.cx * 0.2, p[1] * 0.8 + lote.cz * 0.2]; if (plana && V3.insidePoly(poly, c[0], c[1])) E.cyl(c[0], y1, c[1], 1.1, 1.8, col(0x2f4a6b)); }
    } else if (k === 'asia') {
      for (let f = 1; f < pisos; f++) balcon(E, lote, poly, nf, yb(f), { d: 0.95, slab: V3.tint('concreto', 0.05), railC: col(0x8a9399), seg: 0.55, ac: true });
      /* carteles verticales de comercio y marquesina */
      const cols = [0xd62e2e, 0xf0b11d, 0x2f8a5a, 0x2f62b8, 0xe0e0e0], mb = E.mb('plain');
      for (let i = 0; i < nf - 1; i++) { const a = poly[i], b = poly[i + 1], x = exterior(lote, a, b); if (x.l < 6) continue; const q = Math.max(1, Math.floor(x.l / 7));
        for (let m = 0; m < q; m++) { const t = (m + 0.5) / q, c = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], h = 3 + R() * 3, yy = y0 + gh - 0.2, w = 0.5, p = (u, d, y2) => [c[0] + x.dx * u + x.nx * d, y2, c[1] + x.dz * u + x.nz * d], cc = col(pick(R, cols));
          mb.quad(p(-w, 0.9, yy), p(w, 0.9, yy), p(w, 0.9, yy + h), p(-w, 0.9, yy + h), cc, 1, 1); mb.quad(p(w, 0.9, yy), p(w, 0.25, yy), p(w, 0.25, yy + h), p(w, 0.9, yy + h), cc, 1, 1); mb.quad(p(-w, 0.25, yy), p(-w, 0.9, yy), p(-w, 0.9, yy + h), p(-w, 0.25, yy + h), cc, 1, 1); } }
      const c = [lote.cx, lote.cz]; if (V3.insidePoly(poly, c[0], c[1])) { E.box([[c[0] - 2, c[1] - 1.2], [c[0] + 2, c[1] - 1.2], [c[0] + 2, c[1] + 1.2], [c[0] - 2, c[1] + 1.2]], y1, y1 + 2.6, V3.tint('concreto', -0.05)); E.cyl(c[0] + 3, y1, c[1], 0.12, 7, V3.col('metal')); }
    }
  }

  const COCHES = [0xb3392e, 0x2f62b8, 0xd8d8d2, 0x2a2d31, 0x6f757c, 0xe0b82e, 0x2f8a5a];
  function coche(E, x, z, tx, tz, nx, nz, c) { /* el generador solo reserva la plaza de estacionamiento; los autos los pone la simulación después */
    (E.info.plazas = E.info.plazas || []).push({ x, z, tx, tz, nx, nz });
  }
  /* estacionamiento a nivel en el patio trasero de un bloque (asfalto + rayas + autos) */
  function parkingBloque(E, lote, poly, nf, db, R, lleno) {
    if (PARQ === 1 || PARQ === 3) return; if (PARQ === 2) lleno = 0.85;
    const Mz = V3.Manzanas, dfull = Math.min(lote.d - 0.8, db + 20); if (dfull - db < 6) return;
    const full = suelo(lote, dfull, 0.3) || fondoDe(lote, dfull, 0.3).poly;
    E.flat(full, E.y0 + 0.07, V3.col('asfalto'));
    const mb = E.mb('plain'), nM = lote.nM, tM = lote.tM, f = lote.front; let nc = 0;
    for (let i = 0; i < f.length - 1; i++) { const a = f[i], b = f[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); const k = Math.floor(L / 2.6);
      for (let q = 0; q < k; q++) { const t = (q + 0.5) / k, bx = a[0] + (b[0] - a[0]) * t, bz = a[1] + (b[1] - a[1]) * t; const px = bx + nM[0] * (db + 3.4), pz = bz + nM[1] * (db + 3.4); if (!V3.insidePoly(full, px, pz) || V3.insidePoly(poly, px, pz)) continue;
        const ex = px + nM[0] * 2.2, ez = pz + nM[1] * 2.2; if (!V3.insidePoly(full, ex, ez)) continue; nc++;
        const dx = (b[0] - a[0]) / (L || 1), dz = (b[1] - a[1]) / (L || 1);
        mb.quad([px - dx * 1.3, E.y0 + 0.09, pz - dz * 1.3], [px - dx * 1.3 + nM[0] * 4.4, E.y0 + 0.09, pz - dz * 1.3 + nM[1] * 4.4], [px - dx * 1.3 + nM[0] * 4.4 + dx * 0.1, E.y0 + 0.09, pz - dz * 1.3 + nM[1] * 4.4 + dz * 0.1], [px - dx * 1.3 + dx * 0.1, E.y0 + 0.09, pz - dz * 1.3 + dz * 0.1], V3.col('lineaBlanca'), 1, 1);
        if (R() < (lleno || 0.55)) coche(E, px + nM[0] * 0.4, pz + nM[1] * 0.4, dx, dz, nM[0], nM[1], col(pick(R, COCHES))); } }
    E.info.parking = (E.info.parking || '') + 'nivel:' + nc;
    if (nc) { /* el patio trasero necesita entrada: portón de garaje en la fachada (pasaje hasta el patio) y rampa hasta la calle (la dibuja suelos.js) */
      let best = -1, bl = 0; for (let i = 0; i < nf - 1; i++) { const l = Math.hypot(poly[i + 1][0] - poly[i][0], poly[i + 1][1] - poly[i][1]); if (l > bl) { bl = l; best = i; } }
      if (best >= 0 && !E.door(poly, best, bl > 14 ? 0.86 : 0.5, { w: 3.6, h: 2.7, garaje: true, nf, auto: true })) E.info.parking = 'nivel:0'; }
  }
  /* acceso a sótano: boca de garaje en la fachada (para densidad alta) */
  function garajeSub(E, lote, poly, nf, R) {
    let best = -1, bl = 0; for (let i = 0; i < nf - 1; i++) { const l = Math.hypot(poly[i + 1][0] - poly[i][0], poly[i + 1][1] - poly[i][1]); if (l > bl) { bl = l; best = i; } }
    if (best < 0) return;
    const c = E.door(poly, best, bl > 12 ? 0.82 : 0.5, { w: 4.4, h: 2.7, garaje: true, nf, auto: true }); if (c) E.info.parking = (E.info.parking || '') + ' subsuelo';
  }
  const ctr0 = (poly) => { let x = 0, z = 0; for (const p of poly) { x += p[0]; z += p[1]; } return [x / poly.length, z / poly.length]; };
  function perimetral(E, lote, R, o) {
    o = { fh: 3.4, gh: 4, pisos: 3, prof: 15, ...o }; /* valores por defecto: nunca NaN */
    const Mz = V3.Manzanas; const db = Math.min(lote.d, o.podio ? o.prof : mide(lote, 4, o.prof));
    const fo = o.pie ? null : fondoDe(lote, db, 0.35), poly = o.pie ? o.pie.poly : fo.poly;
    const nf = o.pie ? o.pie.nf : fo.nf, front = (i) => i < nf - 1, y0 = E.y0;
    const pisos = o.podio ? Math.max(2, Math.min(PMAX || 99, Math.round(Math.max(1, o.pisos * Math.min(KP, 1.5)) * V3.ESTILO.pisosK))) /* el basamento no sube con los pisos mínimos del lote: eso es de la torre */ : PX(Math.max(2, Math.round(PK(o.pisos) * V3.ESTILO.pisosK)) + (lote.esq ? 1 : 0)), gh = KEY === 'caribe' ? Math.max(o.gh, 4.2) : o.gh, yG = y0 + gh;
    /* coronación (deja de ser una caja): ático retranqueado, cuerpos de distinta altura, tejado inclinado o cubierta plana. RNG propio: no altera el resto del edificio */
    const Rc = V3.rng((lote.semilla | 0) + 557), vc = Rc(), cm = MV && MV.corona ? MV.corona[Math.min(MV.corona.length - 1, (vc * MV.corona.length) | 0)] : null, euro = KEY === 'europa' || cm === 'mansarda', AP = Math.abs(V3.polyArea(poly));
    let corona = euro ? 'mansarda' : pisos >= 4 && vc < 0.36 ? 'atico' : pisos >= 4 && vc < 0.62 ? 'cuerpos' : pisos <= 6 && lote.zona !== 2 && vc < 0.92 ? 'tejado' : pisos >= 4 ? 'atico' : pisos === 3 && vc < 0.5 ? 'cuerpos' : 'plano', ex = 0, sup = null;
    if (o.podio) corona = 'plano'; else if (cm) corona = (cm === 'atico' || cm === 'cuerpos') && pisos < 3 ? (MV.plano ? 'plano' : 'tejado') : cm; if (corona === 'tejado' && pisos > 9) corona = 'atico';
    if (corona === 'atico') { sup = inset(poly, 2.3) || inset(poly, 1.6); if (sup) ex = pisos >= 7 ? 2 : 1; else corona = 'cuerpos'; }
    if (corona === 'cuerpos') { const dt = [lote.tM[0], lote.tM[1]], pr = poly.map((p) => p[0] * dt[0] + p[1] * dt[1]), lo = Math.min(...pr), hi = Math.max(...pr), s0 = 0.38 + Rc() * 0.24, sg = Rc() < 0.5 ? 1 : -1; sup = hi - lo > 11 ? recorte(poly, [dt[0] * sg, dt[1] * sg], sg > 0 ? lo + (hi - lo) * s0 : -(lo + (hi - lo) * s0)) : null; if (sup) ex = pisos >= 5 && Rc() < 0.6 ? 2 : 1; else corona = lote.zona === 2 || pisos > 6 || (MV && MV.plano) ? 'plano' : 'tejado'; }
    const y1 = y0 + gh + (pisos - 1 - ex) * o.fh;
    const fac = o.fac, tint = o.tint;
    /* planta baja en piedra en la fachada; resto de paredes con la fachada principal */
    E.facade(poly, y0, y1, fac, tint, o.fh, (i) => !front(i) && !(o.pie && o.pie.ciega(i)));
    if (o.pie) { const ym = Math.min(y1, yG + (o.podio ? 6 : 4) * o.fh), cie = (i) => !front(i) && o.pie.ciega(i); E.facade(poly, y0, ym, V3.medianera(fac), V3.pared(fac, tint), o.fh, cie); if (y1 - ym > 1) E.facade(poly, ym, y1, fac, tint, o.fh, cie); } /* medianera: pared lisa contra el vecino; por encima de lo que él tapa, ventanas */
    const tienda = lote.zona === 2 || (lote.dens === 3 && R() < 0.6) || !!o.podio, local = (i) => { const a = poly[i], b = poly[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return tienda && L >= 7 && L / Math.max(1, Math.round(L / 22)) >= 9; };
    if (tienda) E.facade(poly, y0, yG, V3.medianera(fac), V3.pared(fac === 'vidrio' || fac === 'metal' ? 'concreto' : fac, tint).multiplyScalar(0.86), gh, (i) => front(i) && local(i));
    { const fb = o.facBase || (MV && MV.fac ? (MV.plano ? 'estuco' : fac) : 'piedra'); E.facade(poly, y0, yG, fb, o.tintBase || (MV && MV.fac ? tint : V3.tint('piedra', 0)), gh, (i) => front(i) && !local(i)); }
    { const k0 = E.rel.length; E.facade(poly, yG, y1, fac, tint, o.fh, front); for (let q = k0; q < E.rel.length; q++) { E.rel[q].calle = true; if (corona === 'tejado' || euro) E.rel[q].sinPretil = true; } }
    E.flat(poly, y1, E.techoC); E.base(poly, y0);
    /* portales de entrada en la fachada a la calle (uno por cada ~22 m) */
    const toldo = col(pick(R, [0x8f3a2e, 0x34506e, 0x35654a, 0xb5823e, 0x33373b]));
    for (let i = 0; i < nf - 1; i++) { const a = poly[i], b = poly[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 7) continue; const k = Math.max(1, Math.round(L / 22)), Ls = L / k;
      for (let q = 0; q < k; q++) {
        if (tienda && Ls >= 9) { /* portal de viviendas/oficinas a un lado y local comercial con escaparate al otro */
          E.door(poly, i, (q + 2.2 / Ls) / k, { w: 1.6, h: 2.6, vidrio: true, col: col(0x2b3a4a), marquesina: true, step: true, techo: V3.col('metal') });
          E.vitrina(poly, i, (q + 4.6 / Ls) / k, (q + (Ls - 1.2) / Ls) / k, { toldo });
        } else E.door(poly, i, (q + 0.5) / k, { w: 2.0, h: 2.7, vidrio: true, col: col(0x2b3a4a), marquesina: true, step: true, techo: V3.col('metal') });
      } }
    if (!E.info.puertas) { /* fachadas curvas o quebradas: puertas repartidas a lo largo de la polilínea del frente */
      let Lf = 0; for (let i = 0; i < nf - 1; i++) Lf += Math.hypot(poly[i + 1][0] - poly[i][0], poly[i + 1][1] - poly[i][1]);
      const k = Math.max(1, Math.round(Lf / 22)); let acc = 0, q = 0;
      for (let i = 0; i < nf - 1 && q < k; i++) { const l = Math.hypot(poly[i + 1][0] - poly[i][0], poly[i + 1][1] - poly[i][1]); if (acc + l >= ((q + 0.5) / k) * Lf) { E.door(poly, i, 0.5, { w: 2.0, h: 2.7, vidrio: true, col: col(0x2b3a4a), marquesina: true, step: true, techo: V3.col('metal'), nf }); q++; } acc += l; }
    }
    const cc = V3.tint('concreto', 0.12), mb = E.mb('plain'), n = poly.length;
    if (!euro && corona !== 'tejado') for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n]; mb.quad([a[0], y1, a[1]], [b[0], y1, b[1]], [b[0], y1 + 0.9, b[1]], [a[0], y1 + 0.9, a[1]], cc, 1, 1); }
    /* cornisa saliente en la fachada */
    if (KEY !== 'mv') for (let i = 0; i < nf - 1; i++) {
      const a = poly[i], b = poly[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; let nx = -dz / l, nz = dx / l; if (flip(poly)) { nx = -nx; nz = -nz; } if (!o.pie && !fo.corte && nx * lote.nM[0] + nz * lote.nM[1] > 0) { nx = -nx; nz = -nz; }
      const ao = [a[0] + nx * 0.5, a[1] + nz * 0.5], bo = [b[0] + nx * 0.5, b[1] + nz * 0.5], cr = V3.tint('piedra', 0.1);
      mb.quad([ao[0], y1 - 0.7, ao[1]], [bo[0], y1 - 0.7, bo[1]], [bo[0], y1 + 0.2, bo[1]], [ao[0], y1 + 0.2, ao[1]], cr, 1, 1);
      mb.quad([a[0], y1 + 0.2, a[1]], [b[0], y1 + 0.2, b[1]], [bo[0], y1 + 0.2, bo[1]], [ao[0], y1 + 0.2, ao[1]], cr, 1, 1);
      if (pisos >= 3) { const yb = y0 + gh + o.fh * 1; /* franja de balcones */ const ai = [a[0] + nx * 0.9, a[1] + nz * 0.9], bi = [b[0] + nx * 0.9, b[1] + nz * 0.9]; mb.quad([ai[0], yb - 0.3, ai[1]], [bi[0], yb - 0.3, bi[1]], [bi[0], yb, bi[1]], [ai[0], yb, ai[1]], cr, 1, 1); }
    }
    /* aleros solo hacia la calle y el fondo, nunca sobre el vecino */
    const lind = o.pie ? poly.map((a, i) => [a, poly[(i + 1) % n], !front(i) && o.pie.ciega(i)]).filter((q) => q[2]) : [], alero = o.pie ? (a, b) => { const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; return lind.some(([p, q]) => { const dx = q[0] - p[0], dz = q[1] - p[1], l = Math.hypot(dx, dz) || 1, t = ((m[0] - p[0]) * dx + (m[1] - p[1]) * dz) / l; return t > -0.3 && t < l + 0.3 && Math.abs((m[0] - p[0]) * dz - (m[1] - p[1]) * dx) / l < 0.8; }) ? 0 : 0.5; } : null;
    let inclinado = false, yT = y1; /* cota de la cubierta más alta */
    if (sup && ex) {
      yT = y1 + ex * o.fh; const facS = corona === 'atico' && Rc() < 0.45 ? 'vidrio' : fac, tS = facS === 'vidrio' ? col(0xa9cdee) : tint;
      if (Rc() < 0.4 && pisos <= 8 && lote.zona !== 2) { E.facade(sup, y1, yT, facS, tS, o.fh); yT += E.faldon(sup, yT, col(pick(Rc, V3.TEJAS)), 3, 0, alero); inclinado = true; }
      else E.block(sup, y1, yT, { fac: facS, tint: tS, floorH: o.fh, roof: V3.tint('concreto', -0.08) });
      if (corona === 'atico') { const g = inset(poly, 0.35); if (g) for (let i = 0; i < g.length; i++) { const c1 = g[i], q = [c1[0] * 0.93 + ctr0(poly)[0] * 0.07, c1[1] * 0.93 + ctr0(poly)[1] * 0.07]; if (i % 2 === 0 && V3.insidePoly(poly, q[0], q[1]) && !V3.insidePoly(sup, q[0], q[1])) { E.cyl(q[0], y1, q[1], 0.42, 0.6, col(0x8a6a4a)); E.dome(q[0], y1 + 0.55, q[1], 0.6, V3.col('hoja')); } } } /* jardineras de la terraza */
    } else if (corona === 'tejado') { yT = y1 + E.faldon(poly, y1, col(pick(Rc, V3.TEJAS)), 4.6, 0, alero); }
    /* azotea: equipos, tanque, torreta en esquina */
    const ctr = poly.reduce((s, p) => [s[0] + p[0] / poly.length, s[1] + p[1] / poly.length], [0, 0]);
    const eq = 1 + Math.floor(R() * 3); if (corona === 'plano' && !o.podio) E.azotea(poly, y1, { parapeto: false });
    if (!o.podio) for (let k = 0; k < eq; k++) { const px = ctr[0] + (R() - 0.5) * db * 0.5, pz = ctr[1] + (R() - 0.5) * db * 0.5; if (V3.insidePoly(poly, px, pz) && corona === 'plano') { R(); R(); } /* los equipos los pone E.azotea; aquí solo se gastan los mismos números para no cambiar el resto del edificio */ }
    if (pisos >= 7 && R() < 0.6 && corona !== 'tejado' && !inclinado && V3.insidePoly(sup || poly, ctr[0], ctr[1])) { const y1 = yT; E.cyl(ctr[0], y1, ctr[1], 1.6, 2.4, V3.col('tejaOscura')); E.cone(ctr[0], y1 + 2.4, ctr[1], 1.9, 1.2, V3.col('tejaGris')); }
    if (lote.esq && corona !== 'tejado') { const y1 = yT + 0.3; const mid = lote.front[(lote.front.length / 2) | 0]; const px = mid[0] + lote.nM[0] * 3, pz = mid[1] + lote.nM[1] * 3; E.cyl(px, y1, pz, 2.6, 2.2, cc); E.dome(px, y1 + 2.2, pz, 2.6, V3.col('tejaGris')); E.cone(px, y1 + 4.8, pz, 0.25, 2.5, V3.col('metal')); }
    if (PARQ === 3 || (PARQ === 0 && lote.dens >= 3)) garajeSub(E, lote, poly, nf, R); else if (PARQ === 2 || (PARQ === 0 && lote.dens === 2)) parkingBloque(E, lote, poly, nf, db, R, 0.55);
    if (euro && !o.podio) mansarda(E, lote, poly, nf, y1, R, V3.tint('tejaGris', -0.3));
    decorarBloque(E, lote, poly, nf, y0, gh, y1, pisos - ex, o.fh, R, corona === 'plano' && !o.podio);
    if (KEY === 'norte' && lote.zona !== 2 && !o.podio && pisos - ex >= 3 && Rc() < 0.65) for (let k = 1; k < pisos - ex; k++) balcon(E, lote, poly, nf, y0 + gh + (k - 1) * o.fh + 0.1, { d: 1.1, slab: V3.tint('concreto', 0.15), railC: col(0x4a525a), seg: 0.42 });
    E.info.h = yT - y0 + (euro && !o.podio ? 2.9 : 0); E.info.area = lote.area;
    return { huella: Math.abs(V3.polyArea(poly)), pisos };
  }
  function torre(E, lote, R, o) { /* planta en cruz con retranqueo, rodeada de verde */
    const f = frameOf(lote), y0 = E.y0, W = f.u1 - f.u0, uc = (f.u0 + f.u1) / 2;
    const dv0 = Math.max(f.v0, 0) + 5, tam = Math.min(W - 6, (f.v1 - dv0) - 3, o.ancho);
    if (tam < 9) return perimetral(E, lote, R, { ...o, prof: 12, pisos: Math.min(o.pisos, 8) });
    const h = PK(o.pisos) * o.fh, tint = o.tint, vc = dv0 + tam / 2, a = tam / 2, b = tam * 0.22;
    const arms = [f.rect(uc - a, uc + a, vc - b, vc + b), f.rect(uc - b, uc + b, vc - a, vc + a)];
    const cross = [[-b, -a], [b, -a], [b, -b], [a, -b], [a, b], [b, b], [b, a], [-b, a], [-b, b], [-a, b], [-a, -b], [-b, -b]].map(([u, v]) => f.P(uc + u, vc + v));
    if (!inside(lote.poly, cross)) return perimetral(E, lote, R, { ...o, prof: 12, pisos: Math.min(o.pisos, 8) });
    E.block(cross, y0, y0 + h, { fac: o.fac, tint, floorH: o.fh, roof: V3.tint('concreto', 0.0) }); E.base(cross, y0);
    const rc = f.P(uc, vc);
    E.cyl(rc[0], y0 + h, rc[1], 2.2, 3.2, V3.col('metal')); E.dome(rc[0], y0 + h + 3.2, rc[1], 2.2, V3.col('tejaGris'));
    /* podio bajo y árboles */
    const pod = f.rect(uc - a - 1.5, uc + a + 1.5, vc - b - 1, vc + b + 1, 0);
    E.block(pod, y0, y0 + 4, { fac: 'concreto', tint: WHITE, floorH: 4, roof: V3.tint('concreto', 0.05) });
    E.door(pod, 0, 0.5, { w: 3.0, h: 3.2, vidrio: true, col: col(0x2b3a4a), marquesina: true, techo: V3.col('metal') });
    E.door(pod, 0, 0.9, { w: 3.6, h: 2.7, garaje: true }); E.info.parking = 'subsuelo';
    for (let k = 0; k < 6; k++) { const p = f.P(f.u0 + 3 + R() * (W - 6), dv0 + R() * (f.v1 - dv0)); if (V3.insidePoly(lote.poly, p[0], p[1]) && !V3.insidePoly(cross, p[0], p[1])) E.tree(p[0], p[1]); }
    E.info.h = h; return { huella: tam * tam * 0.55, pisos: PK(o.pisos) };
  }
  function torreVidrio(E, lote, R, o) {
    const f = frameOf(lote), y0 = E.y0, W = f.u1 - f.u0, uc = (f.u0 + f.u1) / 2, dv0 = Math.max(f.v0, 0) + 2;
    const D = f.v1 - dv0 - 2, w1 = Math.min(W - 3, mide(lote, 2, 40)), d1 = Math.min(D, mide(lote, 4, 30));
    if (w1 < 10 || d1 < 10) return perimetral(E, lote, R, { ...o, prof: 14, pisos: Math.min(o.pisos, 9) });
    const vc = dv0 + d1 / 2;
    const base = f.rect(uc - w1 / 2, uc + w1 / 2, vc - d1 / 2, vc + d1 / 2);
    if (!inside(lote.poly, base)) return perimetral(E, lote, R, { ...o, prof: 14, pisos: Math.min(o.pisos, 9) });
    const pod = 3 * 4.2; E.block(base, y0, y0 + pod, { fac: 'piedra', tint: WHITE, floorH: 4.2, roof: V3.tint('concreto', 0.05) }); E.base(base, y0);
    E.door(base, 0, 0.5, { w: 3.4, h: 3.4, vidrio: true, col: col(0x2b3a4a), marquesina: true, techo: V3.col('metal') });
    E.door(base, 0, 0.88, { w: 3.8, h: 2.7, garaje: true }); E.info.parking = 'subsuelo';
    let y = y0 + pod, w = w1 * 0.78, d = d1 * 0.78, fh = 3.7; const tint = o.tint; let pisos = PK(o.pisos) - 3, h = y; const tiers = pisos > 16 ? 3 : 2;
    for (let t = 0; t < tiers; t++) { const np = t === tiers - 1 ? pisos - Math.floor(pisos / tiers) * (tiers - 1) : Math.floor(pisos / tiers); const rc = f.rect(uc - w / 2, uc + w / 2, vc - d / 2, vc + d / 2); E.block(rc, y, y + np * fh, { fac: o.fac, tint, floorH: fh, roof: V3.tint('metal', -0.1) }); y += np * fh; w *= 0.78; d *= 0.78; }
    const c = f.P(uc, vc); E.box([[c[0] - 2.5, c[1] - 2.5], [c[0] + 2.5, c[1] - 2.5], [c[0] + 2.5, c[1] + 2.5], [c[0] - 2.5, c[1] + 2.5]], y, y + 3, V3.col('metal'));
    if (R() < 0.5) { E.cyl(c[0], y + 3, c[1], 0.3, 14, V3.col('lineaBlanca')); }
    E.info.h = y - y0; return { huella: w1 * d1 * 0.6, pisos: PK(o.pisos) };
  }

  /* ---------- rascacielos y torres de alta densidad: varias tipologías ---------- */
  function altaGeo(lote) {
    const f = frameOf(lote), W = f.u1 - f.u0, uc = (f.u0 + f.u1) / 2, dv0 = Math.max(f.v0, 0) + 4.5, D = f.v1 - dv0 - 2;
    const rot = (pts, cu, cv, a) => pts.map(([u, v]) => { const du = u - cu, dv = v - cv; return f.P(cu + du * Math.cos(a) - dv * Math.sin(a), cv + du * Math.sin(a) + dv * Math.cos(a)); });
    const boxP = (cu, cv, w, d, a) => rot([[cu - w / 2, cv - d / 2], [cu + w / 2, cv - d / 2], [cu + w / 2, cv + d / 2], [cu - w / 2, cv + d / 2]], cu, cv, a || 0);
    const ngon = (cu, cv, r, n, a0) => Array.from({ length: n }, (_, i) => f.P(cu + Math.cos((a0 || 0) + (i * 2 * Math.PI) / n) * r, cv + Math.sin((a0 || 0) + (i * 2 * Math.PI) / n) * r));
    return { f, W, uc, dv0, D, rot, boxP, ngon };
  }
  /* puerta principal en la arista más cercana a la calle + boca de garaje subterráneo */
  function accesos(E, lote, poly, f, o) {
    const n = poly.length; let best = 0, bv = 1e9;
    for (let i = 0; i < n; i++) { const a = poly[i], b = poly[(i + 1) % n], mv = ((a[0] + b[0]) / 2 - f.m[0]) * f.n[0] + ((a[1] + b[1]) / 2 - f.m[1]) * f.n[1]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 2.5 && mv < bv) { bv = mv; best = i; } }
    E.door(poly, best, 0.5, { w: o.w || 3.0, h: o.h || 3.2, vidrio: true, col: col(0x2b3a4a), marquesina: true, techo: V3.col('metal') });
    for (let k = 1; k <= 2; k++) { const j = (best + k) % n; if (E.door(poly, j, 0.5, { w: 3.4, h: 2.7, garaje: true })) { E.info.parking = 'subsuelo'; break; } }
    if (!E.info.puertas) E.door(poly, best, 0.5, { w: 1.6, h: 2.4, vidrio: true, col: col(0x2b3a4a) });
  }
  function arbolesAlrededor(E, lote, f, poly, R, n) { n = Math.round(n * (VERDE ? V3.REGLAS.verde[VERDE][1] : SOCIO === 3 ? 1.8 : SOCIO === 1 ? 0.5 : 1)); for (let k = 0; k < n; k++) { const p = f.P(f.u0 + 3 + R() * (f.u1 - f.u0 - 6), Math.max(f.v0, 0) + 2 + R() * (f.v1 - 4)); if (V3.insidePoly(lote.poly, p[0], p[1]) && !V3.insidePoly(poly, p[0], p[1])) E.tree(p[0], p[1]); } }
  const ALTAS = {
    /* supertorre: podio de 4 pisos, fuste de vidrio con retranqueos escalonados y remate de antena (desde ~45 pisos; si el lote no cabe, prueba otra tipología) */
    supertorre(E, lote, R, o, G) {
      const { f, W, uc, dv0, D } = G, y0 = E.y0, fhP = 4.4, fh = 3.9; let np = PK(o.pisos); if (np < 24) return null;
      const w1 = Math.min(W - 5, 22 + Math.sqrt(np) * 3.2), d1 = Math.min(D - 4, 20 + Math.sqrt(np) * 2.6); if (w1 < 12 || d1 < 12) return null;
      np = Math.max(24, Math.min(np, Math.round(15 * Math.min(w1, d1) / fh))); /* esbeltez: como mucho 15 veces más alta que ancha */
      const vc = dv0 + d1 / 2 + 1, base = f.rect(uc - w1 / 2, uc + w1 / 2, vc - d1 / 2, vc + d1 / 2); if (!inside(lote.poly, base)) return null;
      const pod = 4 * fhP; E.block(base, y0, y0 + pod, { fac: 'piedra', tint: WHITE, floorH: fhP, roof: V3.tint('concreto', 0.05) }); E.base(base, y0);
      let y = y0 + pod; const rest = np - 4, tiers = rest > 90 ? 6 : rest > 60 ? 5 : rest > 36 ? 4 : 3, rep = [0.3, 0.24, 0.19, 0.14, 0.09, 0.04].slice(0, tiers), sr = rep.reduce((a, b) => a + b, 0), esc = [0.82, 0.72, 0.62, 0.5, 0.4, 0.3]; let w = w1 * 0.9, d = d1 * 0.9, left = rest, last = null;
      for (let t = 0; t < tiers; t++) {
        const n = t === tiers - 1 ? left : Math.max(3, Math.round(rest * rep[t] / sr)); left -= n; const ww = w * (t ? 0.88 : 1), dd = d * (t ? 0.88 : 1), du = t ? (R() - 0.5) * (w - ww) * 0.8 : 0, dw = t ? (R() - 0.5) * (d - dd) * 0.8 : 0;
        const rc = f.rect(uc + du - ww / 2, uc + du + ww / 2, vc + dw - dd / 2, vc + dw + dd / 2); E.block(rc, y, y + n * fh, { fac: o.fac, tint: o.tint, floorH: fh, roof: V3.tint('metal', -0.1), parapeto: false }); y += n * fh; w = ww; d = dd; last = [uc + du, vc + dw, ww, dd];
        if (t < tiers - 1) E.box(f.rect(uc + du - ww / 2 - 0.4, uc + du + ww / 2 + 0.4, vc + dw - dd / 2 - 0.4, vc + dw + dd / 2 + 0.4), y - 0.5, y + 0.4, V3.col('metal'));
      }
      /* remate: caja de máquinas, cuerpo estrecho y antena roja y blanca */
      const c = f.P(last[0], last[1]); E.box(f.rect(last[0] - last[2] * 0.3, last[0] + last[2] * 0.3, last[1] - last[3] * 0.3, last[1] + last[3] * 0.3), y, y + 7, V3.col('metal'));
      const H = Math.max(14, (y - y0) * 0.1); E.cyl(c[0], y + 7, c[1], 0.9, H * 0.55, V3.col('lineaBlanca')); E.cyl(c[0], y + 7 + H * 0.55, c[1], 0.45, H * 0.45, col(0xc4201a));
      accesos(E, lote, base, f, { w: 4.2 }); arbolesAlrededor(E, lote, f, base, R, 5); E.info.h = y - y0 + 7 + H; return { huella: w1 * d1 * 0.8, pisos: np };
    },
    cilindrica(E, lote, R, o, G) {
      const { f, W, uc, dv0, D } = G, r = Math.min(W / 2 - 3.5, D / 2 - 2, 9 + R() * 4); if (r < 4.6) return null;
      const cv = dv0 + r + 1, n = 16, pod = G.ngon(uc, cv, r + 2.2, n), body = G.ngon(uc, cv, r, n);
      if (!inside(lote.poly, pod)) return null;
      const h = PK(o.pisos) * o.fh, y0 = E.y0;
      E.block(pod, y0, y0 + 4.2, { fac: 'concreto', tint: WHITE, floorH: 4.2, roof: V3.tint('concreto', 0.05) });
      E.block(body, y0 + 4.2, y0 + h, { fac: o.fac, tint: o.tint, floorH: o.fh, roof: V3.tint('metal', -0.1), parapeto: false });
      const c = f.P(uc, cv); for (let y = y0 + 4.2 + o.fh * 3; y < y0 + h - 3; y += o.fh * 4) E.cyl(c[0], y, c[1], r + 0.9, 0.22, V3.tint('concreto', 0.15));
      if (R() < 0.35) { E.dome(c[0], y0 + h, c[1], r * 0.8, V3.col('tejaGris')); E.cyl(c[0], y0 + h + r * 0.7, c[1], 0.25, 9, V3.col('lineaBlanca')); } else { /* remate plano: anillo de vidrio retirado y cubierta técnica */ E.block(G.ngon(uc, cv, r * 0.78, n), y0 + h, y0 + h + 4.2, { fac: 'vidrio', tint: col(0xa9cdee), floorH: 4.2, azotea: false }); E.cyl(c[0], y0 + h + 4.2, c[1], r * 0.9, 0.35, V3.tint('concreto', 0.15)); E.cyl(c[0], y0 + h + 4.5, c[1], r * 0.4, 2.2, V3.tint('metal', -0.15)); }
      accesos(E, lote, pod, f, {}); arbolesAlrededor(E, lote, f, pod, R, 5); E.info.h = h + 9; return { huella: Math.PI * r * r * 0.9, pisos: PK(o.pisos) };
    },
    octogonal(E, lote, R, o, G) {
      const { f, W, uc, dv0, D } = G, r = Math.min(W / 2 - 3, D / 2 - 2, 10 + R() * 3); if (r < 5) return null;
      const cv = dv0 + r + 1, body = G.ngon(uc, cv, r, 8, Math.PI / 8), top = G.ngon(uc, cv, r * 0.62, 8, Math.PI / 8); if (!inside(lote.poly, body)) return null;
      const h = PK(o.pisos) * o.fh, y0 = E.y0, h2 = h * 0.8;
      E.block(body, y0, y0 + h2, { fac: o.fac, tint: o.tint, floorH: o.fh, roof: V3.tint('concreto', 0), parapeto: false });
      E.block(top, y0 + h2, y0 + h, { fac: o.fac, tint: o.tint, floorH: o.fh, roof: V3.tint('metal', -0.1) });
      const c = f.P(uc, cv); E.cone(c[0], y0 + h, c[1], r * 0.34, 6, V3.col('tejaOscura')); accesos(E, lote, body, f, {}); arbolesAlrededor(E, lote, f, body, R, 6); E.info.h = h + 6; return { huella: r * r * 2.6, pisos: PK(o.pisos) };
    },
    losa(E, lote, R, o, G) {
      const { f, W, uc, dv0, D } = G, w = Math.min(W - 5, 44 + R() * 14), d = Math.min(D - 4, 13 + R() * 3); if (w < 13 || d < 9) return null;
      const cv = dv0 + d / 2 + 1, y0 = E.y0, h = PK(o.pisos) * o.fh, body = G.boxP(uc, cv, w, d); if (!inside(lote.poly, body)) return null;
      const wA = w * (0.55 + R() * 0.15), bodyA = G.boxP(uc - w / 2 + wA / 2, cv, wA, d), bodyB = G.boxP(uc + w / 2 - (w - wA) / 2, cv, w - wA, d);
      E.block(bodyA, y0, y0 + h, { fac: o.fac, tint: o.tint, floorH: o.fh, roof: V3.tint('concreto', 0) });
      E.block(bodyB, y0, y0 + h * 0.62, { fac: o.fac, tint: V3.PINTURAS[o.fac] ? col(pick(R, V3.PINTURAS[o.fac])) : o.tint, floorH: o.fh, roof: V3.tint('concreto', 0) });
      { const at = inset(bodyA, 1.7), at2 = inset(bodyB, 1.7); if (at) E.block(at, y0 + h, y0 + h + 2 * o.fh, { fac: 'vidrio', tint: col(0xa9cdee), floorH: o.fh, roof: V3.tint('concreto', 0) }); if (at2) E.block(at2, y0 + h * 0.62, y0 + h * 0.62 + o.fh, { fac: 'vidrio', tint: col(0xa9cdee), floorH: o.fh, roof: V3.tint('concreto', 0) }); }
      const core = G.boxP(uc - w / 2 + wA - 2.2, cv, 4.4, d * 0.6); E.box(core, y0 + h, y0 + h + 3.2, V3.tint('concreto', -0.1));
      const pod = G.boxP(uc, cv - d / 2 - 1.2, w + 3, 6); if (inside(lote.poly, pod)) E.block(pod, y0, y0 + 4, { fac: 'concreto', tint: WHITE, floorH: 4, roof: V3.tint('concreto', 0.05) });
      accesos(E, lote, bodyA, f, {}); arbolesAlrededor(E, lote, f, body, R, 6); E.info.h = h + 3.2; return { huella: w * d, pisos: PK(o.pisos) };
    },
    gemelas(E, lote, R, o, G) {
      const { f, W, uc, dv0, D } = G, tw = Math.min(14, (W - 8) / 2.3), td = Math.min(14, D - 4); if (tw < 5.5 || td < 7) return null;
      const cv = dv0 + td / 2 + 1, y0 = E.y0, gap = Math.max(5, Math.min(12, W - 2 * tw - 6)), cuA = uc - (tw + gap) / 2, cuB = uc + (tw + gap) / 2, A = G.boxP(cuA, cv, tw, td), B = G.boxP(cuB, cv, tw, td);
      if (!inside(lote.poly, A) || !inside(lote.poly, B)) return null;
      const hA = PK(o.pisos) * o.fh, hB = hA * (0.82 + R() * 0.12), pod = G.boxP(uc, cv, 2 * tw + gap + 3, td + 3), pc = Math.floor(PK(o.pisos) * 0.72);
      const yp = inside(lote.poly, pod) ? y0 + 4.5 : y0; /* sin sitio para el basamento, las torres arrancan del suelo */ if (yp > y0) E.block(pod, y0, y0 + 4.5, { fac: 'concreto', tint: WHITE, floorH: 4.5, roof: V3.tint('concreto', 0.05) });
      E.block(A, yp, y0 + hA, { fac: o.fac, tint: o.tint, floorH: o.fh, roof: V3.tint('metal', -0.1) });
      E.block(B, yp, y0 + hB, { fac: o.fac, tint: o.tint, floorH: o.fh, roof: V3.tint('metal', -0.1) });
      E.box(G.boxP(uc, cv, gap + 1, 5), y0 + pc * o.fh, y0 + pc * o.fh + 6, V3.tint('metal', -0.05)); /* pasarela entre torres */
      accesos(E, lote, pod, f, { w: 3.6 }); arbolesAlrededor(E, lote, f, pod, R, 4); E.info.h = hA; return { huella: tw * td * 2 * 0.9, pisos: PK(o.pisos) };
    },
    trebol(E, lote, R, o, G) {
      const { f, W, uc, dv0, D } = G, L = Math.min(W - 4, D - 2, 30), wing = Math.max(6, Math.min(9.5, L * 0.32)); if (L < 13) return null;
      const cv = dv0 + L / 2 + 1, y0 = E.y0, h = PK(o.pisos) * o.fh, a0 = R() * 0.6, wings = [];
      for (let k = 0; k < 3; k++) { const a = a0 + k * 2.0944; wings.push(G.rot([[uc, cv - wing / 2], [uc + L / 2, cv - wing / 2], [uc + L / 2, cv + wing / 2], [uc, cv + wing / 2]], uc, cv, a)); }
      if (!wings.every((w) => inside(lote.poly, w))) return null;
      wings.forEach((w, k) => E.block(w, y0, y0 + h * (k === 0 ? 1 : 0.86), { fac: o.fac, tint: o.tint, floorH: o.fh, roof: V3.tint('concreto', 0) }));
      const c = G.ngon(uc, cv, wing * 0.7, 10); E.block(c, y0, y0 + h + 3, { fac: o.fac, tint: o.tint, floorH: o.fh, roof: V3.tint('metal', -0.1), parapeto: false });
      accesos(E, lote, wings[0], f, {}); arbolesAlrededor(E, lote, f, c, R, 5); E.info.h = h + 3; return { huella: L * wing * 2.2, pisos: PK(o.pisos) };
    },
    ushape(E, lote, R, o, G) { /* bloque en U alrededor de un patio */
      const { f, W, uc, dv0, D } = G, w = Math.min(W - 4, mide(lote, 2, 40)), d = Math.min(D - 3, mide(lote, 4, 30)); if (w < 17 || d < 14) return null;
      const cv = dv0 + d / 2 + 1, t = Math.max(6, Math.min(10, w * 0.3)), y0 = E.y0, h = PK(o.pisos) * o.fh, u0 = uc - w / 2, u1 = uc + w / 2, v0 = cv - d / 2, v1 = cv + d / 2;
      const P = (u, v) => f.P(u, v), poly = [P(u0, v0), P(u1, v0), P(u1, v1), P(u1 - t, v1), P(u1 - t, v0 + t), P(u0 + t, v0 + t), P(u0 + t, v1), P(u0, v1)];
      if (!inside(lote.poly, poly)) return null;
      E.block(poly, y0, y0 + h, { fac: o.fac, tint: o.tint, floorH: o.fh, roof: V3.tint('concreto', 0) });
      E.flat([P(u0 + t, v0 + t), P(u1 - t, v0 + t), P(u1 - t, v1), P(u0 + t, v1)], y0 + 0.08, V3.tint('hojaClara', -0.2));
      for (let k = 0; k < 5; k++) { const p = P(u0 + t + 2 + R() * (w - 2 * t - 4), v0 + t + 2 + R() * (d - t - 4)); E.tree(p[0], p[1]); }
      accesos(E, lote, poly, f, { w: 3.2 }); E.info.h = h; return { huella: w * d - (w - 2 * t) * (d - t), pisos: PK(o.pisos) };
    },
    escalonada(E, lote, R, o, G) { /* art déco: cuerpos que se retranquean y rematan en aguja */
      const { f, W, uc, dv0, D } = G, w0 = Math.min(W - 5, D - 3, 34), d0 = Math.min(w0, D - 3); if (w0 < 12) return null;
      const cv = dv0 + d0 / 2 + 1, y0 = E.y0, base = G.boxP(uc, cv, w0, d0); if (!inside(lote.poly, base)) return null;
      const tiers = [1, 0.78, 0.58, 0.38], per = Math.max(2, Math.floor(PK(o.pisos) / tiers.length)); let y = y0;
      tiers.forEach((k, i) => { const p = G.boxP(uc, cv, w0 * k, d0 * k), fl = i === 0 ? per + 2 : per; E.block(p, y, y + fl * o.fh, { fac: o.fac, tint: o.tint, floorH: o.fh, roof: V3.tint('concreto', 0.05), parapeto: i < tiers.length - 1 }); y += fl * o.fh; });
      const c = f.P(uc, cv); E.cone(c[0], y, c[1], w0 * 0.12, 11, V3.col('metal'));
      accesos(E, lote, base, f, { w: 3.6 }); arbolesAlrededor(E, lote, f, base, R, 4); E.info.h = y - y0 + 11; return { huella: w0 * d0 * 0.6, pisos: tiers.length * per + 2 };
    },
    giro(E, lote, R, o, G) { /* torre que gira piso a piso */
      const { f, W, uc, dv0, D } = G, w = Math.min(W - 6, D - 3, 24, 16 + R() * 6); if (w < 9) return null;
      const cv = dv0 + w * 0.75 + 1, y0 = E.y0, dir = R() < 0.5 ? 1 : -1, step = 0.07 * dir; const ext = G.boxP(uc, cv, w * 1.42, w * 1.42); if (!inside(lote.poly, ext)) return null;
      const pod = G.boxP(uc, cv, w + 5, w + 5); E.block(pod, y0, y0 + 4.2, { fac: 'concreto', tint: WHITE, floorH: 4.2, roof: V3.tint('concreto', 0.05) });
      const g = 2, groups = Math.floor((PK(o.pisos) - 1) / g); let y = y0 + 4.2;
      for (let i = 0; i < groups; i++) { const k = 1 - 0.18 * (i / groups), p = G.boxP(uc, cv, w * k, w * k, i * step); E.block(p, y, y + g * o.fh, { fac: o.fac, tint: o.tint, floorH: o.fh, roof: V3.tint('metal', -0.1), parapeto: false }); y += g * o.fh; }
      E.box(G.boxP(uc, cv, w * 0.3, w * 0.3, groups * step), y, y + 4, V3.col('metal')); accesos(E, lote, pod, f, { w: 3.6 }); arbolesAlrededor(E, lote, f, ext, R, 5); E.info.h = y - y0 + 4; return { huella: w * w * 0.8, pisos: groups * g + 2 };
    },
    prisma(E, lote, R, o, G) { /* torre triangular tipo vela */
      const { f, W, uc, dv0, D } = G, r = Math.min(W / 2 - 3, D / 2 - 2, 13); if (r < 6) return null;
      const cv = dv0 + r + 1, tri = G.ngon(uc, cv, r, 3, -Math.PI / 6 + (R() < 0.5 ? Math.PI : 0)); if (!inside(lote.poly, tri)) return null;
      const y0 = E.y0, h = PK(o.pisos) * o.fh, tri2 = G.ngon(uc, cv, r * 0.7, 3, -Math.PI / 6 + 0); E.block(tri, y0, y0 + h * 0.82, { fac: o.fac, tint: o.tint, floorH: o.fh, roof: V3.tint('metal', -0.05), parapeto: false });
      E.block(tri.map((p, i) => { const c = f.P(uc, cv); return [c[0] + (p[0] - c[0]) * 0.72, c[1] + (p[1] - c[1]) * 0.72]; }), y0 + h * 0.82, y0 + h, { fac: o.fac, tint: o.tint, floorH: o.fh, roof: V3.tint('metal', -0.1) });
      accesos(E, lote, tri, f, { w: 3.0 }); arbolesAlrededor(E, lote, f, tri, R, 5); E.info.h = h; return { huella: r * r * 1.3, pisos: PK(o.pisos) };
    },
    chaflan(E, lote, R, o, G) { /* esquinas cortadas, nervios verticales de arriba abajo y corona calada */
      const { f, W, uc, dv0, D } = G, w = Math.min(W - 5, 27), d = Math.min(D - 3, 25); if (w < 12 || d < 12) return null;
      const cv = dv0 + d / 2 + 1, y0 = E.y0, h = PK(o.pisos) * o.fh, oct = (w2, d2, c) => [[-w2 + c, -d2], [w2 - c, -d2], [w2, -d2 + c], [w2, d2 - c], [w2 - c, d2], [-w2 + c, d2], [-w2, d2 - c], [-w2, -d2 + c]].map(([u, v]) => f.P(uc + u, cv + v)), c0 = Math.min(w, d) * 0.2, body = oct(w / 2, d / 2, c0); if (!inside(lote.poly, body)) return null;
      const hc = Math.min(h * 0.12, 11), y1 = y0 + h - hc, clara = V3.tint('piedra', 0.05), nerv = o.fac === 'vidrio' ? V3.tint('metal', 0.05) : clara, mb = E.mb('plain');
      E.block(body, y0, y1, { fac: o.fac, tint: o.tint, floorH: o.fh, azotea: false }); const top = oct(w / 2 - 2.2, d / 2 - 2.2, c0 * 0.8); E.block(top, y1, y0 + h, { fac: o.fac, tint: o.tint, floorH: o.fh });
      for (const s of [0, 2, 4, 6]) { const a = body[s], b = body[s + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(2, Math.round(L / 3.2)), tx = (b[0] - a[0]) / L, tz = (b[1] - a[1]) / L; let nx = -tz, nz = tx; const m = f.P(uc, cv); if ((a[0] - m[0]) * nx + (a[1] - m[1]) * nz < 0) { nx = -nx; nz = -nz; }
        for (let i = 0; i <= k; i++) { const u = L * i / k, p = (e, q) => [a[0] + tx * (u + e) + nx * q, a[1] + tz * (u + e) + nz * q]; E.box([p(-0.16, 0), p(0.16, 0), p(0.16, 0.55), p(-0.16, 0.55)], y0 + 5, y0 + h - 1.5, nerv); } }
      E.plainWalls(oct(w / 2 + 0.6, d / 2 + 0.6, c0), y0 + h - 2.3, y0 + h - 1.3, nerv); E.plainWalls(oct(w / 2 + 0.6, d / 2 + 0.6, c0), y0 + 4.6, y0 + 5.3, nerv);
      accesos(E, lote, body, f, { w: 3.6 }); arbolesAlrededor(E, lote, f, body, R, 4); E.info.h = h + 1; return { huella: w * d * 0.9, pisos: PK(o.pisos) };
    },
    jardines(E, lote, R, o, G) { /* bloques apilados y corridos, con terrazas plantadas en cada salto */
      const { f, W, uc, dv0, D } = G, w = Math.min(W - 6, 26), d = Math.min(D - 4, 24); if (w < 13 || d < 12) return null;
      const cv = dv0 + d / 2 + 1, y0 = E.y0, np = PK(o.pisos), k = np > 22 ? 5 : np > 12 ? 4 : 3, base = G.boxP(uc, cv, w, d); if (!inside(lote.poly, base)) return null;
      let y = y0, q = np; const alt = o.fac === 'vidrio' ? { fac: 'vidrio', tint: col(0x9fb4b8) } : { fac: 'vidrio', tint: col(0xa9cdee) };
      for (let i = 0; i < k; i++) { const n = i === k - 1 ? q : Math.max(2, Math.round(np / k + (R() - 0.5) * 2)); q -= n; if (n < 1) break; const e = 1 - 0.09 * i, ww = w * e * 0.86, dd = d * e * 0.86, su = (i % 2 ? 1 : -1) * w * 0.065, sv = (i % 3 === 1 ? 1 : -1) * d * 0.06, r = i ? G.boxP(uc + su, cv + sv, ww, dd) : base, yb = y + n * o.fh - 1.1;
        E.block(r, y, yb, { fac: o.fac, tint: o.tint, floorH: o.fh, azotea: i === k - 1 }); const g = inset(r, 0.9); if (g && i < k - 1) { E.facade(g, yb, yb + 1.1, alt.fac, alt.tint, o.fh); }
        if (i < k - 1) for (let t = 0; t < 4; t++) { const p = r[t], c = f.P(uc, cv), x = p[0] + (c[0] - p[0]) * 0.09, z = p[1] + (c[1] - p[1]) * 0.09; E.cyl(x, yb, z, 0.7, 0.6, V3.tint('concreto', -0.05)); E.dome(x, yb + 0.5, z, 1.0 + R() * 0.35, V3.tint('hoja', R() * 0.12)); }
        y = yb + (i < k - 1 ? 1.1 : 0); }
      accesos(E, lote, base, f, { w: 3.4 }); arbolesAlrededor(E, lote, f, base, R, 6); E.info.h = y - y0; return { huella: w * d * 0.72, pisos: np };
    },
    nucleo(E, lote, R, o, G) { /* prisma de vidrio apoyado en un núcleo macizo más alto, con vestíbulo de doble altura */
      const { f, W, uc, dv0, D } = G, w = Math.min(W - 5, 30), d = Math.min(D - 3, 22); if (w < 13 || d < 10) return null;
      const cv = dv0 + d / 2 + 1, y0 = E.y0, h = PK(o.pisos) * o.fh, sg = R() < 0.5 ? 1 : -1, wn = Math.max(4, w * 0.2), nuc = G.boxP(uc + sg * (w / 2 - wn / 2), cv, wn, d * 0.86), cu = G.boxP(uc - sg * wn / 2, cv, w - wn, d), todo = G.boxP(uc, cv, w, d); if (!inside(lote.poly, todo)) return null;
      const fk = pick(R, ['ladrillo', 'piedra', 'concreto']), tk = V3.pared(fk, col(pick(R, V3.PINTURAS[fk]))), hl = 7.2, lob = inset(cu, 1.6) || cu, fv = o.fac === 'ladrillo' || o.fac === 'estuco' || o.fac === 'piedra' ? o.fac : 'vidrio', tv = fv === o.fac ? o.tint : col(pick(R, V3.PINTURAS.vidrio));
      E.facade(nuc, y0, y0 + 7.2, V3.medianera(fk), tk, o.fh); E.facade(nuc, y0 + 7.2, y0 + h + 4.5, fk, col(0xffffff).lerp(tk, 0.35), o.fh); E.flat(nuc, y0 + h + 4.5, E.techoC); E.base(nuc, y0); E.facade(lob, y0, y0 + hl, 'vidrio', col(0xb8c8cc), hl); E.base(lob, y0);
      E.box(cu, y0 + hl, y0 + hl + 0.7, V3.tint('concreto', 0.1)); E.block(cu, y0 + hl + 0.7, y0 + h, { fac: fv, tint: tv, floorH: o.fh });
      for (const p of inset(cu, 0.5) || cu) E.cyl(p[0], y0, p[1], 0.35, hl, V3.tint('concreto', 0.15)); { const c = f.P(uc + sg * (w / 2 - wn / 2), cv); E.cyl(c[0], y0 + h + 4.5, c[1], 0.18, 10, V3.col('lineaBlanca')); }
      accesos(E, lote, lob, f, { w: 3.4 }); arbolesAlrededor(E, lote, f, todo, R, 4); E.info.h = h + 5; return { huella: w * d * 0.92, pisos: PK(o.pisos) };
    },
    curva(E, lote, R, o, G) { /* esquinas redondeadas y antepechos corridos en cada planta */
      const { f, W, uc, dv0, D } = G, w = Math.min(W - 5, 29), d = Math.min(D - 3, 21); if (w < 13 || d < 11) return null;
      const cv = dv0 + d / 2 + 1, y0 = E.y0, np = PK(o.pisos), h = np * o.fh, red = (w2, d2, r) => { const P = []; for (const [sx, sz, a0] of [[1, -1, -Math.PI / 2], [1, 1, 0], [-1, 1, Math.PI / 2], [-1, -1, Math.PI]]) for (let i = 0; i <= 3; i++) { const a = a0 + (Math.PI / 2) * i / 3; P.push(f.P(uc + sx * (w2 - r) + Math.cos(a) * r, cv + sz * (d2 - r) + Math.sin(a) * r)); } return P; };
      const rr = Math.min(w, d) * 0.3, body = red(w / 2, d / 2, rr); if (!inside(lote.poly, body)) return null; const paso = np > 26 ? 3 : 2, c = V3.tint('concreto', o.fac === 'vidrio' ? 0.3 : 0.18), hu = h * (0.8 + R() * 0.1);
      E.block(body, y0, y0 + hu, { fac: o.fac === 'vidrio' ? 'vidrio' : 'cinta', tint: o.fac === 'vidrio' ? o.tint : col(pick(R, V3.PINTURAS.cinta)), floorH: o.fh, azotea: false }); const top = red(w / 2 - 2.4, d / 2 - 2.4, rr * 0.8); E.block(top, y0 + hu, y0 + h, { fac: 'vidrio', tint: col(0xa9cdee), floorH: o.fh });
      const an = red(w / 2 + 0.55, d / 2 + 0.55, rr + 0.4); for (let y = y0 + 4.4; y < y0 + hu + 0.5; y += o.fh * paso) { E.plainWalls(an, y - 0.25, y + 0.45, c); E.flat(an, y + 0.45, c, 'plain'); }
      accesos(E, lote, body, f, { w: 3.4 }); arbolesAlrededor(E, lote, f, body, R, 5); E.info.h = h; return { huella: w * d * 0.88, pisos: np };
    },
    heli(E, lote, R, o, G) { /* torre de vidrio con corona y helipuerto */
      const { f, W, uc, dv0, D } = G, w = Math.min(W - 6, 30), d = Math.min(D - 3, 22); if (w < 10 || d < 9) return null;
      const cv = dv0 + d / 2 + 1, y0 = E.y0, h = PK(o.pisos) * o.fh, body = G.boxP(uc, cv, w, d); if (!inside(lote.poly, body)) return null;
      E.block(body, y0, y0 + h, { fac: o.fac, tint: o.tint, floorH: o.fh, roof: V3.tint('concreto', 0), parapeto: true });
      const c = f.P(uc, cv), rp = Math.min(w, d) * 0.32, yh = y0 + h + 2.4; /* helipuerto elevado: plataforma gris, aro amarillo y H blanca */
      E.cyl(c[0], y0 + h, c[1], rp * 0.45, 2.4, V3.tint('metal', -0.2)); E.cyl(c[0], yh, c[1], rp, 0.35, V3.tint('concreto', -0.3)); E.cyl(c[0], yh + 0.35, c[1], rp * 0.84, 0.03, col(0xc9a83a)); E.cyl(c[0], yh + 0.38, c[1], rp * 0.76, 0.03, col(0x4b4f54));
      for (const [u, v, a1, b1] of [[-1, 0, 0.09, 0.42], [1, 0, 0.09, 0.42], [0, 0, 0.26, 0.09]]) E.flat(G.boxP(uc + u * rp * 0.24, cv + v, rp * a1 * 2, rp * b1 * 2), yh + 0.44, col(0xe9e9e4), 'plain');
      E.box(G.boxP(uc + w * 0.36, cv, 3, 4), y0 + h, y0 + h + 3.5, V3.col('metal')); { const m = f.P(uc - w * 0.42, cv); E.cyl(m[0], y0 + h, m[1], 0.22, 15, V3.col('lineaBlanca')); }
      accesos(E, lote, body, f, { w: 3.6 }); arbolesAlrededor(E, lote, f, body, R, 4); E.info.h = h + 18; return { huella: w * d, pisos: PK(o.pisos) };
    },
  };
  const ORDEN_RES = [['cilindrica', 1], ['octogonal', 1], ['losa', 3], ['gemelas', 2], ['trebol', 1], ['ushape', 2], ['escalonada', 2], ['cruz', 2], ['jardines', 3], ['chaflan', 2], ['curva', 2]];
  const ORDEN_COM = [['escalonada', 3], ['cilindrica', 1], ['giro', 1], ['prisma', 1], ['gemelas', 2], ['heli', 1], ['vidrio', 3], ['chaflan', 3], ['nucleo', 3], ['curva', 2], ['jardines', 1]];
  function altaVariada(E, lote, R, o, tabla, base) { /* elige tipología por azar ponderado; si no cabe, prueba otra y al final la clásica */
    const G = altaGeo(lote), pool = tabla.slice(); let tot = pool.reduce((a, p) => a + p[1], 0);
    if (PK(o.pisos) >= 45) for (const kk of [1, 0.86, 0.72, 0.6]) { const res = ALTAS.supertorre(E, lote, R, o, kk === 1 ? G : { ...G, W: G.W * kk, D: G.D * kk }); if (res) { E.info.tipo = 'supertorre'; return res; } }
    while (pool.length) {
      let r = R() * tot, i = 0; for (; i < pool.length - 1; i++) { r -= pool[i][1]; if (r <= 0) break; }
      const [k, w] = pool.splice(i, 1)[0]; tot -= w;
      if (k === 'cruz' || k === 'vidrio') return base();
      for (const kk of [1, 0.86, 0.72, 0.6]) { const G2 = kk === 1 ? G : { ...G, W: G.W * kk, D: G.D * kk }; const res = ALTAS[k](E, lote, R, o, G2); if (res) { E.info.tipo = k; return res; } }
    }
    return base();
  }

  /* ---------- variedad en baja/media densidad, comercio e industria ---------- */
  /* ancho (k 2) o fondo (k 4) del edificio: el real del barrio si el lote lo trae (V3.medDe); si no, el de siempre. Fijo por semilla */
  let MED_OK = true;
  function mide(lote, k, def) { if (lote.md) return lote.md[k / 2 - 1] || def; const m = MED_OK ? V3.medDe(lote) : null; if (!m || !m[k + 1]) return def; const h = (Math.imul((lote.semilla | 0) + k * 977, 48271) >>> 0) / 4294967296; return m[k] + (m[k + 1] - m[k]) * h; }
  function lote2(lote) { const f = frameOf(lote); return { f, W: f.u1 - f.u0, uc: (f.u0 + f.u1) / 2, v0: Math.max(f.v0, 0), D: f.v1 }; }
  /* playa de estacionamiento con autos en un rectángulo (u0..u1, v0..v1) del marco del lote */
  function playa(E, lote, f, u0, u1, v0, v1, R, lleno) {
    if (PARQ === 1 || PARQ === 3) return; if (PARQ === 2) lleno = 0.85;
    if (u1 - u0 < 5 || v1 - v0 < 5) return; const r = f.rect(u0, u1, v0, v1); if (!inside(lote.poly, r)) return;
    E.flat(r, E.y0 + 0.07, V3.col('asfalto')); const mb = E.mb('plain'); let n = 0, acc = 0, tot = 0; const Y = E.y0 + 0.09, AZ = col(0x2f6fd0), BL = V3.col('lineaBlanca');
    const lin = (u, v, du, dv, w, c) => { const a = f.P(u, v), b = f.P(u + du, v + dv), q = [-(b[1] - a[1]), b[0] - a[0]], l = Math.hypot(q[0], q[1]) || 1, k = w / l / 2; mb.quad([a[0] - q[0] * k, Y, a[1] - q[1] * k], [b[0] - q[0] * k, Y, b[1] - q[1] * k], [b[0] + q[0] * k, Y, b[1] + q[1] * k], [a[0] + q[0] * k, Y, a[1] + q[1] * k], c, 1, 1); };
    /* calles de circulación de 6,2 m con dos filas de plazas de espaldas entre ellas; la primera calle queda junto a la entrada. Cada ~8 plazas hay una isleta con árbol, un borde en cada fila y flechas en el pasillo */
    const D = 5.2, AI = 6.2; let v = v0 + 0.3, fila = 0;
    while (v + AI + D <= v1 + 0.01) {
      const va = v, vA = v + AI; /* pasillo va..vA; luego fila A y fila B de espaldas */
      for (let u = u0 + 6; u + 6 < u1; u += 12) lin(u, va + AI / 2 - 0.9, 1.8, 0, 0.3, BL); /* flecha corta del pasillo */
      for (const [vf, sg] of [[vA, 1], [vA + D, -1]]) { if (vf + (sg > 0 ? D : 0) > v1 + 0.01 && sg > 0) continue; if (sg < 0 && vA + 2 * D > v1 + 0.01) continue;
        const vc = sg > 0 ? vf + D / 2 : vf + D / 2; let k = 0;
        for (let u = u0 + 1.6; u + 1.4 <= u1; u += 2.7, k++) {
          if (k % 9 === 8) { if (sg > 0 && R() < 0.9) { const p = f.P(u, vA + D); if (inside(lote.poly, [p])) E.tree(p[0], p[1]); } continue; } /* isleta */
          lin(u - 1.35, vc - D / 2, 0, D, 0.12, BL);
          if (k >= 1 && tot++ % 25 === 1) { acc = 1; mb.quad(...[[-1.2, vc - D / 2 + 0.2], [1.2, vc - D / 2 + 0.2], [1.2, vc + D / 2 - 0.2], [-1.2, vc + D / 2 - 0.2]].map((q) => { const p = f.P(u + q[0] * 0.9, q[1]); return [p[0], Y + 0.01, p[1]]; }), AZ, 1, 1); continue; } /* plaza accesible */
          if (R() < (lleno || 0.5)) { const p = f.P(u, vc); coche(E, p[0], p[1], f.t[0], f.t[1], f.n[0], f.n[1], col(pick(R, COCHES))); n++; }
        }
      }
      v += AI + 2 * D; fila++;
    }
    E.info.parking = (E.info.parking || '') + ' nivel:' + n;
    if (n) { const q = f.P((u0 + u1) / 2, v0 + 0.3); (E.rampas = E.rampas || []).push({ x: q[0], z: q[1], w: 4.6, auto: 1, c: V3.tint('asfalto', 0.1) }); } /* rampa de entrada a la calle (suelos.js la cruza por la acera) */
  }
  /* ---------- realismo: chimeneas, equipos de azotea, patios industriales y detalles de vivienda ---------- */
  function chimenea(E, x, z, h, r) { /* fuste cónico de ladrillo sobre zapata, con bandas de aviso y labio de remate */
    let zap = 1.2; const y0 = E.y0, r1 = r * 0.62, rr = (y) => r1 + (r - r1) * (1 - (y - 1.2) / (h - 1.2));
    { const zp = [[x - r * 1.8, z - r * 1.8], [x + r * 1.8, z - r * 1.8], [x + r * 1.8, z + r * 1.8], [x - r * 1.8, z + r * 1.8]]; if (zp.every((q) => V3.insidePoly(E.lote.poly, q[0], q[1]))) E.box(zp, y0, y0 + 1.2, V3.col('concreto')); else zap = 0; }
    E.cyl(x, y0 + zap, z, r, h - zap, V3.col('ladrillo'), r1);
    for (const [a, c] of [[3.6, 0xc8372d], [2.4, 0xe8e4da], [1.2, 0xc8372d]]) { const y = y0 + h - a - 0.3; E.cyl(x, y, z, rr(y) + 0.02, 1.2, col(c), rr(y + 1.2) + 0.02); }
    E.cyl(x, y0 + h - 0.35, z, r1 + 0.14, 0.35, col(0x2b2b2b));
  }
  /* equipos de azotea alineados con el rectángulo del edificio: climatizadores con ventilador, tragaluces y ventilas */
  function equiposTecho(E, rc, yt, R, n) {
    if (rc.length !== 4) return; const a = rc[0], b = rc[1], d = rc[3], L1 = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, L2 = Math.hypot(d[0] - a[0], d[1] - a[1]) || 1;
    const ex = [(b[0] - a[0]) / L1, (b[1] - a[1]) / L1], ez = [(d[0] - a[0]) / L2, (d[1] - a[1]) / L2]; if (L1 < 12 || L2 < 8) return;
    const Q = (u, v, w, q) => [[u - w, v - q], [u + w, v - q], [u + w, v + q], [u - w, v + q]].map(([uu, vv]) => [a[0] + ex[0] * uu + ez[0] * vv, a[1] + ex[1] * uu + ez[1] * vv]);
    for (let i = 0; i < n; i++) { const u = L1 * (i + 0.5) / n + (R() - 0.5) * 2, v = L2 * (0.3 + R() * 0.4), k = R();
      if (k < 0.5) { E.box(Q(u, v, 1.2, 0.75), yt, yt + 1.15, col(0xb9bec2)); const c = [a[0] + ex[0] * (u - 0.5) + ez[0] * v, a[1] + ex[1] * (u - 0.5) + ez[1] * v]; E.cyl(c[0], yt + 1.15, c[1], 0.5, 0.12, col(0x2d3135)); }
      else if (k < 0.8) { E.box(Q(u, v, 0.8, 3.2), yt, yt + 0.3, col(0x9fc3d6)); E.box(Q(u, v, 0.85, 3.25), yt, yt + 0.1, V3.col('metal')); }
      else { const c = [a[0] + ex[0] * u + ez[0] * v, a[1] + ex[1] * u + ez[1] * v]; E.cyl(c[0], yt, c[1], 0.3, 1.7, V3.col('metal'), 0.22); E.cyl(c[0], yt + 1.7, c[1], 0.5, 0.12, col(0x4a525a)); } }
  }
  function muroFino(E, f, u0, v0, u1, v1, h, c) { E.box(f.rect(Math.min(u0, u1) - (u0 === u1 ? 0.05 : 0), Math.max(u0, u1) + (u0 === u1 ? 0.05 : 0), Math.min(v0, v1) - (v0 === v1 ? 0.05 : 0), Math.max(v0, v1) + (v0 === v1 ? 0.05 : 0)), E.y0, E.y0 + h, c); }
  /* contenedor marítimo, estiba de palés y remolque en el marco del lote */
  function contenedor(E, f, lote, u, v, R, alongV) { const w = alongV ? 1.25 : 3.1, d = alongV ? 3.1 : 1.25, r = f.rect(u - w, u + w, v - d, v + d); if (!inside(lote.poly, r)) return; const c = col(pick(R, [0xa63a30, 0x2f5f8a, 0x3f7a5c, 0xc08a3e, 0x7a7f85, 0xd8d3c4])), y = E.y0;
    E.box(r, y, y + 2.6, c); if (R() < 0.45) E.box(f.rect(u - w, u + w, v - d, v + d), y + 2.6, y + 5.2, col(pick(R, [0x2f5f8a, 0xa63a30, 0x7a7f85]))); E.box(alongV ? f.rect(u - w - 0.06, u + w + 0.06, v - d - 0.04, v - d + 0.02) : f.rect(u - w - 0.04, u - w + 0.02, v - d - 0.06, v + d + 0.06), y + 0.1, y + 2.5, V3.tint('metal', -0.3)); }
  function estiba(E, f, lote, u, v, R) { const r = f.rect(u - 0.6, u + 0.6, v - 0.55, v + 0.55); if (!inside(lote.poly, r)) return; const y = E.y0, h = 0.9 + R() * 1.0; E.box(f.rect(u - 0.62, u + 0.62, v - 0.57, v + 0.57), y, y + 0.14, col(0xb08a55)); E.box(r, y + 0.14, y + 0.14 + h, R() < 0.5 ? col(0xdfe6e8) : col(pick(R, [0xb9926a, 0x9a7a55, 0xc8b08a]))); }
  function remolque(E, f, lote, u, v, R, len) { /* tractor con cabina, capó, parabrisas, depósitos y chimenea + semirremolque con faldones, defensa y ejes con ruedas */
    const w = 1.3, vt = v - len / 2, r = f.rect(u - w, u + w, vt, v + len / 2), cab = f.rect(u - 1.2, u + 1.2, vt - 3.4, vt - 0.15); if (!inside(lote.poly, r) || !inside(lote.poly, cab)) return;
    const y = E.y0, c = col(pick(R, [0xe8e8e2, 0xdfe6ee, 0xb9cfe0, 0xd8c9a3])), cc = col(pick(R, [0xc8372d, 0x2f5f8a, 0xe8e8e2, 0x3f7a5c, 0xd6b020])), neg = col(0x15171a), gris = col(0x8d949a), cris = col(0x2e4658);
    const B = (u0, u1, v0, v1, y0, y1, k) => E.box(f.rect(u0, u1, v0, v1), y0, y1, k), ruedaGeo = new T.CylinderGeometry(0.5, 0.5, 0.34, 12), cuboGeo = new T.CylinderGeometry(0.26, 0.26, 0.36, 8), up = new T.Vector3(0, 1, 0), ax = new T.Vector3(f.t[0], 0, f.t[1]);
    const rueda = (uu, vv) => { const p = f.P(uu, vv), m = new T.Matrix4().makeBasis(up, ax, new T.Vector3().crossVectors(up, ax)); m.setPosition(p[0], y + 0.5, p[1]); V3.addGeo(E.mb('plain'), ruedaGeo, m, neg); V3.addGeo(E.mb('plain'), cuboGeo, m, gris); };
    /* semirremolque: caja, franja, chasis, faldones, defensa trasera, patas de apoyo */
    B(u - w, u + w, vt + 0.4, v + len / 2, y + 1.05, y + 3.55, c); B(u - w - 0.02, u + w + 0.02, vt + 0.4, v + len / 2, y + 1.9, y + 2.2, cc); B(u - w + 0.1, u + w - 0.1, vt, v + len / 2, y + 0.75, y + 1.05, neg);
    B(u - w + 0.05, u - w + 0.12, v + len / 2 - 4.8, v + len / 2 - 1.2, y + 0.4, y + 0.95, col(0x6a737b)); B(u + w - 0.12, u + w - 0.05, v + len / 2 - 4.8, v + len / 2 - 1.2, y + 0.4, y + 0.95, col(0x6a737b)); /* faldones laterales */
    B(u - w + 0.1, u + w - 0.1, v + len / 2 - 0.05, v + len / 2 + 0.2, y + 0.45, y + 0.75, col(0xb9bec2)); B(u - 0.5, u + 0.5, vt + 1.9, vt + 2.4, y, y + 0.8, neg);
    for (const dv of [1.4, 2.5, 3.6]) for (const sd of [-1, 1]) for (const k of [0.15, 0.55]) rueda(u + sd * (w - k), v + len / 2 - dv);
    /* tractor: bastidor, capó, cabina con techo y parabrisas, mirillas, depósitos, chimeneas y quinta rueda */
    B(u - 1.05, u + 1.05, vt - 3.4, vt + 0.4, y + 0.55, y + 0.95, neg); B(u - 1.1, u + 1.1, vt - 3.4, vt - 1.9, y + 0.8, y + 2.0, cc); B(u - 1.0, u + 1.0, vt - 3.45, vt - 3.3, y + 0.95, y + 1.5, gris); B(u - 0.6, u + 0.6, vt - 3.47, vt - 3.4, y + 1.2, y + 1.7, cris);
    B(u - 1.2, u + 1.2, vt - 1.9, vt - 0.2, y + 0.8, y + 3.2, cc); B(u - 1.15, u + 1.15, vt - 1.95, vt - 1.9, y + 2.0, y + 2.95, cris); B(u - 1.22, u + 1.22, vt - 1.7, vt - 0.4, y + 2.1, y + 2.75, cris); B(u - 1.0, u + 1.0, vt - 1.9, vt - 0.5, y + 3.2, y + 3.45, cc);
    for (const sd of [-1, 1]) { B(u + sd * 1.3 - 0.06, u + sd * 1.3 + 0.06, vt - 2.0, vt - 1.85, y + 2.0, y + 2.6, neg); const p = f.P(u + sd * 1.2, vt - 0.55); E.cyl(p[0], y + 0.95, p[1], 0.16, 2.9, V3.col('metal')); B(u + sd * 1.25 - 0.18, u + sd * 1.25 + 0.18, vt - 1.6, vt - 0.8, y + 0.7, y + 1.15, gris); }
    B(u - 0.9, u + 0.9, vt - 0.1, vt + 0.7, y + 0.95, y + 1.12, col(0x2d3135));
    for (const sd of [-1, 1]) { rueda(u + sd * 1.0, vt - 2.5); for (const dv of [-0.5, 0.45]) rueda(u + sd * 1.0, vt + dv); }
  }
  const TOLDOS = [0x9c4238, 0x3d5f8a, 0x3f7a5c, 0xc08a3e, 0x74506c, 0x3a7d80];
  /* cuerpo saliente de entrada: caja más alta que la nave, con frontón a dos aguas o remate plano */
  function portada(E, f, u, ancho, vs, fondo, h, fac, tint, techo, frontonOK) {
    const r = f.rect(u - ancho / 2, u + ancho / 2, vs - 1.0, vs + fondo), y0 = E.y0; if (!inside(E.lote.poly, r)) return null;
    E.facade(r, y0, y0 + h, fac, tint, h); E.base(r, y0); if (frontonOK) E.gable([r[1], r[2], r[3], r[0]], y0 + h, ancho * 0.22, techo, tint); else { E.flat(r, y0 + h, V3.tint('concreto', -0.08)); E.plainWalls(r, y0 + h, y0 + h + 0.6, techo); } return r;
  }
  const TIPOS_BAJA = {
    adosadas(E, lote, R, o) { /* hilera de casas pareadas, cada una con su color y puerta */
      const { f, W, uc, v0, D } = lote2(lote), n = Math.max(2, Math.min(5, Math.floor((W - 3) / 6.2))); if (W < 13 || D < 14) return null;
      const uw = (W - 3) / n, vd = Math.min(10.5, D - v0 - 7.5), y0 = E.y0, vs = v0 + 6; if (vd < 7) return null; let huella = 0;
      for (let i = 0; i < n; i++) {
        const r = f.rect(f.u0 + 1.5 + i * uw, f.u0 + 1.5 + (i + 1) * uw - 0.05, vs, vs + vd); if (!inside(lote.poly, r)) continue;
        const fac = pick(R, FL(['estuco', 'ladrillo', 'estuco'])), tint = col(pick(R, V3.PINTURAS[fac])), pisos = 2 + (R() < 0.3 ? 1 : 0), h = pisos * 3.0, techo = col(pick(R, V3.TEJAS));
        E.facade(r, y0, y0 + h, fac, tint, 3.0); E.base(r, y0); { const zr = inset(r, -0.06); if (zr && inside(lote.poly, zr)) E.box(zr, y0, y0 + 0.5, V3.tint('concreto', -0.03)); } /* zócalo */
        if (R() < 0.5) E.gable(r.slice(1).concat([r[0]]), y0 + h, 1.6, techo, tint); else { E.flat(r, y0 + h, techo); E.plainWalls(r, y0 + h, y0 + h + 0.7, V3.tint('concreto', 0.1)); }
        E.door(r, 0, 0.5, { w: 1.05, h: 2.15, col: col(pick(R, PUERTAS)), porche: false, marquesina: true, techo });
        E.flat([f.P(f.u0 + 1.5 + i * uw + uw * 0.15, 0.4), f.P(f.u0 + 1.5 + i * uw + uw * 0.55, 0.4), f.P(f.u0 + 1.5 + i * uw + uw * 0.55, vs - 0.2), f.P(f.u0 + 1.5 + i * uw + uw * 0.15, vs - 0.2)], y0 + 0.07, V3.col('concreto'));
        if (R() < 0.7) { const p = f.P(f.u0 + 1.5 + i * uw + uw * 0.35, vs / 2 + 0.2); coche(E, p[0], p[1], f.t[0], f.t[1], f.n[0], f.n[1], col(pick(R, COCHES))); }
        huella += uw * vd;
        { const ua = f.u0 + 1.5 + i * uw + 0.1, ub2 = f.u0 + 1.5 + (i + 1) * uw - 0.15, vf = f.v1 - 0.9; if (R() < 0.6 && vf > vs + vd + 2 && inside(lote.poly, f.rect(ua, ub2, vf - 0.05, vf + 0.05))) muroFino(E, f, ua, vf, ub2, vf, 1.7, col(R() < 0.6 ? 0x8a6a44 : 0xd8d2c4)); const ac = f.rect(ub2 - 1.0, ub2 - 0.1, vs + vd * 0.4, vs + vd * 0.4 + 0.8); if (R() < 0.5 && inside(lote.poly, ac)) E.box(ac, y0, y0 + 0.8, col(0xb9bec2)); }
        if (R() < 0.6) { const p = f.P(f.u0 + 1.5 + i * uw + uw / 2, vs + vd + 2.2); if (V3.insidePoly(lote.poly, p[0], p[1])) E.tree(p[0], p[1]); }
      }
      if (!E.info.puertas) return null; E.info.h = 9; E.info.pop = n * 3; E.info.tipo = 'adosadas'; return { huella, pisos: 2 };
    },
    walkup(E, lote, R, o) { /* bloque pequeño de 3-4 pisos con balcones y escalera */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 4, 20), d = Math.min(D - v0 - 6, 12); if (w < 9 || d < 7) return null;
      const r = f.rect(uc - w / 2, uc + w / 2, v0 + 5, v0 + 5 + d); if (!inside(lote.poly, r)) return null;
      const pisos = 3 + (R() < 0.5 ? 1 : 0), y0 = E.y0, h = pisos * 3.0, fac = pick(R, V3.ESTILO.medio), tint = col(pick(R, V3.PINTURAS[fac] || [0xffffff])), techo = col(pick(R, V3.TEJAS));
      E.facade(r, y0, y0 + h, fac, tint, 3.0); E.base(r, y0);
      if (R() < 0.5) E.gable(r.slice(1).concat([r[0]]), y0 + h, 2.0, techo, tint); else { E.flat(r, y0 + h, V3.tint('concreto', -0.1)); E.plainWalls(r, y0 + h, y0 + h + 0.8, V3.tint('concreto', 0.1)); }
      for (let k = 1; k < pisos; k++) balcon(E, lote, r, 2, y0 + k * 3.0, { d: 1.2, slab: V3.tint('concreto', 0.15), railC: col(0x4a525a), seg: 0.5 });
      E.door(r, 0, 0.5, { w: 1.6, h: 2.4, vidrio: true, col: col(0x2b3a4a), marquesina: true, techo: V3.col('metal') });
      const p = f.P(uc, v0 + 5 + d + 2); if (V3.insidePoly(lote.poly, p[0], p[1])) E.tree(p[0], p[1]); playa(E, lote, f, uc - w / 2, uc + w / 2, v0 + 0.8, v0 + 4.8, R, 0.6);
      E.info.h = h; E.info.pop = Math.round(w * d * pisos / 40); E.info.tipo = 'walkup'; return { huella: w * d, pisos };
    },
    garaje(E, lote, R, o) { /* edificio de parqueo: losas abiertas con parapeto, columnas, autos en cada planta y rampa exterior */
      const { f, W, uc, v0, D } = lote2(lote); if (W < 20 || D - v0 < 20) return null; const y0 = E.y0, w = Math.min(W - 4, mide(lote, 2, 40)), dp = Math.min(D - v0 - 6, mide(lote, 4, 36)), u0 = uc - w / 2, u1 = uc + w / 2, va = v0 + 3, vb = va + dp, N = 4, H = 3.1;
      const base = f.rect(u0, u1, va, vb); if (!inside(lote.poly, base)) return null; const conc = V3.tint('concreto', 0.04), conc2 = V3.tint('concreto', -0.12), BL = V3.col('lineaBlanca');
      E.flat(f.rect(f.u0 + 1, f.u1 - 1, 0.5, va), y0 + 0.06, V3.col('asfalto'));
      for (let k = 0; k < N; k++) { const yk = y0 + k * H;
        E.box(base, yk + H - 0.35, yk + H, conc); E.plainWalls(base, yk + H - 0.35, yk + H + (k === N - 1 ? 1.0 : 1.05), conc2); /* losa y barandal bajo (vista abierta entre plantas) */
        if (k === N - 1) E.plainWalls(base, yk + H, yk + H + 1.0, conc2);
        const mb = E.mb('plain');
        for (const [vc, sg] of [[va + 3.0, 1], [vb - 3.0, 1]]) for (let u = u0 + 2.2, i = 0; u + 1.4 < u1 - 2; u += 2.6, i++) {
          const ya = (k ? yk : y0 + 0.07) + 0.04, a = f.P(u - 1.3, vc - 2.4), b = f.P(u - 1.3, vc + 2.4); mb.quad([a[0], ya + (k ? 0 : 0.03), a[1]], [b[0], ya + (k ? 0 : 0.03), b[1]], [b[0] + f.t[0] * 0.1, ya + (k ? 0 : 0.03), b[1] + f.t[1] * 0.1], [a[0] + f.t[0] * 0.1, ya + (k ? 0 : 0.03), a[1] + f.t[1] * 0.1], BL, 1, 1);
          if (k === N - 1 ? R() < 0.45 : R() < 0.7) { const p = f.P(u, vc); const q = { x: p[0], z: p[1], tx: f.t[0], tz: f.t[1], nx: f.n[0], nz: f.n[1], dy: k * H }; (E.info.plazas = E.info.plazas || []).push(q); } }
      }
      for (let u = u0 + 0.4; u <= u1 - 0.3; u += (w - 0.8) / Math.max(1, Math.round(w / 7))) for (const v of [va + 0.4, vb - 0.4, (va + vb) / 2]) { const p = f.P(u, v); E.box([[p[0] - 0.3, p[1] - 0.3], [p[0] + 0.3, p[1] - 0.3], [p[0] + 0.3, p[1] + 0.3], [p[0] - 0.3, p[1] + 0.3]], y0, y0 + N * H + 1, conc2); }
      /* cuerpo de escalera y ascensor en una esquina, con letrero P azul */
      const sc = f.rect(u1 - 5, u1, va, va + 5); E.box(sc, y0, y0 + N * H + 2.2, V3.tint('concreto', 0.1)); E.plainWalls(sc, y0, y0 + N * H + 2.2, V3.tint('concreto', 0.1));
      const pp = f.rect(uc - 1.6, uc + 1.6, va - 0.1, va + 0.15); E.box(pp, y0 + 2.6, y0 + 4.2, col(0x2f6fd0)); E.box(f.rect(uc - 0.35, uc + 0.35, va - 0.2, va + 0.25), y0 + 2.9, y0 + 3.9, col(0xf2f2ee));
      const q0 = f.P(uc, va - 1.5); (E.rampas = E.rampas || []).push({ x: q0[0], z: q0[1], w: 4.6, auto: 1, c: V3.tint('asfalto', 0.1) });
      E.info.parking = 'plantas:' + N; E.info.h = N * H + 2.2; E.info.tipo = 'garaje'; return { huella: w * dp, pisos: N };
    },
    gasolinera(E, lote, R, o) {
      const { f, W, uc, v0, D } = lote2(lote); if (W < 16 || D - v0 < 16) return null; const y0 = E.y0;
      const sr = f.rect(uc - 5, uc + 5, D - 10, D - 3.5); if (!inside(lote.poly, sr)) return null;
      const tint = col(pick(R, [0xe8e2d4, 0xd9d3c4, 0xf4f0e6]));
      E.facade(sr, y0, y0 + 3.4, 'estuco', tint, 3.4); E.base(sr, y0); E.flat(sr, y0 + 3.4, V3.tint('concreto', -0.05)); E.plainWalls(sr, y0 + 3.4, y0 + 3.9, col(0xc8372d));
      E.door(sr, 0, 0.5, { w: 1.8, h: 2.4, vidrio: true, col: col(0x2b3a4a), marquesina: false, step: true });
      const cw = Math.min(W - 6, mide(lote, 2, 16)), can = f.rect(uc - cw / 2, uc + cw / 2, 5, 12.5); if (!inside(lote.poly, can)) return null;
      E.box(can, y0 + 4.6, y0 + 5.2, col(0xf2f2ee)); E.plainWalls(can, y0 + 4.6, y0 + 5.2, col(0xc8372d));
      for (const [u, v] of [[-cw / 2 + 1, 6], [cw / 2 - 1, 6], [-cw / 2 + 1, 11.5], [cw / 2 - 1, 11.5]]) { const p = f.P(uc + u, v); E.box([[p[0] - 0.25, p[1] - 0.25], [p[0] + 0.25, p[1] - 0.25], [p[0] + 0.25, p[1] + 0.25], [p[0] - 0.25, p[1] + 0.25]], y0, y0 + 4.6, V3.col('lineaBlanca')); }
      for (const u of [-3, 3]) { const p = f.P(uc + u, 8.75); E.box([[p[0] - 0.4, p[1] - 0.3], [p[0] + 0.4, p[1] - 0.3], [p[0] + 0.4, p[1] + 0.3], [p[0] - 0.4, p[1] + 0.3]], y0, y0 + 1.5, col(0xc8372d)); }
      E.flat(f.rect(f.u0 + 1, f.u1 - 1, 0.5, D - 11), y0 + 0.06, V3.col('asfalto'));
      const pole = f.P(uc + cw / 2 + 2, 3); E.cyl(pole[0], y0, pole[1], 0.2, 8, V3.col('metal')); E.box([[pole[0] - 1.2, pole[1] - 0.2], [pole[0] + 1.2, pole[1] - 0.2], [pole[0] + 1.2, pole[1] + 0.2], [pole[0] - 1.2, pole[1] + 0.2]], y0 + 8, y0 + 9.6, col(0xc8372d));
      E.info.h = 9.6; E.info.tipo = 'gasolinera'; return { huella: 160, pisos: 1 };
    },
    stripmall(E, lote, R, o) { /* hilera de locales con toldos de colores y estacionamiento delante */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 4, mide(lote, 2, 54)), d = Math.min(D - v0 - 12, mide(lote, 4, 10)); if (w < 18 || d < 6) return null;
      const vs = D - d - 1.5, r = f.rect(uc - w / 2, uc + w / 2, vs, vs + d); if (!inside(lote.poly, r)) return null; const y0 = E.y0, h = 4.6;
      E.block(r, y0, y0 + h, { fac: 'concreto', tint: col(pick(R, V3.PINTURAS.concreto)), floorH: 4.6, roof: V3.tint('concreto', -0.1) }); E.base(r, y0);
      const n = Math.max(3, Math.floor(w / 9)); for (let i = 0; i < n; i++) { const t0 = (i + 0.08) / n, t1 = (i + 0.92) / n; E.vitrina(r, 0, t0, t1 - (t1 - t0) * 0.28, { toldo: col(pick(R, TOLDOS)), h: 2.6 }); E.door(r, 0, t1 - (t1 - t0) * 0.14, { w: 1.2, h: 2.3, vidrio: true, col: col(0x2b3a4a), step: false }); }
      const tj = col(pick(R, V3.TEJAS)), ct = V3.tint('piedra', 0.05); for (let i = 0; i < n; i++) { const a = uc - w / 2 + w * (i + 0.12) / n, b = uc - w / 2 + w * (i + 0.88) / n, al = i === 0 || i === n - 1 ? 2.4 : i % 2 ? 0 : 1.6; if (!al) continue; const q = f.rect(a, b, vs - 0.45, vs + 2.2); E.box(q, y0 + 3.7, y0 + h + al, ct); if (al > 2) E.hip(q, y0 + h + al, 1.2, tj, 0.4); } /* remates de distinta altura sobre los locales */
      playa(E, lote, f, uc - w / 2, uc + w / 2, v0 + 1, vs - 1, R, 0.5); E.info.h = h; E.info.tipo = 'stripmall'; return { huella: w * d, pisos: 1 };
    },
    supermercado(E, lote, R, o) {
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 4, mide(lote, 2, 44)), d = Math.min(D - v0 - 12, mide(lote, 4, 20)); if (w < 20 || d < 10) return null;
      const vs = D - d - 1.5, r = f.rect(uc - w / 2, uc + w / 2, vs, vs + d); if (!inside(lote.poly, r)) return null; const y0 = E.y0, h = 7;
      E.block(r, y0, y0 + h, { fac: 'metal', tint: col(pick(R, [0xe6e6e0, 0xd8e2ea, 0xe8d9b8])), floorH: 7, roof: V3.tint('concreto', -0.15) }); E.base(r, y0);
      const band = f.rect(uc - w / 2, uc + w / 2, vs - 0.4, vs + 0.4); E.plainWalls(band, y0 + 4.6, y0 + 6.6, col(pick(R, TOLDOS)), (i) => i === 0);
      { const tc = col(pick(R, TOLDOS)), pt = portada(E, f, uc + (R() < 0.5 ? -1 : 1) * w * 0.18, 10, vs, 7, h + 1.6, 'estuco', col(0xe9e2d2), tc, R() < 0.6); E.door(pt || r, 0, 0.5, { w: 5, h: 3.4, vidrio: true, col: col(0x2b3a4a), marquesina: true, techo: tc, step: false }); }
      E.door(r, 0, 0.12, { w: 3.2, h: 2.4, col: col(0x4a525a), step: false });
      playa(E, lote, f, uc - w / 2, uc + w / 2, v0 + 1, vs - 1.2, R, 0.55); E.info.h = h; E.info.tipo = 'supermercado'; return { huella: w * d, pisos: 1 };
    },
    cafe(E, lote, R, o) {
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 4, 14), d = Math.min(D - v0 - 9, 9); if (w < 8 || d < 5.5) return null;
      const vs = v0 + 5, r = f.rect(uc - w / 2, uc + w / 2, vs, vs + d); if (!inside(lote.poly, r)) return null; const y0 = E.y0, tc = col(pick(R, TOLDOS)); const fac = pick(R, FL(['ladrillo', 'estuco']));
      E.facade(r, y0, y0 + 4, fac, col(pick(R, V3.PINTURAS[fac])), 4); E.base(r, y0); if (R() < 0.7) E.hip(r, y0 + 4, 1.8, col(pick(R, V3.TEJAS))); else { E.flat(r, y0 + 4, V3.tint('concreto', -0.1)); E.plainWalls(r, y0 + 4, y0 + 4.7, V3.tint('concreto', 0.1)); }
      E.vitrina(r, 0, 0.08, 0.58, { toldo: tc }); E.door(r, 0, 0.8, { w: 1.3, h: 2.4, vidrio: true, col: col(0x2b3a4a), marquesina: false, step: true });
      for (let k = 0; k < 4; k++) { const p = f.P(uc - w / 2 + 2 + k * (w - 4) / 3, vs - 2.2); E.cyl(p[0], E.y0, p[1], 0.6, 0.8, col(0xe9e2d0)); E.cyl(p[0], E.y0 + 0.8, p[1], 1.0, 0.1, tc); }
      E.info.h = 4.7; E.info.tipo = 'cafe'; return { huella: w * d, pisos: 1 };
    },
    mall(E, lote, R, o) { /* centro comercial bajo con techo de dientes de sierra y gran playa */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 4, mide(lote, 2, 64)), d = Math.min(D - v0 - 14, mide(lote, 4, 24)); if (w < 26 || d < 12) return null;
      const vs = D - d - 1.5, r = f.rect(uc - w / 2, uc + w / 2, vs, vs + d); if (!inside(lote.poly, r)) return null; const y0 = E.y0, h = 8;
      E.block(r, y0, y0 + h, { fac: 'piedra', tint: WHITE, floorH: 8, roof: V3.tint('concreto', -0.1) }); E.base(r, y0);
      const vid = col(0xa9cdee), tc = col(pick(R, TOLDOS)), pt = portada(E, f, uc, 14, vs, d * 0.55, h + 3, 'vidrio', vid, tc, true); /* atrio de entrada acristalado */
      { const g = f.rect(uc - w / 2 + 3, uc + w / 2 - 3, vs + d * 0.5 - 3, vs + d * 0.5 + 3); E.plainWalls(g, y0 + h, y0 + h + 1.2, V3.col('metal')); E.gable(g, y0 + h + 1.2, 1.8, col(0x9fc0d0), col(0x9fc0d0)); } /* galería con lucernario corrido */
      for (const sg of [-1, 1]) { const q = f.rect(uc + sg * (w / 2 - 4) - 4.4, uc + sg * (w / 2 - 4) + 4.4, vs - 0.6, vs + 7); if (inside(lote.poly, q)) { E.facade(q, y0, y0 + h + 2, 'ladrillo', WHITE, (h + 2) / 2); E.base(q, y0); E.hip(q, y0 + h + 2, 1.8, V3.col('tejaGris')); } }
      E.door(pt || r, 0, 0.5, { w: 6, h: 3.8, vidrio: true, col: col(0x2b3a4a), marquesina: true, techo: tc, step: false }); E.door(r, 0, 0.27, { w: 3, h: 2.6, vidrio: true, col: col(0x2b3a4a) });
      playa(E, lote, f, uc - w / 2, uc + w / 2, v0 + 1, vs - 1.2, R, 0.5); E.info.h = h + 5; E.info.tipo = 'mall'; return { huella: w * d, pisos: 1 };
    },
    dientes(E, lote, R, o) { /* nave con cubierta en dientes de sierra */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 4, mide(lote, 2, 50)), d = Math.min(D - v0 - 6, mide(lote, 4, 28)); if (w < 18 || d < 12) return null;
      const vs = v0 + 5, r = f.rect(uc - w / 2, uc + w / 2, vs, vs + d); if (!inside(lote.poly, r)) return null; const y0 = E.y0, h = 7;
      const tint = col(pick(R, V3.PINTURAS.metal)); E.facade(r, y0, y0 + h, 'metal', tint, 3.5); E.base(r, y0); E.flat(r, y0 + h, V3.col('tejaGris'));
      const n = Math.max(3, Math.floor(w / 7)), mb = E.mb('plain'), yt = y0 + h; for (let i = 0; i < n; i++) { const q = (k, v, y) => { const p = f.P(uc - w / 2 + (w * k) / n, v); return [p[0], y, p[1]]; }, v1 = vs + d;
        mb.quad(q(i, v1, yt), q(i + 1, v1, yt + 3), q(i + 1, vs, yt + 3), q(i, vs, yt), V3.col('tejaGris'), 1, 1); mb.quad(q(i + 1, vs, yt), q(i + 1, v1, yt), q(i + 1, v1, yt + 3), q(i + 1, vs, yt + 3), col(0x9fc0d0), 1, 1);
        mb.tri(q(i, vs, yt), q(i + 1, vs, yt), q(i + 1, vs, yt + 3), tint); mb.tri(q(i + 1, v1, yt), q(i, v1, yt), q(i + 1, v1, yt + 3), tint); }
      E.door(r, 0, 0.5, { w: 5, h: 4.4, col: col(0x4a525a), step: false }); E.door(r, 0, 0.1, { w: 1.1, h: 2.2, col: col(0x3a3a3a) });
      E.flat(f.rect(f.u0 + 1, f.u1 - 1, 0, vs), y0 + 0.06, V3.col('concreto')); playa(E, lote, f, uc - w / 2, uc - w / 2 + 12, 0.8, vs - 0.8, R, 0.6);
      E.info.h = h + 2.6; E.info.tipo = 'dientes'; return { huella: w * d, pisos: 1 };
    },
    molino(E, lote, R, o) { /* fábrica textil de ladrillo de varias plantas: cuerpo largo y estrecho, tejado bajo, torre de escalera y chimenea */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 3, mide(lote, 2, 44)), d = Math.min(D - v0 - 8, 15); if (w < 18 || d < 9) return null;
      const vs = v0 + 3.4, r = f.rect(uc - w / 2, uc + w / 2, vs, vs + d), tw = f.rect(uc - 3, uc + 3, vs - 3.2, vs + 3); if (!inside(lote.poly, r) || !inside(lote.poly, tw)) return null;
      const y0 = E.y0, fh = 3.9, pisos = PK(3 + Math.floor(R() * 3)), h = pisos * fh, tint = col(pick(R, [0xffffff, 0xe3cbbd, 0xd9b9a6])), techo = V3.col('tejaGris');
      E.facade(r, y0, y0 + h, 'ladrillo', tint, fh); E.base(r, y0); E.gable([r[1], r[2], r[3], r[0]], y0 + h, 2.2, techo, tint);
      E.facade(tw, y0, y0 + h + 4.6, 'ladrillo', tint, fh); E.base(tw, y0); E.hip(tw, y0 + h + 4.6, 3.2, techo, 0.35); E.door(tw, 0, 0.5, { w: 2.4, h: 2.9, col: col(0x4a3a2c), marquesina: true, techo });
      E.door(r, 0, 0.12, { w: 3, h: 3.2, col: col(0x5a4632), step: false }); const c = f.P(uc + w / 2 - 4, vs + d + 4); if (V3.insidePoly(lote.poly, c[0], c[1])) { E.cyl(c[0], y0, c[1], 1.3, h + 9, V3.col('ladrillo'), 0.85); E.info.humo.push([c[0], y0 + h + 9, c[1]]); }
      E.flat(f.rect(f.u0 + 1, f.u1 - 1, vs + d + 0.4, D - 1), y0 + 0.06, V3.col('concreto')); E.info.h = h + 7.8; E.info.tipo = 'molino'; return { huella: w * d, pisos };
    },
    muelles(E, lote, R, o) { /* almacén con muelles de carga y camiones */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 4, mide(lote, 2, 46)), d = Math.min(D - v0 - 14, mide(lote, 4, 22)); if (w < 20 || d < 10) return null;
      const vs = D - d - 1, r = f.rect(uc - w / 2, uc + w / 2, vs, vs + d); if (!inside(lote.poly, r)) return null; const y0 = E.y0, h = 9;
      const tint = col(pick(R, V3.PINTURAS.metal)); E.facade(r, y0, y0 + h, 'metal', tint, 4.5); E.base(r, y0); E.gable(r, y0 + h, 1.6, col(pick(R, [0x8a8f94, 0xa7a39a, 0x6c6f75])), tint);
      const n = Math.max(3, Math.floor(w / 7)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; E.door(r, 0, t, { w: 3.0, h: 3.6, col: col(0x6a737b), step: false, y: y0 + 1.1 });
        const c = f.P(uc - w / 2 + w * t, vs - 6); if (R() < 0.7) E.box([[c[0] - 1.3, c[1] - 5], [c[0] + 1.3, c[1] - 5], [c[0] + 1.3, c[1] + 4], [c[0] - 1.3, c[1] + 4]].map((p, k) => [p[0] * 0 + c[0] + (k === 0 || k === 3 ? -1.3 : 1.3) * f.t[0] + (k < 2 ? -5 : 4) * f.n[0], c[1] + (k === 0 || k === 3 ? -1.3 : 1.3) * f.t[1] + (k < 2 ? -5 : 4) * f.n[1]]), y0 + 0.3, y0 + 3.2, col(pick(R, [0xe8e8e0, 0xb3392e, 0x2f62b8]))); }
      E.box(f.rect(uc - w / 2, uc + w / 2, vs - 1.4, vs), y0, y0 + 1.1, V3.col('concreto')); E.door(r, 0, 0.03, { w: 1.1, h: 2.2, col: col(0x3a3a3a) });
      E.flat(f.rect(f.u0 + 1, f.u1 - 1, 0, vs), y0 + 0.06, V3.col('concreto')); E.info.h = h + 1.6; E.info.tipo = 'muelles'; return { huella: w * d, pisos: 1 };
    },
    tanques(E, lote, R, o) { /* parque de tanques y chimeneas */
      const { f, W, uc, v0, D: D0 } = lote2(lote), gr = D0 - v0 > 72, D = gr ? v0 + 36 : D0; if (W < 22 || D - v0 < 20) return null; const y0 = E.y0, n = Math.max(2, Math.min(gr ? 9 : 5, Math.floor((W - 6) / 10)));
      const gate = f.rect(uc - 5, uc + 5, v0 + 3, v0 + 8); E.facade(gate, y0, y0 + 3.2, 'concreto', WHITE, 3.2); E.flat(gate, y0 + 3.2, V3.col('metal')); E.door(gate, 0, 0.5, { w: 1.6, h: 2.3, col: col(0x3a3a3a) });
      E.flat(f.rect(f.u0 + 1, f.u1 - 1, 1, D0 - 1), y0 + 0.06, V3.col('concreto'));
      for (let i = 0; i < n; i++) { const p = f.P(f.u0 + 5 + i * ((W - 10) / Math.max(1, n - 1)), D * 0.62), rr = 3.6 + R() * 1.6, hh = 6 + R() * 6; if (V3.insidePoly(lote.poly, p[0], p[1])) { E.cyl(p[0], y0, p[1], rr, hh, col(pick(R, [0xe8e8e0, 0xd8d3c4, 0xb3b9be]))); E.cone(p[0], y0 + hh, p[1], rr * 1.02, 1.1, V3.col('metal')); } }
      const ch = f.P(uc, D * 0.28); chimenea(E, ch[0], ch[1], 26, 1.1); E.info.humo.push([ch[0], y0 + 26, ch[1]]);
      if (gr) depositos(E, lote, R, f, D + 1, D0 - 3);
      E.info.h = 26; E.info.cont = 1.5; E.info.tipo = 'tanques'; return { huella: W * D0 * 0.3, pisos: 2 };
    },
    invernadero(E, lote, R, o) { /* naves de invernadero con cubierta translúcida y casa del encargado */
      const { f, W, uc, v0, D } = lote2(lote); if (W < 14 || D - v0 < 16) return null; const y0 = E.y0, hs = rectLocal(f, f.u0 + 2, f.u0 + 9, v0 + 3, v0 + 9); if (!inside(lote.poly, hs)) return null;
      E.facade(hs, y0, y0 + 3, 'estuco', col(pick(R, V3.PINTURAS.estuco)), 3); E.base(hs, y0); E.gable(hs, y0 + 3, 1.6, col(pick(R, V3.TEJAS)), col(0xe8dfcb)); E.door(hs, 0, 0.5, { w: 1.0, h: 2.1, col: col(0x6b4a2f) }); E.info.pop = 2;
      const n = Math.max(1, Math.floor((W - 14) / 8)); for (let i = 0; i < n; i++) { const r = f.rect(f.u0 + 11 + i * 8, f.u0 + 17 + i * 8, v0 + 2, D - 2); if (!inside(lote.poly, r)) continue; const mb = E.mb('plain'); E.plainWalls(r, y0, y0 + 2.2, col(0xcfe0e0)); E.gable(r.slice(1).concat([r[0]]), y0 + 2.2, 2.4, col(0xbfe0d8), col(0xcfe0e0)); E.flat(r, y0 + 0.08, V3.tint('tierra', -0.1)); }
      E.info.h = 5; E.info.emp = 6; E.info.tipo = 'invernadero'; return { huella: W * D * 0.5, pisos: 1 };
    },
    ganado(E, lote, R, o) { /* establo con corral cercado y animales */
      const { f, W, uc, v0, D } = lote2(lote); if (W < 16 || D - v0 < 18) return null; const y0 = E.y0, br = f.rect(f.u0 + 2, f.u1 - 2, v0 + 4, v0 + 4 + Math.min(10, D * 0.35)); if (!inside(lote.poly, br)) return null;
      const rojo = col(pick(R, [0xb3392e, 0x9a3a2d, 0x7a4a30])); E.facade(br, y0, y0 + 4.2, 'metal', rojo, 4.2); E.base(br, y0); E.gable(br, y0 + 4.2, 2.4, col(0x8a8f94), rojo); E.door(br, 0, 0.5, { w: 3.6, h: 3.4, col: col(0x6d2b22), step: false, y: y0 }); E.door(br, 0, 0.1, { w: 1.0, h: 2.1, col: col(0x3a3a3a) });
      const v1 = v0 + 4 + Math.min(10, D * 0.35) + 2; const cor = f.rect(f.u0 + 2, f.u1 - 2, v1, D - 2); if (inside(lote.poly, cor)) { E.flat(cor, y0 + 0.08, V3.tint('tierra', -0.2)); for (let i = 0; i < 4; i++) { const a = cor[i], b = cor[(i + 1) % 4]; E.cerca(a, b, col(0x8a6a44)); } for (let k = 0; k < 6; k++) { const p = f.P(f.u0 + 4 + R() * (W - 8), v1 + 2 + R() * (D - v1 - 5)); const c = col(pick(R, [0xf2f2ee, 0x4a3a2a, 0xc9a97a])); E.box([[p[0] - 0.9, p[1] - 0.45], [p[0] + 0.9, p[1] - 0.45], [p[0] + 0.9, p[1] + 0.45], [p[0] - 0.9, p[1] + 0.45]], y0 + 0.25, y0 + 1.3, c); } }
      E.info.h = 6.6; E.info.emp = 5; E.info.pop = 2; E.info.tipo = 'ganado'; return { huella: W * D * 0.35, pisos: 1 };
    },
    /* ---- comercio nuevo ---- */
    esquina(E, lote, R, o) { /* tienda de barrio: 2 plantas, toldo, rótulo y techo a cuatro aguas */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 3, 13), d = Math.min(D - v0 - 6, 11); if (w < 7 || d < 6) return null;
      const vs = v0 + 3.5, r = f.rect(uc - w / 2, uc + w / 2, vs, vs + d); if (!inside(lote.poly, r)) return null; const y0 = E.y0, fac = pick(R, FL(['ladrillo', 'estuco'])), tint = col(pick(R, V3.PINTURAS[fac])), tc = col(pick(R, TOLDOS)), h = 7.2;
      E.facade(r, y0, y0 + h, fac, tint, 3.6); E.base(r, y0); E.hip(r, y0 + h, 1.9, col(pick(R, V3.TEJAS)));
      E.vitrina(r, 0, 0.08, 0.62, { toldo: tc }); E.door(r, 0, 0.82, { w: 1.2, h: 2.3, vidrio: true, col: col(0x2b3a4a), step: true });
      const rot = f.rect(uc - w / 2 + 0.6, uc + w / 2 - 0.6, vs - 0.5, vs - 0.3); E.box(rot, y0 + 4.2, y0 + 5.3, tc);
      if (R() < 0.6) { const p = f.P(uc + w / 2 + 0.7, vs + d * 0.6); E.cyl(p[0], y0, p[1], 0.35, 1.0, col(0x7a8a8a)); }
      const p2 = f.P(uc, vs + d + 2); if (V3.insidePoly(lote.poly, p2[0], p2[1])) E.tree(p2[0], p2[1]);
      E.info.h = h + 1.9; E.info.tipo = 'esquina'; return { huella: w * d, pisos: 2 };
    },
    restaurante(E, lote, R, o) { /* sala baja con terraza de mesas y sombrillas */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 3, mide(lote, 2, 18)), d = Math.min(D - v0 - 12, mide(lote, 4, 10)); if (w < 10 || d < 6) return null;
      const vs = v0 + 8, r = f.rect(uc - w / 2, uc + w / 2, vs, vs + d); if (!inside(lote.poly, r)) return null; const y0 = E.y0, fac = pick(R, FL(['piedra', 'estuco', 'ladrillo'])), tint = col(pick(R, V3.PINTURAS[fac])), tc = col(pick(R, TOLDOS));
      E.facade(r, y0, y0 + 4.4, fac, tint, 4.4); E.base(r, y0); E.hip(r, y0 + 4.4, 1.4, col(pick(R, V3.TEJAS)));
      E.vitrina(r, 0, 0.1, 0.7, { toldo: tc }); E.door(r, 0, 0.85, { w: 1.4, h: 2.4, vidrio: true, col: col(0x2b3a4a), step: true });
      const ter = f.rect(uc - w / 2, uc + w / 2, vs - 5.5, vs - 0.3); if (inside(lote.poly, ter)) { E.flat(ter, y0 + 0.07, V3.col('concreto'));
        for (let k = 0; k < 3; k++) { const p = f.P(uc - w / 2 + 3 + k * (w - 6) / 2, vs - 3); E.cyl(p[0], y0, p[1], 0.05, 2.4, V3.col('metal')); E.cyl(p[0], y0 + 2.2, p[1], 1.5, 0.35, tc, 0.2); E.cyl(p[0], y0, p[1] + 0.0, 0.55, 0.75, col(0xe9e2d0)); } }
      const p = f.P(uc + w / 2 - 1.5, vs + d - 1.5); E.cyl(p[0], y0 + 4.4, p[1], 0.4, 1.4, V3.col('ladrillo'));
      playa(E, lote, f, uc - w / 2, uc + w / 2, v0 + 0.5, vs - 6, R, 0.5); E.info.h = 5.8; E.info.tipo = 'restaurante'; return { huella: w * d, pisos: 1 };
    },
    mercado(E, lote, R, o) { /* mercado al aire libre: filas de puestos con toldos de colores */
      const { f, W, uc, v0, D } = lote2(lote); if (W < 14 || D - v0 < 12) return null; const y0 = E.y0, zona = f.rect(f.u0 + 1.5, f.u1 - 1.5, v0 + 3, D - 2); if (!inside(lote.poly, zona)) return null;
      E.flat(zona, y0 + 0.07, V3.tint('concreto', -0.05)); const nu = Math.max(2, Math.floor((W - 3) / 5)), nv = Math.max(1, Math.floor((D - v0 - 5) / 7)); let n = 0;
      for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const cu = f.u0 + 3.6 + i * ((W - 7) / Math.max(1, nu - 1 || 1)), cv = v0 + 6 + j * 7; const r = f.rect(cu - 1.8, cu + 1.8, cv - 1.3, cv + 1.3); if (!inside(lote.poly, r)) continue;
        const c = col(pick(R, TOLDOS)); E.box(f.rect(cu - 1.6, cu + 1.6, cv - 1.0, cv + 1.0), y0, y0 + 1.0, col(0x8a6a44)); E.gable(r, y0 + 2.5, 0.6, c, c); for (const [a, b] of [[-1.7, -1.2], [1.7, -1.2], [-1.7, 1.2], [1.7, 1.2]]) { const p = f.P(cu + a, cv + b); E.cyl(p[0], y0, p[1], 0.07, 2.5, V3.col('metal')); } n++; }
      if (n < 2) return null; const g = f.rect(uc - 2.5, uc + 2.5, v0 + 0.5, v0 + 2.2); E.box(g, y0, y0 + 3.2, col(0xd9cfb8)); E.door(g, 0, 0.5, { w: 1.2, h: 2.2, col: col(0x6b4a2f) });
      E.info.h = 4; E.info.tipo = 'mercado'; return { huella: n * 14, pisos: 1 };
    },
    concesionario(E, lote, R, o) { /* sala de vidrio con autos expuestos y playa */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 4, mide(lote, 2, 26)), d = Math.min(D - v0 - 14, mide(lote, 4, 12)); if (w < 14 || d < 7) return null;
      const vs = D - d - 1.5, r = f.rect(uc - w / 2, uc + w / 2, vs, vs + d); if (!inside(lote.poly, r)) return null; const y0 = E.y0, tc = col(pick(R, TOLDOS));
      E.facade(r, y0, y0 + 4.8, 'vidrio', col(0xa9cdee), 4.8); E.base(r, y0); E.flat(r, y0 + 4.8, V3.tint('concreto', -0.1)); const al = f.rect(uc - w / 2 - 0.6, uc + w / 2 + 0.6, vs - 1.8, vs + d * 0.4); if (inside(lote.poly, al)) E.box(al, y0 + 4.8, y0 + 5.4, tc);
      E.door(r, 0, 0.5, { w: 3.2, h: 3.0, vidrio: true, col: col(0x2b3a4a), step: false });
      const p = f.P(uc - w / 2 + 1.4, vs - 2.5); E.cyl(p[0], y0, p[1], 0.12, 7, V3.col('metal')); E.box([[p[0] - 1.2, p[1] - 0.2], [p[0] + 1.2, p[1] - 0.2], [p[0] + 1.2, p[1] + 0.2], [p[0] - 1.2, p[1] + 0.2]], y0 + 7, y0 + 8.3, tc);
      E.flat(f.rect(f.u0 + 1, f.u1 - 1, 0.6, vs - 0.3), y0 + 0.06, V3.col('asfalto')); for (let k = 0; k < Math.floor((W - 4) / 3.2); k++) { if (R() < 0.8) { const q = f.P(f.u0 + 2.6 + k * 3.2, vs - 5); coche(E, q[0], q[1], f.t[0], f.t[1], f.n[0], f.n[1], col(pick(R, COCHES))); } if (R() < 0.6) { const q = f.P(f.u0 + 2.6 + k * 3.2, vs - 10); if (vs > 14) coche(E, q[0], q[1], f.t[0], f.t[1], f.n[0], f.n[1], col(pick(R, COCHES))); } }
      for (let v = vs - 19; v > 5; v -= 9) for (let u = f.u0 + 3; u < f.u1 - 2.5; u += 3.2) if (R() < 0.7) { const q = f.P(u, v); if (V3.insidePoly(lote.poly, q[0], q[1])) coche(E, q[0], q[1], f.t[0], f.t[1], f.n[0], f.n[1], col(pick(R, COCHES))); } /* lotes grandes: más filas de autos en venta */
      E.info.h = 8.3; E.info.tipo = 'concesionario'; return { huella: w * d, pisos: 1 };
    },
    oficinasL(E, lote, R, o) { /* oficinas en L: dos alas de alturas distintas, cornisa y torreón de escalera */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 4, mide(lote, 2, 34)), d = Math.min(D - v0 - 6, mide(lote, 4, 24)); if (w < 18 || d < 14) return null; const y0 = E.y0, fh = 3.6, vs = v0 + 4;
      const a = f.rect(uc - w / 2, uc + w / 2, vs, vs + Math.min(d - 3, Math.max(11, Math.min(20, w * 0.27))));
      const left = R() < 0.5, ub0 = left ? uc - w / 2 : uc + w / 2 - 12, rb = f.rect(ub0, ub0 + 12, vs + Math.min(d - 3, Math.max(11, Math.min(20, w * 0.27))), vs + d); if (!inside(lote.poly, a) || !inside(lote.poly, rb)) return null;
      const fac = pick(R, ['piedra', 'ladrillo', 'concreto', 'vidrio']), tint = col(pick(R, V3.PINTURAS[fac] || [0xffffff])), pa = PX(3 + Math.floor(R() * 2)), pb = PX(pa + 1 + Math.floor(R() * 2)), al = Math.max(11, Math.min(20, w * 0.27)); /* al: fondo de cada ala */
      E.block(a, y0, y0 + pa * fh + 1, { fac, tint, floorH: fh, gh: 4.4, roof: V3.tint('concreto', -0.1), facBase: 'vidrio', tintBase: col(0xa9cdee) }); E.base(a, y0);
      E.block(rb, y0, y0 + pb * fh + 1, { fac, tint, floorH: fh, gh: 4.4, roof: V3.tint('concreto', -0.1) }); E.base(rb, y0);
      const cor = f.rect(uc - w / 2 - 0.4, uc + w / 2 + 0.4, vs - 0.4, vs + 11.4); if (inside(lote.poly, cor)) E.plainWalls(cor, y0 + pa * fh + 1, y0 + pa * fh + 1.6, V3.tint('piedra', 0.1));
      E.door(a, 0, 0.5, { w: 2.6, h: 3.0, vidrio: true, col: col(0x2b3a4a), marquesina: true, techo: V3.col('metal'), step: true });
      if (w > 45) { /* parque de oficinas: césped y árboles al frente, con camino de entrada */
        for (const [a0, b0] of [[f.u0 + 1.5, uc - 2.5], [uc + 2.5, f.u1 - 1.5]]) { E.flat(f.rect(a0, b0, 1.5, vs - 2.5), y0 + 0.07, V3.col('pasto')); for (let u = a0 + 4; u < b0 - 2; u += 9) for (let v = 5; v < vs - 5; v += 8) if (R() < 0.75) { const q = f.P(u + R() * 3, v + R() * 2); E.tree(q[0], q[1]); } }
        const p0 = vs + d + 2; if (D - p0 > 16) playa(E, lote, f, uc - w / 2, uc + w / 2, p0, D - 1.5, R, 0.55); }
      playa(E, lote, f, left ? uc + w / 2 - 14 : uc - w / 2 + 2, left ? uc + w / 2 + 0 : uc - w / 2 + 16, vs + 12, vs + d, R, 0.55); const p = f.P(uc, vs - 2); if (V3.insidePoly(lote.poly, p[0], p[1])) E.tree(p[0], p[1]);
      E.info.h = pb * fh + 1; E.info.tipo = 'oficinasL'; return { huella: w * 11 + 12 * (d - 11), pisos: Math.round((pa + pb) / 2) };
    },
    hotel(E, lote, R, o) { /* zócalo ancho con torre retranqueada, marquesina y remate a cuatro aguas */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 4, mide(lote, 2, 30)), d = Math.min(D - v0 - 6, mide(lote, 4, 20)); if (w < 16 || d < 12) return null; const y0 = E.y0, vs = v0 + 4;
      const pod = f.rect(uc - w / 2, uc + w / 2, vs, vs + d), tw = f.rect(uc - w / 2 + 3, uc + w / 2 - 3, vs + 3, vs + d - 3); if (!inside(lote.poly, pod)) return null;
      const fac = pick(R, FL(['piedra', 'estuco', 'ladrillo'])), tint = col(pick(R, V3.PINTURAS[fac])), np = Math.max(3, Math.round(PK(3 + Math.floor(R() * 4)) * V3.ESTILO.pisosK));
      E.block(pod, y0, y0 + 8.4, { fac: 'piedra', tint: V3.tint('piedra', 0.1), floorH: 4.2, roof: V3.tint('concreto', -0.05) }); E.base(pod, y0);
      E.block(tw, y0 + 8.4, y0 + 8.4 + np * 3.3, { fac, tint, floorH: 3.3, roof: V3.tint('concreto', -0.1) }); E.hip(tw, y0 + 8.4 + np * 3.3 + 1, 2.4, V3.col('tejaGris'));
      balcon(E, lote, tw, 2, y0 + 8.4 + 3.3, { d: 1.0, slab: V3.tint('concreto', 0.15), railC: col(0x4a525a), seg: 0.5 });
      E.door(pod, 0, 0.5, { w: 3.0, h: 3.2, vidrio: true, col: col(0x2b3a4a), marquesina: true, techo: col(pick(R, TOLDOS)), step: false });
      playa(E, lote, f, uc - w / 2, uc + w / 2, v0 + 0.6, vs - 1, R, 0.45); E.info.h = 8.4 + np * 3.3 + 3.4; E.info.tipo = 'hotel'; return { huella: w * d * 0.8, pisos: 2 + np };
    },
    /* ---- residencial con volumen ---- */
    resL(E, lote, R, o) { /* bloque en L con alas de distinta altura y cubiertas a cuatro aguas o plana */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 4, 30), d = Math.min(D - v0 - 6, 22); if (w < 16 || d < 13) return null; const y0 = E.y0, vs = v0 + 4, fh = 3.1, left = R() < 0.5;
      const a = f.rect(uc - w / 2, uc + w / 2, vs, vs + 9), ub0 = left ? uc - w / 2 : uc + w / 2 - 9, b = f.rect(ub0, ub0 + 9, vs + 9, vs + d); if (!inside(lote.poly, a) || !inside(lote.poly, b)) return null;
      const fac = pick(R, V3.ESTILO.medio), tint = col(pick(R, V3.PINTURAS[fac] || [0xffffff])), pa = 3 + (R() < 0.5 ? 1 : 0), pb = pa + (R() < 0.6 ? 1 : 0), techo = col(pick(R, V3.TEJAS)), hip = R() < 0.55;
      E.facade(a, y0, y0 + pa * fh, fac, tint, fh); E.base(a, y0); E.facade(b, y0, y0 + pb * fh, fac, tint, fh); E.base(b, y0);
      if (hip) { E.hip(a, y0 + pa * fh, 2.0, techo); E.hip(b, y0 + pb * fh, 2.4, techo); } else { E.flat(a, y0 + pa * fh, V3.tint('concreto', -0.1)); E.plainWalls(a, y0 + pa * fh, y0 + pa * fh + 0.8, V3.tint('concreto', 0.1)); E.flat(b, y0 + pb * fh, V3.tint('concreto', -0.1)); E.plainWalls(b, y0 + pb * fh, y0 + pb * fh + 0.8, V3.tint('concreto', 0.1)); }
      for (let k = 1; k < pa; k++) balcon(E, lote, a, 2, y0 + k * fh, { d: 1.2, slab: V3.tint('concreto', 0.15), railC: col(0x4a525a), seg: 0.5 });
      E.door(a, 0, 0.5, { w: 1.8, h: 2.5, vidrio: true, col: col(0x2b3a4a), marquesina: true, techo: V3.col('metal') });
      const p = f.P(left ? uc + w / 2 - 4 : uc - w / 2 + 4, vs + 9 + 4); if (V3.insidePoly(lote.poly, p[0], p[1])) { E.tree(p[0], p[1]); } playa(E, lote, f, uc - w / 2, uc + w / 2, v0 + 0.6, vs - 0.6, R, 0.6);
      E.info.h = pb * fh + 2.4; E.info.tipo = 'resL'; return { huella: w * 9 + 9 * (d - 9), pisos: Math.round((pa + pb) / 2) };
    },
    terrazas(E, lote, R, o) { /* edificio escalonado: cada planta superior se retranquea y deja terraza con barandilla */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 4, 26), d = Math.min(D - v0 - 6, 16); if (w < 14 || d < 10) return null; const y0 = E.y0, vs = v0 + 4, fh = 3.1, n = 3 + (R() < 0.5 ? 1 : 0);
      const fac = pick(R, V3.ESTILO.medio), tint = col(pick(R, V3.PINTURAS[fac] || [0xffffff])); let hh = 0, huella = 0;
      for (let k = 0; k < n; k++) { const sh = k * 2.2, r = f.rect(uc - w / 2 + sh * 0.6, uc + w / 2 - sh * 0.6, vs + sh * 0.3, vs + d - sh * 0.1 - (k ? 0 : 0)); if (!inside(lote.poly, r)) break;
        E.facade(r, y0 + hh, y0 + hh + fh + 0.2, fac, tint, fh); if (k === 0) E.base(r, y0); E.flat(r, y0 + hh + fh + 0.2, V3.tint('concreto', -0.05)); E.plainWalls(r, y0 + hh + fh + 0.2, y0 + hh + fh + 1.0, V3.tint('concreto', 0.15)); if (k === 0) huella = w * d; hh += fh + 0.2; }
      if (hh === 0) return null; E.door(f.rect(uc - w / 2, uc + w / 2, vs, vs + d), 0, 0.5, { w: 1.8, h: 2.5, vidrio: true, col: col(0x2b3a4a), marquesina: true, techo: V3.col('metal') });
      playa(E, lote, f, uc - w / 2, uc + w / 2, v0 + 0.6, vs - 0.6, R, 0.6); E.info.h = hh + 1; E.info.tipo = 'terrazas'; return { huella, pisos: Math.max(2, Math.round(n * 0.85)) };
    },
    /* ---- propios de algunos movimientos ---- */
    villaModerna(E, lote, R, o) { /* volúmenes blancos apilados, voladizo, vidrio corrido y piscina */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 3.5, mide(lote, 2, 13)), d = Math.min(D - v0 - 9, mide(lote, 4, 9)); if (w < 7.5 || d < 5.5) return null; const y0 = E.y0, md = V3.medDe(lote), bajo = PMAX === 1, vs = v0 + (md && md[3] ? md[1] - 1.2 : 5), s = R() < 0.5 ? 1 : -1;
      const a = f.rect(uc - w / 2, uc + w / 2, vs + 1.2, vs + d); if (!inside(lote.poly, a)) return null; const w2 = w * 0.62, c2 = uc + s * (w - w2) / 2, b = f.rect(c2 - w2 / 2, c2 + w2 / 2, vs - 0.6, vs + d * 0.8), t = col(pick(R, [0xffffff, 0xf0ece4, 0xd9d4ca])), mad = col(pick(R, [0x9a6a42, 0x7a5236, 0x4a4f54]));
      E.plainWalls(a, y0, y0 + 3.1, t); E.base(a, y0); E.box(f.rect(uc - w / 2 - 0.5, uc + w / 2 + 0.5, vs + 0.5, vs + d + 0.5), y0 + 3.1, y0 + 3.45, col(0xf4f1ea)); if (!bajo && inside(lote.poly, b)) { E.plainWalls(b, y0 + 3.4, y0 + 6.58, R() < 0.5 ? mad : t); { const al = inset(b, -0.35) || b; E.box(al, y0 + 6.3, y0 + 6.6, col(0xf4f1ea)); E.flat(al, y0 + 6.3, col(0xd8d4cb)); } }
      const vid = (u0, u1, v, ya, yb) => { const p = f.P(u0, v - 0.05), q = f.P(u1, v - 0.05), mb = E.mb('vidrio'), n = Math.max(1, Math.round((u1 - u0) / 2.4)); mb.quad([p[0], ya, p[1]], [q[0], ya, q[1]], [q[0], yb, q[1]], [p[0], yb, p[1]], col(0xa9cdee), n / 4, 0.25); };
      const du = uc - s * w * 0.32; vid(Math.min(uc - s * w * 0.18, uc + s * w * 0.46), Math.max(uc - s * w * 0.18, uc + s * w * 0.46), vs + 1.2, y0 + 0.3, y0 + 2.8);
      if (!bajo) { vid(c2 - w2 * 0.42, c2 + w2 * 0.42, vs - 0.6, y0 + 3.9, y0 + 5.9); vid(c2 - w2 * 0.3, c2 + w2 * 0.3, vs + d * 0.8 + 0.1, y0 + 3.9, y0 + 5.9); }
      else { /* una sola planta: lucernario sobre el salón, muro de madera junto a la puerta y cochera para dos autos */ const lu = f.rect(uc + s * w * 0.14 - w * 0.2, uc + s * w * 0.14 + w * 0.2, vs + d * 0.35, vs + d * 0.7); E.plainWalls(lu, y0 + 3.45, y0 + 4.2, col(0xa9cdee)); E.box(inset(lu, -0.5) || lu, y0 + 4.2, y0 + 4.4, col(0xf4f1ea)); if (w > 18) { E.box(f.rect(uc - s * w * 0.32 - 2.2, uc - s * w * 0.32 - 1.1, vs + 0.7, vs + 1.25), y0, y0 + 3.1, mad); const g = uc - s * (w / 2 - 3.2); if (Math.abs(g - du) > 3.6) { E.door(a, 0, (g - (uc - w / 2)) / w, { w: 4.8, h: 2.3, col: mad, step: false, garaje: true }); E.flat(f.rect(g - 2.7, g + 2.7, 0.2, vs + 1.1), y0 + 0.07, V3.col('concreto')); } } }
      E.door(a, 0, (du - (uc - w / 2)) / w, { w: 1.1, h: 2.3, col: mad, frame: col(0x3a4046), porche: false }); E.flat(f.rect(du - 0.8, du + 0.8, 0.3, vs + 0.3), y0 + 0.07, V3.col('concreto'));
      { const p = f.P(c2 + s * (w2 / 2 - 0.3), vs - 0.4); if (!bajo) E.cyl(p[0], y0, p[1], 0.09, 3.45, col(0x3a4046)); }
      const pi = f.rect(uc - 3.2, uc + 3.2, vs + d + 2.4, vs + d + 5.2); if (inside(lote.poly, pi)) { E.flat(f.rect(uc - 4.2, uc + 4.2, vs + d + 0.5, vs + d + 6.1).map((p) => p), y0 + 0.06, col(0xcfc8ba)); E.flat(pi, y0 + 0.1, col(0x4fb0c4)); }
      for (let k = 0; k < 2; k++) { const p = f.P(uc + (k ? 1 : -1) * (W / 2 - 1.6), D - 2.5); if (V3.insidePoly(lote.poly, p[0], p[1])) E.tree(p[0], p[1]); } E.info.h = bajo ? 4.4 : 6.6; return { huella: w * d, pisos: bajo ? 1 : 2 };
    },
    casaPatio(E, lote, R, o) { /* cuatro crujías alrededor de un patio con galería y fuente */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 2, 17), d = Math.min(D - v0 - 4, 17), g = Math.min(4.2, Math.min(w, d) * 0.3); if (w < 10.5 || d < 11) return null; const y0 = E.y0, vs = v0 + 1.8, fac = pick(R, FL(['estuco'])), tint = col(pick(R, V3.PINTURAS[fac] || [0xffffff])), te = col(pick(R, V3.TEJAS)), h = 3.7;
      const u0 = uc - w / 2, u1 = uc + w / 2, v1 = vs + d, L = [f.rect(u0, u1, vs, vs + g), f.rect(u0, u1, v1 - g, v1), f.rect(u0, u0 + g, vs + g, v1 - g), f.rect(u1 - g, u1, vs + g, v1 - g)]; if (!inside(lote.poly, f.rect(u0, u1, vs, v1))) return null;
      const alto = R() < 0.4 ? h + 3.1 : h; L.forEach((r, i) => { const hh = i === 0 ? alto : h; E.facade(r, y0, y0 + hh, fac, tint, i === 0 && alto > h ? 3.4 : h); E.base(r, y0); if (MV && MV.plano) E.hip(r, y0 + hh, 1, te); else if (i < 2) E.hip(r, y0 + hh, 1.1, te, 0.4); else E.gable(rot4(r), y0 + hh, 0.85, te, tint); });
      E.flat(f.rect(u0 + g, u1 - g, vs + g, v1 - g), y0 + 0.08, col(0xc79a72)); const c = f.P(uc, vs + d / 2); E.cyl(c[0], y0, c[1], 0.9, 0.55, V3.col('piedra')); E.cyl(c[0], y0 + 0.5, c[1], 0.75, 0.08, col(0x4fb0c4)); E.cyl(c[0], y0, c[1], 0.16, 1.3, V3.col('piedra'));
      for (const su of [-1, 1]) for (const sv of [-1, 1]) { const p = f.P(uc + su * (w / 2 - g - 0.5), vs + d / 2 + sv * (d / 2 - g - 0.5)); E.cyl(p[0], y0, p[1], 0.14, 2.9, col(0xf4f0e6)); }
      E.door(L[0], 0, 0.5, { w: 1.7, h: 2.7, col: col(pick(R, PUERTAS)), step: true }); E.info.h = alto + 1.1; return { huella: w * d - (w - 2 * g) * (d - 2 * g), pisos: alto > h ? 2 : 1 };
    },
    casaTrad(E, lote, R, o) { /* casa de madera sobre plataforma, doble techo de aleros anchos, jardín y muro */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 4.5, 11), d = Math.min(D - v0 - 9, 8.5); if (w < 7 || d < 5.5) return null; const y0 = E.y0, vs = v0 + 5.5, r = f.rect(uc - w / 2, uc + w / 2, vs, vs + d), pl = f.rect(uc - w / 2 - 1.1, uc + w / 2 + 1.1, vs - 1.3, vs + d + 0.9); if (!inside(lote.poly, pl)) return null;
      const te = col(pick(R, V3.TEJAS)), tint = col(pick(R, V3.PINTURAS.celosia)), mad = col(0x6a4a34), two = R() < 0.55; E.box(pl, y0 - 0.3, y0 + 0.4, mad); E.facade(r, y0 + 0.4, y0 + 3.4, 'celosia', tint, 3); E.base(r, y0);
      E.hip(r, y0 + 3.4, 1.5, te, 1.5); if (two) { const r2 = f.rect(uc - w * 0.32, uc + w * 0.32, vs + d * 0.18, vs + d * 0.82); E.facade(r2, y0 + 3.4, y0 + 6.7, 'celosia', tint, 3.2); E.hip(r2, y0 + 6.7, 1.7, te, 1.2); }
      for (let k = 0; k <= 4; k++) { const p = f.P(uc - w / 2 - 0.8 + (w + 1.6) * k / 4, vs - 1.1); E.box([[p[0] - 0.09, p[1] - 0.09], [p[0] + 0.09, p[1] - 0.09], [p[0] + 0.09, p[1] + 0.09], [p[0] - 0.09, p[1] + 0.09]], y0 + 0.4, y0 + 3.2, mad); }
      E.door(r, 0, 0.5, { w: 1.5, h: 2.2, y: y0 + 0.4, col: col(0xe9dfc4), frame: mad, step: false }); for (let k = 0; k < 5; k++) { const p = f.P(uc + (k % 2 ? 0.25 : -0.2), 0.9 + k * (vs - 2.4) / 5); E.cyl(p[0], y0, p[1], 0.42, 0.12, V3.col('piedra')); }
      const muro = (u0, u1, vv) => { const q = f.rect(u0, u1, vv, vv + 0.35); if (inside(lote.poly, q)) { E.box(q, y0, y0 + 1.5, col(0xf0ebdd)); E.box(inset(q, -0.18) || q, y0 + 1.5, y0 + 1.7, te); } }; muro(f.u0 + 0.8, uc - 1.4, v0 + 0.7); muro(uc + 1.4, f.u1 - 0.8, v0 + 0.7);
      const li = f.P(uc + w * 0.36, v0 + 3); E.cyl(li[0], y0, li[1], 0.16, 0.9, V3.col('piedra')); E.cone(li[0], y0 + 1.2, li[1], 0.5, 0.4, V3.col('piedra')); E.cyl(li[0], y0 + 0.9, li[1], 0.26, 0.3, V3.col('piedra'));
      for (const p of [f.P(uc - W / 2 + 2.2, v0 + 3), f.P(uc + W / 2 - 2.4, D - 2.5)]) if (V3.insidePoly(lote.poly, p[0], p[1])) E.tree(p[0], p[1]); E.info.h = two ? 8.4 : 5; return { huella: w * d, pisos: two ? 2 : 1 };
    },
    claustro(E, lote, R, o) { /* apartamentos alrededor de un patio con galerías */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 3, 30), d = Math.min(D - v0 - 4, 28), g = 7; if (w < 20 || d < 20) return null; const y0 = E.y0, vs = v0 + 2, u0 = uc - w / 2, u1 = uc + w / 2, v1 = vs + d; if (!inside(lote.poly, f.rect(u0, u1, vs, v1))) return null;
      const fac = pick(R, FL(['estuco'])), tint = col(pick(R, V3.PINTURAS[fac] || [0xffffff])), te = col(pick(R, V3.TEJAS)), p = 3 + (R() < 0.4 ? 1 : 0), fh = 3.3, h = p * fh; const L = [f.rect(u0, u1, vs, vs + g), f.rect(u0, u1, v1 - g, v1), f.rect(u0, u0 + g, vs + g, v1 - g), f.rect(u1 - g, u1, vs + g, v1 - g)];
      L.forEach((r, i) => { const hh = h - (i === 1 ? fh : 0); E.facade(r, y0, y0 + hh, fac, tint, fh); E.base(r, y0); if (i < 2 || (MV && MV.plano)) E.hip(r, y0 + hh, 1.7, te); else E.gable(rot4(r), y0 + hh - 0.02, 1.4, te, tint); });
      const bl = col(0xf4f0e6), pa = f.rect(u0 + g, u1 - g, vs + g, v1 - g); E.flat(pa, y0 + 0.08, col(0xc79a72)); for (let k = 1; k < p; k++) { const q = inset(pa, 1.3), n = 4; if (q) for (let i = 0; i < n; i++) { const j = (i + 1) % n; E.box([pa[i], pa[j], q[j], q[i]], y0 + k * fh - 0.2, y0 + k * fh, bl); } }
      { const q = inset(pa, 1.25); if (q) for (let i = 0; i < 4; i++) { E.cyl(q[i][0], y0, q[i][1], 0.18, (p - 1) * fh, bl); const j = (i + 1) % 4, m = [(q[i][0] + q[j][0]) / 2, (q[i][1] + q[j][1]) / 2]; E.cyl(m[0], y0, m[1], 0.18, (p - 1) * fh, bl); } }
      const c = f.P(uc, vs + d / 2); E.cyl(c[0], y0, c[1], 1.3, 0.6, V3.col('piedra')); E.cyl(c[0], y0 + 0.55, c[1], 1.1, 0.08, col(0x4fb0c4)); for (const s of [-1, 1]) { const t = f.P(uc + s * 3, vs + d / 2 + s * 2.5); E.tree(t[0], t[1], 0.6); }
      E.door(L[0], 0, 0.5, { w: 2.6, h: 3, col: col(0x5a3a26), step: true }); E.info.h = h + 1.7; return { huella: w * d - (w - 2 * g) * (d - 2 * g), pisos: p };
    },
    bar(E, lote, R, o) { /* bar de barrio: frente de madera, letrero de neón y terraza con barra */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 3, 14), d = Math.min(D - v0 - 9, 11); if (w < 8 || d < 6) return null; const y0 = E.y0, vs = v0 + 6, r = f.rect(uc - w / 2, uc + w / 2, vs, vs + d); if (!inside(lote.poly, r)) return null;
      const fac = pick(R, FL(['ladrillo', 'estuco'])), tint = col(pick(R, V3.PINTURAS[fac] || [0xffffff])), mad = col(pick(R, [0x5a3426, 0x3f4a3a, 0x3a3f52])), ne = col(pick(R, [0xff5a7a, 0x4ae0d0, 0xffb23a])), h = 6.6; E.facade(r, y0, y0 + h, fac, tint, 3.3); E.base(r, y0); E.hip(r, y0 + h, 1.5, col(pick(R, V3.TEJAS)));
      const q = (a, b, v, vb) => f.rect(uc + a, uc + b, vs + v, vs + vb); E.box(q(-w / 2 + 0.3, w / 2 - 0.3, -0.35, 0), y0 + 2.9, y0 + 3.6, mad); E.plainWalls(q(-w / 2 + 0.6, w / 2 - 0.6, -0.4, 0), y0 + 3.05, y0 + 3.4, ne, (i) => i === 0); E.vitrina(r, 0, 0.06, 0.4, { h: 2, toldo: mad }); E.vitrina(r, 0, 0.62, 0.94, { h: 2, toldo: mad }); E.door(r, 0, 0.51, { w: 1.3, h: 2.3, col: mad });
      E.box(q(w / 2 - 0.2, w / 2 + 0.15, -1.6, -0.2), y0 + 3.9, y0 + 6.1, col(0x23272c)); E.box(q(w / 2 - 0.26, w / 2 + 0.21, -1.35, -0.45), y0 + 4.2, y0 + 5.6, ne);
      const ter = f.rect(uc - w / 2, uc + w / 2, vs - 5, vs - 0.2); E.flat(ter, y0 + 0.08, col(0x8a6a4c)); for (let k = 0; k < 4; k++) { const p = f.P(uc - w / 2 + 1.8 + k * (w - 3.6) / 3, vs - 3.2); E.cyl(p[0], y0, p[1], 0.5, 0.95, col(0x6a4a34)); for (const s of [-0.9, 0.9]) { const a = f.P(uc - w / 2 + 1.8 + k * (w - 3.6) / 3 + s, vs - 3.2); E.cyl(a[0], y0, a[1], 0.2, 0.7, mad); } }
      for (const s of [-1, 1]) { const p = f.P(uc + s * (w / 2 - 0.2), vs - 4.8); E.cyl(p[0], y0, p[1], 0.06, 3, mad); } { const a = f.P(uc - w / 2 + 0.2, vs - 4.8), b = f.P(uc + w / 2 - 0.2, vs - 4.8), mb = E.mb('plain'); for (let k = 0; k < 9; k++) { const t = (k + 0.5) / 9, x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; E.cyl(x, y0 + 2.9 - Math.sin(t * Math.PI) * 0.4, z, 0.13, 0.2, ne); } }
      const p2 = f.P(uc, vs + d + 1.8); if (V3.insidePoly(lote.poly, p2[0], p2[1])) E.tree(p2[0], p2[1]); E.info.h = 8; return { huella: w * d, pisos: 2 };
    },
    cineDeco(E, lote, R, o) { /* cine de barrio: sala, frente escalonado, marquesina y torre con letrero */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 3, mide(lote, 2, 20)), d = Math.min(D - v0 - 4, mide(lote, 4, 28)); if (w < 12 || d < 14) return null; const y0 = E.y0, vs = v0 + 2.5, r = f.rect(uc - w / 2, uc + w / 2, vs, vs + d), sala = f.rect(uc - w / 2 + 1, uc + w / 2 - 1, vs + 6, vs + d); if (!inside(lote.poly, r)) return null;
      const c1 = col(pick(R, V3.PINTURAS.estuco)), ac = col(pick(R, (MV && MV.acentos) || [0x2f6f6a])), ac2 = col(pick(R, [0xd8482e, 0xe0a83a, 0x2f8a8a])), bl = col(0xf6f1e6), q = (a, b, v, vb) => f.rect(uc + a, uc + b, vs + v, vs + vb);
      E.plainWalls(sala, y0, y0 + 9, c1.clone().multiplyScalar(0.9)); E.base(sala, y0); E.flat(sala, y0 + 9, V3.tint('concreto', -0.1)); for (let k = 0; k < 4; k++) { const vv = 7 + k * (d - 8) / 4; for (const s of [-1, 1]) E.box(q(s > 0 ? w / 2 - 1 : -w / 2 + 0.6, s > 0 ? w / 2 - 0.6 : -w / 2 + 1, vv, vv + 0.6), y0, y0 + 9.5, bl); }
      const fr = q(-w / 2, w / 2, 0, 6); E.plainWalls(fr, y0, y0 + 9.5, c1); E.base(fr, y0); E.flat(fr, y0 + 9.5, V3.tint('concreto', -0.05)); [[0.34, 11.2], [0.22, 12.8], [0.1, 16.5]].forEach(([k, h], i) => E.box(q(-w * k, w * k, -0.25 * (i + 1), 5 - i), y0 + 4.6, y0 + h, i === 2 ? ac : i === 1 ? bl : c1));
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) { const u = s * (w * 0.36 + k * 0.75); E.box(q(u - 0.14, u + 0.14, -0.3, 0), y0 + 4.6, y0 + 10 - k * 0.5, k === 1 ? ac : bl); }
      const m = q(-w * 0.38, w * 0.38, -2.1, 0); E.box(m, y0 + 3.7, y0 + 4.7, bl); E.plainWalls(q(-w * 0.38 - 0.05, w * 0.38 + 0.05, -2.15, 0), y0 + 3.85, y0 + 4.05, ac2); E.plainWalls(q(-w * 0.38 - 0.05, w * 0.38 + 0.05, -2.15, 0), y0 + 4.4, y0 + 4.55, ac2);
      E.box(q(-0.45, 0.45, -2, -0.7), y0 + 5.4, y0 + 15, ac2); for (let k = 0; k < 6; k++) E.box(q(-0.5, 0.5, -1.75, -0.95), y0 + 6 + k * 1.45, y0 + 6.9 + k * 1.45, bl);
      for (const t of [0.36, 0.5, 0.64]) E.door(fr, 0, t, { w: 1.7, h: 2.7, vidrio: true, col: col(0x2b3a4a), step: false }); for (const [a, b] of [[0.06, 0.24], [0.76, 0.94]]) E.vitrina(fr, 0, a, b, { h: 2.1, toldo: ac }); E.info.h = 16.5; return { huella: w * d, pisos: 1 };
    },
    /* ---- industria nueva ---- */
    taller(E, lote, R, o) { /* taller mecánico: nave pequeña con cubierta a un agua, portón, rótulo y patio de autos */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 4, mide(lote, 2, 20)), d = Math.min(D - v0 - 8, mide(lote, 4, 12)); if (w < 10 || d < 7) return null;
      const vs = D - d - 1.5, r = f.rect(uc - w / 2, uc + w / 2, vs, vs + d); if (!inside(lote.poly, r)) return null; const y0 = E.y0, tint = col(pick(R, [0xb9b4a6, 0x9aa3a8, 0xcfc6b0, 0xa88a72]));
      E.facade(r, y0, y0 + 5.2, 'estuco', tint, 5.2); E.base(r, y0); { const mb = E.mb('plain'), q = (k, y) => [r[k][0], y, r[k][1]], a = y0 + 5.2, b2 = y0 + 7.4, tj = V3.col('tejaGris'); mb.quad(q(3, a), q(2, a), q(1, b2), q(0, b2), tj, 1, 1); mb.quad(q(0, a), q(1, a), q(1, b2), q(0, b2), tint, 1, 1); mb.tri(q(1, a), q(2, a), q(1, b2), tint); mb.tri(q(3, a), q(0, a), q(0, b2), tint); }
      for (let k = 0; k < 2; k++) E.door(r, 0, 0.28 + k * 0.4, { w: 3.4, h: 3.4, col: col(pick(R, [0x6a737b, 0x8a3a2d, 0x2f4f6b])), step: false, y: y0 }); E.door(r, 0, 0.92, { w: 1.0, h: 2.1, col: col(0x3a3a3a), step: true });
      const rt = f.rect(uc - w / 2 + 1, uc + w / 2 - 1, vs - 0.3, vs - 0.1); E.box(rt, y0 + 5.5, y0 + 6.8, col(pick(R, TOLDOS)));
      E.flat(f.rect(f.u0 + 1, f.u1 - 1, 0.5, vs), y0 + 0.06, V3.col('concreto')); for (let k = 0; k < 3; k++) { const q = f.P(f.u0 + 3 + k * 4, vs * 0.5); if (vs > 5 && R() < 0.7 && V3.insidePoly(lote.poly, q[0], q[1])) coche(E, q[0], q[1], f.t[0], f.t[1], f.n[0], f.n[1], col(pick(R, COCHES))); }
      for (let k = 0; k < 3; k++) { const q = f.P(uc + w / 2 - 2 - k * 1.2, vs + d + 1); if (V3.insidePoly(lote.poly, q[0], q[1])) E.cyl(q[0], y0, q[1], 0.45, 1.0, col(pick(R, [0x2f62b8, 0xb3392e, 0x3a3a3a]))); }
      E.info.h = 7.4; E.info.emp = 6; E.info.tipo = 'taller'; return { huella: w * d, pisos: 1 };
    },
    aserradero(E, lote, R, o) { /* cobertizo abierto, pilas de troncos, cinta y tolva con chimenea */
      const { f, W, uc, v0, D } = lote2(lote); if (W < 22 || D - v0 < 20) return null; const y0 = E.y0, sh = f.rect(f.u0 + 2, f.u0 + 16, D - 14, D - 2); if (!inside(lote.poly, sh)) return null;
      const tin = col(0x8a8f94); E.plainWalls(sh, y0, y0 + 5.5, col(0x8a6a44), (i) => i !== 0); E.gable(sh, y0 + 5.5, 2.0, tin, col(0x8a6a44));
      E.flat(f.rect(f.u0 + 1, f.u1 - 1, 1, D - 1), y0 + 0.06, V3.tint('tierra', -0.15));
      for (let k = 0; k < 4; k++) { const cu = f.u0 + 4 + k * 4.5, cv = v0 + 6 + (k % 2) * 3; const r = f.rect(cu - 1.6, cu + 1.6, cv - 5, cv + 3); if (cu + 1.6 > f.u1 - 6 || !inside(lote.poly, r)) continue; { const mb = E.mb('plain'), rr = 0.42, filas = 3 + Math.floor(R() * 2); for (let h = 0; h < filas; h++) for (let q = 0; q < 4 - h * 0.75; q++) { const cc = cu - 1.6 + rr + q * rr * 2 + h * rr, cy = y0 + rr + h * rr * 1.72, tc = col(pick(R, [0x7a5a3a, 0x8a6a44, 0x6a4a30])), tp = col(0xc9a270), pt = (k, v) => { const an = k * Math.PI / 3, p = f.P(cc + Math.cos(an) * rr, v); return [p[0], cy + Math.sin(an) * rr, p[1]]; }; for (let k = 0; k < 6; k++) { mb.quad(pt(k, cv + 3), pt(k + 1, cv + 3), pt(k + 1, cv - 5), pt(k, cv - 5), tc, 1, 1); if (k < 4) { mb.tri(pt(0, cv - 5), pt(k + 1, cv - 5), pt(k + 2, cv - 5), tp); mb.tri(pt(0, cv + 3), pt(k + 2, cv + 3), pt(k + 1, cv + 3), tp); } } } } } /* pilas de troncos */
      const ch = f.P(f.u0 + 17, D - 8); E.cyl(ch[0], y0, ch[1], 1.8, 5, V3.col('metal'), 0.8); E.cone(ch[0], y0 + 5, ch[1], 1.8, 1.8, V3.col('metal')); const c2 = f.P(f.u0 + 20, D - 4); E.cyl(c2[0], y0, c2[1], 0.7, 14, V3.col('metal')); E.info.humo.push([c2[0], y0 + 14, c2[1]]);
      const g = f.rect(f.u1 - 5.5, f.u1 - 1.5, v0 + 1, v0 + 4); E.box(g, y0, y0 + 3, col(0xd9cfb8)); E.door(g, 0, 0.5, { w: 1.1, h: 2.2, col: col(0x3a3a3a) });
      E.info.h = 14; E.info.cont = 0.6; E.info.tipo = 'aserradero'; return { huella: W * D * 0.3, pisos: 1 };
    },
    silos(E, lote, R, o) { /* molino con batería de silos de grano y nave de recepción */
      const { f, W, uc, v0, D } = lote2(lote); if (W < 18 || D - v0 < 16 || lote.area > 2200) return null; const y0 = E.y0, mn = f.rect(f.u0 + 2, f.u0 + 12, v0 + 3, v0 + 12); if (!inside(lote.poly, mn)) return null;
      E.facade(mn, y0, y0 + 8, 'metal', col(pick(R, V3.PINTURAS.metal)), 4); E.base(mn, y0); E.gable(mn, y0 + 8, 2.2, col(0x9a4a38), col(0xcfc6b0)); E.door(mn, 0, 0.5, { w: 3.6, h: 3.6, col: col(0x6a737b), step: false, y: y0 }); E.door(mn, 0, 0.1, { w: 1, h: 2.1, col: col(0x3a3a3a) });
      const n = Math.max(2, Math.min(5, Math.floor((W - 14) / 4.2))), alt = 14 + R() * 8; E.flat(f.rect(f.u0 + 1, f.u1 - 1, 0.5, D - 1), y0 + 0.06, V3.col('concreto'));
      for (let i = 0; i < n; i++) { const p = f.P(f.u0 + 15 + i * 4.2, v0 + 8); if (!V3.insidePoly(lote.poly, p[0], p[1])) continue; E.cyl(p[0], y0, p[1], 1.9, alt, col(0xcfd3d6)); E.dome(p[0], y0 + alt, p[1], 1.9, V3.col('metal')); }
      const t = f.P(f.u0 + 14, v0 + 8); E.box([[t[0] - 0.8, t[1] - 0.8], [t[0] + 0.8, t[1] - 0.8], [t[0] + 0.8, t[1] + 0.8], [t[0] - 0.8, t[1] + 0.8]], y0, y0 + alt + 3, V3.col('metal'));
      E.info.h = alt + 3; E.info.tipo = 'silos'; return { huella: W * D * 0.3, pisos: 1 };
    },
    quimica(E, lote, R, o) { /* planta química: torres de reacción, tuberías elevadas, chimenea con antorcha y laboratorio */
      const { f, W, uc, v0, D: D0 } = lote2(lote), gr = D0 - v0 > 72, D = gr ? v0 + 46 : D0; if (W < 26 || D - v0 < 22) return null; const y0 = E.y0, lab = f.rect(uc - 7, uc + 7, v0 + 3, v0 + 11); if (!inside(lote.poly, lab)) return null;
      E.block(lab, y0, y0 + 6.4, { fac: 'concreto', tint: WHITE, floorH: 3.2, roof: V3.tint('concreto', -0.1) }); E.base(lab, y0); E.door(lab, 0, 0.5, { w: 1.8, h: 2.4, vidrio: true, col: col(0x2b3a4a), marquesina: true, techo: V3.col('metal') });
      E.flat(f.rect(f.u0 + 1, f.u1 - 1, 1, D0 - 1), y0 + 0.06, V3.col('concreto')); const n = Math.max(3, Math.min(gr ? 14 : 6, Math.floor((W - 6) / 6))), cs = [0xe8e8e0, 0xb3b9be, 0xd8d3c4, 0x9fb0b8];
      for (let i = 0; i < n; i++) { const p = f.P(f.u0 + 4 + i * ((W - 8) / Math.max(1, n - 1)), D * 0.55 + (i % 2) * 5), hh = 8 + R() * 14, rr = 1.4 + R() * 1.5; if (!V3.insidePoly(lote.poly, p[0], p[1])) continue; E.cyl(p[0], y0, p[1], rr, hh, col(pick(R, cs))); E.dome(p[0], y0 + hh, p[1], rr, col(pick(R, cs)));
        { const u = f.u0 + 4 + i * ((W - 8) / Math.max(1, n - 1)); E.box(f.rect(u - 0.18, u + 0.18, D * 0.55 - 7, D * 0.55 + (i % 2) * 5), y0 + 4.05, y0 + 4.4, V3.col('metal')); } }
      const pr = f.rect(f.u0 + 3, f.u1 - 3, D * 0.55 - 7, D * 0.55 - 6.4); if (inside(lote.poly, pr)) { E.box(pr, y0 + 4, y0 + 4.5, col(0xc8372d)); E.box(f.rect(f.u0 + 3, f.u1 - 3, D * 0.55 - 7.7, D * 0.55 - 7.2), y0 + 5.2, y0 + 5.6, col(0x2f62b8)); for (let u = f.u0 + 4; u <= f.u1 - 3.5; u += 6) { E.box(f.rect(u - 0.15, u + 0.15, D * 0.55 - 7.9, D * 0.55 - 6.2), y0 + 5.6, y0 + 5.8, V3.col('metal')); for (const v of [-7.9, -6.2]) { const p = f.P(u, D * 0.55 + v); E.cyl(p[0], y0, p[1], 0.13, 5.8, V3.col('metal')); } } }
      const ch = f.P(f.u1 - 4, D - 6); if (V3.insidePoly(lote.poly, ch[0], ch[1])) { E.cyl(ch[0], y0, ch[1], 0.8, 34, V3.col('metal')); E.cone(ch[0], y0 + 34, ch[1], 0.5, 1.6, col(0xe07a2a)); E.info.humo.push([ch[0], y0 + 34, ch[1]]); }
      if (gr) depositos(E, lote, R, f, D + 1, D0 - 3);
      E.info.h = 34; E.info.cont = 2; E.info.tipo = 'quimica'; return { huella: W * D0 * 0.3, pisos: 2 };
    },
    avicola(E, lote, R, o) { /* galpones largos de cría con ventiladores, silo de pienso y casa */
      const { f, W, uc, v0, D } = lote2(lote); if (W < 16 || D - v0 < 20) return null; const y0 = E.y0, n = Math.max(2, Math.min(4, Math.floor((W - 6) / 7))); let ok = 0;
      for (let i = 0; i < n; i++) { const u = f.u0 + 2 + i * 7.5, r = f.rect(u, u + 5.6, v0 + 8, D - 3); if (!inside(lote.poly, r)) continue; E.facade(r, y0, y0 + 3.4, 'metal', col(0xe6e2d6), 3.4); E.base(r, y0); E.gable(r.slice(1).concat([r[0]]), y0 + 3.4, 1.4, col(0xb8b4aa), col(0xe6e2d6)); ok++; const p = f.P(u + 2.8, D - 3); E.cyl(p[0], y0 + 0.8, p[1], 0.55, 1.6, V3.col('metal')); }
      if (!ok) return null; const hs = f.rect(f.u0 + 2, f.u0 + 9, v0 + 1.5, v0 + 6.5); if (inside(lote.poly, hs)) { E.facade(hs, y0, y0 + 3.2, 'estuco', col(pick(R, V3.PINTURAS.estuco)), 3.2); E.base(hs, y0); E.gable(hs, y0 + 3.2, 1.6, col(pick(R, V3.TEJAS)), col(0xe8dfcb)); E.door(hs, 0, 0.5, { w: 1, h: 2.1, col: col(0x6b4a2f) }); E.info.pop = 2; }
      const s = f.P(f.u1 - 3, v0 + 4); if (V3.insidePoly(lote.poly, s[0], s[1])) { E.cyl(s[0], y0, s[1], 1.2, 8, col(0xcfd3d6)); E.cone(s[0], y0 + 8, s[1], 1.25, 1.2, V3.col('metal')); }
      E.flat(f.rect(f.u0 + 1, f.u1 - 1, 0.5, v0 + 8), y0 + 0.06, V3.tint('tierra', -0.1)); E.info.h = 9; E.info.emp = 5; E.info.tipo = 'avicola'; return { huella: ok * 5.6 * (D - v0 - 11), pisos: 1 };
    },
    almacenL(E, lote, R, o) { /* almacén en L: nave alta con muelles y ala de oficinas con cubierta distinta */
      const { f, W, uc, v0, D } = lote2(lote), w = Math.min(W - 4, mide(lote, 2, 44)), d = Math.min(D - v0 - 14, mide(lote, 4, 22)); if (w < 24 || d < 12) return null;
      const vs = D - d - 1, r = f.rect(uc - w / 2, uc + w / 2, vs, vs + d), of = f.rect(uc - w / 2, uc - w / 2 + 12, vs - 7, vs); if (!inside(lote.poly, r) || !inside(lote.poly, of)) return null; const y0 = E.y0, h = 10 + R() * 3, tint = col(pick(R, V3.PINTURAS.metal));
      E.facade(r, y0, y0 + h, 'metal', tint, 5); E.base(r, y0); E.gable(r, y0 + h, 1.8, col(pick(R, [0x8a8f94, 0xa7a39a])), tint);
      E.block(of, y0, y0 + 7, { fac: 'concreto', tint: col(pick(R, V3.PINTURAS.concreto)), floorH: 3.5, roof: V3.tint('concreto', -0.1) }); E.base(of, y0); E.door(of, 0, 0.5, { w: 1.8, h: 2.4, vidrio: true, col: col(0x2b3a4a), marquesina: true, techo: V3.col('metal') });
      const n = Math.max(2, Math.floor((w - 14) / 7)); for (let i = 0; i < n; i++) { const t = (14 + (i + 0.5) * (w - 14) / n) / w; E.door(r, 0, t, { w: 3.0, h: 3.6, col: col(0x6a737b), step: false, y: y0 + 1.1 }); }
      E.box(f.rect(uc - w / 2 + 14, uc + w / 2, vs - 1.4, vs), y0, y0 + 1.1, V3.col('concreto')); E.flat(f.rect(f.u0 + 1, f.u1 - 1, 0, vs - 7), y0 + 0.06, V3.col('concreto'));
      for (let k = 0; k < 4; k++) { const p = f.P(uc - w / 2 + 16 + k * 7, vs - 6); if (R() < 0.6 && V3.insidePoly(lote.poly, p[0], p[1])) E.box([[p[0] - 1.2, p[1] - 4], [p[0] + 1.2, p[1] - 4], [p[0] + 1.2, p[1] + 3], [p[0] - 1.2, p[1] + 3]].map((q, i2) => [p[0] + (i2 === 0 || i2 === 3 ? -1.3 : 1.3) * f.t[0] + (i2 < 2 ? -4 : 3) * f.n[0], p[1] + (i2 === 0 || i2 === 3 ? -1.3 : 1.3) * f.t[1] + (i2 < 2 ? -4 : 3) * f.n[1]]), y0 + 0.3, y0 + 3.2, col(pick(R, [0xe8e8e0, 0xb3392e, 0x2f62b8]))); }
      E.info.h = h + 1.8; E.info.tipo = 'almacenL'; return { huella: w * d + 84, pisos: 1 };
    },
  };
  const rectLocal = (f, u0, u1, v0, v1) => f.rect(u0, u1, v0, v1);
  function variedad(E, lote, R, o, tabla, base) { const qp = V3.persDe(lote), pool = qp && qp.tp ? qp.tp.map((x) => x.slice()).concat([['base', qp.r ? 0.01 : 1]]) : tabla.concat((MV && MV.tipos && MV.tipos[lote.zona * 10 + lote.dens]) || []); let tot = pool.reduce((a, p) => a + p[1], 0);
    while (pool.length) { let r = R() * tot, i = 0; for (; i < pool.length - 1; i++) { r -= pool[i][1]; if (r <= 0) break; } const [k, w] = pool.splice(i, 1)[0]; tot -= w; MED_OK = !qp || !qp.tp || k === qp.tp[0][0] || lote.zona === 3; /* las medidas del barrio son las de su edificio típico */ if (k === 'base') return base(); const res = TIPOS_BAJA[k] ? TIPOS_BAJA[k](E, lote, R, o) : ALTAS[k] && ALTAS[k](E, lote, R, o, altaGeo(lote)); if (res) { if (!E.info.tipo) E.info.tipo = k; return res; } }
    return base(); }
  /* patio de tanques de los terrenos grandes de industria pesada: filas de depósitos de unos 20 m de diámetro, cada uno con su dique */
  function depositos(E, lote, R, f, v0, v1) {
    const W = f.u1 - f.u0 - 8, y0 = E.y0, nu = Math.floor(W / 27), nv = Math.floor((v1 - v0) / 27); if (nu < 1 || nv < 1) return; const du = W / nu, dv = (v1 - v0) / nv;
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const u = f.u0 + 4 + du * (i + 0.5), v = v0 + dv * (j + 0.5), q = 12.3, rc = f.rect(u - q, u + q, v - q, v + q); if (!inside(lote.poly, rc)) continue; const p = f.P(u, v), rr = 8.5 + R() * 2, hh = 9 + R() * 4, c = col(pick(R, [0xe8e8e0, 0xd8d3c4, 0xb3b9be]));
      E.cyl(p[0], y0, p[1], rr, hh, c); E.cone(p[0], y0 + hh, p[1], rr * 1.01, 1.3, V3.col('metal')); for (let k = 0; k < 4; k++) { const a = rc[k], b = rc[(k + 1) % 4], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / l * 0.25, nz = (b[0] - a[0]) / l * 0.25; E.box([[a[0] - nx, a[1] - nz], [b[0] - nx, b[1] - nz], [b[0] + nx, b[1] + nz], [a[0] + nx, a[1] + nz]], y0, y0 + 0.9, V3.col('concreto')); } }
  }
  const PUERTAS = [0x6b4a2f, 0x2f4f6b, 0x7a2e2e, 0x2f6b4a, 0x3a3a3a, 0xb8862b, 0x4a3a6b];
  function casa(E, lote, R, o) {
    const f = frameOf(lote), y0 = E.y0, W = f.u1 - f.u0, uc = (f.u0 + f.u1) / 2;
    let hw = Math.min(W - 5, 8 + R() * 5), hd = 6.5 + R() * 3.5, v0 = Math.max(f.v0, 0) + 5.5 + R() * 1.5; const md = V3.medDe(lote);
    if (md && md[3]) { v0 = Math.max(f.v0, 0) + md[1]; hw = mide(lote, 2, hw); if (o.garaje && hw > 11.4) hw -= 3.6; /* la medida real incluye el garaje */ hw = Math.min(W - (o.garaje ? 6.4 : 2.8), hw); hd = Math.min(f.v1 - v0 - 4, mide(lote, 4, hd)); }
    if (hw < 5 || v0 + hd > f.v1 - 1.5) { hd = Math.max(4, f.v1 - 1.5 - v0); hw = Math.max(4, Math.min(hw, W - 3)); }
    const gar = o.garaje && hw > 7.5, sh = md && md[3] ? (gar ? -1.8 : 0) : gar ? -1.7 : (R() - 0.5) * 2; /* con garaje la casa se corre a un lado */
    let rc = f.rect(uc + sh - hw / 2, uc + sh + hw / 2, v0, v0 + hd);
    for (let i = 0; i < 5 && !inside(lote.poly, rc); i++) { hw *= 0.88; hd *= 0.92; rc = f.rect(uc + sh - hw / 2, uc + sh + hw / 2, v0, v0 + hd); }
    if (!inside(lote.poly, rc)) { E.info.pop = 0; return { huella: 30, pisos: 1 }; }
    const pisos = PK(o.pisos), h = pisos * 3.1 + (R() < 0.3 ? 0.3 : 0);
    const ST = V3.ESTILO, fac = pick(R, ST.casaFac), tint = col(pick(R, V3.PINTURAS[fac])), techo = col(pick(R, V3.TEJAS));
    const forma = R(), rot = (r) => [r[1], r[2], r[3], r[0]];
    E.facade(rc, y0, y0 + h, fac, tint, 3.1); E.base(rc, y0);
    const rise = (1.4 + Math.min(hw, hd) * 0.3) * ST.hipK;
    let wing = null;
    if (forma < ST.forma[0]) E.gable(rc, y0 + h, (1.4 + hw * 0.16) * ST.gableK, techo, tint);
    else if (forma < ST.forma[1]) E.gable(rot(rc), y0 + h, (1.4 + hd * 0.2) * ST.gableK, techo, tint);
    else if (forma < ST.forma[2]) E.hip(rc, y0 + h, rise, techo);
    else {
      const ww = Math.min(hw * 0.5, 5.5), wd = 4.5 + R() * 2.5, left = R() < 0.5, ua = left ? uc + sh - hw / 2 : uc + sh + hw / 2 - ww;
      const wr = f.rect(ua, ua + ww, v0 + hd, v0 + hd + wd);
      if (inside(lote.poly, wr)) { wing = wr; E.facade(wr, y0, y0 + h, fac, tint, 3.1); E.base(wr, y0); E.gable(rc, y0 + h, 1.4 + hw * 0.16, techo, tint); E.gable(rot(wr), y0 + h, 1.4 + ww * 0.3, techo, tint); }
      else E.gable(rc, y0 + h, 1.4 + hw * 0.16, techo, tint);
    }
    /* puerta principal en la fachada que da a la calle (arista 0 del rectángulo) + camino a la acera */
    const dcol = col(pick(R, PUERTAS)), t = R() < 0.5 ? 0.5 : (gar ? 0.35 : 0.3 + R() * 0.4), corrido = hw >= 8.5 && R() < 0.5 && !wing;
    const dp = E.door(rc, 0, t, { w: 1.05, h: 2.15, col: dcol, porche: !corrido && R() < ST.porche, marquesina: !corrido, techo: techo });
    const du = dp ? (dp[0] - f.m[0]) * f.t[0] + (dp[1] - f.m[1]) * f.t[1] : uc;
    E.flat(f.rect(du - 0.75, du + 0.75, 0.2, v0 - 0.9), y0 + 0.07, V3.col('concreto'));
    const WH = V3.col('lineaBlanca'), ua = uc + sh - hw / 2, ub = uc + sh + hw / 2;
    if (corrido && dp) { /* porche corrido: losa, columnas, baranda de balaustres y cubierta propia */
      const pr = f.rect(ua + 0.2, ub - 0.2, v0 - 2.3, v0);
      if (inside(lote.poly, pr)) { E.box(pr, y0, y0 + 0.32, V3.tint('concreto', 0.12)); const L = hw - 0.4, nC = Math.max(2, Math.round(L / 2.8) + 1);
        for (let i = 0; i < nC; i++) { const u = ua + 0.3 + (L - 0.2) * i / (nC - 1); E.box(f.rect(u - 0.1, u + 0.1, v0 - 2.25, v0 - 2.05), y0 + 0.32, y0 + 2.75, WH); }
        for (let u = ua + 0.55; u < ub - 0.5; u += 0.55) { if (Math.abs(u - du) < 0.95) continue; E.box(f.rect(u - 0.025, u + 0.025, v0 - 2.17, v0 - 2.12), y0 + 0.4, y0 + 1.05, WH); }
        for (const [a2, b2] of Math.abs(du - ua) > 1.2 && Math.abs(ub - du) > 1.2 ? [[ua + 0.3, du - 0.95], [du + 0.95, ub - 0.3]] : [[ua + 0.3, ub - 0.3]]) if (b2 - a2 > 0.5) { E.box(f.rect(a2, b2, v0 - 2.2, v0 - 2.08), y0 + 1.05, y0 + 1.12, WH); }
        E.box(f.rect(ua - 0.1, ub + 0.1, v0 - 2.45, v0 + 0.02), y0 + 2.75, y0 + 2.92, techo); } }
    else if (!corrido && hw >= 7.5 && R() < 0.4) { /* ventana saliente con cubierta propia */
      const bu = du < uc + sh ? uc + sh + hw * 0.22 : uc + sh - hw * 0.22, br = f.rect(bu - 1.3, bu + 1.3, v0 - 0.85, v0);
      if (inside(lote.poly, br) && Math.abs(bu - du) > 2.2) { E.box(br, y0, y0 + 2.8, tint); E.box(f.rect(bu - 1.15, bu + 1.15, v0 - 0.88, v0 - 0.84), y0 + 0.75, y0 + 2.55, WH); E.box(f.rect(bu - 1.0, bu + 1.0, v0 - 0.9, v0 - 0.86), y0 + 0.9, y0 + 2.4, col(0x39566b)); E.box(f.rect(bu - 1.45, bu + 1.45, v0 - 1.05, v0), y0 + 2.8, y0 + 2.92, techo); E.box(f.rect(bu - 1.4, bu + 1.4, v0 - 0.95, v0 - 0.83), y0 + 0.62, y0 + 0.75, V3.tint('concreto', 0.1)); } }
    if (R() < 0.5) E.flat(f.rect(du - 2.2, du + 2.2, v0 - 3.2, v0 - 2.6), y0 + 0.07, V3.col('concreto'));
    const cx = f.P(uc + sh - hw * 0.25 + (R() - 0.5) * 2, v0 + hd * 0.3); if (V3.estiloKey === 'caribe') { /* sin chimenea: tinaco de agua */ const yt = y0 + h + 0.05, ct = col([0x23262a, 0x2d5f8a, 0xd9d6cc][Math.floor(V3.azar2(cx[0], cx[1]) * 3)]); E.cyl(cx[0], yt, cx[1], 0.5, 1.15, ct); E.cyl(cx[0], yt + 1.15, cx[1], 0.5, 0.22, ct, 0.2); } else { const yc = y0 + h + rise * 0.8 + 1; E.box([[cx[0] - 0.4, cx[1] - 0.4], [cx[0] + 0.4, cx[1] - 0.4], [cx[0] + 0.4, cx[1] + 0.4], [cx[0] - 0.4, cx[1] + 0.4]], y0 + h, yc, V3.col('ladrillo')); E.box([[cx[0] - 0.55, cx[1] - 0.55], [cx[0] + 0.55, cx[1] - 0.55], [cx[0] + 0.55, cx[1] + 0.55], [cx[0] - 0.55, cx[1] + 0.55]], yc - 0.1, yc + 0.16, V3.tint('concreto', -0.05)); E.cyl(cx[0], yc + 0.1, cx[1], 0.17, 0.4, col(0x3a3a3a)); }
    if (gar) { const g0 = uc + sh + hw / 2, g = f.rect(g0, g0 + 3.6, v0, v0 + 5.8); if (inside(lote.poly, g)) { E.facade(g, y0, y0 + 2.8, 'estuco', tint, 2.8); E.hip(g, y0 + 2.8, 0.9, techo, 0.35); E.door(g, 0, 0.5, { w: 2.6, h: 2.2, col: col(0xcfcfca), step: false, y: y0 }); for (let k = 0; k < 3; k++) E.box(f.rect(g0 + 0.5, g0 + 3.1, v0 - 0.15, v0 - 0.1), y0 + 0.55 + k * 0.58, y0 + 0.62 + k * 0.58, col(0xaeaea8)); E.flat(f.rect(g0 + 0.3, g0 + 3.3, 0.2, v0), y0 + 0.06, V3.col('concreto')); } }
    { const g0 = uc + sh + hw / 2; /* entrada de autos delante de la casa, con su coche */
      if (gar) { const p = f.P(g0 + 1.8, Math.max(2.6, v0 - 2.4)); if (R() < 0.7 && V3.insidePoly(lote.poly, p[0], p[1])) coche(E, p[0], p[1], f.t[0], f.t[1], f.n[0], f.n[1], col(pick(R, COCHES))); }
      else if (R() < 0.5) { const dr = f.rect(g0 + 0.3, g0 + 3.1, 0.2, v0 + 2); if (inside(lote.poly, dr)) { E.flat(dr, y0 + 0.07, V3.col('concreto')); const p = f.P(g0 + 1.7, Math.max(2.8, v0 - 1)); if (R() < 0.75) coche(E, p[0], p[1], f.t[0], f.t[1], f.n[0], f.n[1], col(pick(R, COCHES))); } } }
    /* jardín delantero: cerca baja, buzón, árboles */
    if (R() < ST.cerca) { const col2 = R() < 0.5 ? V3.col('lineaBlanca') : col(0x8a6a44), uL = f.u0 + 1.2, uR = f.u1 - 1.2, vf = 1.2; const A = f.P(uL, vf), B = f.P(Math.max(uL, du - 1.3), vf), C = f.P(Math.min(uR, du + 1.3), vf), D = f.P(uR, vf); if (inside(lote.poly, [A, B, C, D])) { E.cerca(A, B, col2); E.cerca(C, D, col2); } }
    { const Rd = V3.rng((lote.semilla | 0) + 977); if (Rd() < 0.5 && f.v1 - 1.8 > v0 + hd + 0.8) { /* casa del perro en el patio de atrás */
        const dg = f.P(f.u0 + 1.8 + Rd() * Math.max(1, W - 4), f.v1 - 1.8), q = [[dg[0] - 0.5, dg[1] - 0.6], [dg[0] + 0.5, dg[1] - 0.6], [dg[0] + 0.5, dg[1] + 0.6], [dg[0] - 0.5, dg[1] + 0.6]];
        if (inside(lote.poly, q)) { E.box(q, y0, y0 + 0.75, col(pick(Rd, [0xb5533c, 0x6b8fb3, 0xd8c9a3]))); E.box(q.map((r) => [dg[0] + (r[0] - dg[0]) * 1.2, dg[1] + (r[1] - dg[1]) * 1.2]), y0 + 0.75, y0 + 0.85, col(0x4a3a30)); } } }
    { const mp = f.P(du + 1.5, 0.7); E.box([[mp[0] - 0.2, mp[1] - 0.2], [mp[0] + 0.2, mp[1] - 0.2], [mp[0] + 0.2, mp[1] + 0.2], [mp[0] - 0.2, mp[1] + 0.2]], y0, y0 + 1.1, col(0x3a3a3a)); }
    for (let k = 0; k < 3; k++) { const p = f.P(f.u0 + 2.5 + R() * (W - 5), v0 + hd + 2 + R() * Math.max(1, f.v1 - v0 - hd - 3)); if (V3.insidePoly(lote.poly, p[0], p[1])) E.tree(p[0], p[1]); }
    const pf = f.P(f.u0 + 2 + R() * (W - 4), 2.4); if (R() < 0.5 && V3.insidePoly(lote.poly, pf[0], pf[1]) && Math.abs(pf[0] - (dp ? dp[0] : 0)) > 3) E.tree(pf[0], pf[1]);
    { /* patio trasero: cercas de madera, terraza con mesa y sombrilla, climatizador y cobertizo */
      const Rb = V3.rng((lote.semilla | 0) + 4177), vr = f.v1 - 0.9, vs0 = v0 + hd * 0.55, ins = (u, v) => V3.insidePoly(lote.poly, ...f.P(u, v)), wd = col(Rb() < 0.6 ? 0x8a6a44 : 0xd8d2c4);
      if (Rb() < 0.65 && vr > v0 + hd + 2) { if (ins(f.u0 + 0.9, vs0) && ins(f.u0 + 0.9, vr)) muroFino(E, f, f.u0 + 0.9, vs0, f.u0 + 0.9, vr, 1.7, wd); if (ins(f.u1 - 0.9, vs0) && ins(f.u1 - 0.9, vr)) muroFino(E, f, f.u1 - 0.9, vs0, f.u1 - 0.9, vr, 1.7, wd); if (ins(f.u0 + 0.9, vr) && ins(f.u1 - 0.9, vr)) muroFino(E, f, f.u0 + 0.9, vr, f.u1 - 0.9, vr, 1.7, wd); }
      const pu = uc + sh, pt = f.rect(pu - 2.4, pu + 2.4, v0 + hd, v0 + hd + 3.2);
      if (Rb() < 0.55 && inside(lote.poly, pt) && v0 + hd + 3.2 < f.v1 - 0.5) { E.flat(pt, y0 + 0.08, V3.tint('concreto', 0.08)); const m = f.P(pu, v0 + hd + 1.6); E.cyl(m[0], y0 + 0.08, m[1], 0.65, 0.75, col(0x8a6a44)); E.cyl(m[0], y0 + 0.08, m[1], 0.05, 2.0, V3.col('metal')); E.cone(m[0], y0 + 1.9, m[1], 1.5, 0.5, col(pick(Rb, [0xc8372d, 0x2f5f8a, 0xd6b020, 0x3f7a5c]))); }
      const ac = f.rect(ua - 1.15, ua - 0.15, v0 + hd * 0.4, v0 + hd * 0.4 + 0.9);
      if (Rb() < 0.6 && inside(lote.poly, ac)) { E.box(ac, y0, y0 + 0.85, col(0xb9bec2)); const c = f.P(ua - 0.65, v0 + hd * 0.4 + 0.45); E.cyl(c[0], y0 + 0.85, c[1], 0.32, 0.06, col(0x2d3135)); }
      const sr = f.rect(f.u1 - 4.4, f.u1 - 1.6, f.v1 - 4.6, f.v1 - 1.6);
      if (!wing && Rb() < 0.3 && f.v1 - 4.6 > v0 + hd + 0.8 && inside(lote.poly, sr)) { const sc = col(pick(Rb, [0xa85a48, 0x6b8fb3, 0xc8b88a])); E.box(sr, y0, y0 + 2.0, sc); E.gable(sr.slice(1).concat([sr[0]]), y0 + 2.0, 0.7, techo, sc); }
    }
    E.info.h = h; return { huella: hw * hd + (wing ? 30 : 0), pisos };
  }
  function tienda(E, lote, R, o) {
    const f = frameOf(lote), y0 = E.y0, W = f.u1 - f.u0, uc = (f.u0 + f.u1) / 2, vf0 = Math.max(f.v0, 0) + 1.5;
    const hw = Math.max(6, W - 3), hd = Math.min(12, f.v1 - vf0 - 12);
    if (hd < 5) return perimetral(E, lote, R, { fh: 3.6, gh: 4.2, ...o, prof: 12, pisos: 2 });
    const delante = f.v1 - hd - 1.5 - vf0 >= 9, v0 = delante ? f.v1 - hd - 1.5 : vf0; /* el edificio al fondo y el estacionamiento DELANTE, junto a la calle */
    const rc = f.rect(uc - hw / 2, uc + hw / 2, v0, v0 + hd);
    if (!inside(lote.poly, rc)) return perimetral(E, lote, R, { fh: 3.6, gh: 4.2, ...o, prof: 12, pisos: 2 });
    const h = PK(o.pisos) * 4.2; const Rt = V3.rng((lote.semilla | 0) + 331), vt = Rt(); if (vt < 0.5) { E.facade(rc, y0, y0 + h, o.fac, o.tint, 4.2); if (vt < 0.3) E.hip(rc, y0 + h, 1.8, col(pick(Rt, V3.TEJAS))); else E.gable(rc, y0 + h, 2, col(pick(Rt, V3.TEJAS)), o.tint); } else { E.block(rc, y0, y0 + h, { fac: o.fac, tint: o.tint, floorH: 4.2 }); if (hw > 13) { const q = f.rect(uc - hw / 2 + 0.5, uc - hw / 2 + 0.5 + hw * 0.38, v0 - 0.4, v0 + hd * 0.55); E.plainWalls(q, y0 + 3.5, y0 + h + 2.2, V3.tint('piedra', 0.05)); E.hip(q, y0 + h + 2.2, 1.3, col(pick(Rt, V3.TEJAS)), 0.4); } } /* cubierta inclinada o torreón de esquina */
    E.base(rc, y0);
    E.door(rc, 0, 0.3 + R() * 0.4, { w: 1.9, h: 2.5, vidrio: true, col: col(0x2b3a4a), step: false });
    const aw = col(pick(R, [0x8f3a2e, 0x34506e, 0x35654a, 0xb5823e, 0x33373b]));
    const A = f.rect(uc - hw / 2, uc + hw / 2, v0 - 1.3, v0); E.flat(A, y0 + 3.4, aw); E.plainWalls(A, y0 + 3.0, y0 + 3.4, aw, (i) => i === 0);
    if (delante) playa(E, lote, f, uc - hw / 2, uc + hw / 2, vf0, v0 - 1.4, R, 0.55);
    const pk = f.rect(uc - hw / 2, uc + hw / 2, v0 + hd + 0.5, f.v1 - 1); if (!delante && inside(lote.poly, pk)) { E.flat(pk, y0 + 0.06, V3.col('asfalto')); if (hw >= 12) E.door(rc, 0, 0.9, { w: 3.6, h: 2.7, garaje: true, auto: true }); for (let k = 0; k < 5; k++) { const p = f.P(uc - hw / 2 + 2 + k * (hw - 4) / 4, v0 + hd + 3); (E.info.plazas = E.info.plazas || []).push({ x: p[0], z: p[1], tx: f.t[0], tz: f.t[1], nx: f.n[0], nz: f.n[1] }); } }
    E.info.h = h; return { huella: hw * hd, pisos: PK(o.pisos) };
  }
  function granja(E, lote, R) { /* conjunto agrícola: casa, granero, silos, campos de cultivo con surcos, cercas, heno y tractor */
    const f = frameOf(lote), y0 = E.y0, W = f.u1 - f.u0, D = f.v1, uc = (f.u0 + f.u1) / 2, m = R() < 0.5 ? 1 : -1;
    const side = (k) => (m > 0 ? f.u0 + k : f.u1 - k), rectS = (k0, k1, v0, v1) => (m > 0 ? f.rect(side(k0), side(k1), v0, v1) : f.rect(side(k1), side(k0), v0, v1));
    const ok = (r) => inside(lote.poly, r);
    E.flat(shrink(lote.poly, 0.8), y0 + 0.05, V3.tint('hojaClara', -0.25));
    /* casa del granjero */
    const hwid = Math.min(9, W * 0.3), hdep = 7;
    const hr = rectS(2, 2 + hwid, 5, 5 + hdep);
    if (ok(hr)) { const fac = pick(R, ['estuco', 'ladrillo']), tint = col(pick(R, V3.PINTURAS[fac])), techo = col(pick(R, V3.TEJAS)); E.facade(hr, y0, y0 + 3.2, fac, tint, 3.2); E.base(hr, y0); E.gable(hr, y0 + 3.2, 2.2, techo, tint); E.door(hr, 0, 0.5, { w: 1.05, h: 2.15, col: col(pick(R, PUERTAS)), porche: true, techo }); const du = side(2 + hwid / 2); E.flat(f.rect(du - 0.75, du + 0.75, 0.2, 4.2), y0 + 0.07, V3.col('concreto')); }
    if (!E.info.puertas) { /* lote pequeño: caseta de campo con puerta */ for (const [w, d] of [[5.5, 4.5], [4.2, 3.6]]) { const sr = rectS(1.2, 1.2 + w, 3.5, 3.5 + d); if (ok(sr)) { const tint = col(pick(R, V3.PINTURAS.estuco)); E.facade(sr, y0, y0 + 2.8, 'estuco', tint, 2.8); E.base(sr, y0); E.gable(sr, y0 + 2.8, 1.5, col(pick(R, V3.TEJAS)), tint); E.door(sr, 0, 0.5, { w: 1.0, h: 2.1, col: col(0x6b4a2f) }); E.info.pop = 2; break; } } }
    /* granero rojo con puerta grande en X y silos */
    const ancho = W > 30, bw = ancho ? Math.min(12, W * 0.32) : Math.min(10, W - 6), bd = ancho ? 16 + R() * 6 : 11 + R() * 3, bk = ancho ? 2 + hwid + 4 : 2, bv = ancho ? 8 : 13.5, bd2 = Math.min(bd, D - 1.8 - bv), br = rectS(bk, bk + bw, bv, bv + Math.max(bd2, 1));
    let barnEnd = 8;
    if (W > 15 && bd2 >= 8 && ok(br)) {
      const rojo = col(pick(R, [0xb3392e, 0x9a3a2d, 0x7a4a30])); E.facade(br, y0, y0 + 5.2, 'metal', rojo, 5.2); E.base(br, y0); E.gable(rot4(br), y0 + 5.2, 3.0, col(pick(R, [0x8a8f94, 0xa7a39a, 0x6f4a3a])), rojo);
      E.door(br, 0, 0.5, { w: 4.2, h: 4.0, col: col(0x6d2b22), step: false, frame: V3.col('lineaBlanca'), y: y0 });
      const c = br[0], d = br[1], dx = d[0] - c[0], dz = d[1] - c[1], L = Math.hypot(dx, dz) || 1; /* X blanca sobre la puerta */
      barnEnd = bv + bd2;
      const sx = side(bk + bw + 3.2), sv = bv + 4 + R() * 4; const nsilo = R() < 0.6 ? 2 : 1;
      for (let k = 0; k < nsilo; k++) { const p = f.P(sx + (m > 0 ? 1 : -1) * k * 4.6 * 0, sv + k * 5.4); if (V3.insidePoly(lote.poly, p[0], p[1]) && V3.insidePoly(lote.poly, p[0] + 3, p[1])) { const sh = 7 + R() * 2.5; E.cyl(p[0], y0, p[1], 1.7, sh, col(0xd5d8da)); E.dome(p[0], y0 + sh, p[1], 1.7, V3.col('metal')); } }
    }
    /* campos con surcos: varios cultivos por semilla */
    const cultivos = [0xd6b84a, 0x7fb84a, 0x8a6a3a, 0xe0c85a, 0x4f8f3a, 0xb99a4a], vF = Math.max(barnEnd + 3, 16);
    let nplots = 0;
    const plot = (u0, u1, v0, v1) => { const r = f.rect(u0, u1, v0, v1); if (u1 - u0 < 4 || v1 - v0 < 4 || !ok(r)) return; const base = col(pick(R, cultivos)); E.flat(r, y0 + 0.09, V3.tint('tierra', -0.15)); const pw = 1.1, gap = 2.0; for (let u = u0 + 0.6; u + pw < u1 - 0.3; u += gap) E.flat(f.rect(u, u + pw, v0 + 0.5, v1 - 0.5), y0 + 0.12, base); nplots++; };
    const ua = f.u0 + 2.5, ub = f.u1 - 2.5, nc = Math.max(1, Math.min(3, Math.floor((ub - ua) / 14)));
    for (let k = 0; k < nc; k++) { const w = (ub - ua - (nc - 1) * 2) / nc; plot(ua + k * (w + 2), ua + k * (w + 2) + w, vF, D - 2.5); }
    const sideStart = 2 + hwid + 4 + Math.min(12, W * 0.32) + 8; if (W > sideStart + 8) plot(side(sideStart) + (m > 0 ? 0 : -(Math.max(0, W - sideStart - 2.5))) * 0, 0, 0, 0);
    if (nplots === 0) plot(f.u0 + 2.5, f.u1 - 2.5, vF, D - 2);
    /* heno y tractor */
    for (let k = 0; k < 3; k++) { const p = f.P(ua + R() * (ub - ua), 4 + R() * 3); if (V3.insidePoly(lote.poly, p[0], p[1])) E.box([[p[0] - 0.7, p[1] - 0.7], [p[0] + 0.7, p[1] - 0.7], [p[0] + 0.7, p[1] + 0.7], [p[0] - 0.7, p[1] + 0.7]], y0, y0 + 1.1, col(0xd9bf62)); }
    { const tp = f.P(uc + (R() - 0.5) * W * 0.3, vF - 2); if (R() < 0.45 && V3.insidePoly(lote.poly, tp[0], tp[1])) { const b = (x, z, w, d, h0, h1, c) => E.box([[tp[0] + x - w, tp[1] + z - d], [tp[0] + x + w, tp[1] + z - d], [tp[0] + x + w, tp[1] + z + d], [tp[0] + x - w, tp[1] + z + d]], y0 + h0, y0 + h1, c); b(0, 0, 0.7, 1.3, 0.5, 1.6, col(0x2f8a3a)); b(0, -0.5, 0.65, 0.6, 1.6, 2.9, col(0x2f6b3a)); for (const sx of [-0.75, 0.75]) for (const sz of [-0.9, 0.9]) b(sx, sz, 0.15, 0.4, 0, 0.9, col(0x222222)); } }
    /* cerca perimetral al frente y los lados */
    const poly = shrink(lote.poly, 1.2), cf = col(0x8a6a44); for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) > 3) E.cerca(a, b, cf, 1.0); }
    E.info.h = 10; return { huella: 160, pisos: 1 };
  }
  function rot4(r) { return [r[1], r[2], r[3], r[0]]; }
  function nave(E, lote, R, o) {
    const f = frameOf(lote), y0 = E.y0, W = f.u1 - f.u0, uc = (f.u0 + f.u1) / 2, v0 = Math.max(f.v0, 0) + 4;
    let lado = W > 30 && R() < 0.8 ? (R() < 0.5 ? -1 : 1) : 0; const yw = lado ? Math.min(14, W * 0.3) : 0, ub = uc - lado * yw / 2; /* patio de maniobras a un lado */
    const hw = Math.max(8, W - 4 - yw), hd = Math.max(8, Math.min(f.v1 - v0 - 3, lote.area > 2200 ? Math.max(30, (f.v1 - v0) * 0.8) : 22 + R() * 8));
    let rc = f.rect(ub - hw / 2, ub + hw / 2, v0, v0 + hd), rect = true;
    if (!inside(lote.poly, rc)) { rc = shrink(lote.poly, 3); rect = false; lado = 0; }
    const h = 8 + R() * 3, tint = col(pick(R, V3.PINTURAS.metal)); E.facade(rc, y0, y0 + h, 'metal', tint, 4); E.base(rc, y0);
    if (rect) { const zr = inset(rc, -0.07); if (zr && inside(lote.poly, zr)) E.box(zr, y0, y0 + 1.25, V3.tint('concreto', -0.04)); } /* zócalo de hormigón bajo el chapado */
    const dp = E.door(rc, 0, 0.5, { w: 5, h: 4.4, col: col(0x4a525a), step: false, y: y0 }); E.door(rc, 0, 0.12, { w: 1.1, h: 2.2, col: col(0x3a3a3a), step: true });
    if (dp && rect) { const u = (dp[0] - f.m[0]) * f.t[0] + (dp[1] - f.m[1]) * f.t[1], cr = col(pick(R, [0x1f5fbf, 0xc8372d, 0x2f7a4a, 0xd6b020])); E.box(f.rect(u - 3.0, u + 3.0, v0 - 0.14, v0), y0 + 5.0, y0 + 6.1, cr); E.box(f.rect(u - 2.6, u + 2.6, v0 - 0.2, v0 - 0.14), y0 + 5.25, y0 + 5.85, col(0xf0eee6)); } /* rótulo de la empresa sobre el portón */
    if (rc.length === 4 && hd < 32) { const gv = E.gable(rc, y0 + h, 2.2 + hd * 0.05, col(pick(R, [0x9a4a38, 0x6c6f75, 0x5f7f9a])), tint); if (gv && rect) equiposTecho(E, rc, y0 + h + 0.04, R, 2 + (hw > 22) + (hw > 32)); } else { E.flat(rc, y0 + h, E.techoC); E.plainWalls(rc, y0 + h, y0 + h + 0.8, V3.tint('metal', 0.1)); E.azotea(rc, y0 + h, { parapeto: false }); if (rect) equiposTecho(E, rc, y0 + h + 0.04, R, 2 + (hw > 22) + (hw > 32)); }
    E.flat(f.rect(f.u0 + 1, f.u1 - 1, 0, v0), y0 + 0.06, V3.col('concreto'));
    { const nf2 = Math.floor((W - 6) / 3); for (let k = 0; k < nf2; k++) { const p = f.P(f.u0 + 3 + k * 3 + 1.5, v0 * 0.5 + 0.2); if (v0 > 3.5 && R() < 0.55 && V3.insidePoly(lote.poly, p[0], p[1])) coche(E, p[0], p[1], f.t[0], f.t[1], f.n[0], f.n[1], col(pick(R, COCHES))); } E.info.parking = 'nivel'; }
    if (lado && rect) { /* patio cercado con andén, camiones, contenedores y palés */
      const ue = ub + lado * hw / 2, ua = lado > 0 ? ue + 0.8 : f.u0 + 1, ubb = lado > 0 ? f.u1 - 1 : ue - 0.8, vb = v0 + hd, ed = lado > 0 ? 1 : 3;
      const patio = f.rect(ua, ubb, v0, vb); if (inside(lote.poly, patio)) {
        E.flat(patio, y0 + 0.07, V3.tint('asfalto', 0.06)); const fc = col(0x8d949a), fe = lado > 0 ? ubb - 0.4 : ua + 0.4;
        muroFino(E, f, fe, 1.0, fe, vb, 2.2, fc); muroFino(E, f, ua, vb - 0.4, ubb, vb - 0.4, 2.2, fc); const mid = (ua + ubb) / 2; muroFino(E, f, ua, 1.0, mid - 3.2, 1.0, 2.2, fc); muroFino(E, f, mid + 3.2, 1.0, ubb, 1.0, 2.2, fc); /* cerca con portón de 6,4 m */
        const nd = hd > 26 ? 2 : 1; { const an = f.rect(lado > 0 ? ue : ue - 1.5, lado > 0 ? ue + 1.5 : ue, v0 + 1, vb - 1); if (inside(lote.poly, an)) E.box(an, y0, y0 + 1.15, V3.col('concreto')); }
        for (let i = 0; i < nd; i++) { const t = nd === 1 ? 0.45 : 0.22 + i * 0.3; E.door(rc, ed, t, { w: 3.0, h: 3.6, col: col(0x6a737b), step: false, y: y0 + 1.15 }); if (R() < 0.8) remolque(E, f, lote, ue + lado * 3.0, v0 + hd * t + 0.6, R, 9); }
        const far = lado > 0 ? ubb - 2.4 : ua + 2.4; for (let k = 0; k < 3; k++) if (R() < 0.8) contenedor(E, f, lote, far, vb - 4.2 - k * 6.8, R, true);
        for (let k = 0; k < 4; k++) estiba(E, f, lote, lado > 0 ? ue + 6.5 + (k % 2) * 1.5 : ue - 6.5 - (k % 2) * 1.5, v0 + hd * 0.72 + Math.floor(k / 2) * 1.5, R);
        { const lp = f.P(lado > 0 ? ue + 2 : ue - 2, vb - 1); if (V3.insidePoly(lote.poly, lp[0], lp[1])) { E.cyl(lp[0], y0, lp[1], 0.12, 8, V3.col('metal')); E.box([[lp[0] - 0.35, lp[1] - 0.2], [lp[0] + 0.35, lp[1] - 0.2], [lp[0] + 0.35, lp[1] + 0.2], [lp[0] - 0.35, lp[1] + 0.2]], y0 + 8, y0 + 8.2, col(0xf4e8b0)); } } /* poste de iluminación */
        E.info.patio = 1; }
    }
    E.info.h = h; return { huella: hw * hd, pisos: 1 };
  }
  function fabrica(E, lote, R, o) {
    const r = nave(E, lote, R, o), f = frameOf(lote), y0 = E.y0, uc = (f.u0 + f.u1) / 2;
    for (let k = 0; k < 2; k++) { const p = f.P(uc - 6 + k * 9, Math.max(f.v0, 0) + 8); chimenea(E, p[0], p[1], 28 - k * 4, 0.85); E.info.humo.push([p[0], y0 + 28 - k * 4, p[1]]); }
    for (let k = 0; k < 2; k++) { const p = f.P(f.u0 + 5 + k * 7, f.v1 - 5); if (V3.insidePoly(lote.poly, p[0], p[1])) { E.cyl(p[0], y0, p[1], 3, 7, V3.col('metal')); E.dome(p[0], y0 + 7, p[1], 3, V3.col('metal')); } }
    E.info.cont = 1; E.info.h = 28; return r;
  }

  /* ---------- tipologías de manzana (patio interior, sustracción en perímetro, compuesta) ---------- */
  function plaza(E, lote, R) { /* "sustracción": en vez de edificio, una pausa urbana en el nodo */
    const y0 = E.y0, poly = shrink(lote.poly, 0.6); let cx = 0, cz = 0; for (const q of poly) { cx += q[0]; cz += q[1]; } cx /= poly.length; cz /= poly.length;
    E.flat(poly, y0 + 0.06, V3.tint('concreto', 0.2)); E.flat(shrink(poly, 2.6), y0 + 0.09, V3.tint('hojaClara', -0.05));
    E.cyl(cx, y0 + 0.09, cz, 2.3, 0.55, V3.col('concreto')); E.cyl(cx, y0 + 0.55, cz, 1.8, 0.2, col(0x4fa8c4));
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + 0.4, bx = cx + Math.cos(a) * 4.2, bz = cz + Math.sin(a) * 4.2; if (V3.insidePoly(poly, bx, bz)) E.box([[bx - 0.9, bz - 0.25], [bx + 0.9, bz - 0.25], [bx + 0.9, bz + 0.25], [bx - 0.9, bz + 0.25]], y0 + 0.09, y0 + 0.55, col(0x8a6a44)); }
    const ins = shrink(poly, 2); let nt = 0; for (let k = 0; k < 30 && nt < 6; k++) { const q = ins[(R() * ins.length) | 0], t = R(), px = cx + (q[0] - cx) * (0.5 + 0.5 * t), pz = cz + (q[1] - cz) * (0.5 + 0.5 * t); if (V3.insidePoly(poly, px, pz) && Math.hypot(px - cx, pz - cz) > 5) { E.tree(px, pz); nt++; } }
    E.info.h = 1; return { huella: 0, pisos: 0 };
  }
  function patioInterior(E, lote, R, db) { /* verde y galería comercial en el patio de la manzana */
    const y0 = E.y0, d = lote.d; if (d - db < 4) return;
    const full = fondoDe(lote, Math.max(db + 1, d - 0.6), 0.4).poly, f = frameOf(lote), uc = (f.u0 + f.u1) / 2;
    E.flat(full, y0 + 0.06, V3.tint('hojaClara', -0.12));
    for (let k = 0; k < 4; k++) { const p = f.P(f.u0 + 2 + R() * Math.max(1, f.u1 - f.u0 - 4), db + 2 + R() * Math.max(1, d - db - 3)); if (V3.insidePoly(full, p[0], p[1])) E.tree(p[0], p[1]); }
    if (d - db >= 10 && f.u1 - f.u0 >= 14) { const rc = f.rect(uc - 5, uc + 5, db + 2.5, db + 8.5); if (inside(full, rc)) { E.block(rc, y0, y0 + 3.6, { fac: 'vidrio', tint: col(pick(R, V3.PINTURAS.vidrio)), floorH: 3.6, roof: V3.tint('concreto', 0.05) }); E.base(rc, y0); E.door(rc, 2, 0.5, { w: 1.8, h: 2.6, vidrio: true, col: col(0x2b3a4a), step: false }); } }
  }
  function tipologia(E, lote, R, est, zona, hb, palR) {
    const fac = zona === 2 ? 'piedra' : palR, tint = col(pick(R, V3.PINTURAS[fac] || [0xffffff])), base = zona === 2 ? { facBase: 'vidrio', tintBase: col(0xa9cdee), gh: 4.6, fh: 3.6 } : { gh: 4, fh: 3.2 };
    if (est === 3) { if (lote.esq || R() < 0.08) return plaza(E, lote, R); return perimetral(E, lote, R, { fac, tint, prof: 15, pisos: 5 + Math.floor(hb * 3), ...base }); }
    if (est === 1) { const r = perimetral(E, lote, R, { fac, tint, prof: 12, pisos: 4 + Math.floor(hb * 3) + Math.floor(R() * 2), ...base }); patioInterior(E, lote, R, Math.min(lote.d, 12)); return r; }
    /* compuesta: mezcla de torres con bloques bajos y áreas abiertas */
    if (R() < 0.6 && lote.area > 250) return torre(E, lote, R, { fac: V3.ESTILO.torre, tint: col(pick(R, V3.PINTURAS[V3.ESTILO.torre])), pisos: 9 + Math.floor(R() * 10), fh: 3.1, ancho: 30 });
    return perimetral(E, lote, R, { fac, tint, prof: 12, pisos: 3 + Math.floor(R() * 3), ...base });
  }

  /* ---------- selector ---------- */
  const HOGAR = 30, TRAB = 20; /* m² construidos por habitante / por empleo */
  /* ---------- usos mixtos: uso principal + uso secundario con una proporción del área ---------- */
  /* hogares (uso 1) o empleos (usos 2 y 3) que caben en esa área construida */
  function ocupa(z, area, dens) {
    if (z === 1) return area * 0.78 / (dens === 3 ? 28 : dens === 2 ? 32 : 34);
    if (z === 2) return area * 0.8 / (dens === 3 ? 16 : TRAB);
    return area / (dens === 1 ? 160 : dens === 2 ? 70 : 45);
  }
  /* apilado: vivienda y comercio/oficinas en el mismo edificio (el comercio ocupa las plantas bajas) */
  function pila(E, lote, R, hb, palR, zona, pct, dens) {
    const fac = palR, tint = col(pick(R, V3.PINTURAS[fac] || [0xffffff])), pisos = dens === 3 ? 9 + Math.floor(R() * 5) : 4 + Math.floor(hb * 3) + Math.floor(R() * 2);
    const cSh = zona === 2 ? 1 - pct : pct, cF = Math.max(1, Math.round(PK(pisos) * cSh));
    return perimetral(E, lote, R, { fac, tint, prof: dens === 3 ? 20 : 15, pisos, gh: 3.4 + cF * 1.2, fh: 3.2, facBase: 'vidrio', tintBase: col(0xa9cdee) });
  }
  /* anexo: el uso secundario va en un cuerpo aparte (tiendas y oficinas al frente; vivienda y naves atrás) */
  function planAnexo(lote, sz, dens) {
    const atras = sz !== 2, dep = sz === 1 ? 8 : sz === 2 ? (dens >= 2 ? 7 : 5.5) : 10, n = lote.nM, f0 = lote.front[0]; let dmax = 0;
    for (const q of lote.poly) dmax = Math.max(dmax, (q[0] - f0[0]) * n[0] + (q[1] - f0[1]) * n[1]);
    if (dmax < dep + 15) return null;
    const poly = atras ? formaPoly(lote, 0, (dmax - dep - 2.5) / dmax) : formaPoly(lote, dep + 2.5, 1);
    return poly ? { atras, dep, poly } : null;
  }
  function construirAnexo(E, lote, R, uso, dens, an, pct, palR) {
    const f = frameOf(lote), W = f.u1 - f.u0, uc = (f.u0 + f.u1) / 2 + (R() - 0.5) * W * 0.25, vA = an.atras ? f.v1 - 1.2 - an.dep : Math.max(f.v0, 0) + 1.2; let w = V3.clamp(W * (0.3 + pct * 0.9), 6, Math.max(6, W - 3)), rect = null;
    for (let k = 0; k < 5; k++) { const r = f.rect(uc - w / 2, uc + w / 2, vA, vA + an.dep); if (inside(lote.poly, r)) { rect = r; break; } w *= 0.8; if (w < 5) break; }
    if (!rect) return false;
    const y0 = E.y0, fl = uso === 1 ? (dens >= 2 ? 3 : 2) : uso === 2 ? (dens >= 2 ? 2 : 1) : 1, fh = uso === 1 ? 3.0 : uso === 2 ? 3.6 : 5.2;
    const fac = uso === 1 ? palR : uso === 2 ? (dens >= 2 ? 'vidrio' : 'estuco') : 'metal', tint = col(pick(R, V3.PINTURAS[fac] || [0xffffff]));
    const fl2 = uso === 1 && R() < 0.35 ? fl + 1 : fl; E.block(rect, y0, y0 + fl2 * fh, { fac, tint, floorH: fh, roof: V3.tint('concreto', -0.1) }); const cx0 = (rect[0][0] + rect[2][0]) / 2, cz0 = (rect[0][1] + rect[2][1]) / 2, yt = y0 + fl2 * fh;
    if (uso === 3 && R() < 0.7) E.cyl(cx0, yt, cz0, 0.9, 5.5, V3.col('metal')); /* chimenea de la nave */
    if (uso === 2 && R() < 0.6) E.box(f.rect(uc - Math.min(3, w / 3), uc + Math.min(3, w / 3), vA + an.dep * 0.4, vA + an.dep * 0.4 + 0.5), yt, yt + 1.6, col(pick(R, TOLDOS))); /* letrero en el techo */
    if (uso === 1) E.box(f.rect(uc - 1, uc + 1, vA + an.dep * 0.4, vA + an.dep * 0.4 + 2), yt, yt + 2, V3.col('metal')); /* tanque y equipos */
    if (uso === 2 && !an.atras) { const mb = E.mb('plain'), a = rect[0], b = rect[1], nm = f.n, tc = col(pick(R, TOLDOS)); mb.quad([a[0], y0 + 3.0, a[1]], [b[0], y0 + 3.0, b[1]], [b[0] - nm[0] * 1.4, y0 + 2.4, b[1] - nm[1] * 1.4], [a[0] - nm[0] * 1.4, y0 + 2.4, a[1] - nm[1] * 1.4], tc, 1, 1); }
    if (!an.atras) E.door(rect, 0, 0.5, { w: uso === 2 ? 2.4 : 1.4, h: 2.5 });
    return true;
  }
  /* efectos cruzados entre los dos usos de un lote mixto: cambio del valor del suelo y explicación para el inspector */
  V3.mezclaEfectos = function (info) {
    const mx = info && info.mezcla; if (!mx) return { dv: 0, t: [], rc: false }; const z1 = info.zona, z2 = mx.z, has = (z) => z1 === z || z2 === z, pI = z1 === 3 ? 1 - mx.pct : mx.pct; let dv = 0; const t = [];
    if (has(1) && has(3)) { dv -= 0.12 * Math.min(1, pI * 2); t.push('Ruido y humo del taller o la nave sobre la vivienda (−)'); }
    if (has(1) && has(2)) { dv += 0.05; t.push('Comercio a pie: los vecinos compran en el mismo edificio (+15 % de ingresos del comercio, mejor valor)'); }
    if (has(2) && has(3) && !has(1)) { if (z1 === 3) { dv += 0.03; t.push('Venta directa de lo que produce el lote (+)'); } else { dv -= 0.02; t.push('Camiones de carga frente a la tienda (−)'); } }
    return { dv, t, rc: has(1) && has(2) };
  };
  /* contabilidad de un lote mixto: el principal ocupa (1 − pct) del área y el secundario pct; cada uso aporta hogares o empleos y su contaminación */
  function mezclar(E, lote, zona, dens, sz, pct, stack, res) {
    const A = stack ? res.huella * res.pisos : res.huella * res.pisos / (1 - pct), sk = [1, 1.3, 1, 0.8][SOCIO], ek = [1, 1.15, 1, 0.85][SOCIO] /* el perfil cambia hogares y empleos */, parte = [[zona, ocupa(zona, A * (1 - pct), dens)], [sz, ocupa(sz, A * pct, dens)]];
    let pop = 0, emp = 0; E.info.stk = [];
    for (const [z, v] of parte) { const q = z === 1 ? v * sk : v * ek; if (z === 1) pop += q; else emp += q; E.info.stk.push([z, dens - 1, Math.round(q)]); }
    E.info.pop = Math.round(pop); E.info.emp = Math.round(emp);
    const c3 = dens === 3 ? 1.5 : dens === 2 ? 0.5 : 0; E.info.cont = (zona === 3 ? c3 * (1 - pct) : 0) + (sz === 3 ? c3 * pct : 0); if (!E.info.cont) delete E.info.cont;
    E.info.mezcla = { z: sz, pct };
  }

  /* nombre legible de cada tipo (inspector) */
  V3.TIPO_NOMBRE = { chaflan: 'Torre de esquinas cortadas', jardines: 'Torre jardín', nucleo: 'Torre con núcleo', curva: 'Torre de esquinas curvas', adosadas: 'Casas adosadas', walkup: 'Apartamentos pequeños', resL: 'Apartamentos en L', terrazas: 'Apartamentos en terrazas', gasolinera: 'Gasolinera', stripmall: 'Locales en hilera', supermercado: 'Supermercado', cafe: 'Cafetería', esquina: 'Tienda de esquina', restaurante: 'Restaurante', mercado: 'Mercado al aire libre', concesionario: 'Concesionario de autos', mall: 'Centro comercial', oficinasL: 'Oficinas', hotel: 'Hotel', dientes: 'Fábrica textil', molino: 'Fábrica de ladrillo', muelles: 'Centro logístico', almacenL: 'Almacén con oficinas', aserradero: 'Aserradero', taller: 'Taller mecánico', silos: 'Molino y silos', tanques: 'Depósito de combustibles', quimica: 'Planta química', invernadero: 'Invernaderos', ganado: 'Granja ganadera', avicola: 'Granja avícola', villaModerna: 'Villa moderna', casaPatio: 'Casa con patio', casaTrad: 'Casa tradicional de madera', claustro: 'Apartamentos con patio', cineDeco: 'Cine art déco', bar: 'Bar' };
  /* apariencia propia de un lote {m: arquitectura, c: techo, f: fachada, p: pintura, t: tejas, v: cerca}. Vive en su primera parcela: se conserva si el edificio se renueva */
  V3.persDe = (lote) => { const p = lote.parcelas && lote.parcelas[0]; return p && p.pers ? p.pers : null; };
  V3.TECHOS = { tejado: 'Tejado inclinado', plano: 'Plano', atico: 'Con ático', cuerpos: 'Cuerpos de distinta altura', mansarda: 'Mansarda' };
  V3.FACHADAS = { ladrillo: 'Ladrillo', estuco: 'Estuco', piedra: 'Piedra', concreto: 'Concreto', vidrio: 'Vidrio', cinta: 'Ventanas en cinta', arco: 'Arcos', madera: 'Tablas de madera', panel: 'Paneles', entramado: 'Entramado', celosia: 'Celosía de madera' };
  V3.EdifU = { despunta, mide, /* descuenta del mínimo y máximo de pisos los que ya ocupa el basamento; devuelve los límites anteriores para restaurarlos */ limites: (n) => { const a = [PMIN, PMAX]; if (Array.isArray(n)) { PMIN = n[0]; PMAX = n[1]; } else { if (PMIN) PMIN = Math.max(1, PMIN - n); if (PMAX) PMAX = Math.max(1, PMAX - n); } return a; }, perimetral, altaVariada, torreVidrio, torre, ORDEN_RES, ORDEN_COM, FL, VERDE: () => VERDE, inset, flip, recorte, frameOf, inside, balcon, coche, playa, PK, MV: () => MV, PARQ: () => PARQ };
  V3.Edif = {
    ctx, TIPOS_BAJA,
    generar(lote, mundo, arboles) { const ds = V3.persDe(lote); if (ds && ds.d && ds.d.s) lote.semilla = ds.d.s; /* un diseño del jugador sale igual que en la mesa */ /* cambia paletas y reglas por las del movimiento mientras dura el edificio */
      return this._conMov(lote, () => { const E = this._generar(lote, mundo, arboles); if (arboles && E.copas.length) arboles.ajustar(1000000 + lote.id, E.pies, lote.poly); E.info.mov = lote.zona === 3 ? '' : MV ? MV.n : V3.MOV.tradicional.n; return E; });
    },
    _conMov(lote, fn) {
      const q = V3.persDe(lote), m = q && q.m && V3.MOV[q.m] ? V3.MOV[q.m] : q && q.d ? V3.MOV.tradicional : V3.movimiento(lote), E0 = V3.ESTILO, P0 = V3.PINTURAS, T0 = V3.TEJAS;
      MV = m && !m.base ? m : null; KEY = MV ? 'mv' : V3.estiloKey;
      if (q) { /* apariencia elegida por el alcalde: se monta sobre el movimiento del edificio */
        const b = MV || { n: V3.MOV.tradicional.n, est: { casaFac: E0.casaFac } }, v = MV = { ...b, est: { ...b.est } };
        v.fac = q.f ? [q.f] : b.fac || [].concat(E0.medio); if (q.f) v.est.casaFac = [q.f];
        if (q.p != null) { v.pint = {}; for (const k of new Set([...Object.keys(P0), ...Object.keys(b.pint || {}), ...v.fac])) v.pint[k] = [q.p]; }
        if (q.t != null) v.tejas = [q.t]; if (q.c) { v.corona = [q.c]; v.plano = q.c === 'plano'; } if (q.v != null) v.est.cerca = q.v ? 1 : 0;
      }
      if (MV) { V3.PINTURAS = { ...P0, ...MV.pint }; if (MV.tejas) V3.TEJAS = MV.tejas; V3.ESTILO = { ...E0, medio: MV.fac, torre: MV.fac[0], casaFac: MV.fac, ...MV.est }; }
      try { return fn(); }
      finally { V3.ESTILO = E0; V3.PINTURAS = P0; V3.TEJAS = T0; MV = null; KEY = V3.estiloKey; }
    },
    /* servicios (regional.js): el relieve de un movimiento de V3.MOV mientras se dibuja fn, sin tocar paletas */
    conEstilo(k, fn) { const m0 = MV, k0 = KEY; MV = (k && V3.MOV[k]) || null; KEY = MV ? 'mv' : V3.estiloKey; try { return fn(); } finally { MV = m0; KEY = k0; } },
    /* un negocio suelto sobre su propio terreno (comercios.js). s = {id, x, z, rot, w, d, y0, poly} */
    pieza(tipo, s, mundo, arboles) {
      const c = Math.cos(s.rot), n = Math.sin(s.rot), P = (u, v) => [s.x + c * u - n * v, s.z + n * u + c * v], hw = s.w / 2, hd = s.d / 2, sem = (Math.imul(Math.round(s.x * 4), 73856093) ^ Math.imul(Math.round(s.z * 4), 19349663)) >>> 0;
      const t = [c, n], nn = [-n, c], lote = { id: s.id, semilla: sem, poly: [P(-hw, -hd), P(hw, -hd), P(hw, hd), P(-hw, hd)], front: [P(-hw, -hd), P(0, -hd), P(hw, -hd)], esq: false, nA: nn, nB: nn, tA: t, tB: t, nM: nn, tM: t, d: s.d, area: s.w * s.d, frente: s.w, zona: 2, dens: tipo === 'hotel' ? 2 : 1, estilo: 0, reg: 0, bloque: 0, cx: s.x, cz: s.z, y0: s.y0, parcelas: [], md: s.md };
      return this._conMov(lote, () => { KP = 1; PARQ = 0; VERDE = 0; SOCIO = 0; const R = V3.rng(sem), E = ctx(lote, mundo, arboles); V3.Suelos.plano(E, lote.poly, E.y0 + 0.04, V3.tint('acera', -0.06), tipo === 'gasolinera' ? V3.Suelos.PATIO : V3.Suelos.ADOQUIN); E.base(lote.poly, E.y0); if (tipo === 'granja') granja(E, lote, R); else if (!TIPOS_BAJA[tipo](E, lote, R, { fac: 'estuco', tint: WHITE, pisos: 1 })) console.error('[Vallesol] negocio sin espacio', tipo); E.cerrar(); return E; });
    },
    _generar(lote, mundo, arboles) {
      const rg = lote.reg | 0; KP = V3.REGLAS.pisos[rg & 3][1]; PMIN = (rg >> 14) & 127; PMAX = (rg >> 21) & 127; if (PMIN && PMAX && PMIN > PMAX) PMIN = PMAX; PARQ = (rg >> 2) & 3; VERDE = (rg >> 4) & 3; SOCIO = lote.estilo | 0;
      const sc = (rg >> 10) & 3, MP = (sc && sc !== lote.zona) ? V3.REGLAS.mezcla[(rg >> 12) & 3][1] : 0; let MZ = MP ? sc : 0;
      const stackM = !!MZ && lote.dens >= 2 && ((lote.zona === 1 && MZ === 2) || (lote.zona === 2 && MZ === 1)), poly0 = lote.poly; let anM = null;
      if (MZ && !stackM) { anM = planAnexo(lote, MZ, lote.dens); if (anM) lote.poly = anM.poly; else MZ = 0; }
      const R = V3.rng(lote.semilla), E = ctx(lote, mundo, arboles); const { zona, dens } = lote; let res; MED_OK = true;
      const hb = (lote.bloque * 2654435761 >>> 0) / 4294967296; /* misma altura base por manzana */
      const est = 0, wealth = dens; /* lote.estilo = perfil socioeconómico (ya no es la tipología) */
      const palR = pick(R, V3.ESTILO.medio);
      const DI = (V3.persDe(lote) || {}).d, di = DI && !MZ ? V3.Disenador.generar(E, lote, R, DI) : null; /* diseño del jugador: disenador.js */
      if (di) { V3.Suelos.lote(E, lote, 1); E.cerrar(); E.info.pisos = di.pisos; E.info.zona = zona; E.info.dens = dens; return E; }
      const gB = V3.esManzana(lote) && !MZ ? TIPOS_BAJA.manzana(E, lote, R) : null, hil = !gB && lote.hilera && !MZ ? TIPOS_BAJA.hilera(E, lote, R) : null, mu = !gB && !hil && !MZ && zona !== 3 && (V3.cierraCuadra(lote) || (lote.hilera && lote.daCalle)) ? TIPOS_BAJA.muro(E, lote, R, { hb, palR, sc: lote.hilera ? 1 : sc }) : null;
      if (zona === 1) {
        if (gB || hil || mu) res = gB || hil || mu; else if (stackM) res = pila(E, lote, R, hb, palR, zona, MP, dens); else if (dens === 1) { const cc = () => casa(E, lote, R, { fac: 'estuco', pisos: R() < V3.ESTILO.pisos2 ? 2 : 1, garaje: R() < V3.ESTILO.garaje }); res = lote.area > 150 ? variedad(E, lote, R, {}, (V3.persDe(lote) || {}).nh ? [['base', 1]] : [['adosadas', 2], ['base', 4]], cc) : cc(); }
        else if (est >= 1 && est <= 3 && dens >= 2) res = tipologia(E, lote, R, est, 1, hb, palR);
        else if (dens === 2 || est === 1) { const fac = palR; const pp = () => perimetral(E, lote, R, { fac, tint: col(pick(R, V3.PINTURAS[fac] || [0xffffff])), prof: 15, pisos: 4 + Math.floor(hb * 3) + Math.floor(R() * 2), gh: 4, fh: 3.2 }); res = sc === 1 ? perimetral(E, lote, R, { fac, tint: col(pick(R, V3.PINTURAS[fac] || [0xffffff])), prof: 13, pisos: lote.esq ? 2 : 3, gh: 3.6, fh: 3.05 }) /* esquina de una cuadra de casas en hilera */ : variedad(E, lote, R, { fac, tint: col(pick(R, V3.PINTURAS[fac] || [0xffffff])), pisos: 4 + Math.floor(R() * 4), fh: 3.2 }, [['walkup', 2], ['resL', 3], ['terrazas', 2], ['base', 4]], pp); }
        else if ((est === 2 || lote.area > 210) && ((V3.estiloKey !== 'caribe' && V3.estiloKey !== 'europa') || (MV && MV.alta))) { const ft = pick(R, FL([V3.ESTILO.torre, V3.ESTILO.torre, 'estuco', 'concreto', 'piedra'])), oo = { fac: ft, tint: col(pick(R, V3.PINTURAS[ft])), pisos: Math.round((10 + Math.floor(R() * 12)) * V3.ESTILO.pisosK), fh: 3.1, ancho: 34 }; res = altaVariada(E, lote, R, oo, MV && MV.altas || ORDEN_RES, () => torre(E, lote, R, oo)); }
        else res = perimetral(E, lote, R, { fac: palR, tint: col(pick(R, V3.PINTURAS[palR])), prof: 20, pisos: 8 + Math.floor(R() * 5), gh: 4.2, fh: 3.2 });
        E.info.pop = Math.round(res.huella * res.pisos * 0.78 / (dens === 3 ? 28 : dens === 2 ? 32 : 34)); if (E.info.casas) E.info.pop = Math.round(E.info.casas * (dens === 1 ? 3 : 4.2)); else if (dens === 1) E.info.pop = res.huella < 40 ? 0 : 4; E.info.pop = Math.round(E.info.pop * [1, 1.3, 1, 0.8][SOCIO]); /* barato = más hogares por m², lujoso = menos */
      } else if (zona === 2) {
        if (gB || mu) res = gB || mu; else if (stackM) res = pila(E, lote, R, hb, palR, zona, MP, dens); else if (dens >= 2 && est >= 1 && est <= 3) res = tipologia(E, lote, R, est, 2, hb, palR);
        else if (dens === 1) { const tt = () => tienda(E, lote, R, { fac: 'concreto', tint: col(pick(R, V3.PINTURAS.estuco)), pisos: 1 + (R() < 0.3 ? 1 : 0) }); res = variedad(E, lote, R, {}, [['stripmall', 2], ['cafe', 1], ['esquina', 3], ['base', 3]], tt); }
        else if (dens === 2) res = variedad(E, lote, R, {}, [['oficinasL', 3], ['base', 4]] /* centro comercial, hotel, cine… los coloca el jugador: comercios.js */, () => { const fc = pick(R, FL(['piedra', 'ladrillo', 'estuco', 'concreto'])); return perimetral(E, lote, R, { fac: fc, tint: col(pick(R, V3.PINTURAS[fc])), prof: 16, pisos: 5 + Math.floor(R() * 4), gh: 4.6, fh: 3.6, facBase: 'vidrio', tintBase: col(0xa9cdee) }); });
        else { const fk = pick(R, FL(['vidrio', 'vidrio', 'vidrio', 'piedra', 'metal'])), oo = { fac: fk, tint: col(pick(R, V3.PINTURAS[fk] || V3.PINTURAS.vidrio)), pisos: 14 + Math.floor(R() * 22), fh: 3.7 }; res = altaVariada(E, lote, R, oo, MV && MV.altas || ORDEN_COM, () => torreVidrio(E, lote, R, { fac: 'vidrio', tint: col(pick(R, V3.PINTURAS.vidrio)), pisos: oo.pisos })); }
        E.info.emp = Math.round(res.huella * res.pisos * 0.8 / (dens === 3 ? 16 : TRAB));
      } else {
        if (dens === 1) res = variedad(E, lote, R, {}, [['invernadero', 2], ['ganado', 2], ['avicola', 2], ['silos', 1], ['taller', 2], ['base', 2]], () => granja(E, lote, R));
        else if (dens === 2) res = variedad(E, lote, R, {}, [['dientes', 2], ['muelles', 2], ['almacenL', 2], ['aserradero', 2], ['taller', 1], ['silos', 1], ['base', 2]], () => nave(E, lote, R, {}));
        else res = variedad(E, lote, R, {}, [['tanques', 2], ['quimica', 3], ['almacenL', 1], ['base', 3]], () => fabrica(E, lote, R, {}));
        E.info.emp = Math.max(dens === 1 ? 1 : 3, Math.round(Math.max(res.huella * res.pisos, lote.area * 0.4) / (dens === 1 ? 120 : dens === 2 ? 50 : 32))); /* ningún taller ni fábrica queda sin empleados, por pequeño que sea el lote */
        if (dens >= 2) E.info.cont = dens === 3 ? 1.5 : 0.5;
      }
      lote.poly = poly0;
      if (MZ) { if (stackM) mezclar(E, lote, zona, dens, MZ, MP, true, res); else if (anM && construirAnexo(E, lote, R, MZ, dens, anM, MP, palR)) mezclar(E, lote, zona, dens, MZ, MP, false, res); }
      V3.Suelos.lote(E, lote, VERDE ? V3.REGLAS.verde[VERDE][1] : SOCIO === 3 ? 1.4 : SOCIO === 1 ? 0.6 : 1);
      try { /* seguridad humana (IBC 1006/1011): en edificios de 3+ pisos, salida de emergencia trasera con puerta verde y rótulo, y núcleo de escalera + ascensor sobre la cubierta */
        if (E.info.h >= 10 && !E.info.casas) {
          const area = (q) => { let a = 0; for (let i = 0; i < q.length; i++) { const u = q[i], v = q[(i + 1) % q.length]; a += u[0] * v[1] - v[0] * u[1]; } return Math.abs(a) / 2; };
          const pie = (E.pies || []).filter((r) => r.p && r.p.length >= 3).sort((a, b) => area(b.p) - area(a.p))[0], d0 = E.puertas[0];
          if (pie && d0) { let bi = -1, bd = -1; for (let i = 0; i < pie.p.length; i++) { const u = pie.p[i], v = pie.p[(i + 1) % pie.p.length], L = Math.hypot(v[0] - u[0], v[1] - u[1]); if (L < 4) continue; const dd = Math.hypot((u[0] + v[0]) / 2 - d0.x, (u[1] + v[1]) / 2 - d0.z); if (dd > bd) { bd = dd; bi = i; } } if (bi >= 0 && bd > 8) E.door(pie.p, bi, 0.5, { w: 1.1, h: 2.2, col: col(0x2a6a45), step: false }); }
          const tc = (E.techos || []).filter((t) => area(t[0]) > 60).sort((a, b) => b[1] - a[1])[0];
          if (tc) { let cx = 0, cz = 0; for (const q of tc[0]) { cx += q[0]; cz += q[1]; } cx /= tc[0].length; cz /= tc[0].length; const rc = [[cx - 1.9, cz - 1.9], [cx + 1.9, cz - 1.9], [cx + 1.9, cz + 1.9], [cx - 1.9, cz + 1.9]]; if (rc.every((q) => V3.insidePoly(tc[0], q[0], q[1]))) E.box(rc, tc[1], tc[1] + 3.2, V3.col('concreto')); }
        }
      } catch (e) { /* sin núcleo */ }
      E.cerrar();
      E.info.pisos = res.pisos; E.info.zona = zona; E.info.dens = dens;
      return E;
    },
  };

  /* ---------- administrador de edificios en escena ---------- */
  const MATS = (k) => (k === 'plain' ? V3.mat.plain : V3.mat.facade[k]);
  class Edificios {
    constructor(scene, mundo, calles, manz, arboles) {
      this.scene = scene; this.mundo = mundo; this.calles = calles; this.manz = manz; this.arboles = arboles;
      this.lotes = new Map(); this.batch = new Map(); this.obras = new Map(); this.sucias = new Set(); this.dirty = false; this.t = 0; this.sinPuerta = new Map();
      this.humo = [];
      this.zonaMesh = new T.Mesh(new T.BufferGeometry(), V3.mat.zone); this.zonaMesh.renderOrder = 3; scene.add(this.zonaMesh);
      this.lineaMesh = new T.Mesh(new T.BufferGeometry(), new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); this.lineaMesh.renderOrder = 4; scene.add(this.lineaMesh);
      this.acerasMesh = new T.Mesh(new T.BufferGeometry(), V3.mat.road); this.acerasMesh.receiveShadow = true; scene.add(this.acerasMesh);
      this.grua = this._modeloGrua();
    }
    _modeloGrua() {
      const mb = new V3.MB(), c = V3.col('grua'), g = V3.col('metal');
      const bx = (x0, y0, z0, x1, y1, z1, col) => { const P = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; for (let i = 0; i < 4; i++) { const a = P[i], b = P[(i + 1) % 4]; mb.quad([a[0], y0, a[1]], [b[0], y0, b[1]], [b[0], y1, b[1]], [a[0], y1, a[1]], col, 1, 1); } mb.quad([x0, y1, z0], [x1, y1, z0], [x1, y1, z1], [x0, y1, z1], col, 1, 1); };
      bx(-0.5, 0, -0.5, 0.5, 1, 0.5, c); bx(-0.4, 0, -0.4, 0.4, 20, 0.4, c); bx(-0.3, 20, -9, 0.3, 20.8, 4, c); bx(-0.5, 20, 3, 0.5, 21.4, 4.4, g); bx(-0.15, 17, -8, 0.15, 20, -7.8, g);
      return mb.geometry();
    }
    cuenta() { let r = 0; for (const l of this.lotes.values()) r++; return r; }
    /* nivela el terreno y arranca una obra */
    /* parcela que no puede construirse: se marca con su motivo y se borra también de la trama de zonas (no reaparece al recalcular o cargar) */
    _descartar(lote, motivo) { for (const p of lote.parcelas) { p.sinAcceso = true; p.motivo = motivo; this.manz._pintarParcela(p, 0, 0, 0, []); } this.dirtyOverlay = true; }
    construir(lote, ahora) {
      const t = lote.tM, rot = Math.atan2(t[1], t[0]);
      const m = lote.front[(lote.front.length / 2) | 0]; const ch = this.calles.cercano(m[0], m[1], 30);
      if (!ahora && lote.parcelas.some((p) => p.callejon)) { this._descartar(lote, 'solo da a un callejón'); return false; }
      const tH = this.mundo.heightAt(lote.cx, lote.cz); let y0 = ch ? ch.p.y : tH;
      if (Math.abs(y0 - tH) > 4) y0 = tH; /* no excavar fosos cuando la calle es un puente */
      lote.y0 = lote.yFijo != null ? lote.yFijo : y0 + 0.2;
      /* 1) se comprueba primero si el edificio es viable (tiene puerta): así una obra fallida NO excava ni tala nada */
      const kf = (lote.cx | 0) + ',' + (lote.cz | 0);
      if (!ahora && this.sinPuerta.get(kf) === this.calles.version) return false; /* ya falló con esta red de calles */
      /* el edificio se ajusta a su parcela: si algún punto elevado cae sobre la vía, se achica el contorno (hasta 6 veces) y se vuelve a generar */
      const hwOf = (x, z) => { const c = this.calles.cercano(x, z, 40); return c ? Math.min(c.borde + (c.ch.hw - ((c.ch.tp && c.ch.tp.hwCalz) || c.ch.hw)), c.borde + 1.2) : 99; }; /* distancia al borde de la CALZADA: aleros y balcones pueden volar sobre la acera */
      const invadeDe = (pr) => { for (const mb of Object.values(pr.mbs)) { if (mb.empty) continue; const P = mb.p; for (let i = 0; i < P.length; i += 3) if (P[i + 1] > lote.y0 + 0.8 && hwOf(P[i], P[i + 2]) < -0.3) return true; } return false; };
      const poly0 = lote.poly, area0 = lote.area; let prueba, invade = true;
      /* ningún edificio pisa a otro: el contorno se compara con los lotes ya construidos y, si se solapa, se recorta o se vuelve al fondo normal de la parcela */
      const solapa = (poly, todo) => {
        let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of poly) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); }
        const vec = []; for (const o of this.lotes.values()) { if (o === lote || !o.poly || o.estado === 'vacio') continue; if (o.cx < x0 - 90 || o.cx > x1 + 90 || o.cz < z0 - 90 || o.cz > z1 + 90) continue; vec.push(o); }
        if (!vec.length) return false; let n = 0;
        for (let x = x0; x <= x1; x += 2.5) for (let z = z0; z <= z1; z += 2.5) { if (!V3.insidePoly(poly, x, z)) continue; for (const o of vec) if (V3.insidePoly(o.poly, x, z)) { n++; if (!todo) return true; break; } }
        return todo ? n : false;
      };
      /* si el contorno pisa a un vecino, primero se intenta cortarlo por la línea del vecino que menos superficie quita */
      const corta = (poly) => {
        const lado = (s, a, b, g) => { const r = [], d = (q) => ((b[0] - a[0]) * (q[1] - a[1]) - (b[1] - a[1]) * (q[0] - a[0])) * g; for (let k = 0; k < s.length; k++) { const u = s[k], v = s[(k + 1) % s.length], du = d(u), dv = d(v); if (du >= 0) r.push(u); if (du * dv < 0) { const t = du / (du - dv); r.push([u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t]); } } return r; };
        const comun = (s, o) => { const g = V3.polyArea(o) > 0 ? 1 : -1; let r = s; for (let k = 0; k < o.length && r.length > 2; k++) r = lado(r, o[k], o[(k + 1) % o.length], g); return r.length > 2 ? Math.abs(V3.polyArea(r)) : 0; };
        let r = poly, hubo = false; const R = Math.sqrt(area0) + 8;
        for (const o of this.lotes.values()) {
          if (o === lote || !o.poly || o.estado === 'vacio' || Math.hypot(o.cx - lote.cx, o.cz - lote.cz) > R + Math.sqrt(o.area || 400) * 1.5 || comun(r, o.poly) < 2) continue;
          const g = V3.polyArea(o.poly) > 0 ? -1 : 1; let mej = null, ma = 0;
          for (let k = 0; k < o.poly.length; k++) { const a = o.poly[k], b = o.poly[(k + 1) % o.poly.length]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1) continue; const s = lado(r, a, b, g); if (s.length < 3) continue; const ar = Math.abs(V3.polyArea(s)); if (ar > ma && comun(s, o.poly) < 1) { ma = ar; mej = s; } }
          if (mej) { r = mej; hubo = true; }
        }
        return hubo ? r : null;
      };
      /* un contorno que se cruza a sí mismo se parte por el cruce y se queda la parte mayor */
      const simple = (poly) => {
        let r = poly; for (let v = 0; v < 8; v++) {
          let q = null; const n = r.length; for (let i = 0; i < n - 2 && !q; i++) for (let k = i + 2; k < n; k++) {
            if (i === 0 && k === n - 1) continue; const a = r[i], b = r[i + 1], c = r[k], d = r[(k + 1) % n], ux = b[0] - a[0], uz = b[1] - a[1], vx = d[0] - c[0], vz = d[1] - c[1], D = ux * vz - uz * vx; if (Math.abs(D) < 1e-9) continue;
            const t = ((c[0] - a[0]) * vz - (c[1] - a[1]) * vx) / D, s = ((c[0] - a[0]) * uz - (c[1] - a[1]) * ux) / D; if (t > 1e-6 && t < 1 - 1e-6 && s > 1e-6 && s < 1 - 1e-6) { q = [i, k, [a[0] + ux * t, a[1] + uz * t]]; break; }
          }
          if (!q) break; const A = [q[2], ...r.slice(q[0] + 1, q[1] + 1)], B = [...r.slice(0, q[0] + 1), q[2].slice(), ...r.slice(q[1] + 1)]; r = Math.abs(V3.polyArea(A)) > Math.abs(V3.polyArea(B)) ? A : B;
        }
        return r;
      };
      const sim0 = simple(poly0), cor = corta(sim0), cand = cor && Math.abs(V3.polyArea(cor)) > Math.max(60, area0 * 0.55) ? [cor, sim0] : [sim0], n0 = cand.length;
      if (lote.extendido) { try { const b = this.manz.poligonoProf(lote.front, false, lote.nA, lote.nB, lote.tA, lote.tB, lote.nM, lote.d0 || Math.min(...lote.parcelas.map((p) => p.d))); if (b && b.length > 2) cand.push(b); } catch (e) { /* sin fondo normal */ } }
      const base = cand[cand.length > n0 ? cand.length - 1 : 0]; for (let k = 1; k <= 6; k++) cand.push(shrink(base, k * 0.9));
      for (let k = 0; k < cand.length; k++) {
        lote.poly = cand[k]; lote.area = Math.abs(V3.polyArea(lote.poly)); if (k > 0 && lote.area < Math.max(40, area0 * 0.35)) continue;
        if (solapa(lote.poly)) continue;
        prueba = V3.Edif.generar(lote, this.mundo, this.arboles); this.arboles.removeOwner(1000000 + lote.id);
        if (!(invade = invadeDe(prueba))) { if (k > 0) lote.ajustado = k; break; }
      }
      if (ahora && (invade || !prueba.info.puertas)) { /* ya estaba construido en la partida: no se pierde por un roce con el vecino o la acera; entre los contornos con puerta se toma el que menos pisa a los demás */
        const op = [...cand.slice().reverse(), poly0]; if (cor && !cand.includes(cor)) op.unshift(cor); if (cor) for (const k of [0.6, 1.5]) op.push(shrink(cor, k));
        const orden = op.map((c) => ({ c, a: Math.abs(V3.polyArea(c)) })).filter((q) => q.c.length > 2 && q.a >= Math.max(40, area0 * 0.35)).map((q) => ({ ...q, n: solapa(q.c, true) })).sort((a, b) => a.n - b.n || b.a - a.a);
        for (const q of orden) { lote.poly = q.c; lote.area = q.a; prueba = V3.Edif.generar(lote, this.mundo, this.arboles); this.arboles.removeOwner(1000000 + lote.id); if (prueba.info.puertas) { invade = false; break; } }
      }
      if (invade) { lote.poly = poly0; lote.area = area0; if (!prueba) { this._descartar(lote, 'se solaparía con un edificio vecino'); return false; } this.sinPuerta.set(kf, this.calles.version); this._descartar(lote, 'el edificio invadiría la calle'); return false; }
      if (!prueba.info.puertas) { this.sinPuerta.set(kf, this.calles.version); this._descartar(lote, 'no cabe una puerta hacia la calle'); return false; } /* sin puerta no hay edificio */
      /* 2) viable: ahora sí se nivela el terreno (al restaurar una partida el terreno ya viene nivelado) y se talan los árboles */
      if (!ahora || this.calles.reparada) this.mundo.levelObb({ x: lote.cx, z: lote.cz, rot, w: lote.frente + 1, d: (lote.fondoB || lote.d) + 1 }, lote.y0 - 0.05, 2.5); if (!lote.fiel) this.mundo.despejar(lote.poly, lote.y0 - 0.06); /* al reabrir una partida el terreno ya viene como se dejó */
      { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const q of lote.poly) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[1]); z1 = Math.max(z1, q[1]); } this.arboles.removeIf((x, z, o, s) => { if (o !== 0 || x < x0 - 8 || x > x1 + 8 || z < z0 - 8 || z > z1 + 8) return false; if (V3.insidePoly(lote.poly, x, z)) return true; const m = 6 * s; let d = 1e9; const P = lote.poly; for (let i = 0; i < P.length; i++) { const A = P[i], B = P[(i + 1) % P.length], dx = B[0] - A[0], dz = B[1] - A[1], u = Math.max(0, Math.min(1, ((x - A[0]) * dx + (z - A[1]) * dz) / (dx * dx + dz * dz || 1))); d = Math.min(d, Math.hypot(x - A[0] - u * dx, z - A[1] - u * dz)); } return d < m; }); }
      if (lote.extendido) for (const q of this.manz.parcelas) if (q.relleno && q.estado === 'vacio' && V3.insidePoly(lote.poly, q.cx, q.cz)) { q.sinAcceso = true; q.motivo = 'cubierta por un edificio vecino'; this.manz._pintarParcela(q, 0, 0, 0, []); }
      if (lote.valor == null) lote.valor = Math.max(0, Math.min(1, (V3.valorSuelo ? V3.valorSuelo(lote.cx, lote.cz) : 0.5) + SOCIO_VAL[lote.estilo | 0]));
      lote.E = V3.Edif.generar(lote, this.mundo, this.arboles);
      lote.info = lote.E.info; lote.progreso = 0; lote.estado = 'obra';
      for (const p of lote.parcelas) { p.estado = 'obra'; p.lote = lote; }
      lote.parcelas[0].b = lote;
      const group = new T.Group(); group.position.set(0, 0, 0);
      const meshes = []; for (const [k, mb] of Object.entries(lote.E.mbs)) { if (mb.empty) continue; const me = new T.Mesh(mb.geometry(), MATS(k)); me.castShadow = me.receiveShadow = true; group.add(me); meshes.push(me); }
      let grua = null; if (lote.info.h > 14) { grua = new T.Mesh(this.grua, V3.mat.plain); grua.position.set(lote.cx, lote.y0, lote.cz); grua.scale.setScalar(Math.min(2, lote.info.h / 24)); grua.rotation.y = rot; group.add(grua); }
      this.scene.add(group); this.obras.set(lote, { group, meshes, y0: lote.y0, grua }); if (V3.Obras) V3.Obras.iniciar(this, lote, this.obras.get(lote)); /* fases de obra: obras.js */
      this.lotes.set(lote.id, lote); this.dirtyOverlay = true; return true;
    }
    /* libera geometría y mallas (al cambiar de ciudad) */
    dispose() {
      if (V3.Sentir) V3.Sentir.reiniciar();
      for (const o of this.obras.values()) { if (o.fin) o.fin(); this.scene.remove(o.group); for (const me of o.meshes) me.geometry.dispose(); } this.obras.clear();
      for (const m of this.batch.values()) { this.scene.remove(m); m.geometry.dispose(); } this.batch.clear();
      for (const m of [this.zonaMesh, this.lineaMesh, this.acerasMesh]) { this.scene.remove(m); m.geometry.dispose(); }
      this.lotes.clear(); this.humo = [];
    }
    avanzar(dt) {
      for (const [lote, o] of this.obras) {
        if (V3.Obras) { V3.Obras.avanzar(this, lote, o, dt); continue; }
        lote.progreso += dt / (8 + lote.info.h * 0.35);
        const s = V3.clamp(lote.progreso, 0.04, 1);
        for (const me of o.meshes) { me.scale.y = s; me.position.y = o.y0 * (1 - s); }
        if (lote.progreso >= 1) { this._terminar(lote, o); }
      }
    }
    /* va con el reloj real, no con el de la simulación: en pausa también aparecen y desaparecen los edificios */
    refrescar(dt) { if (this.dirty && (this.t += dt) > 0.4) { this.t = 0; this.dirty = false; this._lotes(); } }
    _terminar(lote, o) {
      if (o.fin) o.fin(); if (!(V3.Sentir && V3.Sentir.rebote(this.j || window.vallesol, lote, o))) { this.scene.remove(o.group); for (const me of o.meshes) me.geometry.dispose(); } this.obras.delete(lote);
      for (const k in lote.E.mbs) lote.E.mbs[k] = V3.compacto(lote.E.mbs[k]); this.sucias.add(this._cuadra(lote));
      lote.estado = 'listo'; for (const p of lote.parcelas) p.estado = 'listo'; this.dirty = true; this.dirtyOverlay = true;
      for (const h of lote.info.humo) this.humo.push({ x: h[0], y: h[1], z: h[2] });
    }
    terminarYa(lote) { const o = this.obras.get(lote); if (o) this._terminar(lote, o); }
    /* los edificios terminados se unen por cuadras de 320 m y material: al terminar uno solo se rehace su cuadra, y lo que no se ve no se dibuja */
    _cuadra(l) { return ((l.cx / 320) | 0) * 64 + ((l.cz / 320) | 0); }
    _lotes() {
      /* el volumen de los edificios (plain) va por cuadra; los demás materiales suman pocos triángulos y se unen de 3 en 3 cuadras (clave negativa) para dibujar muchas menos piezas */
      const zona = (t) => -1 - (((t >> 6) / 3) | 0) * 64 - (((t & 63) / 3) | 0), acc = new Map(); for (const t of this.sucias) { acc.set(t, {}); acc.set(zona(t), {}); }
      for (const l of this.lotes.values()) { if (l.estado !== 'listo' && l.estado !== 'abandonado') continue; const t = this._cuadra(l), a = acc.get(t), b = acc.get(zona(t)); if (a || b) for (const [k, mb] of Object.entries(l.E.mbs)) { const o = k === 'plain' ? a : b; if (o && !mb.empty) (o[k] || (o[k] = [])).push(mb); } }
      for (const [q, m] of this.batch) if (acc.has(m.userData.cuadra)) { this.scene.remove(m); m.geometry.dispose(); this.batch.delete(q); }
      for (const [t, a] of acc) for (const [k, l] of Object.entries(a)) { const me = new T.Mesh(V3.unir(l, true), MATS(k)); me.receiveShadow = true; me.castShadow = k !== 'local' && k !== 'suelo'; /* los escaparates y los suelos no dan sombra propia */ me.userData.cuadra = t; this.scene.add(me); this.batch.set(t + k, me); }
      this.sucias.clear();
    }
    demoler(lote) {
      if (V3.Sentir && lote.E && window.vallesol && lote.estado !== 'obra') V3.Sentir.derrumbe(window.vallesol, lote, MATS);
      const o = this.obras.get(lote); if (o) { if (o.fin) o.fin(); this.scene.remove(o.group); for (const me of o.meshes) me.geometry.dispose(); this.obras.delete(lote); }
      this.sucias.add(this._cuadra(lote)); this.lotes.delete(lote.id); this.arboles.removeOwner(1000000 + lote.id);
      for (const p of lote.parcelas) { p.estado = 'vacio'; p.b = null; p.lote = null; }
      this.humo = this.humo.filter((h) => !lote.info || !lote.info.humo.some((q) => q[0] === h.x && q[2] === h.z));
      this.dirty = true; this.dirtyOverlay = true;
    }
    /* polígono que sigue el relieve: se subdivide en triángulos de ≤5 m con la altura del terreno en cada vértice (no queda tapado por lomas) */
    _drape(mb, poly, col, lift) {
      const g = new T.ShapeGeometry(new T.Shape(poly.map((q) => new T.Vector2(q[0], q[1])))), pos = g.attributes.position, idx = g.index, H = this.mundo, tris = [];
      for (let i = 0; i + 2 < idx.count; i += 3) tris.push([[pos.getX(idx.getX(i)), pos.getY(idx.getX(i))], [pos.getX(idx.getX(i + 1)), pos.getY(idx.getX(i + 1))], [pos.getX(idx.getX(i + 2)), pos.getY(idx.getX(i + 2))], 0]);
      g.dispose();
      while (tris.length) {
        const t = tris.pop(), a = t[0], b = t[1], c = t[2]; let li = 0, L = 0; const P = [a, b, c];
        for (let e = 0; e < 3; e++) { const d = Math.hypot(P[(e + 1) % 3][0] - P[e][0], P[(e + 1) % 3][1] - P[e][1]); if (d > L) { L = d; li = e; } }
        if (L > 5 && t[3] < 6) { const p0 = P[li], p1 = P[(li + 1) % 3], p2 = P[(li + 2) % 3], m = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2]; tris.push([p0, m, p2, t[3] + 1], [m, p1, p2, t[3] + 1]); continue; }
        const base = mb.p.length / 3; for (const q of P) mb.vert(q[0], H.heightAt(q[0], q[1]) + lift, q[1], 0, 1, 0, 0, 0, col); mb.i.push(base, base + 1, base + 2);
      }
    }
    /* zonas pintadas sin edificio + aceras de lotes zonificados */
    /* cada parcela guarda su trozo de overlay y solo lo rehace si cambió su zona, su estado, la red de calles o el relieve bajo ella */
    refrescarOverlay() {
      const H = this.mundo, ver = this.verParcelas ? 1 : 0, Z = [], L = [], A = [];
      this._ixP = null;
      /* firma de las calles junto al lote: al trazar una calle solo se rehacen los lotes que la tienen cerca */
      const cal = this.calles, firma = (o, P) => { if (o._fv === cal.version && o._fp === P) return o._ff; let f = 0; for (const q of P) { const c = cal.cercano(q[0], q[1], 32, (ch) => V3.TIPOS_VIA[ch.tipo].lotes); f = (f * 1.00013 + (c ? c.p.x * 3.1 + c.p.z * 7.7 + c.p.y * 13 + c.ch.hw * 101 + c.d : 0)) % 1e9; } o._fv = cal.version; o._fp = P; return (o._ff = f); };
      for (const p of this.manz.parcelas) {
        if (p.estado === 'fusion') continue; const vacio = p.estado === 'vacio';
        let k = ver * 128 + p.zona * 32 + p.dens * 8 + (vacio ? 4 : 0) + (p.sinAcceso ? 2 : 0) + (p.lote && p.lote.E ? p.lote.id * 1e6 + 0.5 : 0), h = H.heightAt(p.cx, p.cz); for (const q of p.poly) h = h * 1.0001 + H.heightAt(q[0], q[1]);
        const fi = firma(p, p.poly); let o = p._ov; if (!o || o.k !== k || o.h !== h || o.fi !== fi || o.poly !== p.poly) { const mb = new V3.MB(), lm = new V3.MB(), ac = new V3.MB(); this._overlayDe(p, mb, lm, ac); o = p._ov = { k, h, fi, poly: p.poly, z: mb.empty ? null : V3.compacto(mb), l: lm.empty ? null : V3.compacto(lm), a: ac.empty ? null : V3.compacto(ac) }; }
        if (o.z) Z.push(o.z); if (o.l) L.push(o.l); if (o.a) A.push(o.a);
      }
      for (const q of this.manz.obstaculos) { if (q.y0 == null) continue; const pq = q._pq || (q._pq = V3.obbCorners(q, 0)), k = firma(q, pq) + ':' + q.x + ':' + q.z + ':' + q.rot + ':' + this.manz.obstaculos.length; if (!q._fr || q._fr.k !== k) q._fr = { k, a: this._franjaServicio(q) }; if (q._fr.a) A.push(q._fr.a); }
      for (const [m, l] of [[this.zonaMesh, Z], [this.lineaMesh, L], [this.acerasMesh, A]]) { m.geometry.dispose(); m.geometry = V3.unir(l); m.visible = l.length > 0; }
    }
    _overlayDe(p, mb, lm, ac) {
      const colZ = { 1: V3.col('zonaR'), 2: V3.col('zonaC'), 3: V3.col('zonaI') }, acC = V3.col('acera'), curb = V3.col('bordillo');
      {
        if (p.zona && p.estado === 'vacio' && !p.sinAcceso) {
          const c = p.zona === 3 && p.dens === 1 ? V3.col('zonaAgr') : colZ[p.zona], sh = c.clone().multiplyScalar(0.55 + 0.22 * p.dens);
          this._drape(mb, p.poly, sh, 0.34);
        }
        if (this.verParcelas && p.estado === 'vacio') { /* referencia visual: cómo se reparte la manzana en parcelas; las que no pueden construirse salen en gris */
          const Q = p.poly, nq = Q.length, lc = p.sinAcceso ? new T.Color(0.5, 0.5, 0.52) : p.zona ? (p.zona === 3 && p.dens === 1 ? V3.col('zonaAgr') : colZ[p.zona]).clone().lerp(new T.Color(1, 1, 1), 0.55) : new T.Color(0.92, 0.95, 1);
          if (p.sinAcceso) this._drape(mb, Q, new T.Color(0.38, 0.38, 0.4), 0.32); else if (!p.zona) this._drape(mb, Q, new T.Color(0.55, 0.62, 0.72), 0.32);
          if (p.zona && !p.sinAcceso) lc.setRGB(0.3, 0.9, 0.5); /* contorno verde de los lotes zonificados */
          if (p.zona && !p.sinAcceso && p.front && p.front.length > 1) { /* círculos sobre el borde de la calle */
            const Yc = (x, z) => this.mundo.heightAt(x, z) + 0.45, ring = new T.Color(0.55, 0.95, 1);
            for (let i = 0; i + 1 < p.front.length; i++) { const a = p.front[i], b = p.front[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz), m = Math.max(1, Math.round(L / 7));
              for (let k = (i ? 1 : 0); k <= m; k++) { const cx = a[0] + dx * k / m, cz = a[1] + dz * k / m; for (let s = 0; s < 10; s++) { const t0 = s / 10 * 6.2832, t1 = (s + 1) / 10 * 6.2832, r0 = 0.55, r1 = 0.85, P = (r, t) => [cx + Math.cos(t) * r, Yc(cx + Math.cos(t) * r, cz + Math.sin(t) * r), cz + Math.sin(t) * r]; lm.quad(P(r0, t0), P(r0, t1), P(r1, t1), P(r1, t0), ring, 1, 1); } } }
          }
          { /* parqueo pintado antes del edificio: franja junto al frente con rayas de plazas */
            const prq = ((p.reg | 0) >> 2) & 3, usa = p.zona === 2 || p.zona === 3 || (p.zona === 1 && p.dens >= 2);
            if (p.zona && !p.sinAcceso && prq !== 1 && usa && p.front && p.front.length > 1) {
              const a = p.front[0], b = p.front[p.front.length - 1], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz);
              if (L > 8) { let nx = -dz / L, nz = dx / L; if ((p.cx - a[0]) * nx + (p.cz - a[1]) * nz < 0) { nx = -nx; nz = -nz; }
                const u0 = 2, u1 = Math.min(L - 2, u0 + 5 * Math.ceil((L - 4) / 5)), d0 = 1.6, d1 = d0 + 5.2, Pq = (u, d) => [a[0] + dx / L * u + nx * d, a[1] + dz / L * u + nz * d], R4 = [Pq(u0, d0), Pq(u1, d0), Pq(u1, d1), Pq(u0, d1)];
                if (R4.every((q) => V3.insidePoly(p.poly, q[0], q[1]))) { this._drape(mb, R4, new T.Color(0.3, 0.31, 0.34), 0.35); { const m = Pq((u0 + u1) / 2, d0 + 0.2); p._senda = { x: m[0], z: m[1], w: 4.6, auto: 1, c: V3.tint('asfalto', 0.1) }; } /* rampa de entrada: cruza la acera hasta la calzada */
                  const wl = new T.Color(0.92, 0.92, 0.9), Yw = (x, z) => this.mundo.heightAt(x, z) + 0.43;
                  for (let u = u0; u <= u1 + 0.01; u += 2.6) { const A2 = Pq(u - 0.07, d0 + 0.3), B2 = Pq(u + 0.07, d0 + 0.3), C2 = Pq(u + 0.07, d1 - 0.3), D2 = Pq(u - 0.07, d1 - 0.3); lm.quad([A2[0], Yw(A2[0], A2[1]), A2[1]], [B2[0], Yw(B2[0], B2[1]), B2[1]], [C2[0], Yw(C2[0], C2[1]), C2[1]], [D2[0], Yw(D2[0], D2[1]), D2[1]], wl, 1, 1); } }
              } } }
          for (let i = 0; i < nq; i++) {
            const a = Q[i], b = Q[(i + 1) % nq], dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz); if (L < 0.5) continue;
            const nx = -dz / L * 0.28, nz = dx / L * 0.28, Y = (x, z) => this.mundo.heightAt(x, z) + 0.42, m = Math.max(1, Math.ceil(L / 4));
            for (let k = 0; k < m; k++) { const t0 = k / m, t1 = (k + 1) / m, x0 = a[0] + dx * t0, z0 = a[1] + dz * t0, x1 = a[0] + dx * t1, z1 = a[1] + dz * t1;
              lm.quad([x0 - nx, Y(x0, z0), z0 - nz], [x1 - nx, Y(x1, z1), z1 - nz], [x1 + nx, Y(x1, z1), z1 + nz], [x0 + nx, Y(x0, z0), z0 + nz], lc, 1, 1); }
          }
        }
        if (p.zona) this._franjaDe(p, ac);
      }
    }
    /* suelo entre el lote y la calle. Sin edificio solo hay acera si la vía no trae la suya; con edificio el terreno queda unido a la vía por todos los lados que dan a ella */
    _franjaDe(p, ac) {
      const l = p.lote && p.lote.E ? p.lote : null, m = p.front[(p.front.length / 2) | 0];
      if (!l) { const c = this.calles.cercano(m[0], m[1], 40); if (!c || c.ch.tp.aceraPropia) return; }
      const casa = l && l.zona === 1 && l.dens === 1, campo = l && l.zona === 3 && l.dens === 1, sd = l && l.E.info.sendas, ps = p._senda; p._senda = null;
      let color = V3.col('acera');
      if (casa || campo) { const c = this.calles.cercano(m[0], m[1], 40); if (c && c.ch.tp.aceraPropia) color = casa ? V3.tint('pasto', 0.02) : null; } /* la casa llega a la acera con su césped y su camino; la granja, solo con el camino */
      V3.Suelos.franja(ac, this.calles, this.mundo, { poly: p.poly, front: p.front, y: l ? l.y0 + 0.02 : null, c: color, cesped: casa, pasillo: !!l && !casa && !campo, sendas: ps ? [ps] : sd && this._sendasDe(p, sd), nM: p.nM, ocupado: (x, z) => this._ocupado(x, z, p, l) });
      if (l && l.parcelas[0] === p) V3.Traseras.dibujar(ac, this.calles, this.mundo, l);
    }
    /* en un lote de varias parcelas, cada una dibuja los caminos que salen por su propio frente */
    _sendasDe(p, sd) { if (!sd || !sd.length) return null; const f = p.front; return sd.filter((s) => { for (let i = 0; i + 1 < f.length; i++) { const a = f[i], b = f[i + 1], dx = b[0] - a[0], dz = b[1] - a[1], q = dx * dx + dz * dz || 1, k = ((s.x - a[0]) * dx + (s.z - a[1]) * dz) / q; if (k >= -0.05 && k < 1.05 && Math.hypot(s.x - a[0] - dx * k, s.z - a[1] - dz * k) < 6) return true; } return false; }); }
    /* ¿hay otra parcela con zona o un servicio en ese punto? (índice por casillas de 32 m, se rehace en cada refresco de la capa) */
    _ocupado(x, z, p, l) {
      const I = this._ixP || (this._ixP = this._indiceP()), b = I.get(Math.floor(x / 32) * 8192 + Math.floor(z / 32)); if (!b) return false;
      for (const q of b) if (q !== p && (!l || q.lote !== l) && V3.insidePoly(q.poly, x, z)) return true; return false;
    }
    _indiceP() {
      const I = new Map(), pon = (q, poly) => { let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (const r of poly) { x0 = Math.min(x0, r[0]); x1 = Math.max(x1, r[0]); z0 = Math.min(z0, r[1]); z1 = Math.max(z1, r[1]); } for (let a = Math.floor(x0 / 32); a <= Math.floor(x1 / 32); a++) for (let b = Math.floor(z0 / 32); b <= Math.floor(z1 / 32); b++) { const k = a * 8192 + b; (I.get(k) || I.set(k, []).get(k)).push(q); } };
      for (const q of this.manz.parcelas) if (q.zona) pon(q, q.poly); for (const o of this.manz.obstaculos) { const poly = V3.obbCorners(o, 0); pon({ poly, o }, poly); } return I;
    }
    /* servicios, negocios y módulos: mismo suelo hasta la calle */
    _franjaServicio(o) {
      const ac = new V3.MB(), poly = o.pw || V3.obbCorners(o, 0), c = o.def && o.def.neg ? 0.26 : 0.04, cs = Math.cos(o.rot), sn = Math.sin(o.rot), def = o.def || {}, sd = [];
      /* entradas de autos: dos si el frente es ancho, y cruzan la acera hasta la calzada */
      if (def.neg ? (o.plazas && o.plazas.length) || def.neg === 'gasolinera' : def.m && !['parque', 'plaza', 'eolica', 'cementerio', 'crematorio'].includes(def.m)) for (const u of o.w > 30 ? [-0.36, 0.36] : [0.3]) { const a = u * o.w, v = -o.d / 2 + 0.95; sd.push({ x: o.x + cs * a - sn * v, z: o.z + sn * a + cs * v, w: 4.6, auto: 1, c: V3.tint('asfalto', 0.1) }); }
      V3.Suelos.franja(ac, this.calles, this.mundo, { poly, front: null, y: o.y0 + c, c: V3.col('acera'), pasillo: true, sendas: sd, nM: [-sn, cs], ocupado: (x, z) => { const I = this._ixP || (this._ixP = this._indiceP()), b = I.get(Math.floor(x / 32) * 8192 + Math.floor(z / 32)); return !!b && b.some((q) => !(q.o === o) && V3.insidePoly(q.poly, x, z)); } });
      return ac.empty ? null : V3.compacto(ac);
    }
    limpiar() { for (const l of [...this.lotes.values()]) this.demoler(l); this.lotes.clear(); }
  }
  V3.Edificios = Edificios;
})();
