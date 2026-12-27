/* Vallesol v3 — nombres de calles y barrios: automáticos según el estilo de la región, renombrables y con etiquetas sobre el mapa.
   Una «calle» es una cadena de tramos que sigue recta por los cruces (mismo nombre o sin nombre). El nombre se guarda en cada tramo (seg.nom).
   Los mapas reales importados traen sus nombres en seg.nom y en d.nombres.barrios; lo que ya existía sin nombre se queda sin nombre (idReal). */
(function () {
  'use strict';
  const T = THREE, V3 = window.V3, $ = (id) => document.getElementById(id);
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  const mulberry = (a) => () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const esc = (t) => String(t == null ? '' : t).replace(/[<>&"]/g, '');

  /* ---------- listas de nombres por estilo de región ---------- */
  const CAL = {
    norte: { n: 'Maple Oak Elm Cedar Pine Birch Walnut Chestnut Willow Sycamore Hickory Laurel Cherry Magnolia Aspen Linden Poplar Spruce Juniper Sherman Lincoln Jefferson Madison Monroe Jackson Franklin Hamilton Adams Grant Harrison Lafayette Washington Park Church Mill Bridge River Lake Hill Spring Union Water Market Center Prospect Highland Summit Ridge Orchard Meadow Garden Harbor Canal Station Depot Forest Sunset Liberty Pioneer Fairview Westfield Kingston Windsor Chester Preston Beacon Granite Cypress'.split(' '), pre: { calle: '', avenida: '', bulevar: '' }, suf: { calle: ' St', avenida: ' Ave', bulevar: ' Blvd', paseo: ' Walk', carretera: ' Rd' }, num: ['th St', 'th Ave'], numP: 0.18, main: 'Main St', aut: 'Interstate', carr: 'County Road' },
    caribe: { n: 'Duarte Mella Sánchez Luperón Independencia Restauración Libertad Palma Real Almendro Flamboyán Caoba Ceiba Coral Sol Luna Mar Brisa Playa Bahía Faro Puerto Cocotal Arrecife Colón Heredia Espaillat Bolívar Martí Sucre Bonó Cabral Altagracia Mercedes Rosario Esperanza Victoria Paz Unión Trinitaria Primavera Jazmín Orquídea Buganvilla Guayacán Jagua Batey Tamarindo Mamey Anacaona Hatuey Enriquillo Caonabo Guarionex Bonao Higüey San Pedro Santiago Santa Ana'.split(' '), pre: { calle: 'Calle ', avenida: 'Avenida ', bulevar: 'Bulevar ', paseo: 'Paseo ', carretera: 'Carretera ' }, suf: {}, num: ['Calle ', 'Avenida '], numP: 0.22, main: 'Calle Principal', aut: 'Autopista', carr: 'Carretera' },
    europa: { n: 'de la Paix|des Tilleuls|du Château|de la République|des Écoles|Victor Hugo|Jean Jaurès|des Fleurs|du Moulin|de la Gare|du Marché|des Remparts|de l’Église|du Parc|de la Liberté|des Vignes|de la Fontaine|du Port|des Lilas|Pasteur|de Lyon|de Paris|du Canal|des Arts|Voltaire|Molière|Montaigne|de la Mairie|des Roses|du Midi|du Nord|de l’Étoile|Saint-Martin|Saint-Pierre|de la Croix|des Capucins|du Théâtre|de la Source|des Platanes|Mozart|Goethe|Schiller|Kant|Bach|Erasmus|Rembrandt|Vermeer|Dante|Galileo|Verdi|Cervantes|Goya|Colón|del Carmen|Mayor|de la Reina'.split('|'), pre: { calle: 'Rue ', avenida: 'Avenue ', bulevar: 'Boulevard ', paseo: 'Promenade ', carretera: 'Route ' }, suf: {}, num: [], numP: 0, main: 'Grand-Rue', aut: 'Autoroute', carr: 'Route nationale', de: true },
    asia: { n: 'Sakura Hikari Midori Aoba Asahi Kaze Tsuki Yama Kawa Umi Hana Shiro Kuro Akai Higashi Nishi Minami Kita Chuo Fuji Takara Matsu Take Ume Momiji Kiri Shinkansen Eki Minato Sora Hoshi Ginza Ueno Shibuya Nihonbashi Yanagi Kamome Tora Ryu Wada Meiji Showa Heian Nara Kyo Naka Oka Mori Ishi Izumi Shinjuku Haneda Tama'.split(' '), pre: {}, suf: { calle: '-dori', avenida: ' Avenue', bulevar: ' Boulevard', paseo: ' Promenade', carretera: ' Road' }, num: ['-chome '], numP: 0, main: 'Chuo-dori', aut: 'Expressway', carr: 'Route' }
  };
  const BAR = {
    norte: { a: 'Oakwood Maplewood Riverside Lakeview Hillcrest Fairmont Brookside Cedar_Heights Westgate Eastbrook Northfield Southport Greenfield Ashland Belmont Clearwater Stonebridge Willowdale Highland_Park Pleasant_Hill Sunset_Park Old_Mill Ironworks The_Heights Chestnut_Hill Harbor_Point Elmhurst Kingsley Rosedale'.split(' '), centro: 'Downtown', pre: ['Old ', 'North ', 'South ', 'East ', 'West ', 'Upper ', 'Lower '], cos: ['Harbor Point', 'Waterfront', 'Marina District', 'Shoreline'], alt: ['The Heights', 'Highlands', 'Hilltop', 'Ridgeview'] },
    caribe: { a: 'Los_Jardines Villa_Mella Gazcue Naco Piantini Evaristo_Morales La_Esperilla Ciudad_Nueva Los_Prados Bella_Vista Mirador_Norte Arroyo_Hondo Villa_Consuelo Los_Cacicazgos Altos_de_Arroyo La_Julia Honduras Paraíso El_Millón Los_Ríos San_Carlos Buenos_Aires Villa_Juana Zona_Colonial El_Embrujo Las_Praderas Los_Tres_Ojos La_Castellana Mirador_Sur El_Vergel'.split(' '), centro: 'Centro', pre: ['Alto ', 'Villa ', 'Los ', 'Santa ', 'San '], cos: ['Malecón', 'Puerto Viejo', 'La Ribera', 'Costa Azul'], alt: ['Altos del Norte', 'Los Mirador', 'Las Colinas', 'Cerros Verdes'] },
    europa: { a: 'Saint-Martin Les_Tilleuls Vieille_Ville Le_Marais Belleville Montmartre Les_Halles Quartier_Latin Le_Faubourg Vieux_Port Les_Jardins La_Croix_Rousse Montparnasse Le_Plateau Sainte-Anne La_Gare Les_Roses Beaulieu Le_Château Nouvelle_Ville Ostend Altstadt Neustadt Lindenhof Rosengarten Wiesental Parkviertel Borgo_Nuovo San_Rocco Santa_Croce'.split(' '), centro: 'Centre-ville', pre: ['Vieux ', 'Haut-', 'Bas-', 'Nouveau '], cos: ['Le Port', 'Les Quais', 'Rive Gauche', 'Rive Droite'], alt: ['La Colline', 'Haut-Quartier', 'Belvédère', 'Le Plateau'] },
    asia: { a: 'Sakura-machi Hikari-ku Midori-cho Aoba-ku Asahi-machi Tsuki-no-oka Higashi-ku Nishi-ku Minami-ku Kita-ku Fuji-mi Takara-cho Matsu-machi Ume-ga-oka Momiji-dai Minato-ku Shinjuku Ueno Shibuya Ginza Chuo-ku Yanagi-cho Hoshi-ga-oka Kamome-cho Ryu-cho Meiji-dori Showa-machi Heian-dai Izumi-ku Nakano'.split(' '), centro: 'Chuo (Centro)', pre: ['Shin-', 'Kita-', 'Minami-', 'Higashi-', 'Nishi-'], cos: ['Minato-machi', 'Umi-no-te', 'Bay Area', 'Kaigan-dori'], alt: ['Yama-no-te', 'Oka-ue', 'Takadai', 'Sanroku'] }
  };
  const lista = (g, k) => (g.n ? g.n : g.a).map((s) => s.replace(/_/g, ' '));

  /* nombre automático de una calle: determinista por semilla y clave, sin repetir */
  function nombreCalle(est, tipo, cls, rnd, usados, hint) {
    const g = CAL[est] || CAL.norte;
    if (cls === 'auto') { for (let i = 1; i < 400; i++) { const n = g.aut + ' ' + i; if (!usados.has(n)) return n; } return g.aut; }
    const fam = /^(autopista|rail)$/.test(tipo) ? 'carretera' : /carretera/.test(tipo) ? 'carretera' : /bulevar/.test(tipo) ? 'bulevar' : /avenida/.test(tipo) ? 'avenida' : /paseo/.test(tipo) ? 'paseo' : 'calle';
    if (fam === 'carretera') { for (let i = 1; i < 400; i++) { const n = g.carr + ' ' + i; if (!usados.has(n)) return n; } }
    const pool = g.n;
    for (let t = 0; t < 80; t++) {
      let n;
      if (g.numP && rnd() < g.numP && g.num.length) {
        const k = 1 + Math.floor(rnd() * 60);
        n = est === 'norte' ? k + (k % 10 === 1 && k !== 11 ? 'st' : k % 10 === 2 && k !== 12 ? 'nd' : k % 10 === 3 && k !== 13 ? 'rd' : 'th') + (fam === 'avenida' || fam === 'bulevar' ? ' Ave' : ' St') : (g.pre[fam] || 'Calle ') + k;
      } else {
        const b = pool[Math.floor(rnd() * pool.length)];
        n = (g.pre[fam] || '') + b + (g.suf[fam] != null ? g.suf[fam] : (g.suf.calle || ''));
      }
      if (!usados.has(n)) return n;
    }
    for (let i = 1; i < 999; i++) { const n = (g.pre.calle || '') + 'Calle ' + (100 + i); if (!usados.has(n)) return n; }
    return 'Calle';
  }
  function nombreBarrio(est, rnd, usados, ctx) {
    const g = BAR[est] || BAR.norte, pool = g.a.map((s) => s.replace(/_/g, ' '));
    if (ctx.centro && !usados.has(g.centro)) return g.centro;
    if (ctx.costa && rnd() < 0.7) for (const n of g.cos) if (!usados.has(n)) return n;
    if (ctx.alto && rnd() < 0.5) for (const n of g.alt) if (!usados.has(n)) return n;
    for (let t = 0; t < 80; t++) {
      let n = pool[Math.floor(rnd() * pool.length)];
      if (rnd() < 0.18 && !/^(Old|North|South|East|West|Upper|Lower|Alto|Villa|Los|Santa|San|Vieux|Haut|Bas|Nouveau|Shin|Kita|Minami|Higashi|Nishi)/.test(n)) n = g.pre[Math.floor(rnd() * g.pre.length)] + n;
      if (!usados.has(n)) return n;
    }
    for (let i = 2; i < 99; i++) { const n = pool[0] + ' ' + i; if (!usados.has(n)) return n; }
    return 'Barrio';
  }

  class Nombres {
    constructor(j) {
      this.j = j; this.barrios = []; this.bid = 1; this.idReal = 0; this.real = false; this.visible = true; this.verCalles = true; this.verBarrios = true;
      this.calles = []; this._sig = ''; this._t = 0; this._cand = null; this.pool = []; this.el = null; this._v = new T.Vector3();
    }
    /* ---------- guardado ---------- */
    toSave() { return { b: this.barrios.map((b) => [b.id, +b.x.toFixed(1), +b.z.toFixed(1), b.nom, b.auto ? 1 : 0]), bid: this.bid, idReal: this.idReal, real: this.real ? 1 : 0, vis: this.visible ? 1 : 0 }; }
    fromSave(d, nuevoReal) {
      this.barrios = []; this.bid = 1; this.idReal = 0; this.real = false;
      if (d && Array.isArray(d.b)) { for (const q of d.b) this.barrios.push({ id: q[0], x: q[1], z: q[2], nom: String(q[3] || '').slice(0, 40), auto: !!q[4] }); this.bid = d.bid || (this.barrios.reduce((m, b) => Math.max(m, b.id), 0) + 1); this.idReal = d.idReal | 0; this.real = !!d.real; if (d.vis === 0) this.visible = false; }
      else if (nuevoReal) { /* mapa sin bloque de nombres (importado o partida anterior): lo que ya existe sin nombre se queda sin nombre */ this.idReal = nuevoReal; this.real = true; }
      this._sig = ''; this.refrescar(true);
    }
    estilo() { return (this.j.reg && this.j.reg.estilo) || 'norte'; }
    semilla() { return (this.j.reg && this.j.reg.seed | 0) || 1; }
    /* ---------- calles: cadenas de tramos que siguen rectas ---------- */
    _cadenas() {
      const C = this.j.calles, segs = [...C.segs.values()], par = new Map();
      const raiz = (a) => { while (par.get(a) !== a) { par.set(a, par.get(par.get(a))); a = par.get(a); } return a; };
      for (const s of segs) par.set(s.id, s.id);
      const dirDe = (s, n) => { const o = C.nodes.get(s.a === n.id ? s.b : s.a); const L = Math.hypot(o.x - n.x, o.z - n.z) || 1; return [(o.x - n.x) / L, (o.z - n.z) / L]; };
      const compat = (a, b) => (!a.nom || !b.nom || a.nom === b.nom) && (C.perfil ? true : true) && ((V3.PERFILES[a.tipo] || {}).cls === (V3.PERFILES[b.tipo] || {}).cls) && !/^rail$/.test(a.tipo);
      for (const n of C.nodes.values()) {
        const ids = [...n.segs].map((i) => C.segs.get(i)).filter(Boolean);
        if (ids.length < 2) continue;
        if (ids.length === 2) { if (compat(ids[0], ids[1])) par.set(raiz(ids[0].id), raiz(ids[1].id)); continue; }
        /* cruce: se emparejan los tramos más opuestos entre sí (continuación recta), de uno en uno */
        const pares = [];
        for (let i = 0; i < ids.length; i++) for (let k = i + 1; k < ids.length; k++) { const a = dirDe(ids[i], n), b = dirDe(ids[k], n), dot = a[0] * b[0] + a[1] * b[1]; if (dot < -0.9 && compat(ids[i], ids[k])) pares.push([dot, i, k]); }
        pares.sort((p, q) => p[0] - q[0]); const usado = new Set();
        for (const [, i, k] of pares) { if (usado.has(i) || usado.has(k)) continue; usado.add(i); usado.add(k); par.set(raiz(ids[i].id), raiz(ids[k].id)); }
      }
      const g = new Map();
      for (const s of segs) { const r = raiz(s.id); if (!g.has(r)) g.set(r, []); g.get(r).push(s); }
      return [...g.values()];
    }
    refrescar(fuerza) {
      const C = this.j.calles; if (!C) return;
      const sig = C.segs.size + '|' + C.sid + '|' + C.nodes.size + '|' + (C._nomV | 0);
      if (!fuerza && sig === this._sig) return; this._sig = sig;
      const grupos = this._cadenas(), est = this.estilo(), usados = new Set(), res = [];
      for (const g of grupos) for (const s of g) if (s.nom) usados.add(s.nom);
      for (const g of grupos) {
        const cuenta = new Map(); let len = 0;
        for (const s of g) { const a = C.nodes.get(s.a), b = C.nodes.get(s.b), L = Math.hypot(a.x - b.x, a.z - b.z); len += L; if (s.nom) cuenta.set(s.nom, (cuenta.get(s.nom) || 0) + L); }
        let nom = ''; let mx = 0; for (const [k, v] of cuenta) if (v > mx) { mx = v; nom = k; }
        const s0 = g.reduce((a, s) => (s.id < a.id ? s : a), g[0]), tp = V3.PERFILES[s0.tipo] || {};
        if (!nom && tp.cls !== 'rail' && !(this.real && g.every((s) => s.id <= this.idReal)) && len >= (tp.cls === 'auto' || /carretera/.test(s0.tipo) ? 90 : 30)) {
          const rnd = mulberry(hash(this.semilla() + '|' + est + '|' + s0.id));
          const mayor = g.reduce((a, s) => (s.id < a.id ? s : a), g[0]);
          nom = nombreCalle(est, mayor.tipo, tp.cls, rnd, usados); usados.add(nom);
        }
        if (nom) for (const s of g) if (s.nom !== nom) s.nom = nom;
        res.push({ nom, segs: g, len, tp });
      }
      this.calles = res; this._cand = null; this._asegurarBarrios();
    }
    /* ---------- barrios: se crean donde hay calles y se reparten por cercanía ---------- */
    _asegurarBarrios() {
      const C = this.j.calles, m = this.j.mundo, est = this.estilo(); if (!C || !m) return;
      if (this.real && this.barrios.length) return; /* en un mapa real mandan los barrios reales del archivo */
      const CEL = 380, cel = new Map();
      for (const n of C.nodes.values()) {
        const cs = [...n.segs].map((i) => C.segs.get(i)).filter(Boolean); if (!cs.length || cs.every((s) => { const t = V3.PERFILES[s.tipo] || {}; return t.cls === 'auto' || t.cls === 'rail' || (s.nivel | 0) < 0; })) continue;
        const k = Math.floor(n.x / CEL) + ',' + Math.floor(n.z / CEL); let c = cel.get(k); if (!c) cel.set(k, c = { x: 0, z: 0, n: 0 }); c.x += n.x; c.z += n.z; c.n++;
      }
      const todos = [...cel.values()].filter((c) => c.n >= 5).map((c) => ({ x: c.x / c.n, z: c.z / c.n, n: c.n })).sort((a, b) => b.n - a.n);
      if (!todos.length) return;
      let mx = 0, mz = 0, mn = 0; for (const c of todos) { mx += c.x * c.n; mz += c.z * c.n; mn += c.n; } mx /= mn; mz /= mn;
      const usados = new Set(this.barrios.map((b) => b.nom)); let nuevos = 0;
      for (const c of todos) {
        if (this.barrios.length >= 24) break;
        if (this.barrios.some((b) => Math.hypot(b.x - c.x, b.z - c.z) < 330)) continue;
        const rnd = mulberry(hash(this.semilla() + '|b|' + this.bid)), y = m.heightAt(c.x, c.z), WL = m.WL || 0;
        const costa = [[-70, 0], [70, 0], [0, -70], [0, 70]].some(([dx, dz]) => m.heightAt(c.x + dx, c.z + dz) < WL + 0.2 && y - WL < 6);
        const prom = todos.reduce((a, q) => a + m.heightAt(q.x, q.z), 0) / todos.length;
        const nom = nombreBarrio(est, rnd, usados, { centro: !this.barrios.length, costa, alto: y > prom + 14 });
        usados.add(nom); this.barrios.push({ id: this.bid++, x: c.x, z: c.z, nom, auto: true }); nuevos++;
      }
      if (nuevos) this._cand = null;
    }
    barrioEn(x, z) { let b0 = null, d0 = 1e12; for (const b of this.barrios) { const d = (b.x - x) ** 2 + (b.z - z) ** 2; if (d < d0) { d0 = d; b0 = b; } } return b0; }
    calleEn(x, z) {
      const C = this.j.calles, c = C.cercano(x, z, 30); if (!c) return null;
      const ch = c.ch, ids = ch.segs || []; let sg = null;
      for (const id of ids) { const s = C.segs.get(id); if (s) { sg = s; break; } }
      if (!sg) return null;
      const r = this.calles.find((q) => q.segs.includes(sg)); return r ? { calle: r, borde: c.borde } : null;
    }
    renombrarCalle(r, nom) { nom = String(nom || '').trim().slice(0, 40); for (const s of r.segs) s.nom = nom; r.nom = nom; this.j.calles._nomV = (this.j.calles._nomV | 0) + 1; this._sig = ''; this._cand = null; this.refrescar(true); }
    renombrarBarrio(b, nom) { nom = String(nom || '').trim().slice(0, 40); if (!nom) return; b.nom = nom; b.auto = false; this._cand = null; }
    /* ---------- ficha: nombres en el inspector y herramienta Nombrar ---------- */
    filas(x, z, fila) {
      const b = this.barrioEn(x, z), q = this.calleEn(x, z); let h = '';
      if (q && q.borde < 1 && q.calle.nom) h += fila('Calle', esc(q.calle.nom));
      if (b) h += fila('Barrio', esc(b.nom));
      return h;
    }
    panel(x, z) {
      const q = this.calleEn(x, z), b = this.barrioEn(x, z), c = q && q.borde < 4 ? q.calle : null;
      let el = $('panelNombres'); if (!el) { el = document.createElement('div'); el.id = 'panelNombres'; document.body.appendChild(el); }
      const campo = (id, tit, v, hint) => `<label>${tit}</label><div class="fN"><input type="text" id="${id}" maxlength="40" value="${esc(v)}" placeholder="${hint}"><button class="btn chico" data-for="${id}">Guardar</button></div>`;
      el.innerHTML = '<button class="x" title="Cerrar">×</button><h4>🏷️ Nombrar</h4>' + (c ? campo('nmCalle', 'Calle (' + Math.round(c.len) + ' m)', c.nom, 'Sin nombre') + '<small>Cambia toda la calle, hasta donde sigue recta.</small>' : '<small>Haz clic sobre una calle para nombrarla.</small>') + (b ? campo('nmBarrio', 'Barrio', b.nom, 'Nombre del barrio') : '<small>Aún no hay barrios: aparecen cuando hay calles.</small>') + '<div class="fN"><button class="btn chico" id="nmVer">' + (this.visible ? 'Ocultar etiquetas' : 'Mostrar etiquetas') + '</button><button class="btn chico" id="nmAuto">Nombre automático</button></div>';
      el.classList.add('on');
      el.querySelector('.x').onclick = () => el.classList.remove('on');
      const g = (id) => el.querySelector('#' + id);
      el.querySelectorAll('[data-for]').forEach((bt) => { bt.onclick = () => { const id = bt.dataset.for, v = g(id).value; if (id === 'nmCalle' && c) this.renombrarCalle(c, v); if (id === 'nmBarrio' && b) this.renombrarBarrio(b, v); this.j.aviso('Nombre guardado'); this.panel(x, z); }; });
      el.querySelectorAll('input').forEach((i) => { i.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') el.querySelector('[data-for="' + i.id + '"]').click(); if (e.key === 'Escape') el.classList.remove('on'); }; i.onkeyup = (e) => e.stopPropagation(); });
      g('nmVer').onclick = () => { this.alternar(); this.panel(x, z); };
      g('nmAuto').onclick = () => { if (c) { this.renombrarCalle(c, ''); } if (b) { const usados = new Set(this.barrios.map((q) => q.nom)); b.nom = nombreBarrio(this.estilo(), mulberry(hash(this.semilla() + '|r|' + b.id + '|' + Date.now())), usados, {}); b.auto = true; } this._cand = null; this.panel(x, z); };
    }
    alternar() { this.visible = !this.visible; if (this.el) this.el.style.display = this.visible ? '' : 'none'; this.j.aviso(this.visible ? 'Etiquetas de calles y barrios: visibles (tecla N)' : 'Etiquetas ocultas (tecla N)'); }
    /* ---------- etiquetas sobre el mapa (HTML proyectado) ---------- */
    _puntos() {
      /* candidatos por calle: un punto cada ~190 m de recorrido, con su dirección */
      const C = this.j.calles, out = []; if (!C) return out;
      const yv = (x, z) => { let c = null; try { c = C.cercano(x, z, 12); } catch (e) { /* sin altura de calle */ } return (c && c.p ? c.p.y : this.j.mundo.heightAt(x, z)) + 0.8; };
      for (const r of this.calles) {
        if (!r.nom || r.len < 38) continue;
        const sg = r.segs.map((s) => ({ a: C.nodes.get(s.a), b: C.nodes.get(s.b), s })).filter((q) => q.a && q.b);
        sg.sort((p, q) => p.a.x - q.a.x || p.a.z - q.a.z);
        let acc = 0, sig = 95; const peso = r.tp && r.tp.cls === 'auto' ? 3 : r.len + (r.tp && r.tp.hw > 8 ? 400 : 0);
        for (const q of sg) {
          const L = Math.hypot(q.b.x - q.a.x, q.b.z - q.a.z); if (L < 6) continue;
          acc += L; while (acc >= sig) { const t = 1 - (acc - sig) / L; out.push({ y: yv(q.a.x + (q.b.x - q.a.x) * t, q.a.z + (q.b.z - q.a.z) * t), x: q.a.x + (q.b.x - q.a.x) * t, z: q.a.z + (q.b.z - q.a.z) * t, dx: (q.b.x - q.a.x) / L, dz: (q.b.z - q.a.z) / L, nom: r.nom, peso, cls: r.tp && r.tp.cls, niv: q.s.nivel | 0 }); sig += 190; }
        }
        if (acc < 95 && sg.length) { const q = sg[Math.floor(sg.length / 2)], L = Math.hypot(q.b.x - q.a.x, q.b.z - q.a.z) || 1; out.push({ y: yv((q.a.x + q.b.x) / 2, (q.a.z + q.b.z) / 2), x: (q.a.x + q.b.x) / 2, z: (q.a.z + q.b.z) / 2, dx: (q.b.x - q.a.x) / L, dz: (q.b.z - q.a.z) / L, nom: r.nom, peso, cls: r.tp && r.tp.cls, niv: q.s.nivel | 0 }); }
      }
      return out;
    }
    _div(i, cl) { let d = this.pool[i]; if (!d) { d = document.createElement('div'); this.el.appendChild(d); this.pool[i] = d; } if (d._cl !== cl) { d.className = cl; d._cl = cl; } return d; }
    actualizar(dt) {
      const j = this.j; if (!j.mundo || !j.calles) return;
      if (!this.el) { this.el = document.createElement('div'); this.el.id = 'etqNombres'; document.body.appendChild(this.el); }
      if ($('hud') && $('hud').classList.contains('oculto')) { this.el.style.display = 'none'; return; }
      this.el.style.display = this.visible ? '' : 'none'; if (!this.visible) return;
      if ((this._tf = (this._tf | 0) + 1) % 2 && this._okFrame) return; /* un cuadro de cada dos */
      if (!this._cand) this._cand = this._puntos();
      const cam = j.cam, W = innerWidth, H = innerHeight, D = j.camDist, v = this._v, m = j.mundo;
      cam.updateMatrixWorld(); let n = 0;
      const puestos = [], libre = (x, y, w, h) => { const x0 = x - w / 2 - 4, x1 = x + w / 2 + 4, y0 = y - h / 2 - 3, y1 = y + h / 2 + 3; for (const q of puestos) if (x0 < q[2] && x1 > q[0] && y0 < q[3] && y1 > q[1]) return false; puestos.push([x0, y0, x1, y1]); return true; };
      /* barrios: se ven de lejos y se apagan al acercarse */
      const aB = V3.clamp((D - 380) / 260, 0, 1);
      if (this.verBarrios && aB > 0.02) for (const b of this.barrios) {
        v.set(b.x, m.heightAt(b.x, b.z) + 6, b.z).project(cam); if (v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05) continue;
        const px = (v.x + 1) / 2 * W, py = (1 - v.y) / 2 * H, fb = Math.round(V3.clamp(26 - D / 120, 14, 24)); if (!libre(px, py, b.nom.length * fb * 0.95, fb * 1.4)) continue;
        const d = this._div(n++, 'etqB'); d.textContent = b.nom; d.style.cssText = 'left:' + px.toFixed(0) + 'px;top:' + py.toFixed(0) + 'px;opacity:' + (0.8 * aB).toFixed(2) + ';font-size:' + fb + 'px';
      }
      /* calles: sólo cerca de la cámara; tamaño según la distancia, sin solaparse y sin repetir el mismo nombre a menos de 320 px */
      const marcas = j.tool && ['bus', 'inter'].includes(j.tool.k) || (j.servicios && j.servicios.vista);
      if (this.verCalles && D < 1250 && !marcas) {
        const lim = Math.min(1700, D * 1.35 + 260), cp = cam.position, vis = [];
        for (const p of this._cand) { const dd = Math.hypot(p.x - cp.x, p.y - cp.y, p.z - cp.z); if (dd > lim) continue; p.dd = dd; vis.push(p); }
        vis.sort((a, b) => (a.dd - Math.min(a.peso, 800) * 0.3) - (b.dd - Math.min(b.peso, 800) * 0.3));
        const mismo = new Map(); let k = 0;
        for (const p of vis) {
          if (k >= 70) break;
          v.set(p.x, p.y, p.z).project(cam); if (v.z > 1 || Math.abs(v.x) > 0.98 || Math.abs(v.y) > 0.98) continue;
          const px = (v.x + 1) / 2 * W, py = (1 - v.y) / 2 * H;
          const L = mismo.get(p.nom); if (L && L.some((q) => Math.hypot(q[0] - px, q[1] - py) < 320)) continue;
          const e = new T.Vector3(p.x + p.dx * 8, p.y, p.z + p.dz * 8).project(cam); let ang = Math.atan2((1 - e.y) / 2 * H - py, (e.x + 1) / 2 * W - px);
          if (ang > Math.PI / 2) ang -= Math.PI; else if (ang < -Math.PI / 2) ang += Math.PI;
          const fs = V3.clamp(8200 / p.dd, 9, 15), w = p.nom.length * fs * 0.6, h = fs * 1.3, ca = Math.abs(Math.cos(ang)), sa = Math.abs(Math.sin(ang));
          if (!libre(px, py, w * ca + h * sa, w * sa + h * ca)) continue;
          if (L) L.push([px, py]); else mismo.set(p.nom, [[px, py]]);
          const d = this._div(n++, 'etqC' + (p.cls === 'auto' ? ' auto' : '')); d.textContent = p.nom; d.style.cssText = 'left:' + px.toFixed(0) + 'px;top:' + py.toFixed(0) + 'px;transform:translate(-50%,-50%) rotate(' + (ang * 180 / Math.PI).toFixed(0) + 'deg);font-size:' + fs.toFixed(1) + 'px;opacity:' + V3.clamp((lim - p.dd) / (lim * 0.3), 0.15, 0.95).toFixed(2); k++;
        }
      }
      for (let i = n; i < this.pool.length; i++) { if (this.pool[i]._cl !== 'etqOff') { this.pool[i].className = 'etqOff'; this.pool[i]._cl = 'etqOff'; } }
      this._okFrame = true;
    }
    dispose() { if (this.el) { this.el.remove(); this.el = null; } this.pool = []; const p = $('panelNombres'); if (p) p.classList.remove('on'); }
  }
  V3.Nombres = Nombres; V3.Nombres.CAL = CAL; V3.Nombres.BAR = BAR; V3.Nombres.nombreCalle = nombreCalle;
})();
