/* Vallesol v3 — muertes y servicios funerarios: cada día fallece gente (edad, falta de salud, aire sucio), los carros fúnebres la recogen,
   los cementerios se llenan y el crematorio va liberando tumbas. Un lote guarda en l.mu los difuntos que esperan.
   La población no baja: nacimientos y mudanzas reemplazan a quien muere. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, S = V3.Servicios, C = (h) => new T.Color(h);
  const TUMBAS = 800, CREM = 30, DESDE = 500; /* tumbas de un cementerio · cremaciones al día · habitantes desde los que hace falta */
  const PASA = 0.12, COSTE = 25, COSTE_RED = 12; /* parte de los que esperan que se lleva cada día el municipio vecino, y Ⓥ por entierro */
  S.CAP.cementerio = 8000; S.CAP.crematorio = 20000;
  S.registrar({ id: 'cementerio', cat: 'fu', n: 'Cementerio', ic: '⚰️', w: 60, d: 48, costo: 9000, mant: 60, cob: 'fun', r: 420, m: 'cementerio', tumbas: TUMBAS });
  S.registrar({ id: 'crematorio', cat: 'fu', n: 'Crematorio', ic: '⚱️', w: 34, d: 30, costo: 18000, mant: 180, cob: 'fun', r: 520, m: 'crematorio', crem: CREM });

  const Muertes = {
    res: null, TUMBAS, CREM, DESDE,
    reset() { this.res = null; this._f = null; this._ini = 0; this._av = false; },
    toSave() { return this.res && this.res.espera >= 1 ? Math.round(this.res.espera) : undefined; },
    fromSave(v) { this.reset(); this._ini = Number.isFinite(v) && v > 0 ? v : 0; },
    tumbas(it) { let n = it.def.tumbas || 0; for (const m of it.mods || []) n += m.def.tum || 0; return n; },
    lleno(it) { return !!it.def.tumbas && (it.tum || 0) >= this.tumbas(it) - 0.5; },
    /* difuntos que recibe al día como mucho; más carros, más viajes */
    porDia(it) { return it.def.crem || 24 + 8 * Math.max(0, (it.veh || 1) - 1); },
    /* habitantes que atiende: un cementerio lleno no atiende a nadie */
    cap(it) { return this.lleno(it) ? 0 : S.CAP[it.id]; },
    calcular(j, L, r, pop) {
      const sv = j.servicios, f = j.sim.fecha, dd = this._f == null ? 0 : V3.clamp((f - this._f) / 200, 0, 1); this._f = f;
      const cs = sv.items.filter((i) => i.def.cob === 'fun'), propio = cs.length > 0, fuera = !propio && (!!j.red || pop < DESDE), q = V3.Etapas && V3.Etapas.cuota(4), viejos = q == null ? 0.15 : q;
      const ca = [0, 0, 0]; let espera = 0, rec = 0, vec = 0, peor = null;
      let ini = this._ini && pop > 0 ? this._ini / pop : 0; if (pop > 0) this._ini = 0;
      for (const l of L) {
        const p = l.info.pop || 0; if (!p) { l.mu = 0; l.muK = 0; continue; }
        const a = p * (0.0002 + 0.005 * viejos), b = p * 0.0005 * (1 - ((l.srv && l.srv.sal) || 0)), c = p * 0.0004 * (l.poll || 0), d = a + b + c; ca[0] += a; ca[1] += b; ca[2] += c;
        if (fuera) { l.mu = 0; l.muK = 0; vec += d; continue; }
        l.mu = (l.mu || 0) + p * ini + d * dd; const v = (l.srv && l.srv.fun) || 0; if (v > 0.03) { l._mr = l.mu * (1 - Math.exp(-4 * v * dd)); rec += l._mr; } else l._mr = 0; }
      /* los carros recogen, como mucho, lo que cabe en un día en cada lugar */
      let tope = 0; for (const it of cs) if (!this.lleno(it)) tope += this.porDia(it) * dd; const k = rec > tope ? tope / rec : 1; rec *= k;
      if (!fuera) for (const l of L) { const p = l.info.pop || 0; if (!p) continue; l.mu -= l._mr * k;
        const y = l.mu * (1 - Math.exp(-PASA * dd)); l.mu -= y; vec += l.mu * PASA; espera += l.mu; l.muK = Math.min(1, l.mu / (p * 0.006)); if (!peor || l.mu > peor.mu) peor = l;
      }
      const dia = ca[0] + ca[1] + ca[2]; let us = 0; for (const it of cs) if (!this.lleno(it)) us += this.porDia(it);
      let tumbas = 0, ocup = 0, crem = 0, cremU = 0;
      for (const it of cs) { const parte = this.lleno(it) ? 0 : this.porDia(it) / us, n = rec * parte; it.dia = dd > 0 ? n / dd : it.dia || 0; if (it.def.tumbas) it.tum = Math.min(this.tumbas(it), (it.tum || 0) + n); }
      /* el crematorio usa lo que le sobra para vaciar tumbas viejas del cementerio más lleno */
      for (const it of cs) if (it.def.crem) { crem += it.def.crem; cremU += Math.min(it.def.crem, it.dia); let libre = Math.max(0, Math.min(10, it.def.crem - it.dia)) * dd; for (const c of cs.filter((i) => i.def.tumbas && i.tum > this.tumbas(i) * 0.5).sort((a, b) => b.tum / this.tumbas(b) - a.tum / this.tumbas(a))) { const n = Math.min(libre, c.tum - this.tumbas(c) * 0.5); c.tum -= n; libre -= n; } }
      for (const it of cs) if (it.def.tumbas) { tumbas += this.tumbas(it); ocup += it.tum || 0; }
      const gasto = pop < DESDE ? 0 : vec * (fuera ? COSTE_RED : COSTE); r.mant += gasto;
      this.res = r.mue = { dia, causas: ca, espera, vec, gasto, fuera, propio, tumbas, ocup, crem, cremU, peor: espera >= 1 ? peor : null, pena: pop > 0 ? Math.min(1, espera / (pop * 0.006)) : 0, viejos };
      if (!fuera && !propio && !this._av && pop >= DESDE && dd > 0) { this._av = true; if (j.aviso) j.aviso('⚰️ La ciudad ya necesita un cementerio (Servicios a la ciudad → Cementerios)'); }
      return this.res;
    },
    felicidad(add) { const r = this.res; if (r && !r.fuera) add('Difuntos sin recoger', -6 * r.pena); },
    problemas(j) {
      const r = this.res, P = []; if (!r) return P; const cs = j.servicios.items.filter((i) => i.def.tumbas);
      if (!r.fuera && !r.propio) P.push({ ic: '⚰️', t: 'La ciudad no tiene cementerio', g: r.pena > 0.4 ? 2 : 1, x: r.peor ? r.peor.cx : undefined, z: r.peor ? r.peor.cz : undefined });
      else if (r.pena > 0.25 && r.peor) P.push({ ic: '⚰️', t: V3.fmtNum(Math.round(r.espera)) + ' difuntos esperan que los recojan', x: r.peor.cx, z: r.peor.cz, g: r.pena > 0.6 ? 2 : 1 });
      for (const c of cs) if (this.lleno(c)) P.push({ ic: '⚰️', t: 'Cementerio lleno: añade nichos, un crematorio u otro cementerio', x: c.x, z: c.z, g: 2 });
      return P;
    },
    /* barrios con más difuntos esperando */
    barrios(j) {
      const M = new Map(), N = j.nombres; for (const l of j.edificios.lotes.values()) { if (!(l.mu > 0.02) || !l.info) continue; const b = N && N.barrios.length ? N.barrioEn(l.cx, l.cz) : null, k = b ? b.id : 0, o = M.get(k) || { nom: b ? b.nom : 'La ciudad', mu: 0, l: null }; o.mu += l.mu; if (!o.l || l.mu > o.l.mu) o.l = l; M.set(k, o); }
      return [...M.values()].filter((o) => o.mu >= 0.5).map((o) => ({ nom: o.nom, mu: o.mu, x: o.l.cx, z: o.l.cz })).sort((a, b) => b.mu - a.mu).slice(0, 5);
    },
    filas(it, fila) { const F = (n) => V3.fmtNum(Math.round(n)); if (it.def.tumbas) { const n = this.tumbas(it), o = Math.round(100 * (it.tum || 0) / n); return fila('Tumbas ocupadas', `<span class="barra"><i style="width:${o}%;background:${o > 95 ? '#e0553a' : o > 75 ? '#e0c13a' : '#4ad06a'}"></i></span> ${F(it.tum || 0)} de ${F(n)}`) + fila('Entierros', F(it.dia || 0) + ' al día'); } return fila('Cremaciones', F(it.dia || 0) + ' de ' + it.def.crem + ' al día'); },
  };
  V3.Guardado.registrar('mu', V3.Muertes = Muertes);

  /* ---------- modelos ---------- */
  const M = (V3.ModelosServ = V3.ModelosServ || {});
  const base = (E, SV, H) => { const cem = V3.tint('concreto', 0.2); return { cem, pasto: (a, b, c, d, y) => E.flat(H.R(a, b, c, d), H.y0 + (y || 0.06), V3.tint('hojaClara', -0.1)), paseo: (a, b, c, d) => E.flat(H.R(a, b, c, d), H.y0 + 0.1, cem), caja: (a, b, c, d, y, h, k) => E.box(H.R(a, b, c, d), H.y0 + y, H.y0 + h, k), arbol: (u, v, s) => { const p = H.P(u, v); E.tree(p[0], p[1], s || 0.8); } }; };
  M.cementerio = (E, def, SV, H) => {
    const hw = SV.w / 2, hd = SV.d / 2, B = base(E, SV, H), { P, R, y0 } = H, muro = V3.tint('concreto', 0.05), pie = [C(V3.PAL.c_d8d5cc), C(V3.PAL.c_bfc0bd), C(V3.PAL.c_9da0a0), C(V3.PAL.c_e9e6de)], rn = V3.rng(((SV.x * 7) ^ (SV.z * 13)) >>> 0);
    B.pasto(-hw + 0.5, hw - 0.5, -hd + 0.5, hd - 0.5); B.paseo(-2, 2, -hd, hd - 12); B.paseo(-hw + 2, hw - 2, 0.5, 3.5);
    for (const [a, b, c, d] of [[-hw + 0.3, -4, -hd + 0.4, -hd + 0.8], [4, hw - 0.3, -hd + 0.4, -hd + 0.8], [-hw + 0.3, -hw + 0.7, -hd + 0.4, hd - 0.3], [hw - 0.7, hw - 0.3, -hd + 0.4, hd - 0.3], [-hw + 0.3, hw - 0.3, hd - 0.7, hd - 0.3]]) B.caja(a, b, c, d, 0, 1.5, muro);
    for (const s of [-1, 1]) { B.caja(s * 3.5 - 0.6, s * 3.5 + 0.6, -hd + 0.1, -hd + 1.2, 0, 4, V3.tint('concreto', 0.25)); } B.caja(-4.1, 4.1, -hd + 0.3, -hd + 1, 4, 4.7, V3.tint('concreto', 0.3)); B.caja(-0.12, 0.12, -hd + 0.55, -hd + 0.8, 4.7, 6.3, V3.col('metal')); B.caja(-0.5, 0.5, -hd + 0.55, -hd + 0.8, 5.5, 5.75, V3.col('metal'));
    const cap = R(-5, 5, hd - 12, hd - 3); E.facade(cap, y0, y0 + 5, 'estuco', C(V3.PAL.c_f2ecdf), 5); E.base(cap, y0); E.gable([cap[1], cap[2], cap[3], cap[0]], y0 + 5, 3, C(V3.PAL.c_8a4a38), C(V3.PAL.c_f2ecdf)); try { E.door(cap, 0, 0.5, { w: 2, h: 3, col: C(V3.PAL.c_5a3a28) }); } catch (e) { /* sin puerta */ }
    B.caja(-1.3, 1.3, hd - 13, hd - 10.4, 5, 10, C(V3.PAL.c_f2ecdf)); E.hip(R(-1.5, 1.5, hd - 13.2, hd - 10.2), y0 + 10, 2.4, C(V3.PAL.c_8a4a38));
    for (let s = -1; s <= 1; s += 2) for (let u = 5; u < hw - 3; u += 3) for (let v = -hd + 4; v < hd - 3; v += 3.4) { if (v > -1.2 && v < 5) continue; if (u < 8 && v > hd - 16) continue; if (rn() < 0.1) continue; const x = s * u, k = pie[(rn() * 4) | 0], h = 0.8 + rn() * 0.5; B.caja(x - 0.5, x + 0.5, v, v + 0.22, 0, h, k); if (rn() < 0.45) E.flat(R(x - 0.5, x + 0.5, v - 1.9, v), y0 + 0.13, V3.tint('concreto', 0.1 + rn() * 0.2)); if (rn() < 0.12) { B.caja(x - 0.1, x + 0.1, v, v + 0.2, h, h + 1, k); B.caja(x - 0.35, x + 0.35, v, v + 0.2, h + 0.5, h + 0.7, k); } if (rn() < 0.2) B.caja(x - 0.18, x + 0.18, v - 0.5, v - 0.2, 0.1, 0.45, C([V3.PAL.c_d84a5a, V3.PAL.c_f0c840, V3.PAL.blanco][(rn() * 3) | 0])); }
    for (const [u, v] of [[-3.4, -hd + 6], [3.4, -hd + 6], [-3.4, -3], [3.4, -3], [-hw + 3, hd - 3], [hw - 3, hd - 3], [-hw + 2.5, 2], [hw - 2.5, 2], [-9, hd - 5], [9, hd - 5]]) B.arbol(u, v, 0.75);
  };
  M.crematorio = (E, def, SV, H) => {
    const hw = SV.w / 2, hd = SV.d / 2, B = base(E, SV, H), { P, R, y0 } = H; B.pasto(-hw + 0.5, hw - 0.5, -hd + 0.5, hd - 0.5); B.paseo(-2.2, 2.2, -hd, -4); E.flat(R(hw - 9, hw - 2, -hd, 6), y0 + 0.09, V3.col('asfalto'));
    const a = R(-hw + 4, hw - 11, -4, hd - 3), b = R(hw - 11, hw - 3, 6, hd - 3); E.block(a, y0, y0 + 5.5, { fac: 'piedra', tint: C(V3.PAL.c_efe8dc), floorH: 5.5, roof: C(V3.PAL.c_6f6a64) }); E.base(a, y0); try { E.door(a, 0, 0.5, { w: 2.6, h: 3, vidrio: true }); } catch (e) { /* sin puerta */ } E.block(b, y0, y0 + 4, { fac: 'concreto', tint: C(V3.PAL.c_d8d2c6), floorH: 4, roof: C(V3.PAL.c_6f6a64) });
    B.caja(-hw + 3, hw - 10, -7.6, -4, 4.6, 5.1, C(V3.PAL.c_5a4a40)); for (const u of [-hw + 4, -hw + 9, hw - 15, hw - 11]) B.caja(u - 0.2, u + 0.2, -7.2, -6.8, 0, 4.6, C(V3.PAL.c_5a4a40));
    const p = P(hw - 6, hd - 6); E.cyl(p[0], y0 + 4, p[1], 0.8, 9, C(V3.PAL.c_b8a898), 0.65); E.cyl(p[0], y0 + 12.4, p[1], 0.8, 0.6, C(V3.PAL.c_5a4a40));
    for (const [u, v] of [[-hw + 2.5, -hd + 3], [-7, -hd + 3], [-hw + 2, 3], [4.5, -hd + 3]]) B.arbol(u, v, 0.8); for (let i = 0; i < 5; i++) B.caja(-hw + 5 + i * 2, -hw + 6 + i * 2, -hd + 6, -hd + 6.6, 0, 0.6, C(i % 2 ? V3.PAL.c_d84a5a : V3.PAL.c_f0c840));
  };
})();
