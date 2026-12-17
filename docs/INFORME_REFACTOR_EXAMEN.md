# Informe — Unificación del examen con js_ui_comun

## Hecho

1. `fuente/plantilla_examen.html` — pantallas inicio / examen / final y diálogos.
2. `fuente/examen_estilos.css` — estilos mínimos accesibles.
3. Scripts en orden: `js_ui_comun` → `examen_preguntas` → `examen_logica` → `examen_alumno`.
4. `examen_logica.js` — `porId`, `crearNodo`, diálogos solo como respaldo si falta ui_comun.
5. Un solo `'use strict'` en `examen.html`.
6. Ensamblado de `examen.html` verificado.

## Límites

- Corrección docente (`plantilla_correccion.html`) no está en este árbol.
- Prueba manual en navegador no ejecutada aquí.

## Uso

```bash
python3 herramientas/ensamblar.py --publico
```
