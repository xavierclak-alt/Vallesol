/* Vallesol v3 — estado y normas de las calles: desgaste por el tráfico, talleres que las reparan, accidentes con policía y ambulancia,
   límites de velocidad, carril exclusivo de autobús y peajes.
   Las normas y el desgaste viven en cada tramo (s.vl límite en km/h, s.cb carril bus, s.ds desgaste 0-1) y pasan a la cadena (ch.vl, ch.cb, ch.ds) al rehacer la red.
   Los peajes son puntos (calles.peajes) que se enganchan a la vía más cercana. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, F = (n) => V3.fmtNum(Math.round(n)), cl = V3.clamp, hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };
  const LIMITES = [30, 50, 70, 90, 110];
  const TARIFA = [null, { n: 'Barato', p: 0.03, s: 14 }, { n: 'Medio', p: 0.06, s: 32 }, { n: 'Caro', p: 0.11, s: 75 }]; /* Ⓥ por auto · segundos de viaje que "pesa" al elegir ruta */
  const HORAS = 9, PEAJE = 6000, MANT_PEAJE = 35, NORMA = 60, BUSM = 14; /* horas de hora punta que equivalen a un día · precio del pórtico · Ⓥ por cambiar un límite · Ⓥ por metro de carril bus */
  const ROTA = 0.35, K_ACC = 0.00014, CAP_CAMION = 420; /* desde este desgaste se nota · accidentes por auto-km · metros de calle rota que arregla un camión al día */

  V3.Servicios.registrar({ id: 'taller', cat: 'cl', n: 'Taller de calles', ic: '🚧', w: 40, d: 32, costo: 9000, mant: 85, r: 520, m: 'taller', desc: 'Sus camiones buscan los tramos más rotos y los reasfaltan. Más camiones, más metros al día.' });

  /* ---------- velocidad y capacidad de cada vía (las usan flujo.js, autos.js y transporte.js) ---------- */
  const nominal = (ch) => (ch.cls === 'auto' ? 100 : ch.tp.rampa ? 60 : ch.tipo === 'carretera' ? 80 : ch.tipo === 'callejon' ? 20 : ch.tp.carriles >= 4 ? 60 : 50);
  const fLim = (ch) => (ch.vl ? cl(ch.vl / nominal(ch), 0.4, 1.45) : 1), mal = (ch) => cl(((ch.ds || 0) - ROTA) / (1 - ROTA), 0, 1);
  V3.velVia = (ch) => (ch.tp.vel || 9) * (ch.tipo === 'carretera' ? 1.35 : 1) * fLim(ch) * (1 - 0.3 * mal(ch)) * (ch.acc ? 0.4 : 1);
  V3.capK = (ch) => (1 - 0.15 * mal(ch)) * (ch.acc ? 0.6 : 1);
  V3.ruidoVia = (ch) => Math.pow(fLim(ch), 1.3) * (1 + 0.25 * mal(ch));
  const puedeBus = (ch) => ch.cls === 'via' && !ch.rot && !ch.tp.rampa && ['carrilesF', 'carrilesB'].every((k) => (ch.tp[k] || []).length !== 1) && ch.tp.carriles >= 2 && (ch.tp.carriles >= 4 || ch.tp.unico);
  /* carriles que quedan para los autos cuando el de afuera es solo de buses */
  V3.sinBus = (ch, L) => { if (!ch.cb || L.length < 2) return L; const m = ch._lb || (ch._lb = new Map()); let r = m.get(L); if (!r) { const mx = Math.max(...L.map(Math.abs)); r = L.filter((c) => Math.abs(c) < mx - 0.01); m.set(L, r); } return r; };
  const nombre = (j, ch) => { for (const q of ch.segs) { const s = j.calles.segs.get(q); if (s && s.nom) return s.nom; } return ch.tp.nombre || 'Calle'; };
  const medio = (ch) => ch.pts[ch.pts.length >> 1], costoAsf = (ch) => Math.max(20, Math.round(ch.len * (ch.tp.costo || 12) * 0.35 * (ch.ds || 0)));

  /* ---------- letras y marcas sobre el asfalto ---------- */
  const CEL = { 30: 0, 50: 1, 70: 2, 90: 3, 110: 4, bus: 5, g1: 6, g2: 7, bache: 8, parche: 9, s30: 10, s50: 11, s70: 12, s90: 13, s110: 14 }; let _tex = null;
  function atlas() {
    if (_tex) return _tex; const cv = document.createElement('canvas'); cv.width = cv.height = 512; const g = cv.getContext('2d'), en = (c, f) => { g.save(); g.translate((c % 4) * 128, (c >> 2) * 128); g.beginPath(); g.rect(0, 0, 128, 128); g.clip(); f(); g.restore(); }; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (const v of LIMITES) { en(CEL[v], () => { g.strokeStyle = 'rgba(240,240,234,.95)'; g.lineWidth = 9; g.beginPath(); g.ellipse(64, 64, 52, 56, 0, 0, 7); g.stroke(); g.fillStyle = 'rgba(240,240,234,.95)'; g.font = 'bold ' + (v > 99 ? 46 : 60) + 'px sans-serif'; g.fillText(v, 64, 68); }); en(CEL['s' + v], () => { g.fillStyle = '#cf2b25'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.fillStyle = '#fbfbf7'; g.beginPath(); g.arc(64, 64, 46, 0, 7); g.fill(); g.fillStyle = '#17191c'; g.font = 'bold ' + (v > 99 ? 46 : 58) + 'px sans-serif'; g.fillText(v, 64, 68); }); }
    en(CEL.bus, () => { g.fillStyle = 'rgba(248,246,236,.95)'; g.font = 'bold 58px sans-serif'; g.save(); g.scale(1, 1.6); g.fillText('BUS', 64, 41); g.restore(); });
    let s = 7; const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
    for (const c of ['g1', 'g2']) en(CEL[c], () => { g.strokeStyle = 'rgba(22,23,25,.85)'; for (let k = 0; k < (c === 'g1' ? 5 : 9); k++) { g.lineWidth = 1.5 + r() * 2.5; let x = 12 + r() * 104, y = 8; g.beginPath(); g.moveTo(x, y); while (y < 120) { x = cl(x + (r() - 0.5) * 34, 6, 122); y += 8 + r() * 14; g.lineTo(x, y); if (r() < 0.3) { g.lineTo(x + (r() - 0.5) * 40, y + 6); g.moveTo(x, y); } } g.stroke(); } });
    en(CEL.bache, () => { const f = (k, c) => { g.fillStyle = c; g.beginPath(); for (let i = 0; i <= 14; i++) { const a = i / 14 * 6.2832, q = k * (0.8 + 0.2 * Math.sin(i * 2.3)); g.lineTo(64 + Math.cos(a) * q, 64 + Math.sin(a) * q * 0.85); } g.fill(); }; f(56, 'rgba(120,112,100,.75)'); f(46, 'rgba(38,36,34,.95)'); f(30, 'rgba(82,72,58,.95)'); });
    en(CEL.parche, () => { g.fillStyle = 'rgba(34,35,38,.82)'; g.fillRect(8, 12, 112, 104); g.strokeStyle = 'rgba(15,15,17,.9)'; g.lineWidth = 4; g.strokeRect(8, 12, 112, 104); });
    _tex = new T.CanvasTexture(cv); _tex.anisotropy = 4; if ('colorSpace' in _tex && T.SRGBColorSpace) _tex.colorSpace = T.SRGBColorSpace; return _tex;
  }
  /* ---------- piezas simples para pórticos, conos y señales ---------- */
  class Pieza {
    constructor() { this.p = []; this.c = []; }
    cara(a, b, c, d, k) { this.p.push(...a, ...b, ...c, ...a, ...c, ...d); for (let i = 0; i < 6; i++) this.c.push(k.r, k.g, k.b); return this; }
    tri(a, b, c, k) { this.p.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) this.c.push(k.r, k.g, k.b); return this; }
    /* prisma de base cualquiera (puntos [x, z] en sentido horario visto desde arriba); e = cuánto se estrecha arriba */
    prisma(P, y0, y1, col, e) { const k = new T.Color(col), n = P.length, cx = P.reduce((a, q) => a + q[0], 0) / n, cz = P.reduce((a, q) => a + q[1], 0) / n, w = e == null ? 1 : e, A = P.map((q) => [q[0], y0, q[1]]), B = P.map((q) => [cx + (q[0] - cx) * w, y1, cz + (q[1] - cz) * w]); for (let i = 0; i < n; i++) { const q = (i + 1) % n; this.cara(A[i], A[q], B[q], B[i], k); } for (let i = 1; i + 1 < n; i++) { this.tri(B[0], B[i], B[i + 1], k); this.tri(A[0], A[i + 1], A[i], k); } return this; }
    caja(x0, x1, y0, y1, z0, z1, col) { return this.prisma([[x0, z0], [x0, z1], [x1, z1], [x1, z0]], y0, y1, col); }
    cil(x, z, y0, y1, r, col, r1, n) { n = n || 10; const P = []; for (let i = 0; i < n; i++) { const a = -i / n * Math.PI * 2; P.push([x + Math.cos(a) * r, z + Math.sin(a) * r]); } return this.prisma(P, y0, y1, col, r1 == null ? 1 : r1 / r); }
    /* barra entre dos puntos cualesquiera */
    barra(a, b, r, col) { const k = new T.Color(col), d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), u = Math.abs(d.y) > 0.95 ? new T.Vector3(1, 0, 0) : new T.Vector3(0, 1, 0), s = new T.Vector3().crossVectors(d, u).normalize().multiplyScalar(r), t = new T.Vector3().crossVectors(s, d).normalize().multiplyScalar(r), q = (o, i, h) => [o[0] + s.x * i + t.x * h, o[1] + s.y * i + t.y * h, o[2] + s.z * i + t.z * h], E = [[1, 1], [-1, 1], [-1, -1], [1, -1]]; for (let i = 0; i < 4; i++) { const m = E[i], n = E[(i + 1) % 4]; this.cara(q(a, ...n), q(a, ...m), q(b, ...m), q(b, ...n), k); } return this; }
    geo() { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); return g; }
    malla(luz) { const m = new T.Mesh(this.geo(), luz ? mLuz : mCol); m.castShadow = !luz; m.receiveShadow = !luz; return m; }
  }
  const mCol = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), mLuz = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }); V3.Pieza = Pieza; V3.PiezaMat = [mCol, mLuz];
  const soltar = (g) => { if (!g) return; if (g.parent) g.parent.remove(g); g.traverse((o) => { if (o.geometry && !o.userData.comp) o.geometry.dispose(); }); };

  const Cal = {
    LIMITES, TARIFA, PEAJE, res: null, ev: [], hist: [], fecha: null, nominal, puedeBus, nombre, medio, mal, costoAsf,
    reset() { this.res = null; for (const e of this.ev) soltar(e.g); this.ev = []; this.hist = []; this.fecha = null; this.azar = 0; for (const k of ['gp', 'mm', 'mb', 'mh']) { soltar(this[k]); this[k] = null; } this._k = this._kp = this._kh = this._ks = ''; this._sig = 0; },
    toSave() { return this.hist.length ? { h: this.hist.map((a) => a.map((v) => Math.round(v * 100) / 100)) } : undefined; },
    fromSave(d) { this.hist = d && Array.isArray(d.h) ? d.h.filter((a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite)).slice(-10) : []; },

    /* ---------- normas ---------- */
    cambio(j) { j.calles.rv = (j.calles.rv | 0) + 1; if (j.trafico) for (const c of j.trafico.cars) if (c.st === 'ch') c.vmax = V3.velVia(c.ch) * c.vf; this._k = this._kp = ''; },
    /* engancha cada peaje a su vía; el que se quedó sin calle desaparece */
    enganchar(j) {
      const C = j.calles, k = C.version + ':' + (C.rv | 0) + ':' + (C.peajes || []).length; if (this._ks === k && this._kc === C) return; this._ks = k; this._kc = C; for (const ch of C.chains) ch.pj = 0;
      C.peajes = (C.peajes || []).filter((p) => { const c = C.cercano(p.x, p.z, 14, (ch) => (ch.cls === 'via' || ch.cls === 'auto') && ch.tp.carriles > 0); if (!c) return false; p.ch = c.ch; p.p = c.p; c.ch.pj = Math.max(c.ch.pj || 0, p.t); return true; });
    },
    via(j, x, z) { const c = j.calles.cercano(x, z, 22, (ch) => (ch.cls === 'via' || ch.cls === 'auto') && ch.tp.carriles > 0); return c && c.borde < 4 ? c : null; },
    /* herramienta «norma»: vel, bus, peaje, asfalto. Arrastrando se aplica a varias calles seguidas */
    clic(j, x, z, t, first) {
      if (first) this._ult = null; const c = this.via(j, x, z), ch = c && c.ch; if (!ch) { if (first) j.aviso('Toca una calle o una autopista'); return; } if (!first && this._ult === ch) return; this._ult = ch; const S = j.sim, C = j.calles, segs = ch.segs.map((q) => C.segs.get(q)).filter(Boolean);
      const paga = (n) => { if (!S.puede(n)) { j.aviso('No tienes Ⓥ suficiente (' + V3.fmtMoney(n) + ')'); return false; } S.gasto(n); return true; };
      const pon = (k, v, n) => { const a = segs.map((s) => s[k] | 0), fr = () => { for (const h of C.chains) if (h.segs.some((q) => ids.has(q))) { h[k] = C.segs.get(h.segs[0])[k] | 0; h._lb = null; } this.cambio(j); }, ids = new Set(segs.map((s) => s.id)); for (const s of segs) s[k] = v; fr(); j._undoPush(n, () => { segs.forEach((s, i) => { const o = C.segs.get(s.id); if (o) o[k] = a[i]; }); fr(); }); };
      if (t.m === 'vel') { if ((ch.vl | 0) === (t.v | 0)) { if (first) j.aviso(t.v ? 'Aquí el límite ya es ' + t.v : 'Esta calle no tiene límite propio'); return; } if (t.v && !paga(NORMA)) return; pon('vl', t.v | 0, 'límite de velocidad'); if (first) j.aviso(nombre(j, ch) + (t.v ? ': límite de ' + t.v + ' km/h' : ': vuelve al límite normal, ' + nominal(ch) + ' km/h')); }
      else if (t.m === 'bus') { const on = first ? (this._on = !ch.cb) : this._on; if (!!ch.cb === on) return; if (on && !puedeBus(ch)) { if (first) j.aviso('El carril bus necesita una calle con dos carriles por sentido'); return; } if (on && !paga(Math.round(ch.len * BUSM))) return; pon('cb', on ? 1 : 0, 'carril bus'); if (first) j.aviso(on ? 'Carril bus en ' + nombre(j, ch) : 'Carril bus quitado'); }
      else if (t.m === 'asfalto') { if ((ch.ds || 0) < 0.08) { if (first) j.aviso('Esta calle está en buen estado'); return; } this.reasfaltar(j, ch, first); }
      else if (t.m === 'peaje' && first) this.ponerPeaje(j, c);
    },
    reasfaltar(j, ch, avisa) { const n = costoAsf(ch), d = ch.ds; if (!j.sim.puede(n)) { j.aviso('No tienes Ⓥ suficiente (' + V3.fmtMoney(n) + ')'); return false; } j.sim.gasto(n); this._ds(j, ch, 0); j._undoPush('reasfaltar', () => { if (j.calles.chains.includes(ch)) { this._ds(j, ch, d); j.sim.devuelve(n); } }); if (avisa) j.aviso(nombre(j, ch) + ' reasfaltada por ' + V3.fmtMoney(n)); return true; },
    _ds(j, ch, v) { ch.ds = v; ch._dg = v; for (const q of ch.segs) { const s = j.calles.segs.get(q); if (s) s.ds = v; } this._k = ''; },
    ponerPeaje(j, c) {
      const C = j.calles, ch = c.ch, x = c.p.x, z = c.p.z; C.peajes = C.peajes || []; if (ch.rot || ch.tp.rampa || ch.tipo === 'callejon') { j.aviso('Pon el peaje en una calle, carretera o autopista'); return; } if (c.p.tunel) { j.aviso('El pórtico no cabe en un túnel'); return; }
      const ya = C.peajes.find((p) => Math.hypot(p.x - x, p.z - z) < 90); if (ya) { j.aviso('Ya hay un peaje a menos de 90 m'); return; } if (Math.min(c.p.s, ch.len - c.p.s) < 14 && ch.len > 40) { j.aviso('Demasiado cerca del cruce'); return; }
      if (!j.sim.puede(PEAJE)) { j.aviso('No tienes Ⓥ suficiente (' + V3.fmtMoney(PEAJE) + ')'); return; } j.sim.gasto(PEAJE); const p = { x: +x.toFixed(1), z: +z.toFixed(1), t: 2 }; C.peajes.push(p); this.cambio(j); this.enganchar(j); j.aviso('Peaje en ' + nombre(j, ch) + '. El precio se cambia en ⚖️ Gobierno → Tránsito'); j._undoPush('peaje', () => { if (this.quitarPeaje(j, p, true)) j.sim.devuelve(PEAJE); });
    },
    quitarPeaje(j, p, callado) { const L = j.calles.peajes || [], i = L.indexOf(p); if (i < 0) return false; L.splice(i, 1); this.cambio(j); this.enganchar(j); if (!callado) j.aviso('Peaje quitado'); return true; },
    tarifa(j, p, t) { p.t = t; this.cambio(j); this.enganchar(j); },

    /* ---------- cuentas (cada vez que se calculan los servicios) ---------- */
    calcular(j, L, r, pop) {
      const S = j.servicios, C = j.calles, sim = j.sim, pb = S.presupuesto, cp = pb.cl == null ? 1 : pb.cl; this.enganchar(j); let dt = this.fecha == null ? 0 : cl((sim.fecha - this.fecha) / 200, 0, 1); this.fecha = sim.fecha;
      const am = j.ambiente, ll = am && am.clima === 2, kc = (ll ? 1.4 : 1) * V3.Inv.accidentes(), G = j.transporte && j.transporte.grafoVias ? j.transporte.grafoVias() : null, X = V3.flujoCruce, V = [], ZT = V3.Seg.zonas(j, 'transito'), ZR = V3.Seg.zonas(j, 'rescate'); let ar = 0, km = 0, malo = 0, w = 0, wd = 0, vk = 0, vt = 0, acc = 0, busKm = 0, limKm = 0, pide = 0, molestia = 0; const ca = [0, 0, 0, 0, 0];
      for (const ch of C.chains) {
        if ((ch.cls !== 'via' && ch.cls !== 'auto') || !(ch.tp.carriles > 0)) continue; V.push(ch); const ra = Math.min(1.4, ch._rat || 0), u = 0.012 + 0.06 * Math.pow(ra, 0.7), d0 = ch.ds == null ? 0.12 + 0.12 * hash(ch.pts[0].x, ch.pts[0].z) : ch.ds; let d = d0;
        if (dt > 0) { d = cl(d + (u * (ll ? 1.2 : 1) - 0.07 * cp * d) * dt, 0, 1); } ch.ds = d; if (ch._dg == null || Math.abs(ch._dg - d) > 0.01) { ch._dg = d; for (const q of ch.segs) { const s = C.segs.get(q); if (s) s.ds = d; } }
        const q = ch._fl || 0, lm = ch.len * ch.tp.carriles / 2; pide += Math.max(0, d - 0.2) * lm; km += ch.len; if (d > 0.5) malo += ch.len; w += (q + 5) * ch.len; wd += (q + 5) * ch.len * d; if (ch.cb) busKm += ch.len; if (ch.vl) limKm += ch.len;
        const kmv = q * ch.len / 1000, v = V3.velVia(ch) / (1 + Math.max(0, ra - 0.7) * 1.2); vk += kmv; vt += kmv / v; molestia += kmv * (1 - Math.min(1, fLim(ch)));
        /* accidentes esperados al día */
        const fv = Math.pow(fLim(ch), 2.4), fd = 1 + 1.6 * mal(ch), fc = 1 + 0.5 * Math.max(0, ra - 0.6); let fx = 1; if (G && ch.cls === 'via') { const p = G.de.get(ch.id); if (p) { let t = 0, n = 0; for (const e of p) if (e) { const a = G.nod[e.b].t; t += a === X.ALTO ? 1.35 : a === X.ROT ? 0.75 : 1; n++; } if (n) fx = t / n; } }
        const a = K_ACC * kmv * HORAS * (ch.cls === 'auto' ? 0.55 : 1) * fv * fd * fc * fx * kc * (ch.cls === 'via' && V3.Seg.enCalle(j, ZT, ch) ? 0.65 : 1); ch.ac = a; acc += a; if (ZR.length && V3.Seg.enCalle(j, ZR, ch)) ar += a; ca[1] += a * (1 - 1 / fd); ca[2] += a * (1 - 1 / fc); ca[3] += a * Math.max(0, 1 - 1 / fx); if (kc > 1) ca[4] += a * (1 - 1 / kc);
      }
      ca[0] = Math.max(0, acc - ca[1] - ca[2] - ca[3] - ca[4]); const kr = acc > 0 ? 1 - 0.4 * ar / acc : 1; acc *= V3.Ord.k(sim, 'choques'); if (pop < 60) acc = 0;
      const cob = (r.cob.sal || 0) / 100, her = acc * 0.45, mue = acc * 0.035 * (1.5 - 0.9 * cob) * kr;
      { const h = this.hist[this.hist.length - 1], d = Math.floor(sim.fecha / 200); if (dt > 0) { if (!h || h[0] !== d) { this.hist.push([d, acc * dt, mue * dt]); if (this.hist.length > 10) this.hist.shift(); } else { h[1] += acc * dt; h[2] += mue * dt; } } }
      const hecho = this._talleres(j, dt, cp);
      /* peajes */
      let ing = 0, autos = 0; const Pj = C.peajes || []; for (const p of Pj) { p.au = p.ch ? (p.ch._fl || 0) * HORAS : 0; p.ing = p.au * TARIFA[p.t].p; ing += p.ing; autos += p.au; } const mp = Pj.length * MANT_PEAJE; r.ingreso += ing; r.mant += mp; r.peaje = { ing, mant: mp, n: Pj.length };
      this.res = { acc, her, mue, ca, km: km / 1000, malo: km ? malo / km : 0, ds: w ? wd / w : 0, kmh: vt ? vk / vt * 5.3 * V3.Inv.lento() : 0, busKm: busKm / 1000, limKm: limKm / 1000, ing, mp, autos, pide, hecho, lento: vk ? molestia / vk : 0, viajes: vk, V };
    },
    /* los talleres reasfaltan de peor a mejor lo que tienen a su alcance */
    _talleres(j, dt, cp) {
      const S = j.servicios, G = S.G; let tot = 0; for (const it of S.items) { if (it.id !== 'taller') continue; const kv = G.v + ':' + (it.veh || 0) + ':' + (S.modV || 0); if (it._kv !== kv) { it._kv = kv; const D = S._alcance(it); it._vias = D ? G.chs.filter((ch) => ch.tp.carriles > 0 && (G.ids.get(ch.id) || []).some((n) => D.has(n))) : []; }
        const cap = it.capO = (it.veh || 0) * CAP_CAMION * Math.min(1.5, cp) * S.fprod(it); let q = cap * dt, h = 0; const L = it._vias.filter((ch) => ch.ds > 0.22).sort((a, b) => b.ds * (1 + (b._rat || 0)) - a.ds * (1 + (a._rat || 0))); it.va = L[0] || null; it._cola = L.slice(0, 4); it.faltan = L.length;
        for (const ch of L) { if (q <= 0) break; const lm = ch.len * ch.tp.carriles / 2, n = Math.min(ch.ds, q / lm); q -= n * lm; h += n * lm; this._ds(j, ch, ch.ds - n); } if (dt > 0) it.usoO = cap ? h / (cap * dt) : 0; tot += cap; }
      return tot;
    },
    destino(j, it) { const q = it._cola || [], ch = q[(Math.random() * q.length) | 0], ix = ch && j.servicios.G.ids.get(ch.id); return ix ? ix[ix.length >> 1] : null; },
    felicidad(add, pop) { const r = this.res; if (!r || pop < 100) return; add('Calles en mal estado', -Math.min(5, Math.max(0, r.ds - 0.4) * 14)); add('Accidentes de tráfico', -Math.min(4, Math.max(0, r.acc / pop * 10000 - 3) * 0.7)); add('Viajes lentos por los límites', -Math.min(4, r.lento * 10)); add('Peajes', -Math.min(4, r.ing / pop * 22)); },
    problemas(j) {
      const r = this.res, P = []; if (!r || j.sim.pop < 150) return P; const T0 = j.servicios.items.some((i) => i.id === 'taller'); if (r.malo > 0.15) { const p = r.V.reduce((a, b) => (b.ds * (b._fl || 1) > a.ds * (a._fl || 1) ? b : a)), m = medio(p); P.push({ ic: '🚧', t: Math.round(r.malo * 100) + ' % de las calles están rotas: ' + (T0 ? 'añade camiones u otro taller' : 'pon un taller de calles'), x: m.x, z: m.z, g: r.malo > 0.4 ? 2 : 1 }); }
      if (r.acc / j.sim.pop * 10000 > 7) { const p = this.peores(1)[0]; if (p) { const m = medio(p); P.push({ ic: '💥', t: 'Muchos accidentes en ' + nombre(j, p) + ': baja el límite o repara la calle', x: m.x, z: m.z, g: 1 }); } } return P;
    },
    peores(n) { const r = this.res; return r ? r.V.filter((c) => c.ac > 0).sort((a, b) => b.ac / (60 + b.len) - a.ac / (60 + a.len)).slice(0, n) : []; },
    rotas(n) { const r = this.res; return r ? r.V.filter((c) => c.ds > 0.4).sort((a, b) => b.ds * (30 + (b._fl || 0)) - a.ds * (30 + (a._fl || 0))).slice(0, n) : []; },
    estado(d) { return d < 0.2 ? 'como nueva' : d < 0.4 ? 'buena' : d < 0.6 ? 'gastada' : d < 0.8 ? 'con baches' : 'destrozada'; },
    filasVia(j, c, fila) {
      const ch = c.ch; if (!(ch.tp.carriles > 0) || ch.ds == null) return ''; let h = fila('Estado', this.estado(ch.ds) + ' · ' + Math.round(100 - ch.ds * 100) + ' de 100') + fila('Límite', (ch.vl || nominal(ch)) + ' km/h' + (ch.vl ? '' : ' (normal)')); if (ch._fl) h += fila('Autos al día', F(ch._fl * HORAS)); if (ch.ac > 0.004) h += fila('Accidentes', ch.ac >= 0.1 ? ch.ac.toFixed(1).replace('.', ',') + ' al día' : 'uno cada ' + F(1 / ch.ac) + ' días'); if (ch.cb) h += fila('Carril bus', 'sí'); if (ch.pj) h += fila('Peaje', TARIFA[ch.pj].n.toLowerCase()); return h;
    },
    filasTaller(j, it, fila) { return fila('Repara hasta', F(it.capO || 0) + ' m al día') + fila('Trabajando', Math.round(100 * (it.usoO || 0)) + ' %') + fila('Tramos por arreglar', F(it.faltan || 0)) + (it.va ? fila('Va a', nombre(j, it.va)) : ''); },

    /* ---------- lo que se ve ---------- */
    update(j, dt) {
      if (!j.calles || !j.calles.chains) return; this.enganchar(j); this._dibuja(j, dt); this._resalta(j); if (!(dt > 0) || !this.res) return;
      /* accidentes a la vista: como mucho tres a la vez y casi siempre cerca de lo que miras */
      this.azar = (this.azar || 0) + this.res.acc * dt / 200; if (this.azar > 1) { this.azar = Math.min(2, this.azar - 1); if (this.ev.length < 3) this.choque(j); }
      for (const e of [...this.ev]) this._evento(j, e, dt);
      for (const m of j.vida ? j.vida.movs : []) if (m.it && m.it.id === 'taller') { const on = m.wait > 0 && m.fase === 1; if (on && !m.cono) { m.cono = this._conos(m.mesh.position, m.mesh.rotation.y); j.vida.g.add(m.cono); } else if (!on && m.cono) { soltar(m.cono); m.cono = null; } }
    },
    /* lo que ocupa un carril: obras del taller y autos chocados (los rodea autos.js) */
    estorbos(j) {
      const L = []; for (const m of j.vida ? j.vida.movs : []) if (m.cono) { const r = m.cono.rotation.y, p = m.cono.position; L.push({ x: p.x, z: p.z, hx: Math.sin(r), hz: Math.cos(r), l: 9.5 }); }
      for (const e of this.ev) L.push({ x: e.x, z: e.z, hx: e.hx, hz: e.hz, l: 5 }); if (V3.Manejo.on && !V3.Piloto.c) L.push(V3.Manejo.estorbo()); return L;
    },
    choque(j, ch0) {
      const r = this.res; if (!r || !j.vida) return null; const ct = j.camTarget; let L = r.V.filter((c) => c.ac > 0 && !c.acc && c.len - (c.cutA || 0) - (c.cutB || 0) > 34 && !c.pts[c.pts.length >> 1].tunel); { const N = L.filter((c) => { const m = medio(c); return Math.hypot(m.x - ct.x, m.z - ct.z) < 700; }); if (N.length > 4 && Math.random() < 0.8) L = N; } if (!L.length && !ch0) return null;
      let ch = ch0; if (!ch) { let s = 0; for (const c of L) s += c.ac; let u = Math.random() * s; for (const c of L) { u -= c.ac; if (u <= 0) { ch = c; break; } } ch = ch || L[0]; }
      const LF = V3.Trafico.util.lanesFor, dir = LF(ch, 1).length ? 1 : -1, ca = LF(ch, dir), c = ca.length ? ca.reduce((a, b) => (Math.abs(b) > Math.abs(a) ? b : a)) : 2, s = (ch.cutA || 0) + 14 + Math.random() * Math.max(1, ch.len - (ch.cutA || 0) - (ch.cutB || 0) - 28), p = V3.Trafico.util.pose(ch, dir, c, dir > 0 ? s : ch.len - s, 0.12), g = new T.Group(), ids = ['sedan', 'suv', 'compacto', 'pickup', 'taxi', 'furgon'], uno = (dx, dz, ry) => { const id = ids[(Math.random() * ids.length) | 0], m = new T.Mesh(V3.Veh.geo(id, true, id === 'taxi' ? V3.PAL.c_e8b41c : V3.Veh.PINTURA[(Math.random() * V3.Veh.PINTURA.length) | 0]), V3.mat.carro); m.userData.comp = 1; m.castShadow = true; m.position.set(dx, 0, dz); m.rotation.y = ry; g.add(m); };
      const ry = Math.atan2(-p.hz, p.hx); g.position.set(p.x, p.y, p.z); g.rotation.y = ry; uno(-1.9, 0.5, 0.35); uno(2.4, -0.4, -1.1 - Math.random() * 0.6);
      { const q = new Pieza(); for (let i = 0; i < 9; i++) { const a = i * 2.4, d = 1.5 + (i % 4) * 0.8; q.caja(Math.cos(a) * d - 0.12, Math.cos(a) * d + 0.12, 0.02, 0.08, Math.sin(a) * d - 0.08, Math.sin(a) * d + 0.08, i % 2 ? V3.PAL.c_2b2f33 : V3.PAL.c_bfd4da); } g.add(q.malla()); }
      const hu = []; for (let i = 0; i < 4; i++) { const m = new T.Mesh(gHumo, new T.MeshBasicMaterial({ color: V3.PAL.c_5c5f63, transparent: true, opacity: 0.4, depthWrite: false })); m.userData.comp = 1; g.add(m); hu.push(m); }
      j.vida.g.add(g); const e = { ch, x: p.x, z: p.z, hx: p.hx, hz: p.hz, g, hu, t: 0, grave: Math.random() < 0.5, llego: 0, van: 0 }; ch.acc = 1; this.ev.push(e); if (!this._av || j.sim.fecha - this._av > 200 || j.sim.fecha < this._av) { this._av = j.sim.fecha; j.aviso('💥 Accidente en ' + nombre(j, ch)); } this._acudir(j, e); return e;
    },
    /* va la patrulla que antes llega y, si hay heridos, una ambulancia y la unidad de rescate */
    _acudir(j, e) {
      const S = j.servicios, D = S._grafo() && S._nodoDe(e.x, e.z); if (!D) return; for (const k of e.grave ? ['pol', 'amb', 'bom'] : ['pol']) { const c = V3.Seg.cerca(j, e.x, e.z, (i) => { const v = S.vehDe(i); return v && v.t === k && (k !== 'bom' || i.id === 'rescate'); }), b = c && c[0]; if (!b) continue; const p = b._ne && j.vida._pts(b._ne.n, D.n), m = p && j.vida._mov(k === 'pol' ? 'patrulla' : k === 'bom' ? 'bomberos' : 'ambulancia', p, { tipo: 'choque', it: b, sirena: 1, v: k === 'pol' ? 16 : 14, espera: 11, llega: () => { e.llego = e.llego || e.t; } }); if (m) { m.len = Math.max(m.len * 0.5, m.len - (k === 'pol' ? 8 : k === 'bom' ? 28 : 17)); e.van++; } }
    },
    _evento(j, e, dt) {
      e.t += dt; e.hu.forEach((m, i) => { const f = (e.t * 0.35 + i / 4) % 1; m.position.set(2.6 + Math.sin(i * 3 + e.t) * 0.3, 1 + f * 5, -0.4); m.scale.setScalar(0.4 + f * 1.5); m.material.opacity = 0.42 * (1 - f) * (e.llego ? 0.4 : 1); });
      const fin = e.llego ? e.t - e.llego > 12 : e.t > (e.van ? 90 : 60), viva = j.calles.chains.includes(e.ch); if (!fin && viva) return; e.ch.acc = 0; for (const m of e.hu) m.material.dispose(); soltar(e.g); this.ev.splice(this.ev.indexOf(e), 1);
    },
    _conos(p, ry) { const q = new Pieza(); q.caja(-2.6, -0.4, 0.02, 0.05, -5, 5, V3.PAL.c_1c1d20); for (let i = 0; i < 7; i++) { const z = -9 + i * 3, x = i === 0 ? -1 : 1.5; q.caja(x - 0.22, x + 0.22, 0, 0.06, z - 0.22, z + 0.22, V3.PAL.c_26282b); q.cil(x, z, 0.06, 0.8, 0.17, V3.PAL.c_e8641e, 0.04, 8); } q.caja(-1.2, 1.2, 1.2, 2.2, 9.4, 9.5, V3.PAL.c_f0a020); q.caja(-0.05, 0.05, 0, 1.2, 9.4, 9.5, V3.PAL.c_444a50); for (const [x, z] of [[-1.4, 6.4], [0.3, 7.6]]) { q.cil(x, z, 0, 1.25, 0.2, V3.PAL.c_e8842a, 0.24, 8); q.cil(x, z, 1.25, 1.55, 0.14, V3.PAL.c_b98a66, 0.12, 8); q.cil(x, z, 1.5, 1.68, 0.17, V3.PAL.c_f2d23a, 0.1, 8); } const g = new T.Group(); g.add(q.malla()); g.position.set(p.x, p.y - 0.1, p.z); g.rotation.y = ry; return g; },
    /* cintas del carril bus, letras, señales, baches y pórticos de peaje cerca de la cámara */
    _dibuja(j, dt) {
      const C = j.calles, c = j.camTarget; this._td = (this._td || 0) + (dt || 0.02); const kv = C.version + ':' + (C.rv | 0) + ':' + Math.round(c.x / 200) + ':' + Math.round(c.z / 200), sig = this._td > 6; if (kv === this._k && !sig) return; this._k = kv; this._td = 0;
      const kp = C.version + ':' + (C.rv | 0); if (kp !== this._kp) { this._kp = kp; this._porticos(j); }
      const pos = [], uv = [], ix = [], bp = [], bi = [], U = V3.Trafico.util, R = 900; let n = 0; const S = new Pieza(); let hayS = false;
      const quad = (a, b, d, e, cel) => { const u = (cel % 4) / 4, v = 1 - ((cel >> 2) + 1) / 4, m = 0.004; pos.push(...a, ...b, ...d, ...e); uv.push(u + m, v + m, u + 0.25 - m, v + m, u + 0.25 - m, v + 0.25 - m, u + m, v + 0.25 - m); ix.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; };
      const marca = (ch, dir, lat, d, hl, hw, cel, y) => { const q = U.pose(ch, dir, lat, d, U.LIFT[ch.tipo] || 0.1); if (q.tunel) return; const rx = -q.hz * hw, rz = q.hx * hw, fx = q.hx * hl, fz = q.hz * hl, Y = q.y + (y || 0.035); quad([q.x - fx - rx, Y, q.z - fz - rz], [q.x - fx + rx, Y, q.z - fz + rz], [q.x + fx + rx, Y, q.z + fz + rz], [q.x + fx - rx, Y, q.z + fz - rz], cel); };
      let baches = 0; for (const ch of C.chains) {
        if (!(ch.tp.carriles > 0) || (ch.cls !== 'via' && ch.cls !== 'auto')) continue; const rota = (ch.ds || 0) > ROTA; if (!ch.vl && !ch.cb && !rota) continue; const m = medio(ch); if (Math.hypot(m.x - c.x, m.z - c.z) - ch.len / 2 > R) continue; const a = (ch.cutA || 0) + 1, b = ch.len - (ch.cutB || 0) - 1; if (b - a < 6) continue;
        for (const dir of [1, -1]) {
          const todos = U.lanesTodos(ch, dir); if (!todos.length) continue; const ext = todos.reduce((q, w) => (Math.abs(w) > Math.abs(q) ? w : q)), d0 = dir > 0 ? a : ch.len - b, d1 = dir > 0 ? b : ch.len - a;
          if (ch.cb && todos.length > 1) { const w = 1.5; let k = 0; for (let d = d0; ; d = Math.min(d1, d + 5)) { const q = U.pose(ch, dir, ext, d, (U.LIFT[ch.tipo] || 0.1) + 0.022), rx = -q.hz * w, rz = q.hx * w, o = bp.length / 3; bp.push(q.x - rx, q.y, q.z - rz, q.x + rx, q.y, q.z + rz); if (k) bi.push(o - 2, o - 1, o + 1, o - 2, o + 1, o); k++; if (d >= d1) break; } for (let d = d0 + 9; d < d1 - 4; d += 55) marca(ch, dir, ext, d, 2.6, 1.15, CEL.bus, 0.045); }
          if (ch.vl) { const d = Math.min(d0 + 7, (d0 + d1) / 2); for (const l of todos) if (!(ch.cb && l === ext && todos.length > 1)) marca(ch, dir, l, d, 2.1, 1.15, CEL[ch.vl]);
            const q = U.pose(ch, dir, Math.sign(ext || 1) * (ch.tp.hw - 0.45), d, 0.15), y0 = q.y + 2.05, h = 0.55, rx = -q.hz * h, rz = q.hx * h, ox = -q.hx * 0.07, oz = -q.hz * 0.07; if (!q.tunel) { quad([q.x + ox - rx, y0, q.z + oz - rz], [q.x + ox + rx, y0, q.z + oz + rz], [q.x + ox + rx, y0 + h * 2, q.z + oz + rz], [q.x + ox - rx, y0 + h * 2, q.z + oz - rz], CEL['s' + ch.vl]); S.cil(q.x, q.z, q.y - 0.1, y0 + h * 2, 0.045, V3.PAL.c_8f979d, null, 6); hayS = true; } }
          if (rota && baches < 5000) { const e = mal(ch), paso = 20 - 13 * e; for (const l of todos) for (let d = d0 + 3 + 9 * hash(ch.pts[0].x + l, dir), i = 0; d < d1 - 2; d += paso * (0.6 + 0.8 * hash(d, l)), i++) { const h = hash(d * 1.3 + ch.pts[0].z, l), cel = h < 0.42 - 0.2 * e ? CEL.g1 : h < 0.68 ? CEL.g2 : h < 0.84 ? CEL.parche : e > 0.22 ? CEL.bache : CEL.g1, z = cel === CEL.bache ? 0.45 + 0.35 * e : 1.1 + 0.4 * hash(l, d); marca(ch, dir, l + (hash(d, 3) - 0.5) * 1.1, d, z * (cel === CEL.g1 ? 1.7 : 1), z, cel, 0.03); if (++baches > 5000) break; } }
        }
      }
      const g = new T.Group(); if (n) { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); q.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); q.setIndex(ix); q.computeVertexNormals(); const m = new T.Mesh(q, mTex || (mTex = new T.MeshLambertMaterial({ map: atlas(), transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))); m.renderOrder = 2; m.receiveShadow = true; g.add(m); }
      if (bi.length) { const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(bp, 3)); q.setIndex(bi); q.computeVertexNormals(); const m = new T.Mesh(q, mBus); m.receiveShadow = true; m.renderOrder = 1; g.add(m); }
      if (hayS) g.add(S.malla()); soltar(this.mm); this.mm = g; j.scene.add(g);
    },
    _porticos(j) {
      soltar(this.gp); const G = this.gp = new T.Group(); j.scene.add(G); for (const p of j.calles.peajes || []) { if (!p.ch) continue; const ch = p.ch, w = ch.tp.hw + 0.4, q = new Pieza(), l = new Pieza(), met = V3.PAL.c_d5dade, az = V3.PAL.c_1f6fae; for (const s of [-1, 1]) { q.caja(s * w - 0.3, s * w + 0.3, -0.4, 7.2, -0.35, 0.35, met); q.caja(s * w - 0.5, s * w + 0.5, 0, 0.9, -0.55, 0.55, V3.PAL.c_e0a020); } for (const z of [-0.9, 0.9]) q.caja(-w - 0.3, w + 0.3, 6.5, 6.9, z - 0.15, z + 0.15, met); q.caja(-w - 0.3, w + 0.3, 7.2, 7.4, -1.1, 1.1, az); for (let x = -w; x < w; x += 2.4) q.barra([x, 6.7, -0.9], [Math.min(w, x + 2.4), 6.7, 0.9], 0.07, V3.PAL.c_9aa2a8);
        for (const L of [1, -1]) for (const c of V3.Trafico.util.lanesTodos(ch, L)) { const s = L > 0 ? 1 : -1, x = c; q.caja(x - 0.95, x + 0.95, 5.1, 6.4, s * -1.05 - 0.06, s * -1.05 + 0.06, V3.PAL.c_14528a); l.caja(x - 0.7, x + 0.7, 5.35, 5.6, s * -1.05 - 0.09, s * -1.05 + 0.09, V3.PAL.c_5be07a); l.caja(x - 0.14, x + 0.14, 5.72, 6.26, s * -1.05 - 0.09, s * -1.05 + 0.09, V3.PAL.c_f6f4e4); l.caja(x - 0.32, x + 0.32, 5.84, 5.92, s * -1.05 - 0.09, s * -1.05 + 0.09, V3.PAL.c_f6f4e4); l.caja(x - 0.32, x + 0.32, 6.04, 6.12, s * -1.05 - 0.09, s * -1.05 + 0.09, V3.PAL.c_f6f4e4); q.caja(x - 0.2, x + 0.2, 6.15, 6.5, s * 0.95 - 0.35, s * 0.95 + 0.35, V3.PAL.c_2b3036); }
        q.caja(w + 0.7, w + 2.3, 0, 2.5, -1.3, 1.3, V3.PAL.c_e9e5da); q.caja(w + 0.6, w + 2.4, 2.5, 2.7, -1.5, 1.5, az); q.caja(w + 0.66, w + 0.72, 1, 2, -0.8, 0.8, V3.PAL.c_32485a); const g = new T.Group(); g.add(q.malla(), l.malla(1)); g.position.set(p.p.x, p.p.y + 0.05, p.p.z); g.rotation.y = Math.atan2(p.p.tx, p.p.tz); g.scale.x = -1; G.add(g); }
    },
    /* la calle que va a cambiar se ilumina bajo el cursor */
    _resalta(j) {
      const t = j.tool, h = t && t.k === 'norma' ? j.hoverPt : null, c = h ? this.via(j, h.x, h.z) : null, k = c ? c.ch.id + ':' + j.calles.version + t.m : ''; if (k === this._kh) return; this._kh = k; soltar(this.mh); this.mh = null; if (!c) return; const P = [], I = [], w = c.ch.tp.hwCalz || c.ch.hw; c.ch.pts.forEach((p, i) => { P.push(p.x - p.tz * w, p.y + 0.35, p.z + p.tx * w, p.x + p.tz * w, p.y + 0.35, p.z - p.tx * w); if (i) { const b = (i - 1) * 2; I.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); const no = t.m === 'bus' && !puedeBus(c.ch); this.mh = new T.Mesh(g, new T.MeshBasicMaterial({ color: no ? V3.PAL.c_ff6a5a : V3.PAL.c_4fd8c8, transparent: true, opacity: 0.4, depthWrite: false, side: T.DoubleSide })); this.mh.renderOrder = 6; j.scene.add(this.mh);
    },
  };
  const gHumo = new T.SphereGeometry(0.8, 8, 6), mBus = new T.MeshLambertMaterial({ color: V3.PAL.c_a8402f, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); let mTex = null;
  V3.Guardado.registrar('cz', V3.Calzada = Cal);

  /* ---------- modelo del taller: nave con tres portones, domo de áridos, planta de asfalto y patio ---------- */
  const M = (V3.ModelosServ = V3.ModelosServ || {}), C = (h) => new T.Color(h);
  M.taller = (E, def, SV, H) => {
    const hw = SV.w / 2, hd = SV.d / 2, y0 = H.y0, bx = (a, b, c, d, y, h, k) => E.box(H.R(a, b, c, d), y0 + y, y0 + h, k), pl = (a, b, c, d, y, k) => E.flat(H.R(a, b, c, d), y0 + y, k), cil = (u, v, r, y, h, k, rt) => { const p = H.P(u, v); E.cyl(p[0], y0 + y, p[1], r, h, k, rt); }, cono = (u, v, r, h, k, y) => { const p = H.P(u, v); E.cone(p[0], y0 + (y || 0), p[1], r, h, k); }, na = C(V3.PAL.c_e8842a), met = V3.col('metal'), bl = C(V3.PAL.c_f0efe8);
    pl(-hw + 0.4, hw - 0.4, -hd, hd - 0.4, 0.07, V3.tint('asfalto', 0.05)); const nv = H.R(-hw + 2, 7, hd - 13, hd - 2); E.block(nv, y0, y0 + 7, { fac: 'metal', tint: C(V3.PAL.c_d9dcd8), floorH: 7, roof: C(V3.PAL.c_7f868c) }); E.base(nv, y0); bx(-hw + 1.8, 7.2, hd - 13.3, hd - 12.9, 5.9, 7.3, na);
    for (const f of [0.18, 0.5, 0.82]) try { E.door(nv, 0, f, { w: 5, h: 4.8, col: C(V3.PAL.c_59626a), step: false }); } catch (e) { /* sin portón */ }
    cil(13.5, hd - 8, 6, 0, 2.6, V3.tint('concreto', 0)); { const p = H.P(13.5, hd - 8); E.dome(p[0], y0 + 2.6, p[1], 6, C(V3.PAL.c_b9a98c)); }
    cil(hw - 4, -4, 1.7, 3, 7, bl); cono(hw - 4, -4, 1.7, 1.6, met, 10); cil(hw - 4, -4, 0.6, 1.4, 1.6, met, 1.7); for (const [u, v] of [[-1.3, -1.3], [1.3, -1.3], [-1.3, 1.3], [1.3, 1.3]]) bx(hw - 4 + u - 0.12, hw - 4 + u + 0.12, -4 + v - 0.12, -4 + v + 0.12, 0, 4, met);
    cono(hw - 5, -hd + 6, 3, 2.6, C(V3.PAL.c_55585c)); cono(hw - 11, -hd + 5, 2.6, 2.1, C(V3.PAL.c_9c8f7c)); for (let i = 0; i < 4; i++) { const u = -hw + 5 + i * 5; pl(u - 2.4, u - 2.28, -hd + 5, -hd + 13, 0.1, bl); if (i < 3) { bx(u - 1.1, u + 1.1, -hd + 6, -hd + 10.6, 0.9, 2.2, na); bx(u - 1.05, u + 1.05, -hd + 10.8, -hd + 12.6, 0.7, 2.7, bl); bx(u - 1.08, u + 1.08, -hd + 12.2, -hd + 12.66, 1.6, 2.4, C(V3.PAL.c_26323c)); for (const v of [-hd + 7, -hd + 9.4, -hd + 11.8]) for (const s of [-1.1, 1.1]) bx(u + s - 0.15, u + s + 0.15, v - 0.45, v + 0.45, 0.07, 0.95, C(V3.PAL.c_1d1f22)); } }
    for (let i = 0; i < 6; i++) { cil(-hw + 3 + i * 0.9, 0.5, 0.2, 0.08, 0.8, C(V3.PAL.c_e8641e), 0.05); }
  };
})();
