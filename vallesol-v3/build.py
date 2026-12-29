#!/usr/bin/env python3
"""Arma vallesol-v3.html (un solo archivo) a partir de src/. Uso: python3 build.py [salida]"""
import pathlib, sys
raiz = pathlib.Path(__file__).resolve().parent
src = raiz / 'src'
ORDEN = ['util', 'iconos', 'materiales', 'estilos', 'vehiculos', 'cielo', 'agua', 'arboles', 'verdelugar', 'trazado', 'hidrologia', 'region', 'mundo', 'orillas', 'perfiles', 'traseras', 'pasos', 'puentes', 'calles', 'perfilvia', 'viasdibujo', 'viasformas', 'cruces', 'intercambios', 'manzanas', 'parcelario', 'suelos', 'edificios', 'cuadras', 'servicios', 'regional', 'tradiciones', 'mover', 'etapas', 'comercios', 'civicos', 'plazacultura', 'puertos', 'alcance', 'modulos', 'seguridad', 'parques', 'campus', 'animaciones', 'sentir', 'gente', 'obras', 'estaciones', 'accesos', 'transporte', 'flujo', 'corredores', 'fichacruce', 'trenpaso', 'lineas', 'subsuelo', 'vecinos', 'empaque', 'horizonte', 'regionvista', 'hitos', 'ambiente', 'parqueo', 'autos', 'guiados', 'leyes', 'crimen', 'muertes', 'industria', 'tratos', 'vecindad', 'calzada', 'elevados', 'comunica', 'plantas', 'distritos', 'desastres', 'invierno', 'calendario', 'reales', 'ciudadano', 'elecciones', 'manejo', 'piloto', 'foto', 'automatico', 'gobierno', 'sim', 'desbloqueo', 'premios', 'guias', 'incluidos', 'importados', 'ui', 'portadas', 'inicio', 'eventos', 'audio', 'tutorial', 'minis', 'nombres', 'graficos', 'fps', 'vistas', 'tablero', 'manzanasestilo', 'callelugar', 'muestras', 'techos', 'disenador', 'diseno', 'interfaz', 'actualizar', 'main']
plantilla = (src / 'index.html').read_text(encoding='utf-8') if (src / 'index.html').exists() else '<!doctype html><html><head><meta charset="utf-8"></head><body>{{CSS}}<script>{{THREE}}</script><script>{{JS}}</script></body></html>'
three = (src / 'three.bundle.js').read_text(encoding='utf-8').replace('</script', '<\\/script')
js = '\n'.join((src / f'{n}.js').read_text(encoding='utf-8') for n in ORDEN if (src / f'{n}.js').exists()).replace('</script', '<\\/script')
css = (src / 'estilo.css').read_text(encoding='utf-8') if (src / 'estilo.css').exists() else ''
html = plantilla.replace('{{CSS}}', css).replace('{{THREE}}', three).replace('{{JS}}', js)
out = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else raiz / 'vallesol-v3.html'
out.write_text(html, encoding='utf-8')
print('listo', out, round(len(html) / 1024), 'KB')
