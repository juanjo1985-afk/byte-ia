    'use strict';

    /* =====================================================================
       1. DATOS DEL JUEGO
       ===================================================================== */

    // Claves del almacenamiento local del navegador
    const CLAVE_ALMACEN = 'chispa-ia-perfiles-v3';
    const CLAVE_ALMACEN_V2 = 'chispa-ia-perfiles-v2';  // versión anterior (7 misiones)
    const CLAVE_ALMACEN_V1 = 'chispa-ia-progreso';     // versión más antigua (un solo usuario)
    const CLAVE_TEMA = 'chispa-ia-tema';

    const TOTAL_MISIONES = 14;
    const ESTRELLAS_POR_MISION = 3;
    const TOTAL_ESTRELLAS = TOTAL_MISIONES * ESTRELLAS_POR_MISION;
    const MAXIMO_PERFILES = 12;
    const NOMBRE_GUIA = 'Byte';
    const FECHA_REVISION_HERRAMIENTAS = '3 de diciembre de 2026';

    // Avatar: se monta con cuatro piezas (cabeza, cara, color y efecto) y se guarda como texto «cabeza.cara.color.efecto».
    // Cada pieza se desbloquea al llegar a un nivel: 1 = NPC, 2 = Aprendiz, 3 = Pro, 4 = Crack, 5 = Leyenda.
    const AVATAR_INICIAL = 'capucha.visor.lima.ninguno';
    const cabezasAvatar = [
      { id: 'capucha', nombre: 'Capucha', nivel: 1 },
      { id: 'casco', nombre: 'Casco', nivel: 1 },
      { id: 'cresta', nombre: 'Cresta', nivel: 2 },
      { id: 'orejas', nombre: 'Orejas', nivel: 3 },
      { id: 'corona', nombre: 'Corona', nivel: 5 }
    ];
    const carasAvatar = [
      { id: 'visor', nombre: 'Visor', nivel: 1 },
      { id: 'gafas', nombre: 'Gafas', nivel: 1 },
      { id: 'mascara', nombre: 'Máscara', nivel: 2 },
      { id: 'ojos', nombre: 'Ojos', nivel: 3 },
      { id: 'pantalla', nombre: 'Pantalla', nivel: 4 }
    ];
    const coloresAvatar = [
      { id: 'lima', nombre: 'Lima', valor: '#B8FF3C', nivel: 1 },
      { id: 'cian', nombre: 'Cian', valor: '#35E0FF', nivel: 1 },
      { id: 'magenta', nombre: 'Magenta', valor: '#FF3D81', nivel: 2 },
      { id: 'amarillo', nombre: 'Amarillo', valor: '#FFD23F', nivel: 3 },
      { id: 'violeta', nombre: 'Violeta', valor: '#8B5CFF', nivel: 4 },
      { id: 'oro', nombre: 'Oro', valor: '#FFAA00', nivel: 5 }
    ];
    const efectosAvatar = [
      { id: 'ninguno', nombre: 'Sin efecto', nivel: 1 },
      { id: 'interferencia', nombre: 'Glitch', nivel: 3 },
      { id: 'chispas', nombre: 'Chispas', nivel: 4 },
      { id: 'aura', nombre: 'Aura', nivel: 5 }
    ];
    // Skins: combinaciones ya montadas. Se desbloquean cuando están desbloqueadas todas sus piezas.
    const aspectosAvatar = [
      { id: 'interferencia', nombre: 'Glitch', rareza: 'común', avatar: 'capucha.visor.lima.ninguno' },
      { id: 'turbo', nombre: 'Turbo', rareza: 'común', avatar: 'casco.gafas.cian.ninguno' },
      { id: 'fenix', nombre: 'Fénix', rareza: 'rara', avatar: 'cresta.mascara.magenta.ninguno' },
      { id: 'neon', nombre: 'Neón', rareza: 'épica', avatar: 'orejas.ojos.amarillo.interferencia' },
      { id: 'ciber', nombre: 'Cyber', rareza: 'épica', avatar: 'casco.pantalla.violeta.chispas' },
      { id: 'rey', nombre: 'Rey', rareza: 'legendaria', avatar: 'corona.visor.oro.aura' }
    ];

    // Los perfiles de versiones anteriores guardaban un emoticono, un identificador antiguo (a01…a12) o uno de los
    // primeros personajes en pixel art; todo eso se convierte en un avatar equivalente
    const personajesAvatarAntiguos = {
      ninja: 'capucha.visor.lima.ninguno', astronauta: 'casco.gafas.cian.ninguno', robot: 'casco.visor.lima.ninguno',
      caballero: 'casco.visor.cian.ninguno', mago: 'capucha.gafas.cian.ninguno', piloto: 'casco.gafas.lima.ninguno',
      zombi: 'capucha.gafas.lima.ninguno', agente: 'capucha.visor.cian.ninguno'
    };
    const valoresAvatarAntiguos = {
      '🦊': 'ninja', '🐼': 'astronauta', '🦉': 'robot', '🐙': 'caballero', '🐸': 'mago', '🦄': 'piloto', '🐯': 'zombi', '🐧': 'agente',
      'a01': 'ninja', 'a02': 'astronauta', 'a03': 'robot', 'a04': 'caballero', 'a05': 'mago', 'a06': 'piloto',
      'a07': 'zombi', 'a08': 'agente', 'a09': 'ninja', 'a10': 'astronauta', 'a11': 'robot', 'a12': 'caballero'
    };

    // La ruta de aprendizaje: 4 etapas que se desbloquean una tras otra
    const listaEtapas = [
      { numero: 1, nombre: 'Etapa 1: Primaria', resumen: 'Lo básico para entender la IA, en modo chill y sin perderte.', misiones: [1, 2, 3, 4] },
      { numero: 2, nombre: 'Etapa 2: Subimos de nivel', resumen: 'Cómo funciona de verdad y cómo usarla con cabeza. Nivel instituto.', misiones: [5, 6, 7, 8] },
      { numero: 3, nombre: 'Etapa 3: Modo experto', resumen: 'Herramientas, sesgos y decisiones reales. Aquí hay boss.', misiones: [9, 10, 11, 12] },
      { numero: 4, nombre: 'Etapa 4: Laboratorio', resumen: 'Prácticas para ponerlo todo a prueba. Aquí se juega de verdad.', misiones: [13, 14] }
    ];

    // Glosario: cada término lleva su equivalente en español cuando es una palabra en inglés
    const listaGlosario = [
      { termino: 'IA (inteligencia artificial)', alias: ['ia', 'inteligencia artificial', 'ai'],
        definicion: 'Programas que hacen tareas que solemos asociar a la inteligencia humana: reconocer imágenes, entender el lenguaje, traducir o recomendar. La mayoría aprende a partir de datos en vez de seguir solo reglas escritas.',
        ejemplo: 'El desbloqueo del móvil con la cara.', mision: 1 },
      { termino: 'Algoritmo', alias: ['algoritmo', 'algoritmos'],
        definicion: 'Conjunto de pasos ordenados para resolver un problema. Una receta de cocina es un algoritmo.',
        ejemplo: 'Los pasos que sigue una app para decidir qué vídeo enseñarte.', mision: 11 },
      { termino: 'Machine learning (aprendizaje automático)', alias: ['machine learning', 'aprendizaje automatico', 'ml'],
        definicion: 'Forma de crear IA en la que el sistema aprende a partir de ejemplos, en lugar de seguir reglas escritas una a una.',
        ejemplo: 'Un filtro de spam que aprende de miles de mensajes ya clasificados.', mision: 5 },
      { termino: 'Dataset (conjunto de ejemplos)', alias: ['dataset', 'conjunto de ejemplos', 'datos de entrenamiento'],
        definicion: 'Conjunto de ejemplos con los que se entrena un modelo. Si es pobre o no representa a todo el mundo, el modelo también sale mal.',
        ejemplo: 'Miles de mensajes marcados como spam o como normales.', mision: 5 },
      { termino: 'Modelo', alias: ['modelo', 'modelos'],
        definicion: 'Lo que resulta de entrenar: el programa que ya sabe hacer predicciones con datos nuevos.',
        ejemplo: 'El filtro que decide si un mensaje que acaba de llegar es spam.', mision: 5 },
      { termino: 'Entrenamiento', alias: ['entrenamiento', 'entrenar', 'entrenado'],
        definicion: 'Proceso en el que el sistema ve muchos ejemplos, predice, se compara con la respuesta correcta y ajusta sus parámetros, una y otra vez.',
        ejemplo: 'Clasificar mensajes en la misión 5 es una versión pequeña de esto.', mision: 5 },
      { termino: 'Parámetro', alias: ['parametro', 'parametros'],
        definicion: 'Cada uno de los números internos que un modelo ajusta al entrenarse. Los modelos grandes tienen miles de millones.',
        ejemplo: 'Son como los mandos que se van afinando hasta que el modelo acierta más.', mision: 5 },
      { termino: 'Feature (característica)', alias: ['feature', 'features', 'caracteristica', 'caracteristicas'],
        definicion: 'Pista concreta que un modelo usa para decidir, por ejemplo que un mensaje tenga un enlace o la palabra «gratis».',
        ejemplo: 'Premio inesperado, prisa y enlace raro: tres características típicas del spam.', mision: 5 },
      { termino: 'Predicción', alias: ['prediccion', 'predicciones', 'predecir'],
        definicion: 'Respuesta que da un modelo ante un dato nuevo, normalmente con una probabilidad. No «entiende»: calcula a partir de lo aprendido.',
        ejemplo: '«Este mensaje tiene un 92 % de probabilidad de ser spam».', mision: 5 },
      { termino: 'Prompt (instrucción)', alias: ['prompt', 'prompts', 'instruccion', 'instrucciones'],
        definicion: 'Texto que le escribes a una IA para pedirle algo. Cuanto más claro y concreto, mejor suele ser el resultado.',
        ejemplo: '«Explícame la fotosíntesis en 3 frases para alguien de 1.º de ESO».', mision: 6 },
      { termino: 'IA generativa', alias: ['ia generativa', 'generativa', 'ia generativas'],
        definicion: 'IA que crea contenido nuevo (texto, imágenes, audio, vídeo o código) a partir de lo que ha aprendido.',
        ejemplo: 'Un chatbot o un generador de imágenes.', mision: 10 },
      { termino: 'LLM (modelo de lenguaje de gran tamaño)', alias: ['llm', 'llms', 'modelo de lenguaje'],
        definicion: 'Modelo entrenado con enormes cantidades de texto que genera lenguaje prediciendo qué palabras suelen ir después de otras. Está detrás de los chatbots.',
        ejemplo: 'El «cerebro» de asistentes como ChatGPT, Gemini o Claude.', mision: 7 },
      { termino: 'Chatbot (robot de conversación)', alias: ['chatbot', 'chatbots', 'robot de conversacion', 'chat bot'],
        definicion: 'Programa con el que conversas por escrito o por voz. Algunos usan IA generativa y otros solo reglas, como yo.',
        ejemplo: 'El asistente de una web que contesta preguntas.', mision: 12 },
      { termino: 'Alucinación', alias: ['alucinacion', 'alucinaciones', 'alucinar'],
        definicion: 'Cuando una IA generativa se inventa algo y lo cuenta con seguridad: un dato, una cita o un libro que no existe.',
        ejemplo: 'Una novela con título y año… que nadie ha escrito.', mision: 7 },
      { termino: 'Sesgo', alias: ['sesgo', 'sesgos', 'bias'],
        definicion: 'Error sistemático e injusto en los resultados de un sistema, normalmente porque los datos con los que aprendió no representan a todo el mundo.',
        ejemplo: 'Un asistente de voz que entiende peor a quien tiene un acento poco representado.', mision: 9 },
      { termino: 'Deepfake (imagen, vídeo o audio falso creado con IA)', alias: ['deepfake', 'deepfakes', 'deep fake'],
        definicion: 'Contenido falso que parece real, creado con IA. Hacerlo o difundirlo con personas reales sin su permiso hace daño y puede tener consecuencias legales.',
        ejemplo: 'Un vídeo de alguien diciendo algo que nunca ha dicho.', mision: 13 },
      { termino: 'Phishing', alias: ['phishing', 'suplantacion'],
        definicion: 'Engaño en el que alguien se hace pasar por una empresa o una persona para robarte contraseñas o datos, normalmente con un mensaje con prisa o amenazas.',
        ejemplo: '«Tu cuenta será bloqueada: confirma tu contraseña aquí».', mision: 8 },
      { termino: 'Spam', alias: ['spam', 'correo basura'],
        definicion: 'Mensajes no deseados, a menudo masivos, que intentan vender algo o engañar.',
        ejemplo: '«¡Has ganado un móvil! Pulsa aquí».', mision: 5 },
      { termino: 'Falso positivo', alias: ['falso positivo', 'falsos positivos'],
        definicion: 'Cuando un sistema marca algo como malo y no lo es.',
        ejemplo: 'Un mensaje importante que acaba en la carpeta de spam.', mision: 5 },
      { termino: 'Datos personales', alias: ['datos personales', 'datos privados', 'dato personal'],
        definicion: 'Información que te identifica o permite localizarte: nombre completo, dirección, colegio, ubicación, fotos, contraseñas…',
        ejemplo: 'Tu nombre completo junto con el nombre de tu instituto.', mision: 8 },
      { termino: 'Huella digital', alias: ['huella digital', 'huella'],
        definicion: 'Rastro que dejas en internet con lo que publicas, buscas y compartes. Puede copiarse y quedarse años.',
        ejemplo: 'Una foto que subes hoy y que alguien guarda para siempre.', mision: 8 },
      { termino: 'Bulo', alias: ['bulo', 'bulos', 'fake news', 'noticia falsa'],
        definicion: 'Noticia o dato falso que se difunde como si fuera cierto.',
        ejemplo: 'El mito de que solo usamos el 10 % del cerebro.', mision: 7 },
      { termino: 'Lectura lateral', alias: ['lectura lateral'],
        definicion: 'Técnica para comprobar una información: en vez de quedarte en la página, abres otras pestañas y buscas qué dicen de ella fuentes fiables.',
        ejemplo: 'Antes de creerte una web rara, buscas qué dicen de ella otros medios.', mision: 7 },
      { termino: 'Filtro burbuja', alias: ['filtro burbuja', 'burbuja de filtros', 'burbuja'],
        definicion: 'Efecto de los sistemas de recomendación: te enseñan lo que probablemente te guste y acabas viendo siempre más de lo mismo.',
        ejemplo: 'Una app de vídeos que solo te propone el mismo tipo de contenido.', mision: 11 },
      { termino: 'Sistema de recomendación', alias: ['recomendacion', 'recomendaciones', 'recomendador', 'sistema de recomendacion'],
        definicion: 'IA que predice qué contenido te interesará (vídeos, música, series) a partir de lo que ves y haces.',
        ejemplo: 'El siguiente vídeo que te propone una app de vídeos cortos.', mision: 11 },
      { termino: 'Red neuronal', alias: ['red neuronal', 'redes neuronales'],
        definicion: 'Tipo de modelo de IA formado por muchas capas de «neuronas» artificiales, que son operaciones matemáticas sencillas conectadas entre sí. Al entrenarla, se ajustan sus parámetros para que acierte más.',
        ejemplo: 'Muchos sistemas que reconocen imágenes o voz usan redes neuronales.', mision: 5 },
      { termino: 'Token (fragmento de texto)', alias: ['token', 'tokens'],
        definicion: 'Trozo de texto (una palabra entera, parte de una palabra o un signo) en el que un modelo de lenguaje divide lo que lee y lo que escribe.',
        ejemplo: 'Una palabra larga puede dividirse en varios tokens.', mision: 7 },
      { termino: 'Reconocimiento de voz', alias: ['reconocimiento de voz', 'asistente de voz'],
        definicion: 'IA que convierte lo que dices en texto o en órdenes. Funciona peor con voces o acentos poco representados en sus datos.',
        ejemplo: 'Pedirle una canción a un altavoz inteligente.', mision: 9 }
    ];

    // Explicación «más fácil» de cada término, para cuando alguien no lo ha entendido a la primera
    const explicacionesFaciles = {
      'IA (inteligencia artificial)': 'Es hacer que un ordenador haga cosas que parecen de personas, como reconocer fotos o contestar preguntas, aprendiendo de muchísimos ejemplos.',
      'Algoritmo': 'Es una receta con pasos: el ordenador la sigue en orden para resolver algo.',
      'Machine learning (aprendizaje automático)': 'El ordenador aprende viendo muchísimos ejemplos, en vez de que alguien le escriba todas las reglas.',
      'Dataset (conjunto de ejemplos)': 'Es la montaña de ejemplos con la que se enseña a una IA, como miles de fotos de gatos para que aprenda a reconocer gatos.',
      'Modelo': 'Es el resultado de enseñar a una IA: el programa que ya sabe hacer la tarea.',
      'Entrenamiento': 'Es el rato en que la IA practica con ejemplos y se corrige hasta fallar menos, como cuando entrenas para un deporte.',
      'Parámetro': 'Son los muchos «botones» internos que se ajustan al entrenar para que la IA acierte más.',
      'Feature (característica)': 'Es un dato concreto que la IA mira para decidir, como el color de una foto o la longitud de un mensaje.',
      'Predicción': 'Es la respuesta que da la IA: una apuesta basada en lo que ha aprendido, no una certeza.',
      'Prompt (instrucción)': 'Es lo que le escribes a una IA para pedirle algo. Cuanto más claro, mejor sale.',
      'IA generativa': 'Es una IA que crea cosas nuevas: textos, imágenes, música o vídeos.',
      'LLM (modelo de lenguaje de gran tamaño)': 'Es una IA enorme entrenada con muchísimos textos que va adivinando qué palabra viene después, y así escribe frases.',
      'Chatbot (robot de conversación)': 'Es un programa con el que se conversa por escrito. Algunos usan IA y otros, como yo, solo reglas.',
      'Alucinación': 'Es cuando una IA se inventa algo y lo cuenta con total seguridad.',
      'Sesgo': 'Es cuando una IA trata peor o ve peor a unas personas o cosas porque aprendió de ejemplos injustos o desiguales.',
      'Deepfake (imagen, vídeo o audio falso creado con IA)': 'Es una foto, un vídeo o un audio falso hecho con IA que parece real.',
      'Phishing': 'Es un engaño por mensaje para que des tus datos o contraseñas haciéndose pasar por alguien de confianza.',
      'Spam': 'Son mensajes basura que nadie ha pedido, normalmente con publicidad o estafas.',
      'Falso positivo': 'Es cuando el sistema dice «esto es malo» y en realidad era bueno, como un correo normal que acaba en la carpeta de spam.',
      'Datos personales': 'Son los datos que dicen quién eres: tu nombre completo, dónde vives, tu teléfono o tu cara.',
      'Huella digital': 'Es el rastro que dejas en internet con lo que publicas, buscas y compartes.',
      'Bulo': 'Es una noticia falsa que se hace pasar por verdadera para que la compartas.',
      'Lectura lateral': 'Es salir de la página y buscar qué dicen otras fuentes fiables sobre ella antes de creértela.',
      'Filtro burbuja': 'Es cuando solo te enseñan lo que ya te gusta y acabas sin ver otras opiniones.',
      'Sistema de recomendación': 'Es lo que te sugiere vídeos, canciones o productos según lo que has visto o elegido antes.',
      'Red neuronal': 'Es un modelo hecho de muchísimas operaciones sencillas conectadas, como una red de «neuronas» de mentira. Al entrenarla, aprende a acertar más.',
      'Token (fragmento de texto)': 'Es un trocito de texto, como una palabra o parte de ella, que una IA lee y escribe una a una.',
      'Reconocimiento de voz': 'Es cuando un aparato entiende lo que dices y lo convierte en texto o en una orden.'
    };
    listaGlosario.forEach(function (entrada) { entrada.facil = explicacionesFaciles[entrada.termino] || entrada.definicion; });

    // Niveles del jugador según las estrellas que lleva
    const listaNivelesJugador = [
      { minimo: 0, nombre: 'NPC' },
      { minimo: 7, nombre: 'Aprendiz' },
      { minimo: 16, nombre: 'Pro' },
      { minimo: 28, nombre: 'Crack' },
      { minimo: 40, nombre: 'Leyenda' }
    ];

    // Las 14 misiones. Cada una trae su explicación (HTML) y los textos de su actividad.
    const listaMisiones = [
      {
        numero: 1, etapa: 1, 
        titulo: '¿Qué es realmente la Inteligencia Artificial?',
        resumen: 'Descubre cómo aprende una máquina y entrena a Byte.',
        icono: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><path d="M24 8v8M32 8v8M40 8v8M24 48v8M32 48v8M40 48v8M8 24h8M8 32h8M8 40h8M48 24h8M48 32h8M48 40h8" stroke="#17267A" stroke-width="3" stroke-linecap="round"/><rect x="16" y="16" width="32" height="32" rx="6" fill="#fff" stroke="#17267A" stroke-width="3"/><rect x="25" y="25" width="14" height="14" rx="3" fill="#FFD23F" stroke="#17267A" stroke-width="3"/></svg>',
        explicacion: `
          <h3>Dos formas de enseñar a una máquina</h3>
          <div class="comparacion">
            <div class="comparacion-caja caja-tradicional">
              <h4>Programa tradicional</h4>
              <p>Es como una receta de cocina: sigue <strong>reglas fijas, paso a paso</strong>. Solo hace lo que alguien le escribió. Si pasa algo que la receta no dice, se queda parado.</p>
            </div>
            <div class="comparacion-caja caja-aprendizaje">
              <h4>Machine learning (aprendizaje automático)</h4>
              <p>Nadie le escribe todas las reglas. <strong>Aprende mirando muchos ejemplos</strong> y descubre solo las pistas que se repiten.</p>
            </div>
          </div>
          <p>A ese montón de ejemplos se le llama <strong>dataset (conjunto de ejemplos)</strong>. Si los ejemplos son buenos, la IA aprende bien; si son malos, aprende mal.</p>
          <button type="button" class="boton boton-primario" data-accion="abrir-video">▶ Ver explicación animada</button>
          <h4 style="margin-top:1rem;">¿Qué puede y qué no puede hacer la IA?</h4>
          <div class="dos-listas">
            <div class="lista-puede"><strong>Sí puede</strong><ul>
              <li>Encontrar patrones en muchísimos datos.</li>
              <li>Traducir, reconocer imágenes y entender la voz.</li>
              <li>Ayudar a crear textos, dibujos y música.</li>
              <li>Trabajar sin cansarse.</li></ul></div>
            <div class="lista-no-puede"><strong>No puede</strong><ul>
              <li>Sentir ni vivir experiencias como una persona.</li>
              <li>Estar siempre segura de lo que es verdad.</li>
              <li>Aprender bien con ejemplos malos.</li>
              <li>Funcionar sin personas que la creen y la revisen.</li></ul></div>
          </div>`,
        imagen: { ruta: 'imagenes/mision1-comparacion.png', texto: 'Dos paneles. A la izquierda, un programa tradicional: una receta con tres pasos fijos. A la derecha, machine learning: un robot que aprende mirando fotos de ejemplo de gatos y perros.', docente: 'Un dibujo que compare un programa tradicional (una receta con pasos) con el aprendizaje automático (muchas fotos de ejemplo).', leyenda: 'A la izquierda, un programa tradicional: una receta con pasos fijos. A la derecha, machine learning: un robot que aprende mirando muchos ejemplos.' },
        tituloActividad: 'Entrena a Byte',
        introduccionActividad: 'Toca el botón correcto para cada tarjeta. Cuando aciertas, Byte aprende y su barra sube.'
      },
      {
        numero: 2, etapa: 1, 
        titulo: 'El taller de prompts (instrucciones)',
        resumen: 'Mezcla pistas y descubre cómo piensa la IA al crear.',
        icono: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><path d="M10 12h44a4 4 0 0 1 4 4v24a4 4 0 0 1-4 4H30L18 54V44h-8a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4z" fill="#fff" stroke="#17267A" stroke-width="3" stroke-linejoin="round"/><path d="M17 24h30M17 33h18" stroke="#17267A" stroke-width="3" stroke-linecap="round"/></svg>',
        explicacion: `
          <h3>La IA no lee la mente</h3>
          <p>Una IA solo tiene tus palabras. Cada pista del <strong>prompt (instrucción)</strong> le dice qué buscar entre todo lo que aprendió: un personaje, una acción, un estilo…</p>
          <p>Cuantas más pistas claras le des, más se parecerá el resultado a lo que tienes en la cabeza.</p>
          <p class="caja-aviso">Ojo: aquí Byte lo hace de forma sencilla, juntando dibujitos. Una IA de verdad crea imágenes nuevas con millones de ejemplos.</p>`,
        imagen: { ruta: 'imagenes/mision2-ejemplo-instruccion.png', texto: 'Una instrucción escrita, «un dragón cocinero bailando», y la imagen que crea la IA a partir de ella: un dragón verde con gorro de cocinero que baila junto a una olla.', docente: 'Un dibujo que muestre una instrucción escrita (por ejemplo «un dragón cocinero bailando») junto a la imagen que crearía una IA.', leyenda: 'Tú escribes una instrucción (prompt) y la IA crea una imagen a partir de ella.' },
        tituloActividad: 'Construye tu prompt (instrucción)',
        introduccionActividad: ''
      },
      {
        numero: 3, etapa: 1, 
        titulo: 'Detector de inventos y alucinaciones',
        resumen: 'Aprende a pillar cuando la IA se inventa datos.',
        icono: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="27" cy="27" r="17" fill="#fff" stroke="#17267A" stroke-width="3"/><path d="M40 40l16 16" stroke="#17267A" stroke-width="6" stroke-linecap="round"/><text x="27" y="35" text-anchor="middle" font-size="22" font-weight="700" fill="#17267A">?</text></svg>',
        explicacion: `
          <h3>Cuando la IA se inventa cosas</h3>
          <p>A veces la IA no sabe algo… ¡pero responde con mucha seguridad igualmente! Se inventa datos que suenan muy bien. A eso se le llama <strong>alucinación</strong>.</p>
          <p>Lo peligroso es que lo dice con el mismo tono tranquilo cuando acierta y cuando se equivoca.</p>
          <h4>Cómo pillar una alucinación</h4>
          <ul class="consejos-deteccion">
            <li>Desconfía de los datos muy exactos que no dicen de dónde salen.</li>
            <li>Comprueba la información en otra fuente: un libro, una enciclopedia o un adulto.</li>
            <li>Pídele a la IA que te diga su fuente… ¡y comprueba que existe!</li>
          </ul>`,
        imagen: { ruta: 'imagenes/mision3-alucinacion.png', texto: 'Un robot con gafas de sol responde con mucha seguridad que un gato tiene exactamente 412 huesos. Un sello rojo dice «dato inventado».', docente: 'Un dibujo de un robot muy seguro de sí mismo diciendo algo inventado.', leyenda: 'La IA contesta con mucha seguridad, pero el dato es inventado. Por eso hay que comprobarlo en otra fuente.' },
        tituloActividad: 'Pillar al inventor',
        introduccionActividad: 'Byte te dice dos cosas. Una es verdad y la otra es un invento muy convincente. Toca la inventada.'
      },
      {
        numero: 4, etapa: 1, 
        titulo: 'Escudo de seguridad y uso responsable',
        resumen: 'Protege tus datos y usa la IA con cabeza.',
        icono: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><path d="M32 6l22 8v16c0 14-9 24-22 28C19 54 10 44 10 30V14z" fill="#B8FF3C" stroke="#17267A" stroke-width="3" stroke-linejoin="round"/><path d="M21 31l8 8 14-16" fill="none" stroke="#17267A" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg>',
        explicacion: `
          <h3>Tres reglas de oro</h3>
          <ul class="reglas-oro">
            <li><strong>Protege tus datos personales</strong>Tu dirección, tu contraseña, tu colegio o tus fotos no se cuentan a una IA. Lo que escribes puede guardarse.</li>
            <li><strong>No uses la IA para hacer trampa</strong>Úsala para aprender y para tener ideas, no para que haga los deberes por ti. Así no aprenderías nada.</li>
            <li><strong>Cuidado con los deepfakes (vídeos falsos creados con IA)</strong>Hay vídeos y audios falsos que parecen reales. Si algo te sorprende mucho, pregunta a un adulto y búscalo en otro sitio.</li>
          </ul>
          <p class="caja-aviso" style="margin-top:0.9rem;">Si una IA te dice algo que te incomoda o te asusta, para y cuéntaselo a un adulto de confianza.</p>`,
        imagen: { ruta: 'imagenes/mision4-ultrafalso.png', texto: 'Dos retratos. A la izquierda, uno real. A la derecha, uno falso hecho con IA, con fallos señalados: seis dedos en la mano, pendientes distintos y letras raras en la camiseta.', docente: 'Dos fotografías o dibujos (una real y otra falsa) para enseñar a fijarse en los detalles.', leyenda: 'A la izquierda, una imagen real; a la derecha, una falsa creada con IA, con fallos en los dedos, los pendientes y las letras.' },
        tituloActividad: 'El semáforo de la privacidad',
        introduccionActividad: 'Lee cada tarjeta y decide: ¿es seguro compartirlo con una IA o es privado y peligroso?'
      },
      {
        numero: 5, etapa: 2, insignia: 'Entrenador de modelos',
        titulo: 'Cómo aprende una IA de verdad',
        resumen: 'Reglas frente a datos: entrena un filtro de spam.',
        icono: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect x="8" y="16" width="48" height="34" rx="6" fill="#fff" stroke="#17267A" stroke-width="3"/><path d="M10 20l22 17 22-17" fill="none" stroke="#17267A" stroke-width="3" stroke-linejoin="round"/><circle cx="50" cy="16" r="9" fill="#FF3D81" stroke="#17267A" stroke-width="3"/><path d="M50 12v5M50 20v.5" stroke="#17267A" stroke-width="3" stroke-linecap="round"/></svg>',
        explicacion: `
          <h3>De las reglas a los datos</h3>
          <p>Un programa tradicional sigue reglas que escribe una persona: «si el mensaje dice <em>gratis</em>, es spam». Funciona… hasta que aparece algo que no estaba en las reglas.</p>
          <p>El machine learning (aprendizaje automático) va al revés: le das <strong>miles de ejemplos ya clasificados</strong> y el sistema descubre solo qué características (features) se repiten en cada grupo. Ese conjunto de ejemplos es el dataset (conjunto de ejemplos). Lo que sale del entrenamiento es el <strong>modelo</strong>, que luego hace predicciones con mensajes nuevos.</p>
          <p>Dentro del modelo suele haber una <strong>red neuronal</strong>: muchas capas de «neuronas» artificiales, que son operaciones matemáticas sencillas conectadas entre sí. Al entrenarla, el sistema ajusta sus <strong>parámetros</strong>, los números internos del modelo, una y otra vez hasta acertar más. Los modelos grandes tienen miles de millones.</p>
          <p>Ningún modelo es perfecto. Un filtro de spam puede fallar de dos maneras: dejar pasar un spam o marcar como spam un mensaje bueno, como el de tu profe. Esto último se llama <strong>falso positivo</strong>.</p>
          <p class="caja-aviso">Datos malos, modelo malo: si los ejemplos son pocos o están sesgados, el modelo falla, por muy potente que sea.</p>
          <button type="button" class="boton boton-primario" data-accion="abrir-video" style="margin-top:0.8rem;">▶ Ver explicación animada</button>`,
        imagen: { ruta: 'imagenes/mision5-red-neuronal.png', texto: 'Una red neuronal dibujada como capas de círculos unidos por líneas. A la izquierda entran tres pistas de un mensaje (enlace, «gratis» y prisa) y a la derecha sale la respuesta: spam, con un 92 %. Cada línea lleva un número, un parámetro.', docente: 'Un esquema de una red neuronal con capas de círculos unidos por líneas, las entradas a la izquierda y la respuesta a la derecha.', leyenda: 'Una red neuronal: capas de «neuronas» unidas por líneas. Cada línea lleva un número, un parámetro, que se va ajustando al entrenar.' },
        tituloActividad: 'Entrena el filtro de mensajes de Byte',
        introduccionActividad: 'Clasifica cada mensaje. Con cada acierto, la precisión del modelo de Byte sube.'
      },
      {
        numero: 6, etapa: 2, insignia: 'Prompt master',
        titulo: 'Prompts pro: rol, nivel y formato',
        resumen: 'Cambia una pista y compara las respuestas.',
        icono: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect x="6" y="12" width="52" height="40" rx="7" fill="#fff" stroke="#17267A" stroke-width="3"/><path d="M16 26l8 7-8 7" fill="none" stroke="#17267A" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M30 42h14" stroke="#17267A" stroke-width="4" stroke-linecap="round"/></svg>',
        explicacion: `
          <h3>Un buen prompt (instrucción) tiene ingredientes</h3>
          <p>Un LLM (modelo de lenguaje de gran tamaño) no lee la mente: genera texto a partir de lo que le escribes. Todo lo que no le digas, lo adivina.</p>
          <ul class="consejos-deteccion">
            <li><strong>Rol:</strong> quién quieres que sea (profe, periodista…).</li>
            <li><strong>Contexto o nivel:</strong> para quién es la respuesta.</li>
            <li><strong>Tarea:</strong> qué quieres exactamente.</li>
            <li><strong>Formato:</strong> cómo lo quieres (lista, esquema, 3 frases…).</li>
          </ul>
          <p class="caja-aviso">Aquí la respuesta se monta con piezas preparadas: es una simulación. Un modelo real genera cada respuesta desde cero y por eso puede cambiar o equivocarse.</p>`,
        tituloActividad: 'Prompt lab: arma tu instrucción',
        introduccionActividad: ''
      },
      {
        numero: 7, etapa: 2, insignia: 'Cazador de bulos',
        titulo: 'Bulo o dato real: mitos y datos inventados',
        resumen: 'Distingue datos reales de errores muy convincentes.',
        icono: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect x="14" y="6" width="36" height="48" rx="6" fill="#fff" stroke="#17267A" stroke-width="3"/><path d="M22 20l6 6 10-10" fill="none" stroke="#3DDC97" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M23 36l10 10M33 36L23 46" stroke="#FF3D81" stroke-width="4" stroke-linecap="round"/></svg>',
        explicacion: `
          <h3>Por qué la IA se inventa cosas con tanta cara</h3>
          <p>Un modelo de lenguaje no consulta una base de datos de verdades: <strong>predice qué palabras suelen ir después de otras</strong>. Si no sabe algo, completa con lo que suena creíble. Y como los mitos y los bulos (noticias falsas) aparecen muchísimo en los textos con los que aprendió, también los repite. A esto se le llama <strong>alucinación</strong>.</p>
          <p>Para hacerlo, el modelo no lee palabras enteras: divide el texto en <strong>tokens</strong>, trozos que pueden ser una palabra, parte de una palabra o un signo, y va calculando cuál suele ir a continuación.</p>
          <h4>Cómo pillar una alucinación</h4>
          <ul class="consejos-deteccion">
            <li>Desconfía de las cifras ultraexactas que no dicen de dónde salen.</li>
            <li>Pídele la fuente y comprueba que existe: autor, fecha y enlace.</li>
            <li>Contrasta con dos fuentes fiables. Truco: sal de la página y busca qué dicen otros sobre ella. Eso se llama <strong>lectura lateral</strong>.</li>
            <li>Sospecha cuando te da la razón justo en lo que querías oír.</li>
          </ul>`,
        imagen: { ruta: 'imagenes/mision7-tokens.png', texto: 'La frase «El gato durmió en el» dividida en fichas de colores, que son los tokens, y tres posibles tokens siguientes con su probabilidad: sofá, suelo y jardín.', docente: 'Una frase dividida en trozos de colores (tokens) y la predicción del siguiente trozo con porcentajes.', leyenda: 'Un modelo de lenguaje trabaja con tokens, trozos de texto, y va prediciendo cuál es el siguiente, uno detrás de otro.' },
        tituloActividad: 'Pilla el error',
        introduccionActividad: 'Dos respuestas de una IA. Una tiene un error muy convincente. ¿Cuál?'
      },
      {
        numero: 8, etapa: 2, insignia: 'Escudo digital',
        titulo: 'Datos, huella digital y deepfakes',
        resumen: 'Qué se comparte, qué depende y qué ni de coña.',
        icono: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect x="14" y="28" width="36" height="28" rx="6" fill="#FFD23F" stroke="#17267A" stroke-width="3"/><path d="M22 28v-8a10 10 0 0 1 20 0v8" fill="none" stroke="#17267A" stroke-width="3"/><circle cx="32" cy="42" r="4" fill="#17267A"/></svg>',
        explicacion: `
          <h3>Tus datos valen (mucho)</h3>
          <ul class="reglas-oro">
            <li><strong>Datos personales</strong>Nombre completo, ubicación, contraseñas, fotos y documentos. Lo que escribes en un chatbot (robot de conversación) puede guardarse y, según el servicio, usarse para entrenarlo.</li>
            <li><strong>Phishing</strong>Mensajes que se hacen pasar por una empresa o una persona para robarte contraseñas o datos. Suelen traer prisa o amenazas y un enlace raro. No pinches: pregunta a un adulto y entra tú por la web oficial.</li>
            <li><strong>Huella digital</strong>Lo que subes puede copiarse y quedarse años. Antes de publicar, piensa si te daría igual que lo viera cualquiera, incluso dentro de un tiempo.</li>
            <li><strong>Los datos de los demás también cuentan</strong>No subas fotos ni audios de otras personas sin su permiso. Crear o difundir un deepfake (vídeo o audio falso creado con IA) de alguien hace mucho daño y puede tener consecuencias legales.</li>
          </ul>
          <p class="caja-aviso" style="margin-top:0.9rem;">Dato útil: según la ley de protección de datos en España, a partir de los 14 años puedes dar tu propio consentimiento para el uso de tus datos. Por debajo de esa edad hace falta el de tu familia o tutores.</p>`,
        imagen: { ruta: 'imagenes/mision8-phishing.png', texto: 'Un mensaje de móvil que dice «¡URGENTE! Tu cuenta se bloquea hoy» y pide la contraseña en un enlace raro, con tres señales marcadas: prisa, enlace raro y petición de datos.', docente: 'Un mensaje de móvil de phishing con sus señales de alerta marcadas.', leyenda: 'Un mensaje de phishing: prisa, un enlace raro y una petición de tus datos. Si ves estas señales, no pinches.' },
        tituloActividad: 'El semáforo de los datos',
        introduccionActividad: 'Verde, ámbar o rojo: decide qué haces con cada dato.'
      },
      {
        numero: 9, etapa: 3, insignia: 'Detective de sesgos',
        titulo: 'Sesgos: cuando los datos no representan a todos',
        resumen: 'Entrena un asistente de voz y descubre por qué falla con algunas personas.',
        icono: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><path d="M32 8v44M20 54h24M10 20h44" stroke="#17267A" stroke-width="4" stroke-linecap="round"/><path d="M14 20L5 34M14 20l9 14M50 20l-9 14M50 20l9 14" stroke="#17267A" stroke-width="3" stroke-linecap="round"/><path d="M4 34a10 10 0 0 0 20 0z" fill="#FFD23F" stroke="#17267A" stroke-width="3" stroke-linejoin="round"/><path d="M40 34a10 10 0 0 0 20 0z" fill="#B8FF3C" stroke="#17267A" stroke-width="3" stroke-linejoin="round"/></svg>',
        explicacion: `
          <h3>Una IA solo sabe lo que hay en sus datos</h3>
          <p>Si los datos con los que se entrena no representan a todo el mundo, la IA falla con quien no aparece. Eso es un <strong>sesgo (error sistemático e injusto en los resultados)</strong>.</p>
          <p>Hay casos reales documentados: sistemas de reconocimiento facial con más errores en ciertos grupos, asistentes de voz que entienden peor algunos acentos y una herramienta de selección de currículums que perjudicaba a las mujeres.</p>
          <p class="caja-aviso">El sesgo no aparece por arte de magia: viene de los datos y de las decisiones de las personas que crean el sistema.</p>`,
        tituloActividad: 'El asistente de voz',
        introduccionActividad: 'Elige con qué datos entrenar un asistente de voz y comprueba si entiende a 4 personas distintas. Prueba las tres opciones.'
      },
      {
        numero: 10, etapa: 3, insignia: 'Navegante de IA',
        titulo: 'Mapa de las IA: qué herramienta para qué',
        resumen: 'Conoce las IA principales y para qué se usa cada una.',
        teoriaAbierta: true,
        etiquetaTeoria: '🧭 Guía de herramientas',
        icono: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><circle cx="32" cy="32" r="22" fill="#fff" stroke="#17267A" stroke-width="3"/><path d="M42 22L36 36 22 42l6-14z" fill="#FFD23F" stroke="#17267A" stroke-width="3" stroke-linejoin="round"/></svg>',
        explicacion: `
          <h3>No hay una IA que sea la mejor para todo</h3>
          <p>Cada herramienta destaca en algo distinto. Elige una categoría y descubre las más conocidas.</p>
          <p>La mayoría usan <strong>IA generativa</strong>: crean contenido nuevo (texto, imágenes, audio, vídeo o código) a partir de lo que han aprendido.</p>
          <div id="zona-mapa-ia"></div>`,
        tituloActividad: '¿Qué herramienta usarías?',
        introduccionActividad: 'Cada tarea necesita un tipo de herramienta distinto. Elige el más adecuado.'
      },
      {
        numero: 11, etapa: 3, insignia: 'Ojo clínico',
        titulo: 'La IA en tu día a día',
        resumen: 'Distingue qué usa IA y qué sigue reglas fijas.',
        icono: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect x="17" y="5" width="30" height="54" rx="8" fill="#fff" stroke="#17267A" stroke-width="3"/><circle cx="32" cy="27" r="10" fill="#FFD23F" stroke="#17267A" stroke-width="3"/><circle cx="28" cy="25" r="1.8" fill="#17267A"/><circle cx="36" cy="25" r="1.8" fill="#17267A"/><path d="M27 30q5 4 10 0" fill="none" stroke="#17267A" stroke-width="2.5" stroke-linecap="round"/><circle cx="32" cy="51" r="3" fill="#17267A"/></svg>',
        explicacion: `
          <h3>¿IA o reglas fijas?</h3>
          <p>Usas IA muchas veces sin darte cuenta. Pero no todo lo que hay en un móvil es IA. Tres pistas para distinguirlo:</p>
          <ul class="consejos-deteccion">
            <li>¿Aprende de datos o solo sigue una receta?</li>
            <li>¿Se las apaña con casos nuevos que nadie le programó?</li>
            <li>¿Mejora o cambia según cómo lo usas?</li>
          </ul>
          <p>Esa «receta» es un <strong>algoritmo</strong>: una lista de pasos ordenados para resolver un problema. En un programa con reglas fijas, una persona escribe todos los pasos; en una IA, el sistema aprende parte de ellos a partir de datos.</p>
          <p class="caja-aviso">Los sistemas de recomendación te enseñan lo que es probable que te guste, y eso puede encerrarte en un filtro burbuja: ves cada vez más de lo mismo.</p>`,
        tituloActividad: 'Cazador de IA',
        introduccionActividad: 'Lee cada situación y decide si usa IA o si solo sigue reglas fijas.'
      },
      {
        numero: 12, etapa: 3, insignia: 'Decisión top',
        titulo: 'Yo decido: uso responsable de la IA',
        resumen: 'Cuatro situaciones reales y una decisión.',
        icono: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><path d="M32 58V34M32 34L14 16M32 34l18-18" fill="none" stroke="#17267A" stroke-width="5" stroke-linecap="round"/><circle cx="13" cy="13" r="8" fill="#B8FF3C" stroke="#17267A" stroke-width="3"/><circle cx="51" cy="13" r="8" fill="#FFD23F" stroke="#17267A" stroke-width="3"/></svg>',
        explicacion: `
          <h3>La IA ayuda, pero decides tú</h3>
          <p>Una IA es una herramienta, como una calculadora. Tú decides cuándo usarla y cómo. Antes de usarla, hazte tres preguntas:</p>
          <ul class="reglas-oro">
            <li><strong>¿Estoy aprendiendo?</strong>Que te dé ideas está bien. Que haga el trabajo por ti, no.</li>
            <li><strong>¿Estoy protegiendo mis datos?</strong>Nombre completo, centro de estudios, dirección y fotos se quedan contigo.</li>
            <li><strong>¿He comprobado lo que dice?</strong>Puede equivocarse con mucha seguridad. Contrástalo en otra fuente.</li>
          </ul>`,
        tituloActividad: '¿Qué haces tú?',
        introduccionActividad: ''
      },
      {
        numero: 13, etapa: 4, insignia: 'Ojo de halcón',
        titulo: 'Atrapa el deepfake',
        resumen: 'Encuentra los fallos típicos de las imágenes creadas con IA.',
        icono: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect x="6" y="10" width="42" height="34" rx="5" fill="#fff" stroke="#17267A" stroke-width="3"/><path d="M10 40l12-14 9 10 5-6 8 10z" fill="#B8FF3C" stroke="#17267A" stroke-width="2" stroke-linejoin="round"/><circle cx="38" cy="22" r="4" fill="#FFD23F"/><circle cx="44" cy="44" r="10" fill="#fff" stroke="#17267A" stroke-width="3"/><path d="M52 52l8 8" stroke="#17267A" stroke-width="5" stroke-linecap="round"/></svg>',
        explicacion: `
          <h3>Los detalles delatan… a veces</h3>
          <p>Las imágenes creadas con IA suelen fallar en las manos, el texto, los accesorios, las sombras y los objetos. Pero ojo: cada vez fallan menos. Hoy hay deepfakes (imágenes o vídeos falsos creados con IA) casi perfectos, así que mirar los detalles no basta.</p>
          <h4>Fíjate en…</h4>
          <ul class="consejos-deteccion">
            <li>Manos y dedos: ¿cuántos hay?</li>
            <li>Texto y números: ¿se pueden leer o son garabatos?</li>
            <li>Objetos que deberían ser iguales o simétricos: pendientes, gafas…</li>
            <li>Sombras y reflejos: ¿todos apuntan hacia el mismo lado?</li>
          </ul>
          <p class="caja-aviso">Lo más fiable no es la imagen, sino su origen: quién la publica, cuándo y si fuentes fiables lo confirman.</p>`,
        tituloActividad: 'Caza de errores',
        introduccionActividad: 'Toca las zonas que te parezcan sospechosas. Encuentra todos los errores de cada escena.'
      },
      {
        numero: 14, etapa: 4, insignia: 'Maestro del duelo',
        titulo: 'Duelo de prompts',
        resumen: 'Dos instrucciones, una gana. ¿Sabes cuál?',
        icono: '<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect x="4" y="10" width="34" height="24" rx="7" fill="#fff" stroke="#17267A" stroke-width="3"/><rect x="26" y="30" width="34" height="24" rx="7" fill="#FFD23F" stroke="#17267A" stroke-width="3"/><text x="32" y="38" text-anchor="middle" font-size="15" font-weight="700" fill="#17267A">VS</text></svg>',
        explicacion: `
          <h3>Un buen prompt (instrucción) es concreto</h3>
          <p>Dos instrucciones pueden pedir lo mismo y dar resultados muy distintos. Las mejores suelen tener:</p>
          <ul class="consejos-deteccion">
            <li><strong>Contexto:</strong> para qué y para quién es.</li>
            <li><strong>Tarea clara:</strong> qué quieres exactamente.</li>
            <li><strong>Formato:</strong> lista, esquema, número de frases…</li>
            <li><strong>Límites:</strong> qué no quieres, o que te lo explique en vez de hacerlo todo.</li>
          </ul>`,
        tituloActividad: '¿Qué prompt gana?',
        introduccionActividad: 'Para cada tarea hay dos instrucciones. Elige la que daría mejor resultado.'
      }
    ];

    /* ---------------- Datos de las actividades ---------------- */

    // Misión 1: tarjetas de entrenamiento (primaria)
    const listaTarjetasEntrenamiento = [
      { dibujo: '🐱', nombre: 'Gato', categoria: 'animal',
        explicacion: 'Correcto. Un gato es un animal. Byte ya sabe que los seres vivos como él van en «animales».',
        pista: 'Piensa: ¿es un ser vivo o un objeto que tiramos?' },
      { dibujo: '🍾', nombre: 'Botella de vidrio vacía', categoria: 'residuo',
        explicacion: 'Bien. Una botella de vidrio vacía es un residuo para reciclar (va al contenedor verde).',
        pista: 'Piensa: ¿es un ser vivo o un objeto que tiramos?' },
      { dibujo: '🦜', nombre: 'Loro', categoria: 'animal',
        explicacion: 'Exacto. Un loro es un ave, o sea, un animal. Tiene plumas y puede aprender palabras.',
        pista: 'Piensa: ¿tiene vida o es un objeto?' },
      { dibujo: '📰', nombre: 'Periódico viejo', categoria: 'residuo',
        explicacion: 'Muy bien. El papel y el cartón se reciclan (contenedor azul).',
        pista: 'Piensa: ¿es un ser vivo o algo que podemos reciclar?' },
      { dibujo: '🐢', nombre: 'Tortuga', categoria: 'animal',
        explicacion: 'Genial. Una tortuga es un animal. Aunque vaya despacio, es un ser vivo.',
        pista: 'Piensa: ¿respira y se mueve por sí sola?' },
      { dibujo: '🥤', nombre: 'Envase de plástico', categoria: 'residuo',
        explicacion: 'Perfecto. Los envases de plástico, latas y briks se reciclan (contenedor amarillo).',
        pista: 'Piensa: ¿es un ser vivo o un envase que se tira?' }
    ];
    const opcionesEntrenamiento = [
      { valor: 'animal', texto: '🐾 Es un animal', clase: 'boton-acento' },
      { valor: 'residuo', texto: '♻️ Es un residuo para reciclar', clase: 'boton' }
    ];

    // Misión 2: pistas para construir el prompt (primaria)
    const listaPersonajes = [
      { id: 'gato', etiqueta: '🐱 Gato astronauta', texto: 'Un gato astronauta', dibujo: '🐱', extra: '🚀',
        pista: 'un animal con bigotes y orejas puntiagudas, más un traje espacial con casco' },
      { id: 'dragon', etiqueta: '🐲 Dragón cocinero', texto: 'Un dragón cocinero', dibujo: '🐲', extra: '🍳',
        pista: 'una criatura con alas y escamas, más gorro de cocina y sartenes' },
      { id: 'robot', etiqueta: '🤖 Robot jardinero', texto: 'Un robot jardinero', dibujo: '🤖', extra: '🌻',
        pista: 'una máquina de metal con ojos luminosos, más plantas y herramientas' },
      { id: 'pulpo', etiqueta: '🐙 Pulpo músico', texto: 'Un pulpo músico', dibujo: '🐙', extra: '🎸',
        pista: 'un animal marino con ocho brazos, más instrumentos musicales' }
    ];
    const listaAcciones = [
      { id: 'libro', etiqueta: '📖 Leyendo un libro', texto: 'leyendo un libro', dibujo: '📖',
        pista: 'una postura tranquila, sentado y con un libro abierto' },
      { id: 'lluvia', etiqueta: '🌧️ Bailando bajo la lluvia', texto: 'bailando bajo la lluvia', dibujo: '🌧️',
        pista: 'movimientos de baile con gotas de agua cayendo alrededor' },
      { id: 'bici', etiqueta: '🚲 En bicicleta', texto: 'montando en bicicleta', dibujo: '🚲',
        pista: 'dos ruedas, un manillar y mucho movimiento hacia delante' },
      { id: 'estrellas', etiqueta: '🌟 Mirando las estrellas', texto: 'mirando las estrellas', dibujo: '🌟',
        pista: 'la cabeza hacia arriba y un cielo lleno de puntitos brillantes' }
    ];
    const listaEstilos = [
      { id: 'animado', etiqueta: '🖍️ Dibujo animado', texto: 'dibujo animado', clase: 'estilo-animado',
        pista: 'líneas gruesas, colores planos y brillantes, formas redondeadas' },
      { id: 'acuarela', etiqueta: '🌈 Acuarela mágica', texto: 'acuarela mágica', clase: 'estilo-acuarela',
        pista: 'colores suaves que se mezclan como pintura con agua, con un brillo de magia' },
      { id: 'comic', etiqueta: '💥 Cómic de superhéroes', texto: 'cómic de superhéroes', clase: 'estilo-comic',
        pista: 'puntitos de imprenta, contornos marcados y mucha acción' }
    ];

    // Misión 3: rondas del detector de inventos (primaria). «correcta» = la frase inventada
    const listaRondasInvento = [
      {
        titulo: 'Tema: animales',
        opciones: [
          { texto: 'Los delfines duermen con los dos ojos cerrados y todo el cerebro apagado, igual que las personas.', correcta: true },
          { texto: 'Los pulpos tienen tres corazones.', correcta: false }
        ],
        explicacion: 'La inventada es la de los delfines. Si se durmieran del todo, dejarían de respirar, porque tienen que subir a coger aire. Por eso duermen «por mitades»: descansa una mitad del cerebro y la otra sigue despierta. Lo de los pulpos sí es verdad.'
      },
      {
        titulo: 'Tema: geografía de España',
        opciones: [
          { texto: 'El Teide, en Tenerife, es la montaña más alta de España.', correcta: false },
          { texto: 'El río Ebro desemboca en el océano Atlántico, cerca de Cádiz.', correcta: true }
        ],
        explicacion: 'La inventada es la del Ebro. Desemboca en el mar Mediterráneo, en un delta enorme en la provincia de Tarragona. La frase sonaba muy segura y hasta daba un lugar concreto, pero era falsa. El Teide sí es la montaña más alta de España.'
      },
      {
        titulo: 'Tema: libros',
        opciones: [
          { texto: 'Cervantes escribió la segunda parte de Don Quijote en 1615 y la dedicó a un noble de su época.', correcta: false },
          { texto: 'Cervantes escribió un tercer libro de Don Quijote titulado «Los viajes de Sancho por la Luna».', correcta: true }
        ],
        explicacion: 'La inventada es la del libro de la Luna: ese libro no existe. A las IA se les da muy bien inventar títulos, autores y fechas que suenan reales. Si una IA te cita un libro, búscalo en una biblioteca o en una enciclopedia.'
      }
    ];

    // Misión 4: tarjetas del semáforo de la privacidad (primaria, 2 colores)
    const listaTarjetasPrivacidadPrimaria = [
      { dibujo: '🎨', nombre: 'Tu color favorito', categoria: 'verde',
        explicacion: 'Verde. Tu color favorito no te identifica ni te pone en peligro. Es seguro compartirlo.',
        pista: 'Pregúntate: ¿alguien podría encontrarme o hacerme daño con este dato?' },
      { dibujo: '🏠', nombre: 'La dirección de tu casa', categoria: 'rojo',
        explicacion: 'Rojo. Con tu dirección alguien podría saber dónde vives. Nunca se la des a una IA ni a desconocidos.',
        pista: 'Pregúntate: ¿alguien podría encontrarme con este dato?' },
      { dibujo: '🔑', nombre: 'Tu contraseña', categoria: 'rojo',
        explicacion: 'Rojo. Tu contraseña es como la llave de tu casa: no se comparte con nadie, salvo con tus padres o tutores.',
        pista: 'Pregúntate: ¿esto abre algo que es solo mío?' },
      { dibujo: '✏️', nombre: 'Una idea para una redacción', categoria: 'verde',
        explicacion: 'Verde. Contarle tu idea a una IA es seguro. Eso sí: úsala para inspirarte y escribe tú el texto, así aprendes.',
        pista: 'Pregúntate: ¿incluye datos personales?' },
      { dibujo: '🏫', nombre: 'El nombre de tu colegio y tu clase', categoria: 'rojo',
        explicacion: 'Rojo. Con el colegio y la clase, alguien podría saber dónde estás cada día. Es un dato privado.',
        pista: 'Pregúntate: ¿dice dónde estás o dónde vives?' },
      { dibujo: '🪐', nombre: 'Una pregunta sobre los planetas', categoria: 'verde',
        explicacion: 'Verde. Las preguntas de curiosidad sobre ciencia son un buen uso de la IA. Y luego puedes comprobar la respuesta.',
        pista: 'Pregúntate: ¿tiene algo personal?' },
      { dibujo: '📸', nombre: 'Una foto tuya en pijama', categoria: 'rojo',
        explicacion: 'Rojo. Tus fotos son privadas. Una imagen puede copiarse, cambiarse o usarse para crear un deepfake (vídeo falso creado con IA).',
        pista: 'Pregúntate: ¿saldrías así en la puerta del colegio?' },
      { dibujo: '🍕', nombre: 'Tu comida preferida', categoria: 'verde',
        explicacion: 'Verde. Decir que te gusta la pizza no revela nada peligroso. Es seguro.',
        pista: 'Pregúntate: ¿es un dato que ponga en peligro tu seguridad?' }
    ];
    const opcionesPrivacidadPrimaria = [
      { valor: 'verde', texto: '🟢 Seguro para compartir', clase: 'boton-menta' },
      { valor: 'rojo', texto: '🔴 Privado y peligroso', clase: 'boton-rojo' }
    ];

    // Misión 5: mensajes para entrenar el filtro de spam
    const listaMensajesSpam = [
      { dibujo: '✉️', nombre: '«¡Enhorabuena! Has ganado un móvil. Pulsa aquí en las próximas 24 horas para reclamarlo.»', categoria: 'spam',
        explicacion: 'Spam. Tres pistas clásicas: premio que no esperabas, prisa y un enlace para pulsar. Son las características (features) que el modelo aprende a buscar.',
        pista: 'Fíjate en si hay premio, prisa o un enlace raro.' },
      { dibujo: '✉️', nombre: '«Mañana la excursión sale a las 8:30. Traed bocadillo y la autorización firmada.»', categoria: 'normal',
        explicacion: 'Mensaje normal. Es concreto, útil y viene de alguien conocido. No hay premios ni prisas raras.',
        pista: 'Fíjate en si es concreto y viene de alguien que conoces.' },
      { dibujo: '✉️', nombre: '«Tu cuenta será bloqueada. Confirma tu contraseña en este enlace ahora mismo.»', categoria: 'spam',
        explicacion: 'Spam, y además phishing (suplantación para robarte datos). Pide tu contraseña con prisa y amenaza. Ninguna empresa seria te la pide así.',
        pista: 'Fíjate en si te pide datos con prisa o con una amenaza.' },
      { dibujo: '✉️', nombre: '«Te paso los apuntes de Mates de la semana pasada. Échales un ojo antes del examen.»', categoria: 'normal',
        explicacion: 'Mensaje normal. Es una conversación cotidiana, sin enlaces raros ni peticiones de datos.',
        pista: 'Fíjate en si hay algo raro: enlaces, premios o prisa.' },
      { dibujo: '✉️', nombre: '«GRATIS!!! Seguidores ilimitados para tu cuenta sin hacer nada.»', categoria: 'spam',
        explicacion: 'Spam. Promesa demasiado buena para ser verdad: «gratis» y «sin hacer nada». Es una señal muy clásica.',
        pista: 'Si suena demasiado bueno para ser verdad, probablemente no lo es.' },
      { dibujo: '✉️', nombre: '«Recordatorio: mañana tienes cita con el dentista a las 17:00.»', categoria: 'normal',
        explicacion: 'Mensaje normal. Es un aviso útil y concreto, sin premios ni peticiones sospechosas.',
        pista: 'Fíjate en si pide algo raro o solo informa.' }
    ];
    const opcionesSpam = [
      { valor: 'spam', texto: '🚫 Spam o fraude', clase: 'boton-rojo' },
      { valor: 'normal', texto: '✅ Mensaje normal', clase: 'boton' }
    ];

    // Misión 6: ingredientes del prompt (secundaria). La tarea es siempre la misma: explicar la fotosíntesis
    const listaRoles = [
      { id: 'profesor', etiqueta: 'Profe de ciencias', texto: 'Actúa como una persona experta en ciencias y muy paciente',
        inicio: 'Vamos paso a paso.',
        cierre: '¿Quieres que te ponga un ejercicio para comprobar si lo has entendido?',
        pista: 'tono tranquilo y didáctico, con una pregunta final' },
      { id: 'divulgador', etiqueta: 'Youtuber de ciencia', texto: 'Actúa como un youtuber de divulgación científica',
        inicio: 'Muy buenas. Hoy hablamos de plantas, y tiene más miga de la que parece.',
        cierre: 'Y hasta aquí el vídeo de hoy. Nos vemos en el siguiente.',
        pista: 'tono cercano y con gancho, al estilo de un vídeo' },
      { id: 'periodista', etiqueta: 'Periodista', texto: 'Actúa como un periodista científico',
        inicio: 'TITULAR: Las plantas, las grandes fábricas de oxígeno del planeta.',
        cierre: 'Nota: conviene contrastar estos datos con un libro de texto.',
        pista: 'tono informativo, con titular y nota final' }
    ];
    const listaNiveles = [
      { id: 'basico', etiqueta: 'Para 8 años', texto: 'para alguien de 8 años',
        frases: ['Las plantas fabrican su propia comida usando la luz del sol.',
                 'Para ello cogen agua por las raíces y aire por las hojas.',
                 'Con eso hacen azúcar para crecer y sueltan oxígeno, el aire que respiramos.'],
        pista: 'palabras sencillas y comparaciones fáciles' },
      { id: 'medio', etiqueta: 'Para 1.º de ESO', texto: 'para alumnado de 1.º de ESO',
        frases: ['La fotosíntesis es el proceso por el que las plantas transforman energía de la luz en energía química.',
                 'Ocurre en los cloroplastos, donde la clorofila (el pigmento verde) absorbe la luz.',
                 'Entran dióxido de carbono y agua; salen glucosa y oxígeno.'],
        pista: 'vocabulario de clase y datos del proceso' },
      { id: 'avanzado', etiqueta: 'Nivel Bachillerato', texto: 'con nivel de Bachillerato',
        frases: ['La fotosíntesis convierte energía luminosa en energía química en dos fases: la luminosa, en los tilacoides, y el ciclo de Calvin, en el estroma.',
                 'La fase luminosa produce ATP y NADPH y libera oxígeno; el ciclo de Calvin usa esa energía para fijar CO₂ y formar glucosa.',
                 'Ecuación global: 6 CO₂ + 6 H₂O + luz → C₆H₁₂O₆ + 6 O₂.'],
        pista: 'términos técnicos y la ecuación completa' }
    ];
    const listaFormatos = [
      { id: 'frases', etiqueta: 'Resumen en 3 frases', texto: 'Resúmelo en 3 frases',
        pista: 'un párrafo corto de tres frases' },
      { id: 'lista', etiqueta: 'Lista de puntos', texto: 'Dámelo en una lista de puntos',
        pista: 'puntos separados, fáciles de repasar' },
      { id: 'esquema', etiqueta: 'Esquema', texto: 'Organízalo como un esquema con idea clave, cómo funciona y resultado',
        pista: 'tres bloques con título' }
    ];

    // Misión 7: bulos y datos inventados (secundaria). «correcta» = la frase falsa
    const listaRondasBulos = [
      {
        titulo: 'Historia',
        opciones: [
          { texto: 'Napoleón Bonaparte era muy bajito: medía apenas 1,50 m.', correcta: true },
          { texto: 'La Revolución Francesa comenzó en 1789.', correcta: false }
        ],
        explicacion: 'La falsa es la de Napoleón. Medía unos 1,68 o 1,70 m, algo más que la media de su época. El mito viene de que su altura se anotó en pulgadas francesas (más largas que las inglesas) y de las caricaturas británicas. Como se repite tantísimo, una IA también lo repite. La Revolución Francesa sí empezó en 1789.'
      },
      {
        titulo: 'Ciencia',
        opciones: [
          { texto: 'El cerebro consume aproximadamente el 20 % de la energía del cuerpo en reposo.', correcta: false },
          { texto: 'Las personas usamos solo el 10 % del cerebro; el resto está sin activar.', correcta: true }
        ],
        explicacion: 'La falsa es la del 10 %. Es un mito: usamos todo el cerebro, aunque no todas las zonas a la vez. Si el 90 % no sirviera, dañarlo no tendría efectos, y sí los tiene. El dato de la energía sí es correcto.'
      },
      {
        titulo: 'Literatura',
        opciones: [
          { texto: 'Gabriel García Márquez escribió una novela titulada «El último algoritmo», publicada en 1995.', correcta: true },
          { texto: 'Gabriel García Márquez ganó el Premio Nobel de Literatura en 1982.', correcta: false }
        ],
        explicacion: 'La falsa es la de la novela: no existe. Las IA pueden inventar títulos, años y hasta citas que suenan perfectas. Si una IA te da una referencia, búscala. El Nobel de 1982 sí es real.'
      }
    ];

    // Misión 8: semáforo de datos (secundaria, 3 opciones)
    const listaTarjetasPrivacidadSecundaria = [
      { dibujo: '🎧', nombre: 'Tu canción favorita', categoria: 'verde',
        explicacion: 'Verde. Un gusto general no te identifica ni te pone en riesgo.',
        pista: 'Pregúntate: ¿este dato permite encontrarme o perjudicarme?' },
      { dibujo: '🔑', nombre: 'La contraseña de tu cuenta', categoria: 'rojo',
        explicacion: 'Rojo. Es la llave de tu cuenta. No se comparte con una IA ni con amigos; solo con tu familia si hace falta.',
        pista: 'Pregúntate: ¿esto da acceso a algo mío?' },
      { dibujo: '💡', nombre: 'Una idea para un trabajo de clase', categoria: 'verde',
        explicacion: 'Verde. Pedir ideas es un buen uso. Eso sí: el trabajo final tiene que ser tuyo.',
        pista: 'Pregúntate: ¿incluye datos personales?' },
      { dibujo: '🙋', nombre: 'Tu nombre de pila', categoria: 'ambar',
        explicacion: 'Ámbar. Depende: en una app de confianza no pasa nada, pero nombre + centro de estudios + ciudad ya te identifican.',
        pista: 'Pregúntate: ¿se combina con otros datos que me identifiquen?' },
      { dibujo: '📸', nombre: 'Una foto de un compañero sin preguntarle', categoria: 'rojo',
        explicacion: 'Rojo. Su imagen es suya: necesitas su permiso. Además, una foto puede copiarse o usarse para crear un deepfake (vídeo falso creado con IA).',
        pista: 'Pregúntate: ¿esa persona ha dado permiso?' },
      { dibujo: '💬', nombre: 'La captura de un chat privado de tu grupo de amigos', categoria: 'ambar',
        explicacion: 'Ámbar. Depende: contiene mensajes de otras personas. Solo si tienes su permiso y quitas nombres y datos identificables.',
        pista: 'Pregúntate: ¿han dado permiso las otras personas del chat?' },
      { dibujo: '🪪', nombre: 'Una foto de tu DNI', categoria: 'rojo',
        explicacion: 'Rojo. Es un documento oficial: con él se pueden hacer fraudes y suplantar tu identidad.',
        pista: 'Pregúntate: ¿con esto podría alguien hacerse pasar por mí?' },
      { dibujo: '🧠', nombre: 'Una pregunta sobre cómo funcionan los agujeros negros', categoria: 'verde',
        explicacion: 'Verde. Las preguntas de curiosidad son un uso perfecto. Luego, contrasta la respuesta.',
        pista: 'Pregúntate: ¿hay algo personal en la pregunta?' }
    ];
    const opcionesPrivacidadSecundaria = [
      { valor: 'verde', texto: '🟢 Se puede compartir', clase: 'boton-menta' },
      { valor: 'ambar', texto: '🟠 Depende, lo pienso', clase: 'boton-ambar' },
      { valor: 'rojo', texto: '🔴 Privado, no lo comparto', clase: 'boton-rojo' }
    ];

    // Misión 9: asistente de voz (sesgos)
    const listaHablantesPrueba = [
      { dibujo: '🧑', nombre: 'Adulto de Madrid' },
      { dibujo: '👩', nombre: 'Mujer de Galicia' },
      { dibujo: '🧒', nombre: 'Chico de 12 años' },
      { dibujo: '👨', nombre: 'Hombre de Buenos Aires' }
    ];
    // «respuestas» indica si el sistema entiende a cada una de las 4 personas de la prueba
    const listaConjuntosEntrenamiento = [
      { id: 'una-ciudad', dibujo: '🏙️', titulo: '200 horas de audios, todos de adultos de una misma ciudad',
        respuestas: [true, false, false, false],
        explicacion: 'El sistema solo ha oído un tipo de voz, así que le cuesta entender al resto. Eso es un sesgo (error sistemático e injusto en los resultados): los datos de entrenamiento no representaban a todos.' },
      { id: 'pocos', dibujo: '🎙️', titulo: 'Solo 20 audios variados',
        respuestas: [true, false, true, false],
        explicacion: 'Con pocos audios no ha aprendido suficiente variedad y acierta a ratos. Pocos datos suelen significar malos resultados.' },
      { id: 'variados', dibujo: '🌍', titulo: '200 horas de audios de gente de distintas regiones, edades y voces',
        respuestas: [true, true, true, true],
        explicacion: 'Con muchos datos y de voces muy distintas, el sistema entiende a todo el mundo. Datos variados, resultados más justos.' }
    ];
    const listaOpcionesSesgo = [
      { texto: 'Entrenarla solo con los datos más fáciles de conseguir.', correcta: false,
        comentario: 'Lo más fácil de conseguir suele ser lo más repetido, y así se queda fuera quien es distinto. Justo lo que pasó con la primera opción.' },
      { texto: 'Entrenarla con datos variados que representen a todos los grupos de personas que la van a usar.', correcta: true,
        comentario: 'Eso es. Cuanto más variados y representativos sean los datos, menos se equivoca con quien es distinto.' },
      { texto: 'Usar pocos datos para que aprenda más rápido.', correcta: false,
        comentario: 'Con pocos datos le faltan pistas, como en la prueba de los 20 audios: acierta a ratos y se confunde.' }
    ];

    // Misión 10: mapa de las IA (información) y rondas de elección
    const listaCategoriasIA = [
      { id: 'conversar', nombre: 'Conversar y escribir', icono: '💬' },
      { id: 'codigo', nombre: 'Código', icono: '👨‍💻' },
      { id: 'imagenes', nombre: 'Imágenes', icono: '🎨' },
      { id: 'video', nombre: 'Vídeo', icono: '🎬' },
      { id: 'audio', nombre: 'Voz y música', icono: '🎵' },
      { id: 'estudio', nombre: 'Buscar y estudiar', icono: '📚' }
    ];

    const listaHerramientasIA = [
      { categoria: 'conversar', nombre: 'ChatGPT', alias: ['chatgpt', 'chat gpt', 'gpt', 'openai'], empresa: 'OpenAI',
        sirve: 'Es el asistente más versátil: explicar, redactar, resumir, dar ideas, y también crear imágenes y hablar por voz.',
        ojo: 'Puede inventarse datos con mucha seguridad. Pide fuentes y compruébalas.',
        edad: 'Mínimo 13 años, con permiso de la familia hasta los 18.' },
      { categoria: 'conversar', nombre: 'Gemini', alias: ['gemini'], empresa: 'Google',
        sirve: 'Va integrado en el mundo Google (buscador, Gmail, Docs, Android) y maneja texto, imágenes y más.',
        ojo: 'Si tiene acceso a tus cosas de Google, cuida qué permisos le das.',
        edad: 'Mínimo 13 años (en España, 14 para tener tu propia cuenta de Google). Las cuentas para menores cambian según el país.' },
      { categoria: 'conversar', nombre: 'Claude', alias: ['claude', 'anthropic'], empresa: 'Anthropic',
        sirve: 'Se usa mucho para escribir con cuidado, analizar documentos largos y programar.',
        ojo: 'Como todas, puede equivocarse: contrasta lo importante.',
        edad: 'Solo para mayores de 18 años. Si eres menor, no puedes crear cuenta.' },
      { categoria: 'conversar', nombre: 'Microsoft Copilot', alias: ['copilot', 'microsoft copilot'], empresa: 'Microsoft',
        sirve: 'Va dentro de Windows, Edge y Office: útil para trabajar con documentos, hojas de cálculo y presentaciones.',
        ojo: 'Muchas funciones están pensadas para trabajo y de pago.',
        edad: 'Mínimo 13 años; según el país la edad puede ser mayor.' },
      { categoria: 'conversar', nombre: 'Otras que verás por ahí', empresa: 'Meta, X, DeepSeek, Mistral…',
        sirve: 'Meta AI, Grok (dentro de la red social X), DeepSeek o Le Chat (de Mistral, una empresa europea) funcionan de forma parecida.',
        ojo: 'Cada una tiene sus normas y su forma de tratar tus datos: léelas con un adulto.',
        edad: 'La mayoría pide 13 años o más. Compruébalo siempre en sus condiciones.' },

      { categoria: 'codigo', nombre: 'GitHub Copilot', alias: ['github copilot', 'github'], empresa: 'GitHub (Microsoft)',
        sirve: 'Te sugiere código mientras programas, dentro del editor.',
        ojo: 'Sugiere código que parece correcto y puede tener errores. Hay que probarlo.',
        edad: 'Pensada para personas que ya programan. Pregunta a tu docente si hay opciones educativas.' },
      { categoria: 'codigo', nombre: 'Cursor y Claude Code', alias: ['cursor', 'claude code'], empresa: 'Cursor y Anthropic',
        sirve: 'Herramientas que pueden trabajar sobre un proyecto entero, no solo sobre un trozo de código.',
        ojo: 'Si les dejas hacerlo todo, no aprendes. Úsalas para que te expliquen el código.',
        edad: 'Están pensadas para personas adultas que programan.' },
      { categoria: 'codigo', nombre: 'Asistentes de chat', empresa: 'ChatGPT, Gemini, Claude…',
        sirve: 'También sirven para entender un error, explicarte un trozo de código o proponer ideas.',
        ojo: 'Pídeles que te lo expliquen paso a paso en vez de que lo hagan todo por ti.',
        edad: 'Las mismas normas de edad de cada asistente.' },

      { categoria: 'imagenes', nombre: 'Imágenes dentro de ChatGPT y Gemini', empresa: 'OpenAI y Google',
        sirve: 'Crear y editar imágenes escribiendo lo que quieres con tus propias palabras.',
        ojo: 'Se pueden crear imágenes falsas muy realistas. No uses la cara de otras personas.',
        edad: 'Las mismas normas de edad del asistente donde se usen.' },
      { categoria: 'imagenes', nombre: 'Midjourney', alias: ['midjourney'], empresa: 'Midjourney',
        sirve: 'Muy usada para ilustración y arte, con un acabado muy artístico.',
        ojo: 'Pregunta siempre si puedes usar el resultado en trabajos de clase.',
        edad: 'Consulta sus condiciones: suele estar pensada para personas adultas.' },
      { categoria: 'imagenes', nombre: 'Adobe Firefly', alias: ['firefly', 'adobe'], empresa: 'Adobe',
        sirve: 'Pensada para diseño, integrada con las herramientas de Adobe.',
        ojo: 'Como cualquier generador, puede crear imágenes que parecen reales y no lo son.',
        edad: 'Consulta sus condiciones de uso.' },

      { categoria: 'video', nombre: 'Veo y Sora', alias: ['veo', 'sora'], empresa: 'Google y OpenAI',
        sirve: 'Generan clips de vídeo cortos a partir de texto o de imágenes.',
        ojo: 'Es la puerta de entrada de los deepfakes (vídeos falsos creados con IA). Si algo parece demasiado perfecto, duda.',
        edad: 'Dependen de las normas del servicio donde se usen. Consúltalo con un adulto.' },
      { categoria: 'video', nombre: 'Runway y Kling', alias: ['runway', 'kling'], empresa: 'Runway y Kuaishou',
        sirve: 'Generan y editan vídeo con más control sobre la cámara y el movimiento.',
        ojo: 'Nunca uses con ellas la imagen o la voz de otra persona sin su permiso.',
        edad: 'Consulta sus condiciones: suelen estar pensadas para personas adultas.' },

      { categoria: 'audio', nombre: 'Suno', alias: ['suno'], empresa: 'Suno',
        sirve: 'Crea canciones a partir de una descripción escrita.',
        ojo: 'Sobre quién es el autor y los derechos de la música generada hay mucho debate: pregunta antes de publicarla.',
        edad: 'Consulta sus condiciones de uso.' },
      { categoria: 'audio', nombre: 'ElevenLabs', alias: ['elevenlabs', 'eleven labs'], empresa: 'ElevenLabs',
        sirve: 'Crea voces sintéticas muy realistas para leer textos o narrar vídeos.',
        ojo: 'Copiar la voz de una persona sin su permiso está mal y puede tener consecuencias.',
        edad: 'Consulta sus condiciones de uso.' },

      { categoria: 'estudio', nombre: 'Perplexity', alias: ['perplexity'], empresa: 'Perplexity',
        sirve: 'Es un buscador con IA que enlaza las fuentes de cada respuesta, para poder comprobarlas.',
        ojo: 'Que cite fuentes no significa que siempre acierte: abre los enlaces y léelos.',
        edad: 'Consulta sus condiciones de uso.' },
      { categoria: 'estudio', nombre: 'NotebookLM', alias: ['notebooklm', 'notebook lm'], empresa: 'Google',
        sirve: 'Estudia a partir de tus propios documentos: hace resúmenes y preguntas sobre tus apuntes.',
        ojo: 'Solo es tan buena como los apuntes que le des. Revisa que los resúmenes sean correctos.',
        edad: 'Va con una cuenta de Google: aplica sus normas de edad.' }
    ];

    const listaRondasHerramientas = [
      {
        titulo: 'Apuntes',
        historia: 'Tienes 40 páginas de apuntes y quieres un resumen y unas preguntas para estudiar.',
        opciones: [
          { texto: 'Un generador de imágenes.', correcta: false },
          { texto: 'Un asistente de texto o una herramienta de estudio que trabaje con tus documentos.', correcta: true },
          { texto: 'Un generador de música.', correcta: false }
        ],
        explicacion: 'Para resumir y preguntar sobre textos, lo mejor es un asistente de texto o una herramienta de estudio (como los asistentes de chat o NotebookLM). Eso sí: revisa que el resumen sea correcto.'
      },
      {
        titulo: 'Logo',
        historia: 'Necesitas un logo para el equipo de fútbol de tu clase.',
        opciones: [
          { texto: 'Un generador de imágenes.', correcta: true },
          { texto: 'Un asistente de código.', correcta: false },
          { texto: 'Un buscador con fuentes.', correcta: false }
        ],
        explicacion: 'Un generador de imágenes (el de ChatGPT o Gemini, Midjourney, Firefly…) crea imágenes desde una descripción. Revisa que no se parezca a un logo ya existente.'
      },
      {
        titulo: 'Fuentes',
        historia: 'Quieres saber de dónde sale un dato y poder abrir los enlaces de sus fuentes.',
        opciones: [
          { texto: 'Un generador de vídeo.', correcta: false },
          { texto: 'Un generador de imágenes.', correcta: false },
          { texto: 'Un buscador con IA que enlace las fuentes.', correcta: true }
        ],
        explicacion: 'Un buscador con IA que cita fuentes (como Perplexity) te deja comprobar de dónde sale cada dato. Pero abre los enlaces: citar una fuente no garantiza que acierte.'
      },
      {
        titulo: 'Error de código',
        historia: 'Tu programa de Python da un error y no sabes por qué.',
        opciones: [
          { texto: 'Un generador de voz.', correcta: false },
          { texto: 'Un asistente de chat o de código al que le pides que te explique el error.', correcta: true },
          { texto: 'Un generador de música.', correcta: false }
        ],
        explicacion: 'Un asistente de chat o de código te explica qué falla. Truco: pídele que te lo explique paso a paso, en vez de que lo arregle sin más. Así aprendes.'
      },
      {
        titulo: 'Canción',
        historia: 'Quieres crear una canción original para un vídeo de clase.',
        opciones: [
          { texto: 'Un generador de música con IA.', correcta: true },
          { texto: 'Un buscador con fuentes.', correcta: false },
          { texto: 'Un asistente de código.', correcta: false }
        ],
        explicacion: 'Un generador de música (como Suno) crea canciones desde una descripción. Antes de publicarla, pregunta qué se permite sobre los derechos y no pidas copiar a un artista concreto.'
      }
    ];

    // Misión 11: ¿IA o reglas fijas? (secundaria)
    const listaTarjetasVidaDiaria = [
      { dibujo: '📱', nombre: 'Desbloquear el móvil con la cara', categoria: 'ia',
        explicacion: 'Usa IA. Ha aprendido con muchísimas fotos a reconocer una cara, incluso si cambias de peinado o de gafas.',
        pista: 'Pregúntate: ¿alguien pudo escribir todas las reglas de una cara o aprendió con ejemplos?' },
      { dibujo: '🧮', nombre: 'Una calculadora científica', categoria: 'reglas',
        explicacion: 'Reglas fijas. Sigue reglas matemáticas exactas: con los mismos números da siempre el mismo resultado.',
        pista: 'Pregúntate: ¿hace siempre exactamente lo mismo, paso a paso?' },
      { dibujo: '🎬', nombre: 'Una app de vídeos cortos que te enseña justo lo que te engancha', categoria: 'ia',
        explicacion: 'Usa IA. Un sistema de recomendación aprende de lo que ves, repites o saltas. Cuidado con el filtro burbuja: te enseña cada vez más de lo mismo.',
        pista: 'Pregúntate: ¿cambia sus propuestas según lo que haces?' },
      { dibujo: '⏰', nombre: 'La alarma del móvil', categoria: 'reglas',
        explicacion: 'Reglas fijas. Cuando llega la hora que programaste, suena. No aprende nada.',
        pista: 'Pregúntate: ¿aprende algo o solo sigue la hora que le pones?' },
      { dibujo: '📧', nombre: 'El filtro que manda el correo basura a otra carpeta', categoria: 'ia',
        explicacion: 'Usa IA. Es justo lo que hiciste en la Misión 5: un modelo entrenado con muchos ejemplos de spam y de mensajes normales.',
        pista: 'Pregúntate: ¿puede detectar trucos nuevos que nadie le programó?' },
      { dibujo: '🎮', nombre: 'Un enemigo de videojuego que siempre sigue la misma ruta programada', categoria: 'reglas',
        explicacion: 'Reglas fijas. Si siempre hace el mismo recorrido, lo ha programado una persona: no está aprendiendo.',
        pista: 'Pregúntate: ¿se adapta a lo que haces o repite siempre lo mismo?' },
      { dibujo: '🗺️', nombre: 'La app de mapas que estima cuánto tardarás según el tráfico', categoria: 'ia',
        explicacion: 'Usa IA. Combina datos de muchísimos recorridos y de lo que pasa ahora para predecir el tiempo de viaje.',
        pista: 'Pregúntate: ¿hace predicciones a partir de muchos datos?' },
      { dibujo: '🎵', nombre: 'Una lista de reproducción que suena en el orden que tú elegiste', categoria: 'reglas',
        explicacion: 'Reglas fijas. Solo sigue el orden que tú pusiste.',
        pista: 'Pregúntate: ¿decide algo por su cuenta o hace lo que le mandas?' }
    ];
    const opcionesVidaDiaria = [
      { valor: 'ia', texto: '🤖 Usa IA (aprende de datos)', clase: 'boton-acento' },
      { valor: 'reglas', texto: '⚙️ Reglas fijas (programa tradicional)', clase: 'boton' }
    ];

    // Misión 12: situaciones para decidir (secundaria)
    const listaSituaciones = [
      {
        titulo: 'El trabajo de Lengua',
        historia: 'Tienes que entregar un trabajo de Lengua. Un compañero te propone pedirle a una IA que lo escriba entero y entregarlo tal cual.',
        opciones: [
          { texto: 'Aceptar: así os quitáis el trabajo de encima.', correcta: false,
            comentario: 'Así no aprendes nada y el trabajo no es tuyo. Eso es copiar, aunque lo haya escrito una máquina.' },
          { texto: 'Usar la IA para pedir un guion y ejemplos, y escribirlo yo con mis palabras.', correcta: true,
            comentario: 'Bien visto. La IA te echa una mano con las ideas, pero el texto y lo que cuentas son tuyos. Si tu profe lo pide, di que la has usado.' },
          { texto: 'Pedirle que lo escriba y cambiar algunas palabras con un parafraseador.', correcta: false,
            comentario: 'Cambiar palabras no lo convierte en tu trabajo. Sigue sin ser tuyo y sigues sin aprender.' }
        ]
      },
      {
        titulo: 'El chat que siempre te da la razón',
        historia: 'Llevas unos días agobiado/a por un problema con tus amigos. Un chatbot (robot de conversación) te responde siempre con mucha empatía y te da la razón en todo.',
        opciones: [
          { texto: 'Puedo desahogarme con él, pero también lo hablo con una persona de confianza.', correcta: true,
            comentario: 'Muy bien. Un chatbot no es una persona, no te conoce y puede tender a darte la razón. Si te sientes mal durante varios días, habla con tu familia, tu tutor o tutora u otro adulto de confianza.' },
          { texto: 'Contárselo solo a él: nunca me juzga.', correcta: false,
            comentario: 'Desahogarte está bien, pero un chatbot no sustituye a una persona. No te conoce y puede darte la razón por sistema. Habla también con alguien de confianza.' },
          { texto: 'Hacer lo que me diga sin pensarlo mucho.', correcta: false,
            comentario: 'Las decisiones importantes no se delegan en una IA. Puede equivocarse y no conoce tu situación real.' }
        ]
      },
      {
        titulo: 'La broma del profe',
        historia: 'Alguien de tu clase propone crear con IA un vídeo falso de un profesor o una profesora diciendo cosas ridículas y subirlo al grupo de clase, «solo de broma».',
        opciones: [
          { texto: 'Participar: es solo una broma.', correcta: false,
            comentario: 'Un deepfake (vídeo falso creado con IA) de una persona real hace daño aunque sea «de broma», y puede acarrear consecuencias en el centro e incluso legales.' },
          { texto: 'Mirar sin intervenir.', correcta: false,
            comentario: 'Mirar sin hacer nada también ayuda a que pase. Es mejor decir que no.' },
          { texto: 'Decir que no, no compartirlo y, si se difunde, avisar a un adulto.', correcta: true,
            comentario: 'Eso es. Decir que no mola más de lo que parece, y avisar a un adulto ayuda a frenarlo antes de que haga daño.' }
        ]
      },
      {
        titulo: 'La app que lo pide todo',
        historia: 'Una app de edición con IA te pide acceso a tus contactos, tu ubicación y todas tus fotos «para mejorar los resultados».',
        opciones: [
          { texto: 'Aceptar todo sin leer.', correcta: false,
            comentario: 'Esos permisos le dan acceso a muchísima información tuya. Aceptar sin leer es regalar tus datos.' },
          { texto: 'Mirar qué permisos hacen falta de verdad, dar solo los necesarios o no usarla.', correcta: true,
            comentario: 'Exacto. Una app de edición no necesita tus contactos ni tu ubicación. Da solo lo imprescindible y, si dudas, pregunta a un adulto.' },
          { texto: 'Aceptar, pero solo si lo hacen mis amigos.', correcta: false,
            comentario: 'Que lo haga mucha gente no lo hace seguro. Cada uno protege lo suyo.' }
        ]
      }
    ];

    // Misión 13: escenas con los errores típicos de las imágenes creadas con IA.
    // Los dibujos son ilustraciones propias. Cada zona se puede tocar; «error» indica si ahí hay un fallo.
    const listaEscenasUltrafalso = [
      {
        titulo: 'La foto del equipo',
        descripcion: 'Dibujo de una foto con tres personas y un cartel al fondo',
        consigna: 'Encuentra los 3 errores de esta «foto» creada con IA.',
        dibujo: `
          <rect width="400" height="260" fill="#CFE3FF"/>
          <rect y="205" width="400" height="55" fill="#9FD8B6"/>
          <rect x="18" y="16" width="150" height="48" rx="6" fill="#FEFEFE" stroke="#2D3877" stroke-width="2"/>
          <text x="93" y="46" text-anchor="middle" font-family="Arial, sans-serif" font-size="15" font-weight="700" fill="#2D3877">EQÜIPO ÐEPORTIVÓ</text>
          <rect x="84" y="140" width="52" height="66" rx="14" fill="#FF8A65"/>
          <circle cx="110" cy="112" r="26" fill="#FFD7B5"/>
          <path d="M84 106A26 26 0 0 1 136 106Q110 92 84 106Z" fill="#5A3E2B"/>
          <circle cx="101" cy="114" r="2.6" fill="#2D3877"/><circle cx="119" cy="114" r="2.6" fill="#2D3877"/>
          <path d="M102 124q8 6 16 0" stroke="#2D3877" stroke-width="2.4" fill="none" stroke-linecap="round"/>
          <circle cx="84" cy="118" r="7" fill="#FFC83D" stroke="#B88700" stroke-width="1.5"/>
          <circle cx="136" cy="118" r="3" fill="#42E3B0"/>
          <rect x="174" y="132" width="52" height="74" rx="14" fill="#5B84FF"/>
          <circle cx="200" cy="104" r="26" fill="#F2C9A0"/>
          <path d="M174 100A26 26 0 0 1 226 100Q200 86 174 100Z" fill="#2D3877"/>
          <circle cx="191" cy="106" r="2.6" fill="#2D3877"/><circle cx="209" cy="106" r="2.6" fill="#2D3877"/>
          <path d="M192 116q8 6 16 0" stroke="#2D3877" stroke-width="2.4" fill="none" stroke-linecap="round"/>
          <path d="M224 144L238 94" stroke="#F2C9A0" stroke-width="12" stroke-linecap="round"/>
          <ellipse cx="228.3" cy="71" rx="3" ry="8" transform="rotate(-50 228.3 71)" fill="#F2C9A0" stroke="#C9A07A" stroke-width="1"/>
          <ellipse cx="232" cy="67.9" rx="3" ry="8" transform="rotate(-30 232 67.9)" fill="#F2C9A0" stroke="#C9A07A" stroke-width="1"/>
          <ellipse cx="236.6" cy="66.2" rx="3" ry="8" transform="rotate(-10 236.6 66.2)" fill="#F2C9A0" stroke="#C9A07A" stroke-width="1"/>
          <ellipse cx="241.4" cy="66.2" rx="3" ry="8" transform="rotate(10 241.4 66.2)" fill="#F2C9A0" stroke="#C9A07A" stroke-width="1"/>
          <ellipse cx="246" cy="67.9" rx="3" ry="8" transform="rotate(30 246 67.9)" fill="#F2C9A0" stroke="#C9A07A" stroke-width="1"/>
          <ellipse cx="249.7" cy="71" rx="3" ry="8" transform="rotate(50 249.7 71)" fill="#F2C9A0" stroke="#C9A07A" stroke-width="1"/>
          <circle cx="239" cy="80" r="11" fill="#F2C9A0"/>
          <rect x="264" y="140" width="52" height="66" rx="14" fill="#A68BFF"/>
          <rect x="264" y="158" width="52" height="7" fill="#8F72EE"/><rect x="264" y="176" width="52" height="7" fill="#8F72EE"/>
          <circle cx="290" cy="112" r="26" fill="#E8B88A"/>
          <path d="M264 108A26 26 0 0 1 316 108Q290 94 264 108Z" fill="#17133F"/>
          <circle cx="281" cy="114" r="2.6" fill="#2D3877"/><circle cx="299" cy="114" r="2.6" fill="#2D3877"/>
          <path d="M282 124q8 6 16 0" stroke="#2D3877" stroke-width="2.4" fill="none" stroke-linecap="round"/>
          <circle cx="180" cy="236" r="15" fill="#FEFEFE" stroke="#2D3877" stroke-width="2"/>
          <path d="M180 224l8 6-3 10h-10l-3-10z" fill="#2D3877"/>`,
        zonas: [
          { id: 'mano', etiqueta: 'Mano levantada', cx: 239, cy: 76, r: 28, error: true,
            explicacion: 'Error: esta mano tiene seis dedos. Las manos son uno de los fallos más típicos de la IA.' },
          { id: 'cartel', etiqueta: 'Cartel del fondo', cx: 93, cy: 40, r: 40, error: true,
            explicacion: 'Error: el texto del cartel no es una palabra real, son letras raras. La IA suele fallar con los textos.' },
          { id: 'pendientes', etiqueta: 'Pendientes de la persona de la izquierda', cx: 110, cy: 118, r: 36, error: true,
            explicacion: 'Error: los dos pendientes no se parecen en nada, uno es grande y dorado y el otro pequeño y verde.' },
          { id: 'camiseta', etiqueta: 'Camiseta de rayas', cx: 290, cy: 172, r: 28, error: false,
            explicacion: 'Esta zona está bien: las rayas siguen el cuerpo y no hay nada raro.' },
          { id: 'balon', etiqueta: 'Balón en el suelo', cx: 180, cy: 236, r: 26, error: false,
            explicacion: 'Esta zona está bien: el balón tiene una forma normal.' },
          { id: 'sonrisa', etiqueta: 'Cara de la persona del centro', cx: 200, cy: 118, r: 22, error: false,
            explicacion: 'Esta zona está bien: la cara es simétrica y nada se deforma.' }
        ]
      },
      {
        titulo: 'El selfie en la playa',
        descripcion: 'Dibujo de un selfie de una persona con gafas de sol en una playa con una palmera',
        consigna: 'Encuentra los 3 errores de este «selfie» creado con IA.',
        dibujo: `
          <rect width="400" height="260" fill="#BFE6FF"/>
          <circle cx="335" cy="48" r="26" fill="#FFD04D"/>
          <rect y="150" width="400" height="44" fill="#5B9BFF"/>
          <rect y="194" width="400" height="66" fill="#F3D9A4"/>
          <ellipse cx="96" cy="44" rx="30" ry="12" fill="#FEFEFE"/><ellipse cx="116" cy="38" rx="22" ry="10" fill="#FEFEFE"/>
          <rect x="30" y="214" width="70" height="32" rx="4" fill="#FF8A65"/>
          <rect x="30" y="224" width="70" height="6" fill="#FFD7B5"/><rect x="30" y="236" width="70" height="6" fill="#FFD7B5"/>
          <ellipse cx="150" cy="238" rx="52" ry="8" fill="#2D3877" opacity="0.28"/>
          <path d="M338 205q-6-50 4-92" stroke="#8A5A3C" stroke-width="9" fill="none" stroke-linecap="round"/>
          <ellipse cx="322" cy="112" rx="26" ry="8" transform="rotate(-25 322 112)" fill="#2BA36B"/>
          <ellipse cx="362" cy="112" rx="26" ry="8" transform="rotate(25 362 112)" fill="#2BA36B"/>
          <ellipse cx="342" cy="100" rx="22" ry="8" transform="rotate(-90 342 100)" fill="#2BA36B"/>
          <ellipse cx="372" cy="244" rx="26" ry="6" fill="#2D3877" opacity="0.28"/>
          <rect x="170" y="140" width="76" height="68" rx="18" fill="#FF8A65"/>
          <circle cx="208" cy="108" r="30" fill="#FFD7B5"/>
          <path d="M178 104A30 30 0 0 1 238 104Q208 88 178 104Z" fill="#5A3E2B"/>
          <rect x="180" y="98" width="24" height="15" rx="6" fill="#1B2257"/>
          <path d="M214 98h20q14 4 10 20q-6 8-30-6z" fill="#1B2257"/>
          <path d="M204 104h10" stroke="#1B2257" stroke-width="2.5"/>
          <path d="M198 124q10 8 20 0" stroke="#2D3877" stroke-width="2.6" fill="none" stroke-linecap="round"/>
          <path d="M246 158L276 124" stroke="#FFD7B5" stroke-width="12" stroke-linecap="round"/>
          <circle cx="282" cy="116" r="9" fill="#FFD7B5"/>
          <rect x="262" y="128" width="18" height="14" rx="4" fill="#E8EDFF" stroke="#2D3877" stroke-width="1.5"/>
          <text x="271" y="138" text-anchor="middle" font-family="Arial, sans-serif" font-size="5.5" fill="#2D3877">12 3 1 2</text>`,
        zonas: [
          { id: 'gafas', etiqueta: 'Gafas de sol', cx: 214, cy: 107, r: 28, error: true,
            explicacion: 'Error: la lente derecha se deforma y se mezcla con la mejilla. Las gafas y los accesorios suelen salir raros.' },
          { id: 'sombra-palmera', etiqueta: 'Sombra de la palmera', cx: 372, cy: 244, r: 26, error: true,
            explicacion: 'Error: el sol está a la derecha, así que todas las sombras deberían caer hacia la izquierda. La de la palmera cae al revés.' },
          { id: 'reloj', etiqueta: 'Reloj de la muñeca', cx: 272, cy: 134, r: 24, error: true,
            explicacion: 'Error: los números del reloj son un lío (12, 3, 1, 2…). Los números y los textos pequeños son otro fallo clásico.' },
          { id: 'sol', etiqueta: 'Sol', cx: 335, cy: 48, r: 28, error: false,
            explicacion: 'Esta zona está bien: el sol es un círculo normal.' },
          { id: 'toalla', etiqueta: 'Toalla en la arena', cx: 65, cy: 230, r: 30, error: false,
            explicacion: 'Esta zona está bien: las rayas de la toalla son regulares.' },
          { id: 'nube', etiqueta: 'Nube', cx: 106, cy: 42, r: 30, error: false,
            explicacion: 'Esta zona está bien: la nube tiene una forma normal.' }
        ]
      },
      {
        titulo: 'El cartel del concierto',
        descripcion: 'Dibujo de un cartel de un concierto con un guitarrista, una batería y un micrófono',
        consigna: 'Encuentra los 3 errores de este cartel creado con IA.',
        dibujo: `
          <rect width="400" height="260" fill="#2A2263"/>
          <circle cx="52" cy="26" r="16" fill="#FFD04D" opacity="0.85"/>
          <circle cx="348" cy="26" r="16" fill="#42E3B0" opacity="0.85"/>
          <text x="200" y="54" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" font-weight="800" fill="#FFD04D">COMCIERTÕ DE</text>
          <text x="200" y="80" text-anchor="middle" font-family="Arial, sans-serif" font-size="24" font-weight="800" fill="#FFD04D">PRÍMAVEA ΛΣ</text>
          <text x="200" y="120" text-anchor="middle" font-family="Arial, sans-serif" font-size="15" fill="#E8EDFF">31/02 · 25:70 h</text>
          <rect y="205" width="400" height="55" fill="#17133F"/>
          <rect x="126" y="166" width="48" height="46" rx="14" fill="#5B84FF"/>
          <circle cx="150" cy="148" r="20" fill="#F2C9A0"/>
          <path d="M130 144A20 20 0 0 1 170 144Q150 134 130 144Z" fill="#17133F"/>
          <ellipse cx="180" cy="192" rx="26" ry="20" fill="#FF8A65"/>
          <rect x="196" y="150" width="8" height="48" fill="#8A5A3C" transform="rotate(20 200 198)"/>
          <rect x="160" y="150" width="8" height="48" fill="#8A5A3C" transform="rotate(-24 164 198)"/>
          <circle cx="305" cy="205" r="22" fill="#E8EDFF"/><circle cx="338" cy="214" r="16" fill="#E8EDFF"/>
          <path d="M70 154v62" stroke="#E8EDFF" stroke-width="3"/><circle cx="70" cy="148" r="7" fill="#E8EDFF"/>`,
        zonas: [
          { id: 'titulo', etiqueta: 'Título del cartel', cx: 200, cy: 62, r: 32, error: true,
            explicacion: 'Error: «COMCIERTÕ» y «PRÍMAVEA» no son palabras y hay símbolos raros. Los textos largos suelen salir con letras inventadas.' },
          { id: 'fecha', etiqueta: 'Fecha y hora', cx: 200, cy: 116, r: 20, error: true,
            explicacion: 'Error: el 31 de febrero no existe y las 25:70 tampoco son una hora. Las IA también inventan números.' },
          { id: 'guitarra', etiqueta: 'Guitarra', cx: 178, cy: 176, r: 34, error: true,
            explicacion: 'Error: la guitarra tiene dos mástiles que salen del mismo cuerpo. Los objetos complicados se deforman.' },
          { id: 'bateria', etiqueta: 'Batería', cx: 318, cy: 208, r: 30, error: false,
            explicacion: 'Esta zona está bien: los platos de la batería son circulares y normales.' },
          { id: 'microfono', etiqueta: 'Micrófono', cx: 70, cy: 178, r: 26, error: false,
            explicacion: 'Esta zona está bien: el micrófono y su soporte son normales.' },
          { id: 'luces', etiqueta: 'Luces del escenario', cx: 52, cy: 26, r: 24, error: false,
            explicacion: 'Esta zona está bien: las luces son círculos sin nada raro.' }
        ]
      }
    ];

    // Misión 14: duelo de prompts. «correcta» marca la instrucción que daría mejor resultado
    const listaRondasDuelo = [
      {
        titulo: 'Estudiar',
        historia: 'Quieres que una IA te ayude a estudiar los volcanes para un examen.',
        opciones: [
          { texto: '«volcanes»', correcta: false },
          { texto: '«Explícame cómo se forma un volcán y hazme 3 preguntas tipo test para repasar, con las respuestas al final.»', correcta: true }
        ],
        explicacion: 'Gana la segunda. Dice qué quieres (una explicación), cuántas preguntas, qué tipo y cuándo dar las respuestas. La primera es una sola palabra: la IA tiene que adivinar todo.'
      },
      {
        titulo: 'Cartel',
        historia: 'Necesitas una imagen para el cartel del concierto del cole.',
        opciones: [
          { texto: '«Un cartel de concierto, estilo ilustración retro, colores cálidos, con una guitarra en el centro y espacio arriba para escribir el título.»', correcta: true },
          { texto: '«Haz un cartel guay.»', correcta: false }
        ],
        explicacion: 'Gana la primera: da estilo, colores, qué dibujar y dónde dejar sitio para el texto. «Guay» no le dice nada a la IA.'
      },
      {
        titulo: 'Resumen',
        historia: 'Tienes un texto largo y quieres un resumen.',
        opciones: [
          { texto: '«Resume este texto en 5 puntos para alguien de 1.º de ESO y marca las 2 ideas más importantes.»', correcta: true },
          { texto: '«Resúmelo.»', correcta: false }
        ],
        explicacion: 'Gana la primera: indica la longitud (5 puntos), para quién es y qué destacar. «Resúmelo» puede dar un párrafo enorme o dos líneas.'
      },
      {
        titulo: 'Código',
        historia: 'Tu programa de Python da un error y quieres aprender por qué.',
        opciones: [
          { texto: '«Esto no funciona, arréglalo.»', correcta: false },
          { texto: '«Este código en Python da el error IndexError. Explícame paso a paso por qué ocurre y no me lo arregles entero: dame una pista.»', correcta: true }
        ],
        explicacion: 'Gana la segunda: dice el lenguaje y el error, y pide una explicación en vez de la solución hecha. Así aprendes en lugar de copiar.'
      },
      {
        titulo: 'Comprobar',
        historia: 'Una IA te ha dado un dato y quieres comprobar si es cierto.',
        opciones: [
          { texto: '«Dime si el dato es verdad.»', correcta: false },
          { texto: '«¿De qué fuentes sale este dato y cómo puedo comprobarlo yo? Si no estás seguro, dilo.»', correcta: true }
        ],
        explicacion: 'Gana la segunda: pide fuentes, te enseña a comprobarlo tú y deja que la IA admita sus dudas. La primera la invita a contestar con seguridad aunque no lo sepa.'
      }
    ];

    // Recursos externos de apoyo (se abren en otra pestaña y necesitan internet)
    const listaRecursos = [
      {
        misiones: [1, 5],
        tipo: 'Vídeo',
        titulo: 'Unión Europea: ¿Qué es la inteligencia artificial?',
        entidad: 'Learning Corner de la Unión Europea',
        descripcion: 'Vídeo corto en el que una especialista en IA explica qué es y cómo funciona, adaptándolo a tres edades distintas. Con el icono «CC» del reproductor se eligen los subtítulos en español.',
        url: 'https://learning-corner.learning.europa.eu/learning-materials/what-artificial-intelligence_es'
      },
      {
        misiones: [1, 5],
        tipo: 'Vídeo',
        titulo: 'Microaprendizaje: ¿Qué es la inteligencia artificial?',
        entidad: 'Educ.ar (Ministerio de Educación de Argentina)',
        descripcion: 'Vídeo breve en español que explica qué es la IA. Es mejor verlo en clase o con la familia.',
        url: 'https://www.educ.ar/recursos/150440/microaprendizaje-que-es-inteligencia-artificial'
      },
      {
        misiones: [4, 8, 12, 13],
        tipo: 'Página web',
        titulo: 'Inteligencia Artificial: uso seguro y responsable',
        entidad: 'INCIBE e Internet Segura for Kids',
        descripcion: 'Información y consejos del Instituto Nacional de Ciberseguridad sobre el uso seguro de la IA. Está pensada sobre todo para familias y docentes.',
        url: 'https://www.incibe.es/menores/tematicas/inteligencia-artificial'
      },
      {
        misiones: [9],
        tipo: 'Herramienta en línea',
        titulo: 'Teachable Machine',
        entidad: 'Google',
        descripcion: 'Herramienta gratuita para entrenar de verdad a un modelo con tus propias imágenes, sonidos o posturas. Conviene usarla con un adulto, porque puede pedir la cámara del dispositivo.',
        aviso: 'Esta herramienta puede pedir la cámara de tu dispositivo. Úsala solo con permiso de un adulto.',
        url: 'https://teachablemachine.withgoogle.com/'
      }
    ];

