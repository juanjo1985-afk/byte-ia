---

## 6. Arquitectura

### 6.1 Visión general

**[Hecho]**

```
 REPOSITORIO
 fuente/  plantilla.html + estilos.css + html/*.html + js/*.js
    │
    ▼   python3 herramientas/ensamblar.py
 index.html + examen.html  ───►  GitHub Pages   (docente/corregir.html: solo en el ordenador del docente)
    ▲
    └── pruebas/ (Playwright + Chromium) sirven una copia de index.html y la prueban

 TIEMPO DE EJECUCIÓN (navegador)
 index.html = <style> + HTML (vistas y diálogos) + <script> principal
              └─ estado en memoria ⇄ localStorage (sin red)
```

En ejecución es una *single-page app* sin framework: el HTML contiene las vistas y los diálogos, y un único `<script>` crea el resto del DOM (por ejemplo, las 14 pantallas de misión) al arrancar con `iniciarAplicacion()`.

### 6.2 Estructura del proyecto

| Ruta | Contenido |
|---|---|
| `index.html` | La web ensamblada (es lo que se publica) |
| `fuente/plantilla.html` | Esqueleto del documento, con marcadores `{{nombre.ext}}` |
| `fuente/estilos.css` | Todo el CSS (20 secciones numeradas, más bloques añadidos al final) |
| `fuente/html/` | `cabecera.html` (barra superior), `asistente.html` (orbe y chat), `ventana_video.html` y `historia.html` (explicación animada) |
| `fuente/js/js_datos.js` | Contenido y datos: misiones, glosario, herramientas de IA, tarjetas, rondas, recursos |
| `fuente/js/js_frases.js` | Frases de Byte (`frasesDeByte`, `consejosMision`) y la función `frase()` |
| `fuente/js/js_avatares.js`, `js_editor_avatar.js` | Dibujo de avatares y editor |
| `fuente/js/js_almacen.js` | Estado, perfiles, migraciones, racha, niveles y desbloqueos |
| `fuente/js/js_chispa.js` | Orbe y mensajes de la guía, sonido, vibración y confeti |
| `fuente/js/js_navegacion.js` | Perfiles, mapa, historial del navegador y vistas |
| `fuente/js/js_motores.js` | Motores de juego y construcción de las vistas de misión |
| `fuente/js/js_diploma.js`, `js_extras.js` | Diploma, ajustes, reto del día, modo rápido, tarjeta para compartir |
| `fuente/js/js_chat.js`, `js_byte_cerebro.js` | Interfaz del chat y cerebro de reglas |
| `fuente/js/js_herramientas_logica.js`, `js_herramientas.js` | Lógica y pantalla de las herramientas de Byte |
| `fuente/js/js_mejoras.js` | Privacidad, aviso de salida y ajustes de lectura |
| `fuente/js/js_escuchar.js` | Escuchar el temario: lectura en voz alta de la teoría de cada misión, elección de voz y selector |
| `fuente/js/js_imagenes_video.js` | Las siete ilustraciones SVG de las misiones 1 a 5, 7 y 8 (con un recuadro genérico de respaldo para otras imágenes) y la ventana del vídeo con su explicación en diapositivas |
| `fuente/js/js_eventos.js` | Eventos globales y arranque |
| `fuente/plantilla_examen.html`, `fuente/plantilla_correccion.html` | Esqueletos de las páginas `examen.html` (alumnado) y `docente/corregir.html` (docente) |
| `fuente/examen_estilos.css` | Estilos comunes de las dos páginas del examen |
| `fuente/js/examen_preguntas.js` | Las 20 preguntas (sin respuestas): común a las dos páginas |
| `fuente/js/examen_claves.js` | Respuestas correctas, explicaciones, respuestas modelo y criterios de corrección: **solo entra en `docente/corregir.html`** |
| `fuente/js/examen_logica.js` | Lógica común: validar entregas, limpiar texto, formato de puntos, CSV |
| `fuente/js/examen_alumno.js`, `examen_docente.js` | Programa de cada página |
| `examen.html`, `docente/corregir.html` | Páginas generadas del examen (`docente/corregir.html` está en `.gitignore`) |
| `herramientas/ensamblar.py` | Ensamblador (ver 6.3) |
| `herramientas/generar_documentacion.py`, `docs/` | Generador de esta documentación, sus plantillas y el resultado |
| `herramientas/probador-de-voces.html` | Página independiente (no forma parte de la web) para oír las voces de un dispositivo, compararlas y marcar favoritas. Usa la misma regla de elección automática que la web |
| `pruebas/` | `comun.py` (servidor local y utilidades), `prueba_*.py` y `ejecutar_todas.py` |

### 6.3 Cómo se ensambla `index.html`

**[Hecho]** `herramientas/ensamblar.py` es autosuficiente (solo necesita Python 3) y genera tres páginas (`index.html`, `examen.html` y `docente/corregir.html`), cada una con su plantilla:

1. Lee la plantilla de cada página (`fuente/plantilla.html`, `plantilla_examen.html` y `plantilla_correccion.html`), que contiene el esqueleto del documento con marcadores del tipo `{{nombre.ext}}`.
2. Sustituye cada marcador por el contenido de su bloque (`.css` en `fuente/`, `.html` en `fuente/html/`, `.js` en `fuente/js/`), en una sola pasada, de modo que el contenido de un bloque nunca se vuelve a interpretar como marcador. Si falta un bloque, se detiene con un aviso claro.
3. Comprueba que `'use strict'` aparece una sola vez en cada página y escribe la página en la raíz.

El orden de los bloques del `<script>` lo fija la plantilla (importa: se ejecutan en secuencia, y `js_datos.js` abre con `'use strict'`):

`js_datos` → `js_frases` → `js_avatares` → `js_almacen` → `js_chispa` → `js_navegacion` → `js_editor_avatar` → `js_motores` → `js_diploma` → `js_extras` → `js_chat` → `js_byte_cerebro` → `js_herramientas_logica` → `js_herramientas` → `js_mejoras` → `js_escuchar` → `js_imagenes_video` → `js_eventos`

Secciones del programa resultante (los números son los de los comentarios del código):

{{LISTA_SECCIONES}}

### 6.4 Estado y persistencia **[Hecho]**

- `almacen` = `{ version: 3, ajustes: { desbloquearTodo }, perfiles: [] }` es el estado persistente. `estadoJuego` apunta al perfil activo (un elemento de `almacen.perfiles`).
- Se guarda **entero** con `guardarProgreso()` (`JSON.stringify(almacen)` → `localStorage`) y se lee con `cargarProgreso()`, que pasa cada perfil por `normalizarPerfil()` (valida y acota todos los campos).
- `cargarProgreso()` migra desde formatos antiguos (`chispa-ia-perfiles-v2` y `chispa-ia-progreso`) con `convertirPerfilAntiguo()`.
- Si `localStorage` no está disponible, el juego sigue funcionando sin guardar (los `try/catch` lo absorben en silencio).
- Siempre se arranca en la pantalla de perfiles: así varias personas pueden compartir dispositivo.

