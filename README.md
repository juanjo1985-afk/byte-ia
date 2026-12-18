# Byte IA: aprende inteligencia artificial con criterio

Aplicación web educativa y gamificada para entender qué es la inteligencia artificial, cómo funciona, qué errores
comete, qué herramientas existen y cómo usarla con criterio. El escenario decidido por Juanjo el 17 dic 2026 es **familias en casa**, con esta promesa: **aprender IA jugando, sin cuentas y sin que los datos salgan del dispositivo**. Está pensada para alumnado de **1.º de ESO (11-13 años, fijado por Juanjo el 17 dic 2026)** en España y se juega desde el móvil, la tableta o el ordenador. Cada familia es responsable de los datos guardados en su dispositivo; no hay servidor propio con datos de menores. Juan Jose Gonzalez Gasalla consta como responsable del proyecto y de sus firmas, no como receptor de esos datos.

La web que se publica es **un único archivo** (`index.html`): sin instalaciones, sin servidor propio y sin claves. El código
fuente, en castellano y comentado, está en la carpeta `fuente/` y se ensambla con un script.

**Contenido en JSON como fuente única.** Todo el contenido educativo y de interfaz vive en `contenido/` (castellano en
`contenido/es/`, catalán en `contenido/ca/traducciones.json`, manifiesto y esquemas incluidos). El JavaScript de
`fuente/js/` es solo el motor: lógica, selectores y patrones de seguridad del chat. Al ensamblar,
`herramientas/ensamblar.py` incrusta los JSON dentro de `index.html` y `examen.html` y rellena los textos de las
plantillas, así las páginas siguen funcionando como archivo local. Para cambiar un texto o una misión se edita el
JSON, se valida con `python3 herramientas/validar_contenido.py` y se reensambla.

## Qué incluye

- **42 misiones en 15 etapas**. Las etapas 1 a 4 (Empezamos, Subimos de nivel, Modo experto y Pon a prueba tu criterio) se abren una tras otra; al aprobar el examen del bloque 4 se abren a la vez, y en cualquier orden, las etapas 5 a 15, que en el mapa van plegadas en un grupo: **Agentes**, **Colabora con la IA** (método 4D, límites de un modelo, proyectos y skills, MCP y subagentes) y ocho etapas de conceptos generales (pedir y revisar, experimentar y diseñar agentes, buscar con criterio, la nube, redes neuronales y GPUs, modelos abiertos, evaluar y apoyarse en documentos, datos y criterio humano), cada una inspirada en una academia de IA, y una etapa final, **Criterio con IA** (cómo escribe una IA, cuánto gasta, voces e imágenes falsas y cuándo es mejor no usarla). Cada misión da hasta 3 estrellas: 126 en total. Los niveles del jugador son ocho: Principiante, Aprendiz, Pro, Experto, Leyenda, Maestro, Sabio y Mito (con 0, 7, 16, 28, 40, 60, 85 y 105 estrellas). Las misiones 25, 27, 29, 31, 32, 35, 37, 39 y 40 son **laboratorios**: se elige qué probar, se ven resultados simulados escritos a mano y se saca una conclusión.
- **Byte**, una guía con la que se puede chatear. Es un bot de reglas, no una IA generativa: si no sabe algo, lo dice. Entiende erratas y jerga, recuerda de qué se hablaba, obedece órdenes («llévame a la misión 5», «pon el modo claro») y explica cómo ha decidido con el botón «¿Por qué has dicho eso?».
- **Herramientas de Byte**: detector de datos personales, mejorador de prompts, comprobador de bulos, **constructor de agentes** (se diseña un agente ficticio y una misión simulada enseña qué cambia según las herramientas, la memoria y los límites que se le dan; no usa ninguna IA) y repaso de los términos del glosario. Todo se calcula en el dispositivo.
- **Perfiles** de alumnado en el mismo dispositivo, con un avatar personalizable: 6 skins y piezas sueltas (cabeza, cara, color y efecto) que se **desbloquean al subir de nivel**.
- **Escuchar el temario**: cada misión tiene una barra para **oír su teoría en voz alta**, con pausa, parada, tres velocidades (lenta, normal y rápida) y selector de voz. Es útil para quien lee con dificultad o prefiere escuchar. Elige sola la voz en español más natural que encuentre: «Google español» en Chrome, las voces «Natural» en Edge y las «mejoradas» o «premium» en Safari (si están descargadas), y recuerda la que elijas. Necesita un navegador con voz en español.
- **Examen de 24 preguntas** con corrección asistida para el docente (`examen.html` y `docente/corregir.html`): el test se corrige solo y las respuestas escritas se corrigen con una rúbrica. Ver «Examen en la web» más abajo.
- **Exámenes por bloques** (uno al final de cada etapa): hay que aprobar el examen de una etapa para abrir la siguiente. Ver «Exámenes por bloques» más abajo.
- **Reto del día** con racha, **modo rápido** de 30 segundos, **glosario** de 52 términos y **tarjeta de progreso** para compartir (sin nombre). En cada misión, el botón del glosario enseña solo los términos que aparecen en esa página, con la opción de ver todos.
- Mapa de las **IA más conocidas** y para qué se usa cada una, con las edades mínimas. Incluye también los **modelos abiertos** (por ejemplo, Hugging Face) y los **agentes** de las apps de trabajo. Es información orientativa que cambia rápido y que no sustituye a las condiciones de cada servicio.
- **Comparar IA**, una pestaña de las Herramientas de Byte con tres retos «el duelo de las inteligencias»: misma pregunta, tres respuestas de ejemplo (Modelo A, B y C, escritas a mano, que no son de ninguna IA real ni de ninguna marca). Hay que elegir la mejor razonada y marcar lo que no se creería sin comprobar. Enseña que no importa qué IA es «la mejor», sino comprobar si ha hecho bien su trabajo.
- Tema claro y oscuro, sonidos, vibración y voz opcionales, y diseño adaptable a cualquier pantalla.

