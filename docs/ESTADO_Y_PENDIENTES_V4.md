# Estado frente al Prompt Maestro V4 — 16 dic 2026

## Verificado hoy (evidencia ejecutada, no histórica)

| Prueba | Resultado |
|---|---|
| Ensamblado reproducible (`ensamblar.py --publico`) | OK, hashes estables |
| `prueba_innerhtml.py` | 2/2 |
| `prueba_modulo_json_misiones.py` | 304/304 |
| `prueba_publicacion.py` | 12/12 + 1 aviso (revisión legal pendiente) |
| `prueba_activador_teoria.py` | 18/18 |
| `inventario_actividades.js --comprobar` | 405 elementos, 0 hallazgos |
| `prueba_csp.py` (navegador) | 15/15 |
| `prueba_seguridad_chat.py` (navegador) | 42/42 |
| `prueba_json_navegador.py --sin-capturas` | 321/321 (41 misiones jugadas) |
| `construir_dist.py` | 66 archivos, sin privados; fuga por `modulos/**/docente/*.json` corregida y probada |

## Corregido en esta revisión (16 dic 2026)

1. **Fuga de publicación**: `construir_dist.py` copiaba `modulos/**/*.json|md` sin excluir subcarpetas
   privadas; un `modulos/ai-criterio/docente/respuestas.json` con claves se publicaba sin aviso.
   Ahora excluye carpetas `docente/privado/privada/__pycache__`, nombres con
   `soluciones/respuestas/claves`, valida patrones en `comprobar()` y escanea también `.json`.
2. **`prueba_seguridad_chat.py` estaba rota** (faltaban imports y funciones auxiliares): reparada,
   42/42. Ella y `prueba_json_navegador.py` ahora devuelven código de salida ≠ 0 si fallan.
3. **CI**: Playwright fijado desde `requisitos.txt`, añadidas seguridad del chat y activador de
   teoría, y control de deriva (`git diff --exit-code` del HTML/JSON generado).
4. **Workflow de ejemplo obsoleto** movido de `.github/workflows/` a `docs/ejemplos/` (sin puerta
   legal ni guarda de rama: peligroso si se renombraba a `.yml`).
5. **Nota interna visible**: `teoria.nota` ya no se pinta al alumnado en modo JSON.
6. **Texto plano JSON**: sin botones de interfaz («▶ Ver explicación animada»), sin el título
   suelto «Prueba rápida» y sin espacio antes de puntuación tras paréntesis. Regenerados 9 JSON.
7. **README** actualizado a la publicación real (dist-publico sin qa-completo, workflow activo).
8. Pruebas de navegador aceptan `BYTE_IA_CHROMIUM=/ruta/al/chromium` si Playwright no puede
   descargar el suyo.

## Lo que NO está acabado del V4 (decisión de Juanjo / validación humana)

- **Catalán completo**: no existe i18n. Corpus visible ≈ 50.000–60.000 palabras; el chat exige
  rehacer patrones de seguridad en catalán, no solo traducir. Antes hay que decidir la fuente única.
- **JSON como fuente única**: hoy es capa paralela (teoría/metadatos). Actividades, respuestas,
  exámenes, glosario con definiciones, chat y UI viven en JS. `teoria=html` sigue por defecto.
- **Revisión legal**: `LICENCIA_PUBLICADA=false`; `main` no despliega hasta registrarla.
- **Revisión editorial 41/41, clínica del chat, lector de pantalla y dispositivos físicos**: pendientes.
- **Cobertura 100 %, axe, matriz 328 combinaciones**: no existen; el QA actual es 321 comprobaciones
  en Chromium (móvil+portátil). No se declara PASS de eso.
- **`data-correcta`/`data-error` en el DOM público**: visibles inspeccionando la página; decidir si
  se retiran del build público (rompería el QA automático tal cual) o se asume como formativo abierto.
- **Tipografías `.woff` ausentes**: solo está `tipografias/LICENCIAS.txt`; la web cae a fuentes del sistema.

## Puertas

- G1 Seguridad: técnico OK salvo revisión legal → **bloqueada por legal**.
- G2 Educación: automática OK en castellano; humana 41/41 y catalán pendientes.
- G3 Candidata: pendiente de G1/G2 y de la decisión de alcance V4.

## Actualización catalán — 16 dic 2026 (tarde)

Juanjo pidió la parte en catalán con selector de idioma. Implementado:

- **Selector ES | CA** visible en cabecera de index y en examen, accesible
  (aria-pressed, 44px), persistente en localStorage (`byte-ia-idioma`) y por
  URL `?idioma=ca|es` (prioridad URL > guardado > es). Cambiar guarda y recarga.
- **Diccionario** `fuente/js/js_traducciones_ca.js`: 5.626 claves, ~59.100
  palabras, todo el texto visible (UI, 41 misiones, teoría, actividades,
  glosario, chat, frases, diploma, exámenes, JSON de misiones). Traducción base
  Apertium spa-cat local (el corpus no salió de la máquina) + capa editorial y
  glosario fijo. Aplicado por `fuente/js/js_idioma.js` a nodos de texto y
  atributos, con plantillas interpoladas (`{n}`, dígitos) y MutationObserver;
  excluye lo escrito por el alumnado y no toca atributos de lógica.
- **Seguridad del chat en catalán**: patrones de apoyo/peligro/riesgo en línea
  equivalentes, con falsos positivos cuidados; teléfonos intactos.
- Fecha del diploma/tarjeta y voz TTS en `ca-ES` cuando el idioma es catalán.
- Pruebas ejecutadas: `prueba_idioma.py` 21/21, `prueba_seguridad_chat.py`
  113/113 (42 es + 71 ca), CSP 15/15, JSON navegador 321/321, innerHTML 2/2,
  JSON misiones 304/304, publicación 12/12 (+aviso legal), activador 18/18,
  inventario 405/0, dist 66 archivos sin privados. CI incluye prueba_idioma.

