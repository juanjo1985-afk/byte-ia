# La terminal y Python, paso a paso

Para **usar** Byte IA Academy no hace falta nada de esto: se abre
`index.html` con doble clic y ya está. Esta página es solo para cuando hay
que **cambiar contenido** (un texto, una misión, una materia nueva) y después
comprobarlo y regenerar la web. Esas dos tareas se hacen escribiendo dos
órdenes en una ventana llamada **terminal**, y las ejecuta un programa
gratuito llamado **Python**.

No hay que saber programar: son siempre las mismas dos órdenes, copiadas tal
cual. Aquí se explica desde cero, para Windows, macOS y Linux, qué debe verse
en cada paso y qué hacer si sale un error.

## 1. Abrir la terminal

La terminal es una ventana donde se escriben órdenes con el teclado y el
ordenador responde con texto. No se rompe nada por abrirla.

- **Windows:** pulsa la tecla de Windows, escribe `Terminal` (o
  `PowerShell` si no aparece Terminal) y pulsa Intro. Se abre una ventana
  oscura con un texto que termina en `>` y un cursor parpadeando: ahí se
  escribe.
- **macOS:** pulsa `Cmd + Espacio`, escribe `Terminal` y pulsa Intro. Se
  abre una ventana con un texto que termina en `%` o en `$`.
- **Linux:** pulsa `Ctrl + Alt + T`. Si no se abre nada, busca «Terminal» en
  el menú de aplicaciones. La ventana termina en `$`.

En los tres casos, la terminal empieza «dentro» de tu carpeta personal. En el
paso 4 nos moveremos a la carpeta del proyecto.

## 2. Comprobar si Python ya está

Escribe esta orden y pulsa Intro:

- **Windows:** `py --version`
- **macOS y Linux:** `python3 --version`

**Lo que debe verse** si Python está instalado, algo como:

```text
Python 3.12.3
```

El número final puede ser otro; lo importante es que empiece por `Python 3.`
El proyecto se prueba con Python 3.12, así que cualquier 3.12 o más reciente
vale. Si es así, salta al paso 4.

**Si sale un error** («no se reconoce», `command not found`…) o, en Windows,
se abre la tienda de Microsoft, es que Python no está instalado: sigue en el
paso 3.

## 3. Instalar Python (solo si falta)

