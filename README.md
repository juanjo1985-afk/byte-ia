# Byte IA: aprende inteligencia artificial con criterio

Aplicación web educativa y gamificada para entender qué es la inteligencia artificial, cómo funciona, qué errores
comete, qué herramientas existen y cómo usarla con criterio. Está pensada para el paso de **6.º de primaria a
1.º de ESO** y se juega desde el móvil, la tableta o el ordenador.

La web que se publica es **un único archivo** (`index.html`): sin instalaciones, sin servidor y sin claves. El código
fuente, en castellano y comentado, está en la carpeta `fuente/` y se ensambla con un script.

## Qué incluye

- **14 misiones en 4 etapas** que se desbloquean una tras otra: Primaria, Subimos de nivel (instituto), Modo experto y Laboratorio.
- **Byte**, una guía con la que se puede chatear. Es un bot de reglas, no una IA generativa: si no sabe algo, lo dice. Entiende erratas y jerga, recuerda de qué se hablaba, obedece órdenes («llévame a la misión 5», «pon el modo claro») y explica cómo ha decidido con el botón «¿Por qué has dicho eso?».
- **Herramientas de Byte**: detector de datos personales, mejorador de prompts, comprobador de bulos y repaso de los términos del glosario. Todo se calcula en el dispositivo.
- **Perfiles** de alumnado en el mismo dispositivo, con un avatar personalizable: 6 skins y piezas sueltas (cabeza, cara, color y efecto) que se **desbloquean al subir de nivel**.
- **Escuchar el temario**: cada misión tiene una barra para **oír su teoría en voz alta**, con pausa, parada, tres velocidades (lenta, normal y rápida) y selector de voz. Es útil para quien lee con dificultad o prefiere escuchar. Elige sola la voz en español más natural que encuentre: «Google español» en Chrome, las voces «Natural» en Edge y las «mejoradas» o «premium» en Safari (si están descargadas), y recuerda la que elijas. Necesita un navegador con voz en español.
- **Reto del día** con racha, **modo rápido** de 30 segundos, **glosario** de 28 términos y **tarjeta de progreso** para compartir (sin nombre).
- Mapa de las **IA más conocidas** y para qué se usa cada una, con las edades mínimas.
- Tema claro y oscuro, sonidos, vibración y voz opcionales, y diseño adaptable a cualquier pantalla.

## Cómo publicarlo con GitHub Pages

1. Crea un repositorio **público** (por ejemplo, `byte-ia`).
2. Sube **el contenido** de esta carpeta (no la carpeta en sí): **Add file → Upload files** y arrastra los archivos y carpetas. GitHub admite hasta **100 archivos por subida** y 25 MB por archivo; este proyecto tiene menos de 100. Pulsa **Commit changes**.
   - Lo único imprescindible para que la web funcione es `index.html`. El resto (`fuente/`, `herramientas/`, `pruebas/`, `docs/`) es el código y su documentación.
3. Ve a **Settings → Pages**. En **Build and deployment → Source**, elige **Deploy from a branch**, rama `main` y carpeta `/ (root)`, y pulsa **Save**.
4. Espera uno o dos minutos. La dirección será `https://TU-USUARIO.github.io/byte-ia/`.

Con una cuenta gratuita, GitHub Pages solo funciona con repositorios públicos. El archivo vacío `.nojekyll` evita que GitHub procese la web con Jekyll (no hace falta, pero acelera la publicación). Si tu sistema no te deja subir archivos que empiezan por punto, créalo en GitHub con **Add file → Create new file**.

## Estructura del proyecto

```
byte-ia/
├── index.html            La aplicación completa (generada: no se edita a mano)
├── README.md             Este archivo
├── requisitos.txt        Dependencia de las pruebas (Playwright)
├── .gitignore  .nojekyll
├── fuente/               Código fuente
│   ├── plantilla.html    Esqueleto del documento, con marcadores {{nombre.ext}}
│   ├── estilos.css       Todos los estilos
│   ├── html/             Trozos de HTML (barra superior, guía, ventana del vídeo, diapositivas)
│   └── js/               El programa, dividido en 18 bloques
├── herramientas/
│   ├── ensamblar.py      Genera index.html a partir de fuente/
│   ├── generar_documentacion.py   Genera docs/DOCUMENTACION.md a partir del código
│   └── probador-de-voces.html     Página para oír y comparar las voces de un dispositivo (se puede abrir desde el móvil o el iPad)
├── pruebas/              16 pruebas con Playwright y ejecutar_todas.py
├── docs/                 DOCUMENTACION.md y sus plantillas
├── fuentes/              (opcional) Tipografías propias: unbounded.ttf, inter.ttf y jetbrains-mono.ttf
├── explicacion.mp4       (opcional) Vídeo de la ventana «Ver explicación animada»
└── imagenes/             (opcional) Ilustraciones del docente para las misiones 1 a 4
    ├── mision1-comparacion.png
    ├── mision2-ejemplo-instruccion.png
    ├── mision3-alucinacion.png
    └── mision4-ultrafalso.png
```

- Si no existe `explicacion.mp4`, la ventana muestra una explicación en diapositivas.
- Si no existe una imagen de `imagenes/`, se dibuja un marcador con su descripción. Si la subes con ese nombre, se usa sola. Si ya habías subido imágenes con los nombres antiguos (`mision2-ejemplo-prompt.png`, `mision4-deepfake.png`), renómbralas.
- Mientras no existan las carpetas opcionales, el navegador mostrará algún aviso 404 en la consola: es normal.

## Tipografías propias (opcional)

