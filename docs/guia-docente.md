# Guía docente — Byte IA Academy

> Borrador generado tras la auditoría. Revísalo antes de entregarlo a otras personas. No es asesoramiento jurídico.

## 1. Cómo usar la plataforma
- Es una web que funciona en el navegador, sin cuentas ni formularios. El progreso se guarda **solo en el navegador del alumno**.
- **Recorrido básico:** etapas 1 a 4, que se desbloquean una tras otra.
- **Ampliación:** al aprobar el examen del bloque 4 se desbloquean a la vez las etapas 5 a 15. Conviene seguir el itinerario que propone la web (la misión «★ Recomendada»), aunque el alumnado puede explorar otras etapas con orientación docente.
- **Las estrellas no son evidencia de evaluación.** Representan el progreso dentro del juego, se guardan en el navegador y pueden editarse: no acreditan por sí solas que el alumno haya comprendido los contenidos. Para evaluar usa el examen del docente y, mejor aún, habla con el alumnado.
- Pide al alumnado que use un **apodo**, no su nombre completo.
- Si el equipo es compartido, usa un perfil por alumno. La pantalla de perfiles ya no enseña las estrellas de cada uno.

## 2. Sesión de 50 minutos sobre la misión 3 (detector de inventos)
| Minutos | Qué se hace |
|---|---|
| 5 | Pregunta inicial: «Pides a una IA el resumen de un libro que salió esta semana y te da tres capítulos inventados. ¿Qué haces?» |
| 15 | Misión 3 individual |
| 15 | Parejas: una cifra sospechosa y dos fuentes para comprobarla |
| 10 | Puesta en común |
| 5 | Tarjeta de salida: «una cosa que haré antes de fiarme de una IA» |

## 3. El examen del docente (`examen.html` y `docente/corregir.html`)
- `examen.html` es para el alumnado y no lleva respuestas. Se puede publicar.
- **`docente/corregir.html` contiene las respuestas correctas.** No lo publiques ni lo compartas con el alumnado. **No tiene contraseña ni cifrado**: su única protección es no publicarlo. Por eso está en `.gitignore`.
- **Cómo conseguirlo (docentes sin Python):** la persona responsable del proyecto lo genera con `python3 herramientas/ensamblar.py` y lo envía por un **canal privado** (correo o nube del centro). No lo subas a GitHub ni a una web abierta. Objetivo: que un docente lo tenga en menos de 5 minutos.
- El test se corrige solo y las respuestas escritas se corrigen con una rúbrica. La herramienta no comprende las respuestas: solo busca palabras clave y puede sugerir una puntuación incorrecta. Lee cada respuesta y confirma tú la valoración; nada cuenta hasta que la confirmes.
- El examen de bloque se aprueba con **6 de 8**. Se puede hacer un examen al día.

## 4. Protección de datos (para el centro)
- Antes de usarla en clase, **el centro debe decidir si la autoriza** según su propia política de protección de datos. Informa a las familias.
- La web no tiene cuentas ni envía lo que escribe el alumnado a ningún servidor. Está alojada en GitHub Pages, que **registra y guarda la dirección IP de quien la visita** por seguridad.
- Si el alumno activa la lectura en voz alta, el navegador puede enviar el texto que se lee al servicio de voz de su fabricante (por ejemplo Google o Microsoft).
- El nombre del diploma se guarda en el navegador y entra en la copia de seguridad `byte-ia-perfiles.json`.

## 5. Ayuda al alumnado
El chat de Byte da, ante malestar o acoso: ANAR 900 20 20 10 (gratis, a cualquier hora, también en `chatanar.es`), 900 018 018 para acoso escolar y 112 si hay peligro. Ante riesgos en línea añade el 017 de INCIBE (de 8 de la mañana a 11 de la noche). El 024 (línea de conducta suicida) solo aparece en el mensaje de riesgo grave. Comprueba los números en las webs oficiales antes de usarla.

## 6. Qué no está verificado
Lector de pantalla real (NVDA, VoiceOver), Firefox y Safari, equipos reales del centro y un piloto con 6 a 8 alumnos de 1.º de ESO. Teachable Machine puede pedir la cámara del dispositivo: usadla con un adulto.

## 7. Cómo añadir un vídeo en el futuro
Hoy la explicación animada son diapositivas. Para añadir un vídeo habría que volver a incluir un reproductor en `fuente/html/ventana_video.html` y su lógica en `fuente/js/js_imagenes_video.js`, y probarlo.

## Rúbrica de las respuestas escritas

Los criterios con los que la página de corrección sugiere una puntuación están en `rubrica-evaluacion.md` (en la carpeta privada `docente/`, porque lleva las respuestas modelo), con la respuesta modelo de cada pregunta escrita, adaptaciones recomendadas y lo que la rúbrica no hace. La sugerencia no cuenta hasta que la confirmas y no sustituye tu valoración.
