# Documentación técnica — Byte IA Academy

Documento alineado con el código real del repositorio (diciembre 2026).
No describe una arquitectura idealizada distinta de la implementada.

## 1. Qué es

Plataforma web educativa, sin ánimo de lucro, para alumnado de aproximadamente 12 años (1.º de ESO).
Objetivo: comprender, cuestionar y usar la inteligencia artificial con criterio, seguridad y autonomía.

## 2. Tecnologías

| Pieza | Tecnología |
|-------|------------|
| Front | HTML5, CSS3, **JavaScript vanilla** (sin React/Vue/Angular) |
| Tipado | No usa TypeScript |
| Almacenamiento | `localStorage` del navegador (sin cookies de seguimiento) |
| Hosting previsto | GitHub Pages (estático) |
| Build | Python 3: `herramientas/ensamblar.py`, `herramientas/construir_dist.py` |
| Pruebas | Scripts en `pruebas/` (Python + a veces Playwright) |

**No hay backend propio ni APIs de modelos de IA en el cliente del alumnado.**

## 3. Organización del proyecto

```
byte-ia/
  fuente/           Código canónico (editar aquí)
    plantilla.html  Esqueleto de index.html
    estilos.css
    html/           Fragmentos HTML
    js/             Bloques de programa (se concatenan)
  herramientas/     Ensamblado, dist, licencia
  pruebas/          Pruebas automatizadas
  tipografias/      Solo LICENCIAS.txt (tipografías del sistema, caso 13)
  modulos/          Manifiestos y docs de módulos de conocimiento
  docente/          Privado (no publicar)
  dist-publico/     Único artefacto que debe desplegarse
  LICENSE, NOTICE, AVISO_LEGAL.md
```

## 4. Responsabilidad de carpetas clave

| Carpeta / archivo | Responsabilidad |
|-------------------|-----------------|
| `fuente/js/` | Lógica de la aplicación por bloques |
| `fuente/js/js_ui_comun.js` | Helpers DOM compartidos (botones, nodos, tarjetas) |
| `fuente/js/js_datos.js` | Temario ai-criterio (misiones, glosario, constantes) |
| `fuente/js/js_motores_juegos.js` | Fábricas reutilizables (tarjetas, elecciones, taller, caza, lab) |
| `fuente/js/js_motores.js` | Navegación de misión, misión 9, mapa IA, `registrarActividades` |
| `fuente/js/js_almacen.js` | Lectura/escritura de perfiles en localStorage |
| `fuente/js/js_herramientas.js` | UI de la ventana Herramientas de Byte |
| `fuente/js/js_modulo_ai_herramientas.js` | Laboratorio Familias AI (simulaciones) |
| `fuente/js/js_nucleo_modulo.js` | Registro de módulos de conocimiento (`ByteModulos`) |
| `modulos/ai-criterio/` | Manifiesto del itinerario principal |
| `modulos/ai-herramientas/` | Manifiesto del lab de familias |

## 5. Cómo se construye la página

1. `python3 herramientas/ensamblar.py --publico`
2. Sustituye `{{archivo}}` en la plantilla por el contenido de `fuente/`.
3. Genera `index.html` (y `examen.html` si existe la plantilla de examen).
4. Debe haber **exactamente un** `'use strict';` (lo aporta `js_datos.js`).

Orden relevante al final del script (extracto):

`js_nucleo_modulo` → datos → … → `js_ui_comun` → `js_herramientas_logica` → `js_modulo_ai_herramientas` → `js_herramientas` → …

## 6. “Componentes” en este proyecto

No hay framework de componentes. El patrón es:

- **Funciones** que crean nodos DOM (`crearNodo`, `crearBoton`, …).
- **Paneles** que rellenan un contenedor (`pintarPanelDe…`).
- **Datos** en objetos/arrays en `js_datos.js` o en el módulo AI.

### Helpers globales de UI (`js_ui_comun.js`)

