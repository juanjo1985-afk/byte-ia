# Arquitectura JSON: contenido como fuente única

Todo el contenido educativo y de interfaz vive en `contenido/`. El
JavaScript de `fuente/js/` es solo el **motor**: lógica, selectores y
patrones de seguridad del chat. Al ensamblar, `herramientas/ensamblar.py`
incrusta los JSON dentro de `index.html` y `examen.html` como bloques
`application/json` y rellena los textos de las plantillas, así las páginas
siguen funcionando como archivo local, sin red.

Regla práctica: **para cambiar un texto o una misión se edita el JSON**, se
valida y se reensambla (ver [Cómo ensamblar](como-ensamblar.md)). No se
mete contenido nuevo en el JS: hay una prueba que lo audita
(`pruebas/prueba_sin_contenido_js.py`).

## Mapa de `contenido/`

```text
contenido/
├── manifiesto.json          Qué es cada archivo y dónde está la frontera código/contenido
├── es/                      Castellano (fuente)
│   ├── datos.json           Misiones, etapas, glosario, actividades, avatar, niveles,
│   │                        recursos y configuración (incluye LICENCIA_PUBLICADA)
│   ├── examenes-bloque.json Banco de exámenes de bloque, con explicaciones
│   ├── examen.json          Examen final del alumnado, SIN respuestas correctas
│   ├── frases.json          Frases de Byte y consejos por misión (incluye respuestas
│   │                        de seguridad del chat)
│   ├── chat.json            Enlaces de ayuda y pantallas/ajustes que Byte puede abrir
│   ├── herramientas.json    Datos de las herramientas de Byte (datos personales,
│   │                        instrucciones, bulos, duelos)
│   ├── modulo-ai-herramientas.json  Familias de herramientas de IA y cinco preguntas
│   ├── motores.json         Textos de los motores de actividad
│   ├── imagenes-video.json  Colores de las ilustraciones de respaldo
│   └── textos.json          Textos de interfaz y de la lógica, por clave
├── ca/
│   └── traducciones.json    Diccionario castellano → català de todo el texto visible
└── esquemas/                Esquemas JSON (draft 2020-12) para validar lo anterior
```

Las claves del examen docente **nunca** van en `contenido/`: viven en la
carpeta privada `docente/`, que no se versiona ni se publica.

## Cómo lee el motor el contenido

- Los datos se leen con `contenidoJSON('es/datos')` y los textos con
  `textoContenido(clave)` (cargador `fuente/js/js_contenido.js`).
- Las plantillas HTML piden textos con marcadores `{{texto:clave}}`, que el
  ensamblador rellena desde `contenido/es/textos.json`.
- Si un bloque de contenido falta o no se puede interpretar, la página
  muestra un aviso visible bilingüe en vez de quedarse en blanco.
- El selector **ES | CA** es visible en la cabecera de `index.html` y en el
  examen, se recuerda entre visitas y también acepta `?idioma=ca|es` en la
  URL (prioridad: URL > guardado > castellano). El catalán lo aplica
  `fuente/js/js_idioma.js` desde `contenido/ca/traducciones.json`.

## La frontera código / contenido

Queda en `fuente/js/` lo que es código, no contenido: los patrones de
seguridad del chat (raíces y expresiones regulares), los detectores de
reglas, los selectores, las claves de almacenamiento y los nombres de
eventos. Esa frontera está escrita en `contenido/manifiesto.json`
(`frontera_codigo`) y la vigila `pruebas/prueba_sin_contenido_js.py`.

## Validar antes de ensamblar

```bash
python3 herramientas/validar_contenido.py
```

Comprueba los JSON contra los esquemas de `contenido/esquemas/` y la
coherencia entre archivos. Si valida, se reensambla; si no, se corrige el
JSON, no el HTML generado.

## Documentos relacionados

- [Informe de migración de las 41 misiones](../historico/INFORME_MIGRACION_41_MISIONES.md)
  y [migración de la misión 1](../historico/INFORME_MIGRACION_MISION1.md) (histórico).
- [Esquema JSON del módulo](../historico/INFORME_ESQUEMA_JSON_MODULO.md) (histórico).
- [Activador de fuente de teoría](../ACTIVADOR_FUENTE_TEORIA.md).
- [Estado y pendientes V4](../ESTADO_Y_PENDIENTES_V4.md): la actualización
  «JSON fuente única» cuenta la migración completa con sus pruebas.
