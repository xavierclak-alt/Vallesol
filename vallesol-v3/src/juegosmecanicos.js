/* Valletrópolis v3 — juegos mecánicos de feria (noria, carrusel, barco pirata, tazas giratorias, carros chocones, torre de caída).
   Decoran, no tienen mecánica: cuestan, dan identidad al parque y se mueven y suenan. Todos miran hacia +Z.
   - Lo fijo (estructura, base, techo) es un modelo aparte del catálogo común de props (V3.Props.CAT) y va dentro de la malla del parque.
   - Lo que se mueve (rueda, carrusel, barco, tazas, carritos, asientos) son piezas propias que cuelgan del grupo del parque (se borran con él)
     y se animan con V3.Anim; fuera de la vista no se mueven.
   - El sonido es sintetizado (WebAudio) y posicional: solo suena con la cámara a menos de ~200 m y respeta silencio y volumen del juego. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, PI = Math.PI, Pr = V3.Props; if (!Pr) return;
  const cab = ['d9453a', '2a6fb0', 'f2c94c', '2a9d5a', 'e07a2a', 'e060ff'], Hc = (h) => parseInt(h, 16);
  const F = { noria: { R: 9, H: 10.6 }, barco: { H: 9.5, L: 6.5 }, torre: { Y0: 6.6, Y1: 23.4 } };

  /* ---------- lo fijo ---------- */
  Object.assign(Pr.CAT, {
    noria: { n: 'Noria', tam: { w: 16, d: 6 }, multi: (g, X) => {
      const { barra, caja, metal, blanco } = X, H = F.noria.H;
      for (const z of [-1.3, 1.3]) { g(barra([-3.2, 0, z], [0, H, z], 0.22, 6), 0, 0, 0, 0, metal); g(barra([3.2, 0, z], [0, H, z], 0.22, 6), 0, 0, 0, 0, metal); }
      for (const x of [-3.2, 3.2]) g(barra([x, 0.6, -1.3], [x, 0.6, 1.3], 0.18, 5), 0, 0, 0, 0, metal);
      g(barra([0, H, -1.5], [0, H, 1.5], 0.3, 8), 0, 0, 0, 0, blanco); g(caja(10, 0.2, 3.6), 0, 0.1, 0, 0, metal);
    } },
    carrusel: { n: 'Carrusel', tam: { w: 10, d: 10 }, multi: (g, X) => {
      const { lathe, col } = X; g(lathe([[0, 0], [5.2, 0], [5.2, 0.35], [0, 0.35]], 24), 0, 0, 0, 0, col('6b4e36'));
    } },
    barcopirata: { n: 'Barco pirata', tam: { w: 16, d: 6 }, multi: (g, X) => {
      const { barra, caja, blanco, col } = X, H = F.barco.H;
      for (const z of [-1.6, 1.6]) { g(barra([-4.2, 0, z], [0, H, z], 0.25, 6), 0, 0, 0, 0, col('2a6fb0')); g(barra([4.2, 0, z], [0, H, z], 0.25, 6), 0, 0, 0, 0, col('2a6fb0')); }
      g(barra([0, H, -1.8], [0, H, 1.8], 0.3, 8), 0, 0, 0, 0, blanco); g(caja(10, 0.2, 4.2), 0, 0.1, 0, 0, col('5c636b'));
    } },
    tazas: { n: 'Tazas giratorias', tam: { w: 11, d: 11 }, multi: (g, X) => {
      const { lathe, col } = X; g(lathe([[0, 0], [5.6, 0], [5.6, 0.3], [0, 0.3]], 24), 0, 0, 0, 0, col('5c636b'));
    } },
    chocones: { n: 'Carros chocones', tam: { w: 16, d: 12 }, multi: (g, X) => {
      const { barra, caja, metal, blanco, col } = X;
      g(caja(15, 0.2, 11), 0, 0.1, 0, 0, col('5c636b'));
      for (const [x, z] of [[-7.4, -5.4], [7.4, -5.4], [7.4, 5.4], [-7.4, 5.4]]) g(barra([x, 0, z], [x, 4.4, z], 0.12, 5), 0, 0, 0, 0, metal);
      g(caja(15.4, 0.3, 11.4), 0, 4.55, 0, 0, col('d9453a')); g(caja(15.6, 0.15, 11.6), 0, 4.78, 0, 0, blanco);
      g(caja(15, 0.5, 0.2), 0, 0.45, -5.5, 0, col('f2c94c')); g(caja(15, 0.5, 0.2), 0, 0.45, 5.5, 0, col('f2c94c'));
    } },
    torrecaida: { n: 'Torre de caída', tam: { w: 6, d: 6 }, multi: (g, X) => {
      const { barra, caja, metal, col } = X;
      for (const [x, z] of [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]]) g(barra([x, 0, z], [x, 24, z], 0.14, 5), 0, 0, 0, 0, col('2a6fb0'));
      for (let y = 2; y < 24; y += 2.4) for (let k = 0; k < 4; k++) { const a = [[-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]], b = a[(k + 1) % 4]; g(barra([a[k][0], y, a[k][1]], [b[0], y + 2.4, b[1]], 0.04, 4), 0, 0, 0, 0, metal); }
      g(caja(1.9, 0.3, 1.9), 0, 24.15, 0, 0, col('d9453a')); g(caja(3.4, 0.25, 3.4), 0, 0.15, 0, 0, col('5c636b'));
    } },
  });

  /* ---------- sonido sintetizado ---------- */
  const Son = {
    _ruido: null,
    ok() { const A = V3.Audio; return !!(A && A.ctx && A.ctx.state === 'running'); },
    ruidoBuf() { const c = V3.Audio.ctx; if (this._ruido && this._ruido.ctx === c) return this._ruido.b; const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; this._ruido = { ctx: c, b }; return b; },
    /* nodo de salida posicional de una atracción */
    salida(x, y, z) { const c = V3.Audio.ctx, g = c.createGain(); g.gain.value = 1; const p = V3.Audio._pan3(x, y, z); g.connect(p); return { g, p }; },
    nota(s, f, dur, vol, tipo, t0) { const c = V3.Audio.ctx, t = t0 || c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = tipo || 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(s.g); o.start(t); o.stop(t + dur + 0.05); },
    /* ruido filtrado: rango de frecuencias f0→f1 (barrido) */
    barrido(s, dur, vol, f0, f1, q) { const c = V3.Audio.ctx, t = c.currentTime, n = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.ruidoBuf(); fl.type = 'bandpass'; fl.Q.value = q || 1.2; fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.4); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); n.connect(fl); fl.connect(g); g.connect(s.g); n.start(t); n.stop(t + dur + 0.05); },
    fin(s) { try { s.g.disconnect(); s.p.disconnect(); } catch (e) {} },
  };
  const MIDI = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const VALS = [72, 76, 79, 76, 72, 76, 79, 84, 83, 79, 76, 79, 77, 74, 77, 79, 76, 72, 67, 72]; /* melodía de feria */
  const POLKA = [67, 71, 74, 71, 67, 71, 74, 79, 78, 74, 71, 74, 72, 69, 72, 74, 71, 67, 62, 67];

  /* ---------- lo que se mueve ---------- */
  const lam = (c, o) => new T.MeshLambertMaterial(Object.assign({ color: c }, o || {}));
  const M = { blanco: lam(0xe8eef2), metal: lam(0x5c636b), madera: lam(0x6b4e36), piedra: lam(0xd8d6ce) };
  const malla = (geo, mat, sombra) => { const m = new T.Mesh(geo, mat); m.castShadow = !!sombra; return m; };
  const en = (m, x, y, z) => { m.position.set(x, y, z); return m; };
  const tubo = (a, b, r, mat) => { const d = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]), L = d.length(), m = malla(new T.CylinderGeometry(r, r, L, 5), mat); m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()); return m; };

  const MOV = {
    noria(G, rec) {
      const { R, H } = F.noria, rotor = new T.Group(); rotor.position.y = H; G.add(rotor);
      for (const z of [-0.9, 0.9]) { rotor.add(en(malla(Pr.G.arco(0, 0, R, 0, PI * 2, 0.16, 48, 5), M.blanco, true), 0, 0, z)); rotor.add(en(malla(Pr.G.arco(0, 0, R * 0.55, 0, PI * 2, 0.1, 32, 4), M.metal), 0, 0, z)); }
      for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, x = Math.cos(a) * R, y = Math.sin(a) * R; for (const z of [-0.9, 0.9]) rotor.add(tubo([0, 0, z], [x, y, z], 0.05, M.metal)); }
      const gon = []; for (let i = 0; i < 12; i++) { const g = new T.Group(), c = lam(Hc(cab[i % 6])); g.add(en(malla(new T.BoxGeometry(1.5, 1.0, 1.0), c, true), 0, -1.0, 0)); g.add(en(malla(new T.BoxGeometry(1.7, 0.12, 1.2), M.blanco), 0, -0.4, 0)); g.add(tubo([0, 0, 0], [0, -0.5, 0], 0.05, M.metal)); G.add(g); gon.push(g); }
      let ang = 0, sig = 0;
      rec.tareas.push((t, dt) => { ang += dt * 0.18; rotor.rotation.z = ang; for (let i = 0; i < 12; i++) { const a = ang + i / 12 * PI * 2; gon[i].position.set(Math.cos(a) * R, H + Math.sin(a) * R, 0); } if (t > sig) { sig = t + 2.6; rec.sonar && rec.sonar('campana'); } });
    },
    carrusel(G, rec) {
      const top = new T.Group(); G.add(top);
      top.add(en(malla(new T.CylinderGeometry(0.5, 0.5, 4, 10), M.piedra), 0, 2.4, 0));
      top.add(en(malla(new T.CylinderGeometry(0.3, 5.4, 2.0, 24), lam(0xd9453a), true), 0, 5.3, 0));
      top.add(en(malla(new T.CylinderGeometry(5.4, 5.4, 0.3, 24), M.blanco, true), 0, 4.2, 0));
      top.add(en(malla(new T.SphereGeometry(0.3, 8, 6), lam(0xf2c94c)), 0, 6.5, 0));
      const cab2 = []; for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, x = Math.cos(a) * 3.6, z = Math.sin(a) * 3.6, c = lam(Hc(cab[i % 6])), h = new T.Group(); h.position.set(x, 0, z); h.rotation.y = -a; top.add(h);
        h.add(tubo([0, 0.5, 0], [0, 4.1, 0], 0.05, M.metal)); const cu = new T.Group(); cu.add(en(malla(new T.BoxGeometry(1.5, 0.6, 0.5), c, true), 0, 0, 0), en(malla(new T.BoxGeometry(0.3, 0.7, 0.3), c), 0.55, 0.45, 0), en(malla(new T.SphereGeometry(0.25, 7, 5), c), 0.7, 0.9, 0)); h.add(cu); cab2.push([cu, i]); }
      let ang = 0; rec.tareas.push((t, dt) => { ang += dt * 0.9; top.rotation.y = ang; for (const [cu, i] of cab2) cu.position.y = 1.9 + Math.sin(t * 2.2 + i * PI / 2) * 0.5; });
      rec.nota = { tipo: 'vals', tempo: 0.42 };
    },
    barcopirata(G, rec) {
      const { H, L } = F.barco, piv = new T.Group(); piv.position.y = H; G.add(piv);
      for (const z of [-1.2, 1.2]) piv.add(tubo([0, 0, z], [0, -L, z], 0.09, M.metal));
      const casco = malla(Pr.G.arco(0, 0, 5.2, PI * 1.12, PI * 1.88, 0.35, 16, 6), M.madera, true); casco.position.y = -L; piv.add(casco);
      piv.add(en(malla(new T.BoxGeometry(7, 0.25, 2.6), M.piedra, true), 0, -L + 0.55, 0));
      piv.add(tubo([0, -L, 0], [0, -L + 3.2, 0], 0.06, M.metal)); piv.add(en(malla(new T.BoxGeometry(0.05, 1.8, 1.7), M.blanco), 0.2, -L + 2.6, 0));
      let prev = 0;
      rec.tareas.push((t) => { const amp = 0.25 + 0.95 * (0.5 + 0.5 * Math.sin(t * 0.22)), ph = Math.sin(t * 1.15); piv.rotation.z = amp * ph; const s = Math.sign(ph); if (s !== prev && prev !== 0) rec.sonar && rec.sonar('pasa', amp); prev = s || prev; });
    },
    tazas(G, rec) {
      const mesa = new T.Group(); G.add(mesa); mesa.position.y = 0.3;
      mesa.add(en(malla(new T.CylinderGeometry(0.3, 1.2, 2.3, 12), lam(0xd9453a), true), 0, 1.15, 0));
      const tz = []; for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2, g = new T.Group(); g.position.set(Math.cos(a) * 3.3, 0.1, Math.sin(a) * 3.3); const c = lam(Hc(cab[i % 6])); g.add(en(malla(new T.CylinderGeometry(1.3, 1.0, 1.0, 14, 1, true), c, true), 0, 0.8, 0)); g.add(en(malla(new T.CylinderGeometry(1.0, 1.0, 0.1, 14), c), 0, 0.3, 0)); mesa.add(g); tz.push(g); }
      rec.tareas.push((t, dt) => { mesa.rotation.y += dt * 0.7; tz.forEach((g, i) => { g.rotation.y += dt * (1.4 + i * 0.25); }); });
      rec.nota = { tipo: 'polca', tempo: 0.3 };
    },
    chocones(G, rec) {
      const cs = []; for (let i = 0; i < 6; i++) { const g = new T.Group(), c = lam(Hc(cab[i % 6])); g.add(en(malla(new T.BoxGeometry(1.9, 0.6, 1.3), c, true), 0, 0.6, 0), en(malla(new T.BoxGeometry(1.2, 0.5, 0.9), M.blanco), -0.1, 1.1, 0), tubo([0, 1.4, 0], [0, 4.5, 0], 0.03, M.metal)); G.add(g); cs.push({ g, x: -5 + (i % 3) * 5, z: i < 3 ? -2.3 : 2.3, a: i * 1.1, v: 2.2 + (i % 3) * 0.5 }); }
      const chispa = malla(new T.SphereGeometry(0.25, 6, 4), new T.MeshBasicMaterial({ color: 0xbfe8ff })); chispa.position.y = 4.4; chispa.visible = false; G.add(chispa);
      let zap = 0;
      rec.tareas.push((t, dt) => { for (const c of cs) { c.x += Math.cos(c.a) * c.v * dt; c.z += Math.sin(c.a) * c.v * dt; let rebote = false; if (Math.abs(c.x) > 6.4) { c.a = PI - c.a; c.x = Math.sign(c.x) * 6.4; rebote = true; } if (Math.abs(c.z) > 4.4) { c.a = -c.a; c.z = Math.sign(c.z) * 4.4; rebote = true; } if (rebote) { c.a += (Math.random() - 0.5) * 0.8; rec.sonar && Math.random() < 0.5 && rec.sonar('choque'); } c.g.position.set(c.x, 0.2, c.z); c.g.rotation.y = -c.a; }
        if (t > zap) { zap = t + 0.15 + Math.random() * 0.5; const c = cs[(Math.random() * 6) | 0]; chispa.position.set(c.x, 4.4, c.z); chispa.visible = true; setTimeout(() => { chispa.visible = false; }, 60); rec.sonar && Math.random() < 0.6 && rec.sonar('zap'); } });
    },
    torrecaida(G, rec) {
      const { Y0, Y1 } = F.torre, asiento = new T.Group(); G.add(asiento);
      asiento.add(en(malla(new T.BoxGeometry(3.0, 0.25, 3.0), lam(0xf2c94c), true), 0, 0, 0));
      for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; asiento.add(en(malla(new T.BoxGeometry(0.6, 0.5, 0.6), lam(0x2a6fb0)), Math.cos(a) * 1.5, 0.45, Math.sin(a) * 1.5)); }
      let fase = 0, y = Y0, espera = 0, cae = false;
      rec.tareas.push((t, dt) => { if (espera > 0) { espera -= dt; asiento.position.y = y; return; } if (!cae) { y += dt * 2.5; if (y >= Y1) { y = Y1; espera = 1.6; cae = true; rec.sonar && rec.sonar('cae'); } } else { y -= dt * 13; if (y <= Y0) { y = Y0; espera = 3.5; cae = false; rec.sonar && rec.sonar('golpe'); } } asiento.position.y = y; });
    },
  };

  /* qué suena en cada atracción (cada acción pide un sonido por el panel posicional de la atracción) */
  const SONIDO = {
    noria(s, ac) { if (ac === 'campana') { Son.nota(s, 1320, 0.9, 0.05, 'sine'); Son.nota(s, 1980, 0.6, 0.025, 'sine', V3.Audio.ctx.currentTime + 0.03); } },
    barcopirata(s, ac, a) { if (ac === 'pasa') Son.barrido(s, 0.9, 0.09 + 0.05 * (a || 0.5), 500, 2200, 0.8); },
    chocones(s, ac) { if (ac === 'choque') { Son.nota(s, 90, 0.18, 0.12, 'square'); Son.barrido(s, 0.12, 0.08, 800, 300, 0.6); } else if (ac === 'zap') Son.barrido(s, 0.09, 0.08, 4200, 1800, 3); },
    torrecaida(s, ac) { if (ac === 'cae') Son.barrido(s, 1.4, 0.16, 2600, 500, 0.7); else if (ac === 'golpe') { Son.nota(s, 55, 0.4, 0.2, 'sine'); Son.barrido(s, 0.25, 0.08, 400, 120, 0.6); } },
  };

  const V3F = V3.Feria = {
    ids: ['noria', 'carrusel', 'barcopirata', 'tazas', 'chocones', 'torrecaida'],
    /* se llama al terminar de dibujar el parque: cuelga las piezas que se mueven de su grupo y las anima */
    montar(it, J, Eseo) {
      if (it._feria) { V3.Anim.it = V3.Anim.it.filter((r) => r !== it._feria); this._suelta(it._feria); it._feria = null; }
      const lista = it.pk && it.pk.props ? it.pk.props.filter((p) => MOV[p.e]) : []; if (!lista.length) return;
      const rec = { it, J, tareas: [], sons: [] }; it._feria = rec; V3.Anim.it.push(rec);
      for (const p of lista) {
        const c = Math.cos(it.rot), s = Math.sin(it.rot), x = it.x + c * p.u - s * p.v, z = it.z + s * p.u + c * p.v, th = it.rot + (p.a || 0);
        const G = new T.Group(); G.position.set(x, Eseo, z); G.rotation.y = -th; it.group.add(G);
        const sub = { tareas: [], sonar: null, nota: null }; MOV[p.e](G, sub);
        const at = { x, y: Eseo + 5, z, id: p.e, out: null, sig: 0, k: 0, sub };
        sub.sonar = (ac, a) => { if (at.out && SONIDO[p.e]) SONIDO[p.e](at.out, ac, a); };
        rec.sons.push(at); for (const f of sub.tareas) rec.tareas.push(f);
      }
      /* sonido: se enciende solo con la cámara cerca y se apaga al alejarse */
      rec.tareas.push((t) => {
        const cm = J.camTarget; if (!cm) return;
        for (const a of rec.sons) {
          const d = Math.hypot(a.x - cm.x, a.z - cm.z) - Math.min(J.camDist || 0, 120), cerca = d < 200 && Son.ok();
          if (cerca && !a.out) a.out = Son.salida(a.x, a.y, a.z); else if (!cerca && a.out) { Son.fin(a.out); a.out = null; }
          if (a.out && a.sub.nota && t > a.sig) { const m = a.sub.nota, seq = m.tipo === 'vals' ? VALS : POLKA; Son.nota(a.out, MIDI(seq[a.k % seq.length]), m.tempo * 1.6, 0.06, 'triangle'); if (a.k % 4 === 0) Son.nota(a.out, MIDI(seq[a.k % seq.length] - 12), m.tempo * 1.2, 0.04, 'sine'); a.k++; a.sig = t + m.tempo; }
        }
      });
    },
    _suelta(rec) { for (const a of rec.sons || []) if (a.out) { Son.fin(a.out); a.out = null; } },
  };
})();
