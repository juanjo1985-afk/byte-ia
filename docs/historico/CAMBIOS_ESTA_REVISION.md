# Cambios v4 (17 dic 2026) — ronda de auditoría integral v3

48 casos decididos uno a uno por Juanjo: aplicado todo salvo
PRIV-V3-05 aparcado. Detalle y decisiones en `docs/DECISIONES_V4.md`,
evidencia ejecutada en `docs/ESTADO_Y_PENDIENTES_V4.md` y paquetes de
firma humana en `docs/revision-humana/`. Nada publicado;
`LICENCIA_PUBLICADA=false`.

# Cambios (14 dic 2026) — módulos familia AI

## Módulo montado: `ai-criterio` (familia AI)

- Id de módulo: **`ai-criterio`** (antes ia-criterio)
- Carpeta: `modulos/ai-criterio/` (datos, examenes, frases, diploma)
- Registro en `js_datos.js` + exámenes en `js_datos_examenes.js`
- Convención: todo lo de inteligencia artificial usa prefijo/familia **AI**
- Otros temarios NO usan `ai-` (`_plantilla-modulo/`)

## UX
- FAB no tapa texto (padding inferior + padding-right en avisos ≤420px)
- Cerrar globo 44×44 px

## Licencia
- LICENSE (MIT) + NOTICE (CC BY-NC-SA, AI module, limitación de responsabilidad)

```bash
python3 herramientas/ensamblar.py --publico
```

## Revisión 16 dic 2026 (Muse, sobre byte-ia-mejorado-p0p1.zip)

Ver `docs/ESTADO_Y_PENDIENTES_V4.md`: fuga de publicación por `modulos/**/docente/` corregida,
`prueba_seguridad_chat.py` reparada (42/42), CI con Playwright fijado + seguridad del chat +
control de deriva, ejemplo de workflow movido a `docs/ejemplos/`, nota interna JSON no visible,
texto plano sin artefactos de interfaz, README actualizado. Pruebas: CSP 15/15, chat 42/42,
JSON navegador 321/321, publicación 12/12 (+aviso legal). Pendiente humano: revisión legal,
editorial 41/41, catalán y JSON fuente única (decisión de alcance).

- Catalán completo con selector ES|CA persistente, diccionario de 5.626 claves, seguridad del chat en catalán y prueba_idioma 21/21 (16 dic 2026, tarde). Revisión humana del catalán pendiente de firma.
- Migración completa a JSON como fuente única (16 dic 2026, noche): contenido en `contenido/es/` + `contenido/ca/traducciones.json`, esquemas y manifiesto; JS como motor sin contenido incrustado (auditoría 0 hallazgos); ensamblador incrusta los JSON y rellena textos de plantillas; herramientas y CI actualizadas. Pruebas: contenido 35/35, CSP 15/15, idioma 21/21, seguridad 113/113, misiones es 321/321 y ca 124/124. Pendiente humano: firma del catalán, legal, editorial, clínica, accesibilidad física.


## Remediación Fase B (16 dic 2026, noche)

MEDIO/BAJO automatizables y parte automatizable de los parciales, incluido
UX-08: plataforma multimateria con materia de prueba solo JSON + manifiesto
(`materia-prueba.html`), accesibilidad automatizada nueva
(`pruebas/prueba_accesibilidad.py`, 29/29), lista blanca HTML en contenido,
dist con lista exacta y escaneo, claves de texto semánticas (0 `t<hex>`),
informe por tipos sin total mezclado, documentación por tareas y licencias
documental. Evidencia: pytest 269 con cobertura 100 % en `herramientas/`,
Vitest 480/480 con 100 % x4 en `fuente/js/` + `inventario_logica.js`, CSP
18/18, idioma 21/21, chat 113/113, misiones CA 124/124, publicación 14/14
(+2 avisos), MkDocs `--strict` OK. Matriz 328 completa: pendiente de la
fase final. Pendientes humanos sin PASS ficticios: legal, V-02, firma del
catalán, editorial 41/41, clínica, lector/dispositivos, bancos `correcta`,
atribución misión 18, `.woff`, despliegue.


## Remediación fase final (16 dic 2026, noche)

Reejecución completa tras las Fases A+B: suites QA en verde (CSP 18/18,
idioma 21/21, chat 113/113, JSON-navegador 365/365, misiones CA 124/124,
accesibilidad 29/29, publicación 14/14 + 2 avisos), pytest 269 con
cobertura 100 %, Vitest 480/480 con cobertura 100 % x4, MkDocs `--strict`
OK, dist 80 archivos y matriz 328/328 OK en 1244 s con capturas nuevas y
0 en blanco (VIS-01). Pendientes humanos sin PASS ficticios: legal,
V-02, firma del catalán, editorial 41/41, clínica, lector/dispositivos,
bancos `correcta`, atribución misión 18, `.woff`, despliegue, manual con
persona no programadora y preguntas de examen de las misiones 4 y 7.

## Integración 17 dic 2026 (teorías + glosario + mini-preguntas)

