/* Vallesol v3 — perfil de vía: cada nodo puede llevar una cota (altura fija); entre dos cotas la vía es una recta (plana si son iguales),
   fuera de ellas sigue el terreno. Panel con la sección longitudinal (terreno, vía, pendiente en colores, avisos de choque) y herramientas:
   cota exacta, cuentagotas, alinear al vecino, suavizar, copiar/pegar perfil. calles._cotas aplica las cotas al rehacer la vía. */
(function () {
  'use strict';
  const V3 = window.V3, T = THREE, PV = (V3.PerfilVia = {});
  let asas = [], el = null, cv = null, st = null, gota = false, linea = null, plantilla = null, drag = null; const J = () => window.vallesol;
  const css = '#perfilVia{position:fixed;left:50%;bottom:132px;transform:translateX(-50%);z-index:60;background:rgba(24,28,34,.96);color:#eee;border:1px solid #455;border-radius:10px;padding:8px 10px;font:12px sans-serif;width:min(560px,94vw);box-shadow:0 4px 18px #0008}#perfilVia canvas{width:100%;height:130px;background:#12161b;border-radius:6px;touch-action:none}#perfilVia button{margin:3px 3px 0 0;padding:4px 8px;border-radius:6px;border:1px solid #567;background:#2b3440;color:#eee;font-size:12px}#perfilVia button.on{background:#c79a2b;color:#111}#perfilVia input{width:64px;background:#12161b;color:#eee;border:1px solid #567;border-radius:5px;padding:3px}#perfilVia .ok{color:#7ddc7a}#perfilVia .am{color:#f2c94c}#perfilVia .ro{color:#ff6b6b}';
  function montar() {
    if (el) return; const s = document.createElement('style'); s.textContent = css; document.head.appendChild(s);
    el = document.createElement('div'); el.id = 'perfilVia'; el.style.display = 'none';
    el.innerHTML = '<b id="pvT">Perfil de vía</b> <span id="pvI"></span><canvas id="pvC" width="1040" height="260"></canvas><div id="pvA"></div><div>Cota <input id="pvN" type="number" step="0.5"> m <button id="pvSet">Fijar</button><button id="pvQ">Sin cota</button><button id="pvG">Cuentagotas</button><button id="pvV">Alinear al vecino</button><button id="pvS">Suavizar</button><button id="pvCo">Copiar perfil</button><button id="pvPe">Pegar perfil</button><button id="pvX">Cerrar</button></div>';
    document.body.appendChild(el); cv = el.querySelector('#pvC');
    const $ = (i) => el.querySelector('#' + i);
    $('pvSet').onclick = () => { const v = parseFloat($('pvN').value); if (Number.isFinite(v)) aplicar(st.id, v); };
    $('pvQ').onclick = () => aplicar(st.id, null);
    $('pvG').onclick = () => { gota = !gota; $('pvG').classList.toggle('on', gota); J().aviso(gota ? 'Toca una vía: el nodo toma su altura' : 'Cuentagotas apagado'); };
    $('pvV').onclick = () => { const q = vecino(st.id); if (q == null) J().aviso('No hay otra vía cerca para alinear'); else aplicar(st.id, q); };
    $('pvS').onclick = () => suavizar();
    $('pvCo').onclick = () => copiar(); $('pvPe').onclick = () => pegar(); $('pvX').onclick = () => J().setTool(null);
    cv.addEventListener('pointerdown', (e) => { if (!st || !st.pf) return; const r = pos(e), k = cercano(r.x); if (k >= 0) { drag = { k, y: null }; cv.setPointerCapture(e.pointerId); st.sel = st.pf.nodos[k].id; $('pvN').value = (st.pf.nodos[k].cota != null ? st.pf.nodos[k].cota : st.pf.y[st.pf.nodos[k].i]).toFixed(1); dibuja(); } });
    cv.addEventListener('pointermove', (e) => { if (!drag) return; const r = pos(e), g = geo(); drag.y = g.y0 + (1 - r.y) * (g.y1 - g.y0); $('pvN').value = drag.y.toFixed(1); dibuja(); });
    cv.addEventListener('pointerup', () => { if (drag && drag.y != null) aplicar(st.pf.nodos[drag.k].id, Math.round(drag.y * 2) / 2); drag = null; });
    setInterval(() => { const j = J(); if (el.style.display !== 'none' && (!j || !j.tool || j.tool.k !== 'perfil')) cerrar(); }, 400);
  }
  const pos = (e) => { const b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height }; };
  const geo = () => { const p = st.pf, a = Math.min(...p.y, ...p.t) - 2, b = Math.max(...p.y, ...p.t) + 2; return { y0: a, y1: Math.max(b, a + 8), L: p.s[p.s.length - 1] || 1 }; };
  const cercano = (fx) => { const g = geo(), p = st.pf; let k = -1, bd = 0.05; p.nodos.forEach((n, i) => { const d = Math.abs(p.s[n.i] / g.L - fx); if (d < bd) { bd = d; k = i; } }); return k; };
  function vecino(id) {
    const j = J(), C = j.calles, nd = C.nodes.get(id), ch = st.pf.c; let best = null, bd = 80;
    for (const o of C.chains) { if (o === ch || o.cls === 'rail') continue; for (const q of o.pts) { const d = Math.hypot(q.x - nd.x, q.z - nd.z); if (d < bd && !q.bridge) { bd = d; best = q.y; } } } return best;
  }
  function aplicar(id, y) {
    const j = J(), C = j.calles, nd = C.nodes.get(id); if (!nd) return; const f = j._foto ? j._foto() : null;
    if (y == null) delete nd.cota; else nd.cota = y;
    for (const o of C.chains) if (o.nodes.includes(id)) for (const sid of o.segs) { const sg = C.segs.get(sid); if (sg) sg.nuevo = true; }
    C.rebuild(); C.version++; if (j.edificios) j.edificios.refrescarOverlay && j.edificios.refrescarOverlay();
    if (f && j._obraLista) j._obraLista('Perfil de vía', f); abrir(id, true);
  }
  function suavizar() {
    const p = st.pf, k = p.nodos.findIndex((n) => n.id === st.sel); if (k <= 0 || k >= p.nodos.length - 1) { J().aviso('Elige un nodo intermedio para suavizar'); return; }
    const a = p.nodos[k - 1], b = p.nodos[k + 1], s0 = p.s[a.i], s1 = p.s[b.i], s = p.s[p.nodos[k].i], t = (s - s0) / Math.max(1, s1 - s0), y = p.y[a.i] + (p.y[b.i] - p.y[a.i]) * t;
    aplicar(st.sel, Math.round(y * 10) / 10);
  }
  function copiar() { const p = st.pf, L = p.s[p.s.length - 1] || 1, b = p.y[0]; plantilla = p.nodos.map((n) => [p.s[n.i] / L, p.y[n.i] - b]); J().aviso('Perfil copiado (' + plantilla.length + ' nodos): elige otra vía y pulsa «Pegar perfil»'); }
  function pegar() {
    if (!plantilla) { J().aviso('Primero copia un perfil'); return; } const p = st.pf, L = p.s[p.s.length - 1] || 1, b = p.t[0], f = (t) => { let k = 0; while (k < plantilla.length - 2 && plantilla[k + 1][0] < t) k++; const A = plantilla[k], B = plantilla[k + 1] || A, u = B[0] === A[0] ? 0 : Math.max(0, Math.min(1, (t - A[0]) / (B[0] - A[0]))); return A[1] + (B[1] - A[1]) * u; };
    const j = J(), C = j.calles, fo = j._foto ? j._foto() : null; for (const n of p.nodos) C.nodes.get(n.id).cota = Math.round((b + f(p.s[n.i] / L)) * 10) / 10;
    for (const sid of p.c.segs) C.segs.get(sid).nuevo = true; C.rebuild(); if (fo && j._obraLista) j._obraLista('Pegar perfil', fo); abrir(st.sel, true);
  }
  function avisos() {
    const j = J(), C = j.calles, p = st.pf, out = []; let mx = 0;
    for (let i = 1; i < p.s.length; i++) mx = Math.max(mx, Math.abs(p.y[i] - p.y[i - 1]) / Math.max(0.5, p.s[i] - p.s[i - 1]));
    const pc = (mx * 100).toFixed(1), nm = (p.norma * 100).toFixed(0), cl = mx > p.norma * 1.05 ? 'ro' : mx > p.norma * 0.85 ? 'am' : 'ok'; out.push('<span class="' + cl + '">Pendiente máx. ' + pc + ' % (norma ' + nm + ' %)</span>');
    const ch = p.c; let peor = null;
    for (const o of C.chains) { if (o === ch || o.cls === 'rail' || o.nodes.some((n) => ch.nodes.includes(n))) continue; for (let i = 0; i < ch.pts.length; i += 2) { const q = ch.pts[i]; for (const r of o.pts) { if (Math.abs(r.x - q.x) > 7 || Math.abs(r.z - q.z) > 7) continue; const dy = q.y - r.y; if (Math.abs(dy) < 5 && (!peor || Math.abs(dy) < peor.d)) peor = { d: Math.abs(dy), x: q.x, z: q.z }; } } }
    if (peor) out.push('<span class="' + (peor.d < 1 ? 'ro' : 'am') + '">Cruza otra vía con solo ' + peor.d.toFixed(1) + ' m de luz (mín. 5 m). Sube o baja un nodo.</span>');
    else out.push('<span class="ok">Sin choques con otras vías</span>'); return out.join('<br>');
  }
  function dibuja(sin3d) {
    if (!st || !st.pf) return; const p = st.pf, g = geo(), W = cv.width, H = cv.height, c = cv.getContext('2d'), X = (s) => s / g.L * W, Y = (y) => (1 - (y - g.y0) / (g.y1 - g.y0)) * H;
    c.clearRect(0, 0, W, H); c.fillStyle = '#5f8a37'; c.beginPath(); c.moveTo(0, H); p.s.forEach((s, i) => c.lineTo(X(s), Y(p.t[i]))); c.lineTo(W, H); c.fill();
    c.lineWidth = 6; for (let i = 1; i < p.s.length; i++) { const m = Math.abs(p.y[i] - p.y[i - 1]) / Math.max(0.5, p.s[i] - p.s[i - 1]); c.strokeStyle = m > p.norma * 1.05 ? '#ff5c5c' : m > p.norma * 0.85 ? '#f2c94c' : '#e8e8e8'; c.beginPath(); c.moveTo(X(p.s[i - 1]), Y(p.y[i - 1])); c.lineTo(X(p.s[i]), Y(p.y[i])); c.stroke(); }
    p.nodos.forEach((n, k) => { const y = drag && drag.k === k && drag.y != null ? drag.y : p.y[n.i]; c.fillStyle = n.id === st.sel ? '#ffd166' : n.cota != null ? '#4cc9f0' : '#ff6b6b'; c.beginPath(); c.arc(X(p.s[n.i]), Y(y), 11, 0, 7); c.fill(); });
    c.fillStyle = '#ccc'; c.font = '20px sans-serif'; c.fillText(Math.round(g.L) + ' m', W - 80, 24);
    el.querySelector('#pvA').innerHTML = avisos(); el.querySelector('#pvT').textContent = 'Perfil de vía · ' + (V3.PERFILES && V3.PERFILES[p.c.tipo] && V3.PERFILES[p.c.tipo].nombre || p.c.tipo);
    el.querySelector('#pvI').textContent = '● rojo: sigue el terreno · ● azul: con cota · arrastra la esfera en 3D (o el punto de la sección) arriba o abajo';
    if (!sin3d) colores(p);
  }
  function colores(p) {
    const j = J(); if (linea) { j.scene.remove(linea); linea.geometry.dispose(); linea = null; }
    const pts = p.c.pts, pos = new Float32Array(pts.length * 3), col = new Float32Array(pts.length * 3);
    pts.forEach((q, i) => { pos.set([q.x, q.y + 1.6, q.z], i * 3); const m = i ? Math.abs(q.y - pts[i - 1].y) / Math.max(0.5, q.s - pts[i - 1].s) : 0, c = m > p.norma * 1.05 ? [1, .3, .3] : m > p.norma * 0.85 ? [.95, .8, .2] : [.4, .9, .45]; col.set(c, i * 3); });
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3));
    linea = new T.Line(g, new T.LineBasicMaterial({ vertexColors: true, depthTest: false })); linea.renderOrder = 99; linea.frustumCulled = false; j.scene.add(linea);
    /* corte 3D: cortina translucente entre la vía y el terreno + un asa esférica con estaca en cada nodo */
    const cp = [], ci = [], m = j.mundo; pts.forEach((q, i) => { const t = m.heightAt(q.x, q.z); cp.push(q.x, q.y, q.z, q.x, t, q.z); if (i) { const a = (i - 1) * 2; ci.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } });
    const cg = new T.BufferGeometry(); cg.setAttribute('position', new T.Float32BufferAttribute(cp, 3)); cg.setIndex(ci);
    const cur = new T.Mesh(cg, new T.MeshBasicMaterial({ color: V3.PAL.c_4cc9f0, transparent: true, opacity: 0.22, side: T.DoubleSide, depthWrite: false })); cur.renderOrder = 98; cur.frustumCulled = false; linea.add(cur);
    asas = []; p.nodos.forEach((n, k) => { const q = pts[n.i], t = m.heightAt(q.x, q.z), y = drag && drag.k === k && drag.y != null ? drag.y : q.y;
      const h = new T.Mesh(new T.SphereGeometry(1.7, 14, 10), new T.MeshBasicMaterial({ color: n.id === st.sel ? V3.PAL.c_ffd166 : n.cota != null ? V3.PAL.c_4cc9f0 : V3.PAL.c_ff6b6b, depthTest: false })); h.position.set(q.x, y + 1.6, q.z); h.renderOrder = 100; linea.add(h); asas.push({ k, m: h });
      const eg = new T.BufferGeometry().setFromPoints([new T.Vector3(q.x, t, q.z), new T.Vector3(q.x, y + 1.6, q.z)]); const e = new T.Line(eg, new T.LineBasicMaterial({ color: V3.PAL.c_ffffff, depthTest: false })); e.renderOrder = 99; e.frustumCulled = false; linea.add(e); });
  }
  /* arrastre en 3D: se toca un asa y se sube o baja; la altura sale de un plano vertical que mira a la cámara */
  function pantalla(v) { const j = J(), q = v.clone().project(j.cam); return { x: (q.x + 1) / 2 * innerWidth, y: (1 - q.y) / 2 * innerHeight }; }
  function ini3D(e) {
    const j = J(); if (!st || !asas.length || !j.tool || j.tool.k !== 'perfil' || (e.pointerType === 'mouse' && e.button !== 0)) return; let best = -1, bd = e.pointerType === 'touch' ? 44 : 26;
    asas.forEach((a, i) => { const s = pantalla(a.m.getWorldPosition(new T.Vector3())), d = Math.hypot(s.x - e.clientX, s.y - e.clientY); if (d < bd) { bd = d; best = i; } }); if (best < 0) return;
    e.stopImmediatePropagation(); e.preventDefault(); const k = asas[best].k, n = st.pf.nodos[k], q = st.pf.c.pts[n.i]; st.sel = n.id; drag = { k, y: q.y, x: q.x, z: q.z, tri: true };
    const mv = (ev) => { const nd = new T.Vector2(ev.clientX / innerWidth * 2 - 1, -(ev.clientY / innerHeight) * 2 + 1), ray = new T.Raycaster(); ray.setFromCamera(nd, j.cam); const f = new T.Vector3(); j.cam.getWorldDirection(f); f.y = 0; f.normalize(); const pl = new T.Plane().setFromNormalAndCoplanarPoint(f.negate(), new T.Vector3(drag.x, 0, drag.z)), hit = new T.Vector3(); if (ray.ray.intersectPlane(pl, hit)) { drag.y = Math.max(WL0(), Math.round((hit.y - 1.6) * 2) / 2); el.querySelector('#pvN').value = drag.y.toFixed(1); colores(st.pf); dibuja(true); } ev.stopImmediatePropagation(); };
    const up = (ev) => { removeEventListener('pointermove', mv, true); removeEventListener('pointerup', up, true); const y = drag && drag.y; const nid = st.pf.nodos[k].id; drag = null; ev.stopImmediatePropagation(); if (y != null) aplicar(nid, y); };
    addEventListener('pointermove', mv, true); addEventListener('pointerup', up, true);
  }
  const WL0 = () => V3.CFG.WL + 0.5;
  window.addEventListener('pointerdown', ini3D, true);
  function abrir(id, mantener) {
    montar(); const j = J(), pf = j.calles.perfilDe(id); if (!pf) { j.aviso('Toca un nodo (cruce o extremo) de una vía'); return; }
    st = { id, sel: id, pf }; el.style.display = 'block'; const n = pf.nodos.find((q) => q.id === id); el.querySelector('#pvN').value = (n && n.cota != null ? n.cota : pf.y[n ? n.i : 0]).toFixed(1); dibuja();
  }
  function cerrar() { if (el) el.style.display = 'none'; const j = J(); if (linea && j) { j.scene.remove(linea); linea = null; } st = null; gota = false; }
  PV.clic = function (h) {
    const j = J(), C = j.calles; montar();
    if (gota && st) { const q = C.cercano(h.x, h.z, 30); if (q) { gota = false; el.querySelector('#pvG').classList.remove('on'); aplicar(st.id, Math.round(q.p.y * 10) / 10); } return; }
    let best = null, bd = 30; for (const n of C.nodes.values()) { const d = Math.hypot(n.x - h.x, n.z - h.z); if (d < bd) { bd = d; best = n; } }
    if (!best) { const q = C.cercano(h.x, h.z, 25); if (q) { let b2 = null, d2 = 1e9; for (const id of q.ch.nodes) { const n = C.nodes.get(id), d = Math.hypot(n.x - h.x, n.z - h.z); if (d < d2) { d2 = d; b2 = n; } } best = b2; } }
    if (best) abrir(best.id); else j.aviso('Toca un nodo o una vía');
  };
  PV.cerrar = cerrar;
})();