La web aprovecha el ancho de la pantalla: en un portátil o un ordenador las misiones de cada etapa se ven en una sola fila, y en tableta y móvil se adaptan.

## Cómo publicarlo con GitHub Pages

1. Crea un repositorio **público** (por ejemplo, `byte-ia`).
2. Sube **el contenido** de esta carpeta (no la carpeta en sí): **Add file → Upload files** y arrastra los archivos y carpetas. GitHub admite hasta **100 archivos por subida** y 25 MB por archivo; este proyecto tiene menos de 100. Pulsa **Commit changes**.
   - Lo único imprescindible para que la web funcione es `index.html`. El resto (`fuente/`, `herramientas/`, `pruebas/`, `docs/`) es el código y su documentación.
3. Ve a **Settings → Pages**. En **Build and deployment → Source**, elige **Deploy from a branch**, rama `main` y carpeta `/ (root)`, y pulsa **Save**.
4. Espera uno o dos minutos. La dirección será `https://juanjo1985-afk.github.io/byte-ia/`.

Con una cuenta gratuita, GitHub Pages solo funciona con repositorios públicos. El archivo vacío `.nojekyll` evita que GitHub procese la web con Jekyll (no hace falta, pero acelera la publicación). Si tu sistema no te deja subir archivos que empiezan por punto, créalo en GitHub con **Add file → Create new file**.

## Estructura del proyecto

```
byte-ia/
├── index.html            La aplicación completa (generada: no se edita a mano)
├── examen.html           El examen para el alumnado (generada; no contiene las respuestas)
├── docente/                      PRIVADA: la corrección del docente (corregir.html) y las claves del examen. NO se sube (está en .gitignore)
├── README.md             Este archivo
├── requisitos.txt        Dependencia de las pruebas (Playwright)
├── .gitignore  .nojekyll
├── fuente/               Código fuente
│   ├── plantilla.html    Esqueleto del documento, con marcadores {{nombre.ext}}
│   ├── estilos.css       Todos los estilos
│   ├── html/             Trozos de HTML (barra superior, guía, ventana del vídeo, diapositivas)
│   └── js/               El programa: 20 bloques de la web y 5 del examen
├── herramientas/         ensamblar.py (fabrica las páginas), validar_contenido.py,
│                         construir_dist.py, informe_pruebas.py, empaquetar.py…
├── pruebas/              Pruebas estáticas, de navegador y unitarias (unitarias/)
├── docs/                 Documentación MkDocs (guia/ por tareas; histórico aparte)
├── contenido/materias/   Materias genéricas solo JSON + manifiesto (prueba/)
├── tipografias/          Solo LICENCIAS.txt: tipografías del sistema como diseño
│                         (decisión de Juanjo, 17 dic 2026); sin .woff ni 404
├── explicacion.mp4       (opcional) Vídeo de la ventana «Ver explicación animada»
└── imagenes/             (opcional) Ilustraciones del docente para las misiones 1 a 5, 7 y 8
    ├── mision1-comparacion.png
    ├── mision2-ejemplo-instruccion.png
    ├── mision3-alucinacion.png
    └── mision4-ultrafalso.png
```