Excel ES-CA aportados por Juanjo integrados en las fuentes vivas
(`contenido/es/datos.json` + `contenido/ca/traducciones.json`, texto plano
de misiones regenerado, ensamblado y dist regenerados): teorías nuevas
solo en misiones 1-4 (5-41 ya vigentes; CA completo conservado del
diccionario, no los resúmenes del Excel), 4 definiciones de glosario
actualizadas con CA retraducido (14, 15, 32, 34) y mini-preguntas ya
coincidentes (108/108) con feedback CA compuesto añadido. Público objetivo: 11-13 años, fijado por Juanjo el 17 dic 2026
(los Excel indicaban 12-14). Detalle y verificación en
`docs/ESTADO_Y_PENDIENTES_V4.md`. Pendiente humano: firma del catalán,
legal, editorial
y el resto de la lista de estado. Nada publicado.

Ampliaciones 17 dic 2026 en la misma entrega: interfaz (1.232 clasificados;
57 visibles completados en CA, 172 fragmentos de código intactos), chat y
frases (380; seguridad FIJA intacta; CA de consejo 20, nombres y plantilla),
exámenes (185 preguntas + 78 final; 2 explicaciones CA; claves intactas) y
herramientas IA (19 catálogo, UI 143, módulo/rondas 65; marca Le Chat/Mistral
corregida; regex de bulos con palabras catalanas). Detalle en
`docs/ESTADO_Y_PENDIENTES_V4.md`. Nada publicado; puerta legal cerrada.

Ampliación v2 17 dic 2026: recuperado por decisión de Juanjo el aviso de
adulto de confianza y el bloque de datos de otras personas en la teoría de
la misión 4 (ES y CA); recursos externos 12/12 verificados en ES y CA con
compuestos CA de enlace añadidos; materia de prueba 133 textos coincidentes
y cargando en ambos idiomas; hablante CA corregido a «Noi de 12 anys».
Detalle en `docs/ESTADO_Y_PENDIENTES_V4.md`. Nada publicado; puerta legal
cerrada.

Bloques restantes 17 dic 2026 (misma v2): 1.624 textos ya coincidentes;
valores internos sin traducir intactos y visibles sin CA completados
(spam/phishing, comentario de seguridad de situaciones, plantilla m22 y
rarezas del avatar). Detalle en `docs/ESTADO_Y_PENDIENTES_V4.md`.

Ampliación v3 17 dic 2026: Juanjo fijó el público objetivo en 11-13 años
(1.º ESO), resolviendo la discrepancia con los Excel optimizados, que
indicaban 12-14. El contenido visible ya decía 11-13 en ES y CA; sin
cambios en misiones ni en edades/condiciones de herramientas externas.
Detalle en `docs/ESTADO_Y_PENDIENTES_V4.md`. Nada publicado; puerta legal
cerrada.

Ronda de decisiones v3 completa 17 dic 2026: público objetivo 11-13 años,
fijado por Juanjo el 17 dic 2026 (los Excel indicaban 12-14; consta en
LEEME, README y docs, sin tocar edades de herramientas externas); JSON
como fuente única aceptado por Juanjo el 17 dic 2026 (V-02 cerrado y
fuera de las listas vivas; las menciones anteriores quedan como nota
histórica); paquete de revisión humana preparado para imprimir y firmar
(`byte-ia-paquete-revision-humana-2026-12-17.md`, en la entrega, fuera
del repo). Ejecutado y verificado el 17 dic 2026: validar_contenido VÁLIDO (0 fallos, 3 avisos); pytest 275/275 con cobertura 100 % en herramientas/; Vitest 488/488 con cobertura 100 % x4; QA Playwright: contenido JSON 37/37, idioma 21/21, misiones CA 124/124, seguridad chat 113/113, activador teoría 18/18, módulo JSON misiones 304/304, CSP 18/18, publicación 14/14 (+2 avisos), accesibilidad 29/29, módulo nuevo 322/322, sin contenido en JS 0 hallazgos, innerHTML 2/2, JSON navegador 365/365; matriz 328/328 OK en 1255 s, flujos extra 8/8, motores portátil 2/2, 328 capturas sin ninguna en blanco. Hecho: respuestas fuera
del JSON público, preguntas del examen final para las misiones 4 y 7,
diploma en catalán también en canvas, errata CA de `chat-datos` corregida
con el resto de seguridad intacta, textos docentes de apoyo/ampliación
específicos (estado sigue borrador pendiente de validación) por misión en ES y CA, y matriz 328 reejecutada
completa. Pendiente humano sin PASS ficticios: legal y puerta de
publicación, firma del catalán, editorial 41/41, clínica, lector de
pantalla/dispositivos físicos, manual con persona no programadora,
atribución misión 18, tipografías `.woff` y despliegue. Detalle en
`docs/ESTADO_Y_PENDIENTES_V4.md`. Nada publicado; `LICENCIA_PUBLICADA=false`,
puerta legal cerrada.