### 6.5 Vistas, diálogos y navegación **[Hecho]**

- **Vistas** (`<section class="vista">`): `vista-perfiles`, `vista-mapa`, `vista-reto`, `vista-rapido`, `vista-diploma`, y una `vista-mision-N` por misión (creadas por JavaScript).
- **Diálogos** (`<dialog>`): `ventana-video`, `ventana-privacidad`, `ventana-salida`, `ventana-herramientas`, `ventana-avatar`, `ventana-ajustes`, `ventana-compartir`, `ventana-glosario`. Se abren con `abrirDialogo(id)` y se cierran con `cerrarDialogo(id)`.
- **Historial.** `mostrarVista()` añade una entrada al historial (`empujarHistorial()`); `alVolverAtras()` gestiona el botón «atrás»: si hay un diálogo o el chat abiertos, solo los cierra (y deshace el retroceso con `history.forward()`); si no, vuelve a la vista anterior.
- **Guía Byte.** Es un orbe flotante con globo de mensajes y un panel de chat (`#asistente`, `#chat-panel`).

### 6.6 Motores de juego **[Hecho]**

Cada misión se construye con una fábrica que recibe un objeto de configuración y devuelve un objeto con `reiniciar`. `registrarActividades()` guarda ese `reiniciar` en `reiniciadoresMision[n]`, y `irAMision(n)` lo llama cada vez que se entra.

| Fábrica | Parámetros de configuración leídos | Misiones |
|---|---|---|
| `crearJuegoDeTarjetas` | `idContenedor`, `numeroMision`, `tarjetas`, `opciones`, `mensajeFinal`, `pintarZonaExtra`, `alResponder`, `alTerminar` | 1, 4, 5, 8, 11 |
| `crearJuegoDeElecciones` | `idContenedor`, `numeroMision`, `rondas`, `nombreRonda`, `etiquetaLetra`, `pregunta`, `estiloOpcion`, `mensajeRetro`, `mensajeFinal` | 3, 7, 10, 12, 14 |
| `crearTallerDeInstrucciones` | `idContenedor`, `numeroMision`, `grupos`, `textoInstruccion`, `claveCombinacion`, `pintarResultado`, `etiquetaVago`, `pintarVago` | 2, 6 |
| `crearJuegoDeCaza` | `idContenedor`, `numeroMision`, `escenas`, `mensajeFinal` | 13 |
| `reiniciarMision9` (código propio, sesgos) | — | 9 |

Misiones y etapas:

{{TABLA_MISIONES}}

{{TABLA_ETAPAS}}

**Reglas del juego** **[Hecho]**:

