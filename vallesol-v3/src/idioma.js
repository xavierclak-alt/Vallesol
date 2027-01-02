/* Valletrópolis — idiomas (es / en). Un solo sitio para los textos traducidos.
   El español es el idioma original del código. El inglés es un diccionario (i18n/en.json, se mete aquí al compilar)
   que se aplica a todo lo que aparece en pantalla: textos, títulos, avisos, diálogos y rótulos dibujados.
   Para traducir un texto nuevo basta añadirlo a i18n/en.json (clave = texto en español; {0},{1}… = partes que cambian). */
(function () {
  'use strict';
  const V3 = window.V3;
  V3.I18N_EN = /*{{I18N}}*/ {};
  const CLAVE = 'vs3_idioma';
  const L = { lang: 'es', nombres: { es: 'Español', en: 'English' } };
  const exacto = new Map(), plant = [];
  let sub = null, cache = new Map(), obs = null;
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const TIENE_LETRAS = /[A-Za-zÁ-ú]{2}/;
  function compila() {
    const fijas = [];
    const PAL = /\b(de|del|la|el|los|las|un|una|y|a|en|al|por|con|para|que|se|su|o)\b/gi;
    const mini = (s) => { const c = s.charAt(0), m = c.toLowerCase(), M = c.toUpperCase(); return m !== M ? [m, M] : null; };
    const fijo = (k, v) => { exacto.set(k, v); if (k.length >= 9 && /\s/.test(k)) fijas.push(k); };
    for (const k in V3.I18N_EN) {
      const v = V3.I18N_EN[k];
      if (/\{\d+\}/.test(k)) {
        // Las plantillas casi vacías ("{0} de {1}") casarían con cualquier frase: se ignoran
        const fijoTxt = k.replace(/\{\d+\}/g, '').replace(PAL, '').replace(/[^A-Za-zÁ-ú]/g, '');
        if (fijoTxt.length < 3) continue;
        const partes = k.split(/\{\d+\}/).map(esc);
        plant.push({ re: new RegExp('^' + partes.join('(.*?)') + '$', 's'), v, n: k.length });
      } else {
        fijo(k, v);
        // también con la primera letra en mayúscula o minúscula ("Mantenimiento" / "mantenimiento")
        const f = mini(k), g = mini(v);
        if (f && k.length >= 4) { const k2 = (k.charAt(0) === f[0] ? f[1] : f[0]) + k.slice(1); if (!(k2 in V3.I18N_EN) && !exacto.has(k2)) fijo(k2, g ? (k.charAt(0) === f[0] ? g[1] : g[0]) + v.slice(1) : v); }
      }
    }
    plant.sort((a, b) => b.n - a.n);
    fijas.sort((a, b) => b.length - a.length);
    sub = fijas.length ? new RegExp('(?<![\\p{L}\\p{N}])(?:' + fijas.map(esc).join('|') + ')(?![\\p{L}\\p{N}])', 'gu') : null;
  }
  // Traduce un texto (sin tocar los espacios de los bordes). Devuelve el mismo texto si no hay traducción.
  const DELIMS = [' · ', ': ', ' — ', '. ', ', ', '; '];
  const comaDec = (s) => s.replace(/(\d+),(\d{1,2})(?!\d)/g, '$1.$2');
  // Un trozo: exacto → plantilla → frase larga dentro del texto
  function trozo(c, corta) {
    let r = exacto.get(c);
    if (r !== undefined) return r;
    const m = /^([^\p{L}\p{N}]*)(.*?)([:;,.!?…]*)$/su.exec(c);
    if (m[3] && m[2] && (r = exacto.get(m[2])) !== undefined) return m[1] + r + m[3];
    for (const p of plant) {
      const q = p.re.exec(c);
      if (q) return comaDec(p.v.replace(/\{(\d+)\}/g, (_, i) => tr(q[+i + 1] || '')));
    }
    if (!corta && sub) return c.replace(sub, (x) => exacto.get(x) || x);
    return c;
  }
  // Frases cortas armadas con piezas sueltas («Densidad baja», «0 habitantes»): palabra a palabra, solo si todas se saben
  function palabras(c) {
    const tk = c.split(/(\s+)/), pal = [], sep = [];
    tk.forEach((x, i) => (i % 2 ? sep : pal).push(x));
    if (pal.length < 2 || pal.length > 6) return c;
    const sinP = (x) => x.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
    const out = []; let i = 0;
    while (i < pal.length) {
      if (!/\p{L}{2}/u.test(pal[i])) { out.push(pal[i]); i++; continue; }
      let hecho = false;
      for (let n = Math.min(3, pal.length - i); n >= 1 && !hecho; n--) {
        const fr = pal.slice(i, i + n), ini = fr[0].match(/^[^\p{L}\p{N}]*/u)[0], fin = fr[n - 1].match(/[^\p{L}\p{N}]*$/u)[0];
        const k = fr.map(sinP).join(' '), v = exacto.get(k);
        if (v !== undefined) { out.push(ini + v + fin); i += n; hecho = true; }
      }
      if (!hecho) return c;
    }
    return out.map((x, j) => x + (sep[j] || '')).join('');
  }
  function tr(s) {
    if (L.lang === 'es' || !s || !TIENE_LETRAS.test(s)) return s;
    const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s), a = m[1], c = m[2], z = m[3];
    if (!c) return s;
    let r = cache.get(c);
    if (r === undefined) {
      r = trozo(c, true);
      if (r === c) {
        // Texto armado pegando trozos («Comisaría: Ⓥ 12.000 · mantenimiento…»): se parte por los separadores y se traduce cada trozo
        for (const d of DELIMS) {
          if (!c.includes(d)) continue;
          const ps = c.split(d); let alguno = false;
          const o = ps.map((x) => { const y = tr(x); if (y !== x) alguno = true; return y; });
          if (alguno) { r = o.join(d); break; }
        }
      }
      if (r === c) r = palabras(c);
      if (r === c) r = trozo(c, false);
      if (cache.size > 6000) cache.clear();
      cache.set(c, r);
    }
    return a + r + z;
  }
  L.t = tr;
  L.nombre = () => L.nombres[L.lang];

  const ATR = ['title', 'placeholder', 'aria-label', 'alt'];
  const SALTAR = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1 };
  function nodoTexto(n) {
    if (n.__tr !== undefined && n.data === n.__tr) return;
    const p = n.parentNode; if (p && SALTAR[p.nodeName]) return;
    const o = n.data, t = tr(o);
    if (t !== o) { n.__es = o; n.__tr = t; n.data = t; }
  }
  function atributos(e) {
    for (const a of ATR) {
      if (!e.hasAttribute || !e.hasAttribute(a)) continue;
      const v = e.getAttribute(a); if (e.__tra && e.__tra[a] === v) continue;
      const t = tr(v);
      if (t !== v) { (e.__esa = e.__esa || {})[a] = v; (e.__tra = e.__tra || {})[a] = t; e.setAttribute(a, t); }
    }
  }
  function recorre(raiz) {
    if (!raiz) return;
    if (raiz.nodeType === 3) { nodoTexto(raiz); return; }
    if (raiz.nodeType !== 1 || SALTAR[raiz.nodeName]) return;
    atributos(raiz);
    const w = document.createTreeWalker(raiz, 5);
    for (let n = w.nextNode(); n; n = w.nextNode()) { if (n.nodeType === 3) nodoTexto(n); else if (!SALTAR[n.nodeName]) atributos(n); }
  }
  function restaura() {
    const w = document.createTreeWalker(document.documentElement, 5);
    for (let n = w.nextNode(); n; n = w.nextNode()) {
      if (n.nodeType === 3) { if (n.__es !== undefined && n.data === n.__tr) n.data = n.__es; n.__es = n.__tr = undefined; }
      else if (n.__esa) { for (const a in n.__esa) if (n.getAttribute(a) === n.__tra[a]) n.setAttribute(a, n.__esa[a]); n.__esa = n.__tra = undefined; }
    }
  }
  function observa() {
    if (obs) return;
    obs = new MutationObserver((ms) => {
      for (const m of ms) {
        if (m.type === 'characterData') nodoTexto(m.target);
        else if (m.type === 'attributes') atributos(m.target);
        else m.addedNodes.forEach(recorre);
      }
    });
    obs.observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATR });
  }

  // Diálogos del navegador y rótulos dibujados en lienzos 2D
  const al = window.alert, co = window.confirm, pr = window.prompt;
  window.alert = (s) => al.call(window, tr(String(s)));
  window.confirm = (s) => co.call(window, tr(String(s)));
  window.prompt = (s, d) => pr.call(window, tr(String(s)), d);
  const ft = CanvasRenderingContext2D.prototype.fillText, st = CanvasRenderingContext2D.prototype.strokeText;
  CanvasRenderingContext2D.prototype.fillText = function (t, ...r) { return ft.call(this, L.lang === 'es' ? t : tr(String(t)), ...r); };
  CanvasRenderingContext2D.prototype.strokeText = function (t, ...r) { return st.call(this, L.lang === 'es' ? t : tr(String(t)), ...r); };
  // Números: 1.234 en español, 1,234 en inglés
  const tl = Number.prototype.toLocaleString;
  Number.prototype.toLocaleString = function (loc, ...r) { return tl.call(this, L.lang === 'en' && loc === 'es' ? 'en-US' : loc, ...r); };

  L.poner = function (lang, sinGuardar) {
    if (lang !== 'es' && lang !== 'en') return;
    if (lang === L.lang && !sinGuardar) return;
    L.lang = lang; cache.clear();
    if (!sinGuardar) V3.Pref.pon(CLAVE, lang);
    document.documentElement.lang = lang;
    if (lang === 'en') { if (!sub && !exacto.size) compila(); recorre(document.documentElement); observa(); document.title = tr(document.title); }
    else { if (obs) { obs.disconnect(); obs = null; } restaura(); document.title = 'Valletrópolis'; }
    L.pinta();
    window.dispatchEvent(new CustomEvent('idioma', { detail: lang }));
  };
  L.alternar = () => L.poner(L.lang === 'en' ? 'es' : 'en');
  // Botón pequeño en la pantalla de inicio (dentro del juego se cambia en Menú → Idioma)
  L.pinta = function () {
    let b = document.getElementById('idiomaBtn');
    if (!b) {
      b = document.createElement('button'); b.id = 'idiomaBtn'; b.setAttribute('data-noi18n', '1'); b.type = 'button';
      b.style.cssText = 'position:fixed;right:10px;bottom:10px;z-index:99999;padding:6px 12px;border-radius:14px;border:1px solid rgba(255,255,255,.35);background:rgba(10,31,32,.82);color:#fff;font:600 13px system-ui,sans-serif;cursor:pointer;display:none';
      b.onclick = () => L.alternar(); document.body.appendChild(b);
      setInterval(() => { b.style.display = document.getElementById('bNueva') && document.getElementById('bNueva').offsetParent ? '' : 'none'; }, 400);
    }
    b.textContent = '🌐 ' + (L.lang === 'en' ? 'English · Español' : 'Español · English');
  };

  const guardado = V3.Pref.lee(CLAVE, null), url = /[?&]lang=(en|es)\b/.exec(location.search);
  const inicio = () => { L.poner(url ? url[1] : guardado || 'es', true); };
  if (document.body) inicio(); else document.addEventListener('DOMContentLoaded', inicio);
  V3.Idioma = L;
})();
