# Guía paso a paso: añadir temario nuevo a Byte IA Academy

Esta guía es para quien quiere **cambiar textos o añadir una misión nueva** sin ser programador o
programadora. Todo se explica desde cero. Si solo quieres usar la web, empieza por el
`LEEME.md` de la raíz del repositorio.

## Antes de empezar: qué se puede hacer solo con textos y qué no

Los textos de la web (misiones, explicaciones, preguntas, frases de Byte…) viven en archivos de
la carpeta `contenido/`. Esos archivos acaban en `.json`: son texto normal, ordenado con llaves
`{ }`, corchetes `[ ]` y comillas `" "`. Editarlos es como editar una ficha muy ordenada.

Hay dos tipos de cambio, y conviene no confundirlos:

1. **Cambiar o ampliar lo que ya existe** (un texto, una explicación, las situaciones de una
   actividad que ya funciona, una palabra del glosario, una pregunta de examen): se hace
   **solo editando archivos de `contenido/`**. No hace falta programar.
2. **Añadir una misión entera nueva**: los textos van en `contenido/`, pero la **actividad**
   (el juego que se juega dentro de la misión) la pone en marcha el programa, misión a misión.
   Si solo añades los textos, la misión aparecerá en el mapa con su explicación, pero la zona
   de la actividad quedará **vacía** y la misión no se podrá completar ni dará estrellas. Para
   que funcione del todo hacen falta **dos bloques pequeños de código**, copiados de una misión
   parecida que ya existe. En esta guía van escritos y listos para copiar, pero lo prudente es
   que esa parte la haga o la revise una persona que programe. No dejes nunca una misión a
   medias publicada: además de no poder completarse, bloquearía el examen de su etapa, porque
   ese examen pide tener hechas todas las misiones de la etapa.

En esta guía haremos el caso completo con un ejemplo realista: una **misión 42** nueva,
«Comprueba antes de compartir», al final de la etapa 15, con una actividad de elegir la mejor
decisión en tres situaciones (el mismo tipo de actividad que la misión 41, por eso el código se
puede copiar de ella).

## Reglas de oro

- **Nunca edites `index.html` ni `examen.html`.** Se fabrican solos a partir de `contenido/` y
  `fuente/`. Todo lo que escribas en ellos se perderá al volver a fabricarlos.
- **Haz una copia de seguridad antes de tocar nada.** Copia los archivos que vayas a cambiar a
  otra carpeta (por ejemplo `copia-antes/` fuera del proyecto) o duplícalos con otro nombre.
  Así deshacer es simplemente volver a poner los originales (ver «Cómo deshacer» al final).
- **Un cambio cada vez, y comprueba.** Si algo falla, sabrás qué lo ha causado.
- **No publiques nada en internet** sin la revisión legal pendiente (ver el LEEME). Trabajar en
  tu propio aparato no tiene problema.

## Cómo se escribe un archivo JSON (lo mínimo que necesitas saber)

- Los textos van **entre comillas rectas**: `"titulo": "Comprueba antes de compartir"`. Las
  comillas «de imprenta» (“ ”) que pone a veces el procesador de textos **rompen** el archivo.
  Edita con un editor de texto sencillo (Bloc de notas, TextEdit en modo texto plano, VS Code…)
  y nunca con Word.
- Cada dato lleva su **nombre**, dos puntos y su valor: `"numero": 42`.
- Los números y las palabras `true` (sí) y `false` (no) van **sin comillas**: `"correcta": true`.
- Entre un dato y el siguiente va una **coma**. Después del último dato de un bloque **no** va
  coma. La coma de más o de menos es el error más frecuente.
- Las llaves `{ }` agrupan los datos de una cosa (una misión, una situación). Los corchetes
  `[ ]` hacen listas (la lista de misiones, la lista de opciones).
- Si un texto lleva comillas dentro, se escriben con una barra delante: `\"`. Por eso el dibujo
  de la misión de ejemplo lleva tantas barras: es normal, cópialo tal cual.

## Qué archivo hay que tocar para cada cosa

