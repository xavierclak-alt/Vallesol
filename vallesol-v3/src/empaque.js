/* Regiones empaquetadas: un solo .json liviano con todos los mapas. Los datos van en columnas de números comprimidas (las arma fuente/region/empaca.py). */
(function () {
  const V3 = window.V3;
  const entero = (B, r) => { /* [n, ancho, inicio] → enteros con signo */
    const [n, w, o] = r, a = new Array(n); for (let i = 0; i < n; i++) { let u = 0, f = 1; for (let k = 0; k < w; k++) { u += B[o + k * n + i] * f; f *= 256; } a[i] = u % 2 ? -(u + 1) / 2 : u / 2; } return a;
  };
  function col(B, r, herm) {
    const t = r[0];
    if (t === 'n') { const [, n, e, m, i, w, o] = r, a = entero(B, [n, w, o]); if (m & 1) for (let k = 1; k < n; k++) a[k] += a[k - 1]; if (m >= 2) { const h = herm[i]; for (let k = 0; k < n; k++) a[k] += h[k]; } if (herm) herm.push(a); const f = 10 ** e; return e ? a.map((x) => x / f) : a.slice(); }
    if (t === 'l') { const L = col(B, r[1], []), S = L.map(() => []); if (r.length < 3) return S; if (!r[2]) { const v = col(B, r[3], []); let p = 0; for (let k = 0; k < L.length; k++) { S[k] = v.slice(p, p + L[k]); p += L[k]; } return S; } const h = []; for (let c = 0; c < r[2]; c++) { const v = col(B, r[3 + c], h); let p = 0; for (let k = 0; k < L.length; k++) if (L[k] > c) S[k].push(v[p++]); } return S; }
    if (t === 'd') { const F = r[1], idx = col(B, r[2], []), h = [], C = {}, p = {}; r[3].forEach((k, i) => { C[k] = col(B, r[4 + i], h); p[k] = 0; }); return idx.map((f) => { const o = {}; for (const k of F[f]) o[k] = C[k][p[k]++]; return o; }); }
    if (t === 't') { const T = r[1].map((x) => (x && typeof x === 'object' ? JSON.stringify(x) : null)); return col(B, r[2], []).map((i) => (T[i] ? JSON.parse(T[i]) : r[1][i])); }
    if (t === 'h') { const n = r[1], a = entero(B, [n * n, r[2], r[3]]), H = new Int16Array(n * n); for (let j = 0; j < n; j++) { let s = 0; for (let i = 0; i < n; i++) { s += a[j * n + i]; H[j * n + i] = s + (j ? H[(j - 1) * n + i] : 0); } } const U = new Uint8Array(H.buffer), P = []; for (let i = 0; i < U.length; i += 24576) P.push(String.fromCharCode.apply(null, U.subarray(i, i + 24576))); return btoa(P.join('')); }
    if (t === 'j') return r[1];
    throw new Error('columna desconocida: ' + t);
  }
  const arbol = (B, v) => { if (!v || typeof v !== 'object' || Array.isArray(v)) return v; if (v.$) return col(B, v.$, []); const o = {}; for (const k in v) o[k] = arbol(B, v[k]); return o; };
  V3.Empaque = {
    /* región empaquetada → región con `ciudades` como funciones, para abrir los mapas de uno en uno y no llenar la memoria del teléfono */
    async abrir(d) {
      if (typeof DecompressionStream === 'undefined') throw new Error('Este navegador es muy viejo para abrir el archivo. Actualiza Chrome.');
      let s = atob(d.datos); const z = new Uint8Array(s.length); for (let i = 0; i < z.length; i++) z[i] = s.charCodeAt(i); s = d.datos = null;
      const B0 = new Uint8Array(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
      const n = new DataView(B0.buffer).getUint32(0, true), cab = JSON.parse(new TextDecoder().decode(B0.subarray(4, 4 + n))), B = B0.subarray(4 + n), C = cab.ciudades; delete cab.ciudades;
      const rg = arbol(B, cab); rg.ciudades = {}; for (const k in C) rg.ciudades[k] = () => arbol(B, C[k]); return rg;
    },
  };
})();
