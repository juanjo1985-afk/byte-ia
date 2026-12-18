# Guion humano de lector de pantalla (NVDA / VoiceOver)

Auditoría de fases 0-7, caso 13. **Esto es un guion para una persona, no
una prueba ejecutada**: hasta que alguien lo recorra con NVDA (Windows) o
VoiceOver (iPhone/iPad/Mac) y lo firme, no se declara conformidad WCAG.
La asunción sin prueba física de Juanjo (17 dic 2026) sigue registrada.

## Preparación

- NVDA + Chrome/Edge en Windows, o VoiceOver + Safari en iPhone.
- Web publicada o `index.html` local, castellano (el catalán está
  desactivado hasta su revisión; repetir en catalán al reactivarlo).
- Anotar por paso: OK / problema (qué se oye, qué se esperaba).

## Recorrido

1. **Perfiles**: al cargar se anuncia el título «Elige tu perfil»; el enlace
   de salto lleva al contenido; crear un perfil con nombre vacío anuncia el
   error y el foco vuelve al campo; con nombre válido se entra al mapa.
2. **Mapa**: se anuncia el progreso (estrellas/nivel), las etapas y cada
   misión con su estado (bloqueada, disponible, completada); el examen de
   bloque ya hecho hoy se anuncia como hecho, no como botón.
3. **Misión 1**: título, teoría por encabezados sin saltos, actividad
   completable solo con lector (opciones, acierto/error anunciados),
   estrellas al terminar y vuelta al mapa.
4. **Chat de Byte**: abrir, escribir (contador de caracteres), enviar,
   respuesta anunciada por la región en vivo, Escape cierra y el foco
   vuelve al orbe.
5. **Diálogos**: ajustes, glosario, privacidad, familias, herramientas y
   avatar se anuncian como diálogo con título; Escape cierra cada uno y el
   foco no se pierde.
6. **Examen de bloque y examen final**: preguntas, opciones y resultado se
   leen en orden; cambiar de idioma con respuestas marcadas avisa antes.
7. **Diploma**: nombre, estrellas y fecha se leen; imprimir no es parte
   del guion.
8. **Ajustes**: texto cómodo y menos movimiento se activan y se anuncian;
   guardar muestra «Guardando…» y la confirmación de Byte.

## Cierre

Registrar fecha, persona, lector y versión, dispositivo, pasos con
problema y severidad. Solo con ese registro firmado se actualiza el
estado de accesibilidad; los fallos se convierten en casos nuevos.
