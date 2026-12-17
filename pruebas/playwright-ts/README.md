# QA Playwright TypeScript — Byte IA Academy v5

Proyecto de pruebas en navegador real (Playwright Test, TypeScript) construido
desde el entregable «QA Automation + UX/UI Playwright v5» y completado contra el
código real de la v5 (el PDF traía partes truncadas y selectores supuestos).

## Qué cubre

- **42 misiones × castellano/catalán × 6 viewports** (Full HD, portátil,
  iPad Pro, iPad Mini, iPhone 15, Pixel 7): título en el idioma, captura,
  feedback de error cuando la actividad tiene respuesta incorrecta pulsable
  (si no, queda registrado «no aplica», sin inventar), aciertos hasta
  completar la misión y captura del estado final. Las respuestas salen del
  JSON de contenido, como en `pruebas/comun_navegador.py`.
- **Pantallas y diálogos reales**: mapa, perfiles, diploma, examen de bloque,
  reto, modo rápido, chat (con mensaje enviado), ajustes, avatar, glosario,
  privacidad, familias, compartir, aviso de salida, vídeo, herramientas con
  sus 7 pestañas, examen final y materia de prueba.
- **Formularios**: crear perfil vacío y válido por la interfaz, selector de
  idioma con persistencia tras recargar, casillas de ajustes, búsqueda en el
  glosario, detector de datos personales y examen final respondiendo.
- **Errores locales y de red**: almacenamiento corrupto, cuota denegada al
  guardar, sin síntesis de voz, diccionario catalán caído (la página se ve en
  castellano, no en blanco) e imagen de misión abortada (ilustración de
  respaldo).
- **En cada captura**: sin desborde horizontal, sin imágenes rotas visibles,
  sin claves crudas, sin errores de página ni de consola y sin peticiones
  externas (salvo el 404 conocido y documentado de las imágenes opcionales
  del docente `imagenes/*.png`).
- **axe** en pantallas clave y misiones 1, 5 y 42: se exige cero violaciones
  serias o críticas; las demás quedan registradas en el manifiesto.
- **Manifiesto y auditoría**: cada captura queda en
  `artifacts/screenshots/<viewport>/<idioma>/<rol>/` con su registro en
  `artifacts/screenshots-manifest.json`; `npm run screenshots:audit` fusiona,
  genera `artifacts/matriz-resultados.csv` y falla si falta cualquier
  combinación pantalla × idioma × viewport o feedback de misión.

## Cómo ejecutarlo

```bash
cd pruebas/playwright-ts
npm install
npx playwright install chromium firefox webkit   # si faltan navegadores
npm test                                          # reconstruye dist-publico y lo sirve en 127.0.0.1:4173
npm run screenshots:audit
```

Filtros para depurar: `QA_IDIOMAS=es QA_MISIONES=1,5 npx playwright test tests/misiones.spec.ts --project=mobile-pixel-7`.

## Límites honestos

- Los viewports iPad/iPhone se emulan con Chromium (tamaño, táctil y agente
  de usuario del dispositivo): WebKit no arranca en este entorno por falta de
  `libgstreamer` del sistema. La matriz 336 sí probó WebKit en iPhone.
- La emulación de dispositivos no equivale a dispositivos físicos ni a lector
  de pantalla: siguen pendientes humanos.
- Las capturas son de ventana, como en la matriz 336, no de página completa:
  en este entorno la página completa de 42 misiones × 2 idiomas × 6 viewports
  disparaba el tiempo de ejecución. El desborde y las imágenes rotas se
  comprueban sobre el DOM completo.
- El feedback de error no aplica a actividades sin respuesta incorrecta
  pulsable (tarjetas, laboratorio, caza…): se registra, no se simula.
- No hay backend: los «errores de API» del entregable se traducen a errores
  locales y de red reales de esta app estática.
