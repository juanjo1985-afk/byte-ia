'use strict';

/* =====================================================================
   EXAMEN: datos comunes de las preguntas
   Los usan las dos páginas: la del alumnado (examen.html) y la del docente (corregir.html).
   Aquí NO están las respuestas correctas: esas viven solo en examen_claves.js, que solo se incluye en la página del docente.
   ===================================================================== */

// Datos generales del examen y del archivo de entrega que descarga el alumnado
const DATOS_DEL_EXAMEN = {
  titulo: 'Examen: Inteligencia artificial con criterio (Byte IA)',
  minutos: 45,
  puntos: 10,
  formato: 'byte-ia-examen',
  version: 2   // 2 = examen renovado (el de la versión 1 está comprometido)
};

// Número máximo de caracteres de cada respuesta escrita
const MAXIMO_TEXTO = 4000;

// Bloques del examen: son los mismos cuatro bloques de avance (etapas) de la web de Byte IA. Cada pregunta pertenece al bloque de la misión cuya teoría evalúa.
const BLOQUES_DEL_EXAMEN = [
  { id: 1, titulo: 'Bloque 1: Primaria', misiones: 'Misiones 1 a 4' },
  { id: 2, titulo: 'Bloque 2: Subimos de nivel', misiones: 'Misiones 5 a 8' },
  { id: 3, titulo: 'Bloque 3: Modo experto', misiones: 'Misiones 9 a 12' },
  { id: 4, titulo: 'Bloque 4: Laboratorio', misiones: 'Misiones 13 y 14' }
];

