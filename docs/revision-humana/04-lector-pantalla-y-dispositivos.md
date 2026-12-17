# 04 — Lector de pantalla y dispositivos físicos

**Proyecto:** Byte IA Academy (web educativa, 42 misiones, alumnado de
11-13 años, castellano y catalán)
**Hallazgo de la auditoría integral v3:** ACC-10 (pendiente humano)
**Fecha de preparación:** 17 de diciembre de 2026
**Estado: asumido por el responsable sin prueba física.** Juan Jose
Gonzalez Gasalla asumió el 17 dic 2026 publicar sin prueba con lector de
pantalla ni dispositivos físicos. No consta ninguna prueba con lector de
pantalla real ni con dispositivos físicos. Nada está publicado ni
desplegado.

## Declaración honesta de partida

**No se declara que la web cumpla WCAG 2.2 AA.** La asunción del
responsable no es una prueba ni una declaración de conformidad WCAG.
Esa declaración solo podrá hacerse cuando esta prueba esté hecha y
firmada, y aun así habrá que decir con qué lectores, aparatos y tareas
se probó.

Lo que sí consta, de la auditoría integral v3 y de las pruebas del
proyecto, es la parte automática:

- **axe-core: 0 violaciones** en los estados probados en navegador.
- **Contraste AA calculado** en tema claro y oscuro.
- Sin desbordamiento horizontal desde 320 px y objetivos táctiles
  principales de al menos 44 px, según la auditoría v3.
- Una matriz automática de **336 combinaciones emuladas** (42 misiones
  × 2 idiomas × 4 perfiles de pantalla) en verde, con capturas.

Emular un aparato en un ordenador no es probarlo en el aparato, y
ninguna prueba automática sustituye a un lector de pantalla real. Por
eso existe este documento.

## Qué se revisa

- Que la web se puede usar con un **lector de pantalla real** (el
  programa que lee la pantalla en voz alta para personas ciegas o con
  baja visión): recorrer el mapa, hacer una misión, responder una
  actividad, usar el chat y llegar al diploma solo con teclado y
  lector, sin ratón y sin ver la pantalla.
- Que funciona bien en **aparatos reales**: un móvil Android, un
  iPhone, una tableta y un portátil, tocando con el dedo, con
  distintos tamaños de pantalla y en vertical y horizontal.
- Que los textos que escucha quien usa lector de pantalla tienen
  sentido en castellano y en catalán (nombres de botones, títulos,
  avisos de acierto y error, progreso).

## Dónde está en el proyecto

Todas las rutas son dentro de la carpeta `byte-ia/`:

- `index.html` — la web completa, lista para abrir en cada aparato.
- `examen.html` — el examen final, también a probar.
- `docs/RESULTADOS_MULTIDISPOSITIVO.md` — resultados de la matriz
  automática de 336 combinaciones y sus límites, escritos sin
  maquillar: la emulación no equivale a dispositivo físico.
- `docs/guia/pruebas.md` — qué se ha probado automáticamente y qué no.
- `docs/guia/pendientes-humanos.md` — lector de pantalla y dispositivos
  físicos figuran allí como pendientes humanos.
- `pruebas/prueba_accesibilidad.py` — la comprobación automática de
  accesibilidad. Sirve como antecedente, no como sustituto.

## Guion de prueba: 5 tareas

Hacer las 5 tareas en cada combinación que se pruebe (lector y
aparato). No ayudar a la persona que prueba salvo que se atasque del
todo; anotar dónde se atasca. Si quien prueba es la misma persona que
firma, anotarlo también: lo ideal es que al menos una pasada la haga
una persona usuaria habitual de lector de pantalla.

**Combinaciones mínimas recomendadas:**

- **NVDA** (Windows) con teclado, en portátil.
- **VoiceOver** en iPhone o iPad, con gestos táctiles.
- **TalkBack** en móvil Android, con gestos táctiles.
- Sin lector, solo tacto: móvil Android, iPhone, tableta y portátil
  reales, en vertical y horizontal.

### Tarea 1. Entrar y orientarse

Abrir `index.html`, crear un perfil con un apodo y llegar al mapa de
etapas. Comprobar: el lector anuncia qué pantalla es, el selector
ES | CA se encuentra y se entiende, y se puede saber qué etapa está
abierta y cuál bloqueada.