- Si no existe `explicacion.mp4`, la ventana muestra una explicación en diapositivas.
- Las misiones 1 a 5, 7 y 8 llevan una ilustración dibujada en el propio código, así que no necesitas subir nada. Si prefieres usar tus propias imágenes, súbelas a `imagenes/` con esos nombres y se usarán en su lugar. Si ya habías subido imágenes con los nombres antiguos (`mision2-ejemplo-prompt.png`, `mision4-deepfake.png`), renómbralas.
- Mientras no existan las carpetas opcionales, el navegador mostrará algún aviso 404 en la consola: es normal.

## Tipografías del sistema

Decisión de Juanjo (17 dic 2026, caso 13): la web usa las tipografías
del sistema como diseño. No se distribuye ni se pide ningún archivo de
letra de terceros (sin `.woff`), así que no hay peticiones que puedan
dar 404 y no aplica ninguna licencia de tipografía a lo servido. La
carpeta `tipografias/` conserva solo el registro de la decisión en
`LICENCIAS.txt`; si algún día se aportan letras propias, habrá que
registrar allí su origen y licencia antes de distribuirlas.

## Desarrollo

Solo hace falta Python 3 para ensamblar la web. Para las pruebas, además, Playwright:

```bash
pip install -r requisitos.txt
playwright install chromium

python3 herramientas/ensamblar.py --publico       # genera index, examen y materias
python3 herramientas/validar_contenido.py         # contenido JSON válido
python3 pruebas/prueba_accesibilidad.py           # accesibilidad y materia de prueba
mkdocs build --strict                             # documentación (site/, no se entrega)
```

- **No edites `index.html`**: se genera. Cambia los archivos de `fuente/` y vuelve a ensamblar.
- Para actualizar la web publicada, ensambla y sube de nuevo `index.html` (y los archivos de `fuente/` que hayas tocado).
- Las pruebas copian `index.html` a una carpeta temporal y lo sirven en un puerto libre; las capturas que generan van a `pruebas/salida/`, que Git ignora.
- La documentación técnica completa (arquitectura, funciones, almacenamiento, seguridad, riesgos y recomendaciones) está en [`docs/DOCUMENTACION.md`](docs/DOCUMENTACION.md).

### Convenciones del código

- **Todo en castellano**: nombres de funciones, variables, constantes, clases CSS, identificadores y comentarios. Se mantienen en inglés solo los nombres que impone la plataforma (`addEventListener`, `textContent`, `type`, `files`…), los acrónimos (`html`, `svg`, `url`, `iso`) y las palabras ya aceptadas en castellano (`chat`, `spam`, `avatar`, `audio`, `vídeo`).
- **Cada función lleva un comentario** que explica qué hace, y las líneas complejas (expresiones regulares, aritmética de bits, algoritmos) llevan el suyo.
- El texto que escribe el alumnado nunca se inserta como HTML: se usa `textContent`.

## Elegir la voz

Si la voz que elige sola no te gusta, hay dos formas de cambiarla:

- En la barra **«Escuchar la teoría»** de cualquier misión, el selector **Voz** lista las voces en español de tu dispositivo. La elección se recuerda.
- (Histórico, ya no existe en el repo) Con la página `herramientas/probador-de-voces.html` podías oír cada voz con un texto de la propia web, probar velocidad y tono, y marcar tus favoritas. Una vez publicada la web, se abre en `https://juanjo1985-afk.github.io/byte-ia/herramientas/probador-de-voces.html`, también desde un móvil o un iPad. No guarda nada fuera de tu navegador.

