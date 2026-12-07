# Byte IA Academy — Entrega de cambios tras la auditoría (versión provisional)

Base: paquete v2 auditado (41 misiones). Los originales que subiste **no se han modificado**: esto es una copia con los cambios.
**Antes de subirlo a Git, etiqueta la versión actual como `v1.0`** (la publicada hoy es la v1.0 de 14 misiones, otra versión distinta).

## 1. Qué hay en este zip, componente a componente

| Componente | Qué cambia |
|---|---|
| `fuente/js/js_byte_cerebro.js` | Chat: reglas nuevas «riesgo-en-linea», patrones de malestar, acoso y riesgo grave; «no quiero seguir» solo cuenta como riesgo si no va seguido de «jugando», «con la…», etc. |
| `fuente/js/js_frases.js` | Mensajes de ayuda revisados con el niño: grave, general y riesgos en línea; respuesta de «no lo sé»; pista de la misión 15 |
| `fuente/js/js_chat.js` | Enlaces fijos a `chatanar.es` y `anar.org` bajo las respuestas de ayuda; pasan por el aviso de salida; no salen de lo que escribe el alumno |
| `fuente/plantilla.html` | Ventana de privacidad (IP, apodo, diploma, copia de seguridad, avance), párrafo de familias sin «consentimiento propio», aviso del diploma, descripción de 41 misiones |
| `fuente/js/js_navegacion.js` | Copia `byte-ia-perfiles.json`; la pantalla de perfiles ya no enseña estrellas ni misiones |
| `fuente/plantilla_correccion.html` | Aviso visible de que `corregir.html` contiene las respuestas |
| `fuente/js/js_datos_examenes.js` | Banco de 185 preguntas con 4 opciones, 0 verdadero/falso, longitudes parecidas. Umbral 6 de 8. Se genera con `datos/` (ver abajo) |
| `fuente/js/js_motores.js` | Opciones barajadas con semilla en cada intento; comentario de la opción elegida; «Ver pista» tras dos fallos seguidos; botón «Repetir para practicar» |
| `fuente/js/js_datos.js` | Misiones 3, 7 y 14 con 4 opciones; resto de actividades con distractores equilibrados; textos aprobados con el niño (etapas 1 y 4, misiones 7, 11, 13, 15, 20, 41, Lecciones A, B y C); glosario con «NPC»; enlace de Educ.ar eliminado; aviso de Google AI Essentials sin precio |
| `fuente/js/js_imagenes_video.js` y `html/ventana_video.html` | Sin petición de `explicacion.mp4`: la explicación son las diapositivas |
| `fuente/estilos.css` y `examen_estilos.css` | Casilla del cronómetro de 24 px (WCAG 2.5.8), contraste alto y colores forzados, estilo de enlaces de ayuda |
| `tipografias/` | Antes `fuentes/`. Rutas del CSS y de `subconjunto_fuentes.py` actualizadas; la copia antigua del código se ha retirado |
| `pruebas/` | Pruebas actualizadas (ya no suponen el orden de las opciones) y 2 nuevas: `seguridad_chat` y `opciones` |
| `README.md`, `LICENSE` (borrador), `docs/guia-docente.md`, `docs/ATRIBUCIONES_PARA_REVISION.md` | Documentación nueva o actualizada |
| `fuente/js/js_almacen.js` | Perfil con `actividadEnCurso` (saneado al cargar e importar, vacío en perfiles antiguos, caduca al día siguiente); ruta recomendada (`rutaRecomendada()`) y «Continuar» que la sigue |
| `fuente/js/js_navegacion.js` | Etiqueta «★ Recomendada» en la misión siguiente; grupo plegado «Más caminos» |
| `fuente/js/js_motores.js` (motor de elecciones) | Reanuda la actividad donde iba tras recargar; se borra al terminar |
| `fuente/js/js_datos.js` (teoría) | **Teoría en dos capas en las 41 misiones**: máximo 118 palabras visibles y 16,7 de media por frase. Misiones 5 y 11 divididas; misiones 1, 7, 8, 15, 16, 17, 18, 19, 20, 21, 40 y 41 reescritas con el detalle original en «Quiero saber más». Se corrigió el orden de los encabezados en M7, M15, M16 y M21. Revisión por roles en `docs/REVISION_TEORIA_CONDENSADA.md` |
| `pruebas/qa_chrome_debug.py` | QA de aceptación en Chrome en modo debug (CDP) con **recorrido completo de pantallas** en portátil (1366×768 y 1920×1080), iPhone 14, Huawei Mate (perfil aproximado) y Pixel 7; informe PASA/AVISO/FALLA/NO VERIFICABLE. Con `--capturas` guarda capturas de todas las pantallas (también el final del scroll de cada diálogo, «Más caminos» desplegado y el chat con teclado emulado) y un `indice.html` con marcas «revisar», «aviso 44 px» y «comprobar a mano», y con los botones pequeños contorneados dentro de la imagen. Comprueba además que los diálogos con scroll llegan al final y se pueden cerrar, que «Más caminos» se despliega y que el chat deja ver el campo de escribir con la pantalla reducida. Hallazgo real que corrigió: los botones de opción del examen de bloque medían 21×24 px (ahora 24×24, en `estilos.css` y `examen_estilos.css`) |
| `fuente/js/js_mejoras.js`, `examen_alumno.js`, `examen_docente.js` y los dos CSS | **Alternativa a `:has()`** (Chrome 105+): la opción elegida del examen y el foco del teclado se marcan también con clases, para navegadores antiguos como el de un Huawei Mate 9. Lo cubre `prueba_opciones.py` (21 comprobaciones) |
| `qa-completo.html` | **QA completo en el propio dispositivo**: juega las 41 misiones y los 15 exámenes con respuestas correctas y recorre todas las pantallas, midiendo desbordes, objetivos de 24 px, nombres accesibles y errores. Se abre en el navegador de cualquier dispositivo (portátil Chrome, iPhone con Chrome o Safari, Huawei, tableta). Hay que publicarlo en la raíz junto a `index.html`. El script de Python lo lanza con `--jugado` |
| `fuente/js/js_motores.js` (marcas de prueba) | Atributos `data-correcta` (tarjetas y misión 9) y `data-error` (caza de la misión 13), solo para las pruebas automáticas |
| `fuente/estilos.css` (chat en pantallas bajas) | Con poca altura (teclado abierto) el panel del chat se ajusta y, por debajo de 420 px, ocupa toda la pantalla: el campo de escribir siempre se ve. Lo detectó la captura con teclado emulado |
| `fuente/examen_estilos.css` | Botones de opción de `examen.html` de 24 px (medían 19 px; lo detectó `qa-completo.html`) |
| `herramientas/medir-dispositivo.html` | Página que muestra ancho, alto, densidad y navegador de tu móvil o portátil (sin enviar nada). Sus números se pasan al script con `--huawei ANCHOxALTOxDENSIDAD` |
| `pruebas/prueba_reanudar.py` | Reanudar, perfiles antiguos y datos manipulados (R-02 a R-04) |
| `docs/DOCUMENTACION.md` | Regenerada con `herramientas/generar_documentacion.py` (las partes escritas a mano no se han revisado entera) |
| `fuente/js/js_datos.js` y `js_motores.js` (6 actividades de clasificación) | Misiones 1, 4, 5, 11, 15 y 17 con **4 categorías** (1: animal, residuo, planta, juguete · 4: verde, ámbar, rojo, de otra persona · 5: spam, normal, phishing, publicidad · 11: usa IA, reglas fijas, mezcla, persona · 15: chatbot, agente, reglas fijas, persona · 17: sí, no, de otra persona, preguntar antes) y 9 a 12 cartas cada una; botones barajados con semilla; soporte de pista propia por categoría (`comentarios`) |
| `fuente/js/js_datos.js` y `js_motores.js` (lecciones y glosario) | **Prueba rápida de las Lecciones A, B y C** dentro de «Quiero saber más» (misiones 5, 13 y 27): 4 opciones, comentario por cada opción incorrecta, orden barajado y sin estrellas (`listaMiniPreguntas`, `pintarMiniPregunta`). **Glosario por primera aparición:** Machine learning y Dataset (misión 1), Prompt (2), Alucinación (3), Deepfake (4), LLM (6), Chatbot (8) y Centro de datos (28) |
| `datos/` | Scripts con los que se generó el banco de exámenes (para poder rehacerlo) |

