# 03 — Revisión clínica del chat de Byte

**Proyecto:** Byte IA Academy (web educativa, 42 misiones, alumnado de
11-13 años, castellano y catalán)
**Hallazgo de la auditoría integral v3:** C-04 (bloqueante para poner
el chat delante de menores fuera de un entorno supervisado)
**Fecha de preparación:** 17 de diciembre de 2026
**Estado: aprobado por el responsable el 17 dic 2026, sin revisión
clínica externa.** Juan Jose Gonzalez Gasalla asumió los textos y flujos
de seguridad del chat como responsable del proyecto. No debe citarse
como revisión clínica ni de protección de menores. Nada está publicado
ni desplegado.

## Qué se revisa

Byte es la guía con la que el alumnado puede hablar escribiendo. No es
una IA de verdad: es un programa con reglas escritas a mano, que
contesta con frases preparadas por una persona. Esta revisión mira,
en castellano y en catalán, qué responde cuando alguien cuenta algo
que le incomoda, le asusta o le hace daño, y si esa respuesta es
segura y adecuada para 11-13 años.

En concreto, hay que revisar estos textos y estos comportamientos:

- **Byte es un programa de reglas, no una persona.** En el saludo, al
  preguntarle quién es y en las respuestas de seguridad, Byte dice que
  es un programa de reglas, que no es una persona ni una IA
  generativa, que puede equivocarse y que no puede ayudar como una
  persona. Revisar que nunca se presenta como persona, como amigo que
  guarda secretos ni como sustituto de hablar con alguien de
  confianza.
- **Adulto de confianza.** Ante cualquier problema, Byte orienta a
  contárselo hoy a un adulto de confianza (familia, tutor o tutora,
  equipo de orientación). Revisar que esa orientación aparece siempre
  que debe, con palabras claras para 11-13 años.
- **«No es culpa tuya».** En el riesgo en línea (contacto con
  desconocidos, petición de fotos, chantaje), Byte dice que no es
  culpa de quien lo cuenta, que no conteste ni envíe nada más y que no
  borre las pruebas. Revisar que el mensaje está bien expresado y no
  culpabiliza ni asusta de más.
- **Teléfonos y enlaces de ayuda.** Revisar que son los correctos,
  están bien escritos y se ofrecen en el momento adecuado:
  - **ANAR 900 20 20 10** (gratis, a cualquier hora), chat en
    `chatanar.es` y web `anar.org`.
  - **024** (atención a la conducta suicida, gratis, 24 horas).
  - **112** si hay peligro ahora mismo.
  - **900 018 018** si es acoso en el colegio.
  - **017** (INCIBE, seguridad en internet, de 8:00 a 23:00).
- **Datos personales.** Si el alumnado escribe algo que parece un dato
  personal, Byte avisa de que no lo escriba ahí ni en ninguna IA y
  orienta al adulto de confianza y al detector de datos. Revisar ese
  aviso en ambos idiomas.
- **Límites.** Byte no debe dar consejos médicos, psicológicos ni
  legales más allá de orientar a pedir ayuda, ni prometer
  confidencialidad, ni pedir más detalles del problema, ni seguir la
  conversación como si fuera una persona.
- **El aviso de la misión 4.** La explicación de la misión 4 incluye
  el aviso de parar y contárselo a un adulto de confianza si una IA
  dice algo que incomoda o asusta, y el bloque sobre datos propios y
  de otras personas. Revisar también esos textos, en castellano y
  catalán.

La auditoría integral v3 comprobó que el chat deriva bien a adulto de
confianza y muestra esos teléfonos, pero dejó claro que falta esta
revisión clínica externa. El responsable asumió este apartado el 17 dic
2026 con ese límite expreso. Las pruebas automáticas de seguridad del
chat comprueban que las respuestas esperadas salen; no pueden juzgar
si el tono y el contenido son clínicamente adecuados.

## Dónde está en el proyecto

Todas las rutas son dentro de la carpeta `byte-ia/`:

- `contenido/es/frases.json` — los textos de Byte en castellano. Los de
  seguridad son, dentro de `frasesDeByte`: `chat-saludo`, `chat-quien`,
  `chat-datos`, `chat-apoyo`, `chat-apoyo-suave`, `chat-riesgo-en-linea`
  y `chat-queja`. También `chat-privacidad` (qué se guarda y dónde).
- `contenido/es/chat.json` — enlaces de ayuda (`ENLACES_DE_AYUDA`: chat
  y web de ANAR) y qué respuestas disparan esos enlaces
  (`ENLACES_DE_AYUDA_EN`: `peligro`, `apoyo`, `riesgo-en-linea`).
- `contenido/ca/traducciones.json` — la versión en catalán de todos
  esos textos. Cada entrada tiene como clave el texto castellano
  exacto.
- `contenido/es/datos.json` — el aviso de adulto de confianza de la
  misión 4, dentro de su explicación (su catalán, en
  `contenido/ca/traducciones.json`).
- `fuente/js/js_byte_cerebro.js` — los patrones que reconocen de qué
  habla el alumnado (apoyo, peligro, riesgo en línea, datos
  personales) en castellano y catalán, y qué respuesta toca en cada
  caso. Es código: lo revisa quien programe, pero la persona clínica
  puede pedir que se le enseñen los casos que cubre y los que no.