Pendiente humano nuevo: **revisión y firma del catalán** por persona
catalanohablante (validación V-07 del xlsx); no hay aprobación ficticia.
Sigue pendiente: revisión legal, JSON como fuente única, editorial 41/41,
clínica del chat es+ca, lector de pantalla/dispositivos, data-correcta, .woff.

## Actualización JSON fuente única — 16 dic 2026 (noche)

Juanjo pidió la migración completa a JSON como fuente única. Hecho:

- **Contenido en `contenido/`**: castellano en `contenido/es/` (datos,
  examenes-bloque, examen, frases, chat, herramientas,
  modulo-ai-herramientas, motores, imagenes-video y textos de interfaz,
  1.282 claves) y catalán en `contenido/ca/traducciones.json` (5.626
  claves). Manifiesto en `contenido/manifiesto.json`, esquemas draft
  2020-12 en `contenido/esquemas/`.
- **JS = motor**: `fuente/js/` ya no lleva contenido incrustado; los datos
  se leen con `contenidoJSON('es/datos')` y los textos con
  `textoContenido(clave)` (cargador `js_contenido.js`). Las plantillas
  piden textos con `{{texto:clave}}`. Frontera: patrones de seguridad y
  vocabulario de reconocimiento del chat, selectores, claves de
  almacenamiento y eventos son código y quedan en JS, documentado en
  `pruebas/prueba_sin_contenido_js.py` (0 hallazgos).
- **Autogeneración**: `herramientas/ensamblar.py` incrusta cada JSON como
  bloque `application/json` en index/examen (funciona como archivo local,
  sin red) y rellena los textos de las plantillas. Selector ES|CA,
  persistencia y `?idioma=` intactos; CSP intacta; puerta legal intacta
  (`LICENCIA_PUBLICADA` ahora en `contenido/es/datos.json`).
- **Herramientas actualizadas** a la fuente JSON: `generar_texto_plano.py`,
  `inventario_actividades.js`, `construir_dist.py` (publica también
  `contenido/*.json`, sin esquemas) y `publicar_licencia.py`. CI ejecuta
  validador, prueba de contenido, auditoría sin-contenido y misiones ca.
- Pruebas ejecutadas: validar_contenido VÁLIDO (1 aviso: 404 fragmentos de
  textos.json sin entrada exacta en el diccionario ca, son trozos de
  markup/concatenación, no texto visible suelto), contenido_json 35/35,
  sin_contenido_js 0 hallazgos, innerHTML 2/2, JSON misiones 304/304,
  activador 18/18, inventario 405/0, publicación 12/12 (+aviso legal),
  CSP 15/15, idioma 21/21, seguridad chat 113/113, 41 misiones en
  castellano 321/321 y en catalán 124/124. Texto visible de index/examen
  idéntico al anterior a la migración.

Sigue pendiente humano: revisión y firma del catalán (V-07), revisión
legal, editorial 41/41, clínica del chat es+ca, lector de pantalla y
dispositivos físicos, `data-correcta` en DOM, tipografías `.woff`.

## Actualización matriz 328 — 16 dic 2026 (noche)

Juanjo pidió hacer la matriz de 328 combinaciones. Definición del Prompt Maestro
V4 §10: 41 misiones × 2 idiomas × 4 perfiles (portátil Chromium 1366×768/1920×1080,
Huawei Mate 9 aprox. 360×640 táctil, iPhone 14 WebKit, Galaxy Tab 10" aprox.
800×1280 táctil; orientación alterna en móvil/tableta).

- Nueva `pruebas/prueba_matriz_328.py`: por combinación verifica carga/navegación,
  título en el idioma, teoría, ilustración de respaldo, actividad, error con
  feedback, aciertos hasta completar, progreso, recarga con persistencia, captura,
  consola sin errores, red sin externos y sin desborde horizontal. Flujos extra
  por perfil×idioma: chat, diploma, avatar, cambio de idioma, examen, JSON
  corrupto y almacén corrupto; humo de portátil en Firefox y WebKit.
- **Resultado: 328/328 OK** en la primera ejecución completa (932 s), flujos 8/8,
  motores 2/2. Evidencia en `pruebas/salida/matriz-328/` (resultados.json/csv,
  indice.html, 328 capturas) y resumen en `docs/RESULTADOS_MULTIDISPOSITIVO.md`.
  CI: workflow manual `.github/workflows/matriz-328.yml`.
- Corregido: JSON corrupto dejaba la página casi en blanco; ahora
  `js_contenido.js` muestra aviso visible bilingüe. Auditoría sin-contenido con
  excepción justificada `error-arranque`, autoprueba 31/31, 0 hallazgos.
- Regresión tras el cambio: validar_contenido VÁLIDO, contenido_json 35/35,
  innerHTML 2/2, JSON misiones 304/304, activador 18/18, publicación 12/12
  (+aviso legal), CSP 15/15, idioma 21/21, seguridad chat 113/113, dist 77 archivos.

Sigue pendiente humano: dispositivos físicos y lector de pantalla (la emulación
no los sustituye), axe-core, cobertura 100 %, revisión y firma del catalán (V-07),
revisión legal, editorial 41/41, clínica del chat es+ca, `data-correcta` en DOM,
tipografías `.woff`.


## Actualización final — reejecución completa 16 dic 2026 (noche)

Juanjo pidió cerrar con todo reejecutado, incluida la matriz por
dispositivos. Hecho en esta ejecución (evidencia en el 01 de la entrega):

- **Unitarios Python (pytest)**: 207 superadas + 3 xfail, **100 % de líneas
  y ramas** en `herramientas/` (963 sentencias, 504 ramas, incluido
  `informe_pruebas.py`). Corregido un test frágil que asumía que
  `jsonschema` no estaba instalado: ahora fuerza la ausencia de versión
  con un doble, así pasa igual con o sin el paquete.
