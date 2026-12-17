# Cómo ensamblar

`index.html` y `examen.html` **se generan**; no se editan a mano. Se edita
el contenido en `contenido/` (ver [Arquitectura JSON](arquitectura-json.md))
o el código en `fuente/`, y se vuelve a ensamblar. Solo hace falta Python 3;
si nunca has usado la terminal, empieza por
[La terminal y Python, paso a paso](terminal-y-python.md).

## Comandos

```bash
# 1. Validar el contenido (esquemas y coherencia entre JSON)
python3 herramientas/validar_contenido.py

# 2. Ensamblar las páginas públicas (index.html y examen.html)
python3 herramientas/ensamblar.py --publico

# Sin --publico: además genera docente/corregir.html si existen las claves
# privadas del docente. Sin esa carpeta, usa --publico.
python3 herramientas/ensamblar.py
```

El ensamblador (`herramientas/ensamblar.py`) parte de las plantillas de
`fuente/` (`plantilla.html` y `plantilla_examen.html`), sustituye los
marcadores `{{nombre.ext}}` por los bloques de `fuente/html/`,
`fuente/estilos.css` / `fuente/examen_estilos.css` y `fuente/js/`, incrusta
los JSON de `contenido/` como bloques `application/json` y rellena los
textos `{{texto:clave}}` de las plantillas. El resultado funciona como
archivo local, sin servidor y sin red.

La corrección del docente (`docente/corregir.html`) es **privada**: usa las
claves de `docente/claves/examen_claves.js`, vive en `docente/` y esa
carpeta está en `.gitignore`: no se sube ni se publica nunca.

## Después de ensamblar

1. Ejecutar las pruebas que toquen lo cambiado (ver [Pruebas](pruebas.md)).
   Como mínimo, el QA dirigido por los JSON si se ha tocado contenido.
2. Comprobar que el HTML generado no deriva: la integración continua hace
   `git diff --exit-code` sobre `index.html` y `examen.html`, así que hay
   que entregar el HTML reensamblado junto con el cambio de fuente o de
   contenido, no uno sin el otro.
3. Para preparar el paquete publicable está
   `python3 herramientas/construir_dist.py`, que genera `dist-publico/`
   solo con la lista de permitidos. Publicar es otra cosa y tiene su
   puerta legal: ver
   [Publicación y puerta legal](publicacion-y-puerta-legal.md).

## Errores típicos

- **Editar `index.html` directamente**: el siguiente ensamblado lo pisa.
  Edita `contenido/` o `fuente/`.
- **Meter un texto nuevo en el JS**: el contenido va en JSON; la auditoría
  `pruebas/prueba_sin_contenido_js.py` lo detecta.
- **Olvidar reensamblar tras tocar un JSON**: la web seguiría mostrando el
  contenido anterior incrustado y la CI marcaría deriva del HTML generado.