| Quieres… | Archivo |
|---|---|
| Cambiar o añadir una misión (título, explicación, actividad) | `contenido/es/datos.json` |
| Cambiar la frase de ayuda («Pista: …») de una misión | `contenido/es/frases.json` |
| Traducir al catalán cualquier texto nuevo | `contenido/ca/traducciones.json` |
| Añadir una pregunta al examen de una etapa | `contenido/es/examenes-bloque.json` |
| Cambiar textos de botones y mensajes de la web | `contenido/es/textos.json` (mejor con ayuda técnica: se piden por clave) |
| Conectar la actividad de una misión nueva | `fuente/js/js_datos.js` y `fuente/js/js_motores.js` (código; ver paso 6) |

Las reglas de forma de estos archivos están en `contenido/esquemas/`. No hace falta leerlas:
el comprobador del paso 7 las aplica por ti. Eso sí, ten en cuenta que el comprobador revisa
que los archivos estén bien escritos y completos, pero **no** comprueba que una misión nueva
tenga su actividad conectada ni que los totales cuadren. Eso lo compruebas tú en el navegador
(paso 8).

## El ejemplo completo: misión 42 «Comprueba antes de compartir»

### Paso 1. Copia de seguridad

Copia estos archivos a una carpeta segura fuera del proyecto:
`contenido/es/datos.json`, `contenido/es/frases.json`, `contenido/ca/traducciones.json`,
`fuente/js/js_datos.js` y `fuente/js/js_motores.js`.

### Paso 2. Los totales y la etapa (en `contenido/es/datos.json`)

Abre `contenido/es/datos.json` y busca (Ctrl+F o Cmd+F) estos dos datos cerca del principio.
Cambia el número de misiones de 41 a 42 y el de estrellas de 123 a 126 (cada misión da 3):

```json
 "TOTAL_MISIONES": 42,
 "TOTAL_ESTRELLAS": 126,
```

Después busca `"listaEtapas"` y dentro de ella la etapa 15 (la última). Añade el 42 a su lista
de misiones. Quedará así:

```json
  {
   "numero": 15,
   "nombre": "Etapa 15: Criterio con IA",
   "resumen": "Cómo escribe una IA, cuánto gasta, cómo detectar voces e imágenes falsas y cuándo es mejor no usarla.",
   "misiones": [
    38,
    39,
    40,
    41,
    42
   ]
  }
```

Si no añades el 42 aquí, la misión no aparecerá en el mapa aunque exista.

### Paso 3. La ficha de la misión (en `contenido/es/datos.json`)

Busca `"listaMisiones"`. Es la lista de las 41 fichas de misión. Ve a la última (la número 41,
«Cuándo no usar IA»), y justo después de su llave de cierre `}` pon una coma y pega esta ficha
nueva. Cada campo significa:

- `numero` y `etapa`: el número de la misión y la etapa a la que pertenece.
- `insignia`: el nombre del premio que se gana al completarla.
- `titulo` y `resumen`: lo que se ve en la tarjeta del mapa.
- `icono`: el dibujito de la tarjeta, escrito en un formato llamado SVG. Copia este tal cual o
  copia el de otra misión; no lo escribas a mano.
- `explicacion`: la teoría de la misión. Lleva marcas como `<h3>` (título), `<p>` (párrafo) y
  `<li>` (punto de una lista). Puedes copiar la estructura y cambiar los textos.
- `tituloActividad` e `introduccionActividad`: el título y la frase de arranque de la actividad.

```json
  {
   "numero": 42,
   "etapa": 15,
   "insignia": "Ojo antes de compartir",
   "titulo": "Comprueba antes de compartir",
   "resumen": "Antes de reenviar un mensaje o una foto, aprende a pararte y comprobar de dónde viene.",
   "icono": "<svg viewBox=\"0 0 64 64\" aria-hidden=\"true\" focusable=\"false\"><circle cx=\"32\" cy=\"32\" r=\"26\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"4\"/><path d=\"M20 33l8 8 16-18\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"5\" stroke-linecap=\"round\"/></svg>",
   "explicacion": "\n          <h3>Parar, mirar y comprobar</h3>\n          <p>Un mensaje puede parecer urgente y aun así ser falso. Antes de compartirlo, respira y comprueba tres cosas.</p>\n          <ul class=\"consejos-deteccion\">\n            <li>Quién lo dice: busca el nombre de la persona o del medio que lo publicó primero.</li>\n            <li>Cuándo es: una foto antigua puede volver a circular como si fuera de hoy.</li>\n            <li>Quién más lo cuenta: si solo aparece en un sitio raro, desconfía.</li>\n          </ul>\n          <p>Si no puedes comprobarlo, no lo compartas. No compartir también es ayudar.</p>\n        ",
   "tituloActividad": "¿Lo comparto o lo compruebo?",
   "introduccionActividad": "Tres situaciones: decide qué hacer antes de compartir."
  }
```

