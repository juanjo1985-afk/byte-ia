# Pruebas

Hay cuatro capas: QA en navegador dirigido por los JSON, pruebas unitarias
con cobertura (Python y JS), la matriz multidispositivo de 328
combinaciones y los comprobadores de documentación del código.

> Regla de cifras (caso 18): cada resultado lleva comando, alcance y
> fecha. La evidencia fechada de la ronda Bloque 5 y Quick Wins está en
> [Evidencia QA 17 dic 2026](../EVIDENCIA_QA_2026-12-17.md); las cifras
> de esta guía son de la fecha que indica cada apartado y la matriz 336
> debe reejecutarse en el cierre v5. El informe
HTML que genera la integración continua (CI) se descarga desde GitHub
Actions, como se explica al final.

## QA con Playwright (navegador real)

Requiere ensamblar antes y tener Playwright instalado
(`pip install -r requisitos.txt` y `playwright install chromium`).

```bash
python3 herramientas/ensamblar.py --publico
python3 pruebas/prueba_json_navegador.py              # las 42 misiones
python3 pruebas/prueba_json_navegador.py --sin-capturas --misiones 1,5,24
```

Para cada misión comprueba, desde su JSON, el título, el resumen en el
mapa, la teoría completa en pantalla, la imagen con su texto alternativo y
una partida automática con las respuestas correctas hasta completar la
misión, sin errores de página. Resultado registrado en la fase final (16 dic 2026, noche): 365 comprobaciones,
0 fallos. Las capturas van a `pruebas/salida/capturas/` y en CI se suben
como artefacto `capturas-qa`. Detalle y límites en
[QA automatizado dirigido por los JSON](../QA_AUTOMATIZADO.md).

Otras pruebas de navegador y de contenido viven en `pruebas/prueba_*.py`
(idioma, seguridad del chat, CSP, publicación, contenido JSON, etc.) y se
ejecutan igual: `python3 pruebas/prueba_<nombre>.py`.

## Pruebas unitarias con cobertura

### Python: pytest sobre `herramientas/`

```bash
pip install -r requisitos-dev.txt
python -m pytest pruebas/unitarias/python --cov=herramientas \
    --cov-config=pruebas/unitarias/python/.coveragerc
```

Estado registrado tras la fase final (2026-12-16): **269 superadas, 0 xfail**, con **100 % de líneas y
ramas** en `herramientas/*.py` (ese es el alcance exacto del 100 %: no
incluye el arnés de `pruebas/` ni plantillas HTML/CSS). Sin red, sin
navegador y sin tocar archivos
reales del repo (todo lo que escribe usa carpetas temporales y dobles de
prueba).

### JavaScript: Vitest sobre `fuente/js/`

```bash
cd pruebas/unitarias/js
npm install
npm test              # solo pruebas
npm run test:cobertura  # pruebas + cobertura
```

Estado registrado tras la fase final (2026-12-16): **480/480**, con **100 % de líneas, sentencias,
funciones y ramas** sobre `fuente/js/*.js` más
`herramientas/inventario_logica.js` (alcance exacto; excluidos a propósito:
plantillas HTML/CSS, el arnés de pruebas y el script
`inventario_actividades.js`, cuya lógica pura sí entra). Vitest carga los scripts clásicos del motor tal cual,
sin tocar una línea de `fuente/js/`; la configuración y el porqué están
comentados en `pruebas/unitarias/js/vitest.config.js`.

### Documentación del código

Los comentarios y docstrings están completos (Python 395 definiciones en
`herramientas/` + `pruebas/`, JS 680 funciones con nombre en `fuente/js/`,
`herramientas/*.js` y el propio comprobador) y
hay comprobadores que lo vigilan:

```bash
python3 pruebas/comprobar_documentacion_codigo.py
node pruebas/unitarias/js/comprobar-documentacion.mjs
```

## Matriz de 336 combinaciones

