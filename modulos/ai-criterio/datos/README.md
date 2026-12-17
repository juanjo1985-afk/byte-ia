# Datos JSON — módulo ai-criterio

## Estado

| Recurso | Estado |
|---------|--------|
| `etapas.json` | Completo (15 etapas) |
| `misiones/indice.json` | Completo (41 resúmenes) |
| `misiones/mision-XX.json` | Esqueleto (detalle aún en `js_datos.js`) |
| `glosario-indice.json` | Términos y alias |
| Runtime en el navegador | Sigue siendo `fuente/js/js_datos.js` |

## Migración

1. Rellenar `mision-XX.json` con teoría + `actividad` según el esquema.
2. Apuntar `tipoActividad` a una fábrica (`tarjetas`, `elecciones`, `taller`, …).
3. Cuando una misión esté completa en JSON, el cargador podrá preferirla (modo híbrido).

## Esquema

Ver `../esquemas/modulo-conocimiento.schema.json`.
