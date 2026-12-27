/* Vallesol v3 — audio 3D por código (Web Audio, sin archivos): música generativa que cambia con la hora y el tamaño de la ciudad,
   efectos de interfaz y de construcción, y ambiente posicional (autos, obras, agua, pájaros, grillos, lluvia, viento) anclado a la
   cámara: lo que está a tu izquierda suena a la izquierda y todo se apaga al alejar el zoom. Controles en el botón 🔊 de la barra. */
(function () {
  'use strict';
  const V3 = window.V3, Ev = V3.Ev, $ = (id) => document.getElementById(id);
  const AC = window.AudioContext || window.webkitAudioContext;
  const LS = 'vs3_audio';
  const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
  const rnd = Math.random, pick = (a) => a[(rnd() * a.length) | 0];
  const cfg = Object.assign({ master: 0.8, musica: 0.55, sfx: 0.8, amb: 0.8, mute: false }, (() => { try { return JSON.parse(localStorage.getItem(LS) || '{}'); } catch (e) { return {}; } })());

  const A = (V3.Audio = {
    ctx: null, cfg, ok: !!AC, voz: [], _hora: 14, nivel: 0,
    guardar() { try { localStorage.setItem(LS, JSON.stringify(cfg)); } catch (e) {} },
    /* el navegador solo permite audio tras un gesto: se crea todo en el primer clic o tecla */
    iniciar() {
      if (!this.ok || this.ctx) { if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); return; }
      let c; try { c = this.ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { this.ok = false; return; }
      const mk = (v) => { const g = c.createGain(); g.gain.value = v; return g; };
      this.out = mk(1); const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.01; comp.release.value = 0.25;
      this.an = c.createAnalyser(); this.an.fftSize = 512;
      this.out.connect(comp); comp.connect(this.an); this.an.connect(c.destination);
      this.bMus = mk(1); this.bSfx = mk(1); this.bAmb = mk(1);
      this.mFilt = c.createBiquadFilter(); this.mFilt.type = 'lowpass'; this.mFilt.frequency.value = 18000; this.bMus.connect(this.mFilt);
      this.rev = c.createConvolver(); this.rev.buffer = this._impulso(2.6, 2.4); this.revG = mk(0.5); this.mFilt.connect(this.revG); this.revG.connect(this.rev); this.rev.connect(this.out); this.mFilt.connect(this.out);
      this.bSfx.connect(this.out); this.bAmb.connect(this.out); const sr = c.createGain(); sr.gain.value = 0.18; this.bSfx.connect(sr); sr.connect(this.rev);
      /* ruido blanco y marrón en bucle */
      const n = c.sampleRate * 3, bw = c.createBuffer(1, n, c.sampleRate), bb = c.createBuffer(1, n, c.sampleRate), w = bw.getChannelData(0), b = bb.getChannelData(0); let l = 0;
      for (let i = 0; i < n; i++) { const r = rnd() * 2 - 1; w[i] = r; l = (l + 0.02 * r) / 1.02; b[i] = l * 3.5; }
      this.bufB = bw; this.bufM = bb;
      this.aplicar(); this._ambiente(); this._musicaIni();
      document.addEventListener('visibilitychange', () => { if (!this.ctx) return; if (document.hidden) this.ctx.suspend(); else this.ctx.resume(); });
    },
    aplicar() {
      if (!this.ctx) return; const t = this.ctx.currentTime, m = cfg.mute ? 0 : cfg.master;
      this.out.gain.setTargetAtTime(m, t, 0.05); this.bMus.gain.setTargetAtTime(cfg.musica * 0.55, t, 0.1); this.bSfx.gain.setTargetAtTime(cfg.sfx, t, 0.05); this.bAmb.gain.setTargetAtTime(cfg.amb, t, 0.1);
    },
    _impulso(seg, caida) {
      const c = this.ctx, n = (c.sampleRate * seg) | 0, buf = c.createBuffer(2, n, c.sampleRate);
      for (let ch = 0; ch < 2; ch++) { const d = buf.getChannelData(ch); for (let i = 0; i < n; i++) d[i] = (rnd() * 2 - 1) * Math.pow(1 - i / n, caida); }
      return buf;
    },
    _ruido(marron, dest) { const s = this.ctx.createBufferSource(); s.buffer = marron ? this.bufM : this.bufB; s.loop = true; s.loopStart = rnd() * 1.5; s.start(0, rnd() * 2); s.connect(dest); return s; },

    /* ---------- efectos de interfaz y construcción (no posicionales) ---------- */
    _env(dest, t, a, d, pico, f0, tipo, f1) {
      const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = tipo || 'sine'; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + a + d);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pico, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); o.connect(g); g.connect(dest); o.start(t); o.stop(t + a + d + 0.05); return o;
    },
    _rafaga(dest, t, dur, tipoF, f0, f1, pico, q) {
      const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.bufB; f.type = tipoF; f.Q.value = q || 0.8; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(pico, t + Math.min(0.02, dur / 3)); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); s.connect(f); f.connect(g); g.connect(dest); s.start(t, rnd() * 2); s.stop(t + dur + 0.05);
    },
    sfx(n, dest) {
      if (!this.ctx || cfg.mute) return; const c = this.ctx, t = c.currentTime + 0.005, d = dest || this.bSfx;
      switch (n) {
        case 'clic': this._env(d, t, 0.002, 0.07, 0.18, 880, 'triangle', 620); break;
        case 'abrir': this._env(d, t, 0.004, 0.12, 0.15, 520, 'triangle', 780); break;
        case 'herramienta': this._env(d, t, 0.003, 0.09, 0.16, 660, 'square', 990); this._env(d, t + 0.05, 0.003, 0.1, 0.1, 990, 'sine'); break;
        case 'via': this._rafaga(d, t, 0.18, 'lowpass', 900, 200, 0.5); this._env(d, t, 0.002, 0.14, 0.35, 120, 'sine', 55); break;
        case 'zona': this._rafaga(d, t, 0.12, 'bandpass', 2200, 1200, 0.12, 2); break;
        case 'servicio': this._env(d, t, 0.002, 0.25, 0.4, 90, 'sine', 45); [523, 659, 784].forEach((f, i) => this._env(d, t + 0.06 + i * 0.07, 0.004, 0.5, 0.14, f, 'triangle')); break;
        case 'demoler': this._rafaga(d, t, 0.7, 'lowpass', 1800, 140, 0.9); this._env(d, t, 0.003, 0.5, 0.5, 70, 'sine', 32); for (let i = 0; i < 4; i++) this._rafaga(d, t + 0.1 + i * 0.09 + rnd() * 0.05, 0.08, 'highpass', 1400, 0, 0.18); break;
        case 'terreno': this._rafaga(d, t, 0.25, 'lowpass', 600, 250, 0.35); break;
        case 'flora': this._rafaga(d, t, 0.22, 'bandpass', 3000, 5200, 0.14, 1.2); break;
        case 'listo': [659, 784, 988].forEach((f, i) => this._env(d, t + i * 0.08, 0.004, 0.45, 0.12, f, 'sine')); break;
        case 'error': this._env(d, t, 0.005, 0.2, 0.16, 150, 'sawtooth', 110); break;
        case 'paso': [523, 659, 784, 1047].forEach((f, i) => this._env(d, t + i * 0.07, 0.004, 0.55, 0.13, f, 'triangle')); break;
        case 'fin': [523, 659, 784, 1047, 1319].forEach((f, i) => this._env(d, t + i * 0.12, 0.005, 1.1, 0.14, f, 'triangle')); break;
        case 'alerta': this._env(d, t, 0.004, 0.14, 0.14, 740, 'square'); this._env(d, t + 0.18, 0.004, 0.16, 0.14, 560, 'square'); break;
        case 'moneda': this._env(d, t, 0.002, 0.12, 0.12, 1318, 'square'); this._env(d, t + 0.07, 0.002, 0.3, 0.12, 1760, 'square'); break;
        case 'pausa': this._env(d, t, 0.003, 0.18, 0.14, 440, 'triangle', 220); break;
        case 'play': this._env(d, t, 0.003, 0.18, 0.14, 330, 'triangle', 660); break;
      }
    },
    /* efecto puntual en una posición del mundo (panner 3D propio) */
    _pan3(x, y, z) {
      const c = this.ctx, p = c.createPanner(); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = this.ref || 80; p.rolloffFactor = 1.4; p.maxDistance = 20000;
      if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z); p.connect(this.bAmb); return p;
    },
    en3d(x, y, z, fn) { if (!this.ctx || cfg.mute) return; const p = this._pan3(x, y, z); fn(p, this.ctx.currentTime + 0.005); setTimeout(() => { try { p.disconnect(); } catch (e) {} }, 3500); },

    /* ---------- música generativa ---------- */
    _musicaIni() {
      this.compas = 0; this.tProx = this.ctx.currentTime + 0.4; this.prog = 0; this.pasoM = 0;
      setInterval(() => this._musica(), 240);
    },
    _modo() {
      const j = window.vallesol, h = this._hora; if (!j || !j.mundo) return 'menu';
      return h >= 6 && h < 10 ? 'alba' : h >= 10 && h < 17 ? 'dia' : h >= 17 && h < 21 ? 'tarde' : 'noche';
    },
    _musica() {
      const c = this.ctx; if (!c || c.state !== 'running') return;
      const m = this._modo(), j = window.vallesol, pop = j && j.sim ? j.sim.pop : 0, vel = j && j.vel === 0 ? 0 : 1;
      const progs = { menu: [[0, 4, 7, 11], [5, 9, 12, 16], [2, 5, 9, 12], [7, 11, 14, 17]], dia: [[0, 4, 7, 12], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 19]], alba: [[0, 4, 7, 11], [7, 11, 14, 18], [9, 12, 16, 19], [4, 7, 11, 14]], tarde: [[9, 12, 16, 19], [5, 9, 12, 16], [0, 4, 7, 11], [7, 11, 14, 17]], noche: [[9, 12, 16], [5, 9, 12], [2, 5, 9], [4, 7, 11]] };
      const raiz = { menu: 48, dia: 48, alba: 50, tarde: 46, noche: 45 }[m], bpm = { menu: 62, dia: 78, alba: 66, tarde: 70, noche: 54 }[m] + Math.min(14, pop / 3000), beat = 60 / bpm, compas = beat * 4;
      /* filtro: en pausa o con el menú abierto la música se vuelve sorda */
      this.mFilt.frequency.setTargetAtTime(vel ? 16000 : 900, c.currentTime, 0.4);
      if (this.tProx < c.currentTime) this.tProx = c.currentTime + 0.2;
      while (this.tProx < c.currentTime + 1.2) {
        const t = this.tProx, ac = progs[m][this.prog % 4]; this.prog++;
        /* colchón: 3-4 notas con ataque lento */
        ac.forEach((n, i) => this._pad(hz(raiz + n - (i === 0 ? 12 : 0)), t + i * 0.05, compas * 1.15, m === 'noche' ? 0.07 : 0.09));
        /* arpegio / melodía en escala pentatónica, más densa según la población */
        const esc = [0, 2, 4, 7, 9], dens = m === 'noche' ? 0.35 : 0.5 + Math.min(0.3, pop / 20000);
        let nota = 12 + pick(esc);
        for (let k = 0; k < 8; k++) if (rnd() < dens) { nota = Math.max(0, Math.min(24, nota + pick([-5, -2, -2, 0, 2, 2, 4, 5]))); const n = ac[(rnd() * ac.length) | 0] % 12; const q = rnd() < 0.5 ? esc[(rnd() * 5) | 0] : n; this._pluck(hz(raiz + 12 + q + (rnd() < 0.35 ? 12 : 0)), t + k * beat * 0.5 + (rnd() * 0.03), m === 'noche' ? 0.07 : 0.1); }
        if (m !== 'noche' && rnd() < 0.3) this._campana(hz(raiz + 24 + pick(esc)), t + beat * 2 + rnd() * beat);
        this.tProx += compas;
      }
    },
    _pad(f, t, dur, vol) {
      const c = this.ctx, g = c.createGain(), fl = c.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 1400; g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + dur);
      for (const det of [-6, 6]) { const o = c.createOscillator(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = det; o.connect(fl); o.start(t); o.stop(t + dur + 0.1); }
      const o2 = c.createOscillator(); o2.type = 'sine'; o2.frequency.value = f / 2; o2.connect(fl); o2.start(t); o2.stop(t + dur + 0.1); fl.connect(g); g.connect(this.bMus);
    },
    _pluck(f, t, vol) {
      const c = this.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), pn = c.createStereoPanner ? c.createStereoPanner() : null;
      o.type = 'triangle'; o.frequency.value = f; o2.type = 'sine'; o2.frequency.value = f * 2; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      o.connect(g); const g2 = c.createGain(); g2.gain.value = 0.25; o2.connect(g2); g2.connect(g); if (pn) { pn.pan.value = rnd() * 1.2 - 0.6; g.connect(pn); pn.connect(this.bMus); } else g.connect(this.bMus); o.start(t); o2.start(t); o.stop(t + 1.7); o2.stop(t + 1.7);
    },
    _campana(f, t) {
      const c = this.ctx, g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.045, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 3.2); g.connect(this.bMus);
      for (const [r, v] of [[1, 1], [2.76, 0.4], [5.4, 0.2]]) { const o = c.createOscillator(), gg = c.createGain(); o.frequency.value = f * r; gg.gain.value = v; o.connect(gg); gg.connect(g); o.start(t); o.stop(t + 3.3); }
    },

    /* ---------- ambiente posicional ---------- */
    _ambiente() {
      const c = this.ctx, mk = (v) => { const g = c.createGain(); g.gain.value = v; return g; };
      /* viento y rumor de ciudad: globales */
      this.vtoG = mk(0); const vf = c.createBiquadFilter(); vf.type = 'bandpass'; vf.frequency.value = 420; vf.Q.value = 0.5; this._ruido(true, vf); vf.connect(this.vtoG); this.vtoG.connect(this.bAmb);
      const lf = c.createOscillator(), lg = mk(160); lf.frequency.value = 0.11; lf.connect(lg); lg.connect(vf.frequency); lf.start();
      this.ciudG = mk(0); const cf = c.createBiquadFilter(); cf.type = 'lowpass'; cf.frequency.value = 380; this._ruido(true, cf); cf.connect(this.ciudG); this.ciudG.connect(this.bAmb);
      /* lluvia */
      this.llG = mk(0); const lh = c.createBiquadFilter(); lh.type = 'highpass'; lh.frequency.value = 1500; this._ruido(false, lh); lh.connect(this.llG); this.llG.connect(this.bAmb);
      /* grillos de noche */
      this.grG = mk(0); const go = c.createOscillator(); go.frequency.value = 4300; const gm = mk(0), mo = c.createOscillator(), mg = mk(0.5); mo.type = 'square'; mo.frequency.value = 13; mo.connect(mg); mg.connect(gm.gain); go.connect(gm); gm.connect(this.grG); this.grG.connect(this.bAmb); go.start(); mo.start();
      const go2 = c.createOscillator(); go2.frequency.value = 5100; const gm2 = mk(0), mo2 = c.createOscillator(), mg2 = mk(0.5); mo2.type = 'square'; mo2.frequency.value = 9; mo2.connect(mg2); mg2.connect(gm2.gain); go2.connect(gm2); gm2.connect(this.grG); go2.start(); mo2.start();
      /* agua posicional */
      this.agP = this._pan3(0, 0, 0); this.agG = mk(0); const af = c.createBiquadFilter(); af.type = 'lowpass'; af.frequency.value = 700; this._ruido(true, af); af.connect(this.agG); this.agG.connect(this.agP);
      const al = c.createOscillator(), alg = mk(0.35); al.frequency.value = 0.13; al.connect(alg); alg.connect(this.agG.gain); al.start();
      /* autos: 8 voces posicionales (motor grave + rodadura) */
      for (let i = 0; i < 8; i++) {
        const p = this._pan3(0, 0, 0), g = mk(0), o = c.createOscillator(), of = c.createBiquadFilter(), og = mk(0.5), nf = c.createBiquadFilter(), ng = mk(0.5);
        o.type = 'sawtooth'; o.frequency.value = 60; of.type = 'lowpass'; of.frequency.value = 260; o.connect(of); of.connect(og); og.connect(g);
        nf.type = 'bandpass'; nf.frequency.value = 500; nf.Q.value = 0.6; this._ruido(false, nf); nf.connect(ng); ng.connect(g); g.connect(p); o.start();
        this.voz.push({ p, g, o, ng, id: null, car: null });
      }
      /* sirenas: 3 voces posicionales; cada servicio tiene su tono */
      this.sir = []; for (let i = 0; i < 3; i++) { const p = this._pan3(0, 0, 0), g = mk(0), o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), g2 = mk(0.35); o.type = 'triangle'; o2.type = 'square'; f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.8; o.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(p); o.start(); o2.start(); this.sir.push({ p, g, o, o2, m: null }); }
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
        v.o.frequency.setTargetAtTime(48 + sp * 55, t, 0.1); v.g.gain.setTargetAtTime(0.1 + sp * 0.5, t, 0.15); v.ng.gain.setTargetAtTime(0.1 + sp * 0.9, t, 0.15);
      }
    },
    _sirenas(j, tx, tz, t) {
      const ms = j.vida && j.vel !== 0 ? j.vida.movs.filter((m) => m.sirena && m.dir > 0 && m.wait <= 0).map((m) => [Math.hypot(m.mesh.position.x - tx, m.mesh.position.z - tz), m]).filter((q) => q[0] < 700).sort((a, b) => a[0] - b[0]).slice(0, 3).map((q) => q[1]) : [];
      for (const v of this.sir) if (v.m && !ms.includes(v.m)) v.m = null; for (const m of ms) if (!this.sir.some((v) => v.m === m)) { const v = this.sir.find((q) => !q.m); if (v) v.m = m; }
      for (const v of this.sir) { const m = v.m; if (!m) { v.g.gain.setTargetAtTime(0, t, 0.12); continue; } const q = m.mesh.position, id = m.mesh.userData.veh.id, s = t + (m.ph || 0) * 5; this._setPos(v.p, q.x, q.y + 2, q.z);
        const f = id === 'ambulancia' ? (s % 1.1 < 0.55 ? 960 : 720) : id === 'bomberos' ? 430 + 330 * (0.5 - 0.5 * Math.cos(s * 1.35)) : 620 + 760 * (0.5 - 0.5 * Math.cos(s * 2.1)); v.o.frequency.setTargetAtTime(f, t, 0.02); v.o2.frequency.setTargetAtTime(f * 1.005, t, 0.02); v.g.gain.setTargetAtTime(0.22, t, 0.15); }
    },
    _nada() { if (!this.ctx) return; const t = this.ctx.currentTime; for (const v of this.sir || []) { v.g.gain.setTargetAtTime(0, t, 0.1); v.m = null; } for (const v of this.voz) { v.g.gain.setTargetAtTime(0, t, 0.1); v.car = null; } if (this.agG) this.agG.gain.setTargetAtTime(0, t, 0.2); if (this.ciudG) { this.ciudG.gain.setTargetAtTime(0, t, 0.3); this.vtoG.gain.setTargetAtTime(0.05, t, 0.3); this.llG.gain.setTargetAtTime(0, t, 0.3); this.grG.gain.setTargetAtTime(0, t, 0.3); } },
    /* tareas de 0,4 s: agua, obras, pájaros, bocinas, volúmenes globales */
    _lento() {
      const c = this.ctx, j = window.vallesol; if (!c || c.state !== 'running' || !j || !j.mundo || j.cargando) return;
      const t = c.currentTime; this._hora = j.hora; const cd = j.camDist, tx = j.camTarget.x, tz = j.camTarget.z, WL = V3.CFG.WL, dia = Math.max(0, Math.min(1, Math.sin((j.hora - 6) / 12 * Math.PI)));
      /* agua: fracción y centroide de celdas bajo el nivel del mar alrededor de la mirada */
      const R = Math.max(80, Math.min(520, cd * 0.8)); let n = 0, sx = 0, sz = 0;
      for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) { const x = tx + a * R / 2, z = tz + b * R / 2; if (j.mundo.heightAt(x, z) < WL) { n++; sx += x; sz += z; } }
      if (n) { this._setPos(this.agP, sx / n, WL, sz / n); this.agP.refDistance = Math.max(80, R * 0.6); }
      const alt = Math.max(0.25, Math.min(1, 700 / (cd + 200)));
      this.agG.gain.setTargetAtTime(n ? Math.min(0.9, 0.15 + n / 25) * alt : 0, t, 0.5);
      const pop = j.sim ? j.sim.pop : 0, lejos = Math.max(0, Math.min(1, cd / 1400));
      this.ciudG.gain.setTargetAtTime(Math.min(0.55, pop / 20000 + 0.04) * (0.25 + lejos * 0.9), t, 0.8);
      this.vtoG.gain.setTargetAtTime(0.04 + lejos * 0.22 + (j.ambiente && j.ambiente.clima === 2 ? 0.1 : 0), t, 0.8);
      this.llG.gain.setTargetAtTime(j.ambiente && j.ambiente.clima === 2 ? 0.2 : 0, t, 1.2);
      this.grG.gain.setTargetAtTime(dia < 0.1 && cd < 900 ? 0.014 : 0, t, 1.5);
      /* obras: golpes de martillo y sierra en las obras más cercanas */
      const obras = j.edificios && j.edificios.obras ? [...j.edificios.obras.keys()] : [];
      if (obras.length && cd < 1100) {
        const cer = obras.map((l) => [Math.hypot(l.cx - tx, l.cz - tz), l]).sort((a, b) => a[0] - b[0]).slice(0, 4);
        for (const [d, l] of cer) if (d < Math.max(200, cd * 1.1) && rnd() < 0.55 && !(j.vel === 0)) this._obra(l.cx, (l.y0 || 0) + 4, l.cz);
      }
      /* pájaros de día, cerca del suelo */
      if (dia > 0.2 && cd < 700 && rnd() < 0.3 && !(j.ambiente && j.ambiente.clima === 2)) { const a = rnd() * 6.28, r = 20 + rnd() * cd * 0.5; this._pajaro(tx + Math.cos(a) * r, (j.mundo.heightAt(tx, tz) || 0) + 14, tz + Math.sin(a) * r); }
      /* bocinas en atascos */
      if (j.trafico && j.trafico.cars && rnd() < 0.12 && cd < 600) { const lent = j.trafico.cars.filter((k) => k.v < 0.4 && Math.hypot(k.x - tx, k.z - tz) < 300); if (lent.length > 3) { const k = pick(lent); this.en3d(k.x, k.y + 1, k.z, (p, t0) => this._env(p, t0, 0.01, 0.35, 0.16, rnd() < 0.5 ? 420 : 350, 'square')); } }
    },
    _obra(x, y, z) {
      const r = rnd();
      this.en3d(x, y, z, (p, t) => {
        if (r < 0.55) { this._env(p, t, 0.001, 0.09, 0.4, 900, 'square', 500); this._rafaga(p, t, 0.05, 'highpass', 2500, 0, 0.2); this._env(p, t + 0.28, 0.001, 0.09, 0.32, 880, 'square', 480); }
        else if (r < 0.85) { this._rafaga(p, t, 0.5 + rnd() * 0.3, 'bandpass', 2600, 3400, 0.25, 4); }
        else { this._env(p, t, 0.002, 0.2, 0.45, 140, 'sine', 60); this._rafaga(p, t, 0.18, 'lowpass', 500, 150, 0.35); }
      });
    },
    _pajaro(x, y, z) {
      this.en3d(x, y, z, (p, t) => { const f = 2400 + rnd() * 1800, n = 2 + ((rnd() * 3) | 0); for (let i = 0; i < n; i++) this._env(p, t + i * 0.13, 0.005, 0.09, 0.06, f * (1 + rnd() * 0.2), 'sine', f * (0.7 + rnd() * 0.8)); });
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
      pan.innerHTML = `<h4>Sonido</h4>${fil('master', 'General')}${fil('musica', 'Música')}${fil('sfx', 'Efectos')}${fil('amb', 'Ambiente 3D')}<button id="audioMute"></button><small>El ambiente es posicional: autos, obras, agua y pájaros suenan donde están respecto a la cámara. M silencia.</small>`;
      const ic = () => { b.textContent = cfg.mute || cfg.master === 0 ? '🔇' : '🔊'; $('audioMute').textContent = cfg.mute ? 'Activar sonido' : 'Silenciar todo'; };
      b.onclick = () => { this.iniciar(); pan.classList.toggle('oculto'); };
      pan.addEventListener('input', (e) => { const k = e.target.dataset.k; if (k) { cfg[k] = +e.target.value; this.guardar(); this.aplicar(); ic(); } });
      $('audioMute').onclick = () => { cfg.mute = !cfg.mute; this.guardar(); this.aplicar(); ic(); };
      this.icono = ic; ic();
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