// Las 20 preguntas. «numero» es el identificador de la pregunta (es el que usa el archivo de entrega y no cambia); «bloque» es el bloque al que pertenece. «tipo»: «test» (una opción), «vf» (verdadero o falso) o «escrita» (una o varias cajas de texto, que son los «campos»).
const PREGUNTAS_DEL_EXAMEN = [
  { numero: 1, bloque: 1, tipo: 'test', puntos: 0.5, enunciado: '¿Cuál de estos sistemas funciona con reglas escritas por una persona y no aprende de ejemplos?',
    opciones: ['Un filtro de spam que aprende de millones de correos que la gente ha marcado.',
               'Un asistente que mejora a medida que lo usan miles de personas.',
               'Una calculadora que aplica siempre las mismas reglas de suma y resta.',
               'Un programa que descubre solo qué fotos son de gatos viendo ejemplos.'] },
  { numero: 2, bloque: 2, tipo: 'test', puntos: 0.5, enunciado: 'Un filtro de spam manda a la basura un mensaje de tu abuela. ¿Cómo se llama ese error?',
    opciones: ['Un falso positivo: lo marcó como spam y no lo era.',
               'Un falso negativo: dejó pasar un spam de verdad.',
               'Un deepfake: creó un mensaje falso con la voz de tu abuela.',
               'Una alucinación: se inventó un mensaje que nadie había escrito.'] },
  { numero: 3, bloque: 2, tipo: 'test', puntos: 0.5, enunciado: '¿Cuál de estas instrucciones tiene más ingredientes de una buena instrucción (rol, contexto, tarea, formato y límites)?',
    opciones: ['«Ayúdame con la historia.»',
               '«Dime todo sobre la Edad Media.»',
               '«Explícame la Edad Media de forma rápida y con todos los detalles que puedas, aunque salga muy largo.»',
               '«Eres mi profe de historia: explícame la Edad Media para 1.º de ESO en cinco frases y sin palabras difíciles.»'] },
  { numero: 4, bloque: 3, tipo: 'test', puntos: 0.5, enunciado: 'Un semáforo cambia de color cada 60 segundos, siempre igual. Según la web, ¿usa inteligencia artificial?',
    opciones: ['Sí, porque controla el tráfico de toda una ciudad.', 'No: sigue una regla fija y no aprende de nada.', 'Sí, porque es automático y funciona solo.', 'Solo si tiene una pantalla digital.'] },
  { numero: 5, bloque: 1, tipo: 'test', puntos: 0.5, enunciado: 'Según la web, ¿qué diferencia hay entre una alucinación de una IA y una mentira?',
    opciones: ['La alucinación es un error sin intención de engañar; en la mentira sí hay intención.',
               'La alucinación es una mentira que la IA dice a propósito para ayudarte.',
               'No hay diferencia: las dos son cosas que la IA hace queriendo.',
               'La alucinación solo ocurre cuando la IA está apagada o sin conexión.'] },
  { numero: 6, bloque: 2, tipo: 'test', puntos: 0.5, enunciado: 'Según la web, ¿qué es un token?',
    opciones: ['Una moneda con la que se paga por usar una IA.',
               'Una contraseña para entrar en la herramienta.',
               'La respuesta que da una IA a una pregunta difícil.',
               'Un trozo de texto: puede ser una palabra, parte de una palabra o un signo.'] },
  { numero: 7, bloque: 2, tipo: 'test', puntos: 0.5, enunciado: 'Según la web, ¿qué ocurre en España desde los 14 años con tus datos personales?',
    opciones: ['Puedes usar cualquier aplicación de IA sin pedir permiso, porque ya tienes edad para todo.',
               'Puedes consentir tú mismo algunos usos de tus datos, pero cada app tiene sus propias condiciones.',
               'Tus datos quedan prohibidos para siempre y ninguna empresa podrá usarlos nunca.',
               'Tu familia deja de ser responsable de lo que hagas en internet desde ese momento.'] },
  { numero: 8, bloque: 3, tipo: 'test', puntos: 0.5, enunciado: 'Una empresa prueba un sistema de reconocimiento facial solo con fotos de un grupo concreto de personas. ¿Qué riesgo hay?',
    opciones: ['Ninguno: estos sistemas funcionan igual de bien con todo el mundo.',
               'Que se invente datos sobre las personas que no salen en las fotos.',
               'Que falle más con quienes casi no aparecían en sus datos y en sus pruebas.',
               'Que se apague cada vez que vea fotos nuevas.'] },
  { numero: 9, bloque: 1, tipo: 'test', puntos: 0.5, enunciado: 'Tienes que hacer un trabajo del cole. ¿Cuál es una buena forma de usar una IA, según la web?',
    opciones: ['Pedirle ideas y ayuda para entender el tema, y luego escribirlo y revisarlo tú.',
               'Copiar su texto sin leerlo para ahorrar tiempo.',
               'Pedirle que lo haga entero y entregarlo como si fuera tuyo.',
               'Mandarle los datos de tus compañeros para que personalice el trabajo.'] },
  { numero: 10, bloque: 3, tipo: 'test', puntos: 0.5, enunciado: 'Un amigo te cuenta que se ha creado una cuenta en una herramienta de IA. ¿Qué debes comprobar antes de hacerlo tú, según la web?',
    opciones: ['Que sea gratis y que la use mucha gente.', 'Sus normas de edad y si necesitas permiso de tu familia.', 'Que su logo se parezca al de otra IA famosa.', 'Que responda más rápido que las demás.'] },
  { numero: 11, bloque: 1, tipo: 'vf', puntos: 0.25, enunciado: 'El tono seguro de una IA no demuestra que lo que dice sea cierto.' },
  { numero: 12, bloque: 3, tipo: 'vf', puntos: 0.25, enunciado: 'Si una aplicación recomienda siempre lo mismo por una regla fija, es que usa inteligencia artificial.' },
  { numero: 13, bloque: 1, tipo: 'vf', puntos: 0.25, enunciado: 'Una IA siempre sabe cuándo se está equivocando y te avisa.' },
  { numero: 14, bloque: 3, tipo: 'vf', puntos: 0.25, enunciado: 'Antes de usar una IA para algo importante conviene pensar si de verdad la necesitas y cómo vas a comprobar el resultado.' },
  { numero: 15, bloque: 1, tipo: 'escrita', puntos: 0.5, enunciado: 'Explica por qué una buena instrucción no garantiza que la respuesta de una IA sea correcta, y qué debes hacer con esa respuesta.',
    campos: [{ id: 'r', etiqueta: 'Tu respuesta' }] },
  { numero: 16, bloque: 2, tipo: 'escrita', puntos: 0.5, enunciado: 'Explica qué es el phishing y qué debes hacer si recibes un mensaje que lo parece.',
    campos: [{ id: 'r', etiqueta: 'Tu respuesta' }] },
  { numero: 17, bloque: 4, tipo: 'escrita', puntos: 0.5, enunciado: 'Explica por qué mirar los detalles no es lo más fiable para saber si una imagen o un vídeo son falsos, y qué es más fiable.',
    campos: [{ id: 'r', etiqueta: 'Tu respuesta' }] },
  { numero: 18, bloque: 2, tipo: 'escrita', puntos: 0.5, enunciado: 'Responde a las dos preguntas.',
    campos: [{ id: 'a', etiqueta: '(a) Menciona dos datos personales que no debes contarle a una IA.' },
             { id: 'b', etiqueta: '(b) ¿Por qué conviene no contarle datos personales a un chatbot?' }] },
  { numero: 19, bloque: 2, tipo: 'escrita', puntos: 1, enunciado: 'Lucía tiene que preparar un trabajo sobre los volcanes para su clase de 1.º de ESO. Le escribe a una IA: «Dime cosas de volcanes».',
    campos: [{ id: 'a', etiqueta: '(a) Indica dos problemas de esa instrucción.' },
             { id: 'b', etiqueta: '(b) Reescríbela incluyendo al menos tres ingredientes de una buena instrucción y señala cuáles has usado.' }] },
  { numero: 20, bloque: 4, tipo: 'escrita', puntos: 1, enunciado: 'Álvaro recibe un vídeo de un youtuber famoso que dice que regala dinero a quien rellene un formulario con sus datos y los de sus padres. Además, Álvaro quiere preparar un trabajo con una IA y piensa subirle una foto de su clase en la que salen todos sus compañeros.',
    campos: [{ id: 'a', etiqueta: '(a) ¿Qué puede ser ese vídeo y qué debería hacer Álvaro para comprobarlo?' },
             { id: 'b', etiqueta: '(b) Señala dos errores de Álvaro con la foto y la IA y explica cómo corregirlos.' }] }
];


// Las preguntas ordenadas por bloque (y, dentro de cada bloque, por identificador): es el orden en que se ven en pantalla y el que da la numeración visible
const PREGUNTAS_EN_ORDEN = PREGUNTAS_DEL_EXAMEN.slice().sort(function (a, b) { return (a.bloque - b.bloque) || (a.numero - b.numero); });

// Número con el que se ve una pregunta (de 1 a 20, siguiendo el orden de los bloques). Es distinto del identificador interno, que no cambia.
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
  if (pregunta.tipo === 'vf') { return 'Verdadero o falso'; }
  return pregunta.puntos >= 1 ? 'Caso práctico' : 'Respuesta corta';
}
