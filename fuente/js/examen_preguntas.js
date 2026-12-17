
/* =====================================================================
   EXAMEN: datos comunes de las preguntas
   Los usan las dos páginas: la del alumnado (examen.html) y la del docente (corregir.html).
   Aquí NO están las respuestas correctas: esas viven solo en examen_claves.js, que solo se incluye en la página del docente.
   ===================================================================== */

// Datos generales del examen y del archivo de entrega que descarga el alumnado
const DATOS_DEL_EXAMEN = contenidoJSON('es/examen').DATOS_DEL_EXAMEN;

// Número máximo de caracteres de cada respuesta escrita
const MAXIMO_TEXTO = contenidoJSON('es/examen').MAXIMO_TEXTO;

// Bloques del examen: son los mismos cuatro bloques de avance (etapas) de la web de Byte IA. Cada pregunta pertenece al bloque de la misión cuya teoría evalúa.
const BLOQUES_DEL_EXAMEN = contenidoJSON('es/examen').BLOQUES_DEL_EXAMEN;

// Las 23 preguntas (13 de test, 4 de verdadero o falso y 6 escritas; 11,5 puntos en total, ver DATOS_DEL_EXAMEN). «numero» es el identificador de la pregunta (es el que usa el archivo de entrega y no cambia); «bloque» es el bloque al que pertenece. «tipo»: «test» (una opción), «vf» (verdadero o falso) o «escrita» (una o varias cajas de texto, que son los «campos»).
const PREGUNTAS_DEL_EXAMEN = contenidoJSON('es/examen').PREGUNTAS_DEL_EXAMEN;


// Las preguntas ordenadas por bloque (y, dentro de cada bloque, por identificador): es el orden en que se ven en pantalla y el que da la numeración visible
const PREGUNTAS_EN_ORDEN = PREGUNTAS_DEL_EXAMEN.slice().sort(function (a, b) { return (a.bloque - b.bloque) || (a.numero - b.numero); });

// Número con el que se ve una pregunta (de 1 a 23, siguiendo el orden de los bloques). Es distinto del identificador interno, que no cambia.
function numeroVisible(pregunta) {
  return PREGUNTAS_EN_ORDEN.indexOf(pregunta) + 1;
}

// Preguntas de un bloque, en el orden en que se ven
function preguntasDelBloque(idBloque) {
  return PREGUNTAS_EN_ORDEN.filter(function (pregunta) { return pregunta.bloque === idBloque; });
}

// Suma de los puntos de las preguntas de un bloque
function puntosDeBloque(idBloque) {
  return preguntasDelBloque(idBloque).reduce(function (suma, pregunta) { return suma + pregunta.puntos; }, 0);
}

// Nombre del formato de una pregunta, para que se vea qué hay que hacer: Test, Verdadero o falso, Respuesta corta o Caso práctico
function etiquetaDeTipo(pregunta) {
  if (pregunta.tipo === 'test') { return 'Test'; }
  if (pregunta.tipo === 'vf') { return textoContenido('verdadero-o-falso'); }
  return pregunta.puntos >= 1 ? textoContenido('caso-practico') : textoContenido('respuesta-corta');
}
