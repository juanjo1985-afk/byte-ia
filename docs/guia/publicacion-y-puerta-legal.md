# Publicación y puerta legal

## La puerta legal: abierta por el responsable, sin desplegar

`LICENCIA_PUBLICADA` vale **`true`** (en `contenido/es/datos.json`) desde
el 17 dic 2026, cuando Juan Jose Gonzalez Gasalla aprobó las licencias como
responsable del proyecto y autorizó abrir la puerta. **No consta revisión
jurídica externa** y esa aprobación no debe citarse como firma de una
persona jurista (ver [registro de revisión legal](../REGISTRO_REVISION_LEGAL.md)).

- La web muestra el aviso de licencia en el pie.
- `herramientas/construir_dist.py` copia `LICENSE`, `NOTICE` y
  `AVISO_LEGAL.md` a `dist-publico/`.
- `python3 pruebas/prueba_publicacion.py --exigir-revision-legal` comprueba
  la coherencia de bandera, registro y avisos.
- **Abrir la puerta no despliega ni publica nada.** Publicar en internet
  sigue necesitando autorización expresa, destino elegido y cerrar o asumir
  por escrito el resto de pendientes humanos. La atribución de la misión 19
  fue aprobada por el responsable el 17 dic 2026, sin verificación externa.

## Qué se publica: solo `dist-publico/`

```bash
python3 herramientas/construir_dist.py       # genera dist-publico/
python3 pruebas/prueba_publicacion.py        # lista de permitidos y estado legal
```

Se publica **solo el contenido de `dist-publico/`**, nunca la raíz del
repositorio: así un archivo interno no se publica por accidente. La lista
de permitidos vive en `herramientas/construir_dist.py` (`index.html`,
`examen.html`, `.nojekyll`, tipografías, el JSON de `contenido/` sin
esquemas y el JSON del módulo; `LICENSE`/`NOTICE`/`AVISO_LEGAL.md` desde la
aprobación registrada del responsable). Quedan fuera, entre otros, `docente/` y las claves
del examen, `qa-completo.html`, `fuente/`, `pruebas/` y los informes
internos. La lista completa de comprobaciones está en la
[lista de comprobación de publicación](../CHECKLIST_PUBLICACION.md).

GitHub Pages ya se usa para la web: el flujo de publicación sube
`dist-publico/` como artefacto de Pages. Por eso publicar cualquier otra
cosa en Pages hay que hacerlo sin pisar ese despliegue (ver abajo).

## Esta documentación con MkDocs

Esta documentación se construye con **MkDocs Material** desde `docs/`, con
la configuración en `mkdocs.yml` (raíz del repo) y el idioma en castellano.

### Verla y construirla en local

```bash
pip install -r requisitos-dev.txt   # incluye mkdocs-material fijado
mkdocs serve                        # http://127.0.0.1:8000, recarga al editar
mkdocs build --strict               # genera site/; falla si hay enlaces rotos
```

`site/` es salida generada: está en `.gitignore`, no se versiona y no forma
parte de la entrega.

### Publicarla en GitHub Pages (sin publicar ahora)

**Ahora no se publica.** Cuando se decida hacerlo, hay que tener en cuenta
dos cosas: la autorización expresa de despliegue (la puerta legal está
abierta por aprobación del responsable, sin revisión jurídica externa, y
eso no autoriza publicar esta documentación) y que **Pages ya sirve la web** desde
`dist-publico/`. Un repositorio tiene un solo sitio de Pages, así que las
opciones sin romper la publicación actual son:

1. **Subruta `/docs` dentro del mismo despliegue** (recomendada si se
   publica): construir la documentación con `mkdocs build` y copiar el
   resultado a `dist-publico/docs/` antes de subir el artefacto de Pages,
   añadiendo esa carpeta a la lista de permitidos de
   `herramientas/construir_dist.py` a propósito y comprobándolo con
   `pruebas/prueba_publicacion.py`. La web seguiría en la raíz y la
   documentación en `…/docs/`. Exige tocar el flujo de publicación y la
   lista de permitidos: es un cambio deliberado, no un efecto lateral.
2. **Rama `gh-pages` separada**: `mkdocs gh-deploy` publica el sitio
   generado en una rama propia. Solo sirve si Pages pasa a servirse desde
   esa rama, lo que **sustituiría** el despliegue actual de la web salvo
   que la rama contenga también la web. No usar sin rehacer el despliegue
   completo y probarlo.
3. **Repositorio aparte para la documentación**: un segundo repo cuyo
   Pages sirva solo la documentación. No toca la web, pero parte el
   proyecto en dos y hay que mantener sincronizada la copia de `docs/`.

En los tres casos, el despliegue de la documentación necesita una
decisión humana explícita y registrada, igual que el de la web.
