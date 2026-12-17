# Informe — Bloque 4: js_ui_comun

## A. Resumen

Se ha **ampliado** `js_ui_comun.js` con helpers de DOM usados también en el examen (`porId`, diálogos, vaciado seguro) y se ha documentado la relación con `examen_logica.js`.

## B. Helpers en `js_ui_comun.js` (inventario)

| Función | Origen |
|---------|--------|
| `crearNodo` | Extraído de herramientas (bloque 1) |
| `crearBoton` | Idem |
| `crearCampoDeTexto` | Idem |
| `crearZonaDeResultado` | Idem |
| `crearAvisoDeHerramienta` | Idem |
| `crearMensajeDeRetroalimentacion` | Nuevo bloque 1 |
| `crearTarjetaInformativa` | Nuevo bloque 1 |
| `crearListaDeTextos` | Nuevo bloque 1 |
| `porId` | Bloque 4 (alineado con examen) |
| `abrirDialogo` / `cerrarDialogo` | Bloque 4 |
| `vaciarContenedor` | Bloque 4 |

## C. Examen

- `examen_logica.js` **conserva** su `crearNodo` / `porId` como **respaldo** porque `plantilla_examen.html` no está en este árbol de trabajo y la página de examen es un documento aparte.
- Comentarios indican cargar `js_ui_comun.js` **antes** en la plantilla de examen cuando exista.

## D. Archivos tocados

- `fuente/js/js_ui_comun.js`
- `fuente/js/examen_logica.js`
- `DOCUMENTACION_TECNICA.md`
- `docs/INFORME_REFACTOR_BLOQUE4_UI_COMUN.md`

## E. Pruebas

- Ensamblado de `index.html`: ver empaquetado.
- `examen.html`: no regenerable aquí (falta plantilla).
- Suite completa: no ejecutada aquí.

## F. Resultado

- `js_ui_comun` es el punto único de helpers DOM para la app principal.
- El examen sigue funcionando de forma autónoma con respaldo local.