- **Windows y macOS:** entra en
  [python.org/downloads](https://www.python.org/downloads/), descarga el
  instalador de tu sistema y ábrelo.
  - En **Windows**, en la primera pantalla del instalador, marca la casilla
    **«Add python.exe to PATH»** antes de pulsar «Install Now». Sin esa
    casilla, la terminal no encontrará Python aunque esté instalado.
  - En **macOS**, sigue el instalador hasta el final, como cualquier otro
    programa.
- **Linux:** casi siempre ya viene instalado. Si el paso 2 dio error, en
  Ubuntu o Debian se instala con `sudo apt install python3`. Te pedirá tu
  contraseña: al escribirla **no se ve nada en pantalla**, ni asteriscos; es
  normal, escríbela y pulsa Intro.

Cuando termine la instalación, **cierra la terminal y ábrela de nuevo**
(la que ya estaba abierta no se entera del cambio) y repite el paso 2 hasta
ver `Python 3.…`.

No hace falta instalar nada más: las herramientas del proyecto usan solo lo
que Python trae de serie.

## 4. Entrar en la carpeta del proyecto

Las órdenes del proyecto solo funcionan si la terminal está «dentro» de la
carpeta de Byte IA Academy, es decir, la carpeta donde están `index.html`,
`contenido/` y `herramientas/`. Para moverte se usa la orden `cd` (de
«cambiar de carpeta») seguida de la ruta:

- **Windows:** `cd "C:\Users\TuNombre\Documentos\byte-ia"`
- **macOS:** `cd "/Users/TuNombre/Documentos/byte-ia"`
- **Linux:** `cd "/home/tunombre/Documentos/byte-ia"`

Cambia la ruta por la tuya. Las comillas hacen falta si la ruta tiene
espacios; con comillas siempre funciona, así que úsalas siempre.

**Truco para no escribir la ruta:** escribe `cd ` (con un espacio al final,
sin pulsar Intro) y arrastra la carpeta del proyecto desde el explorador de
archivos hasta la ventana de la terminal: la ruta se escribe sola. Después
pulsa Intro. Funciona en Windows y macOS; en Linux depende de la terminal.

**Comprobar que estás dentro:** escribe `dir` en Windows o `ls` en macOS y
Linux, y pulsa Intro. Debe salir la lista de archivos del proyecto, entre
ellos `index.html`, `examen.html`, `contenido` y `herramientas`. Si no salen,
estás en otra carpeta: repite el `cd`. Para subir a la carpeta anterior es
`cd ..`.

## 5. Las dos órdenes del proyecto

Ya dentro de la carpeta, estas son las dos órdenes que se usan tras cambiar
contenido (ver [Cómo ensamblar](como-ensamblar.md) y el
[Manual de administración](manual-administracion.md)).

> **En Windows**, donde las guías escriben `python3`, escribe `py`:
> por ejemplo, `py herramientas/validar_contenido.py`. El resto es igual.

### Comprobar el contenido

```bash
python3 herramientas/validar_contenido.py
```

**Lo que debe verse:** una lista de líneas que empiezan por `OK`, algún
`AVISO` (los avisos no son errores; ahora mismo hay 3 y son conocidos) y al
final:

```text
=== RESUMEN ===
FALLOS: 0  AVISOS: 3
RESULTADO: VÁLIDO
```

Si el resultado es `VÁLIDO`, el contenido está bien. Si hubiera `FALLOS`,
cada fallo dice qué archivo y qué hay que corregir; no sigas hasta dejarlo
en `VÁLIDO`.

### Regenerar la web

```bash
python3 herramientas/ensamblar.py --publico
```

**Lo que debe verse:** cuatro líneas como estas (los números de líneas
pueden variar un poco según el contenido):

```text
Ensamblado …/index.html (12582 líneas)
Ensamblado …/examen.html (1620 líneas)
Ensamblado …/materia-prueba.html (374 líneas)
Ensamblado …/traducciones-ca.js (1 líneas)
```

Y ya está: abre `index.html` con doble clic y verás la web con tu cambio.

## 6. Errores frecuentes y qué significan

| Lo que sale | Qué pasa y cómo se arregla |
|---|---|
| «No se reconoce como un comando» (Windows) o `command not found` (macOS/Linux) | La terminal no encuentra Python: no está instalado, o en Windows faltó marcar «Add python.exe to PATH». Vuelve al paso 3 y, tras instalar, cierra y reabre la terminal. |
| En Windows se abre la tienda de Microsoft | Es lo mismo: Python no está instalado y Windows ofrece instalarlo desde su tienda. Mejor instálalo desde python.org (paso 3), marcando la casilla del PATH. |
| `can't open file … No such file or directory` o «No existe el archivo» | Estás en otra carpeta, o la orden está mal copiada. Comprueba con `dir`/`ls` que ves `index.html` y `herramientas` (paso 4) y copia la orden tal cual, sin cambiar las barras `/`. |
| La terminal responde con `>>>` y ya no acepta las órdenes | Escribiste solo `python` o `python3` y entraste dentro de Python. Sal con `exit()` e Intro (o `Ctrl + Z` e Intro en Windows; `Ctrl + D` en macOS/Linux) y vuelve a escribir la orden completa. |
| Al pegar una orden no pasa nada | Falta pulsar Intro al final. En la terminal, pegar no ejecuta: siempre hay que pulsar Intro. |
| La ruta con espacios da error al hacer `cd` | Faltan las comillas alrededor de la ruta (paso 4), o usa el truco de arrastrar la carpeta. |

## 7. Terminar

Cuando acabes, cierra la ventana de la terminal como cualquier otra. No hay
que guardar nada: los cambios quedan en los archivos del proyecto, y la
terminal no deja nada a medias.
