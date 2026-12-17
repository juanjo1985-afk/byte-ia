# QA automatizado dirigido por los JSON

`python3 pruebas/prueba_json_navegador.py [--sin-capturas] [--misiones 1,5,24]` (requiere `python3 herramientas/ensamblar.py --publico` y Playwright).

Para **cada** `mision-XX.json` (la lista sale de `indice.json`, no hay nada escrito a mano):

| Comprobación | Fuente en el JSON |
|---|---|
| título de la página | `titulo` |
| resumen en el mapa | `resumen` |
| título e introducción de la actividad | `tituloActividad`, `introduccionActividad` |
| ninguna palabra de la teoría falta en pantalla | `teoria.textoPlano` |
| imagen con su texto alternativo | `imagen.textoAlternativo` |
| actividad con respuestas correctas e incorrectas / zonas de error | `tipoActividad` |
| partida automática con las respuestas correctas hasta completar la misión | marcas `data-correcta` / `data-error` de la web, y el flujo de laboratorios, talleres y misión 9 |
| sin errores de página | — |

Resultado histórico de su primera ronda: 321 comprobaciones, 0 fallos (41 misiones). Última cifra registrada: 365/365 el 17 dic 2026 en la ronda v4 (evidencia previa; ver `docs/EVIDENCIA_QA_2026-12-17.md`). Comprobado que detecta cambios: alterar un título o la teoría de un JSON hace fallar la misión.

**Capturas:** `pruebas/salida/capturas/` (móvil y portátil antes de jugar, móvil después) e `indice.html`. En el CI se suben como artefacto `capturas-qa`. En las capturas de página completa de móvil, la barra superior fija aparece a mitad de imagen: es un efecto de la captura, no un fallo.

**Límites:** el jugador automático usa las marcas de prueba de la web; los laboratorios se juegan probando conclusiones hasta acertar (no verifica cuál es la correcta). No sustituye la revisión pedagógica ni las pruebas con lector de pantalla y dispositivos reales. La suite antigua (zip original) queda desfasada: asume 14 misiones.
