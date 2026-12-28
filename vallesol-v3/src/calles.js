/* Vallesol v3 — red de vías: calles, avenidas, carreteras, autopistas y ferrocarril a CUALQUIER ángulo.
   Los trazos rectos entre nodos se unen en cadenas y se redondean con arcos suaves. Cada cadena se dibuja
   como cinta sobre el terreno (el terreno se nivela debajo) y lleva una tubería/cable por debajo (componentes conectados). */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, TIPOS = V3.TIPOS_VIA, { SP } = V3.VIA, { WL } = V3.CFG; let SZ = V3.CFG.SZ; V3.CFG.on.push(() => { SZ = V3.CFG.SZ; });
  const NIVEL_H = 6.5, NIVEL_D = 9, NIVEL_COSTO = { 0: 1, 1: 2.2, 2: 3.4, 3: 4.8, '-1': 3.2 };
  const TESELA = 480; /* lado (m) de los cuadros en que se dibuja la red */

  /* quita los puntos que quedan casi en línea recta (error < 0,35 m): así la curva de cada esquina puede usar todo el tramo recto vecino y no solo los ~16 m hasta el siguiente nodo de 36 m, y el radio de la norma (autopista 300 m, avenida 80 m…) se cumple de verdad */
  function sinColineales(P) {
    const n = P.length, keep = new Uint8Array(n); keep[0] = keep[n - 1] = 1; const st = [[0, n - 1]];
    if (Math.hypot(P[0][0] - P[n - 1][0], P[0][1] - P[n - 1][1]) < 6) { const m = n >> 1; keep[m] = 1; st.length = 0; st.push([0, m], [m, n - 1]); } /* anillo cerrado (rotonda): sin esto el punto inicial y el final coinciden y el anillo se borraba entero */
    while (st.length) { const [a, b] = st.pop(); if (b - a < 2) continue; const ax = P[a][0], az = P[a][1], dx = P[b][0] - ax, dz = P[b][1] - az, L = Math.hypot(dx, dz) || 1e-9; let m = -1, mi = -1;
      for (let i = a + 1; i < b; i++) { const d = Math.abs((P[i][0] - ax) * dz - (P[i][1] - az) * dx) / L; if (d > m) { m = d; mi = i; } }
      if (m > 0.35) { keep[mi] = 1; st.push([a, mi], [mi, b]); } }
    return P.filter((_, i) => keep[i]);
  }
  function smoothPath(P, r) {
    if (P.length < 3) return P.map((p) => p.slice());
    P = sinColineales(P); if (P.length < 3) return P.map((p) => p.slice());
    const out = [P[0].slice()];
    for (let i = 1; i < P.length - 1; i++) {
      const a = P[i - 1], b = P[i], c = P[i + 1];
      let d1x = b[0] - a[0], d1z = b[1] - a[1], d2x = c[0] - b[0], d2z = c[1] - b[1];
      const l1 = Math.hypot(d1x, d1z), l2 = Math.hypot(d2x, d2z); d1x /= l1; d1z /= l1; d2x /= l2; d2z /= l2;
      const th = Math.acos(V3.clamp(d1x * d2x + d1z * d2z, -1, 1));
      if (th < 0.03) { out.push(b.slice()); continue; }
      const t = Math.min(r * Math.tan(Math.min(th, 2.6) / 2), 0.46 * l1, 0.46 * l2);
      const p1 = [b[0] - d1x * t, b[1] - d1z * t], p2 = [b[0] + d2x * t, b[1] + d2z * t], n = Math.max(4, Math.ceil(th * 6));
      for (let k = 0; k <= n; k++) { const u = k / n, w = 1 - u; out.push([w * w * p1[0] + 2 * w * u * b[0] + u * u * p2[0], w * w * p1[1] + 2 * w * u * b[1] + u * u * p2[1]]); }
    }
    out.push(P[P.length - 1].slice());
    return out;
  }
  function resample(P) {
    const out = [{ x: P[0][0], z: P[0][1], s: 0 }]; let acc = 0, s = 0;
    for (let i = 1; i < P.length; i++) {
      let ax = P[i - 1][0], az = P[i - 1][1]; const bx = P[i][0], bz = P[i][1], L = Math.hypot(bx - ax, bz - az); if (L < 1e-6) continue;
      let pos = 0;
      while (acc + (L - pos) >= SP) { const adv = SP - acc; pos += adv; acc = 0; s += SP; out.push({ x: ax + (bx - ax) * (pos / L), z: az + (bz - az) * (pos / L), s }); }
      acc += L - pos;
    }
    const last = P[P.length - 1], e = out[out.length - 1];
    if (Math.hypot(last[0] - e.x, last[1] - e.z) > 0.5) out.push({ x: last[0], z: last[1], s: s + Math.hypot(last[0] - e.x, last[1] - e.z) });
    else { e.x = last[0]; e.z = last[1]; }
    return out;
  }

  class Calles {
    constructor(scene, mundo, arboles) {
      this.scene = scene; this.mundo = mundo; this.arboles = arboles;
      this.nodes = new Map(); this.segs = new Map(); this.nid = 1; this.sid = 1;
      this.chains = []; this.rotondas = []; this.hash = new Map(); this.comp = new Map();
      this.teselas = new Map(); /* la red se dibuja por cuadros de 480 m: al trazar o quitar una calle solo se rehacen los que tocó */
      this.onChange = []; this.bloqueado = null; this.puentes = true; this.version = 0;
    }
    _tesela(x, z) { return Math.floor(x / TESELA) * 1000 + Math.floor(z / TESELA); }
    clear() { this.nodes.clear(); this.segs.clear(); this.chains = []; this.rotondas = []; this.hash.clear(); this.nid = this.sid = 1; this.rebuild(true); }
    /* ---------- consulta ---------- */
    nodeAt(x, z, cls, r) {
      let best = null, bd = r;
      for (const n of this.nodes.values()) { const d = Math.hypot(n.x - x, n.z - z); if (d < bd && [...n.segs].some((s) => TIPOS[this.segs.get(s).tipo].cls === cls)) { bd = d; best = n; } }
      return best;
    }
    segNear(x, z, cls, r, nv) {
      let best = null, bd = 1e9;
      for (const s of this.segs.values()) {
        if (TIPOS[s.tipo].cls !== cls) continue;
        if (nv != null && (s.nivel | 0) !== nv) continue;
        const a = this.nodes.get(s.a), b = this.nodes.get(s.b), q = V3.ptSeg(x, z, a.x, a.z, b.x, b.z), lim = TIPOS[s.tipo].hw + r;
        if (q.d < lim && q.d < bd) { bd = q.d; best = { seg: s, q }; }
      }
      return best;
    }
    /* ---------- planificar un trazo recto de p0 a p1 ---------- */
    plan(x0, z0, x1, z1, tipo, opts) {
      opts = opts || {}; const tp = TIPOS[tipo], cls = tp.cls, res = { ok: false, razon: '', piezas: [], costo: 0, largo: 0, puente: false, tipo };
      const m = opts.libre ? -5 : 3, nv = opts.nivel | 0; res.nivel = nv; res.alt = nv ? Math.max(1, Math.min(40, +opts.alt || (nv > 0 ? NIVEL_H : NIVEL_D))) : 0; res.plano = null;
      if (!this.mundo.inside(x0, z0, m) || !this.mundo.inside(x1, z1, m)) { res.razon = 'Fuera del mapa'; return res; }
      if (!opts.libre && this.mundo.propia) { const nn = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 30)); for (let q = 0; q <= nn; q++) if (!this.mundo.propia(x0 + (x1 - x0) * q / nn, z0 + (z1 - z0) * q / nn)) { res.razon = 'Terreno sin comprar'; return res; } }
      const snap = (x, z, ox, oz) => {
        const n = this.nodeAt(x, z, cls, 9); if (n) return { nodo: n.id, x: n.x, z: n.z, t: 0 };
        let s = this.segNear(x, z, cls, 1.5, nv);
        /* un trazo que termina a pocos metros de la orilla de otra calle y llega de frente a ella se une a su eje (antes quedaba un cabo redondo pisando la acera de la otra) */
        if (!s && cls === 'via' && !opts.libre && ox != null) { const s2 = this.segNear(x, z, cls, 7, nv); if (s2 && s2.q.t > 0.02 && s2.q.t < 0.98) { const a = this.nodes.get(s2.seg.a), b = this.nodes.get(s2.seg.b), sl = Math.hypot(b.x - a.x, b.z - a.z) || 1, vl = Math.hypot(x - ox, z - oz) || 1, cs = Math.abs(((b.x - a.x) * (x - ox) + (b.z - a.z) * (z - oz)) / (sl * vl)); const lado = ((x - s2.q.x) * (s2.q.x - ox) + (z - s2.q.z) * (s2.q.z - oz)) > 0; if (cs < 0.8 && !lado) s = s2; } }
        if (s && s.q.t > 0.02 && s.q.t < 0.98) { const a = this.nodes.get(s.seg.a), b = this.nodes.get(s.seg.b); if (Math.min(Math.hypot(s.q.x - a.x, s.q.z - a.z), Math.hypot(s.q.x - b.x, s.q.z - b.z)) > 4) return { corta: s.seg.id, x: s.q.x, z: s.q.z, t: 0 }; }
        if (cls === 'via' && nv === 0 && !opts.libre) { /* una calle puede terminar en la autopista: queda un enlace de entrada y salida */
          const na = this.nodeAt(x, z, 'auto', 16); if (na && na.segs.size > 1 && [...na.segs].every((q) => !(this.segs.get(q).nivel | 0))) return { nodo: na.id, x: na.x, z: na.z, t: 0, enl: true };
          const h = this.segNear(x, z, 'auto', 3, 0); if (h) { const a = this.nodes.get(h.seg.a), b = this.nodes.get(h.seg.b); if (Math.min(Math.hypot(h.q.x - a.x, h.q.z - a.z), Math.hypot(h.q.x - b.x, h.q.z - b.z)) > 4) return { corta: h.seg.id, x: h.q.x, z: h.q.z, t: 0, enl: true }; }
        }
        return { x, z, t: 0 };
      };
      let A = snap(x0, z0, x1, z1), B = snap(x1, z1, x0, z0); B.t = 1;
      /* cruce con un pequeño desvío: si el trazo termina en una calle a pocos metros de otra calle que sale de enfrente (casi en línea), se alinea con ella
         y se hace un cruce de cuatro brazos en vez de dos «T» desfasadas. Solo se mueve el extremo del trazo nuevo: la calle de enfrente y el resto no se tocan. */
      if (cls === 'via' && nv === 0 && !opts.libre) {
        const alinea = (e, o) => {
          if (!e.corta || e.enl || o.corta === e.corta) return e; const s = this.segs.get(e.corta); if (!s || TIPOS[s.tipo].cls !== 'via' || (s.nivel | 0) !== 0) return e;
          let vx = e.x - o.x, vz = e.z - o.z; const vl = Math.hypot(vx, vz); if (vl < 8) return e; vx /= vl; vz /= vl; let mej = null;
          for (const nid of [s.a, s.b]) {
            const N = this.nodes.get(nid); if (!N || N.segs.size !== 3 || (o.nodo && o.nodo === nid)) continue; const d = Math.hypot(N.x - e.x, N.z - e.z); if (d < 4 || d > 22) continue;
            for (const sid of N.segs) { if (sid === s.id) continue; const c = this.segs.get(sid), tc = TIPOS[c.tipo]; if (!c || tc.cls !== 'via' || (c.nivel | 0) !== 0) continue; const M = this.nodes.get(c.a === nid ? c.b : c.a); let wx = M.x - N.x, wz = M.z - N.z; const wl = Math.hypot(wx, wz) || 1; wx /= wl; wz /= wl;
              /* la calle de enfrente sigue en la dirección del trazo (±25°) y el trazo llega hasta N sin pasar por el otro lado de la calle */
              const nx = N.x - o.x, nz = N.z - o.z, nl = Math.hypot(nx, nz) || 1; if (wx * vx + wz * vz < 0.9 || (wx * nx + wz * nz) / nl < 0.85) continue; if (!mej || d < mej.d) mej = { d, N }; }
          }
          return mej ? { nodo: mej.N.id, x: mej.N.x, z: mej.N.z, t: e.t, alineado: true } : e;
        };
        const A2 = alinea(A, B), B2 = alinea(B, A); if (B2.alineado) { B2.t = 1; res.alineado = true; } if (A2.alineado) res.alineado = true; A = A2; B = B2;
      }
      const L = Math.hypot(B.x - A.x, B.z - A.z);
      if (L < 6) { res.razon = 'Muy corto'; return res; }
      if (A.nodo && A.nodo === B.nodo) { res.razon = 'Mismo punto'; return res; }
      for (const [e, o] of [[A, B], [B, A]]) if (e.enl) { /* el enlace debe llegar de costado, a nivel y sobre tierra */
        const c = this.cercano(e.x, e.z, 12, (ch) => ch.cls === 'auto'); if (c && c.p.bridge) { res.razon = 'La autopista va sobre un puente aquí: conecta en otro punto'; return res; }
        if (c) { const sn = Math.abs(((o.x - e.x) * c.p.tz - (o.z - e.z) * c.p.tx) / L); if (sn < 0.42) { res.razon = 'El enlace llega demasiado de lado: acércate más de frente a la autopista'; return res; } }
        if (L < 24 && !o.nodo) { res.razon = 'Muy corto para un enlace con la autopista'; return res; } res.enlace = true;
      }
      const cuts = [A, B];
      for (const s of this.segs.values()) {
        const sc = TIPOS[s.tipo].cls; const a = this.nodes.get(s.a), b = this.nodes.get(s.b);
        const hit = V3.segInter(A.x, A.z, B.x, B.z, a.x, a.z, b.x, b.z);
        if (!hit) continue;
        if ((s.nivel | 0) !== nv) continue; /* paso a desnivel: no se cruzan */
        if (sc !== cls) { if ((A.enl && (hit.t < 0.03 || A.corta === s.id || s.a === A.nodo || s.b === A.nodo)) || (B.enl && (hit.t > 0.97 || B.corta === s.id || s.a === B.nodo || s.b === B.nodo))) continue; if (!opts.libre && ((cls === 'via' && sc === 'auto') || (cls === 'auto' && sc === 'via') || (cls === 'rail' && sc === 'auto') || (cls === 'auto' && sc === 'rail'))) { res.razon = sc === 'auto' || cls === 'auto' ? 'Cruza una autopista: pásala con un puente (nivel +1) o termina la calle en ella para hacer un enlace' : ''; if (res.razon) return res; } continue; }
        if (hit.t < 0.015 || hit.t > 0.985) continue;
        if (A.nodo && (s.a === A.nodo || s.b === A.nodo)) continue;
        if (B.nodo && (s.a === B.nodo || s.b === B.nodo)) continue;
        if (A.corta === s.id || B.corta === s.id) continue;
        if (hit.u < 0.04) cuts.push({ nodo: s.a, x: a.x, z: a.z, t: hit.t }); else if (hit.u > 0.96) cuts.push({ nodo: s.b, x: b.x, z: b.z, t: hit.t });
        else cuts.push({ corta: s.id, x: hit.x, z: hit.z, t: hit.t });
      }
      cuts.sort((p, q) => p.t - q.t);
      const cc = [cuts[0]];
      for (let i = 1; i < cuts.length; i++) { const p = cc[cc.length - 1], q = cuts[i]; if (Math.hypot(p.x - q.x, p.z - q.z) < 3) { if (i === cuts.length - 1) { cc[cc.length - 1] = q; } continue; } cc.push(q); }
      for (let i = 0; i < cc.length - 1; i++) {
        const p = cc[i], q = cc[i + 1];
        if (p.nodo && q.nodo) { let dup = false; for (const sid of this.nodes.get(p.nodo).segs) { const s = this.segs.get(sid); if ((s.a === q.nodo || s.b === q.nodo)) dup = true; } if (dup) continue; }
        const len = Math.hypot(q.x - p.x, q.z - p.z);
        { const ns = Math.max(1, Math.ceil(len / 36)); let prev = p; /* el tramo se parte en nodos cada ~36 m */
          for (let k = 1; k <= ns; k++) { const cur = k === ns ? q : { x: V3.lerp(p.x, q.x, k / ns), z: V3.lerp(p.z, q.z, k / ns), t: V3.lerp(p.t || 0, q.t || 0, k / ns) }; res.piezas.push({ a: prev, b: cur, len: len / ns }); prev = cur; } }
        res.largo += len;
        /* terreno: puentes y bloqueos */
        let wet = 0; const n = Math.max(2, Math.ceil(len / 8));
        for (let k = 0; k <= n; k++) {
          const x = V3.lerp(p.x, q.x, k / n), z = V3.lerp(p.z, q.z, k / n);
          if (this.mundo.heightAt(x, z) < WL + 0.3) wet++;
          if (!opts.libre && this.bloqueado && this.bloqueado(x, z, tp.hw)) { res.razon = 'Hay un edificio en el camino'; return res; }
        }
        if (wet && nv < 0) { res.razon = 'Un túnel no puede ir bajo el agua'; return res; }
        if (wet && nv === 0) { res.puente = true; res.largoAgua = (res.largoAgua || 0) + wet * len / (n + 1); const PU = V3.PUENTES[opts.pu] || V3.PUENTES.viga; res.costo += len * tp.costo * 2.2 * (wet / (n + 1)) * PU.f; if (!opts.libre && !this.puentes) { res.razon = 'Necesitas desbloquear los puentes'; return res; } if (wet * len / (n + 1) > PU.max && !opts.libre) { res.razon = 'Puente demasiado largo para ese tipo (máx. ' + PU.max + ' m)'; return res; } }
        res.costo += len * tp.costo * (NIVEL_COSTO[nv] - 1) * (nv > 0 ? (V3.PUENTES[opts.pu] || V3.PUENTES.viga).f : 1);
        res.costo += len * tp.costo;
      }
      if (res.piezas.length) { /* tramos que ya existen con el mismo estilo no se cobran ni se repiten */
        let igual = 0, tot = 0;
        for (const p of res.piezas) { const Ln = Math.hypot(p.b.x - p.a.x, p.b.z - p.a.z); tot += Ln; let cub = 0; for (const c of this._colineales(p.a, p.b, cls, nv)) if ((c.s.tipo === tipo && ((c.s.pu || '') === ((res.puente || nv > 0) && opts.pu && opts.pu !== 'viga' ? opts.pu : ''))) ) cub += Math.max(0, Math.min(c.hi, 1) - Math.max(c.lo, 0)); igual += Math.min(1, cub) * Ln; }
        if (tot > 0 && igual >= tot - 1.5) { res.piezas = []; } else if (igual > 0) res.costo *= 1 - igual / tot;
      }
      if (!res.piezas.length) { res.razon = 'Ya existe'; return res; }
      if (nv === 0 && !res.puente && L > 14 && opts.plano == null) { res.pend = Math.abs(this.mundo.heightAt(B.x, B.z) - this.mundo.heightAt(A.x, A.z)) / L; if (!opts.libre && res.pend > V3.pendienteTope(tipo)) { res.razon = 'Demasiado empinado (' + Math.round(res.pend * 100) + ' %, máx. ' + Math.round(V3.pendienteTope(tipo) * 100) + ' %): rodea la ladera'; return res; } }
      res.pu = (res.puente || nv > 0) ? (opts.pu && V3.PUENTES[opts.pu] ? opts.pu : (opts.libre && res.puente ? V3.puenteAuto(res.largoAgua || 0, A.x, A.z) : 'viga')) : 'viga';
      if (opts.plano && nv === 0) res.plano = opts.planoY != null ? opts.planoY : Math.round(this.mundo.heightAt(A.x, A.z) * 10) / 10;
      res.ok = true; return res;
    }
    /* segmentos existentes colineales con el trazo P→Q (misma clase y nivel): [{s, lo, hi}] con t a lo largo de P→Q */
    _colineales(P, Q, cls, nv) {
      const dx = Q.x - P.x, dz = Q.z - P.z, L = Math.hypot(dx, dz), out = []; if (L < 1) return out;
      const ux = dx / L, uz = dz / L;
      for (const s of this.segs.values()) {
        if (TIPOS[s.tipo].cls !== cls || (s.nivel | 0) !== nv) continue;
        const a = this.nodes.get(s.a), b = this.nodes.get(s.b);
        const pa = (a.x - P.x) * ux + (a.z - P.z) * uz, pb = (b.x - P.x) * ux + (b.z - P.z) * uz;
        const tol = Math.max(1.2, Math.min(6, TIPOS[s.tipo].hw * 0.8)); /* trazar encima de una calle curva: vale desviarse hasta casi media calle */ if (Math.abs(-(a.x - P.x) * uz + (a.z - P.z) * ux) > tol || Math.abs(-(b.x - P.x) * uz + (b.z - P.z) * ux) > tol) continue;
        const lo = Math.min(pa, pb) / L, hi = Math.max(pa, pb) / L;
        if ((Math.min(hi, 1) - Math.max(lo, 0)) * L < 1.5) continue;
        out.push({ s, lo, hi });
      }
      return out;
    }
    _partir(s, n) { /* parte un segmento por un nodo existente; devuelve [s1, s2] */
      this.segs.delete(s.id); this.nodes.get(s.a).segs.delete(s.id); this.nodes.get(s.b).segs.delete(s.id);
      return [this._newSeg(s.a, n.id, s.tipo, s.fijo, s.nuevo, s.nivel, s.alt, s.plano, s.pu, s.nom, s), this._newSeg(n.id, s.b, s.tipo, s.fijo, s.nuevo, s.nivel, s.alt, s.plano, s.pu, s.nom, s)];
    }
    /* una vía vieja que va casi pegada a la nueva pero un poco torcida (p. ej. un callejón con quiebres) se endereza sobre la recta nueva:
       así se reemplaza entera en vez de quedar debajo, con las dos calzadas dibujadas una sobre otra en medio de los carriles */
    _enderezar(na, nb, cls, nv) {
      const dx = nb.x - na.x, dz = nb.z - na.z, L = Math.hypot(dx, dz); if (L < 8) return;
      const ux = dx / L, uz = dz / L, D = 7, E = 1.5 / L, mover = new Map();
      const lat = (n) => -(n.x - na.x) * uz + (n.z - na.z) * ux, tt = (n) => ((n.x - na.x) * ux + (n.z - na.z) * uz) / L;
      for (const s of this.segs.values()) {
        if (TIPOS[s.tipo].cls !== cls || (s.nivel | 0) !== nv) continue;
        const a = this.nodes.get(s.a), b = this.nodes.get(s.b), la = lat(a), lb = lat(b);
        if (Math.abs(la) > D || Math.abs(lb) > D || (Math.abs(la) < 1.2 && Math.abs(lb) < 1.2)) continue;
        const ta = tt(a), tb = tt(b); if ((Math.min(Math.max(ta, tb), 1) - Math.max(Math.min(ta, tb), 0)) * L < 1.5) continue;
        const sx = b.x - a.x, sz = b.z - a.z, sl = Math.hypot(sx, sz); if (sl < 1 || Math.abs(sx * ux + sz * uz) / sl < 0.94) continue; /* casi paralela (<20°) */
        for (const n of [a, b]) { if (n === na || n === nb) continue; const t = tt(n); if (t <= E || t >= 1 - E) continue; mover.set(n.id, n); }
      }
      for (const n of mover.values()) { let ok = true; for (const q of n.segs) { const e = this.segs.get(q); if ((e.nivel | 0) !== nv) { ok = false; break; } } if (!ok) continue; const l = lat(n); n.x -= -uz * l; n.z -= ux * l;
        /* si el plan ya creó un nodo en ese punto, se funden (si no, quedarían dos nodos y dos calzadas encima) */
        let o = null, od = 1.2; for (const m of this.nodes.values()) { if (m.id === n.id) continue; const d = Math.hypot(m.x - n.x, m.z - n.z); if (d < od) { od = d; o = m; } } if (!o) continue;
        for (const q of [...n.segs]) { const e = this.segs.get(q); if (!e) continue; const otro = e.a === n.id ? e.b : e.a;
          n.segs.delete(q); if (otro === o.id || [...this.nodes.get(otro).segs].some((w) => { const f = this.segs.get(w); return f && f.id !== e.id && (f.a === o.id || f.b === o.id); })) { this.segs.delete(q); this.nodes.get(otro).segs.delete(q); continue; }
          if (e.a === n.id) e.a = o.id; else e.b = o.id; o.segs.add(q); }
        this.nodes.delete(n.id); }
    }
    /* coloca el tramo P→Q (nodos ya resueltos): lo que ya hay encima se reemplaza si es de otro estilo y queda igual si es el mismo */
    _tramo(na, nb, plan, opts) {
      const cls = TIPOS[plan.tipo].cls, nv = plan.nivel | 0, dx = nb.x - na.x, dz = nb.z - na.z, L = Math.hypot(dx, dz); let made = 0;
      const tOf = (n) => ((n.x - na.x) * dx + (n.z - na.z) * dz) / (L * L), E = 0.5 / L;
      const inner = [];
      for (const c of this._colineales(na, nb, cls, nv)) {
        let s = c.s;
        const part = (n) => { const [s1, s2] = this._partir(s, n); const t1 = [tOf(this.nodes.get(s1.a)), tOf(this.nodes.get(s1.b))], m = Math.min(...t1), M = Math.max(...t1); s = (m >= -E && M <= 1 + E) ? s1 : s2; };
        const ta = tOf(this.nodes.get(s.a)), tb = tOf(this.nodes.get(s.b));
        if (Math.min(ta, tb) < -E) part(na);
        { const a2 = tOf(this.nodes.get(s.a)), b2 = tOf(this.nodes.get(s.b)); if (Math.max(a2, b2) > 1 + E) part(nb); }
        inner.push(s);
      }
      const fin = inner.filter((s) => this.segs.has(s.id)).map((s) => { const ta = tOf(this.nodes.get(s.a)), tb = tOf(this.nodes.get(s.b)); return { s, lo: Math.min(ta, tb), n0: ta < tb ? s.a : s.b, n1: ta < tb ? s.b : s.a }; }).sort((p, q) => p.lo - q.lo);
      const nuevo = (n1, n2) => { if (n1 === n2) return; for (const sid of this.nodes.get(n1).segs) { const s = this.segs.get(sid); if (s.a === n2 || s.b === n2) return; } this._newSeg(n1, n2, plan.tipo, !!(opts && opts.fijo), true, plan.nivel, plan.alt, plan.plano, plan.pu); made++; };
      let cur = na.id;
      for (const f of fin) {
        if (f.n0 !== cur) nuevo(cur, f.n0);
        if ((f.s.tipo !== plan.tipo || (f.s.pu || '') !== (plan.pu && plan.pu !== 'viga' ? plan.pu : ''))) { f.s.tipo = plan.tipo; f.s.ds = 0; f.s.cb = 0; f.s.pu = plan.pu && plan.pu !== 'viga' ? plan.pu : ''; f.s.nuevo = true; made++; }
        cur = f.n1;
      }
      if (cur !== nb.id) nuevo(cur, nb.id);
      return made;
    }
    /* ---------- aplicar ---------- */
    _node(c, cls, nv) {
      if (c.nodo && this.nodes.has(c.nodo)) return this.nodes.get(c.nodo);
      if (c.corta && this.segs.has(c.corta)) {
        const s = this.segs.get(c.corta), n = this._newNode(c.x, c.z);
        this.segs.delete(s.id); this.nodes.get(s.a).segs.delete(s.id); this.nodes.get(s.b).segs.delete(s.id);
        const s1 = this._newSeg(s.a, n.id, s.tipo, s.fijo, s.nuevo, s.nivel, s.alt, s.plano, s.pu, s.nom, s), s2 = this._newSeg(n.id, s.b, s.tipo, s.fijo, s.nuevo, s.nivel, s.alt, s.plano, s.pu, s.nom, s);
        c.nodo = n.id; return n;
      }
      /* un nodo que ya está en ese punto (mismo tipo de vía y nivel) se reutiliza: antes se creaba otro encima y quedaban tramos de largo cero y cruces falsos */
      if (cls) { const e = this.nodeAt(c.x, c.z, cls, 0.5); if (e && [...e.segs].every((q) => (this.segs.get(q).nivel | 0) === (nv | 0))) { c.nodo = e.id; return e; } }
      const n = this._newNode(c.x, c.z); c.nodo = n.id; return n;
    }
    _newNode(x, z) { const n = { id: this.nid++, x, z, segs: new Set() }; this.nodes.set(n.id, n); return n; }
    _newSeg(a, b, tipo, fijo, nuevo, nivel, alt, plano, pu, nom, de) { /* de = tramo del que sale: hereda límite, carril bus y desgaste */ const s = { id: this.sid++, a, b, tipo, fijo: !!fijo, nuevo: !!nuevo, nivel: nivel | 0, alt: alt || 0, plano: plano == null ? null : plano, pu: pu && pu !== 'viga' ? pu : '', nom: nom || '', vl: de ? de.vl | 0 : 0, cb: de ? de.cb | 0 : 0, ds: de ? de.ds : nuevo ? 0 : undefined }; this.segs.set(s.id, s); this.nodes.get(a).segs.add(s.id); this.nodes.get(b).segs.add(s.id); return s; }
    aplicar(plan, opts) {
      opts = opts || {};
      { /* trazo recto que reemplaza una vía vieja algo torcida: primero se endereza la vieja sobre la recta */
        const P = plan.piezas; if (P && P.length) { const A = P[0].a, B = P[P.length - 1].b, dx = B.x - A.x, dz = B.z - A.z, L = Math.hypot(dx, dz);
          if (L > 8 && P.every((q) => Math.abs(-(q.a.x - A.x) * dz / L + (q.a.z - A.z) * dx / L) < 0.5 && Math.abs(-(q.b.x - A.x) * dz / L + (q.b.z - A.z) * dx / L) < 0.5)) this._enderezar(A, B, TIPOS[plan.tipo].cls, plan.nivel | 0); }
      }
      /* resolver nodos de todos los cortes primero (las cortas modifican segmentos) */
      const cache = new Map();
      const res = (c) => { const k = c.nodo ? 'n' + c.nodo : c.corta ? 'c' + c.corta + ':' + c.x.toFixed(2) + ':' + c.z.toFixed(2) : 'p' + c.x.toFixed(2) + ':' + c.z.toFixed(2); if (!cache.has(k)) cache.set(k, this._node(c, TIPOS[plan.tipo].cls, plan.nivel)); return cache.get(k); };
      /* las cortas sobre un mismo segmento deben resolverse en orden a lo largo del segmento: re-localizar el segmento vivo */
      const resolve = (c) => {
        if (c.corta && !this.segs.has(c.corta)) { /* ya fue partido: buscar el pedazo que contiene el punto */
          const s = this.segNear(c.x, c.z, TIPOS[plan.tipo].cls, 0.5, plan.nivel | 0) || this.segNear(c.x, c.z, 'auto', 0.5, 0); if (s) c.corta = s.seg.id; else c.corta = 0;
        }
        return res(c);
      };
      let made = 0;
      for (const p of plan.piezas) {
        const na = resolve(p.a), nb = resolve(p.b);
        if (na.id === nb.id) continue;
        made += this._tramo(na, nb, plan, opts);
      }
      if (!opts.diferir) this.rebuild(); return made;
    }
    /* añade una polilínea completa (arterias de la región) */
    ingestar(pts, tipo, a) {
      a = a || {};
      if (tipo === 'rampa') { /* rampas de la región: nacen y mueren en un nodo de la autopista o de la carretera */
        const une = (a, b) => { if (a !== b && ![...a.segs].some((s) => { const g = this.segs.get(s); return g.a === b.id || g.b === b.id; })) this._newSeg(a.id, b.id, tipo, true, true, 0, 0, null); };
        let prev = null; for (const q of pts) {
          const n = this._nodoIC(q[0], q[1]);
          if (prev) { /* al comprar terreno, la rampa cortada en el borde viejo se continúa desde su punta */ let m = null; for (const c of this.nodes.values()) if (c !== prev && c !== n && c.segs.size === 1 && this.segs.get([...c.segs][0]).tipo === 'rampa' && V3.ptSeg(c.x, c.z, prev.x, prev.z, n.x, n.z).d < 1.5) { m = c; break; } if (m) { une(prev, m); une(m, n); } else une(prev, n); }
          prev = n;
        }
        return;
      }
      if (a.une) { /* la autopista termina aquí y sigue como carretera: comparten el nodo */
        const n = this.nodeAt(pts[0][0], pts[0][1], 'auto', 3); if (n) { const m = this._newNode(pts[1][0], pts[1][1]); this._newSeg(n.id, m.id, tipo, true, true, 0, 0, null); pts = pts.slice(1); }
      }
      /* un puente de varios tramos lleva un solo estilo de orilla a orilla */
      const PU = [], moja = (i) => { const n = Math.max(2, Math.ceil(Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]) / 8)); let w = 0; for (let k = 0; k <= n; k++) if (this.mundo.heightAt(V3.lerp(pts[i][0], pts[i + 1][0], k / n), V3.lerp(pts[i][1], pts[i + 1][1], k / n)) < WL + 0.3) w++; return w * 8; };
      for (let i = 0; i < pts.length - 1; i++) { let w = moja(i); if (!w) continue; let k = i; while (k < pts.length - 2) { const q = moja(k + 1); if (!q) break; w += q; k++; } const e = V3.puenteAuto(w, pts[i][0], pts[i][1]); for (; i <= k; i++) PU[i] = e; }
      for (let i = 0; i < pts.length - 1; i++) {
        const p = this.plan(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], tipo, { libre: true, nivel: a.nivel | 0, alt: a.alt, pu: PU[i] });
        if (p.ok) this.aplicar(p, { fijo: true, diferir: true }); /* quien llama rehace la red una sola vez al final: rehacerla por tramo iba hundiendo el terreno */
      }
    }
    /* ---------- demoler ---------- */
    demoler(x, z, r) {
      const quitar = [];
      for (const s of this.segs.values()) {
        const a = this.nodes.get(s.a), b = this.nodes.get(s.b);
        if (V3.ptSeg(x, z, a.x, a.z, b.x, b.z).d < r + TIPOS[s.tipo].hw) quitar.push(s);
      }
      for (const s of quitar) { this.segs.delete(s.id); this.nodes.get(s.a).segs.delete(s.id); this.nodes.get(s.b).segs.delete(s.id); }
      for (const [id, n] of [...this.nodes]) if (!n.segs.size) this.nodes.delete(id);
      if (quitar.length) this.rebuild(); return quitar.length;
    }
    /* ---------- cadenas ---------- */
    _cadenas() {
      const vis = new Set(), out = [];
      const otro = (s, n) => (s.a === n ? s.b : s.a);
      const same = (a, b) => a.tipo === b.tipo && (a.pu || '') === (b.pu || '') && (a.nivel | 0) === (b.nivel | 0) && (a.alt || 0) === (b.alt || 0) && (a.plano == null ? null : a.plano) === (b.plano == null ? null : b.plano) && (a.vl | 0) === (b.vl | 0) && (a.cb | 0) === (b.cb | 0);
      const walk = (start, sid) => {
        const s0 = this.segs.get(sid), nodes = [start], segsL = []; let cur = start, s = s0;
        for (;;) {
          vis.add(s.id); segsL.push(s.id); const nx = otro(s, cur); nodes.push(nx);
          const nn = this.nodes.get(nx);
          if (nn.segs.size === 2 && nx !== start) {
            const sid2 = [...nn.segs].find((q) => q !== s.id), s2 = this.segs.get(sid2);
            if (same(s2, s) && !vis.has(sid2)) { cur = nx; s = s2; continue; }
          }
          break;
        }
        return { nodes, segs: segsL, tipo: s0.tipo, pu: s0.pu || '', nivel: s0.nivel | 0, alt: s0.alt || 0, plano: s0.plano == null ? null : s0.plano };
      };
      for (const n of this.nodes.values()) {
        const raiz = n.segs.size !== 2 || [...n.segs].some((q) => !same(this.segs.get(q), this.segs.get([...n.segs][0])));
        if (!raiz) continue;
        for (const sid of n.segs) if (!vis.has(sid)) out.push(walk(n.id, sid));
      }
      for (const s of this.segs.values()) if (!vis.has(s.id)) out.push(walk(s.a, s.id));
      return out;
    }
    /* cambio de perfil justo en una esquina (avenida que llega a una calle en ángulo, sin cruce): la calle angosta dobla entera, con su curva, y el ensanche empieza después, en la recta de la ancha */
    _quiebres(chains) {
      const en = new Map(); for (const c of chains) for (const e of [0, 1]) { const n = c.nodes[e ? c.nodes.length - 1 : 0]; let l = en.get(n); if (!l) en.set(n, (l = [])); l.push([c, e]); }
      for (const [nid, l] of en) {
        if (l.length !== 2 || l[0][0] === l[1][0] || l.some(([c]) => c.tipo === l[0][0].tipo && c !== l[0][0] || TIPOS[c.tipo].cls !== 'via' || c.nivel || c.plano != null || TIPOS[c.tipo].rampa || TIPOS[c.tipo].unico || !(TIPOS[c.tipo].carriles > 0)) || this.nodes.get(nid).segs.size !== 2) continue;
        const u = l.map(([c, e]) => { const P = c.P, a = e ? P[P.length - 1] : P[0], b = e ? P[P.length - 2] : P[1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return { c, e, a, dx: (b[0] - a[0]) / L, dz: (b[1] - a[1]) / L, L }; }), cos = u[0].dx * u[1].dx + u[0].dz * u[1].dz; if (cos < -0.9 || cos > 0.9) continue; /* casi recta: basta el ensanche normal */
        const an = (q) => TIPOS[q.c.tipo].hw, [g, f] = an(u[0]) >= an(u[1]) ? [u[0], u[1]] : [u[1], u[0]], D = Math.min(64, g.L * 0.45); if (D < 10) continue; const Q = [g.a[0] + g.dx * D, g.a[1] + g.dz * D];
        if (g.e) g.c.P[g.c.P.length - 1] = Q; else g.c.P[0] = Q; if (f.e) f.c.P.push(Q.slice()); else f.c.P.unshift(Q.slice());
      }
    }
    /* > 0: el agua más cercana está del lado + (el del muro); < 0: del otro */
    _ladoMar(P) {
      const D = (x, z, nx, nz) => { for (let k = 6; k <= 120; k += 4) if (this.mundo.heightAt(x + nx * k, z + nz * k) < WL) return k; return 124; }; let w = 0;
      for (let i = 0; i < P.length - 1; i++) { const dx = P[i + 1][0] - P[i][0], dz = P[i + 1][1] - P[i][1], l = Math.hypot(dx, dz) || 1, nx = -dz / l, nz = dx / l; for (const t of [0.2, 0.5, 0.8]) { const x = P[i][0] + dx * t, z = P[i][1] + dz * t; w += (D(x, z, -nx, -nz) - D(x, z, nx, nz)) * l; } }
      return w;
    }
    /* MEDICIÓN (rama temporal): rebuild envuelve al original sin cambiar su orden ni su resultado; las cifras salen en V3.PerfCalles.tabla() */
    rebuild(sinCarve) { const P = V3.PerfCalles, t0 = performance.now(); P.prof++; if (P.prof > 1) P.reent++; try { return this._rebuild0(sinCarve); } finally { P.prof--; P.reg('rebuild', performance.now() - t0); if (P.prof === 0) P.reg('rebuild (raíz, sin recursión)', performance.now() - t0); } }
    _rebuild0(sinCarve) {
      const P0 = V3.PerfCalles;
      const m = this.mundo; if (m) m.redondear(); const chains = this._cadenas(); this.chains = []; const crz = this._cruz = V3.Cruces.detectar(this, chains);
      const dirtyIds = new Set([...this.segs.values()].filter((s) => s.nuevo).map((s) => s.id));
      let id = 1; for (const c of chains) c.P = c.nodes.map((n) => [this.nodes.get(n).x, this.nodes.get(n).z]); this._quiebres(chains);
      for (const c of chains) {
        const tp = TIPOS[c.tipo], P = c.P;
        if ((tp.unico || tp.rampa) && this.segs.get(c.segs[0]).a !== c.nodes[0]) { P.reverse(); c.nodes.reverse(); c.segs.reverse(); } /* un solo sentido: la cadena sigue el sentido de sus tramos */
        if (tp.malecon && this._ladoMar(P) < 0) { P.reverse(); c.nodes.reverse(); c.segs.reverse(); } /* el muro va siempre del lado del agua, se dibuje como se dibuje */
        const pts = resample(smoothPath(P, tp.radio));
        const dirty = c.segs.some((s) => dirtyIds.has(s)) && !sinCarve;
        const n = pts.length, y = new Float32Array(n), wet = new Uint8Array(n);
        for (let i = 0; i < n; i++) { y[i] = m.heightAt(pts[i].x, pts[i].z); wet[i] = y[i] < WL + 0.4 ? 1 : 0; }
        let ys = y;
        if (dirty || c.nivel || c.plano != null) { /* suavizar el perfil para limitar pendientes */
          ys = new Float32Array(n); const k = Math.max(3, Math.round((tp.cls === 'via' ? 30 : 50) / SP));
          for (let i = 0; i < n; i++) { let a = 0, w = 0; for (let j = Math.max(0, i - k); j <= Math.min(n - 1, i + k); j++) { a += y[j]; w++; } ys[i] = a / w; }
          { const da = y[0] - ys[0], db = y[n - 1] - ys[n - 1], M = Math.min(n - 1, Math.round(45 / SP)); for (let i = 0; i < n; i++) ys[i] += da * V3.smoothstep(M, 0, i) + db * V3.smoothstep(M, 0, n - 1 - i); } /* las puntas se quedan a la altura del cruce y la diferencia se reparte en ~45 m (antes quedaba un escalón junto al cruce) */
          ys[0] = y[0]; ys[n - 1] = y[n - 1];
          if (c.plano != null && !c.nivel) for (let i = 0; i < n; i++) ys[i] = c.plano;
          for (let i = 0; i < n; i++) if (wet[i]) ys[i] = y[i];
        }
        /* el tablero vuela ~12 m sobre cada orilla: ahí el terreno (celdas de 8 m) todavía baja hacia el agua y la vía quedaría escalonada */
        { const m0 = Uint8Array.from(wet), v = Math.ceil(12 / SP); for (let i = 0; i < n; i++) if (m0[i]) for (let q = Math.max(0, i - v); q <= Math.min(n - 1, i + v); q++) wet[q] = 1; }
        /* cubierta de puente: rampa suave entre orillas */
        for (let i = 0; i < n; i++) if (wet[i]) { let a = i; while (a > 0 && wet[a - 1]) a--; let b = i; while (b < n - 1 && wet[b + 1]) b++; for (let q = a; q <= b; q++) wet[q] = 2; i = b; }
        const nvl = c.nivel | 0;
        const deck = new Float32Array(ys);
        /* el tablero va de orilla a orilla a la altura de la calle, nunca por debajo del gálibo sobre el agua */
        for (let i = 0; i < n; i++) if (wet[i]) { let b = i; while (b < n - 1 && wet[b + 1]) b++; const ya = i > 0 ? ys[i - 1] : null, yb = b < n - 1 ? ys[b + 1] : null, A = ya == null ? (yb == null ? WL + 2.2 : yb) : ya, B = yb == null ? A : yb; for (let q = i; q <= b; q++) deck[q] = Math.max(WL + 2.2, A + (B - A) * (q - i + 1) / (b - i + 2)); i = b; }
        if (wet.some(Boolean)) for (let it = 0; it < 12; it++) for (let i = 1; i < n - 1; i++) { if (wet[i] || [wet[i - 1], wet[i + 1]].some(Boolean) || [wet[i - 2], wet[i + 2]].some((q) => q)) deck[i] = (deck[i - 1] + deck[i] * 2 + deck[i + 1]) / 4; }
        const ch = { id: id++, tipo: c.tipo, pu: c.pu || 'viga', tp, cls: tp.cls, hw: tp.hw, na: c.nodes[0], nb: c.nodes[c.nodes.length - 1], nodes: c.nodes, segs: c.segs, pts, len: pts[n - 1].s }; { const L = c.segs.map((q) => this.segs.get(q)), d = L.filter((s) => s.ds != null); ch.vl = L[0].vl | 0; ch.cb = L[0].cb | 0; ch.ds = d.length ? d.reduce((a, s) => a + s.ds, 0) / d.length : undefined; }
        for (let i = 0; i < n; i++) { pts[i].y = wet[i] ? deck[i] : (dirty ? ys[i] : y[i]); pts[i].bridge = wet[i] ? 1 : 0; }
        ch.nivel = nvl;
        if (nvl) { /* elevada o túnel: perfil de altura con rampas hacia los nodos de otro nivel */
          const ends = [c.nodes[0], c.nodes[c.nodes.length - 1]].map((nid) => { const nn = this.nodes.get(nid); if (nn.segs.size === 1 && (nn.x < 4 || nn.z < 4 || nn.x > V3.CFG.SZ - 4 || nn.z > V3.CFG.SZ - 4)) return 1; /* sigue en la ciudad vecina */ return nn.segs.size === 1 || [...nn.segs].some((q) => (this.segs.get(q).nivel | 0) !== nvl) ? 0 : 1; });
          const H = c.alt || (nvl > 0 ? NIVEL_H : NIVEL_D), ramp = H * 9 * Math.max(1, Math.abs(nvl)), L = pts[n - 1].s; const hayAgua = wet.some((w) => w); ch.alt = H; ch.bajas = [!ends[0], !ends[1]];
          for (let i = 0; i < n; i++) {
            const s0 = pts[i].s, f0 = ends[0] ? 1 : V3.smoothstep(0, ramp, s0), f1 = ends[1] ? 1 : V3.smoothstep(0, ramp, L - s0), off = H * Math.min(f0, f1) * nvl;
            let g = wet[i] ? deck[i] : ys[i]; const cz = crz.tun.get(c.segs[0]); if (cz) g = V3.lerp(ys[0], ys[n - 1], s0 / L); if (nvl > 0 && hayAgua) g = Math.max(g, V3.lerp(ys[0], ys[n - 1], s0 / L)); /* puente alto: tablero parejo de barranco a barranco */
            if (nvl > 0) { pts[i].y = g + off; pts[i].bridge = off > 0.7 || wet[i] ? 1 : 0; }
            else { pts[i].y = g + off; pts[i].tunel = off < -Math.min(4, H * 0.75) ? 1 : 0; pts[i].bridge = 0; if (cz) { let d = 1e9; for (const q of cz) d = Math.min(d, Math.hypot(q.x - pts[i].x, q.z - pts[i].z)); if (d < 62) pts[i].tunel = d < 28 ? 1 : 0; pts[i].fijo = 1; pts[i].sup = g; } }
          }
          ch.y0n = [ys[0], ys[n - 1]]; /* tramos que bajan: no se carvan los de túnel; en el resto se corta el terreno como una vía normal */
        }
        ch._nueva = dirty; this.chains.push(ch);
      }
      this._perfiles(); for (const c of this.chains) if (c._nueva && !c.nivel) this._cotas(c);
      { const nv = this.chains.filter((c) => c._nueva); if (nv.length) { this._pasosNue = new Set(nv.flatMap((c) => c.segs)); V3.Pasos.previo(this, new Set(nv));
          /* donde la autopista se estrecha hasta carretera el terreno se corta con el ancho de la autopista */
          const anchas = []; for (const c of nv) if (c.cls === 'via' && !c.nivel) for (const id of [c.na, c.nb]) { const n = this.nodes.get(id); if (n.segs.size === 2 && [...n.segs].some((q) => TIPOS[this.segs.get(q).tipo].cls === 'auto')) { const e = id === c.na ? 0 : c.len; anchas.push({ pts: c.pts.filter((q) => Math.abs(q.s - e) < 80), hw: 12, tp: null }); } }
          m.carve(nv.concat(anchas), this.chains.filter((c) => !c._nueva)); m.redondear(); }
        for (const c of this.chains) if (c._nueva || c.nivel) for (const q of c.pts) if (!q.bridge && !q.tunel && !q.fijo) { const h = m.heightAt(q.x, q.z); if (c.nivel > 0 && q.y > h + 0.35) q.bridge = 1; else q.y = h; }
        if (nv.some((c) => c.pts.some((q) => q.bridge))) { for (const q of this.segs.values()) q.nuevo = false; return this.rebuild(true); } } /* con el terreno ya cortado, los puentes se recalculan: queda igual que al volver a abrir la partida */
      V3.Cruces.perfilar(this);
      for (const s of this.segs.values()) s.nuevo = false;
      /* tramos del anillo de una rotonda: un solo sentido, rodeando el centro por la derecha */
      for (const ch of this.chains) { ch.rot = 0; if (ch.cls !== 'via') continue; for (const q of this.rotondas) { const P = ch.pts; const M = P[P.length >> 1], M0 = P[Math.max(0, (P.length >> 1) - 1)], rl = Math.hypot(M.x - q.x, M.z - q.z) || 1, tl = Math.hypot(M.x - M0.x, M.z - M0.z) || 1; if (P.length > 2 && Math.abs((M.x - q.x) * (M.x - M0.x) + (M.z - q.z) * (M.z - M0.z)) / rl / tl < 0.45 && P.every((v) => { const d = Math.hypot(v.x - q.x, v.z - q.z); return d > q.r * 0.75 && d < q.r * 1.26; })) { const a = P[0], b = P[Math.min(P.length - 1, 2)]; ch.rot = (a.x - q.x) * (b.z - a.z) - (a.z - q.z) * (b.x - a.x) > 0 ? -1 : 1; break; } } }
      /* tangentes */
      for (const ch of this.chains) {
        const p = ch.pts, n = p.length;
        for (let i = 0; i < n; i++) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)]; let tx = b.x - a.x, tz = b.z - a.z; const l = Math.hypot(tx, tz) || 1; p[i].tx = tx / l; p[i].tz = tz / l; }
      }
      V3.Pasos.detectar(this); /* pasos a nivel con el tren: antes de dibujar, porque acomodan la altura de la calle */
      this._hash(); this._componentes(); this._medianas(); V3.Cruces.trazar(this); this._firmar(); this._malla(); V3.Cruces.malla(this); this._arbolesCalle(); this._pbViejo = true; if (this._pbVer) this._puntosBorde();
      this.version++; P0.reg('cadenas (cuenta)', this.chains.length); for (let i = 0; i < this.onChange.length; i++) { const f = this.onChange[i], ti = performance.now(); f(); P0.reg('onChange ' + i, performance.now() - ti); }
    }
    /* perfil de las vías nuevas: llegan a cada cruce a la misma altura y nunca superan la pendiente de su clase.
       Altura del cruce: manda el puente, luego la vía que ya estaba y si no el promedio; los cruces nuevos se acercan entre sí hasta que el tramo que los une sea transitable */
    _perfiles() {
      const alt = new Map(), fin = (c, e) => c.pts[e ? c.pts.length - 1 : 0], nue = this.chains.filter((c) => c._nueva && !c.nivel && c.pts.length > 1);
      for (const c of this.chains) if (c.nivel > 0) { const p = c.pts, g = Math.max(V3.pendiente(c.tipo), Math.abs(p[p.length - 1].y - p[0].y) / Math.max(1, c.len)); /* rampas de vías elevadas: se alargan hacia arriba, nunca bajan de golpe */ for (let i = 1; i < p.length; i++) p[i].y = Math.max(p[i].y, p[i - 1].y - g * (p[i].s - p[i - 1].s)); for (let i = p.length - 2; i > 0; i--) p[i].y = Math.max(p[i].y, p[i + 1].y - g * (p[i + 1].s - p[i].s));
        /* la punta que baja al suelo llega a la altura del cruce, sin escalón: la rampa arranca de ahí con pendiente pareja (más fuerte solo si el tramo es corto) */
        if (c.bajas) { const n = p.length - 1, gr = Math.max(g, (c.alt || 0) / Math.max(1, c.len * 0.42)), ya = c.y0n[0], yb = c.y0n[1]; for (const q of p) { if (c.bajas[0]) q.y = Math.min(q.y, ya + gr * q.s); if (c.bajas[1]) q.y = Math.min(q.y, yb + gr * (p[n].s - q.s)); } } }
      if (!nue.length) return;
      for (const c of this.chains) if (!c.nivel) for (const e of [0, 1]) { const q = fin(c, e), id = e ? c.nb : c.na, pr = c._nueva ? 1 : q.bridge ? 3 : 2, o = alt.get(id); if (!o || pr > o.pr) alt.set(id, { pr, s: q.y, k: 1 }); else if (pr === o.pr) { o.s += q.y; o.k++; } }
      for (const o of alt.values()) o.y = o.s / o.k;
      const llano = nue.filter((c) => c.na !== c.nb);
      for (let it = 0; it < 60; it++) { let mov = 0; for (const c of llano) { const a = alt.get(c.na), b = alt.get(c.nb), d = b.y - a.y, M = V3.pendiente(c.tipo) * 0.92 * c.len, x = Math.abs(d) - M; if (x <= 0.01) continue; const fa = a.pr === 1 ? 1 : 0, fb = b.pr === 1 ? 1 : 0; if (!fa && !fb) continue; const sg = Math.sign(d) * x / (fa + fb); a.y += sg * fa; b.y -= sg * fb; mov = Math.max(mov, x); } if (mov < 0.05) break; }
      for (const c of nue) {
        const p = c.pts, n = p.length, L = c.len; if (L < 0.5) continue; const ya = alt.get(c.na).y, yb = alt.get(c.nb).y, g = Math.max(V3.pendiente(c.tipo), Math.abs(yb - ya) / L * 1.001), hi = new Float32Array(n), lo = new Float32Array(n), G = WL + 2.2;
        for (let i = 0; i < n; i++) hi[i] = lo[i] = p[i].y;
        for (let i = 1; i < n; i++) { const d = g * (p[i].s - p[i - 1].s); hi[i] = Math.min(hi[i], hi[i - 1] + d); lo[i] = Math.max(lo[i], lo[i - 1] - d); }
        for (let i = n - 2; i >= 0; i--) { const d = g * (p[i + 1].s - p[i].s); hi[i] = Math.min(hi[i], hi[i + 1] + d); lo[i] = Math.max(lo[i], lo[i + 1] - d); }
        /* a medio camino entre desmonte y terraplén, dentro de los conos que salen de los dos extremos; los puentes conservan su gálibo y sus accesos suben hacia ellos */
        for (let i = 0; i < n; i++) { const da = g * p[i].s, db = g * (L - p[i].s); p[i].y = Math.min(Math.max((hi[i] + lo[i]) / 2, ya - da, yb - db), ya + da, yb + db); if (p[i].bridge && p[i].y < G) p[i].y = G; }
        if (p.some((q) => q.bridge)) { for (let i = 1; i < n; i++) p[i].y = Math.max(p[i].y, Math.min(G, p[i - 1].y) - g * (p[i].s - p[i - 1].s)); for (let i = n - 2; i >= 0; i--) p[i].y = Math.max(p[i].y, Math.min(G, p[i + 1].y) - g * (p[i + 1].s - p[i].s)); }
      }
    }
    /* perfil por nodos: cada nodo con cota (altura fija puesta por el jugador) es un punto de control. Entre dos puntos la vía es una recta (altura fija si las cotas son iguales);
       fuera de ellos sigue el terreno y se funde con la cota en la distancia que permite la pendiente de la norma. Después se redondean los quiebres (curva vertical). */
    _cotas(c) {
      const p = c.pts, n = p.length, cp = []; if (n < 3) return;
      c.nodes.forEach((id, k) => { const nd = this.nodes.get(id); if (!nd || nd.cota == null) return; cp.push([this._idxNodo(c, k), nd.cota]); });
      if (!cp.length) return; cp.sort((a, b) => a[0] - b[0]);
      const y0 = p.map((q) => q.y), g = Math.max(0.02, V3.pendienteNorma(c.tipo) * 0.45), fijo = new Set(cp.map((q) => q[0]));
      for (let i = 0; i < n; i++) {
        if (p[i].bridge || p[i].tunel) continue; let y;
        if (i <= cp[0][0]) { const d = cp[0][1] - y0[cp[0][0]], L = Math.max(70, Math.abs(d) / g); y = y0[i] + d * V3.smoothstep(Math.min(L, p[cp[0][0]].s - p[0].s + 0.01), 0, p[cp[0][0]].s - p[i].s); }
        else if (i >= cp[cp.length - 1][0]) { const e = cp[cp.length - 1], d = e[1] - y0[e[0]], L = Math.max(70, Math.abs(d) / g); y = y0[i] + d * V3.smoothstep(Math.min(L, p[n - 1].s - p[e[0]].s + 0.01), 0, p[i].s - p[e[0]].s); } /* el extremo de la cadena conserva su altura: ahí empalma con las demás vías del cruce */
        else { let k = 0; while (cp[k + 1][0] < i) k++; const a = cp[k], b = cp[k + 1], t = (p[i].s - p[a[0]].s) / Math.max(0.01, p[b[0]].s - p[a[0]].s); y = a[1] + (b[1] - a[1]) * t; }
        p[i].y = y;
      }
      for (let it = 0; it < 3; it++) { const q = p.map((r) => r.y); for (let i = 1; i < n - 1; i++) if (!fijo.has(i) && !p[i].bridge && !p[i].tunel) p[i].y = (q[i - 1] + 2 * q[i] + q[i + 1]) / 4; }
    }
    /* índice del punto de la cadena que corresponde al nodo k: los extremos son el primero y el último; los demás, el más cercano */
    _idxNodo(c, k) { const p = c.pts, n = p.length; if (k === 0) return 0; if (k === c.nodes.length - 1) return n - 1; const nd = this.nodes.get(c.nodes[k]); let bi = 0, bd = 1e9; for (let i = 0; i < n; i++) { const d = Math.hypot(p[i].x - nd.x, p[i].z - nd.z); if (d < bd) { bd = d; bi = i; } } return bi; }
    /* perfil de la cadena que pasa por un nodo, para el panel: s, terreno, vía, pendiente máxima */
    perfilDe(id) {
      const c = this.chains.find((q) => q.nodes.includes(id) && q.cls === 'via') || this.chains.find((q) => q.nodes.includes(id)); if (!c) return null;
      const m = this.mundo, p = c.pts, nodos = c.nodes.map((nid, k) => ({ id: nid, i: this._idxNodo(c, k), cota: this.nodes.get(nid).cota }));
      return { c, nodos, s: p.map((q) => q.s), y: p.map((q) => q.y), t: p.map((q) => m.heightAt(q.x, q.z)), norma: V3.pendienteNorma(c.tipo) };
    }
    /* al abrir una partida: las vías con escalones imposibles (de versiones anteriores) se vuelven a perfilar */
    /* un final de calle que cae dentro de otra calle sin tocarla (mapas importados, trazos viejos): se une a su eje con un cruce de verdad, en vez de dejar un cabo redondo encima */
    uneCabos() {
      let n = 0;
      for (const nd of [...this.nodes.values()]) {
        if (nd.segs.size !== 1 || !this.nodes.has(nd.id)) continue; const s0 = this.segs.get([...nd.segs][0]), t0 = TIPOS[s0.tipo]; if (!s0 || t0.cls !== 'via' || (s0.nivel | 0) || s0.fijo) continue;
        let best = null;
        for (const s of this.segs.values()) {
          if (s === s0 || s.a === nd.id || s.b === nd.id || TIPOS[s.tipo].cls !== 'via' || (s.nivel | 0)) continue;
          const a = this.nodes.get(s.a), b = this.nodes.get(s.b), q = V3.ptSeg(nd.x, nd.z, a.x, a.z, b.x, b.z);
          if (q.d < TIPOS[s.tipo].hw + 1.5 && (!best || q.d < best.q.d)) best = { s, a, b, q };
        }
        if (!best) continue; const { s, a, b, q } = best;
        const da = Math.hypot(q.x - a.x, q.z - a.z), db = Math.hypot(q.x - b.x, q.z - b.z); let T;
        if (da < 5 || db < 5) T = da < db ? a : b; else { T = this._newNode(q.x, q.z); this._partir(s, T); }
        if (T.segs.has(s0.id)) continue;
        if (s0.a === nd.id) s0.a = T.id; else s0.b = T.id; T.segs.add(s0.id); nd.segs.clear(); this.nodes.delete(nd.id); n++;
      }
      if (n) this.rebuild(); return n;
    }
    reparar() { let n = 0, k = 0; do { k = this._repararUna(); n += k; } while (k && ++this._vr < 3); this._vr = 0; this.reparada = n > 0; return n; }
    _repararUna() { this._vr = this._vr || 0;
      const nod = new Set(); let n = 0; for (const c of this.chains) { if (c.nivel || c.pts.some((q) => q.tunel)) continue; const lim = V3.pendiente(c.tipo) * 1.6 + 0.08; let mal = false; for (let i = 1; i < c.pts.length && !mal; i++) if (Math.abs(c.pts[i].y - c.pts[i - 1].y) > lim * Math.max(1.5, c.pts[i].s - c.pts[i - 1].s)) mal = true; if (mal) { nod.add(c.na).add(c.nb); n++; } }
      if (n) for (const c of this.chains) if (!c.nivel && (nod.has(c.na) || nod.has(c.nb))) for (const q of c.segs) this.segs.get(q).nuevo = true; /* con sus vecinas, para que el cruce pueda subir o bajar */
      if (n) this.rebuild(); return n;
    }
    /* cruces de dos lados: en una avenida con isleta central, la calle que llega solo se une a los carriles de su lado y la isleta sigue de largo.
       n.isl: 0 = automático (cerrada si llega una calle de hasta dos carriles por un solo lado), 1 = abierta, 2 = cerrada.
       ch.med[extremo]: 0 = isleta abierta; 1 o -1 = cerrada y ese es el lado del eje sin calles (sus carriles no se detienen); 2 = cerrada con calles a ambos lados */
    ejeIsleta(n) {
      const A = []; for (const ch of this._exN.get(n.id) || []) { if (ch.cls === 'auto' || ch.tipo === 'rampa' || ch.rot) return null; if (ch.cls !== 'via' || ch.pts.length < 2) continue; for (const e of [0, 1]) if ((e ? ch.nb : ch.na) === n.id) { const q = e ? ch.pts[ch.pts.length - 1] : ch.pts[0]; A.push({ ch, e, dx: e ? -q.tx : q.tx, dz: e ? -q.tz : q.tz }); } }
      if (A.length < 3) return null; const M = A.filter((a) => a.ch.tp.franjas.filter((f) => f.t === 'mediana').length === 1 && !a.ch.nivel);
      for (let i = 0; i < M.length; i++) for (let k = i + 1; k < M.length; k++) if (M[i].dx * M[k].dx + M[i].dz * M[k].dz < -0.85) { const eje = [M[i], M[k]], otros = A.filter((a) => a !== M[i] && a !== M[k]), l = otros.map((o) => Math.sign(M[i].dx * o.dz - M[i].dz * o.dx) || 1); return { eje, otros, un: l.every((v) => v === l[0]) ? l[0] : 0 }; }
      return null;
    }
    _medianas() {
      this._exN = new Map(); for (const ch of this.chains) { ch.med = [0, 0]; for (const id of new Set([ch.na, ch.nb])) (this._exN.get(id) || this._exN.set(id, []).get(id)).push(ch); }
      this.isletas = new Map(); /* nodo → dirección del eje de la avenida, para no doblar por encima de la isleta */
      for (const n of this.nodes.values()) {
        if (n.segs.size < 3 || n.isl === 1) continue; const E = this.ejeIsleta(n); if (!E) continue;
        if (!n.isl && !(E.un && E.otros.every((o) => (o.ch.tp.carriles || 0) <= 2))) continue;
        this.isletas.set(n.id, { dx: E.eje[0].dx, dz: E.eje[0].dz, un: E.un });
        E.eje.forEach((a, i) => { const ccw = E.un * (i ? -1 : 1); a.ch.med[a.e] = E.un ? -ccw * (a.e ? -1 : 1) : 2; });
      }
    }
    /* ¿se puede pasar por este cruce entrando con rumbo (hx,hz) y saliendo con (dx,dz)? Con la isleta cerrada: seguir recto por la avenida o doblar a la derecha */
    giroLibre(nid, hx, hz, dx, dz) {
      const m = this.isletas && this.isletas.get(nid); if (!m) return true; const a = Math.abs(hx * m.dx + hz * m.dz) > 0.8 * Math.hypot(hx, hz), b = Math.abs(dx * m.dx + dz * m.dz) > 0.8 * Math.hypot(dx, dz);
      if (a && b) return true; if (!a && !b) return false; return hx * dz - hz * dx > 0;
    }
    /* qué cambió desde la última vez: casillas de 32 m tocadas por vías nuevas, quitadas o modificadas y por cambios de relieve */
    /* parte de la firma de una cadena con lo que se cambia sin mover la geometría: semáforo de cada nodo, límite y carril bus de cada tramo, peajes sobre ella */
    _firmaAjustes(ch, pjs) {
      let f = '';
      for (const id of ch.nodes) { const n = this.nodes.get(id); if (n && n.sem) f += 's' + id; }
      for (const id of ch.segs) { const q = this.segs.get(id); if (q && (q.vl || q.cb)) f += 'v' + id + ':' + (q.vl | 0) + (q.cb ? 'b' : ''); }
      for (const j of pjs) for (const q of ch.pts) if (Math.abs(q.x - j.x) < 12 && Math.abs(q.z - j.z) < 12) { f += 'p' + Math.round(j.x) + ',' + Math.round(j.z) + ':' + j.t; break; }
      return f ? '#' + f : '';
    }
    _firmar() {
      const nu = new Map(), pr = this._prev, cel = new Set(), tes = new Set(), m = this.mundo;
      const marca = (x, z, r) => { const a = Math.floor(x / 32), b = Math.floor(z / 32); for (let i = -r; i <= r; i++) for (let k = -r; k <= r; k++) cel.add((a + i) * 8192 + b + k); };
      const pjs = this.peajes || [];
      for (const ch of this.chains) {
        let h = 2166136261; const mz = (v) => { h = Math.imul(h ^ v, 16777619); h ^= h >>> 13; }, q0 = ch.pts[0], qm = ch.pts[ch.pts.length >> 1];
        for (const q of ch.pts) { mz(Math.round(q.x * 20)); mz(Math.round(q.z * 20)); mz(Math.round(q.y * 20)); mz((q.bridge ? 1 : 0) + (q.tunel ? 2 : 0)); }
        let k = (ch.corto ? 'c' : '') + (ch.hue ? ch.hue.join() : '') + V3.Pasos.firma(ch) + (ch.rot || '') + (ch.med ? ch.med.join('/') : '') + ch.tipo + '|' + ch.pu + '|' + ch.nivel + '|' + ch.pts.length + '|' + h + this._firmaAjustes(ch, pjs); while (nu.has(k)) k += '+'; nu.set(k, ch); ch._tk = this._tesela(qm.x, qm.z);
      }
      const cambia = (ch) => { for (const q of ch.pts) marca(q.x, q.z, 2); }, viejas = [], nuevas = [];
      if (pr) for (const [k, ch] of pr.cad) if (!nu.has(k)) { viejas.push(ch); cambia(ch); tes.add(ch._tk); for (const q of [ch.pts[0], ch.pts[ch.pts.length - 1]]) tes.add(this._tesela(q.x, q.z)); }
      for (const [k, ch] of nu) if (!pr || !pr.cad.has(k)) { nuevas.push(ch); cambia(ch); }
      const rel = pr ? m.desde(pr.turno) : null; if (rel) for (const [x0, z0, x1, z1, lote] of rel) { if (lote || (x1 - x0) * (z1 - z0) > 4e6) { if (!lote) this._todo = true; continue; } for (let x = x0; x <= x1 + 31; x += 32) for (let z = z0; z <= z1 + 31; z += 32) marca(x, z, 0); }
      const rot = this.rotondas.map((q) => [q.x, q.z, q.r, q.tipo, q.monu || ''].join()); if (pr) for (const q of pr.rot) if (!rot.includes(q)) { const [x, z] = q.split(','); tes.add(this._tesela(+x, +z)); }
      this.cambio = { todo: !pr || !rel || !!this._todo, cel, tes, viejas, nuevas }; this._todo = false; this._prev = { cad: nu, turno: m.turno, rot };
      const c = this.cambios || (this.cambios = { todo: false, l: [] }); if (this.cambio.todo) { c.todo = true; c.l.length = 0; } else c.l.push(...viejas, ...nuevas); /* lo recoge manzanas.recalc */
    }
    _hash() {
      this.hash.clear();
      for (const ch of this.chains) ch.pts.forEach((p, i) => { if (p.tunel) return; const k = ((p.x / 32) | 0) * 8192 + ((p.z / 32) | 0); let a = this.hash.get(k); if (!a) this.hash.set(k, (a = [])); a.push({ ch, i, p }); });
    }
    /* punto de vía más cercano; devuelve {d (al eje), borde (al borde), ch, i, p} */
    cercano(x, z, maxD, filtro) {
      let best = null, bd2 = maxD * maxD; const a0 = ((x - maxD) / 32) | 0, a1 = ((x + maxD) / 32) | 0, b0 = ((z - maxD) / 32) | 0, b1 = ((z + maxD) / 32) | 0, na = a1 - a0 + 1, nb = b1 - b0 + 1, ac = ((x / 32) | 0) - a0, bc = ((z / 32) | 0) - b0;
      /* primero la casilla del propio punto: casi siempre ya trae la respuesta y las demás se descartan por distancia */
      for (let u = 0; u < na; u++) for (let w = 0; w < nb; w++) {
        const a = a0 + (u === 0 ? ac : u <= ac ? u - 1 : u), b = b0 + (w === 0 ? bc : w <= bc ? w - 1 : w), l = this.hash.get(a * 8192 + b); if (!l) continue;
        { const ux = a > 0 && x < a * 32 ? a * 32 - x : a >= 0 && x > (a + 1) * 32 ? x - (a + 1) * 32 : 0, uz = b > 0 && z < b * 32 ? b * 32 - z : b >= 0 && z > (b + 1) * 32 ? z - (b + 1) * 32 : 0; if (best ? ux * ux + uz * uz >= bd2 : ux * ux + uz * uz > bd2) continue; } /* esta casilla queda más lejos que lo ya encontrado */
        for (let i = 0; i < l.length; i++) { const e = l[i], p = e.p, dx = p.x - x, dz = p.z - z, d2 = dx * dx + dz * dz; if (d2 > bd2 || (best && d2 === bd2) || (filtro && !filtro(e.ch))) continue; best = e; bd2 = d2; }
      }
      if (!best) return null; const d = Math.sqrt(bd2); return { d, d2: bd2, borde: d - best.ch.hw, ch: best.ch, i: best.i, p: best.p };
    }
    /* distancia mínima de un punto al borde de cualquier vía (negativa si está encima) */
    /* partidas viejas: alisa el terreno junto a cada paso elevado y rehace el dibujo de las vías */
    repararElevados() {
      const m = this.mundo, pts = this.chains.flatMap((c) => c.pts.filter((q) => q.bridge && m.heightAt(q.x, q.z) > V3.CFG.WL + 0.4 && q.y - m.heightAt(q.x, q.z) > 0.3));
      if (!pts.length) return 0; const n = m.alisarElevados(pts.filter((q, i) => i % 2 === 0), 30); this.rebuild(true); return n;
    }
    holgura(x, z, filtro) { const c = this.cercano(x, z, 60, filtro); return c ? c.borde : 1e9; }
    _componentes() {
      const par = new Map(); const f = (a) => { while (par.get(a) !== a) { par.set(a, par.get(par.get(a))); a = par.get(a); } return a; };
      for (const n of this.nodes.values()) par.set(n.id, n.id);
      for (const s of this.segs.values()) if (TIPOS[s.tipo].cls !== 'rail') { const a = f(s.a), b = f(s.b); if (a !== b) par.set(a, b); }
      this.comp.clear(); for (const n of this.nodes.values()) this.comp.set(n.id, f(n.id));
    }
    /* ---------- guardado ---------- */
    toSave() {
      return { n: [...this.nodes.values()].map((n) => (n.sem ? [n.id, +n.x.toFixed(2), +n.z.toFixed(2), n.isl | 0, 1] : n.isl ? [n.id, +n.x.toFixed(2), +n.z.toFixed(2), n.isl] : [n.id, +n.x.toFixed(2), +n.z.toFixed(2)])), s: [...this.segs.values()].map((s) => [s.id, s.a, s.b, s.tipo, s.fijo ? 1 : 0, s.nivel | 0, s.alt || 0, s.plano == null ? null : s.plano, s.pu || '', s.nom || '']), nid: this.nid, sid: this.sid, nr: [...this.segs.values()].filter((s) => s.vl || s.cb).map((s) => [s.id, s.vl | 0, s.cb | 0]), ds: this._dsSave(), pj: (this.peajes || []).map((p) => [p.x, p.z, p.t]), rot: this.rotondas.map((r) => [r.x, r.z, r.r, r.tipo, r.monu || '']), rep: 1, cotas: [...this.nodes.values()].filter((n) => n.cota != null).map((n) => [n.id, +n.cota.toFixed(2)]) };
    }
    /* desgaste de cada tramo en centésimas, en el mismo orden que s; -1 = sin dato */
    _dsSave() { const L = [...this.segs.values()].map((s) => (s.ds == null ? -1 : Math.round(s.ds * 100))); return L.some((v) => v >= 0) ? L : undefined; }
    fromSave(d) {
      this.nodes.clear(); this.segs.clear();
      for (const [id, x, z, isl, sem] of d.n) this.nodes.set(id, { id, x, z, segs: new Set(), isl: isl | 0, sem: sem | 0 }); /* sem 1 = semáforo puesto por el jugador */
      this.rotondas = (d.rot || []).map((r) => ({ x: r[0], z: r[1], r: r[2], tipo: r[3], monu: r[4] || '' }));
      this.descartados = 0; /* tramos omitidos al cargar por apuntar a un nodo que no existe (partida dañada) */
      for (const [id, a, b, tipo, fijo, nivel, alt, plano, pu, nom] of d.s) { if (!this.nodes.has(a) || !this.nodes.has(b)) { this.descartados++; continue; } if (!TIPOS[tipo] && V3.resolverPerfil) V3.resolverPerfil(tipo); this.segs.set(id, { id, a, b, tipo, fijo: !!fijo, nuevo: false, nivel: nivel | 0, alt: alt || 0, plano: plano == null ? null : plano, pu: pu || '', nom: nom || '' }); this.nodes.get(a).segs.add(id); this.nodes.get(b).segs.add(id); }
      if (Array.isArray(d.ds)) d.s.forEach((q, i) => { const v = d.ds[i], sg = this.segs.get(q[0]); if (v >= 0 && sg) sg.ds = Math.min(1, v / 100); });
      for (const [id, vl, cb] of Array.isArray(d.nr) ? d.nr : []) { const s = this.segs.get(id); if (s) { s.vl = vl | 0; s.cb = cb ? 1 : 0; } }
      this.peajes = (Array.isArray(d.pj) ? d.pj : []).filter((p) => Number.isFinite(p[0]) && Number.isFinite(p[1])).map((p) => ({ x: p[0], z: p[1], t: Math.max(1, Math.min(3, p[2] | 0)) }));
      for (const [id, y] of Array.isArray(d.cotas) ? d.cotas : []) { const n = this.nodes.get(id); if (n && Number.isFinite(y)) n.cota = y; }
      this.nid = d.nid; this.sid = d.sid; if (this.descartados) console.warn('Calles.fromSave: ' + this.descartados + ' tramo(s) descartado(s) por nodos inexistentes'); this.rebuild(true);
    }
  }
  /* MEDICIÓN (rama temporal): llamadas, media y máximo en ms */
  V3.PerfCalles = { prof: 0, reent: 0, st: {}, reg(k, ms) { const q = this.st[k] || (this.st[k] = { n: 0, suma: 0, max: 0 }); q.n++; q.suma += ms; if (ms > q.max) q.max = ms; }, reset() { this.st = {}; this.reent = 0; }, tabla() { return { reentradas: this.reent, filas: Object.entries(this.st).map(([k, q]) => ({ k, llamadas: q.n, mediaMs: +(q.suma / q.n).toFixed(2), maxMs: +q.max.toFixed(2) })) }; } };
  for (const k of ['plan', 'aplicar']) { const f = Calles.prototype[k]; Calles.prototype[k] = function () { const t = performance.now(); try { return f.apply(this, arguments); } finally { V3.PerfCalles.reg(k, performance.now() - t); } }; }
  V3.Calles = Calles;
})();
