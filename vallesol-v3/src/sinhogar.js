/* Valletrópolis v3 — gente sin hogar a la vista: campamentos con tiendas de campaña, lonas, colchones, carritos y barriles con fuego.
   Coherencia (según el informe «Understanding Encampments» del HUD): se instalan donde hay poca vista y cerca de recursos, en el borde de los parques
   y bajo los puentes y vías elevadas; cada campamento es un grupo de 3 a 8 tiendas, apretadas, con el barril de fuego en el centro, las entradas mirando
   hacia él, un carrito y lonas en las orillas. La cantidad sale de sim.sinHogar (una tienda por cada 5 personas, hasta 48).
   Todo usa el catálogo común de props (V3.Props); no guarda nada en la partida: se rehace con la cifra. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3;
  const hash = (a, b) => V3.rng(Math.round(a * 131 + b * 7))();
  const SH = {
    mesh: null, luz: null, n: -1, t: 0, sitios: [], figs: [], fuegos: [], _dt: 0.016,
    /* lugares posibles: esquinas de parques y bajos de puentes o elevados */
    _sitios(j) {
      const S = [], mu = j.mundo; if (!mu) return S;
      for (const it of (j.servicios && j.servicios.items) || []) { if (!it.def || !/^parque/.test(it.def.m) || it.def.campus) continue; const c = V3.obbCorners(it, 0); if (!c || c.length < 4) continue; const cx = (c[0][0] + c[1][0] + c[2][0] + c[3][0]) / 4, cz = (c[0][1] + c[1][1] + c[2][1] + c[3][1]) / 4; c.forEach((q, k) => { const dx = cx - q[0], dz = cz - q[1], l = Math.hypot(dx, dz) || 1; S.push({ x: q[0] + dx / l * 6, z: q[1] + dz / l * 6, r: 5, k: 'parque' + it.uid + ':' + k, dx: dx / l, dz: dz / l }); }); }
      for (const ch of (j.calles && j.calles.chains) || []) { if (ch.cls === 'auto' || !ch.pts) continue; let ult = -1e9; for (const p of ch.pts) { if (p.s - ult < 90) continue; const h = mu.heightAt(p.x, p.z); if (p.y - h > 4.5 && h > mu.WL + 0.6 && mu.slopeAt(p.x, p.z) < 0.25) { ult = p.s; const o = ch.hw + 3; S.push({ x: p.x - p.tz * o, z: p.z + p.tx * o, r: 4, k: 'puente' + ch.id + ':' + ((p.s / 90) | 0), dx: -p.tz, dz: p.tx }); } } }
      S.sort((a, b) => hash(a.x, a.z) - hash(b.x, b.z)); return S;
    },
    /* arma un campamento alrededor de (x,z): barril al centro, tiendas en corro con la entrada al fuego, carrito, colchón y lona */
    _campo(mb, gl, mu, s, nt, semilla) {
      const R = V3.rng ? V3.rng(semilla) : () => hash(semilla, 1), y = (x, z) => mu.heightAt(x, z), P = V3.Props, PL = V3.PAL; const gy = y(s.x, s.z);
      P.poner(mb, 'barril_fuego', s.x, gy, s.z, 0, { gl }); this.fuegos.push({ x: s.x, y: gy + 0.9, z: s.z });
      /* gente del campamento: peatones de gente.js sentados junto al fuego, elegidos con el registro común de usos (usos.js, 'fogata') */
      for (let q = 0; q < Math.min(3, nt); q++) { const uso = V3.Usos.elegir([{ e: 'fogata', u: 0, v: 0, a: 0 }], { tipo: 'adulto' }), rot = R() * 6.283, cs = Math.cos(rot), sn = Math.sin(rot), u = uso.u + (R() - 0.5) * 0.8, v = uso.v + uso.dv, x = s.x + cs * u - sn * v, z = s.z + sn * u + cs * v, f = V3.Gente.nuevo(false, 'adulto'), a = rot + uso.a;
        Object.assign(f, { x, z, y: y(x, z) - 0.34, hx: Math.sin(a), hz: Math.cos(a), mv: 0, pose: 'sentado', st: 'p' }); this.figs.push(f); }
      for (let k = 0; k < nt; k++) {
        const a = (k / nt) * Math.PI * 2 + R() * 0.5, r = 2.3 + R() * 1.0, x = s.x + Math.cos(a) * r, z = s.z + Math.sin(a) * r, ry = Math.atan2(s.x - x, s.z - z); /* la entrada (frente +Z) mira al barril */
        const t = R(); if (t < 0.5) P.poner(mb, 'tienda_domo', x, y(x, z), z, ry, { col: { a: [PL.c_3f7fa6, PL.c_c9793a, PL.c_5c7a4a, PL.c_8a4a3a][(R() * 4) | 0] } }); else if (t < 0.85) P.poner(mb, 'tienda_a', x, y(x, z), z, ry, { col: { a: [PL.c_c9793a, PL.c_3f7fa6, PL.c_8a8f94][(R() * 3) | 0] } }); else P.poner(mb, 'lona', x, y(x, z), z, ry + Math.PI, {});
        if (R() < 0.55) { const u = a + 0.32, cx = s.x + Math.cos(u) * (r + 1.5), cz = s.z + Math.sin(u) * (r + 1.5); P.poner(mb, 'colchon', cx, y(cx, cz), cz, a + 1.57, {}); }
      }
      const a = R() * 6.28, cx = s.x + Math.cos(a) * 1.8, cz = s.z + Math.sin(a) * 1.8; P.poner(mb, 'carrito', cx, y(cx, cz), cz, a, {});
    },
    _rehacer(j, n) {
      if (this.mesh) { j.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh = null; } if (this.luz) { j.scene.remove(this.luz); this.luz.geometry.dispose(); this.luz = null; }
      this.n = n; this.figs.length = 0; this.fuegos.length = 0; if (!n) return; if (!this.sitios.length || this._uid !== (j.servicios.items.length + ':' + j.calles.chains.length)) { this.sitios = this._sitios(j); this._uid = j.servicios.items.length + ':' + j.calles.chains.length; }
      if (!this.sitios.length) return; const mb = new V3.MB(), gl = new V3.MB(); let resto = n, k = 0;
      while (resto > 0 && k < this.sitios.length) { const s = this.sitios[k], nt = Math.min(resto, 3 + ((hash(s.x, s.z) * 6) | 0)); this._campo(mb, gl, j.mundo, s, nt, Math.round(s.x * 7 + s.z * 13)); resto -= nt; k++; }
      for (const [b, luz] of [[mb, false], [gl, true]]) { if (b.empty) continue; const g = b.geometry(); g.computeBoundingSphere(); const o = new T.Mesh(g, luz ? new T.MeshBasicMaterial({ vertexColors: true }) : V3.mat.plain); o.castShadow = !luz; o.receiveShadow = true; o.matrixAutoUpdate = false; j.scene.add(o); if (luz) this.luz = o; else this.mesh = o; }
    },
    /* dibuja la gente de los campamentos con el sistema común (autos.js, entre Gente.ini y Gente.fin) */
    gente(G, cam) { for (const f of this.figs) { const dx = f.x - cam.x, dz = f.z - cam.z, d = dx * dx + dz * dz; if (d < 360000) { V3.Gente.avanza(f, this._dt, 0); G.fig(f, d + cam.y * cam.y > 14400); } } },
    cuadro(j, dt) {
      this._dt = Math.min(dt, 0.1); const S = V3.Sentir; if (S && S.humo && !(V3.Perfil && V3.Perfil.ligero)) for (const f of this.fuegos) if (Math.random() < dt * 1.5) S.humo(f.x, f.y, f.z, V3.PAL.c_25282c, 0.5, 1.4, 0.4);
      this.t += dt; if (this.t < 3 || !j.sim || !j.mundo) return; this.t = 0;
      const n = Math.min(48, Math.round((j.sim.sinHogar || 0) / 5)); if (n !== this.n) this._rehacer(j, n);
    },
  };
  V3.SinHogar = SH;
})();
