/* Valletrópolis v3 — publicidad: vallas, letreros y pantallas que el jugador coloca y que pagan Ⓥ al día según la gente y los autos que pasan.
   Marcas inventadas, en plan parodia de las mecánicas del juego. Cuestan paisaje y felicidad cerca; las leyes «Publicidad limitada» y «Prohibir la publicidad» las frenan.
   Los objetos son servicios comunes (guardado, demolición, ficha) con categoría 'pu'. Los paneles los anima animaciones.js (m: 'pub') llamando a V3.Pub.anima. */
(function () {
  'use strict';
  const V3 = window.V3, T = THREE, S = V3.Servicios, F = (n) => V3.fmtNum(Math.round(n)), C = (h) => new T.Color(h), cl = V3.clamp;
  /* marcas: nombre, eslogan y colores. c(j) da un peso extra cuando lo que pasa en la ciudad viene a cuento del chiste */
  const MARCAS = [
    { n: 'Atascoil™', s: 'Tu atasco, nuestra especialidad. Llega tarde con estilo.', bg: '#e8c33b', fg: '#222222', c: (j) => (j.sim.pop > 3000 ? 1.5 : 0) },
    { n: 'Banco del Déficit', s: 'Préstamos hasta que la ciudad quiebre.', bg: '#2f6fb5', fg: '#ffffff', c: (j) => (j.sim.dinero < 0 || (j.sim.deudas || []).length ? 4 : 0) },
    { n: 'Impuestos S.A.', s: '¡Sube 1 % y nadie protesta! (Protestan todos.)', bg: '#e2453c', fg: '#ffffff', c: (j) => { const t = j.sim.impuestos[1]; return (t[0] + t[1] + t[2]) / 3 > 10 ? 4 : 0; } },
    { n: 'Demanda Zero', s: 'Zona R, C o I: construye y que nadie venga.', bg: '#3aa87a', fg: '#ffffff', c: (j) => ((j.sim.pop || 0) < 400 ? 3 : 0) },
    { n: 'Protestas Express', s: 'Pancartas listas en 5 minutos.', bg: '#8b5a3c', fg: '#ffffff', c: (j) => { const f = j.servicios.felicidad; return f != null && f < 45 ? 4 : 0; } },
    { n: 'Bomberos Tardíos', s: 'Llegamos cuando ya no hay nada que apagar.', bg: '#6a4fb0', fg: '#ffffff', c: (j) => (V3.Des && V3.Des.act && V3.Des.act.length ? 4 : 0) },
    { n: 'Semáforo Eterno', s: 'Siempre en rojo, garantizado.', bg: '#222222', fg: '#ffd84a', c: () => 0 },
    { n: 'Residencias Ciudad Fantasma', s: 'Viviendas vacías, vistas increíbles.', bg: '#c9c2b6', fg: '#222222', c: () => 0 },
    { n: 'Tubería Feliz', s: 'Agua cortada hoy, mañana tal vez.', bg: '#1e8fa8', fg: '#ffffff', c: (j) => { const a = j.servicios.res && j.servicios.res.ag; return a && a.dem > a.prod ? 4 : 0; } },
    /* parodias de la vida real: se reconoce el producto, no la marca (nombres y colores inventados) */
    { n: 'Cola-Lapso', s: 'Destapa la felicidad. Azúcar no incluida en el precio.', bg: '#5a2e1c', fg: '#f3d9a0', c: () => 0 },
    { n: 'Burger Rey Tuerto', s: 'Mira lo que ve con un solo ojo: ¡combo gigante!', bg: '#f09a2a', fg: '#3a1a0a', c: () => 0 },
    { n: 'Pollo Frito Coronel Migas', s: 'Receta secreta, colesterol público.', bg: '#7a1f2b', fg: '#fff4d6', c: () => 0 },
    { n: 'Banco Rapiña', s: 'Tu dinero, en buenas manos. Las nuestras.', bg: '#1c4a3a', fg: '#e9d77a', c: (j) => (j.sim.dinero < 0 ? 2 : 0) },
    { n: 'Telefonía Sin-Señal', s: 'Ilimitado* (*hasta el primer mensaje).', bg: '#6b3fa0', fg: '#ffffff', c: () => 0 },
    { n: 'Pera Phone', s: 'Igual que el anterior, pero 900 más caro.', bg: '#d8dde2', fg: '#222222', c: () => 0 },
    { n: 'Autos Torpedo', s: 'Cero a cien… en cuanto se acabe el atasco.', bg: '#30343a', fg: '#ff9a3c', c: (j) => (j.sim.pop > 3000 ? 1.5 : 0) },
    { n: 'Cerveza Doble Resaca', s: 'Bebe con moderación. Nosotros no.', bg: '#e0a82a', fg: '#2b1a05', c: () => 0 },
    { n: 'Ron Capitán Cojo', s: 'Siete años de añejamiento, siete minutos de memoria.', bg: '#3a1a12', fg: '#f0c878', c: () => 0 },
    { n: 'Aerolíneas Turbulencia', s: 'Vuela con nosotros. Tu maleta, quién sabe.', bg: '#1f6f9a', fg: '#ffffff', c: () => 0 },
    { n: 'Café Estrellado', s: 'Tu nombre mal escrito en un vaso de 7 Ⓥ.', bg: '#2b5a43', fg: '#f4ecd8', c: () => 0 },
    { n: 'Seguros Ni Pío', s: 'Cubrimos todo menos lo que te pasó.', bg: '#3a5fa8', fg: '#f7e36a', c: (j) => (V3.Des && V3.Des.act && V3.Des.act.length ? 3 : 0) },
    { n: 'Zapatillas Zancada', s: 'Solo hazlo. Mañana. O el otro.', bg: '#ffffff', fg: '#1a1a1a', c: () => 0 },
  ];
  /* tipos: tarifa Ⓥ/día con exposición normal · r alcance (m) · pes puntos de felicidad que quita a quien tiene el cartel a la vista · pw,ph tamaño del panel (m) · rot segundos entre anuncios (0 = contrato fijo) */
  const TIPOS = [
    { id: 'p_tot', n: 'Letrero de fachada', ic: '🪧', w: 6, d: 4, costo: 900, mant: 0, tarifa: 15, r: 150, pes: 0.2, pw: 3, ph: 4, rot: 0, desc: 'Un letrero alto junto a la calle. Barato, casi no molesta y paga poco.' },
    { id: 'p_parada', n: 'Anuncio de parada', ic: '🚏', w: 6, d: 3, costo: 1500, mant: 0, tarifa: 25, r: 200, pes: 0.2, pw: 1.4, ph: 2.1, rot: 0, desc: 'Vitrina iluminada para paradas de bus y aceras con paso de gente.' },
    { id: 'p_azotea', n: 'Valla de azotea', ic: '📰', w: 14, d: 8, costo: 3500, mant: 0, tarifa: 40, r: 300, pes: 0.5, pw: 12, ph: 4, rot: 0, desc: 'Estructura alta sobre una caseta, como las de las azoteas. Se ve desde lejos.' },
    { id: 'p_valla', n: 'Valla de carretera', ic: '🛣️', w: 22, d: 6, costo: 7000, mant: 0, tarifa: 90, r: 600, pes: 1, pw: 18, ph: 6, rot: 0, desc: 'Junto a autopistas y avenidas: cuantos más autos pasen, más paga.' },
    { id: 'p_led', n: 'Pantalla LED', ic: '📺', w: 12, d: 6, costo: 16000, mant: 30, tarifa: 220, r: 350, pes: 1.5, pw: 9, ph: 5, rot: 12, led: 1, desc: 'Cambia de anuncio cada pocos segundos y brilla de noche. Gasta luz y molesta más.' },
    { id: 'p_plaza', n: 'Plaza de pantallas', ic: '🌆', w: 32, d: 14, costo: 90000, mant: 120, tarifa: 600, r: 450, pes: 2, pw: 9, ph: 12, rot: 9, led: 1, desc: 'Tres pantallas gigantes para el centro más denso. Solo rinde con mucha gente.' },
  ];
  const POR = {}; for (const t of TIPOS) { POR[t.id] = t; S.registrar({ id: t.id, cat: 'pu', n: t.n, ic: t.ic, w: t.w, d: t.d, costo: t.costo, mant: t.mant, m: 'pub', desc: t.desc + ' Paga hasta Ⓥ ' + F(t.tarifa * 2) + ' al día.' }); }
  /* leyes (se suman a las de Gobierno → Leyes) */
  for (const o of [
    { id: 'pubLimite', g: 'Economía', ic: '📢', n: 'Publicidad limitada', d: 'Los anuncios pagan 30 % menos pero molestan 60 % menos.', c: 0, e: { pub: 0.7, pubfel: 0.4 } },
    { id: 'pubProhibida', g: 'Economía', ic: '🚫', n: 'Prohibir la publicidad', d: 'Los carteles no pagan nada, pero la ciudad se ve más limpia y la gente lo agradece.', c: 0, e: { pub: 0, pubfel: 0 }, fel: 1.5 },
  ]) { V3.Ord.LISTA.push(o); V3.Ord.X[o.id] = o; }

  const Pub = (V3.Pub = { TIPOS, POR, MARCAS, fel: 0, res: { ing: 0, n: 0 }, _n: 0, _t: new Map() });
  /* marca que toca ahora: azar fijo por cartel y turno, con más peso a la que viene a cuento */
  Pub.marca = (j, seed, slot) => {
    const w = MARCAS.map((m) => 1 + (m.c(j) || 0)), tot = w.reduce((a, b) => a + b, 0); let h = Math.sin(seed * 12.9898 + slot * 78.233) * 43758.5453; h = (h - Math.floor(h)) * tot; for (let i = 0; i < w.length; i++) { h -= w[i]; if (h <= 0) return i; } return 0;
  };
  /* textura del anuncio: color de la marca, nombre grande y eslogan */
  Pub.tex = (k, asp) => {
    const key = k + ':' + asp.toFixed(2); let t = Pub._t.get(key); if (t) return t;
    const m = MARCAS[k], W = 512, H = Math.round(cl(W / asp, 128, 1024)), cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d');
    g.fillStyle = m.bg; g.fillRect(0, 0, W, H); g.strokeStyle = m.fg; g.lineWidth = 6; g.strokeRect(10, 10, W - 20, H - 20); g.fillStyle = m.fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const words = m.n.split(' '), lines = asp < 1.4 && words.length > 1 ? words : [m.n]; let fs = Math.min(H * 0.3 / lines.length * 1.6, 120); g.font = 'bold ' + fs + 'px sans-serif'; const mw = Math.max(...lines.map((l) => g.measureText(l).width)); if (mw > W * 0.84) { fs *= W * 0.84 / mw; g.font = 'bold ' + fs + 'px sans-serif'; }
    const y0 = H * 0.36; lines.forEach((l, i) => g.fillText(l, W / 2, y0 + (i - (lines.length - 1) / 2) * fs * 1.05));
    let sf = Math.max(16, Math.min(H * 0.085, 30)); g.font = sf + 'px sans-serif'; const ws = m.s.split(' '), ls = []; let cur = ''; for (const w of ws) { const q = cur ? cur + ' ' + w : w; if (g.measureText(q).width > W * 0.82 && cur) { ls.push(cur); cur = w; } else cur = q; } ls.push(cur);
    const top = H * 0.36 + (lines.length) * fs * 0.62 + sf; ls.forEach((l, i) => g.fillText(l, W / 2, Math.min(H - 24, top + i * sf * 1.2)));
    t = new T.CanvasTexture(cv); if ('colorSpace' in t && T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; Pub._t.set(key, t); return t;
  };
  Pub.limpiarTex = () => { for (const t of Pub._t.values()) t.dispose(); Pub._t.clear(); };

  /* ---------- modelo: estructura fija (los paneles los pone la animación) ---------- */
  const M = (V3.ModelosServ = V3.ModelosServ || {}), GR = () => C(V3.PAL.c_4a545c), CO = () => V3.tint('concreto', 0.1);
  M.pub = (E, def, SV, H) => {
    const W = V3.PiezasServ(E, H), t = POR[def.id], hw = SV.w / 2, g = GR(), id = def.id;
    const pata = (u, v, h, a) => W.caja(u - (a || 0.3), u + (a || 0.3), v - (a || 0.3), v + (a || 0.3), 0, h, g);
    if (id === 'p_tot') { pata(0, 0.5, 1.7, 0.3); W.caja(-1.7, 1.7, 0.1, 0.9, 1.7, 6.9, g); W.caja(-1.7, 1.7, 0.1, 0.9, 6.9, 7.1, C(V3.PAL.c_22262a)); }
    else if (id === 'p_parada') { W.caja(-1.1, 1.1, 0.2, 1.0, 0, 0.3, CO()); W.caja(-0.95, 0.95, 0.2, 0.8, 0.3, 2.8, g); }
    else if (id === 'p_azotea') { W.caja(-5.5, 5.5, 1.5, 6, 0, 3, CO()); W.caja(-5.5, 5.5, 1.3, 6.2, 3, 3.3, C(V3.PAL.c_22262a)); pata(-4.6, 2.2, 8.6, 0.25); pata(4.6, 2.2, 8.6, 0.25); W.caja(-6.4, 6.4, 1.8, 2.7, 8.6, 13.4, g); }
    else if (id === 'p_valla') { pata(-7, 0.5, 9, 0.35); pata(7, 0.5, 9, 0.35); W.caja(-9.4, 9.4, 0.3, 1.1, 9, 15.4, g); }
    else if (id === 'p_led') { pata(0, 0.6, 8, 0.4); W.caja(-4.8, 4.8, 0.2, 1.2, 8, 13.4, C(V3.PAL.c_22262a)); }
    else if (id === 'p_plaza') { W.caja(-15.5, 15.5, 2.5, 3.1, 0, 20, C(V3.PAL.c_33383d)); W.caja(-15.5, 15.5, -1, 3.1, 0, 0.5, CO()); for (const [u, h0, h1, ww] of [[-10, 3, 16, 9.4], [0, 3, 10, 8.4], [10, 3, 15, 9.4]]) W.caja(u - ww / 2, u + ww / 2, 1.6, 2.6, h0, h1, C(V3.PAL.c_22262a)); }
  };
  /* paneles: uno o tres por cartel; los de pantalla cambian de anuncio solos */
  Pub.anima = (rec, it, def, ancla, mesh) => {
    const t = POR[def.id]; if (!t) return; const J = rec.J, s = it.uid * 7.31 + it.x * 0.013 + it.z * 0.007;
    const esp = { p_tot: [[0, 0.04, 4.4, 3, 4]], p_parada: [[0, 0.1, 1.6, 1.4, 2.1]], p_azotea: [[0, 1.75, 11, 12, 4]], p_valla: [[0, -0.05, 12.2, 18, 6]], p_led: [[0, -0.05, 10.7, 9, 5]], p_plaza: [[-10, 1.55, 9.5, 9, 12], [0, 1.55, 6.5, 8, 6], [10, 1.55, 9, 9, 10]] }[def.id] || [];
    const pan = esp.map(([u, v, y, pw, ph], i) => {
      const g = ancla(u, v, it.y0 + y), mt = new T.MeshBasicMaterial({ map: null, side: T.FrontSide }), p = mesh(new T.PlaneGeometry(pw, ph), mt, false); p.rotation.y = Math.PI; g.add(p); return { mt, asp: pw / ph, k: -1, i };
    });
    let slot = -1e9; rec.tareas.push((tt, dt, V) => {
      const sl = t.rot ? Math.floor(tt / t.rot) : Math.floor(tt / 400); if (sl !== slot) { slot = sl; pan.forEach((q) => { const k = Pub.marca(J, s + q.i * 3.7, sl); if (k !== q.k) { q.k = k; q.mt.map = Pub.tex(k, q.asp); q.mt.needsUpdate = true; } }); }
      const b = t.led ? 1 : 0.4 + 0.6 * V.dia; for (const q of pan) q.mt.color.setScalar(b);
    });
  };

  /* ---------- cuentas: se llama desde servicios.calcular ---------- */
  Pub.calcular = (j, r) => {
    const sim = j.sim, its = j.servicios.items.filter((i) => i.def.m === 'pub'), ley = V3.Ord.k(sim, 'pub'), lf = V3.Ord.k(sim, 'pubfel');
    if (!its.length) { Pub.fel = 0; Pub.res = { ing: 0, n: 0, fel: 0 }; return; }
    if (its.some((i) => i.pubI == null) || (Pub._n++ % 8) === 0) {
      const lotes = [...j.edificios.lotes.values()].filter((l) => l.info && (l.info.pop || l.info.emp)), movs = j.vida ? j.vida.movs.filter((m) => !m.dead && m.mesh && m.mesh.userData.veh) : [], pop = Math.max(1, sim.pop || 0);
      for (const it of its) {
        const t = POR[it.id]; let gente = 0, cerca = 0, autos = 0, otros = 0;
        for (const l of lotes) { const d = Math.hypot(l.cx - it.x, l.cz - it.z); if (d > t.r) continue; const w = 1 - d / t.r; gente += ((l.info.pop || 0) + 0.5 * (l.info.emp || 0)) * w; cerca += (l.info.pop || 0) * w; }
        for (const m of movs) { const p = m.mesh.position, d = Math.hypot(p.x - it.x, p.z - it.z); if (d < t.r) autos += 1 - d / t.r; }
        for (const o of its) if (o !== it && Math.hypot(o.x - it.x, o.z - it.z) < 150) otros++;
        const e = gente + 15 * autos; it.pubE = e; it.pubF = cl(e / 1200, 0.1, 2) / (1 + 0.3 * otros); it.pubP = t.pes * Math.min(1, cerca / pop);
      }
    }
    let ing = 0, fel = 0; for (const it of its) { const t = POR[it.id]; it.pubI = t.tarifa * (it.pubF || 0.1) * ley * (it.abierto === false ? 0 : 1); ing += it.pubI; fel += it.pubP || 0; }
    Pub.fel = -Math.min(6, fel * lf); Pub.res = { ing, n: its.length, fel: Pub.fel }; r.ingreso += ing;
  };

  /* ---------- pestaña 📢 en Gobierno ---------- */
  const G = V3.Gob; if (G) {
    G.TABS.push(['publicidad', '📢 Publicidad']);
    G._publicidad = (j) => {
      const r = Pub.res, its = j.servicios.items.filter((i) => i.def.m === 'pub'), O = V3.Ord, sim = j.sim; G._pines(its.slice(0, 20).map((i) => ({ x: i.x, z: i.z, h: 16, t: `${i.def.ic} Ⓥ ${F(i.pubI || 0)}/día` })));
      let h = `<div class="gbK"><div><b class="pos">+Ⓥ ${F(r.ing)}</b><small>al día</small></div><div><b>${r.n}</b><small>carteles</small></div><div><b class="${r.fel < -1 ? 'neg' : ''}">${(Math.round(r.fel * 10) / 10).toLocaleString('es')}</b><small>felicidad</small></div></div>`;
      h += `<div class="gbL">${['pubLimite', 'pubProhibida'].map((id) => { const o = O.X[id], on = O.activa(sim, id); return `<button class="ley${on ? ' on' : ''}" data-ley="${id}" aria-pressed="${on}"><span class="ic">${o.ic}</span><span><b>${o.n}</b><small>${o.d}</small></span></button>`; }).join('')}</div>`;
      h += '<h4>Tus carteles</h4>' + (its.length ? its.slice(0, 30).map((i) => `<button class="gbB" data-ir="${i.x.toFixed(0)},${i.z.toFixed(0)}"><span>${i.def.ic} ${i.def.n}</span><small>${(i.pubF || 0) < 0.3 ? 'pocos ojos' : (i.pubF || 0) > 1 ? 'muy visto' : ''}</small><b class="pos">Ⓥ ${F(i.pubI || 0)}</b></button>`).join('') : '<p class="gbA">Aún no tienes carteles. Pon uno junto a una calle con mucho paso.</p>');
      h += '<h4>Colocar</h4>' + TIPOS.map((t) => `<button class="gbP seg" data-pon="${t.id}">${t.ic} ${t.n} · Ⓥ ${F(t.costo)}</button>`).join('');
      return h + '<p class="gbA">Pagan más con mucha gente y autos cerca; dos carteles pegados se estorban. Las marcas son inventadas y sus chistes cambian según lo que pase en tu ciudad.</p>';
    };
  }
})();