## 2. Reglas que se han respetado
No cambiar la clave de perfiles `chispa-ia-perfiles-v3` (R-01). La web no pide vídeo ni red propia.

## 3. Lo que NO está hecho (queda pendiente)
- **Textos T-08 a T-10 de la auditoría:** no los he podido aplicar al pie de la letra porque la Auditoría A, donde están redactados, no está entre los archivos que subiste (el informe consolidado solo los cita). Su objetivo (parte visible corta y bloque «Quiero saber más») está cumplido en las 41 misiones; si me pasas esos textos, los comparo y los adapto.
- **Revisión humana de la teoría condensada** (docente real, niño y una muestra técnica contra fuente fiable): ver `docs/REVISION_TEORIA_CONDENSADA.md`.
- La etiqueta «★ Recomendada» solo se ve al abrir «Más caminos» (se mantuvo plegado para que el mapa del móvil siga midiendo menos de 9 pantallas); el botón «Continuar» sí sigue la ruta.
- **Revisión humana de las 24 cartas nuevas de las 6 actividades de clasificación** y de las opciones de las 185 preguntas (plausibilidad y que la correcta sea inequívoca): las escribí yo y las medí por longitud, posición y reparto, no por acierto pedagógico. En la misión 4, «De otra persona» no enciende ninguna luz del semáforo.
- **Huawei Mate 9:** el perfil del script es una estimación (360×640, densidad 3, Android 9 con Chrome 138). Es un móvil de 2016: como mucho Android 9, y Chrome 138 es la última versión que soporta Android 8 y 9 (Chrome 139 exige Android 10). La web pide Chrome 84 o superior para funcionar (lo comprueba el script, COMP-1). Falta medir tu móvil con `herramientas/medir-dispositivo.html` y probar la web en él.
- **iPhone con Chrome:** en iOS Chrome usa el motor de Safari (WebKit), así que `qa-completo.html` abierto en ese iPhone prueba Safari de verdad; el script de Python lo emula en Chromium y no sirve para eso.
- **Lo que falta confirmar en vivo** (el QA lo marca «comprobar a mano»): el scroll con el dedo dentro de los diálogos, el teclado real sobre el chat, que «Más caminos» se abra y cierre al tocarlo y el tamaño real de los botones pequeños. `qa-completo.html` trae una lista de comprobaciones a mano que sale en el informe.
- **Dispositivos reales:** los móviles se probaron emulados en Chromium. Safari/WebKit real, el Huawei Mate (el modelo exacto, que Playwright no trae), Firefox, Edge, el lector de pantalla y los equipos reales siguen sin probarse. Para el iPhone 14 con Safari real: `python3 -m playwright install webkit` y volver a lanzar el script.
- Piloto con 6 a 8 alumnos.

