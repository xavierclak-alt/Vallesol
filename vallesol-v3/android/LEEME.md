# Vallesol en Android
Contenido: index.html (juego completo), manifest.webmanifest, sw.js, iconos.
1. Sube esta carpeta a cualquier hosting HTTPS (GitHub Pages, Netlify...).
2. En Chrome Android abre la página -> menú ⋮ -> "Instalar aplicación". Queda como app a pantalla completa y funciona sin conexión.
3. Para un .apk: pega la URL en pwabuilder.com -> Android.
Controles: 1 dedo = herramienta (o mover mapa sin herramienta); 2 dedos = pellizcar (zoom), girar y arrastrar. Botones a la derecha: ↩ quitar punto/deshacer, ✓ terminar trazo, ✕ soltar herramienta, inclinar, girar, pantalla completa.

## APK (sin servidor)
`vallesol.apk` es el juego empaquetado en un WebView, con el HTML dentro (funciona sin conexión), firmado con clave de depuración. Instalar: copiar al móvil, abrirlo y permitir "instalar apps desconocidas". Exportar partida guarda el .json en Android/data/com.vallesol.game/files/. Fuente y script en apk-fuente/ (la misma clave sirve para actualizar encima).
