/* Vallesol v3 — cielo: domo con degradado, sol, luna con fases, estrellas y nubes que se mueven con el viento.
   Todo sigue a la cámara; el color del horizonte es el del fondo/niebla de la escena para que no haya costura. */
(function () {
  'use strict';
  const V3 = window.V3, T = THREE;
  const blob = (S, stops) => { const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), r = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); stops.forEach(([o, col]) => r.addColorStop(o, col)); g.fillStyle = r; g.fillRect(0, 0, S, S); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t; };
  class Cielo {
    constructor(scene) {
      this.scene = scene; this.g = new T.Group(); this.g.frustumCulled = false; scene.add(this.g);
      const R = V3.CFG ? 0 : 0, rnd = V3.rng(777);
      /* domo: color por vértice (horizonte = fondo, cenit según la hora), se actualiza cada cuadro */
      const dg = new T.SphereGeometry(20000, 24, 12), nvx = dg.attributes.position.count; dg.setAttribute('color', new T.BufferAttribute(new Float32Array(nvx * 3), 3)); this.domoG = dg;
      this.domo = new T.Mesh(dg, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, depthWrite: false, fog: false })); this.domo.renderOrder = -10; this.domo.frustumCulled = false; this.g.add(this.domo);
      /* estrellas: segmentos diminutos (el bundle no trae Points) */
      const n = 1800, P = new Float32Array(n * 6), C = new Float32Array(n * 6);
      for (let i = 0; i < n; i++) { const u = rnd() * 2 - 1, a = rnd() * Math.PI * 2, y = Math.abs(u) * 0.95 + 0.04, r = Math.sqrt(1 - y * y), x = Math.cos(a) * r, z = Math.sin(a) * r, L = 18500, e = 16 + rnd() * 12; P.set([x * L, y * L, z * L, x * L + e, y * L + e * 0.3, z * L], i * 6); const b = 0.5 + rnd() * 0.5, w = rnd(); C.set([b * (0.8 + 0.2 * w), b * 0.9, b * (1 - 0.15 * w), b * (0.8 + 0.2 * w), b * 0.9, b * (1 - 0.15 * w)], i * 6); }
      const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(P, 3)); sg.setAttribute('color', new T.BufferAttribute(C, 3));
      this.estMat = new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, fog: false });
      this.estrellas = new T.LineSegments(sg, this.estMat); this.estrellas.renderOrder = -9; this.estrellas.frustumCulled = false; this.g.add(this.estrellas);
      /* sol: disco + resplandor */
      this.solMat = new T.SpriteMaterial({ map: blob(128, [[0, 'rgba(255,255,240,1)'], [0.12, 'rgba(255,248,214,1)'], [0.2, 'rgba(255,224,160,0.55)'], [0.5, 'rgba(255,190,110,0.12)'], [1, 'rgba(255,170,90,0)']]), transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending });
      this.sol = new T.Sprite(this.solMat); this.sol.scale.set(3600, 3600, 1); this.sol.renderOrder = -8; this.g.add(this.sol);
      /* luna: esfera con fase (se ilumina según el ángulo respecto al sol) y cráteres */
      this.lunaU = { uL: { value: new T.Vector3(1, 0, 0) } };
      this.lunaMat = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, opacity: 0 });
      this.lunaMat.onBeforeCompile = (sh) => {
        sh.uniforms.uL = this.lunaU.uL;
        sh.vertexShader = 'varying vec3 vN, vO;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vN = normalize(mat3(modelMatrix) * normal); vO = position;');
        sh.fragmentShader = 'uniform vec3 uL; varying vec3 vN, vO;\n float h31(vec3 p){ return fract(sin(dot(p, vec3(12.9898,78.233,37.719))) * 43758.5453); }\n float vn3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x), mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x), f.y), mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x), mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x), f.y), f.z); }\n' + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n { float l = smoothstep(-0.04, 0.12, dot(normalize(vN), uL)); float m = vn3(vO*0.012)*0.5 + vn3(vO*0.05)*0.3 + vn3(vO*0.16)*0.2; float cr = smoothstep(0.55, 0.7, vn3(vO*0.09)); vec3 c = vec3(0.86,0.86,0.82) * (0.62 + 0.45*m - 0.18*cr); diffuseColor.rgb = mix(vec3(0.035,0.04,0.06), c, l); }');
      };
      this.lunaMat.customProgramCacheKey = () => 'luna';
      this.luna = new T.Mesh(new T.SphereGeometry(520, 32, 20), this.lunaMat); this.luna.renderOrder = -8; this.g.add(this.luna);
      this.halo = new T.Sprite(new T.SpriteMaterial({ map: blob(128, [[0, 'rgba(200,215,255,0.5)'], [0.3, 'rgba(160,185,255,0.14)'], [1, 'rgba(120,150,255,0)']]), transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending })); this.halo.scale.set(3800, 3800, 1); this.halo.renderOrder = -9; this.g.add(this.halo);
      /* nubes: cúmulos hechos de varios sprites suaves; derivan con el viento y dan la vuelta */
      this.nTex = blob(128, [[0, 'rgba(255,255,255,0.95)'], [0.45, 'rgba(255,255,255,0.55)'], [1, 'rgba(255,255,255,0)']]);
      this.nubes = []; this.wrap = 9000;
      for (let i = 0; i < 80; i++) {
        const cl = new T.Group(), cx = (rnd() - 0.5) * this.wrap, cz = (rnd() - 0.5) * this.wrap, sz = 0.6 + rnd() * 1.1, k = 4 + ((rnd() * 5) | 0), mats = [];
        for (let q = 0; q < k; q++) {
          const w = (800 + rnd() * 900) * sz, hh = w * (0.45 + rnd() * 0.2), px = (q - k / 2) * 420 * sz + (rnd() - 0.5) * 240, py = (rnd() - 0.3) * 180 * sz, pz = (rnd() - 0.5) * 520 * sz;
          for (const sombra of [true, false]) { const m = new T.SpriteMaterial({ map: this.nTex, transparent: true, depthWrite: false, fog: false, opacity: 0.8 }); m._sombra = sombra; mats.push(m); const s = new T.Sprite(m); s.scale.set(w * (sombra ? 1.05 : 0.9), hh * (sombra ? 1.0 : 0.85), 1); s.position.set(px, py - (sombra ? 70 * sz : 0), pz); cl.add(s); }
        }
        cl.position.set(cx, 420 + rnd() * 380, cz); scene.add(cl); this.nubes.push({ cl, mats, v: 0.6 + rnd() * 0.8, th: rnd() });
      }
      this.cobertura = 0.45; this.viento = [1, 0.35]; this._col = new T.Color(); this._cz = new T.Color(); this._cn = new T.Color();
    }
    /* j = Juego: usa hora, cámara y clima; llamar cada cuadro después de _luz() */
    update(j, dt) {
      if (this.g.parent !== j.scene) { j.scene.add(this.g); for (const n of this.nubes) j.scene.add(n.cl); } /* Juego._limpiar vacía la escena al cargar una ciudad */
      const h = j.hora, ang = ((h - 6) / 24) * Math.PI * 2, el = Math.sin((h - 6) / 12 * Math.PI), day = V3.clamp(el * 1.4 + 0.15, 0, 1), night = 1 - V3.clamp(el * 3 + 0.4, 0, 1);
      const cam = j.cam.position, R = 17000; this.g.position.copy(cam);
      const dx = Math.cos(ang), dy = el * 0.95, dz = Math.sin(ang) * 0.5, l = Math.hypot(dx, dy, dz);
      this.sol.position.set(dx / l * R, dy / l * R, dz / l * R); this.solMat.opacity = V3.clamp(dy / l * 6 + 0.9, 0, 1);
      /* la luna recorre el cielo opuesto al sol; su fase cambia cada día de juego */
      const dia = (j.sim && j.sim.fecha ? j.sim.fecha : 0) / 200 / 30, fase = (dia % 1) * Math.PI * 2;
      this.luna.position.set(-dx / l * R, -dy / l * R, -dz / l * R); this.lunaMat.opacity = V3.clamp(-dy / l * 6 + 0.9, 0, 1); this.lunaU.uL.value.set(Math.cos(fase), 0.15, Math.sin(fase)).normalize(); this.luna.rotation.y = 1.2;
      this.halo.position.copy(this.luna.position); this.halo.material.opacity = this.lunaMat.opacity * (0.5 + 0.5 * Math.abs(Math.sin(fase / 2)));
      this.estMat.opacity = night * (1 - this.cobertura * 0.6); this.estrellas.rotation.y = h / 24 * Math.PI * 2 * 0.9; this.estrellas.rotation.x = 0.4;
      /* domo: horizonte = fondo; cenit azul de día, casi negro de noche, anaranjado al amanecer */
      const bg = j.scene.background; this._cz.setRGB(0.22, 0.42, 0.72).multiplyScalar(0.35 + 0.65 * day).lerp(this._cn.setRGB(0.01, 0.02, 0.06), night).lerp(this._col.setRGB(0.35, 0.3, 0.5), V3.clamp(1 - Math.abs(el) * 4, 0, 1) * 0.35);
      const pa = this.domoG.attributes.position, ca = this.domoG.attributes.color, tc = this._col; for (let q = 0; q < pa.count; q++) { const hh = V3.clamp(pa.getY(q) / 20000, 0, 1), k = Math.pow(hh, 0.55); ca.setXYZ(q, bg.r + (this._cz.r - bg.r) * k, bg.g + (this._cz.g - bg.g) * k, bg.b + (this._cz.b - bg.b) * k); } ca.needsUpdate = true;
      /* clima: nublado o lluvia → más nubes y oscuras */
      const cl = j.ambiente ? j.ambiente.clima : 0, obj = cl === 1 ? 0.85 : cl === 2 || cl === 5 ? 1 : cl === 3 ? 0.1 : 0.4 + 0.15 * Math.sin(h * 0.37 + (j.reg ? j.reg.seed % 7 : 0)); this.cobertura += (obj - this.cobertura) * Math.min(1, dt * 0.2);
      const tint = this._col.setRGB(1, 1, 1).lerp(this._cn.setRGB(0.12, 0.15, 0.24), night).lerp(this._cz.setRGB(1, 0.62, 0.4), V3.clamp(1 - Math.abs(el) * 5, 0, 1) * 0.55 * (1 - night)); const gris = cl === 2 ? 0.55 : cl === 5 ? 0.85 : 1; tint.multiplyScalar(gris);
      const w = this.wrap, vx = this.viento[0] * dt * 14 * (j.vel || 1), vz = this.viento[1] * dt * 14 * (j.vel || 1), cx = j.camTarget.x, cz = j.camTarget.z, alto = 1 - V3.smoothstep(320, 900, j.cam.position.y - j.camTarget.y); /* desde arriba las nubes no se interponen */
      for (const n of this.nubes) {
        const p = n.cl.position; p.x += vx * n.v; p.z += vz * n.v; if (p.x - cx > w / 2) p.x -= w; else if (p.x - cx < -w / 2) p.x += w; if (p.z - cz > w / 2) p.z -= w; else if (p.z - cz < -w / 2) p.z += w;
        const dc = Math.hypot(p.x - cx, p.z - cz), cerca = V3.smoothstep(600, 1900, dc); /* se esfuman cerca de lo que miras para no tapar la ciudad */
        const op = V3.clamp((this.cobertura - n.th * 0.7) * 2.6, 0, 1) * 0.5 * cerca * alto; for (const m of n.mats) { m.opacity = op; m.color.copy(tint); if (m._sombra) m.color.multiplyScalar(0.74); }
        n.cl.visible = op > 0.01;
      }
    }
  }
  V3.Cielo = Cielo;
})();
