# Decisiones registradas en la ronda v4 (17 de diciembre de 2026)

Decisiones de Juanjo al revisar uno a uno los 48 casos de la auditoría
integral v3. Se aplicó todo salvo PRIV-V3-05, aparcado.

## SEG-V3-03 — Actividades formativas con respuesta en el archivo

Las actividades de las misiones guardan su respuesta correcta en el
JSON público. Decisión: se acepta como **evaluación formativa**, no
como examen seguro. Queda declarado en la ficha para docentes
(`para-docentes-texto`) en castellano y catalán. Quien necesite una
nota fiable debe usar el examen final con la corrección docente.

## SEG-V3-04 — Huella de los exámenes de bloque: ofuscación declarada

Los exámenes de bloque no llevan la respuesta en claro, sino una
huella (doble FNV-1a). Decisión: se declara que es **ofuscación, no
secreto**: con tiempo y acceso al archivo se puede deducir la opción
correcta probando las cuatro. No se corrige fuera del cliente porque
la web funciona sin servidor; queda declarado junto a SEG-V3-03.

## UX-02r — Cajón docente sin PIN, riesgo documentado

El cajón de docentes (desbloquear etapas, copias de perfiles) sigue
**sin PIN**, por decisión expresa. Riesgo aceptado y documentado: en
un dispositivo compartido, quien abra la web puede desbloquear etapas
y exportar o borrar perfiles. No contiene claves de examen ni datos
personales más allá de los perfiles locales. Si el aula lo exige, un
PIN sería una mejora futura, no un arreglo de esta ronda.

## PRIV-V3-05 — Aparcado

Modo aula / caducidad de perfiles: **no aplicado**, por decisión de
Juanjo. Los perfiles siguen guardándose en el dispositivo hasta que
se borren a mano.

## QA-V3-11 — Alcance exacto del «100 %» de cobertura

- Python: 100 % de líneas y ramas de `herramientas/*.py`
  (configuración `pruebas/unitarias/python/.coveragerc`, fail_under=100).
  No cubre `pruebas/*.py` de QA con navegador.
- JavaScript: 100 % de líneas, sentencias, funciones y ramas de
  `fuente/js/*.js` más `herramientas/inventario_logica.js`
  (configuración `pruebas/unitarias/js/vitest.config.js`, all=true).
  No cubre plantillas HTML/CSS, el arnés de pruebas ni
  `herramientas/inventario_actividades.js` (su lógica pura sí entra).
Cada vez que un documento cite el 100 %, debe citar este alcance.

## TEC-V3-02 — Cifra «37/37» no reproducible

La cifra de QA de contenido JSON citada en documentos de la v3
(«37/37») no se reprodujo tal cual en la auditoría. En la v4 solo se
citan cifras ejecutadas en la corrida final de esta ronda, con su
fecha, en `docs/ESTADO_Y_PENDIENTES_V4.md` y en el LEEME de entrega.

## DOC-03 — Git local y cómo volver atrás

Repositorio git local, sin push. Línea base v3: commit `2dcf7f2`.
Bloque 5 cambio 8 (DOC4-01, 17 dic 2026): la vuelta atrás ya no depende
de ese repositorio, porque el zip de entrega no lleva `.git`. El
procedimiento ejecutable desde el zip de la versión anterior, con las
huellas de v3, v4 y de los cambios 1 a 7 del Bloque 5, está en
`docs/VOLVER_ATRAS.md`, incluido en la entrega. Con el repositorio local
sigue valiendo `git checkout <huella>` (solo mirar) o
`git reset --hard <huella>` (descartar lo posterior, destructivo: hacer
antes una copia y guardar el zip actual).

## SEG-V3-10 — Cabeceras HTTP y acciones de CI

Ejemplo de cabeceras para un futuro despliegue en
`docs/ejemplos/cabeceras-http.md` (no se ha desplegado nada ni elegido
proveedor). Bloque 5 cambio 6 (17 dic 2026): las acciones de GitHub de
`.github/workflows/` quedan fijadas por SHA completo, verificado ese
día contra las etiquetas de cada repo oficial `actions/*` con
`git ls-remote`, sin subir de versión mayor: checkout v4.4.0,
setup-python v5.6.0, setup-node v4.4.0, upload-artifact v4.6.2,
upload-pages-artifact v3.0.1 y deploy-pages v4.0.5, con la versión en
comentario para Dependabot. Queda pendiente solo comprobar las
cabeceras reales en un despliegue de prueba autorizado.

## Caso 13 — Tipografías del sistema como diseño

Decisión de Juanjo (17 dic 2026, Quick Win #1 del Bloque 5): asumir
las tipografías del sistema como diseño, en vez de aportar archivos
`.woff` de terceros. Se retiran los `@font-face` locales y los nombres
Unbounded, Inter y JetBrains Mono de las pilas de `fuente/estilos.css`;
títulos y texto usan `system-ui` y equivalentes, y cifras/código la
pila monoespaciada del sistema. No se distribuye ni se pide ningún
archivo de letra, así que no hay 404 de fuentes ni licencia de
tipografía aplicable a lo servido; `tipografias/LICENCIAS.txt`, NOTICE
y AVISO_LEGAL quedan coherentes con esto. No se aplica ningún estilo
9–16: eso sigue pendiente de elección. La firma legal sigue pendiente
y `LICENCIA_PUBLICADA=false`.

## Caso 14 — La misión 5 se parte en dos (42 misiones)

Decisión de Juanjo (17 dic 2026, Estructural #1): partir la antigua
misión 5 («Cómo aprende una IA de verdad», primer muro cognitivo) en
dos: nueva 5 «Reglas frente a datos: cómo aprende una IA» (ejemplo
resuelto y glosas previas, actividad de tarjetas regla/ejemplos/
predicción) y nueva 6 «Dentro del modelo: red neuronal y errores»
(red neuronal, parámetros, falso positivo, con/sin etiquetas y la
actividad de clasificar mensajes). Consecuencias lógicas aplicadas:
42 misiones, etapa 2 con 5 misiones, 126 estrellas, examen final de
las misiones 1 a 15 con 24 preguntas y 12 puntos (pregunta 24 nueva,
clave docente pendiente junto a 21, 22 y 23), exámenes de bloque de
la etapa 2 cubriendo las misiones 5–9, glosas previas en las nuevas
16 y 22 (antiguas 15 y 21) y matriz definida como 336 combinaciones
(42 × 2 × 4), pendiente de reejecutar en el cierre v5. El progreso
guardado se migra sin pérdida (versión 4 del almacén): quien completó
la antigua 5 queda con las nuevas 5 y 6 completadas y sus estrellas,
y las antiguas 6–41 pasan a 7–42, también al importar una copia
antigua. La validación docente 41/41 anterior no cubre las dos
mitades: quedan registradas como pendientes de validación, sin firma
ficticia. Nada publicado; `LICENCIA_PUBLICADA=false`.