**42 misiones × 2 idiomas (es, ca) × 4 perfiles = 336 combinaciones**,
ejecutadas con Playwright (`pruebas/prueba_matriz_328.py`): portátil
Chromium, Huawei Mate 9 aproximado, iPhone 14 en WebKit y tableta Galaxy
Tab 10" aproximada, con orientación alterna en móvil y tableta. Por
combinación verifica carga y navegación, título en el idioma, teoría,
ilustración de respaldo, actividad, error con retroalimentación, aciertos
hasta completar, progreso, recarga con persistencia, captura, consola sin
errores, red sin peticiones externas y sin desborde horizontal. Más flujos
extra por perfil e idioma (chat, diploma, avatar, cambio de idioma, examen,
JSON corrupto, almacenamiento corrupto) y humo de portátil en Firefox y
WebKit.

```bash
pip install -r requisitos.txt
python -m playwright install --with-deps chromium firefox webkit
python3 herramientas/ensamblar.py --publico
python3 pruebas/prueba_matriz_328.py                    # completa, ~15 min
python3 pruebas/prueba_matriz_328.py --perfiles iphone14 --misiones 1,9  # muestra
```

Resultado de la fase final de remediación (16 dic 2026, noche), con
capturas nuevas: **328/328 OK** en 1244 s, flujos extra 8/8 y humo
Firefox/WebKit 2/2. Análisis de imagen VIS-01 sobre las 336 capturas:
0 en blanco (mínimo 12167 bytes, desviación mínima
12.5, fracción casi blanca máxima
0.3909). Ejecuciones anteriores: 932 s y
1032 s, sobre código anterior.
En CI es flujo manual y nocturno programado
(`.github/workflows/matriz-336.yml`) porque dura unos 15 minutos.
Detalle en
[Resultados multidispositivo](../RESULTADOS_MULTIDISPOSITIVO.md).

La emulación no equivale a dispositivo físico: el responsable asumió
publicar sin prueba con lector de pantalla ni dispositivos físicos y no
se declara conformidad WCAG (ver
[Pendientes humanos](pendientes-humanos.md)).

## Informe HTML de la CI: dónde descargarlo

La CI genera un **informe HTML de estado de las pruebas** y lo sube como
artefacto de la ejecución, con nombre exacto **`informe-pruebas`** en el
flujo normal (`.github/workflows/publicar.yml`) y
**`informe-pruebas-matriz`** en el flujo manual de la matriz de 328
combinaciones (`.github/workflows/matriz-336.yml`). Para descargarlo:

1. En GitHub, pestaña **Actions** del repositorio.
2. Abrir la ejecución que interese (la de la rama o el commit revisado).
3. Al final de la página de la ejecución, sección **Artifacts**:
   descargar el artefacto **`informe-pruebas`** (o
   **`informe-pruebas-matriz`** si es una ejecución del flujo manual de la
   matriz).
4. Descomprimir el `.zip` descargado y abrir `informe-pruebas.html` en
   el navegador (funciona en local, sin servidor).

En la misma sección **Artifacts** están también `capturas-qa` (capturas
del QA dirigido por los JSON) y, en las ejecuciones del flujo manual de la
matriz, `matriz-336` (resultados y capturas de las 336 combinaciones). Los
artefactos caducan según la retención configurada en GitHub: si el que se
busca ya no está, hay que relanzar el flujo desde Actions.


## Guardas estáticas y mutación (QA-11, QA-07)

Las pruebas `prueba_*.py` sin navegador son **guardas por patrones**
(innerHTML, contenido en JS, publicación): detectan regresiones conocidas,
no demuestran ausencia de fallos. El informe de CI las cuenta aparte de
los tests unitarios y de las comprobaciones en navegador, sin total único
mezclado. Una vez por trimestre se hará una muestra de mutación manual
(cambiar a propósito 5-10 condiciones de `fuente/js/` y `herramientas/` y
comprobar que algún test falla); sin umbral acordado todavía, se registra
el resultado en el informe de la entrega.
