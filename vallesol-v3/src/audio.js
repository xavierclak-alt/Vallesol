/* Valletrópolis — sonido con grabaciones reales: música (carpeta musica/), efectos y ambiente 3D (recursos/sonidos, dentro del HTML como V3.REC.son).
   Los autos, las obras, el agua y las sirenas suenan desde su sitio y se apagan al alejar la cámara. Autores y licencias: recursos/CREDITOS.md. */
(function () {
  'use strict';
  const V3 = window.V3, Ev = V3.Ev, $ = (id) => document.getElementById(id);
  const AC = window.AudioContext || window.webkitAudioContext;
  const LS = 'vs3_audio';
  const rnd = Math.random, pick = (a) => a[(rnd() * a.length) | 0];
  const cfg = Object.assign({ master: 0.8, musica: 0.55, sfx: 0.8, amb: 0.8, mute: false }, (() => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } })());
  /* piezas por momento del día: archivo, título y autor */
  const PIEZAS = {
    menu: [['taza', 'A Cup of Tea', 'TAD']],
    alba: [['lupino', 'Bluebonnet', 'Kistol'], ['pradera', 'Meadow Thoughts', 'Écrivain']],
    dia: [['tranquilo', 'Chill Lofi Inspired', 'omfgdude'], ['campo', 'Countryside', 'TAD'], ['florista', 'Florist', 'TAD']],
    tarde: [['lofi', 'Lofi Again', 'omfgdude'], ['margarita', 'Daisy', 'Kistol']],
    noche: [['agosto', 'Another August', 'cynicmusic'], ['nomeolvides', 'Forget Me Not', 'Kistol']],
  };
  /* en la web, junto al juego; en la app, dentro del APK y, si falta, la de la web */
  const WEB = 'https://xavierclak-alt.github.io/Vallesol/musica/', BASES = /^http/.test(location.protocol) ? ['musica/'] : [window.Android ? 'file:///android_asset/www/musica/' : 'musica/', WEB];
  const VOL = { clic: 0.35, abrir: 0.3, herramienta: 0.3, via: 0.6, zona: 0.45, servicio: 0.6, demoler: 0.9, terreno: 0.5, flora: 0.5, listo: 0.35, error: 0.45, paso: 0.4, fin: 0.5, alerta: 0.45, moneda: 0.4, pausa: 0.3, play: 0.3, foto: 0.6 };
  const VARIA = { via: 1, zona: 1, demoler: 1, terreno: 1, flora: 1, clic: 1, moneda: 1 }; /* cambian un poco de tono para no sonar repetidos */

  const A = (V3.Audio = {
    ctx: null, cfg, ok: !!AC, voz: [], buf: {}, _hora: 14,
    guardar() { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch (e) {} },
    /* el navegador solo permite audio tras un gesto: se crea todo en el primer clic o tecla */
    iniciar() {
      if (!this.ok || this.ctx) { if (this.ctx && this.ctx.state === 'suspended' && !document.hidden) this.ctx.resume(); return; }
      let c; try { c = this.ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { this.ok = false; return; }
      this.out = this._g(1); const comp = c.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 4; comp.attack.value = 0.01; comp.release.value = 0.25;
      this.an = c.createAnalyser(); this.an.fftSize = 512; this.out.connect(comp); comp.connect(this.an); this.an.connect(c.destination);
      this.bSfx = this._g(1, this.out); this.bAmb = this._g(1, this.out);
      this.aplicar(); this._musicaIni();
      const son = V3.REC.son; this.listo = Promise.all(Object.keys(son).map((k) => { const t = atob(son[k]), u = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) u[i] = t.charCodeAt(i); return c.decodeAudioData(u.buffer).then((b) => { this.buf[k] = b; }).catch((e) => console.warn('sonido', k, e)); })).then(() => this._ambiente());
      document.addEventListener('visibilitychange', () => { if (document.hidden) { this.ctx.suspend(); if (this.mus) this.mus.pause(); } else { this.ctx.resume(); if (this.mus && this.pieza && !this._calladaMus()) this.mus.play().catch(() => {}); } });
    },
    _g(v, d) { const g = this.ctx.createGain(); g.gain.value = v; if (d) g.connect(d); return g; },
    aplicar() { if (!this.ctx) return; const t = this.ctx.currentTime; this.out.gain.setTargetAtTime(cfg.mute ? 0 : cfg.master, t, 0.05); this.bSfx.gain.setTargetAtTime(cfg.sfx, t, 0.05); this.bAmb.gain.setTargetAtTime(cfg.amb, t, 0.1); },

    /* ---------- tocar una grabación ---------- */
    toca(n, vol, tono, dest, t) {
      const c = this.ctx, b = this.buf[n]; if (!c || !b || cfg.mute || c.state !== 'running') return null;
      const s = c.createBufferSource(), g = this._g(vol == null ? 1 : vol, dest || this.bSfx); s.buffer = b; s.playbackRate.value = tono || 1; s.connect(g); s.start(t || 0); s.onended = () => g.disconnect(); return s;
    },
    sfx(n, dest) { this.toca(n, VOL[n] || 0.5, VARIA[n] ? 0.92 + rnd() * 0.16 : 1, dest); },
    /* grabación que se repite sin corte: el archivo trae 0,15 s de más en cada punta */
    _cinta(n, dest, tono) {
      const b = this.buf[n]; if (!b) return null; const s = this.ctx.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0.1; s.loopEnd = 0.1 + V3.REC.largo[n]; s.playbackRate.value = tono || 1; s.connect(dest); s.start(0, 0.1 + rnd() * V3.REC.largo[n]); return s;
    },
    _pan3(x, y, z) {
      const c = this.ctx, p = c.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = this.ref || 80; p.rolloffFactor = 1.4; p.maxDistance = 20000;
      if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); p.connect(this.bAmb); return p;
    },
    /* grabación en un punto del mundo */
    en(x, y, z, n, vol, tono) { if (!this.ctx || cfg.mute || !this.buf[n]) return; const p = this._pan3(x, y, z), s = this.toca(n, vol, tono, p); if (s) s.addEventListener('ended', () => p.disconnect()); else p.disconnect(); },
    /* sirena de aviso de toda la ciudad (desastres) */
    sirenaCiudad(seg) { const c = this.ctx; if (!c || c.state !== 'running' || !this.buf.sir_lenta) return; const t = c.currentTime, g = this._g(0, this.bSfx), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1500; f.connect(g); const s = this._cinta('sir_lenta', f, 0.55); g.gain.linearRampToValueAtTime(0.5, t + 1.2); g.gain.setValueAtTime(0.5, t + Math.max(1.3, seg - 0.8)); g.gain.linearRampToValueAtTime(0, t + Math.max(1.4, seg) + 0.5); s.stop(t + seg + 0.7); s.onended = () => g.disconnect(); },

    /* ---------- música: piezas grabadas que cambian con la hora, con silencios entre una y otra ---------- */
    _modo() {
      const j = window.vallesol, h = this._hora; if (!j || !j.mundo) return 'menu';
      return h >= 6 && h < 10 ? 'alba' : h >= 10 && h < 17 ? 'dia' : h >= 17 && h < 21 ? 'tarde' : 'noche';
    },
    _calladaMus() { return cfg.mute || cfg.master * cfg.musica < 0.005; },
    _musicaIni() {
      const m = (this.mus = new Audio()); m.preload = 'auto'; m.volume = 0; this._vm = 0; this._base = 0; this._pausaM = performance.now() + 600;
      m.addEventListener('ended', () => { this.pieza = null; this._pausaM = performance.now() + 4000 + rnd() * 9000; this._titulo(); });
      m.addEventListener('error', () => { if (!this.pieza) return; if (this._base < BASES.length - 1) { this._base++; this._pon(this.pieza); } else { this.pieza = null; this._base = 0; this._pausaM = performance.now() + 60000; this._titulo(); } }); /* sin conexión: se reintenta al minuto */
      setInterval(() => this._musica(), 200);
    },
    _pon(q) { const m = this.mus; this.pieza = q; m.src = BASES[this._base] + q[0] + '.mp3'; m.play().catch(() => {}); this._titulo(); },
    siguiente() { this.pieza = null; this._vm = 0; this._pausaM = 0; this._musica(); },
    _musica() {
      if (document.hidden) return; const m = this.mus, modo = this._modo(), j = window.vallesol, n = performance.now();
      if (this._calladaMus()) { if (!m.paused) m.pause(); return; }
      const cambia = this.pieza && (this._modoM === 'menu') !== (modo === 'menu'); /* al entrar o salir de una ciudad se funde; dentro, cada pieza termina */
      const obj = cambia ? 0 : cfg.master * cfg.musica * (j && j.mundo && j.vel === 0 ? 0.5 : 1); this._vm += Math.max(-0.05, Math.min(0.02, obj - this._vm)); m.volume = Math.max(0, Math.min(1, this._vm));
      if (cambia && this._vm < 0.01) { m.pause(); this.pieza = null; this._pausaM = n + 800; }
      if (this.pieza) { if (m.paused && !m.ended && m.readyState > 2) m.play().catch(() => {}); return; }
      if (n < this._pausaM) return; const L = PIEZAS[modo], P = L.length > 1 ? L.filter((q) => q[0] !== this._ult) : L, q = pick(P); this._ult = q[0]; this._modoM = modo; this._vm = 0; this._pon(q);
    },
    _titulo() { const e = $('audioPieza'); if (e) e.textContent = this.pieza ? '♪ ' + this.pieza[1] + ' · ' + this.pieza[2] : '♪ …'; },

    /* ---------- ambiente ---------- */
    _ambiente() {
      const fijo = (n, tono) => { const g = this._g(0, this.bAmb); this._cinta(n, g, tono); return g; }, en = (n) => { const p = this._pan3(0, 0, 0), g = this._g(0, p); this._cinta(n, g); return { p, g }; };
      this.F = { viento: fijo('viento'), ciudad: fijo('ciudad'), lluvia: fijo('lluvia'), grillos: fijo('grillos'), pajaros: fijo('pajaros') };
      this.E = { agua: en('agua'), obra: en('obra'), fuego: en('fuego') };
      for (let i = 0; i < 8; i++) { const p = this._pan3(0, 0, 0), g = this._g(0, p), mg = this._g(0.3, g), rg = this._g(0.5, g); this.voz.push({ p, g, mg, rg, m: this._cinta('motor', mg, 0.9 + rnd() * 0.25), r: this._cinta('rodar', rg, 0.9 + rnd() * 0.2), car: null }); }
      this.sir = []; for (let i = 0; i < 3; i++) { const p = this._pan3(0, 0, 0); this.sir.push({ p, g: this._g(0, p), s: null, m: null }); }
      this._bucle(); setInterval(() => this._lento(), 400);
    },
    _setPos(p, x, y, z) { const t = this.ctx.currentTime; if (p.positionX) { p.positionX.setTargetAtTime(x, t, 0.05); p.positionY.setTargetAtTime(y, t, 0.05); p.positionZ.setTargetAtTime(z, t, 0.05); } else p.setPosition(x, y, z); },
    _bucle() {
      requestAnimationFrame(() => this._bucle()); const c = this.ctx; if (!c || c.state !== 'running') return;
      const j = window.vallesol, L = c.listener;
      if (!j || !j.mundo || j.cargando || !j.cam) { this._nada(); return; }
      const cam = j.cam; cam.updateMatrixWorld(); const e = cam.matrixWorld.elements, p = cam.position, t = c.currentTime;
      const fx = -e[8], fy = -e[9], fz = -e[10], ux = e[4], uy = e[5], uz = e[6];
      if (L.positionX) { L.positionX.setValueAtTime(p.x, t); L.positionY.setValueAtTime(p.y, t); L.positionZ.setValueAtTime(p.z, t); L.forwardX.setValueAtTime(fx, t); L.forwardY.setValueAtTime(fy, t); L.forwardZ.setValueAtTime(fz, t); L.upX.setValueAtTime(ux, t); L.upY.setValueAtTime(uy, t); L.upZ.setValueAtTime(uz, t); }
      else { L.setPosition(p.x, p.y, p.z); L.setOrientation(fx, fy, fz, ux, uy, uz); }
      this.ref = Math.max(60, j.camDist * 0.55); this.cam = { x: j.camTarget.x, z: j.camTarget.z, d: j.camDist };
      /* autos cercanos al punto que miras */
      const cars = j.trafico && j.trafico.cars ? j.trafico.cars : [], tx = j.camTarget.x, tz = j.camTarget.z, R = Math.max(120, Math.min(420, j.camDist * 0.7)), R2 = R * R;
      this._cT = (this._cT || 0) + 1; if (this._cT % 10 === 1) {
        const cand = []; for (const k of cars) { const dx = k.x - tx, dz = k.z - tz, d2 = dx * dx + dz * dz; if (d2 < R2) cand.push([d2, k]); } cand.sort((a, b) => a[0] - b[0]);
        const sel = cand.slice(0, 8).map((q) => q[1]), usados = new Set();
        for (const v of this.voz) if (v.car && sel.includes(v.car) && !v.car.dead) usados.add(v.car); else v.car = null;
        for (const k of sel) if (!usados.has(k)) { const v = this.voz.find((q) => !q.car); if (v) { v.car = k; usados.add(k); } }
      }
      this._sirenas(j, tx, tz, t);
      for (const v of this.voz) {
        const k = v.car; if (!k || k.dead) { v.g.gain.setTargetAtTime(0, t, 0.15); v.car = null; continue; }
        this._setPos(v.p, k.x, (k.y || 0) + 1, k.z); const sp = Math.min(1, (k.v || 0) / 14);
        v.m.playbackRate.setTargetAtTime(0.75 + sp * 0.7, t, 0.15); v.r.playbackRate.setTargetAtTime(0.8 + sp * 0.4, t, 0.15); v.g.gain.setTargetAtTime(0.35 + sp * 0.75, t, 0.15); v.rg.gain.setTargetAtTime(sp * 0.9, t, 0.15);
      }
    },
    _sirenas(j, tx, tz, t) {
      const ms = j.vida && j.vel !== 0 ? j.vida.movs.filter((m) => m.sirena && m.dir > 0 && m.wait <= 0).map((m) => [Math.hypot(m.mesh.position.x - tx, m.mesh.position.z - tz), m]).filter((q) => q[0] < 700).sort((a, b) => a[0] - b[0]).slice(0, 3).map((q) => q[1]) : [];
      for (const v of this.sir) if (v.m && !ms.includes(v.m)) { v.m = null; v.g.gain.setTargetAtTime(0, t, 0.12); if (v.s) { v.s.stop(t + 0.8); v.s = null; } }
      for (const m of ms) if (!this.sir.some((v) => v.m === m)) { const v = this.sir.find((q) => !q.m); if (v) { const [n, r] = this.tonoSirena(m.mesh.userData.veh.id); v.m = m; v.s = this._cinta(n, v.g, r * (0.98 + rnd() * 0.04)); } }
      for (const v of this.sir) if (v.m) { const q = v.m.mesh.position; this._setPos(v.p, q.x, q.y + 2, q.z); v.g.gain.setTargetAtTime(0.7, t, 0.15); }
    },
    tonoSirena(id) { return id === 'ambulancia' ? ['sir_media', 1.12] : id === 'bomberos' ? ['sir_lenta', 0.72] : ['sir_rapida', 0.8]; },
    _nada() { if (!this.F) return; const t = this.ctx.currentTime; for (const v of this.sir) { v.g.gain.setTargetAtTime(0, t, 0.1); if (v.s) { v.s.stop(t + 0.8); v.s = null; } v.m = null; } for (const v of this.voz) { v.g.gain.setTargetAtTime(0, t, 0.1); v.car = null; } for (const k in this.F) this.F[k].gain.setTargetAtTime(0, t, 0.3); for (const k in this.E) this.E[k].g.gain.setTargetAtTime(0, t, 0.2); },
    /* tareas de 0,4 s: agua, obras, incendios, pájaros, truenos, bocinas y volúmenes */
    _lento() {
      const c = this.ctx, j = window.vallesol; if (!c || c.state !== 'running' || !j || !j.mundo || j.cargando) return;
      const t = c.currentTime; this._hora = j.hora; const cd = j.camDist, tx = j.camTarget.x, tz = j.camTarget.z, WL = V3.CFG.WL, dia = Math.max(0, Math.min(1, V3.Cal.sol(j).el)), F = this.F, E = this.E, va = (g, v, s) => g.gain.setTargetAtTime(v, t, s || 0.8);
      const llueve = !!(j.ambiente && j.ambiente.clima === 2), cerca = Math.max(0, Math.min(1, 1.25 - cd / 700)), lejos = Math.max(0, Math.min(1, cd / 1400)), pop = j.sim ? j.sim.pop : 0;
      /* agua: fracción y centro de los puntos bajo el nivel del mar alrededor de la mirada */
      const R = Math.max(80, Math.min(520, cd * 0.8)); let n = 0, sx = 0, sz = 0;
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const x = tx + a * R / 2, z = tz + b * R / 2; if (j.mundo.heightAt(x, z) < WL) { n++; sx += x; sz += z; } }
      if (n) { this._setPos(E.agua.p, sx / n, WL, sz / n); E.agua.p.refDistance = Math.max(80, R * 0.6); }
      va(E.agua.g, n ? Math.min(1.3, 0.3 + n / 16) * Math.max(0.25, Math.min(1, 700 / (cd + 200))) : 0, 0.5);
      va(F.ciudad, Math.min(0.75, pop / 16000 + 0.03) * (0.35 + lejos * 0.8)); va(F.viento, 0.06 + lejos * 0.4 + (llueve ? 0.15 : 0)); va(F.lluvia, llueve ? 0.75 : 0, 1.2);
      va(F.grillos, dia < 0.1 && !llueve ? 0.4 * cerca : 0, 1.5); va(F.pajaros, dia > 0.12 && !llueve && !(j.ambiente && j.ambiente.clima === 5) ? 0.6 * cerca : 0, 1.5);
      if (llueve && rnd() < 0.012) this.toca('trueno', 0.35 + rnd() * 0.4, 0.75 + rnd() * 0.4, this.bAmb);
      /* obra más cercana: el rumor del sitio y golpes sueltos en las de alrededor */
      const mas = (it, x, z) => { let m = null, dm = Math.max(220, cd * 1.1); for (const l of it) { const d = Math.hypot(l.cx - x, l.cz - z); if (d < dm) { dm = d; m = l; } } return m; };
      const ob = j.edificios && j.edificios.obras && cd < 1100 && j.vel !== 0 ? [...j.edificios.obras.keys()] : [], o1 = mas(ob, tx, tz); if (o1) this._setPos(E.obra.p, o1.cx, (o1.y0 || 0) + 4, o1.cz); va(E.obra.g, o1 ? 0.9 : 0, 0.6);
      if (o1 && rnd() < 0.3) { const l = pick(ob); if (Math.hypot(l.cx - tx, l.cz - tz) < Math.max(200, cd * 1.1)) { const r = rnd(); this.en(l.cx, (l.y0 || 0) + 4, l.cz, r < 0.4 ? 'martillo1' : r < 0.75 ? 'martillo2' : r < 0.92 ? 'herr' : 'caida', 0.5, 0.9 + rnd() * 0.2); } }
      const fu = j.vida && j.vida.fuegos ? mas([...j.vida.fuegos].filter((l) => l.fuego), tx, tz) : null; if (fu) this._setPos(E.fuego.p, fu.cx, (fu.y0 || 0) + 5, fu.cz); va(E.fuego.g, fu ? 1.6 : 0, 0.5);
      if (j.trafico && j.trafico.cars && rnd() < 0.1 && cd < 600) { const lent = j.trafico.cars.filter((k) => k.v < 0.4 && Math.hypot(k.x - tx, k.z - tz) < 300); if (lent.length > 3) { const k = pick(lent); this.en(k.x, k.y + 1, k.z, 'bocina', 0.3, 0.85 + rnd() * 0.3); } }
    },
    /* nivel RMS del master (para pruebas) */
    rms() { if (!this.an) return 0; const d = new Float32Array(this.an.fftSize); this.an.getFloatTimeDomainData(d); let s = 0; for (const v of d) s += v * v; return Math.sqrt(s / d.length); },

    /* ---------- botón y panel de volumen ---------- */
    ui() {
      const bar = $('barraSup'); if (!bar || $('audioBtn')) return;
      const b = document.createElement('button'); b.id = 'audioBtn'; b.title = 'Sonido y música (M = silenciar)'; b.style.cssText = 'background:none;border:1px solid transparent;color:#cfe3e8;border-radius:8px;cursor:pointer;font-size:14px;padding:0 5px';
      const ref = $('ayudaBtn'); bar.insertBefore(b, ref || null);
      const pan = document.createElement('div'); pan.id = 'audioPanel'; pan.className = 'oculto'; document.body.appendChild(pan);
      const fil = (k, t) => `<label>${t}<input type="range" min="0" max="1" step="0.01" data-k="${k}" value="${cfg[k]}"></label>`;
      pan.innerHTML = `<h4>Sonido</h4>${fil('master', 'General')}${fil('musica', 'Música')}${fil('sfx', 'Efectos')}${fil('amb', 'Ambiente 3D')}<p id="audioPieza"></p><button id="audioSig">Cambiar de canción</button><button id="audioMute"></button><small>Los autos, las obras, el agua y los pájaros suenan más fuerte cuando acercas la cámara.</small>`;
      const ic = () => { b.textContent = cfg.mute || cfg.master === 0 ? '🔇' : '🔊'; $('audioMute').textContent = cfg.mute ? 'Activar sonido' : 'Silenciar todo'; };
      b.onclick = () => { this.iniciar(); pan.classList.toggle('oculto'); };
      pan.addEventListener('input', (e) => { const k = e.target.dataset.k; if (k) { cfg[k] = +e.target.value; this.guardar(); this.aplicar(); ic(); } });
      $('audioMute').onclick = () => { cfg.mute = !cfg.mute; this.guardar(); this.aplicar(); ic(); };
      $('audioSig').onclick = () => { this.iniciar(); this.siguiente(); }; this.icono = ic; ic(); this._titulo();
      addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'm' && !e.ctrlKey && !e.metaKey && !/INPUT|SELECT|TEXTAREA/.test((e.target || {}).tagName || '')) { cfg.mute = !cfg.mute; this.guardar(); this.aplicar(); ic(); const j = window.vallesol; if (j && j.aviso) j.aviso(cfg.mute ? 'Sonido silenciado' : 'Sonido activado'); } });
      document.addEventListener('pointerdown', (e) => { if (!pan.classList.contains('oculto') && !e.target.closest('#audioPanel,#audioBtn')) pan.classList.add('oculto'); }, true);
    },
  });

  /* gesto inicial + clics de interfaz */
  const gesto = () => { A.iniciar(); };
  addEventListener('pointerdown', gesto, true); addEventListener('keydown', gesto, true);
  document.addEventListener('click', (e) => {
    if (!A.ctx) return; const t = e.target.closest && e.target.closest('.cir,.tile,.btn,.item,#velBtns button,#barraSup button,#nivelVia button,.x,#menuBtn');
    if (!t || t.id === 'audioBtn') return;
    if (t.matches('#velBtns button')) { A.sfx(+t.dataset.v === 0 ? 'pausa' : 'play'); return; }
    if (t.matches('.tile.off')) { A.sfx('error'); return; }
    A.sfx(t.matches('.cir') ? 'abrir' : t.matches('.tile') ? 'herramienta' : 'clic');
  }, true);
  /* eventos del juego */
  let tZ = 0, tT = 0, tF = 0;
  Ev.on('via', () => A.sfx('via'));
  Ev.on('servicio', () => A.sfx('servicio'));
  Ev.on('lote', () => { const n = performance.now(); if (n - tZ > 140) { tZ = n; A.sfx('zona'); } });
  Ev.on('tool:terreno', () => { const n = performance.now(); if (n - tT > 160) { tT = n; A.sfx('terreno'); } });
  Ev.on('tool:flora', () => { const n = performance.now(); if (n - tF > 140) { tF = n; A.sfx('flora'); } });
  Ev.on('tool:demoler', () => { const n = performance.now(); if (n - tZ > 200) { tZ = n; A.sfx('demoler'); } });
  Ev.on('tool:destruir', () => { const n = performance.now(); if (n - tZ > 200) { tZ = n; A.sfx('demoler'); } });
  Ev.on('aviso', (t) => { if (typeof t === 'string' && /^(No |Falta|Choca|Terreno sin|Solo se|Sin |Nada que)/i.test(t)) A.sfx('error'); else if (typeof t === 'string' && /Dinero|insuficiente/i.test(t)) A.sfx('error'); });
  /* obra terminada: pequeño campanilleo (se vigila el tamaño del mapa de obras) */
  let prevO = 0, tO = 0; setInterval(() => { const j = window.vallesol; const o = j && j.edificios && j.edificios.obras ? j.edificios.obras.size : 0; if (o < prevO && performance.now() - tO > 1200 && j && j.cam) { tO = performance.now(); A.sfx('listo'); } prevO = o; }, 500);
  const arrancarUI = () => { const f = () => { if ($('barraSup')) A.ui(); else setTimeout(f, 300); }; f(); };
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', arrancarUI); else arrancarUI();
})();
