# Byte IA: aprende inteligencia artificial con criterio

Aplicación web educativa y gamificada para entender qué es la inteligencia artificial, cómo funciona, qué errores
comete, qué herramientas existen y cómo usarla con criterio. Está pensada para el paso de **6.º de primaria a
1.º de ESO** y se juega desde el móvil, la tableta o el ordenador.

Todo está en **un único archivo** (`index.html`): sin instalaciones, sin servidor y sin claves.

## Qué incluye

- **14 misiones en 4 etapas** que se desbloquean una tras otra: Primaria, Subimos de nivel (instituto), Modo experto y Laboratorio.
- **Byte**, una guía con la que se puede chatear. Es un bot de reglas, no una IA generativa: si no sabe algo, lo dice.
- **Perfiles** de alumnado en el mismo dispositivo, con 8 personajes en pixel art.
- **Reto del día** con racha, **modo rápido** de 30 segundos, **glosario** de 26 términos y **tarjeta de progreso** para compartir (sin nombre).
- Mapa de las **IA más conocidas** y para qué se usa cada una, con las edades mínimas.
- Tema claro y oscuro, sonidos, vibración y voz opcionales, y diseño adaptable a cualquier pantalla.

## Cómo publicarlo con GitHub Pages

1. Crea un repositorio **público** (por ejemplo, `byte-ia`).
2. Sube `index.html` y este `README.md` (**Add file → Upload files**) y pulsa **Commit changes**.
3. Ve a **Settings → Pages**. En **Build and deployment → Source**, elige **Deploy from a branch**, rama `main` y carpeta `/ (root)`, y pulsa **Save**.
4. Espera uno o dos minutos. La dirección será `https://TU-USUARIO.github.io/byte-ia/`.

Con una cuenta gratuita, GitHub Pages solo funciona con repositorios públicos.

Para actualizar la aplicación, sube de nuevo `index.html` con el mismo nombre y confirma el cambio.

## Estructura de archivos

```
byte-ia/
├── index.html          La aplicación completa
├── README.md           Este archivo
├── explicacion.mp4     (opcional) Vídeo de la ventana «Ver explicación animada»
└── imagenes/           (opcional) Ilustraciones del docente para las misiones 1 a 4
    ├── mision1-comparacion.png
    ├── mision2-ejemplo-prompt.png
    ├── mision3-alucinacion.png
    └── mision4-deepfake.png
```

- Si no existe `explicacion.mp4`, la ventana muestra una explicación en diapositivas.
- Si no existe una imagen de `imagenes/`, se ve un marcador. Si la subes con ese nombre, se usa sola.
- Subir archivos desde el navegador tiene un límite de 25 MB por archivo.

## Privacidad

- El progreso, los perfiles y los ajustes se guardan **solo en el navegador del dispositivo** (`localStorage`). No hay servidor ni cuentas.
- El chat con Byte funciona en el propio dispositivo: lo que se escribe no se envía a ningún sitio.
- La página sí carga dos recursos externos: las tipografías de Google Fonts y los marcadores de imagen de `placehold.co`. Esas peticiones llegan a esos servicios junto con la dirección IP de quien visita la página. Los enlaces de la sección «Para saber más» solo se abren si la persona pulsa en ellos.
- Los perfiles se pueden guardar en un archivo y cargar en otro dispositivo (**Herramientas para docentes y familias**).

## Mantenimiento

- La guía de IA (misión 10) está revisada a fecha de **3 de diciembre de 2026**. Las herramientas y sus edades mínimas cambian rápido: conviene revisarla de vez en cuando.
- Los personajes y los dibujos son originales. No se usan personajes de videojuegos con derechos de autor.

## Licencia

Elige la licencia que prefieras antes de publicarlo (por ejemplo, MIT para el código) y añade un archivo `LICENSE`.
