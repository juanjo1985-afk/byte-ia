# Volver a una versión anterior sin Git

Esta guía sirve para recuperar una versión anterior de Byte IA Academy
**desde el zip de entrega**, sin necesitar la carpeta `.git` ni saber
programar. La entrega no lleva `.git` a propósito: la vuelta atrás se
hace con el zip de la versión anterior, que hay que guardar siempre.

## La regla de oro

**No borres el zip de la versión anterior.** Cada entrega nueva se guarda
junto a la anterior, con su fecha en el nombre. Sin ese zip —y sin el
repositorio Git local de quien mantiene el proyecto— no hay vuelta atrás
posible: el zip actual no contiene las versiones viejas dentro.

Versiones anteriores conocidas (17 de diciembre de 2026):

| Versión | Zip que hay que conservar | Huella Git (commit) |
|---|---|---|
| v3 | `byte-ia-academy-todo-2026-12-17-teorias-es-ca-completo-v3.zip` | `2dcf7f2887b2acaef276c505c5ea9e5b7679767b` |
| v4 | `byte-ia-academy-todo-2026-12-17-auditoria-v3-aplicada-v4.zip` | `210cacd1a23c03acfb06d4c90062b03884a6d002` |
| v5 | `byte-ia-academy-todo-2026-12-17-cierre-v5.zip` | La huella del último paso incluido va en el LEEME de la entrega v5, porque un archivo no puede contener su propia huella. |

## Huellas de los cambios del Bloque 5

Cada cambio se guardó como un paso separado en el repositorio local.
Estas huellas permiten a quien tenga ese repositorio volver a un punto
exacto; quien solo tenga los zips usa el procedimiento de abajo.

| Paso | Huella Git (commit) |
|---|---|
| Cambio 1 · Catalán de seguridad (CON4-01/15) | `ec43ffaa3ebf8f243b4dc093f02ea400b7171e08` |
| Cambio 2 · Herramientas externas (CON4-02/03) | `572c77b78338d6ccadb48dc5f32a36262c035410` |
| Cambio 3 · Nombre accesible (ACC4-01) | `e5d6a4bba86cb2d91dd5fe42b536fd7aa2132388` |
| Cambio 4 · Pregunta de la misión 14 (caso 12) | `c0bce1d744fa435a9cc443671ac9f03cf8b37e3a` |
| Cambio 5 · Contenido escapado (SEG4-01) | `33783094b3eb232d8b85171528f37f7370230009` |
| Cambio 6 · CI por SHA y cabeceras (caso 24) | `b46a639d3b61671646745b96ccaf8c7276bb1880` |
| Cambio 7 · Validador de materias (MM4-01/02) | `aef71566d5e10ee4b403c5f76ae9fcba1a80035c` |
| Cambio 8 · Esta guía y arreglo de la prueba del examen (DOC4-01) | El paso que añade este archivo; su huella se anota en el LEEME de la entrega que lo incluya, porque un archivo no puede contener su propia huella. |

## Huellas de Quick Wins y estructurales (cierre v5)

