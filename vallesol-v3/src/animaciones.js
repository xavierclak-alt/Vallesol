/* Vallesol v3 — animaciones de edificios y servicios: aspas de eólicas, reflejo del sol en paneles solares, humo y vapor de chimeneas y
   torres de enfriamiento, brazos barredores de la depuradora, luces de aviso que parpadean, baterías con indicadores y banderas al viento.
   Todo son objetos que cuelgan del grupo del servicio (se borran con él). Las piezas móviles NO están en la malla estática. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3;
  const A = { it: [], humo: null, t: 0, em: [] };
  const mat = (c, o) => new T.MeshLambertMaterial(Object.assign({ color: c }, o || {}));
  const basic = (c, o) => new T.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
  const M = { blanco: mat(0xf4f4f0), gris: mat(0x9aa3ab), oscuro: mat(0x2a2e32), rojoLuz: basic(0xff2a1a), verdeLuz: basic(0x35e070), ambarLuz: basic(0xffb030) };
  const mesh = (geo, m, sombra) => { const o = new T.Mesh(geo, m); o.castShadow = !!sombra; return o; };
  /* vuelve a crear el humo si la escena se limpió */
  function asegurarHumo(J) {
    if (A.humo && A.humo.parent) return;
    A.humo = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), new T.MeshLambertMaterial({ color: 0xffffff, transparent: true, opacity: 0.55, depthWrite: false }), 700);
    A.humo.frustumCulled = false; A.humo.count = 0; J.scene.add(A.humo);
  }
  Object.assign(A, {
    servicio(it, J) {
      const def = it.def, hw = it.w / 2, hd = it.d / 2, cs = Math.cos(it.rot), sn = Math.sin(it.rot), y0 = it.y0;
      const W = (u, v) => [it.x + cs * u - sn * v, it.z + sn * u + cs * v];
      /* grupo anclado en (u,v,y) con la orientación del servicio: x local = a lo largo de la calle, z local = hacia adentro */
      const ancla = (u, v, y) => { const g = new T.Group(), p = W(u, v); g.position.set(p[0], y, p[1]); g.rotation.y = -it.rot; it.group.add(g); return g; };
      const rec = { it, J, tareas: [] }; A.it.push(rec);
      const m = def.m;
      if (m === 'eolica') {
        const gde = it.w > 40; /* tamaño real: un solo aerogenerador, con las aspas a escala (rotor de 100 m) */
        for (const u of gde ? [0] : [-hw * 0.45, hw * 0.45]) {
          const hub = ancla(u, gde ? -4.6 : -3.2, y0 + (gde ? 90 : 36)), rotor = new T.Group(); hub.add(rotor); if (gde) rotor.scale.set(1.5, 2.85, 1.8);
          rotor.add(mesh(new T.SphereGeometry(1.3, 8, 6), M.blanco, true));
          for (let k = 0; k < 3; k++) { const b = new T.Group(); b.rotation.z = k * 2.094; const ala = mesh(new T.BoxGeometry(1.5, 16.5, 0.22), M.blanco, true); ala.position.y = 9.3; const raiz = mesh(new T.BoxGeometry(1.9, 3.2, 0.5), M.blanco, true); raiz.position.y = 2.6; b.add(ala, raiz); rotor.add(b); }
          const luz = mesh(new T.SphereGeometry(0.4, 6, 4), M.rojoLuz); luz.position.set(0, 1.6, 2.2); hub.add(luz);
          rec.tareas.push((t, dt, V) => { rotor.rotation.z -= dt * V.viento * (gde ? 0.8 : 1.4); luz.visible = Math.sin(t * 3 + u) > 0.2; });
        }
      } else if (m === 'solar') {
        /* capa de brillo sobre cada fila: se enciende cuando el sol se refleja hacia la cámara */
        const filas = Math.max(2, Math.floor((it.d - 8) / 5.5)), pos = [], idx = [];
        for (let i = 0; i < filas; i++) { const v = -hd + 6 + i * 5.5, a = W(-hw + 3, v), b = W(hw - 3, v), c = W(hw - 3, v + 3.2), d = W(-hw + 3, v + 3.2), o = pos.length / 3;
          pos.push(a[0], y0 + 0.74, a[1], b[0], y0 + 0.74, b[1], c[0], y0 + 2.44, c[1], d[0], y0 + 2.44, d[1]); idx.push(o, o + 1, o + 2, o, o + 2, o + 3, o, o + 2, o + 1, o, o + 3, o + 2); }
        const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx);
        const mt = new T.MeshBasicMaterial({ color: 0xfff1c8, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: T.DoubleSide, fog: false });
        const me = new T.Mesh(g, mt); me.frustumCulled = false; it.group.add(me);
        /* normal del panel: inclinado 28° hacia el frente (-v) */
        const th = Math.atan2(1.7, 3.2), nl = [0, Math.cos(th), -Math.sin(th)], vw = [-sn, cs], nrm = new T.Vector3(vw[0] * nl[2], nl[1], vw[1] * nl[2]).normalize(), c0 = W(0, 0), cen = new T.Vector3(c0[0], y0 + 1.6, c0[1]), L = new T.Vector3(), Vv = new T.Vector3(), Rr = new T.Vector3();
        rec.tareas.push((t, dt, V) => { L.copy(V.J.sun.position).sub(V.J.sun.target.position).normalize(); Vv.copy(V.J.cam.position).sub(cen).normalize();
          const nl2 = nrm.dot(L); Rr.copy(nrm).multiplyScalar(2 * nl2).sub(L); const brillo = nl2 > 0 ? Math.pow(Math.max(0, Rr.dot(Vv)), 3.5) : 0, dia = V.dia;
          mt.opacity = Math.min(0.9, 0.16 * dia * Math.max(0, nl2) + brillo * 0.9 * dia); });
      } else if (m === 'termica' || m === 'nuclear') {
        const t = def.t;
        if (m === 'termica') for (let i = 0; i < t.chim; i++) { const u = -hw * 0.55 + (i + 0.5) * (hw * 1.1 / t.chim), v = hd - 7, p = W(u, v); A.em.push({ rec, x: p[0], y: y0 + 43, z: p[1], vy: 3.2, color: t.pila ? 0x4a4a4e : 0xd8d8d4, r0: 1.5, tasa: 1 }); const l = ancla(u, v, y0 + 43.6), lz = mesh(new T.SphereGeometry(0.35, 6, 4), M.rojoLuz); l.add(lz); rec.tareas.push((tt) => { lz.visible = Math.sin(tt * 2.4 + i * 1.7) > 0.3; }); }
        else for (const u of [-hw * 0.45, hw * 0.05]) { const p = W(u, hd - 15); A.em.push({ rec, x: p[0], y: y0 + 47, z: p[1], vy: 2.4, color: 0xf6f6f6, r0: 5.5, tasa: 1.4 }); }
      } else if (m === 'inciner') { const p = W(22.5, hd - 8); A.em.push({ rec, x: p[0], y: y0 + 55, z: p[1], vy: 3, color: 0xc4c4be, r0: 1.7, tasa: 1 }); const l = ancla(22.5, hd - 8, y0 + 54.6), lz = mesh(new T.SphereGeometry(0.4, 6, 4), M.rojoLuz); l.add(lz); rec.tareas.push((tt) => { lz.visible = Math.sin(tt * 2.4) > 0.3; });
      } else if (m === 'geoter') { for (let i = 0; i < 3; i++) { const p = W(5.6 + i * 6.6, (6 + hd - 3) / 2); A.em.push({ rec, x: p[0], y: y0 + 8.4, z: p[1], vy: 1.9, color: 0xf6f6f6, r0: 2.2, tasa: 1.2 }); } for (const [u, v] of [[-hw + 6, 3], [-hw + 15, hd - 6]]) { const p = W(u, v); A.em.push({ rec, x: p[0], y: y0 + 3.4, z: p[1], vy: 1.4, color: 0xf6f6f6, r0: 0.7, tasa: 1.8 }); }
      } else if (m === 'represa' && it.L) { /* agua que cae por las compuertas y espuma que avanza río abajo */
        const n = Math.max(1, Math.round(it.L / 13)), paso = it.L / n, wl = V3.CFG.WL, ma = new T.MeshLambertMaterial({ color: 0xd8ecf2, transparent: true, opacity: 0.85, side: T.DoubleSide }), me = new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false });
        for (let i = 0; i < n; i++) { const v = hd + (i + 0.5) * paso, g = ancla(14, v, wl), an = paso - 2.6, c = mesh(new T.PlaneGeometry(an, 4.6, 1, 1), ma); c.rotation.set(0, Math.PI / 2, 0); c.rotation.order = 'YXZ'; c.rotation.x = -0.95; c.position.set(2.1, 1.35, 0); g.add(c);
          const es = []; for (let k = 0; k < 5; k++) { const o = mesh(new T.CircleGeometry(1.5, 8), me); o.rotation.x = -Math.PI / 2; g.add(o); es.push([o, k / 5, (((i * 7 + k * 5) % 9) / 9 - 0.5) * an * 0.8]); } rec.tareas.push((tt) => { c.position.y = 1.35 + 0.06 * Math.sin(tt * 9 + i); for (const [o, f, z] of es) { const q = (tt * 0.16 + f) % 1; o.position.set(4 + q * 26, 0.12, z); const e = (0.7 + q * 1.5) * (1 - V3.smoothstep(0.55, 1, q)); o.scale.setScalar(Math.max(0.01, e)); } }); }
      } else if (m === 'correo') { for (let i = 0; i < 2; i++) { const g = ancla(hw - 5, -1 - i * 0 + (i ? 8 : -5), y0 + 0.1), c = V3.Veh.suelto('furgon', 0xf0bd1e); c.rotation.y = i ? 0 : Math.PI; g.add(c); }
      } else if (m === 'calor') { for (const u of [-hw + 8, -hw + 15]) { const p = W(u, hd - 6); A.em.push({ rec, x: p[0], y: y0 + 30.2, z: p[1], vy: 2.4, color: 0xf2f2f0, r0: 1.3, tasa: 1 }); }
      } else if (m === 'sirena') { const l = ancla(0, 0, y0 + 23.6), lz = mesh(new T.SphereGeometry(0.45, 6, 4), M.rojoLuz); l.add(lz); rec.tareas.push((tt) => { const on = V3.Des.act.length || V3.Des.alarma(); lz.visible = on ? (tt % 0.6) < 0.3 : (tt % 3) < 0.3; });
      } else if (m === 'antena') { const l = ancla(0, 1.5, y0 + 49.6), lz = mesh(new T.SphereGeometry(0.4, 6, 4), M.rojoLuz); l.add(lz); rec.tareas.push((tt) => { lz.visible = (tt % 1.6) < 0.5; });
      } else if (m === 'depuradora') {
        const tanques = []; for (let i = 0; i < 3; i++) tanques.push([-hw * 0.1 + i * 9.5 - 4, hd - 9.5]); for (let i = 0; i < 2; i++) tanques.push([-hw + 8 + i * 9.5, hd - 9]);
        tanques.forEach(([u, v], i) => { const g = ancla(u, v, y0 + 2.95), brazo = mesh(new T.BoxGeometry(8.4, 0.14, 0.3), M.gris, true), eje = mesh(new T.CylinderGeometry(0.28, 0.28, 0.5, 6), M.gris); g.add(brazo, eje); rec.tareas.push((tt, dt) => { brazo.rotation.y += dt * (0.5 + 0.08 * i); }); });
      } else if (m === 'bateria') {
        const nu = Math.max(2, Math.round((it.w - 4) / 6.5)), nv = Math.max(1, Math.round((it.d - 4) / 8)), cu = (it.w - 4) / nu, cv = (it.d - 4) / nv;
        for (let i = 0; i < nu; i++) for (let k = 0; k < nv; k++) { const g = ancla(-hw + 2 + i * cu + cu / 2 - 0.5, -hd + 2 + k * cv + cv / 2 - 0.6, y0 + 3.7), led = mesh(new T.BoxGeometry(0.7, 0.3, 0.7), M.verdeLuz); g.add(led); rec.tareas.push((tt) => { led.visible = Math.sin(tt * 2 + i * 1.3 + k * 2.1) > -0.2; }); }
      } else if (m === 'torre') {
        const l = ancla(0, 0, y0 + 27.4), lz = mesh(new T.SphereGeometry(0.45, 6, 4), M.rojoLuz); l.add(lz); rec.tareas.push((tt) => { lz.visible = (tt % 1.6) < 0.5; });
      }
      if (m === 'cultural' && def.c && def.c.tipo === 'puerto' && !def.c.sub) { /* un buque llega, atraca, descarga y zarpa (ciclo de 2 min); las grúas mueven el carro sobre el buque */
        const vc = hd - 7.8, cu = -hw * 0.12, g = ancla(0, vc, y0), nave = new T.Group(); g.add(nave); const cols = [0xc0392b, 0x2a6fb0, 0xe0a030, 0x2e8a5a, 0xe8e4da, 0x7a3a8a, 0x3a4a5a];
        const bx = (w, h, d, x, y, z, c) => { const o = mesh(new T.BoxGeometry(w, h, d), mat(c), true); o.position.set(x, y, z); nave.add(o); return o; };
        { const sh = new T.Shape(); sh.moveTo(-62, 0); sh.bezierCurveTo(-58, 3.4, -46, 6.8, -30, 6.8); sh.lineTo(54, 6.8); sh.bezierCurveTo(60, 6.8, 62, 5.2, 62, 3.4); sh.lineTo(62, -3.4); sh.bezierCurveTo(62, -5.2, 60, -6.8, 54, -6.8); sh.lineTo(-30, -6.8); sh.bezierCurveTo(-46, -6.8, -58, -3.4, -62, 0);
          const hg = new T.ExtrudeGeometry(sh, { depth: 8.4, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 3, curveSegments: 14 }); hg.rotateX(-Math.PI / 2); const ho = mesh(hg, mat(0x2a3a56), true); ho.position.y = -5.2; nave.add(ho);
          const fr = new T.Shape(); fr.moveTo(-62, 0); fr.bezierCurveTo(-58, 3.5, -46, 7, -30, 7); fr.lineTo(54, 7); fr.bezierCurveTo(60, 7, 63, 5.4, 63, 3.4); fr.lineTo(63, -3.4); fr.bezierCurveTo(63, -5.4, 60, -7, 54, -7); fr.lineTo(-30, -7); fr.bezierCurveTo(-46, -7, -58, -3.5, -62, 0);
          const rg = new T.ExtrudeGeometry(fr, { depth: 0.4, bevelEnabled: false, curveSegments: 14 }); rg.rotateX(-Math.PI / 2); const ro = mesh(rg, mat(0xb03a30), true); ro.position.y = 0.6; nave.add(ro);
          const bb = mesh(new T.SphereGeometry(2.2, 14, 10), mat(0xb03a30), true); bb.scale.set(2.2, 1, 1); bb.position.set(-62, -3.6, 0); nave.add(bb); } bx(96, 0.5, 12, -10, 3.6, 0, 0x6a5a46);
        for (let u = -52; u < 36; u += 6.4) for (let v = -4.4; v <= 4.4; v += 3) { const n = 1 + (Math.abs((u | 0) + Math.round(v) + 90) % 3); for (let l = 0; l < n; l++) bx(6, 2.6, 2.8, u, 4.4 + l * 2.6, v, cols[Math.abs(((u | 0) >> 1) + Math.round(v) + l + 20) % cols.length]); }
        { const ps = new T.Shape(); ps.moveTo(0, 0); ps.lineTo(18, 0); ps.lineTo(18, 11); ps.lineTo(2, 11); ps.lineTo(0, 9); ps.closePath(); const pg = new T.ExtrudeGeometry(ps, { depth: 12, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.25, bevelSegments: 1 }); pg.translate(0, 0, -6); const po = mesh(pg, mat(0xf2f2ee), true); po.position.set(39, 4, 0); nave.add(po);
          for (let k = 0; k < 3; k++) bx(0.12, 1.6, 12.1, 40.2 + k * 0, 12.2 + k * 2.4 - 1, 0, 0x2a3a46);
          const pt = mesh(new T.BoxGeometry(4, 3.4, 14), mat(0xd8dce0), true); pt.position.set(41.5, 16.7, 0); nave.add(pt);
          const ch = mesh(new T.CylinderGeometry(2.1, 2.6, 6, 18), mat(0xb03a30), true); ch.position.set(52, 18, 0); nave.add(ch); const ct = mesh(new T.CylinderGeometry(2.15, 2.15, 1, 18), mat(0x20242a), true); ct.position.set(52, 21.3, 0); nave.add(ct);
          const ma = mesh(new T.CylinderGeometry(0.12, 0.2, 9, 8), mat(0xc8ccd0), true); ma.position.set(-52, 8.4, 0); nave.add(ma);
          for (const s of [-1, 1]) { const bt = mesh(new T.CylinderGeometry(0.9, 0.9, 3.2, 12), mat(0xe8e4da), true); bt.rotation.x = Math.PI / 2; bt.position.set(20, 5.2, s * 6.8); nave.add(bt); } }
        const trol = [-hw * 0.5, hw * 0.1, hw * 0.55].map((u) => { const o = mesh(new T.BoxGeometry(2.4, 2, 3), mat(0x3a4048), true), c = mesh(new T.BoxGeometry(0.3, 3, 0.3), mat(0x3a4048)); g.add(o); o.add(c); c.position.y = -2.4; o.userData.u = u; return o; });
        rec.tareas.push((tt) => { const c = (tt % 120) / 120, uB = cu, uF = hw + 90; let u; if (c < 0.22) { const k = c / 0.22; u = uB + (uF - uB) * (1 - k) * (1 - k); } else if (c < 0.84) u = uB; else { const k = (c - 0.84) / 0.16; u = uB + (uF - uB) * k * k; } nave.position.set(u, 0, 0); nave.visible = true;
          const at = c >= 0.22 && c < 0.84; trol.forEach((o, i) => { o.position.set(o.userData.u, 24.1, (hd - 17 + (at ? 4 + 8 * (0.5 + 0.5 * Math.sin(tt * 0.5 + i * 2)) : 2)) - vc); }); });
      }
      if (m === 'cultural' && def.c && def.c.tipo === 'aeropuerto') { /* un avión despega y otro aterriza por la pista, cada minuto (+ baliza roja en la torre) */
        const vr = hd - 26, u0 = -hw + 24, u1 = hw - 24, g = ancla(0, vr, y0 + 0.2), av = new T.Group(); g.add(av);
        const add = (geo, m, x, y, z) => { const o = mesh(geo, m, true); o.position.set(x, y, z); av.add(o); return o; }, azul = mat(0x2a5aa0), gris = mat(0xb8bec4), osc = mat(0x1c2630);
        const peq = def.c.sub === 'peq', helice = new T.Group();
        if (peq) { /* avioneta de hélice, 11 m: ala alta, tren fijo y hélice que gira */
          add(new T.BoxGeometry(9.4, 2.2, 1.8), M.blanco, -0.4, 2.3, 0); add(new T.BoxGeometry(1.6, 1.5, 1.6), M.blanco, 5.0, 2.0, 0); add(new T.BoxGeometry(4.2, 1.2, 0.9), M.blanco, -6.2, 2.7, 0); add(new T.BoxGeometry(9.4, 0.3, 1.86), azul, -0.4, 1.7, 0); add(new T.BoxGeometry(3.4, 0.7, 1.9), osc, 1.2, 2.9, 0);
          add(new T.BoxGeometry(1.4, 0.24, 16), M.blanco, 0.6, 3.5, 0); add(new T.BoxGeometry(1.5, 0.28, 1.6), azul, 0.6, 3.5, 7.4); add(new T.BoxGeometry(1.5, 0.28, 1.6), azul, 0.6, 3.5, -7.4); add(new T.BoxGeometry(1.4, 0.2, 5.2), M.blanco, -6.8, 2.9, 0); add(new T.BoxGeometry(1.3, 2.4, 0.2), azul, -6.7, 4.0, 0);
          for (const z of [-0.9, 0.9]) { add(new T.BoxGeometry(0.14, 1.6, 0.14), gris, 0.6, 2.2, z * 1.6); add(new T.BoxGeometry(0.5, 0.7, 0.3), osc, 1.2, 0.35, z * 1.8); } add(new T.BoxGeometry(0.4, 0.5, 0.3), osc, 5.0, 0.35, 0);
          const cu = mesh(new T.BoxGeometry(0.4, 0.4, 0.4), gris, true); cu.position.set(5.9, 2.0, 0); av.add(cu); helice.position.set(6.1, 2.0, 0); av.add(helice); const h1 = mesh(new T.BoxGeometry(0.12, 3.6, 0.28), osc, true), h2 = mesh(new T.BoxGeometry(0.12, 0.28, 3.6), osc, true); helice.add(h1); helice.add(h2); }
        else {
        add(new T.BoxGeometry(27, 3.6, 3.6), M.blanco, -1.5, 3.6, 0); add(new T.BoxGeometry(4.5, 2.6, 2.6), M.blanco, 14.2, 3.4, 0); add(new T.BoxGeometry(1.8, 1.4, 1.6), M.blanco, 17.2, 3.4, 0); add(new T.BoxGeometry(7, 2.6, 2.6), M.blanco, -17, 4.2, 0); add(new T.BoxGeometry(4, 1.4, 1.4), M.blanco, -22, 4.3, 0);
          add(new T.BoxGeometry(25, 0.5, 3.64), azul, -1.5, 2.6, 0); add(new T.BoxGeometry(25, 0.4, 3.64), osc, -1.5, 4.6, 0); add(new T.BoxGeometry(3, 0.8, 2.64), osc, 14.6, 4.2, 0);
          for (const s of [-1, 1]) { const sh = new T.Shape(); sh.moveTo(3, 1.7 * s); sh.lineTo(-4, 1.7 * s); sh.lineTo(-11, 17.5 * s); sh.lineTo(-8, 17.5 * s); sh.closePath(); const ge = new T.ExtrudeGeometry(sh, { depth: 0.4, bevelEnabled: false }); ge.rotateX(Math.PI / 2); const w = mesh(ge, gris, true); w.position.set(0, 3.0, 0); av.add(w);
            add(new T.BoxGeometry(3.4, 0.3, 0.4), azul, -9.5, 4.4, 17.5 * s); add(new T.BoxGeometry(6.5, 2.1, 2.3), gris, 0.7, 2.2, 6 * s); add(new T.BoxGeometry(0.4, 1.7, 2.0), osc, 4.1, 2.2, 6 * s);
            const sh2 = new T.Shape(); sh2.moveTo(-19, 1.3 * s); sh2.lineTo(-22, 1.3 * s); sh2.lineTo(-26, 6.5 * s); sh2.lineTo(-24, 6.5 * s); sh2.closePath(); const g2 = new T.ExtrudeGeometry(sh2, { depth: 0.3, bevelEnabled: false }); g2.rotateX(Math.PI / 2); const e = mesh(g2, gris, true); e.position.set(0, 5.1, 0); av.add(e); }
          add(new T.BoxGeometry(7, 3.6, 0.5), azul, -19.5, 7.4, 0); add(new T.BoxGeometry(4, 3, 0.5), azul, -22.5, 9.2, 0);
        }
        const luz = mesh(new T.SphereGeometry(0.5, 6, 4), M.rojoLuz); luz.position.set(0, 5.6, 0); av.add(luz); av.scale.setScalar(peq ? 1 : 0.92);
        if (peq) rec.tareas.push((tt) => { helice.rotation.x = tt * 40; });
        rec.tareas.push((tt) => { const c = (tt % 60) / 60; let u, y, vis = true; if (c < 0.42) { const k = c / 0.42; u = u0 + (u1 - u0) * k * k * 1.05; y = k > 0.62 ? (k - 0.62) * (k - 0.62) * 260 : 0; av.rotation.z = k > 0.62 ? 0.18 : 0; } else if (c > 0.55 && c < 0.97) { const k = (c - 0.55) / 0.42; u = u1 - (u1 - u0) * (1 - (1 - k) * (1 - k)) * 0.95 + 60 * (1 - k); y = Math.max(0, (1 - k * 1.6)) * 38; av.rotation.z = y > 0 ? -0.08 : 0; av.rotation.y = Math.PI; } else vis = false; if (c <= 0.42) av.rotation.y = 0; av.visible = vis; if (vis) av.position.set(u, y + 1.6, 0); luz.visible = (tt % 1.4) < 0.4; });
      }
      if (m === 'civico' || m === 'ayuntamiento' || (m === 'cultural' && def.c && def.c.flag != null)) { /* bandera al viento */
        const g = ancla(hw - 2.5, -hd + 2.5, y0), mastil = mesh(new T.CylinderGeometry(0.1, 0.13, 14, 6), M.gris, true); mastil.position.y = 7; g.add(mastil);
        const geo = new T.PlaneGeometry(3.2, 1.9, 8, 1), cols = { escuela: 0x3a6fc0, universidad: 0x7a2a3a, hospital: 0xf0f0f0, policia: 0x1a3a7a, bomberos: 0xc8372d }, tipo = def.c && def.c.tipo, bn = mesh(geo, basic(cols[tipo] || (def.c && def.c.flag) || (m === 'ayuntamiento' ? 0xe0b030 : 0xd04a3a), { side: T.DoubleSide })); bn.position.set(1.7, 12.9, 0); g.add(bn);
        const p0 = geo.attributes.position, base = Float32Array.from(p0.array);
        rec.tareas.push((tt, dt, V) => { for (let i = 0; i < p0.count; i++) { const x = base[i * 3], k = (x + 1.6) / 3.2; p0.array[i * 3 + 2] = Math.sin(x * 2.2 - tt * 4.5) * 0.38 * k; p0.array[i * 3 + 1] = base[i * 3 + 1] - k * 0.12 * Math.sin(tt * 3.1 + x); } p0.needsUpdate = true; g.rotation.y = -it.rot + Math.sin(tt * 0.4) * 0.25 + V.dirViento; });
      }
    },
    update(J, dt) {
      dt = Math.min(dt, 0.1); A.t += dt; const t = A.t;
      const el = V3.Cal.sol(J).el, V = { J, viento: 1.1 + 0.6 * Math.sin(t * 0.13) + 0.3 * Math.sin(t * 0.37), dia: V3.clamp(el * 1.6, 0, 1), dirViento: 0 };
      A.it = A.it.filter((r) => r.it.group.parent);
      const c = J.camTarget, lej = (J.camDist || 0) + 1200, lj2 = lej * lej; /* fuera de la vista no se anima */
      for (const r of A.it) { const dx = r.it.x - c.x, dz = r.it.z - c.z; if (dx * dx + dz * dz < lj2) for (const f of r.tareas) f(t, dt, V); }
      /* humo y vapor: puffs que suben, se ensanchan con el viento y se disipan */
      A.em = A.em.filter((e) => e.rec.it.group.parent);
      if (!A.em.length) { if (A.humo) A.humo.count = 0; return; }
      asegurarHumo(J); const mh = A.humo, m4 = new T.Matrix4(), q = new T.Quaternion(), p = new T.Vector3(), s = new T.Vector3(), col = new T.Color(); let n = 0; const N = 12;
      for (const e of A.em) for (let i = 0; i < N && n < 700; i++) { const ph = (t * 0.11 * e.tasa + i / N + e.x * 0.013) % 1, vy = e.vy * 7;
        p.set(e.x + ph * 16 + Math.sin(i * 2.3) * ph * 2, e.y + ph * vy * 1.6, e.z + ph * 6 + Math.cos(i * 1.7) * ph * 2); const r = e.r0 * (0.55 + ph * 2.6) * (1 - V3.smoothstep(0.72, 1, ph)); s.set(r, r * 0.85, r);
        m4.compose(p, q, s); mh.setMatrixAt(n, m4); col.setHex(e.color).multiplyScalar(1 - ph * 0.22); mh.setColorAt(n, col); n++; }
      mh.count = n; mh.instanceMatrix.needsUpdate = true; if (mh.instanceColor) mh.instanceColor.needsUpdate = true;
    },
  });
  V3.Anim = A;
})();
