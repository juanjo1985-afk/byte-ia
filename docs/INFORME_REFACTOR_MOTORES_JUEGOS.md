# Informe — Extracción js_motores_juegos.js

## Qué se ha hecho

- Nuevo archivo `fuente/js/js_motores_juegos.js` (~980 líneas) con:
  - `pintarMiniPregunta`, `pintarRetoAplicado`
  - `crearJuegoDeTarjetas` (+ zona aprendizaje / semáforo)
  - `crearJuegoDeElecciones`
  - `crearTallerDeInstrucciones` (+ ayudas de resultado)
  - `crearJuegoDeCaza`, `crearLaboratorio`
- `js_motores.js` queda en ~890 líneas: botones finales, misión 9, mapa IA, vistas y `registrarActividades`.
- Plantilla: orden `ui_comun` → `motores_juegos` → `motores`.

## Qué no cambia

- Comportamiento de las misiones (mismas funciones globales).
- Datos en `js_datos.js`.
- Claves de almacenamiento.

## Pruebas

- Ensamblado index OK.
- Juego real de misiones: pendiente en navegador del autor.
