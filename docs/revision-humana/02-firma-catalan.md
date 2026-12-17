# 02 — Firma del catalán

**Proyecto:** Byte IA Academy (web educativa, 42 misiones, alumnado de
11-13 años, castellano y catalán)
**Hallazgo de la auditoría integral v3:** C-03 (bloqueante para
ofrecer la versión en catalán como definitiva)
**Fecha de preparación:** 17 de diciembre de 2026
**Estado: aprobado por el responsable el 17 dic 2026, sin firma ni
revisión de una persona catalanohablante externa.** Juan Jose Gonzalez
Gasalla asumió la versión en catalán como responsable del proyecto. No
debe citarse como firma o revisión de una persona catalanohablante.
Nada está publicado ni desplegado.

## Qué se revisa

Que la versión en catalán suena natural y correcta en toda la web, y
que dice lo mismo que la versión en castellano. En concreto:

- Las 42 misiones: explicaciones, actividades, respuestas de acierto y
  error, insignias y textos para docentes.
- El glosario (58 términos), las mini-preguntas, los exámenes de bloque
  y el examen final, y el diploma.
- La interfaz: botones, avisos, perfiles, ajustes y mensajes de
  accesibilidad (los textos que lee un lector de pantalla).
- Las respuestas de Byte en el chat, y en especial los textos de
  seguridad: qué hacer si algo incomoda o asusta, el adulto de
  confianza y los teléfonos de ayuda. Deben decir exactamente lo mismo
  que en castellano, sin perder ningún número ni ningún matiz.
- Que no quedan frases en castellano sueltas al usar la web en catalán.

La auditoría integral v3 comprobó que el contenido está completo en
ambos idiomas (paridad de contenido: las teorías de las 42 misiones
están enteras en catalán, no resumidas), pero encontró errores
verbales sistemáticos en catalán (por ejemplo, formas como «sali» o
«lliuraments» usadas como verbo). Es decir: hay paridad de contenido,
pero todavía no de calidad lingüística. Por eso hace falta esta
corrección y esta firma, y no basta con que la web «funcione» en
catalán.

## Corrección catalana hecha en esta ronda

Corrección aplicada el 17 de diciembre de 2026 sobre
`contenido/ca/traducciones.json` (diccionario 6.278 → 7.043 entradas:
766 nuevas por el contenido nuevo de esta ronda, 74 valores corregidos
y 1 huérfano retirado; después se añadieron las entradas de
herramientas, recursos y textos nuevos de la integración v4).
Patrones corregidos, con recuento de la revisión automática:
`sali` → `surt` (8), `que lliuraments` → `que lliures` como verbo (10;
los usos como sustantivo quedan), `Vaig donar` → `Digues` (1),
`no es compten a una IA` → `no s'expliquen` (1), `solos` → `sols` (2),
`Solo/solo` → `Només/només` (5), `Gana el prompt` → `Guanya` (5),
`Público` → `Públic` (4), `quina vols` → `què vols` (2),
`cambra` → `càmera` (3), confusión `compte/compta` como verbo (9),
`les hi apanya` → `se'n surt` (3), 6 títulos compuestos del chat
traducidos y retirada la entrada huérfana antigua del glosario LLM.
Verificación automática: los patrones corregidos dan 0 apariciones y
ningún nodo de teoría queda sin entrada en catalán. Esto NO sustituye
una firma de una persona catalanohablante: no consta ninguna. El
responsable asumió el catalán el 17 dic 2026 con ese límite expreso.

## Cómo revisar

La forma práctica de revisarlo es usar la web, no leer archivos:

1. Abrir `index.html` con doble clic (funciona sin internet).
2. Pulsar el selector **ES | CA** de arriba para pasar a catalán. El
   idioma elegido se recuerda en el aparato; también se puede abrir
   con `?idioma=ca` al final de la dirección.
