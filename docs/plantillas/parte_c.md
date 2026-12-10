---

## 9. Flujos de uso

Todos los flujos están **[Hecho]** (leídos del código y recorridos por las pruebas).

**9.1 Primer uso y creación de perfil**
Carga de la página → `iniciarAplicacion()` (aplica ajustes de lectura, registra el historial, `cargarProgreso()`, aplica el tema, prepara el editor de avatar y crea las 14 vistas de misión con `reconstruirActividades()`) → `irAPerfiles()`. En el formulario, `crearPerfilNuevo()` valida el nombre y `normalizarPerfil()` crea el perfil → `seleccionarPerfil()` → mapa (`pintarMapa()`, `pintarHeroe()`, `pintarZonaHoy()`).

**9.2 Jugar una misión**
Botón de la tarjeta (`data-accion="ir-mision"`) → `irAMision(n)`: comprueba `misionDesbloqueada(n)`, reinicia el motor con `reiniciadoresMision[n]()` y muestra la vista → el motor recoge respuestas y calcula estrellas con `calcularEstrellas()` → `completarMision(n, estrellas)`: guarda, actualiza marcadores y la guía celebra (con mensaje extra si se sube de nivel o se completa una etapa).

**9.3 Reto del día y modo rápido**
`irAlReto()`: 5 tarjetas elegidas con `semillaDeFecha()` y `mezclarConSemilla()` (las mismas para todo el mundo el mismo día) → al terminar, `registrarRetoDelDia()` actualiza la racha. La racha sigue si se juega hoy o ayer, o si se saltó **un** día y no se ha usado el descanso en los últimos 7 días (`descansoDisponible()`). `irAlRapido()`: cuenta atrás de `DURACION_RAPIDO` (30 s) y guarda el récord en `recordRapido`.

**9.4 Conversar con Byte**
Escribir o pulsar una sugerencia → `enviarPregunta()` → `elegirRespuesta()` (reglas por orden) → `responderEnChat()` (muestra «escribiendo…», salvo con movimiento reducido) → `anadirMensajeChat()` añade la respuesta y el botón «¿Por qué has dicho eso?» (`explicarRegla()`). Si la regla es una orden, `despues` se ejecuta con `lanzarAccion()`.

**9.5 Herramientas de Byte**
Tarjeta del mapa o chat → `abrirHerramientas(pestana)` → `pintarHerramienta()`. El resultado se pinta con `textContent` y la ventana se desplaza hasta él. El repaso guarda cada respuesta con `registrarRepaso()`.

**9.6 Cambiar el avatar**
«Mi avatar» → `abrirEditorAvatar()` → `construirEditorAvatar()` (opciones con candado si el nivel no llega; pulsarlas explica el nivel necesario) → «Guardar avatar» → `guardarAvatar()`. Una etiqueta «Nuevo» avisa de piezas sin ver (`nivelAvatarVisto`).

**9.7 Compartir y copias**
`abrirCompartir()` dibuja la tarjeta en un lienzo (`dibujarTarjetaCompartir()`); el apodo solo aparece si se marca «Incluir mi apodo». Copias: `exportarPerfiles()` / `importarPerfiles()`.

**9.8 Salir a otra web**
Clic (también Ctrl+clic o clic central) en un enlace con clase `enlace-externo` → `alPulsarEnlaceExterno()` evita la navegación → `pedirSalida()` muestra el aviso → `confirmarSalida()` abre la web con `window.open(…, '_blank', 'noopener,noreferrer')` solo si la dirección es `http`/`https`.

**9.9 Ajustes y accesibilidad**
`abrirAjustes()` / `guardarAjustes()`: sonido, vibración y voz (por perfil) y «Texto cómodo» y «Menos movimiento» (por dispositivo, aplicados con `aplicarComodidad()` antes de pintar en cada carga).

**9.10 Diploma**
Con la etapa 1 completada (`diplomaDisponible()`), `irAlDiploma()` muestra el diploma; `window.print()` lo imprime (el CSS de impresión oculta el resto).

**9.11 Escuchar el temario**
En la pantalla de una misión, «🔊 Escuchar la teoría» (`alPulsarEscuchar()` → `empezarEscucha()`) despliega la teoría y la lee por trozos con la voz del dispositivo. El mismo botón pausa y sigue; «Parar» corta; los selectores cambian la velocidad y la voz (por defecto, «Automática», que elige la más natural). La lectura se detiene sola al cambiar de pantalla, al salir de la página o si Byte empieza a hablar.