### Paso 4. Las situaciones de la actividad (en `contenido/es/datos.json`)

La actividad es de «elegir la mejor decisión»: varias situaciones, cada una con 4 opciones, una
correcta (`"correcta": true`) y un comentario para cada opción. Es el mismo formato que usa la
misión 41 en su lista `listaRondasMision41`.

En el mismo archivo, busca `"listaRondasMision41"`, ve hasta el final de esa lista (su corchete
de cierre `]` seguido de coma) y pega justo después esta lista nueva entera:

```json
 "listaRondasMision42": [
  {
   "titulo": "El aviso urgente",
   "historia": "Te llega un mensaje: «¡Cierran el colegio mañana! Reenvíalo a toda la clase ya».",
   "opciones": [
    {
     "texto": "Buscar el aviso en la web o el canal oficial del colegio antes de reenviar nada",
     "correcta": true,
     "comentario": "La fuente oficial manda: si no está ahí, no lo des por cierto."
    },
    {
     "texto": "Reenviarlo enseguida, por si acaso es verdad",
     "correcta": false,
     "comentario": "Reenviar sin comprobar es como se extienden los bulos."
    },
    {
     "texto": "Reenviarlo solo a tus amigos más cercanos",
     "correcta": false,
     "comentario": "Aunque sea a pocos, sigue siendo compartir sin comprobar."
    },
    {
     "texto": "Añadir tu nombre al mensaje para que parezca más serio",
     "correcta": false,
     "comentario": "Tu nombre no convierte un rumor en una noticia."
    }
   ]
  },
  {
   "titulo": "La foto impactante",
   "historia": "Ves una foto de una calle inundada y un texto que dice que es de hoy en tu ciudad.",
   "opciones": [
    {
     "texto": "Buscar la foto en otros sitios para ver si es antigua o de otro lugar",
     "correcta": true,
     "comentario": "Muchas fotos falsas son fotos reales de otro día o de otro sitio."
    },
    {
     "texto": "Compartirla porque la foto parece muy real",
     "correcta": false,
     "comentario": "Que parezca real no significa que sea de hoy ni de aquí."
    },
    {
     "texto": "Poner un filtro bonito y compartirla",
     "correcta": false,
     "comentario": "El filtro no comprueba nada."
    },
    {
     "texto": "Compartirla preguntando «¿es verdad?»",
     "correcta": false,
     "comentario": "Preguntar al compartir también extiende la duda y la foto."
    }
   ]
  },
  {
   "titulo": "El audio de un famoso",
   "historia": "Te mandan un audio en el que una persona famosa dice algo muy sorprendente.",
   "opciones": [
    {
     "texto": "Buscar si algún medio conocido lo ha publicado y escuchar el audio entero",
     "correcta": true,
     "comentario": "Las voces se pueden imitar con IA: busca la fuente original."
    },
    {
     "texto": "Creerlo porque la voz suena igualita",
     "correcta": false,
     "comentario": "Hoy una voz imitada puede sonar casi igual que la real."
    },
    {
     "texto": "Compartirlo antes de que lo borren",
     "correcta": false,
     "comentario": "La prisa es la mejor amiga de los engaños."
    },
    {
     "texto": "Creerlo si lo ha compartido mucha gente",
     "correcta": false,
     "comentario": "Que mucha gente lo comparta no lo hace verdad."
    }
   ]
  }
 ],
```