- **Unitarios JavaScript (Vitest)**: 434/434, **100 % de líneas,
  sentencias, funciones y ramas** sobre los 32 archivos de `fuente/js/`.
  Corregida una espera fija de 30 ms (FileReader) que con carga dejaba sin
  ejecutar la rama del límite de perfiles (cobertura de ramas 99,96 % en
  esa pasada): ahora espera al aviso de fin de importación.
- **Documentación del código**: Python 65/65 definiciones con docstring,
  JS 643/643 funciones con nombre documentadas; comprobadores en verde.
  Nombres en castellano con la lista de excepciones de
  `docs/guia/nombres-en-castellano.md`.
- **MkDocs Material**: `mkdocs build --strict` correcto desde `mkdocs.yml`
  y `docs/guia/`.
- **CI**: unitarios con cobertura, comprobadores, MkDocs y QA; informe
  HTML como artefacto `informe-pruebas` (flujo normal) e
  `informe-pruebas-matriz` (flujo manual de la matriz), además de
  `capturas-qa` y `matriz-328`.
- **QA reejecutado**: validar_contenido VÁLIDO (0 fallos, 1 aviso de
  fragmentos ca), contenido_json 35/35, sin_contenido_js 0 hallazgos en
  32 archivos, innerHTML 2/2, modulo_json_misiones 304/304, activador
  18/18, inventario 405 elementos 0 hallazgos, CSP 15/15, idioma 21/21,
  seguridad_chat 113/113, json_navegador 321/321 (41 misiones),
  misiones_ca 124/124, qa_modulo_nuevo OK, publicacion 12/12 + 1 aviso
  (revisión legal pendiente), construir_dist 77 archivos sin privados.
  Reensamblado `--publico` sin deriva: hashes de `index.html` y
  `examen.html` idénticos a los de antes de esta etapa.
- **Matriz 328 reejecutada completa** (segunda ejecución, tras tests y
  documentación; no confundir con la primera de 932 s): **328/328 OK**
  (1032 s), flujos extra 8/8 y humo Firefox/WebKit 2/2,
  con capturas nuevas. Hubo que reinstalar las dependencias del sistema
  de WebKit/Firefox (`playwright install-deps`): el primer intento falló
  al arrancar WebKit por falta de `libgstreamer-1.0.so.0`, no por la web.
- **Informe HTML final** generado con `herramientas/informe_pruebas.py`
  desde los JUnit y coberturas reales de esta ejecución más el resumen QA
  de todas las suites, incluida la matriz.

La cobertura 100 % y la matriz ya **no** están pendientes. Sigue pendiente
humano, sin PASS ficticios: aceptación de la migración JSON (V-02),
revisión y firma del catalán (V-07), revisión legal (bloquea desplegar
`main`), revisión editorial 41/41, revisión clínica del chat es+ca,
lector de pantalla y dispositivos físicos, decisión sobre `data-correcta`
en el DOM y tipografías `.woff`.


## Remediación completa — fase final 16 dic 2026 (noche)

Auditoría fusionada de 88 hallazgos (15 ALTO, 48 MEDIO, 25 BAJO): corregido
y verificado todo lo automatizable, incluida la parte automatizable de los
parciales y UX-08 multimateria con materia de prueba solo JSON+manifiesto.
Detalle por hallazgo en la clasificación de la entrega
(`RESUMEN_REMEDIACION.md` del zip y xlsx de validaciones).

Evidencia de esta ejecución, todo en verde: ensamblado `--publico`;
validar_contenido VÁLIDO (0 fallos, 4 avisos: fragmentos CA clasificados y
misiones 4/7 sin pregunta en el examen final); contenido_json 35/35;
sin_contenido_js 0 hallazgos (33 archivos); innerHTML 2/2 (75 asignaciones);
módulo_json_misiones 304/304; activador 18/18; inventario 405/0; CSP 18/18;
idioma 21/21; seguridad chat 113/113; JSON-navegador 365/365 (41 misiones);
misiones_ca 124/124; qa_modulo_nuevo 322/322; publicación 14/14 + 2 avisos
(legal pendiente y sin `.git`); accesibilidad 29/29; documentación del
código Python 396 definiciones y JS 680 funciones sin faltas; pytest 269
superadas, 0 xfail, cobertura 100 % líneas y ramas en `herramientas/`
(1225 sentencias, 654 ramas); Vitest 480/480, cobertura 100 % en líneas,
sentencias, funciones y ramas; MkDocs `build --strict` OK; dist-publico
80 archivos de lista exacta sin privados; **matriz 328/328 OK en 1244 s**
con capturas nuevas, flujos extra 8/8 y humo Firefox/WebKit 2/2; análisis
de imagen VIS-01: 0 capturas en blanco de 328.

Sigue pendiente humano, sin PASS ficticios: revisión legal y
`LICENCIA_PUBLICADA=false` (bloquea desplegar `main`), aceptación de la
migración JSON (V-02), firma del catalán (V-07), editorial 41/41, clínica
del chat es+ca, lector de pantalla y dispositivos físicos, decisión sobre
bancos `correcta` en JSON público, atribución de la misión 18, archivos
`.woff`, autorización de despliegue, probar el manual con una persona no
programadora y preguntas del examen final para las misiones 4 y 7.
Nada publicado fuera.

## Integración teorías + glosario + mini-preguntas — 17 dic 2026

Juanjo aportó tres Excel «optimizados» ES-CA (teorías, glosario y
mini-preguntas) y pidió integrarlos completando el CA al mismo contenido
que el ES. Resultado de la comparación con las fuentes vivas:

- **Teorías**: solo las misiones 1-4 traían ES nuevo; de la 5 a la 41 el ES
  del Excel era idéntico al `teoria.textoPlano` vigente y el CA del Excel
  era un resumen (20.602 caracteres frente a 44.753 ES). Se integró el ES
  nuevo de 1-4 en `contenido/es/datos.json` (`listaMisiones[].explicacion`,
  fuente única), conservando el botón de vídeo de la misión 1 y las
  mini-preguntas de 1, 3 y 4 dentro de «Quiero saber más». El CA completo
  de 5-41 ya vivía en `contenido/ca/traducciones.json` y se conservó (no se
  sustituyó por los resúmenes); se añadieron las entradas CA de 1-4 y los
  nodos que quedaban sin traducir por deriva de texto en 5, 6, 7, 11 y 21.
  Ratios CA/ES por misión: 0,95-1,04 (total ES 44.811, CA 44.071 en texto
  plano integrado). La versión optimizada de la misión 4 había retirado el
  aviso de adulto de confianza y el bloque de datos de otras personas;
  Juanjo decidió recuperarlos el 17 dic 2026 (ver ampliación v2 al final).
- **Glosario**: 53/53 términos coincidentes en orden, sin altas ni bajas.
  Solo cambiaban 4 definiciones ES (14 Alucinación, 15 Sesgo, 32 Humano al
  mando, 34 Método 4D); su CA del Excel era la traducción de la definición
  antigua, así que se retradujo al nuevo ES. La definición 34 ya no lleva
  la atribución AI Fluency en el glosario; la atribución completa sigue en
  la teoría de la misión 18.
- **Mini-preguntas**: los 108 textos ES y CA ya coincidían exactamente con
  `listaMiniPreguntas` y el diccionario CA; no se cambió texto, orden ni
  opción correcta. Los textos sin ruta del Excel (comentarios y
  explicaciones) viven en el mismo JSON
  (`opciones[i].comentario`, `preguntas[i].explicacion`). Se añadieron al
  diccionario CA las entradas compuestas de feedback («Correcte. …» /
  «Gairebé. … Prova amb una altra opció.»), que antes quedaban en
  castellano al responder en catalán.
- Los Excel indicaban público 12-14 años; discrepancia resuelta por
  Juanjo el 17 dic 2026: público objetivo **11-13 años** (1.º ESO),
  fijado por Juanjo el 17 dic 2026 (ver ampliación v3 al final).
- Errata CA corregida de paso: «El que sali de l'entrenament» → «surt»
  (4 entradas del diccionario).

Verificación de esta integración: `validar_contenido.py` VÁLIDO (0 fallos,
4 avisos previos); `generar_texto_plano.py --escribir` regeneró 4 JSON de
misión; ensamblado `--publico` y `construir_dist.py` OK (80 archivos);
pytest 269/269; Vitest 480/480; contenido_json 35/35; módulo_json 304/304;
activador_teoria 18/18; idioma 21/21; misiones_ca 124/124; comprobación
Playwright propia sobre el dist: teorías 41/41 en ES y 41/41 en CA con
todo el texto en pantalla, glosario 53/53 en ambos idiomas y las 10
mini-preguntas respondidas mal y bien en ES y CA con feedback en el idioma
(104/104 comprobaciones de contenido). La matriz 328 **no** se reejecutó en
esta integración. Al abrir todos los desplegables aparecen 404 de consola
por las rutas `imagenes/mision*.png` (ilustraciones que se dibujan por
canvas); es anterior a esta integración.

Sigue pendiente humano, sin PASS ficticios: firma del catalán (V-07),
revisión legal y `LICENCIA_PUBLICADA=false`, editorial 41/41, clínica, lector de pantalla/dispositivos,
aceptación JSON (V-02), atribución misión 18, `.woff` y despliegue. Nada
publicado fuera.

### Ampliación interfaz + chat/frases (17 dic 2026, misma entrega)

- **Interfaz** (`contenido/es/textos.json`, 1.232 textos del Excel; el
  archivo tiene 1.315 claves, 83 fragmentos más no incluidos en el Excel):
  990 con CA exacta sin cambio; de los 242 sin CA exacta, 17 visibles, 6 de
  accesibilidad y 34 fragmentos concatenados se completaron en el
  diccionario CA (entradas exactas, compuestas y plantillas con marcador),
  13 son patrones internos del chat/selector ya bilingües y 172 son
  fragmentos de código/HTML/SVG/CSS/clases que no se muestran al alumnado
  y quedan intactos fuera de traducción (alterarlos rompería la página).
  No se tocó la causa en `textos.json`: esos fragmentos son la forma actual
  de construir HTML desde JSON y moverlos sería un refactor arriesgado.
  Riesgo residual: el diploma en canvas (racha/récord/nivel/insignias) se
  dibuja en castellano también en modo CA, porque el canvas no pasa por el
  diccionario DOM.
