/* Vallesol v3 — pasos a nivel: donde una calle cruza la vía del tren.
   La calle se acomoda a la altura del riel (nunca al revés), el cruce se pavimenta con losas y ranuras para las ruedas del tren, y lleva
   línea de pare, cruz de San Andrés, luces y barreras. Las barreras bajan con el tren: esperan autos, buses, tranvías, peatones y vehículos de servicio.
   detectar(C) corre en cada rebuild (no guarda nada en la partida); dibujar() lo llama viasdibujo.js; update() mueve barreras y luces.
   Cada paso: { s, a, b (inicio y fin del cruce en la calle), rs, x, z, sin, cos, ch (calle), rail (vía), cerrado, ang (0 arriba … 1 abajo) } */
(() => {
  'use strict';
  const T = THREE, ZV = 4.9, ALTO = 0.3, ACERCA = 26, cl = (v, a, b) => (v < a ? a : v > b ? b : v), sm = (t) => { t = cl(t, 0, 1); return t * t * (3 - 2 * t); };
  const samp = (ch, s) => V3.Trafico.util.samp(ch, s), hc = (ch, sd) => (ch.tp.cz ? ch.tp.cz[sd > 0 ? 1 : 0] : ch.tp.hwCalz || ch.hw), LF = (ch) => V3.VIA.LIFT[ch.tipo] || 0.1;
  const P = V3.Pasos = {
    lista: [], mallas: null, t: 0,
    /* ¿el punto s de la vía cae en un paso a nivel (con m metros de margen)? */
    en(ch, s, m) { if (ch.pasos) for (const p of ch.pasos) if (s > p.a - (m || 0) && s < p.b + (m || 0)) return p; return null; },
    detectar(C) {
      const nue = C._pasosNue; C._pasosNue = null; this._viejos = this.lista; const L = this.lista = []; this.C = C; for (const ch of C.chains) ch.pasos = null;
      const rails = C.chains.filter((c) => c.cls === 'rail' && c.pts.length > 1); this.orillas(C); this.galibo(C); if (!rails.length) { this._montar(); return; }
      this._buscar(C, rails, 1.6, (ch, hall) => { ch.pasos = hall; L.push(...hall); });
      if (nue && L.length && this.aplanar(C, nue)) { C.mundo.redondear(); for (const q of L) for (const c of [q.ch, q.rail]) for (const v of c.pts) if (!v.bridge && !v.sb && !v.tunel && !v.fijo && !c.nivel && Math.hypot(v.x - q.x, v.z - q.z) < q.ch.hw + 40) v.y = C.mundo.heightAt(v.x, v.z); }
      for (const ch of C.chains) if (ch.pasos) this._alturas(ch);
      this._montar();
    },
    /* la calle toma la altura del riel en el cruce y vuelve a la suya en unos 26 m; los puntos vecinos se mueven justo al borde de cada cruce */
    _alturas(ch) {
      const p = ch.pts, n = p.length, y0 = p.map((q) => q.y), lf = LF(ch);
      for (const q of ch.pasos) for (const c of [q.a, q.b]) {
        let i = 0; for (let k = 1; k < n; k++) if (Math.abs(p[k].s - c) < Math.abs(p[i].s - c)) i = k; if (i === 0 || i === n - 1) continue;
        const e = c > p[i].s ? i + 1 : i - 1, t = (c - p[i].s) / (p[e].s - p[i].s || 1); for (const k of ['x', 'z']) p[i][k] += (p[e][k] - p[i][k]) * t; y0[i] += (y0[e] - y0[i]) * t; p[i].y = y0[i]; p[i].s = c;
      }
      for (let i = 0; i < n; i++) {
        let w = 0, d = 0; for (const q of ch.pasos) { const f = p[i].s < q.a ? q.a - p[i].s : p[i].s > q.b ? p[i].s - q.b : 0; if (f >= ACERCA) continue; const k = 1 - sm(f / ACERCA), sr = cl(p[i].s, q.a, q.b) - q.s, yr = samp(q.rail, q.rs + sr * q.cos).y + ALTO - lf; if (k > w) { w = k; d = yr; } }
        if (w > 0) { const y = y0[i] + (d - y0[i]) * w; if (w >= 0.999) p[i].y = y; else { let e = 0; if (!p[i].bridge) for (const o of [-ch.hw, ch.hw]) e = Math.max(e, this.C.mundo.heightAt(p[i].x - p[i].tz * o, p[i].z + p[i].tx * o) - lf + 0.05 - Math.max(y, y0[i])); p[i].y = Math.max(y, y0[i]) + Math.min(e, 0.6) * Math.min(1, w * 3); } } /* fuera del cruce la calle nunca se hunde bajo su terreno */
      }
    },
    _buscar(C, rails, dy, fn) {
      const cel = new Map(), K = (x, z) => Math.floor(x / 32) * 8192 + Math.floor(z / 32);
      for (const r of rails) r.pts.forEach((q, i) => { if (i) { const k = K(q.x, q.z); (cel.get(k) || cel.set(k, []).get(k)).push([r, i]); } });
      for (const ch of C.chains) {
        if (ch.cls === 'rail' || ch.pts.length < 3) continue; const p = ch.pts, hall = [];
        for (let i = 1; i < p.length; i++) {
          const A = p[i - 1], B = p[i], cx = Math.floor(A.x / 32), cz = Math.floor(A.z / 32), dx = B.x - A.x, dz = B.z - A.z;
          for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [r, j] of cel.get((cx + a) * 8192 + cz + b) || []) {
            const E = r.pts[j - 1], F = r.pts[j], ex = F.x - E.x, ez = F.z - E.z, den = dx * ez - dz * ex; if (Math.abs(den) < 1e-6) continue;
            const t = ((E.x - A.x) * ez - (E.z - A.z) * ex) / den, u = ((E.x - A.x) * dz - (E.z - A.z) * dx) / den; if (t < -1e-4 || t > 1.0001 || u < -1e-4 || u > 1.0001) continue; { const xx = A.x + dx * t, zz = A.z + dz * t; if (hall.some((h) => h.rail === r && Math.hypot(h.x - xx, h.z - zz) < 4)) continue; }
            const le = Math.hypot(ex, ez), ld = Math.hypot(dx, dz), cos = (dx * ex + dz * ez) / le / ld, sin = (dx * ez - dz * ex) / le / ld; if (Math.abs(sin) < 0.34) continue; /* casi paralelas: no hay cruce posible */
            const yr = E.y + (F.y - E.y) * u, yc = A.y + (B.y - A.y) * t; if (Math.abs(yr - yc) > dy) continue;
            const s = A.s + (B.s - A.s) * t, g = (ZV + ch.hw * Math.abs(cos)) / Math.abs(sin) + 1.5, rs = E.s + (F.s - E.s) * u;
            const lr = ch.hw / Math.abs(sin) + 6, za = p.filter((q) => (q.bridge || q.tunel) && Math.abs(q.s - s) < g + 3), zr = r.pts.filter((q) => (q.bridge || q.tunel) && Math.abs(q.s - rs) < lr);
            if ([...za, ...zr].some((q) => q.tunel || C.mundo.heightAt(q.x, q.z) < V3.CFG.WL + 0.5) || (za.length && ch.nivel) || (zr.length && r.nivel)) continue; if (dy < 3) for (const q of [...za, ...zr]) { q.bridge = 0; q.sb = 1; } /* el arranque de un puente (12 m tierra adentro) no estorba: ahí el cruce va a ras de suelo */
            hall.push({ s, a: Math.max(0, s - g), b: Math.min(ch.len, s + g), rs, x: A.x + dx * t, z: A.z + dz * t, sin, cos, ch, rail: r, cerrado: false, ang: 0, pa: true, pb: true, tq: 0 });
          }
        }
        if (!hall.length) continue; hall.sort((q, r) => q.s - r.s);
        for (let i = 1; i < hall.length; i++) { const u = hall[i - 1], v = hall[i]; if (v.a < u.b + 9) { if (v.a < u.b) u.b = v.a = (u.b + v.a) / 2; u.pb = v.pa = false; u.junto = v; v.junto = u; } } /* dos vías seguidas: las barreras quedan por fuera */
        for (const q of hall) { const o = (this._viejos || []).find((w) => Math.hypot(w.x - q.x, w.z - q.z) < 3); if (o) { q.cerrado = o.cerrado; q.ang = o.ang; } if (q.a < 5) q.pa = false; if (ch.len - q.b < 5) q.pb = false; }
        fn(ch, hall);
      }
    },
    /* antes de cortar el terreno: la vía nueva llega al cruce a la altura de la otra (si las dos son nuevas manda el tren) */
    previo(C, nue) {
      /* rampas de enlace: pendiente pareja de punta a punta (el terreno se corta o se rellena), no la del cerro con un salto al final */
      for (const c of nue) if (c.tipo === 'rampa' && !c.nivel && c.len > 60 && !c.pts.some((q) => q.bridge)) { const p = c.pts, a = p[0].y, b = p[p.length - 1].y; for (const q of p) { const u = q.s / c.len, l = a + (b - a) * (u * 0.8 + sm(u) * 0.2); q.y += (l - q.y) * 0.9; } }
      const rails = C.chains.filter((c) => c.cls === 'rail' && c.pts.length > 1 && !c.nivel); if (!rails.length) return; for (const c of C.chains) for (let i = 0, p = c.pts, n = p.length; i < n; i++) if (p[i].tx == null) { const a = p[Math.max(0, i - 1)], b = p[Math.min(n - 1, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z) || 1; p[i].tx = (b.x - a.x) / l; p[i].tz = (b.z - a.z) / l; }
      this._buscar(C, rails, 30, (ch, H) => { if (ch.nivel) return; for (const q of H) {
        /* con mucho desnivel se reparte: la calle hace lo que le permite su pendiente y el tren baja o sube el resto; las puntas de cada vía no se mueven */
        const mueve = (m, s, d, pl, g) => { if (Math.abs(d) < 0.01) return; const L = Math.max(45, Math.abs(d) * 1.6 / g), LA = Math.max(8, Math.min(L, s - pl)), LB = Math.max(8, Math.min(L, m.len - s - pl)); for (const v of m.pts) { if (v.bridge) continue; const f = Math.max(0, Math.abs(v.s - s) - pl), l = v.s < s ? LA : LB; if (f < l) v.y += d * (1 - sm(f / l)); } };
        const D = samp(q.rail, q.rs).y - samp(ch, q.s).y, nc = nue.has(ch), nr = nue.has(q.rail); if (!nc && !nr) continue; const ps = (q.b - q.a) / 2 + 6, pr = ch.hw + 8, cabe = Math.max(1, Math.min(q.s, ch.len - q.s) - ps) * 0.07 / 1.6, dc = !nr ? D : !nc ? 0 : cl(D, -cabe, cabe);
        mueve(ch, q.s, dc, ps, 0.07); mueve(q.rail, q.rs, dc - D, pr, 0.04); } });
    },
    /* salida de los puentes: el tablero iba más bajo que la orilla y la vía subía de golpe (un lomo). Se levanta el tablero hasta una pendiente pareja */
    orillas(C) {
      const G = { rail: 0.035, autopista: 0.05, carretera: 0.08 };
      for (const c of C.chains) {
        const g = G[c.tipo], p = c.pts, n = p.length; if (!g || c.nivel || n < 6 || !p.some((q) => q.bridge)) continue;
        const cerca = new Uint8Array(n); for (let i = 0; i < n; i++) if (p[i].bridge) for (let k = Math.max(0, i - 8); k <= Math.min(n - 1, i + 8); k++) cerca[k] = 1;
        const y = p.map((q) => q.y); for (let i = 1; i < n; i++) if (cerca[i]) y[i] = Math.max(y[i], y[i - 1] - g * (p[i].s - p[i - 1].s)); for (let i = n - 2; i >= 0; i--) if (cerca[i]) y[i] = Math.max(y[i], y[i + 1] - g * (p[i + 1].s - p[i].s));
        for (let i = 1; i < n - 1; i++) { const d = (y[i] - p[i].y) * sm(Math.min(p[i].s, c.len - p[i].s) / 24); if (d < 0.02) continue; p[i].y += d; if (!p[i].tunel && p[i].y > C.mundo.heightAt(p[i].x, p[i].z) + 0.35) p[i].bridge = 1; }
      }
      /* donde el puente sigue a una vía de tierra las dos puntas quedan a la misma altura: la más baja sube con una curva suave (antes asomaba el pasto en la junta) */
      const J = new Map(); for (const c of C.chains) if (c.pts.length > 1) for (const e of [0, 1]) { const id = e ? c.nb : c.na; (J.get(id) || J.set(id, []).get(id)).push({ c, e, q: c.pts[e ? c.pts.length - 1 : 0] }); }
      for (const L of J.values()) { if (L.length !== 2 || L[0].c === L[1].c || L.some((o) => o.c.nivel || !G[o.c.tipo] || o.q.tunel) || !L.some((o) => o.q.bridge)) continue; const S = (o, q) => (o.e ? o.c.len - q.s : q.s); let Y = -1e9; for (const o of L) for (const q of o.c.pts) if (S(o, q) < 60 && !q.tunel) Y = Math.max(Y, q.y - G[o.c.tipo] * 1.2 * S(o, q));
        if (L.some((o) => Y - o.q.y > 6)) continue; for (const o of L) { const d = Y - o.q.y; if (d < 0.02) continue; const g = G[o.c.tipo], R = Math.min(o.c.len, Math.max(30, d * 1.6 / g)); for (const q of o.c.pts) { const s = S(o, q); if (s >= R) continue; q.y = Math.max(q.y, Math.min(q.y + d * (1 - sm(s / R)), Math.max(q.y, Y + g * 1.2 * s))); if (!q.tunel && q.y > C.mundo.heightAt(q.x, q.z) + 0.35) q.bridge = 1; } } }
    },
    /* gálibo: en una ladera la vía elevada podía quedar casi pegada a la que pasa por debajo; se levanta lo que falte y se reparte hasta sus puntas */
    galibo(C) {
      const LIBRE = 6, alto = C.chains.filter((c) => c.nivel > 0 && c.pts.length > 3); if (!alto.length) return; const cel = new Map(), K = (x, z) => Math.floor(x / 32) * 8192 + Math.floor(z / 32);
      for (const c of C.chains) for (const q of c.pts) if (!q.tunel) { const k = K(q.x, q.z); (cel.get(k) || cel.set(k, []).get(k)).push([c, q]); }
      for (const c of alto) {
        const p = c.pts, L = c.len, sube = []; for (const q of p) { let m = -1e9; if (q.s < 22 || L - q.s < 22) continue; const x = Math.floor(q.x / 32), z = Math.floor(q.z / 32); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const [o, r] of cel.get((x + a) * 8192 + z + b) || []) if (o.nivel < c.nivel && o.na !== c.na && o.na !== c.nb && o.nb !== c.na && o.nb !== c.nb && Math.hypot(r.x - q.x, r.z - q.z) < o.hw + 1) m = Math.max(m, r.y); if (m > -1e8 && q.y < m + LIBRE - 0.6) sube.push([q.s, m + LIBRE - q.y]); }
        if (!sube.length) continue; const s0 = sube[0][0], s1 = sube[sube.length - 1][0], d = Math.max(...sube.map((q) => q[1])); for (const q of p) { const w = q.s < s0 ? sm(q.s / s0) : q.s > s1 ? sm((L - q.s) / (L - s1)) : 1; q.y += d * w; if (d * w > 0.7 || q.y > C.mundo.heightAt(q.x, q.z) + 0.7) q.bridge = 1; }
      }
    },
    /* al trazar una vía nueva: el terreno bajo el cruce se empareja con el riel para que no asome tierra entre las losas */
    aplanar(C, nue) {
      const m = C.mundo, NV = Math.round(Math.sqrt(m.H.length)), CS = V3.CFG.SZ / (NV - 1); let i0 = 1e9, j0 = 1e9, i1 = -1, j1 = -1;
      for (const q of this.lista) {
        if (!q.ch.segs.some((s) => nue.has(s)) && !q.rail.segs.some((s) => nue.has(s))) continue; const R = q.ch.hw + 34, u = samp(q.rail, q.rs);
        for (let j = Math.max(0, Math.ceil((q.z - R) / CS)); j <= Math.min(NV - 1, Math.floor((q.z + R) / CS)); j++) for (let i = Math.max(0, Math.ceil((q.x - R) / CS)); i <= Math.min(NV - 1, Math.floor((q.x + R) / CS)); i++) {
          const dx = i * CS - q.x, dz = j * CS - q.z, d = Math.hypot(dx, dz); if (d > R) continue; const y = samp(q.rail, q.rs + dx * u.tx + dz * u.tz).y, k = j * NV + i, w = 1 - sm((d - q.ch.hw - 8) / 26), h = m.H[k] + (y - m.H[k]) * w;
          if (Math.abs(h - m.H[k]) < 0.02) continue; m.H[k] = h; i0 = Math.min(i0, i); i1 = Math.max(i1, i); j0 = Math.min(j0, j); j1 = Math.max(j1, j);
        }
      }
      if (i1 >= 0) m.refresh(i0, j0, i1, j1); return i1 >= 0;
    },
    firma(ch) { return ch.pasos ? ch.pasos.map((q) => [q.s, q.a, q.b, q.rs, q.sin].map((v) => v.toFixed(2)).join()).join(';') : ''; },
    /* deja pasar todo lo que se dibuja de la calle menos lo que cae dentro de un cruce */
    filtro(mb, ch) {
      const Z = ch.pasos.map((q) => { const a = samp(ch, q.a), b = samp(ch, q.b), dx = b.x - a.x, dz = b.z - a.z, l = Math.hypot(dx, dz) || 1; return [a.x, a.z, dx / l, dz / l, l, ch.hw + 0.7]; });
      return { raw: mb, quad(a, b, c, d, col, u, v) { const x = (a[0] + b[0] + c[0] + d[0]) / 4, z = (a[2] + b[2] + c[2] + d[2]) / 4; for (const q of Z) { const dx = x - q[0], dz = z - q[1], s = dx * q[2] + dz * q[3]; if (s > 0 && s < q[4] && Math.abs(dz * q[2] - dx * q[3]) < q[5]) return; } mb.quad(a, b, c, d, col, u, v); }, vert: (...v) => mb.vert(...v), get p() { return mb.p; }, get i() { return mb.i; } };
    },
    dibujar(ch, mb, caja) {
      const arr = (a, b, c, d, col) => { const ny = (b[2] - a[2]) * (d[0] - a[0]) - (b[0] - a[0]) * (d[2] - a[2]); if (ny > 0) mb.quad(a, b, c, d, col, 1, 1); else mb.quad(a, d, c, b, col, 1, 1); }, dos = (a, b, c, d, col) => { mb.quad(a, b, c, d, col, 1, 1); mb.quad(b, a, d, c, col, 1, 1); };
      const asf = V3.col('asfalto'), ace = V3.col('acera'), bor = V3.col('bordillo'), bla = V3.col('lineaBlanca'), los = V3.tint('concreto', -0.16), ran = new T.Color(V3.PAL.c_24221f), riel = new T.Color(V3.PAL.c_d4d9dd), junta = V3.tint('concreto', -0.42), tac = new T.Color(V3.PAL.c_e3b52f), met = V3.col('metal'), blanco = new T.Color(V3.PAL.blanco), rojo = new T.Color(V3.PAL.c_c4281f), negro = new T.Color(V3.PAL.c_202326), ama = new T.Color(V3.PAL.c_f0b71e), hw = ch.hw, lf = LF(ch), h1 = -hc(ch, -1), h2 = hc(ch, 1), av = ch.hw - Math.max(-h1, h2) > 0.4;
      const en = (s, o, y) => { const q = samp(ch, s); return [q.x - q.tz * o, q.y + y, q.z + q.tx * o]; };
      for (const q of ch.pasos) {
        const r = q.rail, rq = samp(r, q.rs), rt = [rq.tx, rq.tz], rn = [-rq.tz, rq.tx];
        const lat = (x, z) => [(x - q.x) * rn[0] + (z - q.z) * rn[1], (x - q.x) * rt[0] + (z - q.z) * rt[1]];
        /* piso del cruce: rejilla que empata la calle (en los bordes) con el plano de los rieles (en el centro) */
        const os = [-hw]; for (const [a, b] of [[-hw, h1], [h1, h2], [h2, hw]]) { if (b - a < 0.05) continue; const n = Math.max(1, Math.round((b - a) / 3)); for (let k = 1; k <= n; k++) os.push(a + (b - a) * k / n); }
        const ns = Math.max(4, Math.ceil((q.b - q.a) / 1.8)), pt = (s, o, sube) => { const e = en(s, o, 0), [n, u] = lat(e[0], e[2]), f = en(s < q.s ? q.a : q.b, o, 0), nE = Math.abs(lat(f[0], f[2])[0]), w = sm((nE - Math.abs(n)) / Math.max(0.6, nE - ZV)), hr = samp(r, q.rs + u).y + ALTO; e[1] = (e[1] + lf) * (1 - w) + hr * w + (sube ? 0.18 * (1 - sm((nE - Math.abs(n)) / Math.max(0.5, (nE - ZV) * 0.8))) : 0); return e; };
        for (let i = 0; i < ns; i++) {
          const s0 = q.a + (q.b - q.a) * i / ns, s1 = q.a + (q.b - q.a) * (i + 1) / ns;
          for (let k = 0; k < os.length - 1; k++) { const m = (os[k] + os[k + 1]) / 2, ac = m < h1 || m > h2; arr(pt(s0, os[k], ac), pt(s0, os[k + 1], ac), pt(s1, os[k + 1], ac), pt(s1, os[k], ac), ac ? ace : asf); }
          for (const sd of [-1, 1]) { const o = sd * hw, a = pt(s0, o, av), b = pt(s1, o, av); dos([a[0], a[1] - 0.8, a[2]], [b[0], b[1] - 0.8, b[2]], b, a, V3.tint('concreto', -0.1)); const c = sd < 0 ? h1 : h2; if (Math.abs(c) < hw - 0.3) dos(pt(s0, c), pt(s1, c), pt(s1, c, 1), pt(s0, c, 1), bor); }
        }
        /* coordenadas de la vía: n = lateral, o = borde de la calle; u sale de cruzar la recta del borde con la paralela al riel */
        const dc = samp(ch, q.s), dn = [-dc.tz, dc.tx], tdn = rt[0] * dn[0] + rt[1] * dn[1], rdn = rn[0] * dn[0] + rn[1] * dn[1], U = (n, o) => (o - n * rdn) / tdn, R = (n, u, y) => { const v = samp(r, q.rs + u); return [v.x - v.tz * n, v.y + y, v.z + v.tx * n]; };
        const banda = (n1, n2, y, col, o1, o2) => { const A = [U(n1, o1 == null ? -hw : o1), U(n1, o2 == null ? hw : o2)], B = [U(n2, o1 == null ? -hw : o1), U(n2, o2 == null ? hw : o2)], k = Math.max(1, Math.ceil(Math.abs(A[1] - A[0]) / 4)); for (let i = 0; i < k; i++) { const f = i / k, g = (i + 1) / k; arr(R(n1, A[0] + (A[1] - A[0]) * f, y), R(n2, B[0] + (B[1] - B[0]) * f, y), R(n2, B[0] + (B[1] - B[0]) * g, y), R(n1, A[0] + (A[1] - A[0]) * g, y), col); } };
        for (const c of [-2.6, 2.6]) {
          banda(c - 1.95, c + 1.95, ALTO + 0.03, los);
          for (const [a, b] of [[-1.95, -0.92], [-0.46, 0.46], [0.92, 1.95]]) { const u0 = Math.min(U(c, -hw), U(c, hw)), u1 = Math.max(U(c, -hw), U(c, hw)); for (let u = u0 + 1.2; u < u1 - 0.4; u += 2.4) { const w = 0.05; const x = [U(c + a, -hw), U(c + a, hw), U(c + b, -hw), U(c + b, hw)]; if (u < Math.max(Math.min(x[0], x[1]), Math.min(x[2], x[3])) || u > Math.min(Math.max(x[0], x[1]), Math.max(x[2], x[3]))) continue; arr(R(c + a, u, ALTO + 0.05), R(c + b, u, ALTO + 0.05), R(c + b, u + w, ALTO + 0.05), R(c + a, u + w, ALTO + 0.05), junta); } }
          for (const g of [-1, 1]) { banda(c + g * 0.44, c + g * 0.94, ALTO + 0.05, ran); banda(c + g * 0.58, c + g * 0.84, ALTO + 0.075, riel); }
        }
        /* la mediana remata en punta redonda antes de la vía */
        for (const f of ch.tp.franjas || []) if (f.t === 'mediana') for (const [e, sg] of [[q.a, 1], [q.b, -1]]) {
          if (this.en(ch, e - sg * 2, 0)) continue; const c = (f.o1 + f.o2) / 2, w = (f.o2 - f.o1) / 2, l = Math.min(w, 1.3), N = 8, y = lf + 0.15, cen = en(e, c, y), A = []; for (let k = 0; k <= N; k++) { const t = k / N * Math.PI; A.push([e + sg * Math.sin(t) * l, c - Math.cos(t) * w]); }
          for (let k = 0; k < N; k++) { const a = en(A[k][0], A[k][1], y), b = en(A[k + 1][0], A[k + 1][1], y); { const ny = (a[2] - cen[2]) * (b[0] - cen[0]) - (a[0] - cen[0]) * (b[2] - cen[2]); if (ny > 0) mb.tri(cen, a, b, V3.col('acera')); else mb.tri(cen, b, a, V3.col('acera')); } dos([a[0], a[1] - 0.2, a[2]], [b[0], b[1] - 0.2, b[2]], b, a, bor); } }
        /* franja táctil amarilla en cada acera */
        if (av) for (const [o1, o2] of [[-hw, h1], [h2, hw]]) if (o2 - o1 > 0.6) for (const g of [-1, 1]) banda(g * (ZV + 0.15), g * (ZV + 0.65), ALTO + 0.05, tac, o1 + 0.1, o2 - 0.1);
        /* accesos en rampa: la calle va un poco por encima del suelo; se cierra el costado */
        for (const [e, sg] of [[q.a, -1], [q.b, 1]]) for (let k = 0; k < 6; k++) { const s0 = e + sg * k * 3, s1 = e + sg * (k + 1) * 3; if (s1 < (ch.cutA || 0) || s1 > ch.len - (ch.cutB || 0) || this.en(ch, (s0 + s1) / 2)) break; for (const o of [-hw, hw]) { const y = lf + (av ? 0.18 : 0); dos(en(s0, o, y - 0.75), en(s1, o, y - 0.75), en(s1, o, y), en(s0, o, y), V3.tint('concreto', -0.1)); } }
        /* por cada sentido de llegada: línea de pare, marca en el pavimento, poste con cruz y luces, aviso previo */
        for (const b of this._llegadas(q)) {
          const S = (d) => b.s - b.dir * d, o1 = b.o1, o2 = b.o2, y = lf + 0.035, libre = (d) => { const s = S(d); return s > (ch.cutA || 0) + 2 && s < ch.len - (ch.cutB || 0) - 2 && !this.en(ch, s, 3); };
          if (libre(3)) arr(en(S(2.1), o1, y), en(S(2.1), o2, y), en(S(2.7), o2, y), en(S(2.7), o1, y), bla);
          { const Lq = (q.b - q.a) / 2, e = 0.22; /* cuadro amarillo: no detenerse sobre la vía (mitad que corresponde a este sentido) */
            for (const o of [o1, o2]) arr(en(S(0), o - e * Math.sign(o) * 0.5, y), en(S(0), o + e * Math.sign(o) * 0.5, y), en(S(-Lq), o + e * Math.sign(o) * 0.5, y), en(S(-Lq), o - e * Math.sign(o) * 0.5, y), ama);
            for (let k = 0; k < 4; k++) { const d0 = -Lq * k / 4, d1 = d0 - Lq / 4; arr(en(S(d0), o1, y), en(S(d0), o1 + (o2 - o1) * 0.08, y), en(S(d1), o2 + (o1 - o2) * 0.08, y), en(S(d1), o2, y), ama); } }
          for (const c of b.carr) if (libre(21)) { const w = 1.15, z = (d0, l0, d1, l1) => { for (let k = 0; k < 5; k++) { const f = k / 5, g = (k + 1) / 5, da = d0 + (d1 - d0) * f, db = d0 + (d1 - d0) * g, la = c + l0 + (l1 - l0) * f, lb = c + l0 + (l1 - l0) * g; arr(en(S(da), la - 0.17, y), en(S(da), la + 0.17, y), en(S(db), lb + 0.17, y), en(S(db), lb - 0.17, y), bla); } }; z(13, -w, 19, w); z(13, w, 19, -w); }
          const pq = en(S(1.1), b.op, lf + (av ? 0.18 : 0)), rd = samp(ch, S(1.1)), dx = -rd.tx * b.dir, dz = -rd.tz * b.dir, vx = -rd.tz, vz = rd.tx, x = pq[0], z = pq[2], Y = pq[1]; /* (dx,dz) mira al que llega */
          caja(mb, x, z, Y - 0.4, Y + 0.25, dx, dz, 0.32, 0.32, V3.tint('concreto', -0.05)); caja(mb, x, z, Y, Y + 3.9, dx, dz, 0.075, 0.075, met); caja(mb, x - dx * 0.1, z - dz * 0.1, Y + 0.7, Y + 1.35, dx, dz, 0.24, 0.2, negro);
          const cara = (px, pz, y0, ax, ay, bx, by, g, col) => { /* tabla inclinada de (ax,ay) a (bx,by) en el plano del cartel */ const l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l * g, ny = (bx - ax) / l * g, V = (u, h) => [px + vx * u, y0 + h, pz + vz * u]; dos(V(ax - nx, ay - ny), V(bx - nx, by - ny), V(bx + nx, by + ny), V(ax + nx, ay + ny), col); };
          for (const [k, col, g, l] of [[0.09, rojo, 0.15, 0.78], [0.115, blanco, 0.095, 0.72]]) { const X = x + dx * k, Z = z + dz * k; cara(X, Z, Y + 3.45, -l * 0.8, -l * 0.55, l * 0.8, l * 0.55, g, col); cara(X + dx * 0.012, Z + dz * 0.012, Y + 3.45, -l * 0.8, l * 0.55, l * 0.8, -l * 0.55, g, col); }
          caja(mb, x, z, Y + 2.42, Y + 2.5, vx, vz, 0.62, 0.05, met); for (const u of [-0.42, 0.42]) { const X = x + vx * u + dx * 0.05, Z = z + vz * u + dz * 0.05; cara(X, Z, Y + 2.46, -0.27, 0, 0.27, 0, 0.27, negro); }
          if (libre(48)) { const e = en(S(46), b.op + Math.sign(b.op) * (av ? 0 : 0.6), lf), g = samp(ch, S(46)), ex = -g.tx * b.dir, ez = -g.tz * b.dir, wx = -g.tz, wz = g.tx, V = (u, h, k) => [e[0] + wx * u + ex * k, e[1] + h, e[2] + wz * u + ez * k]; caja(mb, e[0], e[2], e[1] - 0.3, e[1] + 2.9, ex, ez, 0.045, 0.045, met); dos(V(0, 1.75, 0.07), V(0.62, 2.37, 0.07), V(0, 2.99, 0.07), V(-0.62, 2.37, 0.07), ama); for (const f of [-1, 1]) dos(V(-0.24 * f - 0.05, 2.13, 0.09), V(-0.24 * f + 0.05, 2.13, 0.09), V(0.24 * f + 0.05, 2.61, 0.09), V(0.24 * f - 0.05, 2.61, 0.09), negro); }
        }
        { const u = (Math.abs(U(7.6, hw)) + 2.4) * Math.sign(U(7.6, hw)), c = R(7.6, u, 0), y = C0(this.C, c[0], c[2]); if (Math.abs(y - c[1]) < 1.5) { caja(mb, c[0], c[2], y - 0.3, y + 0.15, rt[0], rt[1], 1.1, 0.75, V3.col('concreto')); caja(mb, c[0], c[2], y + 0.15, y + 2.1, rt[0], rt[1], 0.85, 0.5, V3.tint('metal', 0.25)); caja(mb, c[0], c[2], y + 2.1, y + 2.2, rt[0], rt[1], 0.95, 0.6, met); } } /* caseta de los controles */
      }
    },
    /* sentidos por los que llegan autos: s = borde del cruce, dir, carriles, o1-o2 = ancho de la línea de pare, op = poste */
    _llegadas(q) {
      const ch = q.ch, out = [], tp = ch.tp, med = (tp.franjas || []).find((f) => (f.t === 'mediana' || f.t === 'tranvia') && f.o1 < 0 && f.o2 > 0), cm = ch.cls === 'auto' ? 1.6 : med ? med.o2 : 0.25;
      for (const dir of [1, -1]) {
        if (!(dir > 0 ? q.pa : q.pb)) continue; const L = (dir > 0 ? tp.carrilesB : tp.carrilesF) || [], otro = (dir > 0 ? tp.carrilesF : tp.carrilesB) || []; if (!L.length) continue;
        const sd = L.length && !otro.length ? 1 : Math.sign(L[0]) || dir, unico = !otro.length, bo = hc(ch, sd), o1 = unico ? -hc(ch, -1) + 0.2 : sd * cm, o2 = sd * (bo - 0.2);
        out.push({ dir, s: dir > 0 ? q.a : q.b, carr: L, o1: Math.min(o1, o2), o2: Math.max(o1, o2), op: sd * (ch.hw - bo > 0.8 ? bo + 0.55 : ch.hw + 0.7), fin: o1, sd });
      }
      return out;
    },
    /* brazos (tramos de 1 m rojos y blancos) y luces: mallas aparte porque se mueven */
    _montar() {
      const C = this.C; if (!C || !C.scene) return; const bar = []; for (const q of this.lista) for (const b of this._llegadas(q)) { const e = samp(q.ch, b.s - b.dir * 1.1), y = e.y + LF(q.ch) + (q.ch.hw - hc(q.ch, b.sd) > 0.8 ? 0.18 : 0), L = Math.max(2, Math.abs(b.op - b.fin) - 0.2); bar.push({ q, x: e.x - e.tz * b.op, z: e.z + e.tx * b.op, y, vx: e.tz * b.sd, vz: -e.tx * b.sd, dx: -e.tx * b.dir, dz: -e.tz * b.dir, L }); }
      this.bar = bar; let n = 0; for (const b of bar) n += Math.ceil(b.L) + 2; const m = this.mallas;
      if (m && m.g.parent === C.scene && m.cap >= n && m.capL >= bar.length * 3) { this.pinta(); return; }
      if (m) { if (m.g.parent) m.g.parent.remove(m.g); m.bra.dispose(); m.luz.dispose(); m.bra.geometry.dispose(); m.luz.geometry.dispose(); m.bra.material.dispose(); m.luz.material.dispose(); this.mallas = null; }
      if (!n) return; const g = new T.Group(), cap = n + 40, capL = bar.length * 3 + 12, bra = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial({ color: V3.PAL.c_ffffff }), cap), luz = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshBasicMaterial({ color: V3.PAL.c_ffffff }), capL);
      for (const [o, c] of [[bra, cap], [luz, capL]]) { o.instanceColor = new T.InstancedBufferAttribute(new Float32Array(c * 3), 3); o.frustumCulled = false; o.count = 0; g.add(o); } bra.castShadow = true; C.scene.add(g); this.mallas = { g, bra, luz, cap, capL }; this.pinta();
    },
    pinta() {
      const m = this.mallas; if (!m) return; const M = new T.Matrix4(), RO = this._ro || (this._ro = [new T.Color(V3.PAL.c_c4281f), new T.Color(V3.PAL.blanco), new T.Color(V3.PAL.c_ff2a18), new T.Color(V3.PAL.c_3a0f0c)]); let n = 0, k = 0; const c = m.bra.instanceMatrix.array, pon = (o, i, x, y, z, ux, uy, uz, wx, wy, wz, dx, dz, a, b, d, col) => { M.set(ux * a, wx * b, dx * d, x, uy * a, wy * b, 0, y, uz * a, wz * b, dz * d, z, 0, 0, 0, 1); o.setMatrixAt(i, M); o.setColorAt(i, col); };
      for (const b of this.bar) {
        if (!V3.Vista.ve(b.x, b.y + 3, b.z, 16)) continue; const an = (1 - sm(b.q.ang)) * 1.45, ca = Math.cos(an), sa = Math.sin(an), ux = b.vx * ca, uz = b.vz * ca, wx = -b.vx * sa, wz = -b.vz * sa, X = b.x + b.dx * 0.16, Z = b.z + b.dz * 0.16, Y = b.y + 1.05, N = Math.ceil(b.L), l = b.L / N;
        for (let i = 0; i < N; i++) { const s = (i + 0.5) * l; pon(m.bra, n++, X + ux * s, Y + sa * s, Z + uz * s, ux, sa, uz, wx, ca, wz, b.dx, b.dz, l, 0.13 - 0.004 * i, 0.06, RO[i & 1]); }
        pon(m.bra, n++, X - ux * 0.55, Y - sa * 0.55, Z - uz * 0.55, ux, sa, uz, wx, ca, wz, b.dx, b.dz, 0.7, 0.42, 0.16, V3.col('metal')); /* contrapeso */
        const on = b.q.cerrado || b.q.ang > 0.05, f = Math.floor(this.t * 2) & 1; for (const g of [0, 1]) { const u = g ? 0.42 : -0.42; pon(m.luz, k++, b.x + b.vx * u + b.dx * 0.1, b.y + 2.46, b.z + b.vz * u + b.dz * 0.1, b.vx, 0, b.vz, 0, 1, 0, b.dx, b.dz, 0.27, 0.27, 0.08, on && f === g ? RO[2] : RO[3]); }
        if (b.q.ang > 0.3) pon(m.luz, k++, X + ux * (b.L - 0.15), Y + sa * (b.L - 0.15) + 0.12, Z + uz * (b.L - 0.15), b.vx, 0, b.vz, 0, 1, 0, b.dx, b.dz, 0.14, 0.14, 0.14, f ? RO[2] : RO[3]);
      }
      V3.sube(m.bra, n); V3.sube(m.luz, k);
    },
    /* pasos que toca una línea de transporte, con su distancia sobre la ruta */
    _deLinea(l) {
      const k = this.C.version + ':' + l.len; if (l._pk === k && l._pl === l.pts) return l._pn; l._pk = k; l._pl = l.pts; const out = [], tr = l.tipo === 'tren' || l.tipo === 'carga';
      if (l.pts && l.sp) for (const q of this.lista) { let b = -1, bd = 1e9; for (let i = 0; i < l.pts.length; i++) { const d = Math.hypot(l.pts[i].x - q.x, l.pts[i].z - q.z); if (d < bd) { bd = d; b = i; } } if (b < 0 || bd > 14) continue; const i = b, u = l.pts[Math.max(0, i - 1)], v = l.pts[Math.min(l.pts.length - 1, i + 1)], L = Math.hypot(v.x - u.x, v.z - u.z) || 1, dx = (v.x - u.x) / L, dz = (v.z - u.z) / L, ab = (q.x - l.pts[i].x) * dx + (q.z - l.pts[i].z) * dz, la = Math.abs((q.x - l.pts[i].x) * dz - (q.z - l.pts[i].z) * dx); if (la > 5) continue;
        const r = samp(tr ? q.rail : q.ch, tr ? q.rs : q.s); if (Math.abs(r.tx * dx + r.tz * dz) < 0.85) continue; const e = l.sp[i] + ab; out.push(tr ? { q, s: e, g: q.ch.hw / Math.abs(q.sin) + 2 } : { q, s: e, g: (q.b - q.a) / 2 + 2.6 }); }
      return (l._pn = out);
    },
    /* un bus o tranvía de línea que llega a un paso cerrado espera antes de la línea de pare */
    espera(l, b) { if (!this.lista.length) return false; const me = l.tipo === 'tranvia' ? 14 : 6.5; for (const p of this._deLinea(l)) { if (!p.q.cerrado) continue; const d = (p.s - b.s) * b.dir - p.g - me; if (d < 2 && d > -3) return true; } return false; },
    /* vehículos sueltos de servicio: posición y sentido */
    frena(x, z, hx, hz) { for (const q of this.lista) { if (!q.cerrado) continue; const dx = q.x - x, dz = q.z - z; if (dx * dx + dz * dz > 1600) continue; const d = dx * hx + dz * hz - (q.b - q.a) / 2 - 6; if (d < 2 && d > -4 && Math.abs(dx * hz - dz * hx) < q.ch.hw) return true; } return false; },
    /* autos: distancia hasta la línea de pare si hay que detenerse. No se queda nadie sobre la vía: si no cabe al otro lado, espera antes */
    auto(c, lead) {
      let r = 1e9; const ch = c.ch, f = c.d + c.L / 2;
      for (const q of ch.pasos) { const a = c.dir > 0 ? q.a : ch.len - q.b, b = c.dir > 0 ? q.b : ch.len - q.a, d = a - 2.9 - f; if (d < -1.2 || d > 70) continue; if (q.cerrado && (d > c.v * c.v / 13 - 0.5 || c.v < 1)) r = Math.min(r, Math.max(0, d)); else if (lead && lead.v < 1.5 && lead.d > a - 3 && lead.d - lead.L / 2 < b + c.L + 2.5) r = Math.min(r, Math.max(0, d)); }
      return r;
    },
    /* peatón: ¿está por pisar una vía cerrada? d0→d1 en su sentido */
    pie(ch, dir, d0, d1) { for (const q of ch.pasos) { if (!q.cerrado) continue; const g = (q.b - q.a) / 2 - 1.2, a = (dir > 0 ? q.s : ch.len - q.s) - g; if (d0 <= a && d1 > a) return true; } return false; },
    update(j, dt) {
      if (!this.lista.length) return; this.t += dt; const T2 = j.transporte; for (const q of this.lista) q.viene = false;
      if (T2) for (const l of j.trenPaso ? T2.lineas.concat(j.trenPaso.lineas) : T2.lineas) { if ((l.tipo !== 'tren' && l.tipo !== 'carga') || !l.pts || !l.buses.length) continue; const Q = this._deLinea(l); for (const p of Q) for (const b of l.buses) { const a = (p.s - b.s) * b.dir, fr = b.fr || 40, ba = b.ba || 40; if (a < -ba - p.g - 2) continue; if (a < fr + p.g + 4 || (a < fr + p.g + 125 && !(b.wait > 4))) p.q.viene = true; } }
      for (const q of this.lista) if (q.junto && q.junto.viene) q._v = true; for (const q of this.lista) { if (q._v) { q.viene = true; q._v = false; } if (q.viene) { q.cerrado = true; q.tq = 1.2; } else if (q.cerrado) { q.tq -= dt; if (q.tq <= 0) q.cerrado = false; } q.ang = cl(q.ang + (q.cerrado ? dt / 3.2 : -dt / 2.6), 0, 1); }
      this.pinta();
    },
  };
  const C0 = (C, x, z) => C.mundo.heightAt(x, z);
})();
