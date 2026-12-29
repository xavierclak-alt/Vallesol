/* Vallesol v3 — tratos con las ciudades vecinas: comprar o vender luz, agua, tratamiento de aguas negras y recogida de basura por contratos de 20 días.
   Hace falta una carretera que salga por ese lado. Cumplir mejora la relación (y el precio); fallar una venta la estropea y puede anular el trato. */
(function () {
  'use strict';
  const V3 = window.V3, DIAS = 20, TURNO = 10; /* duración de un trato · días que dura cada oferta */
  /* p = Ⓥ por unidad y día en la red general · pv = lo que paga un vecino · com/ven = qué dice cada trato */
  const TIPO = {
    en: { ic: '⚡', n: 'luz', u: 'MW', p: 90, pv: 12, com: 'Te venden luz', ven: 'Les vendes luz', min: 5 }, ag: { ic: '💧', n: 'agua', u: 'm³', p: 0.06, pv: 0.035, com: 'Te venden agua', ven: 'Les vendes agua', min: 400 },
    al: { ic: '🚰', n: 'aguas negras', u: 'm³', p: 0.05, pv: 0.03, com: 'Tratan tus aguas negras', ven: 'Tratas sus aguas negras', min: 400 }, ba: { ic: '🗑️', n: 'basura', u: 'kg', p: 0.045, pv: 0.022, com: 'Se llevan tu basura', ven: 'Recibes su basura', min: 1500 },
    me: { ic: '📦', n: 'mercancía', u: 't', p: 9, pv: 6, com: 'Te traen mercancía', ven: 'Les vendes mercancía', min: 30 },
  };
  const LADO = { N: ['Norte', 0, -1], E: ['Este', 1, 0], S: ['Sur', 0, 1], O: ['Oeste', -1, 0] }, KS = ['en', 'ag', 'al', 'ba'], global = (k) => k === 'ba' || k === 'me'; /* sin tubería ni cable: cuenta para toda la ciudad */
  const redondo = (v) => { const p = Math.pow(10, Math.max(0, Math.floor(Math.log10(Math.max(1, v))) - 1)); return Math.round(v / p) * p; };
  const Tratos = {
    TIPO, LADO, DIAS, L: [], rel: {}, nom: {}, res: null,
    reset() { this.L = []; this.rel = { N: 50, E: 50, S: 50, O: 50 }; this.nom = {}; this.hechas = {}; this.res = null; this._f = null; },
    toSave() { const h = Object.keys(this.hechas || {}); if (!this.L.length && Object.values(this.rel).every((v) => v === 50) && !h.length) return undefined; return { L: this.L.map((t) => ({ l: t.l, k: t.k, v: t.v ? 1 : 0, q: t.q, p: +t.p.toFixed(4), fin: Math.round(t.fin), a: t.a ? 1 : 0, f: t.f ? +t.f.toFixed(2) : undefined })), rel: Object.fromEntries(Object.entries(this.rel).map(([k, v]) => [k, Math.round(v * 10) / 10])), h }; },
    fromSave(d) { this.reset(); if (!d) return; if (Array.isArray(d.L)) this.L = d.L.filter((t) => t && LADO[t.l] && TIPO[t.k] && t.q > 0 && t.p > 0 && Number.isFinite(t.fin)).map((t) => ({ l: t.l, k: t.k, v: !!t.v, q: t.q, p: t.p, fin: t.fin, a: !!t.a, f: t.f || 0 })); if (d.rel) for (const k in LADO) if (Number.isFinite(d.rel[k])) this.rel[k] = V3.clamp(d.rel[k], 0, 100); if (Array.isArray(d.h)) for (const k of d.h) this.hechas[k] = 1; },
    dia(j) { return j.sim.fecha / 200; },
    /* carretera que sale por ese lado (o null) */
    salida(j, l, tren) { const v = j.vecinos; if (!v) return null; return v.con.find((c) => c.l === l && c.cls !== 'rail') || (tren && v.con.find((c) => c.l === l)) || null; },
    existe(j, l) { const q = LADO[l]; return !!(j.vecinos && (j.vecinos.hayLado({ k: l, dx: q[1], dz: q[2] }) || j.vecinos.con.some((c) => c.l === l))); },
    nombre(l) { return this.nom[l] || (window.vallesol && window.vallesol.reg ? V3.Vecindad.ciudad(window.vallesol, l).n : 'Vecino del ' + LADO[l][0].toLowerCase()); },
    async nombres(j) { try { const rg = await V3.Inicio.regionActual(), n = {}; for (const l in LADO) { const h = j.vecinos && j.vecinos.hayLado({ k: l, dx: LADO[l][1], dz: LADO[l][2] }); if (!h || !rg || !rg.ciudades) continue; const o = Object.values(rg.ciudades).find((q) => (q.comp || []).some((a) => q.sx + a[0] === h.x && q.sy + a[1] === h.y)); if (o && o.nombre) n[l] = o.nombre; } this.nom = n; } catch (e) { /* sin región guardada: nombres genéricos */ } },
    /* ofertas de un vecino en este turno: siempre las mismas para la misma fecha, así no cambian al recargar */
    ofertas(j, l) {
      const tn = Math.floor(this.dia(j) / TURNO), r = j.servicios.res, li = Object.keys(LADO).indexOf(l), R = V3.rng(((j.reg.seed | 0) * 31 + j.sx * 977 + j.sy * 7919 + li * 131 + tn * 65537) >>> 0), perfil = V3.rng(((j.reg.seed | 0) * 17 + j.sx * 313 + j.sy * 5647 + li * 71) >>> 0), rel = this.rel[l], out = [];
      const orden = KS.map((k) => [k, perfil()]).sort((a, b) => a[1] - b[1]).map((q) => q[0]); /* a cada vecino le sobran dos cosas y le faltan las otras dos */
      orden.forEach((k, i) => {
        const v = i >= 2, T = TIPO[k], x = R(), y = R(), z = R(); if (x < 0.25 - rel / 400) return; const id = [l, k, tn].join(':'); if (this.hechas[id] || this.L.some((t) => t.l === l && t.k === k)) return;
        const base = Math.max(T.min, ((r && r[k] && r[k].dem) || 0) * (0.15 + 0.3 * y)), q = redondo(base), p = (v ? T.pv * (0.8 + 0.4 * z) * (0.85 + rel / 333) : T.p * (0.6 - 0.2 * z) * (1.15 - rel / 333)); out.push({ id, l, k, v, q, p, hasta: (tn + 1) * TURNO - this.dia(j) });
      });
      if (!this.salida(j, l)) out.length = 0; /* por tren solo viaja mercancía */
      { const V = V3.Vecindad, u = V.cupo(j, l), c = V.ciudad(j, l), s = V.saldo(j), T = TIPO.me, id = [l, 'me', tn].join(':'), v = !!V.OFICIO[c.of].v, y = R(), z = R(); if (u.n && !this.hechas[id] && !this.L.some((t) => t.l === l && t.k === 'me')) { const base = v ? Math.max(0, s.prod - s.dem) * (0.4 + 0.4 * y) : s.dem * (0.25 + 0.35 * y), q = redondo(Math.max(T.min, Math.min(base, u.t, c.pop * 0.03))), p = v ? T.pv * (0.85 + 0.4 * z) * (0.85 + rel / 333) : T.p * (0.7 - 0.2 * z) * (1.15 - rel / 333); if (q <= u.t) out.push({ id, l, k: 'me', v, q, p, hasta: (tn + 1) * TURNO - this.dia(j) }); } } /* mercancía: hasta lo que quepa por las vías que los unen */
      return out;
    },
    aceptar(j, id) { const [l, kk] = id.split(':'), o = this.ofertas(j, l).find((q) => q.id === id); if (!o || !this.salida(j, l, kk === 'me')) return false; this.hechas[id] = 1; const tn = Math.floor(this.dia(j) / TURNO); for (const k in this.hechas) if (+k.split(':')[2] < tn) delete this.hechas[k]; this.L.push({ l, k: o.k, v: o.v, q: o.q, p: o.p, fin: j.sim.fecha + DIAS * 200, a: true, f: 0 }); j.aviso('🤝 Trato con ' + this.nombre(l) + ' por ' + DIAS + ' días'); return true; },
    /* romper un trato antes de tiempo cuesta dos días de su valor y relación */
    romper(j, i) { const t = this.L[i]; if (!t) return; this.L.splice(i, 1); j.sim.gasto(this.multa(t)); this.rel[t.l] = Math.max(0, this.rel[t.l] - 12); j.aviso('Trato roto con ' + this.nombre(t.l) + ': pagas Ⓥ ' + V3.fmtNum(Math.round(this.multa(t)))); },
    multa(t) { return t.q * t.p * 2; },
    /* mete en las redes lo comprado y saca lo vendido (solo de lo que sobra). S = Servicios, get(c) = red de una componente */
    aplicar(S, CS, get, r) {
      const j = S.j, sm = j.sim, dd = this._f == null ? 0 : V3.clamp((sm.fecha - this._f) / 200, 0, 1); this._f = sm.fecha; let ing = 0, gasto = 0; r.tratos = this.res = { ing: 0, gasto: 0 }; r.me = V3.Vecindad.saldo(j); if (!this.L.length) return;
      const listo = !j.vecinos || j.vecinos.con.length || j.vecinos.t < 10; /* las conexiones se buscan unos segundos después de cargar */
      let mayor = null; for (const [c, o] of CS) if (!mayor || o.en.dem > mayor[1]) mayor = [c, o.en.dem];
      const red = (t) => { const s = this.salida(j, t.l); let c = s ? S._compDe(s.x, s.z, null) : -2; if (c === -2 && mayor) c = mayor[0]; return get(c); };
      for (const t of this.L) { t.sirve = 0; t.sin = listo && !this.salida(j, t.l, t.k === 'me'); if (t.sin) continue; if (t.v) continue; if (global(t.k)) r[t.k].prod += t.q; else { red(t)[t.k].prod += t.q; r[t.k].prod += t.q; } t.sirve = t.q; gasto += t.q * t.p; }
      for (const t of this.L) { if (!t.v || t.sin) continue; const o = global(t.k) ? r[t.k] : red(t)[t.k], n = Math.max(0, Math.min(t.q, o.prod - o.dem)); o.dem += n; if (!global(t.k)) r[t.k].dem += n; t.sirve = n; ing += n * t.p; }
      this.res.ing = ing; this.res.gasto = gasto; if (listo) this._plazos(j, dd);
    },
    _plazos(j, dd) {
      if (!dd) return; const f = j.sim.fecha;
      this.L = this.L.filter((t) => {
        const cumple = t.sirve >= t.q * 0.95; if (!cumple && (t.v || t.sin)) { t.f = (t.f || 0) + dd; this.rel[t.l] = Math.max(0, this.rel[t.l] - 3 * dd); if (t.f > 3) { const m = t.v ? this.multa(t) : 0; j.sim.gasto(m); this.rel[t.l] = Math.max(0, this.rel[t.l] - 10); j.aviso('💔 ' + this.nombre(t.l) + ' anula el trato: ' + (t.sin ? 'ya no hay carretera hasta allí' : 'no entregaste lo prometido') + (m ? ' (multa Ⓥ ' + V3.fmtNum(Math.round(m)) + ')' : '')); return false; } }
        else { t.f = Math.max(0, (t.f || 0) - dd * 0.5); this.rel[t.l] = Math.min(100, this.rel[t.l] + 0.4 * dd); }
        if (f < t.fin) return true; if (t.a) { t.fin += DIAS * 200; return true; } j.aviso('Terminó el trato con ' + this.nombre(t.l) + ' (' + TIPO[t.k].n + ')'); return false;
      });
    },
    problemas(j) { const P = []; for (const t of this.L) if (t.f > 0.05 && (t.v || t.sin) && t.sirve < t.q * 0.95) { const s = this.salida(j, t.l); P.push({ ic: '🤝', t: 'No cumples el trato con ' + this.nombre(t.l) + ': ' + (t.sin ? 'falta la carretera' : 'falta ' + TIPO[t.k].n), g: t.f > 1.5 ? 2 : 1, x: s ? s.x : undefined, z: s ? s.z : undefined }); } return P; },
  };
  Tratos.reset(); V3.Guardado.registrar('tr', V3.Tratos = Tratos);
})();
