/* Vallesol v3 — agua con olas de Gerstner (física simplificada de ondas dirigidas por el viento), profundidad real
   leída del terreno (color, transparencia y espuma de orilla), reflejo del cielo (Fresnel) y brillo del sol. */
(function () {
  'use strict';
  const V3 = window.V3, T = THREE;
  const vert = `
  uniform float uT, uAmp, uSZ; uniform sampler2D uH; uniform float uN, uWL;
  varying vec3 vW; varying vec3 vNo; varying float vDep;
  float dec(vec2 uv){ vec4 t = texture2D(uH, uv); return (t.r * 255.0 * 256.0 + t.g * 255.0) / 65535.0 * 300.0 - 100.0; }
  float hgt(vec2 p){ vec2 q = clamp(p / uSZ, 0.0, 1.0) * (uN - 1.0); vec2 i = floor(q), f = q - i; float a = dec((i + 0.5) / uN), b = dec((i + vec2(1.5,0.5)) / uN), c = dec((i + vec2(0.5,1.5)) / uN), d = dec((i + 1.5) / uN); return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
  void wave(vec2 p, vec2 dir, float len, float steep, float spd, inout vec3 off, inout vec3 nrm, float k0){
    float k = 6.2831853 / len, c = sqrt(9.8 / k) * spd, ph = k * (dot(dir, p) - c * uT), a = steep / k * k0;
    off.xz += dir * a * cos(ph); off.y += a * sin(ph);
    nrm.xz -= dir * (k * a * cos(ph)); nrm.y -= steep * k0 * sin(ph);
  }
  void main(){
    vec3 p = position; float dep = max(0.0, uWL - hgt(p.xz)); float k0 = uAmp * smoothstep(0.0, 6.0, dep); /* olas más calmas en aguas someras */
    vec3 off = vec3(0.0), nrm = vec3(0.0, 1.0, 0.0);
    wave(p.xz, normalize(vec2(1.0, 0.35)), 46.0, 0.10, 0.55, off, nrm, k0);
    wave(p.xz, normalize(vec2(0.6, 1.0)), 27.0, 0.10, 0.6, off, nrm, k0);
    wave(p.xz, normalize(vec2(-0.4, 0.9)), 14.0, 0.09, 0.7, off, nrm, k0);
    wave(p.xz, normalize(vec2(1.0, -0.7)), 8.0, 0.08, 0.8, off, nrm, k0);
    p += off; vec4 w = modelMatrix * vec4(p, 1.0); vW = w.xyz; vNo = normalize(nrm); vDep = dep;
    gl_Position = projectionMatrix * viewMatrix * w;
  }`;
  const frag = `
  uniform float uT, uDay, uSZ, uN, uWL, uHDR; uniform sampler2D uH; uniform vec3 uSun, uSunC, uSky, uFogC, uShallow, uDeep; uniform vec2 uFog;
  varying vec3 vW; varying vec3 vNo; varying float vDep;
  float h21(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
  float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
  float dec(vec2 uv){ vec4 t = texture2D(uH, uv); return (t.r * 255.0 * 256.0 + t.g * 255.0) / 65535.0 * 300.0 - 100.0; }
  float hgt(vec2 p){ vec2 q = clamp(p / uSZ, 0.0, 1.0) * (uN - 1.0); vec2 i = floor(q), f = q - i; float a = dec((i + 0.5) / uN), b = dec((i + vec2(1.5,0.5)) / uN), c = dec((i + vec2(0.5,1.5)) / uN), d = dec((i + 1.5) / uN); return mix(mix(a,b,f.x), mix(c,d,f.x), f.y); }
  void main(){
    float dep = max(0.0, uWL - hgt(vW.xz));
    vec2 q = vW.xz;
    float kd = 1.0 - smoothstep(700.0, 1500.0, length(cameraPosition - vW)); /* de lejos las ondas miden menos de un píxel: no se calculan (y no parpadean) */
    vec3 n = vNo; if (kd > 0.0) n += kd * vec3((vn(q*0.35 + uT*vec2(0.30,0.18)) - 0.5) * 0.18 + (vn(q*1.1 - uT*vec2(0.5,-0.3)) - 0.5) * 0.08, 0.0, (vn(q*0.37 - uT*vec2(0.2,0.27)) - 0.5) * 0.18 + (vn(q*1.2 + uT*vec2(0.1,0.6)) - 0.5) * 0.08);
    n = normalize(n);
    vec3 V = normalize(cameraPosition - vW), L = normalize(uSun);
    float fr = 0.02 + 0.98 * pow(1.0 - clamp(dot(n, V), 0.0, 1.0), 5.0);
    vec3 body = mix(uShallow, uDeep, 1.0 - exp(-dep * 0.16)) * (0.25 + 0.75 * uDay);
    vec3 col = mix(body, uSky, clamp(fr, 0.0, 0.9));
    vec3 R = reflect(-L, n); float sp = pow(max(dot(R, V), 0.0), 220.0) * 2.0 + pow(max(dot(R, V), 0.0), 24.0) * 0.12; col += uSunC * sp * uDay;
    col += uSunC * max(dot(n, L), 0.0) * 0.06 * uDay;
    /* espuma: banda de orilla que sube y baja + crestas */
    float esp = smoothstep(0.35, 0.04, dep) * 0.45; if (kd > 0.0) {
    float ol = 0.5 + 0.5 * sin(dep * 7.0 + uT * 1.1 + vn(q * 0.2) * 5.0);
    float fil = smoothstep(0.30, 0.04, dep - 0.10 * sin(uT * 0.9 + vn(q * 0.15) * 6.0)); /* filo de espuma en la línea de agua, que va y viene */
    float orilla = max(fil * (0.55 + 0.45 * vn(q * 1.3 + uT * 0.15)), smoothstep(1.3, 0.2, dep) * smoothstep(0.62, 0.95, ol) * (0.25 + 0.55 * vn(q * 0.9 + uT * 0.1)));
    float cresta = smoothstep(0.84, 1.0, vn(q * 0.5 + uT * 0.25)) * smoothstep(3.0, 14.0, dep) * 0.5;
    esp = mix(esp, clamp(orilla + cresta, 0.0, 1.0), kd); } col = mix(col, vec3(0.92, 0.96, 0.97) * (0.35 + 0.65 * uDay), esp * 0.85);
    float a = clamp(0.30 + (1.0 - exp(-dep * 0.35)) * 0.62 + esp * 0.3 + fr * 0.2, 0.0, 0.96) * smoothstep(0.0, 0.05, dep);
    float fg = clamp((length(cameraPosition - vW) - uFog.x) / (uFog.y - uFog.x), 0.0, 1.0); col = mix(col, uFogC, fg);
    if (uHDR > 0.5) { col *= vec3(0.36, 0.42, 0.47); a = mix(a, 1.0, 0.45 * smoothstep(0.3, 2.0, dep)); } /* en Alta y Ultra la mezcla se hace con luz lineal: sin esto el agua sale lechosa */
    gl_FragColor = vec4(col, a);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
  const Agua = (V3.Agua = {
    /* crea la malla de agua de un Mundo (sustituye al plano liso) */
    crear(mundo) {
      const SZ = mundo.SZ, N = mundo.N + 1, seg = Math.min(300, Math.round(SZ / 6));
      const g = new T.PlaneGeometry(SZ, SZ, seg, seg); g.rotateX(-Math.PI / 2); g.translate(SZ / 2, mundo.WL, SZ / 2);
      const cv = document.createElement('canvas'); cv.width = cv.height = N; const tex = new T.CanvasTexture(cv); tex.flipY = false; /* sin esto la profundidad quedaba al revés de norte a sur y la espuma y la transparencia no caían en la orilla */ tex.generateMipmaps = false; tex.minFilter = tex.magFilter = 1003; /* NearestFilter: la altura va codificada en R y G (16 bits) */
      const U = { uT: V3.uTime, uAmp: { value: 1 }, uSZ: { value: SZ }, uN: { value: N }, uWL: { value: mundo.WL }, uHDR: { value: 0 }, uH: { value: tex }, uDay: { value: 1 }, uSun: { value: new T.Vector3(0.4, 0.6, 0.3) }, uSunC: { value: new T.Color(1, 0.93, 0.8) }, uSky: { value: new T.Color(0.62, 0.74, 0.86) }, uFogC: { value: new T.Color(0xb4c6d4) }, uFog: { value: new T.Vector2(2600, 14000) }, uShallow: { value: new T.Color(0.18, 0.62, 0.66) }, uDeep: { value: new T.Color(0.04, 0.22, 0.36) } };
      const m = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false }); m.uniforms = U;
      m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = vert.replace('void main(){', 'void main(){'); sh.fragmentShader = frag; };
      m.customProgramCacheKey = () => 'agua-gerstner';
      const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 2; mesh.userData.agua = { cv, tex, N, mundo, t: 0 }; this.llenar(mesh); return mesh;
    },
    /* agua de una zona vecina: misma luz y colores que la del mapa abierto (uniformes compartidos), con pocos triángulos y sin olas */
    crearLejos(z, ox, oz, base) {
      const g = new T.PlaneGeometry(z.SZ, z.SZ, 24, 24); g.rotateX(-Math.PI / 2); g.translate(z.SZ / 2, z.WL, z.SZ / 2);
      const cv = document.createElement('canvas'); cv.width = cv.height = z.N; const tex = new T.CanvasTexture(cv); tex.flipY = false; tex.generateMipmaps = false; tex.minFilter = tex.magFilter = 1003;
      const U = { ...base.material.uniforms, uAmp: { value: 0 }, uSZ: { value: z.SZ }, uN: { value: z.N }, uH: { value: tex }, uOf: { value: new T.Vector2(ox, oz) } }, m = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false });
      m.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = vert; sh.fragmentShader = 'uniform vec2 uOf;\n' + frag.replace('hgt(vW.xz)', 'hgt(vW.xz - uOf)'); }; m.customProgramCacheKey = () => 'agua-lejos';
      const mesh = new T.Mesh(g, m); mesh.renderOrder = 2; mesh.userData.agua = { cv, tex, N: z.N, mundo: z, t: 0 }; this.llenar(mesh); return mesh;
    },
    llenar(mesh) { const a = mesh.userData.agua, H = a.mundo.H, g = a.cv.getContext('2d'), im = g.createImageData(a.N, a.N), d = im.data; for (let i = 0; i < a.N * a.N; i++) { const v = Math.max(0, Math.min(65535, Math.round((H[i] + 100) / 300 * 65535))); d[i * 4] = v >> 8; d[i * 4 + 1] = v & 255; d[i * 4 + 2] = 0; d[i * 4 + 3] = 255; } g.putImageData(im, 0, 0); a.tex.needsUpdate = true; },
    /* cada cuadro: luz, cielo y viento; la profundidad se vuelve a subir cada 2 s por si se edita el terreno */
    update(j, dt) {
      const m = j.mundo; if (!m || !m.water || !m.water.userData.agua) return; const w = m.water, U = w.material.uniforms, h = j.hora, el = Math.sin((h - 6) / 12 * Math.PI), day = V3.clamp(el * 1.5 + 0.2, 0.04, 1);
      const ang = ((h - 6) / 24) * Math.PI * 2; U.uSun.value.set(Math.cos(ang), Math.max(0.12, el * 0.95), Math.sin(ang) * 0.5); U.uDay.value = day; U.uHDR.value = V3.Calidad && V3.Calidad.conPost() ? 1 : 0;
      U.uSunC.value.setRGB(1, 0.93, 0.8).lerp(new T.Color(1, 0.55, 0.3), V3.clamp(1 - Math.abs(el) * 4, 0, 1) * 0.6);
      U.uSky.value.copy(j.scene.background).multiplyScalar(0.55 + 0.45 * day); U.uFogC.value.copy(j.scene.background); U.uFog.value.set(j.scene.fog.near, j.scene.fog.far);
      const cl = j.ambiente ? j.ambiente.clima : 0; const obj = cl === 2 ? 1.9 : cl === 1 ? 1.25 : cl === 3 ? 0.7 : 1; U.uAmp.value += (obj - U.uAmp.value) * Math.min(1, dt * 0.4);
      const a = w.userData.agua; if ((a.t += dt) > 2) { a.t = 0; this.llenar(w); }
    },
  });
})();
