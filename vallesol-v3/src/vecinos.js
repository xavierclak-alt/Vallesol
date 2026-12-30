/* Vallesol v3 — conexiones con los mapas vecinos de la región: marcadores donde las calles, autopistas y vías de tren salen del mapa,
   panel 🧭 para pasar al mapa de al lado, trabajo en el vecino (empleos externos) y comercio regional (ingresos por conexión). */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3;
  const LADOS = [{ k: 'N', n: 'Norte', dx: 0, dz: -1 }, { k: 'E', n: 'Este', dx: 1, dz: 0 }, { k: 'S', n: 'Sur', dx: 0, dz: 1 }, { k: 'O', n: 'Oeste', dx: -1, dz: 0 }];
  const COL = { auto: V3.PAL.c_e0a030, via: V3.PAL.c_4aa8ff, rail: V3.PAL.c_b070e0 };
  class Vecinos {
    constructor(j) { this.j = j; this.g = new T.Group(); this.g.name = 'vecinos'; j.scene.add(this.g); this.con = []; this.t = 99; this.cuenta = {}; this.ingreso = 0; this.factor = 0; }
    /* ¿existe una parcela de la región al otro lado? (la región es RN×RN parcelas) */
    hayLado(l) { const j = this.j, k = j.k || 1, RN = V3.CFG.RN; const x = l.dx > 0 ? j.sx + k : l.dx < 0 ? j.sx - 1 : j.sx, y = l.dz > 0 ? j.sy + k : l.dz < 0 ? j.sy - 1 : j.sy; return x >= 0 && y >= 0 && x < RN && y < RN ? { x, y } : null; }
    escanear() {
      const j = this.j, SZ = V3.CFG.SZ, B = 14, con = [];
      for (const c of j.calles.chains) { if (!c.pts || c.pts.length < 2) continue; const cls = c.cls === 'rail' ? 'rail' : c.cls === 'auto' ? 'auto' : 'via';
        for (const q of [c.pts[0], c.pts[c.pts.length - 1]]) { let l = null; if (q.x < B) l = 'O'; else if (q.x > SZ - B) l = 'E'; else if (q.z < B) l = 'N'; else if (q.z > SZ - B) l = 'S'; if (!l) continue;
          const lado = LADOS.find((s) => s.k === l); if (!this.hayLado(lado) && !V3.Horizonte.salida(q.x, q.z)) continue; if (con.some((o) => o.l === l && o.cls === cls && Math.hypot(o.x - q.x, o.z - q.z) < 24)) continue;
          const hv = this.hayLado(lado); con.push({ oculto: !!(hv && V3.Horizonte.hecha(hv.x, hv.y)) /* el vecino ya es ciudad: cuenta, pero sin bandera */, l, cls, x: q.x, z: q.z, y: q.y, carriles: (c.tp && c.tp.carriles) || 2 }); } }
      this.con = con; V3.Horizonte.enlaces(j, con); this.cuenta = {}; for (const c of con) { const o = this.cuenta[c.l] || (this.cuenta[c.l] = { via: 0, auto: 0, rail: 0 }); o[c.cls]++; }
      const nVia = con.filter((c) => c.cls !== 'rail').length; this.factor = Math.min(1, nVia / 3 + (con.some((c) => c.cls === 'rail') ? 0.2 : 0));
      const pop = j.sim ? j.sim.pop : 0; const nv = Math.min(12, con.filter((c) => c.cls === 'via').length), na = Math.min(4, con.filter((c) => c.cls === 'auto').length), nr = Math.min(3, con.filter((c) => c.cls === 'rail').length); this.ingreso = Math.round((nv * 150 + na * 500 + nr * 700) * (1 + Math.min(3, pop / 20000)));
      this._marcas();
    }
    _marcas() {
      while (this.g.children.length) { const o = this.g.children.pop(); if (o.geometry) o.geometry.dispose(); }
      if (!this._mat) this._mat = {}; const j = this.j;
      for (const c of this.con) { if (c.oculto) continue; const lado = LADOS.find((s) => s.k === c.l), col = COL[c.cls]; const m = this._mat[col] || (this._mat[col] = new T.MeshLambertMaterial({ color: col, emissive: col, emissiveIntensity: 0.35 }));
        const y = (Number.isFinite(c.y) ? c.y : j.mundo.heightAt(c.x, c.z)); const h = new T.Mesh(new T.CylinderGeometry(0.35, 0.35, 11, 6), m); h.position.set(c.x, y + 5.5, c.z);
        const fl = new T.Mesh(new T.ConeGeometry(2.4, 6, 4), m); fl.position.set(c.x + lado.dx * 3, y + 10.5, c.z + lado.dz * 3); fl.rotation.z = -lado.dx * Math.PI / 2; fl.rotation.x = lado.dz * Math.PI / 2; this.g.add(h, fl); }
    }
    update(dt) { this.t += dt; if (this.t > 10 && this.j.calles) { this.t = 0; try { this.escanear(); V3.Vecindad.mira(this.j); } catch (e) { console.error('[Vallesol] vecinos', e); } } }
    dispose() { this.j.scene.remove(this.g); const el = document.getElementById('panelVecinos'); if (el) el.classList.remove('on'); }
    async panel() {
      const j = this.j; let el = document.getElementById('panelVecinos'); if (!el) { el = document.createElement('div'); el.id = 'panelVecinos'; document.body.appendChild(el); }
      el.classList.toggle('on'); if (!el.classList.contains('on')) return; this.escanear(); const rg = await V3.Inicio.regionActual();
      const fila = (l) => { const h = this.hayLado(l), c = this.cuenta[l.k] || { via: 0, auto: 0, rail: 0 }; if (!h && !(c.via + c.auto + c.rail)) return `<div class="vecF off"><b>${l.n}</b><span>Borde de la región</span></div>`;
        const o = rg && rg.ciudades && Object.values(rg.ciudades).find((q) => (q.comp || []).some((a) => q.sx + a[0] === h.x && q.sy + a[1] === h.y)) || null;
        const cx = [c.via ? c.via + ' calles' : '', c.auto ? c.auto + ' autopistas' : '', c.rail ? c.rail + ' vías de tren' : ''].filter(Boolean).join(' · ') || 'sin conexión';
        return `<div class="vecF"><b>${l.n}</b><span>${V3.Tratos.nombre(l.k)}</span><small>${cx}</small>${V3.Vecindad.linea(j, l.k)}${o ? `<button class="btn" data-x="${h.x}" data-y="${h.y}">Ir</button>` : ''}</div>`; };
      el.innerHTML = `<button class="x">×</button><h3>🧭 Mapas vecinos</h3>${LADOS.map(fila).join('')}<p class="peAyuda">Cada conexión por carretera o tren trae comercio (+${V3.fmtNum(this.ingreso)} Ⓥ/día ahora) y deja que tus habitantes trabajen en el mapa de al lado (hasta ${Math.round(25 * this.factor)} % sin empleo local). Sin conexiones, ese trabajo se pierde.</p>`;
      el.querySelector('.x').onclick = () => el.classList.remove('on');
      el.querySelectorAll('[data-x]').forEach((b) => { b.onclick = async () => { el.classList.remove('on'); await V3.Inicio.irAMapa(+b.dataset.x, +b.dataset.y); }; });
    }
  }
  V3.Vecinos = Vecinos;
})();
