# Informe — Refactorización bloque 2

## A. Resumen ejecutivo

Se ha **adoptado** el helper `crearMensajeDeRetroalimentacion` en el módulo Familias AI y en la UI de herramientas, reduciendo clases CSS repetidas a una sola API. Se han aclarado comentarios de responsabilidad en `js_herramientas_logica.js` y el chat. Sin cambios de comportamiento educativo ni de almacenamiento.

## B. Cambios

### Nomenclatura
- Sin renames agresivos: `js_herramientas_logica.js` y `js_chat.js` ya estaban mayoritariamente en español.

### Funciones
- Sustitución mecánica de `crearNodo(..., 'retroalimentacion-bien|mal', ...)` por `crearMensajeDeRetroalimentacion(texto, esCorrecto)`.

### Organización
- Misma estructura de archivos; mejor uso de `js_ui_comun.js`.

### Comentarios
- Cabecera de lógica de herramientas: deja claro “sin DOM”.
- Chat: enfatiza “sin modelo de IA; reglas”.

## C. Helpers usados (no nuevos)

`crearMensajeDeRetroalimentacion` — integrado en llamadas existentes del lab AI y herramientas.

## D. Archivos modificados

| Archivo | Cambio |
|---------|--------|
| `js_modulo_ai_herramientas.js` | Feedback unificado + comentario de estado |
| `js_herramientas.js` | Feedback unificado donde aplicaba |
| `js_herramientas_logica.js` | Cabecera de responsabilidad |
| `js_chat.js` | Cabecera aclaratoria |
| `DOCUMENTACION_TECNICA.md` | Historial bloque 2 |
| `docs/INFORME_REFACTOR_BLOQUE2.md` | Este informe |

## E. Pruebas

| Prueba | Resultado |
|--------|-----------|
| Ensamblado index | Ver sección siguiente del empaquetado |
| Suite completa pruebas/ | No ejecutada en este entorno |

## F. Problemas

- `examen_logica.js` sigue con `crearNodo` propio (bloque futuro).
- No se han tocado IDs de categorías de ayuda del chat (`peligro`, etc.) para no romper reglas.

## G. Mejoras pendientes

| Prioridad | Ítem |
|-----------|------|
| Alta | Bloque 3: `js_almacen.js` / navegación (documentar claves; renames internos seguros) |
| Media | Usar `crearTarjetaInformativa` en más sitios del lab AI |
| Media | Unificar helpers del examen |
| Baja | Partir `js_motores.js` |

## H. Riesgos

Bajos: misma salida DOM, misma API pública de pestañas.

## I. Resultado bloque 2

- Refactor integral: **no**
- Uso real de helpers del bloque 1: **sí**
- Funcionalidad conservada por diseño: **sí**
- Pruebas completas: **no verificadas aquí**