| Paso | Huella Git (commit) |
|---|---|
| Quick Win 1: tipografías del sistema como diseño (caso 13) | `c60911ec2fa4ef622d15dd0fceafc54962190cd1` |
| Quick Win 2: cifras QA con origen y evidencia fechada (caso 18) | `e7c5670dd03884361cec4a7e56fe770ff79fb067` |
| Quick Win 3: encabezados misión/reto/rápido y prueba de skins por texto visible (caso 19) | `12765d9d6e2089813f8c873720cfa37ec4e495b7` |
| Quick Win 4: reflow de perfiles/avatar a 256 y 320 px (caso 20) | `786e5b3ae78713d965b0b189767a48465b98e2f7` |
| Quick Win 5: aviso antes de cambiar idioma en examen de bloque (caso 21) | `496f27758599d6657fc81f4121d2cbf3d046b573` |
| Quick Win 6: copias corruptas caducan a 30 días y se borran al borrar perfiles (caso 22) | `4232287f45a261e3cf72330290fc4ab46143d265` |
| Quick Win 7: confirmación reforzada sin PIN al exportar y borrar (caso 23) | `167879f87742c26c9c1912b5989e9fd51b71407b` |
| Quick Win 8: nombre de materia en el idioma activo en el mapa (caso 26) | `858279b54960df3814f67f8f42133734df3b6b4e` |
| Quick Win 9: terminal y Python explicados en el manual (caso 27) | `72d0379c8fd0e073288e8da3deca7f9cce9705d1` |
| Quick Win 10: MkDocs strict en verde, 9 páginas en navegación y docstring (caso 28) | `9b10408f9aca7a3e5ea825cb87d4a8c9f8bf62bf` |
| Quick Win 11: deriva CI sobre todas las materia-*.html (caso 29) | `0881865d1c30c031d6afcc70dfa1f8377771924e` |
| Estructural 1 (caso 14): partir la misión 5 en dos, 42 misiones | `5c60677d0d4d9ccfbff23190b9a2249bc1f2de52` |
| Estructural 2 (caso 16): diccionario catalán sin document.write | `a46c96b6c22adb46cf7b7a8a655fcb68f42ecf6c` |
| Estructural 3 (caso 17): progreso de materia genérica normalizado | `755562a12d3bf548daaa88109e722d3143eea814` |
| Estructural 4 (caso 25): guía de materias con ejemplo JSON completo | `341e8cfcfd3f472c57c6acc5b301f92dd2006dfc` |
| Estructural 5 (caso 34): paquete BAJO por subpaquetes | `ced93c4f68692ff1fc942cff4cddb860c0049ca0` |

## Procedimiento, paso a paso

1. **Cierra la web** en el navegador.
2. **Aparta la versión actual, no la borres.** Cambia el nombre de su
   carpeta añadiendo la fecha y «apartada», por ejemplo
   `byte-ia-2026-12-17-apartada/`. Así, si la vuelta atrás no convence,
   se puede deshacer.
3. **Descomprime el zip de la versión anterior** en una carpeta nueva.
   En los zips de entrega v3 y v4, dentro hay una carpeta con el nombre
   de la entrega y, dentro de ella, `proyecto/`: esa carpeta `proyecto/`
   es la web completa.
4. **Comprueba antes de sustituir nada:** abre `proyecto/index.html`
   con doble clic y mira que se ve la pantalla de perfiles y el mapa;
   abre también `proyecto/examen.html`. Cambia el idioma a catalán y
   vuelve a castellano. Si algo no abre, no sigas: la copia apartada
   sigue intacta.
5. **Si la comprobación va bien**, usa esa carpeta como la versión en
   uso. No mezcles archivos de la versión apartada con los de la
   recuperada: en especial, `traducciones-ca.js` debe ser el de la
   misma versión que `index.html` y `examen.html`.
6. **Anota qué has hecho** (fecha, de qué versión a cuál y por qué) en
   el mismo sitio donde guardas los zips. La carpeta apartada se puede
   borrar cuando la versión recuperada lleve unos días funcionando.

## Qué pasa con el progreso del alumnado

El progreso (perfiles, estrellas, avatar) vive en el navegador de cada
aparato, no en estas carpetas. Volver a una versión anterior **no borra**
ese progreso, pero tampoco lo restaura si se perdió. Para eso está la
copia de perfiles que se descarga desde la propia web.

## Si tienes el repositorio Git local

Quien mantenga el proyecto con su repositorio local puede, además, mirar
un paso concreto con `git checkout <huella>` (solo mirar) o descartar
todo lo posterior con `git reset --hard <huella>` (destructivo: hacer
antes una copia de la carpeta y guardar el zip de la versión actual).
Esto es opcional: el procedimiento con zips de arriba no lo necesita.

## Antes de entregar una versión nueva

1. Guarda el zip de la versión que se va a sustituir.
2. Fabrica el zip nuevo con `python3 herramientas/empaquetar.py`:
   sale reproducible (el mismo contenido da el mismo zip byte a byte) y
   sin `.git`, sin material privado del docente y sin generados.
3. Anota en el LEEME de la entrega la huella del último paso incluido.
4. Comprueba el zip nuevo descomprimiéndolo en una carpeta limpia y
   abriendo `index.html` desde ahí, como en el paso 4 de arriba.
