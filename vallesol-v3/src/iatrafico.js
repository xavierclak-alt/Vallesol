/* Vallesol v3 — IA del tráfico a la vista: la ruta del vehículo elegido (inspeccionar) y los puntos de estado de todos los autos (tecla N).
   Verde = fluye, amarillo = frena o cede, rojo = lleva más de 20 s parado. Solo dibuja; no cambia cómo conducen. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3;
  const IA = {
    on: false, car: null, ln: null, pts: null,
    sel(car) { this.car = car; },
    /* puntos de la ruta que le queda: su posición, el resto de las calles de la ruta y el destino */
    _ruta(tr, c) {
      const v = c.viaje; if (!v || !v.ruta) return null;
      if (this._gen !== tr.gen) { this._gen = tr.gen; this._arm = new Map(); for (const nd of tr.nodes.values()) for (const a of nd.arms) this._arm.set(a.key, a); }
      const P = [c.x, c.y + 0.5, c.z];
      for (let i = v.i; i < v.ruta.length && P.length < 3 * 900; i++) {
        const a = this._arm.get(v.ruta[i]); if (!a) continue; const ps = a.ch.pts, fw = !a.end; const n = ps.length;
        for (let k = 0; k < n; k++) { const q = ps[fw ? k : n - 1 - k]; P.push(q.x, q.y + 0.5, q.z); }
      }
      if (v.d) P.push(v.d.x, (c.y || 0) + 0.5, v.d.z);
      return P;
    },
    _linea(P, col) {
      const j = V3.J || window.vallesol; if (!this.ln) { const g = new T.BufferGeometry(); this.pts = new Float32Array(3 * 1000); g.setAttribute('position', new T.BufferAttribute(this.pts, 3)); this.ln = new T.Line(g, new T.LineBasicMaterial({ color: col, depthTest: false, transparent: true, opacity: 0.95 })); this.ln.frustumCulled = false; this.ln.renderOrder = 9; j.scene.add(this.ln); }
      const n = Math.min(1000, P.length / 3); this.pts.set(P.slice(0, n * 3)); this.ln.geometry.attributes.position.needsUpdate = true; this.ln.geometry.setDrawRange(0, n); this.ln.visible = true;
    },
    /* estado de un auto: 0 fluye, 1 frena o cede, 2 parado hace rato */
    estado(c) { return c.wait > 20 || c.stuck > 20 ? 2 : c.v < 1.2 || c.wait > 0.5 ? 1 : 0; },
    frame(tr) {
      this.senales(tr);
      const el = document.getElementById('inspector'), abierto = el && el.classList.contains('on');
      if (this.car && (this.car.dead || !abierto)) this.car = null;
      const P = this.car ? this._ruta(tr, this.car) : null; if (P && P.length >= 6) this._linea(P, 0xb07be0); else if (this.ln) this.ln.visible = false;
      if (!this.on) { if (this.dots) this.dots.visible = false; return; }
      const j = tr.j, cars = tr.cars.filter((c) => !c.ext && !c.jug && c.st !== 'fu' && V3.Vista.ve(c.x, c.y, c.z, 30)).slice(0, 1500);
      if (!this.dots) { const m = new T.InstancedMesh(new T.SphereGeometry(1.1, 6, 4), new T.MeshBasicMaterial({ depthTest: false, transparent: true, opacity: 0.95 }), 1500); m.frustumCulled = false; m.renderOrder = 8; m.count = 0; m.setColorAt(0, new T.Color(0x3cd96b)); j.scene.add(m); this.dots = m; this.col = [new T.Color(0x3cd96b), new T.Color(0xfacc33), new T.Color(0xee4040)]; }
      const A = this.dots.instanceMatrix.array; cars.forEach((c, i) => { A.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, c.x, c.y + 2.6, c.z, 1], i * 16); this.dots.setColorAt(i, this.col[this.estado(c)]); });
      this.dots.count = cars.length; this.dots.instanceMatrix.needsUpdate = true; if (this.dots.instanceColor) this.dots.instanceColor.needsUpdate = true; this.dots.visible = true;
    },
    /* por qué va despacio o parado: lo dice la ficha del vehículo */
    motivo(tr, c) {
      if (c.v >= 2.5) return 'circulando'; let e = null;
      try {
        if (c.ch && c.ch.pasos && V3.Pasos.auto(c, null) < 25) e = 'espera a que pase el tren';
        else if (tr._cede(c) < 25) e = 'cede el paso a un peatón';
        else if (c.next && c.node != null) { const nd = tr.nodes.get(c.node); if (nd && nd.sig && c.wait > 0.5) e = 'espera la luz verde del semáforo'; else if (nd && c.wait > 0.5) e = 'espera su turno en el cruce'; }
        if (!e && c.stuck > 6) e = 'hay un choque u obra delante';
        if (!e) { const f = tr.cars.find((o) => o !== c && o.key === c.key && o.d > c.d && o.d - c.d < c.L + 9); if (f) e = 'va detrás de otro auto'; }
      } catch (_) { /* sin motivo claro */ }
      return e || (c.v < 0.5 ? 'parado' : 'frenando');
    },
    /* señales de bloque de los trenes: una luz a cada lado cada 300 m; roja si el tramo que sigue (en ese sentido) tiene un tren */
    senales(tr) {
      const j = tr.j, TR = j.transporte; if (!TR || !TR.lineas) return;
      if (!this.sp) { const mk = (g, c, n) => { const m = new T.InstancedMesh(g, new T.MeshBasicMaterial(c ? { color: c } : {}), n); m.frustumCulled = false; m.count = 0; j.scene.add(m); return m; }; this.sp = mk(new T.BoxGeometry(0.14, 3.2, 0.14), 0x555b62, 400); this.sl = mk(new T.SphereGeometry(0.34, 8, 6), 0xffffff, 400); this.sl.setColorAt(0, new T.Color(0x3cd96b)); this.cv = new T.Color(0x3cd96b); this.cr = new T.Color(0xee3b30); }
      const K = 300, A = this.sp.instanceMatrix.array, B = this.sl.instanceMatrix.array; let n = 0;
      for (const l of TR.lineas) { if ((l.tipo !== 'tren' && l.tipo !== 'carga') || !l.pts || !l.sp || l.len < 2 * K) continue;
        for (let k = 1; k * K < l.len - 20 && n < 398; k++) { const q = TR._pose(l, k * K), a = q.a, c = q.c, x = a.x + (c.x - a.x) * q.t, z = a.z + (c.z - a.z) * q.t, y = (a.y || 0) + ((c.y || 0) - (a.y || 0)) * q.t; if (!V3.Vista.ve(x, y, z, 12)) continue; let dx = c.x - a.x, dz = c.z - a.z; const L = Math.hypot(dx, dz) || 1; dx /= L; dz /= L;
          for (const d of [1, -1]) { const oc = (d > 0 ? 1 : -1) * 3.9, px = x - dz * oc, pz = z + dx * oc, bl = (d > 0 ? k : k - 1), rojo = l.buses.some((b) => Math.floor(b.s / K) === bl);
            A.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, px, y + 1.6, pz, 1], n * 16); B.set([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, px, y + 3.4, pz, 1], n * 16); this.sl.setColorAt(n, rojo ? this.cr : this.cv); n++; } } }
      this.sp.count = n; this.sl.count = n; this.sp.instanceMatrix.needsUpdate = true; this.sl.instanceMatrix.needsUpdate = true; if (this.sl.instanceColor) this.sl.instanceColor.needsUpdate = true;
    },
    alterna(j) { this.on = !this.on; j.aviso(this.on ? 'Estado del tráfico: verde fluye, amarillo frena o cede, rojo parado (N para quitar)' : 'Estado del tráfico oculto'); },
  };
  addEventListener('keydown', (e) => { if (e.key.toLowerCase() !== 'n' || e.repeat || e.ctrlKey || e.metaKey || /INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) return; if (window.vallesol) IA.alterna(window.vallesol); });
  V3.IATrafico = IA;
})();