| Función | Responsabilidad |
|---------|-----------------|
| `crearNodo` | Elemento + clase + textContent seguro |
| `crearBoton` | Botón accesible con manejador |
| `crearCampoDeTexto` | Textarea con etiqueta |
| `crearZonaDeResultado` | Región `aria-live` |
| `crearAvisoDeHerramienta` | Error breve |
| `crearMensajeDeRetroalimentacion` | Acierto / error |
| `crearTarjetaInformativa` | Artículo título + cuerpo |
| `crearListaDeTextos` | Lista `<ul>` desde array de strings |
| `porId` | Atajo a `getElementById` |
| `abrirDialogo` / `cerrarDialogo` | Diálogos modales |
| `vaciarContenedor` | Quita hijos sin `innerHTML` |

Uso: Herramientas de Byte y laboratorio Familias AI.

## 7. Estado y progreso

- Perfiles y estrellas: `localStorage` (clave histórica `chispa-ia-perfiles-v3` en módulo ai-criterio).
- Cada **módulo de conocimiento** debe usar su propia `claveAlmacen` si se añade otro temario.
- No hay `sessionStorage` ni cookies de analítica en el diseño previsto.

## 8. Contenido educativo

- Itinerario principal: módulo **`ai-criterio`** (~41 misiones), registrado con `ByteModulos`.
- Laboratorio de familias: módulo **`ai-herramientas`**, pestaña en Herramientas de Byte (sin estrellas propias).
- Textos de misiones: no refactorizar nomenclatura interna de datos sin revisar motores y pruebas.

## 9. Ejecución local

```bash
python3 herramientas/ensamblar.py --publico
# Abrir index.html en el navegador (o servir la carpeta por HTTP)
python3 herramientas/construir_dist.py   # genera dist-publico/
```

## 10. Pruebas

```bash
# Según el entorno:
python3 pruebas/ejecutar_todas.py
# Scripts individuales: prueba_csp.py, prueba_seguridad_chat.py, prueba_publicacion.py, …
```

Documentar siempre si una prueba no se pudo ejecutar.

## 11. Convenciones de nomenclatura (objetivo)

| Elemento | Convención | Ejemplo |
|----------|------------|---------|
| Variables / funciones propias | camelCase en español | `misionesCompletadas`, `pintarHerramienta` |
| Constantes | MAYÚSCULAS o camel de módulo | `TOTAL_MISIONES`, `FAMILIAS_AI` |
| APIs del navegador | inglés (no traducir) | `localStorage`, `addEventListener` |
| IDs de HTML estables | mantener | `ventana-herramientas`, `panel-herramienta` |

## 12. Qué no modificar a la ligera

- Claves de `localStorage` ya usadas por alumnado (rompe progreso).
- IDs y `data-accion` enlazados desde HTML y `js_eventos.js`.
- Contenido pedagógico de misiones sin revisión educativa.
- Inclusión de `qa-completo.html` en el dist público (excluido a propósito).
- Carpeta `docente/` (privada).

## 13. Licencias

- Código: MIT (`LICENSE`). `LICENCIA_PUBLICADA` controla el pie.
- Contenidos educativos: CC BY-NC-SA 4.0 (`NOTICE`).
- Tipografías: del sistema como diseño, decisión 17 dic 2026; no se distribuye ninguna de terceros (`tipografias/LICENCIAS.txt`).
- Activar pie: `python3 herramientas/publicar_licencia.py --revision-legal-hecha`.

## 14. Decisiones técnicas importantes

1. **Un solo HTML público** ensamblado: simple de desplegar en Pages.
2. **Sin IA real en el cliente**: simulaciones y reglas; transparencia al alumnado.
3. **Módulos de conocimiento** (`ByteModulos`) para poder reutilizar el motor con otros temarios.
4. **Helpers DOM centralizados** (`js_ui_comun.js`) para no duplicar creación de controles.
5. **Publicar solo `dist-publico/`**, nunca la raíz del repositorio.


## 15. Historial breve de refactorización

