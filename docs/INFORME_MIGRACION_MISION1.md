# Migración misión 1 → JSON

## Hecho

- `mision-01.json` con teoría estructurada, actividad tipo `tarjetas` y metadatos.
- Índice marca misión 1 como `contenido-estructurado`.
- `ByteCargadorModulo.aplicarIndiceSobreLista` / `intentarAplicarIndiceAiCriterio`.
- Hook en arranque (eventos) para aplicar el índice si hay HTTP.
- `construir_dist.py` puede copiar `modulos/**/*.json` al dist público.

## Runtime

La explicación HTML de la misión 1 **sigue** saliendo de `js_datos.js`.
El JSON es la fuente editable; el siguiente paso de UI es pintar teoría desde JSON.

## Probar

```bash
python3 herramientas/ensamblar.py --publico
python3 herramientas/construir_dist.py
# servir dist-publico por HTTP y mirar en consola que el fetch del índice no falle
```
