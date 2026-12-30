/* Vallesol v3 — vista previa de un barrio o tamaño de zona: levanta una fila de lotes con el mismo generador que la ciudad
   (mismas reglas, pisos y arquitectura) y la fotografía con el motor del juego. No toca el mapa: los lotes viven solo mientras se dibuja la imagen.
   V3.Muestra.de(ficha) devuelve la imagen (data URL) o '' si no se pudo; se guarda por estilo de región. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, W = 440, H = 260, ya = {};
  /* ajustes de la ficha en el mismo código que guarda cada parcela (main.js _regCode) */
  const plan = (it) => {
    const q = it.estilo ? V3.ESTILOS_MANZANA.find((e) => e.id === it.estilo) : null, t = V3.TIPOS_ZONA[q ? q.t : it.tool.tipo] || V3.TIPOS_ZONA[1];
    if (!q) { const d = it.dens || 1, k = V3.TAMANOS[it.tool.tipo + '_' + d]; if (k) return { zona: t.zona, dens: d, estilo: 0, reg: [0, 1 | 2 << 2 | 3 << 4, 2 << 2 | 2 << 4, 3 | 3 << 2 | 1 << 4][d] | k.re << 6 | k.hu << 8 | (t.sec || 0) << 10 | (t.sec ? t.pct : 0) << 12 | k.mn << 14 | k.mx << 21, pers: { r: V3.medPers(k) }, an: k.an, fo: k.fo, hil: it.tool.tipo === 11 }; return { zona: t.zona, dens: d, estilo: 0, reg: [0, 1 | 2 << 2 | 3 << 4 | 2 << 6 | 2 << 8, 2 << 2 | 2 << 4, 3 | 3 << 2 | 1 << 4][d] | (t.sec || 0) << 10 | (t.sec ? t.pct : 0) << 12, pers: null, an: it.tool.tipo === 11 ? 16 : t.zona === 3 ? 44 : [0, 18, 28, 36][d], fo: it.tool.tipo === 11 ? 28 : t.zona === 3 ? 46 : [0, 32, 34, 42][d], hil: it.tool.tipo === 11 }; }
    const sec = q.sec != null ? q.sec : t.sec, pct = q.sec != null ? q.pct : t.pct;
    return { zona: t.zona, dens: q.dd, estilo: q.so, an: q.an, fo: q.fo, hil: q.t === 11, reg: q.pi | q.pa << 2 | q.ve << 4 | q.re << 6 | q.hu << 8 | (sec || 0) << 10 | (sec ? pct : 0) << 12 | q.mn << 14 | q.mx << 21, pers: { ...(q.mov ? { m: q.mov } : {}), ...(q.nh ? { nh: 1 } : {}), ...(q.tp ? { tp: q.tp } : {}), ...(q.su ? { suelto: 1 } : {}), r: V3.medPers(q) } };
  };
  function lote(p, x, i) {
    const a = x, b = x + p.an, d = p.fo, poly = [[a, 0], [b, 0], [b, d], [a, d]], front = [[a, 0], [(a + b) / 2, 0], [b, 0]], n = [0, 1], t = [1, 0], id = 9000001 + i;
    const l = { id, front, esq: false, nA: n, nB: n, tA: t, tB: t, nM: n, tM: t, d, poly, area: p.an * d, frente: p.an, zona: p.zona, dens: p.dens, estilo: p.estilo, reg: p.reg, bloque: 7, semilla: Math.imul(i * 7 + 12, 2654435761) >>> 0, cx: (a + b) / 2, cz: d / 2, y0: 0, hilera: p.hil, daCalle: (q, r) => q[1] < 0.5 && r[1] < 0.5 };
    l.parcelas = [{ id, poly, front, pers: p.pers, zona: p.zona, dens: p.dens }]; V3.reglasForma(l); return l;
  }
  function pinta(it) {
    const j = window.vallesol, R = j.renderer, p = it.region ? { ...plan({ tool: { tipo: 1 }, dens: 2 }), an: 15, fo: 30 } : plan(it), n = Math.max(2, Math.min(5, Math.round(64 / p.an))), ancho = n * p.an, sc = new T.Scene(), suelo = { heightAt: () => 0 }, usa = [], caja = [1e9, -1e9, 1e9, -1e9]; let alto = 5;
    const malla = (g, m) => { const o = new T.Mesh(g, m); sc.add(o); usa.push(g); return o; }, plano = (w, d, x, z, y, c) => { const g = new T.PlaneGeometry(w, d); g.rotateX(-Math.PI / 2); const m = new T.MeshLambertMaterial({ color: c }); malla(g, m).position.set(x, y, z); usa.push(m); };
    sc.background = new T.Color(V3.PAL.c_aecbdc); plano(1400, 1400, 0, 400, -0.12, V3.PAL.c_6f8f4e); plano(1400, 3, 0, -1.5, -0.02, V3.PAL.c_b9b4a8); plano(1400, 11, 0, -8.5, -0.06, V3.PAL.c_3c4147); plano(1400, 0.25, 0, -8.5, -0.04, V3.urb().amar ? V3.PAL.c_d9b23c : V3.PAL.c_e9e9e4); plano(1400, 3, 0, -15.5, -0.02, V3.PAL.c_b9b4a8);
    const copa = new T.SphereGeometry(1.9, 9, 7), palo = new T.CylinderGeometry(0.16, 0.2, 2.4, 6), ver = [V3.PAL.c_5b8c46, V3.PAL.c_6c9a4e, V3.PAL.c_4f7f42].map((c) => new T.MeshLambertMaterial({ color: c })), mad = new T.MeshLambertMaterial({ color: V3.PAL.c_6b4e36 }); usa.push(copa, palo, mad, ...ver);
    for (let i = 0; i < n; i++) {
      if (it.region) p.pers = { m: it.region[i % it.region.length] }; const E = V3.Edif.generar(lote(p, i * p.an - ancho / 2, i), suelo, null);
      for (const [k, mb] of Object.entries(E.mbs)) { if (mb.empty) continue; malla(mb.geometry(), k === 'plain' ? V3.mat.plain : V3.mat.facade[k]); const a = mb.p; for (let q = 1; q < (mb.nv ? mb.nv * 3 : a.length); q += 3) { if (a[q] > alto) alto = a[q]; if (a[q] > 2) { caja[0] = Math.min(caja[0], a[q - 1]); caja[1] = Math.max(caja[1], a[q - 1]); caja[2] = Math.min(caja[2], a[q + 1]); caja[3] = Math.max(caja[3], a[q + 1]); } } }
      E.copas.forEach((c, k) => { const s = 0.8 + ((k * 37 + i * 13) % 10) / 22, o = new T.Mesh(copa, ver[(k + i) % 3]), t = new T.Mesh(palo, mad); o.position.set(c[0], 3.4 * s, c[1]); o.scale.set(s, s * 1.15, s); t.position.set(c[0], 1.1, c[1]); sc.add(o, t); });
    }
    sc.add(new T.HemisphereLight(V3.PAL.c_e4eef6, V3.PAL.c_8a8468, 1.5)); const s = new T.DirectionalLight(V3.PAL.c_fff1d8, 2.5); s.position.set(-70, 90, -80); sc.add(s);
    /* encuadre: la caja de lo construido (recortada a lo ancho en las hileras largas) cabe justa en la foto */
    const cam = new T.PerspectiveCamera(26, W / H, 1, 3000), mx = Math.max(19, p.an * 0.85, alto * 0.7), x0 = Math.max(caja[0], -mx), x1 = Math.min(caja[1], mx), z1 = Math.min(caja[3], caja[2] + 26), cx = (x0 + x1) / 2, cz = (caja[2] + z1) / 2, cy = alto * 0.46, g = 0.5, e = alto > 30 ? 0.22 : 0.36, tv = Math.tan(13 * Math.PI / 180);
    const D = [-Math.sin(g) * Math.cos(e), Math.sin(e), -Math.cos(g) * Math.cos(e)], U = [Math.cos(g), 0, -Math.sin(g)], V = [D[1] * U[2] - D[2] * U[1], D[2] * U[0] - D[0] * U[2], D[0] * U[1] - D[1] * U[0]], por = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; let r = 20;
    for (const x of [x0, x1]) for (const y of [0, alto]) for (const z of [caja[2], z1]) { const q = [x - cx, y - cy, z - cz]; r = Math.max(r, por(q, D) + Math.max(Math.abs(por(q, U)) / (tv * W / H), Math.abs(por(q, V)) / tv) * 1.07); }
    cam.position.set(cx + D[0] * r, cy + D[1] * r, cz + D[2] * r); cam.lookAt(cx, cy, cz); cam.updateMatrixWorld();
    const pr = R.getPixelRatio(), tam = R.getSize(new T.Vector2()), st = R.getScissorTest(), sm = R.shadowMap.autoUpdate, el = R.domElement, esc = Math.min(1, el.width / W, el.height / H), pw = Math.floor(W * esc), ph = Math.floor(H * esc), w = pw / pr, h = ph / pr; R.shadowMap.autoUpdate = false;
    try { R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h); R.setScissorTest(true); R.render(sc, cam); const cv = document.createElement('canvas'); cv.width = pw; cv.height = ph; cv.getContext('2d').drawImage(el, 0, el.height - ph, pw, ph, 0, 0, pw, ph); return cv.toDataURL('image/jpeg', 0.86); }
    finally { R.setViewport(0, 0, tam.x, tam.y); R.setScissor(0, 0, tam.x, tam.y); R.setScissorTest(st); R.shadowMap.autoUpdate = sm; for (const o of usa) o.dispose(); }
  }
  V3.Muestra = {
    /* edificios corrientes de un lugar, los más propios primero */
    region(k) {
      const c = 'reg|' + k; if (ya[c] != null) return ya[c]; const antes = V3.estiloKey, sem = V3.semillaReg, W = Object.entries(V3.MOV_REG[k]).filter((q) => q[0] !== 'contemporaneo' && q[0] !== 'moderno').sort((a, b) => b[1] - a[1]).slice(0, 4).map((q) => q[0]);
      try { V3.setEstilo(k, sem); ya[c] = pinta({ region: W }); } catch (e) { console.warn('[Vallesol] vista de', k, e); ya[c] = ''; } finally { V3.setEstilo(antes, sem); } return ya[c];
    },
    vale: (it) => !!it && (!!it.estilo || !!it.dens && it.tool && it.tool.k === 'lote'),
    de(it) { const k = it.id + '|' + V3.estiloKey; if (ya[k] == null) try { ya[k] = pinta(it); } catch (e) { console.warn('[Vallesol] vista previa', it.id, e); ya[k] = ''; } return ya[k]; },
    /* muestra grande encima de la pastilla al elegir un barrio; se quita al empezar a marcar lotes o al volver a tocar la imagen */
    grande(it) {
      let e = document.getElementById('nxMu'); const u = it && this.vale(it) ? this.de(it) : ''; if (!u) { if (e) e.remove(); return; }
      if (!e) { e = document.createElement('div'); e.id = 'nxMu'; e.style.pointerEvents = 'none'; /* el toque pasa al mapa y la cierra */ document.body.appendChild(e); if (!this._oye) { this._oye = 1; document.addEventListener('pointerdown', (q) => { if (q.target.tagName === 'CANVAS') this.grande(null); }, true); } }
      e.innerHTML = `<img src="${u}" alt=""><b></b><small></small>`; e.children[1].textContent = it.nombre; e.children[2].textContent = it.desc || '';
    },
    img(it) { const u = this.de(it); return u ? `<img class="mues" src="${u}" alt="">` : ''; },
  };
})();