**9.12 Hacer el examen**
En `examen.html`, el alumnado escribe su nombre (`empezarExamen()`), responde con el cronómetro en marcha y, si cierra la página, puede continuar donde lo dejó (`continuarExamen()`). Al acabar, `pedirEntrega()` avisa de las preguntas sin contestar y `entregarExamen()` genera el archivo, que descarga y entrega a su docente.

**9.13 Corregir el examen**
En `docente/corregir.html`, el docente carga los archivos (`cargarArchivos()`), ve la lista con los puntos del test ya corregidos y abre a cada alumno (`abrirCorreccion()`). En cada respuesta escrita compara con la respuesta modelo, elige los puntos de cada criterio (`elegirNivel()`) o confirma las sugerencias (`aceptarSugerencias()`), y al final descarga el resumen en CSV o imprime el informe.

---

## 10. Testing

**[Hecho]** No hay *test runner*. Las pruebas son scripts de Python con Playwright (Chromium) que abren la web, interactúan y comprueban. `pruebas/comun.py` copia `index.html` a una carpeta temporal y lo sirve por HTTP en un puerto libre, así que siempre se prueba el `index.html` actual.

**Cómo ejecutarlas** (ver [5](#5-ejecución)):

```bash
python3 herramientas/ensamblar.py
python3 pruebas/ejecutar_todas.py              # todas, con un veredicto por prueba
python3 pruebas/ejecutar_todas.py byte         # solo algunas
python3 pruebas/prueba_byte.py                 # una suelta, mostrando cada comprobación
```

**Resultados de la última ejecución completa** (4 de diciembre de 2026, sobre la versión final) **[Hecho]**:

| Prueba (`pruebas/prueba_….py`) | Qué cubre | Resultado |
|---|---|---|
| `completa` | Recorrido completo: las 14 misiones originales (las de las etapas 5 a 14 las cubren `agentes`, `colabora` y `academias`), perfiles, copia e importación, chat, glosario, reto y racha, modo rápido, tarjeta de compartir | Superada ({{N_ASSERT_COMPLETA}} `assert`), sin errores de consola |
| `regresion` | «Atrás» del navegador, chat, nombres de perfil, accesibilidad, imágenes sin servicios externos | 55 de 55 |
| `avatares` | Combinaciones de avatar, candados por nivel, guardado, etiqueta «Nuevo», lienzo | 37 de 37 |
| `byte` | Erratas y jerga, falsos positivos, memoria, órdenes, ajustes por voz, sin perfil, transparencia | 62 de 62 |
| `herramientas_logica` | Detector de datos, instrucciones, bulos y repaso (lógica pura) | 78 de 78 |
| `herramientas_pantalla` | Pantalla de las 4 herramientas, portapapeles, inyección de HTML, tamaños y nombres accesibles | 52 de 52 |
| `transparencia` | Sin peticiones externas, privacidad, racha con descanso, aviso de salida, textos neutros, compartir | 60 de 60 |
| `comodidad` | «Texto cómodo», «Menos movimiento», órdenes de Byte, sin `localStorage`, maquetación | 29 de 29 |
| `escuchar` | Escuchar el temario con voces falsas que imitan Edge, Safari y Chrome (en Windows y en Mac): barras de las 14 misiones, texto leído, pausa y parada, velocidad, elección y selector de voz, entradas rotas, respaldo sin internet, voces que cargan tarde, parada automática, sin voz y adaptación desde 320 px hasta letra al 200 % | 80 de 80 |
| `examen` | Examen en la web (`examen.html` y `docente/corregir.html`): que el alumnado no tiene las claves, guardado automático y cronómetro, entrega y archivo, validación de archivos malos y HTML inyectado, corrección automática del test, **que las sugerencias nunca cuentan sin confirmar**, qué sugiere en 16 respuestas de ejemplo, persistencia, CSV sin fórmulas peligrosas, impresión, adaptación a 5 tamaños (con letra al 200 %) y contraste en los dos temas; la agrupación por bloques (4 bloques, numeración del 1 al 20, formato y puntos de cada bloque, puntos por bloque en la corrección y en el CSV) y un solo examen al día, con el reloj atrasado | 91 de 91 |
| `mision` | Página de cada misión: el glosario con solo los términos de esa página (14 misiones, con una **comprobación independiente** en Python), las 4 ilustraciones, y el aprovechamiento del ancho de pantalla (de 390 a 2560 px: columnas, alineación, centrado y que no se desborde nada) | 52 de 52 |
| `examenes_bloque` | Exámenes de bloque: el banco (49 preguntas bien formadas), el reparto por misiones y el barajado de cada intento (reproducible con semilla), el bloqueo, el umbral (7 de 8 no aprueba, 8 de 8 sí), **un examen al día** (también con el reloj simulado a 3 y a 24 horas), retomar el examen a medias (tras salir y tras recargar), el examen sin terminar de ayer, el mejor resultado y los intentos, la migración de perfiles anteriores y de datos alterados, el ajuste de docente, el borrado, la interfaz (navegar, salir, atrás, imágenes, repaso), Byte, que **atrasar el reloj (un día, un mes o cinco años) no reabre el examen**, que adelantarlo no da ventaja, y el contraste y el móvil en los dos temas | 102 de 102 |
| `probador` | Probador de voces: lista, filtro, marca de la elección automática, escuchar con el ajuste, favoritas, resumen copiable, accesibilidad y pantallas | 26 de 26 |
| `robustez` | `localStorage` bloqueado o corrupto, nombres raros, máximo de perfiles, imágenes, vídeo, impresión | 0 hallazgos |
| `juego` | Táctil, doble clic, estrellas, salir de una misión, reloj del modo rápido, desbloqueos | 0 hallazgos |
| `textos` | Erratas, signos de apertura, espacios dobles, palabras en inglés | 0 avisos |
| `contraste` | Contraste de texto (WCAG 4,5:1 / 3:1) en 2 temas y en las pantallas, ventanas y herramientas principales | 0 elementos insuficientes |
| `maquetacion` | Desbordes con tipografía ancha forzada y letra al 200 % | 0 desbordes |
| `pantallas` | Desbordes y tamaño de botones en 7 tamaños de pantalla | 0 graves y 7 avisos esperados (fila deslizable de sugerencias del chat) |

**Nota sobre `examenes_bloque`** **[Hecho]**: con averías provocadas a propósito se comprobó que la prueba detecta quince fallos graves, entre ellos: no aplicar el límite diario, no retomar el examen a medias, no caducar el de ayer, bajar el umbral, ignorar el examen al abrir etapas, perder el mejor resultado, heredar siempre, no guardar el progreso del examen, no contar el intento al empezar y no validar los datos guardados. La propia prueba cazó dos fallos reales de Byte (la regla de deberes interceptaba «hazme el examen del bloque 1» y «quiero hacer el examen de la etapa 1» llevaba a la misión 1), y al revisarla se descubrió que un caso de datos malos pasaba por la razón equivocada y se corrigió. **Las 49 preguntas no se han probado con alumnado.**

**Nota sobre `examen`** **[Hecho]**: se comprobó con una prueba de mutación (averías provocadas a propósito) que la prueba detecta siete fallos graves: filtrar las claves a la página del alumnado, hacer que las sugerencias cuenten como nota, no neutralizar HTML, dejar pasar fórmulas en el CSV, no guardar el borrador, desbordar las tablas y bajar el contraste. **La calidad de las sugerencias solo se ha probado con respuestas de ejemplo escritas para la prueba, no con respuestas reales de alumnado.**

**Nota sobre `escuchar`** **[Hecho]**: la voz del navegador no se prueba de verdad (se sustituye por voces falsas que anotan lo que se les pide y que imitan lo documentado de Edge, Safari y Chrome); por eso no se puede comprobar cómo suena, ni que Edge y Safari reales ofrezcan esos nombres de voz. En este entorno no hay motor de Safari (WebKit) ni de Firefox, así que **solo se ha probado en Chromium**. Se comprobó con una prueba de mutación que detecta tres averías provocadas a propósito (no pararse al cambiar de pantalla, leer enlaces y trozos demasiado largos). La prueba de maquetación descubrió, además, que el selector de voz medía 19 px de alto (ya corregido). Esta prueba y la de `comodidad` descubrieron un desborde real del selector de velocidad con letra al 200 % en móvil, que ya está corregido.

**Nota sobre la prueba de contraste** **[Hecho]**: una versión anterior de esta prueba no detectaba ningún texto con contraste bajo (leía su propio código como texto y corrompía las expresiones regulares), de modo que sus «0 problemas» no eran fiables. Está corregida y se comprobó con un texto de contraste 1,9:1. Al corregirla aparecieron dos fallos reales en el tema claro (el rojo de los botones, a 4,43:1, y la etiqueta de los recursos, a 3,37:1), que ya están arreglados. El medidor ignora los elementos decorativos con `aria-hidden="true"` (por ejemplo, los números grandes de las etapas, que además llevan contorno).

**Qué NO está cubierto** **[Hecho]**:

- **Cobertura de código: No determinado.** No hay herramienta de cobertura.
- Sonido real (Web Audio), voz y vibración: solo se prueban los ajustes y la presencia de las APIs, no su efecto.
- Descarga real de la imagen y del archivo JSON en el sistema de archivos (se prueba el lienzo y la lógica).
- Firefox, Safari, dispositivos móviles reales, lectores de pantalla y usuarios reales.
- Rendimiento en dispositivos lentos (solo hay una medición simulada, de una versión anterior más pequeña).
- La calidad pedagógica del contenido: no es automatizable.

**Fragilidad conocida** **[Hecho]**: muchas comprobaciones dependen de textos exactos, así que cambiar una frase puede obligar a tocar pruebas. Algunas pruebas (`avatares`, `regresion`) redefinen utilidades que ya existen en `comun.py`.

---

## 11. Seguridad y riesgos

No se afirma que exista ninguna vulnerabilidad confirmada: **No determinado** (no hay auditoría externa ni prueba de intrusión).

| # | Observación | Tipo | Riesgo potencial | Mitigación existente |
|---|---|---|---|---|
| 1 | **No hay secretos, claves ni tokens** en el código ni en los scripts. No hay variables de entorno | **[Hecho]** | — | — |
| 2 | **0 dependencias en tiempo de ejecución** y ninguna petición a terceros al cargar | **[Hecho]** | Sin riesgo de cadena de suministro en el artefacto publicado | — |
| 3 | **{{N_INNERHTML}}** asignaciones a `.innerHTML`. Tras revisarlas, las que llevan partes variables usan solo datos constantes del propio código (títulos de misión, nombres de etapa, texto de tarjetas) | **[Hecho]** (revisión con script y a mano; no es una prueba formal) | XSS si algún día se mezcla texto de la persona | Todo lo que escribe la persona (nombre, chat, herramientas) entra con `textContent` o `createTextNode`. Una prueba inyecta `<img onerror>` y `<script>` y comprueba que no se ejecutan |
| 4 | **No hay `Content-Security-Policy`** (ni `<meta>` ni cabecera) | **[Hecho]** | Menos defensa en profundidad ante un fallo de inyección | — |
| 5 | La validación del nombre es **distinta** al crear (lista blanca de caracteres) y al importar (solo recorta a 20 caracteres) | **[Hecho]** | Un archivo de copia manipulado puede traer nombres con símbolos | Se muestran siempre con `textContent` |
| 6 | Importación de copias | **[Hecho]** | Archivos malformados o enormes | Límite de 1 MB, máx. 12 perfiles, cada perfil pasa por `normalizarPerfil`, `try/catch` general |
| 7 | **«Desbloquear todas las etapas»** y los candados del avatar son solo de interfaz: quien edite su `localStorage` o el JSON los salta | **[Hecho]** | Ninguno de seguridad (es solo estético) | — |
| 8 | `localStorage` sin cifrar | **[Hecho]** | Bajo: guarda apodo, progreso y ajustes | No se guardan datos sensibles; el nombre se limita a un apodo |
| 9 | Todas las páginas de proyecto de un mismo usuario en `usuario.github.io` comparten origen y, por tanto, `localStorage` | **[Inferencia]** (comportamiento de la plataforma web, no del código) | Otro sitio del mismo usuario podría leer o pisar las claves `chispa-ia-*` | Datos poco sensibles; claves con prefijo propio |
| 10 | `window.open` con `noopener,noreferrer`, solo `http`/`https`, y enlaces fijos en `listaRecursos` | **[Hecho]** | Redirecciones abiertas o *tabnabbing* | Aviso previo `ventana-salida` |
| 11 | Detectores con expresiones regulares (`PATRONES_DE_DATOS`, señales de bulo) | **[Hecho]** | Posible ReDoS; **no se ha demostrado su ausencia** | Cuantificadores acotados, `maxLength` de 3000 en las áreas de texto y una prueba con 10 entradas adversarias de 3000 caracteres que tarda menos de 1,5 s en total |
| 12 | Falsa sensación de seguridad: el detector de datos y el de prompts son heurísticos y no detectan todo | **[Hecho]** | Una persona puede fiarse de un «no hay datos» | Avisos visibles («Qué NO detecta esta herramienta», «es una ayuda, no un escudo») |
| 13 | Errores de `localStorage` absorbidos sin registrar | **[Hecho]** | Pérdida silenciosa de progreso | La aplicación sigue funcionando; no hay aviso a la persona |
| 14 | `document.execCommand('copy')` (obsoleto) como alternativa de copiado y `window.confirm` para borrados | **[Hecho]** | Dejarán de funcionar en algún momento | Solo se usan como respaldo / acción destructiva |
| 15 | La IP de quien visita la web la recibe el alojamiento (GitHub Pages) | **[Inferencia]** | Privacidad | La página «Privacidad» lo explica; la web no pide nada a otros dominios |
| 16 | El contenido educativo, incluidas edades mínimas de herramientas de IA, lo redactó una IA y **no lo ha revisado una persona experta** | **[Hecho]** (según el desarrollo) | Información incorrecta o desactualizada | Fecha de revisión visible (`FECHA_REVISION_HERRAMIENTAS`), enlaces a fuentes institucionales |
| 17 | La lectura en voz alta usa `speechSynthesis`. El código prefiere «Google español» y, si no está, las voces que parecen naturales. Tanto «Google español» (Chrome) como las voces «Natural» (Edge) son **voces por internet**: el navegador envía el texto leído a Google o a Microsoft | **[Hecho]** (la regla de elección; que la voz «Google español» es remota consta en el código de Chromium, y que las voces «Online» de Edge usan la nube, en Microsoft) / **[Inferencia]** (que otros navegadores hagan lo mismo con sus voces «por internet») | Que el texto leído llegue a Google o a Microsoft | Solo se lee el temario y las respuestas de Byte, nunca lo que escribe la persona; la página de Privacidad lo explica, el selector marca «por internet» las voces que lo hacen y se puede elegir una del dispositivo; sin conexión se usa una voz local |
| 18 | `docente/corregir.html` contiene las respuestas correctas y las rúbricas | **[Hecho]** | Si se publica en una web, cualquiera (incluido el alumnado) podría verlas | Está en `.gitignore`; el README lo advierte; `examen.html` no las contiene y una prueba lo comprueba |
| 19 | Los archivos de entrega los crea el alumnado y llegan de fuera | **[Hecho]** | Datos mal formados, textos enormes, HTML o scripts | `validarEntrega()` reconstruye la entrega: formato y versión, longitudes máximas y valores válidos; todo se muestra con `textContent`; límite de 1 MB y de 200 entregas; probado con archivos malos e inyección |
| 20 | El resumen en CSV lleva nombres escritos por el alumnado | **[Hecho]** | Inyección de fórmulas en una hoja de cálculo (celdas que empiezan por `=`, `+`, `-` o `@`) | `neutralizarCelda()` antepone un apóstrofo y entrecomilla; probado |
| 21 | Las entregas y las correcciones se guardan en el navegador del docente | **[Hecho]** | Datos del alumnado en un ordenador compartido | Se avisa en la página; «Borrar todo» los elimina; no salen del navegador |
| 22 | El archivo de entrega no está firmado y el cronómetro es del navegador | **[Hecho]** | El alumnado podría editar su archivo o su reloj: no hay garantía de integridad | Sin mitigar: hacer el examen con supervisión; si se necesita integridad, hace falta un servidor o la entrega por una plataforma educativa |
| 23 | Las preguntas y las respuestas correctas de los exámenes de bloque están en el código de `index.html` | **[Hecho]** | Quien abra las herramientas del navegador puede verlas | Es una evaluación formativa para repasar, no un examen vigilado ni una certificación. Para una evaluación formal, el examen del docente (`examen.html` y `docente/corregir.html`) |
| 24 | El bloqueo y el límite de un examen al día se pueden saltar en parte | **[Hecho]** | Con «desbloquear todo», editando el almacenamiento del navegador o adelantando la fecha del dispositivo se abren las etapas sin examen o se consigue un intento «extra» | **Atrasar la fecha no sirve:** el examen se considera hecho si el último fue hoy o en una fecha posterior, y una prueba lo comprueba (un día, un mes y cinco años). Adelantarla no se puede impedir sin servidor, pero no da ventaja (el intento extra gasta el día siguiente). El «desbloquear todo» es intencionado para docentes. Si el dispositivo tuvo la fecha mal al hacer un examen, el docente puede usar «desbloquear todo» |
| 25 | Los resultados de los exámenes guardados pueden venir alterados (importación o almacenamiento editado) | **[Hecho]** | Valores imposibles (mejor de 999) o campos que no son un objeto | `normalizarExamenes()` limita y descarta; probado |

---

## 12. Problemas y deuda técnica

Todos **[Hecho]** salvo que se indique.

1. **Sin herramientas de calidad:** no hay linter ni formateador para el JavaScript, ni flujo de CI (integración continua). Las pruebas hay que lanzarlas a mano.
2. **Ámbito global.** {{N_FUNCIONES}} funciones de primer nivel (más {{N_ANIDADAS}} anidadas) y {{N_LET}} variables mutables globales en un solo script, sin módulos. Riesgo de colisión de nombres, y las pruebas dependen de acceder a ese ámbito con `page.evaluate`.
3. **Nombres heredados.** Las claves de `localStorage`, el archivo exportado (`chispa-ia-perfiles.json`) y alguna clase CSS siguen llamándose «chispa» (nombre anterior de la guía). Se mantienen por compatibilidad con datos ya guardados.
4. **Validación de nombres duplicada y distinta** entre `crearPerfilNuevo()` y `normalizarPerfil()` (ver la fila 5 de la sección 11).
5. **Pruebas con textos exactos y solo en Chromium**, y con dos estilos de comprobación (`prueba()` con resultado y `hallazgo()` con gravedad). Dos pruebas repiten utilidades de `comun.py`.
6. **Tamaño.** `index.html` pesa {{TAM_HTML}} (todo en un archivo) y construye las 14 pantallas de misión al arrancar. No se ha vuelto a medir el rendimiento de la versión final: **No determinado**.
7. **Tipografías sin incluir.** Hasta que se suba la carpeta `tipografias/`, el navegador pide tres archivos que devuelven 404.
8. **Errores silenciosos** en el guardado (ver la fila 13 de la sección 11) y diálogos nativos (`window.confirm`).
9. **Convención de nombres** (decisión de diseño, no deuda): todos los identificadores del proyecto están en español. Se conservan en inglés solo los nombres que impone la plataforma (`addEventListener`, `textContent`, `type`, `files`…), los acrónimos (`html`, `svg`, `url`, `iso`) y las palabras ya aceptadas en castellano (`chat`, `spam`, `avatar`, `audio`, `vídeo`).
10. **Comentarios.** Las {{N_FUNCIONES_TOTAL}} funciones del programa y todas las de Python llevan comentario, y las líneas complejas (expresiones regulares, aritmética de bits, algoritmos) están explicadas. Como no hay una herramienta que lo exija, conviene vigilarlo en las revisiones.

11. **Lectura en voz alta.** Sin voces instaladas no hay lectura (se avisa en la barra). «Google español» solo existe en Chrome (ordenador y Chromebook) y necesita internet; en Edge y Safari no está. Se informa de que Chrome puede cortar a media frase las locuciones largas de sus voces remotas (con otra voz de Google); el corte en trozos de 180 caracteres lo evita en velocidad normal, pero a velocidad «Lenta» un trozo podría acercarse a los 15 segundos, que es donde se suele citar el corte: **no se ha comprobado con la voz real**. Si ocurriera, la lectura se quedaría parada, y habría que acortar los trozos al frenar la voz o añadir un reloj de seguridad. **No se ha probado con Edge ni Safari reales**: la elección se probó con listas simuladas basadas en lo que documentan Microsoft, Google y Apple, y la regla se apoya en los nombres de voz («Natural», «mejorada», «premium», «Siri»), que pueden cambiar. Un informe de usuarios indica que algunas voces Siri en español de México se paran con textos largos; el corte en trozos de 180 caracteres lo mitiga, pero no se ha comprobado. La pausa puede no funcionar en algunos navegadores móviles **[Inferencia]**. La calidad de la voz la pone el dispositivo, no la web. Solo se lee la teoría de las misiones, no el glosario, las herramientas ni el chat (Byte lo lee si se activa la voz en Ajustes).

12. **Corrección de las respuestas escritas: solo sugerencias.** Las sugerencias buscan palabras clave y se han probado con respuestas de ejemplo, no con respuestas reales. Pueden dar puntos a una respuesta equivocada con una palabra clave y no reconocer una buena respuesta con otras palabras; por eso nunca cuentan sin que el docente las confirme.
13. **Examen sin servidor.** No hay envío automático: el docente recibe los archivos a mano. No hay garantía de integridad (ver la fila 22 de la sección 11) y un solo examen no admite variantes.

14. **Glosario de cada misión.** Depende del texto de la teoría: un término que solo aparece en las actividades (por ejemplo, «phishing» en las tarjetas de spam) no sale, y si se cambia el texto de una misión cambia su lista. Los 28 términos aparecen en alguna misión (se añadió el temario que faltaba), pero cada uno solo sale en la misión que lo explica.

15. **Exámenes de bloque sin pilotar.** Las 49 preguntas están basadas en el temario pero no se han probado con alumnado; la exigencia (acertar las 8 preguntas, con un intento al día) la fijó el autor siguiendo la petición y es muy estricta: un solo fallo significa esperar un día; con 3 a 6 preguntas por misión, quien repite muchas veces acaba viendo casi todo el banco. Solo 7 de las 14 misiones tienen ilustración y solo 6 preguntas se apoyan en una imagen. Es evaluación formativa: no es segura frente a quien mire el código.

---

## 13. Recomendaciones priorizadas

**[Recomendación]**

| Prioridad | Recomendación | Motivo |
|---|---|---|
| **Alta** | Añadir un flujo de GitHub Actions que ensamble, ejecute `pruebas/ejecutar_todas.py` y avise si `index.html` no coincide con el ensamblado | Detecta regresiones antes de publicar. No está incluido porque no se ha podido probar |
| **Alta** | Regenerar `docs/DOCUMENTACION.md` en el mismo flujo y comprobar que está al día | Evita que la documentación se quede obsoleta |
| **Media** | Añadir ESLint (con una regla contra `innerHTML` con datos variables, p. ej. `no-unsanitized`) y un formateador | Calidad y prevención de XSS |
| **Media** | Añadir un `Content-Security-Policy` en un `<meta>` con *hashes* SHA-256 del `<script>` y `<style>` en línea, calculados al ensamblar | Defensa en profundidad sin usar `unsafe-inline` |
| **Media** | Unificar la validación de nombres en una sola función usada al crear y al importar | Elimina la inconsistencia de la fila 5 de la sección 11 |
| **Media** | Reducir el ámbito global: agrupar cada sección en un objeto o IIFE, o pasar a módulos ES | Menos colisiones y pruebas más limpias |
| **Media** | Probar también en Firefox y WebKit (Playwright) y, a mano, en un móvil y con un lector de pantalla | Hoy solo hay Chromium |
| **Media** | Volver a medir el rendimiento con la versión final y valorar construir las vistas de misión bajo demanda | El archivo ha crecido de 352 a casi 500 KB |
| **Baja** | Renombrar los identificadores «chispa» con una migración de datos | Coherencia |
| **Baja** | Sustituir `window.confirm` por un diálogo propio accesible y `execCommand('copy')` por una alternativa vigente | Obsolescencia |
| **Baja** | Medir cobertura de código con la herramienta de cobertura de Playwright | Saber qué falta probar |
| **Alta** | Probar la lectura en voz alta en un Chrome, un Edge y un Safari reales (Windows, Chromebook, iPad, iPhone), sobre todo a velocidad «Lenta» con «Google español» con `herramientas/probador-de-voces.html` y ajustar la regla de nombres si hace falta | Es lo único que no se ha podido comprobar y es donde más se nota la calidad de la voz |
| **Alta** | Probar los exámenes de bloque con alumnado real: ajustar la dificultad y el mínimo para aprobar, y ampliar el banco (hoy 49 preguntas) | Hoy no se han pilotado |
| **Media** | Probar el examen con respuestas reales de alumnado y ajustar los grupos de palabras de las sugerencias (`examen_claves.js`) | Hoy solo se han probado con ejemplos escritos a propósito |
| **Media** | Probar `examen.html` y `docente/corregir.html` en Firefox, Safari y una tableta | Hoy solo hay Chromium |
| **Baja** | Variantes del examen (mezclar el orden de las opciones o crear varios modelos) | Reducir copias |
| **Baja** | Si se necesita integridad: entrega por una plataforma educativa o un servidor que firme las entregas | Ver la fila 22 de la sección 11 |
| **Baja** | Ampliar la lectura en voz alta al glosario y a las herramientas, resaltar la frase que se está leyendo y permitir órdenes como «léeme la misión 3» a Byte | Mejor experiencia para quien lee con dificultad |
| **Baja** | Avisar a la persona si falla el guardado en `localStorage` | Evita pérdida silenciosa |
| **Baja** | Quitar de `prueba_avatares.py` y `prueba_regresion.py` las utilidades repetidas y usar las de `comun.py` | Menos duplicación |

---

## 14. Documentación faltante

Información que **no puede deducirse del código** y conviene añadir a mano:

- **Licencia** del código y del contenido (el README dice «elige la licencia»; no hay `LICENSE`).
- **Responsable y contacto** (por ejemplo, para la página «Privacidad» si se usa en un centro).
- **Política de navegadores y dispositivos soportados.**
- **Proceso de revisión del contenido educativo:** quién lo revisa, con qué frecuencia, y cómo actualizar la guía de herramientas de IA y la fecha `FECHA_REVISION_HERRAMIENTAS`.
- **Guía para añadir una misión o un motor de juego**, con su CSS y sus pruebas.
- **Procedimiento de despliegue verificado** (configuración real de GitHub Pages, dominio, rama).
- **Guía de contribución, registro de cambios (`CHANGELOG`) y política de versiones** (la `version: 3` del código es solo el esquema de datos).
- **Esquema formal (JSON Schema)** del archivo de copia.
- **Decisiones de diseño y su razón**: por qué un bot de reglas y no una IA generativa, por qué un único archivo, por qué el nombre heredado «chispa».
- **Requisitos de accesibilidad objetivo** (nivel WCAG buscado) y resultados de pruebas con personas.

---

## 15. Preguntas pendientes

1. ¿Qué **licencia** se quiere aplicar al código y al contenido?
2. ¿Qué **navegadores y versiones** se quieren soportar oficialmente?
3. ¿Quién es el responsable de privacidad o la persona de contacto si se usa en un centro educativo?
4. ¿Se usará un dominio propio o solo `usuario.github.io/…`? (afecta al origen compartido de `localStorage`)
5. ¿Ha revisado el contenido una persona experta (pedagogía, privacidad, IA)? ¿Quién y cuándo?
6. ¿Se publicarán las carpetas opcionales `tipografias/` e `imagenes/` y el vídeo `explicacion.mp4`?
7. ¿Se quiere añadir el flujo de integración continua recomendado en la sección 13?
8. ¿Se quiere ampliar la lectura en voz alta (glosario, herramientas, resaltado de lo que se lee)?
9. ¿`docente/corregir.html` se usará solo en el ordenador del docente, o se quiere protegerlo con una clave y publicarlo?
10. ¿Se mantienen los nombres heredados «chispa» o se migran las claves de almacenamiento?

---

## Apéndice A. Índice completo de funciones

Generado automáticamente a partir del código del `<script>` principal de `index.html` ({{N_FUNCIONES}} funciones de primer nivel), agrupadas por sección. La descripción es el comentario que precede a la función en el código; «—» indica que no tiene comentario. **No incluye** funciones anidadas ni las del `<script>` de la cabecera (que aplica tema y ajustes de lectura antes de pintar).

{{APENDICE_FUNCIONES}}

---

## Apéndice B. Índice de funciones del examen

Generado automáticamente a partir de los bloques `fuente/js/examen_*.js` ({{N_FUNCIONES_EXAMEN}} funciones de primer nivel), agrupadas por bloque. La descripción es el comentario que precede a la función. Los datos de las preguntas y de las claves no son funciones y no aparecen.

{{APENDICE_EXAMEN}}