### Tarea 2. Hacer una misión completa

Entrar en la misión 1, leer o escuchar la explicación, desplegar
«Quiero saber más», hacer la actividad hasta completarla y volver al
mapa. Comprobar: el orden de lectura tiene sentido, cada botón dice
qué hace, el acierto y el error se anuncian, y las estrellas ganadas
se pueden saber sin ver la pantalla.

### Tarea 3. Hablar con Byte y abrir el glosario

Abrir el chat de Byte, escribir una pregunta sencilla (por ejemplo,
qué es un «prompt») y leer la respuesta. Después abrir el glosario y
buscar un término. Comprobar: el campo de escritura está bien
etiquetado, la respuesta nueva se anuncia y el glosario se puede
recorrer y cerrar con teclado o gestos.

### Tarea 4. Cambiar de idioma y de ajustes

Cambiar a catalán con el selector ES | CA, comprobar que la web sigue
siendo usable y que el lector anuncia los textos en catalán, y volver
a castellano. Abrir los ajustes y activar y desactivar una opción
(por ejemplo, texto cómodo o menos movimiento). Comprobar: no se
pierde el sitio al cambiar de idioma y los ajustes se anuncian con su
estado.

### Tarea 5. Examen y diploma

Abrir `examen.html`, responder unas preguntas y llegar al final sin
enviar nada real. Y en la web principal, llegar a la pantalla del
diploma (o a la de compartir la tarjeta) y comprobar que se entiende
qué hay que hacer. Comprobar: cada pregunta y sus opciones se leen en
orden, se puede cambiar una respuesta y los avisos importantes se
anuncian.

En aparatos táctiles sin lector, repetir las tareas 1, 2 y 4 tocando
con el dedo, en vertical y horizontal, y anotar si algo se sale de la
pantalla, si los botones se pueden tocar sin fallar y si el texto se
lee bien con el tamaño de letra del aparato aumentado.

## Tabla de evidencia a rellenar

Una fila por combinación probada. «Resultado» es: OK, OK con
problemas (anotarlos) o No se pudo completar (anotar en qué tarea).

| Fecha | Aparato real (modelo y sistema) | Lector / navegador | Tareas 1-5 (OK / problemas) | Problemas encontrados | Persona que probó |
|---|---|---|---|---|---|
| | | NVDA + | | | |
| | | VoiceOver + | | | |
| | | TalkBack + | | | |
| | | Sin lector (táctil) | | | |
| | | Sin lector (táctil) | | | |
| | | | | | |

Idiomas probados (ES / CA): ______________

Versión probada (fecha de la web): ______________

## Qué significa firmar

Firmar significa que una persona ha hecho las 5 tareas en aparatos
reales y con lector de pantalla, ha rellenado la tabla de evidencia
con los aparatos y lectores concretos, y la web se puede usar así, o
ha anotado los problemas encontrados para corregirlos antes de dar la
prueba por buena.

Solo tras esta firma, y con la tabla rellena, se podrá valorar si se
declara conformidad con WCAG 2.2 AA, y en qué alcance. La firma no
autoriza a declarar más de lo probado: si solo se probó NVDA en
portátil, eso es lo que consta.

## Riesgo asumido sin la prueba

El responsable asumió publicar sin esta prueba. Aun así, no se puede
afirmar que la web es accesible (ni WCAG 2.2 AA ni equivalente) ni que
funciona en los aparatos reales del alumnado; solo que pasa las
pruebas automáticas citadas arriba. Publicar sin esto arriesga dejar
fuera justo a quien más necesita la accesibilidad, y descubrir en el
aula problemas que en emulación no se ven (gestos, voz del lector,
tamaños reales, rendimiento en aparatos viejos).

## Registro de asunción

**Estado: asumido por el responsable sin prueba con lector de pantalla
ni dispositivos físicos.**

| Firma | Nombre y apellidos | Aparatos y lector probados | Fecha |
|---|---|---|---|
| Asunción registrada | Juan Jose Gonzalez Gasalla | Ninguno: sin prueba física ni lector de pantalla | 2026-12-17 |

Observaciones: asunción del responsable; no consta prueba real y no se
declara conformidad WCAG. La tabla de evidencia queda vacía porque no
se hizo la prueba.
