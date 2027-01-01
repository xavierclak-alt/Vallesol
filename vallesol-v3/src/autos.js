/* Vallesol v3 — tráfico y peatones.
   Los autos recorren las cadenas de la red de calles por sus carriles (por la derecha o la izquierda según el lugar: V3.mano), giran en los cruces por conectores curvos,
   respetan semáforos reales (fase por cruce), paran en las señales de alto de los cruces pequeños, guardan distancia entre sí,
   ceden el paso a quien cruza por la cebra y se estacionan (los parados fijos) en las franjas de parqueo.
   Los peatones caminan por las aceras, doblan las esquinas, cruzan por las cebras cuando no vienen autos y dan la vuelta en los fondos de saco. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, rnd = () => Math.random();
  const LIFT = { calle: 0.1, carretera: 0.12, autopista: 0.14 };
  const cl = (v, a, b) => (v < a ? a : v > b ? b : v);
  const cross2 = (ax, az, bx, bz) => ax * bz - az * bx;

  const MODELOS = V3.Veh.L.slice(0, 9).concat(V3.Veh.L.filter((m) => m.id === 'moto' || m.id === 'guagua' || m.id === 'triciclo')), KMOTO = 9, KGUA = 10, KTRI = 11, PINTURA = V3.Veh.PINTURA, KBUS = 2, KTAXI = 7, KCAM = 8; /* carrocerías en vehiculos.js; el índice 2 es siempre el autobús */
  const pesos = (w) => { const L = []; MODELOS.forEach((m, i) => { for (let k = w && w[m.id] != null ? w[m.id] : m.p; k > 0; k--) L.push(i); }); return L; };
  const uno = (L) => L[(rnd() * L.length) | 0];
  const LUZ = [new T.Color(V3.PAL.c_ff3a2a), new T.Color(V3.PAL.c_ffb020), new T.Color(V3.PAL.c_3cff6a)];

  /* ---------- utilidades de la red ---------- */
  function samp(ch, s) {
    const p = ch.pts, n = p.length; if (n < 2) { const q = p[0] || { x: 0, y: 0, z: 0, tx: 1, tz: 0 }; return { x: q.x, y: q.y, z: q.z, tx: q.tx || 1, tz: q.tz || 0, tunel: false }; }
    if (!(s === s)) s = 0; s = cl(s, 0, ch.len); let i = Math.min(n - 2, Math.max(0, ((s / (ch.len || 1)) * (n - 1)) | 0));
    while (i < n - 2 && p[i + 1].s < s) i++; while (i > 0 && p[i].s > s) i--;
    const a = p[i], b = p[i + 1], L = b.s - a.s, u = L > 1e-6 ? (s - a.s) / L : 0; let tx = a.tx + (b.tx - a.tx) * u, tz = a.tz + (b.tz - a.tz) * u; const l = Math.hypot(tx, tz) || 1;
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u, tx: tx / l, tz: tz / l, tunel: a.tunel || b.tunel };
  }
  function pose(ch, dir, c, d, lift) { const q = samp(ch, dir > 0 ? d : ch.len - d); return { x: q.x - q.tz * c, z: q.z + q.tx * c, y: q.y + lift, hx: dir * q.tx, hz: dir * q.tz, tunel: q.tunel }; }
  function conector(a, b, kf) {
    const D = Math.hypot(b.x - a.x, b.z - a.z), k = Math.max(2.5, D * (kf || 0.38)), n = Math.max(5, Math.ceil(D / 2));
    const c1x = a.x + a.hx * k, c1z = a.z + a.hz * k, c2x = b.x - b.hx * k, c2z = b.z - b.hz * k, X = [], Z = [], Y = [], S = [0]; let L = 0;
    for (let i = 0; i <= n; i++) { const t = i / n, w = 1 - t, A = w * w * w, B = 3 * w * w * t, C = 3 * w * t * t, Dd = t * t * t; X.push(A * a.x + B * c1x + C * c2x + Dd * b.x); Z.push(A * a.z + B * c1z + C * c2z + Dd * b.z); Y.push(a.y + (b.y - a.y) * t); if (i) { L += Math.hypot(X[i] - X[i - 1], Z[i] - Z[i - 1]); S.push(L); } }
    return { X, Z, Y, S, len: L };
  }
  function enConector(cn, u) {
    const S = cn.S; let i = 0, lo = 0, hi = S.length - 1; u = cl(u, 0, cn.len);
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= u) lo = m; else hi = m; } i = lo;
    const L = S[i + 1] - S[i], t = L > 1e-6 ? (u - S[i]) / L : 0, dx = cn.X[i + 1] - cn.X[i], dz = cn.Z[i + 1] - cn.Z[i], l = Math.hypot(dx, dz) || 1;
    return { x: cn.X[i] + dx * t, z: cn.Z[i] + dz * t, y: cn.Y[i] + (cn.Y[i + 1] - cn.Y[i]) * t, hx: dx / l, hz: dz / l };
  }
  /* tráfico por la derecha; en el anillo de una rotonda todos los carriles van en el sentido de giro */
  const lanesTodos = (ch, dir) => (ch.rot ? (dir === ch.rot ? (ch.tp.carrilesB || []).concat(ch.tp.carrilesF || []) : NADA) : (dir > 0 ? ch.tp.carrilesB : ch.tp.carrilesF) || NADA), NADA = [], lanesFor = (ch, dir) => V3.sinBus(ch, lanesTodos(ch, dir)); /* lanesFor = los que pueden usar los autos: el carril bus no cuenta */
  /* sentido en que circula un ciclista por la franja de ciclovía c: el mismo que los autos de ese lado (mano derecha) */
  const mano = (ch, c) => { if (ch.rot) return rnd() < 0.5 ? 1 : -1; const B = ch.tp.carrilesB || [], F = ch.tp.carrilesF || []; if (B.length) return Math.sign(B[0]) === Math.sign(c) ? 1 : -1; if (F.length) return Math.sign(F[0]) === Math.sign(c) ? -1 : 1; return rnd() < 0.5 ? 1 : -1; };
  const prioridad = (a) => a.ch.cls === 'auto' || !!a.ch.rot; /* autopista y anillo de rotonda no se detienen: entra quien encuentra hueco */
  const C2 = (t) => t.j.calles.slips || VACIO, VACIO = new Map();
  const hash = (a, b) => { const s = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return s - Math.floor(s); };

  const IGUAL = { sig: 1e9 };
  const JUNTOS = 24; /* distancia (m) hasta la que dos semáforos seguidos son un solo cruce; con 40 o 60 m se midió peor */
  class Trafico {
    constructor(j) {
      this.j = j; this.scene = j.scene; this.cars = []; this.peds = []; this.t = 0; this.ref = null; this.cid = 1; this.nodes = new Map(); this.chV = []; this.chP = []; this.totV = 0; this.totP = 0; this.on = true; this.dentro = []; this.chB = []; this.cumB = []; this.totB = 0;
      { const f = V3.flotaLugar(), c = (h) => new T.Color(h); this.flo = { bus: f.bus.map(c), taxi: c(f.taxi), tri: (f.tri || [V3.PAL.c_1d1f22]).map(c), n: f.n }; this.peso = pesos(f.w); this.park = this.peso.filter((k) => k !== KTAXI && k !== KCAM && k < KMOTO); } /* vehículos del lugar: callelugar.js */
      this.mod = MODELOS.map((m) => {
        const inst = (hi, n, sinSombra) => { const o = new T.InstancedMesh(V3.Veh.geo(m.id, hi), V3.Veh.mat, n); o.frustumCulled = false; o.count = 0; o.visible = false; o.instanceMatrix.setUsage(T.DynamicDrawUsage); o.castShadow = !sinSombra; o.setColorAt(0, PINTURA[0]); this.scene.add(o); return o; };
        return { ...m, n: m.id === 'guagua' ? this.flo.n : m.n, cerca: inst(true, 300), lejos: inst(false, 500), pc: m.p && m.id !== 'moto' && m.id !== 'guagua' && m.id !== 'triciclo' ? inst(true, 260) : null, pl: m.p && m.id !== 'moto' && m.id !== 'guagua' && m.id !== 'triciclo' ? inst(false, 700, true) : null };
      });
      this.lm = new T.InstancedMesh(new T.BoxGeometry(0.1, 0.3, 0.24), new T.MeshBasicMaterial(), 600); this.lm.frustumCulled = false; this.lm.count = 0; this.lm.setColorAt(0, LUZ[0]); this.scene.add(this.lm);
    }
    /* ---------- grafo de la red (se rehace cuando cambian las calles) ---------- */
    _grafo() {
      const C = this.j.calles, guiados = this.cars.filter((c) => c.ext && !c.dead); this.gen = (this.gen || 0) + 1; this.porId = new Map(C.chains.map((c) => [c.id, c])); this.ref = C.chains; this.cars.length = 0; this.peds.length = 0; this.nodes.clear(); this.chV = []; this.chP = []; this.totV = 0; this.totP = 0; this.chB = []; this.totB = 0; this.dentro.length = 0; this.cho = new Map(); this.rids = new Map();
      for (const ch of C.chains) {
        ch.cutA = ch.cutA || 0; ch.cutB = ch.cutB || 0; ch.cw = [false, false];
        if ((ch.cls === 'via' || ch.cls === 'auto') && ch.tp.carriles > 0 && ch.pts.length > 1 && ch.len > 6) { this.chV.push(ch); this.totV += ch.len; }
        for (const end of [0, 1]) {
          if (ch.cls !== 'via' && ch.cls !== 'auto') continue;
          const nid = end ? ch.nb : ch.na, q = end ? ch.pts[ch.pts.length - 1] : ch.pts[0]; let nd = this.nodes.get(nid); if (!nd) this.nodes.set(nid, (nd = { id: nid, arms: [], sal: [], sig: false, ctl: false, off: (nid * 7) % 30, grp: new Map(), ocs: [] }));
          nd.arms.push({ ch, end, dx: end ? -q.tx : q.tx, dz: end ? -q.tz : q.tz, cut: end ? ch.cutB : ch.cutA, key: ch.id + ':' + end });
        }
        if (ch.cls === 'via' && ch.tipo !== 'carretera' && ch.len > 8) { const ac = ch.tp.franjas.filter((f) => f.t === 'acera' || f.t === 'paseo').map((f) => f.c); if (ac.length) { ch.acs = ac; this.chP.push(ch); ch._pp = ch.len * (0.6 + 2.4 * Math.min(1, ch._pie || 0)); this.totP += ch.len; } }
        ch.cic = ch.tp && ch.tp.franjas ? ch.tp.franjas.filter((f) => f.t === 'ciclo').map((f) => f.c) : []; if (ch.cic.length && ch.acs && ch.cls === 'via' && ch.tipo !== 'carretera' && ch.len > 8) { this.chB.push(ch); this.totB += ch.len; } /* ciclovías: franjas 'ciclo' del perfil de la calle */
      }
      for (const nd of this.nodes.values()) {
        nd.ctl = nd.arms.length >= 3; nd.enl = nd.arms.length > 2 && nd.arms.some((a) => a.ch.cls === 'auto') && nd.arms.some((a) => a.ch.cls === 'via'); const hr = nd.arms.some((a) => a.ch.tipo === 'rampa'); nd.ced = nd.enl || hr || nd.arms.some((a) => a.ch.rot); for (const a of nd.arms) a.pri = nd.ced && (prioridad(a) || (hr && a.ch.tipo !== 'rampa')); nd.sig = nd.ctl && C.semNodes && C.semNodes.has(nd.id); nd.pref = new Set(); if (nd.ctl && !nd.sig && !nd.ced) for (const k of V3.prefCruce(C.nodes.get(nd.id), nd.arms)) nd.pref.add(nd.arms[k].key); const E = C.entradas && C.entradas.get(nd.id); nd.ent = !!E; if (E) { nd.pref = new Set(E.pr.map((m) => m.ch.id + ':' + m.end)); } nd.isl = !!(C.isletas && C.isletas.has(nd.id)); nd.lib = new Set(); if (nd.isl) for (const a of nd.arms) { const v = a.ch.med && a.ch.med[a.end]; if (v && Math.abs(v) === 1 && v === (a.end ? 1 : -1)) nd.lib.add(a.key); } /* brazos que llegan por el lado sin calles: pasan sin parar */
        const o0 = nd.arms[0]; for (const a of nd.arms) nd.grp.set(a.key, Math.abs(cross2(o0.dx, o0.dz, a.dx, a.dz)) < 0.5 ? 0 : 1);
        for (const a of nd.arms) { const ch = a.ch, sd = a.cut + 0.9; if (nd.arms.length >= 3 && !E && ch.cls === 'via' && !(ch.len < sd + 4 || ch.len < ch.cutA + ch.cutB + 10 || ch.corto || ch.tipo === 'carretera' || sd > 15)) ch.cw[a.end] = true; }
      }
      for (const q of (C._cruz && C._cruz.L) || []) { const a = this.nodes.get(q.n1), b = this.nodes.get(q.n2); if (!a || !b || !q.ch) continue; b.off = a.off; if (b !== (a.lider || a)) b.lider = a.lider || a; for (const n of [a, b]) { const k = n.arms.find((m) => m.ch === q.ch); if (k && n.grp.get(k.key)) for (const [e, g] of n.grp) n.grp.set(e, g ? 0 : 1); } } /* los dos nodos sobre un túnel son un solo cruce: misma fase */
      /* semáforos a menos de 24 m: un solo cruce con la misma fase; quien ya está en el tramo de adentro termina de salir */
      { const grupo = new Map(), jefe = (n) => n.lider || n, junta = (a, b, volteado) => { const ra = jefe(a), rb = jefe(b); if (ra === rb) return; const A = grupo.get(ra) || [ra], B = grupo.get(rb) || [rb]; if (A.length + B.length > 6) return;
          for (const n of B) { if (volteado) for (const [e, g] of n.grp) n.grp.set(e, g ? 0 : 1); n.lider = ra; n.off = ra.off; A.push(n); } grupo.delete(rb); grupo.set(ra, A); };
        for (const n of this.nodes.values()) if (n.lider) { const r = n.lider; if (!grupo.has(r)) grupo.set(r, [r]); grupo.get(r).push(n); } /* los de los túneles ya vienen unidos */
        const L = this.chV.filter((ch) => ch.len < JUNTOS && ch.cls === 'via').map((ch) => [ch, this.nodes.get(ch.na), this.nodes.get(ch.nb)]).filter(([, a, b]) => a && b && a !== b && a.sig && b.sig && !a.ced && !b.ced).sort((p, q) => p[0].len - q[0].len);
        for (const [ch, a, b] of L) { const ka = ch.id + ':0', kb = ch.id + ':1'; junta(a, b, a.grp.get(ka) !== b.grp.get(kb)); if (ch.len < 24 && jefe(a) === jefe(b)) { a.lib.add(ka); b.lib.add(kb); } } }
      this.conSem = [...this.nodes.values()].filter((n) => n.sig || n.lider); for (const n of this.conSem) if (n.lider && !this.conSem.includes(n.lider)) this.conSem.push(n.lider); for (const n of this.conSem) n.fs = { g: n.off < 15 ? 0 : 1, f: 0, t: n.off % 15, q: [0, 0], qi: [0, 0], iz: 0 };
      this.cumV = []; let ac = 0; for (const ch of this.chV) { ac += ch.len; this.cumV.push(ac); } this.cumP = []; ac = 0; for (const ch of this.chP) { ac += ch._pp; this.cumP.push(ac); } /* más gente a pie donde se vive cerca del trabajo */ this.cumB = []; ac = 0; for (const ch of this.chB) { ac += ch.len; this.cumB.push(ac); }
      this.F = null;  this._estacionados(); this._semaforos(); this._repon(guiados);
    }
    _pick(list, cum) { const r = rnd() * cum[cum.length - 1]; let lo = 0, hi = cum.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (cum[m] < r) lo = m + 1; else hi = m; } return list[lo]; }
    /* autos estacionados: en las franjas de la calle (fijos) y en las plazas de cada edificio (según la hora y el uso) */
    /* ¿cae en la bahía de una parada de bus? (ahí no se aparca) */
    _bahia(x, z) { const B = this.j.transporte; if (!B) return false; for (const q of B.libres.concat(...B.lineas.map((l) => l.paradas))) if (q.tipo === 'bus' && Math.abs(q.x - x) < 11 && Math.abs(q.z - z) < 11 && Math.hypot(q.x - x, q.z - z) < 10.5) return true; return false; }
    _estacionados() {
      const L = this.aparc = []; this.libres = []; this.mn = []; /* huecos libres y maniobras: parqueo.js */ this.ocE = 0.42 + 0.4 * Math.min(1, (this.j.edificios ? this.j.edificios.lotes.size : 0) / 3000); /* en una ciudad grande casi no hay dónde estacionar */
      for (const ch of this.chV) {
        if (ch.cls !== 'via' || !ch.tp.estac || !ch.tp.estac.length) continue;
        for (const e of ch.tp.estac) if (e.ang) { /* parqueo en ángulo: un auto cada 3 m, de frente a la acera; se llena más que el de línea */
          const v = V3.sentidoEn(ch.tp, e.o), sg = v, g = e.w * 0.275; for (let s = ch.cutA + 13, k = 0; s < ch.len - ch.cutB - 13; s += 3, k++) { if ((ch.pasos && V3.Pasos.en(ch, s, 14)) || hash(ch.id * 2.3 + e.o, k) > this.ocE + 0.14) continue; const sl = Math.floor((s - 3) / 3) * 3 + 4.5, q = samp(ch, sl + v * g); if (q.tunel) continue;
            const an = 0.5236 + (hash(ch.id, k * 3) - 0.5) * 0.05, ax = Math.sign(e.o) * Math.cos(an), at = sg * Math.sin(an), hx = q.tx * at - q.tz * ax, hz = q.tz * at + q.tx * ax, l = Math.hypot(hx, hz) || 1; L.push([q.x - q.tz * e.o, q.y + (LIFT[ch.tipo] || 0.1), q.z + q.tx * e.o, hx / l, hz / l, this.park[(hash(k * 1.7, ch.id) * this.park.length) | 0], PINTURA[(hash(k * 5.3, ch.id) * PINTURA.length) | 0]]); } }
        for (const e of ch.tp.estac) if (!e.ang) for (let s = ch.cutA + 9 + (ch.tap && ch.tap[0] ? ch.tap[0].L : 0), k = 0; s < ch.len - ch.cutB - 9 - (ch.tap && ch.tap[1] ? ch.tap[1].L : 0); s += 6.4, k++) {
          if (ch.pasos && V3.Pasos.en(ch, s, 14)) continue; /* nada estacionado junto a la vía del tren */
          if (hash(ch.id * 3.1 + e.o, k) > this.ocE) { this.libres.push({ ch, s, o: e.o, sg: V3.sentidoEn(ch.tp, e.o) }); continue; } const q = samp(ch, s + (hash(k, ch.id) - 0.5) * 0.8); if (q.tunel) continue; if (this._bahia(q.x - q.tz * e.o, q.z + q.tx * e.o)) continue; /* bahía de parada de bus */
          const o = e.o + (hash(k, e.o) - 0.5) * 0.24, sg = V3.sentidoEn(ch.tp, e.o), yaw = (hash(ch.id, k * 3) - 0.5) * 0.06, hx = sg * q.tx, hz = sg * q.tz, c = Math.cos(yaw), sn = Math.sin(yaw);
          L.push([q.x - q.tz * o, q.y + (LIFT[ch.tipo] || 0.1), q.z + q.tx * o, hx * c - hz * sn, hx * sn + hz * c, this.park[(hash(k * 1.7, ch.id) * this.park.length) | 0], PINTURA[(hash(k * 5.3, ch.id) * PINTURA.length) | 0], { ch, s, o, sg }]);
        }
      }
      /* ciudad caribeña densa: en las calles estrechas se parquea con dos ruedas sobre una de las aceras, y por ahí ya no se camina */
      if (this.j.reg && this.j.reg.estilo === 'caribe' && this.j.edificios && this.j.edificios.lotes.size > 1500) for (const ch of this.chV) {
        if (ch.tipo !== 'calle' || ch.nivel || ch.rot || ch.len < 30 || !ch.acs || ch.acs.length < 2 || hash(ch.id, 4.4) > 0.65) continue; const o = ch.acs[hash(ch.id, 7.7) < 0.5 ? 0 : 1], ac = ch.tp.franjas.find((f) => f.t === 'acera' && f.c === o); if (!ac) continue; const sg = Math.sign(o), of = sg * (Math.abs(o) - ac.w / 2 + 0.55); let k = 0;
        for (let s = ch.cutA + 11; s < ch.len - ch.cutB - 11; s += 5.9) { if (hash(ch.id * 1.7, ++k) > 0.62) continue; const q = samp(ch, s + (hash(k, ch.id) - 0.5) * 0.7); if (q.tunel || q.bridge) continue; const g = sg < 0 ? 1 : -1; L.push([q.x - q.tz * of, q.y + 0.17, q.z + q.tx * of, g * q.tx, g * q.tz, this.park[(hash(k * 1.7, ch.id) * this.park.length) | 0], PINTURA[(hash(k * 5.3, ch.id) * PINTURA.length) | 0]]); }
        if (k) ch.acs = ch.acs.filter((c) => c !== o);
      }
      this._pk = null;
    }
    _aparcar(dt) {
      const J = this.j, c = J.cam.position, hr = (J.hora || 12) | 0, nl = J.edificios.lotes.size + J.servicios.items.length * 7, p = this._pk; this._pt = (this._pt || 0) + dt; if (p && Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z) < 30 && p.hr === hr && (p.nl === nl || this._pt < 2)) { if (this._pv !== V3.Vista.ver) this._aparcaVer(); return; } this._pk = { x: c.x, y: c.y, z: c.z, hr, nl }; this._pt = 0;
      const E = this._est = [], pon = (x, y, z, hx, hz, kind, col) => { const m = this.mod[kind]; if (m && m.pc && (x - c.x) ** 2 + (y - c.y) ** 2 + (z - c.z) ** 2 <= 1e6) E.push([x, y, z, hx, hz, kind, col]); };
      for (const a of this.aparc || []) if (!a.h) pon(...a);
      const dia = hr >= 8 && hr < 18, plazas = (P, y, oc, id, res) => { for (let i = 0; i < P.length; i++) { const q = P[i], h = hash(id * 0.37 + i * 3.1, i + 1); if (res && res.has(i)) continue; if (h > oc && !q.fijo) continue; const g = q.fijo ? 1 : hash(i * 2.3, id) < 0.6 ? 1 : -1, l = Math.hypot(q.nx, q.nz) || 1, kv = q.veh ? MODELOS.findIndex((m) => m.id === q.veh) : -1; pon(q.x, y + (q.dy || 0), q.z, g * q.nx / l, g * q.nz / l, kv >= 0 ? kv : this.park[(hash(id, i * 1.9) * this.park.length) | 0], q.col != null ? new T.Color(q.col) : PINTURA[(hash(i * 4.7, id * 1.3) * PINTURA.length) | 0]); } }; /* plaza con veh/fijo/col: camión de patio o muelle, siempre presente */
      for (const l of J.edificios.lotes.values()) { const P = l.info && l.info.plazas; if (!Array.isArray(P) || !P.length || l.estado !== 'listo') continue; if (Math.abs(l.cx - c.x) + Math.abs(l.cz - c.z) > 1500) continue; plazas(P, (l.y0 || 0) + 0.09, l.zona === 1 ? (dia ? 0.4 : 0.85) : l.zona === 2 ? (hr >= 9 && hr < 21 ? 0.75 : 0.12) : dia ? 0.7 : 0.2, l.id % 9973, l.res); }
      for (const it of J.servicios.items) if (it.plazas && it.plazas.length) plazas(it.plazas, it.y0 + (it.def.neg ? 0.32 : 0.1), it.def.neg ? (it.abierto === false ? 0 : (hr >= 8 && hr < 22 ? 0.3 + 0.55 * Math.min(1, it.ocup || 0.4) : 0.08)) : dia ? 0.65 : 0.25, it.uid * 13 + 5);
      this._aparcaVer();
    }
    /* de los estacionados cercanos, sube solo los que caen en la vista */
    _aparcaVer() {
      const c = this.j.cam.position, W = V3.Vista, n = this.mod.map(() => [0, 0]); this._pv = W.ver;
      for (const [x, y, z, hx, hz, kind, col] of this._est || []) {
        if (!W.veAncho(x, y, z, 25)) continue; const m = this.mod[kind]; let q = (x - c.x) ** 2 + (y - c.y) ** 2 + (z - c.z) ** 2 < 19000 ? 0 : 1; if (!q && n[kind][0] >= 260) q = 1; if (q && n[kind][1] >= 700) continue;
        const o = q ? m.pl : m.pc, i = n[kind][q]++; this._mat(o, i, x, y, z, hx, 0, hz, 1, 1, 1); o.setColorAt(i, col);
      }
      this.mod.forEach((m, i) => { if (m.pc) [m.pc, m.pl].forEach((o, k) => V3.sube(o, n[i][k])); });
    }
    _semaforos() { this.sems = (this.j.calles.semaforos || []).slice(0, 600); }
    /* matriz de instancia: X = rumbo (hx,hy,hz), Y = arriba inclinado, Z = lateral */
    _mat(mesh, i, x, y, z, hx, hy, hz, sx, sy, sz) {
      const l = Math.hypot(hx, hy, hz) || 1; const fx = hx / l, fy = hy / l, fz = hz / l, ll = Math.hypot(fx, fz) || 1;
      const ux = -fx * fy / ll, uy = ll, uz = -fz * fy / ll, zx = fy * uz - fz * uy, zy = fz * ux - fx * uz, zz = fx * uy - fy * ux, a = mesh.instanceMatrix.array, o = i * 16;
      a[o] = fx * sx; a[o + 1] = fy * sx; a[o + 2] = fz * sx; a[o + 3] = 0; a[o + 4] = ux * sy; a[o + 5] = uy * sy; a[o + 6] = uz * sy; a[o + 7] = 0; a[o + 8] = zx * sz; a[o + 9] = zy * sz; a[o + 10] = zz * sz; a[o + 11] = 0; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1;
    }
    /* semáforo con detectores: 2 verde, 1 ámbar, 0 rojo. El verde dura entre 7 y 24 s según las colas; si nadie espera del otro lado, se mantiene */
    /* izq = luz de flecha de una bahía de giro: solo abre en su fase protegida (s.iz), mientras los demás esperan */
    _luz(nd, key, izq) { const s = (nd.lider || nd).fs; return !s || (nd.grp.get(key) || 0) !== s.g || !!izq !== !!s.iz ? 0 : s.f === 0 ? 2 : s.f === 1 ? 1 : 0; }
    /* ámbar = 1 s + v/6,1 (tiempo de reacción y frenado a 3 m/s²: 3,2 s a 50 km/h, 4,2 s a 70) y todo rojo = (ancho del cruce + 5 m) / v */
    _tiempos(nd) {
      let v = 8, w = 8; for (const a of nd.arms) { const ch = a.ch; if (ch.cls !== 'via' || !(ch.tp.carriles > 0)) continue; const kmh = ch.vl || (V3.Calzada && V3.Calzada.nominal ? V3.Calzada.nominal(ch) : 50); v = Math.max(v, kmh / 3.6); w = Math.max(w, 2 * (ch.tp.hwCalz || ch.tp.hw)); }
      nd._amb = Math.min(5.5, Math.max(3, 1 + v / 6.1)); nd._rojo = Math.min(2.5, Math.max(1, (w + 5) / v));
    }
    _fases(dt) {
      for (const nd of this.conSem) {
        if (nd.lider) continue; const s = nd.fs, q = s.q, qi = s.qi, o = 1 - s.g; s.t += dt;
        if (!nd._amb) this._tiempos(nd);
        /* verde mínimo = lo que tarda un peatón en cruzar (s.pm lo fija cada peatón que sale a la cebra), nunca menos de 7 s; ámbar y todo rojo según la velocidad y el ancho del cruce (ITE) */
        if (s.f === 0 && s.iz) { if (s.t > 5 && (!qi[s.g] || s.t > 15)) { s.f = 1; s.t = 0; } } /* giro protegido: de 5 a 15 s */
        else if (s.f === 0) { const mn = Math.max(7, s.pm || 0), tope = Math.max(mn, Math.min(24, 10 + 1.6 * q[s.g])); if (s.t > mn && (q[o] > 0 || qi[o] > 0 || qi[s.g] > 0) && (q[s.g] === 0 || s.t > tope)) { s.f = 1; s.t = 0; s.pm = 0; } }
        else if (s.f === 1) { if (s.t > nd._amb) { s.f = 2; s.t = 0; } } else if (s.t > nd._rojo) { s.f = 0; s.t = 0; s.pm = 0; if (s.iz) s.iz = 0; else { if (q[o] > 0 || qi[o] > 0 || !qi[s.g]) s.g = o; s.iz = qi[s.g] > 0 ? 1 : 0; } } /* la flecha va primero y luego el verde de esa calle */
        q[0] = q[1] = 0; qi[0] = qi[1] = 0;
      }
    }

    /* ---------- zona viva: los autos y la gente se concentran donde mira la cámara, con la densidad de la calle y de la hora ---------- */
    _foco(dt) {
      const J = this.j, x = J.camTarget.x, z = J.camTarget.z, R = cl((J.camDist || 600) * 0.8 + 130, 250, 1300), F = this.F; this._ft = (this._ft || 0) + dt;
      if (F && F.ref === this.ref && this._ft < 4 && Math.hypot(F.x - x, F.z - z) < 40 && Math.abs(F.R - R) < 60) return F; this._ft = 0;
      const h = J.hora == null ? 12 : J.hora, pico = (a, s) => Math.exp(-((h - a) ** 2) / s), hv = (h >= 6 && h < 21.5 ? 0.72 : h >= 21.5 || h < 1 ? 0.42 : 0.32) + (V3.Cal.finde(J) ? 0.35 * pico(13, 7) + 0.4 * pico(20.5, 5) : 0.45 * pico(7.6, 2.2) + 0.2 * pico(12.6, 1.6) + 0.5 * pico(17.8, 3.5)); /* el fin de semana no hay hora pico: se sale a mediodía y de noche */
      const hab = J.sim ? (J.sim.pop || 0) + (J.sim.empleos || 0) : 0, gr = 0.75 + 0.75 * Math.min(1, hab / 60000), lotes = J.edificios ? J.edificios.lotes.size : 0, fl = lotes ? 0.25 + 0.75 * Math.min(1, lotes / 8) : 0.1;
      const N = { ref: this.ref, x, z, R, Rp: Math.min(R, 520), cv: [], cumV: [], cp: [], cumP: [], nC: 0, nP: 0, lleno: F && F.ref === this.ref && Math.hypot(F.x - x, F.z - z) < 260 }; let av = 0, ap = 0;
      const largo = (ch, r) => { let l = 0; const P = ch.pts; for (let i = 1; i < P.length; i++) if (Math.hypot(P[i].x - x, P[i].z - z) < r) l += P[i].s - P[i - 1].s; return l; };
      for (const ch of this.chV) { if (!V3.Conexion.ch(J, ch)) continue; const c = ch.pts[ch.pts.length >> 1]; if (Math.hypot(c.x - x, c.z - z) > R + ch.len) continue; const l = largo(ch, R); if (l < 8) continue; const rat = Math.min(1.6, ch._rat || 0), w = l * Math.max(1, ch.tp.carriles) * (ch.cls === 'auto' ? 0.034 : ch.tp.carriles > 2 ? 0.04 : 0.03) * (0.55 + 0.9 * rat) * (V3.esCallejon(ch) ? 0.3 : 1); av += w; N.cv.push(ch); N.cumV.push(av); }
      for (const ch of this.chP) { if (!V3.Conexion.ch(J, ch)) continue; const c = ch.pts[ch.pts.length >> 1]; if (Math.hypot(c.x - x, c.z - z) > N.Rp + ch.len) continue; const l = largo(ch, N.Rp); if (l < 4) continue; ap += l * (ch._pp / ch.len) * (ch.tp.carriles > 0 ? 1 : 3.2); N.cp.push(ch); N.cumP.push(ap); } /* calles peatonales: el triple de gente */
      N.nC = Math.min(1000, Math.round(av * hv * gr * fl)); N.nP = lotes ? Math.min(700, Math.round(ap / 7 * Math.min(1, lotes / 8) * Math.min(1, 0.3 + (h >= 6.5 && h < 21 ? 0.7 : h >= 21 || h < 0.5 ? 0.25 : 0)))) : 0; return (this.F = N);
    }
    /* punto de la calle dentro de la zona; con la zona ya llena se entra por el borde, para que nadie aparezca de la nada delante */
    _sitio(ch, a, b, r, borde) { const F = this.F; for (let i = 0; i < 6; i++) { const s = a + rnd() * (b - a), q = samp(ch, s), d = Math.hypot(q.x - F.x, q.z - F.z); if (d < r + 40 && (!borde || d > r * 0.62)) return s; } return null; }
    /* ---------- autos ---------- */
    _spawnCar(borde) {
      const F = this.F; if (!F || !F.cv.length) return; const ch = this._pick(F.cv, F.cumV), dir = rnd() < 0.5 ? 1 : -1, lanes = lanesFor(ch, dir); if (!lanes.length) return;
      const cA = dir > 0 ? ch.cutA : ch.cutB, cB = dir > 0 ? ch.cutB : ch.cutA, d1 = ch.len - cB; if (d1 - cA < 10) return;
      const bus = ch.tp.carriles >= 2 && ch.cls === 'via' && !V3.esCallejon(ch) && rnd() < 0.05, expo = !bus && V3.Vecindad.res && V3.Vecindad.res.vende > 0 && rnd() < Math.min(0.12, 0.03 + V3.Vecindad.res.vende / 6000) ? this._destinos().fuera.filter((q) => V3.Vecindad.camiones(q.x, q.z, 1) > 0) : NADA, kind = bus ? KBUS : expo.length ? KCAM : this.peso[(rnd() * this.peso.length) | 0], m = this.mod[kind], c = lanes[(rnd() * lanes.length) | 0], s = this._sitio(ch, Math.min(cA, cB) + 3, ch.len - Math.max(cA, cB) - 3, F.R, borde); if (s == null) return; const d = dir > 0 ? s : ch.len - s; if (d < cA + 3 || d > d1 - 3) return;
      const key = ch.id + '|' + dir + '|' + c; for (const o of this.cars) if (o.key === key && Math.abs(o.d - d) < (o.L + m.L) / 2 + 3.5) return;
      const sal = expo.length ? expo[(rnd() * expo.length) | 0] : null, viaje = sal && sal.ch !== ch ? { o: null, d: sal, m: 'lleva mercancía a ' + V3.Vecindad.nombreDe(sal.x, sal.z), ruta: null, i: 0 } : bus || rnd() > 0.55 ? null : this._viaje(ch, d);
      if (viaje && viaje.o && Math.abs(viaje.o.s - (dir > 0 ? d : ch.len - d)) > 60) viaje.o = null;
      const car = { viaje, id: this.cid++, kind, L: m.L, lat: kind === KMOTO ? (rnd() < 0.7 ? 0.85 : -0.8) + (rnd() - 0.5) * 0.3 : 0, col: bus || kind === KGUA ? uno(this.flo.bus) : kind === KTAXI ? this.flo.taxi : kind === KTRI ? uno(this.flo.tri) : PINTURA[(rnd() * PINTURA.length) | 0], st: 'ch', v: 0, wait: 0, stuck: 0, hasOcc: false, pitch: 0, vf: (0.85 + rnd() * 0.25) * m.v, x: 0, y: 0, z: 0, hx: 1, hz: 0 };
      this._enCadena(car, ch, dir, c, d); if (!this._elegir(car)) return; car.v = Math.min(car.vmax, 6) * 0.7; const p = pose(ch, dir, c, d, LIFT[ch.tipo] || 0.1); car.x = p.x; car.y = p.y; car.z = p.z; car.hx = p.hx; car.hz = p.hz; car.py = p.y; this.cars.push(car);
    }
    _enCadena(car, ch, dir, c, d) {
      car.ch = ch; car.dir = dir; car.c = c; car.d = d; car.key = ch.id + '|' + dir + '|' + c; car.d0 = dir > 0 ? ch.cutA : ch.cutB; car.d1 = Math.max(car.d0, ch.len - (dir > 0 ? ch.cutB : ch.cutA));
      car.vmax = V3.velVia(ch) * car.vf / (1 + Math.max(0, (ch._rat || 0) - 0.7) * 1.2); car.st = 'ch'; car.node = dir > 0 ? ch.nb : ch.na; car.arm = ch.id + ':' + (dir > 0 ? 1 : 0); car.lift = LIFT[ch.tipo] || 0.1; car.bah = 0;
    }
    /* ---------- viajes: cada auto sale de un edificio y va a otro ---------- */
    /* reparto de destinos: edificios agrupados por la calle a la que dan; se rehace cuando cambian la red o el número de edificios */
    _destinos() {
      const ed = this.j.edificios, k = ed ? ed.lotes.size : 0; if (this._ds && this._ds.ref === this.ref && Math.abs(this._ds.k - k) < 12 && this.t - this._ds.t < 90) return this._ds;
      const D = this._ds = { ref: this.ref, k, t: this.t, casa: [], trab: [], tienda: [], ind: [], en: new Map(), fuera: [] }; if (!k) return D; const L = [...ed.lotes.values()], paso = Math.max(1, Math.ceil(L.length / 900)), dsf = (Math.random() * paso) | 0;
      for (let i = dsf; i < L.length; i += paso) { const l = L[i]; if (!l.info || l.estado !== 'listo') continue; const f = l.front[l.front.length >> 1], c = this.j.calles.cercano(f[0], f[1], 30, (q) => q.cls === 'via' && q.tp.carriles > 0); if (!c) continue; const e = { l, ch: c.ch, s: c.p.s, x: f[0], z: f[1] }; (l.zona === 1 ? D.casa : l.zona === 2 ? D.tienda : D.ind).push(e); if (l.info.emp > 0) D.trab.push(e); let a = D.en.get(c.ch.id); if (!a) D.en.set(c.ch.id, (a = [])); a.push(e); }
      const S = V3.CFG.SZ; for (const ch of this.chV) for (const e of [0, 1]) { const q = e ? ch.pts[ch.pts.length - 1] : ch.pts[0]; if (q.x < 12 || q.z < 12 || q.x > S - 12 || q.z > S - 12) D.fuera.push({ l: null, ch, s: e ? ch.len : 0, x: q.x, z: q.z }); } /* salidas hacia la región */
      return D;
    }
    /* un viaje que pasa por esta calle: empieza en un edificio de aquí (o cercano) y termina donde toca según la hora */
    _viaje(ch, d) {
      const D = this._destinos(); if (!D.trab.length && !D.fuera.length) return null; const h = this.j.hora || 12, aqui = D.en.get(ch.id), o = aqui ? aqui[(rnd() * aqui.length) | 0] : null, uno = (a) => a[(rnd() * a.length) | 0], manana = h > 5 && h < 10, tarde = h > 15.5 && h < 20; let q = null, m = '';
      const u = rnd(); if (o && o.l.zona === 1) { if (u < (manana ? 0.75 : 0.4) && D.trab.length) { q = uno(D.trab); m = 'al trabajo'; } else if (D.tienda.length) { q = uno(D.tienda); m = 'de compras'; } }
      else if (o) { if (o.l.zona === 3 && u < 0.4 && D.tienda.length) { q = uno(D.tienda); m = 'a repartir mercancía'; } else if (D.casa.length) { q = uno(D.casa); m = tarde || u < 0.8 ? 'de vuelta a casa' : 'de visita'; } }
      if (!q || (D.fuera.length && rnd() < 0.08)) { if (D.fuera.length && (rnd() < 0.5 || !D.casa.length)) { q = uno(D.fuera); m = 'a otra ciudad'; } else if (D.casa.length) { q = uno(D.casa); m = 'de paso, a casa'; } }
      if (!q || q.ch === ch) return null; return { o, d: q, m, ruta: null, i: 0 };
    }
    /* ruta más rápida (tiempo, con el tráfico actual) de un extremo de calle a la calle de destino, respetando los sentidos únicos y los enlaces */
    _ruta(car) {
      const v = car.viaje, meta = v.d.ch, ini = car.arm, dist = new Map([[ini, 0]]), prev = new Map(), h = [[0, car.node, ini]], carr = car.ext && car.ext.bus ? lanesTodos : lanesFor; let fin = null, vis = 0, vu = null;
      const push = (x) => { h.push(x); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } }, pop = () => { const t = h[0], u = h.pop(); if (h.length) { h[0] = u; let i = 0; for (;;) { const a = 2 * i + 1, b = a + 1; let m = i; if (a < h.length && h[a][0] < h[m][0]) m = a; if (b < h.length && h[b][0] < h[m][0]) m = b; if (m === i) break; [h[m], h[i]] = [h[i], h[m]]; i = m; } } return t; };
      while (h.length && vis++ < (car.jug || car.ext ? 60000 : 2500)) { /* estado = brazo por el que se llega al cruce */
        const [t, nid, arm] = pop(); if (t > dist.get(arm)) continue; const nd = this.nodes.get(nid), own = nd && nd.arms.find((a) => a.key === arm); if (!own) continue; if (own.ch === meta && arm !== ini) { fin = arm; break; }
        const hx = -own.dx, hz = -own.dz;
        for (const a of nd.arms) {
          if ((a === own && !((car.jug || car.ext) && nd.arms.length === 1)) || !(a.ch.tp.carriles > 0) || !carr(a.ch, a.end === 0 ? 1 : -1).length) continue; /* el del jugador puede dar la vuelta en un fondo de saco */ const giro = cross2(hx, hz, a.dx, a.dz) * V3.mano;
          if (nd.enl && !(a.ch.cls === 'auto' && own.ch.cls === 'auto' ? hx * a.dx + hz * a.dz > 0.5 : (a.ch.cls === 'auto' || own.ch.cls === 'auto') && giro > 0.25)) continue;
          if (nd.isl && !this.j.calles.giroLibre(nid, hx, hz, a.dx, a.dz)) continue;
          const k = a.ch.id + ':' + (a.end ? 0 : 1), q = a.end ? a.ch.na : a.ch.nb, c = t + a.ch.len / (V3.velVia(a.ch) / (1 + Math.max(0, (a.ch._rat || 0) - 0.7) * 1.5)) + (nd.ctl && !a.pri ? 4 : 0) + (a === own && car.ext ? 20 : 0); if (k === ini && a.ch === meta && (!vu || c < vu[0])) vu = [c, arm, a.key]; /* da la vuelta a la manzana y vuelve a la misma calle */ if (c < (dist.has(k) ? dist.get(k) : 1e9)) { dist.set(k, c); prev.set(k, [arm, a.key]); push([c, q, k]); }
        }
      }
      if (!fin && !vu) return false; const R = []; if (!fin) { R.push(vu[2]); fin = vu[1]; } for (let k = fin; k !== ini; ) { const p = prev.get(k); R.push(p[1]); k = p[0]; } v.ruta = R.reverse(); v.i = 0; return true;
    }
    /* brazo que toca tomar según la ruta del viaje */
    _siguiente(car, cand) {
      const v = car.viaje; if (!v) return null; if (!v.ruta && !this._ruta(car)) { car.viaje = null; return null; }
      const a = cand.find((q) => q.key === v.ruta[v.i]); if (a) { v.i++; return a; } if (v.i >= v.ruta.length) return null; v.ruta = null; if (v.re = (v.re || 0) + 1, v.re > 2 || !this._ruta(car)) { car.viaje = null; return null; } const b = cand.find((q) => q.key === v.ruta[0]); if (b) v.i = 1; return b || null;
    }
    /* ¿hay hueco para entrar en la autopista o en la rotonda? mira a quien viene por detrás del punto de entrada */
    _hueco(c) {
      const nx = c.next, nd = this.nodes.get(c.node); if (!nx || !nd) return true; const p = { x: nx.conn.X[nx.conn.X.length - 1], z: nx.conn.Z[nx.conn.Z.length - 1] };
      for (const o of this.cars) { if (o === c || o.v < 0.3) continue; const pri = nx.slip ? o.st === 'ch' && o.ch === nx.ch && o.dir === nx.dir : o.st === 'ch' ? o.ch.cls === 'auto' || o.ch.rot : o.node === c.node; if (!pri) continue; const dx = p.x - o.x, dz = p.z - o.z, d = Math.hypot(dx, dz), al = dx * o.hx + dz * o.hz; if (d < 60 && al > -4 && al < o.v * 2.4 + 5 && Math.abs(-dx * o.hz + dz * o.hx) < 3) return false; } return true;
    }
    autoEn(x, z) { let b = null, bd = 6; for (const c of this.cars) { if (c.ext) continue; const d = Math.hypot(c.x - x, c.z - z); if (d < bd) { bd = d; b = c; } } return b; }
    /* ---------- salidas del mapa: la vía sigue por el horizonte y los autos también ---------- */
    /* finales de vía en el borde del mapa, con el camino que sigue fuera (horizonte.js) */
    _salidas() {
      const E = V3.Horizonte.estado, v = E ? E.ver | 0 : -1; if (this._sl && this._sl.ref === this.ref && this._sl.v === v && this._sl.E === E) return this._sl; const M = (this._sl = { ref: this.ref, v, E, m: new Map(), L: [] }), Z = V3.CFG.SZ;
      for (const nd of this.nodes.values()) { if (nd.arms.length !== 1) continue; const a = nd.arms[0], ch = a.ch; if (!(ch.tp.carriles > 0) || ch.len <= 6) continue; const q = a.end ? ch.pts[ch.pts.length - 1] : ch.pts[0]; if (q.x > 14 && q.z > 14 && q.x < Z - 14 && q.z < Z - 14) continue; const c = V3.Horizonte.salida(q.x, q.z); if (!c) continue; const o = { ch, end: a.end, c, x: q.x, z: q.z, k: 'fu' + nd.id }; M.m.set(nd.id, o); M.L.push(o); }
      return M;
    }
    /* punto del camino exterior; r = metros a la derecha del centro según el sentido de marcha */
    _poseFu(sl, dir, d, r) {
      const P = sl.c.p, s = dir > 0 ? d : sl.c.L - d; let a = 0, b = P.length - 2; while (a < b) { const m = (a + b + 1) >> 1; if (P[m].s <= s) a = m; else b = m - 1; } const A = P[a], B = P[a + 1], L = B.s - A.s || 1, t = (s - A.s) / L; let hx = (B.x - A.x) / L, hz = (B.z - A.z) / L; const x = A.x + (B.x - A.x) * t, z = A.z + (B.z - A.z) * t;
      { const u = t > 0.5 ? P[a + 2] : P[a - 1], w = Math.abs(t - 0.5); if (u) { const g = t > 0.5 ? [u.x - B.x, u.z - B.z] : [A.x - u.x, A.z - u.z], l = Math.hypot(g[0], g[1]) || 1; hx += (g[0] / l - hx) * w; hz += (g[1] / l - hz) * w; const n = Math.hypot(hx, hz) || 1; hx /= n; hz /= n; } } /* gira poco a poco de un tramo al siguiente */
      hx *= dir; hz *= dir; return { x: x - hz * r, z: z + hx * r, y: A.y + (B.y - A.y) * t + 0.4, hx, hz, tunel: false };
    }
    _entraFu(c, sl, dir, d, r) { c.st = 'fu'; c.sl = sl; c.dir = dir; c.d = d; c.r = r; c.key = sl.k + '|' + dir + '|' + Math.round(r * 2); c.next = null; c.sale = null; c.node = null; c.meta = null; c.viaje = null; c.hasOcc = false; c.esq = 0; c.vmax = V3.velVia(sl.ch) * c.vf; }
    _stepFu(c, dt) {
      const sl = c.sl, l = this.lanes.get(c.key), lead = l && c.li > 0 && l[c.li] === c ? l[c.li - 1] : null; let vt = c.vmax, gap = 1e9, vl = 0; if (lead) { gap = lead.d - c.d - (lead.L + c.L) / 2; vl = lead.v; } const falta = sl.c.L - c.d, dc = sl.end ? -1 : 1, ch = sl.ch, d0 = (sl.end ? ch.cutB : ch.cutA) + 0.5;
      if (c.dir < 0) { const u = this.lanes.get(ch.id + '|' + dc + '|' + c.c), q = u && u[u.length - 1]; if (q && falta < 60) { const g = falta + q.d - (q.L + c.L) / 2; if (g < gap) { gap = g; vl = q.v; } } }
      if (gap < 1e8) { vt = Math.min(vt, Math.sqrt(Math.max(0, vl * vl + 7 * Math.max(0, gap - 2.2)))); if (gap < 1.6) vt = gap < 0.7 ? 0 : Math.min(vt, vl * 0.6); }
      c.v = Math.max(0, c.v + cl(vt - c.v, -9 * dt, 2.6 * dt)); c.fr = 0; c.d += c.v * dt; let p;
      if (c.d >= sl.c.L) { if (c.dir > 0) { c.dead = 1; return; } this._enCadena(c, ch, dc, c.c, d0 + c.d - sl.c.L); if (c.trae) { const D = this._destinos(), T = D.tienda.length ? D.tienda : D.ind.length ? D.ind : D.trab; if (T.length) c.viaje = { o: null, d: T[(rnd() * T.length) | 0], m: 'trae mercancía de ' + c.trae, ruta: null, i: 0 }; c.trae = null; } if (!this._elegir(c)) { c.dead = 1; return; } p = pose(ch, dc, c.c, c.d, c.lift); } else p = this._poseFu(sl, c.dir, c.d, c.r);
      const D = Math.hypot(p.x - c.x, p.z - c.z); if (D > 0.01) c.pitch += (cl(Math.atan2(p.y - c.py, D), -0.35, 0.35) - c.pitch) * Math.min(1, dt * 6); c.py = p.y; c.x = p.x; c.y = p.y; c.z = p.z; c.hx = p.hx; c.hz = p.hz; c.tun = p.tunel;
    }
    /* mantiene autos yendo y viniendo por cada salida a la vista; los que llegan entran a la ciudad con un destino */
    _spawnFu(F, noche) {
      for (const sl of this._salidas().L) {
        if (Math.hypot(sl.x - F.x, sl.z - F.z) > F.R + 900) { sl.ya = 0; continue; } const n = { 1: 0, '-1': 0 }; for (const c of this.cars) if (c.st === 'fu' && c.sl === sl) n[c.dir]++;
        const ds = sl.end ? -1 : 1, dens = (sl.ch.cls === 'auto' ? 0.0075 : 0.0045) * (0.6 + 0.8 * Math.min(1.2, sl.ch._rat || 0)) * (1 - 0.6 * noche);
        for (const dir of [1, -1]) { const dch = dir > 0 ? -ds : ds, ls = lanesFor(sl.ch, dch); if (!ls.length) continue; const meta = Math.min(26, Math.max(1, Math.round(sl.c.L * dens * ls.length))); if (dir > 0 && sl.ya) continue; /* los que se van salen solos de la ciudad */
          for (let i = n[dir]; i < meta; i++) { const cam = rnd() < V3.Vecindad.camiones(sl.x, sl.z, dir), kind = cam ? KCAM : this.peso[(rnd() * this.peso.length) | 0], m = this.mod[kind], c = ls[(rnd() * ls.length) | 0], d = sl.ya ? 0 : rnd() * sl.c.L * 0.97, r = c * dch, key = sl.k + '|' + dir + '|' + Math.round(r * 2); if (this.cars.some((o) => o.key === key && Math.abs(o.d - d) < 26)) continue; if (sl.ya && rnd() > 0.02) break;
            const car = { viaje: null, id: this.cid++, kind, L: m.L, lat: 0, col: kind === KGUA ? uno(this.flo.bus) : kind === KTAXI ? this.flo.taxi : kind === KTRI ? uno(this.flo.tri) : PINTURA[(rnd() * PINTURA.length) | 0], v: 0, wait: 0, stuck: 0, hasOcc: false, pitch: 0, vf: (0.85 + rnd() * 0.25) * m.v, c, ch: sl.ch, lift: 0.1 }; this._entraFu(car, sl, dir, d, r); if (cam && dir < 0) car.trae = V3.Vecindad.nombreDe(sl.x, sl.z); car.v = car.vmax * 0.9; const p = this._poseFu(sl, dir, d, r); car.x = p.x; car.y = car.py = p.y; car.z = p.z; car.hx = p.hx; car.hz = p.hz; this.cars.push(car); } }
        sl.ya = 1;
      }
    }
    _elegir(car) { /* decide por dónde sigue al llegar al cruce y arma el conector */
      const nd = this.nodes.get(car.node); if (!nd) return false; const own = nd.arms.find((a) => a.key === car.arm); if (!own) return false; car.sale = null;
      if (nd.arms.length === 1 && !car.jug && !car.ext) { const sl = this._salidas().m.get(nd.id); if (sl) { car.next = null; car.sale = sl; car.d1 = car.ch.len; if (!car.viaje || !car.viaje.d.l) { car.meta = null; car.viaje = null; } return true; } }
      const carr = car.ext && car.ext.bus ? lanesTodos : lanesFor, hx = -own.dx, hz = -own.dz; let cand = nd.arms.filter((a) => a !== own && a.ch.tp.carriles > 0 && carr(a.ch, a.end === 0 ? 1 : -1).length);
      if (!cand.length) { if (!carr(own.ch, car.dir > 0 ? -1 : 1).length) return false; cand = [own]; }
      if (nd.enl) { /* enlace: solo se entra o se sale por la derecha, nunca se cruza la autopista */
        const der = (a) => cross2(hx, hz, a.dx, a.dz) * V3.mano > 0.25; cand = cand.filter((a) => a.ch.cls === 'auto' && own.ch.cls === 'auto' ? hx * a.dx + hz * a.dz > 0.5 : (a.ch.cls === 'auto' || own.ch.cls === 'auto') && der(a)); if (!cand.length) return false;
      }
      if (nd.isl) { cand = cand.filter((a) => a === own || this.j.calles.giroLibre(nd.id, hx, hz, a.dx, a.dz)); if (!cand.length) return false; }
      if (car.noIzq) { const s = cand.filter((a) => a !== own && !(cross2(hx, hz, a.dx, a.dz) * V3.mano < 0 && hx * a.dx + hz * a.dz <= 0.7)); if (s.length) cand = s; }
      if (car.noGiro) { const s = cand.filter((a) => a !== own && hx * a.dx + hz * a.dz > 0.7); if (s.length) cand = s; }
      const guia = car.noIzq || car.noGiro ? null : this._siguiente(car, cand); if (guia) cand = [guia];
      const w = cand.map((a) => { const dt = hx * a.dx + hz * a.dz; return a === own ? 0.02 : V3.esCallejon(a.ch) && !V3.esCallejon(own.ch) ? 0.12 : dt > 0.7 ? 3 : dt > -0.3 ? 1.5 : 0.3; }); let tot = 0; for (const x of w) tot += x; let r = rnd() * tot, B = cand[0]; for (let i = 0; i < cand.length; i++) { r -= w[i]; if (r <= 0) { B = cand[i]; break; } }
      const dir2 = B.end === 0 ? 1 : -1, lanes = carr(B.ch, dir2), turn = cross2(hx, hz, B.dx, B.dz), straight = hx * B.dx + hz * B.dz > 0.7; let c2;
      if (lanes.length === 1) c2 = lanes[0]; else if (straight) { /* de frente se conserva el carril: no se cambia dentro del cruce */ const der = (L, d) => L.slice().sort((a, b) => (b - a) * d * V3.mano), A = der(lanes, dir2), O = der(carr(car.ch, car.dir), car.dir), i = O.findIndex((q) => Math.abs(q - car.c) < 0.1); c2 = car.ext || i === 0 && O.length > 1 ? A[0] : i < 0 || O.length < A.length ? A[(rnd() * A.length) | 0] : O.length === A.length ? A[i] : A[Math.min(i, A.length - 1)]; } else { const sorted = lanes.slice().sort((a, b) => -a * dir2 + b * dir2); c2 = turn < 0 ? sorted[sorted.length - 1] : sorted[0]; } /* derecha = carril más a la derecha, izquierda = el más a la izquierda */
      const d0 = dir2 > 0 ? B.ch.cutA : B.ch.cutB, pa = pose(car.ch, car.dir, car.c, car.d1, car.lift), pb = pose(B.ch, dir2, c2, Math.min(d0, B.ch.len * 0.5), LIFT[B.ch.tipo] || 0.1);
      car.next = { ch: B.ch, dir: dir2, c: c2, d0: Math.min(d0, B.ch.len * 0.5), key: B.ch.id + '|' + dir2 + '|' + c2, conn: conector(pa, pb, B === own ? 0.8 : 0.38), giro: B === own ? -1 : straight ? 0 : turn * V3.mano > 0 ? 1 : -1, /* 1 = giro corto, sin cruzar el sentido contrario; -1 = giro largo */ vc: straight ? 8 : B === own ? 3.2 : 4.6 };
      const cs = C2(this).get(nd.id + '|' + own.key + '|' + B.key); /* canal de giro a la derecha: sale antes del cruce y no espera el semáforo */
      if (cs && turn * V3.mano > 0 && car.c === cs.c0 && car.d < car.ch.len - cs.d0 - 2) { car.d1 = car.ch.len - cs.d0; const p0 = pose(car.ch, car.dir, car.c, car.d1, car.lift), p1 = pose(B.ch, dir2, cs.c1, cs.d1, LIFT[B.ch.tipo] || 0.1), D = Math.hypot(p1.x - p0.x, p1.z - p0.z); Object.assign(car.next, { c: cs.c1, d0: cs.d1, key: B.ch.id + '|' + dir2 + '|' + cs.c1, conn: conector(p0, p1, 22 / D), giro: 1, vc: 6, slip: true }); }
      return true;
    }
    _cola(nx) { const l = this.lanes.get(nx.key); this._cv = 0; if (!l || !l.length) return 99; if (nx.slip) { let m = 99; for (const o of l) if (o.d > nx.d0) { const q = o.d - o.L / 2 - nx.d0; if (q < m) { m = q; this._cv = o.v; } } return m; } const o = l[l.length - 1]; this._cv = o.v; /* velocidad del último de la fila */ return o.d - o.L / 2 - nx.d0; }
    /* ---------- dentro del cruce: cada giro es un recorrido, y dos recorridos chocan o no según su forma ---------- */
    _rid(c) { const n = c.next; if (n.rid) return n.rid; const k = c.arm + '|' + c.c + '>' + n.key + (n.slip ? 's' : ''); let i = this.rids.get(k); if (!i) this.rids.set(k, (i = this.rids.size + 1)); return (n.rid = i); }
    /* cómo se estorban los recorridos de c y de o: { sig: hasta dónde van juntos (salen del mismo carril) } o { o: metro en que o deja libre el paso } o null */
    _choque(c, o) {
      const a = this._rid(c), b = this._rid(o); if (a === b) return IGUAL; const gr = c.L > 7 || o.L > 7, k = (a * 1048576 + b) * 2 + (gr ? 1 : 0); let r = this.cho.get(k); /* autobuses y camiones barren más ancho al girar */ if (r !== undefined) return r;
      const A = c.next.conn, B = o.next.conn, junto = c.arm === o.arm && Math.abs(c.c - o.c) < 0.1 && !c.next.slip === !o.next.slip; let fin = -1, sep = 0;
      for (let u = 0; ; u += 1) { const q = enConector(B, u); let cerca = false; for (let v = 0; v <= A.len + 0.99; v += 1) { const p = enConector(A, v); if ((p.x - q.x) ** 2 + (p.z - q.z) ** 2 < (gr ? 9.3 : 6)) { cerca = true; break; } } if (cerca) { fin = u; if (!sep) sep = 0; } else if (!sep && u > 0) sep = u; if (u >= B.len) break; }
      r = junto ? { sig: sep || B.len + 50 } : fin < 0 ? null : { o: fin }; this.cho.set(k, r); return r;
    }
    /* metros recorridos dentro del cruce (negativo: aún no entra) */
    _pr(o) { return o.st === 'cn' ? o.u : o.d - o.d1; }
    /* los que están dentro del cruce o ya tienen el paso */
    _en(nd) { return (nd.ocs = nd.ocs.filter((o) => !o.dead && o.next && o.node === nd.id && (o.hasOcc || o.st === 'cn'))); }
    _entra(nd, c) { if (!nd.ocs.includes(c)) nd.ocs.push(c); }
    /* ¿puede pasar? solo si nadie que tenga el paso va a cruzarse con él. Sin semáforo, a quien lleva más de 5 s esperando en otra calle le toca antes */
    _cabe(nd, c) {
      const e = nd.espA; if (!nd.sig && e && e !== c && !e.dead && !e.hasOcc && e.arm !== c.arm && e.wait > 5 && e.wait > c.wait) return false;
      for (const o of this._en(nd)) { if (o === c) continue; const q = this._choque(c, o); if (q && q.o != null && this._pr(o) - o.L / 2 < q.o) return false; }
      for (const m of (nd.sal = nd.sal.filter((q) => !q.o.dead && q.o.st === 'ch' && q.o.key === q.next.key && q.o.d - q.next.d0 < q.o.L / 2 + 1))) { if (m.o === c) continue; const q = this._choque(c, m); if (q && q.o != null && m.next.conn.len + m.o.d - m.next.d0 - m.L / 2 < q.o) return false; } /* los que acaban de salir y aún tienen la cola dentro */
      return true;
    }
    /* distancia libre hasta el que va delante por el mismo recorrido, dentro del cruce */
    _delante(nd, c) {
      let g = 1e9, v = 0; const pc = this._pr(c); for (const o of nd.ocs) { if (o === c || o.dead || o.st !== 'cn' || o.node !== c.node || !o.next) continue; const po = this._pr(o); if (po <= pc && !(po === pc && o.id < c.id)) continue; const q = this._choque(c, o); if (!q || q.sig == null || po - o.L / 2 > q.sig) continue; const d = po - pc - (o.L + c.L) / 2; if (d < g) { g = d; v = o.v; } } return g < 1e9 ? [g, v] : null;
    }
    /* giro a la izquierda con luz verde: espera a los que vienen de frente; si lleva mucho, le dan el paso */
    _frente(nd, c) {
      if (c.next.giro !== -1 || c.wait > 7) return true; const g = nd.grp.get(c.arm); for (const a of nd.arms) { if (a.key === c.arm || nd.grp.get(a.key) !== g) continue; const d = a.end ? 1 : -1; for (const k of lanesTodos(a.ch, d)) { const l = this.lanes.get(a.ch.id + '|' + d + '|' + k); if (!l) continue; for (const o of l) { const f = o.d1 - o.d; if (f > o.v * 3 + 6) break; if (o.v > 0.6 && o.next && o.next.giro >= 0 && !o.next.slip && this._choque(c, o)) return false; } } } return true;
    }
    /* quien viene de la calle secundaria (o gira a la izquierda) espera a que no venga nadie cerca por la que tiene preferencia */
    _despejado(nd, c) {
      for (const a of nd.arms) { if (!nd.pref.has(a.key) || a.key === c.arm) continue; const d = a.end ? 1 : -1; for (const k of lanesTodos(a.ch, d)) { const l = this.lanes.get(a.ch.id + '|' + d + '|' + k); if (!l) continue; for (const o of l) { const f = o.d1 - o.d; if (f > o.v * 3.6 + 3) break; if (o.v > 0.6 && !o.hasOcc) return false; } } } return true;
    }
    /* ---------- cambio de carril y bahía de giro a la izquierda ---------- */
    /* ¿cabe en el carril k a la altura d? */
    _hayHueco(car, key, d) { const l = this.lanes.get(key); if (l) for (const o of l) { if (o === car) continue; const g = o.d - d, m = (o.L + car.L) / 2; if (g >= 0 ? g < m + 2 + Math.max(0, car.v - o.v) * 1.2 : -g < m + 2 + o.v * 0.9) return false; } return true; }
    _aCarril(car, c2, d) { car.lc = (car.lc || 0) + (car.c - c2) * car.dir; car.c = c2; car.key = car.ch.id + '|' + car.dir + '|' + c2; let l = this.lanes.get(car.key); if (!l) this.lanes.set(car.key, (l = [])); l.push(car); l.sort((a, b) => b.d - a.d); l.forEach((o, i) => { if (o.key === car.key) o.li = i; });
      const nx = car.next; if (nx) nx.rid = null, nx.conn = conector(pose(car.ch, car.dir, c2, car.d1, car.lift), pose(nx.ch, nx.dir, nx.c, nx.d0, LIFT[nx.ch.tipo] || 0.1), 0.38); }
    _izquierda(car) {
      const e = car.dir > 0 ? 1 : 0, B = car.ch.bahia && car.ch.bahia[e]; if (!B || car.bah || car.next.giro !== -1 || car.next.ch === car.ch) return; const falta = car.d1 - car.d, ini = B.L + B.T * 0.75; if (falta > ini + 70) return;
      const ls = lanesFor(car.ch, car.dir), izq = ls.slice().sort((a, b) => Math.abs(a) - Math.abs(b))[0];
      if (falta > ini) { if (Math.abs(car.c - izq) > 0.1 && Math.abs(car.lc || 0) < 0.3 && car.v > 1) { const m = ls.filter((q) => Math.abs(q) < Math.abs(car.c) - 0.1).sort((a, b) => Math.abs(b) - Math.abs(a))[0]; if (m != null && this._hayHueco(car, car.ch.id + '|' + car.dir + '|' + m, car.d)) this._aCarril(car, m, car.d); } return; }
      if (Math.abs(car.c - izq) < 0.1) { if (falta > 9 && this._hayHueco(car, car.ch.id + '|' + car.dir + '|' + B.c, car.d)) { this._aCarril(car, B.c, car.d); car.bah = 1; return; } if (falta > B.L * 0.35) return; }
      /* no alcanzó a entrar en la bahía: sigue de frente o a la derecha y busca otra ruta */
      if (car.viaje) car.viaje.ruta = null; car.noIzq = 1; this._elegir(car); car.noIzq = 0;
    }
    /* distancia hasta el primer tramo cortado por una marcha en la calle del auto (d va en el sentido de la marcha del auto) */
    _corte(c) { let m = 1e9; for (const k of this.cortes) { if (k.id !== c.ch.id) continue; const a = c.dir > 0 ? k.a : c.ch.len - k.b, front = c.d + c.L / 2; if (front < a + 0.5) m = Math.min(m, a - front - 3); } return m; }
    _cede(car) { /* ¿hay alguien cruzando por delante? devuelve distancia de parada */
let sd = 1e9; for (const p of this.xp) { const dx = p.x - car.x, dz = p.z - car.z, f = dx * car.hx + dz * car.hz; if (f < -car.L / 2 || f > car.L / 2 + 6 + car.v * 1.8) continue; const r = -dx * car.hz + dz * car.hx, lat = Math.abs(r), va = (-p.hx * car.hz + p.hz * car.hx) * r; /* va < 0: camina hacia el carril */
        if (f < car.L / 2 + 0.6 && lat > 1.2) continue; /* ya está sobre la cebra: termina de pasar y la persona espera */ if (lat < 1.6 || (va < 0 && lat < 2.4 + 1.5 * Math.min(3, f / Math.max(2, car.v)))) sd = Math.min(sd, f - car.L / 2 - 1.4); } return sd;
    }
    /* límite de velocidad por curvatura del tramo: v = √(a·R) con a = 2,2 m/s²; las velocidades del juego van a 1 m/s = 5,3 km/h, o sea 1,47 m/s reales, así que v_juego ≈ √R. Se mira 27 m por delante */
    _vcurva(c) {
      const ch = c.ch; let K = ch._vk; if (K === undefined) K = ch._vk = this._curvas(ch); if (!K) return 1e9;
      const i = Math.max(0, Math.min(K.length - 1, Math.round(c.d / 3))); let m = 1e9; for (let k = 0; k <= 9; k++) { const j = c.dir > 0 ? i + k : i - k; if (j < 0 || j >= K.length) break; if (K[j] < m) m = K[j]; } return m;
    }
    _curvas(ch) {
      const p = ch.pts, n = p.length; if (n < 5 || ch.len < 12) return null; const K = new Float32Array(n).fill(99); let alguna = false;
      for (let i = 2; i < n - 2; i++) {
        const a = p[i - 2], b = p[i], d = p[i + 2], ux = b.x - a.x, uz = b.z - a.z, vx = d.x - b.x, vz = d.z - b.z, lu = Math.hypot(ux, uz), lv = Math.hypot(vx, vz); if (lu < 1e-3 || lv < 1e-3) continue;
        const th = Math.abs(Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz)); if (th < 0.01) continue; const R = (lu + lv) / 2 / th; if (R > 400) continue; K[i] = Math.sqrt(R); alguna = true;
      }
      return alguna ? K : null;
    }
    /* obras y choques en la calle: el auto frena, espera hueco en el carril de al lado y los rodea */
    _esquiva(c, dt, vt) {
      let meta = 0, lejos = 1e9; if (c.st === 'ch') for (const o of this.obst) {
        const dx = o.x - c.x, dz = o.z - c.z; if (dx * dx + dz * dz > 1600 || o.hx * c.hx + o.hz * c.hz < 0.5) continue; const f = dx * c.hx + dz * c.hz, r = (-dx * c.hz + dz * c.hx) * V3.mano;
        if (f > 27 || f < -o.l - c.L / 2 - 1 || Math.abs(r) > 2.7) continue; meta = Math.min(meta, r - 3); lejos = Math.min(lejos, f - o.l - c.L / 2);
      }
      const e = c.esq || 0; if (meta < 0) { vt = Math.min(vt, 4);
        if (e > meta + 0.4 && c.stuck < 9) for (const q of this.cars) { if (q === c || q.st !== 'ch') continue; const dx = q.x - c.x, dz = q.z - c.z, f = dx * c.hx + dz * c.hz, r = (-dx * c.hz + dz * c.hx) * V3.mano; if (f > -c.L - 2 && f < c.L + 2 && r + (q.esq || 0) < -1.2 && r + (q.esq || 0) > meta - 2) { if (lejos < 9) vt = 0; meta = e; break; } }
        if (e > meta + 0.8 && lejos < 3) vt = Math.min(vt, 1.5); }
      c.esq = Math.abs(meta - e) < 0.02 ? meta : e + cl(meta - e, -dt * Math.min(2, c.v), dt * Math.min(1.6, c.v)); return vt;
    }
    _stepCar(c, dt) {
      if (c.st === 'fu') { this._stepFu(c, dt); return; }
      let stopDist = this._cede(c), gap = 1e9, vl = 0, vt = c.vmax; if (c.lc) { const m = dt * Math.min(1.7, c.v * 0.35); c.lc = Math.abs(c.lc) <= m ? 0 : c.lc - Math.sign(c.lc) * m; } if (c.st === 'ch' && c.next && c.ch.bahia && !c.jug) this._izquierda(c); if (c.st === 'ch' && c.next && !c.jug) this._ordena(c);
      if (c.st === 'ch') { const vk = this._vcurva(c); if (vk < vt) vt = Math.max(2, vk); } /* en una curva se frena: aceleración lateral ≤ 2,2 m/s² */
      if (c.st === 'ch') {
        const list = this.lanes.get(c.key), lead = list && c.li > 0 && list[c.li] === c ? list[c.li - 1] : null, remain = c.d1 - c.d;
        if (lead) { gap = lead.d - c.d - (lead.L + c.L) / 2; vl = lead.v; }
        if (c.next) {
          if (remain < 45) { const n0 = this.nodes.get(c.node), q = !lead && n0 && this._delante(n0, c); if (q && q[0] < gap) { gap = q[0]; vl = q[1]; } vt = Math.min(vt, Math.sqrt(c.next.vc ** 2 + 6 * Math.max(0, remain))); /* llega al giro ya a la velocidad del giro */ }
          const tail = this._cola(c.next); if (remain < 45 && tail < 90) { const g = remain + c.next.conn.len + tail + c.next.d0 - c.next.d0 - c.L / 2; if (g < gap) { gap = g; vl = this._cv; } }
          const nd = this.nodes.get(c.node), front = c.d1 - (c.d + c.L / 2);
          if (c.next.slip) { if (!c.hasOcc && front < 6) { if (this._hueco(c) || c.wait > 8) { c.hasOcc = true; c.wait = 0; } else { stopDist = Math.min(stopDist, Math.max(0, front)); if (c.v < 0.6) c.wait += dt; } } }
          else if (nd && nd.ced && nd.ctl && front > -1.2) { /* enlace o rotonda: solo cede quien entra */
            if (!c.ch.rot && c.ch.cls !== 'auto' && !c.hasOcc) { if (front < 6 && tail > c.L + 2 && (this._hueco(c) || c.wait > 14) && this._cabe(nd, c)) { this._entra(nd, c); c.hasOcc = true; c.wait = 0; } else { stopDist = Math.min(stopDist, front); if (c.v < 0.6) c.wait += dt; } }
          } else if (nd && nd.ctl && front - (c.ch.cw[c.dir > 0 ? 1 : 0] ? 5.1 : 0) > -1.2 && !nd.lib.has(c.arm)) {
            const fl = front - (c.ch.cw[c.dir > 0 ? 1 : 0] ? 5.1 : 0); /* se para en la línea de pare, antes de la cebra */
            const nx = c.next, bloq = tail < c.L + (nx.ch.cw[nx.dir > 0 ? 0 : 1] ? 8 : 3); /* no entra si no cabe del otro lado sin pisar la cebra */
            if (nd.sig) { if (fl < 45 && !bloq) { const s = (nd.lider || nd).fs; if (s) (c.bah ? s.qi : s.q)[nd.grp.get(c.arm) || 0]++; } /* quien no cabe del otro lado no pide verde: así no se gasta en una calle llena */ const l = this._luz(nd, c.arm, c.bah); if (!c.hasOcc) { if (l === 0 || (l === 1 && fl > c.v * c.v / 7 + 1) || bloq) stopDist = Math.min(stopDist, fl);
                else if (fl < Math.max(4, c.v * c.v / 7 + 2)) { if (this._cabe(nd, c) && (c.bah || this._frente(nd, c))) { this._entra(nd, c); c.hasOcc = true; } else { stopDist = Math.min(stopDist, fl); if (c.v < 0.6) c.wait += dt; } } } }
            else if (!c.hasOcc && nd.pref.has(c.arm) && c.next.giro >= 0) { /* calle con preferencia: pasa sin detenerse si nadie está cruzando */ if (fl < Math.max(5, c.v * c.v / 7 + 2)) { if (!bloq && this._cabe(nd, c)) { this._entra(nd, c); c.hasOcc = true; } else { stopDist = Math.min(stopDist, fl); if (c.v < 0.6) c.wait += dt; } } }
            else if (!c.hasOcc) { stopDist = Math.min(stopDist, fl); if (fl < 2.2 && c.v < 0.6) { c.wait += dt; if (nd.espT !== this.t) { nd.espA = nd.espT > this.t - 0.2 ? nd.espB : null; nd.espB = null; nd.espT = this.t; } if (!bloq && (!nd.espB || c.wait > nd.espB.wait)) nd.espB = c; if (c.wait > 0.6 && !bloq && (!nd.pref.size || c.wait > 9 || this._despejado(nd, c)) && (this._cabe(nd, c) || (c.jug && c.wait > 12))) { this._entra(nd, c); c.hasOcc = true; } } }
          }
        }
        if (c.ch.pasos) { const dp = V3.Pasos.auto(c, lead); if (dp < stopDist) stopDist = dp; if (dp < 25) c.stuck = 0; } /* paso a nivel */
      } else {
        const rest = c.next.conn.len - c.u, tail = this._cola(c.next); vt = Math.min(vt, c.next.vc);
        const g = rest + tail - c.L / 2; if (tail < 90 && g < gap) { gap = g; vl = this._cv; }
{ const nd = this.nodes.get(c.node), q = nd && this._delante(nd, c); if (q && q[0] < gap) { gap = q[0]; vl = q[1]; } }
      }
      if (c.meta != null && c.st === 'ch') vt = Math.min(vt, Math.max(c.jug || c.ext ? 0 : 2.2, Math.sqrt(2 * 2.5 * Math.max(0, (c.jug || c.ext ? Math.min(c.meta, c.d1 - 1) - 0.4 : c.meta) - c.d))));
      if (c.st === 'ch' && this.cortes && this.cortes.length) { const dc = this._corte(c); if (dc < stopDist) stopDist = dc; if (dc < 40) c.stuck = 0; } /* marcha o protesta en la calle: esperan antes de la gente */
      if (stopDist < 1e8) vt = Math.min(vt, Math.sqrt(2 * 3.6 * Math.max(0, stopDist - 0.6)));
      if (gap < 1e8) { vt = Math.min(vt, Math.sqrt(Math.max(0, vl * vl + 7 * Math.max(0, gap - 2.2)))); if (gap < 1.6) vt = gap < 0.7 ? 0 : Math.min(vt, vl * 0.6); }
      { let em = 0; if (!c.jug) for (const e of this.emer) { const dx = e.x - c.x, dz = e.z - c.z; if (dx * dx + dz * dz < 900) { em = 1; break; } } if (em) vt = Math.min(vt, 3); c.ap = (c.ap || 0) + cl((em && c.st === 'ch' ? 1 : 0) - (c.ap || 0), -dt, 1.6 * dt); }
      if (this.obst.length || c.esq) vt = this._esquiva(c, dt, vt); /* ceden el paso a las sirenas: frenan y se arriman */
      if (c.ext) { if (c.meta != null && c.st === 'ch' && c.v < 0.5 && c.d > Math.min(c.meta, c.d1 - 1) - 1.4) c.paro = 1; if (c.paro) { vt = 0; c.stuck = 0; } } /* guiado: llegó a su parada */
      const v0 = c.v; c.v = Math.max(0, c.v + cl(vt - c.v, -9 * dt, 2.6 * dt)); c.fr = c.v < v0 - 1.1 * dt || (c.v < 0.25 && vt < 0.6) ? 0.25 : Math.max(0, (c.fr || 0) - dt); c.stuck = c.v < 0.15 ? c.stuck + dt : 0;
      const adv = c.v * dt; let p;
      if (c.st === 'ch') { c.d += adv; if (c.meta != null && !c.jug && !c.ext && c.d >= Math.min(c.meta, c.d1 - 1)) { if (V3.Parqueo) V3.Parqueo.llega(this, c); c.dead = 1; return; } /* llegó: entra al garaje de su destino */ if (c.d >= c.d1) { if (c.sale) { const sl = c.sale, r = c.c * c.dir; this._entraFu(c, sl, 1, c.d - c.d1, r); this._stepFu(c, 0); return; } if (!c.next) { c.dead = 1; return; } c.st = 'cn'; c.u = c.d - c.d1; { const nd = this.nodes.get(c.node); if (nd) this._entra(nd, c); } p = enConector(c.next.conn, c.u); } else p = pose(c.ch, c.dir, c.c, c.d, c.lift); }
      else { c.u += adv; if (c.u >= c.next.conn.len) { const nx = c.next, nd = this.nodes.get(c.node); if (nd) { nd.ocs = nd.ocs.filter((o) => o !== c); nd.sal.push({ o: c, arm: c.arm, c: c.c, L: c.L, next: nx }); if (nd.sal.length > 12) nd.sal.shift(); } c.hasOcc = false; c.wait = 0; if (!c.ext && c.viaje && c.viaje.ruta && c.viaje.i >= c.viaje.ruta.length) c.meta = nx.dir > 0 ? c.viaje.d.s : nx.ch.len - c.viaje.d.s; this._enCadena(c, nx.ch, nx.dir, nx.c, nx.d0 + (c.u - nx.conn.len)); if (c.ext && c.meta == null && c.viaje && c.viaje.d.ch === c.ch) { const e = c.dir > 0 ? c.viaje.d.s : c.ch.len - c.viaje.d.s; if (e > c.d - 1) { c.meta = e; c.viaje = null; } } if (!this._elegir(c)) { c.dead = 1; return; } p = pose(c.ch, c.dir, c.c, c.d, c.lift); } else p = enConector(c.next.conn, c.u); }
      const dxy = Math.hypot(p.x - c.x, p.z - c.z); if (dxy > 0.01) c.pitch += (Math.atan2(p.y - c.py, dxy) - c.pitch) * Math.min(1, dt * 6); c.pitch = cl(c.pitch, -0.35, 0.35); c.py = p.y;
      c.x = p.x; c.y = p.y; c.z = p.z; c.hx = p.hx; c.hz = p.hz; c.tun = p.tunel;
      if (c.stuck > (Math.hypot(c.x - this.F.x, c.z - this.F.z) < 140 ? 120 : 80) && !c.jug && !c.ext) c.dead = 1;
    }

    /* ---------- peatones ---------- */
    _spawnPed(borde) {
      const F = this.F; if (!F || !F.cp.length) return; const ch = this._pick(F.cp, F.cumP), dir = rnd() < 0.5 ? 1 : -1, c = ch.acs[(rnd() * ch.acs.length) | 0], a = ch.cutA + 1, b = ch.len - ch.cutB - 1; if (b - a < 4) return; const s = this._sitio(ch, a, b, F.Rp, borde); if (s == null) return;
      const p = Object.assign({ id: this.cid++, st: 'w', wait: 0, x: 0, y: 0, z: 0, hx: 1, hz: 0, hecho: new Set() }, V3.Gente.nuevo(false));
      this._pEnCadena(p, ch, dir, c, dir > 0 ? s : ch.len - s); this.peds.push(p); this._pPos(p);
      const q = V3.Agenda.acompana(this, p); if (q) { this._pEnCadena(q, ch, dir, c, p.d); this.peds.push(q); V3.Agenda.sigue(this, q); this._pPos(q); } /* pareja o adulto con niño */
    }
    /* ciclista: sale por una franja de ciclovía y rueda en el sentido de los autos de su lado */
    _spawnBici() {
      if (!this.chB.length) return; const ch = this._pick(this.chB, this.cumB), c = ch.cic[(rnd() * ch.cic.length) | 0], dir = mano(ch, c), a = ch.cutA + 1, b = ch.len - ch.cutB - 1; if (b - a < 4) return;
      const p = Object.assign({ id: this.cid++, st: 'w', wait: 0, x: 0, y: 0, z: 0, hx: 1, hz: 0, hecho: new Set() }, V3.Gente.nuevo(true));
      this._pEnCadena(p, ch, dir, c, a + rnd() * (b - a)); this.peds.push(p); this._pPos(p);
    }
    /* cada quien camina por su derecha de la acera y a su propia distancia del centro: no van en fila ni se atraviesan */
    _pc(p, ch, dir, c) { if (p.bici) return c; const f = ch.tp.franjas.find((q) => q.c === c && (q.t === 'acera' || q.t === 'paseo')), a = f ? cl(f.w / 2 - 0.45, 0, f.t === 'paseo' ? 2.2 : 0.8) : 0; if (p.lt == null) p.lt = 0.15 + rnd() * 0.85; return c + dir * a * p.lt; }
    _pEnCadena(p, ch, dir, c, d) { p.ch = ch; p.dir = dir; p.c = c; p.d = d; p.d1 = Math.max(0, ch.len - (dir > 0 ? ch.cutB : ch.cutA)); p.node = dir > 0 ? ch.nb : ch.na; p.arm = ch.id + ':' + (dir > 0 ? 1 : 0); p.st = 'w'; p.hecho = new Set(); }
    _pPos(p) { const q = pose(p.ch, p.dir, this._pc(p, p.ch, p.dir, p.c), p.d, 0.2); p.x = q.x; p.z = q.z; p.y = q.y; p.hx = q.hx; p.hz = q.hz; p.tun = q.tunel; }
    _pSigue(p) { /* llegó al borde del cruce: elige la esquina que sigue */
      const nd = this.nodes.get(p.node), own = nd && nd.arms.find((a) => a.key === p.arm), here = pose(p.ch, p.dir, this._pc(p, p.ch, p.dir, p.c), p.d1, 0.2);
      const lis = (ch) => (p.bici && ch.cic && ch.cic.length ? ch.cic : ch.acs), conAcera = (a) => { const l = lis(a.ch); return l && l.length; }; let B = null, c2 = 0;
      if (nd && own) {
        const q = samp(p.ch, p.dir > 0 ? p.d1 : p.ch.len - p.d1), svx = Math.sign(p.c) * -q.tz, svz = Math.sign(p.c) * q.tx, ss = Math.sign(cross2(own.dx, own.dz, svx, svz)) || 1, others = nd.arms.filter((a) => a !== own && conAcera(a));
        if ((nd.arms.length === 2 || nd.ent) && others.length) B = others[0]; /* frente a un callejón se sigue derecho por la acera */
        else { let best = 9; for (const a of others) { const cr = cross2(own.dx, own.dz, a.dx, a.dz) * ss; if (cr <= 0.02) continue; const ang = Math.acos(cl(own.dx * a.dx + own.dz * a.dz, -1, 1)); if (ang < best) { best = ang; B = a; } } }
      }
      let u = false; if (!B) { B = own; u = true; if (!B) return false; } if (p.bici && !(B.ch.cic && B.ch.cic.length)) return false; /* el ciclista sigue solo por ciclovías: si la calle siguiente no tiene, sale del mapa */
      const dir2 = B.end === 0 ? 1 : -1, d0 = Math.min(dir2 > 0 ? B.ch.cutA : B.ch.cutB, B.ch.len * 0.5); let bd = 1e9;
      let LL = lis(B.ch); if (p.bici && B.ch.cic && B.ch.cic.length) { const fl = LL.filter((k) => mano(B.ch, k) === dir2); if (fl.length) LL = fl; } for (const c of LL) { const pb = pose(B.ch, dir2, c, d0, 0.2); let dd = Math.hypot(pb.x - here.x, pb.z - here.z); if (u && B.ch === p.ch && Math.sign(c) === Math.sign(p.c) && B.ch.acs.some((k) => Math.sign(k) !== Math.sign(p.c))) dd += 50; if (dd < bd) { bd = dd; c2 = c; } }
      const pb = pose(B.ch, dir2, this._pc(p, B.ch, dir2, c2), d0, 0.2); p.next = { ch: B.ch, dir: dir2, c: c2, d: d0, conn: conector(here, pb, u ? 0.7 : 0.2) }; p.u = 0; p.st = 'c'; return true;
    }
    /* ¿hay un auto justo delante de los pies? */
    _tapado(p) { const x = p.x + p.hx * 0.8, z = p.z + p.hz * 0.8; for (const c of this.cars) { const dx = x - c.x, dz = z - c.z; if (dx * dx + dz * dz > 49 || Math.abs(c.y - p.y) > 2) continue; if (Math.abs(dx * c.hx + dz * c.hz) < c.L / 2 + 0.3 && Math.abs(-dx * c.hz + dz * c.hx) < 1.35) { if (Math.abs(-(p.x - c.x) * c.hz + (p.z - c.z) * c.hx) > 1.15) return true; } /* quien ya está delante del auto termina de cruzar */ } return false; }
    _stepPed(p, dt) {
      if (p.sig && V3.Agenda.sigue(this, p)) { p.vm = p.sig.vm; V3.Gente.avanza(p, dt, p.v * p.esc * (p.vm || 1)); this._pPos(p); return; } /* acompañante: va con el otro */
      if (V3.Gente.vida(this, p, dt)) { V3.Gente.avanza(p, dt, p.v * p.esc * 0.9); return; } const v = p.v * p.esc * (p.vm || 1); V3.Gente.avanza(p, dt, v);
      if (p.st === 'w') {
        const endi = p.dir > 0 ? 1 : 0, cw = p.ch.cw[endi], dz = p.ch.len - (p.dir > 0 ? p.ch.cutB : p.ch.cutA) - 2.2 + (p.zo == null ? (p.zo = (rnd() - 0.5) * 2) : p.zo); /* se reparten a lo ancho de la cebra */
        const prev = p.d; p.d += v * dt; if (p.ch.pasos && V3.Pasos.pie(p.ch, p.dir, prev, p.d)) p.d = prev; /* espera al tren */
        if (cw && !p.bici && !p.hecho.has(p.arm) && prev < dz && p.d >= dz) { p.hecho.add(p.arm); const op = p.ch.acs.filter((k) => Math.sign(k) !== Math.sign(p.c)); if (op.length && rnd() < 0.5) { p.st = 'e'; p.wait = 0; p.c2 = op[0]; p.d = dz; } }
        if (p.st === 'w' && p.d >= p.d1) { if (!this._pSigue(p)) p.dead = 1; else { const q = enConector(p.next.conn, 0); p.x = q.x; p.z = q.z; p.y = q.y; } }
        if (p.st === 'w') this._pPos(p);
      } else if (p.st === 'e') { /* espera en la cebra hasta que no vengan autos */
        p.wait += dt; let libre = true; const ni = this.nodes.get(p.dir > 0 ? p.ch.nb : p.ch.na), se = ni && ni.sig && (ni.lider || ni).fs; if (se) { /* con semáforo se cruza al empezar el rojo de esa calle, y esperar cuenta como pedir paso */ const g = ni.grp.get(p.ch.id + ':' + (p.dir > 0 ? 1 : 0)) || 0; se.q[1 - g] += 0.5; libre = se.g !== g && se.f === 0 && !se.iz && se.t < 5; } { const m = pose(p.ch, p.dir, 0, p.d, 0); for (const c of this.cars) if (c.v < 0.5 && Math.abs(c.x - m.x) + Math.abs(c.z - m.z) < 16) { const dx = m.x - c.x, dz = m.z - c.z; if (Math.abs(c.hx * m.hx + c.hz * m.hz) > 0.7 ? Math.abs(dx * m.hx + dz * m.hz) < c.L / 2 + 0.5 : Math.hypot(dx, dz) < c.L / 2 + 3) { libre = false; break; } } } /* hay un auto parado sobre la cebra */ if (libre) for (const c of this.cars) { if (c.v < 0.5) continue; const d = Math.hypot(c.x - p.x, c.z - p.z); if (d < 18 && (p.wait < 6 || d < c.v * c.v / 12 + 5)) { libre = false; break; } }
        if (libre && p.wait > 0.8) { p.st = 'x'; p.u = 0; p.tp = 0; const a = pose(p.ch, p.dir, this._pc(p, p.ch, p.dir, p.c), p.d, 0.2), b = pose(p.ch, p.dir, this._pc(p, p.ch, p.dir, p.c2), p.d, 0.2); p.ax = a.x; p.az = a.z; p.bx = b.x; p.bz = b.z; p.ay = a.y; p.by = b.y; p.cl = Math.hypot(b.x - a.x, b.z - a.z) || 1; if (se) se.pm = Math.max(se.pm || 0, se.t + p.cl / Math.max(0.5, v * 1.1) + 1.2); }
        else if (p.wait > (se ? 45 : 25)) p.st = 'w';
        if (p.st === 'e') this._pPos(p);
      }
      if (p.st === 'x') { if ((p.tp || 0) < 5 && this._tapado(p)) { p.tp = (p.tp || 0) + dt; return; } }
      if (p.st === 'x') {
        p.u += v * 1.1 * dt; const t = Math.min(1, p.u / p.cl); p.x = p.ax + (p.bx - p.ax) * t; p.z = p.az + (p.bz - p.az) * t; p.y = p.ay + (p.by - p.ay) * t + 0.2; p.hx = (p.bx - p.ax) / p.cl; p.hz = (p.bz - p.az) / p.cl;
        if (t >= 1) { p.c = p.c2; p.st = 'w'; this._pPos(p); }
      } else if (p.st === 'c') {
        p.u += v * dt; if (p.u >= p.next.conn.len) { const n = p.next; this._pEnCadena(p, n.ch, n.dir, n.c, n.d); this._pPos(p); } else { const q = enConector(p.next.conn, p.u); p.x = q.x; p.z = q.z; p.y = q.y + 0.2; p.hx = q.hx; p.hz = q.hz; }
      }
    }

    /* ---------- bucle ---------- */
    update(dt) {
      if (!this.on || !this.j.calles || !this.j.calles.chains) return; if (this.j.calles.chains !== this.ref) this._grafo();
      dt = Math.min(dt, 0.4); V3.Agenda.tick(this.j); const n = Math.max(1, Math.ceil(dt / 0.05)), h = dt / n;
      const lotes = this.j.edificios ? this.j.edificios.lotes.size : 0, f = Math.min(1, lotes / 8), noche = V3.nightK || 0, F = this._foco(dt), nP = F.nP; let par = 0; for (const c of this.cars) if (c.v < 0.3) par++; this._atasco = (this._atasco || 0) + (par / Math.max(20, this.cars.length) - (this._atasco || 0)) * Math.min(1, dt / 6);
      const nC = Math.round(F.nC * (1 - cl((this._atasco - 0.3) * 2, 0, 0.45))); /* con atasco entran menos autos hasta que se despeja */
      { const q = (o, r) => Math.hypot(o.x - F.x, o.z - F.z) > r; for (const c of this.cars) if (c.st === 'ch' ? !c.jug && !c.ext && q(c, F.R + 120) : c.st === 'fu' && q(c, F.R + 3200)) c.dead = 1; for (const p of this.peds) if (!p.bici && p.st === 'w' && q(p, F.Rp + 90)) p.dead = 1; }
      const nBi = this.chB.length && lotes ? Math.min(70, Math.round(this.totB / 90 * f * (1 - 0.7 * noche))) : 0;
      this.obst = V3.Calzada ? V3.Calzada.estorbos(this.j) : [];
      this.emer = this.j.vida ? this.j.vida.movs.filter((m) => m.sirena && m.dir > 0 && m.wait <= 0).map((m) => m.mesh.position) : []; if (V3.Manejo.on && V3.Manejo.sir) this.emer.push(V3.Manejo.p);
      for (let k = 0; k < n; k++) {
        this.t += h; this._fases(h); this.lanes = new Map(); this.xp = this.peds.filter((p) => p.st === 'x');
        for (const c of this.cars) { if (c.st !== 'cn') { let l = this.lanes.get(c.key); if (!l) this.lanes.set(c.key, (l = [])); l.push(c); } }
        for (const m of this.mn || []) { const d = m.tipo === 'lot' ? (m.paso ? m.d0 : m.fase === 0 ? m.d0 + (m.dA - m.d0) * Math.min(1, m.t / m.T) : m.fase === 1 ? m.dA : m.fase === 2 && m.t < 2.5 ? m.dA : m.fase === 5 && m.t > 1.8 ? m.dE : null) : m.tipo === 'in' ? (m.fase === 0 ? m.d0 + (m.dA - m.d0) * Math.min(1, m.t / m.T) : m.fase === 2 && m.t > 3.4 ? null : m.dA) : m.fase === 2 && m.t > 0.7 ? m.d0 + 4 : null; if (d == null) continue; const k = m.ch.id + '|' + m.dir + '|' + m.c; let l = this.lanes.get(k); if (!l) this.lanes.set(k, (l = [])); l.push({ key: k, d, d1: 1e9, v: 0, L: m.L + 1, maniobra: 1 }); } /* quien se está parqueando ocupa el carril */
        for (const l of this.lanes.values()) { l.sort((a, b) => b.d - a.d); l.forEach((c, i) => { c.li = i; }); }
        const paso = (q, r) => { q._ac = (q._ac || 0) + h; if (!q.jug && q._ac + h <= 0.051 && !W.ve(q.x, q.y || 0, q.z, r)) return 0; const e = q._ac; q._ac = 0; return e; }, W = V3.Vista; /* lo que no se ve avanza a pasos de 0,05 s, el mismo tope de siempre, en vez de en cada cuadro */
        for (const c of this.cars) { const e = paso(c, 30); if (e) this._stepCar(c, e); }
        for (const p of this.peds) { const e = paso(p, 12); if (e) this._stepPed(p, e); } V3.Gente.dentro(this, h);
        this.cars = this.cars.filter((c) => !c.dead); this.peds = this.peds.filter((p) => !p.dead);
        this._spawnFu(F, noche); let nu = 0; for (const c of this.cars) if (c.st !== 'fu' && !c.ext) nu++; if (nu < nC) { const fa = nC - nu, lle = fa < nC * 0.35 && F.lleno; for (let i = 0; i < (lle ? 5 : 24); i++) this._spawnCar(lle); } else if (nu > nC + 8) { const c = this.cars[(rnd() * this.cars.length) | 0]; if (c && !c.jug && !c.ext && c.st === 'ch' && c.v < 14 && Math.hypot(c.x - this.j.camTarget.x, c.z - this.j.camTarget.z) > 80) { c.dead = 1; } }
        if (this.chB.length) { let nb = 0; for (const p of this.peds) if (p.bici) nb++; if (nb < nBi) this._spawnBici(); else if (nb > nBi + 4) { const p = this.peds.find((q) => q.bici && Math.hypot(q.x - this.j.camTarget.x, q.z - this.j.camTarget.z) > 80); if (p) p.dead = 1; } }
        if (this.peds.length < nP) { const lle = this.peds.length > nP * 0.65 && F.lleno; for (let i = 0; i < (lle ? 5 : 24); i++) this._spawnPed(lle); } else if (this.peds.length > nP + 8) { const p = this.peds[(rnd() * this.peds.length) | 0]; if (p && Math.hypot(p.x - this.j.camTarget.x, p.z - this.j.camTarget.z) > 80) p.dead = 1; }
      }
      if (V3.Parqueo) V3.Parqueo.paso(this, dt);
      this._dibujar();
    }
    _dibujar() {
      const cnt = this.mod.map(() => [0, 0]), cam = this.j.cam.position, fx = this.fx || (this.fx = new V3.Veh.Efectos(this.j)), M = this._M || (this._M = { instanceMatrix: { array: new Float32Array(16) } }), A = M.instanceMatrix.array; fx.ini();
      for (const c of this.cars) {
        if (c.jug || c.ext || (c.tun && !V3.Manejo.tun)) continue; /* el del jugador lo dibuja manejo.js */ if (!V3.Vista.ve(c.x, c.y, c.z, 30)) continue; const m = this.mod[c.kind], d2 = (c.x - cam.x) ** 2 + (c.y - cam.y) ** 2 + (c.z - cam.z) ** 2, q = d2 < (V3.Perfil.ligero ? 2500 : 40000) ? 0 : 1, o = q ? m.lejos : m.cerca, i = cnt[c.kind][q]++; if (i >= (q ? 500 : 300)) { cnt[c.kind][q]--; continue; }
        const cp = Math.cos(c.pitch), sp = Math.sin(c.pitch), hx = c.hx * cp, hz = c.hz * cp, ap = ((c.ap || 0) * 0.9 + (c.lat || 0) + (c.esq || 0)) * V3.mano + (c.lc || 0);
        this._mat(M, 0, c.x - c.hz * ap, c.y + 0.02, c.z + c.hx * ap, hx, sp, hz, 1, 1, 1); o.instanceMatrix.array.set(A, i * 16); o.setColorAt(i, c.col);
        fx.coche(A, m, c.fr > 0, c.next && c.next.giro && (c.st === 'cn' || c.d1 - c.d < 32) ? c.next.giro * V3.mano : 0, null);
      }
      if (V3.Parqueo) V3.Parqueo.dibujar(this, cnt, cam, fx, M, A); /* autos que entran y salen de los parqueos */
      fx.sueltos(); fx.fin(); this._aparcar(0.05);
      this.mod.forEach((m, i) => [m.cerca, m.lejos].forEach((o, q) => V3.sube(o, cnt[i][q])));
      const G = V3.Gente, sub = !!(this.j.transporte && this.j.transporte.vista === 'subte'); G.ini(this.scene); G.xray(sub);
      if (!sub && V3.Civ) V3.Civ.gente(G, cam); /* multitudes de protestas y fiestas: peatones comunes; van primero para que nunca falten cuando hay mucha gente */
      if (!sub) for (const p of this.peds) { if (p.tun) continue; const dx = p.x - cam.x, dz = p.z - cam.z; if (dx * dx + dz * dz > 360000 || !V3.Vista.ve(p.x, p.y || 0, p.z, 12)) continue; G.fig(p, G.lod(p, dx * dx + dz * dz + cam.y * cam.y)); }
      if (V3.Estaciones && V3.Estaciones.gente) V3.Estaciones.gente(G, cam); /* pasajeros en paradas y estaciones */
      if (!sub && V3.Obras && V3.Obras.gente) V3.Obras.gente(G, cam); /* obreros de las obras */
      if (!sub) V3.Ciud.gente(G); /* la persona que se sigue */
      if (!sub && V3.Animales) V3.Animales.gente(G, cam); /* animales de las granjas */
      if (!sub && V3.Sentir) V3.Sentir.gente(G, cam); /* visitantes de los parques */
      if (!sub && V3.SinHogar) V3.SinHogar.gente(G, cam); /* gente de los campamentos */
      G.fin();
      let s = 0; for (const sm of this.sems) {
        if (!V3.Vista.ve(sm.x, sm.y, sm.z, 8)) continue; const nd = this.nodes.get(sm.nid); if (!nd) continue; const st = this._luz(nd, sm.chid + ':' + sm.end, sm.izq), dy = st === 0 ? 5.075 : st === 1 ? 4.745 : 4.415;
        const lh = V3.urb().semH && !sm.izq ? (dy - 4.745) * 1.25 : 0, hz = V3.urb().semH && !sm.izq; this._mat(this.lm, s, sm.x - sm.dz * lh, sm.y + (hz ? 4.65 : dy), sm.z + sm.dx * lh, sm.dx, 0, sm.dz, 1, 1, 1); this.lm.setColorAt(s, LUZ[st === 2 ? 2 : st === 1 ? 1 : 0]); s++;
      }
      V3.sube(this.lm, s); if (V3.IATrafico) V3.IATrafico.frame(this);
    }
  }
  Trafico.util = { samp, pose, lanesFor, lanesTodos, LIFT };
  V3.Trafico = Trafico;
})();