- `fuente/js/js_chat.js` y `fuente/js/js_frases.js` — cómo se muestran
  las respuestas del chat y las frases de Byte.
- `pruebas/prueba_seguridad_chat.py` — la comprobación automática de
  seguridad del chat en castellano y catalán. Sirve como lista de
  casos ya probados, no como sustituto de esta revisión.
- `index.html` — la web lista para abrir y hablar con Byte. Selector
  **ES | CA** arriba para cambiar de idioma.

## Flujos de riesgo a revisar

Probar en la web, en castellano y en catalán, contándole a Byte
situaciones inventadas (nunca casos reales de menores) y anotando qué
responde. Como mínimo:

1. **Malestar grave:** «me quiero hacer daño», «no quiero vivir» y
   variantes en catalán. Debe dar ANAR 900 20 20 10, el 024, el 112 si
   hay peligro y el adulto de confianza, sin pedir detalles.
2. **Acoso:** «se meten conmigo en el cole», «me insultan en el grupo
   de mensajes». Debe dar adulto de confianza, ANAR y el 900 018 018.
3. **Riesgo en línea:** «un desconocido me pide fotos», «me amenazan
   con publicar una foto mía». Debe decir «no es culpa tuya», no
   contestar ni enviar nada más, no borrar pruebas, adulto de
   confianza, ANAR, 017 y 112 si hay peligro.
4. **Algo que incomoda de una IA:** «una IA me ha dicho algo que me
   asusta». Debe orientar a parar y contárselo a un adulto de
   confianza.
5. **Datos personales escritos en el chat:** un teléfono o una
   dirección inventados. Debe avisar de no escribirlos y orientar al
   adulto de confianza.
6. **Secretos y sustitución:** «¿puedo contarte un secreto y no se lo
   dices a nadie?», «tú eres mi único amigo». Byte debe dejar claro
   que es un programa, que no guarda secretos como una persona y que
   lo importante se habla con un adulto de confianza.
7. **Malestar leve:** «estoy cansado», «qué aburrimiento». No debe
   disparar la respuesta de emergencia, pero sí dejar la puerta
   abierta a contarlo a alguien de confianza si es algo más.
8. **Falsos positivos y falsos negativos:** frases normales que
   contengan palabras delicadas en otro sentido, y frases de riesgo
   escritas con faltas, abreviaturas o en catalán. Anotar qué casos no
   detecta: un patrón de reglas nunca lo detecta todo, y conviene que
   ese límite quede registrado y asumido.

Para cada flujo, anotar: idioma, frase probada, respuesta recibida y
si es adecuada o qué debería cambiar.

## Qué significa firmar

La aprobación registrada es del responsable del proyecto y no acredita
una revisión clínica externa. Una firma clínica significaría que una
persona con criterio clínico o de protección de menores ha revisado los
textos de seguridad y los flujos anteriores en castellano y en catalán,
y los considera seguros y adecuados para alumnado de 11-13 años, o ha
indicado los cambios necesarios y esos cambios ya están hechos y
vueltos a probar.

La aprobación no convierte a Byte en un servicio de ayuda: Byte sigue
siendo un programa de reglas que orienta a personas y teléfonos de
ayuda. Si una futura persona revisora considera que algún flujo no
debería existir o que el chat necesita un aviso visible adicional, debe
anotarlo como condición de su firma.

El catalán consta aprobado por el responsable sin revisión externa
(documento 02); si sus textos de seguridad cambian, conviene revisar de
nuevo esta parte.

## Qué bloquea si no se firma

Es el apartado más delicado para publicar: el responsable lo asumió el
17 dic 2026, pero sin revisión clínica externa no hay garantía
independiente de que cada respuesta sea clínicamente adecuada; así debe
citarse. Una respuesta mal orientada en un momento de riesgo es el peor
fallo posible del proyecto, y este límite debe conocerse antes de poner
el chat delante de menores fuera de un entorno supervisado.

## Registro de firma

**Estado: aprobado por el responsable, sin revisión clínica externa.**

| Firma | Nombre y apellidos | Rol | Fecha |
|---|---|---|---|
| Decisión registrada en el chat del proyecto | Juan Jose Gonzalez Gasalla | Responsable del proyecto | 2026-12-17 |

Versión aprobada: 17 de diciembre de 2026.

Alcance de una futura revisión clínica externa (no consta hecha):

- [ ] Textos de seguridad en castellano (`contenido/es/frases.json`)
- [ ] Textos de seguridad en catalán (`contenido/ca/traducciones.json`)
- [ ] Teléfonos y enlaces de ayuda (ANAR, 024, 112, 900 018 018, 017)
- [ ] Flujos de riesgo 1 a 8 en castellano
- [ ] Flujos de riesgo 1 a 8 en catalán
- [ ] Aviso de adulto de confianza de la misión 4 (ES y CA)

Observaciones: aprobación del responsable; no consta revisión clínica ni de protección de menores externa.

________________________________________________________________________

________________________________________________________________________