Las voces dependen de cada dispositivo. En **Chrome** (ordenador y Chromebook) la web usa «Google español», que necesita internet. Para mejorarlas: en **Edge** (Windows) aparecen voces «Online (Natural)»; en **iPhone y iPad**, *Ajustes → Accesibilidad → Contenido leído → Voces* permite descargar voces de calidad mejorada o premium; en **Android**, mantén actualizados los «Servicios de voz de Google».

## Exámenes por bloques

Cada etapa termina con un examen. **Para abrir la etapa siguiente (de la 2 a la 4), para abrir las etapas 5 a 15 (con el examen del bloque 4) y para conseguir el diploma de la etapa 1, hay que completar sus misiones y aprobar el examen, que se aprueba con 6 de las 8 preguntas (el 75 %).**

- **Agrupado por bloques:** hay un examen por etapa, con preguntas de las misiones de esa etapa (2 de cada misión; 4 de cada una en la etapa 4). Cada pregunta dice de qué misión es. Solo se puede hacer **después de completar las misiones previas** de su bloque.
- **Solo se puede hacer una vez al día.** Si no se aprueba, hay que esperar a mañana. Aprobarlo también gasta el día: repetirlo para practicar tampoco se puede hasta mañana. **Atrasar la fecha del dispositivo no reabre el examen** (se considera hecho si el último fue hoy o en una fecha posterior); adelantarla no se puede impedir sin servidor, pero tampoco da ventaja, porque el intento «extra» gasta el día siguiente.
- **Si se sale a mitad, se guarda:** se puede retomar el mismo examen (mismas preguntas y respuestas ya dadas) el mismo día, también después de recargar la página, pero no se puede empezar otro distinto. Un examen sin terminar de un día anterior ya no se retoma: cuenta como un intento sin resultado.
- Las preguntas se sacan de un banco de 185 (entre 12 y 16 por etapa) y las opciones se barajan, así que cada intento puede traer preguntas distintas. Algunas se apoyan en un dibujo de las misiones.
- **Si no se aprueba**, la pantalla de resultado enseña **qué se ha fallado**, la respuesta correcta y su explicación, con botones para **repasar esa misión** y **ver su glosario**. Mientras tanto, la etapa siguiente sigue bloqueada. Se guarda el mejor resultado.
- **Quien ya tenía progreso no pierde nada:** las etapas que había completado antes de que existieran los exámenes cuentan como superadas. La exigencia se aplica a lo que complete a partir de ahora.
- **Para docentes:** el ajuste «Desbloquear todas las etapas y no exigir los exámenes de bloque» (pantalla de perfiles) salta el bloqueo.
- Byte sabe explicarlo («¿cómo funciona el examen del bloque?») y llevarte a él («hazme el examen del bloque 1»), y si hoy ya se hizo, te lo dice.

**Ajustar la exigencia.** Con 6 de 8, un fallo o dos no impiden aprobar, pero sigue habiendo un intento al día. Si quieres exigir más, cambia `ACIERTOS_PARA_APROBAR` en `contenido/es/examenes-bloque.json` (8 sería acertarlas todas) y ejecuta `python3 herramientas/ensamblar.py`. Las pruebas de `pruebas/prueba_examenes_bloque.py` están escritas para 6 de 8.

**Límites.** Es una evaluación **formativa**: las preguntas y las respuestas están en el código de la página y el límite diario se apoya en la fecha del dispositivo (que se puede adelantar o cambiar borrando los datos del navegador), así que no sirve para certificar ni es a prueba de trampas. Para una evaluación formal, usa el examen del docente (más abajo). Las 49 preguntas están basadas en el temario pero **no se han probado todavía con alumnado**.

## Examen en la web

Hay un examen de **23 preguntas** (13 de test, 4 de verdadero o falso, 4 de respuesta corta y 2 casos prácticos; 45 minutos; 11,5 puntos) basado exclusivamente en el temario de la web. Son dos páginas:

- **`examen.html`** es para el alumnado. Se sube a GitHub Pages con el resto y se comparte el enlace (`https://juanjo1985-afk.github.io/byte-ia/examen.html`). Las 23 preguntas están **agrupadas en los 4 bloques** de las etapas (Empezamos, Subimos de nivel, Modo experto y Pon a prueba tu criterio) y numeradas del 1 al 23 siguiendo los bloques; cada pregunta dice su formato. **Solo se puede hacer un examen al día** por dispositivo: tras entregar, el botón de empezar otro se activa a partir del día siguiente. Guarda las respuestas en el navegador mientras se hace, y al terminar descarga un archivo `examen-ia-nombre.json` que el alumno entrega a su docente. **No contiene las respuestas correctas.**
- **`docente/corregir.html`** es para el docente. Se carga con los archivos de entrega: el test y el verdadero o falso se corrigen solos, y las respuestas escritas se corrigen con una rúbrica de criterios y puntos. Se pueden descargar los resultados de la clase en CSV (una columna por bloque) e imprimir un informe por alumno.

**Cómo se corrigen las respuestas escritas.** La página sugiere una puntuación buscando palabras clave, pero **no entiende la respuesta**: puede puntuar una respuesta equivocada que use una palabra clave, o no reconocer una buena escrita con otras palabras. Por eso **una sugerencia nunca cuenta en la nota hasta que el docente la confirma**, y la nota se muestra siempre en dos versiones: la confirmada y la que saldría si se aceptaran todas las sugerencias. La corrección es del docente; la página solo le ahorra tiempo. Las sugerencias se han probado con respuestas de ejemplo, no con respuestas reales de alumnado.

**Importante: `docente/corregir.html` contiene las respuestas correctas.** Por eso está en `.gitignore` y **no debe subirse a GitHub**: se genera en tu ordenador con `python3 herramientas/ensamblar.py` (o se guarda aparte) y se abre con doble clic; funciona sin internet. Todo ocurre en el navegador: las entregas no se envían a ningún sitio. Se guardan en el ordenador del docente para no perder la corrección; si es compartido, pulsa «Borrar todo» al terminar.

**Limitaciones.** No hay servidor, así que la entrega es un archivo que el alumnado lleva a su docente, y no hay garantía de integridad: el archivo no está firmado y el cronómetro es del propio navegador. Para un examen formal, hazlo con supervisión.

## Comodidad y accesibilidad

En **Ajustes** hay dos opciones que valen para todo el dispositivo: **Texto cómodo** (más espacio entre líneas y letras, y tipografía sencilla en los títulos) y **Menos movimiento** (sin animaciones ni confeti). Byte también las cambia si se lo pides («activa el texto cómodo», «quita las animaciones»).

## Privacidad

- El progreso, los perfiles y los ajustes se guardan **solo en el navegador del dispositivo** (`localStorage`). No hay servidor ni cuentas.
- El chat con Byte funciona en el propio dispositivo: lo que se escribe no se envía a ningún sitio.
- La página **no pide nada a otras webs**: ni tipografías, ni imágenes, ni estadísticas. Lo único que ve quien la aloja (GitHub Pages) es la dirección IP de cada visita, como en cualquier web.
- La **lectura en voz alta** usa las voces de tu dispositivo o de tu navegador y elige la más natural. En Chrome («Google español») y en Edge (voces «Natural») las voces funcionan por internet: tu navegador envía a Google o a Microsoft el texto que se lee, que es el temario y las respuestas de Byte, nunca lo que escribes tú. El selector de voz marca como «por internet» las que lo hacen, y se puede elegir una del dispositivo. Sin conexión, la lectura sigue con una voz del dispositivo.
- Hay una página de **Privacidad** (enlace al pie de la web) con todo esto explicado en lenguaje claro.
- Los enlaces de «Para saber más» pasan por un aviso antes de salir de la web, y solo se abren si la persona lo confirma.
- Cada misión de las etapas 6 a 14 tiene un enlace «Para saber más» a la academia que la inspira (Claude Academy, OpenAI Academy, Microsoft AI Skills Navigator, Google AI Essentials, AWS Skill Builder, NVIDIA Deep Learning Institute, Hugging Face Learn, DeepLearning.AI e IBM SkillsBuild), con un aviso de coste, edad o cuenta. Las descripciones se comprobaron en diciembre de 2026 y estas ofertas cambian: revísalas antes de usarlas en clase. Los enlaces de IBM y DeepLearning.AI no se comprobaron en una búsqueda, solo se escribieron de memoria.
- El mensaje de la guía se esconde solo, y tiene una ✕ para cerrarlo; el resto del globo no tapa los botones de debajo.
- Los perfiles se pueden guardar en un archivo y cargar en otro dispositivo (**Herramientas de Byte**).

