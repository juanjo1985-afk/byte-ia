# Revisión de innerHTML (tarea 10) — 14 dic 2026

**Alcance:** las 73 asignaciones a `innerHTML` / `insertAdjacentHTML` de `fuente/js/` (excluidas las que vacían con `''`). Revisión estática por una IA, más una prueba dinámica; **no sustituye** una revisión de seguridad humana.

## Resultado

- **XSS confirmado: ninguno.** No hay que elevar la tarea 10 a P0.
- Las plantillas con `innerHTML` mezclan solo texto de los propios datos del proyecto (`js_datos.js`), números y SVG generados por `avatarSvg()`.
- Los datos que puede escribir o importar la persona (nombre del perfil, nombre del diploma, texto del chat, campos del examen) se pintan con `textContent` o con elementos creados por DOM.
- Lo que llega de `localStorage` o de archivos importados se normaliza antes de usarse (`normalizarPerfil`: números acotados con `acotarEntero`, avatar resuelto contra la lista de partes, nombre recortado a 20 caracteres).

## Pruebas

- `pruebas/prueba_innerhtml.py`: guarda estática; falla si una asignación de HTML mezcla `perfil.nombre`, `nombreDiploma`, `.value`, campos de formulario, etc. sin escapado (la ejecuta el flujo de publicación).
- Prueba dinámica manual: perfil guardado con `<img src=x onerror=…>` y `<svg onload=…>` en nombre, avatar y nombre del diploma, y `recordRapido` como cadena HTML. Se cargaron perfiles, mapa y modo rápido: el código no se ejecutó y no hubo errores de página.

## Límites

- La guarda es por patrones: no ve datos que lleguen por una variable con otro nombre.
- No se han revisado a mano las plantillas largas de `js_motores_juegos.js` línea a línea; solo se ha comprobado que ninguna interpola las fuentes anteriores.
- Una CSP con `script-src` sin `'unsafe-inline'` sería la defensa en profundidad real, pero exigiría mover los scripts en línea a archivos; queda como mejora futura (el proyecto es un único HTML autocontenido).

## Actualización 17 dic 2026 (Bloque 5, cambio #5, SEG4-01)

- Todo campo de texto del contenido que entra en una cadena `innerHTML` (título/resumen de misión, escena, tarjeta, opción, pista, etc.) pasa por `escaparHtml()` en `js_contenido.js`; el SVG legítimo del contenido (icono de misión, dibujo de escena) pasa por `svgSeguroContenido()`, lista blanca que retira guiones, objetos incrustados, enlaces y manejadores de eventos.
- La guarda `prueba_innerhtml.py` vigila ahora también esas interpolaciones de contenido, incluidas las cadenas construidas antes (`botonesHtml`, `html`, `celdas`).
- La teoría de misión sigue siendo HTML legítimo del propio contenido por diseño; no se escapa.