3. Crear un perfil con un apodo y recorrer el mapa: entrar en las
   misiones, leer las explicaciones (también desplegando «Quiero saber
   más» / «Vull saber-ne més»), hacer las actividades y leer las
   respuestas de acierto y de error.
4. Abrir el glosario, las herramientas de Byte y el chat, y hablar con
   Byte en catalán, incluidas frases delicadas inventadas, para ver
   las respuestas de seguridad en catalán.
5. Abrir `examen.html`, pasar también a catalán con su selector y
   leer las preguntas del examen final.
6. Comparar con el castellano cuando algo suene raro: volver a ES con
   el selector y leer el mismo texto.

Para quien prefiera revisar los textos en archivo:

- `contenido/ca/traducciones.json` — todo el texto en catalán. Cada
  entrada tiene como clave el texto castellano exacto y como valor su
  traducción al catalán.
- `contenido/es/` — el texto original en castellano, repartido en
  archivos: `datos.json` (misiones y etapas), `frases.json` (frases de
  Byte, incluidos los textos de seguridad del chat), `chat.json`
  (enlaces de ayuda y pantallas del chat), `textos.json` (interfaz),
  `examen.json` y `examenes-bloque.json` (exámenes) y
  `herramientas.json` (herramientas de IA).
- `index.html` y `examen.html` — la web ya fabricada, lista para abrir.
  No se editan a mano: si se corrige un texto, se corrige en
  `contenido/` y la web se regenera.
- `docs/ESTADO_Y_PENDIENTES_V4.md` — historial de la integración
  castellano-catalán y de lo que sigue pendiente.
- `docs/guia/pendientes-humanos.md` — consta allí la aprobación del
  responsable sin revisión catalanohablante externa.

Si se encuentran errores, lo útil es anotarlos con la misión o la
pantalla donde aparecen y, si se puede, el texto castellano
correspondiente: así la corrección se localiza enseguida en
`contenido/ca/traducciones.json`.

## Qué significa firmar

La aprobación registrada es del responsable del proyecto y no acredita
una revisión lingüística externa. Una firma catalanohablante significaría
que una persona catalanohablante ha recorrido la
versión en catalán (web y examen, incluido el chat y sus textos de
seguridad), la considera correcta, natural y adecuada para alumnado de
11-13 años, y que dice lo mismo que la versión en castellano. Los
errores encontrados se corrigen antes de firmar, o se anotan abajo
como condición expresa de la firma.

La firma vale para la versión revisada. Si después se cambian textos
en catalán de forma importante, conviene que la misma persona (u otra
catalanohablante) revise los cambios y lo deje anotado con fecha.

## Qué bloquea si no se firma

El responsable asumió el catalán el 17 dic 2026, pero sin firma
catalanohablante externa no hay garantía independiente de calidad
lingüística ni de que los textos de seguridad en catalán sean exactos;
así debe citarse. La clínica del chat (documento 03) consta aprobada por
el responsable sin revisión clínica externa.

## Registro de firma

**Estado: aprobado por el responsable, sin firma ni revisión
catalanohablante externa.**

| Firma | Nombre y apellidos | Rol | Fecha |
|---|---|---|---|
| Decisión registrada en el chat del proyecto | Juan Jose Gonzalez Gasalla | Responsable del proyecto | 2026-12-17 |

Versión aprobada: 17 de diciembre de 2026.

Alcance de una futura revisión catalanohablante externa (no consta hecha):

- [ ] Mapa, etapas y 42 misiones en catalán
- [ ] Glosario, mini-preguntas y diploma en catalán
- [ ] Exámenes de bloque y examen final en catalán (`examen.html`)
- [ ] Chat de Byte en catalán, incluidos los textos de seguridad
- [ ] Interfaz, perfiles y ajustes en catalán

Observaciones: aprobación del responsable; no consta revisión de una persona catalanohablante externa.

________________________________________________________________________

________________________________________________________________________
