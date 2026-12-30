/* Valletrópolis v3 — conexión con el exterior. Una calle «conectada» es la que, por otras calles o autopistas, llega a una salida del mapa
   (vecinos.js), a una esVia de la región o a un aeropuerto de la ciudad. Solo ahí hay tráfico, se zonifica y se crece; los lotes sin conexión
   quedan aislados: baja la demanda y la felicidad (por fases según los días), y no les llegan policía, bomberos ni salud.
   También da el regalo inicial: una parcela sin ninguna conexión recibe un aeropuerto regional y abre autopistas, tren y ferri desde el principio. */
(function () {
  'use strict';
  const V3 = window.V3, FASE = [0, 3, 8, 15], DIAS = [0, 3, 10]; /* felicidad perdida por fase; días de aislamiento (de 200 s) que abren la fase 2 y la 3 */
  const esVia = (c) => c.cls === 'via' || c.cls === 'auto';
  const C = (V3.Conexion = {
    abre: [], dado: 0, nuevo: false, ok: new Set(), v: -1, nAnclas: 0, frac: 0, fase: 0, f0: null, _t: 99, _n: 0, _txt: '',
    reset() { this.abre = []; this.dado = 0; this.nuevo = false; this.ok = new Set(); this.v = -1; this.nAnclas = 0; this.frac = 0; this.fase = 0; this.f0 = null; this._t = 99; this._n = 0; this._txt = ''; },
    toSave() { return this.dado || this.abre.length ? { a: this.abre, d: this.dado } : undefined; },
    fromSave(d) { this.reset(); if (d && typeof d === 'object') { this.abre = Array.isArray(d.a) ? d.a.filter((x) => typeof x === 'string') : []; this.dado = d.d ? 1 : 0; } },
    /* en un mapa importado, o al empezar una ciudad sin ninguna salida y con menos de 200 habitantes, todo cuenta como conectado (así se puede arrancar) */
    libre(j) { return !!j.red || (!this.nAnclas && !((j.sim && j.sim.pop) >= 200)); },
    ch(j, ch) { return this.libre(j) || this.ok.has(ch.id); },
    punto(j, x, z) { if (this.libre(j)) return true; const c = j.calles.cercano(x, z, 90, esVia); return !!c && this.ok.has(c.ch.id); },
    lote(j, l) { if (this.libre(j)) return true; if (!l._cn || l._cn.v !== this.v) l._cn = { v: this.v, ok: this.punto(j, l.cx, l.cz) }; return l._cn.ok; },
    parcela(j, p) { if (this.libre(j)) return true; if (!p._cn || p._cn.v !== this.v) p._cn = { v: this.v, ok: this.punto(j, p.cx, p.cz) }; return p._cn.ok; },
    /* cuánta demanda se pierde por el aislamiento (0-0,8) */
    penal() { return 0.8 * this.frac; },
    felicidad(add) { const v = FASE[this.fase] * Math.min(1, this.frac * 2); if (v) add('Ciudad aislada', -v); },
    /* ¿tiene el jugador esta ficha abierta por el regalo inicial? */
    abierta(id) { return this.abre.includes(id); },
    recalcular(j) {
      const K = j.calles, cs = K.chains.filter((c) => c.pts && c.pts.length > 1 && esVia(c)), par = new Map();
      const raiz = (a) => { if (!par.has(a)) par.set(a, a); while (par.get(a) !== a) { par.set(a, par.get(par.get(a))); a = par.get(a); } return a; }, une = (a, b) => par.set(raiz(a), raiz(b));
      for (const c of cs) une(c.na, c.nb);
      const anclas = new Set(); let n = 0;
      const sal = (j.vecinos && j.vecinos.con) || [];
      for (const e of sal) { if (e.cls === 'rail') continue; for (const c of cs) { const a = c.pts[0], b = c.pts[c.pts.length - 1]; if (Math.hypot(a.x - e.x, a.z - e.z) < 30 || Math.hypot(b.x - e.x, b.z - e.z) < 30) { anclas.add(raiz(c.na)); n++; break; } } }
      for (const it of j.servicios.items) if ((it.id === 'aeropuerto' || it.id === 'aerodromo')) { const c = K.cercano(it.x, it.z, 90, esVia); if (c) { anclas.add(raiz(c.ch.na)); n++; } }
      /* una estación de tren sobre una vía férrea que sale del mapa también es una salida: la calle más cercana (a menos de 90 m) queda conectada */
      { const SZ = V3.CFG.SZ, B = 14, fuera = (q) => q.x < B || q.z < B || q.x > SZ - B || q.z > SZ - B, T = j.transporte, ests = [];
        for (const l of (T && T.lineas) || []) if (l.tipo === 'tren') for (const q of l.paradas || []) ests.push(q);
        for (const q of (T && T.ps) || []) if ((q.tipo || q.t) === 'tren') ests.push(q); /* estaciones sueltas, sin línea */
        const rieles = ests.length ? K.chains.filter((c) => c.cls === 'rail' && c.pts && c.pts.length > 1 && (fuera(c.pts[0]) || fuera(c.pts[c.pts.length - 1]))) : [];
        const dSeg = (q, a, b) => { const vx = b.x - a.x, vz = b.z - a.z, L = vx * vx + vz * vz || 1, t = Math.max(0, Math.min(1, ((q.x - a.x) * vx + (q.z - a.z) * vz) / L)); return Math.hypot(q.x - a.x - t * vx, q.z - a.z - t * vz); };
        for (const q of ests) { if (!rieles.some((c) => { for (let i = 1; i < c.pts.length; i++) if (dSeg(q, c.pts[i - 1], c.pts[i]) < 30) return true; return false; })) continue; const c = K.cercano(q.x, q.z, 90, esVia); if (c) { anclas.add(raiz(c.ch.na)); n++; } } }
      this.ok = new Set(cs.filter((c) => anclas.has(raiz(c.na))).map((c) => c.id)); this.nAnclas = n; this.v = K.version + '/' + j.servicios.items.length + '/' + sal.length + '/' + (j.transporte ? j.transporte.n : 0);
    },
    /* cada pocos segundos: recalcula la red, mide qué parte de la ciudad queda aislada y avisa */
    update(j, dt) {
      this._t += dt; if (this._t < 2 || !j.calles || !j.servicios || !j.edificios || !j.sim) return; this._t = 0;
      const k = j.calles.version + '/' + j.servicios.items.length + '/' + ((j.vecinos && j.vecinos.con) || []).length + '/' + (j.transporte ? j.transporte.n : 0); if (k !== this.v) this.recalcular(j);
      if (this.nuevo && j.vecinos && j.vecinos.t < 99) { this.nuevo = false; this._regalo(j); }
      let w = 0, ai = 0; for (const l of j.edificios.lotes.values()) { if (!l.info || (l.estado !== 'listo' && l.estado !== 'abandonado')) continue; const q = (l.info.pop || 0) + 0.5 * (l.info.emp || 0) + 1; w += q; if (!this.lote(j, l)) ai += q; }
      const frac = w ? ai / w : 0, hoy = j.sim.fecha; this.frac = frac;
      if (frac > 0.04) { if (this.f0 == null) this.f0 = hoy; } else if (frac < 0.01) this.f0 = null;
      const dias = this.f0 == null ? 0 : (hoy - this.f0) / 200, fase = this.f0 == null ? 0 : dias >= DIAS[2] ? 3 : dias >= DIAS[1] ? 2 : 1, ant = this.fase; this.fase = fase;
      if (fase && fase !== ant) j.aviso(['', 'Ciudad aislada: ' + Math.round(frac * 100) + ' % de los edificios sin conexión. Une tus calles a una carretera o a un aeropuerto.', 'Sigue el aislamiento: bajan la demanda y la felicidad.', 'Crisis por aislamiento: la gente empieza a quejarse y a irse.'][fase]);
      else if (!fase && ant) j.aviso('Ciudad reconectada: la demanda y la felicidad se recuperan.');
    },
    _regalo(j) {
      if (this.dado || this.nAnclas || j.red) return; this.dado = 1; let mar = false; { const S = V3.CFG.SZ, W = V3.CFG.WL; for (let a = 1; a < 6 && !mar; a++) for (let b = 1; b < 6; b++) if (j.mundo.heightAt(S * a / 6, S * b / 6) < W) { mar = true; break; } }
      this.abre = ['autopista', 'ic_diamante', 'rail', 'tren'].concat(mar ? ['ferry'] : []); V3.Premios.suma(j, 'aerodromo', 1);
      j.aviso('Sin conexión al exterior: te regalamos un aeródromo pequeño (en Premios) y abrimos autopistas, tren' + (mar ? ' y ferri' : '') + '. Conecta tus calles para que la ciudad crezca.');
    },
  });
  V3.Guardado.registrar('cn', C);
})();
