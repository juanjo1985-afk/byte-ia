# Byte IA — Documentación técnica

> **Generada el 4 de diciembre de 2026** a partir del análisis del código del proyecto (archivo ensamblado `index.html`, bloques fuente, script de ensamblado y scripts de prueba) y de ejecutarlo en Chromium.
>
> **Convención de etiquetas.** Cada afirmación relevante lleva una de estas etiquetas:
> - **[Hecho]** observado directamente en el código o al ejecutarlo.
> - **[Inferencia]** deducido, pero no confirmable solo con el código.
> - **[Recomendación]** propuesta de mejora, no algo que exista.
> - **No documentado / No determinado**: el código no permite confirmarlo.

## Índice

0. [Alcance y límites del análisis](#0-alcance-y-límites-del-análisis)
1. [Resumen](#1-resumen)
2. [Tecnologías utilizadas](#2-tecnologías-utilizadas)
3. [Requisitos previos](#3-requisitos-previos)
4. [Instalación y configuración](#4-instalación-y-configuración)
5. [Ejecución](#5-ejecución)
6. [Arquitectura](#6-arquitectura)
7. [API y rutas](#7-api-y-rutas)
8. [Componentes, funciones y clases principales](#8-componentes-funciones-y-clases-principales)
9. [Flujos de uso](#9-flujos-de-uso)
10. [Testing](#10-testing)
11. [Seguridad y riesgos](#11-seguridad-y-riesgos)
12. [Problemas y deuda técnica](#12-problemas-y-deuda-técnica)
13. [Recomendaciones priorizadas](#13-recomendaciones-priorizadas)
14. [Documentación faltante](#14-documentación-faltante)
15. [Preguntas pendientes](#15-preguntas-pendientes)
- [Apéndice A. Índice completo de funciones](#apéndice-a-índice-completo-de-funciones)

---

## 0. Alcance y límites del análisis

**Qué se ha analizado** **[Hecho]**:

| Elemento | Detalle |
|---|---|
| `index.html` | Archivo ensamblado y publicable: 958 KB (980.903 bytes, unos 240 KB comprimidos con gzip y 14.304 líneas). Contiene un `<style>` y dos `<script>` en línea. |
| `examen.html` y `corregir.html` | Las dos páginas del examen: la del alumnado (sin respuestas) y la del docente (con claves y rúbricas). Las genera el ensamblador. |
| `README.md` | El README del proyecto. |
| `fuente/` | Código fuente: `plantilla.html`, `estilos.css`, 4 trozos de HTML en `fuente/html/` y 25 archivos de JavaScript en `fuente/js/` (20 de la web y 5 del examen). Hay además dos plantillas más, para las páginas del examen. |
| `herramientas/` | `ensamblar.py` (genera `index.html`), `generar_documentacion.py` (genera este documento) y `probador-de-voces.html` (página independiente para oír y comparar las voces de un dispositivo). |
| `pruebas/` | 19 pruebas de Python con Playwright, el módulo `comun.py` y `ejecutar_todas.py`. |

**Qué NO se ha podido analizar:**

- **[Hecho]** La configuración real de GitHub Pages del repositorio publicado: **No determinado**.
- **[Hecho]** No hay `package.json`, `Dockerfile`, `docker-compose.yml`, `.env`, `.env.example`, flujos de CI/CD, esquemas de base de datos, OpenAPI ni GraphQL: se ha comprobado su ausencia. Esas secciones se indican como *No documentado* en vez de inventarlas. Sí existe `requisitos.txt` (la dependencia de las pruebas, en Python).
- **[Hecho]** El proyecto se desarrolló sin control de versiones, así que el historial anterior a este repositorio: **No determinado**.
- Solo se ha probado en **Chromium** (Playwright). Firefox, Safari, móviles reales y lectores de pantalla: **No determinado**.

---

## 1. Resumen

**Byte IA** es una aplicación web educativa y gamificada para aprender qué es la inteligencia artificial, cómo funciona, qué errores comete y cómo usarla con criterio. Está orientada a alumnado de **1.º de ESO (11 a 13 años)**, en España (el `<meta name="description">` lo indica) **[Hecho]**. Los textos aluden también a docentes y familias como personas que acompañan **[Hecho]**.

**Propósito.** Que cada estudiante recorra **41 misiones en 15 etapas**: las cuatro primeras (Primaria, Subimos de nivel, Modo experto y Laboratorio) con juegos cortos sobre alucinaciones, sesgos, bulos, privacidad, prompts y herramientas de IA, y once más independientes (agentes, colaboración con la IA, ocho bloques inspirados en otras academias y una etapa final de criterio con IA) que se abren al aprobar el examen del bloque 4 **[Hecho]**.

**Rasgos principales** **[Hecho]**:

- **No tiene backend ni cuentas.** Todo el estado (apodo, avatar, estrellas, racha, repaso, ajustes) se guarda en `localStorage` del navegador.
- **Byte**, una guía con chat. Es un **bot de reglas**, no una IA generativa: una lista de 46 reglas que se prueban por orden (sección 14b del código). Puede explicar cómo ha decidido cada respuesta.
- **Herramientas de Byte**: detector de datos personales, mejorador de prompts, comprobador de bulos y repaso del glosario. Funcionan íntegramente en el navegador.
- **Perfiles locales** (hasta 12 por dispositivo) con exportación e importación en JSON.
- **Escuchar el temario**: cada misión tiene una barra para oír su teoría en voz alta, con pausa, parada, tres velocidades y selector de voz. Elige sola la voz en español más natural: «Google español» en Chrome, las voces «Natural» en Edge y las «mejoradas» en Safari (ver [11](#11-seguridad-y-riesgos)).
- **Examen** de 20 preguntas (`examen.html`) con **corrección asistida** para el docente (`corregir.html`): el test se corrige solo y las respuestas escritas se corrigen con rúbrica, con sugerencias que el docente confirma (ver [6.13](#613-examen-en-la-web)).
- **Exámenes de bloque**: un examen al final de cada etapa que hay que aprobar para abrir la siguiente (ver [6.15](#615-exámenes-de-bloque)).
- **Avatares** compuestos por piezas que se desbloquean por nivel.
- **Ajustes de accesibilidad**: tema claro/oscuro, «Texto cómodo» y «Menos movimiento».
- **Sin peticiones a otras webs** al cargar: no hay CDN, ni tipografías remotas, ni analítica.

---

## 2. Tecnologías utilizadas

| Capa | Tecnología | Estado |
|---|---|---|
| Lenguajes | HTML5, CSS3, JavaScript sin transpilar (`'use strict'` una sola vez, al inicio del script principal) | **[Hecho]** |
| Framework / librerías | Ninguno. **0** dependencias en tiempo de ejecución; no hay `<script src>` ni `<link>` a hojas externas | **[Hecho]** |
| Runtime | Navegador. No hay Node.js en tiempo de ejecución | **[Hecho]** |
| Módulos | Ninguno: **0** `import`/`export`/`require`. Todo vive en el ámbito global de un único `<script>` | **[Hecho]** |
| «Base de datos» | `localStorage` (10 claves, ver [7.2](#72-almacenamiento-localstorage)) | **[Hecho]** |
| APIs del navegador | `<dialog>`/`showModal`, History API, Canvas 2D y `Path2D`, `Blob`/`FileReader`/`URL.createObjectURL`, Web Audio, Speech Synthesis, Vibration, Clipboard, Web Share, `matchMedia` | **[Hecho]** |
| Estilos | Un único CSS en línea: 42 variables en `:root`, 26 `@media`, 13 `@keyframes`, 3 `@font-face` | **[Hecho]** |
| Tipografías | Unbounded (títulos), Inter (texto), JetBrains Mono (cifras), leídas de la carpeta opcional `tipografias/`; si faltan, tipografías del sistema | **[Hecho]** |
| Build | `herramientas/ensamblar.py` (Python 3): sustituye los marcadores de `fuente/plantilla.html` por los bloques y escribe `index.html` | **[Hecho]** |
| Testing | Python 3.12.3 + Playwright 1.63.0 (Chromium, fijado en `requisitos.txt`): 28 scripts `pruebas/prueba_*.py` y `pruebas/ejecutar_todas.py`. No hay Jest, Vitest ni similares | **[Hecho]** |
| Linting / formato | Ninguno configurado | **[Hecho]** |
| Comprobación de sintaxis | `node --check` (Node v22.23.5), usado a mano; **no** forma parte de ningún script | **[Hecho]** |
| Despliegue | Archivos estáticos. GitHub Pages según el README; no hay workflow de CI/CD | **[Hecho]** (README) / **No determinado** (configuración real) |

---

## 3. Requisitos previos

### Para usar la aplicación
- Un navegador con las funciones que usa el código **[Hecho]**: `<dialog>` con `showModal()`, `localStorage`, History API, Canvas 2D con `Path2D`, expresiones regulares con propiedades Unicode (`/\p{L}/u`), `String.prototype.normalize`, variables CSS, `clip-path` y `mask`.
- Funciones opcionales que el código comprueba antes de usar **[Hecho]**: vibración (`navigator.vibrate`), lectura en voz alta (`speechSynthesis`), Web Share (el botón «Compartir…» está oculto por defecto) y portapapeles (hay una alternativa con `document.execCommand('copy')`).
- **No determinado:** versiones mínimas de navegador soportadas. No hay una política escrita ni un `browserslist`.

### Para desarrollar y ejecutar pruebas
- Python 3 (probado con 3.12.3) y el paquete `playwright`, fijado en `requisitos.txt` en la versión 1.63.0 **[Hecho]**:

  ```bash
  pip install -r requisitos.txt
  playwright install chromium
  ```

- Node.js solo si se quiere comprobar la sintaxis del JavaScript a mano (`node --check`) **[Hecho]**.
- Un puerto libre: las pruebas eligen uno solas.

---

## 4. Instalación y configuración

### 4.1 Para usarla
No hay instalación: es un archivo estático. Se puede abrir `index.html` directamente o servirlo con cualquier servidor estático:

```bash
python3 -m http.server 8000      # y abrir http://localhost:8000/index.html
```

**[Inferencia]** Servirlo por HTTP(S) es preferible a abrirlo como `file://`, porque algunas APIs (portapapeles, Web Share) exigen contexto seguro. La página tiene alternativas para el portapapeles.

### 4.2 Archivos opcionales junto a `index.html`
**[Hecho]** (README y código):

| Ruta | Para qué sirve |
|---|---|
| `tipografias/unbounded.woff`, `tipografias/inter.woff`, `tipografias/jetbrains-mono.woff` (reducidas con `herramientas/subconjunto_fuentes.py` desde `tipografias/originales/`) | Tipografías propias. Sin ellas se usan las del sistema y el navegador registra 404 |
| `imagenes/mision1-comparacion.png`, `mision2-ejemplo-instruccion.png`, `mision3-alucinacion.png`, `mision4-ultrafalso.png`, `mision5-red-neuronal.png`, `mision7-tokens.png`, `mision8-phishing.png` | Ilustraciones de las misiones 1 a 5, 7 y 8. Sin ellas se usa una ilustración dibujada en SVG dentro del código; si se suben, las sustituyen |
| `explicacion.mp4` | Vídeo de la ventana «Ver explicación animada». Sin él se muestra una explicación en diapositivas |

### 4.3 Variables de entorno
**[Hecho]** No hay ninguna. Se ha buscado `process.env`, `import.meta.env`, `os.environ` y `os.getenv` en el código fuente y en los scripts: 0 coincidencias.

### 4.4 Configuración dentro del código
Todo está en constantes del script (no hay archivo de configuración):

| Constante | Valor | Qué controla |
|---|---|---|
| `CLAVE_ALMACEN` | `'chispa-ia-perfiles-v3'` | Clave de `localStorage` con perfiles y ajustes |
| `CLAVE_ALMACEN_V2`, `CLAVE_ALMACEN_V1` | `'chispa-ia-perfiles-v2'`, `'chispa-ia-progreso'` | Claves antiguas, solo para migrar |
| `CLAVE_TEMA` | `'chispa-ia-tema'` | Tema claro/oscuro |
| `CLAVE_COMODIDAD` | `'chispa-ia-comodidad'` | «Texto cómodo» y «Menos movimiento» |
| `TOTAL_MISIONES` | `14` | Número de misiones |
| `ESTRELLAS_POR_MISION` | `3` | Máximo de estrellas por misión |
| `TOTAL_ESTRELLAS` | `TOTAL_MISIONES * ESTRELLAS_POR_MISION` (123) | Máximo del juego |
| `MAXIMO_PERFILES` | `12` | Perfiles por dispositivo |
| `NOMBRE_GUIA` | `'Byte'` | Nombre de la guía |
| `FECHA_REVISION_HERRAMIENTAS` | `'3 de diciembre de 2026'` | Fecha de revisión que muestra la guía de herramientas de IA (misión 10) |
| `AVATAR_INICIAL` | `'capucha.visor.lima.ninguno'` | Avatar por defecto y valor de reserva |
| `DURACION_RAPIDO` | `30` | Segundos del modo rápido |
| `MAXIMO_MENSAJES_CHAT` | `60` | Mensajes que conserva el chat |
| `MILISEGUNDOS_GLOBO_VISIBLE`, `MILISEGUNDOS_ESCRIBIENDO` | `7000`, `420` | Tiempos del globo de la guía y del «escribiendo…» |
| `PREGUNTAS_POR_RONDA` | `5` | Preguntas por ronda de repaso |
| `CLAVE_ESCUCHA` | `'byte-ia-escucha'` | Clave de `localStorage` con la velocidad de lectura en voz alta |
| `VELOCIDADES_DE_ESCUCHA` | lenta 0,8 · normal 1 · rápida 1,2 | Ritmo (`rate`) de la voz de «Escuchar el temario» |
| `CLAVE_VOZ_DE_ESCUCHA` | `'byte-ia-escucha-voz'` | Clave de `localStorage` con la voz elegida (nombre e idioma); vacía significa «automática» |
| `MAXIMO_CARACTERES_POR_TROZO` | `180` | Tamaño máximo de cada trozo de texto que se pide leer a la voz |

Niveles del jugador (`listaNivelesJugador`) **[Hecho]**:

| Nivel | Nombre | Estrellas mínimas |
|---|---|---|
| 1 | NPC | 0 |
| 2 | Aprendiz | 7 |
| 3 | Pro | 16 |
| 4 | Crack | 28 |
| 5 | Leyenda | 40 |
| 6 | Maestro | 60 |
| 7 | Sabio | 85 |
| 8 | Mito | 105 |

---

## 5. Ejecución

No hay servidor de desarrollo, ni modo producción, ni linter: se ensambla, se prueba y se publica **[Hecho]**.

| Tarea | Comando | Notas |
|---|---|---|
| Ensamblar | `python3 herramientas/ensamblar.py` | Lee `fuente/` y escribe `index.html` en la raíz. Solo necesita Python 3 |
| Todas las pruebas | `python3 pruebas/ejecutar_todas.py` | Un veredicto por prueba; termina con código 1 si alguna falla. Tarda varios minutos |
| Algunas pruebas | `python3 pruebas/ejecutar_todas.py byte avatares` | Los nombres están en la sección [10](#10-testing) |
| Una prueba suelta | `python3 pruebas/prueba_byte.py` | Muestra cada comprobación |
| Regenerar esta documentación | `python3 herramientas/generar_documentacion.py` | Escribe `docs/DOCUMENTACION.md` |
| Comprobar la sintaxis a mano | `node --check` sobre el JavaScript extraído | No hay script que lo automatice |
| Lint / build de producción | — | **No documentado** (no existen) |
| Publicar | Subir el contenido del repositorio a GitHub | Según el README: *Settings → Pages → Deploy from a branch → `main` / `/ (root)`* |

---

## 6. Arquitectura

### 6.1 Visión general

**[Hecho]**

```
 REPOSITORIO
 fuente/  plantilla.html + estilos.css + html/*.html + js/*.js
    │
    ▼   python3 herramientas/ensamblar.py
 index.html + examen.html  ───►  GitHub Pages   (corregir.html: solo en el ordenador del docente)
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
| `fuente/plantilla_examen.html`, `fuente/plantilla_correccion.html` | Esqueletos de las páginas `examen.html` (alumnado) y `corregir.html` (docente) |
| `fuente/examen_estilos.css` | Estilos comunes de las dos páginas del examen |
| `fuente/js/examen_preguntas.js` | Las 20 preguntas (sin respuestas): común a las dos páginas |
| `fuente/js/examen_claves.js` | Respuestas correctas, explicaciones, respuestas modelo y criterios de corrección: **solo entra en `corregir.html`** |
| `fuente/js/examen_logica.js` | Lógica común: validar entregas, limpiar texto, formato de puntos, CSV |
| `fuente/js/examen_alumno.js`, `examen_docente.js` | Programa de cada página |
| `examen.html`, `corregir.html` | Páginas generadas del examen (`corregir.html` está en `.gitignore`) |
| `herramientas/ensamblar.py` | Ensamblador (ver 6.3) |
| `herramientas/generar_documentacion.py`, `docs/` | Generador de esta documentación, sus plantillas y el resultado |
| `herramientas/probador-de-voces.html` | Página independiente (no forma parte de la web) para oír las voces de un dispositivo, compararlas y marcar favoritas. Usa la misma regla de elección automática que la web |
| `pruebas/` | `comun.py` (servidor local y utilidades), `prueba_*.py` y `ejecutar_todas.py` |

### 6.3 Cómo se ensambla `index.html`

**[Hecho]** `herramientas/ensamblar.py` es autosuficiente (solo necesita Python 3) y genera tres páginas (`index.html`, `examen.html` y `corregir.html`), cada una con su plantilla:

1. Lee la plantilla de cada página (`fuente/plantilla.html`, `plantilla_examen.html` y `plantilla_correccion.html`), que contiene el esqueleto del documento con marcadores del tipo `{{nombre.ext}}`.
2. Sustituye cada marcador por el contenido de su bloque (`.css` en `fuente/`, `.html` en `fuente/html/`, `.js` en `fuente/js/`), en una sola pasada, de modo que el contenido de un bloque nunca se vuelve a interpretar como marcador. Si falta un bloque, se detiene con un aviso claro.
3. Comprueba que `'use strict'` aparece una sola vez en cada página y escribe la página en la raíz.

El orden de los bloques del `<script>` lo fija la plantilla (importa: se ejecutan en secuencia, y `js_datos.js` abre con `'use strict'`):

`js_datos` → `js_frases` → `js_avatares` → `js_almacen` → `js_chispa` → `js_navegacion` → `js_editor_avatar` → `js_motores` → `js_diploma` → `js_extras` → `js_chat` → `js_byte_cerebro` → `js_herramientas_logica` → `js_herramientas` → `js_mejoras` → `js_escuchar` → `js_imagenes_video` → `js_eventos`

Secciones del programa resultante (los números son los de los comentarios del código):

- 1. DATOS DEL JUEGO
- 1c. EXÁMENES DE BLOQUE: preguntas
- 1b. FRASES DE LA GUÍA, EN TONO CHILL (cercano, con jerga)
- 2b. AVATARES: aspectos y piezas que se desbloquean al subir de nivel (en SVG y en lienzo)
- 2. ESTADO, PERFILES GUARDADOS Y TEMA
- 3. ASISTENTE BYTE: orbe con una chispa, mensajes y reacciones
- 4. PERFILES Y NAVEGACIÓN ENTRE VISTAS
- 4b. EDITOR DE AVATAR: aspectos con rareza y piezas que se desbloquean al subir de nivel
- 5. PIEZAS REUTILIZABLES: botones de navegación y panel final
- 6. MOTOR 1: JUEGO DE TARJETAS (misiones 1, 4, 5, 8 y 11)
- 7. MOTOR 2: RONDAS DE ELECCIÓN (misiones 3, 7, 10, 12 y 14)
- 8. MOTOR 3: TALLER DE INSTRUCCIONES (misiones 2 y 6)
- 9. MOTOR 4: SESGOS (misión 9)
- 10. MAPA DE LAS IA (misión 10): guía con filtros por categoría
- 10b. MOTOR 5: CAZA DE ERRORES EN IMÁGENES (misión 13)
- 11. CONSTRUCCIÓN DE LAS VISTAS DE LAS MISIONES Y REGISTRO DE ACTIVIDADES
- 5b. EXÁMENES DE BLOQUE: preparar el intento, hacerlo y ver el resultado
- 12. DIPLOMA FINAL
- 13. AJUSTES DE LA GUÍA, RETO DEL DÍA, MODO RÁPIDO Y TARJETA PARA COMPARTIR
- 14. CHAT CON LA GUÍA (robot de reglas) Y GLOSARIO
- 14b. CEREBRO DE BYTE: una lista de reglas que se prueban por orden
- 14c. HERRAMIENTAS DE BYTE (lógica): datos personales, prompts, bulos y repaso
- 14d. HERRAMIENTAS DE BYTE (pantalla): ventana con seis pestañas
- 15. TRANSPARENCIA Y COMODIDAD: privacidad, salida a otras webs y ajustes de lectura
- 15b. ESCUCHAR EL TEMARIO: lectura en voz alta de la teoría de cada misión
- 16. IMÁGENES DE RESPALDO (sin enlaces rotos)
- 17. VENTANA DEL VÍDEO Y EXPLICACIÓN EN DIAPOSITIVAS
- 18. EVENTOS GENERALES
- 19. ARRANQUE DE LA APLICACIÓN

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

| Misión | Etapa | Título | Motor |
|---|---|---|---|
| 1 | 1 | ¿Qué es realmente la Inteligencia Artificial? | `crearJuegoDeTarjetas` |
| 2 | 1 | El taller de prompts (instrucciones) | `crearTallerDeInstrucciones` |
| 3 | 1 | Detector de inventos y alucinaciones | `crearJuegoDeElecciones` |
| 4 | 1 | Escudo de seguridad y uso responsable | `crearJuegoDeTarjetas` |
| 5 | 2 | Cómo aprende una IA de verdad | `crearJuegoDeTarjetas` |
| 6 | 2 | Prompts pro: rol, nivel y formato | `crearTallerDeInstrucciones` |
| 7 | 2 | Bulo o dato real: mitos y datos inventados | `crearJuegoDeElecciones` |
| 8 | 2 | Datos, huella digital y deepfakes | `crearJuegoDeTarjetas` |
| 9 | 3 | Sesgos: cuando los datos no representan a todos | `reiniciarMision9` |
| 10 | 3 | Mapa de las IA: qué herramienta para qué | `crearJuegoDeElecciones` |
| 11 | 3 | La IA en tu día a día | `crearJuegoDeTarjetas` |
| 12 | 3 | Yo decido: uso responsable de la IA | `crearJuegoDeElecciones` |
| 13 | 4 | Atrapa el deepfake | `crearJuegoDeCaza` |
| 14 | 4 | Duelo de prompts | `crearJuegoDeElecciones` |
| 15 | 5 | De chatbot a agente | `crearJuegoDeTarjetas` |
| 16 | 5 | Permisos y límites: tú mandas | `crearJuegoDeElecciones` |
| 17 | 5 | Memoria y equipos de agentes | `crearJuegoDeTarjetas` |
| 18 | 6 | El método 4D para colaborar con la IA | `crearJuegoDeTarjetas` |
| 19 | 6 | Cómo piensa un modelo y dónde falla | `crearJuegoDeElecciones` |
| 20 | 6 | Proyectos, artefactos y skills | `crearJuegoDeTarjetas` |
| 21 | 6 | Conectar la IA con permisos: MCP y subagentes | `crearJuegoDeTarjetas` |
| 22 | 7 | Instrucciones que mejoran paso a paso | `crearJuegoDeTarjetas` |
| 23 | 7 | Flujos con texto, imagen y análisis | `crearJuegoDeTarjetas` |
| 24 | 8 | Laboratorios guiados de IA generativa | `crearLaboratorio` |
| 25 | 8 | Diseñar agentes: objetivos, herramientas y permisos | `crearJuegoDeElecciones` |
| 26 | 9 | Buscar, sintetizar y organizar con criterio | `crearLaboratorio` |
| 27 | 9 | Rutas prácticas: público, formato y límites | `crearJuegoDeElecciones` |
| 28 | 10 | La nube detrás de la inteligencia artificial | `crearLaboratorio` |
| 29 | 10 | Rendimiento, seguridad y costes en la nube | `crearJuegoDeElecciones` |
| 30 | 11 | Redes neuronales y aprendizaje profundo | `crearLaboratorio` |
| 31 | 11 | Computación acelerada y GPUs | `crearLaboratorio` |
| 32 | 12 | Modelos abiertos frente a modelos cerrados | `crearJuegoDeTarjetas` |
| 33 | 12 | Transformers y ecosistemas abiertos | `crearJuegoDeElecciones` |
| 34 | 13 | Prompting estructurado y evaluación | `crearLaboratorio` |
| 35 | 13 | RAG y sistemas con agentes | `crearJuegoDeElecciones` |
| 36 | 14 | Calidad de datos, sesgos y gobernanza | `crearLaboratorio` |
| 37 | 14 | Habilidades tecnológicas y criterio humano | `crearJuegoDeElecciones` |
| 38 | 15 | Cómo escribe una IA: adivinar la siguiente palabra | `crearLaboratorio` |
| 39 | 15 | El gasto de la IA | `crearLaboratorio` |
| 40 | 15 | Voces e imágenes falsas | `crearJuegoDeElecciones` |
| 41 | 15 | Cuándo no usar IA | `crearJuegoDeElecciones` |

| Etapa | Nombre | Misiones |
|---|---|---|
| 1 | Etapa 1: Empezamos | 1, 2, 3, 4 |
| 2 | Etapa 2: Subimos de nivel | 5, 6, 7, 8 |
| 3 | Etapa 3: Modo experto | 9, 10, 11, 12 |
| 4 | Etapa 4: Pon a prueba tu criterio | 13, 14 |
| 5 | Etapa 5: Agentes | 15, 16, 17 |
| 6 | Etapa 6: Colabora con la IA | 18, 19, 20, 21 |
| 7 | Etapa 7: Pide, revisa y combina | 22, 23 |
| 8 | Etapa 8: Experimenta y diseña agentes | 24, 25 |
| 9 | Etapa 9: Busca y pide con criterio | 26, 27 |
| 10 | Etapa 10: La nube de la IA | 28, 29 |
| 11 | Etapa 11: Redes neuronales y GPUs | 30, 31 |
| 12 | Etapa 12: Modelos abiertos | 32, 33 |
| 13 | Etapa 13: Evalúa y apóyate en documentos | 34, 35 |
| 14 | Etapa 14: Datos y criterio humano | 36, 37 |
| 15 | Etapa 15: Criterio con IA | 38, 39, 40, 41 |

**Reglas del juego** **[Hecho]**:

- **Estrellas** (`calcularEstrellas(aciertos, total)`): 3 si se acierta todo, 2 si se acierta al menos la mitad (redondeo hacia arriba), 1 en otro caso. Completar siempre da al menos 1. Se conserva el máximo histórico por misión.
- **Desbloqueo** (`etapaDesbloqueada`): la etapa 1 siempre está abierta; cada etapa se abre al completar la anterior, o si ya tiene progreso, o si `ajustes.desbloquearTodo` es verdadero.
- **Diploma** (`diplomaDisponible`): disponible al completar la etapa 1.
- **Nivel** (`nivelDelJugador`): según estrellas totales, con los umbrales de la tabla de [4.4](#44-configuración-dentro-del-código).
- **Medalla del diploma:** oro con una proporción ≥ 0,83 y plata con ≥ 0,58 (el código lo calcula en dos lugares con la misma regla).

### 6.7 Byte: el cerebro de reglas **[Hecho]**

- Byte **no genera texto**: `elegirRespuesta(pregunta)` recorre `reglasDeByte` (lista de 46 objetos `{ id, descripcion, detectar, responder }`) y devuelve la **primera** que encaja. La última (`sin-respuesta`) siempre encaja.
- **Normalización** (`normalizarPregunta`): minúsculas, sin tildes, letras repetidas colapsadas y jerga expandida (`JERGA_ABREVIADA`: «q» → «que», «xq» → «porque»…).
- **Tolerancia a erratas:** `palabraParecida` usa distancia de edición con intercambio de letras (máx. 1 error en palabras de 5-7 letras, 2 en ≥ 8; misma primera letra). `NO_CONFUNDIR` lista palabras normales que nunca se toman por una herramienta o término («clave», «copiloto», «cursos»…).
- **Memoria** (`memoriaByte`): recuerda el último término del glosario o herramienta durante 3 turnos para entender seguimientos («explícamelo más fácil», «¿y la edad?»).
- **Órdenes:** reglas `accion-*` ejecutan acciones (ir a una misión, abrir pantallas, cambiar ajustes) con `lanzarAccion()`, que cierra el chat y actúa 450 ms después. Una pregunta informativa («¿qué es el reto del día?») no dispara acciones (`esPreguntaDeInformacion`).
- **Seguridad primero:** las 3 primeras reglas (`peligro`, `apoyo`, `datos`) van antes que cualquier otra.
- **Transparencia:** cada respuesta lleva `regla = { id, descripcion, coincidencias, posicion, total }`; `explicarRegla()` lo convierte en la explicación del botón «¿Por qué has dicho eso?».

Orden completo de las reglas (de mayor a menor prioridad):

| # | Id | Qué hace |
|---|---|---|
| 1 | `peligro` | Detecto un tema grave y lo primero es que hables con una persona |
| 2 | `riesgo-en-linea` | Parece que te ha pasado algo peligroso en Internet y te acerco a quien puede ayudarte |
| 3 | `apoyo` | Parece que lo estás pasando mal y te acerco a alguien que puede ayudarte |
| 4 | `datos` | Parece que has escrito un dato personal y te aviso de que no lo compartas |
| 5 | `examen` | Me preguntas cómo funcionan los exámenes de bloque, o me pides hacer uno |
| 6 | `accion-mision` | Me has pedido ir a una misión o a una etapa |
| 7 | `accion-continuar` | Me has pedido seguir donde lo dejaste |
| 8 | `accion-pantalla` | Me has pedido abrir una pantalla de la app |
| 9 | `accion-ajuste` | Me has pedido cambiar un ajuste |
| 10 | `accion-herramienta` | Me has pedido abrir una de mis herramientas |
| 11 | `queja` | Parece que estás cansado o aburrido y te contesto con calma |
| 12 | `saludo` | Me has saludado |
| 13 | `despedida` | Te estás despidiendo |
| 14 | `gracias` | Me das las gracias |
| 15 | `insulto` | Me has insultado y respondo con calma, sin entrar al trapo |
| 16 | `nombre` | Me preguntas cómo me llamo |
| 17 | `creador` | Me preguntas quién me creó |
| 18 | `quien-eres` | Me preguntas qué soy |
| 19 | `chiste` | Me pides un chiste y te digo que no tengo |
| 20 | `seguimiento-facil` | Me preguntas por lo último que te expliqué y te lo cuento más fácil |
| 21 | `seguimiento-ejemplo` | Me pides un ejemplo de lo último que te expliqué |
| 22 | `seguimiento-mision` | Me preguntas dónde practicar lo último que te expliqué |
| 23 | `seguimiento-herramienta` | Me preguntas más sobre la herramienta de la que hablábamos |
| 24 | `deberes` | Me pides que te haga el trabajo y te explico por qué no |
| 25 | `materia` | Me preguntas por una asignatura que no es la mía |
| 26 | `capacidades` | Me preguntas qué sé hacer |
| 27 | `pista` | Estás atascado y te doy la pista de la misión en la que estés |
| 28 | `progreso` | Me preguntas cómo vas y miro tus estrellas |
| 29 | `avatar` | Me preguntas por tu avatar y cómo se desbloquea |
| 30 | `misiones` | Me preguntas cuántas misiones hay |
| 31 | `etapas` | Me preguntas por qué algo está bloqueado |
| 32 | `como-se-juega` | Me preguntas cómo se juega |
| 33 | `diploma` | Me preguntas por el diploma |
| 34 | `compartir` | Me preguntas por la tarjeta de compartir |
| 35 | `ajustes` | Me preguntas por los ajustes |
| 36 | `privacidad` | Me preguntas por tu privacidad |
| 37 | `reto` | Me preguntas por el reto del día |
| 38 | `rapido` | Me preguntas por el modo rápido |
| 39 | `foto-falsa` | Me preguntas cómo saber si una imagen es falsa |
| 40 | `comprobar-bulo` | Me preguntas cómo comprobar una noticia o un bulo |
| 41 | `herramienta-concreta` | Me preguntas por una herramienta de IA concreta |
| 42 | `herramientas-general` | Me preguntas qué IA usar y te recomiendo según lo que quieras hacer |
| 43 | `edad` | Me preguntas por la edad para usar una herramienta |
| 44 | `glosario` | Me pides el glosario y te lo abro |
| 45 | `termino` | Has nombrado un término que está en mi glosario |
| 46 | `sin-respuesta` | Ninguna de mis reglas encajaba y prefiero decírtelo antes que inventarme algo |

### 6.8 Herramientas de Byte **[Hecho]**

Ventana con 4 pestañas. Toda la lógica es local y está separada de la pantalla (`js_herramientas_logica.js` frente a `js_herramientas.js`).

- **Detector de datos personales:** 15 tipos (tabla en 8.5), detectados con `PATRONES_DE_DATOS` (expresiones regulares sin *lookbehind*). `detectarDatosPersonales()` resuelve solapamientos por prioridad y longitud; `crearVersionSegura()` sustituye cada dato por una marca como `[CORREO]`. Tarjetas y IP se validan con `pareceTarjeta` (algoritmo de Luhn) y `pareceIp`.
- **Mejorador de prompts:** `analizarInstruccion()` puntúa de 0 a 5 con 5 criterios y propone una plantilla con `construirInstruccionMejorada()`. Avisa de textos muy cortos, palabras vagas, petición de hacer los deberes y datos personales.
- **Comprobador de bulos:** `buscarSenalesDeBulo()` (7 señales en el texto) y `valorarBulo()` (6 preguntas a la persona) dan un semáforo verde/ámbar/rojo.
- **Repaso:** preguntas sobre el glosario; `elegirTerminosDeRepaso()` pondera por fallos; `registrarRepaso()` guarda en `estadoJuego.repaso`. Un término se considera dominado con 2 aciertos seguidos.

### 6.9 Avatares **[Hecho]**

Un avatar es un texto `cabeza.cara.color.efecto` (por ejemplo `capucha.visor.lima.ninguno`). `interpretarAvatar()` lo valida y `figurasDeAvatar()` lo convierte en una lista de figuras geométricas sobre un cuadrado de 100 × 100; la misma lista se pinta como SVG (`avatarSvg`) o en un lienzo (`dibujarAvatarEnLienzo`, para la tarjeta de compartir). Cada pieza exige un nivel (tabla en 8.6). Los valores antiguos (emojis, `a01`…`a12`, personajes de pixel art) se convierten con `resolverIdentificadorAvatar()`.

### 6.10 Estilos y temas **[Hecho]**

- Dos temas mediante `data-tema="claro|oscuro"` en `<html>`. Un script en la cabecera lo aplica **antes de pintar** (guardado en `chispa-ia-tema`; si no, el del sistema; si no, oscuro).
- `data-texto="comodo"` y `data-movimiento="reducido"` se aplican igual, desde `chispa-ia-comodidad`.
- Tokens de diseño: 42 variables en `:root` (`--fondo`, `--superficie`, `--tinta`, `--primario`, `--acento`, `--foco`, `--fuente-titulos`…).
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
| `corregir.html` | Docente | Las preguntas, las claves, las rúbricas y la corrección | **No** por defecto: está en `.gitignore` |

Se construyen con los bloques `examen_*.js`: `examen_preguntas.js` es común y `examen_claves.js` solo entra en `corregir.html`. Todo ocurre en el navegador: no hay servidor y nada se envía.

1. **Hacer el examen.** El alumnado entra en `examen.html`, escribe su nombre y responde. `guardarBorrador()` guarda cada respuesta en el navegador (`byte-ia-examen-borrador`) y el cronómetro se calcula desde la hora de inicio, así que sigue contando si se recarga la página.
2. **Entregar.** `entregarExamen()` construye el archivo de entrega (formato en [7.6](#76-archivo-de-entrega-del-examen)), lo guarda en `byte-ia-examen-entrega` y ofrece descargarlo o copiarlo. Una vez entregado no se puede rehacer sin confirmar.
3. **Cargar.** El docente carga uno o varios archivos en `corregir.html`. `validarEntrega()` reconstruye cada entrega desde cero: descarta formatos y versiones desconocidos, limita la longitud de los textos y vacía los valores no válidos.
4. **Test y verdadero o falso.** `calcularResumen()` los corrige solos comparando con `CLAVES_DEL_EXAMEN`.
5. **Respuestas escritas.** Cada pregunta tiene criterios con niveles de puntos. `sugerirNivel()` propone un nivel buscando grupos de palabras clave (expresiones regulares sobre el texto sin tildes ni signos). **Una sugerencia no cuenta en la nota hasta que el docente la confirma**: la barra de puntos distingue «nota con lo confirmado» de «si confirmaras todas las sugerencias».
6. **Resultados.** El docente puede descargar el resumen de la clase en CSV (`descargarResumen()`) o imprimir el informe de cada alumno.

**Agrupado por bloques y un examen al día [Hecho].** Las 20 preguntas se ven en los cuatro bloques de las etapas (`BLOQUES_DEL_EXAMEN`): cada pregunta tiene un `bloque` (la misión cuya teoría evalúa: bloque 1 → 1, 5, 9, 11, 13 y 15; bloque 2 → 2, 3, 6, 7, 16, 18 y 19; bloque 3 → 4, 8, 10, 12 y 14; bloque 4 → 17 y 20, que valen 2,5, 4, 2 y 1,5 puntos). La pregunta 18 mezcla las misiones 4 y 8 y la 20, las 13 y 4/12: se asignan al bloque de la última. **El `numero` de cada pregunta es un identificador interno que no cambia** (es la clave del archivo de entrega y de las claves de corrección, así que los archivos ya descargados siguen valiendo); lo que ve el alumnado es `numeroVisible()`, del 1 al 20 en el orden de los bloques. `corregir.html` usa la misma numeración y reparte los puntos por bloque (`calcularResumen().bloques`, una columna por bloque en el CSV). Tras entregar, `puedeEmpezarOtroExamen()` solo permite empezar otro si hoy es una fecha **posterior** a la de la entrega (atrasar el reloj no sirve).

**Qué es y qué no es la corrección de las respuestas escritas.** Es una ayuda para ir más rápido, no un corrector. Busca palabras, no entiende la respuesta: puede sugerir puntos a una respuesta equivocada que contenga una palabra clave (por ejemplo, «adivina»), y puede no reconocer una buena respuesta escrita con otras palabras. Por eso la decisión final es siempre del docente.

### 6.14 Glosario de cada misión e ilustraciones

**[Hecho]** El botón «¿Algún término raro? Mira el glosario de esta misión» (`data-accion="abrir-glosario"` con `data-mision`) abre el glosario con **solo los términos que aparecen en la página de esa misión**, con el título «Glosario de la misión N», un aviso que dice cuántos son y un botón «Ver todo el glosario». El botón «Glosario» de la pantalla principal y el de Byte siguen abriendo los 53 términos.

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
| `byte-ia-correccion` | Entregas cargadas, criterios confirmados y comentarios del docente (**datos del alumnado**) | Actual (`corregir.html`) |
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

| `data-accion` | Qué ejecuta |
|---|---|
| `ir-mapa` | `irAlMapa()` |
| `ir-mision` | `irAMision(Number(elemento.getAttribute('data-numero')))` |
| `ir-diploma` | `irAlDiploma()` |
| `ir-examen` | `abrirExamenDeBloque(Number(elemento.getAttribute('data-etapa')))` |
| `examen-siguiente` | `avanzarEnExamen()` |
| `examen-anterior` | `moverEnExamen(-1)` |
| `examen-salir` | `salirDelExamen()` |
| `ir-perfiles` | `irAPerfiles()` |
| `cambiar-tema` | `alternarTema()` |
| `ir-reto` | `irAlReto()` |
| `ir-rapido` | `irAlRapido()` |
| `abrir-glosario` | `abrirGlosario('', Number(elemento.getAttribute('data-mision')) \|\| 0)` |
| `glosario-completo` | `verGlosarioCompleto()` |
| `cerrar-glosario` | `cerrarDialogo('ventana-glosario')` |
| `ir-mision-desde-glosario` | `cerrarDialogo('ventana-glosario'); irAMision(Number(elemento.getAttribute('data-numero')))` |
| `abrir-ajustes` | `abrirAjustes()` |
| `cerrar-ajustes` | `cerrarDialogo('ventana-ajustes')` |
| `abrir-privacidad` | `abrirPrivacidad()` |
| `cerrar-privacidad` | `cerrarDialogo('ventana-privacidad')` |
| `abrir-familias` | `abrirFamilias()` |
| `cerrar-familias` | `cerrarDialogo('ventana-familias')` |
| `confirmar-salida` | `confirmarSalida()` |
| `cancelar-salida` | `cancelarSalida()` |
| `abrir-herramientas` | `abrirHerramientas()` |
| `cerrar-herramientas` | `cerrarDialogo('ventana-herramientas')` |
| `abrir-avatar` | `abrirEditorAvatar()` |
| `cerrar-avatar` | `cerrarDialogo('ventana-avatar')` |
| `guardar-avatar` | `guardarAvatar()` |
| `abrir-compartir` | `abrirCompartir()` |
| `cerrar-compartir` | `cerrarDialogo('ventana-compartir')` |
| `abrir-video` | `abrirVentanaVideo()` |
| `cerrar-video` | `cerrarVentanaVideo()` |
| `borrar-progreso` | `borrarProgreso()` |
| `imprimir-diploma` | `window.print()` |
| `exportar-perfiles` | `exportarPerfiles()` |
| `borrar-todos-perfiles` | `borrarTodosLosPerfiles()` |

Otros *listeners* globales: `click` y `auxclick` (aviso de salida a otras webs), `keydown` (Esc cierra el chat si no hay diálogo abierto), `online`/`offline` (aviso de «sin conexión» junto a los enlaces externos) `popstate` (botón «atrás») y `pagehide` (la voz de «Escuchar el temario» se calla al salir de la página).

### 7.4 Archivo de copia de perfiles

- **Exportar** (`exportarPerfiles`): descarga `chispa-ia-perfiles.json` con el `almacen` completo.
- **Importar** (`importarPerfiles`): rechaza archivos de más de **1 MB**; exige que exista `perfiles` como lista; procesa como máximo 12 perfiles; cada uno pasa por `normalizarPerfil`. Si el `id` ya existe, **solo se conservan las mejores estrellas y misiones completadas**; si es nuevo y hay sitio, se añade. `ajustes` no se importa.

### 7.5 Enlaces externos **[Hecho]**

Hay 4 recursos en `listaRecursos`. Se abren en pestaña nueva con `noopener noreferrer`, **después** de pasar por el aviso `ventana-salida`:

| Título | Entidad | URL |
|---|---|---|
| Unión Europea: ¿Qué es la inteligencia artificial? | Learning Corner de la Unión Europea | `https://learning-corner.learning.europa.eu/learning-materials/what-artificial-intelligence_es` |
| Inteligencia Artificial: uso seguro y responsable | INCIBE e Internet Segura for Kids | `https://www.incibe.es/menores/tematicas/inteligencia-artificial` |
| Teachable Machine | Google | `https://teachablemachine.withgoogle.com/` |
| Claude Academy | Anthropic | `https://academy.claude.com` |
| OpenAI Academy | OpenAI | `https://academy.openai.com/pages/courses` |
| Microsoft AI Skills Navigator | Microsoft | `https://www.microsoft.com/aiskills` |
| Google AI Essentials | Google | `https://grow.google/ai-essentials` |
| AWS Skill Builder | Amazon Web Services | `https://aws.amazon.com/training/digital` |
| NVIDIA Deep Learning Institute | NVIDIA | `https://www.nvidia.com/en-eu/training/self-paced-courses/` |
| Hugging Face Learn | Hugging Face | `https://huggingface.co/learn` |
| Cursos cortos de DeepLearning.AI | DeepLearning.AI | `https://www.deeplearning.ai/short-courses/` |
| IBM SkillsBuild | IBM | `https://skillsbuild.org/` |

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

**[Hecho]** No hay clases (`class`), componentes de framework ni *hooks*. Todo son **344 funciones de primer nivel** más constantes y datos, en el ámbito global del script. El índice completo está en el [Apéndice A](#apéndice-a-índice-completo-de-funciones); aquí van los grupos principales.

### 8.1 Datos (constantes)

| Constante | Contenido | Forma |
|---|---|---|
| `listaMisiones` | 41 misiones | `{ numero, etapa, titulo, resumen, icono, explicacion, … }` (otros campos dependen de la misión: **No documentado** de forma uniforme) |
| `listaEtapas` | 15 etapas | `{ numero, nombre, resumen, misiones[] }` |
| `listaNivelesJugador` | 5 niveles | `{ minimo, nombre }` |
| `listaGlosario` | 53 términos | `{ termino, alias[], definicion, ejemplo, mision, facil }` (`facil` se añade al arrancar desde `explicacionesFaciles`) |
| `listaHerramientasIA` | 19 entradas, 6 categorías (`conversar`, `codigo`, `imagenes`, `video`, `audio`, `estudio`) | `{ nombre, empresa, categoria, sirve, ojo, edad, alias[] }` |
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

| Tipo | Nombre | Gravedad |
|---|---|---|
| `contrasena` | Contraseña o clave | muy grave |
| `tarjeta` | Tarjeta bancaria | muy grave |
| `iban` | Cuenta bancaria (IBAN) | muy grave |
| `dni` | DNI o NIE | muy grave |
| `telefono` | Teléfono | importante |
| `correo` | Correo electrónico | importante |
| `direccion` | Dirección | importante |
| `nombre` | Nombre y apellidos | importante |
| `nacimiento` | Fecha de nacimiento | importante |
| `ubicacion` | Lugar donde estás o vives | importante |
| `matricula` | Matrícula | importante |
| `centro` | Colegio o instituto | cuidado |
| `usuario` | Usuario de red social | cuidado |
| `ip` | Dirección IP | cuidado |
| `edad` | Tu edad | cuidado |

### 8.6 Avatares (`js_avatares.js` y `js_editor_avatar.js`)

| Función | Responsabilidad |
|---|---|
| `interpretarAvatar(valor)` | Texto → `{ cabeza, cara, color, efecto }` o `null` |
| `resolverIdentificadorAvatar(valor)` | Acepta valores actuales y antiguos; si no, `AVATAR_INICIAL` |
| `nivelNecesarioDeAvatar(valor)`, `nombreDeNivel(n)` | Nivel mínimo para llevarlo |
| `figurasDeAvatar(id)`, `avatarSvg(id)`, `dibujarAvatarEnLienzo(ctx, id, x, y, tam)` | Dibujo en SVG y en lienzo |
| `construirEditorAvatar(contenedor, valor, nivel, alCambiar, abrirPiezas)` | Editor con skins y piezas |
| `abrirEditorAvatar()`, `guardarAvatar()` | Ventana «Tu avatar» |

| Pieza | Opciones (nivel que exige cada una) |
|---|---|
| Cabeza | `capucha` (nivel 1), `casco` (nivel 1), `cresta` (nivel 2), `orejas` (nivel 3), `corona` (nivel 5) |
| Cara | `visor` (1), `gafas` (1), `mascara` (2), `ojos` (3), `pantalla` (4) |
| Color | `lima` (1), `cian` (1), `magenta` (2), `amarillo` (3), `violeta` (4), `oro` (5) |
| Efecto | `ninguno` (1), `interferencia` (3), `chispas` (4), `aura` (5) |

Aspectos ya montados (`aspectosAvatar`):

| Aspecto | Rareza | Combinación | Nivel necesario |
|---|---|---|---|
| interferencia | común | `capucha.visor.lima.ninguno` | 1 |
| turbo | común | `casco.gafas.cian.ninguno` | 1 |
| fenix | rara | `cresta.mascara.magenta.ninguno` | 2 |
| neon | épica | `orejas.ojos.amarillo.interferencia` | 3 |
| ciber | épica | `casco.pantalla.violeta.chispas` | 4 |
| rey | legendaria | `corona.visor.oro.aura` | 5 |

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
En `corregir.html`, el docente carga los archivos (`cargarArchivos()`), ve la lista con los puntos del test ya corregidos y abre a cada alumno (`abrirCorreccion()`). En cada respuesta escrita compara con la respuesta modelo, elige los puntos de cada criterio (`elegirNivel()`) o confirma las sugerencias (`aceptarSugerencias()`), y al final descarga el resumen en CSV o imprime el informe.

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
| `completa` | Recorrido completo: las 14 misiones originales (las de las etapas 5 a 14 las cubren `agentes`, `colabora` y `academias`), perfiles, copia e importación, chat, glosario, reto y racha, modo rápido, tarjeta de compartir | Superada (149 `assert`), sin errores de consola |
| `regresion` | «Atrás» del navegador, chat, nombres de perfil, accesibilidad, imágenes sin servicios externos | 55 de 55 |
| `avatares` | Combinaciones de avatar, candados por nivel, guardado, etiqueta «Nuevo», lienzo | 37 de 37 |
| `byte` | Erratas y jerga, falsos positivos, memoria, órdenes, ajustes por voz, sin perfil, transparencia | 62 de 62 |
| `herramientas_logica` | Detector de datos, instrucciones, bulos y repaso (lógica pura) | 78 de 78 |
| `herramientas_pantalla` | Pantalla de las 4 herramientas, portapapeles, inyección de HTML, tamaños y nombres accesibles | 52 de 52 |
| `transparencia` | Sin peticiones externas, privacidad, racha con descanso, aviso de salida, textos neutros, compartir | 60 de 60 |
| `comodidad` | «Texto cómodo», «Menos movimiento», órdenes de Byte, sin `localStorage`, maquetación | 29 de 29 |
| `escuchar` | Escuchar el temario con voces falsas que imitan Edge, Safari y Chrome (en Windows y en Mac): barras de las 14 misiones, texto leído, pausa y parada, velocidad, elección y selector de voz, entradas rotas, respaldo sin internet, voces que cargan tarde, parada automática, sin voz y adaptación desde 320 px hasta letra al 200 % | 80 de 80 |
| `examen` | Examen en la web (`examen.html` y `corregir.html`): que el alumnado no tiene las claves, guardado automático y cronómetro, entrega y archivo, validación de archivos malos y HTML inyectado, corrección automática del test, **que las sugerencias nunca cuentan sin confirmar**, qué sugiere en 16 respuestas de ejemplo, persistencia, CSV sin fórmulas peligrosas, impresión, adaptación a 5 tamaños (con letra al 200 %) y contraste en los dos temas; la agrupación por bloques (4 bloques, numeración del 1 al 20, formato y puntos de cada bloque, puntos por bloque en la corrección y en el CSV) y un solo examen al día, con el reloj atrasado | 91 de 91 |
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
| 3 | **65** asignaciones a `.innerHTML`. Tras revisarlas, las que llevan partes variables usan solo datos constantes del propio código (títulos de misión, nombres de etapa, texto de tarjetas) | **[Hecho]** (revisión con script y a mano; no es una prueba formal) | XSS si algún día se mezcla texto de la persona | Todo lo que escribe la persona (nombre, chat, herramientas) entra con `textContent` o `createTextNode`. Una prueba inyecta `<img onerror>` y `<script>` y comprueba que no se ejecutan |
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
| 18 | `corregir.html` contiene las respuestas correctas y las rúbricas | **[Hecho]** | Si se publica en una web, cualquiera (incluido el alumnado) podría verlas | Está en `.gitignore`; el README lo advierte; `examen.html` no las contiene y una prueba lo comprueba |
| 19 | Los archivos de entrega los crea el alumnado y llegan de fuera | **[Hecho]** | Datos mal formados, textos enormes, HTML o scripts | `validarEntrega()` reconstruye la entrega: formato y versión, longitudes máximas y valores válidos; todo se muestra con `textContent`; límite de 1 MB y de 200 entregas; probado con archivos malos e inyección |
| 20 | El resumen en CSV lleva nombres escritos por el alumnado | **[Hecho]** | Inyección de fórmulas en una hoja de cálculo (celdas que empiezan por `=`, `+`, `-` o `@`) | `neutralizarCelda()` antepone un apóstrofo y entrecomilla; probado |
| 21 | Las entregas y las correcciones se guardan en el navegador del docente | **[Hecho]** | Datos del alumnado en un ordenador compartido | Se avisa en la página; «Borrar todo» los elimina; no salen del navegador |
| 22 | El archivo de entrega no está firmado y el cronómetro es del navegador | **[Hecho]** | El alumnado podría editar su archivo o su reloj: no hay garantía de integridad | Sin mitigar: hacer el examen con supervisión; si se necesita integridad, hace falta un servidor o la entrega por una plataforma educativa |
| 23 | Las preguntas y las respuestas correctas de los exámenes de bloque están en el código de `index.html` | **[Hecho]** | Quien abra las herramientas del navegador puede verlas | Es una evaluación formativa para repasar, no un examen vigilado ni una certificación. Para una evaluación formal, el examen del docente (`examen.html` y `corregir.html`) |
| 24 | El bloqueo y el límite de un examen al día se pueden saltar en parte | **[Hecho]** | Con «desbloquear todo», editando el almacenamiento del navegador o adelantando la fecha del dispositivo se abren las etapas sin examen o se consigue un intento «extra» | **Atrasar la fecha no sirve:** el examen se considera hecho si el último fue hoy o en una fecha posterior, y una prueba lo comprueba (un día, un mes y cinco años). Adelantarla no se puede impedir sin servidor, pero no da ventaja (el intento extra gasta el día siguiente). El «desbloquear todo» es intencionado para docentes. Si el dispositivo tuvo la fecha mal al hacer un examen, el docente puede usar «desbloquear todo» |
| 25 | Los resultados de los exámenes guardados pueden venir alterados (importación o almacenamiento editado) | **[Hecho]** | Valores imposibles (mejor de 999) o campos que no son un objeto | `normalizarExamenes()` limita y descarta; probado |

---

## 12. Problemas y deuda técnica

Todos **[Hecho]** salvo que se indique.

1. **Sin herramientas de calidad:** no hay linter ni formateador para el JavaScript, ni flujo de CI (integración continua). Las pruebas hay que lanzarlas a mano.
2. **Ámbito global.** 344 funciones de primer nivel (más 39 anidadas) y 28 variables mutables globales en un solo script, sin módulos. Riesgo de colisión de nombres, y las pruebas dependen de acceder a ese ámbito con `page.evaluate`.
3. **Nombres heredados.** Las claves de `localStorage`, el archivo exportado (`chispa-ia-perfiles.json`) y alguna clase CSS siguen llamándose «chispa» (nombre anterior de la guía). Se mantienen por compatibilidad con datos ya guardados.
4. **Validación de nombres duplicada y distinta** entre `crearPerfilNuevo()` y `normalizarPerfil()` (ver la fila 5 de la sección 11).
5. **Pruebas con textos exactos y solo en Chromium**, y con dos estilos de comprobación (`prueba()` con resultado y `hallazgo()` con gravedad). Dos pruebas repiten utilidades de `comun.py`.
6. **Tamaño.** `index.html` pesa 958 KB (980.903 bytes, unos 240 KB comprimidos con gzip y 14.304 líneas) (todo en un archivo) y construye las 14 pantallas de misión al arrancar. No se ha vuelto a medir el rendimiento de la versión final: **No determinado**.
7. **Tipografías sin incluir.** Hasta que se suba la carpeta `tipografias/`, el navegador pide tres archivos que devuelven 404.
8. **Errores silenciosos** en el guardado (ver la fila 13 de la sección 11) y diálogos nativos (`window.confirm`).
9. **Convención de nombres** (decisión de diseño, no deuda): todos los identificadores del proyecto están en español. Se conservan en inglés solo los nombres que impone la plataforma (`addEventListener`, `textContent`, `type`, `files`…), los acrónimos (`html`, `svg`, `url`, `iso`) y las palabras ya aceptadas en castellano (`chat`, `spam`, `avatar`, `audio`, `vídeo`).
10. **Comentarios.** Las 383 funciones del programa y todas las de Python llevan comentario, y las líneas complejas (expresiones regulares, aritmética de bits, algoritmos) están explicadas. Como no hay una herramienta que lo exija, conviene vigilarlo en las revisiones.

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
| **Media** | Probar `examen.html` y `corregir.html` en Firefox, Safari y una tableta | Hoy solo hay Chromium |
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
9. ¿`corregir.html` se usará solo en el ordenador del docente, o se quiere protegerlo con una clave y publicarlo?
10. ¿Se mantienen los nombres heredados «chispa» o se migran las claves de almacenamiento?

---

## Apéndice A. Índice completo de funciones

Generado automáticamente a partir del código del `<script>` principal de `index.html` (344 funciones de primer nivel), agrupadas por sección. La descripción es el comentario que precede a la función en el código; «—» indica que no tiene comentario. **No incluye** funciones anidadas ni las del `<script>` de la cabecera (que aplica tema y ajustes de lectura antes de pintar).

### 1c. EXÁMENES DE BLOQUE: preguntas

| Función | Descripción |
|---|---|
| `preguntaDeTest(mision, enunciado, opciones, correcta, explicacion, imagen)` | Crea una pregunta de test. «correcta» es la posición de la respuesta buena dentro de «opciones» (al hacer el examen las opciones se barajan). «imagen» es la ruta de una de las ilustraciones de las misiones, si la pregunta se apoya en una. |
| `preguntaVerdaderoFalso(mision, enunciado, esVerdadero, explicacion)` | Crea una pregunta de verdadero o falso; «esVerdadero» dice si la afirmación es cierta |

### 2b. AVATARES: aspectos y piezas que se desbloquean al subir de nivel (en SVG y en lienzo)

| Función | Descripción |
|---|---|
| `buscarPieza(lista, identificador)` | Busca una pieza por su identificador dentro de una lista (cabezas, caras, colores o efectos); devuelve null si no existe. |
| `interpretarAvatar(valor)` | Convierte «cabeza.cara.color.efecto» en sus cuatro piezas; si algo no existe devuelve null |
| `resolverIdentificadorAvatar(valor)` | Un valor guardado puede ser un avatar actual, un personaje antiguo o un emoticono de una versión anterior |
| `nivelNecesarioDeAvatar(valor)` | Nivel mínimo para llevar un avatar: el de su pieza más difícil de conseguir |
| `nombreDeNivel(numero)` | Nombre del nivel (NPC, Aprendiz, Pro, Crack, Leyenda, Maestro, Sabio o Mito) a partir de su número, que se limita a los niveles que existen. |
| `figurasDeAvatar(identificador)` | Convierte un avatar en una lista de figuras sobre un cuadrado de 100 × 100 |
| `atributosDeFigura(figura)` | Construye los atributos SVG (relleno, trazo y opacidad) de una figura del avatar. |
| `figuraEnSvg(figura)` | Convierte una figura del avatar en su etiqueta SVG (rect, circle, ellipse, polygon o path). |
| `avatarSvg(identificador)` | Devuelve el avatar como código SVG (redondo, listo para meter en la página) |
| `figuraEnLienzo(contexto, figura)` | Dibuja una figura del avatar en un lienzo 2D: crea su trazado con Path2D y la rellena y/o la contornea. |
| `dibujarAvatarEnLienzo(contexto, identificador, x, y, tamano)` | Dibuja el mismo avatar en un lienzo (para la tarjeta de compartir) |

### 2. ESTADO, PERFILES GUARDADOS Y TEMA

| Función | Descripción |
|---|---|
| `generarIdentificador()` | Crea un identificador único para un perfil: una «p» seguida de la hora actual y de un número aleatorio, los dos en base 36. |
| `identificadorValido(texto)` | Comprueba que el identificador sea un texto de 1 a 40 caracteres con solo letras, números, guion o guion bajo. |
| `acotarEntero(valor, minimo, maximo)` | Convierte un valor en un número entero y lo limita al intervalo [mínimo, máximo]; si no es un número, cuenta como 0. |
| `normalizarRepaso(valor)` | El repaso guarda, por cada término del glosario, los aciertos seguidos, los fallos y el último día; todo lo demás se descarta |
| `fechaLocalIso(fecha)` | Fecha local en formato AAAA-MM-DD |
| `diaAnteriorIso()` | Devuelve la fecha de ayer con el formato AAAA-MM-DD (hora local). |
| `anteayerIso()` | Devuelve la fecha de anteayer con el formato AAAA-MM-DD (hora local). |
| `descansoDisponible(racha)` | Un día de descanso por semana: si se salta un solo día, la racha sigue; después hay que esperar 7 días para volver a usarlo |
| `rachaDeDias(perfil)` | Días seguidos jugando el reto del día (con un día de descanso por semana) |
| `retoDelDiaHecho()` | Indica si el perfil activo ya ha jugado hoy el reto del día. |
| `registrarRetoDelDia()` | Anota que hoy se ha jugado el reto del día y actualiza la racha: suma 1 si se jugó ayer (o anteayer, si el descanso está libre) y, si no, empieza de nuevo. |
| `normalizarExamenes(valor, completadas)` | Normaliza los resultados de los exámenes de bloque de un perfil: por etapa, si está aprobado, el mejor resultado, los intentos y si se aprobó «por herencia». Un perfil anterior a los exámenes (sin este dato) conserva lo que ya tenía: cada etapa que ya había completado cuenta como superada. A partir de ahí, los exámenes se exigen con normalidad. Un perfil nuevo empieza con el dato vacío (un objeto), así que no hereda nada. |
| `normalizarExamenEnCurso(valor)` | Normaliza el examen que se ha empezado y no se ha terminado: etapa, semilla (con ella se vuelven a sacar las mismas preguntas), respuestas elegidas hasta ahora, pregunta en la que se estaba y día en que se empezó. Si los datos no sirven, no hay examen a medias (null). |
| `normalizarActividadEnCurso(valor)` | Normaliza el avance a medias de una actividad (misión, ronda en la que iba, aciertos, semilla de barajado, fallos seguidos y día). Cualquier dato raro (tipo equivocado, fuera de rango, texto enorme o claves peligrosas) hace que no haya avance guardado (null). |
| `normalizarPerfil(datos)` | Convierte unos datos cualquiera (guardados o importados) en un perfil válido, o null si no sirven |
| `convertirPerfilAntiguo(datos, correspondencia)` | Pasa un perfil de una versión antigua a la actual. «correspondencia» dice dónde va cada misión antigua |
| `cargarProgreso()` | Lee los perfiles guardados (si el navegador no lo permite, se juega igualmente sin guardar) |
| `motivoDeNombreNoValido(nombre)` | Escudo de privacidad: devuelve el motivo por el que un nombre de perfil no vale (apellidos, números largos, correos o símbolos raros) o '' si vale. Lo usan la creación de perfiles y la importación de archivos, para que ningún camino se salte las mismas reglas. |
| `limpiarNombreImportado(nombre)` | Nombre que llega de un archivo importado: si no cumple las reglas del escudo de privacidad, se sustituye por «Jugador». |
| `guardarProgreso()` | Guarda todo el estado (perfiles y ajustes) en localStorage; si el navegador no lo permite, el juego sigue funcionando sin guardar. |
| `temaActual()` | Devuelve el tema que está aplicado en la página: «claro» u «oscuro». |
| `aplicarTema(tema, guardar)` | Aplica el tema «claro» u «oscuro»: cambia el atributo de la página, el color de la barra del navegador y el texto accesible del botón, y lo guarda si se indica. |
| `alternarTema()` | Cambia del tema claro al oscuro (y al revés) y lo guarda. |
| `totalEstrellasDe(perfil)` | Suma las estrellas de todas las misiones de un perfil. |
| `totalEstrellasGanadas()` | Estrellas totales del perfil activo (0 si todavía no hay ninguno elegido). |
| `cantidadMisionesCompletadas()` | Número de misiones que ha completado el perfil activo. |
| `etapaCompletada(numeroEtapa)` | Indica si el perfil activo ha completado todas las misiones de una etapa. |
| `registroDeExamen(numeroEtapa)` | Resultado del examen de una etapa en el perfil activo: { aprobado, mejor, intentos, heredado } |
| `examenAprobado(numeroEtapa)` | Indica si el perfil activo ha aprobado el examen de una etapa |
| `examenHechoHoy(numeroEtapa)` | Indica si el examen de una etapa ya está hecho por hoy: se empezó hoy o en una fecha POSTERIOR. Solo se puede hacer una vez al día, aunque se salga sin terminarlo o ya esté aprobado. Se compara con «igual o posterior» y no solo con «igual» para que atrasar el reloj del dispositivo no reabra el examen. |
| `examenCerradoPorReloj(numeroEtapa)` | Indica si el examen está cerrado porque el reloj del dispositivo va por detrás de la fecha del último examen (es decir, se ha atrasado la fecha) |
| `fechaLegible(fechaIso)` | Fecha legible (día/mes/año) a partir de una fecha AAAA-MM-DD |
| `registrarActividadEnCurso(avance)` | Avance a medias de la actividad de una misión: se guarda en el perfil al pasar de ronda y se borra al terminar la actividad. Si es de un día anterior ya no se retoma (se borra). Solo se guarda un avance a la vez. |
| `leerActividadEnCurso(numeroMision)` | — |
| `borrarActividadEnCurso()` | — |
| `examenEnCursoDeHoy()` | Examen empezado hoy y todavía sin terminar (null si no hay). Si es de un día anterior ya no se puede retomar: ese intento se dio por usado y se borra. Un examen con fecha posterior a la de hoy (por haber atrasado el reloj) se sigue pudiendo retomar, pero no sirve para empezar otro. |
| `examenDisponible(numeroEtapa)` | El examen de una etapa se puede hacer cuando se han completado todas sus misiones |
| `bloqueSuperado(numeroEtapa)` | Una etapa está superada cuando se han completado sus misiones y se ha aprobado su examen. Con el ajuste de desbloquear todo (para docentes), el examen no se exige. |
| `etapaDesbloqueada(numeroEtapa)` | La etapa 1 siempre está abierta. Las etapas 2 a 4 se abren una tras otra, al superar la anterior (completar sus misiones y aprobar su examen). De la etapa 5 en adelante (agentes y bloques de academias) cada etapa es independiente: todas se abren al superar la etapa 4, en cualquier orden. Si una etapa ya tiene misiones completadas (por ejemplo, tras migrar datos antiguos), también se considera abierta. |
| `misionDesbloqueada(numeroMision)` | Una misión está desbloqueada cuando lo está su etapa. |
| `diplomaDisponible()` | El diploma se consigue al superar la primera etapa: completar sus misiones y aprobar su examen |
| `nivelDelJugador(estrellas)` | Nivel del jugador (NPC, Aprendiz, Pro, Crack, Leyenda, Maestro, Sabio o Mito) según sus estrellas |
| `rutaRecomendada()` | Ruta recomendada (sin cambiar los números de las misiones ni los perfiles guardados): las etapas 1 a 4 en su orden (con la misión 11 antes que la 10); después, cómo escribe un modelo (38), dónde falla (19) y las de seguridad (40 y 41); luego agentes (etapa 5), práctica (etapas 6 a 9), evaluar (13 y 14) y, al final, la ampliación técnica (10 a 12). Lo que no esté en la lista se añade al final. |
| `siguienteMisionPendiente()` | Primera misión desbloqueada que todavía no se ha completado, siguiendo la ruta recomendada (para el botón «Continuar») |
| `siguientePasoPendiente()` | Siguiente cosa que le toca hacer al perfil activo: la primera misión desbloqueada sin completar o, si no hay ninguna, el examen de la primera etapa completada que todavía no ha aprobado. Devuelve { tipo: 'mision', mision }, { tipo: 'examen', etapa }, { tipo: 'espera', etapa } (si el examen ya se ha hecho hoy y hay que esperar a mañana) o null si no queda nada. |
| `textoEstrellas(cantidad)` | Devuelve las estrellas como texto; por ejemplo, «★★☆» para 2 de 3. |
| `calcularEstrellas(aciertos, total)` | Estrellas según los aciertos a la primera: siempre 1 por completar, 2 si hay al menos la mitad, 3 si son todos |
| `calcularEstrellasPorIntentos(intentos)` | Estrellas según los intentos necesarios para acertar una pregunta |
| `actualizarMarcadores()` | Actualiza barra de progreso superior y contador de estrellas |
| `completarMision(numeroMision, estrellas)` | Guarda el resultado de una misión (nunca se pierden estrellas al repetir) |

### 3. ASISTENTE BYTE: orbe con una chispa, mensajes y reacciones

| Función | Descripción |
|---|---|
| `prefiereMenosMovimiento()` | Indica si hay que evitar el movimiento: lo pide el ajuste «Menos movimiento» o el sistema operativo (prefers-reduced-motion). |
| `ponerEstadoGuia(nombreEstado)` | El estado del orbe (contento, pensando, sorprendido, triste o celebrando) cambia su animación |
| `ocultarGloboGuia()` | Oculta el globo de mensajes de la guía y cancela su temporizador. |
| `programarOcultarGuia()` | El globo se esconde solo a los pocos segundos, para no tapar la actividad |
| `decirGuia(texto, nombreEstado)` | La guía dice algo: cambia el estado del orbe, lo apunta en el chat y, si el chat está cerrado, enseña un globo |
| `elegirAlAzar(lista)` | Devuelve un elemento al azar de una lista. |
| `reaccionarARespuesta(acerto, numeroMision)` | Reacción de la guía tras cada respuesta, con avisos cuando hay racha de aciertos |
| `lanzarConfeti(cantidad)` | Lluvia de confeti para celebrar (no se muestra si la persona prefiere menos movimiento) |
| `sustituirDatosEnFrase(texto, datos)` | Sustituye marcas como {n} o {estrellas} por los datos que se pasen |
| `elegirValorDeFrase(valor)` | Una frase puede ser un texto o una lista de variantes; si es una lista, elige una al azar. |
| `frase(clave, datos)` | Frase del sistema (bienvenida, etapas, ajustes, chat…) |
| `fraseMision(numeroMision, tipo, datos)` | Frase propia de una misión (entrada, acierto, fallo…) |
| `obtenerContextoAudio()` | Crea (la primera vez) y devuelve el contexto de Web Audio; devuelve null si el navegador no lo admite. |
| `tocarNota(frecuencia, inicio, duracion, tipoOnda, volumen)` | Toca una nota corta sintetizada con Web Audio (frecuencia, momento de inicio, duración, tipo de onda y volumen). |
| `sonar(tipo)` | Reproduce el sonido de acierto o de fallo, solo si el perfil activo tiene activado el sonido. |
| `vibrar(patron)` | Hace vibrar el dispositivo con el patrón dado, solo si el perfil tiene activada la vibración y el navegador la permite. |
| `hablarGuia(texto)` | Lectura en voz alta de los mensajes (opcional) |

### 4. PERFILES Y NAVEGACIÓN ENTRE VISTAS

| Función | Descripción |
|---|---|
| `mostrarAviso(identificadorElemento, texto, esBueno)` | Muestra un aviso en el elemento indicado: de color «bien» si esBueno es verdadero y de color «mal» si no. |
| `limpiarAviso(identificadorElemento)` | Borra el aviso del elemento indicado. |
| `prepararAvatares()` | Prepara el editor de avatar del formulario de crear perfil (al empezar solo están las piezas del nivel 1) |
| `actualizarAvatarEncabezado()` | Muestra u oculta el botón redondo de la cabecera con el avatar de quien juega |
| `pintarPerfiles()` | Dibuja las tarjetas de los perfiles guardados |
| `crearPerfilNuevo()` | Valida el nombre del perfil (sin apellidos, sin números largos ni correos, sin repetir y respetando el máximo de perfiles) y lo crea. |
| `seleccionarPerfil(identificador)` | Activa el perfil elegido y lleva a la pantalla del mapa. |
| `borrarPerfil(identificador)` | Pide confirmación y borra un perfil. |
| `borrarTodosLosPerfiles()` | Pide confirmación y borra todos los perfiles de este dispositivo. |
| `exportarPerfiles()` | Descarga todos los perfiles en un archivo, para llevarlos a otro dispositivo |
| `importarPerfiles(archivo)` | Lee un archivo de copia y lo une a los perfiles que ya hay (se conservan las mejores estrellas) |
| `empujarHistorial(identificador)` | Añade al historial del navegador la pantalla a la que se va, para que el botón «atrás» vuelva a la anterior. |
| `alVolverAtras(evento)` | Gestiona el botón «atrás» del navegador: con una ventana o el chat abiertos solo los cierra; si no, vuelve a la pantalla anterior, y solo se sale de la web desde la primera pantalla. |
| `mostrarVista(identificador)` | Muestra una pantalla y oculta las demás; si no hay perfil elegido, solo se puede ver la de perfiles. |
| `irAPerfiles()` | Vuelve a la pantalla de elegir perfil, sin ningún perfil activo. |
| `irAMision(numero)` | Abre una misión: reinicia su actividad y la guía da su consejo; si está bloqueada, vuelve al mapa. |
| `irAlMapa()` | Abre el mapa de misiones y lo vuelve a pintar. |
| `irAlDiploma()` | Abre el diploma si la etapa 1 está completada; si no, vuelve al mapa. |
| `crearTarjetaMision(mision, desbloqueada)` | Crea la tarjeta de una misión para el mapa |
| `pintarHeroe()` | Tarjeta de arriba del mapa: saludo, nivel del jugador y botón para continuar |
| `pintarMapa()` | — |
| `pintarRecursos()` | Pinta los recursos externos de cada misión (los enlaces de listaRecursos) en los contenedores marcados con data-recursos. |
| `actualizarAvisoConexion()` | Muestra el aviso de «sin conexión» solo cuando falta internet |

### 4b. EDITOR DE AVATAR: aspectos con rareza y piezas que se desbloquean al subir de nivel

| Función | Descripción |
|---|---|
| `construirEditorAvatar(contenedor, valorInicial, nivel, alCambiar, abrirPiezas)` | Construye el editor dentro de «contenedor». «nivel» es el nivel de quien juega (1 a 5): lo que pide un nivel más alto sale con candado. «alCambiar» recibe el avatar nuevo cada vez que se elige algo. |
| `nivelActualDelJugador()` | Nivel del perfil activo, como número de 1 a 5. |
| `abrirEditorAvatar()` | Abre la ventana «Tu avatar» con el avatar guardado, marca como vistas las piezas del nivel y quita la etiqueta «Nuevo». |
| `guardarAvatar()` | Guarda el avatar elegido en el perfil, actualiza la cabecera y la tarjeta de jugador, cierra la ventana y lo celebra. |

### 5. PIEZAS REUTILIZABLES: botones de navegación y panel final

| Función | Descripción |
|---|---|
| `crearBotonesDeNavegacion(numeroMision)` | Crea los botones «Volver al mapa», «Ver mi diploma», «Hacer el examen del bloque» (si toca) y «Siguiente misión» |
| `pintarPanelFinal(contenedor, datos)` | Panel de fin de misión |

### 6. MOTOR 1: JUEGO DE TARJETAS (misiones 1, 4, 5, 8 y 11)

| Función | Descripción |
|---|---|
| `pintarMiniPregunta(contenedor)` | Prueba rápida de las lecciones (dentro de «Quiero saber más»). Se pinta al abrir el desplegable. Es práctica: no da estrellas ni desbloquea nada. |
| `pintarRetoAplicado(contenedor)` | Reto aplicado opcional (dentro de «Quiero saber más»): se escribe un texto y se revisa con una lista. La web no lee lo que escribes (la revisión la haces tú), no da estrellas y no se guarda. |
| `crearJuegoDeTarjetas(configuracion)` | Motor del juego de tarjetas (misiones 1, 4, 5, 8 y 11): muestra una tarjeta cada vez y la persona elige su categoría. Cada misión aporta su configuración (tarjetas, opciones, textos y los ganchos alResponder y alTerminar). Devuelve { reiniciar }. |
| `crearZonaAprendizaje(etiqueta)` | Barra de aprendizaje que sube de 0 % a 100 % (misiones 1 y 5) |
| `actualizarZonaAprendizaje(informacion)` | Misión 1: llena un poco más la barra de aprendizaje de Byte cada vez que se acierta una tarjeta. |
| `dibujarSemaforo(luces)` | Dibujo vectorial (SVG) del semáforo, con 2 o 3 luces según la misión |
| `encenderLuzSemaforo(informacion)` | Misión 4: enciende la luz del semáforo que corresponde a la respuesta. |

### 7. MOTOR 2: RONDAS DE ELECCIÓN (misiones 3, 7, 10, 12 y 14)

| Función | Descripción |
|---|---|
| `crearJuegoDeElecciones(configuracion)` | Motor de rondas de elección (misiones 3, 7, 10, 12 y 14): en cada ronda hay varias opciones (A, B, C, D) y una es la correcta. Devuelve { reiniciar }. |

### 8. MOTOR 3: TALLER DE INSTRUCCIONES (misiones 2 y 6)

| Función | Descripción |
|---|---|
| `crearTallerDeInstrucciones(configuracion)` | Motor del taller de instrucciones (misiones 2 y 6): se elige una opción en cada grupo y, al crear, se ve el resultado de esa instrucción. Devuelve { reiniciar }. |
| `pintarResultadoPersonajes(seleccion, zona)` | Misión 2: dibuja el resultado de la instrucción «personaje + acción + estilo»: una escena en SVG con su descripción. |
| `pintarVagoPersonajes(zona)` | Misión 2: muestra qué pasa con una instrucción vaga: Byte no sabe qué dibujar. |
| `textoInstruccionRespuesta(seleccion)` | Misión 6: compone el texto de la instrucción «rol + nivel + formato», con marcas entre corchetes en lo que falta por elegir. |
| `construirRespuesta(rol, nivel, formato)` | Misión 6: construye la explicación de la fotosíntesis según el rol, el nivel y el formato elegidos. |
| `pintarResultadoRespuesta(seleccion, zona)` | Misión 6: pinta la conversación con la instrucción elegida y la respuesta de Byte. |
| `pintarVagoRespuesta(zona)` | Misión 6: muestra la respuesta de Byte a una instrucción vaga. |

### 9. MOTOR 4: SESGOS (misión 9)

| Función | Descripción |
|---|---|
| `reiniciarMision9()` | Misión 9 (sesgos): borra los conjuntos probados y los intentos, y vuelve a pintar la actividad. |
| `pintarBotonesDeConjuntos()` | Misión 9: pinta los botones de los conjuntos de entrenamiento y marca los ya probados. |
| `entrenarConConjunto(conjunto)` | Misión 9: entrena con el conjunto elegido, lo anota como probado y muestra el resultado. |
| `pintarResultadoSesgo(conjunto)` | Misión 9: pinta, hablante por hablante, si el asistente de voz lo reconoce con el conjunto elegido. |
| `pintarPreguntaSesgo()` | Misión 9: pinta la pregunta final sobre qué necesita una IA para tratar bien a todo el mundo. |
| `responderPreguntaSesgo(opcion, posicion, boton)` | Misión 9: comprueba la respuesta a la pregunta final; cada intento cuenta para las estrellas. |
| `terminarMision9()` | Misión 9: calcula las estrellas según los intentos necesarios, completa la misión y muestra el panel final. |

### 10. MAPA DE LAS IA (misión 10): guía con filtros por categoría

| Función | Descripción |
|---|---|
| `pintarMapaIA()` | Misión 10: pinta la guía de herramientas de IA, con filtros por categoría y por edad y la fecha de revisión. |

### 10b. MOTOR 5: CAZA DE ERRORES EN IMÁGENES (misión 13)

| Función | Descripción |
|---|---|
| `crearJuegoDeCaza(configuracion)` | Motor de caza de errores en imágenes (misión 13): en cada escena hay que tocar las zonas con fallos propios de una imagen creada con IA. Devuelve { reiniciar }. |
| `crearLaboratorio(configuracion)` | Motor de laboratorio (misiones 24, 31, 34 y 36): la persona elige qué probar, ve el resultado de cada prueba (simulado y escrito a mano) y, cuando ha probado al menos «minimoPruebas» opciones distintas, saca una conclusión eligiendo entre varias. Devuelve { reiniciar }. Las estrellas dependen de los intentos que necesita para dar con la conclusión correcta (3, 2 o 1). |

### 11. CONSTRUCCIÓN DE LAS VISTAS DE LAS MISIONES Y REGISTRO DE ACTIVIDADES

| Función | Descripción |
|---|---|
| `construirVistaMision(mision)` | Crea la pantalla de una misión a partir de sus datos |
| `construirVistasDeMision()` | Crea en la página la pantalla de cada una de las misiones. |
| `registrarActividades()` | Crea las pantallas de las misiones y registra cada actividad. Se vuelve a llamar si cambia el nombre de la guía. |
| `reconstruirActividades()` | Borra y vuelve a crear las pantallas y actividades (hace falta al cambiar el nombre de la guía) |

### 5b. EXÁMENES DE BLOQUE: preparar el intento, hacerlo y ver el resultado

| Función | Descripción |
|---|---|
| `nodoDeExamen(etiqueta, clase, texto)` | Crea un elemento con una clase y un texto. El texto se pone con textContent, así que nunca se interpreta como HTML. |
| `botonDeExamen(texto, clase, accion, datos)` | Crea un botón de la web que se maneja con data-accion (el manejador de clics de js_eventos.js lo atiende) |
| `textoParaAprobar()` | Lo que hay que conseguir para aprobar, dicho en una frase: «acertar las 8 preguntas» o, si se exigiera menos, «aprobar con 6 de 8 aciertos» |
| `descripcionDeImagenDeExamen(ruta)` | Descripción para lectores de pantalla de la imagen de una pregunta: la de la misión que usa esa imagen |
| `prepararIntentoDeExamen(numeroEtapa, semilla)` | Prepara las preguntas de un intento: de cada misión de la etapa se eligen al azar las preguntas que le tocan (hasta sumar PREGUNTAS_POR_EXAMEN) y las opciones de cada pregunta de test se barajan. Con la misma semilla sale siempre el mismo intento; en el juego la semilla cambia en cada intento. |
| `respuestaDeExamenCorrecta(item)` | Indica si la respuesta elegida en una pregunta del intento es la correcta |
| `reconstruirExamenEnCurso(datos)` | Vuelve a montar el examen que se ha empezado (con la misma semilla salen las mismas preguntas y las mismas opciones) y le pone las respuestas ya elegidas |
| `guardarExamenEnCurso()` | Guarda en el perfil cómo va el examen (respuestas elegidas y pregunta actual) para poder retomarlo si se sale o se recarga la página |
| `abrirExamenDeBloque(numeroEtapa, semilla)` | Abre el examen de una etapa. Solo se puede si se han completado sus misiones y solo se puede hacer una vez al día: si hoy ya se ha empezado y se terminó, no se abre; si está a medias, se retoma el mismo. La semilla es opcional (solo la usan las pruebas). |
| `pintarExamenDeBloque()` | Pinta la pantalla del examen: el título y, según el momento, la pregunta actual o el resultado |
| `pintarPreguntaDeExamen(contenedor)` | Pinta la pregunta actual: el progreso, el enunciado (con su imagen si la tiene), las opciones y los botones para moverse |
| `elegirRespuestaDeExamen(posicionOpcion)` | Anota la opción que ha elegido la persona en la pregunta actual y activa el botón de seguir |
| `moverEnExamen(paso)` | Pasa a la pregunta anterior (-1) o a la siguiente (1) y lleva el foco al enunciado |
| `avanzarEnExamen()` | «Siguiente»: pasa a la pregunta siguiente o, si era la última y están todas contestadas, termina el examen |
| `registrarResultadoDeExamen(numeroEtapa, aciertos)` | Guarda el resultado del intento en el perfil: se queda el mejor resultado, se anota el último y, si se llega al mínimo, el examen queda aprobado. El intento ya se contó al empezarlo. Devuelve si este intento aprueba y si es la primera vez que se aprueba (que es cuando se abre la etapa siguiente). |
| `terminarExamenDeBloque()` | Termina el intento: cuenta los aciertos, guarda el resultado, muestra la pantalla de resultado y Byte lo celebra o anima |
| `textoDeLaRespuestaCorrecta(item)` | Texto de la respuesta correcta de una pregunta del intento |
| `pintarResultadoDeExamen(contenedor)` | Pinta el resultado: la nota, si se ha aprobado o no, qué se ha fallado (con la explicación y botones para repasar esa misión) y qué hacer ahora |
| `salirDelExamen()` | Sale del examen y vuelve al mapa. El examen queda guardado: se puede retomar hoy, pero no empezar otro (solo hay un intento al día). |
| `crearTarjetaDeExamen(etapa)` | Crea la tarjeta del examen de una etapa para el mapa: dice si se puede hacer, qué hay que conseguir y cómo va el perfil |

### 12. DIPLOMA FINAL

| Función | Descripción |
|---|---|
| `unirLista(lista)` | Une una lista en una frase: «a, b y c» |
| `pintarDiploma()` | Rellena el diploma: nombre, medalla (oro, plata o bronce según la proporción de estrellas), logros de las etapas completadas y nivel alcanzado. |
| `actualizarNombreDiploma()` | Pone en el diploma el nombre elegido para el diploma o, si no hay, el del perfil; y si no hay ninguno, un texto genérico. |
| `borrarProgreso()` | Borra las estrellas del perfil que está jugando (el perfil se conserva) |

### 13. AJUSTES DE LA GUÍA, RETO DEL DÍA, MODO RÁPIDO Y TARJETA PARA COMPARTIR

| Función | Descripción |
|---|---|
| `abrirDialogo(identificador)` | Abre en modo modal la ventana emergente (<dialog>) con ese identificador. |
| `cerrarDialogo(identificador)` | Cierra la ventana emergente (<dialog>) con ese identificador. |
| `abrirAjustes()` | Abre los ajustes: carga en las casillas los valores actuales (y desactiva vibración o voz si el dispositivo no las admite) y muestra la ventana. |
| `guardarAjustes()` | Guarda en el perfil el sonido, la vibración y la voz, y en el dispositivo el texto cómodo y el movimiento reducido; cierra la ventana y lo confirma. |
| `semillaDeFecha(texto)` | Convierte un texto (la fecha del día) en un número entero con el algoritmo de resumen FNV-1a de 32 bits; sirve de semilla del reto del día. |
| `crearGeneradorAleatorio(semilla)` | Crea un generador de números pseudoaleatorios (algoritmo Mulberry32) que da siempre la misma secuencia para la misma semilla. |
| `mezclarConSemilla(lista, aleatorio)` | Devuelve una copia de la lista desordenada con el método de Fisher-Yates, usando el generador aleatorio que se le pase. |
| `construirMazoMixto(incluirTresOpciones)` | Junta las tarjetas de varias misiones; cada una lleva sus propias opciones de respuesta |
| `pintarZonaHoy()` | Pinta la zona «Hoy» del mapa: tarjetas del reto del día, del modo rápido y de las herramientas de Byte. |
| `irAlReto()` | Abre el reto del día: 5 tarjetas que son las mismas para todo el mundo el mismo día (se eligen con la fecha como semilla). |
| `terminarReto(informacion)` | Cierra el reto: anota el día en la racha y muestra el panel final con los días seguidos. |
| `detenerMinijuegoRapido()` | Para el temporizador del modo rápido, si está en marcha. |
| `irAlRapido()` | Abre la pantalla del modo rápido. |
| `pintarInicioRapido()` | Pinta la pantalla de inicio del modo rápido, con el récord y el botón para empezar. |
| `empezarRapido(sinTiempo)` | Empieza una partida del modo rápido: baraja las tarjetas y pone en marcha la cuenta atrás de DURACION_RAPIDO segundos. |
| `trazarRectanguloRedondeado(contexto, x, y, ancho, alto, radio)` | Dibuja un rectángulo con las esquinas redondeadas |
| `dibujarTarjetaCompartir(contexto, incluirApodo)` | Dibuja en un lienzo de 1080 × 1350 la tarjeta de progreso (avatar, nivel, estrellas, racha y logros); el apodo solo se incluye si se pide. |
| `redibujarTarjetaCompartir()` | Vuelve a dibujar la tarjeta de compartir con lo que marque la casilla del apodo. |
| `puedeCompartirArchivos()` | Comprueba si el navegador permite compartir archivos con Web Share (probando con un archivo de ejemplo). |
| `abrirCompartir()` | Abre la ventana de compartir: apodo desmarcado, tarjeta dibujada y botón de compartir visible solo si el navegador puede compartir archivos. |
| `descargarTarjeta()` | Convierte el lienzo en una imagen PNG y la descarga. |
| `compartirTarjeta()` | Comparte la imagen de la tarjeta con el menú de compartir del dispositivo. |

### 14. CHAT CON LA GUÍA (robot de reglas) Y GLOSARIO

| Función | Descripción |
|---|---|
| `normalizarTexto(texto)` | Quita mayúsculas, tildes y signos para poder comparar textos |
| `contieneRaices(textoNormalizado, lista)` | ¿Aparece alguna de estas raíces (trozos de palabra) en el texto? |
| `crearEnlacesDeAyuda()` | Crea el bloque de enlaces de ayuda con elementos del DOM (sin innerHTML) |
| `anadirMensajeChat(autor, texto, regla)` | «regla» (opcional) son los datos de cómo decidió Byte; con ellos aparece el botón «¿Por qué has dicho eso?» |
| `responderEnChat(texto, estado, despuesDeResponder, regla)` | Respuesta de Byte dentro del chat, con «escribiendo…» antes (si no hay movimiento reducido) |
| `pintarSugerenciasChat()` | Crea los botones de sugerencia que hay bajo el chat; cada uno envía una pregunta ya escrita. |
| `reiniciarChat()` | Vacía el chat y borra lo que Byte recordaba (se usa al cambiar de perfil). |
| `abrirChat()` | Abre el panel del chat: lo muestra, oculta el globo, pone el saludo si está vacío y lleva el foco al campo de texto. |
| `cerrarChat(devolverFoco)` | Cierra el panel del chat y, salvo que se indique lo contrario, devuelve el foco al orbe. |
| `alternarChat()` | Abre el chat si está cerrado y lo cierra si está abierto. |
| `enviarPregunta(textoVisible, preguntaInterna)` | Envía una pregunta a Byte: la muestra como mensaje de la persona, obtiene la respuesta con las reglas y la publica en el chat. |
| `textoDeUnNodo(nodo)` | Texto de un nodo leyendo cada fragmento por separado y uniéndolos con un espacio. Así lo que va en negrita no queda pegado a lo que le sigue («personales» y «Tu» no se convierten en «personalestu», que no se encontraría como palabra). |
| `textoDeLaMision(numero)` | Texto de la página de una misión, ya normalizado (minúsculas, sin tildes y sin signos) y rodeado de espacios para buscar palabras completas. Se leen el título, la teoría (sin el botón del glosario ni los enlaces a otras webs) y el título y la explicación de la actividad. |
| `terminosDeLaMision(numero)` | Términos del glosario que aparecen en la página de una misión: se busca su nombre (antes y dentro del paréntesis) y cada uno de sus alias como palabras completas |
| `pintarGlosario(filtro)` | Pinta la lista del glosario filtrada por lo escrito (sin distinguir tildes ni mayúsculas) y ordenada por término. |
| `abrirGlosario(termino, mision)` | Abre la ventana del glosario con el buscador ya relleno con un término (o vacío). Con el número de una misión, solo se ven los términos que aparecen en su página. |
| `verGlosarioCompleto()` | Pasa del glosario de una misión al glosario completo, conservando lo que se haya escrito en el buscador |

### 14b. CEREBRO DE BYTE: una lista de reglas que se prueban por orden

| Función | Descripción |
|---|---|
| `coincidenciasDePatrones(c, patrones)` | Devuelve el texto que ha encontrado cada patrón (lista vacía si ninguno encaja) |
| `normalizarPregunta(texto)` | Pasa el mensaje a minúsculas sin tildes, quita letras repetidas («holaaaa») y desabrevia («q es» → «que es») |
| `distanciaEntrePalabras(a, b)` | Distancia de edición con intercambio de letras contiguas («chatgtp» está a 1 de «chatgpt») |
| `palabraParecida(palabra, objetivo)` | ¿Se parece esta palabra a la que busco? Solo con palabras largas, la misma primera letra y 1 o 2 erratas |
| `contieneExacto(textoNormalizado, alias)` | Indica si el alias aparece en el texto como palabra o frase completa (rodeado de espacios), sin tolerar erratas. |
| `buscarCoincidenciaDeAlias(textoNormalizado, alias)` | Devuelve cómo ha encontrado el alias («prompt» o «promt ≈ prompt») o null si no está |
| `buscarPorAlias(textoNormalizado, elementos)` | Para cada elemento se toma su mejor alias: si alguno aparece tal cual, ese; si no, el que aparece con una errata. Entre elementos gana el alias más largo (a igualdad, el exacto sobre el que tiene errata). |
| `buscarTerminoDelGlosario(textoNormalizado)` | Busca en el glosario el término que menciona el texto, tolerando erratas; devuelve { elemento, coincidencia } o null. |
| `buscarHerramienta(textoNormalizado)` | Busca la herramienta de IA que menciona el texto, tolerando erratas; devuelve { elemento, coincidencia } o null. |
| `memoriaViva()` | La memoria de la conversación dura 3 turnos: devuelve true mientras no hayan pasado más. |
| `olvidarMemoriaByte()` | Borra lo que Byte recordaba (el último término y la última herramienta). |
| `recordarContexto(resultado)` | Actualiza la memoria tras cada respuesta: cuenta el turno y, si la respuesta fija un término o una herramienta, los recuerda y reinicia el contador. |
| `verboDeOrden(c)` | Devuelve el verbo de orden que aparece en la pregunta («abre», «llévame», «pon»…) o null si no hay ninguno. |
| `esPreguntaDeInformacion(c)` | Indica si la pregunta pide información («qué es…», «para qué sirve…»), para no confundirla con una orden. |
| `numeroDeMision(c)` | Extrae de la pregunta el número de «misión N»; devuelve 0 si no aparece. |
| `numeroDeEtapa(c)` | Extrae de la pregunta el número de «etapa N»; devuelve 0 si no aparece. |
| `lanzarAccion(accion)` | La acción se hace un instante después de contestar, para que se lea la respuesta antes de cerrar el chat |
| `respuestaDeAbrirExamen(numeroEtapa)` | Prepara la respuesta de Byte para llevar al examen de una etapa: explica si falta perfil o si todavía no se puede hacer; si no, programa la acción de abrirlo. |
| `respuestaDeIrAMision(numero)` | Prepara la respuesta de Byte para llevar a una misión: explica si falta perfil, si no existe o si está bloqueada; si no, programa la acción de abrirla. |
| `quiereApagar(c)` | Indica si la orden pide desactivar algo («desactiva», «apaga», «quita», «sin»…). |
| `quiereEncender(c)` | Indica si la orden pide activar algo («activa», «enciende», «pon», «quiero»…). |
| `respuestaDeAjuste(c, ajuste)` | Prepara la respuesta y la acción de cambiar un ajuste (tema, sonido, vibración, voz, texto cómodo o menos movimiento) según lo que pida la orden. |
| `respuestaDeHerramientas(textoNormalizado)` | Recomienda herramientas de IA según lo que la persona quiere hacer (código, imágenes, vídeo, audio, estudio o conversar). |
| `respuestaDeProgreso()` | Compone el resumen de progreso del chat: estrellas, nivel, misiones completadas y racha. |
| `textoDeTermino(entrada, facil)` | Da formato al texto de un término del glosario: definición con ejemplo o, si se pide, su versión más fácil. |
| `regla(id, descripcion, detectar, responder)` | — |
| `respuestaFija(clave, estado)` | Crea una función de respuesta que siempre contesta con la misma frase (una clave de frasesDeByte) y el estado de ánimo indicado. |
| `crearContextoDePregunta(pregunta)` | Prepara lo que las reglas necesitan saber de la pregunta |
| `elegirRespuesta(pregunta)` | Prueba las reglas por orden y devuelve la primera que encaja, con los datos para explicar por qué |
| `explicarRegla(datos)` | Explica con palabras sencillas cómo ha decidido Byte (para el botón «¿Por qué has dicho eso?») |

### 14c. HERRAMIENTAS DE BYTE (lógica): datos personales, prompts, bulos y repaso

| Función | Descripción |
|---|---|
| `pareceTarjeta(texto)` | Comprueba con el algoritmo de Luhn que una cifra larga puede ser una tarjeta |
| `pareceIp(texto, completo, inicio)` | Una IP tiene cuatro números hasta 255; «versión 1.2.3.4» se parece, pero no es una IP |
| `detectarDatosPersonales(texto)` | Devuelve los datos personales que encuentra: [{ tipo, inicio, fin, texto }], sin solaparse y en orden |
| `crearVersionSegura(texto, datos)` | Cambia cada dato por una marca como [CORREO], de atrás hacia delante para no descolocar las posiciones |
| `construirInstruccionMejorada(textoOriginal, cumple)` | Completa una instrucción con lo que le falta (papel, público, formato y tono), dejando marcas entre corchetes para que la persona las cambie. |
| `analizarInstruccion(texto)` | Puntúa un prompt de 0 a 5 y dice qué le falta |
| `buscarSenalesDeBulo(texto)` | Devuelve las señales de alarma que encuentra en el texto |
| `valorarBulo(respuestas, senalesDelTexto)` | Convierte las respuestas (si / no / no-se / na) y las señales del texto en un semáforo |
| `simularAgente(config)` | Devuelve los pasos de la misión simulada de un agente de estudio (preparar un repaso de los seres vivos). «config» trae: personalidad ('amable', 'directa' o 'humor'), instrucciones ('preguntas', 'pistas' o 'solucion'), memoria ('ninguna', 'tarea' o 'todo'), herramientas (lista con 'biblioteca', 'calendario', 'correo' o 'borrar') y limites (lista con 'permiso', 'datos' o 'parar'). No hay ninguna IA: es un guion que enseña qué cambia con cada decisión. Cada paso lleva «riesgo» si ahí hay algo que vigilar. |
| `valorarDuelo(duelo, eleccion, marcadas)` | Valora lo que ha hecho el alumno en un reto: qué respuesta ha elegido como mejor y qué afirmaciones ha marcado como «a comprobar» (por posición). |
| `identificadorDeTermino(entrada)` | Identificador estable de un término del glosario (su nombre sin tildes ni signos y con guiones); es la clave del repaso guardado. |
| `nombreCortoDeTermino(entrada)` | «Prompt (instrucción)» → «Prompt» |
| `sinTildes(texto)` | Quita las tildes de un texto y lo pasa a minúsculas. |
| `ocultarTermino(texto, entrada)` | Tapa el nombre del término dentro de un texto, para que no regale la respuesta |
| `diasDesde(fechaIso)` | Número de días que han pasado desde una fecha AAAA-MM-DD (999 si no hay fecha). |
| `pesoDeRepaso(entrada)` | Más peso a lo que no se ha visto o se ha fallado, y menos a lo que ya se domina (salvo que haga días) |
| `terminoDominado(entrada)` | Un término está dominado cuando se ha acertado 2 veces seguidas en el repaso. |
| `cantidadDeTerminosDominados()` | Cuenta cuántos términos del glosario están dominados. |
| `elegirTerminosDeRepaso(cantidad)` | Elige «cantidad» términos sin repetir, con más probabilidad para los que más falla |
| `crearPreguntaDeRepaso(entrada)` | Una pregunta: la definición sin el nombre y tres términos para elegir |
| `registrarRepaso(entrada, acierto)` | Anota el resultado de una pregunta del repaso: suma un acierto seguido o, si se falla, vuelve a 0 y suma un fallo; guarda la fecha. |

### 14d. HERRAMIENTAS DE BYTE (pantalla): ventana con seis pestañas

| Función | Descripción |
|---|---|
| `crearNodo(etiqueta, clase, texto)` | Crea un elemento HTML con una clase y un texto; el texto se pone con textContent, así que nunca se interpreta como HTML. |
| `crearBoton(texto, clase, alPulsar)` | Crea un botón con su clase de estilo, su texto y la función que se ejecuta al pulsarlo. |
| `crearCampoDeTexto(identificador, etiqueta, filas)` | Crea un área de texto con su etiqueta asociada (límite de 3000 caracteres) y devuelve { caja, area }. |
| `crearZonaDeResultado()` | Crea la zona donde se muestra un resultado: una región con aria-live para que los lectores de pantalla anuncien los cambios. |
| `mostrarResultado(zona)` | Lleva la vista hasta el resultado, para que quien pulsa «Revisar» vea que ha cambiado algo |
| `crearAvisoDeHerramienta(texto)` | Crea un aviso corto de error para una herramienta. |
| `crearCajaDeCopia(texto, etiqueta, textoBoton)` | Crea un área de texto de solo lectura con un botón para copiar su contenido. |
| `copiaAlternativa(texto)` | Copia un texto al portapapeles con un área de texto temporal, para cuando falla la API moderna. |
| `copiarTexto(texto, boton)` | Copia un texto al portapapeles (con la API moderna o, si falla, con la alternativa) y lo confirma en el propio botón con «Copiado». |
| `pintarTextoMarcado(texto, datos)` | Reconstruye el texto revisado marcando con <mark> cada dato personal encontrado; todo se inserta como texto, nunca como HTML. |
| `pintarResultadoDeDatos(zona, texto)` | Pinta el resultado del detector de datos personales: recuento, texto marcado, lista de tipos con su gravedad y versión más segura. |
| `crearAvisoNoDetecta()` | Lista visible de lo que el detector NO encuentra, para que nadie se fíe de más |
| `pintarPanelDeDatos(panel)` | Pinta la pestaña del detector de datos personales: ayuda, lista de lo que no detecta, área de texto y botones. |
| `pintarResultadoDeInstruccion(zona, texto)` | Pinta el resultado del mejorador de instrucciones: puntuación de 0 a 5, criterios, avisos y la instrucción mejorada. |
| `pintarPanelDeInstrucciones(panel)` | Pinta la pestaña del mejorador de instrucciones (prompts). |
| `pintarSenalesDeBulo(zona, texto)` | Pinta las señales de alarma que se detectan en el texto de un posible bulo. |
| `pintarSemaforoDeBulo(zona, campoTexto)` | Lee las respuestas a las 6 preguntas, valora el posible bulo y pinta el semáforo con su explicación. |
| `pintarPanelDeBulos(panel)` | Pinta la pestaña del comprobador de bulos: texto opcional, señales de alarma, las 6 preguntas y el semáforo. |
| `crearGrupoDeOpciones(titulo, nombre, tipo, opciones)` | Crea una pregunta con opciones dentro de un grupo (de una sola respuesta con «radio» o de varias con «checkbox»), con el mismo aspecto que las del comprobador de bulos. |
| `valoresMarcados(panel, nombre)` | Devuelve los valores marcados de un grupo de opciones del panel. |
| `pintarResultadoDeAgente(zona, config)` | Pinta el registro de la misión simulada: cada paso en verde, o en rojo si hay algo que vigilar. |
| `pintarPanelDeAgentes(panel)` | Pinta la pestaña del constructor: eliges cómo es tu agente, lanzas una misión simulada y ves qué cambia según lo que permites. |
| `pintarDuelo(zona, indice)` | Pinta un reto: la pregunta, las tres respuestas de ejemplo, qué respuesta razona mejor y qué afirmaciones no se creerían sin comprobar. |
| `pintarPanelDeDuelo(panel)` | Pinta la pestaña del duelo: botones para elegir el reto y la zona donde se pinta. |
| `crearBarraDeDominio()` | Crea la barra que muestra cuántos términos del glosario se dominan (2 aciertos seguidos). |
| `empezarRondaDeRepaso()` | Empieza una ronda de repaso con las preguntas elegidas, que dan más peso a los términos que más se fallan. |
| `responderRepaso(opcion, botones, zonaRetroalimentacion)` | Registra la respuesta a una pregunta del repaso, marca la opción correcta y la incorrecta, explica el término y ofrece seguir. |
| `pintarPanelDeRepaso(panel)` | Pinta la pestaña del repaso según su estado: sin perfil, inicio, pregunta en curso o resultado final. |
| `pintarPestanas()` | Pinta los botones de las pestañas de las herramientas y marca la que está activa. |
| `pintarHerramienta(identificador)` | Cambia a una pestaña de las herramientas y pinta su contenido. |
| `abrirHerramientas(pestana)` | Abre la ventana de las herramientas de Byte en la pestaña indicada (si no es válida, en la última usada). |

### 15. TRANSPARENCIA Y COMODIDAD: privacidad, salida a otras webs y ajustes de lectura

| Función | Descripción |
|---|---|
| `leerComodidad()` | «Texto cómodo» y «Menos movimiento» valen para todo el dispositivo, no para un perfil |
| `guardarComodidad(comodidad)` | Guarda en este dispositivo los ajustes «Texto cómodo» y «Menos movimiento». |
| `aplicarComodidad(comodidad)` | Aplica los ajustes de lectura a la página poniendo o quitando los atributos data-texto y data-movimiento. |
| `abrirPrivacidad()` | Abre la ventana de privacidad. |
| `abrirFamilias()` | Ficha para familias y docentes; el apartado «Contacto» solo sale si CONTACTO_DE_LA_FICHA tiene texto. |
| `pedirSalida(direccion, aviso)` | Muestra el aviso de salida antes de abrir un enlace a otra web; solo admite direcciones http o https. |
| `confirmarSalida()` | Cierra el aviso y abre la web en una pestaña nueva, sin vínculo con la aplicación (noopener y noreferrer). |
| `cancelarSalida()` | Cierra el aviso y se queda en la aplicación. |
| `alPulsarEnlaceExterno(evento)` | Todos los enlaces a otras webs pasan por el aviso (también con clic central o con Ctrl) |

### 15b. ESCUCHAR EL TEMARIO: lectura en voz alta de la teoría de cada misión

| Función | Descripción |
|---|---|
| `escuchaDisponible()` | ¿Puede este navegador leer en voz alta? |
| `leerVelocidadDeEscucha()` | Lee la velocidad guardada en este dispositivo; si no hay ninguna válida, devuelve «normal» |
| `guardarVelocidadDeEscucha(identificador)` | Guarda la velocidad elegida; si no se puede guardar, solo vale para esta visita |
| `ritmoDeEscucha()` | Valor rate de la voz para la velocidad elegida |
| `normalizarParaVoz(texto)` | Prepara un texto para que la voz lo lea bien: quita los emoticonos, deletrea las siglas y pasa los ordinales a palabras |
| `textoDeBloque(nodo)` | Texto de un bloque (párrafo, elemento de lista o título). Si empieza con una palabra en negrita, se lee como un título corto seguido de una pausa («Cuidado con los datos. Hay…»), porque en pantalla la negrita ya los separa. |
| `bloquesDeTeoria(numero)` | Bloques de texto de la teoría de una misión, en el orden en que se leen: el título y después cada título, párrafo o elemento de lista |
| `partirTextoLargo(texto)` | Parte un texto largo en trozos más cortos que el máximo: primero por comas y, si aun así sobra, por palabras |
| `dividirEnTrozos(bloques)` | Divide los bloques en trozos de como máximo MAXIMO_CARACTERES_POR_TROZO caracteres, cortando por frases para que la voz haga pausas naturales |
| `vozValida(voz)` | Una voz es válida si trae nombre e idioma. Algunas versiones de Edge han listado voces naturales con esos datos vacíos o con la palabra «undefined» y el navegador acababa leyendo con otra voz (a veces una inglesa); esas entradas se descartan. |
| `pareceVozNatural(voz)` | ¿Tiene pinta de ser una voz de calidad? Por su nombre: «Natural» y «Neural» (voces de Edge), «Premium», «Enhanced» o «mejorada» y «Siri» (voces de Apple) |
| `claveDeVoz(voz)` | Identificador de una voz: su nombre y su idioma |
| `vocesEnEspanol()` | Voces válidas en español que ofrece el navegador. El idioma puede venir como «es-ES» o como «es_ES», según el sistema |
| `esVozDeGoogle(voz)` | ¿Es una voz de Google? En Chrome, «Google español» es la voz elegida como preferida para esta web |
| `puntosDeVoz(voz)` | Puntuación de una voz para la elección automática: 10 si es de Google, 8 si parece natural, 2 si es de España y 1 si funciona en el propio dispositivo. Así «Google español» (de España) gana a todas las demás; sin ella, las voces naturales; y sin ellas, la mejor voz del propio dispositivo. |
| `vozLocalDeRespaldo()` | La mejor voz en español del propio dispositivo, para seguir leyendo si falla una voz por internet (por ejemplo, sin conexión); null si no hay ninguna |
| `elegirVozEnEspanol()` | Elige la voz: la que haya elegido la persona, si sigue existiendo, y si no la mejor según puntosDeVoz (primero las naturales, luego las de España y luego las del dispositivo) |
| `leerVozElegida()` | Lee la voz elegida y guardada en este dispositivo; vacía significa «automática» |
| `guardarVozElegida(clave)` | Guarda la voz elegida (o la borra si se vuelve a la automática); si no se puede guardar, solo vale para esta visita |
| `actualizarBarrasDeEscucha()` | Pinta el estado de todas las barras de escucha: texto del botón, botón de parar, progreso y mensaje |
| `prepararBarrasDeEscucha()` | Crea los controles de cada barra de escucha (botón principal, parar, velocidad y estado), o avisa de que el navegador no puede leer en voz alta |
| `alPulsarEscuchar(numero)` | Botón principal de una barra: empieza a leer, pausa o sigue, según lo que esté pasando en esa misión |
| `empezarEscucha(numero)` | Empieza a leer la teoría de una misión desde el principio (si se estaba leyendo otra cosa, se para antes) |
| `leerTrozoActual()` | Lee el trozo en el que se está; al acabar, pasa al siguiente y, tras el último, termina |
| `pausarEscucha()` | Pausa la lectura |
| `reanudarEscucha()` | Sigue leyendo después de una pausa |
| `pararEscucha(cancelarVoz)` | Para la lectura y deja todo en su estado inicial. Con «false» no se cancela la voz (cuando ya la ha interrumpido otra cosa). Se usa también como función de un botón, que la llama con el evento como primer dato: por eso solo «false» evita cancelar. |
| `terminarEscucha()` | Termina la lectura al llegar al final y deja el mensaje «Lectura terminada.» en la barra de esa misión |
| `cambiarVelocidadDeEscucha(identificador)` | Cambia la velocidad: la guarda, la pone en todos los selectores y, si se está leyendo, la aplica ya volviendo a empezar el trozo actual |
| `rellenarSelectoresDeVoz()` | Rellena los selectores de voz con «Automática» y las voces en español de este dispositivo; las que funcionan por internet lo indican. Se llama al crear las barras y cada vez que el navegador avisa de que ha cargado voces. |
| `cambiarVozDeEscucha(clave)` | Cambia la voz: la guarda y, si se está leyendo, la aplica ya volviendo a empezar el trozo actual con la voz nueva |

### 16. IMÁGENES DE RESPALDO (sin enlaces rotos)

| Función | Descripción |
|---|---|
| `dividirEnLineas(texto, maximoCaracteres)` | Divide un texto en líneas cortas para dibujarlo dentro del SVG de respaldo |
| `escaparTexto(texto)` | Escapa los caracteres &, < y > de un texto para poder meterlo en un SVG sin que se interprete como código. |
| `textoDeIlustracion(x, y, contenido, tamano, color, negrita, ancla)` | Texto para una ilustración: centrado en «x», con el tamaño y el color dados. Las tildes y los signos se escriben tal cual; solo se escapan &, < y >. |
| `dibujarIlustracionComparacion()` | Ilustración de la misión 1: a la izquierda un programa tradicional (una receta con pasos fijos) y a la derecha machine learning (un robot que aprende con ejemplos) |
| `dibujarIlustracionInstruccion()` | Ilustración de la misión 2: una instrucción escrita («un dragón cocinero bailando») que la IA convierte en una imagen |
| `dibujarIlustracionAlucinacion()` | Ilustración de la misión 3: un robot muy seguro de sí mismo que da un dato inventado |
| `dibujarRetrato(x, falso, identificador)` | Dibuja un retrato sencillo dentro de un marco. Si «falso» es verdadero, el retrato lleva los fallos típicos de una imagen hecha con IA: seis dedos, pendientes distintos y letras raras en la camiseta. |
| `dibujarIlustracionUltrafalso()` | Ilustración de la misión 4: una imagen real al lado de otra falsa (deepfake), con los fallos señalados |
| `dibujarIlustracionRedNeuronal()` | Ilustración de la misión 5: una red neuronal (capas de círculos unidos por líneas) con la entrada a la izquierda, la salida a la derecha y los parámetros en las líneas |
| `dibujarIlustracionTokens()` | Ilustración de la misión 7: una frase dividida en tokens (fichas de colores) y la predicción del siguiente token con sus probabilidades |
| `dibujarIlustracionPhishing()` | Ilustración de la misión 8: un mensaje de phishing con sus tres señales de alerta marcadas |
| `usarImagenDeRespaldo(imagen)` | Si una imagen no carga (porque el docente no ha subido la suya), se sustituye por la ilustración de esa imagen; si no hay ilustración, por un recuadro con su descripción |
| `crearImagenDeIlustracion(ruta, descripcion)` | Crea una imagen (por ejemplo, para una pregunta de examen) que usa la ilustración de respaldo si el docente no ha subido la suya a «imagenes» |
| `prepararImagenes()` | Prepara las imágenes: si la imagen de la carpeta «imagenes» no existe, se dibuja un respaldo con su descripción |

### 17. VENTANA DEL VÍDEO Y EXPLICACIÓN EN DIAPOSITIVAS

| Función | Descripción |
|---|---|
| `abrirVentanaVideo()` | Abre la ventana de la explicación animada. La explicación oficial son las diapositivas: no se pide ningún archivo de vídeo (así no hay peticiones fallidas). Para añadir un vídeo en el futuro, ver la guía docente. |
| `cerrarVentanaVideo()` | Cierra la ventana de la explicación animada. |
| `alCerrarVentana()` | Al cerrarse la ventana, detiene el avance de las diapositivas. |
| `mostrarDiapositiva(nuevoIndice)` | Muestra la diapositiva indicada (el índice se limita a las que existen) y marca como activa solo esa. |
| `detenerHistoria()` | Detiene el avance automático de las diapositivas. |
| `alternarReproduccionHistoria()` | Pausa o reanuda el avance automático de las diapositivas. |

### 19. ARRANQUE DE LA APLICACIÓN

| Función | Descripción |
|---|---|
| `iniciarAplicacion()` | Arranca la aplicación: aplica los ajustes de lectura y el tema, carga los perfiles guardados, prepara el historial del navegador, el avatar y el chat, crea las pantallas de las misiones y abre la pantalla de perfiles. |


---

## Apéndice B. Índice de funciones del examen

Generado automáticamente a partir de los bloques `fuente/js/examen_*.js` (89 funciones de primer nivel), agrupadas por bloque. La descripción es el comentario que precede a la función. Los datos de las preguntas y de las claves no son funciones y no aparecen.

### examen_preguntas.js

| Función | Descripción |
|---|---|
| `numeroVisible(pregunta)` | Número con el que se ve una pregunta (de 1 a 20, siguiendo el orden de los bloques). Es distinto del identificador interno, que no cambia. |
| `preguntasDelBloque(idBloque)` | Preguntas de un bloque, en el orden en que se ven |
| `puntosDeBloque(idBloque)` | Suma de los puntos de las preguntas de un bloque |
| `etiquetaDeTipo(pregunta)` | Nombre del formato de una pregunta, para que se vea qué hay que hacer: Test, Verdadero o falso, Respuesta corta o Caso práctico |

### examen_logica.js

| Función | Descripción |
|---|---|
| `letraDeOpcion(indice)` | Letra de una opción de test: 0 es la A, 1 la B, 2 la C y 3 la D |
| `buscarPregunta(numero)` | Pregunta con ese número, o null si no existe |
| `limpiarTexto(texto, maximo)` | Quita los caracteres de control (menos el salto de línea), recorta los espacios de los extremos y limita la longitud |
| `normalizarTexto(texto)` | Normaliza un texto para buscar palabras: minúsculas, sin tildes y con todo lo que no sea letra o número convertido en un espacio |
| `fechaLocalDe(milisegundos)` | Fecha local (AAAA-MM-DD) de un instante dado en milisegundos. Las fechas en este formato se pueden comparar como texto. |
| `redondearPuntos(valor)` | Redondea unos puntos a dos decimales (evita cosas como 0,1 + 0,2 = 0,30000000000000004) |
| `formatearPuntos(valor)` | Puntos como texto en español: 0,5; 0,25; 5 |
| `formatearTiempo(segundos)` | Segundos como minutos y segundos: 75 → «1:15» |
| `crearIdentificador(texto)` | Identificador corto y estable de un texto, con el algoritmo de resumen FNV-1a de 32 bits (sirve para reconocer una entrega) |
| `nombreDeArchivo(nombre)` | Nombre del archivo de entrega: examen-ia-nombre-del-alumno.json (sin tildes ni signos, de 30 caracteres como máximo) |
| `construirEntrega(alumno, respuestas, inicio, fin)` | Construye el contenido del archivo de entrega a partir de lo que ha respondido el alumno |
| `validarEntrega(bruto)` | Comprueba y limpia un archivo de entrega que llega de fuera. Devuelve { entrega, errores }: la entrega ya saneada (o null si no sirve) y los problemas encontrados. Todo lo que se guarda se vuelve a construir desde cero, así que nada raro que traiga el archivo pasa a la entrega. |
| `neutralizarCelda(texto)` | Prepara un texto para una celda de CSV. Si empieza por «=», «+», «-» o «@» una hoja de cálculo podría tratarlo como una fórmula, así que se le antepone un apóstrofo; después se encierra entre comillas y se duplican las comillas que lleve dentro. |
| `crearCSV(filas)` | Convierte una lista de filas (listas de celdas) en un texto CSV con «;» como separador, que es el que espera una hoja de cálculo en español |
| `descargarTexto(nombre, texto, tipo, conBOM)` | Descarga un texto como archivo. El BOM del principio («\uFEFF») hace que Excel lea bien las tildes de un CSV. |
| `copiarAlPortapapeles(texto, caja)` | Copia un texto al portapapeles; si el navegador no deja, selecciona el contenido de la caja de texto indicada para que se copie a mano. Devuelve una promesa con true o false. |
| `porId(identificador)` | Atajo para buscar un elemento por su identificador |
| `crearNodo(etiqueta, clase, texto)` | Crea un elemento con una clase y un texto; el texto se pone con textContent, así que nunca se interpreta como HTML |
| `leerAlmacenado(clave)` | Lee un valor guardado en este navegador (convertido desde JSON); null si no hay nada o no se puede leer |
| `guardarAlmacenado(clave, valor)` | Guarda un valor en este navegador; si no se puede, solo vale mientras la página esté abierta |
| `borrarAlmacenado(clave)` | Borra un valor guardado en este navegador |
| `abrirDialogo(identificador)` | Abre una ventana emergente (<dialog>) en modo modal |
| `cerrarDialogo(identificador)` | Cierra una ventana emergente (<dialog>) |

### examen_alumno.js

| Función | Descripción |
|---|---|
| `mostrarPantalla(identificador)` | Muestra una de las tres pantallas (inicio, examen o final) y oculta las demás; lleva el foco al título de la que se muestra |
| `respuestaVacia(pregunta)` | Respuesta en blanco de una pregunta: una cadena vacía en el test y el verdadero/falso, y un objeto con una cadena vacía por campo en las escritas |
| `prepararRespuestas()` | Rellena con respuestas en blanco las preguntas que no tengan respuesta (por ejemplo, al empezar) |
| `estaContestada(pregunta)` | ¿Está contestada la pregunta? En las escritas basta con que un campo tenga texto |
| `preguntasSinContestar()` | Lista de números de las preguntas que todavía no tienen respuesta |
| `actualizarProgreso()` | Actualiza el texto «Contestadas: X de 20» de la barra |
| `guardarBorrador()` | Guarda en este navegador el examen empezado, para poder continuar si se cierra la página |
| `programarGuardado()` | Guarda el borrador medio segundo después de la última respuesta, para no guardar con cada letra que se escribe |
| `alCambiarRespuesta(numero, campo, valor)` | Se ejecuta cuando el alumno cambia una respuesta: la anota, actualiza el progreso y programa el guardado |
| `crearTituloDePregunta(pregunta)` | Crea el título de una pregunta: su número (siguiendo el orden de los bloques), su formato y los puntos que vale |
| `crearPreguntaTest(pregunta)` | Crea una pregunta de test: el enunciado y cuatro opciones A, B, C y D para elegir una |
| `crearPreguntaVerdaderoFalso(pregunta)` | Crea una pregunta de verdadero o falso: la afirmación y dos opciones |
| `crearPreguntaEscrita(pregunta)` | Crea una pregunta escrita: el enunciado y una caja de texto por cada campo |
| `pintarExamen()` | Pinta todo el examen agrupado por bloques: cada bloque con su título, las misiones que evalúa y cuánto vale, y debajo sus preguntas |
| `actualizarCronometro()` | Actualiza el cronómetro. Se calcula con la hora de inicio, no sumando segundos, así sigue bien aunque se recargue la página o el navegador se quede en segundo plano. |
| `iniciarCronometro()` | Pone en marcha el cronómetro: lo actualiza cada segundo y lo muestra u oculta según lo que haya elegido el alumno |
| `detenerCronometro()` | Detiene el cronómetro |
| `abrirExamen()` | Pasa a la pantalla del examen con los datos que haya en el estado (se usa al empezar y al continuar) |
| `empezarExamen(evento)` | Empieza un examen nuevo con el nombre escrito en el formulario; si no hay nombre, avisa y no empieza |
| `leerBorradorValido()` | Comprueba que un borrador guardado tiene la forma esperada (por si alguien tocó el almacenamiento) y devuelve sus datos limpios o null |
| `continuarExamen()` | Continúa el examen guardado en este navegador |
| `descartarBorrador()` | Descarta el examen guardado y vuelve a mostrar el formulario vacío |
| `pedirEntrega()` | Abre la ventana de confirmación de la entrega, diciendo cuántas preguntas faltan por contestar |
| `entregarExamen()` | Entrega el examen: construye el archivo, lo guarda en este navegador, para el cronómetro y muestra la pantalla final |
| `pintarPantallaFinal()` | Pinta la pantalla final con el resumen de lo entregado y el contenido del archivo |
| `descargarEntrega()` | Descarga el archivo de entrega |
| `copiarEntrega()` | Copia el contenido del archivo de entrega y avisa de si ha podido |
| `puedeEmpezarOtroExamen()` | Solo se puede hacer un examen al día: se puede empezar otro únicamente si hoy es una fecha POSTERIOR a la de la entrega. Se compara con «posterior» y no con «distinta» para que atrasar el reloj del dispositivo no sirva para repetirlo. |
| `empezarOtroExamen()` | Borra el examen entregado de este navegador y vuelve a la pantalla de inicio (solo si ya es otro día) |
| `iniciar()` | Prepara la página: engancha los botones y muestra la pantalla que toque (examen entregado, examen empezado o inicio) |

### examen_docente.js

| Función | Descripción |
|---|---|
| `claveDeCriterio(pregunta, criterio)` | Identificador de un criterio dentro de la corrección de un alumno: «15:c1» |
| `todosLosCriterios()` | Devuelve la lista de criterios de todas las preguntas escritas, cada uno con su pregunta |
| `sanearCorreccion(bruta)` | Limpia las correcciones guardadas: solo se conservan los criterios que existen y con un nivel que ese criterio admite |
| `leerEstado()` | Lee del navegador las entregas y correcciones guardadas, volviendo a validarlas por si alguien tocó el almacenamiento |
| `guardarEstado()` | Guarda en el navegador las entregas y las correcciones |
| `buscarAlumno(identificador)` | Busca un alumno por el identificador de su entrega |
| `incorporarEntrega(bruto, etiqueta)` | Añade una entrega a la lista si es válida. Devuelve { ok, texto } con el resultado para mostrárselo al docente. |
| `incorporarTexto(texto, etiqueta)` | Interpreta un texto como entrega: lo convierte desde JSON y lo incorpora; si el texto no es JSON válido, lo dice |
| `leerArchivo(archivo)` | Lee un archivo seleccionado y devuelve una promesa con { ok, texto } de haberlo incorporado |
| `pintarMensajes(resultados)` | Muestra los resultados de una carga: un resumen y una línea por cada archivo (en rojo los que han fallado) |
| `cargarArchivos(archivos)` | Carga los archivos elegidos uno detrás de otro, guarda y vuelve a pintar la lista |
| `cargarPegado()` | Carga el contenido de una entrega pegado en la caja de texto |
| `describirRespuesta(pregunta, respuesta)` | Texto de una respuesta de test o de verdadero/falso con la que se pueda leer: la letra y la opción, o «Verdadero» / «Falso»; «—» si está en blanco |
| `sugerirNivel(criterio, texto)` | Nivel que se sugiere para un criterio a partir de un texto: se cuentan los grupos de palabras que aparecen. Es solo una ayuda: no entiende la respuesta, solo busca palabras, y por eso nunca cuenta como nota hasta que el docente la confirma. |
| `nivelSugerido(alumno, pregunta, criterio)` | Nivel sugerido para un criterio y un alumno concretos: se busca en el campo de la respuesta al que se refiere el criterio |
| `calcularResumen(alumno)` | Calcula los puntos de un alumno: lo corregido automáticamente (test y verdadero/falso), lo confirmado por el docente en las respuestas escritas, y lo que sumarían las sugerencias de los criterios que aún no se han confirmado. También los reparte por bloques. |
| `describirEstado(resumen)` | Texto del estado de la corrección de un alumno: completa o provisional (con cuántos criterios faltan) |
| `pintarLista()` | Pinta la tabla de alumnado con sus puntos y el botón para corregir a cada uno; activa o desactiva los botones de resumen y de borrado |
| `crearTablaObjetiva(alumno)` | Crea la tabla con la corrección automática de las preguntas de test y de verdadero o falso: lo que respondió, la respuesta correcta y los puntos |
| `sincronizarCriterio(alumno, pregunta, criterio)` | Pone al día un criterio en pantalla: marca el nivel confirmado (si lo hay) y escribe si está confirmado o, si no, qué sugiere la página |
| `elegirNivel(alumno, pregunta, criterio, nivel)` | El docente confirma un nivel para un criterio: se guarda, se actualiza el criterio y se recalculan los puntos |
| `aceptarSugerencias(alumno, pregunta)` | Confirma de una vez las sugerencias de todos los criterios aún sin confirmar de una pregunta (el docente puede cambiarlas después) |
| `crearCriterio(alumno, pregunta, criterio)` | Crea un criterio de corrección: su texto, los niveles de puntos para elegir, y el estado con la sugerencia |
| `crearBloqueEscrito(alumno, pregunta)` | Crea el bloque de una pregunta escrita: el enunciado, lo que respondió el alumno, la respuesta modelo y los criterios para puntuar |
| `construirInforme(alumno)` | Construye el informe para imprimir: datos del alumno, puntos de cada pregunta, comentario y nota |
| `actualizarResumen(alumno)` | Pone al día la barra de puntos de arriba y el informe de impresión con lo confirmado hasta ahora |
| `abrirCorreccion(identificador)` | Abre la corrección de un alumno: su resumen de puntos, la corrección automática, las preguntas escritas con su rúbrica, el comentario y los botones de navegación |
| `volverALista()` | Vuelve a la lista de alumnado, con los puntos al día |
| `irAlVecino(paso)` | Pasa al alumno anterior (-1) o al siguiente (1) de la lista ordenada por nombre |
| `descargarResumen()` | Descarga el resumen de la clase en CSV: una fila por alumno con los puntos de cada bloque y la nota |
| `borrarTodo()` | Borra todas las entregas y correcciones de este navegador |
| `iniciar()` | Prepara la página: lee lo guardado, engancha los botones y pinta la lista |


