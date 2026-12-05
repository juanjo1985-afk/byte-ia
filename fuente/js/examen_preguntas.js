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
  version: 1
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
  { numero: 1, bloque: 1, tipo: 'test', puntos: 0.5, enunciado: '¿Qué diferencia hay entre un programa tradicional y uno que usa machine learning?',
    opciones: ['El programa tradicional aprende mirando ejemplos y el de machine learning sigue reglas escritas por una persona.',
               'El programa tradicional sigue reglas fijas escritas por una persona; el de machine learning aprende a partir de muchos ejemplos.',
               'El programa tradicional necesita muchos datos; el de machine learning no necesita ninguno.',
               'No hay diferencia: los dos funcionan igual y solo cambia el nombre.'] },
  { numero: 2, bloque: 2, tipo: 'test', puntos: 0.5, enunciado: 'Un grupo de alumnos entrena un modelo para reconocer perros con muy pocas fotos, y casi todas son de perros pequeños. ¿Qué es lo más probable?',
    opciones: ['Funcionará perfectamente con cualquier perro, porque los modelos nunca se equivocan.',
               'Funcionará mejor cuantas menos fotos tenga, porque tendrá menos que aprender.',
               'Los ejemplos no influyen en el resultado: solo importa que el modelo sea potente.',
               'Fallará con los perros que no se parezcan a los de sus ejemplos, porque aprende de los datos que se le dan.'] },
  { numero: 3, bloque: 2, tipo: 'test', puntos: 0.5, enunciado: 'En machine learning, ¿qué es el modelo?',
    opciones: ['El conjunto de ejemplos con el que se entrena (el dataset).',
               'La persona que escribe las reglas del programa.',
               'Lo que se obtiene después del entrenamiento y que luego hace predicciones con datos nuevos.',
               'El texto que escribes para pedirle algo a una IA (el prompt).'] },
  { numero: 4, bloque: 3, tipo: 'test', puntos: 0.5, enunciado: 'Quieres saber si una función de tu móvil usa IA o solo reglas fijas. Según la web, ¿cuál de estas preguntas te ayuda a distinguirlo?',
    opciones: ['¿Mejora o cambia según cómo la uso?', '¿Tiene pantalla táctil?', '¿Es de una marca muy conocida?', '¿Funciona sin conexión a internet?'] },
  { numero: 5, bloque: 1, tipo: 'test', puntos: 0.5, enunciado: '¿Qué es una alucinación de una IA generativa?',
    opciones: ['Un vídeo o una imagen falsos que parecen reales (un deepfake).',
               'Cuando se inventa algo, como un dato o una cita, y lo cuenta con seguridad.',
               'Un fallo por el que la IA se apaga o deja de responder.',
               'Una respuesta que la IA se niega a dar por seguridad.'] },
  { numero: 6, bloque: 2, tipo: 'test', puntos: 0.5, enunciado: 'Según la web, ¿por qué un modelo de lenguaje puede repetir un bulo?',
    opciones: ['Porque consulta una base de datos de verdades que contiene errores.',
               'Porque quiere engañar a quien le pregunta.',
               'Porque predice qué palabras suelen ir después de otras y los bulos aparecen muchísimo en los textos con los que aprendió.',
               'Porque solo conoce las noticias de los últimos días.'] },
  { numero: 7, bloque: 2, tipo: 'test', puntos: 0.5, enunciado: 'Una IA te da una cifra muy exacta y no dice de dónde sale. ¿Qué es lo más adecuado, según la web?',
    opciones: ['Fiarte, porque una cifra tan exacta debe de ser cierta.',
               'Preguntarle a la misma IA si está segura y creer su respuesta sin más.',
               'Quedarte con la respuesta si te da la razón en lo que querías oír.',
               'Pedirle la fuente y contrastar la cifra con dos fuentes fiables.'] },
  { numero: 8, bloque: 3, tipo: 'test', puntos: 0.5, enunciado: 'Una aplicación de dictado entiende bien a casi todo el mundo, pero falla mucho con las personas de una zona cuyo acento casi no aparecía en sus ejemplos. ¿Qué problema muestra?',
    opciones: ['Un sesgo: sus datos no representaban a todo el mundo.', 'Una alucinación: se ha inventado palabras.', 'Un deepfake: ha creado un audio falso.', 'Una huella digital: ha guardado datos de esas personas.'] },
  { numero: 9, bloque: 1, tipo: 'test', puntos: 0.5, enunciado: '¿Cuál de estas cosas NO deberías contarle a una IA, según la web?',
    opciones: ['Una duda sobre cómo se forman las nubes.', 'Una idea para empezar un cuento.', 'Tu contraseña y la dirección de tu casa.', 'Que te explique una resta con un ejemplo.'] },
  { numero: 10, bloque: 3, tipo: 'test', puntos: 0.5, enunciado: 'La web propone tres preguntas antes de usar una IA. ¿Cuál de estas NO es una de ellas?',
    opciones: ['¿Estoy aprendiendo?', '¿Estoy protegiendo mis datos?', '¿He comprobado lo que dice?', '¿Es la IA más potente que existe?'] },
  { numero: 11, bloque: 1, tipo: 'vf', puntos: 0.25, enunciado: 'Una IA puede funcionar sin necesidad de personas que la creen y la revisen.' },
  { numero: 12, bloque: 3, tipo: 'vf', puntos: 0.25, enunciado: 'Para hablar de un tema personal o emocional conviene acudir a alguien de confianza, porque un chatbot no sustituye a una persona.' },
  { numero: 13, bloque: 1, tipo: 'vf', puntos: 0.25, enunciado: 'Una IA suele usar un tono más dudoso cuando se está inventando un dato que cuando acierta.' },
  { numero: 14, bloque: 3, tipo: 'vf', puntos: 0.25, enunciado: 'Un sistema de recomendación puede acabar enseñándote cada vez más contenido parecido: es lo que se llama filtro burbuja.' },
  { numero: 15, bloque: 1, tipo: 'escrita', puntos: 0.5, enunciado: 'Explica por qué se dice que una IA «no lee la mente» y qué consecuencia tiene eso cuando le escribes una instrucción.',
    campos: [{ id: 'r', etiqueta: 'Tu respuesta' }] },
  { numero: 16, bloque: 2, tipo: 'escrita', puntos: 0.5, enunciado: 'Explica con tus palabras qué es la huella digital y por qué conviene pensar antes de publicar algo.',
    campos: [{ id: 'r', etiqueta: 'Tu respuesta' }] },
  { numero: 17, bloque: 4, tipo: 'escrita', puntos: 0.5, enunciado: 'Menciona dos detalles en los que suelen fallar las imágenes creadas con IA y explica por qué, aun así, no basta con fijarse en ellos para saber si una imagen es falsa.',
    campos: [{ id: 'r', etiqueta: 'Tu respuesta' }] },
  { numero: 18, bloque: 2, tipo: 'escrita', puntos: 0.5, enunciado: 'Responde a las dos preguntas.',
    campos: [{ id: 'a', etiqueta: '(a) ¿Qué debes hacer si una IA te dice algo que te incomoda o te asusta?' },
             { id: 'b', etiqueta: '(b) ¿Por qué no debes subir fotos ni audios de otras personas sin su permiso?' }] },
  { numero: 19, bloque: 2, tipo: 'escrita', puntos: 1, enunciado: 'Marcos tiene que preparar un resumen sobre el sistema solar para sus compañeros de 6.º de primaria. Le escribe a una IA: «Háblame del sistema solar».',
    campos: [{ id: 'a', etiqueta: '(a) Indica dos problemas de esa instrucción.' },
             { id: 'b', etiqueta: '(b) Reescríbela incluyendo al menos tres ingredientes de una buena instrucción y señala cuáles has usado.' }] },
  { numero: 20, bloque: 4, tipo: 'escrita', puntos: 1, enunciado: 'Ana recibe por un grupo de mensajes un audio con la voz de su profesora que dice que mañana no hay clase. El audio le resulta raro. Además, Ana tiene que hacer un trabajo y piensa pedirle a una IA que lo escriba entero y copiarlo tal cual, sin revisarlo.',
    campos: [{ id: 'a', etiqueta: '(a) ¿Qué puede ser ese audio y qué debería hacer Ana para comprobarlo?' },
             { id: 'b', etiqueta: '(b) Señala dos errores de Ana al pensar en usar la IA para el trabajo y explica cómo corregirlos.' }] }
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
