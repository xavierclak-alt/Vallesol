/* Vallesol v3 — transporte: líneas de autobús con paradas y buses que recorren la ruta por las calles, cobertura peatonal,
   y el modelo de flujo de tráfico (rutas por costo con congestión) que da la carga de cada calle. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3;
  const TIPOS = { bus: { n: 'Autobús', r: 150, costoP: 1200, mantL: 45, mantP: 12, rider: 0.3, ic: '🚌' }, metro: { n: 'Metro', r: 250, costoP: 6000, mantL: 150, mantP: 60, rider: 0.45, ic: '🚇' }, tren: { n: 'Tren', r: 300, costoP: 8000, mantL: 200, mantP: 80, rider: 0.5, ic: '🚆' }, carga: { n: 'Tren de carga', r: 300, costoP: 10000, mantL: 260, mantP: 90, rider: 0, ic: '🚂' }, tranvia: { n: 'Tranvía', r: 220, costoP: 2500, mantL: 90, mantP: 30, rider: 0.4, ic: '🚋' }, ferry: { n: 'Ferry', r: 320, costoP: 7000, mantL: 130, mantP: 70, rider: 0.35, ic: '⛴️' }, mono: { n: 'Monorriel', r: 270, costoP: 9000, costoM: 45, mantL: 180, mantP: 80, rider: 0.45, ic: '🚝' }, tele: { n: 'Teleférico', r: 240, costoP: 5000, costoM: 15, mantL: 90, mantP: 50, rider: 0.35, ic: '🚡' } }; /* costoM = Ⓥ por metro de viga o de cable */
  /* cocheras: cada línea de estos tipos puede llevar 2 vehículos sin cochera; más allá, cada vehículo ocupa una plaza de cochera */
  const COCHERA = { bus: { n: 'Cochera de autobuses', costo: 8000, cap: 10, mant: 25, veh: 'bus' }, tranvia: { n: 'Cochera de tranvías', costo: 10000, cap: 6, mant: 30, veh: 'tranvia' }, metro: { n: 'Talleres de metro', costo: 20000, cap: 8, mant: 60, veh: 'vagon' }, tren: { n: 'Talleres de trenes', costo: 25000, cap: 6, mant: 70, veh: 'locomotora' } }, SIN_COCHERA = 2;
  const COL = [V3.PAL.c_e0553a, V3.PAL.c_3a8fe0, V3.PAL.c_e0b43a, V3.PAL.c_4ad06a, V3.PAL.c_b05ae0, V3.PAL.c_3ad0c8];
  const COSTO_PARADA = 1200, R_PEATON = 150;
  /* carriles de la calle entre dos nodos: el de afuera (marcha normal) y el de adentro (emergencias; sin separador, casi por el centro) */
  const carril = (G, a, b) => { const e = a == null ? null : (G.adj[a] || []).find((q) => q[0] === b), tp = e && e[2] && e[2].tp, L = tp ? [...(tp.carrilesB || []), ...(tp.carrilesF || [])].map(Math.abs) : []; if (!L.length) return { ce: 2.4, ci: 0.7 }; const mi = Math.min(...L), ma = Math.max(...L); return { cr: e[2], ce: ma || 0, ci: mi > 2.3 ? mi - 0.3 : Math.min(mi, 0.8) }; };
  const EJES = { bus: 3.2, tranvia: 7.5, metro: 17, mono: 2.9, ferry: 7 }; /* del centro a cada eje */
  class Transporte {
    constructor(j) { this.j = j; this.lineas = []; this.libres = []; this.cocheras = []; this.cnt = {}; this.cur = null; this.nid = 1; this.g = new T.Group(); j.scene.add(this.g); this.gSub = new T.Group(); this.gSub.visible = false; j.scene.add(this.gSub); this.xray = false; this.bmat = {}; this.n = 0; this.tr = { rider: 0, ing: 0, mant: 0 }; this.flujo = { n: 0, max: 0 }; this.sgeo = new T.BoxGeometry(2.2, 0.35, 3.4); this.pgeo = new T.BoxGeometry(0.25, 2.6, 0.25); }
    _mat(c) { return this.bmat[c] || (this.bmat[c] = new T.MeshLambertMaterial({ color: c })); }
    /* ---------- paradas ---------- */
    /* una parada de bus o tranvía no va dentro del cruce: se corre por la misma calle hasta dejar libre la bocacalle */
    _fueraCruce(c) {
      const ch = c.ch, P = ch.pts, M = 12, a = (ch.cutA || 0) + M, b = ch.len - (ch.cutB || 0) - M; if (b <= a) return c;
      let s = Math.hypot(c.p.x - P[c.i].x, c.p.z - P[c.i].z); for (let i = 0; i < c.i; i++) s += Math.hypot(P[i + 1].x - P[i].x, P[i + 1].z - P[i].z);
      const t = Math.max(a, Math.min(b, s)); if (Math.abs(t - s) < 0.5) return c;
      let u = 0; for (let i = 0; i + 1 < P.length; i++) { const dx = P[i + 1].x - P[i].x, dz = P[i + 1].z - P[i].z, d = Math.hypot(dx, dz); if (u + d >= t && d > 0) { const f = (t - u) / d; return { ...c, i, p: { ...c.p, x: P[i].x + dx * f, z: P[i].z + dz * f, y: P[i].y + (P[i + 1].y - P[i].y) * f, tx: dx / d, tz: dz / d } }; } u += d; }
      return c;
    }
    /* ---------- cocheras ---------- */
    /* vehículos permitidos por línea según las cocheras del tipo: 2 gratis por línea, el resto sale de las plazas de las cocheras */
    permitidos(tipo) {
      const m = new Map(), C = COCHERA[tipo]; let pool = this.cocheras.filter((c) => c.tipo === tipo).length * (C ? C.cap : 0);
      for (const l of this.lineas) { if (l.tipo !== tipo) continue; if (!C) { m.set(l, 99); continue; } const want = l.nv || 99, ok = Math.max(1, Math.min(want, SIN_COCHERA + pool)); pool -= Math.max(0, ok - SIN_COCHERA); m.set(l, ok); }
      return m;
    }
    infoCochera(tipo) { const C = COCHERA[tipo]; if (!C) return null; const n = this.cocheras.filter((c) => c.tipo === tipo).length, ls = this.lineas.filter((l) => l.tipo === tipo), usados = ls.reduce((s, l) => s + Math.max(0, ((l.buses || []).length || l.nv || 0) - SIN_COCHERA), 0); return { n, cap: n * C.cap, usados, base: SIN_COCHERA }; }
    _recapa(tipo) { for (const l of this.lineas) if (l.tipo === tipo) { this._quitaVeh(l); this._ruta(l); } this._cambio(); }
    _ponerCochera(x, z, tipo) {
      const J = this.j, C = COCHERA[tipo]; if (!C) { J.aviso('Este transporte no usa cochera'); return false; }
      const s = this._sitio(x, z, tipo === 'tren' ? 'tren' : 'bus'); if (!s) return false; if (!J.sim.puede(C.costo)) { J.aviso('No tienes Ⓥ suficiente (' + V3.fmtMoney(C.costo) + ')'); return false; }
      const o = { x: s.px + s.nx * 10, z: s.pz + s.nz * 10, rot: Math.atan2(-s.nx, s.nz), w: 24, d: 16 }; if (V3.Sitio.choca(J, o, 0.5)) { J.aviso('No cabe la cochera ahí (24 × 16 m): busca un solar libre junto a la calle'); return false; }
      const y = J.mundo.heightAt(s.px, s.pz) + 0.2; V3.Sitio.preparar(J, o, y); J.sim.gasto(C.costo);
      const c = { tipo, x: o.x, z: o.z, nx: s.nx, nz: s.nz, y, o, nombre: C.n, pago: C.costo }; this.cocheras.push(c); this._construyeCochera(c); this._recapa(tipo);
      J.aviso(C.n + ': +' + C.cap + ' plazas de vehículo (cada línea ya puede llevar ' + SIN_COCHERA + ' sin cochera)'); return true;
    }
    _construyeCochera(c) {
      const J = this.j, C = COCHERA[c.tipo], G = new T.Group(), mc = (col) => this._mat(col), box = (w, h, d, x, y, z, col) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mc(col)); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; G.add(m); return m; };
      box(24, 0.15, 16, 0, 0.08, 0, V3.PAL.c_4a5058); box(24, 5.2, 6, 0, 2.7, 5, V3.PAL.c_b8bec6); box(24.4, 0.4, 6.4, 0, 5.5, 5, V3.PAL.c_6a7480); box(5, 3.6, 0.3, -6, 1.9, 1.9, V3.PAL.c_39434f); box(5, 3.6, 0.3, 0, 1.9, 1.9, V3.PAL.c_39434f); box(5, 3.6, 0.3, 6, 1.9, 1.9, V3.PAL.c_39434f);
      for (let i = 0; i < 3; i++) { const v = V3.Veh.suelto(C.veh, V3.PAL.c_e0b43a, false); v.position.set((i - 1) * 1.5, 0.15, -6.2 + i * 3.4); v.rotation.y = Math.PI / 2; G.add(v); }
      G.position.set(c.x, c.y, c.z); G.rotation.y = Math.atan2(c.nx, c.nz); this.g.add(G); c.mesh = G; V3.Estaciones.marcador(J, { tipo: c.tipo, c: V3.PAL.c_8a98a8 }, c);
    }
    _quitaCochera(c) { const i = this.cocheras.indexOf(c); if (i < 0) return; this.cocheras.splice(i, 1); V3.Sitio.liberar(this.j, c.o); if (c.pin) { c.mesh.remove(c.pin); c.pin.material.map.dispose(); c.pin.material.dispose(); } this.g.remove(c.mesh); c.mesh.traverse((q) => { if (q.geometry) q.geometry.dispose(); }); this._recapa(c.tipo); }
    _pseudo(tipo) { return { tipo, c: V3.PAL.c_8a98a8, paradas: [] }; }
    /* todas las paradas del juego: las sueltas y las de cada línea (una parada puede estar en varias líneas) */
    todas() { const s = new Set(this.libres); for (const l of this.lineas) for (const q of l.paradas) s.add(q); if (this.cur) for (const q of this.cur.paradas) s.add(q); return [...s]; }
    _usada(q) { return this.lineas.some((l) => l.paradas.includes(q)) || !!(this.cur && this.cur.paradas.includes(q)); }
    /* una parada que ya no está en ninguna línea queda suelta (gris) */
    _suelta(q) { if (this._usada(q) || this.libres.includes(q)) return; this.libres.push(q); V3.Estaciones.marcador(this.j, this._pseudo(q.tipo), q); }
    _sitio(x, z, tipo) {
      const J = this.j, S = J.servicios; S._grafo();
      let px, pz, nx = 0, nz = 1, node = null, chId = null, ci = 0;
      if (V3.Elev.es(tipo)) { const q = V3.Elev.sitio(J, tipo, x, z); if (typeof q === 'string') { J.aviso(q); return false; } px = q.x; pz = q.z; nx = q.nx; nz = q.nz; if (q.node != null) { node = q.node; chId = q.ch; } }
      else if (tipo === 'metro') { if (!J.mundo.propia(x, z) || J.mundo.heightAt(x, z) <= V3.CFG.WL + 0.3) { J.aviso('Pon la estación de metro en tierra firme de tu terreno'); return false; } px = x; pz = z; const c = J.calles.cercano(x, z, 40, (ch) => ch.cls === 'via'); if (c) { const p = c.p, n1 = -p.tz, n2 = p.tx, side = ((x - p.x) * n1 + (z - p.z) * n2) >= 0 ? 1 : -1; px = p.x + n1 * side * Math.max(1.5, c.ch.hw - 1.3); pz = p.z + n2 * side * Math.max(1.5, c.ch.hw - 1.3); nx = n1 * side; nz = n2 * side; } if (J.tool && J.tool.sup) { px = x; pz = z; nx = 0; nz = 1; } }
      else if (tipo === 'tranvia') { let c = J.calles.cercano(x, z, 45, (ch) => ch.cls === 'via' && ch.tp.tranvia); if (!c) { J.aviso('Pon la parada en una calle con carril de tranvía'); return false; } c = this._fueraCruce(c); const ix = S.G.ids.get(c.ch.id); if (!ix) { J.aviso('Pon la parada en una calle con carril de tranvía'); return false; } const p = c.p; px = p.x; pz = p.z; nx = -p.tz; nz = p.tx; node = ix[c.i]; chId = c.ch.id; }
      else if ((tipo === 'tren' || tipo === 'carga')) { const c = J.calles.cercano(x, z, 45, (ch) => ch.cls === 'rail'); if (!c) { J.aviso('Pon la estación junto a una vía de tren'); return false; } const p = c.p, n1 = -p.tz, n2 = p.tx, side = ((x - p.x) * n1 + (z - p.z) * n2) >= 0 ? 1 : -1; px = p.x + n1 * side * (c.ch.hw + 3); pz = p.z + n2 * side * (c.ch.hw + 3); nx = n1 * side; nz = n2 * side; chId = c.ch.id; ci = c.i; }
      else { let c = J.calles.cercano(x, z, 45, (ch) => ch.cls === 'via' && ch.tp.carriles >= 2); if (!c) { J.aviso('Pon la parada junto a una calle'); return false; } { const p = c.p, sg = (x - p.x) * -p.tz + (z - p.z) * p.tx, n = this._fueraCruce(c); if (n !== c) { const o = sg >= 0 ? 1 : -1; x = n.p.x - n.p.tz * o; z = n.p.z + n.p.tx * o; c = n; } } const ix = S.G.ids.get(c.ch.id); if (!ix) { J.aviso('Pon la parada junto a una calle'); return false; } const p = c.p; nx = -p.tz; nz = p.tx; const side = ((x - p.x) * nx + (z - p.z) * nz) >= 0 ? 1 : -1, off = Math.max(1.5, c.ch.hw - 1.3); px = p.x + nx * side * off; pz = p.z + nz * side * off; nx *= side; nz *= side; node = ix[c.i]; chId = c.ch.id; }
      return { px, pz, nx, nz, node, chId, ci };
    }
    /* PASO 1: poner una parada suelta (sin línea) */
    _ponerParada(x, z, tipo, deLinea) {
      const J = this.j, TP = TIPOS[tipo], s = this._sitio(x, z, tipo); if (!s) return false;
      if (this.todas().some((q) => q.tipo === tipo && Math.hypot(q.x - s.px, q.z - s.pz) < 30)) { J.aviso('Ya hay una parada a menos de 30 m: úsala al crear la línea'); return false; }
      const costo = TP.costoP; if (!J.sim.puede(costo)) { J.aviso('No tienes Ⓥ suficiente (' + V3.fmtMoney(costo) + ')'); return false; }
      if (tipo === 'tele') { const p = J.manz.parcelaEn(s.px, s.pz); if (p && p.zona) J._quitarZona(s.px, s.pz, 9); }
      J.sim.gasto(costo); const n = (this.cnt[tipo] = (this.cnt[tipo] || 0) + 1);
      const q = { tipo, pago: costo, x: s.px, z: s.pz, node: s.node, ch: s.chId, ci: s.ci, nx: s.nx, nz: s.nz, nombre: (tipo === 'bus' || tipo === 'tranvia' ? 'Parada ' : tipo === 'ferry' ? 'Muelle ' : 'Estación ') + n, ...(deLinea ? { nueva: true } : null), ...(V3.Dis.tiene(tipo) ? { fm: V3.Dis.DEF[tipo] } : null), ...(tipo === 'metro' && J.tool && J.tool.sup ? { sup: true } : null), ...(tipo === 'metro' && V3.Estaciones.disDef !== 'clasico' ? { dis: V3.Estaciones.disDef } : null) };
      if (tipo === 'metro' && !q.sup) { const A = V3.Accesos; q.acc = A.elegir(J, q, A.def) || undefined; const no = !q.acc; if (no) q.acc = A.elegir(J, q, 'escalera') || undefined; if (no && A.def !== 'auto') J.aviso('No hay solar libre para «' + A.TIPOS[A.def].n + '» junto a la calle: se puso una escalera en la acera'); }
      const ps = this._pseudo(tipo); ps.paradas.push(q); this.libres.push(q); this._parada(ps, q); this._cambio();
      if (!deLinea) J.aviso(TP.n + ': «' + q.nombre + '» colocada. Cuando tengas varias, crea la línea tocándolas en orden.'); return q;
    }
    /* PASO 2: tocar paradas ya colocadas, en orden, para armar la línea */
    _elegir(x, z, tipo) {
      const J = this.j; if (this.cur && this.cur.tipo !== tipo) this.terminar();
      let q = null, bd = 22; for (const s of this.todas()) if (s.tipo === tipo) { const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; q = s; } }
      if (!q) { q = this._ponerParada(x, z, tipo, true); if (!q) return false; } /* clic en la calle: crea la parada ahí y la une a la línea */
      if (!this.cur) this.cur = { id: this.nid++, tipo, c: tipo === 'ferry' ? [V3.PAL.c_e0553a, V3.PAL.c_e0b43a, V3.PAL.c_b05ae0][this.lineas.length % 3] : COL[this.lineas.length % COL.length], paradas: [] };
      const l = this.cur, last = l.paradas[l.paradas.length - 1];
      if (q === l.paradas[0] && l.paradas.length >= 3 && tipo === 'bus') { l.cerrada = true; this.terminar(); return true; } /* tocar la primera parada cierra la línea en círculo */
      if (last === q) { if (l.paradas.length >= 2) { this.terminar(); return true; } return false; }
      if (l.paradas.includes(q)) { J.aviso('Esa parada ya está en la línea'); return false; }
      if ((tipo === 'tren' || tipo === 'carga') && last && last.ch !== q.ch) { J.aviso('Las estaciones de una línea de tren van en la misma vía'); return false; }
      const k = this.libres.indexOf(q); if (k >= 0) this.libres.splice(k, 1);
      const comp = this.lineas.some((o) => o.paradas.includes(q)); l.paradas.push(q); if (!comp) V3.Estaciones.marcador(J, l, q); this._previa();
      J.aviso('Línea: ' + l.paradas.length + ' paradas' + (comp ? ' (esta es transbordo)' : '') + ' · toca la última otra vez, Enter o «Terminar línea» para cerrar · clic derecho o Esc quita la última'); return true;
    }
    clic(x, z, tipo, modo) { tipo = tipo || 'bus'; if (modo === 'cochera') return this._ponerCochera(x, z, tipo); return modo === 'parada' ? this._ponerParada(x, z, tipo) : this._elegir(x, z, tipo); }
    /* mueve una parada (suelta o de varias líneas) pegándola a la calle o a la vía; las líneas que la usan se rehacen */
    moverParada(q, x, z) {
      const J = this.j, tipo = q.tipo, s = this._sitio(x, z, tipo); if (!s) return false;
      if (this.todas().some((o) => o !== q && o.tipo === tipo && Math.hypot(o.x - s.px, o.z - s.pz) < 30)) { J.aviso('Las paradas van separadas al menos 30 m'); return false; }
      const lins = this.lineas.filter((l) => l.paradas.includes(q)); if ((tipo === 'tren' || tipo === 'carga') && lins.some((l) => l.paradas.some((o) => o !== q && o.ch !== s.chId))) { J.aviso('Las estaciones de una línea de tren van sobre la misma vía'); return false; }
      const sup = q.sup; V3.Estaciones.quitar(J, q); Object.assign(q, { x: s.px, z: s.pz, node: s.node, ch: s.chId, ci: s.ci, nx: s.nx, nz: s.nz }); if (sup) q.sup = true;
      const l0 = lins[0] || this._pseudo(tipo); this._quitaVehL(lins); this._parada(l0, q); for (const l of lins) this._ruta(l);
      if (lins.some((l) => l.sinRuta) && V3.Elev.es(tipo)) { J.aviso(V3.Elev.porque[tipo] + ': conviene volver a poner la parada'); }
      if (tipo === 'tele') J.manz.recalc(); this._cambio(); J.aviso('Parada movida'); return true;
    }
    /* quita la última parada de la línea que se está trazando (si la parada se creó para esta línea, se demuele y se devuelve su costo) */
    atras() {
      const l = this.cur; if (!l) return false; const q = l.paradas.pop(); if (!l.paradas.length) this.cur = null;
      if (q) { if (q.nueva && !this._usada(q)) { this.j.sim.devuelve(q.pago || 0); V3.Estaciones.quitar(this.j, q); this._cambio(); } else this._suelta(q); }
      this._previa(); this.j.aviso(l.paradas.length ? 'Parada quitada de la línea' : 'Línea cancelada'); return true;
    }
    /* cinta provisional de la línea que se traza: sigue las calles entre paradas consecutivas */
    _previa() {
      const J = this.j, T3 = T; if (this._pv) { this.g.remove(this._pv); this._pv.geometry.dispose(); this._pv.material.dispose(); this._pv = null; }
      const l = this.cur; if (!l || l.paradas.length < 2) return; const G = J.servicios._grafo(), pts = [], vial = l.tipo === 'bus' || l.tipo === 'tranvia';
      for (let i = 0; i + 1 < l.paradas.length; i++) { const a = l.paradas[i], b = l.paradas[i + 1]; let cam = null; if (vial && a.node != null && b.node != null) cam = this._camino(G, a.node, b.node, l.tipo === 'tranvia' ? (ch) => ch.tp.tranvia : null); if (cam && cam.length > 1) for (const n of cam) pts.push(G.pt[n]); else { pts.push({ x: a.x, z: a.z }, { x: b.x, z: b.z }); } }
      const arr = []; for (const p of pts) arr.push(p.x, J.mundo.heightAt(p.x, p.z) + 1.4, p.z); const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(arr, 3));
      this._pv = new T3.Line(g, new T3.LineBasicMaterial({ color: l.c, depthTest: false, transparent: true })); this._pv.renderOrder = 19; this._pv.frustumCulled = false; this.g.add(this._pv);
    }
    _quitaVehL(ls) { for (const l of ls) this._quitaVeh(l); }
    _parada(l, q) {
      q.y = this.j.mundo.heightAt(q.x, q.z) + 0.2; if (!q.nombre) q.nombre = (l.tipo === 'bus' ? 'Parada ' : l.tipo === 'tranvia' ? 'Parada ' : l.tipo === 'ferry' ? 'Muelle ' : 'Estación ') + (l.paradas.indexOf(q) + 1); V3.Estaciones.construir(this.j, l, q); V3.Estaciones.marcador(this.j, l, q);
    }
    terminar() {
      const l = this.cur; this.cur = null; this._previa(); if (!l) return; for (const q of l.paradas) q.nueva = false; const J = this.j, tipo = l.tipo || 'bus', TP = TIPOS[tipo], ret = () => { for (const q of l.paradas) this._suelta(q); };
      if (l.paradas.length < 2) { ret(); if (l.paradas.length) J.aviso('Una línea necesita al menos 2 paradas: se conservan las paradas'); return; }
      let cm = 0; if (TP.costoM && !J._sinTramo) for (let k = 0; k + 1 < l.paradas.length; k++) cm += Math.round(TP.costoM * Math.hypot(l.paradas[k].x - l.paradas[k + 1].x, l.paradas[k].z - l.paradas[k + 1].z));
      if (cm && !J.sim.puede(cm)) { J.aviso('No tienes Ⓥ suficiente para la viga o el cable (' + V3.fmtMoney(cm) + '): se conservan las paradas'); ret(); return; }
      if (!l.nombre) l.nombre = TP.n + ' ' + (this.lineas.filter((q) => (q.tipo || 'bus') === tipo).length + 1);
      if (tipo === 'tranvia') { this._ruta(l); if (l.sinRuta) { ret(); J.aviso('Las paradas de tranvía deben estar unidas por calles con carril de tranvía: línea cancelada (se conservan las paradas)'); return; } this.lineas.push(l); }
      else if (V3.Elev.es(tipo)) { this._ruta(l); if (l.sinRuta) { this._quitaVeh(l); ret(); J.aviso(V3.Elev.porque[tipo] + ': línea cancelada (se conservan las estaciones)'); return; } this.lineas.push(l); if (tipo === 'tele') J.manz.recalc(); }
      else { this.lineas.push(l); this._ruta(l); } if (cm) J.sim.gasto(cm);
      for (const q of l.paradas) if (q.pin && !this.lineas.some((o) => o !== l && o.paradas.includes(q))) V3.Estaciones.marcador(J, l, q);
      J.aviso(TP.n + ': línea ' + this.lineas.length + ' creada con ' + l.paradas.length + ' paradas' + (cm ? ' (viga o cable ' + V3.fmtMoney(cm) + ')' : '')); this._cambio();
    }
    _cambio() { this.n++; const tf = this.j.trafico; if (tf && tf.chV && tf._estacionados) tf._estacionados(); const S = this.j.servicios; if (S) { S.calcular(this.j.sim.pop, this.j.sim.empleos); } }
    /* ---------- edición de líneas (panel de líneas) ---------- */
    nVeh(l) { return (l.buses || []).length; }
    setVeh(l, n) { l.nv = Math.max(1, Math.min(V3.Elev.tope(l.tipo), n)); this._ruta(l); this._cambio(); if (l.buses && l.buses.length && l.buses.length < l.nv && l.buses[0].fr) { l.nv = l.buses.length; this.j.aviso('En esta línea no caben más trenes: alárgala para poner otro'); } }
    setColor(l, c) { l.c = c; if (l.rm) l.rm.material.color.setHex(c); this._ruta(l); for (const q of l.paradas) V3.Estaciones.marcador(this.j, l, q); }
    renombrar(l, nombre) { l.nombre = String(nombre || '').slice(0, 30) || l.nombre; }
    renombrarParada(l, q, nombre) { q.nombre = String(nombre || '').slice(0, 24) || q.nombre; V3.Estaciones.marcador(this.j, l, q); }
    /* continuar una línea ya hecha: se pueden agregar más paradas al final; Enter la termina */
    editar(l) {
      if (this.cur) this.terminar(); const i = this.lineas.indexOf(l); if (i < 0) return false; this.lineas.splice(i, 1); this._quitaVeh(l); if (l.rm) { this.g.remove(l.rm); l.rm.geometry.dispose(); l.rm = null; } this.j.setTool({ k: 'bus', tipo: l.tipo || 'bus' }); l.cerrada = false; this.cur = l; this._previa(); this._cambio(); this.j.aviso('Editando «' + (l.nombre || 'línea') + '»: haz clic para añadir paradas al final (Enter termina)'); return true;
    }
    quitarLinea(l) {
      if (l === this.cur) this.cur = null; else { const i = this.lineas.indexOf(l); if (i < 0) return; this.lineas.splice(i, 1); }
      if (l.rm) { this.g.remove(l.rm); l.rm.geometry.dispose(); l.rm = null; } this._quitaVeh(l); for (const q of l.paradas) this._suelta(q); this.j.aviso('Línea eliminada: las paradas se conservan'); this._cambio();
    }
    /* cambia una estación de metro entre subterránea y de superficie: se reconstruye la estación y se recalcula la ruta */
    cambiarDis(l, q, d) { if ((l.tipo || 'bus') !== 'metro' || !V3.Estaciones.DIS[d]) return; this._quitaVeh(l); V3.Estaciones.quitar(this.j, q); q.dis = d === 'clasico' ? undefined : d; this._parada(l, q); if (l !== this.cur) this._ruta(l); this._cambio(); }
    /* cambia el tipo de acceso de una estación; si no cabe, se queda el que tenía */
    cambiarAcc(l, q, t) { if ((l.tipo || 'bus') !== 'metro' || q.sup) return false; const prev = q.acc; V3.Estaciones.quitar(this.j, q); const a = V3.Accesos.elegir(this.j, q, t); q.acc = a || prev; this._quitaVeh(l); this._parada(l, q); if (l !== this.cur) this._ruta(l); this._cambio(); if (!a) this.j.aviso('No cabe ahí «' + V3.Accesos.TIPOS[t].n + '»: hace falta un solar libre, sin zonificar, junto a la calle'); return !!a; }
    cambiarSup(l, q) { if ((l.tipo || 'bus') !== 'metro') return; this._quitaVeh(l); V3.Estaciones.quitar(this.j, q); q.sup = q.sup ? undefined : true; this._parada(l, q); if (l !== this.cur) this._ruta(l); this._cambio(); }
    /* cambia el diseño de una parada (marquesina, refugio, estación) y la reconstruye */
    cambiarForma(q, fm) {
      if (!V3.Dis.tiene(q.tipo) || !V3.Dis.FORMAS[q.tipo][fm]) return false; const lins = this.lineas.filter((l) => l.paradas.includes(q)); V3.Estaciones.quitar(this.j, q); q.fm = fm; this._parada(lins[0] || this._pseudo(q.tipo), q); for (const l of lins) { this._quitaVeh(l); this._ruta(l); } this._cambio(); return true;
    }
    setPrecio(l, p) { l.precio = Math.max(0.5, Math.min(6, Math.round((+p || 2) * 2) / 2)); this._cambio(); }
    setHorario(l, h) { l.hor = h === 'dia' || h === 'noche' ? h : undefined; this._cambio(); }
    setEspera(q, n) { q.espera = Math.max(2, Math.min(30, +n || 4)); }
    /* saca una parada de una línea (la parada se conserva); si la línea queda con menos de 2 paradas, se cancela */
    quitarParadaDe(l, k) { const q = l.paradas[k]; if (!q) return; l.paradas.splice(k, 1); this._recorta(l); this._suelta(q); this._cambio(); }
    _recorta(l) {
      if (l.paradas.length >= 2) { if (l !== this.cur) this._ruta(l); return; }
      if (l === this.cur) this.cur = null; else { const i = this.lineas.indexOf(l); if (i >= 0) this.lineas.splice(i, 1); } if (l.rm) { this.g.remove(l.rm); l.rm.geometry.dispose(); l.rm = null; } this._quitaVeh(l); for (const q of l.paradas) this._suelta(q); this.j.aviso('La línea «' + (l.nombre || '') + '» se canceló: le quedaban menos de 2 paradas');
    }
    /* demoler una parada la quita de todas las líneas que la usan */
    demolerParada(x, z, r) {
      let q = null, bd = Math.max(r, 12); for (const s of this.todas()) { const d = Math.hypot(s.x - x, s.z - z); if (d < bd) { bd = d; q = s; } }
      if (!q) { let c = null, cd = Math.max(r, 14); for (const k of this.cocheras) { const d = Math.hypot(k.x - x, k.z - z); if (d < cd) { cd = d; c = k; } } if (c) { this._quitaCochera(c); this.j.aviso('Cochera demolida'); return true; } return false; } for (const l of [...this.lineas, ...(this.cur ? [this.cur] : [])]) { const i = l.paradas.indexOf(q); if (i < 0) continue; l.paradas.splice(i, 1); this._recorta(l); }
      const k = this.libres.indexOf(q); if (k >= 0) this.libres.splice(k, 1); V3.Estaciones.quitar(this.j, q); this.j.aviso('Parada demolida'); this._cambio(); return true;
    }
    /* ---------- ruta por la red de calles ---------- */
    /* veto: nodo por el que no se puede salir de a (para no volver por donde se vino) */
    _camino(G, a, b, ok, sinIsl, veto, sent) {
      if (a === b) return [a]; const C = this.j.calles, isl = !sinIsl && C.isletas && C.isletas.size ? (G.isl || (G.isl = new Map([...C.isletas.keys()].map((id) => [G.key.get('n' + id), id])))) : null, gira = (p, n, q) => { if (!isl || p == null || !isl.has(n)) return true; const P = G.pt[p], N = G.pt[n], Q = G.pt[q]; return C.giroLibre(isl.get(n), N.x - P.x, N.z - P.z, Q.x - N.x, Q.z - N.z); }, dist = new Map([[a, 0]]), prev = new Map(), h = [[0, a]];
      const push = (x) => { h.push(x); let i = h.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (h[p][0] <= h[i][0]) break; [h[p], h[i]] = [h[i], h[p]]; i = p; } }, pop = () => { const t = h[0], l = h.pop(); if (h.length) { h[0] = l; let i = 0; for (;;) { const a2 = 2 * i + 1, b2 = a2 + 1; let m = i; if (a2 < h.length && h[a2][0] < h[m][0]) m = a2; if (b2 < h.length && h[b2][0] < h[m][0]) m = b2; if (m === i) break; [h[m], h[i]] = [h[i], h[m]]; i = m; } } return t; };
      while (h.length) { const [d, n] = pop(); if (n === b) break; if (d > dist.get(n)) continue; for (const [nb, c, ch, sd] of G.adj[n]) { if (veto != null && n === a && nb === veto) continue; if (ch && ch.rot && sd !== ch.rot) continue; if (sent && ch && !V3.Trafico.util.lanesTodos(ch, sd).length) continue; if (ch && ch.tp && ch.tp.carriles < (ch.rot ? 1 : 2)) continue; if (ok && !(ch && ch.tp && ok(ch))) continue; if (isl && !gira(prev.get(n), n, nb)) continue; const nd = d + c; if (nd < (dist.has(nb) ? dist.get(nb) : 1e9)) { dist.set(nb, nd); prev.set(nb, n); push([nd, nb]); } } }
      if (!prev.has(b)) return isl ? this._camino(G, a, b, ok, true, veto, sent) : null; const out = [b]; let c = b; while (c !== a) { c = prev.get(c); out.push(c); } return out.reverse();
    }
    _ruta(l) {
      const J = this.j, S = J.servicios, G = S._grafo(), pts = []; l._v = G.v; const tipo = l.tipo || 'bus'; l.sinRuta = false;
      if (tipo === 'bus' || tipo === 'tranvia') { const tr = tipo === 'tranvia'; for (const q of l.paradas) { const c = J.calles.cercano(q.x, q.z, 40, tr ? (ch) => ch.cls === 'via' && ch.tp.tranvia : (ch) => ch.cls === 'via'); const ix = c && G.ids.get(c.ch.id); if (ix) q.node = ix[c.i]; } this._rutaBus(l, G, pts, tr); }
      else if (V3.Elev.es(tipo)) { if (!V3.Elev.ruta(J, l, pts)) { l.sinRuta = true; if (pts.length < 2) for (const q of l.paradas) pts.push({ x: q.x, z: q.z, y: q.est ? q.est.partes[0].oy : 0, ce: 0 }); } l._pts = pts; }
      else this._rutaLibre(l, tipo, pts);
      this._fin(l);
    }
    /* metro: túnel recto bajo tierra entre estaciones (a 9 m, suavizado); tren: sigue la vía de la región entre estaciones */
    _rutaLibre(l, tipo, pts) {
      const J = this.j, m = J.mundo; const alt = (x, z) => m.heightAt(x, z) + 1.2;
      if ((tipo === 'tren' || tipo === 'carga')) { const ch = J.calles.chains.find((c) => c.id === l.paradas[0].ch); const idx = l.paradas.map((q) => { if (!ch) return 0; let b = 0, bd = 1e9; ch.pts.forEach((p, i) => { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < bd) { bd = d; b = i; } }); return b; });
        for (let k = 0; k + 1 < l.paradas.length; k++) { const a = l.paradas[k], b = l.paradas[k + 1]; if (ch) { const i0 = idx[k], i1 = idx[k + 1], st = i1 >= i0 ? 1 : -1; for (let i = i0; i !== i1 + st; i += st) { const p = ch.pts[i]; pts.push({ x: p.x, z: p.z, y: p.y != null ? p.y + 0.9 : alt(p.x, p.z) }); } } else { if (!pts.length) pts.push({ x: a.x, z: a.z, y: alt(a.x, a.z) }); pts.push({ x: b.x, z: b.z, y: alt(b.x, b.z) }); } } }
      else {
        /* metro: bajo tierra a 9 m; las estaciones de superficie (q.sup) están a nivel y los tramos que las unen suben o bajan por rampas suaves (portales) */
        const E = V3.Estaciones, ct = (q) => (q.est && q.est.sx != null ? [q.est.sx, q.est.sz] : [q.x, q.z]), PF = E.PROF, raw = [], sm = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
        for (let k = 0; k < l.paradas.length; k++) { const q = l.paradas[k], a = ct(q), da = q.sup ? 0 : PF;
          if (!k) { raw.push([a[0], a[1], da]); continue; }
          const o = ct(l.paradas[k - 1]), d0 = l.paradas[k - 1].sup ? 0 : PF, len = Math.hypot(a[0] - o[0], a[1] - o[1]), n = Math.max(2, Math.ceil(len / 8));
          for (let i = 1; i <= n; i++) { const s = len * i / n; let d; if (d0 === da) d = da; else { const Lr = Math.min(140, len * 0.7); d = d0 === 0 ? PF * sm((s - 14) / Lr) : PF * sm((len - s - 14) / Lr); } raw.push([o[0] + (a[0] - o[0]) * i / n, o[1] + (a[1] - o[1]) * i / n, d]); } }
        const g = raw.map((r) => m.heightAt(r[0], r[1])), lo = g.map((_, i) => { let v = 1e9; for (let k = Math.max(0, i - 2); k <= Math.min(g.length - 1, i + 2); k++) v = Math.min(v, g[k]); return v; });
        raw.forEach((r, i) => pts.push({ x: r[0], z: r[1], y: lo[i] - r[2] + 0.3, prof: r[2], gh: g[i] }));
      }
      l._pts = pts;
    }
    _rutaBus(l, G, pts, tram) {
      const J = this.j, ok = tram ? (ch) => ch.tp.tranvia : null;
      for (let i = 0; i + 1 < l.paradas.length; i++) { const a = l.paradas[i], b = l.paradas[i + 1]; const cam = this._camino(G, a.node, b.node, ok, false, null, !tram) || this._camino(G, a.node, b.node, ok); if (!cam && tram) l.sinRuta = true; if (!cam && !pts.length) pts.push({ x: a.x, z: a.z, y: a.y, s: 1, ...(tram ? { ce: 1.7, ci: 1.7 } : null) }); if (cam) cam.forEach((n, i) => { const q = G.pt[n]; pts.push({ x: q.x, z: q.z, y: q.y == null ? J.mundo.heightAt(q.x, q.z) : q.y, ...(tram ? { ce: 1.7, ci: 1.7 } : carril(G, cam[i - 1], n)) }); }); if (!cam) pts.push({ x: b.x, z: b.z, y: b.y, s: 1, ...(tram ? { ce: 1.7, ci: 1.7 } : null) }); } /* la ruta sigue el eje de la calle: la parada no mete tramos transversales, el vehículo se detiene en su carril y abre las puertas */
      l._pts = pts;
    }
    /* puertas que se deslizan: aberturas oscuras en el costado del lado de la parada (bus y tranvía) */
    _puertas(b, tipo) {
      const h = tipo === 'tranvia' ? 13 : 5.5, w = tipo === 'tranvia' ? 1.32 : 1.29, xs = tipo === 'tranvia' ? [h - 3, 0.5, -h + 3] : [h - 1.15, 0.1], lz = tipo === 'tranvia' ? 1.5 : 1.0; b.door = 0; b.pu = [];
      if (V3.Veh.X[tipo === 'tranvia' ? 'tranvia' : 'bus'].pu) return;
      for (const s of [1, -1]) { const g = new T.Group(); g.visible = false; for (const x of xs) { const o = new T.Mesh(new T.BoxGeometry(0.05, 1.95, lz), this._mat(V3.PAL.c_11161c)); o.position.set(s * w, 1.45, x); g.add(o); const e = new T.Mesh(new T.BoxGeometry(0.07, 0.06, lz + 0.04), this._mat(V3.PAL.c_dfe3e6)); e.position.set(s * w, 0.42, x); g.add(e); } b.mesh.add(g); b.pu.push([s, g]); }
    }
    /* puertas de coches de tren y metro: aberturas oscuras que se abren en el lado del andén (medidas sobre el propio modelo) */
    /* puertas de coches de tren y metro: aberturas oscuras que se abren en el lado del andén (medidas sobre el propio modelo) */
    /* caja envolvente aproximada de un coche (el bundle de three no trae Box3): mallas hijas con su posición */
    _cajaDe(me) { const mn = { x: 1e9, y: 1e9, z: 1e9 }, mx = { x: -1e9, y: -1e9, z: -1e9 }; me.traverse((o) => { if (!o.geometry) return; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); const q = g.boundingBox, p = o === me ? { x: 0, y: 0, z: 0 } : o.position, k = o === me ? 1 : (o.scale ? o.scale.x : 1); if (!q) return; mn.x = Math.min(mn.x, q.min.x * k + p.x); mn.y = Math.min(mn.y, q.min.y * k + p.y); mn.z = Math.min(mn.z, q.min.z * k + p.z); mx.x = Math.max(mx.x, q.max.x * k + p.x); mx.y = Math.max(mx.y, q.max.y * k + p.y); mx.z = Math.max(mx.z, q.max.z * k + p.z); }); return { min: mn, max: mx }; }
    _puertasCoches(b, tipo) {
      b.door = 0; b.pu = []; const sp = [];
      if (tipo === 'metro') { const zs = []; for (let k = 0; k < 3; k++) for (let d = 0; d < 3; d++) zs.push((k - 1.5) * 18.4 + 0.2 + 2 + d * 5.6 + 0.65); for (const me of [b.mesh, b.mx]) if (me) sp.push({ me, W: 1.33, yb: 0.5, zs }); }
      else if (V3.Veh.X.vagon.pu) return; else for (const me of b.cars.slice(1, -1)) sp.push({ me, W: 1.52, yb: 1.0, zs: [-7.8, 0, 7.8] });
      for (const { me, W, yb, zs } of sp) for (const s of [1, -1]) { const g = new T.Group(); g.visible = false; for (const x of zs) { const o = new T.Mesh(new T.BoxGeometry(0.05, 1.95, 1.3), this._mat(V3.PAL.c_11161c)); o.position.set(s * (W + 0.03), yb + 0.98, x); g.add(o); const e = new T.Mesh(new T.BoxGeometry(0.07, 0.06, 1.34), this._mat(V3.PAL.c_dfe3e6)); e.position.set(s * (W + 0.03), yb - 0.02, x); g.add(e); } me.add(g); b.pu.push([s, g]); }
    }
    _abrirPuertas(l, b, tipo, dt) {
      if (!b.pu) return; const me = b.mesh, p = me.position, hd = me.rotation.y; let q = null, bd = 1e9; for (const s of l.paradas) { const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < bd) { bd = d; q = s; } }
      const parado = b.wait > 0.6 && q && bd < (tipo === 'tren' ? 140 : tipo === 'metro' ? 60 : 14); b.door += ((parado ? 1 : 0) - b.door) * Math.min(1, dt * 4); const lx = Math.cos(hd), lz = -Math.sin(hd), lado = q ? ((q.x - p.x) * lx + (q.z - p.z) * lz >= 0 ? 1 : -1) : 1;
      for (const [s, g] of b.pu) { g.visible = b.door > 0.08 && s === lado; g.scale.z = Math.max(0.05, b.door); } for (const m of b.cars || [b.mesh]) m.userData.abre = { u: b.door, s: -lado }; /* las puertas de verdad (hojas del modelo) las dibuja Veh.Efectos.puertas */
    }
    _quitaVeh(l) { this._quitaCruce(l); for (const b of l.buses || []) if (b.e && b.e.car) { b.e.car.dead = 1; b.e.car = null; } for (const b of l.buses || []) for (const m of b.cars || [b.mesh]) if (m.parent) m.parent.remove(m); for (const b of l.buses || []) if (b.mx && b.mx.parent) b.mx.parent.remove(b.mx); l.buses = []; if (l.tun) { if (l.tun.parent) l.tun.parent.remove(l.tun); if (l.tun.userData.dispose) l.tun.userData.dispose(); l.tun = null; } if (l.via) { if (l.via.parent) l.via.parent.remove(l.via); if (l.via.userData.dispose) l.via.userData.dispose(); l.via = null; } for (const o of l.portales || []) if (o.parent) o.parent.remove(o); l.portales = []; this._descavar(l); }
    /* trinchera de las rampas del metro: se baja el terreno (se recuerda lo cambiado para devolverlo al borrar o recalcular la línea) */
    _cavar(l, pts) {
      const J = this.j, m = J.mundo, H0 = Float32Array.from(m.H), E = V3.Estaciones; let n = 0;
      pts.forEach((p, i) => { if (p.prof == null || p.prof < 0.3 || p.prof > 5.4 || (i % 1)) return; const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; m.levelObb({ x: p.x, z: p.z, rot: Math.atan2(b.z - a.z, b.x - a.x), w: 9, d: 13.4 }, p.y - 0.15, 3.2); n++; if (J.arboles) J.arboles.removeIf((x, z) => Math.hypot(x - p.x, z - p.z) < 10); });
      if (!n) return; const ch = []; for (let k = 0; k < m.H.length; k++) if (m.H[k] !== H0[k]) ch.push(k, H0[k], m.H[k]); l._cv = ch; if (J.arboles) J.arboles.dirty = true;
    }
    _descavar(l) {
      const ch = l._cv; if (!ch || !ch.length) { l._cv = null; return; } const m = this.j.mundo, NV = Math.round(Math.sqrt(m.H.length)); let a = 1e9, b = 1e9, c = -1, d = -1; for (let q = 0; q < ch.length; q += 3) { const k = ch[q]; if (m.H[k] !== ch[q + 2]) continue; m.H[k] = ch[q + 1]; const i = k % NV, j2 = (k / NV) | 0; a = Math.min(a, i); c = Math.max(c, i); b = Math.min(b, j2); d = Math.max(d, j2); } l._cv = null; if (c >= 0) m.refresh(Math.max(0, a - 1), Math.max(0, b - 1), Math.min(NV - 1, c + 1), Math.min(NV - 1, d + 1), true);
    }
    _fin(l) {
      const pts = l._pts, tipo = l.tipo || 'bus'; let len = 0; const sp = [0]; for (let i = 1; i < pts.length; i++) { len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); sp.push(len); }
      l.pts = pts; l.sp = sp; l.len = len; l.sParadas = l.paradas.map((q) => { const qx = q.est && q.est.sx != null ? q.est.sx : q.x, qz = q.est && q.est.sz != null ? q.est.sz : q.z; let b = 0, bd = 1e9; pts.forEach((p, i) => { const d = Math.hypot(p.x - qx, p.z - qz); if (d < bd) { bd = d; b = i; } }); return sp[b]; });
      if (l.rm) { this.g.remove(l.rm); l.rm.geometry.dispose(); l.rm = null; }
      if (tipo === 'tren' || tipo === 'carga') l.sParadas = l.paradas.map((q, k) => { const qx = q.est && q.est.sx != null ? q.est.sx : q.x, qz = q.est && q.est.sz != null ? q.est.sz : q.z; let bs = l.sParadas[k], bd = 1e9; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], c = pts[i], dx = c.x - a.x, dz = c.z - a.z, L2 = dx * dx + dz * dz || 1, u = Math.max(0, Math.min(1, ((qx - a.x) * dx + (qz - a.z) * dz) / L2)), d = Math.hypot(a.x + dx * u - qx, a.z + dz * u - qz); if (d < bd) { bd = d; bs = sp[i - 1] + (sp[i] - sp[i - 1]) * u; } } return bs; }); /* el andén queda en el punto más cercano de la vía, no en el vértice más cercano */
      const viejos = tipo === 'bus' ? (l.buses || []).map((b) => { const v = { e: b.e, k: b.k, wait: b.wait, lle: b.lle }; b.e = null; return v; }) : []; /* los autobuses que ya circulan siguen su recorrido */
      this._quitaVeh(l);
      if (tipo === 'metro') { l.tun = V3.Estaciones.tunel(this.j, pts, l.c); if (l.tun) this.gSub.add(l.tun); l.paradas.forEach((q, k) => { const i = Math.max(1, Math.min(pts.length - 1, pts.findIndex((p) => p === pts[0]) + 0)); let bi = 0, bd = 1e9; const qx = q.est && q.est.sx != null ? q.est.sx : q.x, qz = q.est && q.est.sz != null ? q.est.sz : q.z; pts.forEach((p, ii) => { const d = Math.hypot(p.x - qx, p.z - qz); if (d < bd) { bd = d; bi = ii; } }); const a = pts[Math.max(0, bi - 1)], b = pts[Math.min(pts.length - 1, bi + 1)]; V3.Estaciones.orientar(q, b.x - a.x, b.z - a.z, this.j); });
        /* las estaciones de superficie se aplanan: la vía cerca de ellas se pone a su nivel; después se cava la trinchera de las rampas y se ponen los portales */
        for (const q of l.paradas) if (q.sup && q.est) { const ys = this.j.mundo.heightAt(q.est.sx, q.est.sz); for (const p of pts) if (Math.hypot(p.x - q.est.sx, p.z - q.est.sz) < 75) { p.gh = ys; p.y = ys - p.prof + 0.3; } }
        if (l.tun) { if (l.tun.parent) l.tun.parent.remove(l.tun); if (l.tun.userData.dispose) l.tun.userData.dispose(); } l.tun = V3.Estaciones.tunel(this.j, pts, l.c); if (l.tun) this.gSub.add(l.tun);
        if (pts.some((p) => p.prof != null && p.prof < 1.5)) { l.via = V3.Estaciones.viaSup(this.j, pts); this.g.add(l.via); this._cavar(l, pts); l.portales = []; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i]; if ((a.prof - 5.2) * (b.prof - 5.2) < 0) { const f = (5.2 - a.prof) / (b.prof - a.prof), x = a.x + (b.x - a.x) * f, z = a.z + (b.z - a.z) * f, y = a.y + (b.y - a.y) * f, dx = (b.x - a.x) * Math.sign(b.prof - a.prof), dz = (b.z - a.z) * Math.sign(b.prof - a.prof), L = Math.hypot(dx, dz) || 1, o = V3.Estaciones.portal(x, y - 0.3, z, dx / L, dz / L, l.c); this.g.add(o); l.portales.push(o); } } } }
      else {
        const pos = [], idx = [], w = 1.1; pts.forEach((p, i) => { const q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)]; let dx = q.x - o.x, dz = q.z - o.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; const y = (p.y || 0) + 0.75; pos.push(p.x - dz * w, y, p.z + dx * w, p.x + dz * w, y, p.z - dx * w); if (i) { const b = (i - 1) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } });
        if (idx.length) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const m = new T.Mesh(g, new T.MeshBasicMaterial({ color: l.c, transparent: true, opacity: 0.8, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.renderOrder = 4; m.frustumCulled = false; this.g.add(m); l.rm = m; m.visible = this.vistaActual() === 'transporte'; }
      }
      const el = V3.Elev.es(tipo); if (el && !l.sinRuta) { l.via = V3.Elev.obra(this.j, l, pts); if (l.via) this.g.add(l.via); }
      const nb0 = el ? (l.sinRuta ? 0 : l.nv ? Math.max(1, Math.min(V3.Elev.tope(tipo), l.nv)) : V3.Elev.nVeh(tipo, len)) : l.nv ? Math.max(1, Math.min(8, l.nv)) : Math.max(1, Math.min(4, Math.round(len / (tipo === 'tranvia' ? 300 : 450))));
      const nb = el || !COCHERA[tipo] ? nb0 : Math.max(1, Math.min(nb0, this.permitidos(tipo).get(l) || SIN_COCHERA)); /* sin cochera: 2 vehículos por línea */
      let nt = nb; /* en vías férreas solo circulan los trenes que caben sin tocarse */
      for (let i = 0; i < nt; i++) {
        const b = el ? V3.Elev.reparte(tipo, i, nb, len) : { s: len * i / nb, dir: 1, wait: 0 };
        if (el) { b.mesh = V3.Elev.modelo(tipo, V3.Estaciones.hexOf(l.c)); this.g.add(b.mesh); b.cars = [b.mesh]; if (tipo === 'mono') for (const k of [1, -1]) { const me = V3.Elev.modelo(tipo, V3.Estaciones.hexOf(l.c), k); this.g.add(me); b.cars.push(me); } }
        else if (tipo === 'metro') { b.mesh = V3.Estaciones.trenMetro(l.c, true); this.g.add(b.mesh); b.mx = V3.Estaciones.trenMetro(l.c); this.gSub.add(b.mx); b.cars = [b.mesh]; this._puertasCoches(b, 'metro'); }
        else if ((tipo === 'tren' || tipo === 'carga')) { b.cars = []; b.off = [0]; const ids = tipo === 'carga' ? ['locomotora', 'vagonPlat', 'furgonCarga', 'vagonPlat', 'vagonPlat', 'furgonCarga', 'vagonPlat', 'locomotora'] : ['locomotora', 'vagon', 'vagon', 'vagon', 'locomotora'], lg = (a) => a.reduce((t, id) => t + V3.Veh.X[id].L + 1, 0); while (ids.length > 2 && len < 2 * lg(ids) + 36) ids.splice(ids.length >> 1, 1); /* en una línea corta el tren lleva menos vagones */ const ln = ids.map((id) => V3.Veh.X[id].L); ids.forEach((id, k) => { const me = V3.Veh.suelto(id, id !== 'locomotora' ? l.c : tipo === 'carga' ? V3.PAL.c_d9822b : V3.PAL.c_dadcde, true); if (id !== 'locomotora') me.userData.sinLuz = 1; this.g.add(me); b.cars.push(me); if (k) b.off.push(b.off[k - 1] + (ln[k - 1] + ln[k]) / 2 + 1); }); b.ln = ln; b.s = Math.max(b.s, Math.min(len, b.off[b.off.length - 1])); b.mesh = b.cars[0]; if (tipo === 'tren') this._puertasCoches(b, 'tren'); }
        else { b.mesh = V3.Veh.suelto(tipo === 'tranvia' ? 'tranvia' : 'bus', l.c, true); this.g.add(b.mesh); b.cars = [b.mesh]; this._puertas(b, tipo); if (tipo === 'bus') { const v = viejos[i]; if (v && v.e) { b.e = v.e; b.e.m = b.mesh; b.k = Math.min(v.k, l.paradas.length - 1); b.wait = v.wait; b.lle = v.lle; viejos[i] = null; } else { b.e = { bus: 1, id: 'bus', L: V3.Veh.X.bus.L, m: b.mesh, car: null }; b.k = Math.floor(i * l.paradas.length / nb); b.mesh.visible = false; } b.sen = i % 2 ? -1 : 1; } }
        if (b.off) { b.fr = b.ln[0] / 2; b.ba = b.off[b.off.length - 1] + b.ln[b.ln.length - 1] / 2; } else if (tipo === 'metro') b.fr = b.ba = 28;
        l.buses.push(b); if (b.fr && !i) { const e = b.ba - 10, cab = Math.max(1, this._zonaCruce(l) ? Math.floor((len - e) / (b.fr + b.ba + 15)) : 1); nt = Math.min(nb, cab); } if (b.fr) b.s = b.off ? b.off[b.off.length - 1] + i * (len - b.off[b.off.length - 1]) / nt : len * i / nt;
      }
      if (tipo === 'tren' || tipo === 'carga') this._largoAnden(l);
    }
    /* el andén mide lo que el tren más largo que lo usa (más 6 m por punta); si crece, se reconstruye */
    _largoAnden(l) {
      let m = 0; for (const b of l.buses) if (b.ba) m = Math.max(m, b.fr + b.ba); const hl = Math.ceil(m / 2 + 6); if (!hl) return;
      for (const q of l.paradas) { if ((q.hl || (l.tipo === 'carga' ? 52 : 46)) >= hl) continue; q.hl = hl; V3.Estaciones.quitar(this.j, q); this._parada(l, q); }
    }
    /* ---------- vistas: normal, de transporte (rutas y marcadores) y subterránea (túneles, estaciones y trenes del metro) ---------- */
    vistaActual() { return this.vista || (this.j.tool && this.j.tool.k === 'bus' ? 'transporte' : null); }
    pinOk(l) { const v = this.vistaActual(); return v === 'transporte' || (v === 'subte' && l.tipo === 'metro'); } /* l: línea o parada (ambas traen tipo) */
    setVista(v) { this.vista = this.vista === v ? null : v; const n = { transporte: 'Vista de transporte: rutas y paradas de todas las líneas (T o botón para salir)', subte: 'Vista subterránea: túneles, estaciones y trenes del metro (X o botón para salir)' }; this.j.aviso(this.vista ? n[this.vista] : 'Vista normal'); this._vistas(); return this.vista; }
    _vistas() {
      const v = this.vistaActual(); if (v !== this._vv) { this._vv = v; for (const l of this.lineas.concat(this.cur ? [this.cur] : [])) if (l.rm) l.rm.visible = v === 'transporte'; }
      this.gSub.visible = v === 'subte'; let b = document.getElementById('vistaTr');
      if (v) { if (!b) { b = document.createElement('div'); b.id = 'vistaTr'; b.style.cssText = 'position:fixed;left:50%;top:64px;transform:translateX(-50%);z-index:130;padding:5px 14px;border-radius:16px;background:rgba(19,23,31,.9);color:#fff;font:13px system-ui,sans-serif;pointer-events:none'; document.body.appendChild(b); } b.textContent = v === 'subte' ? '🚇 Vista subterránea' : '🚏 Vista de transporte'; b.style.display = ''; } else if (b) b.style.display = 'none';
    }
    /* ---------- vehículos ---------- */
    _pose(l, s) { const sp = l.sp; s = Math.max(0, Math.min(l.len, s)); let i = 1; while (i < sp.length - 1 && sp[i] < s) i++; const a = l.pts[i - 1], c = l.pts[i], t = (s - sp[i - 1]) / Math.max(0.01, sp[i] - sp[i - 1]); return { a, c, t }; }
    /* punto del carril a la distancia s: las esquinas se unen en inglete para que el carril no dé saltos de un tramo a otro */
    _carril(l, s, lat) {
      const sp = l.sp, P = l.pts, n = P.length; let i = 1; if (s > 0) { let a = 1, b = n - 1; while (a < b) { const m = (a + b) >> 1; if (sp[m] < s) a = m + 1; else b = m; } i = a; } const A = P[i - 1], C = P[i], dir = (u, v) => { const x = v.x - u.x, z = v.z - u.z, L = Math.hypot(x, z); return L > 0.01 ? [x / L, z / L] : null; }, d = dir(A, C) || [0, 1];
      const la = lat == null ? 0 : lat * (l.tipo === 'metro' ? 3 : (l.tipo === 'tren' || l.tipo === 'carga') ? 2.6 : (C.ce || A.ce || 2.4) * (V3.Elev.es(l.tipo) ? 1 : V3.mano)), nor = (e) => { if (!e) return [-d[1], d[0]]; const c = d[0] * e[0] + d[1] * e[1]; return c < -0.2 ? [-d[1], d[0]] : [-(d[1] + e[1]) / (1 + c), (d[0] + e[0]) / (1 + c)]; };
      const n0 = nor(i > 1 && dir(P[i - 2], A)), n1 = nor(i < n - 1 && dir(C, P[i + 1])), t = (s - sp[i - 1]) / Math.max(0.01, sp[i] - sp[i - 1]), tc = Math.max(0, Math.min(1, t)); /* fuera de la ruta sigue recto */
      return { x: A.x + (C.x - A.x) * t + (n0[0] + (n1[0] - n0[0]) * tc) * la, y: A.y + (C.y - A.y) * tc, z: A.z + (C.z - A.z) * t + (n0[1] + (n1[1] - n0[1]) * tc) * la, dx: d[0], dz: d[1], cr: C.cr };
    }
    /* ---------- cambio de vía (desvío) en los extremos de las líneas de tren y metro ----------
       El tren que llega a la terminal pasa en diagonal de su vía a la otra antes de la estación; al salir de nuevo ya va por la suya, así no hay saltos. */
    _zonaCruce(l) {
      const b = l.buses && l.buses[0], sp = l.len; if (!b || !b.off) { const A = Math.min(130, sp * 0.28); return [A, A + Math.min(80, sp * 0.2)]; }
      const n = b.off.length - 1, A = Math.max(b.off[n] + Math.max(b.ln[0], b.ln[n]) / 2 + 4, Math.min(56, sp * 0.28)), lib = sp - 2 * A; /* el tren entero, hasta su último vagón, tiene que haber cambiado de vía antes de parar */
      return lib < 30 ? null : [A, A + Math.min(80, lib)]; /* línea muy corta: vía única, sin desvío */
    }
    _lat(l, c, dir) { /* fracción de carril (−1…1) del vehículo con sentido dir a la distancia c */
      const Z = this._zonaCruce(l); if (!Z) return 1; const [A, B] = Z, sm = (u) => { u = Math.max(0, Math.min(1, u)); return u * u * (3 - 2 * u); };
      if (dir < 0 && c < B) return 1 - 2 * sm((c - A) / (B - A));
      if (dir > 0 && l.len - c < B) return -1 + 2 * sm((l.len - c - A) / (B - A));
      return dir;
    }
    _cruce(l) {
      this._quitaCruce(l); const tipo = l.tipo, metro = tipo === 'metro', Z = this._zonaCruce(l); if (!Z || (metro && l.len < 160)) return; const [A, B] = Z;
      const pos = [], col = [], idx = []; let nv = 0, k0;
      const cinta = (pts, lat, w, y, c) => { k0 = nv; pts.forEach((c0, i) => { const e = this._carril(l, c0, lat(c0)); const nx = -e.dz, nz = e.dx; for (const o of [-w / 2, w / 2]) { pos.push(e.x + nx * o, e.y + y, e.z + nz * o); col.push(c.r, c.g, c.b); nv++; } if (i) { const q2 = k0 + (i - 1) * 2; idx.push(q2, q2 + 2, q2 + 1, q2 + 1, q2 + 2, q2 + 3); } }); };
      const bal = new T.Color(metro ? V3.PAL.asfalto : V3.PAL.c_6b665e), ri = new T.Color(metro ? V3.PAL.c_a0a6ac : V3.PAL.c_c9ced3);
      for (const fin of [0, 1]) {
        const cs = []; for (let c = A; c <= B + 0.01; c += 3) cs.push(fin ? l.len - c : c);
        const f = (c) => { const d = fin ? l.len - c : c, t = Math.max(0, Math.min(1, (d - A) / (B - A))), m = t * t * (3 - 2 * t); return fin ? (-1 + 2 * m) : (1 - 2 * m); };
        if (!cs.length) continue; /* tiene que ir de un extremo de la zona al otro, ya ordenado de la estación hacia dentro */
        const oy = metro ? 0.01 : -0.7, ry = metro ? 0.1 : -0.54;
        cinta(cs, f, 3.6, oy, bal); /* lecho; luego los dos rieles, desplazados ±0,72 m */
        for (const o of [-0.72, 0.72]) { k0 = nv; cs.forEach((c0, i) => { const e = this._carril(l, c0, f(c0)), nx = -e.dz, nz = e.dx; for (const w of [o - 0.14, o + 0.14]) { pos.push(e.x + nx * w, e.y + ry, e.z + nz * w); col.push(ri.r, ri.g, ri.b); nv++; } if (i) { const q2 = k0 + (i - 1) * 2; idx.push(q2, q2 + 2, q2 + 1, q2 + 1, q2 + 2, q2 + 3); } }); }
      }
      if (!idx.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); g.setIndex(idx);
      const mat = metro ? new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, opacity: 0.92, depthTest: false, depthWrite: false }) : new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
      const m = new T.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = metro ? 9 : 3; (metro ? this.gSub : this.g).add(m); l.xo = m;
    }
    _quitaCruce(l) { if (l.xo) { if (l.xo.parent) l.xo.parent.remove(l.xo); l.xo.geometry.dispose(); l.xo.material.dispose(); l.xo = null; } }
    /* cada vehículo se apoya en dos ejes sobre su carril; lo que queda de salto se reparte en el tiempo y el morro gira poco a poco */
    _coloca(l, b, me, k, tipo, dt) {
      const tr = tipo === 'tren' || tipo === 'carga', ej = EJES[tipo] || 3; let p, q, y0 = tr ? -0.4 : tipo === 'tranvia' ? 0.1 : 0.14, ry;
      if (tipo === 'tele') { const g = V3.Elev.cabina(l, b, this); me.position.set(g.x, g.y, g.z); me.rotation.set(0, g.ry, 0); return; }
      const c = tipo === 'mono' ? b.s + b.dir * V3.Elev.COCHE * (k === 0 ? 0 : k === 1 ? 1 : -1) : b.s - b.dir * (b.off ? b.off[k] : 0), e = b.ln ? b.ln[k] * 0.34 : ej;
      if (tipo === 'mono') { p = V3.Elev.punto(l, c - b.dir * e, b.dir); q = V3.Elev.punto(l, c + b.dir * e, b.dir); y0 = 0; }
      else { const ac = tr || tipo === 'metro'; p = this._carril(l, c - b.dir * e, ac ? this._lat(l, c - b.dir * e, b.dir) : b.dir); q = this._carril(l, c + b.dir * e, ac ? this._lat(l, c + b.dir * e, b.dir) : b.dir); if (k === 0) b.cr = q.cr; }
      let x = (p.x + q.x) / 2, z = (p.z + q.z) / 2; const y = (p.y + q.y) / 2 + y0, h = Math.hypot(q.x - p.x, q.z - p.z); if (h > 0.6) ry = Math.atan2(q.x - p.x, q.z - p.z); else ry = me.userData.ry != null ? me.userData.ry : Math.atan2(p.dx * b.dir, p.dz * b.dir);
      if (tipo === 'ferry' && b.dir < 0) ry += Math.PI; /* el barco tiene dos proas: no da la vuelta */
      if (!tr && tipo !== 'mono') {
        const u = me.userData, mov = 25 * dt + 0.4; if (u.px == null || Math.hypot(x - u.px, z - u.pz) > 40) { u.ex = u.ez = 0; u.ry = ry; } else { const jx = x - u.px, jz = z - u.pz, j = Math.hypot(jx, jz); if (j > mov) { u.ex -= jx; u.ez -= jz; } const f = Math.exp(-dt * 1.5); u.ex *= f; u.ez *= f; }
        u.px = x; u.pz = z; x += u.ex; z += u.ez;
        if (tipo === 'bus' || tipo === 'ferry') { let g = ry - u.ry; g = Math.atan2(Math.sin(g), Math.cos(g)); if (tipo === 'bus' && g < -2.8) g += Math.PI * 2; u.ry += Math.max(-1.5 * dt, Math.min(1.5 * dt, g)); ry = u.ry; } else u.ry = ry;
      }
      me.position.set(x, y, z); const iv = me.userData.inv; me.rotation.y = iv ? ry + Math.PI : ry; me.rotation.x = -Math.atan2(q.y - p.y, Math.max(1, h)) * (tipo === 'ferry' ? 0 : iv ? -1 : 1);
    }
    /* señales: un tren se detiene detrás de otro que va por su vía, y no entra al desvío mientras la terminal esté ocupada */
    /* bloques de señal de 300 m medidos desde el principio de la línea: el tren frena ante la señal (22 m antes) si el bloque siguiente está ocupado por otro tren que va en su mismo sentido */
    bloqueOcupado(l, b, o) {
      const K = 300, kb = Math.floor(b.s / K), ko = Math.floor(o.s / K);
      if (b.dir > 0) { if (o.s <= b.s || ko <= kb) return false; const B = (kb + 1) * K; return B - b.s < 22 && B - b.s > -2; }
      if (o.s >= b.s || ko >= kb) return false; const B = kb * K; return b.s - B < 22 && b.s - B > -2 && B > 0;
    }
    _espera(l, b) {
      if (this.j.trenPaso && l.tipo !== 'metro' && this.j.trenPaso.bloquea(b)) return true; const Z = this._zonaCruce(l), fin = (o) => (b.dir > 0 ? l.len - o.s : o.s), d = fin(b); for (const o of l.buses) { if (o === b) continue; const e = fin(o);
        if (o.dir === b.dir && (l.tipo === 'tren' || l.tipo === 'carga') && this.bloqueOcupado(l, b, o)) return true; /* señales de bloque: no entra al tramo (300 m) si delante hay otro tren */
        if (o.dir === b.dir) { if (e < d && d - e - o.ba - b.fr < 8) return true; if (!Z || e >= d || e >= Z[1] + o.fr) continue; } else if (!Z || e - o.ba >= Z[1]) continue;
        if (d >= Z[1] + b.fr && d < Z[1] + b.fr + 12) return true; } return false;
    }
    /* el tren sale del final con la otra locomotora delante: ningún vagón cambia de sitio ni se da la vuelta (inv) */
    _invierte(l, b) { if (!b.off) return; for (const m of b.cars) if (m.userData.sinLuz) m.userData.inv = !m.userData.inv; const T0 = b.off[b.off.length - 1]; b.cars.reverse(); b.ln.reverse(); b.off = b.off.map((o) => T0 - o).reverse(); b.mesh = b.cars[0]; b.s = b.dir < 0 ? Math.max(0, l.len - T0) : Math.min(l.len, T0); }
    /* autobús de línea: es un auto más del tráfico (guiados.js) que va de parada en parada. Si la última queda cerca de la primera, la línea es circular; si no, hace ida y vuelta por el camino legal */
    _buses(l, dt) {
      const tf = this.j.trafico; if (!tf || !tf.listo()) return; const n = l.paradas.length;
      if (l._lg !== tf.gen || l._ln !== l.pts) {
        l._lg = tf.gen; l._ln = l.pts; l.par = l.paradas.map((q) => { const p = tf.puntoVia(q.x, q.z, 1); if (p) { const a = p.ch.pts, i = Math.min(a.length - 2, Math.max(0, a.findIndex((u) => u.s >= p.s) - 1)), t = a[Math.max(0, i)]; p.dir = (-t.tz * q.nx + t.tx * q.nz) * V3.mano >= 0 ? 1 : -1; } return p; }); let mx = 0; for (let i = 1; i < n; i++) mx = Math.max(mx, Math.hypot(l.paradas[i].x - l.paradas[i - 1].x, l.paradas[i].z - l.paradas[i - 1].z));
        l.circ = !!l.cerrada || n > 2 && Math.hypot(l.paradas[0].x - l.paradas[n - 1].x, l.paradas[0].z - l.paradas[n - 1].z) < mx * 1.25; const ok = l.par.every(Boolean), Z = ok ? tf.lazo(l.circ ? l.par : l.par.concat(l.par.slice(1, -1).reverse()), 1) : null; if (Z) this._cinta(l, Z); else if (ok && !l.sinVuelta) this.j.aviso('🚌 ' + (l.nombre || 'Línea ' + l.id) + ': los autobuses no tienen por dónde dar la vuelta. Pon una rotonda o cierra la calle con otra.'); l.sinVuelta = ok && !Z;
      }
      const sig = (b) => { if (l.circ) b.k = (b.k + 1) % n; else { if (b.k + b.sen < 0 || b.k + b.sen >= n) b.sen = -b.sen; b.k += b.sen; } };
      for (const b of l.buses) {
        const e = b.e; if (!e) continue; let c = e.car; if (c && c.dead) c = e.car = null;
        if (!c) { b.re = (b.re || 0) - dt; if (b.re > 0) continue; b.re = 1; const q = l.paradas[b.k]; c = tf.pon(e, q.x, q.z); if (!c) { b.mesh.visible = false; continue; } sig(b); }
        const m = l.par[b.k]; if (!m) { sig(b); continue; }
        if (e.pide) { if (b.lle) sig(b); b.lle = 0; b.wait = 0; tf.destina(c, l.par[b.k].ch, l.par[b.k].s); b.err = 0; }
        else if (c.paro) { if (!b.lle) { b.lle = 1; c.perd = 0; b.wait = l.paradas[b.k].espera || 4; } else if ((b.wait -= dt) <= 0) { b.lle = 0; sig(b); const p = l.par[b.k]; if (p) tf.destina(c, p.ch, p.s); } }
        else if (c.meta == null && !c.viaje && c.st === 'ch') { b.err = (b.err || 0) + dt; if (b.err > 5) { b.err = 0; if ((b.fal = (b.fal || 0) + 1) > 4) { b.fal = 0; sig(b); } c.perd = 0; tf.destina(c, l.par[b.k].ch, l.par[b.k].s); } }
        b.dir = c.dir; tf.visteGuiado(e); this._abrirPuertas(l, b, 'bus', dt);
      }
    }
    /* recorrido real pintado por el carril de cada sentido (vista de transporte) */
    _cinta(l, pts) {
      if (l.rm) { this.g.remove(l.rm); l.rm.geometry.dispose(); } const pos = [], idx = [], w = 0.8; pts.forEach((p, i) => { const q = pts[Math.min(pts.length - 1, i + 1)], o = pts[Math.max(0, i - 1)]; let dx = q.x - o.x, dz = q.z - o.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; pos.push(p.x - dz * w, p.y + 0.35, p.z + dx * w, p.x + dz * w, p.y + 0.35, p.z - dx * w); if (i) { const b = (i - 1) * 2; idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } });
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const m = (l.rm = new T.Mesh(g, new T.MeshBasicMaterial({ color: l.c, transparent: true, opacity: 0.8, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))); m.renderOrder = 4; m.frustumCulled = false; m.visible = this.vistaActual() === 'transporte'; this.g.add(m);
    }
    /* el tranvía también para en los semáforos */
    _rojo(l, b) {
      const tf = this.j.trafico; if (!tf || !tf.listo()) return false;
      if (l._sg !== tf.gen || l._sp !== l.pts) { l._sg = tf.gen; l._sp = l.pts; l.sem = []; for (const nd of tf.nodes.values()) { if (!nd.sig) continue; const a0 = nd.arms[0], N = a0.end ? a0.ch.pts[a0.ch.pts.length - 1] : a0.ch.pts[0]; l.pts.forEach((p, i) => { if (Math.hypot(p.x - N.x, p.z - N.z) > 1.5) return; const brazo = (o) => { if (!o) return null; let r = null, m = 0.7; const dx = o.x - N.x, dz = o.z - N.z, L = Math.hypot(dx, dz) || 1; for (const a of nd.arms) { const c = (a.dx * dx + a.dz * dz) / L; if (c > m) { m = c; r = a; } } return r; }; l.sem.push({ s: l.sp[i], nd, a: brazo(l.pts[i - 1]), b: brazo(l.pts[i + 1]) }); }); } }
      for (const q of l.sem) { const a = b.dir > 0 ? q.a : q.b; if (!a) continue; const d = (q.s - b.s) * b.dir - a.cut - 14; if (d > 14 || d < -2) continue; const fs = (q.nd.lider || q.nd).fs; if (fs) fs.q[q.nd.grp.get(a.key) || 0]++; if (d < 1.5 && tf._luz(q.nd, a.key) !== 2) return true; } return false;
    }
    update(dt) {
      const J = this.j, G = J.servicios && J.servicios.G; for (const l of this.lineas) { if (G && l._v !== G.v) this._ruta(l); if (!l.pts || l.len < 5) continue; if ((l.tipo || 'bus') === 'bus') { this._buses(l, dt); continue; } if (!l.xo && (l.tipo === 'tren' || l.tipo === 'carga' || l.tipo === 'metro') && !l.sinRuta) { if (l._xl !== l.len) { l._xl = l.len; this._cruce(l); } }
        const tipo = l.tipo || 'bus', EL = V3.Elev.es(tipo), V0 = EL ? EL.v : (tipo === 'tren' || tipo === 'carga') ? 20 : tipo === 'metro' ? 14 : tipo === 'tranvia' ? 8 : 9, espera = EL ? EL.espera : (tipo === 'tren' || tipo === 'carga') ? 7 : tipo === 'metro' ? 6 : 4;
        const tr = tipo === 'tren' || tipo === 'carga', s0 = tipo === 'mono' ? l.sParadas[0] : 0, s1 = tipo === 'mono' ? l.sParadas[l.sParadas.length - 1] : l.len;
        for (const b of l.buses) { const V = V0;
          if (b.wait > 0) b.wait -= dt;
          else if (b.gi != null) { b.gi += 2.6 * dt; if (b.gi >= V3.Elev.GIRO) { b.gi = null; b.dir = -b.dir; } } /* la cabina da la vuelta a la polea */
          else if (b.fr && !(b.libre > 0 && (b.libre -= dt) > 0) && (l.buses.length > 1 || (this.j.trenPaso && this.j.trenPaso.lineas.length)) && this._espera(l, b)) { /* señal en rojo: hay otro tren delante o en la terminal. Si lleva más de 45 s parado, avanza 6 s para que dos trenes que se esperan no queden trabados para siempre */ if ((b.esp = (b.esp || 0) + dt) > 45) { b.esp = 0; b.libre = 6; } }
          else if (tipo === 'tranvia' && this._rojo(l, b)) { /* semáforo */ }
          else if (tipo === 'tranvia' && V3.Pasos.espera(l, b)) { /* barrera abajo: pasa el tren */ }
          else {
            b.esp = 0; const prev = b.s; b.s += b.dir * V * dt; const fin = b.dir > 0 ? b.s >= s1 : b.s <= s0;
            if (fin) { b.s = b.dir > 0 ? s1 : s0; b.wait = EL ? espera : 5; if (tipo === 'tele') b.gi = 0; else { b.dir = -b.dir; if (tr) this._invierte(l, b); } }
            else for (let ki = 0; ki < l.sParadas.length; ki++) { const sp = l.sParadas[ki] + (tr && b.ba ? b.dir * (b.ba - b.fr) / 2 : 0); /* el tren se detiene con su centro frente al andén, no con la locomotora */ if ((prev - sp) * (b.s - sp) <= 0 && prev !== b.s) { b.wait = (l.paradas[ki] && l.paradas[ki].espera) || espera; break; } }
          }
          (b.cars || [b.mesh]).forEach((me, k) => this._coloca(l, b, me, k, tipo, dt));
          if (tipo === 'ferry') b.mesh.position.y += Math.sin(l.id + b.s * 0.09 + (this._tf = (this._tf || 0) + dt * 0.2)) * 0.12;
          if (b.mx) { b.mx.position.copy(b.mesh.position); b.mx.rotation.copy(b.mesh.rotation); }
          if (tipo === 'bus' || tipo === 'tranvia' || tipo === 'tren' || tipo === 'metro') this._abrirPuertas(l, b, tipo, dt);
        } }
      this._vistas(); this.revisarCables(dt);
      if (V3.Estaciones) { V3.Estaciones.fantasma(J, this.gSub.visible); V3.Estaciones.update(J, dt); }
    }
    /* ---------- cobertura peatonal ---------- */
    cobBus(x, z) { let best = 0; for (const l of this.lineas) { if (l.tipo === 'carga') continue; const R = TIPOS[l.tipo || 'bus'].r; for (const q of l.paradas) { const dx = q.x - x, dz = q.z - z, d2 = dx * dx + dz * dz; if (d2 < R * R) best = Math.max(best, 1 - Math.sqrt(d2) / R); } } return best; }
    /* 1 a 1,4: qué parte del recorrido de los autobuses va por carril exclusivo */
    prioBus() {
      const C = this.j.calles, k = C.version + ':' + (C.rv | 0) + ':' + this.n + ':' + this.lineas.length; if (this._pbk === k) return this._pb; let a = 0, b = 0;
      for (const l of this.lineas) { if ((l.tipo || 'bus') !== 'bus' || !l.pts) continue; let s = 0; for (let i = 1; i < l.pts.length; i++) { const q = l.pts[i]; if (q.cr && q.cr.cb) s += l.sp[i] - l.sp[i - 1]; } l.prio = l.len > 1 ? s / l.len : 0; a += l.prio * l.len; b += l.len; }
      this._pbk = k; return (this._pb = 1 + 0.4 * (b ? a / b : 0));
    }
    economia(L, pb) {
      let rider = 0, mant = 0; for (const l of this.lineas) { const TP = TIPOS[l.tipo || 'bus']; l.cost = (TP.mantL + TP.mantP * l.paradas.length) * (l.hor === 'dia' || l.hor === 'noche' ? 0.7 : 1); mant += l.cost; }
      for (const l of L) { const b = l.srv && l.srv.bus || 0; if (b > 0) rider += ((l.info.pop || 0) * 0.3 + (l.info.emp || 0) * 0.2) * b * (this.lineas.some((q) => q.tipo === 'metro' || q.tipo === 'tren' || q.tipo === 'tranvia' || V3.Elev.es(q.tipo)) ? 1.25 : 1); }
      const carga = this._carga(L); const km = pb && pb.tr != null ? pb.tr : 1; mant *= km; rider *= V3.Ord.k(this.j.sim, 'viajeros') * this.prioBus();
      /* reparto entre líneas (más vehículos y más horas = más pasajeros) y efecto del precio del billete: más caro, menos gente (Ⓥ2 = tarifa base) */
      const lins = this.lineas.filter((l) => l.tipo !== 'carga'); let W = 0; for (const l of lins) { l._w = Math.max(1, this.nVeh(l)) * (l.hor === 'dia' ? 0.75 : l.hor === 'noche' ? 0.4 : 1); W += l._w; }
      let pas = 0, pleno = 0; for (const l of lins) { const p = l.precio == null ? 2 : l.precio, f = Math.max(0.35, Math.min(1.3, 1.5 - 0.25 * p)), n = W ? rider * l._w / W * f : 0; l.pas = Math.round(n); l.ing = n * (p / 2) * 0.9 * V3.Ord.k(this.j.sim, 'pasaje'); l.cost *= km; pas += n; pleno += n * (p / 2) * 0.9; }
      this.tr = { rider: pas, ing: pleno * V3.Ord.k(this.j.sim, 'pasaje') + carga, mant, carga, pleno }; return this.tr;
    }
    /* trenes de carga: cada estación de carga recoge lo que produce la industria a 300 m (empleos industriales) y lo que mueve un puerto cercano; el ingreso crece con los trenes de la línea. Un puerto con estación de carga rinde más (it.conTren) */
    _carga(L) {
      const S = this.j.servicios, puertos = S.items.filter((i) => i.id === 'puerto'); for (const i of puertos) i.conTren = false; let tot = 0; this.cargaInfo = [];
      for (const l of this.lineas) { if (l.tipo !== 'carga' || l.paradas.length < 2) continue; let sup = 0, ind = 0, pu = 0;
        for (const q of l.paradas) { let e = 0; for (const o of L) if (o.info && o.info.zona === 3 && o.estado === 'listo' && Math.hypot(o.cx - q.x, o.cz - q.z) < 300) e += o.info.emp || 0; q.ind = e; q.pto = 0; for (const i of puertos) if (Math.hypot(i.x - q.x, i.z - q.z) < 320) { q.pto++; i.conTren = true; } ind += e; pu += q.pto; sup += e * 0.35 + q.pto * 260; }
        const nv = this.nVeh(l), k = 1 - Math.exp(-nv / 2), ing = sup * k * (ind > 0 && pu > 0 ? 1.3 : 0.8); l.ingCarga = ing; l.industria = ind; l.puertos = pu; tot += ing; this.cargaInfo.push({ id: l.id, ing, ind, pu }); }
      return tot;
    }
    /* ---------- flujo de tráfico: cada lote manda viajes a destinos ponderados por la ruta más barata (con congestión) ---------- */
    /* se reparte en tandas (una por cálculo económico) para no congelar ciudades grandes; las ciudades grandes usan más viajes de muestra */
    /* quién puede ir a pie: vecinos con empleo a menos de ~250 m (o en su propio edificio de uso mixto). l.pie = parte de los residentes que camina al trabajo; l.piet = parte de los empleados que llega caminando */
    _pie(L) {
      const C = 125, g = new Map(), K = (a, b) => a * 4096 + b, cel = (l) => [Math.floor(l.cx / C), Math.floor(l.cz / C)]; let tp = 0, ta = 0;
      for (const l of L) { if (!l.info || l.estado === 'abandonado') continue; const [a, b] = cel(l), k = K(a, b); let q = g.get(k); if (!q) g.set(k, (q = [0, 0])); q[0] += l.info.pop || 0; q[1] += l.info.emp || 0; }
      const V = new Map(); for (const k of g.keys()) { const a = Math.floor(k / 4096), b = k % 4096; let P = 0, E = 0; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const w = Math.max(Math.abs(i), Math.abs(j)) < 2 ? 1 : 0.35, q = g.get(K(a + i, b + j)); if (q) { P += q[0] * w; E += q[1] * w; } } V.set(k, [P, E]); }
      for (const l of L) { l.pie = l.piet = 0; if (!l.info || l.estado === 'abandonado') continue; const [a, b] = cel(l), [P, E] = V.get(K(a, b)), p = l.info.pop || 0, e = l.info.emp || 0, mix = l.info.stk && p && e ? 0.12 : 0;
        if (p) { l.pie = Math.min(0.55, 0.42 * Math.min(1, E / Math.max(1, P * 0.5)) + mix); tp += p; ta += p * l.pie; } if (e) l.piet = Math.min(0.55, 0.42 * Math.min(1, P * 0.5 / Math.max(1, E)) + mix); }
      this.aPie = tp ? ta / tp : 0; for (const ch of this.j.calles.chains) ch._pie = 0; for (const l of L) if (l.pie && l._cn && l._cn.e && l._cn.e.ch) l._cn.e.ch._pie = Math.max(l._cn.e.ch._pie || 0, l.pie * 1.8);
    }
    /* flujo_(L, pb): en flujo.js */
    problemas() { if (!this.j.servicios.G) return []; return (this.corredores.lista() || []).slice(0, 3).map((c) => ({ ic: '🚗', t: 'Atasco en ' + c.nombre + ' (' + Math.round(c.max * 100) + ' % de su capacidad)', x: c.x, z: c.z, g: c.max > 1.3 ? 2 : 1, traf: true })); }
    /* cada pocos segundos: el cable del teleférico sube si creció un edificio debajo */
    revisarCables(dt) { if ((this._rc = (this._rc || 0) + dt) < 8) return; this._rc = 0; const L = this.lineas.filter((l) => l.tipo === 'tele'); if (!L.length) return; const l = L[(this._ri = ((this._ri || 0) + 1) % L.length)]; if (V3.Elev.revisar(this.j, l)) this._ruta(l); }
    toSave() {
      const ps = this.todas(); return { ps: ps.map((q) => [+q.x.toFixed(1), +q.z.toFixed(1), q.node, q.ch, +q.nx.toFixed(3), +q.nz.toFixed(3), q.nombre, q.espera, q.sup ? 1 : 0, q.dis, q.acc ? [q.acc.t, q.acc.o, q.acc.s] : undefined, q.tipo, q.fm]), ls: this.lineas.map((l) => ({ t: l.tipo && l.tipo !== 'bus' ? l.tipo : undefined, c: l.c, n: l.nombre, nv: l.nv, ce: l.cerrada ? 1 : undefined, pr: l.precio, ho: l.hor, i: l.paradas.map((q) => ps.indexOf(q)) })), cnt: this.cnt, co: this.cocheras.map((c) => [+c.x.toFixed(1), +c.z.toFixed(1), +c.nx.toFixed(3), +c.nz.toFixed(3), c.tipo, c.pago]) };
    }
    _cargaParada(tipo, a) {
      const G = this.j.servicios._grafo(), [x, z, node, ch, nx, nz, nom, esp, sup, dis, acc] = a; let q;
      if (tipo === 'bus' || tipo === 'tranvia') { const c = this.j.calles.cercano(x, z, 30, (q2) => q2.cls === 'via' && (tipo === 'bus' || q2.tp.tranvia)); const ix = c && G.ids.get(c.ch.id); if (!ix) return null; const n = this._fueraCruce(c); q = { x, z, node: ix[n.i], ch: c.ch.id, nx: nx || 0, nz: nz || 1, nombre: nom, espera: esp }; if (n !== c) { const cp = c.p, np = n.p, dd = Math.hypot(np.x - cp.x, np.z - cp.z), sg = (x - cp.x) * -cp.tz + (z - cp.z) * cp.tx; if (dd < 40) { q.x = np.x - np.tz * sg; q.z = np.z + np.tx * sg; if (tipo === 'bus') { const o = sg >= 0 ? 1 : -1; q.nx = -np.tz * o; q.nz = np.tx * o; } } else q.node = ix[c.i]; } }
      else if (tipo === 'tren' || tipo === 'carga') { const c = this.j.calles.cercano(x, z, 60, (q2) => q2.cls === 'rail'); if (!c) return null; q = { x, z, node: null, ch: c.ch.id, nx: nx || 0, nz: nz || 1, nombre: nom, espera: esp }; }
      else { q = { x, z, node: null, ch: null, nx: nx || 0, nz: nz || 1, nombre: nom, espera: esp }; if (sup) q.sup = true; if (dis && V3.Estaciones.DIS[dis]) q.dis = dis; if (Array.isArray(acc) && V3.Accesos.TIPOS[acc[0]]) q.acc = { t: acc[0], o: +acc[1] || 0, s: acc[2] < 0 ? -1 : 1 }; }
      if (V3.Dis.tiene(tipo)) q.fm = V3.Dis.FORMAS[tipo][a[12]] ? a[12] : V3.Dis.DEF[tipo]; q.tipo = tipo; return q;
    }
    fromSave(a) {
      if (!a) return; if (Array.isArray(a)) { /* formato anterior: cada línea traía sus propias paradas */ const o = { ps: [], ls: [] }; for (const s of a) { if (!s || !Array.isArray(s.p) || s.p.length < 2) continue; const i = []; for (const p of s.p) { i.push(o.ps.length); { const r = Array.from({ length: 11 }, (_, k) => p[k]); r.push(s.t || 'bus'); o.ps.push(r); } } o.ls.push({ t: s.t, c: s.c, n: s.nombre || s.n, nv: s.nv, i }); } a = o; }
      if (!Array.isArray(a.ps)) return; this.cnt = a.cnt || {}; const qs = a.ps.map((p) => { const tipo = p[11] || 'bus', q = this._cargaParada(tipo, p); if (!q) return null; if (!q.nombre) q.nombre = (tipo === 'bus' || tipo === 'tranvia' ? 'Parada ' : tipo === 'ferry' ? 'Muelle ' : 'Estación ') + (this.cnt[tipo] = (this.cnt[tipo] || 0) + 1); const ps = this._pseudo(tipo); ps.paradas.push(q); this._parada(ps, q); this.libres.push(q); return q; });
      for (const [x, z, nx, nz, tipo, pago] of a.co || []) { if (!COCHERA[tipo]) continue; const o = { x, z, rot: Math.atan2(-nx, nz), w: 24, d: 16 }, c = { tipo, x, z, nx, nz, y: this.j.mundo.heightAt(x - nx * 10, z - nz * 10) + 0.2, o, nombre: COCHERA[tipo].n, pago }; V3.Sitio.ocupar(this.j, o); this.cocheras.push(c); this._construyeCochera(c); }
      for (const s of a.ls || []) { const tipo = s.t || 'bus', l = { id: this.nid++, tipo, c: s.c, paradas: (s.i || []).map((k) => qs[k]).filter(Boolean), nombre: s.n, nv: s.nv, cerrada: !!s.ce, precio: s.pr, hor: s.ho }; if (l.paradas.length < 2) continue; for (const q of l.paradas) { const k = this.libres.indexOf(q); if (k >= 0) { this.libres.splice(k, 1); V3.Estaciones.marcador(this.j, l, q); } } this.lineas.push(l); this._ruta(l); }
    }
  }
  V3.Transporte = Transporte;
  /* ---------- vida urbana: camiones de basura que recorren las calles e incendios que apagan los bomberos ---------- */
  const MODELO = { bus: 'escolar', pol: 'patrulla', amb: 'ambulancia', bom: 'bomberos', fun: 'funebre', obra: 'camion', cor: 'furgon', qn: 'camion' };
  class Vida {
    constructor(j) { this.j = j; this.g = new T.Group(); j.scene.add(this.g); this.movs = []; this.fuegos = []; this.t = 0; this.te = 0; this.quemados = 0; }
    _pts(a, b) { const S = this.j.servicios, G = S._grafo(), TR = this.j.transporte, cam = TR._camino(G, a, b, null, false, null, true) || TR._camino(G, a, b); if (!cam || cam.length < 2) return null; /* por el sentido de cada calle */ return cam.map((n, i) => { const q = G.pt[n]; return { x: q.x, z: q.z, y: q.y == null ? this.j.mundo.heightAt(q.x, q.z) : q.y, ...carril(G, cam[i - 1], n) }; }); }
    _mov(id, pts, op) { let len = 0; const sp = [0]; for (let i = 1; i < pts.length; i++) { len += Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z); sp.push(len); } if (len < 8) return null; const me = V3.Veh.suelto(id, null, true); this.g.add(me); const m = Object.assign({ pts, sp, len, s: 0, dir: 1, wait: 0, mesh: me, v: 9, fase: 0, ph: Math.random(), edad: 0 }, op || {}); m.e = { id, L: V3.Veh.X[id].L, m: me, car: null }; m.des = pts[pts.length - 1]; m.ori = pts[0]; if (!m.sirena) { m.guia = 1; me.visible = false; } this.movs.push(m); return m; }
    /* servicio sin sirena: un auto más del tráfico; va a su destino, trabaja y vuelve a su base por donde la ley le deja */
    _guiado(m, dt) {
      const tf = this.j.trafico; m.edad += dt; if (!tf || !tf.listo()) return; const e = m.e; if (e.car && e.car.dead) e.car = null;
      if (!e.car) { m.re = (m.re || 0) - dt; if (m.re > 0) return; m.re = 0.8; const sale = m.fase === 0 && !m.ya, c = sale ? tf.pon(e, m.ori.x, m.ori.z) : tf.pon(e, m.mesh.position.x, m.mesh.position.z, Math.sin(m.mesh.rotation.y), Math.cos(m.mesh.rotation.y)); if (!c) { if ((m.no = (m.no || 0) + 1) > 25) m.dead = 1; return; } m.ya = 1; m.no = 0; }
      const c = e.car, ir = (p) => { const q = tf.puntoVia(p.x, p.z); if (q) tf.destina(c, q.ch, q.s); else m.dead = 1; };
      if (e.pide) ir(m.fase ? m.ori : m.des);
      else if (c.paro) { if (!m.lle) { m.lle = 1; if (m.fase) m.dead = 1; else { m.fase = 1; m.wait = m.espera || 3; if (m.llega) m.llega(m); } } else if ((m.wait -= dt) <= 0) { m.dir = -1; m.lle = 0; c.perd = 0; ir(m.ori); } }
      else if (c.meta == null && !c.viaje && c.st === 'ch') { m.err = (m.err || 0) + dt; if (m.err > 5) { m.err = 0; c.perd = 0; ir(m.fase ? m.ori : m.des); if ((m.fal = (m.fal || 0) + 1) > 6) m.dead = 1; } }
      if (m.edad > 420 && !V3.Vista.ve(c.x, c.y, c.z, 40)) m.dead = 1; m.s = m.edad; m.ry = Math.atan2(c.hx, c.hz); tf.visteGuiado(e); if (m.dead) { c.dead = 1; e.car = null; }
    }
    _mueve(m, dt) {
      if (m.guia) { this._guiado(m, dt); return; } if (m.fase === 1 && m.wait <= 0) { m.guia = 1; m.ya = 1; m.dir = -1; m.sirena = 0; m.lle = 0; this._guiado(m, dt); return; } /* terminada la emergencia vuelve sin sirena, como los demás */
      if (m.wait > 0) m.wait -= dt; else if (V3.Pasos.frena(m.mesh.position.x, m.mesh.position.z, Math.sin(m.ry || 0), Math.cos(m.ry || 0))) { /* barrera abajo */ } else { m.s += m.dir * m.v * dt; if (m.dir > 0 && m.s >= m.len) { m.s = m.len; m.wait = m.espera || 3; m.fase = 1; if (m.llega) m.llega(m); } else if (m.dir < 0 && m.s <= 0) { m.dead = 1; } }
      const sp = m.sp; let i = 1; while (i < sp.length - 1 && sp[i] < m.s) i++; const a = m.pts[i - 1], c = m.pts[i], t = (m.s - sp[i - 1]) / Math.max(0.01, sp[i] - sp[i - 1]); const sg = m.wait > 0 && m.fase === 1 ? 1 : m.dir; let dx = c.x - a.x, dz = c.z - a.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L; /* sentido de la ruta; sg = hacia dónde mira (no da la vuelta hasta que arranca) */
      const la = sg * V3.mano * (m.sirena && sg > 0 ? c.ci == null ? 0.7 : c.ci : c.ce || a.ce || 2.4); m.lat = m.lat == null ? la : m.wait > 0 ? m.lat : m.lat + Math.max(-3 * dt, Math.min(3 * dt, la - m.lat)); /* con sirena va por el centro de la calle */
      m.mesh.position.set(a.x + (c.x - a.x) * t - dz * m.lat, a.y + (c.y - a.y) * t + 0.14, a.z + (c.z - a.z) * t + dx * m.lat); const ry = Math.atan2(dx * sg, dz * sg); let dg = ry - (m.ry == null ? ry : m.ry); dg = Math.atan2(Math.sin(dg), Math.cos(dg)); m.ry = (m.ry == null ? ry : m.ry) + dg * Math.min(1, dt * 6); m.mesh.rotation.y = m.ry; m.mesh.rotation.x = -Math.atan2((c.y - a.y) * sg, L);
    }
    _basura() {
      const S = this.j.servicios, pop = this.j.sim.pop, ds = S.items.filter((i) => i.def.cob === undefined && i.def.ba); if (!ds.length) return; const n = Math.max(1, Math.min(3, Math.round(pop / 1500)));
      S._grafo(); for (const it of ds) { if (it._ne === undefined) it._ne = S._nodoDe(it.x, it.z); const ne = it._ne; if (!ne) continue; if (this.movs.filter((m) => m.tipo === 'basura' && m.it === it).length >= n) continue; const a = V3.Alcance.desde(S, it.x, it.z, 180, 'auto'); if (!a) continue; const ks = a.nodos(); if (ks.length < 3) continue;
        const tgt = ks[(Math.random() * ks.length) | 0], pts = this._pts(ne.n, tgt); if (pts) this._mov('basura', pts, { tipo: 'basura', it, espera: 4, v: 8 }); }
    }
    /* patrullas, ambulancias y autobuses escolares recorren el alcance de su servicio (solo cerca de la cámara; el bus, en horario de clase) */
    _rondas() {
      const J = this.j, S = J.servicios, c = J.camTarget, hr = J.hora, lleno = this.movs.length > 40;
      for (const it of S.items) { const v = S.vehDe(it); if (!v || v.t === 'bom' || (lleno && (v.t !== 'obra' || this.movs.length > 60)) /* con muchos vehículos fuera solo salen los de obra */ || Math.hypot(it.x - c.x, it.z - c.z) > 700) continue; if (v.t === 'bus' && (hr < 6 || hr > 17)) continue; if (v.t === 'qn' && V3.Inv.nieve < 0.08) continue;
        const n = Math.min(4, Math.ceil(it.veh / 2)); if (this.movs.filter((m) => m.tipo === 'ronda' && m.it === it).length >= n || Math.random() < 0.5) continue; const a = S._alcance(it); if (!a) continue; if (it._ne === undefined) it._ne = S._nodoDe(it.x, it.z); if (!it._ne) continue;
        const dz = V3.Distr.de(J, it), kn = a.nodos(v.t === 'obra' ? 1e9 : 120) /* las rondas no se van a la otra punta */, ks = dz ? kn.filter((n) => J.ambiente.distritoEn(S.G.pt[n].x, S.G.pt[n].z) === dz) : kn; if (ks.length < 3) continue; const ob = v.t === 'obra' ? V3.Calzada.destino(J, it) : null; if (v.t === 'obra' && ob == null) continue; const pts = this._pts(it._ne.n, ob != null ? ob : ks[(Math.random() * ks.length) | 0]); if (!pts) continue; const mo = v.mod && Math.random() < 0.6, m = this._mov(mo ? v.mod : MODELO[v.t], pts, { tipo: 'ronda', it, espera: ob != null ? 14 : 3, v: 9.5, ...((v.t === 'amb' ? Math.random() < 0.5 : v.t === 'pol' && !mo && Math.random() < 0.3) ? { sirena: 1, v: 14, espera: 7 } : null) }); if (!m) continue; if (ob != null) m.mesh.userData.col.set(V3.PAL.c_e8842a); else if (v.t === 'cor') m.mesh.userData.col.set(V3.PAL.c_f0bd1e); else if (v.t === 'qn') m.mesh.userData.col.set(V3.PAL.c_f09a1e);
      }
    }
    incendio(l) {
      if (!l || l.fuego) return false; const J = this.j; l.fuego = { t: 0 }; const gr = new T.Group(), h = (l.info && l.info.h) || 8; /* el punto que arde: las llamas y el humo los pinta sentir.js */
      gr.position.set(l.cx, (l.y0 || J.mundo.heightAt(l.cx, l.cz)) + h + 2, l.cz); this.g.add(gr); l.fuego.mesh = gr; this.fuegos.push(l); J.aviso('🔥 Incendio en un edificio');
      this._despachar(l);
      return true;
    }
    /* sale el camión libre más cercano; si todos están fuera, se reintenta hasta que vuelva alguno */
    _despachar(l) {
      const S = this.j.servicios; S._grafo(); l.fuego.des = 0; const libre = (i) => i.def.cob === 'bom' && this.movs.filter((m) => m.it === i && (m.tipo === 'bomberos' || m.tipo === 'choque')).length < i.veh, alto = l.info && l.info.pisos > 8; let c = V3.Seg.cerca(this.j, l.cx, l.cz, libre); if (alto) { const e = V3.Seg.cerca(this.j, l.cx, l.cz, (i) => i.id === 'central' && libre(i)); if (e && e[1] < c[1] + 90) c = e; } /* a un edificio alto, mejor el que trae escalera */ const best = c && c[0];
      if (best) { if (best._ne === undefined) best._ne = S._nodoDe(best.x, best.z); S._compDe(l.cx, l.cz, l); const dst = l._cn && l._cn.e; if (best._ne && dst) { const pts = this._pts(best._ne.n, dst.n); if (pts) { l.fuego.des = 1; l.fuego.por = best; const m = this._mov('bomberos', pts, { tipo: 'bomberos', it: best, sirena: 1, v: 18, espera: 7, llega: () => { if (l.fuego) l.fuego.llego = true; /* pudo quemarse o demolerse antes de que llegara el camión */ } }); if (!m) l.fuego.llego = true; else l.fuego.cam = m; this._apoyo(l, dst); } else if (best._ne.n === dst.n) { l.fuego.des = 1; l.fuego.llego = true; } } }
      return true;
    }
    /* al incendio también acuden una patrulla y una ambulancia, si hay cerca */
    _apoyo(l, dst) { if (l.fuego.apoyo) return; l.fuego.apoyo = 1; const S = this.j.servicios; for (const c of ['pol', 'amb']) { const q = V3.Seg.cerca(this.j, l.cx, l.cz, (i) => { const v = S.vehDe(i); return v && v.t === c; }), b = q && q[1] < 400 && q[0]; if (!b) continue; const p = b._ne && this._pts(b._ne.n, dst.n); const m = p && this._mov(MODELO[c], p, { tipo: 'apoyo', it: b, sirena: 1, v: c === 'pol' ? 16 : 14, espera: 9 }); if (m) m.len = Math.max(m.len * 0.5, m.len - (c === 'pol' ? 10 : 19)); /* paran detrás del camión */ } }
    _apagar(l) { if (l.fuego && l.fuego.mesh) { this.g.remove(l.fuego.mesh); } l.fuego = null; this.fuegos = this.fuegos.filter((q) => q !== l); }
    update(dt) {
      this.t += dt; this.te += dt; const J = this.j;
      for (const m of this.movs) this._mueve(m, dt); for (const m of this.movs) if (m.dead) { this.g.remove(m.mesh); if (m.cono) this.g.remove(m.cono); } this.movs = this.movs.filter((m) => !m.dead);
      if (this.t > 6) { this.t = 0; this._basura(); } this.tr = (this.tr || 0) + dt; if (this.tr > 2) { this.tr = 0; this._rondas(); for (const l of this.fuegos) if (l.fuego && !l.fuego.des && !l.fuego.llego) this._despachar(l); }
      for (const l of [...this.fuegos]) { const f = l.fuego; if (!f) continue; if (!J.edificios.lotes.has(l.id)) { this._apagar(l); continue; } /* demolido mientras ardía */ f.t += dt;
        if (f.llego) { f.ap = (f.ap || 0) + dt; if (f.ap > V3.Seg.apaga(J, l, f.por)) { J.aviso('Incendio apagado'); this._apagar(l); } } else if (f.t > (f.des ? 240 : 80)) { /* con un camión de camino el edificio aguanta */ J.aviso('🔥 Un edificio se quemó por completo'); this._apagar(l); if (J.edificios.lotes.has(l.id)) { for (const p of l.parcelas) p.espera = J.sim.fecha + 120; J.edificios.demoler(l); } this.quemados++; } }
      if (this.te > 60) { this.te = 0; if (J.sim.pop > 300 && Math.random() < 0.24 + 0.3 * ((V3.Crimen.res && V3.Crimen.res.indice) || 0)) { const S = J.servicios, ls = [...J.edificios.lotes.values()].filter((l) => l.estado === 'listo' && l.info && !l.fuego); if (ls.length) { let l = ls[(Math.random() * ls.length) | 0]; for (let q = 0; q < 2; q++) { const o = ls[(Math.random() * ls.length) | 0]; if ((o.cri || 0) > 0.4 && o.cri > (l.cri || 0)) l = o; } /* donde hay crimen arde más */ const cb = l.srv ? l.srv.bom || 0 : 0; if (Math.random() < (0.7 - 0.5 * cb) * (V3.Seg.enLote(J, V3.Seg.zonas(J, 'forestal'), l) ? 0.55 : 1)) this.incendio(l); } } }
    }
  }
  V3.Vida = Vida;

})();