Fíjate en la coma del final: esta lista va en medio del archivo, así que la lleva. Si la pegaras
como último dato del archivo, no llevaría coma.

### Paso 5. La frase de ayuda (en `contenido/es/frases.json`)

Abre `contenido/es/frases.json` y busca `"consejosMision"`: es la lista de frases «Pista: …»,
una por misión, con el número entre comillas. Después de la del 41, añade la del 42:

```json
  "42": "Pista: antes de compartir, para, mira quién lo dice y comprueba si alguien más lo cuenta."
```

(Recuerda la coma después de la frase del 41, y que la del 42 solo lleva coma si detrás va otra.)

### Paso 6. Conectar la actividad (código: dos bloques pequeños)

Este es el paso que necesita a una persona que programe, o al menos que lo revise. Son dos
bloques copiados de la misión 41 cambiando el 41 por el 42.

**6a.** En `fuente/js/js_datos.js`, busca la línea de la misión 41:

```js
    const listaRondasMision41 = contenidoJSON('es/datos').listaRondasMision41;
```

y justo debajo añade la de la 42:

```js
    // Misión 42: Comprueba antes de compartir
    const listaRondasMision42 = contenidoJSON('es/datos').listaRondasMision42;
```

**6b.** En `fuente/js/js_motores.js`, busca el bloque que empieza por
`// ---- Misión 41: Cuándo no usar IA ----` y, justo después de que termine (después de su
`}).reiniciar;`), pega este bloque:

```js
      // ---- Misión 42: Comprueba antes de compartir ----
      reiniciadoresMision[42] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-42', numeroMision: 42,
        rondas: listaRondasMision42, nombreRonda: 'Situación',
        pregunta: textoContenido('que-haces'),
        // Misión 42: clase y sello de cada opción al responder: la correcta en verde y las demás en rojo.
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: textoContenido('buena-decision') } : { clase: 'opcion-mala', sello: textoContenido('mejor-no') };
        },
        // Misión 42: mensaje tras responder: el comentario de la opción elegida y, si ha fallado, cuál era la mejor.
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + textoContenido('fragmento-la-mejor-decision-era') + mejor.texto + '»';
        },
        mensajeFinal: textoContenido('la-ia-es-una-herramienta-tu-decides')
      }).reiniciar;
```

Las claves raras como `que-haces` son los textos compartidos con la misión 41 («¿Qué haces?»,
«✅ Buena decisión», «⚠️ Mejor no» y el mensaje final). Se reutilizan a propósito: así no hay
que crear textos nuevos ni traducirlos otra vez.

### Paso 7. La traducción al catalán (en `contenido/ca/traducciones.json`)

La web siempre se escribe primero en castellano. Si se elige catalán, un diccionario traduce
cada texto visible: a la izquierda el texto en castellano **exacto, letra a letra**, y a la
derecha su traducción. Si un texto no está en el diccionario, **no pasa nada grave**: se queda
en castellano y el resto de la página sigue en catalán. Pero una misión a medias en dos idiomas
queda fea, así que añade todas las frases nuevas.

Ojo con la explicación: se traduce **frase a frase**, tal como se ve en pantalla (el título, cada
párrafo y cada punto de la lista por separado), no el bloque entero con sus marcas `<p>`.

Y ojo también con las **frases compuestas**: algunas frases de la pantalla se montan juntando
trozos, y el diccionario las busca enteras. Por eso, además del título suelto, hay que traducir
«Misión 42: Comprueba antes de compartir» entera; además de cada situación, su cabecera
«Situación 1 de 3. El aviso urgente» entera; y la insignia con su medalla delante. Si falta una
de estas, esa frase concreta se quedará en castellano aunque el resto esté traducido (en las
misiones antiguas pasa con alguna cabecera de situación: es un hueco conocido, no lo copies).

Abre `contenido/ca/traducciones.json`, ve al final del archivo y, antes de la última llave `}`,
pon una coma tras la última traducción que haya y pega estas:

