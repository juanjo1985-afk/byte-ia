# Tarde de pruebas en casa (unas 2 horas)

**Para qué sirve.** Comprobar la web en dispositivos reales, con un lector de pantalla y con un niño, y contra tu dirección publicada. Es una primera pasada: **no mide la duración media de una misión ni demuestra que se aprenda**; eso lo da la sesión con alumnado (`docs/guion-sesion-alumnado.md`).

**Qué necesitas:** el ordenador con Chrome, un móvil (mejor dos o tres modelos distintos, por ejemplo tu iPhone y el Huawei Mate 9), una tableta si tienes, a tu hijo y papel para apuntar.

## 0. Antes de empezar (15 min, en el ordenador)
1. Publica el zip público siguiendo `docs/LIMPIAR_HISTORIAL.md` (pasos 6 a 8). **No subas `docente/`.**
2. Comprueba a mano que `https://juanjo1985-afk.github.io/byte-ia/corregir.html` da error y que la web carga con normalidad.

## 1. El ordenador trabaja solo (lanzarlo y seguir con lo demás)
Abre Chrome con depuración remota y lanza el QA completo contra tu dirección (los comandos exactos están en `docs/guia-pruebas-lote6.md`, sección 6-07). Puede tardar bastante: déjalo correr sin tocar ese Chrome. Al terminar tendrás `pruebas/salida/informe_qa_chrome.txt` y la carpeta de capturas con su `indice.html`.

## 2. Cada móvil o tableta (5 min por dispositivo)
1. Abre `https://juanjo1985-afk.github.io/byte-ia/qa-completo.html` y pulsa **Empezar**. Tarda unos 50 segundos.
2. Al terminar, marca la lista de comprobaciones a mano que aparece.
3. Pulsa copiar el informe y pégalo en un mensaje o nota con el nombre del dispositivo (por ejemplo «Huawei Mate 9»).
4. En el Huawei, antes, abre `https://juanjo1985-afk.github.io/byte-ia/herramientas/medir-dispositivo.html` y apunta el ancho, el alto y la densidad que indica.

## 3. Tu hijo juega tres misiones (40 min)
Que use **tu móvil o el suyo**, con un apodo (no su nombre). Misiones: la **1**, la **5** y la **12**. Tú **solo observas y apuntas**.
- Reglas: que piense en voz alta; no le ayudes hasta que lleve 2 minutos atascado.
- Si algo le agobia, para: no hace falta acabar.
- Después de la misión 5, pregúntale con tus palabras: «¿Qué es un spam y qué es el phishing?». Después de la 12: «Si una IA te ayuda con un trabajo, ¿qué haces?».
- Que pruebe también una vez el chat de Byte, el glosario y «Quiero saber más».
- Pregúntale qué palabras no ha entendido y qué le ha parecido «NPC» y «modo chill».

| Misión o pantalla | Minutos | Dónde se atasca | Palabra o frase que no entiende | ¿Pidió ayuda? | Qué dijo en voz alta |
| --- | --- | --- | --- | --- | --- |

## 4. Lector de pantalla del propio móvil (20 min)
- **iPhone:** Ajustes → Accesibilidad → VoiceOver (o triple pulsación del botón lateral).
- **Android (Huawei incluido):** Ajustes → Accesibilidad → TalkBack.
Recorre con él: la pantalla de perfiles, el mapa, una misión de tarjetas, una de elección, «Quiero saber más», los retos de las misiones 22 y 27, el chat y un examen de bloque. Apunta lo que no se lee, lo que se lee mal y dónde te quedas atrapado. Lista completa en `docs/guia-pruebas-lote6.md`, sección 6-02.

## 5. Teclado del móvil (5 min)
Abre el chat de Byte con el teclado puesto, en vertical y en horizontal: ¿se ve el campo de escribir y el botón «Enviar» completos? Apunta el modelo.

## 6. Cierre (15 min)
Mándame (pegado aquí): el `informe_qa_chrome.txt`, los informes de cada dispositivo, tus apuntes del niño y lo del lector de pantalla. Yo los clasifico en: arreglar ya, arreglar después y no es un fallo.

## Hoja de resultados
| Dispositivo y navegador | Prueba | Resultado | Notas |
| --- | --- | --- | --- |

*Es una primera pasada informal. No sustituye a la validación con alumnado ni a la revisión de un docente.*