## 4. Lo que tienes que hacer tú
1. Etiquetar `v1.0` en Git antes de subir nada.
2. Revisar **atribuciones de Anthropic** (`docs/ATRIBUCIONES_PARA_REVISION.md`), antes de publicar.
3. Revisión **legal** de `LICENSE` (rellenar el titular) y de los textos de privacidad.
4. Comprobar una **muestra** de los textos de IA contra una fuente fiable (misiones 7, 11, 15, 20).
5. Probar **Teachable Machine** desde la web (aviso de cámara y cuenta de Google).
6. Comprobar los teléfonos con una llamada si quieres (se verificaron en webs oficiales, no se llamó).
7. **Identidad del paquete:** la base es la v2 auditada (41 misiones); la web publicada hoy en Git es la v1.0 (14 misiones). Huella SHA-256 del zip v2: `c4160852e214dbfc84ff186c09d67a9619f8e02b14c5e7687423932d0e600695`. Si existiera otro zip, compáralo con esa huella.
8. Medir carga en equipos reales si los hay (la simulación va en el script final).

## 5. Pruebas internas (ejecutadas por mí en mi entorno, no verificadas por ti)
Ver `PRUEBAS_EJECUTADAS.txt` (31 scripts de la suite, ejecutados uno a uno) e `INFORME_QA_CHROME.txt` (24 PASA, 0 FALLA, 11 NO VERIFICABLE).

## 6. Lo que queda para el niño (guion paso a paso, sesiones de 10 minutos como máximo, con un adulto delante)
Ya revisado desde el chat: las frases de ayuda, privacidad, diploma, NPC, «ni de coña», etapa 1, misiones 7, 11, 13, 15, 20, 41, Lecciones A, B y C, y los botones de repetir y de pista.
Falta, **con la web real publicada o abierta en local**:
1. **Sesión A, primera misión (≤10 min):** abre la web sin decir nada. Pregunta: «¿Qué crees que se hace aquí?» y «¿Dónde pulsarías para empezar?». Anota si encuentra la misión 1 en menos de 1 minuto, qué dice y dónde se atasca.
2. **Sesión B, mapa y etapas (≤10 min):** que mire el mapa. Pregunta: «¿Qué te parece que hay que hacer primero?» y «¿Entiendes por qué algunas etapas tienen candado?». Anota dudas.
3. **Sesión C, ayuda del chat (≤10 min, solo si el adulto lo decide):** que escriba «hola», «¿qué es un prompt?» y algo que Byte no sepa. Comprueba que entiende la respuesta de «no lo sé». No uses frases de riesgo con él.
4. **Sesión D, cartas nuevas (≤10 min):** que juegue las misiones 5 y 15 y diga qué categoría no entiende («phishing», «publicidad», «reglas fijas», «una persona»). Anota qué carta le cuesta y qué palabra no conoce.
5. **Sesión E, teoría condensada (≤10 min):** que lea solo la parte visible de las misiones 15, 19 y 41 y explique con sus palabras qué entiende. Pregunta: «¿Falta algo para que lo entiendas?». Anota qué palabra o frase no entiende.
6. **Sesión F, lecciones (≤10 min):** que abra «Quiero saber más» en las misiones 5 y 13 y haga la prueba rápida. Anota si entiende las opciones y los comentarios de las equivocadas.
7. **Sesión G, ajustes (≤10 min):** repetir lo que no entendió. Cualquier texto que cambie se corrige y se repite la QA.
Si el niño se frustra o no entiende algo, se para y se anota como hallazgo, no como fallo suyo.