```json
 "Ojo antes de compartir": "Ull abans de compartir",
 "🏅 Ojo antes de compartir": "🏅 Ull abans de compartir",
 "Comprueba antes de compartir": "Comprova abans de compartir",
 "Misión 42: Comprueba antes de compartir": "Missió 42: Comprova abans de compartir",
 "Situación 1 de 3. El aviso urgente": "Situació 1 de 3. L'avís urgent",
 "Situación 2 de 3. La foto impactante": "Situació 2 de 3. La foto impactant",
 "Situación 3 de 3. El audio de un famoso": "Situació 3 de 3. L'àudio d'un famós",
 "Antes de reenviar un mensaje o una foto, aprende a pararte y comprobar de dónde viene.": "Abans de reenviar un missatge o una foto, aprèn a aturar-te i comprovar d'on ve.",
 "Parar, mirar y comprobar": "Aturar-se, mirar i comprovar",
 "Un mensaje puede parecer urgente y aun así ser falso. Antes de compartirlo, respira y comprueba tres cosas.": "Un missatge pot semblar urgent i tot i així ser fals. Abans de compartir-lo, respira i comprova tres coses.",
 "Quién lo dice: busca el nombre de la persona o del medio que lo publicó primero.": "Qui ho diu: busca el nom de la persona o del mitjà que ho va publicar primer.",
 "Cuándo es: una foto antigua puede volver a circular como si fuera de hoy.": "Quan és: una foto antiga pot tornar a circular com si fos d'avui.",
 "Quién más lo cuenta: si solo aparece en un sitio raro, desconfía.": "Qui més ho explica: si només apareix en un lloc estrany, desconfia.",
 "Si no puedes comprobarlo, no lo compartas. No compartir también es ayudar.": "Si no ho pots comprovar, no ho comparteixis. No compartir també és ajudar.",
 "¿Lo comparto o lo compruebo?": "Ho comparteixo o ho comprovo?",
 "Tres situaciones: decide qué hacer antes de compartir.": "Tres situacions: decideix què fer abans de compartir.",
 "El aviso urgente": "L'avís urgent",
 "Te llega un mensaje: «¡Cierran el colegio mañana! Reenvíalo a toda la clase ya».": "Et arriba un missatge: «Tanquen l'escola demà! Reenvia-ho a tota la classe ja».",
 "Buscar el aviso en la web o el canal oficial del colegio antes de reenviar nada": "Buscar l'avís al web o al canal oficial de l'escola abans de reenviar res",
 "La fuente oficial manda: si no está ahí, no lo des por cierto.": "La font oficial mana: si no hi és, no ho donis per cert.",
 "Reenviarlo enseguida, por si acaso es verdad": "Reenviar-ho de seguida, per si de cas és veritat",
 "Reenviar sin comprobar es como se extienden los bulos.": "Reenviar sense comprovar és com s'estenen els enganys.",
 "Reenviarlo solo a tus amigos más cercanos": "Reenviar-ho només als teus amics més propers",
 "Aunque sea a pocos, sigue siendo compartir sin comprobar.": "Encara que sigui a pocs, continua sent compartir sense comprovar.",
 "Añadir tu nombre al mensaje para que parezca más serio": "Afegir el teu nom al missatge perquè sembli més seriós",
 "Tu nombre no convierte un rumor en una noticia.": "El teu nom no converteix un rumor en una notícia.",
 "La foto impactante": "La foto impactant",
 "Ves una foto de una calle inundada y un texto que dice que es de hoy en tu ciudad.": "Veus una foto d'un carrer inundat i un text que diu que és d'avui a la teva ciutat.",
 "Buscar la foto en otros sitios para ver si es antigua o de otro lugar": "Buscar la foto en altres llocs per veure si és antiga o d'un altre lloc",
 "Muchas fotos falsas son fotos reales de otro día o de otro sitio.": "Moltes fotos falses són fotos reals d'un altre dia o d'un altre lloc.",
 "Compartirla porque la foto parece muy real": "Compartir-la perquè la foto sembla molt real",
 "Que parezca real no significa que sea de hoy ni de aquí.": "Que sembli real no vol dir que sigui d'avui ni d'aquí.",
 "Poner un filtro bonito y compartirla": "Posar-hi un filtre bonic i compartir-la",
 "El filtro no comprueba nada.": "El filtre no comprova res.",
 "Compartirla preguntando «¿es verdad?»": "Compartir-la preguntant «és veritat?»",
 "Preguntar al compartir también extiende la duda y la foto.": "Preguntar en compartir també estén el dubte i la foto.",
 "El audio de un famoso": "L'àudio d'un famós",
 "Te mandan un audio en el que una persona famosa dice algo muy sorprendente.": "T'envien un àudio en què una persona famosa diu una cosa molt sorprenent.",
 "Buscar si algún medio conocido lo ha publicado y escuchar el audio entero": "Buscar si algun mitjà conegut ho ha publicat i escoltar l'àudio sencer",
 "Las voces se pueden imitar con IA: busca la fuente original.": "Les veus es poden imitar amb IA: busca la font original.",
 "Creerlo porque la voz suena igualita": "Creure-ho perquè la veu sona igualeta",
 "Hoy una voz imitada puede sonar casi igual que la real.": "Avui una veu imitada pot sonar gairebé igual que la real.",
 "Compartirlo antes de que lo borren": "Compartir-ho abans que ho esborrin",
 "La prisa es la mejor amiga de los engaños.": "La pressa és la millor amiga dels enganys.",
 "Creerlo si lo ha compartido mucha gente": "Creure-ho si ho ha compartit molta gent",
 "Que mucha gente lo comparta no lo hace verdad.": "Que molta gent ho comparteixi no ho fa veritat.",
 "Pista: antes de compartir, para, mira quién lo dice y comprueba si alguien más lo cuenta.": "Pista: abans de compartir, atura't, mira qui ho diu i comprova si algú més ho explica."
```

