/* Vallesol v3 — ciudades vecinas simuladas: a cada lado del mapa hay una ciudad (la guardada del jugador si existe; si no, una supuesta con nombre, tamaño y oficio propios).
   Cada calle, autopista o vía de tren que sale del mapa tiene un cupo diario de mercancía y de viajeros. Por ahí pasan los tratos de mercancía (tratos.js),
   la gente que va y viene a trabajar y los visitantes; los camiones y trenes de carga que se ven salen de esos mismos números. */
(function () {
  'use strict';
  const V3 = window.V3, KS = ['N', 'E', 'S', 'O'], cl = (v, a, b) => Math.max(a, Math.min(b, v));
  /* v = compra mercancía (la vende el jugador) */
  const OFICIO = { industrial: { ic: '🏭', v: 0, tr: 0.05 }, agrícola: { ic: '🌾', v: 0, tr: 0.03 }, comercial: { ic: '🛍️', v: 1, tr: 0.05 }, turística: { ic: '🏖️', v: 1, tr: 0.03 }, 'de oficinas': { ic: '🏢', v: 1, tr: 0.07 } };
  /* cupo por carril y día: [toneladas, viajeros] */
  const CUPO = { via: [40, 300], auto: [150, 900], rail: [300, 1250] };
  const Vec = {
    OFICIO, con: {}, ini: 0, res: null, cam: {},
    reset() { this.con = {}; this.ini = 0; this.res = null; this.cam = {}; this._c = {}; this._cerrar(); },
    toSave() { return Object.keys(this.con).length ? this.con : undefined; },
    fromSave(d) { this.reset(); if (d && typeof d === 'object') { this.ini = 1; for (const k of KS) if (Number.isFinite(d[k])) this.con[k] = d[k]; } },
    /* la ciudad de ese lado: siempre la misma para la misma región y parcela; crece despacio y más si se comercia con ella */
    ciudad(j, l) {
      const k = [j.reg.seed, j.sx, j.sy, j.k || 1, l].join(':'); let c = this._c[k]; if (!c) {
        const q = V3.Tratos.LADO[l], n = j.k || 1, x = q[1] > 0 ? j.sx + n : j.sx + q[1], y = q[2] > 0 ? j.sy + n : j.sy + q[2], R = V3.rng(((j.reg.seed | 0) * 131 + x * 7919 + y * 104729 + 77) >>> 0), B = (V3.Nombres.BAR[j.reg.estilo] || V3.Nombres.BAR.norte), a = B.a[(R() * B.a.length) | 0].replace(/_/g, ' '), of = Object.keys(OFICIO)[(R() * 5) | 0]; c = this._c[k] = { n: a, pop: Math.round((6 + 60 * R() * R()) * 10) * 100, of };
      }
      const real = V3.Tratos.nom[l], dias = Math.max(0, j.sim.fecha) / 200; return { n: real || c.n, pop: Math.round(c.pop * (1 + Math.min(1.5, dias * 0.0008 + (this.con[l] > 0 ? this.con[l] / 200000 : 0)))), of: c.of, ic: OFICIO[c.of].ic, real: !!real };
    },
    cupo(j, l) { const o = { t: 0, p: 0, tr: 0, ta: 0, n: 0 }; for (const c of (j.vecinos && j.vecinos.con) || []) { if (c.l !== l) continue; const u = CUPO[c.cls], k = c.cls === 'rail' ? 2 : c.carriles || 2; o.n++; o.t += u[0] * k; o.p += u[1] * k; if (c.cls === 'rail') o.tr += u[0] * k; else o.ta += u[0] * k; } return o; },
    /* mercancía de la ciudad: la fabrica la industria y la gastan los comercios y la gente (t al día) */
    saldo(j) { const S = j.sim.stock || { 2: [0, 0, 0], 3: [0, 0, 0] }, s = (a) => a[0] + a[1] + a[2]; return { prod: s(S[3]) * 0.35, dem: s(S[2]) * 0.15 + (j.sim.pop || 0) * 0.015 }; },
    usado(l) { let t = 0; for (const o of V3.Tratos.L) if (o.l === l && o.k === 'me' && !o.sin) t += o.q; return t; },
    /* cuentas del día: trabajadores y visitantes por lado, según cupo y tamaño del vecino */
    calcular(j) {
      const P = j.sim.pop || 0, propios = (j.sim.empleos || 0) - (j.sim.empExt || 0), falta = Math.max(0, P * 0.45 - propios), sobra = Math.max(0, propios - P * 0.45), L = {}, act = KS.filter((l) => this.cupo(j, l).n), tot = { salen: 0, entran: 0, vis: 0, pop: 0 }; let peso = 0; for (const l of act) peso += Math.min(this.ciudad(j, l).pop * 0.06, this.cupo(j, l).p * 0.4);
      for (const l of act) { const c = this.ciudad(j, l), u = this.cupo(j, l), pl = Math.min(c.pop * 0.06, u.p * 0.4), w = peso ? pl / peso : 0, o = (L[l] = { c, u, salen: Math.min(pl, falta * 0.6 * w), entran: Math.min(pl, sobra * 0.7 * w), vis: P < 200 ? 0 : Math.min(u.p * 0.3, c.pop * 0.012 * Math.min(1, P / 5000)), sale: 0, entra: 0 }); for (const t of V3.Tratos.L) if (t.l === l && t.k === 'me') o[t.v ? 'sale' : 'entra'] += t.sirve || 0; tot.salen += o.salen; tot.entran += o.entran; tot.vis += o.vis; tot.pop += c.pop; this.con[l] = (this.con[l] || 1) + (o.sale + o.entra) * 0.02; }
      const s = this.saldo(j); let ve = 0, co = 0; for (const l of act) { ve += L[l].sale; co += L[l].entra; } this.res = { L, tot, ing: tot.vis * 1.6 + tot.entran * 0.3, vende: ve, compra: co, kC: s.dem > 1 ? cl(co / s.dem, 0, 1) : 0, kI: s.prod > 1 ? cl(ve / s.prod, 0, 1) : 0 }; return this.res;
    },
    /* demanda extra por comerciar: tiendas mejor surtidas, fábricas con a quién venderle */
    dem(z) { const r = this.res; return !r ? 0 : z === 2 ? 0.12 * r.kC : z === 3 ? 0.14 * r.kI : 0; },
    /* al unir por primera vez el mapa con un vecino se abre la tarjeta con lo que ofrece */
    mira(j) {
      const v = j.vecinos; if (!v || !v.con) return; const L = [...new Set(v.con.map((c) => c.l))]; if (!this.ini) { this.ini = 1; for (const l of L) this.con[l] = 1; if (L.length && (j.sim.pop || 0) < 1) j.aviso('🤝 Tu mapa ya conecta con ' + L.map((l) => this.ciudad(j, l).n).join(', ') + ': puedes hacer tratos en ⚖ Gobierno → Vecinos'); return; }
      for (const l of L) if (!this.con[l]) { this.con[l] = 1; this._tarjeta(j, l); return; }
    },
    _cerrar() { const e = document.getElementById('vecNuevo'); if (e) e.remove(); },
    _tarjeta(j, l) {
      this._cerrar(); const c = this.ciudad(j, l), u = this.cupo(j, l), X = V3.Tratos, F = (n) => V3.fmtNum(Math.round(n)), e = document.createElement('div'); e.id = 'vecNuevo'; const O = X.ofertas(j, l).sort((a, b) => (b.k === 'me') - (a.k === 'me')).slice(0, 4);
      e.innerHTML = `<button class="x" aria-label="Cerrar">×</button><h3>🤝 Conectaste con ${c.n}</h3><p>${c.ic} Ciudad ${c.of} de ${F(c.pop)} habitantes, al ${X.LADO[l][0].toLowerCase()}. Por aquí caben ${F(u.t)} t de mercancía y ${F(u.p)} viajeros al día.</p>${O.map((o) => `<div class="vnO"><span>${X.TIPO[o.k].ic} ${o.v ? X.TIPO[o.k].ven : X.TIPO[o.k].com}<small>${F(o.q)} ${X.TIPO[o.k].u} al día</small></span><b>${o.v ? '+' : '−'}Ⓥ ${F(o.q * o.p)}</b><button class="btn" data-of="${o.id}">Aceptar</button></div>`).join('') || '<p>Hoy no ofrecen nada: vuelve en unos días.</p>'}<button class="btn" data-ver="1">Ver todos los vecinos</button>`;
      document.body.appendChild(e); e.querySelector('.x').onclick = () => this._cerrar(); e.querySelector('[data-ver]').onclick = () => { this._cerrar(); V3.Gob.abrir(j, 'vecinos'); }; e.querySelectorAll('[data-of]').forEach((b) => { b.onclick = () => { if (X.aceptar(j, b.dataset.of)) { b.textContent = '✓'; b.disabled = true; } }; });
    },
    linea(j, l) { const c = this.ciudad(j, l), r = this.res && this.res.L[l], u = this.cupo(j, l), F = (n) => V3.fmtNum(Math.round(n)); return `<small>${c.ic} ${F(c.pop)} hab. · ciudad ${c.of}</small>` + (u.n ? `<small>📦 ${F(this.usado(l))} de ${F(u.t)} t al día${r ? ` · 👷 ${F(r.salen)} van a trabajar allá y ${F(r.entran)} vienen · 🧳 ${F(r.vis)} visitantes` : ''}</small>` : ''); },
    /* ---------- lo que se ve: camiones y trenes de los tratos ---------- */
    ladoDe(x, z) { const S = V3.CFG.SZ, d = { O: x, E: S - x, N: z, S: S - z }; return KS.reduce((a, b) => (d[b] < d[a] ? b : a)); },
    /* parte de los autos que son camiones de mercancía en una salida; dir > 0 se van, < 0 llegan */
    camiones(x, z, dir) { const r = this.res && this.res.L[this.ladoDe(x, z)]; if (!r || !r.u.ta) return 0; const t = (dir > 0 ? r.sale : r.entra) * r.u.ta / r.u.t; return t > 0 ? cl(0.12 + t / 900, 0, 0.45) : 0; },
    nombreDe(x, z) { const j = window.vallesol; return this.ciudad(j, this.ladoDe(x, z)).n; },
    /* toneladas al día por tren, para que pasen más trenes de carga */
    tren() { let t = 0; if (this.res) for (const l in this.res.L) { const o = this.res.L[l]; if (o.u.tr) t += (o.sale + o.entra) * o.u.tr / o.u.t; } return t; },
  };
  Vec.reset(); V3.Guardado.registrar('vd', V3.Vecindad = Vec);
})();
