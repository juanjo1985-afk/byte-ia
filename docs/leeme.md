<!-- Generado desde LEEME.md (raíz), fuente única; no editar a mano: regenerar con la guarda de test_leeme_unificado.py. -->

# Léeme primero: Byte IA Academy, explicado sin tecnicismos

## Qué es esto

**Byte IA Academy** es una web para aprender qué es la inteligencia artificial (la IA) jugando.
Está pensada para **familias en casa** (decisión de Juanjo del 17 dic 2026): **aprender IA jugando, sin cuentas y sin que los datos salgan del dispositivo**. Es para alumnado de **1.º de ESO (11-13 años, fijado por Juanjo el 17 dic 2026)** y funciona en el móvil, la tableta y el ordenador. Cada familia es responsable de los datos guardados en su dispositivo; Juan Jose Gonzalez Gasalla consta como responsable del proyecto y de sus firmas, pero no recibe esos datos.

Dentro hay:

- **42 misiones** repartidas en **15 etapas** (como los niveles de un juego). Cada misión tiene
  una explicación corta y una actividad para practicar. Se pueden ganar hasta **126 estrellas**
  (3 por misión).
- **Byte**, una guía con la que se puede hablar escribiendo en un chat. Ojo: Byte no es una IA
  de verdad, es un programa con reglas escritas a mano. Si no sabe algo, lo dice.
- **Herramientas** para practicar: detectar datos personales, mejorar instrucciones para una IA,
  comprobar bulos (noticias falsas), diseñar un agente de mentira, un glosario de palabras, etc.
- **Exámenes cortos** al final de cada etapa y un **examen de las misiones 1 a 15** de 24 preguntas.
- La web se ve en **castellano**: el catalán está **desactivado hasta su revisión humana**
  (decisión del 18 dic 2026; el contenido catalán se conserva y se reactivará tras revisarlo).

El progreso (estrellas, misiones hechas, avatar) se guarda **solo en el navegador de ese
aparato**. No hay cuentas, no se pide ningún dato personal y nada se envía a internet.

## Cómo abrirlo y usarlo, paso a paso (sin instalar nada)

No hay que instalar ningún programa. Solo hace falta un navegador (Chrome, Edge, Safari,
Firefox…).

1. Busca el archivo **`index.html`** en esta carpeta.
2. Haz **doble clic** sobre él. Se abrirá en tu navegador, como una página web normal.
   Funciona también sin internet (salvo los enlaces a recursos externos y las voces «por internet»
   que un adulto elija expresamente; por defecto la lectura en voz alta usa solo voces del aparato).
3. La primera vez te pedirá crear un **perfil**: escribe un nombre o un apodo (mejor un apodo,
   no el nombre completo) y elige un avatar. En el mismo aparato puede haber varios perfiles.
4. Verás el **mapa de etapas**. Al principio solo está abierta la etapa 1. Cada etapa tiene
   varias misiones y un examen corto al final: para abrir la siguiente etapa hay que hacer sus
   misiones y aprobar ese examen. Al aprobar el examen de la etapa 4 se abren de golpe las
   etapas 5 a 15, y se pueden hacer en el orden que se quiera.
5. Dentro de una misión: primero se lee la **explicación** (también se puede **escuchar en voz
   alta** con la barra «Escuchar la teoría») y después se hace la **actividad**. Según cómo se
   haga, se ganan 1, 2 o 3 estrellas. Se puede repetir para mejorar.
6. Arriba tienes el botón de
   **Byte** para preguntarle cosas, las **Herramientas de Byte** y el **glosario** (un
   diccionario de las palabras difíciles).
7. Para el **examen de las misiones 1 a 15**, abre el archivo **`examen.html`** de la misma manera (doble clic).
   La parte de test se corrige sola; las respuestas escritas las corrige el docente con una
   guía de corrección.

Dos avisos importantes:

- **`traducciones-ca.js` debe quedarse junto a `index.html` y `examen.html`**: es el diccionario catalán, **en uso** por el ensamblador y las pruebas; con el catalán desactivado no se carga ni se publica (fuera de `dist-publico/`), pero no sobra: se conserva en el repo y es la fuente para reactivarlo.
- **`index.html` y `examen.html` no se editan a mano.** Son archivos que se fabrican
  automáticamente a partir de las carpetas de abajo. Si escribes algo en ellos, se perderá la
  próxima vez que se fabriquen. Para cambiar textos o misiones, mira la
  [guía para añadir temario nuevo](GUIA_NUEVO_TEMARIO.md).
- **La puerta legal está abierta**: el responsable del proyecto aprobó las licencias el
  17 dic 2026, sin revisión jurídica externa. Eso no publica nada por sí solo: desplegar en
  internet sigue siendo un paso aparte, con autorización y destino elegidos. Está explicado en
  `REGISTRO_REVISION_LEGAL.md` y en `AVISO_LEGAL.md`.

## Qué es cada carpeta, en lenguaje simple

Piensa en esto como una cocina: `contenido/` son los ingredientes (los textos), `fuente/` es la
receta y los fogones (el programa), y `index.html` es el plato ya servido.