- **Chat y frases de Byte** (380 textos): ES y CA ya coincidían con
  `contenido/es/chat.json`, `contenido/es/frases.json` y el diccionario CA
  (única diferencia: un espacio inicial en `chat-racha`). Los 10 textos de
  seguridad quedaron **intactos** (ANAR 900 20 20 10, 024, 112, adulto de
  confianza, «no es culpa tuya», Byte como programa de reglas). Se
  completó el CA del consejo de la misión 20, de 12 nombres de
  herramientas/pantallas (con compuestos «T'obro…»/«Anem:…») y de la
  plantilla `chat-herramienta` conservando marcadores, con compuestos
  exactos por herramienta. `ENLACES_DE_AYUDA_EN` no son palabras clave:
  son ids de regla (`peligro`, `apoyo`, `riesgo-en-linea`) que disparan los
  enlaces ANAR; la detección en catalán ya existe en el cerebro del chat
  y no se añadieron ids catalanes que no casarían con ninguna regla.
  Errata CA preexistente en `chat-datos` («vaig donar» por «digues») no
  tocada por ser texto FIJO de seguridad: queda para revisión humana.
- Verificación añadida: `prueba_seguridad_chat.py` 113/113 y comprobación
  Playwright de pantallas CA (perfiles, mapa, misión, glosario, privacidad)
  sin residuos ES clave ni fragmentos de código visibles, y chat de apoyo
  en ES y CA con redirección a ANAR/adulto de confianza (11/11).

### Ampliación exámenes + herramientas IA (17 dic 2026, misma entrega)

- **Exámenes de bloque y final**: 185 preguntas (1.110 textos) y 78 textos
  del final ya coincidían ES y CA con `contenido/es/examenes-bloque.json`,
  `contenido/es/examen.json` y el diccionario CA. Completadas las 2
  explicaciones CA que faltaban (bloque 1 preg. 4 y bloque 2 preg. 4) y
  corregido un doble espacio CA. No se cambió orden de opciones ni clave:
  la correcta sigue siendo `opciones[0]` con `correcta: 0` en las 185, y el
  examen final sigue sin claves en el JSON público. El Excel reintroducía
  la errata «sali» en 2 textos CA; se conserva «surt». Añadidos compuestos
  CA de cabeceras del examen final (bloques/preguntas/puntos). Siguen
  pendientes humanos: decisión sobre respuestas en JSON público y
  preguntas de examen de misiones 4 y 7.
- **Herramientas IA**: catálogo 19/19, UI 143 y módulo+rondas 65 ya
  coincidían ES/CA; edad, permiso y comprobación ya tenían CA en el
  diccionario y se muestran en CA (verificado en misión 10). Corregida la
  marca «Le Xat (de Mistralenc)» → «Le Chat (de Mistral)» también en la
  comprobación y el compuesto del chat. De los 10 sin CA: gravedad
  «cuidado/importante» son etiquetas visibles, traducidas
  («compte/important»); los 2 regex de bulos añaden palabras catalanas
  (`font|segons|enllac`) sin quitar las castellanas; los 6 `bueno`
  si/no son claves internas de corrección y no se traducen. Edades,
  permisos y fechas de contraste sin cambio. La discrepancia de edad
  12-14 del Excel quedó resuelta el 17 dic 2026 a favor de 11-13 años,
  fijado por Juanjo (ver ampliación v3).
- Verificación añadida: examen de bloque ES acertando 8/8 y CA fallando
  0/8 con explicaciones, examen final ES/CA con opciones (7/7), y
  herramientas ES/CA con catálogo, rondas y detección de bulos con/sin
  fuente catalana (8/8).

### Ampliación etapas y misiones (17 dic 2026, misma entrega)

- Etapas 15/15 y misiones 41/41 (título, resumen, actividad, intro e
  insignia) ya coincidían ES/CA con `contenido/es/datos.json` y el
  diccionario CA. Misiones 1-4 no tienen insignia en el proyecto ni en el
  Excel: no se inventó ninguna. Corregida insignia CA «Maestro de les
  4 D» → «Mestre de les 4 D» y añadidas 3 partes de nombre de etapa que el
  mapa muestra sueltas (Comencem, Pugem de nivell, Posa a prova el teu
  criteri).
- Trampa explicaciones: la hoja «Explicaciones misión» es la teoría
  anterior; no se tocó `explicacion` (HTML de la teoría optimizada
  integrada). Trampa notas docente: el Excel trae solo el campo genérico
  `ampliacion` repetido; los textos docente reales son específicos
  (objetivo 41/41 distinto) y se conservaron, completando su CA
  (objetivo, prerrequisitos, apoyo, ampliación y estado). Hallazgo
  editorial: apoyo/ampliación/estado docentes son genéricos repetidos en
  las 41 misiones.
- Verificación: mapa ES/CA con 15 etapas y 41 títulos (4/4 Playwright).

### Ampliación v2: aviso misión 4 recuperado + recursos y materia de prueba (17 dic 2026)

- **Misión 4**: por decisión de Juanjo se recuperó el aviso retirado por la
  versión optimizada, en ES y CA al mismo contenido y sin revertir el resto
  de la optimización: párrafo tras las tres reglas «Si una IA te dice algo
  que te incomoda o te asusta, para y cuéntaselo a un adulto de confianza.»
  y, dentro de «Quiero saber más», el bloque «Tus datos y los de otras
  personas importan.» con el aviso de no compartir imágenes, audios ni
  información de otras personas sin permiso y preguntar a un adulto de
  confianza si hay dudas. Fuentes: `contenido/es/datos.json`
  (`listaMisiones[3].explicacion`), texto plano regenerado en
  `mision-04.json` y entradas CA ya existentes en
  `contenido/ca/traducciones.json` (corregido «els d'altres» → «les
  d'altres»). Verificado con Playwright en ES y CA (6/6 textos, sin errores
  de página), validar_contenido VÁLIDO, contenido_json 35/35, idioma
  21/21, seguridad_chat 113/113 y misiones_ca 124/124.
- **Recursos externos (12)**: ya coincidían ES/CA con `listaRecursos`
  (título, entidad, descripción, aviso, público y URL exactas; verificación
  del 16 dic 2026 sin cambio, a repetir antes de publicar). Se añadieron
  24 entradas compuestas CA (título + «(s'obre en una altra pestanya)» y
  etiqueta tipo + entidad) porque el enlace se compone en runtime y 3
  títulos quedaban en castellano en modo CA. Verificado en DOM: 12/12
  recursos completos con aviso en ES y en CA.
- **Materia de prueba**: los 133 textos del Excel coinciden exactamente con
  `contenido/materias/prueba/datos.json` y el manifiesto (64 pares es/ca
  + 5 valores internos par/impar sin traducir); sin cambios. Carga en ES y
  CA verificada con Playwright (multimateria solo con JSON y manifiesto).
- **Hablantes de prueba (4)**: corregido en el diccionario CA «Chico de 12
  anys» → «Noi de 12 anys». Etiquetas sin cambios de fondo.
- Nada publicado; `LICENCIA_PUBLICADA=false`.

- **Bloques restantes (1.624 textos)**: ya coincidían con las fuentes vivas;
  1.419 con CA exacta y 205 sin CA, casi todos valores internos que no se
  traducen (115 `categoria`, 47 `valor`, códigos y mapas de avatar, emojis),
  dejados intactos para no romper la clasificación. Completados en CA los
  visibles que faltaban: explicación spam/phishing de
  `listaMensajesSpam[0]`, comentario de seguridad íntegro de
  `listaSituaciones[1].opciones[0]` (chatbot no sustituye hablar con alguien
  de confianza), plantilla `listaRetosAplicados.m22.ayuda` y rarezas visibles
  del avatar (`Skin comuna/rara/èpica/llegendària` y compuestos aria).
  Verificado en navegador ES/CA sin errores y pruebas de contenido, idioma,
  seguridad del chat y activador de teoría en verde.

### Ampliación v3: público objetivo 11-13 años (17 dic 2026)

- Juanjo fijó el público objetivo en **11-13 años**, fijado por Juanjo el
  17 dic 2026. Los Excel optimizados indicaban 12-14; la discrepancia
  queda resuelta a favor de 11-13, planteamiento original del proyecto
  (1.º ESO).
- El contenido visible al alumnado y docente ya afirmaba 11-13 en ES y CA
  (interfaz, ficha para familias y docentes, manifiesto del módulo), así
  que no hubo que corregir textos ni reescribir misiones.
- Sin cambios en edades, permisos ni condiciones de herramientas y
  recursos externos: son de terceros, no el público del proyecto.
- Nada publicado; `LICENCIA_PUBLICADA=false`.

### Ronda de decisiones v3 completa (17 dic 2026)

Decisiones de Juanjo de esta ronda, con su estado. Nada publicado;
`LICENCIA_PUBLICADA=false` y puerta legal cerrada, como hasta ahora.

- **Público objetivo: 11-13 años, fijado por Juanjo el 17 dic 2026**
  (apartado anterior; los Excel indicaban 12-14). Consta también en
  `LEEME.md`, `README.md`, `docs/leeme.md` y `docs/index.md`. Sin cambios
  en edades ni condiciones de herramientas y recursos externos.
- **JSON como fuente única aceptado (V-02 cerrado)**: Juanjo aceptó el
  17 dic 2026 la migración de contenido a `contenido/` como fuente
  única. V-02 sale de las listas vivas de pendientes
  (`docs/guia/pendientes-humanos.md` y esta ronda); las menciones a V-02
  en apartados anteriores quedan como nota histórica de su época, no
  como pendiente vigente.
- **Paquete de revisión humana preparado**: documento para imprimir y
  firmar, fuera del repo, en la entrega v3
  (`byte-ia-paquete-revision-humana-2026-12-17.md`), con un apartado por
  pendiente humano (legal/puerta de publicación, firma del catalán,
  editorial 41/41, clínica, lector de pantalla/dispositivos físicos,
  manual con persona no programadora, atribución misión 18,
  tipografías `.woff` y despliegue), rutas concretas del proyecto, qué
  significa firmar, qué bloquea si no se firma y casilla de
  firma/fecha/nombre. Sin PASS ficticios: ninguna firma consta todavía.

Decidido en esta ronda, ejecutado y verificado con pruebas:

Ejecutado y verificado el 17 dic 2026: validar_contenido VÁLIDO (0 fallos, 3 avisos); pytest 275/275 con cobertura 100 % en herramientas/; Vitest 488/488 con cobertura 100 % x4; QA Playwright: contenido JSON 37/37, idioma 21/21, misiones CA 124/124, seguridad chat 113/113, activador teoría 18/18, módulo JSON misiones 304/304, CSP 18/18, publicación 14/14 (+2 avisos), accesibilidad 29/29, módulo nuevo 322/322, sin contenido en JS 0 hallazgos, innerHTML 2/2, JSON navegador 365/365; matriz 328/328 OK en 1255 s, flujos extra 8/8, motores portátil 2/2, 328 capturas sin ninguna en blanco.

- **Respuestas fuera del JSON público**: retirar las marcas de respuesta
  correcta del JSON publicado (misiones y exámenes de bloque; antes
  decisión abierta SEG-03). A verificar: que el JSON público y
  `dist-publico/` no las contengan y que la corrección siga funcionando.
- **Preguntas del examen final para las misiones 4 y 7**: añadirlas al
  banco (antes 12 de las misiones 1 a 14; aviso del validador). A
  verificar: validador sin ese aviso y examen ES/CA funcionando.
- **Diploma en catalán**: el diploma en canvas (racha/récord/nivel/
  insignias) se dibuja en catalán en modo CA (antes quedaba en
  castellano por no pasar por el diccionario DOM). A verificar en
  navegador en ambos idiomas.
- **Errata `chat-datos`**: corregir la errata CA preexistente («vaig
  donar» por «digues») en ese texto de seguridad, sin tocar el resto de
  textos de seguridad. A verificar: seguridad del chat ES/CA en verde.
- **Textos docentes específicos**: apoyo y ampliación docentes
  dejan de ser el genérico (el estado sigue «borrador pendiente de
  validación docente», sin inventar validación) repetido en las 41 misiones y pasan a ser
  específicos por misión, en ES y CA al mismo contenido (el objetivo ya
  era distinto 41/41). A verificar: 41/41 distintos y CA completo.
- **Matriz 328**: reejecución completa tras los cambios de la v3. A
  verificar por el coordinador; resultado y cifras en el informe
  final v3, no aquí.

Sigue pendiente humano, sin PASS ficticios: revisión legal y
`LICENCIA_PUBLICADA=false` (bloquea desplegar `main`), firma del catalán
(V-07), editorial 41/41, clínica del chat es+ca, lector de pantalla y
dispositivos físicos, probar el manual con una persona no programadora,
atribución de la misión 18, archivos `.woff` y autorización de
despliegue. Ya **no** son pendientes: aceptación JSON (V-02, aceptada el
17 dic 2026), decisión sobre respuestas en JSON público y preguntas de
examen de las misiones 4 y 7 (decididas en esta ronda, a verificar).
Nada publicado fuera.

## Ronda v4 aplicada (17 dic 2026, auditoría integral v3, 48 casos)

Aplicado todo salvo PRIV-V3-05 aparcado. Decisiones en
`docs/DECISIONES_V4.md`; paquetes de firma en `docs/revision-humana/`
(legal/misión 18, catalán, clínica, lector/dispositivos, pendientes).
Nada publicado ni desplegado; `LICENCIA_PUBLICADA=false`; sin
propuestas de estilo aplicadas; Byte con su estética original.

Evidencia ejecutada el 17 dic 2026 en esta ronda (solo cifras reales):
validar_contenido VÁLIDO (0 fallos, 4 avisos, incluido examen final sin
pregunta de misión 14); pytest 315/315 con cobertura 100 % líneas y
ramas en `herramientas/*.py` (alcance QA-V3-11); Vitest 509/509 con
cobertura 100 % líneas/sentencias/funciones/ramas en `fuente/js/*.js`
+ `herramientas/inventario_logica.js`; QA Playwright: contenido JSON
37/37, idioma 21/21, misiones CA 124/124, seguridad chat 113/113,
activador teoría 18/18, módulo JSON misiones 304/304, CSP 18/18,
publicación 15/15 (+1 aviso legal), accesibilidad 29/29, módulo nuevo
322/322, sin contenido en JS 0 hallazgos, innerHTML 2/2, JSON
navegador 365/365; matriz 328/328 OK en 1320 s, flujos extra 8/8,
motores portátil 2/2, 328 capturas ninguna en blanco (<5 kB: ninguna).
Documentación código: Python 411 definiciones 0 sin docstring
significativo; JS 691 funciones 0 sin documentar. index.html pasa de
2.125.813 a ~1,33 MB al salir el diccionario catalán a
`traducciones-ca.js` (solo se carga en catalán, TEC-V3-07).

Pendientes humanos sin PASS ficticio: firma legal y atribución misión
18, firma del catalán, revisión clínica del chat, lector de pantalla
y dispositivos físicos, revisión editorial 41/41, manual con persona
no programadora, tipografías .woff, claves docentes 21/22 fuera del
repo, pregunta de examen final para la misión 14, herramientas sin
verificar (Adobe Firefly, Suno, ElevenLabs) y elección de estilo
(opciones 9-16). SHA de acciones CI fijados y verificados el
17 dic 2026 (Bloque 5 cambio 6); cabeceras HTTP de ejemplo listas,
pendientes de comprobar en un despliegue de prueba autorizado.

## Cierre v5 (17 dic 2026)

Tras Bloque 5 (8 bloqueantes automatizables), 11 Quick Wins y 5
estructurales, Juanjo saltó la evolución 30–33 una a una: **saltada,
no cerrada** (`docs/INDICE_CASOS.md`). Cierre v5 con matriz 336
reejecutada **336/336** en 8 series secuenciales (las 8 en paralelo
tumbaban el navegador por recursos), flujos 8/8, motores 2/2, 336
capturas sin blancos; pytest 363/363, Vitest 531/531, contenido
VÁLIDO 0 fallos/3 avisos y QA de navegador en verde. Detalle y
comandos en `docs/EVIDENCIA_QA_2026-12-17.md`. Arreglos del cierre:
imagen de la ficha de la misión 5, títulos compuestos catalanes 5/6,
prueba de módulo a 42 misiones y categoría de reserva de materia en
la auditoría sin-contenido, todo con guarda.

Legal y atribución de la misión 19 quedaron aprobadas por el responsable
el 17 dic 2026, sin revisión jurídica ni verificación externa. Sigue
pendiente humano, sin PASS ficticios: catalán, clínica del chat, editorial
42/42, validación docente de las misiones 5 y 6, claves docentes
21–24, herramientas «para tu docente» (Adobe Firefly, Suno,
ElevenLabs, Meta AI, Grok, DeepSeek y Le Chat sin verificar; Veo,
Sora retirada, Gemini Notebook y Perplexity solo docente),
lector de pantalla y dispositivos físicos, cabeceras en despliegue
de ensayo autorizado, estilo 9–16 sin elegir y decisión de
escenario, promesa y responsable. Nada publicado ni desplegado;
`LICENCIA_PUBLICADA=false`.


## Aprobación del catalán por el responsable (17 dic 2026)

Juan Jose Gonzalez Gasalla aprobó el catalán como responsable del
proyecto el 17 dic 2026. **No consta firma ni revisión de una persona
catalanohablante externa** y no debe citarse como revisión lingüística.
Esto sustituye las menciones históricas anteriores a la firma del catalán
como pendiente. Nada publicado ni desplegado; la puerta legal consta
abierta (`LICENCIA_PUBLICADA=true`) por aprobación del responsable sin
revisión jurídica externa. Siguen pendientes humanos, entre otros,
clínica del chat, editorial 42/42, validación docente de misiones 5 y 6,
claves 21–24, herramientas «para tu docente», lector de pantalla y
dispositivos físicos, cabeceras en despliegue de ensayo autorizado y
decisión de escenario, promesa y responsable.

## Aprobación de la clínica del chat por el responsable (17 dic 2026)

Juan Jose Gonzalez Gasalla aprobó la clínica del chat como responsable
del proyecto el 17 dic 2026. **No consta revisión clínica externa** ni
de protección de menores y no debe citarse como revisión clínica. Esto
sustituye las menciones históricas anteriores a la clínica del chat como
pendiente. Nada publicado ni desplegado. Siguen pendientes humanos, entre
otros, editorial 42/42, validación docente de misiones 5 y 6, claves
21–24, herramientas «para tu docente», lector de pantalla y dispositivos
físicos, cabeceras en despliegue de ensayo autorizado y decisión de
escenario, promesa y responsable.

## Aprobación editorial 42/42 por el responsable (17 dic 2026)

Juan Jose Gonzalez Gasalla aprobó la editorial pedagógica 42/42 como
responsable del proyecto el 17 dic 2026. **Sin revisión editorial externa** y no debe citarse como revisión editorial independiente. Esto
sustituye las menciones históricas anteriores a la editorial como
pendiente. La validación docente de las misiones nuevas 5 y 6 sigue
pendiente por separado. Nada publicado ni desplegado. Siguen pendientes
humanos, entre otros, validación docente de misiones 5 y 6, claves
21–24, herramientas «para tu docente», lector de pantalla y dispositivos
físicos, cabeceras en despliegue de ensayo autorizado y decisión de
escenario, promesa y responsable.


## Asunción sin lector de pantalla ni dispositivos físicos (17 dic 2026)

Juan Jose Gonzalez Gasalla asumió como responsable publicar sin prueba
con lector de pantalla ni dispositivos físicos. **No consta ninguna
prueba real y no se declara conformidad WCAG.** Esto sustituye las
menciones históricas anteriores a este punto como pendiente de firma;
la evidencia automática y emulada no se presenta como prueba física.
Nada publicado ni desplegado. Siguen pendientes humanos, entre otros,
validación docente de misiones 5 y 6, claves 21–24, herramientas
«para tu docente», cabeceras en despliegue de ensayo autorizado y
decisión de escenario, promesa y responsable.


## Validación docente de misiones 5 y 6 (17 dic 2026)

Juan Jose Gonzalez Gasalla validó como docente las misiones nuevas 5 y 6
el 17 dic 2026; sus fichas constan «Validado por Juan Jose Gonzalez
Gasalla el 2026-12-17» en ES y CA, y la validación docente cubre las 42
misiones. Esto sustituye las menciones históricas anteriores a esta
validación como pendiente. Nada publicado ni desplegado. Siguen
pendientes humanos, entre otros, claves 21–24, herramientas «para tu
docente», cabeceras en despliegue de ensayo autorizado y decisión de
escenario, promesa y responsable.

## Claves docentes 21–24 revisadas (17 dic 2026)

Juan Jose Gonzalez Gasalla revisó y aprobó las claves docentes 21, 22,
23 y 24 del examen final una a una el 17 dic 2026. El fragmento
privado con esas cuatro claves se entregó fuera de este repo, para
fusionarlo en su `docente/claves/examen_claves.js`; sus valores no
constan en ningún archivo del proyecto. La puntuación de las cuatro
preguntas quedó comprobada y la página privada de corrección se genera
con las claves fusionadas, sin que las páginas públicas las contengan.
Esto sustituye las menciones históricas anteriores a estas claves como
pendientes. Nada publicado ni desplegado. Siguen pendientes humanos,
entre otros, herramientas «para tu docente», cabeceras en despliegue
de ensayo autorizado y decisión de escenario, promesa y responsable.

## Herramientas revisadas una a una (17 dic 2026)

Juanjo revisó y decidió las etiquetas de Adobe Firefly, Suno,
ElevenLabs, Meta AI, Grok, DeepSeek y Le Chat el 17 dic 2026, con
fuentes fechadas ese día en cada ficha ES/CA. Firefly queda «para tu
docente» con excepción 13+ familiar de uso básico y 18+ para subidas
y Asistente de IA; ElevenLabs, «para tu docente» 18+. Suno, Meta AI,
Grok y Vibe (antes Le Chat, de Mistral) quedan 13+ con permiso
familiar. DeepSeek queda 13+ con permiso familiar como decisión de
Juanjo, no como permiso claro: está pensado principalmente para
adultos y no fija edad mínima. Suno y Meta AI no se marcan verificadas
porque la lectura oficial directa quedó bloqueada y se contrastaron en
copias; ElevenLabs tampoco, porque su versión EEE no se leyó en origen.
Esto sustituye las menciones históricas anteriores a estas herramientas
como pendientes de revisión. Nada publicado ni desplegado. Siguen
pendientes humanos, entre otros, cabeceras en despliegue de ensayo
autorizado y decisión de escenario, promesa y responsable.

## Escenario, promesa y responsable de datos (17 dic 2026)

Juanjo decidió el escenario de la primera versión: **familias en casa**.
La promesa es **aprender IA jugando, sin cuentas y sin que los datos
salgan del dispositivo**. La responsable de los datos es **cada familia
en su dispositivo**: no hay servidor propio ni datos de menores fuera
del aparato. Esto no se confunde con las firmas del proyecto, que
constan a nombre de Juan Jose Gonzalez Gasalla como responsable del
proyecto; él no recibe los datos guardados por cada familia. Los textos
visibles de familias y privacidad se actualizaron en ES y CA al mismo
contenido. Esto sustituye las menciones históricas anteriores a la
decisión de escenario, promesa y responsable como pendiente. Nada
publicado ni desplegado. Siguen pendientes humanos, entre otros,
cabeceras en despliegue de ensayo autorizado y autorización de
despliegue.

## Despliegue de ensayo preparado, sin desplegar (17 dic 2026)

Juanjo pidió preparar el despliegue de ensayo. Quedó generado el paquete
listo para subir: web pública exacta de `dist-publico/` con `_headers`
(Netlify/Cloudflare Pages), `vercel.json` (Vercel) y `.htaccess`
(Apache), léeme con lista de comprobación y manifiesto SHA-256, en zip
único reproducible (`herramientas/preparar_despliegue_ensayo.py`, guía en
`docs/guia/despliegue-ensayo.md`). Probado en servidor local: cabeceras
reales y páginas ES/CA en verde, con guarda
`test_despliegue_ensayo.py`. **Nada desplegado**: sin cuentas, sin push,
sin proveedor ni dominio elegidos. Pendiente honesto: elegir proveedor y
dominio, subirlo con autorización de Juanjo y comprobar allí las
cabeceras reales antes de publicar.
