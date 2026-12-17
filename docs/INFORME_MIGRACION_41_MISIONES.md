# Migración JSON — 41 misiones

## Resultado

- 41 archivos `datos/misiones/mision-XX.json`
- Índice actualizado con `tipoActividad` inferido de `registrarActividades`
- Teoría en **texto plano** extraída del HTML de `js_datos.js` (revisar redacción si pasa a ser la única fuente)

## Tipos de actividad

| Tipo | Cantidad (aprox.) |
|------|-------------------|
| elecciones | 15 |
| tarjetas | 13 |
| laboratorio | 9 |
| taller | 2 |
| caza | 1 |
| custom-mision-9 | 1 |

## Runtime

Sigue siendo `js_datos.js` + motores. El JSON es la capa de datos paralela completa para metadatos y teoría.

## Siguiente

Pintar teoría desde JSON o sustituir campos de `listaMisiones` en carga.
