/* Vallesol v3 — ÚNICO lugar donde se definen colores y materiales.
   Terreno, lotes, calles, aceras, agua, árboles y edificios sacan todo de aquí. */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3;

  /* Paleta única (sRGB). Cada material del mundo existe una sola vez. */
  const PAL = {
    asfalto: 0x474a4f, lineaAmarilla: 0xe2b92b, lineaBlanca: 0xe9e9e4, acera: 0xd0ccc2, bordillo: 0xb4afa4,
    pasto: 0x62903f, pastoSeco: 0x93914f, tierra: 0x7b5d3f, tierraOscura: 0x5a4430, arena: 0xd8c590, roca: 0x7f7c76,
    concreto: 0x9c9c9a, adoquin: 0xa99c88, grava: 0x8f8b84,
    agua: 0x2fb0c0, aguaProfunda: 0x17708f, aguaOrilla: 0x93dcd2,
    tronco: 0x6b4a2f, hoja: 0x4f8a38, hojaClara: 0x77a83f, conifera: 0x2f6a3e, otono: 0xc7792b, palma: 0x6fae45, cerezo: 0xf2bccb, jacaranda: 0x8f78cc, bambu: 0x86ab45, olivo: 0x7f9163,
    ladrillo: 0xab7460, piedra: 0xd8d1c0, tejaRoja: 0x9a4a38, tejaGris: 0x6c6f75, tejaOscura: 0x4a4540,
    vidrioVerde: 0xa6ddc0, vidrioAzul: 0xa9cdee, vidrioOscuro: 0x7d8794, blanco: 0xf2f2ee, metal: 0x9aa3ab,
    zonaR: 0x4fbf5a, zonaC: 0x4a8be0, zonaI: 0xe0b73a, zonaAgr: 0xa6c24a,
  };
  PAL.grua = 0xe0912a; PAL.ciclovia = 0x4a9d6b; PAL.rojo = 0xb3392e; PAL.azulServicio = 0x2f62b8; PAL.verdeParque = 0x4f9a45;
  /* paso visual "realista": paleta apagada y cálida (más cerca de una foto aérea que de un juguete) */
  (function () { const keep = new Set(['zonaR', 'zonaC', 'zonaI', 'zonaAgr', 'grua', 'azulServicio', 'rojo', 'verdeParque', 'ciclovia']);
    const tint = (c, sat, mul) => { let r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255; const l = 0.299 * r + 0.587 * g + 0.114 * b; r = (l + (r - l) * sat) * mul[0]; g = (l + (g - l) * sat) * mul[1]; b = (l + (b - l) * sat) * mul[2]; const q = (v) => Math.max(0, Math.min(255, Math.round(v))); return (q(r) << 16) | (q(g) << 8) | q(b); };
    for (const k in PAL) { if (keep.has(k)) continue; const agua = /^agua/.test(k); PAL[k] = tint(PAL[k], agua ? 0.9 : 0.68, [1.02, 1.0, 0.93]); }
    PAL.pasto = 0x56733a; PAL.pastoSeco = 0x8c8450; PAL.hoja = 0x3f6b30; PAL.hojaClara = 0x5f8a36; PAL.conifera = 0x26512f; PAL.otono = 0xa8672b; })();
  V3.PAL = PAL;
  /* pinturas de fachada (se multiplican con la textura) y tejados */
  V3.PINTURAS = { estuco: [0xf0e3c4, 0xe8c9a0, 0xefd9d0, 0xd9d3c4, 0xf4f0e6, 0xdfe6d0], ladrillo: [0xffffff, 0xe9d2c6, 0xd9b9a6, 0xf1e2d8], piedra: [0xffffff, 0xf2ead8, 0xe6dccb], vidrio: [0xa6ddc0, 0xa9cdee, 0x8d98a6, 0xc4d6e0], metal: [0xffffff, 0xd8e2ea, 0xe6d6c8] };
  V3.TEJAS = [0x9a4a38, 0x6c6f75, 0x4a4540, 0x8a5a3a];
  /* estilos arquitectónicos por región: paletas de pintura y tejas + reglas de forma que lee edificios.js */
  const PIN_BASE = JSON.parse(JSON.stringify(V3.PINTURAS)), TEJ_BASE = V3.TEJAS.slice();
  V3.ESTILOS = {
    norte: { nombre: 'Norteamericano', pint: {}, tejas: null, casaFac: ['estuco', 'estuco', 'ladrillo', 'piedra', 'estuco'], forma: [0.32, 0.52, 0.74], gableK: 1, hipK: 1, garaje: 0.7, cerca: 0.55, porche: 0.4, pisos2: 0.4, medio: ['ladrillo', 'estuco', 'piedra'], torre: 'ladrillo', pisosK: +(1 * 0.85).toFixed(3) },
    caribe: { nombre: 'Caribeño', pint: { estuco: [0xf6c9d6, 0x9fdad0, 0xf7e08a, 0xf4a58a, 0xb9e0a5, 0x9cc6ee, 0xffd2a1], ladrillo: [0xf6c9d6, 0xf4a58a], piedra: [0xf7e08a, 0xffd2a1], concreto: [0xf6c9d6, 0x9fdad0, 0xf7e08a] }, tejas: [0xb5523a, 0xc4643f, 0x3f7a9a, 0x8a3a30], casaFac: ['estuco'], forma: [0.12, 0.2, 0.85], gableK: 0.7, hipK: 0.55, garaje: 0.15, cerca: 0.8, porche: 0.95, pisos2: 0.3, medio: ['estuco', 'estuco', 'concreto'], torre: 'estuco', pisosK: +(0.62 * 0.85).toFixed(3) },
    europa: { nombre: 'Europeo', pint: { estuco: [0xe9dcc0, 0xd8c39a, 0xe3cdbf, 0xc9c3b2, 0xd9b99a], ladrillo: [0xe9d2c6, 0xd9b9a6, 0xc9a58f], piedra: [0xd9d1bd, 0xcfc6b0, 0xe6dccb] }, tejas: [0x8e4a3a, 0x5c5f66, 0x464a52, 0x7a4636], casaFac: ['piedra', 'ladrillo', 'estuco', 'piedra'], forma: [0.5, 0.8, 0.9], gableK: 1.45, hipK: 1.2, garaje: 0, cerca: 0.12, porche: 0.1, pisos2: 0.85, medio: ['piedra', 'piedra', 'ladrillo', 'estuco'], torre: 'piedra', pisosK: +(1.1 * 0.85).toFixed(3) },
  };
  /* regiones nuevas */
  Object.assign(V3.ESTILOS, {
    mediterraneo: { ...V3.ESTILOS.caribe, nombre: 'Mediterráneo', pint: { estuco: [0xffffff, 0xf8efdd, 0xf2d8b4], piedra: [0xf2ead8, 0xe6dccb] }, tejas: [0xc07048, 0xb0603c, 0xcc8458], pisosK: 0.85, medio: ['estuco', 'piedra'], porche: 0.5 },
  });
  V3.PINTURAS.concreto = [0xd8d6d0, 0xc9c7c0, 0xe6e4dd];
  Object.assign(V3.PINTURAS, { deco: [0xf3e6c8, 0xe9d3a8], cinta: [0xffffff, 0xf4f1ea], bruto: [0xd8d4ca, 0xc6c1b7], panel: [0xffffff, 0xc9ccce], arco: [0xf6eedf, 0xf3d9a4], madera: [0xf1ead9, 0xa9c4b4], entramado: [0xffffff, 0xf6e8cc], taller: [0xffffff, 0xe3cbbd], celosia: [0xffffff, 0xf0e2cc] });
  for (const k in V3.PINTURAS) PIN_BASE[k] = V3.PINTURAS[k].slice();
  V3.setEstilo = function (k, semilla) { V3.semillaReg = semilla | 0;
    const E = V3.ESTILOS[k] || V3.ESTILOS.norte; V3.estiloKey = V3.ESTILOS[k] ? k : 'norte'; V3.ESTILO = E;
    for (const f of Object.keys(PIN_BASE)) V3.PINTURAS[f] = (E.pint[f] || PIN_BASE[f]).slice();
    V3.TEJAS.length = 0; for (const t of (E.tejas || TEJ_BASE)) V3.TEJAS.push(t);
  };
  V3.setEstilo('norte');
  const cache = {};
  V3.col = function (n) { return cache[n] || (cache[n] = new T.Color(typeof n === 'number' ? n : PAL[n])); };
  /* color con variación pequeña (mezcla con blanco/negro) */
  V3.tint = function (n, k) { const c = V3.col(n).clone(); if (k > 0) c.lerp(new T.Color(1, 1, 1), k); else c.multiplyScalar(1 + k); return c; };

  /* Suelo: la única función que decide el color del terreno. Los lotes usan PAL.pasto igual. */
  V3.sueloColor = function (h, ny, n, WL, out) {
    const pasto = V3.col('pasto'), seco = V3.col('pastoSeco'), tierra = V3.col('tierra'), arena = V3.col('arena'), roca = V3.col('roca');
    const agua = V3.col('agua'), prof = V3.col('aguaProfunda'), orilla = V3.col('aguaOrilla');
    if (h < WL) {
      const d = Math.min(1, (WL - h) / 14);
      out.copy(orilla).lerp(agua, Math.min(1, d * 3)).lerp(prof, Math.max(0, d - 0.35) / 0.65);
      return out;
    }
    out.copy(pasto);
    const dry = V3.smoothstep(0.3, 0.7, n); out.lerp(seco, dry * (V3.estiloKey === 'caribe' ? 0.42 : 0.8)); /* en el Caribe el pasto se seca menos */
    const rise = h - WL;
    if (rise < 0.8) out.lerp(arena, 1 - rise / 0.8); /* el borde fino de arena, piedra y suelo húmedo lo pinta el shader del terreno (orillas.js) */
    const steep = V3.smoothstep(0.86, 0.7, ny); out.lerp(tierra, steep * 0.6);
    const rocky = V3.smoothstep(0.7, 0.55, ny) + V3.smoothstep(34, 48, h);
    out.lerp(roca, V3.clamp(rocky, 0, 1) * 0.9);
    return out;
  };

  /* Texturas de fachada: 4×4 casillas por imagen, ventana en cada una. Cada tipo tiene su máscara de luz de noche. */
  const FAC = {
    ladrillo: { base: '#ab7460', win: [0.29, 0.2, 0.42, 0.58], glass: '#2b3a4a', frame: '#e6ddcc', pat: 'ladrillo' },
    piedra: { base: '#d8d1c0', win: [0.31, 0.14, 0.38, 0.72], glass: '#33475b', frame: '#bdb5a2', pat: 'sillar' },
    vidrio: { base: '#6f8794', win: [0.025, 0.05, 0.95, 0.74], glass: '#3d6a86', frame: '#8d989f', pat: 'vidrio' },
    concreto: { base: '#aaa8a2', win: [0.06, 0.3, 0.88, 0.42], glass: '#2e3d4d', frame: '#8c8a85', pat: 'liso' },
    estuco: { base: '#e8dfcb', win: [0.33, 0.24, 0.34, 0.5], glass: '#2d3e50', frame: '#ffffff', pat: 'liso' },
    /* fachadas de los movimientos de arquitectura (estilos.js) */
    deco: { base: '#efe6d2', win: [0.3, 0.08, 0.4, 0.62], glass: '#26343f', frame: '#c9b88f', pat: 'deco' },
    cinta: { base: '#f0ede6', win: [0, 0.26, 1, 0.42], glass: '#2f4656', frame: '#6a7278', pat: 'cinta' },
    bruto: { base: '#b9b4a9', win: [0.16, 0.16, 0.68, 0.6], glass: '#222c34', frame: '#8f8a80', pat: 'bruto' },
    panel: { base: '#eceae5', win: [0.2, 0.12, 0.36, 0.76], glass: '#2b3d4a', frame: '#3a4046', pat: 'panel' },
    arco: { base: '#ece3cf', win: [0.32, 0.18, 0.36, 0.64], glass: '#2c3b48', frame: '#fbf7ec', pat: 'arco' },
    madera: { base: '#eeeae0', win: [0.33, 0.2, 0.34, 0.56], glass: '#2d3e50', frame: '#ffffff', pat: 'tablas' },
    entramado: { base: '#f1e8d4', win: [0.34, 0.26, 0.32, 0.44], glass: '#2d3a44', frame: '#4a3426', pat: 'entramado' },
    taller: { base: '#ab7460', win: [0.18, 0.16, 0.64, 0.64], glass: '#34444e', frame: '#4d565c', pat: 'ladrillo' },
    celosia: { base: '#efe6d2', win: [0.12, 0.2, 0.76, 0.66], glass: '#e9dfc4', frame: '#5a3a28', pat: 'celosia' },
    metal: { base: '#9099a1', win: [0.1, 0.12, 0.8, 0.22], glass: '#2d3640', frame: '#6a737b', pat: 'acanalado' },
  };
  V3.FAC_KINDS = Object.keys(FAC);
  /* paredes sin ventanas contra el vecino: la base es casi blanca, el color lo pone el edificio */
  FAC.medLadrillo = { base: '#f4efe9', win: null, glass: '#000', frame: '#fff', pat: 'ladrillo' }; FAC.medLiso = { base: '#f4f2ee', win: null, glass: '#000', frame: '#fff', pat: 'encofrado' };
  V3.medianera = (fac) => (fac === 'ladrillo' || fac === 'taller' ? 'medLadrillo' : 'medLiso');
  V3.FACWIN = {}; for (const k in FAC) V3.FACWIN[k] = FAC[k].win;
  /* vidrio de una ventana: arriba refleja el cielo, abajo se ve el interior; cada una con su tono */
  function vidrioDe(g, x, y, w, h, f, r) {
    const k = r(), T0 = f.pat === 'vidrio' ? (k < 0.5 ? ['#cfe0ea', '#93b2c6', '#64869c'] : k < 0.8 ? ['#b4cedd', '#7c9db3', '#527389'] : ['#e2ecf1', '#a9c1cf', '#76929f']) : k < 0.45 ? ['#a9c3d4', '#6d8ba0', '#3f5566'] : k < 0.75 ? ['#8ba9bd', '#56728a', '#33465a'] : k < 0.9 ? ['#c4d6df', '#8aa3b2', '#54697a'] : ['#6f8798', '#43586a', '#2a3947'];
    const gr = g.createLinearGradient(x, y, x + w * 0.35, y + h); gr.addColorStop(0, T0[0]); gr.addColorStop(0.42, T0[1]); gr.addColorStop(1, T0[2]); return gr;
  }
  function drawFacade(kind) { const lit = false;
    const f = FAC[kind], S = 256, C = 64;
    const cv = document.createElement('canvas'); cv.width = cv.height = S * V3.Perfil.tex; /* PC: doble de detalle; APK: normal */
    const g = cv.getContext('2d'); g.scale(V3.Perfil.tex, V3.Perfil.tex);
    let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    if (lit) { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); } else {
      g.fillStyle = f.base; g.fillRect(0, 0, S, S);
      /* manchas y grano de material (cada ladrillo/sillar con su tono, suciedad bajo los alféizares) */
      if (f.pat === 'ladrillo') { for (let y = 0; y < S; y += 8) for (let x = (y / 8) % 2 ? 0 : -8; x < S; x += 16) { const v = (r() - 0.5) * 46; g.fillStyle = 'rgba(' + (v > 0 ? '255,235,210,' + (v / 300) : '40,15,5,' + (-v / 260)) + ')'; g.fillRect(x, y, 16, 8); } }
      else if (f.pat === 'sillar') { for (let y = 0; y < S; y += 16) for (let x = (y / 16) % 2 ? 0 : -16; x < S; x += 32) { const v = (r() - 0.5) * 30; g.fillStyle = 'rgba(' + (v > 0 ? '255,250,235,' + (v / 260) : '60,50,30,' + (-v / 260)) + ')'; g.fillRect(x, y, 32, 16); } }
      for (let i = 0; i < 900; i++) { g.fillStyle = r() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)'; g.fillRect((r() * S) | 0, (r() * S) | 0, 1 + ((r() * 2) | 0), 1); }
      g.strokeStyle = 'rgba(0,0,0,0.13)'; g.lineWidth = 1;
      if (f.pat === 'ladrillo') { for (let y = 0; y < S; y += 8) { g.beginPath(); g.moveTo(0, y + .5); g.lineTo(S, y + .5); g.stroke(); for (let x = (y / 8) % 2 ? 0 : 8; x < S; x += 16) { g.beginPath(); g.moveTo(x + .5, y); g.lineTo(x + .5, y + 8); g.stroke(); } } }
      if (f.pat === 'sillar') { for (let y = 0; y < S; y += 16) { g.beginPath(); g.moveTo(0, y + .5); g.lineTo(S, y + .5); g.stroke(); } }
      if (f.pat === 'acanalado') { for (let x = 0; x < S; x += 4) { g.beginPath(); g.moveTo(x + .5, 0); g.lineTo(x + .5, S); g.stroke(); } }
    }
    if (!lit) { /* fondos propios de cada movimiento */
      const lin = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
      if (f.pat === 'tablas') for (let y = 0; y < S; y += 5) { lin('rgba(0,0,0,0.17)', 0, y, S, 1); lin('rgba(255,255,255,0.25)', 0, y + 1, S, 1); }
      if (f.pat === 'bruto') { for (let x = 0; x < S; x += 4) lin('rgba(0,0,0,' + (0.03 + r() * 0.08) + ')', x, 0, 2, S); for (let y = 0; y < S; y += C) lin('rgba(0,0,0,0.3)', 0, y, S, 2); for (let i = 0; i < 26; i++) lin('rgba(40,36,30,0.10)', r() * S, r() * S, 3, 30 + r() * 40); }
      if (f.pat === 'cinta') for (let y = 0; y < S; y += C) lin('rgba(0,0,0,0.08)', 0, y, S, 1);
      if (f.pat === 'panel') for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) { const v = r(); lin(v < 0.3 ? 'rgba(120,80,45,0.55)' : v < 0.5 ? 'rgba(60,66,72,0.35)' : 'rgba(255,255,255,0.12)', cx * C + (r() < 0.5 ? 0 : C / 2), cy * C, C / 2, C); lin('rgba(0,0,0,0.25)', 0, cy * C, S, 1); lin('rgba(0,0,0,0.16)', cx * C, 0, 1, S); }
      if (f.pat === 'entramado') { g.strokeStyle = '#4a3426'; for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) { const x = cx * C, y = cy * C; lin('#4a3426', x, y, C, 5); lin('#4a3426', x, y + C * 0.72, C, 3); lin('#4a3426', x - 2, y, 4, C); lin('#4a3426', x + C * 0.29, y, 3, C); lin('#4a3426', x + C * 0.68, y, 3, C); g.lineWidth = 3; g.beginPath(); if ((cx + cy) % 2) { g.moveTo(x + 2, y + C - 2); g.lineTo(x + C * 0.29, y + 5); } else { g.moveTo(x + C - 2, y + C - 2); g.lineTo(x + C * 0.7, y + 5); } g.stroke(); } }
      if (f.pat === 'deco') for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) { const x = cx * C + f.win[0] * C, y = cy * C + C * 0.72, w = f.win[2] * C; lin('rgba(70,88,84,0.75)', x - 2, y, w + 4, C * 0.36); g.strokeStyle = 'rgba(222,190,120,0.95)'; g.lineWidth = 1.5; for (const k of [0.2, 0.5, 0.8]) { g.beginPath(); g.moveTo(x, y + C * 0.24); g.lineTo(x + w * k, y + 3); g.lineTo(x + w, y + C * 0.24); g.stroke(); } }
      if (f.pat === 'celosia') for (let cy = 0; cy < 4; cy++) { lin('#5a3a28', 0, cy * C, S, 5); lin('#7a5238', 0, cy * C + C * 0.88, S, C * 0.12); }
    }
    if (f.pat === 'encofrado') { for (let y = 0; y < S; y += C) { g.fillStyle = 'rgba(0,0,0,0.10)'; g.fillRect(0, y, S, 1.5); } for (let i = 0; i < 60; i++) { const x = r() * S, y = ((r() * 4) | 0) * C, h = 20 + r() * 44, gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, 'rgba(60,52,40,' + (0.05 + r() * 0.06) + ')'); gr.addColorStop(1, 'rgba(60,52,40,0)'); g.fillStyle = gr; g.fillRect(x, y, 1 + r() * 3, h); } }
    if (!f.win) { return cv; }
    for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) {
      if (f.pat === 'cinta' || f.pat === 'arco' || f.pat === 'celosia' || kind === 'taller') { /* huecos que no son una ventana rectangular con marco */
        const x = cx * C + f.win[0] * C, y = cy * C + f.win[1] * C, w = f.win[2] * C, h = f.win[3] * C;
        const forma = (e) => { g.beginPath(); if (f.pat === 'arco') { const rr = w / 2 + e; g.moveTo(x - e, y + h + e); g.lineTo(x - e, y + w / 2); g.arc(x + w / 2, y + w / 2, rr, Math.PI, 0); g.lineTo(x + w + e, y + h + e); g.closePath(); } else g.rect(x - e, y - e, w + 2 * e, h + 2 * e); g.fill(); };
        if (lit) { if (r() < 0.42) { g.fillStyle = r() < 0.7 ? '#ffd58a' : '#fff1c9'; forma(-1); } continue; }
        if (f.pat !== 'cinta') { g.fillStyle = 'rgba(0,0,0,0.22)'; forma(4); g.fillStyle = f.frame; forma(2.5); }
        let gr; if (f.pat === 'celosia') { gr = g.createLinearGradient(x, y, x, y + h); gr.addColorStop(0, f.glass); gr.addColorStop(1, '#cfc09a'); } else gr = vidrioDe(g, x, y, w, h, f, r); g.fillStyle = gr; forma(0);
        g.fillStyle = f.frame; const nv = f.pat === 'cinta' ? 2 : f.pat === 'arco' ? 2 : 4, nh = f.pat === 'cinta' ? 0 : f.pat === 'arco' ? 2 : f.pat === 'celosia' ? 4 : 4; for (let i = f.pat === 'cinta' ? 0 : 1; i < nv; i++) g.fillRect(x + w * i / nv - 0.75, y, 1.5, h); for (let i = 1; i < nh; i++) g.fillRect(x, y + h * i / nh - 0.75, w, 1.5);
        if (f.pat === 'cinta') { g.fillRect(x, y - 2, w, 2); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, y, w, 4); g.fillStyle = 'rgba(0,0,0,0.16)'; g.fillRect(x, y + h, w, 3); if (r() < 0.4) { g.fillStyle = 'rgba(230,220,200,0.45)'; g.fillRect(x + (r() < 0.5 ? 0 : w / 2), y, w / 2, h * (0.3 + r() * 0.5)); } }
        else if (f.pat !== 'celosia') { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x - 4, y + h + 2, w + 8, 3); g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x - 3, y + h + 5, w + 6, 4); }
        continue;
      }
      const x = cx * C + f.win[0] * C, y = cy * C + f.win[1] * C, w = f.win[2] * C, h = f.win[3] * C;
      if (lit) {
        if (r() < 0.42) { g.fillStyle = r() < 0.7 ? '#ffd58a' : '#fff1c9'; g.fillRect(x + 1, y + 1, w - 2, h - 2); }
      } else {
        g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(x - 3, y - 2, w + 6, h + 5); /* sombra del hueco */
        g.fillStyle = f.frame; g.fillRect(x - 2, y - 2, w + 4, h + 4);
        if (kind !== 'vidrio') { g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x - 4, y + h + 1, w + 8, 3); g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(x - 3, y + h + 4, w + 6, 6); } /* alféizar y su suciedad */
        g.fillStyle = vidrioDe(g, x, y, w, h, f, r); g.fillRect(x, y, w, h);
        g.fillStyle = 'rgba(255,255,255,0.14)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + w * 0.62, y); g.lineTo(x, y + h * 0.7); g.fill(); /* reflejo diagonal */
        if (r() < 0.35) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '230,220,200' : '170,190,170') + ',0.55)'; g.fillRect(x, y, w, h * (0.25 + r() * 0.4)); } /* cortina a medio bajar */
        if (f.pat === 'vidrio') { g.fillStyle = f.frame; g.fillRect(x + w / 2 - 1, y, 2, h); }
        else if (kind !== 'concreto' && kind !== 'metal') { g.fillStyle = f.frame; g.fillRect(x + w / 2 - 0.7, y, 1.4, h); g.fillRect(x, y + h * 0.46, w, 1.8); g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x, y, w, 2); g.fillRect(x, y + h * 0.46 + 1.8, w, 1); }
        else { g.fillStyle = f.frame; for (let q = 1; q < 3; q++) g.fillRect(x + w * q / 3 - 0.8, y, 1.6, h); }
      }
    }
    return cv;
  }
  /* mapa de relieve de cada fachada: rojo = altura (junta, ladrillo, marco, hueco), verde = vidrio, azul = lo que se enciende de noche */
  function drawRelieve(kind) {
    const f = FAC[kind], S = 256, C = 64, cv = document.createElement('canvas'); cv.width = cv.height = S * 2; const g = cv.getContext('2d'); g.scale(2, 2);
    let seed = 11; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647), al = (h, x, y, w, k) => { g.fillStyle = 'rgb(' + (h | 0) + ',0,0)'; g.fillRect(x, y, w, k); };
    al(200, 0, 0, S, S);
    if (f.pat === 'ladrillo') { al(176, 0, 0, S, S); for (let y = 0; y < S; y += 8) for (let x = (y / 8) % 2 ? 0 : -8; x < S; x += 16) al(194 + r() * 16, x + 1, y + 1, 15, 7); }
    if (f.pat === 'sillar') { al(182, 0, 0, S, S); for (let y = 0; y < S; y += 16) for (let x = (y / 16) % 2 ? 0 : -16; x < S; x += 32) al(198 + r() * 8, x + 1, y + 1, 31, 15); }
    if (f.pat === 'acanalado') for (let x = 0; x < S; x += 4) al(170, x, 0, 2, S);
    if (f.pat === 'tablas') for (let y = 0; y < S; y += 5) al(178, 0, y, S, 1);
    if (f.pat === 'bruto' || f.pat === 'cinta' || f.pat === 'encofrado' || f.pat === 'panel') for (let y = 0; y < S; y += C) al(170, 0, y, S, 1.5);
    if (f.pat === 'panel') for (let x = 0; x < S; x += C / 2) al(174, x, 0, 1, S);
    if (f.pat === 'vidrio') for (let x = 0; x < S; x += C) al(228, x - 0.8, 0, 1.8, S);
    if (f.pat === 'entramado') for (let y = 0; y < S; y += C) { al(220, 0, y, S, 5); for (let x = 0; x < S; x += C) { al(220, x - 2, y, 4, C); al(220, x + C * 0.29, y, 3, C); al(220, x + C * 0.68, y, 3, C); } }
    if (!f.win) return cv;
    for (let cy = 0; cy < 4; cy++) for (let cx = 0; cx < 4; cx++) {
      const x = cx * C + f.win[0] * C, y = cy * C + f.win[1] * C, w = f.win[2] * C, h = f.win[3] * C, muro = f.pat !== 'vidrio' && f.pat !== 'cinta', forma = (e) => { g.beginPath(); if (f.pat === 'arco') { g.moveTo(x - e, y + h + e); g.lineTo(x - e, y + w / 2); g.arc(x + w / 2, y + w / 2, w / 2 + e, Math.PI, 0); g.lineTo(x + w + e, y + h + e); g.closePath(); } else g.rect(x - e, y - e, w + 2 * e, h + 2 * e); g.fill(); };
      if (muro) { g.fillStyle = 'rgb(212,0,0)'; forma(3); g.fillStyle = 'rgb(120,0,0)'; forma(0.6); al(244, x - 4, y + h + 1, w + 8, 3); }
      const hz = f.pat === 'vidrio' ? 178 : f.pat === 'cinta' ? 130 : 78; g.fillStyle = f.pat === 'celosia' ? 'rgb(110,60,255)' : 'rgb(' + hz + ',255,255)'; forma(muro ? -1 : 0);
      const v = hz + 34, nv = f.pat === 'cinta' || f.pat === 'arco' || f.pat === 'vidrio' ? 2 : f.pat === 'celosia' || kind === 'taller' ? 4 : kind === 'concreto' || kind === 'metal' ? 3 : 2, nh = kind === 'taller' || f.pat === 'celosia' ? 4 : f.pat === 'vidrio' || f.pat === 'cinta' || kind === 'concreto' || kind === 'metal' ? 1 : 2;
      for (let i = f.pat === 'cinta' ? 0 : 1; i < nv; i++) al(v, x + w * i / nv - 0.8, y, 1.6, h); for (let i = 1; i < nh; i++) al(v, x, y + h * i / nh - 0.8, w, 1.6);
    }
    return cv;
  }
  /* locales a pie de calle: 8 comercios (2 columnas × 4 filas), con letrero, vitrina, puerta y mercancía. rel = true dibuja su mapa de relieve */
  V3.LOCALES = [['PANADERÍA', '#6b3a22', '#f6e3b8', 'pan'], ['FARMACIA', '#1f6b4a', '#f4fff6', 'caja'], ['LIBROS', '#27405e', '#f3e6c4', 'libro'], ['CAFÉ', '#2b2623', '#e9c98c', 'mesa'], ['MODA', '#d9d4ca', '#2a2a2c', 'ropa'], ['FLORES', '#5d6f45', '#fbf3dc', 'flor'], ['MERCADO', '#a8402f', '#fff3dc', 'fruta'], ['ÓPTICA', '#3b4a55', '#eef6fb', 'caja']];
  function drawLocales(rel) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const g = cv.getContext('2d'); let seed = 23; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const R = (c, h, x, y, w, k) => { g.fillStyle = rel ? (typeof h === 'string' ? h : 'rgb(' + h + ',0,0)') : c; g.fillRect(x, y, w, k); }, VID = 'rgb(90,255,255)';
    V3.LOCALES.forEach(([n, fondo, letra, tipo], i) => {
      const X = (i % 2) * 512, Y = (i >> 1) * 256, puerta = i % 3 === 0 ? 40 : i % 3 === 1 ? 372 : 206, marco = i % 4 === 1 ? '#e9e6de' : i % 4 === 2 ? '#7a5a3c' : '#25282b';
      R(fondo, 205, X, Y, 512, 256); R('rgba(0,0,0,0.28)', 180, X, Y, 4, 256); R('rgba(0,0,0,0.28)', 180, X + 508, Y, 4, 256);
      R('rgba(255,255,255,0.10)', 235, X + 8, Y + 6, 496, 44); R('rgba(0,0,0,0.35)', 190, X + 8, Y + 50, 496, 4);
      if (!rel) { g.fillStyle = letra; g.font = (i % 2 ? '600 ' : 'bold ') + '32px ' + (i % 3 === 0 ? 'Georgia, serif' : 'Arial, sans-serif'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n.split('').join('\u200a'), X + 256, Y + 29); }
      /* vitrina y puerta */
      const vit = (x, w) => { if (w < 30) return; R(marco, 150, x - 5, Y + 60, w + 10, 168);
        if (rel) { R('', VID, x, Y + 65, w, 158); return; }
        const gr = g.createLinearGradient(0, Y + 60, 0, Y + 226); gr.addColorStop(0, '#6d6a5e'); gr.addColorStop(0.25, '#4c4a44'); gr.addColorStop(1, '#23262a'); g.fillStyle = gr; g.fillRect(x, Y + 65, w, 158); g.save(); g.beginPath(); g.rect(x, Y + 65, w, 158); g.clip();
        for (let k = 0; k < w / 60; k++) { g.fillStyle = 'rgba(255,236,190,0.75)'; g.fillRect(x + 20 + k * 60, Y + 70, 22, 5); }
        const T = { pan: ['#c98d4b', '#e0b06a', '#8f5a2c'], caja: ['#e8efe9', '#7fc0a0', '#d95b4b', '#6a9fd0'], libro: ['#8f3d32', '#3d5f7a', '#c9a24a', '#4d6b48', '#e4d9c0'], mesa: ['#6b4a30', '#c9a878'], ropa: ['#2f3a4a', '#b04a52', '#e2d6c2', '#6a7a58'], flor: ['#d85a7a', '#f0c84a', '#e8e4f0', '#b04ac0', '#e8743a'], fruta: ['#d8482f', '#e9a52f', '#6fa03a', '#e6d04a'] }[tipo], c = () => T[(r() * T.length) | 0];
        if (tipo === 'ropa') for (let k = 0; k < w / 48; k++) { const u = x + 26 + k * 48; g.fillStyle = c(); g.fillRect(u - 10, Y + 124, 20, 44); g.beginPath(); g.moveTo(u - 12, Y + 206); g.lineTo(u - 7, Y + 166); g.lineTo(u + 7, Y + 166); g.lineTo(u + 12, Y + 206); g.fill(); g.fillStyle = '#d9c3a8'; g.beginPath(); g.arc(u, Y + 114, 7, 0, 7); g.fill(); }
        else if (tipo === 'mesa') for (let k = 0; k < w / 74; k++) { const u = x + 36 + k * 74; g.fillStyle = '#8a6440'; g.fillRect(u - 20, Y + 176, 40, 5); g.fillRect(u - 2, Y + 180, 4, 34); g.fillStyle = '#d9a24a'; g.beginPath(); g.arc(u, Y + 112, 9, 0, 7); g.fill(); g.fillStyle = '#1c1c1c'; g.fillRect(u - 1, Y + 66, 2, 38); }
        else for (let f = 0; f < 3; f++) { const y = Y + 128 + f * 40; g.fillStyle = 'rgba(210,190,150,0.55)'; g.fillRect(x, y, w, 4); for (let u = x + 4; u < x + w - 6;) { const q = tipo === 'libro' ? 5 + r() * 4 : 9 + r() * 9, h = tipo === 'libro' ? 18 + r() * 9 : 9 + r() * 14; g.fillStyle = c(); if (tipo === 'flor' || tipo === 'fruta') { g.beginPath(); g.arc(u + q / 2, y - q / 2, q / 2, 0, 7); g.fill(); } else g.fillRect(u, y - h, q, h); u += q + (tipo === 'libro' ? 1 : 3); } }
        g.fillStyle = 'rgba(200,222,235,0.13)'; g.beginPath(); g.moveTo(x, Y + 65); g.lineTo(x + w * 0.5, Y + 65); g.lineTo(x + w * 0.16, Y + 224); g.lineTo(x, Y + 224); g.fill(); g.restore(); };
      const mull = (x, w) => { const k = Math.max(1, Math.round(w / 110)); for (let q = 1; q < k; q++) R(marco, 160, x + w * q / k - 3, Y + 60, 6, 168); };
      const a = X + 22, b = X + 490, p0 = X + puerta, p1 = p0 + 92; if (p0 - a > 50) { vit(a, p0 - a - 14); mull(a, p0 - a - 14); } if (b - p1 > 50) { vit(p1 + 14, b - p1 - 14); mull(p1 + 14, b - p1 - 14); }
      R(marco, 140, p0, Y + 60, 92, 196); R('#2c3338', VID, p0 + 9, Y + 100, 74, 146); R('#4a5a64', VID, p0 + 9, Y + 68, 74, 24); R('rgba(255,235,190,0.35)', VID, p0 + 22, Y + 106, 48, 60); R('#c9b27a', 170, p0 + 70, Y + 168, 5, 26);
      R('rgba(0,0,0,0.30)', 215, X, Y + 236, p0 - X, 20); R('rgba(0,0,0,0.30)', 215, p1, Y + 236, X + 512 - p1, 20);
    });
    return cv;
  }
  function mkTex(cv, srgb) {
    const t = new T.CanvasTexture(cv);
    t.wrapS = t.wrapT = 1000; /* RepeatWrapping */
    t.anisotropy = V3.Perfil.ligero ? 2 : 8;
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    return t;
  }

  /* Materiales compartidos */
  const M = (V3.mat = {});
  M.plain = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  M.road = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  M.roadV = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }); /* caras verticales de puentes y muros: sin el adelanto de las calles, que las hacía asomar a través del piso */
  M.zone = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  M.terrain = new T.MeshLambertMaterial({ vertexColors: true });
  M.water = new T.MeshLambertMaterial({ color: V3.col('agua'), transparent: true, opacity: 0.55, depthWrite: false });
  M.tree = new T.MeshLambertMaterial({ vertexColors: true });
  M.glow = new T.MeshBasicMaterial({ vertexColors: true });
  M.facade = {}; const REL = {};
  for (const k of [...V3.FAC_KINDS, 'medLadrillo', 'medLiso', 'local']) {
    M.facade[k] = new T.MeshLambertMaterial({ map: mkTex(k === 'local' ? drawLocales(false) : drawFacade(k), true), vertexColors: true, side: T.DoubleSide, emissive: new T.Color(0, 0, 0) });
    REL[k] = mkTex(k === 'local' ? drawLocales(true) : drawRelieve(k), false);
  }
  /* follaje: manchas de hojas claras y oscuras y borde recortado con ruido; se apaga de lejos para que no parpadee. Solo donde uv.x = 1 (hoja) */
  M.tree.onBeforeCompile = (sh) => {
    sh.vertexShader = 'varying vec3 vHp, vTi; varying float vHo;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vHo = uv.x; vHp = transformed; vTi = vec3(uv.y, 0.5, 0.5);\n#ifdef USE_INSTANCING\n vTi.yz = fract(sin(vec2(dot(instanceMatrix[3].xz, vec2(12.99, 78.23)), dot(instanceMatrix[3].xz, vec2(39.35, 11.13)))) * 4375.85);\n vHp = mat3(instanceMatrix) * transformed + vec3(instanceMatrix[3][0], 0.0, instanceMatrix[3][2]) * 0.37;\n#endif');
    sh.fragmentShader = 'uniform vec4 uVe; varying vec3 vHp, vTi; varying float vHo;\n float hh(vec3 p){ p = fract(p * vec3(0.1031, 0.1130, 0.1377)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }\n float hn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(hh(i), hh(i + vec3(1,0,0)), f.x), mix(hh(i + vec3(0,1,0)), hh(i + vec3(1,1,0)), f.x), f.y), mix(mix(hh(i + vec3(0,0,1)), hh(i + vec3(1,0,1)), f.x), mix(hh(i + vec3(0,1,1)), hh(i + vec3(1,1,1)), f.x), f.y), f.z); }\n'
      + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n if (vHo > 0.5) { float px = length(fwidth(vHp)), a = 1.0 - smoothstep(0.35, 1.1, px), b = 1.0 - smoothstep(0.12, 0.4, px); if (vTi.x > 0.5) { vec3 dc = diffuseColor.rgb; float lu = dot(dc, vec3(0.3, 0.59, 0.11)), so = lu / (vTi.x > 3.5 ? 0.24 : vTi.x > 2.5 ? 0.62 : 0.2); vec3 ve = vec3(0.075, 0.165, 0.036) * so; float ot = smoothstep(vTi.y * 0.5, vTi.y * 0.5 + 0.42, uVe.x); if (vTi.x > 2.5) dc = mix(ve, dc, uVe.z); else if (vTi.x > 1.5) dc = mix(ve, dc, ot); if (vTi.x < 1.5 || vTi.x > 2.5) dc = mix(dc, mix(vec3(0.40, 0.085, 0.022), vec3(0.50, 0.30, 0.035), vTi.z) * (vTi.x > 2.5 ? so : lu / 0.13), ot * 0.92); diffuseColor.rgb = mix(dc, vec3(0.115, 0.088, 0.066) * (0.6 + 0.4 * so), uVe.w); if (hn(vHp * 2.6) < uVe.w * 0.6 * a) discard; } float n1 = hn(vHp * 1.5), n2 = hn(vHp * 4.6 + 7.0); diffuseColor.rgb *= 1.0 + (n1 - 0.5) * 0.5 * a + (n2 - 0.5) * 0.75 * b; diffuseColor.rgb *= mix(vec3(1.0), vec3(1.1, 1.04, 0.8), smoothstep(0.55, 0.85, n2) * b); \n#ifdef FLAT_SHADED\n vec3 nvB = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));\n#else\n vec3 nvB = normalize(vNormal);\n#endif\n float bo = abs(dot(nvB, normalize(vViewPosition))); if (n2 * 0.7 + n1 * 0.3 > 0.42 + bo * 2.2 + (1.0 - b)) discard; }' + V3.glslNieve('uNv.w', '0.85', 'hn(vHp * 0.9)', 'step(0.5, vHo)'));
    sh.uniforms.uNv = V3.UR.uNv; sh.uniforms.uVe = V3.UR.uVe; sh.fragmentShader = 'uniform vec4 uNv;\n' + sh.fragmentShader;
  };
  M.techo = M.facade.techo = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide });
  /* ---- detalle de superficie por shader: grano y manchas en coordenadas de mundo (no hay texturas que subir) ---- */
  V3.uTime = { value: 0 };
  /* uniformes comunes del realismo: se actualizan cada cuadro en V3.Calidad.luz */
  V3.UR = { uUpV: { value: new T.Vector3(0, 1, 0) }, uSunV: { value: new T.Vector3(0, 1, 0) }, uSunC: { value: new T.Color(1, 0.9, 0.7) }, uSkyT: { value: new T.Color(0x5f9ee6) }, uSkyH: { value: new T.Color(0xaecbe0) }, uDia: { value: 1 }, uQ: { value: 2 }, uRoca: { value: 0 }, uNv: { value: { x: 0, y: 1, z: 0, w: 0 } }, uNvC: { value: 0 }, uVe: { value: { x: 0, y: 0, z: 1, w: 0 } }, uPa: { value: { x: 1, y: 1, z: 1, w: 0 } } }; /* uNv: hacia arriba (vista) y nieve 0-1; uNvC: nieve en la calzada */
  /* uVe: otoño, –, flor y ramas sin hojas, 0-1; uPa: tono del pasto según la estación y cuánto se nota (los pone V3.Cal.verde). Solo tiñe lo que es verde */
  V3.glslPasto = ' { float gv = smoothstep(0.004, 0.035, diffuseColor.g - max(diffuseColor.r, diffuseColor.b)); diffuseColor.rgb = mix(diffuseColor.rgb, dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)) * uPa.xyz, uPa.w * gv); }';
  /* capa de nieve sobre lo que mira al cielo; vn/ruido = función de manchas de cada sombreador */
  V3.glslNieve = (am, ma, ruido, mas) => ' if (' + am + ' > 0.001) { float nq = ' + ruido + '; \n#ifdef FLAT_SHADED\n vec3 nvS = normalize(cross(dFdx(vViewPosition), dFdy(vViewPosition)));\n#else\n vec3 nvS = normalize(vNormal);\n#endif\n float ns = smoothstep(0.45, 0.8, dot(nvS, uNv.xyz)) * smoothstep(nq * 0.7, nq * 0.7 + 0.32, ' + am + ') * ' + ma + (mas ? ' * ' + mas : '') + '; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.90, 0.96) * (0.94 + 0.1 * nq), ns); }';
 /* uRoca: cuánto domina la piedra sobre la arena en la costa */
  V3.detalle = function (mat, o) {
    o = o || {}; const prev = mat.onBeforeCompile;
    mat.onBeforeCompile = function (sh, r) {
      if (prev) prev.call(this, sh, r);
      sh.uniforms.uT = V3.uTime;
      sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      if (o.techo) { sh.vertexShader = 'varying vec2 vTe;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vTe = uv;'); }
      sh.uniforms.uQ = V3.UR.uQ; if (o.orilla) sh.uniforms.uRoca = V3.UR.uRoca;
      const fn = 'varying vec3 vWP; uniform float uT, uQ;\n float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }\n float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }\n float fb(vec2 p){ return vn(p)*0.5+vn(p*2.1)*0.3+vn(p*4.3)*0.2; }\n';
      const amp = (o.amp != null ? o.amp : 0.2).toFixed(3), sc = (o.sc != null ? o.sc : 0.35).toFixed(3), gr = (o.grano != null ? o.grano : 0.08).toFixed(3);
      let code = ' float dn = fb(vWP.xz*' + sc + ') - 0.5; vec2 gq = vWP.xz*(' + sc + '*14.0); float gn = (vn(gq) + vn(gq*2.7 + 5.0)*0.6 - 0.8) * (1.0 - smoothstep(0.4, 1.4, length(fwidth(gq)))); diffuseColor.rgb *= 1.0 + dn*' + amp + '*2.0 + gn*' + gr + ';';
      if (o.lejos) code = ' float dn = fb(vWP.xz*' + sc + ') - 0.5; diffuseColor.rgb *= 1.0 + dn*' + amp + '*2.0;'; /* fuera del mapa: sin grano ni mugre, que a esa distancia no se ven */
      else if (o.real) { /* mugre en vertical, tinte por zona y color algo menos saturado: menos aspecto de plástico */
        const R = o.real; code += ' float gz = fb(vec2((vWP.x + vWP.z) * 0.09, vWP.y * 0.035)); float gz2 = vn(vec2((vWP.x - vWP.z) * 0.8, vWP.y * 0.11)); diffuseColor.rgb *= 1.0 - uQ * ' + (R.mugre != null ? R.mugre : 0.06).toFixed(3) + ' * (smoothstep(0.5, 0.85, gz) * 0.8 + gz2 * 0.35);';
        code += ' float zt = h21(floor(vWP.xz / 36.0)); diffuseColor.rgb *= 1.0 + (zt - 0.5) * 0.09 * step(0.5, uQ); float lm = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)); diffuseColor.rgb = mix(vec3(lm), diffuseColor.rgb, ' + (R.sat != null ? R.sat : 0.92).toFixed(2) + ');'; }
      if (o.orilla && V3.Orillas) code += V3.Orillas.glsl();
      if (o.techo) code += ' vec2 tq = vTe / vec2(2.2, 9.0); tq.y += 0.37 * mod(floor(tq.x), 3.0); float tf = max(length(dFdx(vTe)), length(dFdy(vTe))), tv = 1.0 - smoothstep(0.25, 1.1, tf); vec2 td = min(fract(tq), 1.0 - fract(tq)) * vec2(2.2, 9.0); diffuseColor.rgb *= 1.0 + ((h21(floor(tq)) - 0.5) * 0.06 - (1.0 - smoothstep(0.02, 0.06 + tf, min(td.x, td.y))) * 0.15) * tv; float ch = fb(vTe * 0.11 + 7.3); diffuseColor.rgb *= 1.0 - 0.26 * smoothstep(0.52, 0.66, ch) + 0.10 * smoothstep(0.42, 0.30, ch);';
      if (o.nubes) { code += V3.glslPasto; sh.uniforms.uPa = V3.UR.uPa; } if (o.nubes) code += ' float nb = fb(vWP.xz*0.0035 + vec2(uT*0.006, uT*0.004)); diffuseColor.rgb *= 1.0 - 0.18*smoothstep(0.52, 0.72, nb);'; /* sombras de nubes que pasan */
      if (o.agua) code = ' float w1 = vn(vWP.xz*0.09 + vec2(uT*0.05, uT*0.03)), w2 = vn(vWP.xz*0.23 - vec2(uT*0.07, -uT*0.04)); float ol = w1*0.6 + w2*0.4; diffuseColor.rgb *= 0.86 + ol*0.34; float br = smoothstep(0.80, 0.93, vn(vWP.xz*0.55 + vec2(uT*0.18, uT*0.11))); diffuseColor.rgb += br*0.16; diffuseColor.a = ' + (o.alfa || 0.78).toFixed(2) + ' + ol*0.1;';
      if (!o.agua) { code += V3.glslNieve(o.via ? 'uNvC' : 'uNv.w', o.via ? '0.55' : '0.96', '(vn(vWP.xz * 0.55) * 0.5 + vn(vWP.xz * 0.09) * 0.5)', 'step(' + (V3.CFG.WL + 0.15).toFixed(2) + ', vWP.y)'); sh.uniforms.uNv = V3.UR.uNv; sh.uniforms.uNvC = V3.UR.uNvC; }
      let fs = (o.nubes ? 'uniform vec4 uPa;\n' : '') + (o.agua ? '' : 'uniform vec4 uNv; uniform float uNvC;\n') + (o.techo ? 'varying vec2 vTe;\n' : '') + (o.orilla ? 'uniform float uRoca;\n' : '') + fn + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n' + code);
      if (o.real) { /* reflejo del cielo con fresnel y brillo del sol (sin mapa de entorno: barato) */
        const R = o.real, br = (R.brillo || 0).toFixed(3), rug = (R.rug || 40).toFixed(1);
        sh.uniforms.uUpV = V3.UR.uUpV; sh.uniforms.uSunV = V3.UR.uSunV; sh.uniforms.uSunC = V3.UR.uSunC; sh.uniforms.uSkyT = V3.UR.uSkyT; sh.uniforms.uSkyH = V3.UR.uSkyH; sh.uniforms.uDia = V3.UR.uDia;
        if (br !== '0.000') fs = fs.replace('#include <opaque_fragment>', ' { vec3 Vv = normalize(vViewPosition), Nv = normalize(normal); float ndv = clamp(dot(Nv, Vv), 0.0, 1.0); float fre = pow(1.0 - ndv, 3.0); vec3 Rr = reflect(-Vv, Nv); float up = dot(Rr, uUpV); vec3 sk = mix(uSkyH, uSkyT, smoothstep(0.0, 0.8, up)); sk = mix(uSkyH * 0.5, sk, smoothstep(-0.12, 0.02, up)); float sp = pow(max(dot(Rr, uSunV), 0.0), ' + rug + '); outgoingLight += (sk * (' + br + ' * 0.3 + fre * ' + br + ') + uSunC * sp * ' + br + ' * 1.2) * step(0.5, uQ) * uDia; }\n#include <opaque_fragment>');
      }
      sh.fragmentShader = (o.real ? 'uniform vec3 uUpV, uSunV, uSunC, uSkyT, uSkyH; uniform float uDia;\n' : '') + fs;
    };
    mat.customProgramCacheKey = () => 'det' + JSON.stringify(o); mat.needsUpdate = true; return mat;
  };
  M.terrenoLejos = V3.detalle(new T.MeshLambertMaterial({ vertexColors: true }), { lejos: true, amp: 0.22, sc: 0.09, grano: 0.09, nubes: true, real: { sat: 0.95, mugre: 0.0 } }); /* fuera del mapa el mar es una lámina a ras de agua: sin franja de orilla */
  V3.detalle(M.terrain, { orilla: true, amp: 0.22, sc: 0.09, grano: 0.09, nubes: true, real: { sat: 0.95, mugre: 0.0 } });
  /* ---- fachadas: el mapa de relieve da volumen (juntas, marcos, huecos hundidos con su sombra), el vidrio refleja cielo y ciudad, y cada ventana es distinta ---- */
  V3.fachada = function (mat, rel, o) {
    mat.onBeforeCompile = function (sh) {
      const U = V3.UR; Object.assign(sh.uniforms, { uRel: { value: rel }, uQ: U.uQ, uUpV: U.uUpV, uSunV: U.uSunV, uSunC: U.uSunC, uSkyT: U.uSkyT, uSkyH: U.uSkyH, uDia: U.uDia });
      sh.vertexShader = 'varying vec3 vWP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWP = (modelMatrix * vec4(transformed, 1.0)).xyz;');
      const F = (v) => v.toFixed(3);
      const cab = 'varying vec3 vWP; uniform sampler2D uRel; uniform float uQ, uDia; uniform vec3 uUpV, uSunV, uSunC, uSkyT, uSkyH;\n float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }\n float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }\n float fb(vec2 p){ return vn(p)*0.5+vn(p*2.1)*0.3+vn(p*4.3)*0.2; }\n';
      const color = ` vec4 rl = texture2D(uRel, vMapUv); vec2 cel = floor(vMapUv * ${o.local ? 'vec2(2.0, 4.0)' : '4.0'}); float w1 = h21(cel * 0.173 + 0.31), w2 = h21(cel.yx * 0.291 + 4.7), w3 = h21(cel * 0.377 + 9.1), vid = rl.g, real = step(0.5, uQ); vec3 mapa = diffuseColor.rgb;
 #include <color_fragment>
 diffuseColor.rgb = mix(diffuseColor.rgb, mapa * ${o.vidrio ? 'mix(vec3(1.0), vColor.rgb, 0.8)' : 'vec3(1.0)'} * ${o.local ? '1.0' : 'mix(1.0, 0.30 + 0.34 * w1, real)'}, vid * ${o.local ? '1.0' : '0.92'});
 float intF = 0.0; vec3 inCol = vec3(1.0);
 /* interior falso con paralaje: cada ventana es un cuarto (caja con fondo, techo, piso y paredes) que se desplaza al mover la cámara */
 if (uQ > 0.5 && vid > 0.3) { float pxu2 = max(length(dFdx(vMapUv)), length(dFdy(vMapUv))); intF = (1.0 - smoothstep(0.012, 0.05, pxu2)) * smoothstep(0.3, 0.7, vid);
  if (intF > 0.01) { vec3 Ng0 = normalize(cross(dFdx(-vViewPosition), dFdy(-vViewPosition))); vec3 Vv0 = normalize(vViewPosition); if (dot(Ng0, Vv0) < 0.0) Ng0 = -Ng0;
   vec3 T0 = normalize(cross(uUpV, Ng0)), B0 = cross(Ng0, T0), rd = -Vv0, rt = vec3(dot(rd, T0), dot(rd, B0), -dot(rd, Ng0));
   vec2 fq = fract(vMapUv * ${o.local ? 'vec2(2.0, 4.0)' : '4.0'}) - 0.5; vec3 ro = vec3(fq, 0.0); float Dp = 0.9;
   vec3 tm = vec3(rt.x > 0.0 ? (0.5 - ro.x) / rt.x : (-0.5 - ro.x) / min(rt.x, -0.0001), rt.y > 0.0 ? (0.5 - ro.y) / rt.y : (-0.5 - ro.y) / min(rt.y, -0.0001), (Dp - ro.z) / max(rt.z, 0.001));
   float tt = min(tm.x, min(tm.y, tm.z)); vec3 hp = ro + rt * tt; float rh = h21(cel * 0.713 + 2.3), r2 = h21(cel * 0.371 + 7.7), r3 = h21(cel.yx * 0.529 + 1.9);
   /* tipo de cuarto: 0 oficina, 1 dormitorio, 2 sala, 3 vacío, 4 depósito/tienda */
   float tipo = ${o.local ? 'floor(6.0 + r2 * 2.0)' : o.vidrio ? 'mix(0.0, 5.0, step(0.35, r2))' : 'floor(r2 * 5.0)'}; vec3 wall;
   if (tipo < 1.0) wall = mix(vec3(0.82, 0.84, 0.86), vec3(0.70, 0.76, 0.84), step(0.5, w3)); else if (tipo < 2.0) wall = mix(vec3(0.90, 0.74, 0.78), vec3(0.66, 0.80, 0.90), step(0.5, w3)); else if (tipo < 3.0) wall = mix(vec3(0.90, 0.82, 0.66), vec3(0.74, 0.84, 0.68), step(0.5, w3)); else if (tipo < 4.0) wall = vec3(0.93, 0.93, 0.91); else wall = vec3(0.66, 0.62, 0.56);
   if (tipo >= 5.0) wall = tipo < 6.0 ? vec3(0.86, 0.87, 0.9) : tipo < 7.0 ? vec3(0.96, 0.92, 0.84) : vec3(0.78, 0.52, 0.42);
   wall *= 0.9 + 0.2 * rh; vec3 ic;
   if (tt >= tm.z) { ic = wall; float mx = (w1 - 0.5) * 0.6; 
    if (tipo < 1.0) { ic = mix(ic, vec3(0.30, 0.32, 0.36), step(abs(hp.x - mx), 0.24) * step(hp.y, -0.30 + 0.12 * w2)); ic = mix(ic, vec3(0.2, 0.25, 0.3), step(abs(hp.x + 0.25), 0.12) * step(abs(hp.y - 0.05), 0.1) * step(0.45, rh)); }
    else if (tipo < 2.0) { ic = mix(ic, vec3(0.78, 0.30 + 0.3 * w1, 0.34), step(abs(hp.x - mx), 0.22) * step(hp.y, -0.28 + 0.1 * w2)); }
    else if (tipo < 3.0) { ic = mix(ic, vec3(0.36, 0.26, 0.2), step(abs(hp.x - mx), 0.30) * step(hp.y, -0.34 + 0.14 * w2)); ic = mix(ic, vec3(0.5, 0.64, 0.46), step(abs(hp.x + 0.22), 0.09) * step(abs(hp.y - 0.12), 0.07) * step(0.4, rh)); }
    else if (tipo >= 5.0 && tipo < 6.0) { float esc = step(0.42, fract(hp.x * 3.2 + rh)) * step(hp.y, -0.26 + 0.08 * w2); ic = mix(ic, vec3(0.36, 0.38, 0.42), esc); ic = mix(ic, vec3(0.5, 0.8, 1.0), esc * step(-0.34, hp.y) * step(0.7, fract(hp.x * 3.2 + rh + 0.3)) * 0.9); ic = mix(ic, vec3(0.5, 0.52, 0.56), step(abs(abs(hp.x) - 0.46), 0.03)); }
    else if (tipo >= 6.0 && tipo < 7.0) { float fy = fract(hp.y * 3.0 + 0.2), cx = floor(hp.x * 6.0 + rh * 9.0); vec3 prod = 0.45 + 0.5 * sin(vec3(1.0, 2.1, 3.3) * cx); float pm = step(0.1, fract(hp.x * 6.0)) * step(fract(hp.x * 6.0), 0.85) * step(0.08, fy) * step(fy, 0.5); ic = mix(ic, prod, pm); ic = mix(ic, vec3(0.45, 0.4, 0.36), step(abs(fy - 0.04), 0.04)); float man = step(abs(hp.x - (w1 - 0.5) * 0.5), 0.07) * step(hp.y, 0.28) * step(-0.32, hp.y); ic = mix(ic, mix(vec3(0.12, 0.12, 0.14), vec3(0.75, 0.2, 0.3), step(0.5, w3)), man); }
    else if (tipo >= 7.0) { float mesa = step(abs(fract(hp.x * 3.0 + rh) - 0.5), 0.22) * step(hp.y, -0.2) * step(-0.34, hp.y); ic = mix(ic, vec3(0.95, 0.93, 0.88), mesa); ic = mix(ic, vec3(0.3, 0.2, 0.15), step(abs(hp.y + 0.38), 0.05)); }
    else if (tipo >= 4.0) { float est = step(0.5, fract(hp.y * 4.0)) * step(abs(hp.x), 0.42); ic = mix(ic, vec3(0.42, 0.34, 0.26), est * 0.8); } }
   else if (tt >= tm.y) ic = rt.y > 0.0 ? vec3(0.94, 0.93, 0.9) : (tipo >= 7.0 ? vec3(0.35, 0.22, 0.15) : tipo >= 6.0 ? vec3(0.86, 0.85, 0.8) : tipo >= 5.0 ? vec3(0.34, 0.35, 0.38) : tipo < 1.0 ? vec3(0.28, 0.3, 0.34) : tipo < 3.0 ? vec3(0.40, 0.29, 0.20) : vec3(0.58, 0.56, 0.52)); else ic = wall * 0.8;
   ic *= clamp(1.15 - tt * 0.35, 0.5, 1.0); float litR = step(w2, 0.40); if (tipo >= 6.0) litR = max(litR, step(0.15, w1));
   /* lámpara de techo encendida: mancha clara arriba */
   ic += litR * 0.3 * step(0.4, hp.y) * (1.0 - smoothstep(0.0, 0.45, abs(hp.x - (w1 - 0.5) * 0.8)));
   /* cortinas y persianas en el plano de la ventana */
   float cort = ${o.local ? '0.0' : 'step(0.62, r3)'}, pers = ${o.local ? '0.0' : 'step(0.32, r3)'} * (1.0 - cort);
   if (cort > 0.5 && abs(fq.x) > 0.5 - (0.12 + 0.2 * rh)) ic = mix(vec3(0.72, 0.5, 0.45), vec3(0.45, 0.55, 0.7), step(0.5, w1)) * (0.8 + 0.2 * sin(fq.x * 90.0));
   if (pers > 0.5 && fq.y > 0.5 - (0.2 + 0.6 * w3 * w3)) ic = vec3(0.86, 0.85, 0.8) * (0.82 + 0.18 * step(0.5, fract(fq.y * 22.0)));
   inCol = ic * mix(0.35, 1.0, litR);
   diffuseColor.rgb = mix(diffuseColor.rgb, ic * 0.78 * mix(vec3(1.0), vec3(0.82, 0.92, 1.0), step(0.7, h21(cel * 0.9 + 3.3)) * 0.8), intF); } }
 { float gz = fb(vec2((vWP.x + vWP.z) * 0.09, vWP.y * 0.035)), gz2 = vn(vec2((vWP.x - vWP.z) * 0.8, vWP.y * 0.11)); diffuseColor.rgb *= 1.0 - uQ * (1.0 - vid) * ${F(o.mugre)} * (smoothstep(0.5, 0.85, gz) * 0.8 + gz2 * 0.35); float lm = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)); diffuseColor.rgb = mix(vec3(lm), diffuseColor.rgb, 0.9); }`;
      const normal = `#include <normal_fragment_maps>
 vec3 Ng = normal; float pxu = max(length(dFdx(vMapUv)), length(dFdy(vMapUv)));
 if (uQ > 0.5) { vec2 ux = dFdx(vMapUv), uy = dFdy(vMapUv); float cerca = 1.0 - smoothstep(0.008, 0.035, pxu);
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition), R1 = cross(sy, Ng), R2 = cross(Ng, sx); float det = dot(sx, R1);
  float hx = texture2D(uRel, vMapUv + ux).r - rl.r, hy = texture2D(uRel, vMapUv + uy).r - rl.r; vec3 gr = sign(det) * (hx * R1 + hy * R2) * ${F(o.hondo)} * cerca;
  normal = normalize(abs(det) * Ng - gr);
  float sn = dot(uSunV, Ng); if (sn > 0.02) { vec3 Tg = normalize(cross(uUpV, Ng)); vec2 of = vec2(dot(uSunV, Tg), dot(uSunV, uUpV)) / max(sn, 0.22) * vec2(0.078, 0.076) * ${F(o.hondo)} * 0.8; float hs = max(texture2D(uRel, vMapUv + of).r, texture2D(uRel, vMapUv + of * 0.5).r); diffuseColor.rgb *= 1.0 - 0.5 * smoothstep(0.12, 0.34, hs - rl.r) * (1.0 - smoothstep(0.02, 0.06, pxu)); }
 }`;
      const luz = `#include <emissivemap_fragment>
 { float fila = h21(vec2(cel.y * 0.61, floor(cel.x / 8.0) * 0.37)); float on = step(w2, ${o.local ? '0.86' : o.vidrio ? 'mix(0.12, 0.72, step(0.55, fila))' : '0.40'}); totalEmissiveRadiance *= mix(vec3(1.0), inCol * 1.5, intF) * rl.b * on * ${o.local ? '(mapa * 1.8 + 0.12)' : '1.0'} * mix(vec3(1.0, 0.72, 0.38), vec3(0.86, 0.92, 1.0), step(${o.vidrio ? '0.45' : '0.86'}, w3)) * (0.35 + 0.95 * w1 * w1); }`;
      const refl = ` if (uQ > 0.5) { vec3 Vv = normalize(vViewPosition), Nv = normalize(mix(normal, Ng, vid) + vid * ((w1 - 0.5) * 0.035 * cross(uUpV, Ng) + (w3 - 0.5) * 0.03 * uUpV)); float ndv = clamp(dot(Nv, Vv), 0.0, 1.0); vec3 Rr = reflect(-Vv, Nv), Wr = inverseTransformDirection(Rr, viewMatrix);
  vec3 sk = mix(uSkyH * 1.05, uSkyT * 0.9, smoothstep(0.02, 0.75, Wr.y));
  float az = atan(Wr.z, Wr.x) * 11.0 + (vWP.x - vWP.z) * 0.006, ia = floor(az), alto = 0.06 + 0.42 * h21(vec2(ia * 0.17, 3.1)) - vWP.y * 0.0016; vec3 cd = mix(vec3(0.10, 0.10, 0.11), vec3(0.30, 0.26, 0.21), h21(vec2(ia * 0.31, 8.2))); cd *= 0.75 + 0.35 * step(0.45, fract(Wr.y * 46.0)); 
  sk = mix(sk, cd, (1.0 - smoothstep(alto - 0.012, alto + 0.012, Wr.y)) * 0.85); sk = mix(sk, vec3(0.11, 0.11, 0.11), smoothstep(0.0, -0.10, Wr.y));
  sk += vec3(0.55, 0.58, 0.62) * smoothstep(0.86, 1.0, sin((vWP.x + vWP.z) * 0.33 + vWP.y * 0.45 + w1 * 3.0)) * vid * 0.3 * uDia + vec3(0.18, 0.2, 0.24) * vid * smoothstep(0.55, 0.0, ndv) * uDia; /* destellos en diagonal y brillo rasante */
  float fr = pow(1.0 - ndv, 4.0), kv = (${F(o.reflejo)} + ${F(1 - o.reflejo)} * fr) * (1.0 - 0.3 * intF), km = ${F(o.brillo)} * (0.25 + fr); float sp = pow(max(dot(Rr, uSunV), 0.0), mix(14.0, 260.0, vid));
  outgoingLight = mix(outgoingLight, sk * uDia, mix(km, kv, vid) * 0.92) + uSunC * sp * mix(${F(o.brillo)} * 0.5, 1.6, vid) * uDia * clamp(dot(uSunV, Ng) * 6.0, 0.0, 1.0); }
#include <opaque_fragment>`;
      sh.fragmentShader = cab + sh.fragmentShader.replace('#include <color_fragment>', color).replace('#include <normal_fragment_maps>', normal).replace('#include <emissivemap_fragment>', luz).replace('#include <opaque_fragment>', refl);
    };
    mat.customProgramCacheKey = () => 'fach' + JSON.stringify(o); mat.needsUpdate = true;
  };
  for (const k in REL) V3.fachada(M.facade[k], REL[k], { vidrio: k === 'vidrio', local: k === 'local', hondo: k === 'vidrio' ? 0.12 : k === 'metal' ? 0.16 : 0.34, mugre: k === 'vidrio' ? 0.02 : 0.08, reflejo: k === 'vidrio' ? 0.5 : k === 'cinta' ? 0.34 : k === 'local' ? 0.12 : 0.2, brillo: k === 'metal' ? 0.3 : 0.04 });
  V3.detalle(M.techo, { techo: true, amp: 0.05, sc: 0.4, grano: 0.09, real: { brillo: 0.03, rug: 10, mugre: 0.0, sat: 0.95 } });
  V3.detalle(M.road, { via: 1, amp: 0.10, sc: 0.5, grano: 0.14, real: { brillo: 0.07, rug: 18, mugre: 0.0, sat: 1 } });
  V3.detalle(M.roadV, { via: 1, amp: 0.10, sc: 0.5, grano: 0.14, real: { brillo: 0.07, rug: 18, mugre: 0.0, sat: 1 } });
  V3.detalle(M.plain, { amp: 0.06, sc: 0.4, grano: 0.07, real: { brillo: 0.05, rug: 14, mugre: 0.05, sat: 0.93 } });
  V3.detalle(M.water, { agua: true, alfa: 0.78 }); M.water.opacity = 1; M.water.transparent = true;
  (function tic() { V3.uTime.value = performance.now() / 1000; requestAnimationFrame(tic); })();
  /* noche: 0 (día) a 1 (noche) */
  V3.setNight = function (n) {
    V3.nightK = n;
    for (const k in REL) M.facade[k].emissive.setScalar(k === 'local' ? n * 0.8 + 0.30 : n * 0.62);
    M.glow.color.setScalar(0.25 + 0.75 * n);
  };

  /* Constructor de mallas con color por vértice (una por material) */
  class MB {
    constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; }
    vert(x, y, z, nx, ny, nz, u, v, col) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.uv.push(u, v); this.c.push(col.r, col.g, col.b); return this.p.length / 3 - 1; }
    quad(a, b, c, d, col, uw, uh) { /* a,b,c,d en sentido antihorario visto desde fuera */
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      let du = 0, dv = 0; if (this.celda) { du = this.celda[0]; dv = this.celda[1]; } else if (this.fach) { let h = Math.imul(Math.round(a[0] * 10), 73856093) ^ Math.imul(Math.round(a[2] * 10), 19349663) ^ Math.imul(Math.round(a[1] * 10), 83492791); h = Math.imul(h ^ (h >>> 15), 1274126177); h ^= h >>> 13; du = (h & 63) / 4; dv = ((h >> 8) & 15) / 4; } /* fachadas: cada pared empieza en otra casilla del dibujo, así no se repite la misma ventana */
      const w = uw || 1, h = uh || 1, i0 = this.vert(a[0], a[1], a[2], nx, ny, nz, du, dv, col), i1 = this.vert(b[0], b[1], b[2], nx, ny, nz, du + w, dv, col),
        i2 = this.vert(c[0], c[1], c[2], nx, ny, nz, du + w, dv + h, col), i3 = this.vert(d[0], d[1], d[2], nx, ny, nz, du, dv + h, col);
      this.i.push(i0, i1, i2, i0, i2, i3);
    }
    tri(a, b, c, col) {
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const i0 = this.vert(a[0], a[1], a[2], nx, ny, nz, 0, 0, col), i1 = this.vert(b[0], b[1], b[2], nx, ny, nz, 1, 0, col), i2 = this.vert(c[0], c[1], c[2], nx, ny, nz, 0, 1, col);
      this.i.push(i0, i1, i2);
    }
    get empty() { return this.i.length === 0; }
    geometry() { const o = V3.compacto(this), g = new T.BufferGeometry(); atributos(g, o); g.setIndex(new T.BufferAttribute(o.i, 1)); return g; }
  }
  V3.MB = MB;
  /* MB para la red de vías: escribe directo en arreglos tipados que crecen al doble y se reutilizan de un cuadro a otro (reset). Con listas normales,
     redibujar unos cuadros creaba millones de números sueltos y el navegador se paraba a limpiarlos en cada trazo */
  class Indices {
    constructor() { this.a = new Uint32Array(1 << 15); this.length = 0; }
    push(...v) { if (this.length + v.length > this.a.length) { const b = new Uint32Array(Math.max(this.a.length * 2, this.length + v.length)); b.set(this.a); this.a = b; } for (let k = 0; k < v.length; k++) this.a[this.length++] = v[k]; return this.length; }
  }
  class MBVia extends MB {
    constructor() { super(); this.cap = 1 << 14; this.nv = 0; this.fuera = false; this.p = new Float32Array(this.cap * 3); this.n = new Int8Array(this.cap * 4); this.uv = new Float32Array(this.cap * 2); this.c = new Float32Array(this.cap * 3); this.i = new Indices(); }
    reset() { this.nv = 0; this.i.length = 0; this.fuera = false; return this; }
    vert(x, y, z, nx, ny, nz, u, v, col) {
      const k = this.nv++; if (k >= this.cap) { this.cap *= 2; for (const [q, m] of [['p', 3], ['n', 4], ['uv', 2], ['c', 3]]) { const b = new this[q].constructor(this.cap * m); b.set(this[q]); this[q] = b; } }
      const a = k * 3, b = k * 4, r = col.r, g = col.g, l = col.b;
      this.p[a] = x; this.p[a + 1] = y; this.p[a + 2] = z; this.n[b] = Math.round(nx * 127); this.n[b + 1] = Math.round(ny * 127); this.n[b + 2] = Math.round(nz * 127); this.uv[k * 2] = u; this.uv[k * 2 + 1] = v; this.c[a] = r; this.c[a + 1] = g; this.c[a + 2] = l;
      if (!(r >= 0 && r <= 1 && g >= 0 && g <= 1 && l >= 0 && l <= 1)) this.fuera = true; return k;
    }
    geometry() {
      const n = this.nv, g = new T.BufferGeometry(); let c = this.c.slice(0, n * 3); if (!this.fuera) { const o = new Uint16Array(n * 3); for (let k = 0; k < o.length; k++) o[k] = Math.round(c[k] * 65535); c = o; }
      atributos(g, { p: this.p.slice(0, n * 3), n: this.n.slice(0, n * 4), uv: this.uv.slice(0, n * 2), c }); g.setIndex(new T.BufferAttribute(n > 65535 ? this.i.a.slice(0, this.i.length) : new Uint16Array(this.i.a.subarray(0, this.i.length)), 1)); return g;
    }
  }
  V3.MBVia = MBVia;
  /* formato compacto por vértice: posición y uv en 32 bits, normal en 8 y color en 16 (30 bytes en vez de 44). Un color fuera de 0…1 (luces) se queda en 32 bits */
  const normales = (a) => { const n = a.length / 3, o = new Int8Array(n * 4); for (let k = 0; k < n; k++) { o[k * 4] = Math.round(a[k * 3] * 127); o[k * 4 + 1] = Math.round(a[k * 3 + 1] * 127); o[k * 4 + 2] = Math.round(a[k * 3 + 2] * 127); } return o; };
  const colores = (a) => { for (let k = 0; k < a.length; k++) if (!(a[k] >= 0 && a[k] <= 1)) return Float32Array.from(a); const o = new Uint16Array(a.length); for (let k = 0; k < a.length; k++) o[k] = Math.round(a[k] * 65535); return o; };
  const atributos = (g, o) => { g.setAttribute('position', new T.BufferAttribute(o.p, 3)); g.setAttribute('normal', new T.BufferAttribute(o.n, 4, true)); g.setAttribute('uv', new T.BufferAttribute(o.uv, 2)); g.setAttribute('color', new T.BufferAttribute(o.c, 3, o.c instanceof Uint16Array)); };
  /* versión compacta (arreglos tipados) de un MB terminado. b = primer vértice al que apuntan los índices (0 mientras no es una vista de una malla unida) */
  /* geometría a partir de una malla ya compactada (edificios terminados) */
  V3.geoDeCompacto = (o) => { const g = new T.BufferGeometry(); atributos(g, o); g.setIndex(new T.BufferAttribute(o.i, 1)); return g; };
  V3.compacto = (mb) => ({ p: Float32Array.from(mb.p), n: normales(mb.n), uv: Float32Array.from(mb.uv), c: colores(mb.c), i: mb.p.length / 3 > 65535 ? Uint32Array.from(mb.i) : Uint16Array.from(mb.i), b: 0, empty: !mb.i.length });
  /* une varios compactos en una sola geometría. Con vistas = true cada pieza pasa a ser una ventana sobre la malla unida: no queda una segunda copia en memoria */
  V3.unir = function (lista, vistas) {
    let nv = 0, ni = 0, f32 = false; for (const o of lista) { nv += o.p.length / 3; ni += o.i.length; if (!(o.c instanceof Uint16Array)) f32 = true; }
    const p = new Float32Array(nv * 3), n = new Int8Array(nv * 4), uv = new Float32Array(nv * 2), c = f32 ? new Float32Array(nv * 3) : new Uint16Array(nv * 3), ix = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni); let v = 0, k = 0;
    for (const o of lista) {
      const m = o.p.length / 3, k0 = k, b = o.i, d = v - (o.b || 0); p.set(o.p, v * 3); n.set(o.n, v * 4); uv.set(o.uv, v * 2);
      if (f32 && o.c instanceof Uint16Array) for (let q = 0; q < m * 3; q++) c[v * 3 + q] = o.c[q] / 65535; else c.set(o.c, v * 3);
      for (let q = 0; q < b.length; q++) ix[k++] = b[q] + d;
      if (vistas) { o.p = p.subarray(v * 3, (v + m) * 3); o.n = n.subarray(v * 4, (v + m) * 4); o.uv = uv.subarray(v * 2, (v + m) * 2); o.c = c.subarray(v * 3, (v + m) * 3); o.i = ix.subarray(k0, k); o.b = v; }
      v += m;
    }
    const g = new T.BufferGeometry(); atributos(g, { p, n, uv, c }); g.setIndex(new T.BufferAttribute(ix, 1)); return g;
  };
})();