## Mantenimiento

- La guía de IA (misión 10) está revisada a fecha de **3 de diciembre de 2026**. Las herramientas y sus edades mínimas cambian rápido: conviene revisarla de vez en cuando.
- Los personajes y los dibujos son originales. No se usan personajes de videojuegos con derechos de autor.

## Atribución

La misión 19 (el método 4D; antigua 18) adapta el marco **AI Fluency** de Rick Dakan y Joseph Feller (copyright 2025 Rick Dakan, Joseph Feller y Anthropic, licencia CC BY-NC-SA 4.0, consultado el 14 dic 2026 en el curso «AI Fluency: Framework & Foundations» de Claude Academy; ver `docs/REFERENCIA_AI_FLUENCY.md`). Byte IA Academy es independiente: no es un curso ni un certificado de Anthropic (atribución, uso no comercial y compartir igual). Los textos de Byte están escritos con otras palabras y adaptados a la edad del alumnado; si reutilizas esa parte, mantén la atribución y revisa que tu licencia sea compatible. Las misiones 22 a 37 (etapas 7 a 14) están inspiradas en los temas que trabajan OpenAI Academy, Microsoft Learn, Google, AWS Skill Builder, NVIDIA Deep Learning Institute, Hugging Face Learn, DeepLearning.AI e IBM SkillsBuild. No copian contenido de esas academias, no son material oficial y Byte no está afiliado a ninguna: enseñan conceptos generales y no se han contrastado con sus catálogos reales. Las misiones 19 a 21 se apoyan en ideas generales sobre modelos de lenguaje, proyectos y artefactos, skills, MCP y subagentes: Byte las enseña sin depender de ninguna marca y sin que el alumnado tenga que usar ningún servicio externo (varios de esos servicios no admiten a menores de 18 años).

## Material privado del docente (carpeta `docente/`)

- `docente/claves/examen_claves.js` guarda **las respuestas del examen** y `docente/corregir.html` es la página de corrección; se genera con `python3 herramientas/ensamblar.py` (si no están las claves, solo se generan las páginas públicas).
- **Nunca se suben a GitHub.** `.gitignore` lo evita si trabajas con Git. **Ojo:** si subes archivos arrastrándolos a la web de GitHub, `.gitignore` no se aplica. Sube solo lo de la raíz que está en la lista de permitidos (`index.html`, `examen.html`, `README.md`, `LICENSE`, `NOTICE`, `AVISO_LEGAL.md`, `requisitos.txt`, `.nojekyll` y las carpetas `fuente`, `herramientas`, `pruebas`, `docs`, `tipografias` y `modulos`), nunca `docente/`.
- `python3 pruebas/prueba_publicacion.py` comprueba que nada privado está en las páginas públicas, que la raíz solo tiene archivos permitidos y, si es un repositorio de Git, que no hay archivos privados versionados ni en su historial.
- **Si las claves estuvieron públicas alguna vez, borrarlas no basta:** el historial de Git las conserva. Hay que reescribir el historial (por ejemplo, `git filter-repo --invert-paths --path fuente/js/examen_claves.js --path corregir.html`, tras hacer una copia de seguridad y sabiendo que obliga a forzar la subida) o crear un repositorio nuevo, y **renovar las preguntas y las claves del examen**. No lo he podido probar en tu repositorio.

## Política de seguridad del navegador (CSP parcial)

