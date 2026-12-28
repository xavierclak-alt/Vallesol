/* Vallesol v3 — vehículos con recorrido propio (autobuses de línea, basura, patrullas, ambulancias, bomberos, correo, obras) dentro del tráfico.
   Son autos como los demás: van por su carril, paran en semáforos y altos, ceden en la rotonda y solo dan la vuelta donde la calle lo permite
   (rotonda, manzana o fondo de saco). ext = { id, L, m (malla), bus, car }; quien lo dirige le pone destino con destina() y lo ve llegar en car.paro. */
(function () {
  'use strict';
  const V3 = window.V3, P = V3.Trafico.prototype, { samp, pose, lanesFor, lanesTodos } = V3.Trafico.util;
  const carriles = (ext, ch, dir) => (ext && ext.bus ? lanesTodos : lanesFor)(ch, dir), afuera = (L) => L.slice().sort((a, b) => Math.abs(b) - Math.abs(a))[0];
  P.listo = function () { return !!(this.on && this.nodes.size && this.F && this.ref === this.j.calles.chains); };
  /* entra a la calle más cercana, por el carril de la derecha; con rumbo (hx, hz) conserva el sentido. null = no hay sitio ahora */
  P.pon = function (ext, x, z, hx, hz, ya) {
    const u = this.j.calles.cercano(x, z, 70, (c) => (c.cls === 'via' || c.cls === 'auto') && c.tp.carriles > 0 && c.len > 6 && (carriles(ext, c, 1).length || carriles(ext, c, -1).length)); if (!u) return null;
    const ch = u.ch, p = u.p, lado = hx != null ? p.tx * hx + p.tz * hz : ((x - p.x) * -p.tz + (z - p.z) * p.tx) * V3.mano; let dir = lado >= 0 ? 1 : -1; if (ch.rot) dir = ch.rot; if (!carriles(ext, ch, dir).length) dir = -dir; const L = carriles(ext, ch, dir); if (!L.length) return null;
    const car = { ext, viaje: null, id: this.cid++, kind: 2, L: ext.L, lat: 0, col: null, st: 'ch', v: 0, wait: 0, stuck: 0, hasOcc: false, pitch: 0, vf: ext.vf || 0.9, x: 0, y: 0, z: 0, hx: 1, hz: 0 }; this._enCadena(car, ch, dir, afuera(L), 0);
    car.d = Math.max(car.d0 + 0.5, Math.min(car.d1 - 0.5, dir > 0 ? p.s : ch.len - p.s)); if (!ya) for (const o of this.cars) if (o.key === car.key && Math.abs(o.d - car.d) < (o.L + car.L) / 2 + 2) return null;
    if (!this._elegir(car)) return null; const q = pose(ch, dir, car.c, car.d, car.lift); car.x = q.x; car.y = car.py = q.y; car.z = q.z; car.hx = q.hx; car.hz = q.hz; this.cars.push(car); ext.car = car; ext.pide = 1; return car;
  };
  /* al rehacerse la red, cada uno sigue donde iba */
  P._repon = function (G) { for (const c of G) { c.dead = 1; c.ext.car = null; this.pon(c.ext, c.x, c.z, c.hx, c.hz, 1); } };
  P.destina = function (car, ch, s) {
    car.paro = 0; car.meta = null; car.ext.pide = 0; car.viaje = { d: { ch, s, l: 1 }, ruta: null, i: 0 }; if (car.st !== 'ch') return;
    if (car.ch === ch) { const d = car.dir > 0 ? s : ch.len - s; if (d > car.d - 1.5) { car.meta = Math.max(d, car.d); car.viaje = null; return; } } if (!car.hasOcc) this._elegir(car);
  };
  /* calle y altura más cercanas a un punto */
  P.puntoVia = function (x, z, bus) { const c = this.j.calles.cercano(x, z, 90, (q) => q.cls === 'via' && q.tp.carriles > 0 && q.len > 6 && (!bus || q.tp.carriles >= 2)); if (!c) return null; const ch = c.ch, a = Math.min(ch.len / 2, (ch.cutA || 0) + 6), b = Math.max(ch.len / 2, ch.len - (ch.cutB || 0) - 6); return { ch, s: Math.max(a, Math.min(b, c.p.s)) }; };
  P.visteGuiado = function (ext) {
    const c = ext.car, m = ext.m; if (!c || c.dead) return; const l = ((c.ap || 0) * 0.9 + (c.esq || 0)) * V3.mano + (c.lc || 0); m.visible = !c.tun || !!V3.Manejo.tun; m.position.set(c.x - c.hz * l, c.y + 0.02, c.z + c.hx * l); m.rotation.order = 'YXZ'; m.rotation.y = Math.atan2(c.hx, c.hz); m.rotation.x = -c.pitch; m.userData.giro = c.next && c.next.giro && (c.st === 'cn' || c.d1 - c.d < 32) ? c.next.giro * V3.mano : 0; m.userData.freno = c.fr > 0;
  };
  /* carril correcto antes de girar: a la derecha se gira desde el de afuera y a la izquierda desde el de adentro; quien no llegó a tiempo sigue de frente */
  P._ordena = function (car) {
    const nx = car.next, ch = car.ch; if (ch.rot || ch.cls !== 'via' || car.bah || car.hasOcc || Math.abs(car.lc || 0) > 0.3) return; const falta = car.d1 - car.d, g = car.ext && car.meta != null ? 1 : nx.ch === ch ? -1 : nx.giro; if (!g || nx.slip || falta > 95) return;
    const L = carriles(car.ext, ch, car.dir); if (L.length < 2) return; const O = L.slice().sort((a, b) => Math.abs(a) - Math.abs(b)), i = O.findIndex((q) => Math.abs(q - car.c) < 0.1); if (i < 0) return; const t = g > 0 ? O.length - 1 : 0; if (i === t) return;
    const c2 = O[i + (t > i ? 1 : -1)]; if (falta > 9 && car.v > 1) { if (this._hayHueco(car, ch.id + '|' + car.dir + '|' + c2, car.d)) { this._aCarril(car, c2, car.d); return; } }
    const k = ch.id + '|' + car.dir; if (falta < 13 && car.rev !== k && car.meta == null && nx.ch !== ch) { car.rev = k; if ((car.perd = (car.perd || 0) + 1) > 3) return; const v = car.viaje; if (v) v.ruta = null; car.noGiro = 1; this._elegir(car); car.noGiro = 0; }
  };
  /* ---------- recorrido completo de una línea (ida y vuelta) por carriles y sentidos reales, para pintarlo ---------- */
  P.lazo = function (paradas, bus) {
    const n = paradas.length, pts = [], ext = { bus }, mete = (ch, dir, a, b) => { const c = afuera(carriles(ext, ch, dir)); if (c == null) return; const m = Math.max(1, Math.ceil((b - a) / 7)); for (let i = 0; i <= m; i++) { const q = pose(ch, dir, c, a + (b - a) * i / m, 0.3); pts.push({ x: q.x, y: q.y, z: q.z }); } }, p0 = paradas[0]; if (!p0) return null;
    let ch = p0.ch, dir = p0.dir || 1; if (!carriles(ext, ch, dir).length) dir = -dir; let d = dir > 0 ? p0.s : ch.len - p0.s;
    for (const p of paradas.slice(1).concat([p0])) {
      const e = p.ch === ch ? (dir > 0 ? p.s : ch.len - p.s) : -1; if (e >= d - 1) { mete(ch, dir, d, e); d = e; continue; }
      const f = { ext, arm: ch.id + ':' + (dir > 0 ? 1 : 0), node: dir > 0 ? ch.nb : ch.na, viaje: { d: { ch: p.ch } } }; if (!this._ruta(f)) return null; mete(ch, dir, d, ch.len - (dir > 0 ? ch.cutB : ch.cutA));
      f.viaje.ruta.forEach((k, i, R) => { const [id, en] = k.split(':'), h = this.porId.get(+id) || this.porId.get(id); dir = en === '0' ? 1 : -1; const a = dir > 0 ? h.cutA : h.cutB; if (i < R.length - 1) mete(h, dir, a, Math.max(a, h.len - (dir > 0 ? h.cutB : h.cutA))); else { ch = h; d = dir > 0 ? p.s : h.len - p.s; mete(h, dir, Math.min(a, d), d); } });
    }
    return n > 1 && pts.length > 2 ? pts : null;
  };
})();
