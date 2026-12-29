/* Valletrópolis — humo, polvo, fuego, chispas y hojas: cuadros que miran a la cámara con dibujos de humo y llamas (recursos/humo.webp).
   Cada dueño (sentir.js, desastres.js) lleva su lista y en cada cuadro la pinta entre empieza() y acaba(). */
(function () {
  'use strict';
  const V3 = window.V3, T = window.THREE;
  let tex = null;
  function textura() {
    if (tex) return tex; const im = new Image(), cv = document.createElement('canvas'); cv.width = cv.height = 512; tex = new T.CanvasTexture(cv);
    im.onload = () => { cv.getContext('2d').drawImage(im, 0, 0, 512, 512); tex.needsUpdate = true; }; im.src = V3.REC.humo; return tex;
  }
  const MODO = { humo: 0, fuego: 1, chispa: 2, hoja: 3 };
  class Particulas {
    constructor(esc, n) {
      this.n = n; const cor = new Float32Array(n * 8), idx = []; this.P = new Float32Array(n * 12); this.K = new Float32Array(n * 16); this.D = new Float32Array(n * 16); this.B = []; this.k = 0;
      for (let i = 0; i < n; i++) { cor.set([-0.5, -0.5, 0.5, -0.5, 0.5, 0.5, -0.5, 0.5], i * 8); const v = i * 4; idx.push(v, v + 1, v + 2, v, v + 2, v + 3); }
      const g = new T.BufferGeometry(), at = (k, a, t) => { const b = new T.BufferAttribute(a, t); g.setAttribute(k, b); return b; };
      this.at = [at('position', this.P, 3), at('kol', this.K, 4), at('dat', this.D, 4)]; at('cor', cor, 2); g.setIndex(idx); g.setDrawRange(0, 0);
      /* color ya multiplicado por su opacidad: el humo tapa y el fuego suma luz en el mismo dibujo */
      this.m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, uniforms: { uL: { value: 1 }, uA: { value: textura() } },
        vertexShader: `attribute vec4 kol, dat; attribute vec2 cor; varying vec4 vK; varying vec2 vC, vU; varying float vM;
          void main(){ vK = kol; vC = cor; vM = dat.w; float c = cos(dat.y), s = sin(dat.y); vec4 p = modelViewMatrix * vec4(position, 1.0); p.xy += mat2(c, s, -s, c) * cor * dat.x;
            vec2 q = vec2(mod(dat.z, 4.0), floor(dat.z / 4.0)); vU = vec2((q.x + 0.5 + cor.x * 0.96) / 4.0, 1.0 - (q.y + 0.5 - cor.y * 0.96) / 4.0); gl_Position = projectionMatrix * p; }`,
        fragmentShader: `uniform sampler2D uA; uniform float uL; varying vec4 vK; varying vec2 vC, vU; varying float vM;
          void main(){ vec3 c; float a, tapa = 1.0;
            if (vM < 1.5) { vec4 t = texture2D(uA, vU); a = t.a * vK.a; if (a < 0.004) discard;
              if (vM < 0.5) c = pow(vK.rgb, vec3(0.4545)) * (0.5 + 0.55 * t.r) * (0.9 + 0.3 * vC.y) * uL;
              else { float h = t.r * vK.r; c = mix(vec3(0.42, 0.06, 0.01), vec3(1.0, 0.42, 0.06), smoothstep(0.08, 0.42, h)); c = mix(c, vec3(1.0, 0.86, 0.42), smoothstep(0.45, 0.95, h)); tapa = 0.45; } }
            else { float d = length(vC); if (vM < 2.5) { a = vK.a * smoothstep(0.5, 0.0, d); a *= a; tapa = 0.0; } else a = vK.a * smoothstep(0.5, 0.42, length(vC * vec2(1.0, 1.9))); if (a < 0.01) discard; c = pow(vK.rgb, vec3(0.4545)) * (vM < 2.5 ? 1.6 : uL); }
            gl_FragColor = vec4(c * a, a * tapa); }` }));
      this.m.frustumCulled = false; this.m.renderOrder = 9; this.m.visible = false; esc.add(this.m);
    }
    empieza() { this.k = 0; }
    /* tam = diámetro (m); cel = 0-7 dibujo de humo o de llama */
    pon(x, y, z, tam, r, g, b, a, modo, giro, cel) { const o = this.B[this.k] || (this.B[this.k] = {}); this.k++; o.x = x; o.y = y; o.z = z; o.t = tam; o.r = r; o.g = g; o.b = b; o.a = a; o.m = modo; o.gi = giro || 0; o.c = (cel & 7) + (modo === 1 ? 8 : 0); }
    acaba(cam) {
      let k = this.k; const L = this.B; this.m.visible = k > 0; if (!k) { this.m.geometry.setDrawRange(0, 0); return; }
      if (cam) for (let i = 0; i < k; i++) { const o = L[i], x = o.x - cam.x, y = o.y - cam.y, z = o.z - cam.z; o.d = x * x + y * y + z * z; }
      const V = L.slice(0, k); if (cam) V.sort((p, q) => q.d - p.d); if (k > this.n) { V.splice(0, k - this.n); k = this.n; } /* de lejos a cerca */
      const { P, K, D } = this; for (let i = 0; i < k; i++) { const o = V[i]; for (let q = i * 4; q < i * 4 + 4; q++) { P[q * 3] = o.x; P[q * 3 + 1] = o.y; P[q * 3 + 2] = o.z; K[q * 4] = o.r; K[q * 4 + 1] = o.g; K[q * 4 + 2] = o.b; K[q * 4 + 3] = o.a; D[q * 4] = o.t; D[q * 4 + 1] = o.gi; D[q * 4 + 2] = o.c; D[q * 4 + 3] = o.m; } }
      this.m.geometry.setDrawRange(0, k * 6); for (const a of this.at) a.needsUpdate = true; this.m.material.uniforms.uL.value = 1 - 0.72 * (V3.nightK || 0);
    }
  }
  V3.Particulas = Particulas; V3.Particulas.MODO = MODO;
})();
