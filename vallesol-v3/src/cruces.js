/* Vallesol v3 — cruce de una avenida sobre un expreso soterrado (tipo 27 de Febrero con Máximo Gómez).
   Se reconoce solo: un tramo corto de avenida entre dos marginales de un sentido, con la autopista en túnel por debajo.
   Los dos nodos se tratan como un solo cruce; el expreso queda en trinchera con muros y vigas, y sobre el túnel hay dos plazas.
   En los cruces de PASARELAS se añaden además canales de giro a la derecha, isletas verdes y el puente peatonal curvo con arco. */
(function () {
  'use strict';
  const V3 = window.V3, T = THREE, CS = V3.CFG.CS || 8, BOCA = 28, ANCHO = 5.4, DM = 48, DA = 48, TG = 22;
  const PASARELAS = [['maximo gomez', '27 de febrero']];
  const medio = (i) => 1.62 + (ANCHO / 2 - 1.62) * V3.smoothstep(0, 9, Math.min(i, 28 - i)); /* medio ancho del canal: nace y muere con el ancho del carril */
  const llano = (s) => (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const muestra = (ch, s) => { const p = ch.pts; let i = 0; s = V3.clamp(s, 0, ch.len); while (i < p.length - 2 && p[i + 1].s < s) i++; const a = p[i], b = p[i + 1], t = V3.clamp((s - a.s) / Math.max(1e-6, b.s - a.s), 0, 1), o = {}; for (const k of ['x', 'y', 'z']) o[k] = a[k] + (b[k] - a[k]) * t; const l = Math.hypot(b.x - a.x, b.z - a.z) || 1; o.tx = (b.x - a.x) / l; o.tz = (b.z - a.z) / l; o.s = s; return o; };
  const corta = (a, b, c, d) => { const rx = b[0] - a[0], rz = b[1] - a[1], sx = d[0] - c[0], sz = d[1] - c[1], den = rx * sz - rz * sx; if (Math.abs(den) < 1e-9) return null; const t = ((c[0] - a[0]) * sz - (c[1] - a[1]) * sx) / den, u = ((c[0] - a[0]) * rz - (c[1] - a[1]) * rx) / den; return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? [a[0] + rx * t, a[1] + rz * t] : null; };

  V3.Cruces = {
    muestra,
    /* cads: cadenas sin alturas todavía {nodes, segs, tipo, nivel}. Devuelve {L, tun: seg -> puntos de cruce, corto: segmentos del tramo sobre el túnel} */
    detectar(C, cads) {
      const R = { L: [], tun: new Map(), corto: new Set() }, TI = V3.TIPOS_VIA, tn = cads.filter((c) => c.nivel < 0 && c.tipo === 'autopista'); if (!tn.length) return R;
      const P = (id) => { const n = C.nodes.get(id); return [n.x, n.z]; }, unico = (id) => { let e = 0; for (const q of C.nodes.get(id).segs) if (TI[C.segs.get(q).tipo].unico) e++; return e; };
      for (const k of cads) {
        const tp = TI[k.tipo]; if (k.nivel || tp.cls !== 'via' || tp.unico || tp.rampa || !(tp.carriles >= 2)) continue; const n1 = k.nodes[0], n2 = k.nodes[k.nodes.length - 1], a = P(n1), b = P(n2), D = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (n1 === n2 || D < 18 || D > 70 || !unico(n1) || !unico(n2)) continue;
        for (const t of tn) { let X = null; for (let i = 0; i < t.nodes.length - 1 && !X; i++) X = corta(a, b, P(t.nodes[i]), P(t.nodes[i + 1])); if (!X) continue; const q = { seg: k.segs[0], tseg: t.segs[0], n1, n2, x: X[0], z: X[1] }; R.L.push(q); for (const s of k.segs) R.corto.add(s); for (const s of t.segs) (R.tun.get(s) || R.tun.set(s, []).get(s)).push(q); break; }
      }
      return R;
    },
    /* alturas: las marginales junto a la trinchera van parejas, sostenidas por el muro, en vez de hundirse con el terreno */
    perfilar(C) {
      const R = C._cruz; if (!R || !R.L.length) return; const cad = (sid) => C.chains.find((c) => c.segs.includes(sid));
      for (const q of R.L) {
        q.ch = cad(q.seg); q.tun = cad(q.tseg); if (!q.ch || !q.tun) continue; q.ch.corto = true; const zanja = q.tun.pts.filter((p) => p.fijo && p.sup - p.y > 0.25 && Math.hypot(p.x - q.x, p.z - q.z) < 110);
        q.mar = []; for (const nid of [q.n1, q.n2]) for (const c of C.chains) { if (!c.tp.unico || (c.na !== nid && c.nb !== nid)) continue; q.mar.push({ ch: c, end: c.nb === nid ? 1 : 0, nid }); }
        /* el cruce entero queda a la altura del terreno original sobre el túnel: no depende del suelo que se rebaja debajo */
        let yn = 0; { let bd = 1e9; for (const p of q.tun.pts) { const d = Math.hypot(p.x - q.x, p.z - q.z); if (d < bd) { bd = d; yn = p.sup; } } } for (const p of q.ch.pts) { p.y = yn; p.fijo = 1; }
        q.ave = []; for (const nid of [q.n1, q.n2]) for (const c of C.chains) { if (c === q.ch || c.nivel || c.tp.unico || c.cls !== 'via' || (c.na !== nid && c.nb !== nid)) continue; const e = c.nb === nid ? 1 : 0, p = c.pts, n = p.length; let far = 0; while (far < n - 1 && Math.abs(p[e ? n - 1 - far : far].s - p[e ? n - 1 : 0].s) < 78) far++; const y1 = p[e ? n - 1 - far : far].y; for (let i = 0; i < far; i++) { const w = p[e ? n - 1 - i : i]; w.y = V3.lerp(yn, y1, V3.smoothstep(0, 1, i / far)); w.fijo = 1; w.fk = Math.min(1, (far - i) / 9); } q.ave.push({ ch: c, end: e, far }); }
        for (const m of q.mar) { const p = m.ch.pts, n = p.length; p[m.end ? n - 1 : 0].y = yn; p[m.end ? n - 1 : 0].fijo = 1; let far = 0; for (let i = 0; i < n; i++) { const k = m.end ? n - 1 - i : i, r = p[k]; if (zanja.some((t) => Math.hypot(t.x - r.x, t.z - r.z) < 28)) far = i; } far = Math.min(n - 1, far + 3); const y0 = p[m.end ? n - 1 : 0].y, y1 = p[m.end ? n - 1 - far : far].y; for (let i = 1; i < far; i++) { const r = p[m.end ? n - 1 - i : i]; r.y = y0 + (y1 - y0) * i / far; r.fijo = 1; r.fk = Math.min(1, (far - i) / 9); } m.far = far; }
      }
    },
    /* datos que necesitan tangentes: laterales de la trinchera y canales de giro */
    trazar(C) {
      this.slips = C.slips = new Map(); const R = C._cruz; for (const c of C.chains) c.hue = null; if (!R) return;
      for (const q of R.L) {
        if (!q.ch || !q.tun) continue; const nm = (c) => llano(C.segs.get(c.segs[0]).nom), av = nm(q.ch); q.pasarela = PASARELAS.some(([a, b]) => av.includes(a) && q.mar.some((m) => nm(m.ch).includes(b))); q.can = [];
        if (!q.pasarela) continue;
        for (const [nid, otro] of [[q.n1, q.n2], [q.n2, q.n1]]) {
          const ave = C.chains.find((c) => c !== q.ch && c.tipo === q.ch.tipo && !c.nivel && (c.na === nid || c.nb === nid)); if (!ave || ave.len < DA + 25) continue; const ae = ave.nb === nid ? 1 : 0;
          for (const m of q.mar) {
            if (m.nid !== nid || m.ch.len < DM + 25) continue; const N = C.nodes.get(nid), O = C.nodes.get(otro), sm = muestra(m.ch, m.end ? m.ch.len - DM : DM), sa = muestra(ave, ae ? ave.len - DA : DA);
            /* lado de cada vía que da a la esquina exterior */
            const la = Math.sign((sm.x - sa.x) * -sa.tz + (sm.z - sa.z) * sa.tx) || 1, lm = Math.sign((sa.x - sm.x) * -sm.tz + (sa.z - sm.z) * sm.tx) || 1;
            const carr = (ch, l) => ch.tp.franjas.filter((f) => f.t === 'carril' && (ch.tp.unico || Math.sign(f.c) === l)).sort((x, y) => y.c * l - x.c * l)[0], cm = carr(m.ch, lm), ca = carr(ave, la); if (!cm || !ca) continue;
            const pt = (s, o) => [s.x - s.tz * o, s.z + s.tx * o], A = pt(sm, cm.c), B = pt(sa, ca.c), gm = m.end ? 1 : -1, ga = ae ? 1 : -1; /* tangentes hacia el nodo */
            const c1 = [A[0] + sm.tx * gm * TG, A[1] + sm.tz * gm * TG], c2 = [B[0] + sa.tx * ga * TG, B[1] + sa.tz * ga * TG], pts = [];
            for (let i = 0; i <= 28; i++) { const t = i / 28, w = 1 - t, a = w * w * w, b = 3 * w * w * t, c = 3 * w * t * t, d = t * t * t; pts.push([a * A[0] + b * c1[0] + c * c2[0] + d * B[0], sm.y + (sa.y - sm.y) * t, a * A[1] + b * c1[1] + c * c2[1] + d * B[1]]); }
            for (let i = 0; i <= 28; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(28, i + 1)], l = Math.hypot(b[0] - a[0], b[2] - a[2]) || 1; pts[i].push((b[0] - a[0]) / l, (b[2] - a[2]) / l); }
            const mid = pts[14], fu = Math.sign((N.x - mid[0]) * -mid[4] + (N.z - mid[2]) * mid[3]) || 1; /* lado de la isleta */
            const can = { pts, isla: fu, m, ave, ae, lm, la, nid, cm: cm.c, ca: ca.c }; q.can.push(can);
            /* hueco en la acera de cada vía donde entra y sale el canal */
            for (const [ch, l] of [[m.ch, lm], [ave, la]]) {
              const cz = ch.tp.cz ? ch.tp.cz[l > 0 ? 1 : 0] : ch.tp.hwCalz || ch.hw; let s0 = 1e9, s1 = -1e9;
              for (let ip = 0; ip < pts.length; ip++) for (let jo = -3; jo <= 3; jo++) { const p = pts[ip], o = medio(ip) * jo / 3; const x = p[0] - p[4] * o, z = p[2] + p[3] * o; let b = null, bd = 1e9; for (const r of ch.pts) { const d = (r.x - x) ** 2 + (r.z - z) ** 2; if (d < bd) { bd = d; b = r; } } const f = ((x - b.x) * -b.tz + (z - b.z) * b.tx) * l, s = b.s + (x - b.x) * b.tx + (z - b.z) * b.tz; if (f > cz + 0.02 && f < ch.hw + (ch.tp.unico ? 1.7 : 0.1)) { s0 = Math.min(s0, s); s1 = Math.max(s1, s); } }
              if (s1 > s0) { (ch.hue || (ch.hue = [])).push([l, s0, s1]); can[ch === ave ? 'ha' : 'hm'] = [s0, s1]; }
            }
            /* sentido: de donde viene el tráfico a donde va */
            const deM = ((m.ch.tp.carrilesB || []).length ? 1 : 0) === m.end, kM = m.ch.id + ':' + m.end, kA = ave.id + ':' + ae;
            C.slips.set(nid + '|' + (deM ? kM + '|' + kA : kA + '|' + kM), deM ? { d0: DM, d1: DA, c0: cm.c, c1: ca.c } : { d0: DA, d1: DM, c0: ca.c, c1: cm.c });
          }
        }
      }
    },
    /* donde la acera de la marginal sigue en una franja ancha no hay bordillo exterior: asomaba como una raya en medio de la acera */
    ancha(C, ch, o, s) { const R = C._cruz; if (!R || !R.L.length) return false; let i = -1; while (i < ch.pts.length - 1 && ch.pts[i + 1].s <= s) i++; for (const q of R.L) for (const m of q.mar || []) { if (m.ch !== ch || !q.ch || !q.tun) continue; const n = ch.pts.length, sd = Math.sign((ch.tp.franjas.find((e) => e.t === 'acera') || { c: 1 }).c); if (o * sd > 0 && i >= (m.end ? n - 1 - m.far : 0) && i < (m.end ? n - 1 : m.far)) return true; } return false; },
    hueco(ch, o, s) { if (!ch.hue) return false; for (const [l, a, b] of ch.hue) if (o * l > 0 && s > a && s < b) return true; return false; },
    /* al abrir una ciudad: el terreno baja dentro de la trinchera y se despejan los canales y los apoyos de la pasarela */
    preparar(j, hechos) {
      const C = j.calles, R = C._cruz, m = j.mundo; if (!R || !R.L.length) return 0; const listo = (q) => Array.isArray(hechos) && hechos.some((h) => h[2] === 2 && Math.hypot(h[0] - q.x, h[1] - q.z) < 6); if (R.L.every(listo)) return 0; /* ya preparado en una partida guardada */ const H = m.H, N = m.N, NV = N + 1; let c = 0, fuera = 0; const quita = new Set();
      const cel = (p, r, fn) => { for (let b = Math.max(0, Math.ceil((p.z - r) / CS)); b <= Math.min(N, Math.floor((p.z + r) / CS)); b++) for (let a = Math.max(0, Math.ceil((p.x - r) / CS)); a <= Math.min(N, Math.floor((p.x + r) / CS)); a++) fn(b * NV + a, a * CS, b * CS, Math.hypot(a * CS - p.x, b * CS - p.z)); };
      for (const q of R.L) {
        if (!q.ch || !q.tun) continue;
        /* 1: bajo cada superficie del cruce el suelo queda 30 cm por debajo; 2: dentro de la trinchera, por debajo del expreso */
        const sup = new Map(), pon = (p, hw, r) => cel(p, hw + r, (k, x, z, d) => { if (d > hw + r) return; const e = d - hw, o = sup.get(k); if (!o || e < o.e) sup.set(k, { e, y: p.y - 0.3 * (p.fk == null ? 1 : p.fk) }); });
        for (const p of q.ch.pts) pon(p, q.ch.hw, 11); for (const e of [...q.mar, ...q.ave]) for (const p of e.ch.pts) if (p.fijo) pon(p, e.ch.hw, 11); for (const e of q.can || []) for (const p of e.pts) pon({ x: p[0], y: p[1], z: p[2] }, 4.6, 9);
        for (const [k, o] of sup) { const y = o.y; if (H[k] > y || (H[k] < y - 0.25 && o.e < 6)) { H[k] = y; c++; } }
        for (const p of q.tun.pts) if (Math.hypot(p.x - q.x, p.z - q.z) < 75) j.arboles.removeInCircle(p.x, p.z, 13);
        const libres = []; for (const k of q.can || []) for (const p of k.pts) libres.push([p[0], p[2], 6.5, p[1]]); const g = q.pasarela && this._pasarela(q); if (g) for (const e of g.pies) libres.push([e[0], e[1], 4.5, e[4]]);
        for (const [x, z, r, y] of libres) { j.arboles.removeInCircle(x, z, r); if (y != null) for (let b = Math.ceil((z - 12) / CS); b <= (z + 12) / CS; b++) for (let a = Math.ceil((x - 12) / CS); a <= (x + 12) / CS; a++) { const k = b * NV + a; if (a >= 0 && b >= 0 && a <= N && b <= N && H[k] > y - 0.3 && H[k] < y + 6 && Math.hypot(a * CS - x, b * CS - z) < 11.5) { H[k] = y - 0.3; c++; } } }
        if (libres.length && j.edificios) for (const l of j.edificios.lotes.values()) { if (Math.hypot(l.cx - q.x, l.cz - q.z) > 130 || !l.poly) continue; const P = l.poly; if (libres.some(([x, z, r]) => { let d = false, e = 1e9; for (let i = 0, k = P.length - 1; i < P.length; k = i++) { const a = P[i], b = P[k]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) d = !d; const vx = b[0] - a[0], vz = b[1] - a[1], t = V3.clamp(((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz || 1), 0, 1); e = Math.min(e, Math.hypot(a[0] + vx * t - x, a[1] + vz * t - z)); } return d || e < r - 2.2; })) quita.add(l); }
      }
      for (const q of R.L) { if (!q.ch || !q.tun) continue; const otros = R.L.filter((o) => o.tun === q.tun && o.ch);
        const vis = new Map(); for (const p of q.tun.pts) if (!p.tunel) cel(p, 26, (k, x, z, d) => { const o = vis.get(k); if (!o || d < o.d) vis.set(k, { d, p, x, z }); });
        for (const [k, o] of vis) { const lat = Math.abs(-(o.x - o.p.x) * o.p.tz + (o.z - o.p.z) * o.p.tx), h = o.p.sup - o.p.y, av = Math.min(...otros.map((w) => Math.abs((o.x - w.x) * -w.ch.pts[0].tz + (o.z - w.z) * w.ch.pts[0].tx))); if (av < 20 || lat > (h > 0.3 ? 19.8 : 14)) continue; const fin = Math.min(1, Math.max(0, Math.min(o.p.s, q.tun.len - o.p.s) - 9) / 12), y = o.p.y - 0.35 * fin - Math.min(0.8, h * 0.3) * fin; if (H[k] > y) { H[k] = y; c++; } }
      }
      for (const q of R.L) for (const k of q.can || []) { const nd = C.nodes.get(k.nid), m = k.pts[14], dx = nd.x - m[0], dz = nd.z - m[2], l = Math.hypot(dx, dz), W = (a, b) => [m[0] + dx / l * a - dz / l * b, m[2] + dz / l * a + dx / l * b]; for (const [a, b, e, s] of [[5.6, 4.2, 0, 0.5], [5.6, -4.2, 0, 0.5], [4.6, 8, 5, 0.7], [4.6, -8, 5, 0.7]]) { const [x, z] = W(a, b); if (C.holgura(x, z) > 0.8) j.arboles.add(x, z, e, s, 0); } j.arboles.dirty = true; }
      for (const l of quita) { j.edificios.demoler(l); fuera++; }
      if (c) m.refresh(0, 0, N, N); this.dbg = { celdas: c, edificios: fuera }; return c + fuera;
    },
    /* ciudad real caribeña: monumento, árboles entre el Malecón y el mar, y copas en los patios de las cuadras (una sola vez por ciudad) */
    verde(j, hecho) {
      const C = j.calles, m = j.mundo, g = j.reg && j.reg.gen; C.monus = []; if (!g || !g.real || j.reg.estilo !== 'caribe') return; if (/^Santo Domingo · Zona Colonial/.test(j.nombre || '')) C.monus.push([1712, 1853, 0.9, -0.44]);
      const libre = (x, z, r) => !C.monus.some((q) => Math.hypot(q[0] - x, q[1] - z) < 13 + r) && !(C._cruz ? C._cruz.L : []).some((q) => Math.hypot(q.x - x, q.z - z) < (q.pasarela ? 82 : 45)); for (const q of C.monus) j.arboles.removeInCircle(q[0], q[1], 14); if (hecho) return;
      const R = V3.rng(7741), A = j.arboles, WL = V3.CFG.WL, SZ = V3.CFG.SZ, G = new Map(), kk = (x, z) => Math.floor(x / 24) * 4096 + Math.floor(z / 24), pon = (x, z, k, s) => { A.add(x, z, k, s, 0, R() * 6.28); const c = kk(x, z); (G.get(c) || G.set(c, []).get(c)).push([x, z]); }, cerca = (x, z, d) => { for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const q of G.get(kk(x + a * 24, z + b * 24)) || []) if ((q[0] - x) ** 2 + (q[1] - z) ** 2 < d * d) return true; return false; };
      const L = new Map(); for (const l of j.edificios.lotes.values()) { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; for (const p of l.poly) { a = Math.min(a, p[0]); c = Math.max(c, p[0]); b = Math.min(b, p[1]); d = Math.max(d, p[1]); } for (let u = Math.floor(a / 24); u <= Math.floor(c / 24); u++) for (let v = Math.floor(b / 24); v <= Math.floor(d / 24); v++) { const k = u * 4096 + v; (L.get(k) || L.set(k, []).get(k)).push(l.poly); } }
      const lote = (x, z) => (L.get(kk(x, z)) || []).some((P) => { let d = false; for (let i = 0, k = P.length - 1; i < P.length; k = i++) { const a = P[i], b = P[k]; if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) d = !d; } return d; });
      const vecinos = (x, z) => { let n = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) n += (L.get(kk(x + a * 24, z + b * 24)) || []).length; return n; }, ok = (x, z, r) => x > 4 && z > 4 && x < SZ - 4 && z < SZ - 4 && m.heightAt(x, z) > WL + 1.4 && libre(x, z, 0) && C.holgura(x, z) > r && !lote(x, z) && !(j.servicios && j.servicios.en(x, z, 3));
      let n = 0; for (const ch of C.chains) { if (!ch.tp.malecon) continue; for (const p of ch.pts) for (let k = 0; k < 2 && n < 900; k++) { const o = ch.hw + 3.5 + R() * R() * 42, x = p.x - p.tz * o + (R() - 0.5) * 3, z = p.z + p.tx * o + (R() - 0.5) * 3; if (!ok(x, z, 2.5) || cerca(x, z, 5.5)) continue; const q = R(); pon(x, z, q < 0.45 ? 2 : q < 0.8 ? 0 : q < 0.9 ? 4 : 5, 0.65 + R() * 0.45); n++; } }
      for (let i = 0; i < 26000 && n < 2600; i++) { const x = R() * SZ, z = R() * SZ, v = vecinos(x, z); if (v < 3 || !ok(x, z, 3.5) || cerca(x, z, 6)) continue; const q = R(); pon(x, z, q < 0.6 ? 0 : q < 0.75 ? 4 : q < 0.88 ? 2 : 5, 0.6 + R() * 0.45); n++; }
      A.dirty = true; this.dbgV = n;
    },
    /* ejes de la pasarela en el marco del cruce: a = a lo largo de la avenida, v = a lo ancho */
    _pasarela(q) {
      const n = q.ch.pts, A = n[0], B = n[n.length - 1], cx = (A.x + B.x) / 2, cz = (A.z + B.z) / 2, l = Math.hypot(B.x - A.x, B.z - A.z), ux = (B.x - A.x) / l, uz = (B.z - A.z) / l, h = l / 2 + 10.5, W = (a, v) => [cx + ux * a - uz * v, cz + uz * a + ux * v];
      const y = Math.max(A.y, B.y), loc = (x, z) => [(x - cx) * ux + (z - cz) * uz, -(x - cx) * uz + (z - cz) * ux], pies = [], nid = [q.n1, q.n2];
      /* cada punta se apoya justo por fuera de la acera del canal de giro; las escaleras bajan pegadas a esa acera, una hacia cada avenida */
      const arco = (sg) => {
        const P = [-1, 1].map((sv) => { for (const c of q.can || []) { if (c.nid !== nid[sg < 0 ? 0 : 1]) continue; const m = c.pts[14], [, v] = loc(m[0], m[2]); if (v * sv < 0) continue; const o = -c.isla * (ANCHO / 2 + 2.3 + 1.75); return { a: loc(m[0] - m[4] * o, m[2] + m[3] * o), c }; } return { a: [sg * (h + 17), sv * 42], c: null }; });
        const E1 = P[0].a, E2 = P[1].a, K = [2 * sg * h - (E1[0] + E2[0]) / 2, -(E1[1] + E2[1]) / 2], L = [];
        for (let i = 0; i <= 24; i++) { const t = i / 24, w = 1 - t; L.push(W(w * w * E1[0] + 2 * w * t * K[0] + t * t * E2[0], w * w * E1[1] + 2 * w * t * K[1] + t * t * E2[1])); }
        P.forEach((e, k) => { const p = L[k ? 24 : 0]; if (!e.c) return; for (const s of [-1, 1]) { const pt = (d) => { const Q = e.c.pts, o = -e.c.isla * (ANCHO / 2 + 2.3 + 1.75); let i = 14, r = d; while (i > 0 && i < 28) { const l = Math.hypot(Q[i + s][0] - Q[i][0], Q[i + s][2] - Q[i][2]) * 1.2; if (l > r) break; r -= l; i += s; } const g = Q[i], n = Q[V3.clamp(i + s, 0, 28)], u = r / (Math.hypot(n[0] - g[0], n[2] - g[2]) * 1.2 || 1), f = (m) => [m[0] - m[4] * o, m[2] + m[3] * o], a = f(g), b = f(n); return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, 0, 0, g[1]]; }; for (const d of [0, 7, 14]) pies.push(pt(d)); } });
        return L;
      };
      const N = arco(-1), S = arco(1);
      return { W, h, y, N, S, pies };
    },
    /* ---------- dibujo ---------- */
    malla(C) {
      for (const o of C._crM || []) { C.scene.remove(o); o.geometry.dispose(); } C._crM = null; C.arboles.removeOwner(-2); const R = C._cruz, monus = C.monus || []; if (!R || !(R.L.length || monus.length)) return;
      let fino = false; const mbG = new V3.MB(), mbV = new V3.MB(), mbF = new V3.MB() /* barandas, postes y tirantes: tan delgados que su sombra salía como rayitas sueltas en la calle, así que no la proyectan */, mb2 = new V3.MB() /* piezas blancas esbeltas: no reciben sombra, que se veía moteada */, conc = V3.tint('concreto', 0.05), conc2 = V3.tint('concreto', -0.14), ace = V3.col('acera'), bor = V3.col('bordillo'), asf = V3.col('asfalto'), pie = V3.tint('piedra', 0.1), pie2 = V3.tint('piedra', -0.2), pas = V3.col('pasto'), bla = V3.col('lineaBlanca'), blanco = new T.Color(V3.PAL.blanco), met = V3.col('metal'), crema = new T.Color(V3.PAL.c_c9b79c);
      const f = (a, b, c, d, col) => (fino ? mbF : col === blanco ? mb2 : mbV).quad(a, b, c, d, col, 1, 1), H = (x, z) => C.mundo.heightAt(x, z);
      const tri = (a, b, c, col) => { const mb = fino ? mbF : mbG, v = [a, b, c].map((p) => mb.vert(p[0], p[1], p[2], 0, 1, 0, 0, 0, col)), s = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]); if (s <= 0) mb.i.push(v[0], v[1], v[2]); else mb.i.push(v[0], v[2], v[1]); };
      const plano = (a, b, c, d, col) => { tri(a, b, c, col); tri(a, c, d, col); };
      /* caja orientada entre dos puntos (viga): ancho w, canto h por debajo de y */
      const viga = (a, b, w, h, col) => { const era = fino; fino = era || Math.max(w, h) < 0.12; const dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1, nx = -dz / l * w / 2, nz = dx / l * w / 2, p = (q, s, y) => [q[0] + nx * s, q[1] + y, q[2] + nz * s]; plano(p(a, -1, 0), p(a, 1, 0), p(b, 1, 0), p(b, -1, 0), col); f(p(a, -1, -h), p(b, -1, -h), p(b, -1, 0), p(a, -1, 0), col); f(p(b, 1, -h), p(a, 1, -h), p(a, 1, 0), p(b, 1, 0), col); f(p(a, 1, -h), p(b, 1, -h), p(b, -1, -h), p(a, -1, -h), col); f(p(a, 1, -h), p(a, -1, -h), p(a, -1, 0), p(a, 1, 0), col); f(p(b, -1, -h), p(b, 1, -h), p(b, 1, 0), p(b, -1, 0), col); fino = era; };
      const pilar = (x, z, y0, y1, r, col, r2) => { const era = fino; fino = era || r < 0.08; const n = 10, P = (k, y, rr) => [x + Math.cos(k / n * 6.2832) * rr, y, z + Math.sin(k / n * 6.2832) * rr]; for (let k = 0; k < n; k++) { f(P(k + 1, y0, r), P(k, y0, r), P(k, y1, r2 || r), P(k + 1, y1, r2 || r), col); tri([x, y1, z], P(k, y1, r2 || r), P(k + 1, y1, r2 || r), col); } fino = era; };
      for (const q of R.L) {
        if (!q.ch || !q.tun) continue; const A = q.ch.pts[0], ax = A.tx, az = A.tz, t = q.tun.pts, hx = q.tun.hw + 0.35, hwA = q.ch.hw;
        const av = (p) => (p.x - q.x) * -az + (p.z - q.z) * ax; /* distancia al eje de la avenida, con signo */
        /* borde interior de la marginal a cada lado del expreso */
        const borde = (p, sd) => { let best = null; for (const m of q.mar) { const P = m.ch.pts; for (let i = 0; i < P.length - 1; i++) { const X = corta([p.x, p.z], [p.x - p.tz * sd * 60, p.z + p.tx * sd * 60], [P[i].x, P[i].z], [P[i + 1].x, P[i + 1].z]); if (!X) continue; const o = Math.hypot(X[0] - p.x, X[1] - p.z) - m.ch.hw, k = Math.hypot(X[0] - P[i].x, X[1] - P[i].z) / (Math.hypot(P[i + 1].x - P[i].x, P[i + 1].z - P[i].z) || 1); if (!best || o < best.o) best = { o, y: P[i].y + (P[i + 1].y - P[i].y) * k }; } } return best || { o: hx + 1, y: p.sup, nada: true }; };
        const L3 = (p, o, y) => [p.x - p.tz * o, y, p.z + p.tx * o];
        for (const sg of [-1, 1]) {
          const fila = []; for (const p of t) { const d = av(p) * sg; if (d > 0 && d < 120) fila.push([d, p]); } fila.sort((a, b) => a[0] - b[0]); if (fila.length < 4) continue;
          const en = (d) => { let i = 0; while (i < fila.length - 2 && fila[i + 1][0] < d) i++; const [d0, a] = fila[i], [d1, b] = fila[i + 1], k = V3.clamp((d - d0) / Math.max(1e-6, d1 - d0), 0, 1), o = {}; for (const c of ['x', 'y', 'z', 'tx', 'tz', 'sup']) o[c] = a[c] + (b[c] - a[c]) * k; return o; };
          /* plaza sobre el túnel: losa, dibujo de piedra y monumento */
          const d0 = hwA - 0.05, d1 = BOCA, F = []; for (let i = 0; i <= 8; i++) { const d = d0 + (d1 - d0) * i / 8, p = en(d); F.push([d, p, borde(p, -1), borde(p, 1)]); }
          { const p = en(hwA - 4), b = borde(p, -1), b2 = borde(p, 1), z = en(hwA + 0.3), e = borde(z, -1), e2 = borde(z, 1); plano(L3(p, -b.o - 1, p.sup + 0.05), L3(p, b2.o + 1, p.sup + 0.05), L3(z, e2.o + 1, p.sup + 0.05), L3(z, -e.o - 1, p.sup + 0.05), ace); }
          const Y = (b) => b.y + 0.3; for (let i = 0; i < 8; i++) { const [, p, a, b] = F[i], [, p2, a2, b2] = F[i + 1], e = [L3(p, -a.o, Y(a)), L3(p, b.o, Y(b)), L3(p2, b2.o, Y(b2)), L3(p2, -a2.o, Y(a2))]; plano(...e, ace); for (const [u, v] of [[e[0], e[3]], [e[1], e[2]]]) f([u[0], u[1] - 0.5, u[2]], [v[0], v[1] - 0.5, v[2]], v, u, bor); }
          { const c = en((d0 + d1) / 2 + 0.5), a = borde(c, -1), b = borde(c, 1), o = (b.o - a.o) / 2, yc = (Y(a) + Y(b)) / 2, X = c.x - c.tz * o, Z = c.z + c.tx * o, r = Math.min(7.2, (d1 - d0) / 2 - 0.6), P = (k, rr, dy) => [X + Math.cos(k) * rr, yc + dy, Z + Math.sin(k) * rr], n = 32;
            const yb = Math.max(...F.map((e) => Math.max(Y(e[2]), Y(e[3])))) - yc + 0.03;
            for (let k = 0; k < n; k++) { const a0 = k / n * 6.2832, a1 = (k + 1) / n * 6.2832; tri(P(0, 0, yb), P(a0, r, yb), P(a1, r, yb), q.pasarela ? (k % 8 === 3 || k % 8 === 4 ? pie : pie2) : (k >> 1) % 2 ? pie : pie2); f(P(a1, r, yb - 0.3), P(a0, r, yb - 0.3), P(a0, r, yb), P(a1, r, yb), bor); plano(P(a0, r, yb + 0.01), P(a1, r, yb + 0.01), P(a1, r - 0.5, yb + 0.01), P(a0, r - 0.5, yb + 0.01), pas); }
            const y0 = yc + yb; if (!q.pasarela) { pilar(X, Z, y0, y0 + 0.45, 2.7, conc); pilar(X, Z, y0 + 0.45, y0 + 0.6, 2.3, pas); for (let k = 0; k < 5; k++) pilar(X + Math.cos(k * 1.2566) * 1.3, Z + Math.sin(k * 1.2566) * 1.3, y0 + 0.6, y0 + 1.25, 0.55, V3.tint('pasto', k % 2 ? -0.15 : 0.05), 0.3); } else { pilar(X, Z, y0, y0 + 0.4, 2.6, conc); pilar(X, Z, y0 + 0.4, y0 + 0.8, 1.9, conc); pilar(X, Z, y0 + 0.8, y0 + 2.6, 0.95, pie2);
            if (sg > 0) for (let k = 0; k < 4; k++) { const g = k * 1.5708 + 0.785, d = [Math.cos(g), Math.sin(g)]; viga([X, y0 + 6.4, Z], [X + d[0] * 2.4, y0 + 3.2, Z + d[1] * 2.4], 0.7, 0.7, conc2); } else { pilar(X, Z, y0 + 2.6, y0 + 5.2, 0.8, met, 0.45); pilar(X, Z, y0 + 5.2, y0 + 5.9, 0.4, met, 0.3); viga([X - ax * 1.6, y0 + 4.9, Z - az * 1.6], [X + ax * 1.6, y0 + 5.6, Z + az * 1.6], 0.35, 0.35, met); } }
            for (const [dd, oo] of [[2.6, 0.72], [2.6, -0.72], [d1 - d0 - 2.6, 0.72], [d1 - d0 - 2.6, -0.72]]) { const e = en(d0 + dd), w = borde(e, Math.sign(oo)), of = oo > 0 ? w.o - 2.2 : -(w.o - 2.2), g = L3(e, of, Y(w) + 0.5); viga([g[0] - e.tx * 1.9, g[1], g[2] - e.tz * 1.9], [g[0] + e.tx * 1.9, g[1], g[2] + e.tz * 1.9], 1.3, 0.6, pas); } }
          /* pretil sobre la boca */
          { const [, p, a, b] = F[8]; viga(L3(p, -a.o, Y(a) + 0.95), L3(p, b.o, Y(b) + 0.95), 0.45, 1.1, conc); }
          /* muros de la trinchera con pretil, y franja hasta la marginal */
          let ant = null; for (let d = d1 - 0.4; d < 118; d += 2.5) { const p = en(d), h = p.sup - p.y, c = [-1, 1].map((sd) => { const b = borde(p, sd), lejos = b.nada || b.o > 26, y = lejos ? p.sup : b.y; return { sd, b, lejos, y, h: Math.max(0, y - p.y), o: Math.min(hx, lejos ? hx : Math.max(q.tun.hw - 1.4, b.o - 0.45)) }; }); if (ant) for (let k = 0; k < 2; k++) { const u = ant.c[k], v = c[k], s = u.sd; if (u.h < 0.12 && v.h < 0.12) continue; const pr = (e) => 0.3 + 0.75 * Math.min(1, e.h / 0.8), P = (g, e, o, y) => L3(g, s * o, y);
              f(P(ant.p, u, u.o, ant.p.y - 0.4), P(p, v, v.o, p.y - 0.4), P(p, v, v.o, v.y + pr(v)), P(ant.p, u, u.o, u.y + pr(u)), conc2); f(P(ant.p, u, u.o + 0.4, u.y - 0.6), P(p, v, v.o + 0.4, v.y - 0.6), P(p, v, v.o + 0.4, v.y + pr(v)), P(ant.p, u, u.o + 0.4, u.y + pr(u)), conc); plano(P(ant.p, u, u.o, u.y + pr(u)), P(ant.p, u, u.o + 0.4, u.y + pr(u)), P(p, v, v.o + 0.4, v.y + pr(v)), P(p, v, v.o, v.y + pr(v)), conc);
              if (!u.lejos && !v.lejos) plano(P(ant.p, u, u.o + 0.3, u.y + 0.16), P(ant.p, u, Math.max(u.b.o + 0.1, u.o + 0.3), u.y + 0.16), P(p, v, Math.max(v.b.o + 0.1, v.o + 0.3), v.y + 0.16), P(p, v, v.o + 0.3, v.y + 0.16), conc); }
            if (h < 0.05 && ant) break; ant = { p, c }; }
          /* vigas de lado a lado sobre la trinchera */
          for (let d = d1 + 4.2, n = 0; n < 9; d += 4.4, n++) { const p = en(d), a = borde(p, -1), b = borde(p, 1); if (p.sup - p.y < 3.7 || a.nada || b.nada) break; viga(L3(p, -Math.min(a.o, hx + 0.6), a.y + 0.55), L3(p, Math.min(b.o, hx + 0.6), b.y + 0.55), 0.8, 0.75, conc); }
        }
        /* acera ancha por fuera de las marginales donde van sobre muro */
        for (const m of q.mar) { const P = m.ch.pts, n = P.length, sd = Math.sign((m.ch.tp.franjas.find((e) => e.t === 'acera') || { c: 1 }).c); for (let i = m.end ? n - 1 - m.far : 0; i < (m.end ? n - 1 : m.far); i++) { const a = P[i], b = P[i + 1]; if (!a || !b || V3.Cruces.hueco(m.ch, sd, (a.s + b.s) / 2)) continue; const h = m.ch.hw; plano(L3(a, sd * (h - 0.08), a.y + 0.29), L3(a, sd * (h + 1.6), a.y + 0.29), L3(b, sd * (h + 1.6), b.y + 0.29), L3(b, sd * (h - 0.08), b.y + 0.29), ace); f(L3(a, sd * (h + 1.6), a.y - 1.2), L3(b, sd * (h + 1.6), b.y - 1.2), L3(b, sd * (h + 1.6), b.y + 0.28), L3(a, sd * (h + 1.6), a.y + 0.28), conc); } }
        for (const m of q.ave) { const P = m.ch.pts, n = P.length, h = m.ch.hw; for (let i = m.end ? n - 1 - m.far : 0; i < (m.end ? n - 1 : m.far); i++) for (const sd of [-1, 1]) { const a = P[i], b = P[i + 1]; if (V3.Cruces.hueco(m.ch, sd, (a.s + b.s) / 2)) continue; f(L3(a, sd * h, a.y - 0.9), L3(b, sd * h, b.y - 0.9), L3(b, sd * h, b.y + 0.28), L3(a, sd * h, a.y + 0.28), bor); } }
        /* mediana delgada de concreto entre las dos marginales */
        { const c = q.ch, a = muestra(c, c.cutA + 1.2), b = muestra(c, c.len - c.cutB - 1.2); if (c.len - c.cutA - c.cutB > 5) viga([a.x, a.y + 0.45, a.z], [b.x, b.y + 0.45, b.z], 1.1, 0.4, conc); }
        this._canales(C, q, { mb: mbG, f, plano, tri, viga, pilar, asf, ace, bor, bla, pas });
        if (q.pasarela) this._puente(C, q, { f, plano, viga, pilar, crema, conc, conc2, ace, met, blanco, H, delgado: (v) => { fino = v; } });
      }
      for (const [x, z, ax, az] of monus) { /* obelisco hembra: dos fustes blancos gemelos sobre una plazoleta */
        const y = H(x, z) + 0.15; pilar(x, z, y - 1.5, y + 0.25, 9, ace); pilar(x, z, y + 0.25, y + 0.32, 8.2, pie); pilar(x, z, y + 0.3, y + 0.8, 5.2, conc); pilar(x, z, y + 0.8, y + 1.3, 4.2, conc);
        const cj = (s, y0, y1, w0, w1, d0, d1) => { const P = (h, w, d, a, b) => [x + ax * (s + a * w) - az * b * d, h, z + az * (s + a * w) + ax * b * d], q = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let k = 0; k < 4; k++) { const [a, b] = q[k], [e, g] = q[(k + 1) % 4]; f(P(y0, w0, d0, a, b), P(y0, w0, d0, e, g), P(y1, w1, d1, e, g), P(y1, w1, d1, a, b), blanco); } plano(...q.map(([a, b]) => P(y1, w1, d1, a, b)), blanco); };
        cj(0, y + 1.3, y + 6, 3.1, 2.9, 1.5, 1.4); for (const s of [-1.75, 1.75]) { cj(s, y + 6, y + 29, 1.1, 0.75, 1.35, 0.95); cj(s, y + 29, y + 31, 0.75, 0.1, 0.95, 0.1); } }
      C._crM = []; for (const b of [mbG, mbV, mb2, mbF]) { if (b.empty) continue; const g = b.geometry(); g.computeBoundingSphere(); const o = new T.Mesh(g, b === mbG ? V3.mat.road : V3.mat.roadV); o.castShadow = b !== mbF; o.receiveShadow = b === mbG || b === mbV; o.matrixAutoUpdate = false; C.scene.add(o); C._crM.push(o); }
    },
    _canales(C, q, G) {
      const { f, plano, viga, asf, ace, bor, bla, pas } = G, w = ANCHO / 2;
      for (const c of q.can || []) {
        const P = (p, o, dy) => [p[0] - p[4] * o, p[1] + dy, p[2] + p[3] * o], N = c.pts.length, ex = -c.isla, AN = c.ave, MA = c.m.ch, cza = (ch, l) => (ch.tp.cz ? ch.tp.cz[l > 0 ? 1 : 0] : ch.tp.hwCalz || ch.hw);
        const dentro = (x, z, calz, mas) => { for (const [ch, l] of [[AN, c.la], [MA, c.lm]]) for (const r of ch.pts) { const e = Math.abs((x - r.x) * r.tx + (z - r.z) * r.tz); if (e > 2) continue; if (Math.abs((x - r.x) * -r.tz + (z - r.z) * r.tx) < (calz ? cza(ch, l) : ch.hw) + mas) return true; } return false; };
        /* franja de la acera de cada vía donde entra el canal: lo que queda por fuera sigue siendo acera y se une con la del canal; lo de dentro, acera de la isleta */
        for (const [ch, l] of [[MA, c.lm], [AN, c.la]]) {
          C._recortar(ch); const cz = cza(ch, l), hb = ch.hw + (ch.tp.unico ? 1.6 : 0), cp = ch.cp && ch.cp.length ? ch.cp : ch.pts, nodo = ch.nb === c.nid ? 1 : -1; /* sentido de s hacia el nodo */
          const rel = (x, z) => { let b = null, bd = 1e9; for (const p of ch.pts) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; b = p; } } return [b.s + (x - b.x) * b.tx + (z - b.z) * b.tz, ((x - b.x) * -b.tz + (z - b.z) * b.tx) * l]; };
          const lado = (sg) => { const E = c.pts.map((p, i) => { const q = P(p, sg * medio(i), 0); return rel(q[0], q[2]); }); if (ch === AN) E.reverse(); return (s) => { if ((s - E[0][0]) * nodo <= 0) return sg === ex ? cz : -9; for (let i = 0; i < E.length - 1; i++) { const a = E[i], b = E[i + 1]; if (a[1] > hb + 6) return 99; if ((s - a[0]) * nodo >= 0 && (b[0] - s) * nodo >= 0) return a[1] + (b[1] - a[1]) * (s - a[0]) / ((b[0] - a[0]) || 1e-6); } return 99; }; }, fo = lado(ex), fi = lado(-ex);
          for (let i = 0; i < cp.length - 1; i++) { const A = cp[i], B = cp[i + 1]; if (!V3.Cruces.hueco(ch, l, (A.s + B.s) / 2)) continue; const h = (ch.hue.find((e) => e[0] === l && (A.s + B.s) / 2 > e[1] && (A.s + B.s) / 2 < e[2])), mio = ch === AN ? c.ha : c.hm; if (!h || !mio || h[1] !== mio[0]) continue; const n = Math.max(1, Math.ceil((B.s - A.s) / 0.5));
            for (let k = 0; k < n; k++) { const q = [k / n, (k + 1) / n].map((u) => { const o = {}; for (const e of ['x', 'y', 'z', 'tx', 'tz', 's']) o[e] = A[e] + (B[e] - A[e]) * u; return o; }), L = (r, o, dy) => [r.x - r.tz * o * l, r.y + dy, r.z + r.tx * o * l]; plano(L(q[0], cz - 0.05, 0.105), L(q[0], hb, 0.105), L(q[1], hb, 0.105), L(q[1], cz - 0.05, 0.105), asf);
              const o = q.map((r) => V3.clamp(fo(r.s), cz, hb)), d = q.map((r) => V3.clamp(fi(r.s), cz, hb));
              if (o[0] < hb - 0.01 || o[1] < hb - 0.01) { plano(L(q[0], o[0], 0.28), L(q[0], hb, 0.28), L(q[1], hb, 0.28), L(q[1], o[1], 0.28), ace); f(L(q[0], o[0], 0.1), L(q[1], o[1], 0.1), L(q[1], o[1], 0.28), L(q[0], o[0], 0.28), bor); if (!c.pts.some((p, i) => { const g = L(q[0], hb, 0), u = g[0] - p[0], v = g[2] - p[2], o = Math.abs(-u * p[4] + v * p[3]); return Math.abs(u * p[3] + v * p[4]) < 1.6 && o < medio(i) + 2.2; })) f(L(q[0], hb, -1), L(q[1], hb, -1), L(q[1], hb, 0.265), L(q[0], hb, 0.265), ace); }
              if (d[0] > cz + 0.01 || d[1] > cz + 0.01) { plano(L(q[0], cz, 0.28), L(q[0], d[0], 0.28), L(q[1], d[1], 0.28), L(q[1], cz, 0.28), ace); f(L(q[0], cz, 0.1), L(q[1], cz, 0.1), L(q[1], cz, 0.28), L(q[0], cz, 0.28), bor); f(L(q[0], d[0], 0.1), L(q[1], d[1], 0.1), L(q[1], d[1], 0.28), L(q[0], d[0], 0.28), bor); } } }
        }
        for (let i = 0; i < N - 1; i++) {
          const a = c.pts[i], b = c.pts[i + 1], wa = medio(i), wb = medio(i + 1); plano(P(a, -wa, 0.125), P(a, wa, 0.125), P(b, wb, 0.125), P(b, -wb, 0.125), asf);
          const mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2, nx = -(a[4] + b[4]) / 2, nz = (a[3] + b[3]) / 2, wm = (wa + wb) / 2;
          if (!dentro(mx + nx * ex * (wm + 0.15), mz + nz * ex * (wm + 0.15), true, 0.02)) { const e = 2.3; plano(P(a, ex * wa, 0.28), P(a, ex * (wa + e), 0.28), P(b, ex * (wb + e), 0.28), P(b, ex * wb, 0.28), ace); f(P(a, ex * wa, 0.1), P(b, ex * wb, 0.1), P(b, ex * wb, 0.28), P(a, ex * wa, 0.28), bor); if (!dentro(mx + nx * ex * (wm + e), mz + nz * ex * (wm + e), false, -0.05)) f(P(a, ex * (wa + e), -1), P(b, ex * (wb + e), -1), P(b, ex * (wb + e), 0.265), P(a, ex * (wa + e), 0.265), ace); }
          if (!dentro(mx - nx * ex * (wm + 0.3), mz - nz * ex * (wm + 0.3), false, -0.1)) { plano(P(a, -ex * wa, 0.28), P(a, -ex * (wa + 0.5), 0.28), P(b, -ex * (wb + 0.5), 0.28), P(b, -ex * wb, 0.28), bor); f(P(a, -ex * wa, 0.1), P(b, -ex * wb, 0.1), P(b, -ex * wb, 0.28), P(a, -ex * wa, 0.28), bor); }
        }
        /* isleta: césped elevado en abanico entre el canal y las dos aceras, con un paso que va de la cebra a la esquina */
        const nd = C.nodes.get(c.nid), T0 = c.pts.map((p, i) => P(p, -ex * (medio(i) + 0.45), 0.24)).filter((p) => !dentro(p[0], p[2], false, 0.05));
        if (T0.length > 4) { const m = c.pts[14]; let k = 0, X = m[0], Z = m[2]; const dx = nd.x - X, dz = nd.z - Z, l = Math.hypot(dx, dz); while (k < 60 && !dentro(X + dx / l * 0.5, Z + dz / l * 0.5, false, 0.1)) { X += dx / l * 0.5; Z += dz / l * 0.5; k++; } const y = m[1] + 0.24; for (let i = 0; i < T0.length - 1; i++) G.tri([X, y, Z], T0[i], T0[i + 1], pas);
          for (const [i, u] of [[0.2, 0.55], [0.32, 0.6], [0.3, 0.32], [0.68, 0.6], [0.8, 0.55], [0.7, 0.32]]) { const e = T0[Math.round((T0.length - 1) * i)], x = X + (e[0] - X) * u, z = Z + (e[2] - Z) * u, h = 0.72 + (i * 37 % 1) * 0.3; C.arboles.add(x, z, 5, h, -2, i * 40); } /* matas */
          const s = P(m, -ex * w, 0.29), L = Math.hypot(X - s[0], Z - s[2]) + 1.2, q = (u, v) => [s[0] + dx / l * u - dz / l * v, s[1], s[2] + dz / l * u + dx / l * v]; plano(q(0, -1.5), q(0, 1.5), q(L, 1.5), q(L, -1.5), ace); }
        /* cebra a mitad del canal */
        const a = c.pts[14]; for (let o = -w + 0.4; o < w - 0.5; o += 1.05) { const t = [a[3], a[4]], g = (s, u) => { const p = P(a, u, 0.15); return [p[0] + t[0] * s, p[1], p[2] + t[1] * s]; }; plano(g(-1.3, o), g(-1.3, o + 0.55), g(1.3, o + 0.55), g(1.3, o), bla); }
      }
    },
    _puente(C, q, G) {
      const { f, plano, viga, pilar, crema, conc, conc2, ace, met, blanco, H } = G, g = this._pasarela(q), Y = g.y + 6.1, an = 3.4;
      const tablero = (L, cierra) => { const n = L.length, T1 = L.map((p, i) => { const a = L[Math.max(0, i - 1)], b = L[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), P = (i, o, y) => [L[i][0] + T1[i][0] * o, y, L[i][1] + T1[i][1] * o], w = an / 2;
        for (let i = 0; i < n - 1; i++) { plano(P(i, -w, Y), P(i, w, Y), P(i + 1, w, Y), P(i + 1, -w, Y), ace); plano(P(i, -w, Y - 0.7), P(i, w, Y - 0.7), P(i + 1, w, Y - 0.7), P(i + 1, -w, Y - 0.7), conc2);
          for (const s of [-1, 1]) { f(P(i, s * w, Y - 0.7), P(i + 1, s * w, Y - 0.7), P(i + 1, s * w, Y + 0.3), P(i, s * w, Y + 0.3), crema); f(P(i, s * (w - 0.25), Y), P(i + 1, s * (w - 0.25), Y), P(i + 1, s * (w - 0.25), Y + 0.3), P(i, s * (w - 0.25), Y + 0.3), crema); plano(P(i, s * w, Y + 0.3), P(i, s * (w - 0.25), Y + 0.3), P(i + 1, s * (w - 0.25), Y + 0.3), P(i + 1, s * w, Y + 0.3), crema);
            if (cierra && i >= 11 && i <= 12 && s === cierra) continue; viga(P(i, s * (w - 0.12), Y + 1.15), P(i + 1, s * (w - 0.12), Y + 1.15), 0.08, 0.08, met); viga(P(i, s * (w - 0.12), Y + 0.75), P(i + 1, s * (w - 0.12), Y + 0.75), 0.05, 0.05, met); const e = P(i, s * (w - 0.12), 0); pilar(e[0], e[2], Y + 0.3, Y + 1.15, 0.05, met); } } };
      tablero(g.N, 0); tablero(g.S, 0); const cen = []; for (let i = 0; i <= 14; i++) cen.push(g.W(-g.h + an / 2 + (2 * g.h - an) * i / 14, 0)); tablero(cen, 0);
      for (const L of [g.N, g.S]) for (const i of [0, 7, 12, 17, 24]) { const [x, z] = L[i], y = H(x, z); pilar(x, z, y - 0.5, y + 0.75, i === 12 ? 1.0 : 0.85, conc); pilar(x, z, y, Y - 0.7, 0.45, conc, 0.6); }
      for (const v of [-4.6, 4.6]) { const [x, z] = g.W(v, 0); pilar(x, z, H(x, z) - 0.5, Y - 0.7, 0.42, conc, 0.55); }
      /* escaleras: dos por punta, paralelas a la acera del canal; al pie, un tramo de acera las une con ella */
      for (let k = 0; k < g.pies.length; k += 3) {
        const [a, b, c] = [g.pies[k], g.pies[k + 1], g.pies[k + 2]], n = 32, w = 1.35, y1 = c[4] + 0.28, ct = (Y - y1) / (n - 4), C2 = [2 * b[0] - (a[0] + c[0]) / 2, 2 * b[1] - (a[1] + c[1]) / 2], pt = (t) => { const v = 1 - t, x = v * v * a[0] + 2 * v * t * C2[0] + t * t * c[0], z = v * v * a[1] + 2 * v * t * C2[1] + t * t * c[1], dx = v * (C2[0] - a[0]) + t * (c[0] - C2[0]), dz = v * (C2[1] - a[1]) + t * (c[1] - C2[1]), l = Math.hypot(dx, dz) || 1; return [x, z, dx / l, dz / l]; }, P = (i, o, y) => { const q = pt(i / n); return [q[0] - q[3] * o, y, q[1] + q[2] * o]; };
        const alt = (i) => Y - ct * V3.clamp(i - 4, 0, n - 4);
        for (let i = 0; i < n; i++) { const y = i < 4 ? Y : alt(i + 1); plano(P(i, -w, y), P(i, w, y), P(i + 1, w, y), P(i + 1, -w, y), ace); if (i >= 3) f(P(i + 1, -w, alt(i + 2)), P(i + 1, w, alt(i + 2)), P(i + 1, w, alt(i + 1)), P(i + 1, -w, alt(i + 1)), conc2);
          for (const s of [-1, 1]) { const y0 = alt(i), y2 = alt(i + 1); f(P(i, s * w, Math.max(y1 - 0.4, y0 - 0.9)), P(i + 1, s * w, Math.max(y1 - 0.4, y2 - 0.9)), P(i + 1, s * w, y2 + 0.32), P(i, s * w, y0 + 0.32), crema); if (i > 1) { viga(P(i, s * w, y0 + 1.15), P(i + 1, s * w, y2 + 1.15), 0.08, 0.08, met); if (i % 4 === 0) { const e = P(i, s * w, 0); pilar(e[0], e[2], y0 + 0.3, y0 + 1.15, 0.045, met); } } } }
        { const e = pt(0.5); pilar(e[0], e[1], y1 - 0.8, alt(16) - 0.5, 0.35, conc); }
        const e = pt(1), R1 = (u, o) => [e[0] + e[2] * u - e[3] * o, y1, e[1] + e[3] * u + e[2] * o]; plano(R1(-0.2, -3.4), R1(-0.2, 3.4), R1(3, 3.4), R1(3, -3.4), ace); for (const s of [-1, 1]) f([...R1(-0.2, s * 3.4)].map((q, i) => i === 1 ? q - 0.7 : q), [...R1(3, s * 3.4)].map((q, i) => i === 1 ? q - 0.7 : q), R1(3, s * 3.4), R1(-0.2, s * 3.4), ace); }
      /* arco blanco inclinado, con tirantes a la pasarela central */
      const R = g.h + 15, n = 40, K = []; for (let i = 0; i <= n; i++) { const t = i / n * Math.PI, [x, z] = g.W(-Math.cos(t) * R, -13 * Math.sin(t)); K.push([x, g.y - 0.5 + 27 * Math.sin(t), z, 1.0 + 0.7 * Math.abs(Math.cos(t))]); }
      const aro = K.map((p, i) => { const a = K[Math.max(0, i - 1)], b = K[Math.min(n, i + 1)], t = new T.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(), o = g.W(0, 0), u = new T.Vector3(g.W(1, 0)[0] - o[0], 0, g.W(1, 0)[1] - o[1]), v = new T.Vector3(-u.z, 0, u.x), e = v.clone().sub(t.clone().multiplyScalar(v.dot(t))).normalize(), h = new T.Vector3().crossVectors(t, e), r = p[3] / 2, S = []; for (let k = 0; k < 8; k++) { const c = Math.cos(k * 0.7854) * r, s = Math.sin(k * 0.7854) * r; S.push([p[0] + e.x * c + h.x * s, p[1] + e.y * c + h.y * s, p[2] + e.z * c + h.z * s]); } return S; });
      for (let i = 0; i < n; i++) for (let k = 0; k < 8; k++) f(aro[i][k], aro[i][(k + 1) % 8], aro[i + 1][(k + 1) % 8], aro[i + 1][k], blanco);
      for (let i = 9; i <= n - 9; i += 2) { const p = K[i], a = -Math.cos(i / n * Math.PI) * R; if (Math.abs(a) > g.h - 1) continue; const [x, z] = g.W(a, -an / 2), c = 0.05; G.delgado(true); f([p[0] - c, p[1], p[2]], [p[0] + c, p[1], p[2]], [x + c, Y + 0.3, z], [x - c, Y + 0.3, z], blanco); f([p[0], p[1], p[2] - c], [p[0], p[1], p[2] + c], [x, Y + 0.3, z + c], [x, Y + 0.3, z - c], blanco); G.delgado(false); }
      for (const p of [K[0], K[n]]) pilar(p[0], p[2], H(p[0], p[2]) - 0.5, H(p[0], p[2]) + 0.9, 1.7, conc, 1.4);
    },
  };
})();
