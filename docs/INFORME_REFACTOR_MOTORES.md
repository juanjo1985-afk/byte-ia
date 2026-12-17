# Informe — Bloque js_motores

## A. Resumen

Mejoras **conservadoras** en el motor de misiones: documentación interna, dependencia explícita de `js_ui_comun`, y navegación de fin de misión con `crearBoton`. **No** se ha dividido el archivo ni tocado la lógica de las 41 misiones.

## B. Cambios

1. Cabecera con mapa del archivo y dependencias.
2. `plantilla.html`: `js_ui_comun.js` **antes** de `js_motores.js`.
3. `crearBotonesDeNavegacion` usa `crearBoton` + `data-accion` (eventos sin cambio de contrato).
4. Sección 17 en `DOCUMENTACION_TECNICA.md`.

## C. Qué no se ha hecho (a propósito)

- Partir `js_motores.js` en varios archivos (alto riesgo, bajo beneficio inmediato).
- Sustituir todos los `innerHTML` de plantillas fijas (cadenas del propio código).
- Renombrar `reiniciadoresMision` o fábricas `crearJuegoDe*`.

## D. Pruebas

- Ensamblado index: ver empaquetado.
- Jugar misiones 1–2 y fin de misión en navegador: **no** ejecutado aquí.

## E. Siguiente paso posible

Extraer solo fábricas genéricas (`crearJuegoDeTarjetas`, etc.) a `js_motores_juegos.js` manteniendo `registrarActividades` en el archivo principal — en otra sesión con pruebas de misiones.