La traducción automática no basta como garantía lingüística: el catalán consta
aprobado por el responsable el 17 dic 2026 sin revisión catalanohablante externa,
y lo nuevo debería revisarse con ese mismo límite expreso.

### Paso 8. Comprobar los archivos y volver a fabricar la web

Esto se hace escribiendo dos órdenes en una **terminal** (la ventana de texto del ordenador:
«Terminal» en Mac y Linux, «Símbolo del sistema» o PowerShell en Windows). No hay que instalar
nada más que Python 3, que muchos ordenadores ya traen. Entra en la carpeta del proyecto y
ejecuta, una cada vez:

```bash
python3 herramientas/validar_contenido.py
python3 herramientas/ensamblar.py --publico
```

- La primera orden comprueba que los archivos de `contenido/` están bien escritos. Si todo va
  bien termina sin fallos; si hay un error, dice en qué archivo está. No sigas hasta que pase.
- La segunda vuelve a fabricar `index.html` y `examen.html` ya con tu misión dentro. Debe decir
  «Ensamblado … index.html» y «Ensamblado … examen.html».

### Paso 9. Comprobar en el navegador que funciona

1. Abre `index.html` con doble clic (si ya lo tenías abierto, recarga la página: F5 o Cmd+R).
2. Entra con un perfil. La etapa 15 está bloqueada hasta aprobar el examen de la etapa 4; para
   comprobar tu misión sin jugar todo lo anterior, en la pantalla de perfiles abre
   **«Herramientas de Byte»** y marca **«Desbloquear todas las etapas y no exigir los exámenes
   de bloque»**. Es un ajuste pensado para docentes y para repasar; desmárcalo al terminar si
   el aparato lo usa alumnado.
3. Ve al mapa, abre la **etapa 15** y comprueba que aparece la tarjeta de la **misión 42** con
   su título, su resumen y su dibujito.
4. Entra en la misión: se debe ver la explicación, y debajo la actividad con la primera
   situación y sus 4 opciones. Juega las tres situaciones hasta el final: al acertar, la opción
   se marca en verde; al fallar, en rojo y te dice cuál era la mejor. Al terminar debe darte las
   estrellas y la insignia «Ojo antes de compartir».
5. Cambia el idioma a **CA** con el selector de arriba y repite la visita a la misión: todo el
   texto nuevo debe salir en catalán. Si alguna frase sale en castellano, es que falta en el
   diccionario o no coincide letra a letra con la del paso 7.
