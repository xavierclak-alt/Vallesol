/* Vallesol v3 — animaciones de edificios y servicios: aspas de eólicas, reflejo del sol en paneles solares, humo y vapor de chimeneas y
   torres de enfriamiento, brazos barredores de la depuradora, luces de aviso que parpadean, baterías con indicadores y banderas al viento.
   Todo son objetos que cuelgan del grupo del servicio (se borran con él). Las piezas móviles NO están en la malla estática. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3;
  const A = { it: [], humo: null, t: 0, em: [] };
  const mat = (c, o) => new T.MeshLambertMaterial(Object.assign({ color: c }, o || {}));
  const basic = (c, o) => new T.MeshBasicMaterial(Object.assign({ color: c }, o || {}));
  const M = { blanco: mat(V3.PAL.blanco), gris: mat(V3.PAL.c_9aa3ab), oscuro: mat(V3.PAL.c_2a2e32), rojoLuz: basic(V3.PAL.c_ff2a1a), verdeLuz: basic(V3.PAL.c_35e070), ambarLuz: basic(V3.PAL.c_ffb030) };
  const mesh = (geo, m, sombra) => { const o = new T.Mesh(geo, m); o.castShadow = !!sombra; return o; };
  /* vuelve a crear el humo si la escena se limpió */
  function asegurarHumo(J) {
    if (A.humo && A.humo.parent) return;
    A.humo = new T.InstancedMesh(new T.SphereGeometry(1, 6, 4), new T.MeshLambertMaterial({ color: V3.PAL.c_ffffff, transparent: true, opacity: 0.55, depthWrite: false }), 700);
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
        const mt = new T.MeshBasicMaterial({ color: V3.PAL.c_fff1c8, transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: T.DoubleSide, fog: false });
        const me = new T.Mesh(g, mt); me.frustumCulled = false; it.group.add(me);
        /* normal del panel: inclinado 28° hacia el frente (-v) */
        const th = Math.atan2(1.7, 3.2), nl = [0, Math.cos(th), -Math.sin(th)], vw = [-sn, cs], nrm = new T.Vector3(vw[0] * nl[2], nl[1], vw[1] * nl[2]).normalize(), c0 = W(0, 0), cen = new T.Vector3(c0[0], y0 + 1.6, c0[1]), L = new T.Vector3(), Vv = new T.Vector3(), Rr = new T.Vector3();
        rec.tareas.push((t, dt, V) => { L.copy(V.J.sun.position).sub(V.J.sun.target.position).normalize(); Vv.copy(V.J.cam.position).sub(cen).normalize();
          const nl2 = nrm.dot(L); Rr.copy(nrm).multiplyScalar(2 * nl2).sub(L); const brillo = nl2 > 0 ? Math.pow(Math.max(0, Rr.dot(Vv)), 3.5) : 0, dia = V.dia;
          mt.opacity = Math.min(0.9, 0.16 * dia * Math.max(0, nl2) + brillo * 0.9 * dia); });
      } else if (m === 'termica' || m === 'nuclear') {
        const t = def.t;
        if (m === 'termica') for (let i = 0; i < t.chim; i++) { const u = -hw * 0.55 + (i + 0.5) * (hw * 1.1 / t.chim), v = hd - 7, p = W(u, v); A.em.push({ rec, x: p[0], y: y0 + 43, z: p[1], vy: 3.2, color: t.pila ? V3.PAL.c_4a4a4e : V3.PAL.c_d8d8d4, r0: 1.5, tasa: 1 }); const l = ancla(u, v, y0 + 43.6), lz = mesh(new T.SphereGeometry(0.35, 6, 4), M.rojoLuz); l.add(lz); rec.tareas.push((tt) => { lz.visible = Math.sin(tt * 2.4 + i * 1.7) > 0.3; }); }
        else for (const u of [-hw * 0.45, hw * 0.05]) { const p = W(u, hd - 15); A.em.push({ rec, x: p[0], y: y0 + 47, z: p[1], vy: 2.4, color: V3.PAL.c_f6f6f6, r0: 5.5, tasa: 1.4 }); }
      } else if (m === 'inciner') { const p = W(22.5, hd - 8); A.em.push({ rec, x: p[0], y: y0 + 55, z: p[1], vy: 3, color: V3.PAL.c_c4c4be, r0: 1.7, tasa: 1 }); const l = ancla(22.5, hd - 8, y0 + 54.6), lz = mesh(new T.SphereGeometry(0.4, 6, 4), M.rojoLuz); l.add(lz); rec.tareas.push((tt) => { lz.visible = Math.sin(tt * 2.4) > 0.3; });
      } else if (m === 'geoter') { for (let i = 0; i < 3; i++) { const p = W(5.6 + i * 6.6, (6 + hd - 3) / 2); A.em.push({ rec, x: p[0], y: y0 + 8.4, z: p[1], vy: 1.9, color: V3.PAL.c_f6f6f6, r0: 2.2, tasa: 1.2 }); } for (const [u, v] of [[-hw + 6, 3], [-hw + 15, hd - 6]]) { const p = W(u, v); A.em.push({ rec, x: p[0], y: y0 + 3.4, z: p[1], vy: 1.4, color: V3.PAL.c_f6f6f6, r0: 0.7, tasa: 1.8 }); }
      } else if (m === 'represa' && it.L) { /* agua que cae por las compuertas y espuma que avanza río abajo */
        const n = Math.max(1, Math.round(it.L / 13)), paso = it.L / n, wl = V3.CFG.WL, ma = new T.MeshLambertMaterial({ color: V3.PAL.c_d8ecf2, transparent: true, opacity: 0.85, side: T.DoubleSide }), me = new T.MeshBasicMaterial({ color: V3.PAL.c_ffffff, transparent: true, opacity: 0.5, depthWrite: false });
        for (let i = 0; i < n; i++) { const v = hd + (i + 0.5) * paso, g = ancla(14, v, wl), an = paso - 2.6, c = mesh(new T.PlaneGeometry(an, 4.6, 1, 1), ma); c.rotation.set(0, Math.PI / 2, 0); c.rotation.order = 'YXZ'; c.rotation.x = -0.95; c.position.set(2.1, 1.35, 0); g.add(c);
          const es = []; for (let k = 0; k < 5; k++) { const o = mesh(new T.CircleGeometry(1.5, 8), me); o.rotation.x = -Math.PI / 2; g.add(o); es.push([o, k / 5, (((i * 7 + k * 5) % 9) / 9 - 0.5) * an * 0.8]); } rec.tareas.push((tt) => { c.position.y = 1.35 + 0.06 * Math.sin(tt * 9 + i); for (const [o, f, z] of es) { const q = (tt * 0.16 + f) % 1; o.position.set(4 + q * 26, 0.12, z); const e = (0.7 + q * 1.5) * (1 - V3.smoothstep(0.55, 1, q)); o.scale.setScalar(Math.max(0.01, e)); } }); }
      } else if (m === 'correo') { for (let i = 0; i < 2; i++) { const g = ancla(hw - 5, -1 - i * 0 + (i ? 8 : -5), y0 + 0.1), c = V3.Veh.suelto('furgon', V3.PAL.c_f0bd1e); c.rotation.y = i ? 0 : Math.PI; g.add(c); }
      } else if (m === 'calor') { for (const u of [-hw + 8, -hw + 15]) { const p = W(u, hd - 6); A.em.push({ rec, x: p[0], y: y0 + 30.2, z: p[1], vy: 2.4, color: V3.PAL.c_f2f2f0, r0: 1.3, tasa: 1 }); }
      } else if (m === 'pub') { if (V3.Pub) V3.Pub.anima(rec, it, def, ancla, mesh);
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
        const vc = hd - 7.8, cu = -hw * 0.12, g = ancla(0, vc, y0), nave = new T.Group(); g.add(nave); const cols = [V3.PAL.c_c0392b, V3.PAL.c_2a6fb0, V3.PAL.c_e0a030, V3.PAL.c_2e8a5a, V3.PAL.c_e8e4da, V3.PAL.c_7a3a8a, V3.PAL.c_3a4a5a];
        const bx = (w, h, d, x, y, z, c) => { const o = mesh(new T.BoxGeometry(w, h, d), mat(c), true); o.position.set(x, y, z); nave.add(o); return o; };
        { const bq = V3.Veh.suelto('buque'); bq.rotation.y = -Math.PI / 2; bq.position.y = -3.3; nave.add(bq); } /* casco, puente y chimenea: buque de V3.Veh (proa hacia -x) */
        for (let u = -52; u < 36; u += 6.4) for (let v = -4.4; v <= 4.4; v += 3) { const n = 1 + (Math.abs((u | 0) + Math.round(v) + 90) % 3); for (let l = 0; l < n; l++) bx(6, 2.6, 2.8, u, 4.4 + l * 2.6, v, cols[Math.abs(((u | 0) >> 1) + Math.round(v) + l + 20) % cols.length]); }
        const trol = [-hw * 0.5, hw * 0.1, hw * 0.55].map((u) => { const o = mesh(new T.BoxGeometry(2.4, 2, 3), mat(V3.PAL.c_3a4048), true), c = mesh(new T.BoxGeometry(0.3, 3, 0.3), mat(V3.PAL.c_3a4048)); g.add(o); o.add(c); c.position.y = -2.4; o.userData.u = u; return o; });
        rec.tareas.push((tt) => { const c = (tt % 120) / 120, uB = cu, uF = hw + 90; let u; if (c < 0.22) { const k = c / 0.22; u = uB + (uF - uB) * (1 - k) * (1 - k); } else if (c < 0.84) u = uB; else { const k = (c - 0.84) / 0.16; u = uB + (uF - uB) * k * k; } nave.position.set(u, 0, 0); nave.visible = true;
          const at = c >= 0.22 && c < 0.84; trol.forEach((o, i) => { o.position.set(o.userData.u, 24.1, (hd - 17 + (at ? 4 + 8 * (0.5 + 0.5 * Math.sin(tt * 0.5 + i * 2)) : 2)) - vc); }); });
      }
      if (m === 'cultural' && def.c && def.c.tipo === 'aeropuerto') { /* un avión despega y otro aterriza por la pista, cada minuto (+ baliza roja en la torre) */
        const vr = hd - 26, u0 = -hw + 24, u1 = hw - 24, g = ancla(0, vr, y0 + 0.2), av = new T.Group(); g.add(av);
        const peq = def.c.sub === 'peq', vh = V3.Veh.suelto(peq ? 'avioneta' : 'jet', peq ? V3.PAL.c_2a5aa0 : [V3.PAL.c_2a5aa0, V3.PAL.rojo, V3.PAL.c_2e8a5a][(def.c.k || 0) % 3]); vh.rotation.y = Math.PI / 2; av.add(vh); /* aeronaves de V3.Veh, no cajas propias */
        const luz = mesh(new T.SphereGeometry(0.5, 6, 4), M.rojoLuz); luz.position.set(0, 5.6, 0); av.add(luz); av.scale.setScalar(peq ? 1 : 1.1);
        rec.tareas.push((tt) => { const c = (tt % 60) / 60; let u, y, vis = true; if (c < 0.42) { const k = c / 0.42; u = u0 + (u1 - u0) * k * k * 1.05; y = k > 0.62 ? (k - 0.62) * (k - 0.62) * 260 : 0; av.rotation.z = k > 0.62 ? 0.18 : 0; } else if (c > 0.55 && c < 0.97) { const k = (c - 0.55) / 0.42; u = u1 - (u1 - u0) * (1 - (1 - k) * (1 - k)) * 0.95 + 60 * (1 - k); y = Math.max(0, (1 - k * 1.6)) * 38; av.rotation.z = y > 0 ? -0.08 : 0; av.rotation.y = Math.PI; } else vis = false; if (c <= 0.42) av.rotation.y = 0; av.visible = vis; if (vis) av.position.set(u, y + 1.6, 0); luz.visible = (tt % 1.4) < 0.4; });
      }
      if (m === 'civico' || m === 'ayuntamiento' || (m === 'cultural' && def.c && def.c.flag != null)) { /* bandera al viento */
        const g = ancla(hw - 2.5, -hd + 2.5, y0), mastil = mesh(new T.CylinderGeometry(0.1, 0.13, 14, 6), M.gris, true); mastil.position.y = 7; g.add(mastil);
        const geo = new T.PlaneGeometry(3.2, 1.9, 8, 1), cols = { escuela: V3.PAL.c_3a6fc0, universidad: V3.PAL.c_7a2a3a, hospital: V3.PAL.c_f0f0f0, policia: V3.PAL.c_1a3a7a, bomberos: V3.PAL.rojo }, tipo = def.c && def.c.tipo, bn = mesh(geo, basic(cols[tipo] || (def.c && def.c.flag) || (m === 'ayuntamiento' ? V3.PAL.c_e0b030 : V3.PAL.c_d04a3a), { side: T.DoubleSide })); bn.position.set(1.7, 12.9, 0); g.add(bn);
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
