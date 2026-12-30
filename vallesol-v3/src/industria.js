/* Vallesol v3 — industria especializada: el terreno tiene tierra fértil, bosque, mineral y petróleo (por semilla). Los extractores sacan materia prima,
   las fábricas la convierten en productos y estos se venden primero en la ciudad y el resto a otras ciudades. Lo que falta se importa.
   El mineral y el petróleo se agotan: sim guarda cuánto se sacó de cada casilla. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, S = V3.Servicios, C = (h) => new T.Color(h), CEL = 32, F = (n) => V3.fmtNum(Math.round(n));
  /* p = Ⓥ por unidad · cas = unidades que guarda una casilla (solo lo que se agota) */
  const RECURSO = {
    fert: { n: 'Tierra fértil', ic: '🌾', col: [0.95, 0.78, 0.2], sem: 101, esc: 420, a: 0.46, b: 0.68 }, bosq: { n: 'Bosque', ic: '🌲', col: [0.16, 0.62, 0.3], sem: 211, esc: 380, a: 0.47, b: 0.69 },
    mine: { n: 'Mineral', ic: '⛰️', col: [0.85, 0.2, 0.08], sem: 307, esc: 300, a: 0.52, b: 0.7, cas: 700 }, petr: { n: 'Petróleo', ic: '🛢️', col: [0.4, 0.12, 0.75], sem: 401, esc: 340, a: 0.54, b: 0.72, cas: 700 },
  };
  /* cadenas: materia prima -> producto; local = unidades que compra la ciudad por habitante y día */
  const CADENA = [
    { rec: 'fert', mat: 'Cosecha', pm: 4, pro: 'Alimentos', ip: '🥫', pp: 9, local: 0.012, ex: 'i_granja', fa: 'i_alimentos' }, { rec: 'bosq', mat: 'Madera', pm: 5, pro: 'Muebles', ip: '🪑', pp: 11, local: 0.004, ex: 'i_madera', fa: 'i_muebles' },
    { rec: 'mine', mat: 'Mineral', pm: 7, pro: 'Maquinaria', ip: '⚙️', pp: 16, local: 0.003, ex: 'i_mina', fa: 'i_fundicion' }, { rec: 'petr', mat: 'Crudo', pm: 9, pro: 'Combustible', ip: '⛽', pp: 19, local: 0.007, ex: 'i_pozo', fa: 'i_refineria' },
  ];
  const LISTA = [
    { id: 'i_granja', g: 'ex', c: 0, n: 'Granja', ic: '🌾', w: 64, d: 60, costo: 6000, mant: 50, da: 40, emp: 12, hum: 0, pieza: 'granja', q: 'Cosecha en tierra fértil.' },
    { id: 'i_madera', g: 'ex', c: 1, n: 'Aserradero', ic: '🪵', w: 38, d: 36, costo: 7500, mant: 60, da: 40, emp: 16, hum: 0.6, pieza: 'aserradero', q: 'Corta madera donde hay bosque.' },
    { id: 'i_mina', g: 'ex', c: 2, n: 'Mina', ic: '⛏️', w: 60, d: 56, costo: 16000, mant: 110, da: 40, emp: 35, hum: 1.8, m: 'mina', q: 'Saca mineral. El yacimiento se agota.' },
    { id: 'i_pozo', g: 'ex', c: 3, n: 'Pozos petroleros', ic: '🛢️', w: 54, d: 46, costo: 20000, mant: 130, da: 40, emp: 18, hum: 1.8, m: 'pozos', q: 'Bombea crudo. El yacimiento se agota.' },
    { id: 'i_alimentos', g: 'fa', c: 0, n: 'Fábrica de alimentos', ic: '🥫', w: 40, d: 30, costo: 18000, mant: 120, usa: 80, emp: 45, hum: 0.5, pieza: 'silos', q: 'Convierte la cosecha en alimentos.' },
    { id: 'i_muebles', g: 'fa', c: 1, n: 'Fábrica de muebles', ic: '🪑', w: 52, d: 44, costo: 20000, mant: 130, usa: 80, emp: 50, hum: 0.6, pieza: 'dientes', q: 'Convierte la madera en muebles.' },
    { id: 'i_fundicion', g: 'fa', c: 2, n: 'Fundición', ic: '⚙️', w: 56, d: 46, costo: 32000, mant: 220, usa: 80, emp: 70, hum: 3, m: 'fundicion', q: 'Convierte el mineral en maquinaria. Mucho humo.' },
    { id: 'i_refineria', g: 'fa', c: 3, n: 'Refinería', ic: '⛽', w: 60, d: 50, costo: 42000, mant: 280, usa: 80, emp: 55, hum: 3.5, pieza: 'quimica', q: 'Convierte el crudo en combustible. Mucho humo.' },
  ];
  for (const e of LISTA) S.registrar({ id: e.id, cat: 'in', n: e.n, ic: e.ic, w: e.w, d: e.d, costo: e.costo, mant: e.mant, m: e.m || 'pieza', pieza: e.pieza, ind: e, hum: e.hum, desc: e.q });

  const Ind = {
    RECURSO, CADENA, LISTA, gast: {}, res: null, ver: null, CEL,
    reset() { this.gast = {}; this.res = null; this._f = null; this._g = null; this.ver = null; },
    toSave() { const o = {}; let n = 0; for (const k in this.gast) { const v = Math.round(this.gast[k]); if (v > 0) { o[k] = v; n++; } } return n ? o : undefined; },
    fromSave(d) { this.reset(); if (d && typeof d === 'object') for (const k in d) if (/^(mine|petr):\d+:\d+$/.test(k) && Number.isFinite(d[k]) && d[k] > 0) this.gast[k] = d[k]; },
    /* riqueza natural 0-1 de cada casilla: solo depende de la semilla y del sitio en la región */
    _malla(j) {
      const N = Math.ceil(V3.CFG.SZ / CEL), k = [j.reg.seed, j.sx, j.sy, N].join(); if (this._g && this._g.k === k) return this._g; const g = { k, N }, ox = j.sx * V3.CFG.PSZ, oz = j.sy * V3.CFG.PSZ;
      for (const r in RECURSO) { const q = RECURSO[r], A = (g[r] = new Float32Array(N * N)); for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const x = (a + 0.5) * CEL, z = (b + 0.5) * CEL; let v = V3.fbm((ox + x) / q.esc, (oz + z) / q.esc, (j.reg.seed | 0) + q.sem, 3); if (r === 'mine') v += V3.clamp((j.mundo.heightAt(x, z) - V3.CFG.WL - 12) / 200, 0, 0.12); A[b * N + a] = j.mundo.heightAt(x, z) < V3.CFG.WL + 0.3 && r !== 'petr' ? 0 : V3.smoothstep(q.a, q.b, v); } }
      return (this._g = g);
    },
    /* casillas al alcance de un extractor (80 m alrededor) */
    _casillas(j, x, z) { const N = this._malla(j).N, L = [], a0 = Math.floor(x / CEL), b0 = Math.floor(z / CEL); for (let b = b0 - 2; b <= b0 + 2; b++) for (let a = a0 - 2; a <= a0 + 2; a++) if (a >= 0 && b >= 0 && a < N && b < N && Math.hypot((a + 0.5) * CEL - x, (b + 0.5) * CEL - z) < 80) L.push([a, b]); return L; },
    valor(j, r, a, b) { const g = this._malla(j), v = g[r][b * g.N + a], c = RECURSO[r].cas; return c && v > 0 ? Math.max(0, v - (this.gast[r + ':' + a + ':' + b] || 0) / c) : v; },
    /* { k: rendimiento 0-1, queda: unidades } de un recurso alrededor de un punto */
    rinde(j, r, x, z) { const L = this._casillas(j, x, z), c = RECURSO[r].cas; let s = 0; for (const q of L) s += this.valor(j, r, q[0], q[1]); return { k: L.length ? Math.min(1, s / L.length / 0.6) : 0, queda: c ? s * c : null }; },
    _sacar(j, r, x, z, n) { const c = RECURSO[r].cas; if (!c || n <= 0) return; const L = this._casillas(j, x, z).map((q) => [q, this.valor(j, r, q[0], q[1])]).filter((q) => q[1] > 0), t = L.reduce((a, q) => a + q[1], 0); if (!t) return; for (const [q, v] of L) { const k = r + ':' + q[0] + ':' + q[1]; this.gast[k] = (this.gast[k] || 0) + Math.min(v * c, n * v / t); } },
    calcular(j, r, pop) {
      const sv = j.servicios, f = j.sim.fecha, dd = this._f == null ? 0 : V3.clamp((f - this._f) / 200, 0, 1); this._f = f; const its = sv.items.filter((i) => i.def.ind); if (!its.length) { sv.indEmp = 0; this.res = null; return null; }
      /* salida al exterior: carreteras y trenes a los vecinos, puerto, aeropuerto y estación de carga */
      const tiene = (id) => sv.items.some((i) => i.id === id), carga = !!(j.transporte && j.transporte.lineas && j.transporte.lineas.some((l) => l.tipo === 'carga')), exp = Math.min(1, 0.45 + 0.3 * ((j.vecinos && j.vecinos.factor) || 0) + (tiene('puerto') ? 0.15 : tiene('embarcadero') ? 0.05 : 0) + (carga ? 0.1 : 0) + (tiene('aeropuerto') ? 0.05 : tiene('aerodromo') ? 0.02 : 0));
      const cad = CADENA.map((c) => ({ c, mat: 0, usa: 0, prop: 0, imp: 0, pro: 0, loc: 0, ex: 0, sobra: 0, ing: 0, ga: 0, nE: 0, nF: 0 })); let emp = 0;
      for (const it of its) {
        const e = it.def.ind, q = cad[e.c], ef = sv._eficiencia(it), a = Math.min(ef.luz, 1) * (j.sim.nivelRojo === 2 ? 0.6 : 1); it.ef = ef;
        if (e.g === 'ex') { const y = this.rinde(j, CADENA[e.c].rec, it.x, it.z); it.rin = y.k; it.queda = y.queda; it.hace = e.da * a * y.k; q.mat += it.hace; q.nE++; it.empI = Math.round(e.emp * (0.2 + 0.8 * y.k)); this._sacar(j, CADENA[e.c].rec, it.x, it.z, it.hace * dd); }
        else { it.hace = e.usa * a; q.usa += it.hace; q.nF++; it.empI = e.emp; }
        emp += it.empI;
      }
      let ing = 0, ga = 0; for (const q of cad) { const c = q.c; q.prop = Math.min(q.mat, q.usa); q.imp = q.usa - q.prop; q.sobra = q.mat - q.prop; q.pro = q.usa; q.loc = Math.min(q.pro, pop * c.local); q.ex = q.pro - q.loc; q.ing = q.loc * c.pp + q.ex * c.pp * exp + q.sobra * c.pm * exp; q.ga = q.imp * c.pm * 1.3; ing += q.ing; ga += q.ga; }
      for (const it of its) { const e = it.def.ind, q = cad[e.c]; it.prop = q.usa > 0 ? q.prop / q.usa : 0; }
      sv.indEmp = emp; r.ingreso += ing; r.mant += ga; return (this.res = r.ind = { cad, ing, ga, emp, exp, n: its.length, mant: its.reduce((a, i) => a + sv.mantDe(i), 0) });
    },
    problemas(j) { const P = []; for (const it of j.servicios.items) { const e = it.def.ind; if (!e || e.g !== 'ex' || it.rin == null) continue; const rc = RECURSO[CADENA[e.c].rec]; if (it.rin < 0.08) P.push({ ic: it.def.ic, t: it.def.n + (rc.cas ? ': yacimiento agotado o sin ' : ': aquí no hay ') + rc.n.toLowerCase(), x: it.x, z: it.z, g: 1 }); } return P.slice(0, 3); },
    filas(it, fila) {
      const e = it.def.ind, c = CADENA[e.c], rc = RECURSO[c.rec]; let h = fila('Empleos', it.empI == null ? e.emp : it.empI);
      if (e.g === 'ex') { const k = Math.round(100 * (it.rin || 0)); h += fila(rc.n, `<span class="barra"><i style="width:${k}%;background:${k < 25 ? '#e0553a' : k < 55 ? '#e0c13a' : '#4ad06a'}"></i></span> rinde ${k} %`) + fila('Saca', F(it.hace || 0) + ' de ' + c.mat.toLowerCase() + ' al día'); if (it.queda != null) h += fila('Quedan', F(it.queda) + (it.hace > 0.5 ? ' (unos ' + F(it.queda / it.hace) + ' días)' : '')); }
      else h += fila('Produce', F(it.hace || 0) + ' de ' + c.pro.toLowerCase() + ' al día') + fila('Materia prima', Math.round(100 * (it.prop || 0)) + ' % de la ciudad, el resto importada');
      return h;
    },
    /* capa del mapa con los recursos; solo = uno de ellos */
    capa(j, solo) {
      const g = this._malla(j), N = g.N, pos = [], col = [], idx = [], m = j.mundo, WL = V3.CFG.WL, SZ = V3.CFG.SZ, rs = solo ? [solo] : Object.keys(RECURSO);
      const v = {}; for (const r of rs) { const A = (v[r] = new Float32Array(N * N)); for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) A[b * N + a] = this.valor(j, r, a, b); }
      const en = (A, x, z) => { const fx = V3.clamp(x / CEL - 0.5, 0, N - 1.001), fz = V3.clamp(z / CEL - 0.5, 0, N - 1.001), a = fx | 0, b = fz | 0, tx = fx - a, tz = fz - b; return (A[b * N + a] * (1 - tx) + A[b * N + a + 1] * tx) * (1 - tz) + (A[(b + 1) * N + a] * (1 - tx) + A[(b + 1) * N + a + 1] * tx) * tz; };
      const P = CEL / 2, n = Math.ceil(SZ / P), id = new Int32Array((n + 1) * (n + 1)).fill(-1), al = new Float32Array((n + 1) * (n + 1));
      for (let b = 0; b <= n; b++) for (let a = 0; a <= n; a++) { const x = Math.min(SZ, a * P), z = Math.min(SZ, b * P); let mx = 0, w = null; for (const r of rs) { const q = en(v[r], x, z); if (q > mx) { mx = q; w = r; } } al[b * (n + 1) + a] = mx; const c = w ? RECURSO[w].col : [0, 0, 0]; id[b * (n + 1) + a] = pos.length / 3; pos.push(x, Math.max(m.heightAt(x, z), WL) + 1.2, z); col.push(c[0], c[1], c[2], mx > 0.03 ? 0.2 + 0.6 * mx : 0); }
      for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const q = b * (n + 1) + a; if (Math.max(al[q], al[q + 1], al[q + n + 1], al[q + n + 2]) < 0.03) continue; idx.push(id[q], id[q + n + 1], id[q + 1], id[q + 1], id[q + n + 1], id[q + n + 2]); }
      if (!idx.length) return null; const ge = new T.BufferGeometry(); ge.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); ge.setAttribute('color', new T.Float32BufferAttribute(col, 4)); ge.setIndex(idx); return ge;
    },
    /* el mejor punto del mapa propio para un recurso, junto a una calle si la hay */
    mejor(j, r) { const N = this._malla(j).N; let b0 = null; for (let b = 2; b < N - 2; b++) for (let a = 2; a < N - 2; a++) { const x = (a + 0.5) * CEL, z = (b + 0.5) * CEL; if (this.valor(j, r, a, b) < 0.15 || !j.mundo.propia(x, z)) continue; const k = this.rinde(j, r, x, z).k, c = j.calles.cercano(x, z, 90, (q) => q.cls === 'via' && !q.nivel), l = j._loteEn ? j._loteEn(x, z) : null, v = k + (c ? 0.35 : 0) - (l ? 0.3 : 0); if (!b0 || v > b0.v) b0 = { v, k, x, z }; } return b0; },
  };
  V3.Guardado.registrar('ig', V3.Ind = Ind);

  /* ---------- modelos ---------- */
  const M = (V3.ModelosServ = V3.ModelosServ || {}), tier = (k) => V3.tint('tierra', k);
  const util = (E, H) => ({ caja: (a, b, c, d, y, h, k) => E.box(H.R(a, b, c, d), H.y0 + y, H.y0 + h, k), cil: (u, v, r, y, h, k, rt) => { const p = H.P(u, v); E.cyl(p[0], H.y0 + y, p[1], r, h, k, rt); }, plano: (a, b, c, d, y, k) => E.flat(H.R(a, b, c, d), H.y0 + y, k), cono: (u, v, r, h, k, y) => { const p = H.P(u, v); E.cone(p[0], H.y0 + (y || 0), p[1], r, h, k); } });
  /* cinta inclinada entre dos puntos (u, v, altura) */
  const cinta = (E, H, a, b, w, k) => { const mb = H.mb || E.mb('plain'), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w, nz = dx / l * w, p = (q, s, y) => { const e = H.P(q[0] + nx * s, q[1] + nz * s); return [e[0], H.y0 + q[2] + y, e[1]]; }; for (const [s, t, y0, y1] of [[-1, 1, 1, 1], [1, 1, 1, 0], [-1, -1, 0, 1], [1, -1, 0, 0]]) mb.quad(p(a, s, y0), p(b, s, y0), p(b, t, y1), p(a, t, y1), k, 1, 1); };
  M.mina = (E, def, SV, H) => {
    const hw = SV.w / 2, hd = SV.d / 2, U = util(E, H), ac = C(V3.PAL.c_c8902a), met = V3.col('metal'), osc = C(V3.PAL.c_4a4e54); U.plano(-hw + 0.4, hw - 0.4, -hd + 0.4, hd - 0.4, 0.07, tier(-0.05));
    /* tajo escalonado, rodeado de bermas de tierra */
    for (let i = 0; i < 4; i++) { const m = i * 2.6; U.plano(-hw + 4 + m, 4 - m, 2 + m, hd - 4 - m, 0.1 + i * 0.02, tier(-0.15 - i * 0.14)); } for (const [a, b, c, d] of [[-hw + 2, 6, hd - 3.6, hd - 1.6], [-hw + 1.6, -hw + 3.6, 1, hd - 1.6], [4.6, 6.6, 4, hd - 1.6]]) { U.caja(a, b, c, d, 0, 1.6, tier(-0.12)); U.caja(a + 0.5, b - 0.5, c + 0.5, d - 0.5, 1.6, 2.4, tier(0.02)); }
    /* castillete con rueda */
    for (const [u, v] of [[10, 4], [16, 4], [10, 10], [16, 10]]) U.caja(u - 0.3, u + 0.3, v - 0.3, v + 0.3, 0, 17, ac); for (const y of [5, 10, 15]) { U.caja(10, 16, 3.8, 4.2, y, y + 0.4, ac); U.caja(10, 16, 9.8, 10.2, y, y + 0.4, ac); U.caja(9.8, 10.2, 4, 10, y, y + 0.4, ac); U.caja(15.8, 16.2, 4, 10, y, y + 0.4, ac); } U.caja(9, 17, 3, 11, 17, 17.6, osc);
    { const p = H.P(13, 7), mb = E.mb('plain'), n = 14, cu = Math.cos(SV.rot), su = Math.sin(SV.rot); for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, q = (t, r, w) => [p[0] + cu * Math.cos(t) * r - su * w, H.y0 + 20 + Math.sin(t) * r, p[1] + su * Math.cos(t) * r + cu * w]; for (const w of [-0.25, 0.25]) mb.quad(q(a, 2.6, w), q(b, 2.6, w), q(b, 2.1, w), q(a, 2.1, w), osc, 1, 1); mb.quad(q(a, 2.6, -0.25), q(b, 2.6, -0.25), q(b, 2.6, 0.25), q(a, 2.6, 0.25), osc, 1, 1); } }
    const nv = H.R(8, hw - 3, 13, hd - 3); E.block(nv, H.y0, H.y0 + 8, { fac: 'metal', tint: C(V3.PAL.c_9aa4a8), floorH: 8, roof: C(V3.PAL.c_7a8086) }); cinta(E, H, [13, 13, 7.5], [-4, -8, 1], 0.9, osc); cinta(E, H, [-2, -9, 1.5], [-14, -12, 8], 0.8, osc); U.cono(-16, -13, 7, 6.5, tier(-0.3)); U.cono(-6, -14, 5, 4.4, C(V3.PAL.c_8a7a70)); for (const [u, v] of [[-14, -12], [4, 2]]) U.caja(u - 0.2, u + 0.2, v - 0.2, v + 0.2, 0, u < 0 ? 8 : 4, met);
    const of = H.R(hw - 13, hw - 3, -hd + 5, -hd + 12); E.block(of, H.y0, H.y0 + 3.6, { fac: 'concreto', tint: C(V3.PAL.c_e8e2d4), floorH: 3.6 }); try { E.door(of, 0, 0.5, {}); } catch (e) { /* sin puerta */ } U.plano(4, hw - 14, -hd, -hd + 14, 0.1, V3.tint('asfalto', 0.05)); U.caja(8, 11, -hd + 4, -hd + 10, 0.9, 3.2, ac); U.caja(8.2, 10.8, -hd + 1.8, -hd + 3.8, 0.9, 3.4, C(V3.PAL.c_e0b030)); for (const [u, v] of [[8.2, -hd + 3], [10.8, -hd + 3], [8.2, -hd + 8.6], [10.8, -hd + 8.6]]) U.caja(u - 0.35, u + 0.35, v - 0.8, v + 0.8, 0, 1.5, C(V3.PAL.c_26282a));
  };
  M.pozos = (E, def, SV, H) => {
    const hw = SV.w / 2, hd = SV.d / 2, U = util(E, H), met = V3.col('metal'), osc = C(V3.PAL.c_33383d), rj = C(V3.PAL.c_b8402e); U.plano(-hw + 0.4, hw - 0.4, -hd + 0.4, hd - 0.4, 0.07, V3.tint('grava', 0));
    /* balancines */
    for (const [u, v, t] of [[-hw + 11, 1, 0.8], [-hw + 11, 13, -0.7], [-3, 1, -0.3], [-3, 13, 0.9]]) {
      U.plano(u - 6, u + 7, v - 3, v + 3, 0.1, V3.tint('concreto', 0)); for (const s of [-1, 1]) { U.caja(u - 0.8, u - 0.4, v + s * 1.1 - 0.15, v + s * 1.1 + 0.15, 0, 5.4, rj); U.caja(u + 0.4, u + 0.8, v + s * 1.1 - 0.15, v + s * 1.1 + 0.15, 0, 5.4, rj); } U.caja(u - 0.9, u + 0.9, v - 1.3, v + 1.3, 5.2, 5.6, rj);
      cinta(E, H, [u - 5, v, 5.5 + t], [u + 5, v, 5.5 - t], 0.35, rj); U.caja(u - 5.8, u - 4.6, v - 0.4, v + 0.4, 3.9 + t, 7.2 + t, rj); U.caja(u - 5.3, u - 5.1, v - 0.1, v + 0.1, 0, 4 + t, osc); U.cil(u - 5.2, v, 0.5, 0, 1.2, osc); U.caja(u + 3.6, u + 6.4, v - 1.1, v + 1.1, 0, 1.7, osc); U.caja(u + 4.4, u + 5.4, v - 1.4, v - 1.1, 1, 4.4 - t, met); U.caja(u + 4.4, u + 5.4, v + 1.1, v + 1.4, 1, 4.4 - t, met);
    }
    for (const [u, v] of [[hw - 7, hd - 7], [hw - 7, hd - 17], [hw - 7, hd - 27]]) { U.cil(u, v, 4.2, 0, 7, C(V3.PAL.c_e4e6e4)); const p = H.P(u, v); E.dome(p[0], H.y0 + 7, p[1], 4.2, C(V3.PAL.c_c8cccc)); U.caja(u - 0.3, u + 0.3, v - 4.5, v - 4.2, 0, 7, met); } U.caja(-hw + 6, hw - 11, 6.8, 7.2, 0.5, 0.9, met); U.caja(hw - 11.4, hw - 11, -4, hd - 7, 0.5, 0.9, met);
    U.cil(8, hd - 5, 0.35, 0, 15, met, 0.25); U.cono(8, hd - 5, 0.8, 2.6, C(V3.PAL.c_f09030), 15); const of = H.R(-hw + 4, -hw + 13, -hd + 4, -hd + 10); E.block(of, H.y0, H.y0 + 3.4, { fac: 'concreto', tint: C(V3.PAL.c_e8e2d4), floorH: 3.4 }); try { E.door(of, 0, 0.5, {}); } catch (e) { /* sin puerta */ } U.plano(-hw + 15, hw - 3, -hd, -hd + 11, 0.1, V3.tint('asfalto', 0.05));
    U.cil(4, -hd + 5, 0, 0, 0.01, osc); U.caja(0, 9, -hd + 4, -hd + 6.6, 1, 3.4, C(V3.PAL.c_d8dcdc)); U.caja(9.4, 11.6, -hd + 4, -hd + 6.6, 0.6, 3.2, rj); for (const u of [1.4, 3, 8, 10.6]) for (const v of [-hd + 4, -hd + 6.6]) U.caja(u - 0.5, u + 0.5, v - 0.2, v + 0.2, 0, 1, C(V3.PAL.c_26282a));
  };
  M.fundicion = (E, def, SV, H) => {
    const hw = SV.w / 2, hd = SV.d / 2, U = util(E, H), ox = C(V3.PAL.c_8a5a40), met = V3.col('metal'), osc = C(V3.PAL.c_4a4e54), a = H.R(-hw + 3, 8, 0, hd - 3), b = H.R(10, hw - 3, 6, hd - 3);
    E.block(a, H.y0, H.y0 + 13, { fac: 'metal', tint: C(V3.PAL.c_8f9aa0), floorH: 6.5, roof: C(V3.PAL.c_6a7076) }); E.base(a, H.y0); E.block(b, H.y0, H.y0 + 8, { fac: 'ladrillo', tint: C(V3.PAL.c_b8785a), floorH: 4, roof: C(V3.PAL.c_5a5a5e) }); E.base(b, H.y0); try { E.door(a, 0, 0.3, { w: 5, h: 5, col: C(V3.PAL.c_5a6068), step: false }); E.door(b, 0, 0.5, {}); } catch (e) { /* sin puerta */ }
    U.caja(-hw + 5, 6, hd * 0.45 - 1.5, hd * 0.45 + 1.5, 13, 15.6, C(V3.PAL.c_7a8288)); for (const u of [-hw + 7, -hw + 14, -hw + 21]) { U.cil(u, hd - 6, 1.3, 13, 17, C(V3.PAL.c_b86a50), 1); U.cil(u, hd - 6, 1.35, 26, 1.4, C(V3.PAL.c_e8e2d4)); }
    /* alto horno */
    U.cil(-hw + 9, -9, 4.4, 0, 7, ox); U.cil(-hw + 9, -9, 4.4, 7, 9, ox, 2.6); U.cil(-hw + 9, -9, 2.6, 16, 4, osc); for (const y of [4, 9, 14]) U.cil(-hw + 9, -9, 4.9 - (y > 7 ? (y - 7) * 0.2 : 0), y, 0.3, met); U.cil(-hw + 17, -9, 2, 0, 15, met); { const p = H.P(-hw + 17, -9); E.dome(p[0], H.y0 + 15, p[1], 2, met); } cinta(E, H, [5, -13, 0.6], [-hw + 10, -9, 19], 0.9, osc);
    U.cono(8, -14, 4.6, 4.2, C(V3.PAL.c_7a5648)); U.cono(17, -13, 4, 3.6, C(V3.PAL.c_3a3a3e)); U.plano(-hw + 1, hw - 1, -hd, -hd + 4.5, 0.1, V3.tint('asfalto', 0.05)); for (let i = 0; i < 4; i++) U.caja(12 + i * 3, 14 + i * 3, 0, 4, 0, 1.2 + (i % 2) * 0.6, C(V3.PAL.c_9aa4aa));
  };
})();