6. Vuelve a **ES** y comprueba que una misión antigua (por ejemplo la 41) sigue funcionando.

Si todo eso va bien, la misión está completa. Quedan dos cosas de mantenimiento que debe hacer
quien programe: algunas **pruebas automáticas cuentan las misiones a propósito** (dicen «41» en
su código) y fallarán hasta que se actualicen a 42, y la lista de misiones de apoyo de
`modulos/ai-criterio/datos/misiones/indice.json` debería ganar su entrada de la misión 42 para
que esas pruebas la incluyan. La web funciona sin eso, pero no lo dejes olvidado.

### Opcional: una pregunta de la misión nueva en el examen de la etapa

En `contenido/es/examenes-bloque.json`, dentro de `"EXAMENES_DE_BLOQUE"`, cada etapa tiene su
lista de preguntas (la de la etapa 15 es la clave `"15"`; de ahí se eligen 8 al azar). Cada
pregunta lleva `mision` (de qué misión sale), `tipo` (`"test"`), `enunciado`, `opciones` (4),
`correcta` (la posición de la buena, contando desde 0), `explicacion` e `imagen` (vacía si no
hay). Añade la tuya al final de la lista de la etapa 15 y su traducción al diccionario catalán,
igual que en el paso 7. Ojo: este archivo sí lleva las respuestas correctas de los exámenes de
bloque porque la web los corrige en el momento; las del examen final, en cambio, nunca van en
`contenido/`.

## Cómo deshacer

1. Vuelve a poner en su sitio las copias de seguridad del paso 1 (sustituyendo los archivos
   cambiados).
2. Ejecuta otra vez `python3 herramientas/ensamblar.py --publico` para que `index.html` vuelva
   a ser el de antes.
3. Recarga la página en el navegador. Si el perfil de prueba ganó estrellas en la misión que ya
   no existe, lo más limpio es borrar ese perfil de prueba o usar una ventana privada del
   navegador para las comprobaciones.

## Errores frecuentes y cómo salir de ellos

| Síntoma | Causa probable y arreglo |
|---|---|
| El comprobador dice que un archivo no es válido | Casi siempre una coma de más o de menos, o una comilla curva (“ ”). Revisa justo lo último que pegaste: coma tras cada dato menos tras el último del bloque, y comillas rectas. |
| La misión no aparece en el mapa | Falta el 42 en la lista `misiones` de la etapa (paso 2), o no has vuelto a fabricar la web (paso 8), o el navegador muestra la versión antigua: recarga con F5 / Cmd+R. |
| La misión aparece pero la actividad está vacía | Falta el paso 6 (conectar la actividad) o el nombre no coincide: la lista se llama `listaRondasMision42` en los tres sitios (datos, `js_datos.js` y `js_motores.js`). |
| La página sale en blanco o sin misiones | Un error de escritura en un JSON o en el código pegado. Restaura la copia de seguridad, fabrica de nuevo y repite el cambio en trozos más pequeños, comprobando tras cada uno. |
| En catalán, una frase sale en castellano | Falta en `contenido/ca/traducciones.json` o no es idéntica letra a letra (un acento, un espacio, un signo). Compara la frase de la web con la de la izquierda del diccionario. |
| El total de estrellas no cuadra (dice 123) | Falta cambiar `TOTAL_ESTRELLAS` a 126 en el paso 2. |
| Una prueba automática falla diciendo que hay 42 misiones y esperaba 41 | Es lo esperado al añadir una misión: esa prueba hay que actualizarla a propósito. Avisa a quien programe; no borres la misión por eso. |
| Cambié `index.html` y mi cambio desapareció | Es lo normal: ese archivo se fabrica solo. Haz el cambio en `contenido/` y vuelve a fabricar (paso 8). |

## Resumen en una frase

Textos en `contenido/es/datos.json` (totales, etapa, ficha y situaciones), pista en
`contenido/es/frases.json`, catalán en `contenido/ca/traducciones.json`, actividad conectada con
dos bloques copiados en `fuente/js/`, comprobar con `validar_contenido.py`, fabricar con
`ensamblar.py --publico` y jugar la misión en el navegador en ES y en CA.