- **Estrellas** (`calcularEstrellas(aciertos, total)`): 3 si se acierta todo, 2 si se acierta al menos la mitad (redondeo hacia arriba), 1 en otro caso. Completar siempre da al menos 1. Se conserva el máximo histórico por misión.
- **Desbloqueo** (`etapaDesbloqueada`): la etapa 1 siempre está abierta; cada etapa se abre al completar la anterior, o si ya tiene progreso, o si `ajustes.desbloquearTodo` es verdadero.
- **Diploma** (`diplomaDisponible`): disponible al completar la etapa 1.
- **Nivel** (`nivelDelJugador`): según estrellas totales, con los umbrales de la tabla de [4.4](#44-configuración-dentro-del-código).
- **Medalla del diploma:** oro con una proporción ≥ 0,83 y plata con ≥ 0,58 (el código lo calcula en dos lugares con la misma regla).

### 6.7 Byte: el cerebro de reglas **[Hecho]**

- Byte **no genera texto**: `elegirRespuesta(pregunta)` recorre `reglasDeByte` (lista de {{N_REGLAS}} objetos `{ id, descripcion, detectar, responder }`) y devuelve la **primera** que encaja. La última (`sin-respuesta`) siempre encaja.
- **Normalización** (`normalizarPregunta`): minúsculas, sin tildes, letras repetidas colapsadas y jerga expandida (`JERGA_ABREVIADA`: «q» → «que», «xq» → «porque»…).
- **Tolerancia a erratas:** `palabraParecida` usa distancia de edición con intercambio de letras (máx. 1 error en palabras de 5-7 letras, 2 en ≥ 8; misma primera letra). `NO_CONFUNDIR` lista palabras normales que nunca se toman por una herramienta o término («clave», «copiloto», «cursos»…).
- **Memoria** (`memoriaByte`): recuerda el último término del glosario o herramienta durante 3 turnos para entender seguimientos («explícamelo más fácil», «¿y la edad?»).
- **Órdenes:** reglas `accion-*` ejecutan acciones (ir a una misión, abrir pantallas, cambiar ajustes) con `lanzarAccion()`, que cierra el chat y actúa 450 ms después. Una pregunta informativa («¿qué es el reto del día?») no dispara acciones (`esPreguntaDeInformacion`).
- **Seguridad primero:** las 3 primeras reglas (`peligro`, `apoyo`, `datos`) van antes que cualquier otra.
- **Transparencia:** cada respuesta lleva `regla = { id, descripcion, coincidencias, posicion, total }`; `explicarRegla()` lo convierte en la explicación del botón «¿Por qué has dicho eso?».

Orden completo de las reglas (de mayor a menor prioridad):

{{TABLA_REGLAS}}

### 6.8 Herramientas de Byte **[Hecho]**

Ventana con 4 pestañas. Toda la lógica es local y está separada de la pantalla (`js_herramientas_logica.js` frente a `js_herramientas.js`).

- **Detector de datos personales:** {{N_TIPOS_DATO}} tipos (tabla en 8.5), detectados con `PATRONES_DE_DATOS` (expresiones regulares sin *lookbehind*). `detectarDatosPersonales()` resuelve solapamientos por prioridad y longitud; `crearVersionSegura()` sustituye cada dato por una marca como `[CORREO]`. Tarjetas y IP se validan con `pareceTarjeta` (algoritmo de Luhn) y `pareceIp`.
- **Mejorador de prompts:** `analizarInstruccion()` puntúa de 0 a 5 con {{N_CRITERIOS}} criterios y propone una plantilla con `construirInstruccionMejorada()`. Avisa de textos muy cortos, palabras vagas, petición de hacer los deberes y datos personales.
- **Comprobador de bulos:** `buscarSenalesDeBulo()` (7 señales en el texto) y `valorarBulo()` (6 preguntas a la persona) dan un semáforo verde/ámbar/rojo.
- **Repaso:** preguntas sobre el glosario; `elegirTerminosDeRepaso()` pondera por fallos; `registrarRepaso()` guarda en `estadoJuego.repaso`. Un término se considera dominado con 2 aciertos seguidos.

### 6.9 Avatares **[Hecho]**

Un avatar es un texto `cabeza.cara.color.efecto` (por ejemplo `capucha.visor.lima.ninguno`). `interpretarAvatar()` lo valida y `figurasDeAvatar()` lo convierte en una lista de figuras geométricas sobre un cuadrado de 100 × 100; la misma lista se pinta como SVG (`avatarSvg`) o en un lienzo (`dibujarAvatarEnLienzo`, para la tarjeta de compartir). Cada pieza exige un nivel (tabla en 8.6). Los valores antiguos (emojis, `a01`…`a12`, personajes de pixel art) se convierten con `resolverIdentificadorAvatar()`.

### 6.10 Estilos y temas **[Hecho]**

- Dos temas mediante `data-tema="claro|oscuro"` en `<html>`. Un script en la cabecera lo aplica **antes de pintar** (guardado en `chispa-ia-tema`; si no, el del sistema; si no, oscuro).
- `data-texto="comodo"` y `data-movimiento="reducido"` se aplican igual, desde `chispa-ia-comodidad`.
- Tokens de diseño: {{N_VARIABLES_CSS}} variables en `:root` (`--fondo`, `--superficie`, `--tinta`, `--primario`, `--acento`, `--foco`, `--fuente-titulos`…).
- Puntos de ruptura en el CSS: anchos de 400, 599/600, 640, 720, 767, 860, 1000 y 1100 px y una regla para pantallas de menos de 560 px de alto. Hay reglas específicas para `prefers-reduced-motion` y para impresión (solo se imprime el diploma). El JavaScript usa además `(min-width: 860px)` para decidir si la teoría de una misión se abre sola.
- **Ancho de la pantalla [Hecho]:** el contenido usa hasta `--ancho-maximo` (1480 px) con un margen a los lados de `--margen-lateral` (entre 1 y 2,5 rem), y la barra de arriba usa el mismo ancho para que queden alineados. En cada etapa las misiones van 4 por fila desde 1100 px, 2 + 2 entre 640 y 1099 px y 1 por fila en móvil (así nunca queda una suelta); reto, modo rápido y herramientas van en una fila desde 1000 px. Las pantallas de formulario (perfiles, reto, modo rápido y diploma) se limitan a 820 px para que se lean bien.

### 6.11 Flujo de datos

```
 acción de la persona
   │  clic en [data-accion]  ──► delegación en js_eventos ──► función de pantalla
   │  texto en el chat       ──► enviarPregunta ──► elegirRespuesta ──► (despues) acción
   ▼
 se modifica estadoJuego (perfil activo)
   │
   ├─► guardarProgreso() ──► localStorage
   └─► actualizarMarcadores / pintarMapa / pintarHeroe ... ──► DOM
```

### 6.12 Escuchar el temario **[Hecho]**

Cada pantalla de misión tiene, bajo el título, una barra (`.barra-escucha`) que `prepararBarrasDeEscucha()` rellena al crear las pantallas. El estado vive en el objeto `escucha` (`estado`: `parada`, `leyendo` o `pausada`).

- **Qué se lee:** `bloquesDeTeoria()` toma del DOM el contenido de la teoría (`.teoria-contenido`), quita la figura, el botón del glosario y los enlaces externos, convierte los saltos de línea en pausas y se queda con los bloques más internos (títulos, párrafos, elementos de lista y rótulos como «Sí puede»). Un bloque que empieza en negrita se lee como un título seguido de una pausa. `normalizarParaVoz()` quita los emoticonos, deletrea «IA» y «ESO» y pasa «6.º» a «sexto».
- **Cómo se lee:** `dividirEnTrozos()` corta por frases en trozos de 180 caracteres como máximo (algunos navegadores cortan una locución larga) y `leerTrozoActual()` los pide uno a uno a `speechSynthesis`; al terminar cada uno (`onend`) pasa al siguiente.
- **Voz:** `elegirVozEnEspanol()` usa la voz que haya elegido la persona (si sigue existiendo) y, si no, la de más puntos según `puntosDeVoz()`: 10 si es una voz de Google (`esVozDeGoogle()`: en Chrome, «Google español»), 8 si el nombre parece de calidad (`pareceVozNatural()`: «Natural» o «Neural» en Edge; «mejorada», «premium», «enhanced» o «Siri» en Apple), 2 si es de España y 1 si funciona en el propio dispositivo. En empate gana la primera de la lista del navegador. `vozValida()` descarta las entradas sin nombre o idioma, o con «undefined» (un fallo de Edge 150 las listaba así). Si no hay ninguna voz en español, se usa el idioma `es-ES` y decide el navegador.
- **Selector de voz:** `rellenarSelectoresDeVoz()` lista «Automática» y las voces válidas en español, indicando «por internet» en las que no son del dispositivo; se rellena al crear las barras, cuando el navegador avisa con `voiceschanged` y, por si no avisa, un segundo después. La elección se guarda en `byte-ia-escucha-voz` y, si la voz ya no existe, se vuelve a la automática. Cambiar de voz leyendo reinicia el trozo actual con la voz nueva (`cambiarVozDeEscucha()`).
- **Sin internet:** si falla una voz que no es del dispositivo, la lectura sigue una sola vez con la mejor voz local (`vozLocalDeRespaldo()`) y la barra lo indica; si no hay ninguna local, se avisa del fallo.
- **Voz de Byte:** `hablarGuia()` (la voz opcional de las respuestas del chat) usa la misma elección, a ritmo natural (1) y sin tocar el tono.
- **Controles:** botón principal (escuchar, pausar o seguir), parar y velocidad (se guarda en `byte-ia-escucha`). Cambiar la velocidad mientras se lee vuelve a empezar el trozo actual con el ritmo nuevo.
- **Se calla sola:** al cambiar de pantalla (`mostrarVista()`), al reconstruir las pantallas, al salir de la página (`pagehide`) y si otra cosa interrumpe la voz (por ejemplo, Byte al hablar). Un contador (`ficha`) hace que los avisos de locuciones antiguas se ignoren, y una interrupción externa no vuelve a cancelar la voz del otro.
- **Si falla:** sin soporte del navegador, la barra explica el motivo y no muestra botones; si la voz falla al leer y no hay respaldo, se avisa en la barra.

### 6.13 Examen en la web

**[Hecho]** El examen son **dos páginas independientes** que comparten las preguntas pero no las respuestas:

| Página | Para quién | Qué contiene | Se publica |
|---|---|---|---|
| `examen.html` | Alumnado | Las 20 preguntas agrupadas en 4 bloques, el cronómetro y la descarga del archivo de entrega. **No contiene respuestas** | Sí |
| `docente/corregir.html` | Docente | Las preguntas, las claves, las rúbricas y la corrección | **No** por defecto: está en `.gitignore` |

Se construyen con los bloques `examen_*.js`: `examen_preguntas.js` es común y `examen_claves.js` solo entra en `docente/corregir.html`. Todo ocurre en el navegador: no hay servidor y nada se envía.

1. **Hacer el examen.** El alumnado entra en `examen.html`, escribe su nombre y responde. `guardarBorrador()` guarda cada respuesta en el navegador (`byte-ia-examen-borrador`) y el cronómetro se calcula desde la hora de inicio, así que sigue contando si se recarga la página.
2. **Entregar.** `entregarExamen()` construye el archivo de entrega (formato en [7.6](#76-archivo-de-entrega-del-examen)), lo guarda en `byte-ia-examen-entrega` y ofrece descargarlo o copiarlo. Una vez entregado no se puede rehacer sin confirmar.
3. **Cargar.** El docente carga uno o varios archivos en `docente/corregir.html`. `validarEntrega()` reconstruye cada entrega desde cero: descarta formatos y versiones desconocidos, limita la longitud de los textos y vacía los valores no válidos.
4. **Test y verdadero o falso.** `calcularResumen()` los corrige solos comparando con `CLAVES_DEL_EXAMEN`.
5. **Respuestas escritas.** Cada pregunta tiene criterios con niveles de puntos. `sugerirNivel()` propone un nivel buscando grupos de palabras clave (expresiones regulares sobre el texto sin tildes ni signos). **Una sugerencia no cuenta en la nota hasta que el docente la confirma**: la barra de puntos distingue «nota con lo confirmado» de «si confirmaras todas las sugerencias».
6. **Resultados.** El docente puede descargar el resumen de la clase en CSV (`descargarResumen()`) o imprimir el informe de cada alumno.

**Agrupado por bloques y un examen al día [Hecho].** Las 20 preguntas se ven en los cuatro bloques de las etapas (`BLOQUES_DEL_EXAMEN`): cada pregunta tiene un `bloque` (la misión cuya teoría evalúa: bloque 1 → 1, 5, 9, 11, 13 y 15; bloque 2 → 2, 3, 6, 7, 16, 18 y 19; bloque 3 → 4, 8, 10, 12 y 14; bloque 4 → 17 y 20, que valen 2,5, 4, 2 y 1,5 puntos). La pregunta 18 mezcla las misiones 4 y 8 y la 20, las 13 y 4/12: se asignan al bloque de la última. **El `numero` de cada pregunta es un identificador interno que no cambia** (es la clave del archivo de entrega y de las claves de corrección, así que los archivos ya descargados siguen valiendo); lo que ve el alumnado es `numeroVisible()`, del 1 al 20 en el orden de los bloques. `docente/corregir.html` usa la misma numeración y reparte los puntos por bloque (`calcularResumen().bloques`, una columna por bloque en el CSV). Tras entregar, `puedeEmpezarOtroExamen()` solo permite empezar otro si hoy es una fecha **posterior** a la de la entrega (atrasar el reloj no sirve).

**Qué es y qué no es la corrección de las respuestas escritas.** Es una ayuda para ir más rápido, no un corrector. Busca palabras, no entiende la respuesta: puede sugerir puntos a una respuesta equivocada que contenga una palabra clave (por ejemplo, «adivina»), y puede no reconocer una buena respuesta escrita con otras palabras. Por eso la decisión final es siempre del docente.

### 6.14 Glosario de cada misión e ilustraciones

**[Hecho]** El botón «¿Algún término raro? Mira el glosario de esta misión» (`data-accion="abrir-glosario"` con `data-mision`) abre el glosario con **solo los términos que aparecen en la página de esa misión**, con el título «Glosario de la misión N», un aviso que dice cuántos son y un botón «Ver todo el glosario». El botón «Glosario» de la pantalla principal y el de Byte siguen abriendo los {{N_GLOSARIO}} términos.

- **Cómo se detectan.** `textoDeLaMision()` junta el título, la teoría (sin el botón del glosario ni los enlaces a otras webs) y el título y la explicación de la actividad; lo normaliza (minúsculas, sin tildes, sin signos). `terminosDeLaMision()` busca como palabras completas el nombre del término (antes y dentro del paréntesis) y cada uno de sus alias. `textoDeUnNodo()` lee cada fragmento de texto por separado: sin eso, una negrita seguida de texto («personales» y «Tu») quedaría pegada y no se encontraría el término.
- **Qué cuenta como «aparecer».** Todo el texto de la teoría, también el de los recuadros plegables. No se lee el contenido de los juegos (las tarjetas cambian en cada partida).
- **Todos los términos salen en alguna misión [Hecho].** Se añadió al temario la teoría de los que faltaban, en la misión donde el glosario los sitúa: Algoritmo (11), Parámetro, Red neuronal y Falso positivo (5), Token y Lectura lateral (7), IA generativa (10) y Phishing (8, que antes apuntaba a la 5). La prueba `mision` comprueba que ninguno falta.
- **Mantenimiento.** Si se cambia el texto de una misión, cambia su lista de términos. La prueba `mision` tiene escrita la lista de cada misión: habrá que actualizarla.

**Ilustraciones de las misiones 1 a 5, 7 y 8.** Son dibujos SVG hechos en el código (`dibujarIlustracionComparacion()`, `dibujarIlustracionInstruccion()`, `dibujarIlustracionAlucinacion()`, `dibujarIlustracionUltrafalso()`, `dibujarIlustracionRedNeuronal()`, `dibujarIlustracionTokens()` y `dibujarIlustracionPhishing()`), con su propio fondo para verse igual en el tema claro y en el oscuro. Se usan cuando no existe la imagen de `imagenes/`: si el docente sube la suya con el nombre previsto, se usa esa. Cada imagen lleva una descripción para lectores de pantalla y un pie de foto que explica lo que se ve. Una imagen sin ilustración propia sigue teniendo un recuadro genérico con su descripción.

### 6.15 Exámenes de bloque

**[Hecho]** Cada etapa termina con un examen. **Una etapa está superada cuando se han completado sus misiones y se ha aprobado su examen** (`bloqueSuperado(n)`), y solo entonces se abre la siguiente (`etapaDesbloqueada(n)`) y, en la etapa 1, el diploma (`diplomaDisponible()`). **Se aprueba «completo»: hay que acertar las 8 preguntas** (`ACIERTOS_PARA_APROBAR = PREGUNTAS_POR_EXAMEN`). **Solo se puede hacer un examen al día.**

| Pieza | Dónde | Qué hace |
|---|---|---|
| Banco | `js_datos_examenes.js` | `EXAMENES_DE_BLOQUE`: 49 preguntas por etapa (12, 13, 12 y 12), 43 de test y 6 de verdadero o falso, 6 con imagen. `PREGUNTAS_POR_EXAMEN` (8) y `ACIERTOS_PARA_APROBAR` (8) |
| Estado | `js_almacen.js` | `registroDeExamen()`, `examenAprobado()`, `examenDisponible()`, `bloqueSuperado()`, `examenHechoHoy()`, `examenEnCursoDeHoy()`, `siguientePasoPendiente()`, `normalizarExamenes()` y `normalizarExamenEnCurso()` |
| Intento y pantalla | `js_examenes_bloque.js` | `prepararIntentoDeExamen()`, `abrirExamenDeBloque()`, `reconstruirExamenEnCurso()`, `guardarExamenEnCurso()`, `pintarExamenDeBloque()`, `terminarExamenDeBloque()`, `registrarResultadoDeExamen()` y `crearTarjetaDeExamen()` (la tarjeta del mapa) |

- **Agrupado por misiones del bloque.** `prepararIntentoDeExamen(etapa, semilla)` reparte las 8 preguntas entre las misiones de la etapa (2 por misión; 4 en la etapa 4, que solo tiene dos), las ordena por misión, las elige al azar con `crearGeneradorAleatorio()` y baraja las opciones de test. Cada pregunta muestra su misión y su título. Con la misma semilla sale el mismo intento (así se prueba y así se retoma).
- **Un examen al día [Hecho].** Al abrir el examen se anota el día (`ultimoDia`, con `fechaLocalIso()`) y el intento (`intentos`), aunque no se termine. Si el último examen fue **hoy o en una fecha posterior** (`examenHechoHoy()`), no se abre y Byte lo explica; la tarjeta del mapa pasa a «Disponible mañana» y `siguientePasoPendiente()` devuelve `{ tipo: 'espera' }` (el héroe avisa de que se vuelva mañana). Aprobar también gasta el día: repetirlo para practicar tampoco se puede hasta mañana. **Atrasar el reloj no reabre el examen:** se compara con «igual o posterior» y no solo con «igual», y si la fecha del dispositivo va por detrás de la del último examen (`examenCerradoPorReloj()`) la tarjeta y Byte lo explican, con la fecha. Adelantar el reloj no se puede impedir sin servidor (no se distingue de que pase el tiempo), pero no da ventaja: el intento «extra» queda anotado con esa fecha futura y gasta el día siguiente.
- **Retomar [Hecho].** El examen en marcha se guarda en el perfil (`examenEnCurso = { etapa, semilla, elegidas, indice, dia }`) con cada respuesta y cada cambio de pregunta. «Salir del examen», recargar la página o cerrar el navegador no lo pierden: al volver (el mismo día) se reconstruye con la misma semilla y las respuestas ya dadas, y no se puede empezar otro distinto. Si es de un día anterior, `examenEnCursoDeHoy()` lo descarta: ese intento ya estaba contado, sin resultado.
- **Resultado.** `registrarResultadoDeExamen()` guarda en `examenes[etapa] = { aprobado, mejor, ultimo, intentos, heredado, ultimoDia }`. Aprobar una vez basta: suspender después no quita el aprobado y se conserva el mejor resultado.
- **Si no se aprueba**, la pantalla de resultado enseña cada pregunta fallada con la respuesta correcta, su explicación y botones para repasar esa misión y ver su glosario (que usa el glosario por misión de 6.14). No hay «intentarlo de nuevo» hasta el día siguiente.
- **Migración [Hecho].** `normalizarExamenes()` trata de forma distinta un perfil anterior a los exámenes (sin el campo): cada etapa que ya tenía completada cuenta como superada (`heredado: true`). Un perfil nuevo empieza con el campo vacío (`{}`), así que no hereda nada. Los datos alterados se limitan (`mejor` y `ultimo` entre 0 y 8, `intentos` de 0 a 999, `ultimoDia` solo si es una fecha) y se descartan las etapas que no existen; `normalizarExamenEnCurso()` descarta un examen a medias con datos malos y limita las respuestas guardadas.
- **Ajuste de docente.** Con «desbloquear todo» (`almacen.ajustes.desbloquearTodo`) no se exige el examen.
- **Integración.** El botón «Continuar» y Byte (regla `examen`, que va antes que las órdenes y los deberes, y `continuar`) llevan al examen cuando es lo que toca; al terminar la última misión de una etapa se ofrece el examen (si hoy no está ya hecho); el borrado de progreso también borra los resultados y el examen a medias; «atrás» desde el examen vuelve al mapa.

---

## 7. API y rutas

**[Hecho]** El proyecto **no tiene API HTTP ni backend**: no hay `fetch`, `XMLHttpRequest`, `WebSocket` ni `sendBeacon` en el código. Por tanto no existen endpoints, métodos HTTP, esquemas de petición/respuesta ni autenticación. Lo que sí actúa como «interfaz» del programa se documenta aquí.

### 7.1 Rutas de la URL (fragmento `#`)

`mostrarVista()` escribe `#` + el identificador de la vista sin el prefijo `vista-`:

| Ruta | Vista |
|---|---|
| `#perfiles` | Elegir o crear perfil (siempre la primera) |
| `#mapa` | Mapa de misiones |
| `#mision-N` (N = 1…14) | Pantalla de una misión |
| `#reto` | Reto del día |
| `#rapido` | Modo rápido |
| `#diploma` | Diploma |

Al recargar, la aplicación vuelve siempre a `#perfiles`. Una misión bloqueada o un diploma no disponible redirigen al mapa.

### 7.2 Almacenamiento (`localStorage`)

| Clave | Contenido | Estado |
|---|---|---|
| `chispa-ia-perfiles-v3` | `almacen` completo (JSON) | Actual |
| `chispa-ia-tema` | `"claro"` o `"oscuro"` | Actual |
| `chispa-ia-comodidad` | `{ "texto": bool, "movimiento": bool }` | Actual |
| `byte-ia-escucha-voz` | Nombre e idioma de la voz elegida, con el formato `nombre\|idioma` (vacío o ausente = automática) | Actual |
| `byte-ia-examen-borrador` | Examen empezado: nombre, curso, hora de inicio, cronómetro y respuestas | Actual (`examen.html`) |
| `byte-ia-examen-entrega` | Entrega ya hecha, con el mismo formato que el archivo descargable | Actual (`examen.html`) |
| `byte-ia-correccion` | Entregas cargadas, criterios confirmados y comentarios del docente (**datos del alumnado**) | Actual (`docente/corregir.html`) |
| `byte-ia-escucha` | `"lenta"`, `"normal"` o `"rapida"` (velocidad de la lectura en voz alta) | Actual |
| `chispa-ia-perfiles-v2`, `chispa-ia-progreso` | Formatos antiguos | Solo lectura, para migrar |

Esquema de `chispa-ia-perfiles-v3` (campos y límites que aplica `normalizarPerfil`) **[Hecho]**:

```json
{
  "version": 3,
  "ajustes": { "desbloquearTodo": false },
  "perfiles": [
    {
      "id": "…",
      "nombre": "Lucía",
      "avatar": "capucha.visor.lima.ninguno",
      "nivelAvatarVisto": 1,
      "repaso": { "<id-del-término>": { "a": 0, "f": 0, "u": "AAAA-MM-DD" } },
      "nombreDiploma": "",
      "sonido": false, "vibracion": false, "voz": false,
      "racha": { "ultimoDia": "AAAA-MM-DD", "descanso": "AAAA-MM-DD", "dias": 0, "mejor": 0 },
      "recordRapido": 0,
      "estrellasPorMision": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      "completadas": [false, false, false, false, false, false, false, false, false, false, false, false, false, false]
    }
  ]
}
```

| Campo | Validación |
|---|---|
| `nombre` | Espacios normalizados, **máx. 20 caracteres**; vacío = perfil descartado |
| `nombreDiploma` | Máx. 30 caracteres |
| `estrellasPorMision[i]` | Entero 0–3 (`ESTRELLAS_POR_MISION`) |
| `racha.dias`, `racha.mejor` | Entero 0–9999; las fechas deben cumplir `AAAA-MM-DD` o quedan vacías |
| `recordRapido` | Entero 0–999 |
| `repaso[id].a`, `.f` | Entero 0–99; solo se admiten identificadores de términos que existen |
| `avatar` | Se convierte con `resolverIdentificadorAvatar()`; si no es válido, `AVATAR_INICIAL` |

### 7.3 Acciones de la interfaz (`data-accion`)

Los botones llevan `data-accion="…"`; un único *listener* de `click` en `js_eventos.js` los despacha **[Hecho]**:

{{TABLA_ACCIONES}}

Otros *listeners* globales: `click` y `auxclick` (aviso de salida a otras webs), `keydown` (Esc cierra el chat si no hay diálogo abierto), `online`/`offline` (aviso de «sin conexión» junto a los enlaces externos) `popstate` (botón «atrás») y `pagehide` (la voz de «Escuchar el temario» se calla al salir de la página).

### 7.4 Archivo de copia de perfiles

- **Exportar** (`exportarPerfiles`): descarga `chispa-ia-perfiles.json` con el `almacen` completo.
- **Importar** (`importarPerfiles`): rechaza archivos de más de **1 MB**; exige que exista `perfiles` como lista; procesa como máximo 12 perfiles; cada uno pasa por `normalizarPerfil`. Si el `id` ya existe, **solo se conservan las mejores estrellas y misiones completadas**; si es nuevo y hay sitio, se añade. `ajustes` no se importa.

### 7.5 Enlaces externos **[Hecho]**

Hay 4 recursos en `listaRecursos`. Se abren en pestaña nueva con `noopener noreferrer`, **después** de pasar por el aviso `ventana-salida`:

{{TABLA_RECURSOS}}

### 7.6 Archivo de entrega del examen

`examen.html` descarga un archivo `examen-ia-<nombre sin tildes>.json` con esta forma. Solo lleva lo que el alumno respondió: ni notas ni respuestas correctas.

```json
{
  "formato": "byte-ia-examen",
  "version": 1,
  "alumno": { "nombre": "Lucía Pérez", "curso": "6.º A" },
  "inicio": 1733300000000,
  "fin": 1733302700000,
  "segundos": 2700,
  "respuestas": {
    "1": "B",
    "11": "V",
    "15": { "r": "texto de la respuesta" },
    "18": { "a": "texto del apartado a", "b": "texto del apartado b" }
  }
}
```

| Campo | Límite o valor válido |
|---|---|
| `nombre` | 1 a 60 caracteres (obligatorio) |
| `curso` | Hasta 30 caracteres |
| Test (preguntas 1 a 10) | `A`, `B`, `C` o `D`; vacío si no contestó |
| Verdadero o falso (11 a 14) | `V` o `F`; vacío si no contestó |
| Escritas (15 a 20) | Un objeto con un texto de hasta 4000 caracteres por apartado (`r`, o `a` y `b`) |
| Archivo | Hasta 1 MB; la página del docente admite hasta 200 entregas |

---

## 8. Componentes, funciones y clases principales

**[Hecho]** No hay clases (`class`), componentes de framework ni *hooks*. Todo son **{{N_FUNCIONES}} funciones de primer nivel** más constantes y datos, en el ámbito global del script. El índice completo está en el [Apéndice A](#apéndice-a-índice-completo-de-funciones); aquí van los grupos principales.

### 8.1 Datos (constantes)

| Constante | Contenido | Forma |
|---|---|---|
| `listaMisiones` | 41 misiones | `{ numero, etapa, titulo, resumen, icono, explicacion, … }` (otros campos dependen de la misión: **No documentado** de forma uniforme) |
| `listaEtapas` | 15 etapas | `{ numero, nombre, resumen, misiones[] }` |
| `listaNivelesJugador` | 5 niveles | `{ minimo, nombre }` |
| `listaGlosario` | {{N_GLOSARIO}} términos | `{ termino, alias[], definicion, ejemplo, mision, facil }` (`facil` se añade al arrancar desde `explicacionesFaciles`) |
| `listaHerramientasIA` | {{N_HERRAMIENTAS_IA}} entradas, 6 categorías (`conversar`, `codigo`, `imagenes`, `video`, `audio`, `estudio`) | `{ nombre, empresa, categoria, sirve, ojo, edad, alias[] }` |
| `listaRecursos` | 4 enlaces | `{ misiones[], tipo, titulo, entidad, descripcion, url, aviso? }` |
| `frasesDeByte`, `consejosMision` | Textos de Byte | Plantillas con `{marcador}` que sustituye `frase(clave, datos)` |
| Datos de actividades | `listaTarjetasEntrenamiento`, `listaMensajesSpam`, `listaTarjetasPrivacidadPrimaria/Secundaria`, `listaTarjetasVidaDiaria`, `listaRondasInvento/Bulos/Herramientas/Duelo`, `listaSituaciones`, `listaEscenasUltrafalso`, `listaHablantesPrueba`, `listaOpcionesSesgo`, `listaConjuntosEntrenamiento`, `listaPersonajes`, `listaAcciones`, `listaEstilos`, `listaRoles`, `listaFormatos`, `listaDiapositivas`, `listaCategoriasIA`, `listaNiveles` | Forma distinta en cada una; **No documentado** |

### 8.2 Estado, perfiles y reglas del juego (`js_almacen.js`)

| Función | Responsabilidad | Entrada → salida / efecto |
|---|---|---|
| `cargarProgreso()` | Lee `localStorage` y migra formatos antiguos | — → rellena `almacen` |
| `guardarProgreso()` | Guarda `almacen` entero | — → `localStorage` (errores absorbidos) |
| `normalizarPerfil(datos)` | Valida y acota un perfil | objeto cualquiera → perfil válido o `null` |
| `normalizarRepaso(valor)` | Sanea el registro de repaso | cualquier valor → objeto solo con términos conocidos |
| `convertirPerfilAntiguo(perfil, correspondencia)` | Migra perfiles de versiones anteriores | perfil antiguo → perfil nuevo |
| `aplicarTema(tema, guardar)` / `alternarTema()` | Cambia el tema | `'claro'`/`'oscuro'` → atributo `data-tema` y color de la barra del navegador |
| `totalEstrellasGanadas()` | Suma de estrellas del perfil activo | — → número |
| `etapaCompletada(n)`, `etapaDesbloqueada(n)`, `misionDesbloqueada(n)`, `diplomaDisponible()` | Reglas de desbloqueo | número → booleano |
| `nivelDelJugador(estrellas)` | Nivel según estrellas | número → `{ indice, actual, siguiente, progreso }` |
| `siguienteMisionPendiente()` | Primera misión desbloqueada sin completar | — → misión o `null` |
| `completarMision(n, estrellas)` | Registra el resultado, detecta etapa o nivel nuevos, celebra | efecto: guarda, actualiza marcadores y habla la guía |
| `calcularEstrellas(aciertos, total)`, `calcularEstrellasPorIntentos(intentos)` | Estrellas ganadas | números → 1, 2 o 3 |
| `rachaDeDias(perfil)`, `registrarRetoDelDia()`, `retoDelDiaHecho()`, `descansoDisponible(racha)` | Racha del reto diario, con un día de descanso por semana | fechas locales `AAAA-MM-DD` |
| `fechaLocalIso(fecha?)` | Fecha local formateada | `Date` → texto |

### 8.3 Navegación y perfiles (`js_navegacion.js`)

| Función | Responsabilidad |
|---|---|
| `crearPerfilNuevo()` | Valida el nombre (≥ 3 palabras, números largos, `@` y caracteres no permitidos se rechazan; sin duplicados; máx. 12) y crea el perfil |
| `seleccionarPerfil(id)` | Activa un perfil y va al mapa |
| `pintarPerfiles()`, `pintarMapa()`, `pintarHeroe()`, `crearTarjetaMision()` | Pintan las pantallas de perfiles, mapa, tarjeta de jugador y tarjetas de misión |
| `mostrarVista(id)`, `irAPerfiles()`, `irAlMapa()`, `irAMision(n)`, `irAlDiploma()` | Cambian de vista (comprueban desbloqueos) |
| `empujarHistorial(id)`, `alVolverAtras(evento)` | Historial del navegador |
| `mostrarAviso(id, texto, esBueno)`, `limpiarAviso(id)` | Mensajes bajo formularios |

### 8.4 Chat de Byte (`js_chat.js` y `js_byte_cerebro.js`)

| Función | Responsabilidad |
|---|---|
| `enviarPregunta(visible, interna?)` | Añade el mensaje de la persona, obtiene la respuesta y la publica |
| `elegirRespuesta(pregunta)` | Prueba las reglas por orden; devuelve `{ texto, estado, despues?, recordar?, regla }` |
| `normalizarPregunta`, `distanciaEntrePalabras`, `palabraParecida`, `buscarCoincidenciaDeAlias`, `buscarPorAlias` | Texto tolerante a jerga y erratas |
| `buscarTerminoDelGlosario`, `buscarHerramienta` | Búsqueda por alias en `listaGlosario` / `listaHerramientasIA` |
| `recordarContexto`, `memoriaViva`, `olvidarMemoriaByte` | Memoria de la conversación |
| `verboDeOrden`, `esPreguntaDeInformacion`, `lanzarAccion`, `respuestaDeIrAMision`, `respuestaDeAjuste` | Órdenes que Byte ejecuta |
| `explicarRegla(datos)` | Explicación en lenguaje claro de cómo decidió |
| `anadirMensajeChat`, `responderEnChat`, `abrirChat`, `cerrarChat`, `alternarChat`, `pintarSugerenciasChat`, `reiniciarChat` | Interfaz del chat |
| `pintarGlosario(filtro)`, `abrirGlosario(termino, mision)`, `verGlosarioCompleto()` | Ventana del glosario; con el número de una misión solo enseña los términos que aparecen en su página |
| `terminosDeLaMision(n)`, `textoDeLaMision(n)`, `textoDeUnNodo(nodo)` | Detectan qué términos del glosario aparecen en la página de una misión |

### 8.5 Herramientas de Byte (`js_herramientas_logica.js` y `js_herramientas.js`)

| Función | Entrada → salida |
|---|---|
| `detectarDatosPersonales(texto)` | texto → `[{ tipo, inicio, fin, texto }]` sin solapes y ordenado |
| `crearVersionSegura(texto, datos)` | texto + datos → texto con marcas `[TIPO]` |
| `analizarInstruccion(texto)` | texto → `{ puntos 0-5, resultados, avisos, mejorado }` |
| `buscarSenalesDeBulo(texto)`, `valorarBulo(respuestas, senales)` | texto/respuestas → señales / `{ color, titulo, texto }` |
| `identificadorDeTermino`, `nombreCortoDeTermino`, `ocultarTermino`, `pesoDeRepaso`, `elegirTerminosDeRepaso`, `crearPreguntaDeRepaso`, `registrarRepaso`, `cantidadDeTerminosDominados` | Motor de repaso |
| `abrirHerramientas(pestana)`, `pintarHerramienta(id)`, `pintarPanelDeDatos/Prompts/Bulos/Repaso` | Pantalla |
| `copiarTexto(texto, boton)` | Copia al portapapeles (con alternativa) |

Tipos que reconoce el detector (`TIPOS_DE_DATO`):

{{TABLA_TIPOS_DATO}}

### 8.6 Avatares (`js_avatares.js` y `js_editor_avatar.js`)

| Función | Responsabilidad |
|---|---|
| `interpretarAvatar(valor)` | Texto → `{ cabeza, cara, color, efecto }` o `null` |
| `resolverIdentificadorAvatar(valor)` | Acepta valores actuales y antiguos; si no, `AVATAR_INICIAL` |
| `nivelNecesarioDeAvatar(valor)`, `nombreDeNivel(n)` | Nivel mínimo para llevarlo |
| `figurasDeAvatar(id)`, `avatarSvg(id)`, `dibujarAvatarEnLienzo(ctx, id, x, y, tam)` | Dibujo en SVG y en lienzo |
| `construirEditorAvatar(contenedor, valor, nivel, alCambiar, abrirPiezas)` | Editor con skins y piezas |
| `abrirEditorAvatar()`, `guardarAvatar()` | Ventana «Tu avatar» |

{{TABLA_AVATAR}}

### 8.7 Ajustes, extras y transparencia (`js_extras.js`, `js_diploma.js`, `js_mejoras.js`)

| Función | Responsabilidad |
|---|---|
| `abrirAjustes()`, `guardarAjustes()` | Sonido, vibración, voz, «Texto cómodo» y «Menos movimiento» |
| `leerComodidad()`, `guardarComodidad(c)`, `aplicarComodidad(c)` | Ajustes de lectura del dispositivo |
| `pintarZonaHoy()`, `irAlReto()`, `irAlRapido()` | Reto del día y modo rápido |
| `semillaDeFecha(texto)`, `mezclarConSemilla(lista, aleatorio)` | Aleatoriedad con semilla (el reto es igual para toda la clase el mismo día) |
| `abrirCompartir()`, `dibujarTarjetaCompartir(ctx, conApodo)`, `descargarTarjeta()`, `compartirTarjeta()` | Imagen de progreso (1080 × 1350) |
| `exportarPerfiles()`, `importarPerfiles(archivo)`, `borrarProgreso()`, `borrarTodosLosPerfiles()` | Copia y borrado |
| `abrirDialogo(id)`, `cerrarDialogo(id)` | Diálogos |
| `abrirPrivacidad()`, `pedirSalida(url, aviso)`, `confirmarSalida()`, `cancelarSalida()`, `alPulsarEnlaceExterno(evento)` | Privacidad y aviso antes de salir a otras webs |

### 8.8 Cómo añadir un término al glosario **[Hecho, deducido de la estructura]**

1. Añadir un objeto a `listaGlosario` con `termino`, `alias` (en minúsculas y sin tildes), `definicion`, `ejemplo` y `mision` (número de la misión donde se practica). Si el término (o uno de sus alias) aparece en el texto de una misión, saldrá solo en el glosario de esa misión: no hay que hacer nada más.
2. Añadir en `explicacionesFaciles` una clave **idéntica** a `termino`. Si falta, `facil` usa la definición.
3. El repaso lo recoge solo: su identificador sale de `identificadorDeTermino()` y se guarda en `repaso`. El texto de la pregunta tapa el nombre y sus alias con `ocultarTermino()`.

Añadir una **misión** nueva: **No documentado** (implica `listaMisiones`, `listaEtapas`, `TOTAL_MISIONES`, un motor en `registrarActividades()`, el CSS y los umbrales de nivel; no hay guía).

### 8.9 Escuchar el temario (`js_escuchar.js`)

| Función | Responsabilidad |
|---|---|
| `escuchaDisponible()` | Indica si el navegador sabe leer en voz alta (`speechSynthesis` y `SpeechSynthesisUtterance`) |
| `bloquesDeTeoria(numero)` | Bloques de texto de la teoría de una misión, en orden de lectura |
| `normalizarParaVoz(texto)` | Quita emoticonos, deletrea siglas y pasa los ordinales a palabras |
| `dividirEnTrozos(bloques)` | Parte el texto en trozos de 180 caracteres como máximo |
| `vozValida(voz)`, `pareceVozNatural(voz)`, `esVozDeGoogle(voz)`, `claveDeVoz(voz)`, `vocesEnEspanol()`, `puntosDeVoz(voz)` | Filtran las voces válidas en español y las puntúan |
| `elegirVozEnEspanol()` | La voz elegida o, si no, la de más puntos |
| `vozLocalDeRespaldo()` | Mejor voz del dispositivo, para seguir si falla una voz por internet |
| `leerVozElegida()`, `guardarVozElegida(clave)`, `rellenarSelectoresDeVoz()`, `cambiarVozDeEscucha(clave)` | Selector de voz y su memoria |
| `prepararBarrasDeEscucha()`, `actualizarBarrasDeEscucha()` | Crean y repintan los controles de cada misión |
| `alPulsarEscuchar(numero)`, `empezarEscucha(numero)`, `pausarEscucha()`, `reanudarEscucha()`, `pararEscucha()`, `terminarEscucha()` | Control de la lectura |
| `leerTrozoActual()` | Pide a la voz el trozo actual y encadena el siguiente |
| `cambiarVelocidadDeEscucha(identificador)` | Cambia y guarda la velocidad |

### 8.10 Examen en la web (`examen_*.js`)

Las funciones de las dos páginas del examen. El índice completo está en el [Apéndice B](#apéndice-b-índice-de-funciones-del-examen).

| Bloque | Funciones principales |
|---|---|
| `examen_logica.js` (común) | `validarEntrega()`, `construirEntrega()`, `limpiarTexto()`, `normalizarTexto()`, `formatearPuntos()`, `crearCSV()`, `neutralizarCelda()`, `descargarTexto()`, `copiarAlPortapapeles()` |
| `examen_alumno.js` | `empezarExamen()`, `pintarExamen()`, `alCambiarRespuesta()`, `guardarBorrador()`, `actualizarCronometro()`, `pedirEntrega()`, `entregarExamen()`, `descargarEntrega()` |
| `examen_docente.js` | `cargarArchivos()`, `incorporarEntrega()`, `calcularResumen()`, `sugerirNivel()`, `abrirCorreccion()`, `elegirNivel()`, `aceptarSugerencias()`, `descargarResumen()`, `borrarTodo()` |

### 8.11 Exámenes de bloque (`js_datos_examenes.js` y `js_examenes_bloque.js`)

| Función | Qué hace |
|---|---|
| `preguntaDeTest()`, `preguntaVerdaderoFalso()` | Crean las preguntas del banco |
| `prepararIntentoDeExamen(etapa, semilla)` | Elige las preguntas de un intento y baraja las opciones |
| `abrirExamenDeBloque(etapa, semilla)` | Abre el examen si las misiones de la etapa están completas y hoy no se ha hecho; si está a medias, lo retoma |
| `reconstruirExamenEnCurso()`, `guardarExamenEnCurso()` | Guardan y recuperan el examen a medias (con la semilla salen las mismas preguntas) |
| `textoParaAprobar()` | Dice qué hay que conseguir («acertar las 8 preguntas») |
| `elegirRespuestaDeExamen()`, `moverEnExamen()`, `avanzarEnExamen()` | Navegación dentro del examen |
| `terminarExamenDeBloque()`, `registrarResultadoDeExamen()` | Cuentan los aciertos y guardan el resultado en el perfil |
| `pintarResultadoDeExamen()`, `salirDelExamen()` | Resultado con el repaso, y salida con confirmación si ya se había contestado |
| `crearTarjetaDeExamen(etapa)` | Tarjeta del mapa: bloqueado, disponible, suspendido, aprobado o heredado |
| `respuestaDeAbrirExamen(etapa)` | Respuesta de Byte para llevar al examen |

