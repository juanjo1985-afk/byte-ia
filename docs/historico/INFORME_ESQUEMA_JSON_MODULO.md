# Informe — Esquema JSON del módulo ai-criterio

## Entregado

- Esquema formal JSON Schema
- `modulo.json`, etapas, índice de 41 misiones, 41 stubs, glosario-índice
- `mision-01.json` de ejemplo con contrato de actividad
- `ByteCargadorModulo` en el bundle (validar + fetch opcional)
- Manifest actualizado a rutas JSON

## No entregado (siguiente fase de migración)

- Portar teoría y actividades completas de las 41 misiones a JSON
- Hacer que `registrarActividades` lea solo JSON
- Empaquetar JSON dentro de `dist-publico` si se usa fetch en producción

## Uso del cargador

```js
ByteCargadorModulo.validarResumen(objeto);
ByteCargadorModulo.cargarModuloJson('modulos/ai-criterio/modulo.json'); // requiere HTTP
```