La web usa tres tipografías: **Unbounded** (títulos), **Inter** (texto) y **JetBrains Mono** (cifras). Para no pedírselas a Google, se leen de una carpeta `fuentes` de tu propio repositorio. Si la carpeta no existe, la web funciona igual con las tipografías del sistema, pero con otro aspecto.

1. Descarga cada una de fonts.google.com (botón «Get font» → «Download all»). Las tres tienen licencia SIL OFL, que permite usarlas y redistribuirlas: conserva el archivo de licencia que viene en cada descarga.
2. Del archivo descargado, coge la versión variable (`.ttf`) y renómbrala exactamente como `unbounded.ttf`, `inter.ttf` y `jetbrains-mono.ttf`.
3. Crea la carpeta `fuentes` en tu repositorio y sube los tres archivos.

## Desarrollo

Solo hace falta Python 3 para ensamblar la web. Para las pruebas, además, Playwright:

```bash
pip install -r requisitos.txt
playwright install chromium

python3 herramientas/ensamblar.py                 # genera index.html a partir de fuente/
python3 pruebas/ejecutar_todas.py                 # todas las pruebas (varios minutos)
python3 pruebas/ejecutar_todas.py byte avatares   # solo algunas
python3 herramientas/generar_documentacion.py     # regenera docs/DOCUMENTACION.md
```

- **No edites `index.html`**: se genera. Cambia los archivos de `fuente/` y vuelve a ensamblar.
- Para actualizar la web publicada, ensambla y sube de nuevo `index.html` (y los archivos de `fuente/` que hayas tocado).
- Las pruebas copian `index.html` a una carpeta temporal y lo sirven en un puerto libre; las capturas que generan van a `pruebas/salida/`, que Git ignora.
- La documentación técnica completa (arquitectura, funciones, almacenamiento, seguridad, riesgos y recomendaciones) está en [`docs/DOCUMENTACION.md`](docs/DOCUMENTACION.md).

### Convenciones del código

- **Todo en castellano**: nombres de funciones, variables, constantes, clases CSS, identificadores y comentarios. Se mantienen en inglés solo los nombres que impone la plataforma (`addEventListener`, `textContent`, `type`, `files`…), los acrónimos (`html`, `svg`, `url`, `iso`) y las palabras ya aceptadas en castellano (`chat`, `spam`, `avatar`, `audio`, `vídeo`).
- **Cada función lleva un comentario** que explica qué hace, y las líneas complejas (expresiones regulares, aritmética de bits, algoritmos) llevan el suyo.
- El texto que escribe el alumnado nunca se inserta como HTML: se usa `textContent`.

## Elegir la voz

Si la voz que elige sola no te gusta, hay dos formas de cambiarla:

- En la barra **«Escuchar la teoría»** de cualquier misión, el selector **Voz** lista las voces en español de tu dispositivo. La elección se recuerda.
- Con la página `herramientas/probador-de-voces.html` puedes oír cada voz con un texto de la propia web, probar velocidad y tono, y marcar tus favoritas. Una vez publicada la web, se abre en `https://TU-USUARIO.github.io/byte-ia/herramientas/probador-de-voces.html`, también desde un móvil o un iPad. No guarda nada fuera de tu navegador.

Las voces dependen de cada dispositivo. En **Chrome** (ordenador y Chromebook) la web usa «Google español», que necesita internet. Para mejorarlas: en **Edge** (Windows) aparecen voces «Online (Natural)»; en **iPhone y iPad**, *Ajustes → Accesibilidad → Contenido leído → Voces* permite descargar voces de calidad mejorada o premium; en **Android**, mantén actualizados los «Servicios de voz de Google».

## Comodidad y accesibilidad

En **Ajustes** hay dos opciones que valen para todo el dispositivo: **Texto cómodo** (más espacio entre líneas y letras, y tipografía sencilla en los títulos) y **Menos movimiento** (sin animaciones ni confeti). Byte también las cambia si se lo pides («activa el texto cómodo», «quita las animaciones»).

## Privacidad

- El progreso, los perfiles y los ajustes se guardan **solo en el navegador del dispositivo** (`localStorage`). No hay servidor ni cuentas.
- El chat con Byte funciona en el propio dispositivo: lo que se escribe no se envía a ningún sitio.
- La página **no pide nada a otras webs**: ni tipografías, ni imágenes, ni estadísticas. Lo único que ve quien la aloja (GitHub Pages) es la dirección IP de cada visita, como en cualquier web.
- La **lectura en voz alta** usa las voces de tu dispositivo o de tu navegador y elige la más natural. En Chrome («Google español») y en Edge (voces «Natural») las voces funcionan por internet: tu navegador envía a Google o a Microsoft el texto que se lee, que es el temario y las respuestas de Byte, nunca lo que escribes tú. El selector de voz marca como «por internet» las que lo hacen, y se puede elegir una del dispositivo. Sin conexión, la lectura sigue con una voz del dispositivo.
- Hay una página de **Privacidad** (enlace al pie de la web) con todo esto explicado en lenguaje claro.
- Los enlaces de «Para saber más» pasan por un aviso antes de salir de la web, y solo se abren si la persona lo confirma.
- Los perfiles se pueden guardar en un archivo y cargar en otro dispositivo (**Herramientas para adolescentes**).

## Mantenimiento

- La guía de IA (misión 10) está revisada a fecha de **3 de diciembre de 2026**. Las herramientas y sus edades mínimas cambian rápido: conviene revisarla de vez en cuando.
- Los personajes y los dibujos son originales. No se usan personajes de videojuegos con derechos de autor.

## Licencia

Elige la licencia que prefieras antes de publicarlo (por ejemplo, MIT para el código) y añade un archivo `LICENSE`.
