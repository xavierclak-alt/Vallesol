# Valletrópolis en Android
Contenido: index.html (juego completo), manifest.webmanifest, sw.js, iconos.
1. Sube esta carpeta a cualquier hosting HTTPS (GitHub Pages, Netlify...).
2. En Chrome Android abre la página -> menú ⋮ -> "Instalar aplicación". Queda como app a pantalla completa y funciona sin conexión.
3. Para un .apk: pega la URL en pwabuilder.com -> Android.
Controles: 1 dedo = herramienta (o mover mapa sin herramienta); 2 dedos = pellizcar (zoom), girar y arrastrar. Botones a la derecha: ↩ quitar punto/deshacer, ✓ terminar trazo, ✕ soltar herramienta, inclinar, girar, pantalla completa.

## APK
`apk-fuente/construir.sh` empaqueta el `index.html` publicado en un WebView (funciona sin conexión y se actualiza solo). La app es `com.valletropolis.game`; la anterior, `com.vallesol.game`, llevaba otra clave y queda como app aparte.
La clave de firma está en `~/.local/share/valletropolis` y no va en el repositorio: sin ella no se puede actualizar la app instalada. Exportar una partida guarda el .json en `Android/data/com.valletropolis.game/files/`.