`index.html`, `examen.html` y la corrección privada llevan una etiqueta `Content-Security-Policy` que le dice al navegador que **no se conecte con otros sitios** (`connect-src 'self'`) ni cargue imágenes, fuentes o medios de fuera, que no use plugins, que no cambie la dirección base y que no envíe formularios. Es una protección **parcial**: no prohíbe el código escrito dentro de la propia página (la web tiene todo su código en `index.html`, y varias pruebas y `qa-completo.html` dependen de ejecutar código dentro de ella), así que no frena un código inyectado que se ejecute en la página. `python3 pruebas/prueba_csp.py` comprueba que la política está declarada, que no salta ninguna infracción al usar la web (también abierta desde el disco) y que el navegador bloquea de verdad una conexión y una imagen de otro sitio. Si algún día cambias a un alojamiento que permita cabeceras HTTP, conviene revisar una política estricta.

## Publicación controlada (opcional)

`python3 herramientas/construir_dist.py` genera `dist-publico/` con **solo** los archivos de la lista de permitidos (`index.html`, `examen.html`, `.nojekyll`, las tipografías, los JSON/MD de `modulos/` y `LICENSE`, `NOTICE` y `AVISO_LEGAL.md` desde la aprobación del responsable del 17 dic 2026; `qa-completo.html` NO entra, es diagnóstico interno) y falla si encuentra algo privado. Publicar esa carpeta, y no la raíz del repositorio, evita que un archivo interno se publique por accidente. El flujo `.github/workflows/publicar.yml` lo hace solo en GitHub Actions: construye `dist-publico/`, ejecuta las pruebas y solo despliega desde `main` si la aprobación legal consta registrada (ver `docs/REGISTRO_REVISION_LEGAL.md`); abrir la puerta no autoriza por sí solo el despliegue.

## Ficha para familias y docentes

La web trae una ficha («Para familias y docentes», en el pie de página) con la edad, lo que se aprende, cómo se organiza, qué datos se guardan, qué puede hacer el adulto y los límites. El contacto se escribe en `CONTACTO_DE_LA_FICHA`, en `contenido/es/datos.json`; mientras esté vacío, el apartado «Contacto» no se muestra.

## Estado tras la auditoría (diciembre de 2026)

- **Carpeta canónica:** el código se edita solo en `fuente/`. Las tipografías son las del sistema (caso 13); `tipografias/` solo guarda el registro de la decisión.
- **Pruebas (histórico):** `ejecutar_todas.py` ya no existe; las suites actuales están en `docs/guia/pruebas.md` y se ejecutan una a una. No admiten ejecución en paralelo; si se lanzan a la vez, muchas fallan sin que haya un fallo real.
- **Examen de bloque:** se aprueba con **6 de 8** aciertos (`ACIERTOS_PARA_APROBAR` en `contenido/es/examenes-bloque.json`). Todas las preguntas tienen 4 opciones y se barajan en cada intento.
- **Copia de seguridad:** se descarga como `byte-ia-perfiles.json`. No cambies la clave interna donde el navegador guarda los perfiles (`chispa-ia-perfiles-v3`) o se perderían los perfiles ya guardados.
- **Las estrellas no son evidencia de evaluación:** se guardan en el navegador y se pueden editar. Para evaluar, usa el examen del docente.
- **Para docentes:** guía completa en `docs/guia-docente.md`. `docente/corregir.html` contiene las respuestas: no lo publiques ni lo compartas con el alumnado; no tiene contraseña ni cifrado y su única protección es no publicarlo.
- **Navegadores:** probado en Chrome (Chromium). Edge se comprueba a mano. Firefox y Safari **no están verificados**.
- **Accesibilidad:** comprobada con pruebas automáticas (teclado, foco, contraste, tamaño de los objetivos). El responsable asumió publicar **sin prueba con lector de pantalla ni dispositivos físicos** el 17 dic 2026 y **no se declara conformidad WCAG**.

## Licencia (aprobada por el responsable; sin revisión jurídica externa)

El 17 de diciembre de 2026, Juan Jose Gonzalez Gasalla aprobó como
responsable del proyecto `LICENSE` (MIT), `NOTICE` y `AVISO_LEGAL.md`
(versión 2026-12-17) y autorizó abrir la puerta legal. **No consta revisión
jurídica externa** y no debe citarse como firma de una persona jurista.
`LICENCIA_PUBLICADA` vale `true` en `contenido/es/datos.json`, el pie de
licencia de la web se muestra y `herramientas/construir_dist.py` incluye los
tres archivos en `dist-publico/`. El código va bajo MIT y los contenidos
educativos bajo CC BY-NC-SA 4.0; las tipografías son las del sistema, sin
archivos de terceros. La atribución de la misión 19 fue aprobada por el
responsable el 17 dic 2026, sin verificación externa ni legal, y desplegar
sigue necesitando autorización expresa y destino elegidos.

