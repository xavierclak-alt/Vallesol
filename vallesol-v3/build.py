#!/usr/bin/env python3
"""Arma vallesol-v3.html (un solo archivo) a partir de src/. Uso: python3 build.py [salida]"""
import pathlib, sys
raiz = pathlib.Path(__file__).resolve().parent
src = raiz / 'src'
ORDEN = ['util', 'entrada', 'guardado', 'pref', 'idioma', 'iconos', 'materiales', 'estilos', 'vehiculos', 'cielo', 'agua', 'arboles', 'propsdatos', 'props', 'juegosmecanicos', 'verdelugar', 'trazado', 'hidrologia', 'region', 'mundo', 'orillas', 'perfiles', 'traseras', 'pasos', 'estructura', 'puentes', 'calles', 'perfilvia', 'viasdibujo', 'viasformas', 'cruces', 'intercambios', 'manzanas', 'parcelario', 'suelos', 'edificios', 'cuadras', 'sitio', 'servicios', 'regional', 'tradiciones', 'mover', 'etapas', 'comercios', 'civicos', 'plazacultura', 'puertos', 'alcance', 'modulos', 'seguridad', 'parquesobjetos', 'parques', 'campus', 'animaciones', 'particulas', 'usos', 'agenda', 'animales_modelos', 'animales', 'sentir', 'sinhogar', 'gente_modelos', 'gente', 'obras', 'disenos', 'estaciones', 'accesos', 'transporte', 'flujo', 'corredores', 'fichacruce', 'trenpaso', 'lineas', 'subsuelo', 'vecinos', 'conexion', 'empaque', 'horizonte', 'regionvista', 'hitos', 'ambiente', 'parqueo', 'autos', 'iatrafico', 'guiados', 'leyes', 'crimen', 'muertes', 'industria', 'tratos', 'vecindad', 'calzada', 'elevados', 'comunica', 'plantas', 'distritos', 'desastres', 'invierno', 'calendario', 'reales', 'ciudadano', 'elecciones', 'civico', 'manejo', 'piloto', 'foto', 'automatico', 'gobierno', 'publicidad', 'sim', 'desbloqueo', 'premios', 'guias', 'landmarks', 'incluidos', 'importados', 'ui', 'portadas', 'inicio', 'eventos', 'audio', 'tutorial', 'minis', 'nombres', 'seguro', 'graficos', 'fps', 'vistas', 'tablero', 'manzanasestilo', 'callelugar', 'muestras', 'techos', 'disenador', 'diseno', 'interfaz', 'actualizar', 'creditos', 'main']
plantilla = (src / 'index.html').read_text(encoding='utf-8') if (src / 'index.html').exists() else '<!doctype html><html><head><meta charset="utf-8"></head><body>{{CSS}}<script>{{THREE}}</script><script>{{JS}}</script></body></html>'
three = (src / 'three.bundle.js').read_text(encoding='utf-8').replace('</script', '<\\/script')
js = '\n'.join((src / f'{n}.js').read_text(encoding='utf-8') for n in ORDEN if (src / f'{n}.js').exists()).replace('</script', '<\\/script')
# grabaciones y dibujo de humo, dentro del propio HTML
import base64, json, re
rec = raiz / 'recursos'; b64 = lambda p: base64.b64encode(p.read_bytes()).decode()
# perfil: --perfil apk reduce los sonidos (mono, 48 kb/s); pc los deja como están
import subprocess, tempfile
perfil = sys.argv[sys.argv.index('--perfil') + 1] if '--perfil' in sys.argv else 'pc'
def sonido(p):
    if perfil != 'apk': return b64(p)
    with tempfile.TemporaryDirectory() as d:
        o = pathlib.Path(d) / 'x.mp3'; subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-ac', '1', '-b:a', '48k', str(o)], check=True)
        return b64(o) if o.stat().st_size < p.stat().st_size else b64(p)
REC = {'humo': 'data:image/webp;base64,' + b64(rec / 'humo.webp'), 'son': {p.stem: sonido(p) for p in sorted((rec / 'sonidos').glob('*.mp3'))}, 'largo': json.loads((rec / 'sonidos' / 'largo.json').read_text()),
       'cred': [re.findall(r'^\| ([^|]+) \| \[([^\]]+)\]\(([^)]+)\) \| ([^|]+) \|$', t, re.M) for t in (rec / 'CREDITOS.md').read_text(encoding='utf-8').split('\n## ')[1:3]]}
js = js.replace('/*{{I18N}}*/ {}', (raiz / 'i18n' / 'en.json').read_text(encoding='utf-8'), 1)
js = js.replace("/*{{RECURSOS}}*/", 'V3.REC = ' + json.dumps(REC, separators=(',', ':')) + ';', 1); assert 'V3.REC = {' in js
css = (src / 'estilo.css').read_text(encoding='utf-8') if (src / 'estilo.css').exists() else ''
html = plantilla.replace('{{CSS}}', css).replace('{{THREE}}', three).replace('{{JS}}', js)
args = [a for i, a in enumerate(sys.argv[1:], 1) if a not in ('--perfil', '--puerta') and sys.argv[i - 1] != '--perfil']
out = pathlib.Path(args[0]) if args else raiz / 'vallesol-v3.html'
out.write_text(html, encoding='utf-8')
print('listo', out, round(len(html) / 1024), 'KB')
# --puerta: pasa pruebas/puerta.js (números finitos, sin cruces duplicados, sin referencias rotas); si falla, borra la salida y termina con error
if '--puerta' in sys.argv:
    r = subprocess.run(['node', str(raiz / 'pruebas' / 'puerta.js'), str(out.resolve())])
    if r.returncode:
        out.unlink(); sys.exit('PUERTA FALLA: no se entrega el HTML')