| Carpeta o archivo | Qué es, en simple |
|---|---|
| `index.html` | La web completa, ya fabricada y lista para abrir. No se edita a mano. |
| `examen.html` | El examen final del alumnado, también ya fabricado. No lleva las respuestas. |
| `materia-prueba.html` | Una materia de prueba pequeña (números pares e impares) que demuestra que se pueden añadir materias nuevas solo con textos, sin tocar el programa. |
| `LEEME.md` | Este archivo: la explicación para quien llega sin saber nada. |
| `README.md` | La explicación más completa y más técnica del proyecto. |
| `contenido/` | **Todos los textos de la web**: misiones, etapas, glosario, preguntas, frases de Byte… Están en archivos `.json` (un formato de texto ordenado con llaves y comillas; se explica en la [guía de temario](GUIA_NUEVO_TEMARIO.md)). En `contenido/es/` está el castellano, en `contenido/ca/traducciones.json` el diccionario al catalán y en `contenido/esquemas/` las reglas de forma que deben cumplir esos archivos. **Si quieres cambiar un texto, es aquí.** |
| `fuente/` | El programa que hace funcionar la web (el «motor»): cómo se pintan las misiones, cómo se corrigen las actividades, cómo se guarda el progreso. Solo hace falta tocarlo si se programa. |
| `herramientas/` | Programitas de ayuda para quien mantiene la web: `ensamblar.py` fabrica `index.html` y `examen.html` a partir de `contenido/` y `fuente/`; `validar_contenido.py` comprueba que los archivos de textos están bien escritos. |
| `pruebas/` | Comprobaciones automáticas: programas que abren la web ellos solos, juegan las misiones y avisan si algo se ha roto. Dentro, `pruebas/unitarias/` guarda las comprobaciones pequeñas de piezas sueltas. |
| `` | Documentación: notas sobre cómo está hecho todo, qué falta por hacer y los resultados de las comprobaciones. Empieza por `ESTADO_Y_PENDIENTES_V4.md`. |
| `modulos/` | Una descripción ordenada del temario por módulos (qué misiones hay, de qué tipo es cada actividad). Es información de apoyo; los textos que se ven en la web viven en `contenido/`. |
| `tipografias/` | Solo el registro de la decisión de usar las letras del sistema; no se distribuye ninguna fuente de terceros. |
| `dist-publico/` | Carpeta que se fabrica sola con **solo** los archivos que se pueden publicar. No se edita a mano ni se toca: se regenera. |
| `site/` | Documentación ya fabricada para leer en el navegador. Tampoco se edita ni se entrega: se regenera. |
| `.github/` | Instrucciones para que GitHub ejecute comprobaciones automáticas. No hace falta tocarlo para usar la web. |
| `AVISO_LEGAL.md`, `LICENSE`, `NOTICE` | Los avisos legales y la licencia, aprobados por el responsable el 17 dic 2026 sin revisión jurídica externa. |
| `requisitos.txt`, `requisitos-dev.txt` | Listas de programas extra que solo necesita quien ejecuta las pruebas automáticas. Para abrir la web no hace falta ninguno. |

La carpeta `docente/` (la corrección del examen con las respuestas) **no viene en esta copia a
propósito**: es privada y nunca debe publicarse.

## Dónde están las capturas, la documentación y las pruebas

- **Capturas de pantalla**: se hizo una comprobación gigante de las 42 misiones en castellano y
  catalán en 4 tamaños de pantalla (42 × 2 × 4 = **336 combinaciones**, reejecutada en el cierre v5 del 17 dic 2026: **336/336 correctas**, ver `EVIDENCIA_QA_2026-12-17.md`). Las
  capturas se guardan en `pruebas/salida/matriz-336/capturas/` cuando se ejecuta esa
  comprobación, y en el archivo comprimido (`.zip`) de la entrega vienen además ordenadas en
  **galerías** para verlas sin ejecutar nada. El resumen escrito está en
  `RESULTADOS_MULTIDISPOSITIVO.md`. Si en tu copia no está la carpeta de capturas, es
  normal: se genera al ejecutar la comprobación y no se guarda en el repositorio.
- **Documentación**: `README.md` (visión general), `DOCUMENTACION_TECNICA.md` (detalle técnico)
  y la carpeta `` (estado, pendientes y notas de cada parte). Para añadir temario nuevo,
  la [guía paso a paso](GUIA_NUEVO_TEMARIO.md).
- **Pruebas**: la carpeta `pruebas/`. Las hay que miran los archivos sin abrir la web (rápidas)
  y las que abren la web en un navegador automático y juegan las misiones (lentas). No hace
  falta ejecutarlas para usar la web; sirven para comprobar que un cambio no ha roto nada.

## Si quieres cambiar algo

- **Volver a una versión anterior sin Git**: **[guía de vuelta atrás](VOLVER_ATRAS.md)**.
- **Manual por tareas** (usar en clase, cambiar textos, corregir el examen, publicar cuando se
  abra la puerta legal, recuperar una versión y problemas frecuentes):
  **[manual de administración por tareas](guia/manual-administracion.md)**.

- **Cambiar un texto, una explicación o una pregunta**: se edita el archivo que toque dentro de
  `contenido/`, se comprueba con `herramientas/validar_contenido.py` y se vuelve a fabricar la
  web con `herramientas/ensamblar.py`. Todo eso, explicado paso a paso y sin dar nada por
  sabido, está en la **[guía para añadir temario nuevo](GUIA_NUEVO_TEMARIO.md)**.
- **Añadir una misión entera nueva** de IA: además de los textos, hace falta un trozo pequeño de
  programa que conecte su actividad. La guía lo explica con un ejemplo completo y copiable, y
  dice con claridad qué parte puede hacer cualquiera y qué parte necesita a una persona que
  programe.
- **Añadir una materia nueva entera**: eso sí es solo textos. Se copia la carpeta de la materia
  de prueba, se cambian los textos y al fabricar la web aparece enlazada desde el mapa, con sus
  misiones, su examen y su diploma. Está explicado en `guia/materias.md`.
