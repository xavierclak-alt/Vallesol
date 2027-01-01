/* Vallesol v3 — correo e internet. Las cartas y paquetes se juntan en cada edificio (l.ca) hasta que pasa un cartero de la oficina que lo cubre;
   el internet llega por antenas (poco alcance) o por una central de fibra (barrios enteros), sube las ventas de tiendas y oficinas y cobra una cuota.
   En pueblos pequeños y mapas de la región los dos llegan de fuera, sin castigo y sin ingresos. */
(function () {
  'use strict';
  const V3 = window.V3, T = THREE, S = V3.Servicios, C = (h) => new T.Color(h), F = (n) => V3.fmtNum(Math.round(n));
  const DESDE_C = 1000, DESDE_N = 1500, FUERA = 0.1, SELLO = 0.1, CUOTA = 0.03, VENTAS = 0.07; /* habitantes desde los que hace falta · parte del correo que trae cada día el municipio vecino · Ⓥ por carta · Ⓥ por usuario · Ⓥ por empleado de tienda u oficina conectado */
  S.COB.cor = 'Correo'; S.COB.net = 'Internet';
  Object.assign(S.CAP, { c_correo: 9000, c_centro: 45000, c_antena: 9000, c_fibra: 55000 });
  S.registrar({ id: 'c_correo', cat: 'cm', n: 'Oficina de correos', ic: '📮', w: 28, d: 24, costo: 8000, mant: 80, cob: 'cor', r: 320, m: 'correo' });
  S.registrar({ id: 'c_centro', cat: 'cm', n: 'Centro de clasificación', ic: '📦', w: 56, d: 42, costo: 36000, mant: 300, cob: 'cor', r: 700, m: 'clasifica' });
  S.registrar({ id: 'c_antena', cat: 'cm', n: 'Antena de internet', ic: '📡', w: 14, d: 14, costo: 7000, mant: 70, cob: 'net', r: 300, m: 'antena' });
  S.registrar({ id: 'c_fibra', cat: 'cm', n: 'Central de fibra', ic: '🌐', w: 40, d: 30, costo: 38000, mant: 320, cob: 'net', r: 800, m: 'fibra' });
  const Com = {
    res: null, DESDE_C, DESDE_N,
    reset() { this.res = null; this._f = null; this._ini = 0; this._av = {}; this._centro = false; },
    toSave() { return this.res && this.res.espera >= 1 ? Math.round(this.res.espera) : undefined; },
    fromSave(v) { this.reset(); this._ini = Number.isFinite(v) && v > 0 ? v : 0; },
    /* con un centro de clasificación cada oficina atiende a la mitad más de gente */
    cap(it) { return S.CAP[it.id] * (it.id === 'c_correo' && this._centro ? 1.5 : 1); },
    antes(items) { this._centro = items.some((i) => i.id === 'c_centro'); },
    calcular(j, L, r, pop) {
      const sv = j.servicios, f = j.sim.fecha, dd = this._f == null ? 0 : V3.clamp((f - this._f) / 200, 0, 1); this._f = f;
      const hay = (k) => sv.items.some((i) => i.def.cob === k), propio = hay('cor'), red = hay('net'), fuera = !propio && (!!j.red || pop < DESDE_C), netF = !red && (!!j.red || pop < DESDE_N);
      let dia = 0, espera = 0, hecho = 0, peor = null, usu = 0, gente = 0, ventas = 0; const ini = this._ini && pop > 0 ? this._ini / pop : 0; if (pop > 0) this._ini = 0;
      for (const l of L) {
        const p = l.info.pop || 0, e = l.info.emp || 0, d = p * 0.12 + e * 0.35; dia += d;
        if (fuera) l.ca = null; else if (d) { const v = (l.srv && l.srv.cor) || 0; if (l.ca == null) l.ca = ini ? p * ini : d * (propio ? 0.5 : 6); /* la primera vez, lo que ya habría acumulado */ l.ca = Math.min(d * 12, l.ca + d * dd); l.ca *= Math.exp(-(3 * v + FUERA) * dd); hecho += l.ca * 3 * v; espera += l.ca; if (!peor || l.ca > peor.ca) peor = l; }
        const g = p + e; gente += g; if (red && l.srv) { const v = l.srv.net || 0; usu += g * v; if (l.info.zona === 2) ventas += e * v * (l.info.dens === 3 ? 1.5 : 1); }
      }
      hecho = Math.min(hecho, dia * 1.3); const dias = fuera ? 3 : dia > 0 ? espera / dia : 0, sellos = hecho * SELLO, cuotas = usu * CUOTA, vt = ventas * VENTAS, ing = sellos + cuotas + vt; r.ingreso += ing;
      this.res = r.com = { dia, espera, hecho, dias, fuera, propio, red, netF, usu, gente, net: gente ? usu / gente : 0, ing, sellos, cuotas, ventas: vt, peor: !fuera && espera >= 1 ? peor : null, pop };
      const av = this._av; if (dd > 0 && j.aviso) { if (!fuera && !propio && !av.c) { av.c = 1; j.aviso('📮 La ciudad ya necesita una oficina de correos (Servicios a la ciudad → Correo e internet)'); } else if (!netF && !red && !av.n) { av.n = 1; j.aviso('📡 Los vecinos piden internet (Servicios a la ciudad → Correo e internet)'); } }
      return this.res;
    },
    felicidad(add) { const r = this.res; if (!r) return; if (!r.fuera) add('Correo', r.propio ? V3.clamp(1.5 - (r.dias - 0.6) * 0.9, -3, 1.5) : -1.5); if (!r.netF) add('Internet', r.red ? V3.clamp((r.net - 0.4) * 6, -2.4, 3.6) : -2.5); },
    /* las oficinas de alta densidad buscan ciudades conectadas */
    dem(z, i) { const r = this.res; return r && r.red && z === 2 ? r.net * (i === 2 ? 0.08 : 0.03) : 0; },
    problemas(j) {
      const r = this.res, P = []; if (!r) return P;
      if (!r.fuera && r.dias > 4 && r.peor) P.push({ ic: '📮', t: r.propio ? 'El correo tarda ' + Math.round(r.dias) + ' días: faltan carteros en algún barrio' : 'La ciudad no tiene oficina de correos', x: r.peor.cx, z: r.peor.cz, g: 1 });
      if (!r.netF && r.net < 0.3 && (V3.Desbloqueo.ok(j, 'c_antena') || V3.Desbloqueo.ok(j, 'c_fibra'))) P.push({ ic: '📡', t: r.red ? 'Media ciudad está sin internet' : 'La ciudad no tiene internet', g: 1 }); return P;
    },
    filas(it, fila) { const r = this.res; if (!r) return ''; return it.def.cob === 'cor' ? fila('Correo de la ciudad', F(r.dia) + ' cartas y paquetes al día') + fila('Tarda en llegar', r.dias < 0.95 ? 'menos de un día' : (Math.round(r.dias * 10) / 10).toLocaleString('es') + ' días') + (it.id === 'c_correo' && this._centro ? fila('Centro de clasificación', '+50 % de capacidad') : '') : fila('Usuarios', F(r.usu) + ' de ' + F(r.gente)); },
    /* barrios con peor servicio de una clase: 'cor' o 'net' */
    barrios(j, k) {
      const M = new Map(), N = j.nombres; for (const l of j.edificios.lotes.values()) { if (!l.info || !l.srv) continue; const g = (l.info.pop || 0) + (l.info.emp || 0); if (!g) continue; const b = N && N.barrios.length ? N.barrioEn(l.cx, l.cz) : null, i = b ? b.id : 0, o = M.get(i) || { nom: b ? b.nom : 'La ciudad', g: 0, v: 0, l: null, m: 0 }, s = g * (1 - (l.srv[k] || 0)); o.g += g; o.v += g * (l.srv[k] || 0); if (s > o.m) { o.m = s; o.l = l; } M.set(i, o); }
      return [...M.values()].filter((o) => o.l && o.g > 20).map((o) => ({ nom: o.nom, v: o.v / o.g, g: o.g, x: o.l.cx, z: o.l.cz })).filter((o) => o.v < 0.7).sort((a, b) => b.g * (1 - b.v) - a.g * (1 - a.v)).slice(0, 4);
    },
  };
  Com.reset(); V3.Guardado.registrar('co', V3.Com = Com);
  { const m = S.MODULOS, P = S.PLAN_MOD, V = S.VEHICULOS; P.c_correo = [m.cochera]; P.c_centro = [{ ...m.linea, n: 'Más clasificadoras', ic: '📦', prod: 0, cap: 15000, costo: 9000, mant: 70 }, m.cochera]; P.c_fibra = [{ ...m.racks, n: 'Más servidores', ic: '🖥️', prod: 0, cap: 20000, costo: 12000, mant: 90 }];
    V.c_correo = { n: 'Furgonetas', uno: 'furgoneta de correos', ic: '🚐', base: 2, costo: 1400, mant: 10, r: 15, col: V3.PAL.c_f0bd1e, t: 'cor' }; V.c_centro = { ...V.c_correo, base: 3, r: 20 }; }

  /* ---------- modelos ---------- */
  const M = (V3.ModelosServ = V3.ModelosServ || {}), AM = C(V3.PAL.c_f0bd1e), AZ = C(V3.PAL.c_1f4f8f), pt = (H, u, v, y) => { const p = H.P(u, v); return [p[0], H.y0 + y, p[1]]; };
  /* barra de sección cuadrada (medio ancho g) entre dos puntos del mundo */
  const barra = (mb, a, b, g, k) => {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]) || 1, n = Math.abs(d[1]) / l > 0.95 ? [1, 0, 0] : [0, 1, 0], c = (p, q) => [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]], N = (p) => { const m = Math.hypot(p[0], p[1], p[2]) || 1; return [p[0] / m * g, p[1] / m * g, p[2] / m * g]; };
    const s = N(c(d, n)), t = N(c(s, d)), q = (p, e) => [p[0] + s[0] * e[0] + t[0] * e[1], p[1] + s[1] * e[0] + t[1] * e[1], p[2] + s[2] * e[0] + t[2] * e[1]], E4 = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; for (let i = 0; i < 4; i++) { const e = E4[i], f = E4[(i + 1) % 4]; mb.quad(q(a, f), q(a, e), q(b, e), q(b, f), k, 1, 1); }
  };
  /* piezas sueltas en coordenadas del edificio (u a lo largo de la calle, v hacia adentro) */
  const U = (V3.PiezasServ = (E, H) => ({
    caja: (a, b, c, d, y, h, k) => E.box(H.R(a, b, c, d), H.y0 + y, H.y0 + h, k), cil: (u, v, r, y, h, k, rt) => { const p = H.P(u, v); E.cyl(p[0], H.y0 + y, p[1], r, h, k, rt); }, plano: (a, b, c, d, y, k) => E.flat(H.R(a, b, c, d), H.y0 + y, k),
    arbol: (u, v, s) => { const p = H.P(u, v); E.tree(p[0], p[1], s || 0.8); }, puerta: (r, t, o) => { try { E.door(r, 0, t, o); } catch (e) { /* sin puerta */ } }, tubo: (a, b, g, k) => barra(E.mb('plain'), pt(H, a[0], a[1], a[2]), pt(H, b[0], b[1], b[2]), g, k),
  }));
  const buzon = (u, v, W) => { W.caja(u - 0.32, u + 0.32, v - 0.28, v + 0.28, 0.25, 1.35, AM); W.caja(u - 0.36, u + 0.36, v - 0.32, v + 0.32, 1.35, 1.5, AZ); W.caja(u - 0.2, u + 0.2, v - 0.31, v - 0.27, 1.02, 1.12, C(V3.PAL.c_22262a)); W.caja(u - 0.1, u + 0.1, v - 0.1, v + 0.1, 0, 0.25, AZ); };
  M.correo = (E, def, SV, H) => {
    const hw = SV.w / 2, hd = SV.d / 2, W = U(E, H); W.plano(-hw + 0.3, hw - 0.3, -hd + 0.3, hd - 0.3, 0.07, V3.tint('concreto', 0.2)); W.plano(hw - 9, hw - 0.6, -hd, hd - 1, 0.1, V3.col('asfalto'));
    const a = H.R(-hw + 2, hw - 10, -hd + 7, hd - 2); E.block(a, H.y0, H.y0 + 8, { fac: 'ladrillo', tint: C(V3.PAL.c_f1dcc4), floorH: 4, roof: C(V3.PAL.c_8a8478) }); E.base(a, H.y0); W.puerta(a, 0.5, { w: 3, h: 3, vidrio: true, marquesina: true, techo: AZ });
    W.caja(-hw + 1.8, hw - 9.8, -hd + 6.7, -hd + 7, 3.8, 5, AM); W.caja(-hw + 1.8, hw - 9.8, -hd + 6.6, -hd + 6.95, 4.9, 5.2, AZ);
    const cu = (hw - 10 - hw + 2) / 2; W.caja(cu - 1.7, cu + 1.7, -hd + 6.4, -hd + 6.72, 5.5, 7.6, C(V3.PAL.c_f6f4ec)); for (const s of [-1.6, 1.6]) W.tubo([cu + s, -hd + 6.36, 7.5], [cu, -hd + 6.36, 6.4], 0.09, AZ); /* el sobre de la fachada */
    W.caja(hw - 9.9, hw - 1.4, 3.4, hd - 1.6, 3.4, 3.7, AZ); for (const u of [hw - 1.8, hw - 9.5]) for (const v of [3.8, hd - 2]) W.caja(u - 0.12, u + 0.12, v - 0.12, v + 0.12, 0, 3.4, C(V3.PAL.metal)); for (let i = 0; i < 3; i++) buzon(-hw + 3.4 + i * 1.3, -hd + 4.4, W);
    W.cil(cu + 5.4, -hd + 3, 0.09, 0, 9, C(V3.PAL.c_b8bec4)); W.caja(cu + 5.5, cu + 7.6, -hd + 2.97, -hd + 3.03, 7.5, 8.8, AM); W.arbol(-hw + 2, -hd + 3.4, 0.7); W.arbol(cu + 2.6, -hd + 3.2, 0.65);
  };
  M.clasifica = (E, def, SV, H) => {
    const hw = SV.w / 2, hd = SV.d / 2, W = U(E, H); W.plano(-hw + 0.3, hw - 0.3, -hd + 0.3, hd - 0.3, 0.07, V3.tint('asfalto', 0.06)); const a = H.R(-hw + 3, hw - 14, -hd + 15, hd - 2); E.block(a, H.y0, H.y0 + 10, { fac: 'metal', tint: C(V3.PAL.c_e9ecee), floorH: 10, roof: C(V3.PAL.c_c9ced2) }); E.base(a, H.y0);
    W.caja(-hw + 2.9, hw - 13.9, -hd + 14.8, -hd + 15.05, 6.4, 8.6, AM); W.caja(-hw + 2.9, hw - 13.9, -hd + 14.75, -hd + 15.05, 8.4, 8.8, AZ);
    for (let i = 0; i < 6; i++) { /* muelles con camiones */
      const u = -hw + 7 + i * 5.9; W.caja(u - 1.7, u + 1.7, -hd + 14.7, -hd + 15, 1.1, 5, C(V3.PAL.c_4a545c)); for (let y = 1.6; y < 5; y += 0.7) W.caja(u - 1.7, u + 1.7, -hd + 14.62, -hd + 14.72, y, y + 0.08, C(V3.PAL.c_6a747c)); W.caja(u - 2.1, u + 2.1, -hd + 13.6, -hd + 14.8, 0, 1.1, V3.col('concreto')); for (const s of [-1.9, 1.9]) W.caja(u + s - 0.1, u + s + 0.1, -hd + 13.5, -hd + 14.9, 1.1, 2, AM); if (i % 2) continue;
      { const a = H.P(u, -hd + 11.4), b = H.P(u, -hd + 10.4), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; (E.info.plazas = E.info.plazas || []).push({ x: a[0], z: a[1], tx: (b[1] - a[1]) / l, tz: -(b[0] - a[0]) / l, nx: (b[0] - a[0]) / l, nz: (b[1] - a[1]) / l, veh: 'camion', fijo: 1, col: [V3.PAL.c_f4f2ea, V3.PAL.rojo, V3.PAL.c_2f5f8a][i % 3] }); } /* camión del juego (V3.Veh) en el muelle */
    }
    const o = H.R(hw - 13, hw - 2.5, -hd + 12, 2); E.block(o, H.y0, H.y0 + 7, { fac: 'vidrio', tint: C(V3.PAL.c_bfd8e8), floorH: 3.5, roof: C(V3.PAL.c_c9ced2) }); E.base(o, H.y0); W.puerta(o, 0.5, { w: 2.4, h: 2.8, vidrio: true, marquesina: true, techo: AZ });
    for (let i = 0; i < 4; i++) W.caja(-hw + 8 + i * 8, -hw + 11 + i * 8, 2, 5, 10, 11.4, V3.tint('metal', 0.1)); for (let i = 0; i < 5; i++) W.caja(hw - 12 + i * 2, hw - 10.6 + i * 2, hd - 6, hd - 4.4, 0, 1.2 + (i % 3) * 0.5, C(V3.PAL.c_b88a54)); for (let i = 0; i < 3; i++) buzon(hw - 11 + i * 1.3, -hd + 9, W); W.arbol(hw - 3, -hd + 4, 0.8); W.arbol(hw - 8, -hd + 4, 0.8);
  };
  M.antena = (E, def, SV, H) => {
    const hw = SV.w / 2, hd = SV.d / 2, W = U(E, H), AL = 44, n = 9; W.plano(-hw + 0.3, hw - 0.3, -hd + 0.3, hd - 0.3, 0.07, V3.tint('grava', 0)); W.caja(-2.9, 2.9, -1.4, 4.4, 0, 0.4, V3.col('concreto'));
    const esq = (i, y) => { const g = 2.5 * (1 - y / AL * 0.78), s = [[-1, -1], [1, -1], [1, 1], [-1, 1]][i % 4]; return [s[0] * g, 1.5 + s[1] * g, y + 0.4]; };
    for (let k = 0; k < n; k++) { const y = k / n * AL, y2 = (k + 1) / n * AL, col = C(k % 2 ? V3.PAL.blanco : V3.PAL.c_d23a2c); for (let i = 0; i < 4; i++) { W.tubo(esq(i, y), esq(i, y2), 0.13, col); W.tubo(esq(i, y2), esq(i + 1, y2), 0.07, col); W.tubo(esq(i, y), esq(i + 1, y2), 0.06, col); W.tubo(esq(i + 1, y), esq(i, y2), 0.06, col); } }
    for (const y of [36, 41]) for (let i = 0; i < 3; i++) { const a = i * 2.094 + 0.4, u = Math.cos(a) * 1.7, v = 1.5 + Math.sin(a) * 1.7; W.tubo([u, v, y - 1.2], [u, v, y + 1.4], 0.24, C(V3.PAL.blanco)); W.tubo([0, 1.5, y], [u, v, y], 0.06, C(V3.PAL.metal)); } W.tubo([0, 1.5, AL], [0, 1.5, AL + 5], 0.06, C(V3.PAL.c_d23a2c));
    for (const [u, y] of [[1.7, 27], [-1.6, 31]]) W.tubo([u, 0.1, y], [u, -0.5, y], 0.85, C(V3.PAL.c_e8ecee));
    W.caja(-hw + 1, -hw + 4.4, -hd + 1.6, -hd + 4.2, 0.1, 2.7, C(V3.PAL.c_dfe3e2)); W.caja(-hw + 0.9, -hw + 4.5, -hd + 1.5, -hd + 4.3, 2.7, 2.9, AZ); W.caja(hw - 3.4, hw - 1.4, -hd + 1.6, -hd + 3, 0.1, 1.9, C(V3.PAL.c_6a8a78));
    for (const [a, b, c, d] of [[-hw + 0.4, hw - 0.4, hd - 0.5, hd - 0.4], [-hw + 0.4, -hw + 0.5, -hd + 0.4, hd - 0.4], [hw - 0.5, hw - 0.4, -hd + 0.4, hd - 0.4], [-hw + 0.4, -1.6, -hd + 0.4, -hd + 0.5], [1.6, hw - 0.4, -hd + 0.4, -hd + 0.5]]) for (const y of [0.2, 1, 1.9]) W.caja(a, b, c, d, y, y + 0.08, C(V3.PAL.c_9aa2a8));
  };
  M.fibra = (E, def, SV, H) => {
    const hw = SV.w / 2, hd = SV.d / 2, W = U(E, H), gr = V3.tint('metal', 0.1), ne = C(V3.PAL.c_2fb8e0), osc = C(V3.PAL.c_2a3038); W.plano(-hw + 0.3, hw - 0.3, -hd + 0.3, hd - 0.3, 0.07, V3.tint('hojaClara', -0.1)); W.plano(-3, 3, -hd, -hd + 8, 0.1, V3.tint('concreto', 0.2)); W.plano(hw - 10, hw - 1, -hd, hd - 1, 0.1, V3.col('asfalto'));
    const a = H.R(-hw + 2, hw - 11, -hd + 9, hd - 2), b = H.R(-6, 6, -hd + 6, -hd + 13); E.block(a, H.y0, H.y0 + 9, { fac: 'metal', tint: C(V3.PAL.c_5a6672), floorH: 9, roof: C(V3.PAL.c_6a747c) }); E.base(a, H.y0); E.block(b, H.y0, H.y0 + 11, { fac: 'vidrio', tint: C(V3.PAL.c_9fd4ea), floorH: 3.6, roof: C(V3.PAL.c_6a747c) }); E.base(b, H.y0); W.puerta(b, 0.5, { w: 3, h: 3, vidrio: true, marquesina: true, techo: osc });
    for (const y of [3, 6]) { W.caja(-hw + 1.9, -6.2, -hd + 8.8, -hd + 9.02, y, y + 0.35, ne); W.caja(6.2, hw - 10.9, -hd + 8.8, -hd + 9.02, y, y + 0.35, ne); W.caja(-hw + 1.8, -hw + 2.02, -hd + 9, hd - 2, y, y + 0.35, ne); }
    for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) { const u = -hw + 5 + i * 5, v = 1.5 + k * 6; W.caja(u - 1.8, u + 1.8, v - 2.2, v + 2.2, 9, 10.8, gr); W.cil(u, v - 1, 0.8, 10.8, 0.15, osc); W.cil(u, v + 1, 0.8, 10.8, 0.15, osc); }
    for (let i = 0; i < 3; i++) W.caja(hw - 9, hw - 3, hd - 5 - i * 4.4, hd - 2 - i * 4.4, 0.2, 2.8, C(V3.PAL.c_5a7a68)); W.tubo([3.4, -hd + 9, 11], [3.4, -hd + 9, 13], 0.15, gr); W.tubo([3.4, -hd + 9.6, 13.3], [3.4, -hd + 9, 13.8], 1.5, C(V3.PAL.c_f0f2f2)); for (const [u, v] of [[-hw + 3, -hd + 4], [-hw + 8, -hd + 3.5], [-6.5, -hd + 3.4], [6, -hd + 3.4]]) W.arbol(u, v, 0.75);
  };
})();
