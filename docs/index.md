# Byte IA Academy — Documentación

Aplicación web educativa y gamificada para entender qué es la inteligencia
artificial, cómo funciona, qué errores comete y cómo usarla con criterio.
Está pensada para alumnado de **1.º de ESO (11-13 años, fijado por Juanjo el 17 dic 2026)** en España, con
**42 misiones en 15 etapas**, selector de idioma **ES | CA** y una guía
(Byte) con la que se puede chatear. La descripción completa del producto
está en `README.md`, en la raíz del repositorio.

La web que se publica es **un único archivo** (`index.html`, más
`examen.html` para el examen del alumnado): sin instalaciones, sin servidor
propio y sin claves. Esos HTML **se generan**: no se editan a mano. El
contenido vive en JSON y el código fuente, en castellano y comentado, en
`fuente/`; un script lo ensambla todo.

!!! note "Puerta legal abierta; nada desplegado"
    `LICENCIA_PUBLICADA` vale `true` desde la aprobación del responsable del
    17 dic 2026, **sin revisión jurídica externa**. Abrir la puerta no
    despliega nada: publicar en internet sigue siendo un paso aparte.
    Ver [Publicación y puerta legal](guia/publicacion-y-puerta-legal.md) y
    el [registro de revisión legal](REGISTRO_REVISION_LEGAL.md).

## Estado en una tabla

| Pieza | Estado |
|---|---|
| Contenido | JSON como fuente única en `contenido/` (castellano y catalán) |
| Páginas | `index.html` y `examen.html` autogenerados por `herramientas/ensamblar.py` |
| Idiomas | Selector ES \| CA visible y persistente |
| Pruebas y cifras QA | Con comando, alcance, fecha y commit en [Evidencia QA 17 dic 2026](EVIDENCIA_QA_2026-12-17.md); ninguna cifra sin origen |
| Matriz multidispositivo | 336 combinaciones: **336/336** en el cierre v5 (17 dic 2026, 8 series secuenciales; ver EVIDENCIA_QA_2026-12-17.md) |
| Comentarios y docstrings | Con comprobadores automáticos; cifras fechadas en la evidencia y en Estado y pendientes |
| Publicación | Puerta legal abierta por aprobación del responsable; sin desplegar (ver arriba) |

El detalle con fechas y evidencia está en
[Estado y pendientes V4](ESTADO_Y_PENDIENTES_V4.md); lo que solo puede
cerrar una persona, en [Pendientes humanos](guia/pendientes-humanos.md).

## Por dónde empezar

- Cambiar un texto o una misión → [Arquitectura JSON](guia/arquitectura-json.md)
  y después [Cómo ensamblar](guia/como-ensamblar.md).
- Comprobar que nada se ha roto → [Pruebas](guia/pruebas.md).
- Publicar la web (o esta documentación) →
  [Publicación y puerta legal](guia/publicacion-y-puerta-legal.md).
- Escribir código nuevo → [Nombres en castellano y excepciones](guia/nombres-en-castellano.md).

## Qué hay en esta documentación y qué no

Esta documentación se construye con MkDocs Material desde la carpeta
`docs/`. Por eso incluye las páginas guía de `docs/guia/` y los documentos
que ya vivían en `docs/` (estado, decisiones, resultados, revisiones, el
paquete de revisión humana con las firmas pendientes y, como histórico,
los informes de migración y refactorización). Ninguna página de `docs/`
queda fuera de la navegación: `mkdocs build --strict` lo comprueba y una
prueba automática lo guarda.

`README.md` y `DOCUMENTACION_TECNICA.md` viven en la **raíz** del
repositorio y **no se duplican** aquí: se consultan en el propio repo. Las
páginas guía resumen y enlazan lo que hay dentro de `docs/`; cuando algo
solo está en la raíz, se cita su ruta.

Para ver esta documentación en local:

```bash
pip install -r requisitos-dev.txt
mkdocs serve            # http://127.0.0.1:8000, con recarga al editar
mkdocs build --strict   # genera site/ y falla si hay enlaces rotos
```

`site/` es salida generada: está en `.gitignore` y no forma parte de la
entrega. Cómo se publicaría en GitHub Pages sin romper la web actual se
explica en
[Publicación y puerta legal](guia/publicacion-y-puerta-legal.md#esta-documentacion-con-mkdocs).
