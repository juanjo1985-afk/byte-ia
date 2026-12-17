# Módulo `ai-criterio` (familia **AI**)

Temario de **inteligencia artificial** del motor Byte.

| Campo | Valor |
|-------|--------|
| Id | `ai-criterio` |
| Familia | `AI` |
| Misiones | 41 |
| Almacenamiento | `chispa-ia-perfiles-v3` (legacy; familia AI) |

## Carpetas

- `datos/` — punto de anclaje del temario (hoy el contenido vive en `fuente/js/js_datos.js`)
- `examenes/` — exámenes de bloque (hoy `fuente/js/js_datos_examenes.js`)
- `frases/` — frases de la guía (hoy `fuente/js/js_frases.js`)
- `diploma/` — textos de diploma del módulo AI

## Convención de nombres (familia AI)

Todo lo de este temario usa el prefijo o la familia **AI**:

- Id de módulo: `ai-criterio`
- Manifiesto: `modulos/ai-criterio/`
- Otros temarios AI futuros: `ai-prompts`, `ai-etica`, …
- Temarios de **otra** materia: **no** usarán el prefijo `ai-` (ej. `ciber-eso`, `media-eso`)

Así el motor distingue módulos por `modulo.id` y por `modulo.familia`.
