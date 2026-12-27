/* Vallesol v3 — orillas: suaviza la línea de costa de los mapas importados, pone rocas y separa arena, piedra y agua con bordes definidos */
(function () {
  'use strict';
  const V3 = window.V3, T = THREE, { CS, WL } = V3.CFG;
  /* mismo ruido que usa el shader del terreno: la piedra pintada y las rocas sueltas caen en el mismo tramo de costa */
  const fr = (v) => v - Math.floor(v), h21 = (x, y) => { x = fr(x * 123.34); y = fr(y * 456.21); const d = x * (x + 45.32) + y * (y + 45.32); return fr((x + d) * (y + d)); };
  const vn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return V3.lerp(V3.lerp(h21(i, j), h21(i + 1, j), u), V3.lerp(h21(i, j + 1), h21(i + 1, j + 1), u), v); };
  const O = (V3.Orillas = {
    /* 0 = playa de arena, 1 = costa de piedra */
    roca: (x, z) => V3.smoothstep(0.42, 0.56, vn(x / 70 + 3.7, z / 70 + 3.7) + V3.UR.uRoca.value),
    /* GLSL del terreno: usa vWP, vn y fb de V3.detalle */
    glsl() {
      const c = (n, k) => { const q = V3.col(n); return 'vec3(' + [q.r, q.g, q.b].map((v) => (v * (k || 1)).toFixed(4)).join(',') + ')'; };
      return ' float rz = vWP.y - ' + WL.toFixed(1) + '; if (rz > -4.0 && rz < 3.2) { float nq = fb(vWP.xz * 0.32) - 0.5, rk = smoothstep(0.42, 0.56, vn(vWP.xz / 70.0 + 3.7) + uRoca); rk *= smoothstep(0.02, 0.10, distance(vColor.rgb, ' + c('arena') + ')); float ar = rz + nq * 1.1, tp = mix(1.7, 1.25, rk);' +
        ' vec3 sa = mix(' + c('arena', 0.62) + ', ' + c('arena') + ', smoothstep(0.05, 0.5, rz + nq * 0.3)) * (0.95 + 0.2 * nq);' +
        ' float gr = vn(vWP.xz * 0.9) * 0.6 + vn(vWP.xz * 2.3) * 0.4; vec3 ro = mix(' + c('roca', 0.42) + ', ' + c('roca', 1.25) + ', smoothstep(0.25, 0.75, gr)) * mix(0.6, 1.0, smoothstep(0.0, 0.45, rz));' +
        ' float ko = (1.0 - smoothstep(tp - 0.14, tp + 0.14, ar)) * smoothstep(-4.0, -1.2, rz); diffuseColor.rgb = mix(diffuseColor.rgb, mix(sa, ro, rk), ko); }';
    },
    /* Mapas hechos con datos reales: agua y tierra vienen por casillas de 8 m con un salto entre ellas, y la costa sale en escalera.
       Se difumina esa máscara y se vuelve a dar altura a la franja de orilla según su distancia a la línea suavizada. Una costa ya continua no se toca. */
    suavizar(j) {
      const m = j.mundo, H = m.H, N = m.N, NV = N + 1; let par = 0, salto = 0;
      for (let b = 0; b < N; b++) for (let a = 0; a < N; a++) { const k = b * NV + a, h = H[k] - WL; for (const q of [k + 1, k + NV]) { const g = H[q] - WL; if ((h < 0) !== (g < 0)) { par++; if (Math.min(Math.abs(h), Math.abs(g)) > 0.3) salto++; } } }
      if (par < 20 || salto < par * 0.4) return false;
      const n = NV * NV, W = new Float32Array(n); for (let k = 0; k < n; k++) W[k] = H[k] < WL ? 1 : 0;
      const pasa = (A, r) => { const B = new Float32Array(n), C = new Float32Array(n), w = 2 * r + 1; for (let b = 0; b < NV; b++) for (let a = 0; a < NV; a++) { let s = 0; for (let t = -r; t <= r; t++) s += A[b * NV + V3.clamp(a + t, 0, N)]; B[b * NV + a] = s / w; } for (let b = 0; b < NV; b++) for (let a = 0; a < NV; a++) { let s = 0; for (let t = -r; t <= r; t++) s += B[V3.clamp(b + t, 0, N) * NV + a]; C[b * NV + a] = s / w; } return C; };
      const F = pasa(pasa(pasa(W, 1), 1), 1), S = 1.45; /* tres pasadas de 3×3: gaussiana de 1,45 casillas */
      const inv = (p) => { p = V3.clamp(p, 0.004, 0.996); return Math.log(p / (1 - p)) * 0.6; }; /* probabilidad → distancia en desviaciones */
      const ocup = new Uint8Array(n), marca = (x, z, r) => { for (let b = Math.max(0, Math.ceil((z - r) / CS)); b <= Math.min(N, Math.floor((z + r) / CS)); b++) for (let a = Math.max(0, Math.ceil((x - r) / CS)); a <= Math.min(N, Math.floor((x + r) / CS)); a++) if (Math.hypot(a * CS - x, b * CS - z) <= r) ocup[b * NV + a] = 1; };
      for (const l of j.edificios.lotes.values()) if (l.cx != null) marca(l.cx, l.cz, l.poly ? Math.max(...l.poly.map((q) => Math.hypot(q[0] - l.cx, q[1] - l.cz))) + 5 : 18);
      for (const o of j.manz.obstaculos || []) marca(o.x, o.z, Math.hypot(o.w, o.d) / 2 + 5);
      /* paso angosto: no cabe en él un bloque de 3×3 y sigue por dos lados a la vez (un canal o un muelle, no un simple pico de la orilla) */
      const AN = []; for (let t = -2; t < 2; t++) AN.push([t, -2]); for (let t = -2; t < 2; t++) AN.push([2, t]); for (let t = 2; t > -2; t--) AN.push([t, 2]); for (let t = 2; t > -2; t--) AN.push([-2, t]);
      const en = (a, b) => W[V3.clamp(b, 0, N) * NV + V3.clamp(a, 0, N)], fino = (a, b) => { const v = en(a, b); for (let y = -1; y <= 1; y++) for (let x = -1; x <= 1; x++) { let ig = true; for (let q = -1; q <= 1 && ig; q++) for (let p = -1; p <= 1; p++) if (en(a + x + p, b + y + q) !== v) { ig = false; break; } if (ig) return false; } let tr = 0; for (let i = 0; i < 16; i++) { const u = AN[i], w = AN[(i + 1) % 16]; if (en(a + u[0], b + u[1]) !== v && en(a + w[0], b + w[1]) === v) tr++; } return tr >= 2; };
      let c = 0; const H2 = H.slice();
      for (let b = 0; b < NV; b++) for (let a = 0; a < NV; a++) {
        const k = b * NV + a; if (F[k] <= 0.01 || F[k] >= 0.99 || ocup[k]) continue;
        const ag = W[k] > 0.5; if (ag !== F[k] > 0.5 && fino(a, b)) continue; /* canales y muelles angostos se quedan como están */
        const d = -inv(F[k]) * S * CS, h = H[k] - WL; let w = V3.smoothstep(26, 15, Math.abs(d)); if (w <= 0) continue;
        const v = j.calles.cercano(a * CS, b * CS, 30); if (v && !v.p.bridge && !v.p.tunel) w *= V3.smoothstep(1, 8, v.borde); if (w <= 0) continue;
        const alt = Math.max(1, h), t = d >= 0 ? Math.min(ag ? 0.9 : alt, d * Math.max(0.1, alt * 0.055)) : Math.max(ag ? h : -0.9, d * 0.11); H2[k] = V3.lerp(H[k], WL + (Math.abs(t) < 0.02 ? (d >= 0 ? 0.02 : -0.02) : t), w); c++;
      }
      H.set(H2); m.refresh(0, 0, N, N); m.buildSkirt(); if (m.water && m.water.userData.agua) V3.Agua.llenar(m.water);
      j.arboles.refreshHeights(); j.arboles.removeIf((x, z, o) => o === 0 && m.heightAt(x, z) < WL + 0.25); return c;
    },
    /* el suelo no asoma por el asfalto ni por las aceras: cada casilla pegada a una vía queda por debajo de la vía más cercana (y, junto a un cruce en cuesta, por debajo de todos sus brazos) */
    asentar(j) {
      const m = j.mundo, H = m.H, N = m.N, NV = N + 1; let c = 0; /* la altura de la vía sale del terreno bajo su eje: se baja solo lo que asoma y se repite hasta que nada sobresale */
      const L = j.calles.chains.filter((h) => (h.cls === 'via' || h.cls === 'auto') && (!h.nivel || (h.nivel < 0 && h.pts.some((q) => q.fijo)))); let act = L; for (const h of L) for (const p of h.pts) p.y00 = p.y; /* altura de partida: nada baja más de 45 cm, para que dos calles en cuesta no se arrastren una a otra */
      for (let it = 0; it < 8 && act.length; it++) { const sig = [];
        for (const ch of act) { let n = 0; const P = ch.pts; for (const p of P) if (!p.bridge && !p.tunel && !p.fijo) p.y = m.heightAt(p.x, p.z);
          for (let i = 0; i < P.length; i++) { const p = P[i]; if (p.bridge || p.tunel || (p.fijo && !ch.nivel)) continue; const a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], pe = (b.y00 - a.y00) / Math.max(1, b.s - a.s), w = ch.hw + 0.3, k = Math.ceil(w / 1.6);
            for (let o = -k; o <= k; o++) { const x = p.x - p.tz * w * o / k, z = p.z + p.tx * w * o / k; if (m.heightAt(x, z) < p.y + 0.07) continue; const A = Math.floor(x / CS), B = Math.floor(z / CS);
              for (const [u, v] of [[A, B], [A + 1, B], [A, B + 1], [A + 1, B + 1]]) { if (u < 0 || v < 0 || u > N || v > N) continue; const q = v * NV + u, y = Math.max(p.y, p.y00 - 0.43) + V3.clamp(((u * CS - p.x) * p.tx + (v * CS - p.z) * p.tz) * pe, -1.2, 1.2) - 0.02; if (H[q] > y) { H[q] = y; n++; } } } }
          if (n) { c += n; sig.push(ch); } }
        act = sig.length ? L.filter((h) => sig.includes(h) || (sig.length < 400 && sig.some((g) => g.na === h.na || g.na === h.nb || g.nb === h.na || g.nb === h.nb))) : sig; }
      if (c) m.refresh(0, 0, N, N); return c;
    },
    /* rocas sueltas a lo largo de los tramos de piedra; se rehacen cuando cambia el relieve */
    update(j, dt) {
      const m = j.mundo; if (!m || !m.H) return; if (this._m === m && this._v === m.ver) return; if (this._m === m && (this._t = (this._t || 0) + dt) < 2.5) return;
      this._t = 0; this._m = m; this._v = m.ver; if (this.mesh) { if (this.mesh.parent) this.mesh.parent.remove(this.mesh); this.mesh.dispose(); this.mesh = null; }
      const H = m.H, N = m.N, NV = N + 1, L = [], MAX = 6000;
      for (let b = 0; b < N && L.length < MAX; b++) for (let a = 0; a < N; a++) {
        const k = b * NV + a, h = H[k] - WL, s0 = h < 0; if (s0 === (H[k + 1] - WL < 0) && s0 === (H[k + NV] - WL < 0)) continue; /* casi todas las casillas: no hay orilla */
        for (const e of [0, 1]) { const g = H[k + (e ? NV : 1)] - WL; if ((h < 0) === (g < 0)) continue; const t = h / (h - g), x0 = (a + (e ? 0 : t)) * CS, z0 = (b + (e ? t : 0)) * CS, rk = this.roca(x0, z0); if (rk < 0.5 || (m.arena && (m.arena.has(k) || m.arena.has(k + 1) || m.arena.has(k + NV)))) continue;
          const nr = 1 + ((h21(a * 0.7 + e, b * 0.7) * 3) | 0);
          for (let i = 0; i < nr; i++) { const u = h21(a + i * 3.1, b + e * 7.7), v = h21(b + i * 5.3, a + e * 2.9), x = x0 + (u - 0.5) * 7, z = z0 + (v - 0.5) * 7, c = j.calles.cercano(x, z, 24); if (c && c.borde < 2.5) continue; L.push([x, z, 0.5 + 1.5 * u * v * 1.6 + 0.3 * u, u * 6.28, v]); } }
      }
      if (!L.length) return; if (!this.geo) { const g = new T.BufferGeometry(), V = [], pt = (i, k) => { const f = (i / 4 - 0.5) * Math.PI, a = k / 7 * 6.2832 + i * 0.4; return [Math.cos(f) * Math.cos(a), Math.sin(f), Math.cos(f) * Math.sin(a)]; }; for (let i = 0; i < 4; i++) for (let k = 0; k < 7; k++) { const A = pt(i, k), B = pt(i, k + 1), C = pt(i + 1, k), D = pt(i + 1, k + 1); if (i > 0) V.push(...A, ...C, ...B); if (i < 3) V.push(...B, ...C, ...D); } g.setAttribute('position', new T.BufferAttribute(new Float32Array(V), 3)); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = 0.78 + 0.34 * h21(Math.round(x * 50) * 0.13, Math.round((y + z * 2.3) * 50) * 0.17); p.setXYZ(i, x * q, y * q * 0.68, z * q); } g.computeVertexNormals(); this.geo = g; this.mat = new T.MeshLambertMaterial({ flatShading: true }); }
      const I = new T.InstancedMesh(this.geo, this.mat, L.length), M = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler(), P = new T.Vector3(), S = new T.Vector3(), c = new T.Color(), ro = V3.col('roca');
      L.forEach(([x, z, s, r, v], i) => { P.set(x, m.heightAt(x, z) + s * 0.12, z); E.set((v - 0.5) * 0.5, r, (v - 0.5) * 0.4); Q.setFromEuler(E); S.set(s * (0.9 + v * 0.7), s, s); M.compose(P, Q, S); I.setMatrixAt(i, M); I.setColorAt(i, c.copy(ro).multiplyScalar(0.55 + 0.5 * v)); });
      I.receiveShadow = true; I.castShadow = false; I.computeBoundingSphere(); this.mesh = I; j.scene.add(I);
    },
  });
})();
