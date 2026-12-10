# Guía de pruebas en dispositivo real y contra la web publicada

> Para hacerlo todo en una tarde, con tiempos y hojas de apuntes: [`TARDE_DE_PRUEBAS.md`](TARDE_DE_PRUEBAS.md). (tareas 6-01, 6-02, 6-03, 6-04 y 6-07)

## 6-01 · `qa-completo.html` en cada dispositivo
1. Publica la versión nueva en GitHub Pages (con `qa-completo.html` junto a `index.html`).
2. En cada dispositivo abre `https://juanjo1985-afk.github.io/byte-ia/qa-completo.html` y pulsa «Empezar». Tarda unos 50 segundos.
3. Marca la lista de comprobaciones a mano que aparece al final.
4. Copia el informe y guárdalo con el nombre del dispositivo.
5. Dispositivos: iPhone con Safari y con Chrome, Huawei Mate 9 (antes, abre `herramientas/medir-dispositivo.html` para confirmar su tamaño real), y una tableta.
6. Un resultado correcto no tiene ningún FALLA. Cualquier FALLA o AVISO nuevo se manda para revisarlo.

## 6-07 · QA completo contra la web publicada, con capturas
```
python pruebas/qa_chrome_debug.py --cdp http://localhost:9222 --url https://juanjo1985-afk.github.io/byte-ia/ --capturas pruebas/salida/capturas --jugado
```
Comprueba especialmente: **V-03** (ninguna petición a otros dominios) y **C-04** (`docente/corregir.html` devuelve error). Si V-03 falla, aparece el dominio.

## 6-02 · Lector de pantalla y teclado
Prueba con NVDA (Windows), VoiceOver (iPhone y Mac) y, si puedes, TalkBack (Android). Recorre estas pantallas y anota lo que ocurre:
- [ ] Pantalla de perfiles: se anuncian los botones y el campo del apodo.
- [ ] Mapa: se anuncian las etapas y la misión recomendada; el índice de «Más caminos» funciona.
- [ ] Una misión de tarjetas y una de elección: se oye la consigna, las opciones y si has acertado.
- [ ] «Quiero saber más» se abre y se cierra, y se oye su contenido.
- [ ] Los retos opcionales (misiones 22 y 27): se oye el cuadro de texto y la lista.
- [ ] El chat: se anuncia cada mensaje nuevo.
- [ ] Un examen de bloque: se anuncia cada pregunta y se pueden marcar las opciones.
- [ ] Con solo teclado (Tab, Mayús+Tab, Intro, Espacio, Esc): el foco se ve, no se queda atrapado y los diálogos se cierran con Esc.
- [ ] Con «Menos movimiento» activado desde Ajustes: no hay animaciones ni confeti.

## 6-03 · Chat con teclado real
Con el teclado abierto en un móvil real, comprueba que el campo de escribir y «Enviar» se ven completos en el chat. Con la pantalla horizontal también. Anota el modelo del móvil.

## 6-04 · Verificar en vivo
Juega al menos 10 misiones de verdad (sin forzar el progreso) y anota si la cabecera, los contadores y el mapa cuadran. Anota además cualquier captura que te parezca rara.

## Hoja de registro
| Fecha | Dispositivo y navegador | Prueba | Resultado | Notas |
| --- | --- | --- | --- | --- |
