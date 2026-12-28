/* Vallesol v3 — intercambios de autopista (diamante y trébol) y rampas de enlace.
   Se colocan sobre una autopista recta: la vía transversal pasa elevada por encima y las rampas salen y entran por la derecha
   con un ángulo suave. Las rampas son vías de un solo sentido (perfil «rampa»); el tráfico las usa porque cada rampa nace o muere
   en un nodo de la autopista (regla de enlace de autos.js: solo se entra y se sale por la derecha). */
(function () {
  'use strict';
  const V3 = window.V3, TIPOS = V3.TIPOS_VIA, { WL } = V3.CFG, C = V3.Calles.prototype;
  V3.INTERCAMBIOS = {
    diamante: { nombre: 'Intercambio diamante', icon: '♦️', desc: 'Una avenida cruza por encima de la autopista y cuatro rampas (dos de salida y dos de entrada) la conectan. Se coloca como un objeto: elige el lugar, gíralo y ajusta el tamaño con la barra, y se conecta solo a las autopistas y calles abiertas cercanas (o se monta sobre una autopista recta).' },
    trebol: { nombre: 'Intercambio trébol', icon: '☘️', desc: 'La avenida cruza por encima; cada giro a la izquierda usa un lazo de 270° y los giros a la derecha rampas exteriores. Más grande y caro, sin semáforos. Se coloca como un objeto: elige el lugar, gíralo y ajusta el tamaño con la barra, y se conecta solo a las autopistas y calles abiertas cercanas (o se monta sobre una autopista recta).' },
    trompeta: { nombre: 'Enlace en T (trompeta)', icon: '🎺', desc: 'Para una avenida que termina en la autopista: dos rampas directas por la derecha y dos giros a la izquierda en trompeta, sin cruces ni semáforos. Se coloca como un objeto: elige el lugar, gíralo y ajusta el tamaño con la barra, y se conecta solo a las autopistas y calles abiertas cercanas (o se monta sobre una autopista recta).' },
    turbina: { nombre: 'Intercambio turbina', icon: '🌀', desc: 'Avenida elevada sobre la autopista y ocho rampas direccionales que giran en espiral a su alrededor: ningún giro cruza a otro. Grande y caro. Se coloca como un objeto: elige el lugar, gíralo y ajusta el tamaño con la barra, y se conecta solo a las autopistas y calles abiertas cercanas (o se monta sobre una autopista recta).' },
    apilado: { nombre: 'Viaducto apilado (3 pisos)', icon: '🏗️', desc: 'Autopista a nivel, rampas de giro a la izquierda en el primer piso y la avenida en el segundo piso. Ocho rampas direccionales. El más grande y caro. Se coloca como un objeto: elige el lugar, gíralo y ajusta el tamaño con la barra, y se conecta solo a las autopistas y calles abiertas cercanas (o se monta sobre una autopista recta).' },
  };
  /* rampa de un solo sentido: un carril (el sentido es el del trazo) con hombros a ambos lados */
  V3.definirPerfil('rampa', 'Rampa de enlace', [{ t: 'hombro', w: 1.6 }, { t: 'carril', w: 4.4, dir: 'b' }, { t: 'hombro', w: 1.6 }], { lotes: false, desc: 'Un carril, un solo sentido.' });
  Object.assign(TIPOS.rampa, { derivado: true, vel: 14, costo: 14, rampa: true });
  const TH = 0.2; /* ángulo de unión con la autopista: 11,5° (antes 22°; AASHTO usa 2-5° en la divergencia, pero la rampa nace en el eje y debe separarse a tiempo) */
  const bez = (p0, c1, c2, p3, n) => { const o = []; for (let k = 0; k <= n; k++) { const t = k / n, u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t; o.push([a * p0[0] + b * c1[0] + c * c2[0] + d * p3[0], a * p0[1] + b * c1[1] + c * c2[1] + d * p3[1]]); } return o; };
  const largoPoli = (P) => { let l = 0; for (let i = 1; i < P.length; i++) l += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); return l; };
  const rampaBez = (p0, c1, c2, p3) => { const L = largoPoli([p0, c1, c2, p3]); return bez(p0, c1, c2, p3, Math.max(4, Math.round(L / 42))); };

  /* geometría local (a = a lo largo de la autopista, b = hacia la derecha del sentido a): lista de rutas */
  const GEOM = {
    diamante(D, Vt, H) {
      const c = Math.cos(TH), s = Math.sin(TH), I = (a) => a, R = [];
      const TP = [0, Vt], TM = [0, -Vt];
      R.push({ n: 'Salida', pts: rampaBez([-D, 0], [-D + 100 * c, 100 * s], [-100, Vt], TP) });
      R.push({ n: 'Entrada', pts: rampaBez(TP, [100, Vt], [D - 115 * c, 115 * s], [D, 0]) });
      R.push({ n: 'Salida', pts: rampaBez([D, 0], [D - 100 * c, -100 * s], [100, -Vt], TM) });
      R.push({ n: 'Entrada', pts: rampaBez(TM, [-100, -Vt], [-D + 115 * c, -115 * s], [-D, 0]) });
      R.push({ n: 'Avenida', tipo: 'avenida', pts: [[0, -Vt - 110], TM] });
      R.push({ n: 'Avenida', tipo: 'avenida', pts: [TM, TP], nivel: 1, alt: H });
      R.push({ n: 'Avenida', tipo: 'avenida', pts: [TP, [0, Vt + 110]] });
      return R;
    },
    trebol(D, Vt, H) {
      const c = Math.cos(TH), s = Math.sin(TH), R = [], Vo = 175, Vm = 96, Du = 62;
      const OP = [0, Vo], OM = [0, -Vo], MP = [0, Vm], MM = [0, -Vm];
      /* rampas exteriores (giros a la derecha) */
      R.push({ n: 'Salida', pts: rampaBez([-D - 40, 0], [-D - 40 + 100 * c, 100 * s], [-130, Vo], OP) });
      R.push({ n: 'Entrada', pts: rampaBez(OP, [130, Vo], [D + 40 - 115 * c, 115 * s], [D + 40, 0]) });
      R.push({ n: 'Salida', pts: rampaBez([D + 40, 0], [D + 40 - 100 * c, -100 * s], [130, -Vo], OM) });
      R.push({ n: 'Entrada', pts: rampaBez(OM, [-130, -Vo], [-D - 40 + 115 * c, -115 * s], [-D - 40, 0]) });
      /* lazos (giros a la izquierda): cuadrante (+a,+b) sale de la autopista y entra en la avenida hacia el centro, etc. */
      const lazo = (sa, sb, desde) => { /* sa,sb = signos del cuadrante; la ruta se invierte si el lazo nace en la avenida */
        const A0 = [sa * Du, 0], A1 = [sa * (Du + 100 * c), sb * 100 * s], Mn = [0, sb * Vm], tx = -sa * 0.6, tz = -sb * 0.8, A2 = [Mn[0] - tx * 95, Mn[1] - tz * 95], P = rampaBez(A0, A1, A2, Mn);
        return desde ? P : P.reverse();
      };
      R.push({ n: 'Lazo', pts: lazo(1, 1, true) });
      R.push({ n: 'Lazo', pts: lazo(-1, 1, false) });
      R.push({ n: 'Lazo', pts: lazo(-1, -1, true) });
      R.push({ n: 'Lazo', pts: lazo(1, -1, false) });
      R.push({ n: 'Avenida', tipo: 'avenida', pts: [[0, -Vo - 110], OM, MM] });
      R.push({ n: 'Avenida', tipo: 'avenida', pts: [MM, MP], nivel: 1, alt: H });
      R.push({ n: 'Avenida', tipo: 'avenida', pts: [MP, OP, [0, Vo + 110]] });
      return R;
    },
  };

  /* ocho rampas direccionales (turbina y apilado): R = giros a la derecha (exteriores, a nivel), L = giros a la izquierda (interiores).
     Nodos de la vía transversal: ±Vo (rampas R) y ±Vm (rampas L, extremos del puente). Cada cuadrante tiene una R fuera y una L dentro, sin cruzarse. */
  const OCHO = (o) => {
    const { D1, Du, Vo, Vm, nL, nP, alt } = o, c = Math.cos(TH), s = Math.sin(TH), R = [];
    const OP = [0, Vo], OM = [0, -Vo], MP = [0, Vm], MM = [0, -Vm];
    /* derechas */
    R.push({ n: 'Salida', pts: rampaBez([-D1, 0], [-D1 + 115 * c, 115 * s], [-Vo * 0.55, Vo], OP) });
    R.push({ n: 'Entrada', pts: rampaBez(OP, [Vo * 0.55, Vo], [D1 - 100 * c, 100 * s], [D1, 0]) });
    R.push({ n: 'Salida', pts: rampaBez([D1, 0], [D1 - 115 * c, -115 * s], [Vo * 0.55, -Vo], OM) });
    R.push({ n: 'Entrada', pts: rampaBez(OM, [-Vo * 0.55, -Vo], [-D1 + 100 * c, -100 * s], [-D1, 0]) });
    /* izquierdas: salen del eje de la autopista y llegan al eje de la vía transversal por el lado de su cuadrante */
    const k = Vm * 0.7, e = 110;
    R.push({ n: 'Giro izq.', nivel: nL, alt, pts: rampaBez([-Du, 0], [-Du + e * c, -e * s], [-k, -Vm], MM) });
    R.push({ n: 'Giro izq.', nivel: nL, alt, pts: rampaBez([Du, 0], [Du - e * c, e * s], [k, Vm], MP) });
    R.push({ n: 'Giro izq.', nivel: nL, alt, pts: rampaBez(MM, [k, -Vm], [Du - e * c, -e * s], [Du, 0]) });
    R.push({ n: 'Giro izq.', nivel: nL, alt, pts: rampaBez(MP, [-k, Vm], [-Du + e * c, e * s], [-Du, 0]) });
    R.push({ n: 'Avenida', tipo: 'avenida', pts: [[0, -Vo - 110], OM, MM] });
    R.push({ n: 'Avenida', tipo: 'avenida', pts: [MM, MP], nivel: nP, alt });
    R.push({ n: 'Avenida', tipo: 'avenida', pts: [MP, OP, [0, Vo + 110]] });
    return R;
  };
  GEOM.turbina = (D, Vt, H) => OCHO({ D1: 310, Du: 215, Vo: 230, Vm: 115, nL: 0, nP: 1, alt: H });
  GEOM.apilado = () => OCHO({ D1: 380, Du: 260, Vo: 330, Vm: 200, nL: 1, nP: 2, alt: 7 });
  GEOM.trompeta = (D, Vt, H) => {
    const c = Math.cos(TH), s = Math.sin(TH), Vo = 220, Vm = 120, Du = 200, D1 = 290, k = Vm * 0.7, e = 110, R = [], OP = [0, Vo], MP = [0, Vm];
    R.push({ n: 'Salida', pts: rampaBez([-D1, 0], [-D1 + 115 * c, 115 * s], [-Vo * 0.55, Vo], OP) });
    R.push({ n: 'Entrada', pts: rampaBez(OP, [Vo * 0.55, Vo], [D1 - 100 * c, 100 * s], [D1, 0]) });
    R.push({ n: 'Giro izq.', nivel: 1, alt: H, pts: rampaBez([Du, 0], [Du - e * c, e * s], [k, Vm], MP) });
    R.push({ n: 'Giro izq.', nivel: 1, alt: H, pts: rampaBez(MP, [-k, Vm], [-Du + e * c, e * s], [-Du, 0]) });
    R.push({ n: 'Avenida', tipo: 'avenida', pts: [[0, Vo + 130], OP, MP] });
    return R;
  };
  C.planIntercambio = function (tipo, x, z, esc, rot) {
    const K = esc || 0.6;
    const res = { ok: false, razon: '', piezas: [], costo: 0, tipo: 'rampa', nivel: 0, puente: false, rutas: [], inter: tipo }, D = { trebol: 215, diamante: 250, trompeta: 300, turbina: 320, apilado: 390 }[tipo] || 250, H = 8;
    const sn = this.segNear(x, z, 'auto', 30, 0); let ux, uz, q;
    if (sn) { /* sobre una autopista existente: se alinea con ella y la reemplaza en ese tramo */
      const na = this.nodes.get(sn.seg.a), nb = this.nodes.get(sn.seg.b); q = sn.q; ux = nb.x - na.x; uz = nb.z - na.z; const l = Math.hypot(ux, uz) || 1; ux /= l; uz /= l;
    } else { /* objeto prefabricado libre: trae su propia autopista y se conecta solo a lo que tenga cerca */
      q = { x, z }; let ang = rot == null ? 0 : rot;
      if (rot == null) { let bd = 700; for (const n of this.nodes.values()) { if (n.segs.size !== 1) continue; const sg = this.segs.get([...n.segs][0]); if (!sg || TIPOS[sg.tipo].cls !== 'auto' || (sg.nivel | 0)) continue; const d = Math.hypot(n.x - x, n.z - z); if (d > 60 && d < bd) { bd = d; ang = Math.atan2(n.z - z, n.x - x); res.alineado = true; } } }
      ux = Math.cos(ang); uz = Math.sin(ang); res.libre = true; res.ang = ang;
    }
    const W = (a, b) => [q.x + ux * a - uz * b, q.z + uz * a + ux * b];
    /* la autopista debe seguir recta a lo largo de todo el intercambio */
    if (sn) for (let a = -(D * K + 40); a <= D * K + 40; a += 30) { const p = W(a, 0), c = this.cercano(p[0], p[1], 30, (ch) => ch.cls === 'auto'); if (!c || c.d > 5) { res.razon = 'La autopista debe ser recta a lo largo de ' + Math.round(2 * (D * K + 40)) + ' m'; return res; } }
    const geo = GEOM[tipo](D, 105, H); if (V3.mano < 0) for (const r of geo) r.pts = r.pts.map((p) => [-p[0], p[1]]); /* por la izquierda, el enlace es su espejo */ let costo = 0; res.esc = K; for (const r of geo) r.pts = r.pts.map((p) => [p[0] * K, p[1] * K]);
    if (res.libre) { const Lh = D * K + 60; geo.unshift({ n: 'Autopista', tipo: 'autopista', pts: [[-Lh, 0], [Lh, 0]], puerto: 'auto' }); }
    for (const r of geo) {
      const tp = TIPOS[r.tipo || 'rampa'], nv = r.nivel | 0; r.w = r.pts.map((p) => W(p[0], p[1])); r.tipoVia = r.tipo || 'rampa';
      for (let i = 0; i < r.w.length; i++) {
        const p = r.w[i]; if (!this.mundo.inside(p[0], p[1], 12)) { res.razon = 'El intercambio se sale del mapa'; return res; }
        if (this.mundo.propia && !this.mundo.propia(p[0], p[1])) { res.razon = 'Parte del intercambio cae en terreno sin comprar'; return res; }
        if (this.mundo.heightAt(p[0], p[1]) < WL + 0.4) { res.razon = 'El agua impide construir aquí'; return res; }
        if (i) { const a = r.w[i - 1], len = Math.hypot(p[0] - a[0], p[1] - a[1]); costo += len * tp.costo * (nv ? 2.2 : 1); if (!nv) res.piezas.push({ a: { x: a[0], z: a[1] }, b: { x: p[0], z: p[1] } });
          /* no puede cortar otra vía existente a nivel */
          if (!nv) for (const o of this.segs.values()) { if ((o.nivel | 0) !== 0) continue; const A = this.nodes.get(o.a), B = this.nodes.get(o.b), hit = V3.segInter(a[0], a[1], p[0], p[1], A.x, A.z, B.x, B.z); if (!hit) continue; if (TIPOS[o.tipo].cls === 'auto' && (i === 1 || i === r.w.length - 1)) continue; res.razon = 'Hay otra vía en el camino del intercambio'; return res; } }
      }
    }
    /* puertos: extremos libres de la autopista propia y de la avenida (los que no comparten punto con rampas) */
    const usado = new Map(), key = (p) => Math.round(p[0] / 2) + ':' + Math.round(p[1] / 2); res.puertos = [];
    for (const r of geo) { if (r.tipoVia === 'avenida' || r.puerto) continue; for (const p of [r.w[0], r.w[r.w.length - 1]]) usado.set(key(p), 1); }
    for (const r of geo) { if (r.tipoVia !== 'avenida' && !r.puerto) continue; for (const [k, p, p2] of [[0, r.w[0], r.w[1]], [1, r.w[r.w.length - 1], r.w[r.w.length - 2]]]) { if (usado.has(key(p)) && !r.puerto) continue; res.puertos.push({ x: p[0], z: p[1], dx: p[0] - p2[0], dz: p[1] - p2[1], cls: r.puerto ? 'auto' : 'via', tipo: r.puerto ? 'autopista' : 'avenida' }); } }
    res.rutas = geo; res.costo = costo; res.ok = true; return res;
  };
  /* nodo en un punto: reutiliza uno cercano, parte la autopista si el punto cae sobre ella, o crea uno nuevo */
  C._nodoIC = function (x, z) {
    for (const n of this.nodes.values()) if (Math.hypot(n.x - x, n.z - z) < 3) return n;
    const s = this.segNear(x, z, 'auto', 2, 0); if (s && s.q.t > 0.01 && s.q.t < 0.99) return this._node({ corta: s.seg.id, x: s.q.x, z: s.q.z });
    return this._newNode(x, z);
  };
  C.hacerIntercambio = function (plan) {
    const antes = new Set(this.nodes.keys());
    for (const r of plan.rutas) {
      let prev = null;
      for (const p of r.w) { const n = this._nodoIC(p[0], p[1]); if (prev && prev !== n) { let dup = false; for (const sid of n.segs) { const s = this.segs.get(sid); if (s.a === prev.id || s.b === prev.id) dup = true; } if (!dup) this._newSeg(prev.id, n.id, r.tipoVia, false, true, r.nivel | 0, r.alt || 0, null); } prev = n; }
    }
    this.rebuild(); const nuevos = plan.puertos || []; let con = 0;
    for (const pt of nuevos) con += this._conectarPuerto(pt, antes) ? 1 : 0;
    plan.conectados = con; if (con) this.rebuild();
  };
  /* une un puerto del intercambio con la vía existente más cercana (extremo libre primero; si no, un nodo o un punto de una calle) */
  C._conectarPuerto = function (pt, antes) {
    const auto = pt.cls === 'auto', R = auto ? 450 : 170; let mej = null, bs = 1e9;
    for (const n of this.nodes.values()) {
      if (antes && !antes.has(n.id)) continue; if (n.segs.size === 0) continue;
      let ok = false; for (const sid of n.segs) { const sg = this.segs.get(sid); if (sg && TIPOS[sg.tipo].cls === pt.cls && sg.tipo !== 'rampa' && !(sg.nivel | 0)) ok = true; } if (!ok) continue;
      const dx = n.x - pt.x, dz = n.z - pt.z, d = Math.hypot(dx, dz); if (d < 12 || d > R) continue;
      const hl = Math.hypot(pt.dx, pt.dz) || 1, cs = (dx * pt.dx + dz * pt.dz) / (d * hl); if (cs < (auto ? 0.8 : 0.35)) continue; /* debe quedar enfrente del puerto */
      const sc = d * (n.segs.size === 1 ? 1 : 1.6) + (1 - cs) * 120; if (sc < bs) { bs = sc; mej = { x: n.x, z: n.z }; }
    }
    if (!mej && !auto) { const hl = Math.hypot(pt.dx, pt.dz) || 1; for (let d = 25; d <= 90 && !mej; d += 10) { const px = pt.x + pt.dx / hl * d, pz = pt.z + pt.dz / hl * d, sg = this.segNear(px, pz, 'via', 6, 0); if (sg && sg.seg.tipo !== 'rampa' && sg.q.t > 0.03 && sg.q.t < 0.97) mej = { x: sg.q.x, z: sg.q.z }; } }
    if (!mej) return false;
    const pl = this.plan(pt.x, pt.z, mej.x, mej.z, pt.tipo, {}); if (!pl.ok) return false;
    this.aplicar(pl, { diferir: true }); return true;
  };
})();
