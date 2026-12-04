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
| `index.html` | Archivo ensamblado y publicable: 525 KB (537.709 bytes, unos 132 KB comprimidos con gzip y 9.263 líneas). Contiene un `<style>` y dos `<script>` en línea. |
| `README.md` | El README del proyecto. |
| `fuente/` | Código fuente: `plantilla.html`, `estilos.css`, 4 trozos de HTML en `fuente/html/` y 18 archivos de JavaScript en `fuente/js/`. |
| `herramientas/` | `ensamblar.py` (genera `index.html`), `generar_documentacion.py` (genera este documento) y `probador-de-voces.html` (página independiente para oír y comparar las voces de un dispositivo). |
| `pruebas/` | 16 pruebas de Python con Playwright, el módulo `comun.py` y `ejecutar_todas.py`. |

**Qué NO se ha podido analizar:**

- **[Hecho]** La configuración real de GitHub Pages del repositorio publicado: **No determinado**.
- **[Hecho]** No hay `package.json`, `Dockerfile`, `docker-compose.yml`, `.env`, `.env.example`, flujos de CI/CD, esquemas de base de datos, OpenAPI ni GraphQL: se ha comprobado su ausencia. Esas secciones se indican como *No documentado* en vez de inventarlas. Sí existe `requisitos.txt` (la dependencia de las pruebas, en Python).
- **[Hecho]** El proyecto se desarrolló sin control de versiones, así que el historial anterior a este repositorio: **No determinado**.
- Solo se ha probado en **Chromium** (Playwright). Firefox, Safari, móviles reales y lectores de pantalla: **No determinado**.

---

## 1. Resumen

**Byte IA** es una aplicación web educativa y gamificada para aprender qué es la inteligencia artificial, cómo funciona, qué errores comete y cómo usarla con criterio. Está orientada a alumnado de **6.º de primaria a 1.º de ESO** (el `<meta name="description">` lo indica) **[Hecho]**. Los textos aluden también a docentes y familias como personas que acompañan **[Hecho]**.

**Propósito.** Que cada estudiante recorra **14 misiones en 4 etapas** (Primaria, Subimos de nivel, Modo experto y Laboratorio) con juegos cortos sobre alucinaciones, sesgos, bulos, privacidad, prompts y herramientas de IA **[Hecho]**.

**Rasgos principales** **[Hecho]**:

- **No tiene backend ni cuentas.** Todo el estado (apodo, avatar, estrellas, racha, repaso, ajustes) se guarda en `localStorage` del navegador.
- **Byte**, una guía con chat. Es un **bot de reglas**, no una IA generativa: una lista de 44 reglas que se prueban por orden (sección 14b del código). Puede explicar cómo ha decidido cada respuesta.
- **Herramientas de Byte**: detector de datos personales, mejorador de prompts, comprobador de bulos y repaso del glosario. Funcionan íntegramente en el navegador.
- **Perfiles locales** (hasta 12 por dispositivo) con exportación e importación en JSON.
- **Escuchar el temario**: cada misión tiene una barra para oír su teoría en voz alta, con pausa, parada, tres velocidades y selector de voz. Elige sola la voz en español más natural: «Google español» en Chrome, las voces «Natural» en Edge y las «mejoradas» en Safari (ver [11](#11-seguridad-y-riesgos)).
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
| «Base de datos» | `localStorage` (7 claves, ver [7.2](#72-almacenamiento-localstorage)) | **[Hecho]** |
| APIs del navegador | `<dialog>`/`showModal`, History API, Canvas 2D y `Path2D`, `Blob`/`FileReader`/`URL.createObjectURL`, Web Audio, Speech Synthesis, Vibration, Clipboard, Web Share, `matchMedia` | **[Hecho]** |
| Estilos | Un único CSS en línea: 40 variables en `:root`, 14 `@media`, 13 `@keyframes`, 3 `@font-face` | **[Hecho]** |
| Tipografías | Unbounded (títulos), Inter (texto), JetBrains Mono (cifras), leídas de la carpeta opcional `fuentes/`; si faltan, tipografías del sistema | **[Hecho]** |
| Build | `herramientas/ensamblar.py` (Python 3): sustituye los marcadores de `fuente/plantilla.html` por los bloques y escribe `index.html` | **[Hecho]** |
| Testing | Python 3.12.3 + Playwright 1.63.0 (Chromium, fijado en `requisitos.txt`): 16 scripts `pruebas/prueba_*.py` y `pruebas/ejecutar_todas.py`. No hay Jest, Vitest ni similares | **[Hecho]** |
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
| `fuentes/unbounded.ttf`, `fuentes/inter.ttf`, `fuentes/jetbrains-mono.ttf` | Tipografías propias. Sin ellas se usan las del sistema y el navegador registra 404 |
| `imagenes/mision1-comparacion.png`, `mision2-ejemplo-instruccion.png`, `mision3-alucinacion.png`, `mision4-ultrafalso.png` | Ilustraciones de las misiones 1 a 4. Sin ellas se dibuja un marcador SVG con la descripción |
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
| `TOTAL_ESTRELLAS` | `TOTAL_MISIONES * ESTRELLAS_POR_MISION` (42) | Máximo del juego |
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
 index.html  ───────────────►  GitHub Pages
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
| `fuente/js/js_imagenes_video.js` | Imágenes de respaldo y ventana del vídeo con su explicación en diapositivas |
| `fuente/js/js_eventos.js` | Eventos globales y arranque |
| `herramientas/ensamblar.py` | Ensamblador (ver 6.3) |
| `herramientas/generar_documentacion.py`, `docs/` | Generador de esta documentación, sus plantillas y el resultado |
| `herramientas/probador-de-voces.html` | Página independiente (no forma parte de la web) para oír las voces de un dispositivo, compararlas y marcar favoritas. Usa la misma regla de elección automática que la web |
| `pruebas/` | `comun.py` (servidor local y utilidades), `prueba_*.py` y `ejecutar_todas.py` |

### 6.3 Cómo se ensambla `index.html`

**[Hecho]** `herramientas/ensamblar.py` es autosuficiente (solo necesita Python 3):

1. Lee `fuente/plantilla.html`, que contiene el esqueleto del documento con marcadores del tipo `{{nombre.ext}}`.
2. Sustituye cada marcador por el contenido de su bloque (`.css` en `fuente/`, `.html` en `fuente/html/`, `.js` en `fuente/js/`), en una sola pasada, de modo que el contenido de un bloque nunca se vuelve a interpretar como marcador. Si falta un bloque, se detiene con un aviso claro.
3. Comprueba que `'use strict'` aparece una sola vez y escribe `index.html` en la raíz.

El orden de los bloques del `<script>` lo fija la plantilla (importa: se ejecutan en secuencia, y `js_datos.js` abre con `'use strict'`):

`js_datos` → `js_frases` → `js_avatares` → `js_almacen` → `js_chispa` → `js_navegacion` → `js_editor_avatar` → `js_motores` → `js_diploma` → `js_extras` → `js_chat` → `js_byte_cerebro` → `js_herramientas_logica` → `js_herramientas` → `js_mejoras` → `js_escuchar` → `js_imagenes_video` → `js_eventos`

Secciones del programa resultante (los números son los de los comentarios del código):

- 1. DATOS DEL JUEGO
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
- 12. DIPLOMA FINAL
- 13. AJUSTES DE LA GUÍA, RETO DEL DÍA, MODO RÁPIDO Y TARJETA PARA COMPARTIR
- 14. CHAT CON LA GUÍA (robot de reglas) Y GLOSARIO
- 14b. CEREBRO DE BYTE: una lista de reglas que se prueban por orden
- 14c. HERRAMIENTAS DE BYTE (lógica): datos personales, prompts, bulos y repaso
- 14d. HERRAMIENTAS DE BYTE (pantalla): ventana con cuatro pestañas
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

| Etapa | Nombre | Misiones |
|---|---|---|
| 1 | Etapa 1: Primaria | 1, 2, 3, 4 |
| 2 | Etapa 2: Subimos de nivel | 5, 6, 7, 8 |
| 3 | Etapa 3: Modo experto | 9, 10, 11, 12 |
| 4 | Etapa 4: Laboratorio | 13, 14 |

**Reglas del juego** **[Hecho]**:

- **Estrellas** (`calcularEstrellas(aciertos, total)`): 3 si se acierta todo, 2 si se acierta al menos la mitad (redondeo hacia arriba), 1 en otro caso. Completar siempre da al menos 1. Se conserva el máximo histórico por misión.
- **Desbloqueo** (`etapaDesbloqueada`): la etapa 1 siempre está abierta; cada etapa se abre al completar la anterior, o si ya tiene progreso, o si `ajustes.desbloquearTodo` es verdadero.
- **Diploma** (`diplomaDisponible`): disponible al completar la etapa 1.
- **Nivel** (`nivelDelJugador`): según estrellas totales, con los umbrales de la tabla de [4.4](#44-configuración-dentro-del-código).
- **Medalla del diploma:** oro con una proporción ≥ 0,83 y plata con ≥ 0,58 (el código lo calcula en dos lugares con la misma regla).

### 6.7 Byte: el cerebro de reglas **[Hecho]**

- Byte **no genera texto**: `elegirRespuesta(pregunta)` recorre `reglasDeByte` (lista de 44 objetos `{ id, descripcion, detectar, responder }`) y devuelve la **primera** que encaja. La última (`sin-respuesta`) siempre encaja.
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
| 2 | `apoyo` | Parece que lo estás pasando mal y te acerco a alguien que puede ayudarte |
| 3 | `datos` | Parece que has escrito un dato personal y te aviso de que no lo compartas |
| 4 | `accion-mision` | Me has pedido ir a una misión o a una etapa |
| 5 | `accion-continuar` | Me has pedido seguir donde lo dejaste |
| 6 | `accion-pantalla` | Me has pedido abrir una pantalla de la app |
| 7 | `accion-ajuste` | Me has pedido cambiar un ajuste |
| 8 | `accion-herramienta` | Me has pedido abrir una de mis herramientas |
| 9 | `queja` | Parece que estás cansado o aburrido y te contesto con calma |
| 10 | `saludo` | Me has saludado |
| 11 | `despedida` | Te estás despidiendo |
| 12 | `gracias` | Me das las gracias |
| 13 | `insulto` | Me has insultado y respondo con calma, sin entrar al trapo |
| 14 | `nombre` | Me preguntas cómo me llamo |
| 15 | `creador` | Me preguntas quién me creó |
| 16 | `quien-eres` | Me preguntas qué soy |
| 17 | `chiste` | Me pides un chiste y te digo que no tengo |
| 18 | `seguimiento-facil` | Me preguntas por lo último que te expliqué y te lo cuento más fácil |
| 19 | `seguimiento-ejemplo` | Me pides un ejemplo de lo último que te expliqué |
| 20 | `seguimiento-mision` | Me preguntas dónde practicar lo último que te expliqué |
| 21 | `seguimiento-herramienta` | Me preguntas más sobre la herramienta de la que hablábamos |
| 22 | `deberes` | Me pides que te haga el trabajo y te explico por qué no |
| 23 | `materia` | Me preguntas por una asignatura que no es la mía |
| 24 | `capacidades` | Me preguntas qué sé hacer |
| 25 | `pista` | Estás atascado y te doy la pista de la misión en la que estés |
| 26 | `progreso` | Me preguntas cómo vas y miro tus estrellas |
| 27 | `avatar` | Me preguntas por tu avatar y cómo se desbloquea |
| 28 | `misiones` | Me preguntas cuántas misiones hay |
| 29 | `etapas` | Me preguntas por qué algo está bloqueado |
| 30 | `como-se-juega` | Me preguntas cómo se juega |
| 31 | `diploma` | Me preguntas por el diploma |
| 32 | `compartir` | Me preguntas por la tarjeta de compartir |
| 33 | `ajustes` | Me preguntas por los ajustes |
| 34 | `privacidad` | Me preguntas por tu privacidad |
| 35 | `reto` | Me preguntas por el reto del día |
| 36 | `rapido` | Me preguntas por el modo rápido |
| 37 | `foto-falsa` | Me preguntas cómo saber si una imagen es falsa |
| 38 | `comprobar-bulo` | Me preguntas cómo comprobar una noticia o un bulo |
| 39 | `herramienta-concreta` | Me preguntas por una herramienta de IA concreta |
| 40 | `herramientas-general` | Me preguntas qué IA usar y te recomiendo según lo que quieras hacer |
| 41 | `edad` | Me preguntas por la edad para usar una herramienta |
| 42 | `glosario` | Me pides el glosario y te lo abro |
| 43 | `termino` | Has nombrado un término que está en mi glosario |
| 44 | `sin-respuesta` | Ninguna de mis reglas encajaba y prefiero decírtelo antes que inventarme algo |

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
- Tokens de diseño: 40 variables en `:root` (`--fondo`, `--superficie`, `--tinta`, `--primario`, `--acento`, `--foco`, `--fuente-titulos`…).
- Puntos de ruptura en el CSS: anchos de 400, 599/600, 720, 767 y 860 px y una regla para pantallas de menos de 560 px de alto. Hay reglas específicas para `prefers-reduced-motion` y para impresión (solo se imprime el diploma). El JavaScript usa además `(min-width: 860px)` para decidir si la teoría de una misión se abre sola.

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
| `ir-perfiles` | `irAPerfiles()` |
| `cambiar-tema` | `alternarTema()` |
| `ir-reto` | `irAlReto()` |
| `ir-rapido` | `irAlRapido()` |
| `abrir-glosario` | `abrirGlosario('')` |
| `cerrar-glosario` | `cerrarDialogo('ventana-glosario')` |
| `ir-mision-desde-glosario` | `cerrarDialogo('ventana-glosario'); irAMision(Number(elemento.getAttribute('data-numero')))` |
| `abrir-ajustes` | `abrirAjustes()` |
| `cerrar-ajustes` | `cerrarDialogo('ventana-ajustes')` |
| `abrir-privacidad` | `abrirPrivacidad()` |
| `cerrar-privacidad` | `cerrarDialogo('ventana-privacidad')` |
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
| Microaprendizaje: ¿Qué es la inteligencia artificial? | Educ.ar (Ministerio de Educación de Argentina) | `https://www.educ.ar/recursos/150440/microaprendizaje-que-es-inteligencia-artificial` |
| Inteligencia Artificial: uso seguro y responsable | INCIBE e Internet Segura for Kids | `https://www.incibe.es/menores/tematicas/inteligencia-artificial` |
| Teachable Machine | Google | `https://teachablemachine.withgoogle.com/` |

---

## 8. Componentes, funciones y clases principales

**[Hecho]** No hay clases (`class`), componentes de framework ni *hooks*. Todo son **276 funciones de primer nivel** más constantes y datos, en el ámbito global del script. El índice completo está en el [Apéndice A](#apéndice-a-índice-completo-de-funciones); aquí van los grupos principales.

### 8.1 Datos (constantes)

| Constante | Contenido | Forma |
|---|---|---|
| `listaMisiones` | 14 misiones | `{ numero, etapa, titulo, resumen, icono, explicacion, … }` (otros campos dependen de la misión: **No documentado** de forma uniforme) |
| `listaEtapas` | 4 etapas | `{ numero, nombre, resumen, misiones[] }` |
| `listaNivelesJugador` | 5 niveles | `{ minimo, nombre }` |
| `listaGlosario` | 28 términos | `{ termino, alias[], definicion, ejemplo, mision, facil }` (`facil` se añade al arrancar desde `explicacionesFaciles`) |
| `listaHerramientasIA` | 17 entradas, 6 categorías (`conversar`, `codigo`, `imagenes`, `video`, `audio`, `estudio`) | `{ nombre, empresa, categoria, sirve, ojo, edad, alias[] }` |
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
| `pintarGlosario(filtro)`, `abrirGlosario(termino)` | Ventana del glosario |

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

1. Añadir un objeto a `listaGlosario` con `termino`, `alias` (en minúsculas y sin tildes), `definicion`, `ejemplo` y `mision` (número de la misión donde se practica).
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
| `completa` | Recorrido completo: 14 misiones, perfiles, copia e importación, chat, glosario, reto y racha, modo rápido, tarjeta de compartir | Superada (136 `assert`), sin errores de consola |
| `regresion` | «Atrás» del navegador, chat, nombres de perfil, accesibilidad, imágenes sin servicios externos | 55 de 55 |
| `avatares` | Combinaciones de avatar, candados por nivel, guardado, etiqueta «Nuevo», lienzo | 37 de 37 |
| `byte` | Erratas y jerga, falsos positivos, memoria, órdenes, ajustes por voz, sin perfil, transparencia | 62 de 62 |
| `herramientas_logica` | Detector de datos, instrucciones, bulos y repaso (lógica pura) | 78 de 78 |
| `herramientas_pantalla` | Pantalla de las 4 herramientas, portapapeles, inyección de HTML, tamaños y nombres accesibles | 52 de 52 |
| `transparencia` | Sin peticiones externas, privacidad, racha con descanso, aviso de salida, textos neutros, compartir | 60 de 60 |
| `comodidad` | «Texto cómodo», «Menos movimiento», órdenes de Byte, sin `localStorage`, maquetación | 29 de 29 |
| `escuchar` | Escuchar el temario con voces falsas que imitan Edge, Safari y Chrome (en Windows y en Mac): barras de las 14 misiones, texto leído, pausa y parada, velocidad, elección y selector de voz, entradas rotas, respaldo sin internet, voces que cargan tarde, parada automática, sin voz y adaptación desde 320 px hasta letra al 200 % | 80 de 80 |
| `probador` | Probador de voces: lista, filtro, marca de la elección automática, escuchar con el ajuste, favoritas, resumen copiable, accesibilidad y pantallas | 26 de 26 |
| `robustez` | `localStorage` bloqueado o corrupto, nombres raros, máximo de perfiles, imágenes, vídeo, impresión | 0 hallazgos |
| `juego` | Táctil, doble clic, estrellas, salir de una misión, reloj del modo rápido, desbloqueos | 0 hallazgos |
| `textos` | Erratas, signos de apertura, espacios dobles, palabras en inglés | 0 avisos |
| `contraste` | Contraste de texto (WCAG 4,5:1 / 3:1) en 2 temas y en las pantallas, ventanas y herramientas principales | 0 elementos insuficientes |
| `maquetacion` | Desbordes con tipografía ancha forzada y letra al 200 % | 0 desbordes |
| `pantallas` | Desbordes y tamaño de botones en 7 tamaños de pantalla | 0 graves y 7 avisos esperados (fila deslizable de sugerencias del chat) |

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
| 3 | **59** asignaciones a `.innerHTML`. Tras revisarlas, las que llevan partes variables usan solo datos constantes del propio código (títulos de misión, nombres de etapa, texto de tarjetas) | **[Hecho]** (revisión con script y a mano; no es una prueba formal) | XSS si algún día se mezcla texto de la persona | Todo lo que escribe la persona (nombre, chat, herramientas) entra con `textContent` o `createTextNode`. Una prueba inyecta `<img onerror>` y `<script>` y comprueba que no se ejecutan |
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

---

## 12. Problemas y deuda técnica

Todos **[Hecho]** salvo que se indique.

1. **Sin herramientas de calidad:** no hay linter ni formateador para el JavaScript, ni flujo de CI (integración continua). Las pruebas hay que lanzarlas a mano.
2. **Ámbito global.** 276 funciones de primer nivel (más 29 anidadas) y 27 variables mutables globales en un solo script, sin módulos. Riesgo de colisión de nombres, y las pruebas dependen de acceder a ese ámbito con `page.evaluate`.
3. **Nombres heredados.** Las claves de `localStorage`, el archivo exportado (`chispa-ia-perfiles.json`) y alguna clase CSS siguen llamándose «chispa» (nombre anterior de la guía). Se mantienen por compatibilidad con datos ya guardados.
4. **Validación de nombres duplicada y distinta** entre `crearPerfilNuevo()` y `normalizarPerfil()` (ver la fila 5 de la sección 11).
5. **Pruebas con textos exactos y solo en Chromium**, y con dos estilos de comprobación (`prueba()` con resultado y `hallazgo()` con gravedad). Dos pruebas repiten utilidades de `comun.py`.
6. **Tamaño.** `index.html` pesa 525 KB (537.709 bytes, unos 132 KB comprimidos con gzip y 9.263 líneas) (todo en un archivo) y construye las 14 pantallas de misión al arrancar. No se ha vuelto a medir el rendimiento de la versión final: **No determinado**.
7. **Tipografías sin incluir.** Hasta que se suba la carpeta `fuentes/`, el navegador pide tres archivos que devuelven 404.
8. **Errores silenciosos** en el guardado (ver la fila 13 de la sección 11) y diálogos nativos (`window.confirm`).
9. **Convención de nombres** (decisión de diseño, no deuda): todos los identificadores del proyecto están en español. Se conservan en inglés solo los nombres que impone la plataforma (`addEventListener`, `textContent`, `type`, `files`…), los acrónimos (`html`, `svg`, `url`, `iso`) y las palabras ya aceptadas en castellano (`chat`, `spam`, `avatar`, `audio`, `vídeo`).
10. **Comentarios.** Las 305 funciones del programa y todas las de Python llevan comentario, y las líneas complejas (expresiones regulares, aritmética de bits, algoritmos) están explicadas. Como no hay una herramienta que lo exija, conviene vigilarlo en las revisiones.

11. **Lectura en voz alta.** Sin voces instaladas no hay lectura (se avisa en la barra). «Google español» solo existe en Chrome (ordenador y Chromebook) y necesita internet; en Edge y Safari no está. Se informa de que Chrome puede cortar a media frase las locuciones largas de sus voces remotas (con otra voz de Google); el corte en trozos de 180 caracteres lo evita en velocidad normal, pero a velocidad «Lenta» un trozo podría acercarse a los 15 segundos, que es donde se suele citar el corte: **no se ha comprobado con la voz real**. Si ocurriera, la lectura se quedaría parada, y habría que acortar los trozos al frenar la voz o añadir un reloj de seguridad. **No se ha probado con Edge ni Safari reales**: la elección se probó con listas simuladas basadas en lo que documentan Microsoft, Google y Apple, y la regla se apoya en los nombres de voz («Natural», «mejorada», «premium», «Siri»), que pueden cambiar. Un informe de usuarios indica que algunas voces Siri en español de México se paran con textos largos; el corte en trozos de 180 caracteres lo mitiga, pero no se ha comprobado. La pausa puede no funcionar en algunos navegadores móviles **[Inferencia]**. La calidad de la voz la pone el dispositivo, no la web. Solo se lee la teoría de las misiones, no el glosario, las herramientas ni el chat (Byte lo lee si se activa la voz en Ajustes).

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
6. ¿Se publicarán las carpetas opcionales `fuentes/` e `imagenes/` y el vídeo `explicacion.mp4`?
7. ¿Se quiere añadir el flujo de integración continua recomendado en la sección 13?
8. ¿Se quiere ampliar la lectura en voz alta (glosario, herramientas, resaltado de lo que se lee)?
9. ¿Se mantienen los nombres heredados «chispa» o se migran las claves de almacenamiento?

---

## Apéndice A. Índice completo de funciones

Generado automáticamente a partir del código del `<script>` principal de `index.html` (276 funciones de primer nivel), agrupadas por sección. La descripción es el comentario que precede a la función en el código; «—» indica que no tiene comentario. **No incluye** funciones anidadas ni las del `<script>` de la cabecera (que aplica tema y ajustes de lectura antes de pintar).

### 2b. AVATARES: aspectos y piezas que se desbloquean al subir de nivel (en SVG y en lienzo)

| Función | Descripción |
|---|---|
| `buscarPieza(lista, identificador)` | Busca una pieza por su identificador dentro de una lista (cabezas, caras, colores o efectos); devuelve null si no existe. |
| `interpretarAvatar(valor)` | Convierte «cabeza.cara.color.efecto» en sus cuatro piezas; si algo no existe devuelve null |
| `resolverIdentificadorAvatar(valor)` | Un valor guardado puede ser un avatar actual, un personaje antiguo o un emoticono de una versión anterior |
| `nivelNecesarioDeAvatar(valor)` | Nivel mínimo para llevar un avatar: el de su pieza más difícil de conseguir |
| `nombreDeNivel(numero)` | Nombre del nivel (NPC, Aprendiz, Pro, Crack o Leyenda) a partir de su número, que se limita a los niveles que existen. |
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
| `normalizarPerfil(datos)` | Convierte unos datos cualquiera (guardados o importados) en un perfil válido, o null si no sirven |
| `convertirPerfilAntiguo(datos, correspondencia)` | Pasa un perfil de una versión antigua a la actual. «correspondencia» dice dónde va cada misión antigua |
| `cargarProgreso()` | Lee los perfiles guardados (si el navegador no lo permite, se juega igualmente sin guardar) |
| `guardarProgreso()` | Guarda todo el estado (perfiles y ajustes) en localStorage; si el navegador no lo permite, el juego sigue funcionando sin guardar. |
| `temaActual()` | Devuelve el tema que está aplicado en la página: «claro» u «oscuro». |
| `aplicarTema(tema, guardar)` | Aplica el tema «claro» u «oscuro»: cambia el atributo de la página, el color de la barra del navegador y el texto accesible del botón, y lo guarda si se indica. |
| `alternarTema()` | Cambia del tema claro al oscuro (y al revés) y lo guarda. |
| `totalEstrellasDe(perfil)` | Suma las estrellas de todas las misiones de un perfil. |
| `totalEstrellasGanadas()` | Estrellas totales del perfil activo (0 si todavía no hay ninguno elegido). |
| `cantidadMisionesCompletadas()` | Número de misiones que ha completado el perfil activo. |
| `etapaCompletada(numeroEtapa)` | Indica si el perfil activo ha completado todas las misiones de una etapa. |
| `etapaDesbloqueada(numeroEtapa)` | La etapa 1 siempre está abierta; cada una de las demás se abre al completar la anterior. Si una etapa ya tiene misiones completadas (por ejemplo, tras migrar datos antiguos), también se considera abierta. |
| `misionDesbloqueada(numeroMision)` | Una misión está desbloqueada cuando lo está su etapa. |
| `diplomaDisponible()` | El diploma se consigue al completar la primera etapa |
| `nivelDelJugador(estrellas)` | Nivel del jugador (NPC, Aprendiz, Pro, Crack, Leyenda) según sus estrellas |
| `siguienteMisionPendiente()` | Primera misión desbloqueada que todavía no se ha completado (para el botón «Continuar») |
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
| `pintarMapa()` | Dibuja el mapa: héroe, zona «Hoy» y las cuatro etapas con sus misiones |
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
| `crearBotonesDeNavegacion(numeroMision)` | Crea los botones «Volver al mapa», «Ver mi diploma» y «Siguiente misión» |
| `pintarPanelFinal(contenedor, datos)` | Panel de fin de misión |

### 6. MOTOR 1: JUEGO DE TARJETAS (misiones 1, 4, 5, 8 y 11)

| Función | Descripción |
|---|---|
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
| `pintarMapaIA()` | Misión 10: pinta la guía de herramientas de IA, con filtros por categoría y la fecha de revisión. |

### 10b. MOTOR 5: CAZA DE ERRORES EN IMÁGENES (misión 13)

| Función | Descripción |
|---|---|
| `crearJuegoDeCaza(configuracion)` | Motor de caza de errores en imágenes (misión 13): en cada escena hay que tocar las zonas con fallos propios de una imagen creada con IA. Devuelve { reiniciar }. |

### 11. CONSTRUCCIÓN DE LAS VISTAS DE LAS MISIONES Y REGISTRO DE ACTIVIDADES

| Función | Descripción |
|---|---|
| `construirVistaMision(mision)` | Crea la pantalla de una misión a partir de sus datos |
| `construirVistasDeMision()` | Crea en la página la pantalla de cada una de las misiones. |
| `registrarActividades()` | Crea las pantallas de las misiones y registra cada actividad. Se vuelve a llamar si cambia el nombre de la guía. |
| `reconstruirActividades()` | Borra y vuelve a crear las pantallas y actividades (hace falta al cambiar el nombre de la guía) |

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
| `empezarRapido()` | Empieza una partida del modo rápido: baraja las tarjetas y pone en marcha la cuenta atrás de DURACION_RAPIDO segundos. |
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
| `anadirMensajeChat(autor, texto, regla)` | «regla» (opcional) son los datos de cómo decidió Byte; con ellos aparece el botón «¿Por qué has dicho eso?» |
| `responderEnChat(texto, estado, despuesDeResponder, regla)` | Respuesta de Byte dentro del chat, con «escribiendo…» antes (si no hay movimiento reducido) |
| `pintarSugerenciasChat()` | Crea los botones de sugerencia que hay bajo el chat; cada uno envía una pregunta ya escrita. |
| `reiniciarChat()` | Vacía el chat y borra lo que Byte recordaba (se usa al cambiar de perfil). |
| `abrirChat()` | Abre el panel del chat: lo muestra, oculta el globo, pone el saludo si está vacío y lleva el foco al campo de texto. |
| `cerrarChat(devolverFoco)` | Cierra el panel del chat y, salvo que se indique lo contrario, devuelve el foco al orbe. |
| `alternarChat()` | Abre el chat si está cerrado y lo cierra si está abierto. |
| `enviarPregunta(textoVisible, preguntaInterna)` | Envía una pregunta a Byte: la muestra como mensaje de la persona, obtiene la respuesta con las reglas y la publica en el chat. |
| `pintarGlosario(filtro)` | Pinta la lista del glosario filtrada por lo escrito (sin distinguir tildes ni mayúsculas) y ordenada por término. |
| `abrirGlosario(termino)` | Abre la ventana del glosario con el buscador ya relleno con un término (o vacío). |

### 14b. CEREBRO DE BYTE: una lista de reglas que se prueban por orden

| Función | Descripción |
|---|---|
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

### 14d. HERRAMIENTAS DE BYTE (pantalla): ventana con cuatro pestañas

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
| `usarImagenDeRespaldo(imagen)` | Si una imagen no carga (por ejemplo, sin conexión), se sustituye por un dibujo vectorial con su descripción |
| `prepararImagenes()` | Prepara las imágenes: si la imagen de la carpeta «imagenes» no existe, se dibuja un respaldo con su descripción |

### 17. VENTANA DEL VÍDEO Y EXPLICACIÓN EN DIAPOSITIVAS

| Función | Descripción |
|---|---|
| `activarHistoriaDeRespaldo()` | Cuando no hay vídeo, oculta el reproductor y muestra en su lugar la explicación en diapositivas. |
| `abrirVentanaVideo()` | Abre la ventana de la explicación animada e intenta reproducir el vídeo; si no se puede, usa las diapositivas. |
| `cerrarVentanaVideo()` | Cierra la ventana de la explicación animada. |
| `alCerrarVentana()` | Al cerrarse la ventana, pausa el vídeo y detiene el avance de las diapositivas. |
| `mostrarDiapositiva(nuevoIndice)` | Muestra la diapositiva indicada (el índice se limita a las que existen) y marca como activa solo esa. |
| `detenerHistoria()` | Detiene el avance automático de las diapositivas. |
| `alternarReproduccionHistoria()` | Pausa o reanuda el avance automático de las diapositivas. |

### 19. ARRANQUE DE LA APLICACIÓN

| Función | Descripción |
|---|---|
| `iniciarAplicacion()` | Arranca la aplicación: aplica los ajustes de lectura y el tema, carga los perfiles guardados, prepara el historial del navegador, el avatar y el chat, crea las pantallas de las misiones y abre la pantalla de perfiles. |


