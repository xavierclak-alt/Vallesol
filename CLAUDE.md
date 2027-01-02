# Valletrópolis (antes Vallesol)

Constructor de ciudades 3D en un solo HTML, en fase **Alpha**. Se juega en el navegador y en una app de Android.

## Trato con el usuario
- Responde en español, claro y sin tecnicismos: no es programador.
- Es una alpha: no conserves código viejo ni compatibilidad con versiones anteriores.
- Commit, push y publicación solo cuando lo pida. No pongas datos personales en el repositorio, que es público.

## Dónde está cada cosa
- `vallesol-v3/src/`: el código. Un módulo nuevo se añade a `ORDEN` en `vallesol-v3/build.py`.
- El juego compilado (`index.html`), `version.json` (`{"v": minutos desde 1970}`), `musica/` y `ciudades/` YA NO están en este repositorio público: no se publican aquí. Se publican en Firebase Hosting (proyecto valletropolis); la app mira `version.json` solo cuando el jugador toca «Actualizar la app» (`actualizar.js`, `Main.java`).
- Las canciones van en `musica/` (fuera de este repositorio). `vallesol-v3/recursos/`: grabaciones y dibujo de humo que `build.py` mete en el HTML, con `CREDITOS.md`; solo material CC0.
- Idiomas: el código está en español y el inglés es el diccionario `vallesol-v3/i18n/en.json` (módulo `idioma.js`). Todo texto nuevo que se vea en pantalla debe añadirse ahí (clave = texto en español; `{0}`, `{1}` = partes que cambian). Prueba: `node vallesol-v3/pruebas/idioma.js salida.html`.
- `wiki/`: la guía del juego; actualízala con cada función nueva, y `wiki/Novedades.md`.
- `vallesol-v3/logos/`: propuestas de logo; el elegido es el C (señal), usado en portada, favicon, iconos web y app de Android.

## Compilar, probar y publicar
1. `python3 vallesol-v3/build.py salida.html`
2. Pruebas (necesitan `deno` y `/usr/bin/chromium`; las fotos caen en la carpeta actual, usa una temporal):
   - `deno run -A .../pruebas/navegador/interfaz.js /ruta/salida.html 9601 1280 800 "" ""` (teléfono: `390 844 "" 1`). Debe decir `ERRORES 0`.
   - `deno run -A .../pruebas/navegador/correr.js /ruta/salida.html 9602 1280 800 europa "" barrio.js` arma un barrio del lugar indicado; `cruces.js` prueba la ficha de cruces. `servicios.js` coloca policía y bomberos y mide cobertura, incendios y choques; `rendimiento.js` mide los milisegundos por cuadro; `sonido.js` comprueba las grabaciones y la música; `efectos.js` fotografía incendio, lluvia y tornado.
   - Prueba siempre en tamaño de tablet y de teléfono, y en los 4 diseños (`noche`, `papel`, `lateral`, `tablero`).
3. Publicar: NO subas el juego compilado a este repositorio público; se sube a Firebase Hosting. Pendiente: APK nuevo que busque ahí las actualizaciones.

## No cambiar
Los nombres internos `vallesol` (`window.vallesol`, bases `vallesol3` y `vallesol3-modelos`, `vallesolRegion`) y la dirección web: de ellos dependen las partidas guardadas y la actualización de la app.

## Android
`vallesol-v3/android/apk-fuente/construir.sh salida.apk`. App `com.valletropolis.game`. La clave está solo en la computadora del usuario (`~/.local/share/valletropolis`), nunca en el repositorio. La app vieja `com.vallesol.game` tiene otra clave, que no está en esa computadora: no desinstalarla, porque borraría sus ciudades.

## Pendiente
- Pasar las ciudades de la app vieja a la nueva: exportar .json en la vieja, copiarlos a Descargas e importarlos.
- «Ciudades inspiradas»: sustituir las ciudades reales (carpeta `ciudades/`, ya fuera de este repo) por otras ligeras con nombre inventado. Preguntar antes de borrar las reales.
- Triángulos negros en el techo de algunos edificios de Europa occidental, vistos en una prueba; sin investigar.
