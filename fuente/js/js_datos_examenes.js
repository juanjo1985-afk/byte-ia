    /* =====================================================================
       1c. EXÁMENES DE BLOQUE: preguntas
           Cada etapa tiene un examen. Para abrir la etapa siguiente hay que aprobar el de la anterior.
           Cada intento saca PREGUNTAS_POR_EXAMEN preguntas de este banco, repartidas entre las misiones de la etapa.
       ===================================================================== */

    // Preguntas de cada examen y aciertos necesarios para aprobar. Hay que acertarlas todas: el examen se aprueba «completo».
    // Para exigir menos basta cambiar el segundo número (por ejemplo, 6 sería el 75 %).
    const PREGUNTAS_POR_EXAMEN = 8;
    const ACIERTOS_PARA_APROBAR = 8;

    // Crea una pregunta de test. «correcta» es la posición de la respuesta buena dentro de «opciones» (al hacer el examen las opciones se barajan).
    // «imagen» es la ruta de una de las ilustraciones de las misiones, si la pregunta se apoya en una.
    function preguntaDeTest(mision, enunciado, opciones, correcta, explicacion, imagen) {
      return { mision: mision, tipo: 'test', enunciado: enunciado, opciones: opciones, correcta: correcta, explicacion: explicacion, imagen: imagen || '' };
    }

    // Crea una pregunta de verdadero o falso; «esVerdadero» dice si la afirmación es cierta
    function preguntaVerdaderoFalso(mision, enunciado, esVerdadero, explicacion) {
      return { mision: mision, tipo: 'vf', enunciado: enunciado, correcta: esVerdadero, explicacion: explicacion, imagen: '' };
    }

    // El banco de preguntas de cada etapa. Todo lo que se pregunta está en la teoría de la misión a la que pertenece la pregunta.
    const EXAMENES_DE_BLOQUE = {
      1: [
        preguntaDeTest(1, '¿Qué hace un programa tradicional cuando le pasa algo que su «receta» no dice?',
          ['Se queda parado', 'Aprende solo qué hacer', 'Inventa una regla nueva', 'Le pregunta a otro programa'], 0,
          'Un programa tradicional solo hace lo que alguien le escribió: si pasa algo que la receta no dice, se queda parado.'),
        preguntaDeTest(1, 'Mira el dibujo. ¿Qué representa el robot de la derecha?',
          ['Un sistema de machine learning, que aprende mirando muchos ejemplos', 'Un programa tradicional, que sigue una receta', 'Un deepfake', 'Una persona que escribe las reglas'], 0,
          'El robot aprende mirando ejemplos: eso es machine learning. La receta de la izquierda es el programa tradicional.', 'imagenes/mision1-comparacion.png'),
        preguntaDeTest(1, 'Al conjunto de ejemplos con el que aprende una IA se le llama…',
          ['dataset', 'prompt', 'alucinación', 'deepfake'], 0,
          'Ese montón de ejemplos es el dataset (conjunto de ejemplos). Si son buenos, la IA aprende bien; si son malos, aprende mal.'),
        preguntaDeTest(2, '¿Por qué se dice que una IA «no lee la mente»?',
          ['Porque solo tiene las palabras que le escribes', 'Porque no entiende ningún idioma', 'Porque solo sabe hacer cálculos', 'Porque no sabe crear imágenes'], 0,
          'Una IA solo tiene tus palabras: cada pista del prompt le dice qué buscar entre todo lo que aprendió.'),
        preguntaDeTest(2, 'Quieres que el resultado se parezca a lo que tienes en la cabeza. ¿Qué te conviene hacer?',
          ['Darle más pistas claras: personaje, acción, estilo…', 'Escribir lo menos posible', 'Repetir muchas veces la misma palabra', 'Esperar a que lo adivine'], 0,
          'Cuantas más pistas claras le des, más se parecerá el resultado a lo que tienes en la cabeza.'),
        preguntaDeTest(2, '¿Cómo se llama el texto que le escribes a una IA para pedirle algo?',
          ['Prompt (instrucción)', 'Dataset', 'Token', 'Modelo'], 0,
          'Ese texto es el prompt, o instrucción. Cuanto más claro y concreto, mejor suele ser el resultado.'),
        preguntaDeTest(3, '¿Qué es una alucinación de una IA?',
          ['Cuando se inventa algo y lo cuenta con seguridad', 'Cuando se apaga sola', 'Cuando se niega a responder', 'Cuando crea una imagen muy bonita'], 0,
          'A veces la IA no sabe algo, pero responde con mucha seguridad igualmente: se inventa datos que suenan muy bien. A eso se le llama alucinación.'),
        preguntaDeTest(3, 'En el dibujo, el robot da una cifra muy exacta y no dice de dónde sale. ¿Qué conviene hacer?',
          ['Desconfiar y comprobarla en otra fuente', 'Creerla, porque es muy exacta', 'Copiarla en tu trabajo', 'Preguntarle otra vez y fiarte si repite lo mismo'], 0,
          'Hay que desconfiar de los datos muy exactos que no dicen de dónde salen y comprobarlos en otra fuente: un libro, una enciclopedia o un adulto.', 'imagenes/mision3-alucinacion.png'),
        preguntaVerdaderoFalso(3, 'Una IA suele sonar más dudosa cuando se está inventando algo.', false,
          'Lo dice con el mismo tono tranquilo cuando acierta y cuando se equivoca. Por eso el tono no sirve para detectar errores.'),
        preguntaDeTest(4, '¿Cuál de estas cosas no deberías contarle a una IA?',
          ['Tu dirección y tu contraseña', 'Una duda sobre los volcanes', 'Una idea para un cuento', 'Cómo se hace una suma'], 0,
          'Tu dirección, tu contraseña, tu colegio o tus fotos no se cuentan a una IA: lo que escribes puede guardarse.'),
        preguntaDeTest(4, '¿Para qué conviene usar la IA en los deberes?',
          ['Para aprender y tener ideas, no para que los haga por ti', 'Para que los haga por ti y ahorrar tiempo', 'Para copiar sin leer', 'Para no tener que estudiar'], 0,
          'Úsala para aprender y para tener ideas, no para que haga los deberes por ti. Así no aprenderías nada.'),
        preguntaDeTest(4, 'Te llega un vídeo que te sorprende muchísimo. Según la web, ¿qué haces?',
          ['Preguntar a un adulto y buscarlo en otro sitio', 'Compartirlo enseguida', 'Fiarte porque parece real', 'Borrarlo sin más'], 0,
          'Hay vídeos y audios falsos (deepfakes) que parecen reales. Si algo te sorprende mucho, pregunta a un adulto y búscalo en otro sitio.')
      ],
      2: [
        preguntaDeTest(5, '¿Qué es el modelo en machine learning?',
          ['Lo que sale del entrenamiento y luego hace predicciones con datos nuevos', 'El conjunto de ejemplos con el que se entrena', 'La persona que escribe las reglas', 'El texto que le escribes a la IA'], 0,
          'Lo que sale del entrenamiento es el modelo, que luego hace predicciones con datos nuevos. El conjunto de ejemplos es el dataset.'),
        preguntaDeTest(5, 'En una red neuronal, ¿qué son los parámetros?',
          ['Los números internos del modelo, que se van ajustando al entrenar', 'Las preguntas que hace el usuario', 'Los mensajes que entran en el filtro', 'Las capas de neuronas'], 0,
          'Cada línea de la red lleva un número, un parámetro, que se ajusta al entrenar una y otra vez. Los modelos grandes tienen miles de millones.', 'imagenes/mision5-red-neuronal.png'),
        preguntaDeTest(5, 'Un filtro de spam marca como spam el mensaje de tu profe, que era bueno. ¿Cómo se llama ese error?',
          ['Falso positivo', 'Alucinación', 'Deepfake', 'Sesgo'], 0,
          'Un falso positivo es cuando el sistema marca algo como malo y no lo es. Ningún modelo es perfecto.'),
        preguntaDeTest(6, '¿Qué es un LLM?',
          ['Un modelo de lenguaje de gran tamaño, que genera texto a partir de lo que le escribes', 'Un tipo de deepfake', 'Una lista de datos personales', 'Un programa que solo sigue reglas fijas'], 0,
          'Un LLM genera texto a partir de lo que le escribes. No lee la mente: todo lo que no le digas, lo adivina.'),
        preguntaDeTest(6, 'En un buen prompt, el «rol» sirve para…',
          ['decir quién quieres que sea la IA (profe, periodista…)', 'decir cuántas frases quieres', 'decir para quién es la respuesta', 'decir qué quieres exactamente'], 0,
          'Rol: quién quieres que sea. Contexto o nivel: para quién es. Tarea: qué quieres exactamente. Formato: cómo lo quieres.'),
        preguntaDeTest(6, '¿Cuál de estos prompts es mejor?',
          ['Háblame de los volcanes', 'Eres un profe de ciencias: explícame cómo funciona un volcán, para alumnos de 6.º, en un esquema de 5 puntos', 'Volcanes', 'Dime cosas'], 1,
          'El segundo tiene rol (profe de ciencias), contexto (alumnos de 6.º), tarea (explicar un volcán) y formato (esquema de 5 puntos).'),
        preguntaDeTest(7, '¿Por qué un modelo de lenguaje puede repetir un bulo?',
          ['Porque predice qué palabras suelen ir después de otras y los bulos aparecen muchísimo en sus textos', 'Porque consulta una base de datos de verdades', 'Porque quiere engañarte', 'Porque solo conoce las noticias de hoy'], 0,
          'No consulta una base de verdades: predice palabras. Y como los mitos y los bulos aparecen muchísimo en los textos con los que aprendió, también los repite.'),
        preguntaDeTest(7, 'En el dibujo, ¿qué son las fichas de colores?',
          ['Tokens: trozos de texto en los que el modelo divide lo que lee', 'Páginas de un libro', 'Parámetros del modelo', 'Fotos del dataset'], 0,
          'Un token es un trozo de texto: una palabra, parte de una palabra o un signo. El modelo va calculando cuál suele ir a continuación.', 'imagenes/mision7-tokens.png'),
        preguntaDeTest(7, '¿Qué es la lectura lateral?',
          ['Salir de la página y buscar qué dicen de ella otras fuentes fiables', 'Leer el texto de abajo arriba', 'Leer solo los titulares', 'Pedirle a la misma IA que se confirme'], 0,
          'En vez de quedarte en la página, abres otras pestañas y buscas qué dicen de ella fuentes fiables.'),
        preguntaDeTest(8, '¿Qué señales de phishing tiene el mensaje del dibujo?',
          ['Prisa, un enlace raro y que te pide la contraseña', 'Un saludo amable y nada más', 'Que tiene faltas de ortografía y ya está', 'Ninguna: parece un mensaje normal'], 0,
          'El phishing se hace pasar por una empresa o una persona para robarte contraseñas o datos. Suele traer prisa o amenazas y un enlace raro. No pinches: pregunta a un adulto.', 'imagenes/mision8-phishing.png'),
        preguntaDeTest(8, '¿Qué es la huella digital?',
          ['El rastro que dejas en internet con lo que publicas, buscas y compartes', 'La marca de tu dedo en el móvil', 'Una contraseña muy larga', 'Un tipo de deepfake'], 0,
          'Lo que subes puede copiarse y quedarse años. Antes de publicar, piensa si te daría igual que lo viera cualquiera, incluso dentro de un tiempo.'),
        preguntaVerdaderoFalso(8, 'Puedes subir fotos de tus amigos sin pedirles permiso si son graciosas.', false,
          'No subas fotos ni audios de otras personas sin su permiso: los datos de los demás también cuentan.'),
        preguntaDeTest(8, 'Según la ley de protección de datos en España, ¿desde qué edad puedes dar tú mismo el consentimiento para el uso de tus datos?',
          ['14 años', '10 años', '16 años', '18 años'], 0,
          'A partir de los 14 años. Por debajo de esa edad hace falta el consentimiento de tu familia o tutores.')
      ],
      3: [
        preguntaDeTest(9, '¿Qué es un sesgo en una IA?',
          ['Un error sistemático e injusto en los resultados', 'Un fallo que ocurre una sola vez por casualidad', 'Una instrucción mal escrita', 'Un virus que se mete en el móvil'], 0,
          'Un sesgo es un error sistemático e injusto, normalmente porque los datos con los que aprendió el sistema no representan a todo el mundo.'),
        preguntaDeTest(9, 'Un asistente de voz entiende peor algunos acentos. Según la web, ¿por qué pasa?',
          ['Porque esos acentos aparecían poco en los datos con los que se entrenó', 'Porque el micrófono está roto', 'Porque la IA no quiere entender', 'Porque esos acentos son difíciles de verdad'], 0,
          'Una IA solo sabe lo que hay en sus datos: el reconocimiento de voz funciona peor con voces o acentos poco representados.'),
        preguntaDeTest(9, '¿De dónde viene el sesgo de una IA?',
          ['De los datos y de las decisiones de las personas que crean el sistema', 'De que la IA tiene sentimientos', 'De la potencia del ordenador', 'De que a veces se apaga'], 0,
          'El sesgo no aparece por arte de magia: viene de los datos y de las decisiones de las personas que crean el sistema.'),
        preguntaDeTest(10, '¿Qué es la IA generativa?',
          ['IA que crea contenido nuevo (texto, imágenes, audio, vídeo o código) a partir de lo que ha aprendido', 'IA que solo clasifica mensajes en spam o no spam', 'IA que genera electricidad', 'Una IA que no necesita datos'], 0,
          'La IA generativa crea contenido nuevo a partir de lo que ha aprendido. Casi todas las herramientas del mapa de la misión 10 la usan.'),
        preguntaVerdaderoFalso(10, 'Existe una única IA que es la mejor para todo.', false,
          'Cada herramienta destaca en algo distinto: piensa qué tiene que producir (texto, imagen, código, voz…) y elige por eso.'),
        preguntaDeTest(10, 'Quieres hablar de algo personal que te preocupa mucho. ¿Qué es lo más adecuado?',
          ['Hablar con alguien de confianza: un chatbot no sustituye a una persona', 'Contárselo solo a un chatbot', 'Escribirlo en una red social', 'Esperar a que se pase'], 0,
          'Un chatbot (robot de conversación) no sustituye a una persona: para temas personales o emocionales, habla con alguien de confianza.'),
        preguntaDeTest(11, '¿Cuál es una pista de que una función de tu móvil usa IA y no solo reglas fijas?',
          ['Mejora o cambia según cómo la usas', 'Tiene pantalla táctil', 'Es muy rápida', 'Viene instalada de fábrica'], 0,
          'Tres pistas: si aprende de datos o solo sigue una receta, si se las apaña con casos nuevos y si mejora o cambia según cómo lo usas.'),
        preguntaDeTest(11, '¿Qué es un filtro burbuja?',
          ['Ver cada vez más de lo mismo porque el sistema te enseña lo que probablemente te guste', 'Una burbuja de jabón en la pantalla', 'Un filtro que borra el spam', 'Un programa que detecta vídeos falsos'], 0,
          'Los sistemas de recomendación te enseñan lo que es probable que te guste, y eso puede encerrarte en un filtro burbuja: ves cada vez más de lo mismo.'),
        preguntaDeTest(11, '¿Qué es un algoritmo?',
          ['Una lista de pasos ordenados para resolver un problema', 'Un dibujo creado con IA', 'Un mensaje de spam', 'Un conjunto de fotos para entrenar'], 0,
          'Una receta de cocina es un algoritmo. En un programa con reglas fijas, una persona escribe todos los pasos; en una IA, el sistema aprende parte de ellos a partir de datos.'),
        preguntaDeTest(12, 'Antes de usar una IA, la web propone tres preguntas. ¿Cuál NO es una de ellas?',
          ['¿Es la IA más potente que existe?', '¿Estoy aprendiendo?', '¿Estoy protegiendo mis datos?', '¿He comprobado lo que dice?'], 0,
          'Las tres preguntas son: ¿Estoy aprendiendo?, ¿Estoy protegiendo mis datos? y ¿He comprobado lo que dice?'),
        preguntaDeTest(12, 'Un compañero dice: «Pídele a la IA que haga el trabajo y lo entregas tal cual». ¿Qué le respondes?',
          ['Que así no aprende y que la IA puede equivocarse con mucha seguridad, así que hay que revisarlo', 'Que es una gran idea', 'Que la IA nunca se equivoca', 'Que lo haga solo en otra asignatura'], 0,
          'Que te dé ideas está bien; que haga el trabajo por ti, no. Y puede equivocarse con mucha seguridad: contrástalo en otra fuente.'),
        preguntaVerdaderoFalso(12, 'Que una IA te dé ideas para tu trabajo está bien; que haga el trabajo por ti, no.', true,
          'Es la primera de las tres preguntas: ¿estoy aprendiendo? Que te dé ideas está bien. Que haga el trabajo por ti, no.')
      ],
      4: [
        preguntaDeTest(13, 'En el dibujo, la imagen de la derecha es falsa. ¿En qué falla?',
          ['En los dedos de la mano, los pendientes y las letras de la camiseta', 'En el color del fondo', 'En el tamaño de la foto', 'En que sale una persona'], 0,
          'Las imágenes creadas con IA suelen fallar en las manos, el texto, los accesorios, las sombras y los objetos.', 'imagenes/mision4-ultrafalso.png'),
        preguntaDeTest(13, 'Cada vez fallan menos las imágenes falsas. ¿Qué implica?',
          ['Que mirar los detalles no basta: hay que mirar también el origen', 'Que ya no se pueden crear', 'Que todas las imágenes de internet son falsas', 'Que da igual comprobarlas'], 0,
          'Hoy hay deepfakes casi perfectos, así que mirar los detalles no basta.'),
        preguntaDeTest(13, '¿Qué es lo más fiable para saber si una imagen es falsa?',
          ['Su origen: quién la publica, cuándo y si fuentes fiables lo confirman', 'Que tenga muchos «me gusta»', 'Que parezca muy real', 'Que te la envíe un conocido'], 0,
          'Lo más fiable no es la imagen, sino su origen: quién la publica, cuándo y si fuentes fiables lo confirman.'),
        preguntaDeTest(13, '¿Qué es un deepfake?',
          ['Una imagen, un vídeo o un audio falso creado con IA que parece real', 'Un vídeo muy largo', 'Un virus del móvil', 'Una foto sacada de internet'], 0,
          'Un deepfake es contenido falso que parece real, creado con IA. Crearlo o difundirlo con personas reales sin su permiso hace daño y puede tener consecuencias legales.'),
        preguntaDeTest(13, 'Al mirar una imagen, ¿qué debes comprobar en las sombras y los reflejos?',
          ['Que todos apunten hacia el mismo lado', 'Que sean muy oscuros', 'Que no haya ninguno', 'Que sean de colores'], 0,
          'Sombras y reflejos: ¿todos apuntan hacia el mismo lado?'),
        preguntaVerdaderoFalso(13, 'Si una imagen tiene las manos perfectas, seguro que es real.', false,
          'Cada vez fallan menos: una imagen puede tener las manos perfectas y ser un deepfake. Por eso hay que mirar también su origen.'),
        preguntaDeTest(14, 'Dos instrucciones piden lo mismo y dan resultados muy distintos. ¿Por qué suele ser?',
          ['Porque una es más concreta: tiene contexto, tarea clara, formato y límites', 'Porque una está escrita con letra más grande', 'Porque la IA elige siempre al azar', 'Porque una usa más signos'], 0,
          'Las mejores instrucciones suelen tener contexto, tarea clara, formato y límites.'),
        preguntaDeTest(14, 'En un prompt, ¿qué es un «límite»?',
          ['Qué no quieres, o que te lo explique en vez de hacerlo todo', 'El número máximo de palabras que acepta la IA', 'La edad mínima para usarla', 'La velocidad de respuesta'], 0,
          'Límites: qué no quieres, o que te lo explique en vez de hacerlo todo.'),
        preguntaDeTest(14, '«Quiero un resumen de los planetas, en una lista de 5 puntos, para niños de 6.º.» ¿Qué ingrediente es «en una lista de 5 puntos»?',
          ['El formato', 'El rol', 'El límite', 'El contexto'], 0,
          'El formato es cómo lo quieres: lista, esquema, número de frases… El contexto es para quién es («niños de 6.º»).'),
        preguntaDeTest(14, 'Falta algo importante en este prompt: «Dame ideas». ¿Qué le falta sobre todo?',
          ['Contexto y tarea clara: para qué y para quién son las ideas, y sobre qué', 'Nada, está perfecto', 'Más signos de exclamación', 'Ser más corto'], 0,
          'Un buen prompt es concreto: da contexto (para qué y para quién), una tarea clara, un formato y límites.'),
        preguntaVerdaderoFalso(14, 'Un prompt concreto, con contexto y formato, suele dar un resultado más útil.', true,
          'Dos instrucciones pueden pedir lo mismo y dar resultados muy distintos: las mejores son concretas.'),
        preguntaDeTest(14, 'Quieres aprender de verdad, no copiar. ¿Cuál de estos prompts incluye un buen límite?',
          ['«Explícame la fotosíntesis con un ejemplo, pero no me hagas el resumen: quiero escribirlo yo»', '«Hazme el trabajo entero sobre la fotosíntesis»', '«Fotosíntesis»', '«Dame todo ya»'], 0,
          'Pedir que te lo explique en vez de hacerlo todo es un límite que te ayuda a aprender.')
      ]
    };
