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
| `index.html` | Archivo ensamblado y publicable: {{TAM_HTML}}. Contiene un `<style>` y dos `<script>` en línea. |
| `examen.html` y `docente/corregir.html` | Las dos páginas del examen: la del alumnado (sin respuestas) y la del docente (con claves y rúbricas). Las genera el ensamblador. |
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
- **Byte**, una guía con chat. Es un **bot de reglas**, no una IA generativa: una lista de {{N_REGLAS}} reglas que se prueban por orden (sección 14b del código). Puede explicar cómo ha decidido cada respuesta.
- **Herramientas de Byte**: detector de datos personales, mejorador de prompts, comprobador de bulos y repaso del glosario. Funcionan íntegramente en el navegador.
- **Perfiles locales** (hasta {{MAX_PERFILES}} por dispositivo) con exportación e importación en JSON.
- **Escuchar el temario**: cada misión tiene una barra para oír su teoría en voz alta, con pausa, parada, tres velocidades y selector de voz. Elige sola la voz en español más natural: «Google español» en Chrome, las voces «Natural» en Edge y las «mejoradas» en Safari (ver [11](#11-seguridad-y-riesgos)).
- **Examen** de 20 preguntas (`examen.html`) con **corrección asistida** para el docente (`docente/corregir.html`): el test se corrige solo y las respuestas escritas se corrigen con rúbrica, con sugerencias que el docente confirma (ver [6.13](#613-examen-en-la-web)).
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
| Estilos | Un único CSS en línea: {{N_VARIABLES_CSS}} variables en `:root`, {{N_MEDIA}} `@media`, {{N_KEYFRAMES}} `@keyframes`, 3 `@font-face` | **[Hecho]** |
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

{{TABLA_NIVELES}}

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
