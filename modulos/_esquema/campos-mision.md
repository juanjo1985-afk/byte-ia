# Contrato de datos que consume el motor

## Módulo
- id, nombre, totalMisiones, estrellasPorMision
- etapas[], misiones[], glosario[]
- examenes?, diploma?, claveAlmacen, meta.nombreGuia

## Misión
- numero, etapa, titulo, resumen, icono, explicacion
- tituloActividad, introduccionActividad, insignia?
- Resto de campos de actividad según el tipo que ya entiende js_motores.js

No hardcodear en el motor `if (numero === 21)` ligado a un solo temario.
