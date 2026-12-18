# Módulos del motor Byte (familia AI y otros)

| Id | Familia | Rol |
|----|---------|-----|
| **`ai-criterio`** | **AI** | Itinerario principal (42 misiones) |
| **`ai-herramientas`** | **AI** | Familias de herramientas, laboratorio, 5 preguntas (pestaña Herramientas de Byte) |

## Convención

- Prefijo **`ai-`** y `familia: "AI"` → inteligencia artificial
- Otros temarios → **sin** prefijo `ai-`

## Integración de ai-herramientas

Pestaña **Familias AI** en la ventana Herramientas de Byte.  
Conceptos estables aquí; marcas y edades en misión 10 (Explora).

## `modulos/` es producto (caso 26, 18 dic 2026)

Esta carpeta forma parte del producto publicado: `construir_dist.py`
copia sus JSON/MD (sin README internos) a `dist-publico/` y la web los
usa como fuente de misiones. No es material interno ni sobra; quitarla
rompería la web. Las materias nuevas de alumnado van en
`contenido/materias/` (ver `docs/guia/materias.md`), no aquí.
