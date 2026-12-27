/* Vallesol v3 — distritos con gobierno propio: políticas que solo valen dentro, servicios asignados (it.dis = número de distrito: atienden solo a ese
   distrito y llegan un 25 % más lejos) y la pestaña «Distritos» del panel de Gobierno. */
(function () {
  'use strict';
  const V3 = window.V3, F = (n) => V3.fmtNum(Math.round(n)), esc = (s) => String(s).replace(/[<>&"]/g, '');
  const LEJOS = 1.25, MEDIA = 0.5, LUJO = 1.3, OCIO = 0.15, W = { 1: [0.8, 1.3, 2.0], 2: [0.7, 1.1, 1.8], 3: [0.8, 1.0, 1.3] }; /* W = Ⓥ por persona y nivel, como en sim.ingreso */
  /* se suman a las cuatro políticas de ambiente.js */
  V3.Ambiente.POL.push(['patrulla', '🚓 Más patrullas', 'Refuerza la policía donde ya llega'], ['humo', '🧯 Detectores de humo', 'Refuerza a los bomberos donde ya llegan'], ['verde', '🌳 Calles arboladas', '20 % menos contaminación y más valor de las casas'],
    ['ocio', '🎡 Zona de ocio', 'Las tiendas venden 15 % más; hay 30 % más ruido'], ['alivio', '💸 Impuestos a la mitad', 'El barrio gana valor y mejora antes; cobras la mitad'], ['lujo', '💎 Impuesto a la riqueza', 'La densidad alta paga 30 % más; baja algo el valor'], ['bajo', '🏡 Sin torres', 'No se construyen edificios de densidad alta']);
  const COSTE = { limpia: 0.06, ahorro: 0.05, recicla: 0.05, tranquilo: 0.04, patrulla: 0.07, humo: 0.03, verde: 0.06, ocio: 0.03, alivio: 0, lujo: 0, bajo: 0.01 }; /* Ⓥ por vecino y día */
  const D = {
    COSTE, LEJOS, res: {}, _v: -1, _hay: new Set(),
    reset() { this.res = {}; this._v = -1; this._hay = new Set(); this._a = null; },
    /* distritos con alguna casilla pintada */
    _ids(j) { const a = j.ambiente; if (!a) return this._hay; if (this._v !== a.distV || this._a !== a) { this._v = a.distV; this._a = a; this._hay = new Set(a.dist.values()); } return this._hay; },
    /* distrito al que atiende un servicio, o 0 si es toda la ciudad (también si el distrito ya no existe) */
    de(j, it) { return it.dis && this._ids(j).has(it.dis) ? it.dis : 0; },
    nombre(j, id) { return (j.ambiente.nomD && j.ambiente.nomD[id]) || 'Distrito ' + id; },
    color(id) { return '#' + V3.Ambiente.DCOL[(id - 1) % 6].toString(16).padStart(6, '0'); },
    politica(j, x, z) { const a = j.ambiente, d = a && a.dist.size ? a.distritoEn(x, z) : 0; return d ? a.pol[d] || null : null; },
    coste(pl) { let c = 0; for (const k in COSTE) if (pl[k]) c += COSTE[k]; return c; },
    cob(pl, k, v) { return pl && v > 0 && ((k === 'pol' && pl.patrulla) || (k === 'bom' && pl.humo)) ? Math.min(1, v + 0.15 * Math.min(1, v * 2)) : v; },
    valor(pl) { return pl ? (pl.verde ? 0.04 : 0) + (pl.alivio ? 0.06 : 0) - (pl.lujo ? 0.03 : 0) : 0; },
    calcular(j, L, r) {
      const a = j.ambiente, R = {}, T = j.sim.impuestos; r.disI = 0; this.res = R; if (!a || !a.dist.size) return;
      for (const l of L) {
        const d = a.distritoEn(l.cx, l.cz); if (!d) continue; const i = l.info, p = i.pop || 0, e = i.emp || 0, o = R[d] || (R[d] = { pop: 0, emp: 0, val: 0, cri: 0, w: 0, ing: 0 }), q = p + e + 1, k = (i.dens || 1) - 1, t = W[i.zona] ? (i.zona === 1 ? p : e) * W[i.zona][k] * T[i.zona][k] / 9 : 0, pl = a.pol[d];
        o.pop += p; o.emp += e; o.w += q; o.val += q * (l.vivo == null ? 0.45 : l.vivo); o.cri += q * (l.cri || 0); if (pl) o.ing += (pl.alivio ? -t * MEDIA : 0) + (pl.lujo && k === 2 ? t * (LUJO - 1) : 0) + (pl.ocio && i.zona === 2 ? t * OCIO : 0);
      }
      for (const k in R) r.disI += R[k].ing; r.ingreso += r.disI;
    },
    _otra(j) { const S = j.servicios; S.disV = (S.disV || 0) + 1; S.calcular(j.sim.pop, j.sim.empleos); if (S.vista) S._vistaMalla(); },
    asignar(j, it, d) { it.dis = d || 0; it._d = undefined; this._otra(j); },
    asignable(it) { return !!it.def.cob && it.def.cob !== 'par' && !it.def.libre; },
    dentro(j, id) { return j.servicios.items.filter((i) => this.asignable(i) && j.ambiente.distritoEn(i.x, i.z) === id); },
    /* selector del inspector */
    fila(j, it, fila) {
      if (!this.asignable(it)) return ''; const ids = [...this._ids(j)].sort(), a = this.de(j, it);
      this.elegir = (u, d) => { const q = j.servicios.items.find((i) => i.uid === u); if (!q) return; this.asignar(j, q, d); j.aviso(d ? q.def.n + ': ahora atiende solo a ' + this.nombre(j, d) : q.def.n + ': atiende a toda la ciudad'); };
      return fila('Atiende a', ids.length ? `<select class="selDis" onchange="V3.Distr.elegir(${it.uid},+this.value)"><option value="0">Toda la ciudad</option>${ids.map((d) => `<option value="${d}"${d === a ? ' selected' : ''}>${esc(this.nombre(j, d))}</option>`).join('')}</select>` : 'toda la ciudad');
    },
    centro(j, id) { let x = 0, z = 0, n = 0; for (const [k, d] of j.ambiente.dist) if (d === id) { const [a, b] = k.split(',').map(Number); x += a + 0.5; z += b + 0.5; n++; } return n ? { x: x / n * 32, z: z / n * 32 } : null; },
    /* ---------- pestaña ---------- */
    panel(j, G) {
      const a = j.ambiente, ids = [...this._ids(j)].sort(); if (!ids.length) { G._pines([]); return '<p class="gbA">Un distrito es una parte de la ciudad con sus propias normas. Pinta uno y dale políticas, un nombre y sus propias comisarías, escuelas u hospitales.</p><button class="gbP" data-dpin="1">Pintar un distrito</button>'; }
      if (!ids.includes(this.sel)) this.sel = ids[0]; const id = this.sel, o = this.res[id] || { pop: 0, emp: 0, val: 0, cri: 0, w: 1, ing: 0 }, pl = a.politicas(id), ce = this.centro(j, id), pto = (d) => `<i class="dpt" style="background:${this.color(d)}"></i>`;
      G._pines(ids.map((d) => { const c = this.centro(j, d); return { x: c.x, z: c.z, h: 40, t: `${pto(d)}<b>${esc(this.nombre(j, d))}</b>` }; }));
      const vl = 100 * o.val / o.w, cr = 100 * o.cri / o.w; let h = `<div class="gbT sub">${ids.map((d) => `<button class="pest${d === id ? ' on' : ''}" data-dsel="${d}">${pto(d)}${esc(this.nombre(j, d))}</button>`).join('')}</div>`;
      h += `<div class="gbN"><input type="text" maxlength="24" value="${esc(this.nombre(j, id))}" data-dnom="${id}" aria-label="Nombre del distrito"><button data-dir="${ce.x.toFixed(0)},${ce.z.toFixed(0)}">Ver</button><button data-dpin="${id}">Pintar</button></div>`;
      h += `<div class="gbK"><div><b>${F(o.pop)}</b><small>vecinos</small></div><div><b>${F(vl)}</b><small>valor del suelo</small></div><div><b class="${cr >= 40 ? 'neg' : ''}">${F(cr)}</b><small>crimen</small></div></div>`;
      h += `<h4>Políticas</h4><div class="gbL">${V3.Ambiente.POL.map((q) => { const [ic, ...n] = q[1].split(' '), on = !!pl[q[0]], c = COSTE[q[0]] * o.pop; return `<button class="ley${on ? ' on' : ''}" data-dpol="${id}:${q[0]}" aria-pressed="${on}"><span class="ic">${ic}</span><span><b>${n.join(' ')}</b><small>${q[2]}</small>${c ? `<small class="pr"><span class="neg">−Ⓥ ${F(Math.max(1, c))}</span> al día</small>` : ''}</span><i class="sw"></i></button>`; }).join('')}</div>`;
      const T = this.coste(pl) * o.pop - o.ing; if (Math.abs(T) >= 1) h += `<div class="gbR" style="margin-top:8px"><span>Políticas de este distrito al día</span>${T > 0 ? `<span class="neg">−Ⓥ ${F(T)}</span>` : `<span class="pos">+Ⓥ ${F(-T)}</span>`}</div>`;
      const as = j.servicios.items.filter((i) => this.de(j, i) === id), de = this.dentro(j, id).filter((i) => this.de(j, i) !== id), fi = (i, s, b) => `<div class="gbO"><span>${i.def.ic} ${i.def.n}<small>${s}</small></span><span class="de">${b}</span></div>`; h += '<h4>Servicios propios</h4>';
      h += as.map((i) => fi(i, i.cap ? Math.round(100 * i.usado / i.cap) + ' % ocupado' : '', `<button data-dir="${i.x.toFixed(0)},${i.z.toFixed(0)}">Ver</button><button data-dqui="${i.uid}">Quitar</button>`)).join('') || '<p class="gbA">Ninguno todavía. Un servicio asignado atiende solo a este distrito y llega un 25 % más lejos.</p>';
      if (de.length) h += `<h4>Están dentro</h4>${de.slice(0, 8).map((i) => { const x = this.de(j, i); return fi(i, x ? 'atiende a ' + esc(this.nombre(j, x)) : 'atiende a toda la ciudad', `<button class="si" data-dpon="${i.uid}">Asignar</button>`); }).join('')}${de.length > 1 ? `<button class="gbP seg" data-dtod="${id}">Asignar los ${de.length} que están dentro</button>` : ''}`;
      return h + '<p class="gbA">También puedes asignar cualquier servicio tocándolo con Inspeccionar.</p>';
    },
    enlazar(j, G, el) {
      const uno = (s, f) => el.querySelectorAll('[data-' + s + ']').forEach((b) => { b.onclick = () => f(b.dataset[s]); }), it = (u) => j.servicios.items.find((i) => i.uid === +u);
      uno('dsel', (v) => { this.sel = +v; G.pintar(); }); uno('dir', (v) => { const [x, z] = v.split(',').map(Number); j.irA(x, z); });
      uno('dpin', (v) => { V3.UI.cerrar(); j.setTool({ k: 'distrito', n: +v }); const m = V3.UI.menu.flatMap((c) => c.subs || []).flatMap((s) => s.items).find((q) => q.id === 'dist' + v); if (m && V3.UI._chip) V3.UI._chip(m); j.aviso('Arrastra sobre el mapa para pintar ' + this.nombre(j, +v)); });
      uno('dpol', (v) => { const [d, k] = v.split(':'), p = j.ambiente.politicas(+d); p[k] = !p[k]; if (p[k] && k === 'alivio') p.lujo = false; if (p[k] && k === 'lujo') p.alivio = false; j.servicios.calcular(j.sim.pop, j.sim.empleos); G.pintar(); });
      uno('dqui', (u) => { if (it(u)) this.asignar(j, it(u), 0); G.pintar(); }); uno('dpon', (u) => { if (it(u)) this.asignar(j, it(u), this.sel); G.pintar(); }); uno('dtod', (d) => { for (const i of this.dentro(j, +d)) { i.dis = +d; i._d = undefined; } this._otra(j); G.pintar(); });
      el.querySelectorAll('[data-dnom]').forEach((b) => { b.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter') b.blur(); }; b.onchange = () => { const n = (j.ambiente.nomD = j.ambiente.nomD || {}), t = b.value.trim(); if (t && t !== 'Distrito ' + b.dataset.dnom) n[b.dataset.dnom] = t; else delete n[b.dataset.dnom]; setTimeout(() => G.pintar(), 0); }; });
    },
  };
  V3.Distr = D;
})();