## QA de aceptación en Chrome (modo debug)

(Histórico, ya no existe) `pruebas/qa_chrome_debug.py` era la comprobación final en un navegador real: chat de seguridad, opciones de los exámenes, enlaces y aviso de
salida, importación manipulada, objetivos de 24 px, contraste alto, ruta recomendada, reanudar actividades y carga simulada con CPU lenta y 3G.
Además recorre **todas las pantallas y diálogos** (perfiles, mapa, las 42 misiones, las 6 herramientas, reto, diploma, examen de bloque, chat, `examen.html` y `docente/corregir.html`) en portátil (1366×768 y 1920×1080), iPhone 14, un Huawei Mate **aproximado**, un Pixel 7 y tableta (iPad vertical y horizontal y Galaxy Tab S4), y mide desbordes, objetivos de 24 px, nombres accesibles y errores de consola. Los móviles se emulan en Chromium (el iPhone usa Safari real solo si tienes WebKit instalado). Opciones: `--dispositivos portatil,iphone14,huawei,pixel7,tablet`, `--misiones todas|muestra` y `--capturas [carpeta]`, que guarda una captura JPEG de cada pantalla y dispositivo más un `indice.html` para revisarlas a ojo (sin `--misiones muestra`, unas 300 capturas y más de 50 MB). Informa PASA, AVISO, FALLA o NO VERIFICABLE por prueba y lo escribe en `pruebas/salida/informe_qa_chrome.txt`. No sustituye a la suite
(`ejecutar_todas.py`, que se ejecuta una a una, no en paralelo) ni a la revisión de personas: lo que un script no puede medir sale como NO VERIFICABLE.

    chrome --remote-debugging-port=9222 --user-data-dir=/tmp/perfil-qa      # abre Chrome en modo debug
    python3 pruebas/qa_chrome_debug.py --cdp http://localhost:9222           # contra la copia local
    python3 pruebas/qa_chrome_debug.py --cdp http://localhost:9222 --url https://juanjo1985-afk.github.io/byte-ia/   # contra la web publicada


## QA completo en el propio dispositivo (`qa-completo.html`)

Para probar en un móvil, una tableta o un portátil reales (donde no se puede conectar un script), `qa-completo.html` hace el recorrido **dentro del navegador**:
abre la app en un marco de la misma página, **juega las 42 misiones y los 15 exámenes de bloque con respuestas correctas**, abre todas las pantallas y diálogos y mide desbordes,
objetivos de 24 px, nombres accesibles y errores de consola. También comprueba el chat de seguridad, la importación manipulada, la ruta recomendada, reanudar actividades y el glosario.
El informe sale en pantalla (PASA, AVISO, FALLA o NO VERIFICABLE), con botones para copiarlo o descargarlo. No envía nada a ningún sitio.

1. Sube `qa-completo.html` a la raíz del repositorio, junto a `index.html` (tiene que estar en el mismo sitio para poder abrir la app). Bórralo cuando termines si no quieres que quede publicado.
2. Abre `https://TU-USUARIO.github.io/byte-ia/qa-completo.html` en cada dispositivo y navegador, pulsa **Empezar el QA** y espera (en un portátil, menos de un minuto; en un móvil, algo más).
3. Pulsa «Copiar el informe» y pásalo.

Con `?auto=1` empieza solo y con `?misiones=muestra` hace solo una muestra. El script de Python lo lanza en los perfiles emulados con la opción `--jugado`.


## Seguridad: No relajar la CSP (caso 27, 18 dic 2026)

La política de seguridad de contenido de las plantillas
(`default-src 'none'` y compañía) es decisión cerrada: no se relaja para
que una prueba o un recurso externo pase. Si algo necesita red externa,
se rediseña en local o se pide decisión nueva a Juanjo. La prueba
`pruebas/prueba_csp.py` la vigila.