- **Bloque 1:** `js_ui_comun.js` + documentación técnica.
- **Bloque motores:** cabecera/TOC de `js_motores.js`, `crearBotonesDeNavegacion` con `crearBoton`, orden de carga.
- **Bloque 4 (js_ui_comun):** más helpers (`porId`, diálogos, `vaciarContenedor`); notas de uso en examen.
- **Bloque 3:** documentación de almacenamiento y navegación; cabeceras de responsabilidad.
- **Bloque 2:** el laboratorio AI y las herramientas usan `crearMensajeDeRetroalimentacion` donde había nodos de feedback repetidos; comentarios de responsabilidad en lógica de herramientas y chat.


## 16. Almacenamiento local (detalle)

Todo el progreso vive en **`localStorage`** del navegador del dispositivo.

| Clave | Uso |
|-------|-----|
| Valor de `CLAVE_ALMACEN` (módulo) | Perfiles v3 y ajustes docentes ligeros |
| `CLAVE_ALMACEN_V2` / `V1` | Solo lectura para migrar datos antiguos |
| `CLAVE_TEMA` | Preferencia de tema |

### API relevante (`js_almacen.js`)

| Función | Responsabilidad |
|---------|-----------------|
| `cargarProgreso` | Lee localStorage, migra v1/v2 si hace falta |
| `guardarProgreso` | Serializa `almacen` |
| `normalizarPerfil` | Sanea un perfil importado o leído |
| `motivoDeNombreNoValido` | Escudo de privacidad de nombres |
| `exportarPerfiles` / importación | Copia de seguridad en archivo (navegación) |

### Navegación (`js_navegacion.js`)

| Función | Responsabilidad |
|---------|-----------------|
| `mostrarVista` | Muestra una sección y oculta el resto |
| `irAPerfiles` / `irAlMapa` / `irAMision` / `irAlDiploma` | Rutas internas |
| `pintarPerfiles` / `pintarMapa` | Listados |
| `crearPerfilNuevo` / `borrarPerfil` | Alta/baja |
| `empujarHistorial` / `alVolverAtras` | Botón atrás del navegador |

**Importante:** no renombrar campos persistidos (`estrellasPorMision`, `completadas`, `a`/`f`/`u` del repaso) sin migración explícita.


## 17. Motores de misión (`js_motores.js`)

Archivo grande (~1800 líneas) que **no** conviene partir a ciegas: concentra el registro de las 41 misiones.

| Zona | Responsabilidad |
|------|-----------------|
| `crearBotonesDeNavegacion` | Mapa / diploma / examen de bloque / siguiente |
| `pintarPanelFinal` | Cierre de actividad |
| `crearJuegoDeTarjetas` | Misiones tipo dataset |
| `crearJuegoDeElecciones` | Decisiones |
| `crearTallerDeInstrucciones` | Prompts / instrucciones |
| Misión 9 | Sesgos (estado local de sesión) |
| `crearJuegoDeCaza` / `crearLaboratorio` | Actividades especiales |
| `registrarActividades` | Enlaza cada misión con su fábrica y `reiniciadoresMision` |

**Orden de carga:** `js_ui_comun.js` → `js_motores_juegos.js` → `js_motores.js`.

**Riesgo:** cambiar firmas de `crearJuegoDe*` o índices de `reiniciadoresMision` rompe misiones y el botón «repetir».


## 18. Esquema JSON de módulos de conocimiento

Ruta: `modulos/ai-criterio/`

| Archivo | Rol |
|---------|-----|
| `modulo.json` | Resumen validable del módulo |
| `esquemas/modulo-conocimiento.schema.json` | Contrato formal |
| `datos/etapas.json` | 15 etapas |
| `datos/misiones/indice.json` | 41 misiones (metadatos) |
| `datos/misiones/mision-XX.json` | **41/41** con teoría en texto plano + tipo de actividad |
| `datos/glosario-indice.json` | Términos y alias |
| `fuente/js/js_cargador_modulo.js` | `ByteCargadorModulo` (validación + fetch opcional) |

**Runtime actual:** el navegador sigue usando `js_datos.js` ensamblado. El JSON es la fuente de verdad **progresiva** y el contrato para nuevos módulos.
