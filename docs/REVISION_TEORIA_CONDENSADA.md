# Revisión de la teoría condensada (12 misiones)

Qué se hizo: las 12 misiones con más de 120 palabras visibles (1, 7, 8, 15, 16, 17, 18, 19, 20, 21, 40 y 41) se condensaron **en una sola tanda**.
La parte visible baja a 120 palabras o menos y el detalle original pasa al desplegable «Quiero saber más» (no se ha borrado contenido).
Además se corrigió un fallo propio: en M7, M15, M16 y M21 los encabezados habían quedado detrás de sus listas.

**Quién revisó, con una aclaración honesta:** los cuatro perfiles de abajo los ha hecho Claude (un modelo de IA), no personas. Sirven de lista de comprobación; **no sustituyen** la revisión de un docente real, una prueba con el niño ni una comprobación de los datos técnicos y legales por una persona.

| Misión | Palabras visibles antes → ahora | Qué pasa al desplegable |
|---|---|---|
| 1 | 157 → 77 | Lo que la IA sí y no puede hacer |
| 7 | 158 → 117 | Tres consejos (cifras ultraexactas, lectura lateral, «te da la razón») |
| 8 | 178 → 114 | El texto completo de cada idea y la nota legal de los 14 años |
| 15 | 238 → 109 | Los seis ejemplos de agentes y el párrafo sobre errores |
| 16 | 173 → 114 | Definición de «herramienta de un agente» (la inyección de instrucciones sigue visible) |
| 17 | 128 → 102 | Frases largas originales sobre memoria y equipo |
| 18 | 136 → 89 | Las 4 D con su explicación completa y la atribución completa |
| 19 | 126 → 101 | (nada: solo se acortaron frases) |
| 20 | 155 → 91 | Ejemplo de skill y nota sobre nombres de las herramientas |
| 21 | 204 → 118 | Notas técnicas de MCP y sobre nombres |
| 40 | 131 → 117 | Nota sobre comprobar noticias |
| 41 | 155 → 108 | Lista larga original y la frase «La IA es una herramienta» |

Resultado medido en las 41 misiones: **máximo 118 palabras visibles** (media 91) y **máximo 16,7 palabras por frase de media** (objetivo: 20).

## [R8 · Docente ESO]
- Cada misión conserva la idea que la actividad evalúa: la inyección de instrucciones (M16), la memoria y la supervisión (M17), skill, proyecto y artefacto (M20), las 3 piezas de MCP (M21), la lista de qué no pedirle a la IA (M41).
- Frases cortas (las 12 misiones, entre 6,6 y 11 palabras de media). Vocabulario conocido en 1.º ESO; los términos técnicos siguen con su explicación entre paréntesis.
- Pendiente: que un docente de verdad confirme que no falta nada importante en cada misión.

## [R5 · UX/UI]
- Jerarquía: título, texto breve, lista de 2 a 4 puntos, aviso y, al final, «Quiero saber más». Los encabezados van antes de su contenido.
- El desplegable usa el mismo estilo que ya tenían las Lecciones A, B y C.
- No he podido valorar la lectura en pantallas reales; las pruebas de maquetación (320 a 768 px y letra al 200 %) no encuentran desbordes.

## [R4 · QA]
- Medido por script en el navegador (`prueba_opciones.py`, sección 7, y `qa_chrome_debug.py`, P-13): 120 palabras o menos y 20 de media o menos en las 41 misiones.
- Los términos del glosario por misión no cambian (la prueba de misiones lo comprueba). En la misión 18 se escribió «bajo las condiciones CC BY-NC-SA» y no «con licencia» para no añadir el término «Licencia de un modelo» a esa misión.
- La suite del proyecto pasa entera; ver `PRUEBAS_EJECUTADAS.txt`.

## [R11 · Especialista IA] y [R13 · Experto IA/Agentes]
- M7 (alucinación y tokens): se mantiene el texto aprobado con el niño. «Adivina qué palabras suelen ir después» es una simplificación válida de la predicción de texto.
- M15: «un agente tiene un objetivo, decide los pasos, usa herramientas y mira el resultado» es correcto; se mantiene la pista de que hoy muchas apps hacen las dos cosas.
- M16: la inyección de instrucciones sigue visible, con «lo que lee un agente son datos, no órdenes».
- M19: «memoria de trabajo» es una simplificación de la ventana de contexto; «predice, no sabe» es correcto sin ser exagerado.
- M20 y M21: skill (instrucciones guardadas) y MCP («enchufe común») son definiciones prudentes y independientes del producto. Los nombres cambian entre herramientas: se avisa en el desplegable.
- M40: «con unos segundos de audio se puede imitar una voz» es cierto para herramientas actuales, pero cambia rápido: se redactó con «se puede».
- Limitación: soy un modelo de IA revisando textos de IA y puedo tener puntos ciegos. Hay que comprobar una muestra contra una fuente fiable (misiones 7, 15, 20 y 21).

## Para revisar por una persona (con prioridad)
1. **M18 (atribución):** el aviso visible se acortó; el texto completo está en el desplegable.
2. **M8 (nota legal de los 14 años):** se acortó a una frase. Que lo confirme quien lleve la protección de datos.
3. **M16 y M41:** que se vean bien en el móvil del niño.

## Excepciones posteriores: misiones 8, 15, 21, 32 y 39
Tras la consolidación de auditorías (9 de diciembre de 2026, pregunta 10) la teoría visible de la **misión 8** lleva la precisión legal de la edad de consentimiento («la ley de protección de datos fija los 14 años como edad general… patria potestad o tutela…») y mide unas 141 palabras, por encima del límite de 120. Es una excepción decidida a propósito; las pruebas la admiten hasta 145 palabras y 30 de media por frase. Las demás misiones siguen en 120 o menos.

También en la consolidación de auditorías (pregunta 12) se aplicaron tal cual las mejoras de rigor técnico de la Auditoría 3 en las misiones 15 (agente que «recibe un objetivo» y «planifica»), 21 (MCP como conector común y piezas didácticas), 30 (red neuronal como modelo matemático), 32 (qué comparte un modelo abierto y cuál cerrado) y 39 (consumo de electricidad y agua con matices). Su teoría visible pasa de 120 palabras en las misiones 15 (unas 134), 21 (unas 131), 32 (unas 129) y 39 (unas 123); la 30 se queda en unas 103. Los topes que admiten las pruebas son 145 para la 8, 135 para la 15 y la 21, 130 para la 32 y 125 para la 39. Queda una pequeña incoherencia sin resolver: la misión 15 ya dice «programa de conversación», mientras que el glosario sigue diciendo «Chatbot (robot de conversación)».
