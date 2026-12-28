# CLAUDE.md — Vallesol

## Qué es este proyecto
Constructor de ciudades 3D de aficionado en un único archivo (`index.html`) para navegador y Android, con `version.json` para comprobación de actualizaciones de la app y documentación en `wiki/`.

## Reglas de oro
- **Alcance estricto:** modifica solo el sistema o función solicitada (calles/carriles, zonificación, transporte, economía, estaciones, UI táctil). No reescribas bloques no relacionados ni cambies el formato monolítico salvo que se pida explícitamente.
- **Compatibilidad:** cuida el esquema de partidas guardadas cuando toques estados, y no rompas el contrato de `version.json` con la app Android.
- **Controles y plataformas:** mantén coherencia entre ratón, teclado y controles táctiles.
- **Seguridad en repo público:** nunca agregues claves, tokens, `.env` ni rutas locales de usuario.
- **Commits:** usar *Conventional Commits* (`feat:`, `fix:`, `refactor:`, `docs:`).

## Flujo de trabajo con Claude Code
1. En cambios medianos o grandes, pedir primero plan y secciones/funciones afectadas de `index.html`.
2. Hacer un cambio por sesión o rama y verificar en el navegador (consola sin errores, carga de escena, guardado/carga si aplica).
3. Al cerrar un hito de Android, revisar si corresponde actualizar `version.json` o `wiki/Home.md`.
