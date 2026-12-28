/* Vallesol v3 — alcance de los servicios medido en tiempo: cuánto tarda la patrulla, la ambulancia, el autobús o el vecino a pie en llegar por las calles de verdad.
   Cada tramo se recorre a la velocidad que permite su límite, su estado y su tráfico; una avenida lleva más lejos que un callejón y un atasco encoge la zona cubierta.
   La plaza se reparte por cercanía: un servicio lleno sigue atendiendo a los de al lado y deja fuera a los más lejanos. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, S = V3.Servicios, cl = (v, a, b) => Math.max(a, Math.min(b, v)), TR = 16;
  /* modo de viaje por tipo de cobertura; un servicio puede tener el suyo en MIN */
  const MODO = { pol: 'em', bom: 'em', par: 'pie', ref: 'pie', net: 'red', cal: 'red' }, NOM = { em: 'con sirena', auto: 'en vehículo', pie: 'a pie', red: 'por su red' };
  /* minutos de cada servicio (en 'red', metros); lo que no está aquí sale de su radio básico */
  const MIN = { primaria: ['pie', 13], secundaria: ['auto', 7], universidad: ['auto', 14], campusLibre: ['auto', 10], uasd: ['auto', 25], consultorio: ['pie', 12], clinica: ['auto', 7], hospital: ['em', 10], policia: ['em', 4], bomberos: ['em', 4], taller: ['auto', 14], ayuntamiento: ['auto', 15] };
  const PIE = 1.3, BASE = { em: 10.4, auto: 7.6, pie: PIE, red: 10 }; /* m/s en una calle normal sin tráfico, contando cruces y curvas */
  const modo = (d) => (MIN[d.id] ? MIN[d.id][0] : MODO[d.cob] || 'auto');
  const minutos = (d) => (MIN[d.id] ? MIN[d.id][1] : modo(d) === 'red' ? d.r * 4 : modo(d) === 'pie' ? d.r / 16.5 : modo(d) === 'em' ? d.r / 45 : d.r / 28);
  /* lo que añaden módulos y vehículos (r, en metros básicos) */
  const extra = (d, r) => { const m = modo(d); return m === 'red' ? r * 4 : m === 'pie' ? r / 15 : r / 60; };
  const seg = (d, m) => (modo(d) === 'red' ? m / BASE.red : m * 60);
  const uno = (v) => (v < 10 ? (Math.round(v * 10) / 10).toString().replace('.', ',') : String(Math.round(v)));
  const texto = (d, m) => { const k = modo(d); if (m == null) m = minutos(d); return k === 'red' ? (m >= 1000 ? uno(m / 1000) + ' km' : Math.round(m / 10) * 10 + ' m') + ' por la calle' : uno(m) + ' min ' + NOM[k]; };
  const lejos = (d, m) => { const x = seg(d, m == null ? minutos(d) : m) * BASE[modo(d)]; return x >= 1000 ? uno(x / 1000) + ' km' : Math.round(x / 10) * 10 + ' m'; };

  /* ---------- la red reducida a cruces: así una ciudad enorme se recorre en un momento ---------- */
  function red(G) {
    if (G.cn) return G; const n = G.pt.length; G.cn = new Int32Array(n).fill(-1); G.np = new Float32Array(n); G.ct = []; G.ja = new Map(); const ja = (a, b, c) => { let l = G.ja.get(a); if (!l) G.ja.set(a, l = []); l.push(b, c); };
    G.chs.forEach((ch, c) => { const ix = G.ids.get(ch.id), a = ix[0], b = ix[ix.length - 1]; let s = 0; for (let i = 1; i < ix.length; i++) { s += Math.hypot(ch.pts[i].x - ch.pts[i - 1].x, ch.pts[i].z - ch.pts[i - 1].z); if (i < ix.length - 1) { G.cn[ix[i]] = c; G.np[ix[i]] = s; } } G.ct.push({ ch, ix, a, b, L: s + 0.01, q: carga(ch) }); ja(a, b, c); ja(b, a, c); }); return G;
  }
  const carga = (ch) => Math.round(Math.min(1.5, ch._rat || 0) * 4) / 4;
  function vel(m, t) {
    if (m === 'pie') return PIE; if (m === 'red') return BASE.red; const ch = t.ch, q = t.q, lim = (ch.vl || V3.Calzada.nominal(ch)) / 3.6 * (1 - 0.35 * V3.Calzada.mal(ch));
    return m === 'em' ? lim * 0.75 / (1 + 0.25 * q * q) : lim * 0.55 / (1 + 0.8 * q * q * q); /* la sirena se abre paso; los demás esperan en el atasco */
  }

  class Alcance {
    constructor(G, e, R, m) {
      this.G = red(G); this.R = R; this.m = m; this.jt = new Map(); this.c0 = G.cn[e.n]; this.p0 = G.np[e.n]; this.t0 = Math.max(0, e.d - 8) / (m === 'pie' ? PIE : m === 'red' ? 10 : 5); this.v = new Map();
      const jt = this.jt, h = [], push = (t, n) => { if (t > R || t >= (jt.has(n) ? jt.get(n) : 1e9)) return; jt.set(n, t); h.push([t, n]); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } };
      const pop = () => { const t = h[0], l = h.pop(); if (h.length) { h[0] = l; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let q = i; if (a < h.length && h[a][0] < h[q][0]) q = a; if (b < h.length && h[b][0] < h[q][0]) q = b; if (q === i) break; [h[q], h[i]] = [h[i], h[q]]; i = q; } } return t; };
      if (this.c0 < 0) push(this.t0, e.n); else { const c = G.ct[this.c0], v = this._v(this.c0); push(this.t0 + this.p0 / v, c.a); push(this.t0 + (c.L - this.p0) / v, c.b); }
      while (h.length) { const [t, n] = pop(); if (t > jt.get(n)) continue; const l = G.ja.get(n); if (l) for (let i = 0; i < l.length; i += 2) push(t + G.ct[l[i + 1]].L / this._v(l[i + 1]), l[i]); }
    }
    _v(c) { let v = this.v.get(c); if (v === undefined) this.v.set(c, v = vel(this.m, this.G.ct[c])); return v; }
    /* segundos hasta un nodo de la red; Infinity si no se llega a tiempo */
    en(n) {
      const c = this.G.cn[n]; if (c < 0) { const t = this.jt.get(n); return t === undefined ? Infinity : t; } const k = this.G.ct[c], p = this.G.np[n], v = this._v(c), a = this.jt.get(k.a), b = this.jt.get(k.b); let t = Infinity;
      if (a !== undefined) t = a + p / v; if (b !== undefined) t = Math.min(t, b + (k.L - p) / v); if (c === this.c0) t = Math.min(t, this.t0 + Math.abs(p - this.p0) / v); return t <= this.R ? t : Infinity;
    }
    has(n) { return this.en(n) < Infinity; }
    /* puntos alcanzados, uno cada `paso` metros: f(nodo, segundos) */
    cada(paso, f) { for (let c = 0; c < this.G.ct.length; c++) { const k = this.G.ct[c]; if (c !== this.c0 && !this.jt.has(k.a) && !this.jt.has(k.b)) continue; let u = -1e9; for (let i = 0; i < k.ix.length; i++) { const n = k.ix[i], p = i === 0 ? 0 : i === k.ix.length - 1 ? k.L : this.G.np[n]; if (p - u < paso && i < k.ix.length - 1) continue; u = p; const t = this.en(n); if (t < Infinity) f(n, t); } } }
    nodos(tope) { const o = []; this.cada(20, (n, t) => { if (!(t > tope)) o.push(n); }); return o; }
  }

  Object.assign(S.prototype, {
    /* minutos (o metros de red) con módulos y vehículos incluidos */
    minDe(it) { return (it.pk ? extraParque(it) : minutos(it.def)) + extra(it.def, this.mod(it).r); },
    _R(it) { return seg(it.def, this.minDe(it)) * (it.dis && V3.Distr.de(this.j, it) ? V3.Distr.LEJOS : 1); },
    /* servicio pleno en el primer tercio del tiempo y de ahí baja hasta el borde */
    _caida(t, R) { return cl(1.5 * (1 - t / R), 0, 1); },
    _alcance(it) { const G = this._grafo(); if (it._d) return it._d; if (it._d === false) return null; const e = this._nodoDe(it.x, it.z); return (it._d = e ? new Alcance(G, e, this._R(it), modo(it.def)) : false) || null; },
    /* fracción del tiempo máximo que se tarda en llegar a un punto: 0 al lado, 1 en el borde, más de 1 = no llega */
    _tarda(it, x, z, l) {
      if (it.dis) { const dz = V3.Distr.de(this.j, it); if (dz && this.j.ambiente.distritoEn(x, z) !== dz) return 9; } /* asignado a un distrito: no sale de él */
      const a = this._alcance(it), R = this._R(it), m = modo(it.def); if (!a) return Math.hypot(it.x - x, it.z - z) * 1.35 / BASE[m] / R * 2; /* sin calle: campo a través */
      let cn; if (l) { if (!l._cn || l._cn.v !== this.G.v) l._cn = { v: this.G.v, e: this._nodoDe(x, z) }; cn = l._cn.e; } else cn = this._nodoDe(x, z);
      return cn ? (a.en(cn.n) + Math.max(0, cn.d - 8) / (m === 'red' ? 10 : m === 'pie' ? PIE : 5)) / R : 9;
    },
    _llega(it, x, z, l) { return this._caida(this._tarda(it, x, z, l), 1) * this._plaza(it, this._tarda(it, x, z, l)); },
    /* parte de los vecinos a esa distancia que caben en el servicio: primero los de cerca */
    _plaza(it, t) { return it._f ? it._f[Math.min(TR - 1, (t * TR) | 0)] : 1; },
    _cuenta(it) { it._us = 0; it._h = it._h ? it._h.fill(0) : new Float64Array(TR); },
    _suma(it, t, dm) { it._us += dm; it._h[Math.min(TR - 1, (t * TR) | 0)] += dm; },
    _reparte(it, cap) { if (!it._f) it._f = new Float64Array(TR); let q = cap; for (let i = 0; i < TR; i++) { const h = it._h[i]; it._f[i] = h > 0 ? cl(q / h, 0, 1) : q > 0 ? 1 : 0; q = Math.max(0, q - h); } },
    /* lo que no cabe en un servicio lleno lo atiende otro que también llegue y tenga sitio */
    _desvia(sv, W, L, dem) {
      const ll = sv.filter((s) => s._us > s.cap), li = new Set(sv.filter((s) => s._us < s.cap * 0.98)); if (!ll.length || !li.size) return;
      L.forEach((l, n) => { const ws = W[n]; if (ws.length < 2) return; let tw = 0, fr = 0, so = 0; for (const q of ws) { const w = q[1] * q[1]; tw += w; if (li.has(q[0])) fr += w; } if (!fr) return; const dm = dem(l.info) || 0;
        for (const q of ws) if (!li.has(q[0])) { const o = dm * q[1] * q[1] / tw * (1 - this._plaza(q[0], q[2])); so += o; q[0]._us -= o; } if (so > 0) for (const q of ws) if (li.has(q[0])) this._suma(q[0], q[2], so * q[1] * q[1] / fr); });
      for (const s of sv) { s.usado = s._us; s.sat = s._us > 0 ? Math.min(1, s.cap / s._us) : 1; if (li.has(s)) this._reparte(s, s.cap); }
    },
    /* el tráfico cambia los tiempos: se repasa de vez en cuando y solo si se nota */
    _fluidez() {
      const G = red(this._grafo()), a = performance.now(); if (this._tf && a - this._tf < 45000 && this._tg === G) return this.traV || 0; if (this._tg === G || !this._tf) { let n = 0; for (const c of G.ct) if (Math.abs(carga(c.ch) - c.q) > 0.2) n++; if (n > Math.max(2, G.ct.length * 0.05)) { for (const c of G.ct) c.q = carga(c.ch); for (const it of this.items) it._d = undefined; this.traV = (this.traV || 0) + 1; } } this._tf = a; this._tg = G; return this.traV || 0;
    },
    /* alcance de un sitio donde aún no hay nada (vista previa) */
    alcanceEn(x, z, def) { const G = this._grafo(), e = this._nodoDe(x, z); if (!e) return null; const k = def.id + ':' + G.v + ':' + (this.traV || 0) + ':' + e.n, u = this._ae; if (u && u.k === k) return u; const a = new Alcance(G, e, seg(def, minutos(def)), modo(def)); return (this._ae = { k, a, def }); },
    /* vecinos a los que llegaría, y los que hoy no tienen ese servicio */
    vecinosRed(x, z, def) {
      const u = this.alcanceEn(x, z, def); if (!u) return { tot: 0, sin: 0 }; if (u.r && performance.now() - u.t < 3000) return u.r; let tot = 0, sin = 0;
      for (const l of this.j.edificios.lotes.values()) { const p = l.info && l.info.pop; if (!p) continue; if (!l._cn || l._cn.v !== this.G.v) l._cn = { v: this.G.v, e: this._nodoDe(l.cx, l.cz) }; if (!l._cn.e || !u.a.has(l._cn.e.n)) continue; tot += p; if (!(l.srv && l.srv[def.cob] > 0.25)) sin += p; } u.t = performance.now(); return (u.r = { tot, sin });
    },
    /* calles pintadas por tiempo de llegada: verde enseguida, amarillo a medio camino, rojo en el borde */
    pintaTiempo(a) {
      if (this._tm && this._tm.a === a) { this._tm.visible = true; return; } this.quitaTiempo(); if (!a) return; const pos = [], col = [], idx = [], G = a.G;
      for (let c = 0; c < G.ct.length; c++) { const k = G.ct[c]; if (c !== a.c0 && !a.jt.has(k.a) && !a.jt.has(k.b)) continue; const P = k.ch.pts, w = (k.ch.hw || k.ch.tp.hw || 4) * 0.8; let ant = -1, s = 0, su = -1e9;
        for (let i = 0; i < P.length; i++) { const p = P[i]; if (i) s += Math.hypot(p.x - P[i - 1].x, p.z - P[i - 1].z); if (i && i < P.length - 1 && s - su < 7) continue; su = s; const t = a.en(k.ix[i]) / a.R; if (t > 1 || p.tunel) { ant = -1; continue; }
          const b = pos.length / 3, r = t < 0.33 ? 0.15 : Math.min(1, 0.15 + (t - 0.33) * 2.6), g = t < 0.66 ? 0.85 : 0.85 - (t - 0.66) * 1.9; pos.push(p.x - p.tz * w, p.y + 0.35, p.z + p.tx * w, p.x + p.tz * w, p.y + 0.35, p.z - p.tx * w); for (let q = 0; q < 2; q++) col.push(r, g, 0.12, 0.85); if (ant >= 0) idx.push(ant, b, b + 1, ant, b + 1, ant + 1); ant = b; } }
      if (!idx.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 4)); g.setIndex(idx);
      const me = this._tm = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, side: T.DoubleSide, fog: false })); me.a = a; me.renderOrder = 6; me.frustumCulled = false; this.j.scene.add(me);
    },
    quitaTiempo() { if (!this._tm) return; this.j.scene.remove(this._tm); this._tm.geometry.dispose(); this._tm.material.dispose(); this._tm = null; },
  });
  /* un parque dibujado a mano llega más lejos cuanto mejor es (it.def.r lo mide parques.js) */
  const extraParque = (it) => (it.def.campus ? it.def.r / 28 : it.def.r / 16.5);
  V3.Alcance = { MIN, NOM, modo, minutos, extra, texto, lejos, vel, carga, desde: (S0, x, z, R, m) => { const G = S0._grafo(), e = S0._nodoDe(x, z); return e ? new Alcance(G, e, R, m || 'em') : null; } };
})();
