/* =====================================================================
   EXAMEN: claves y criterios de corrección (SOLO en la página del docente, corregir.html)
   Este archivo no se incluye en examen.html, para que el alumnado no tenga las respuestas en el código de su página.
   ===================================================================== */

// Para cada pregunta: en las de test y verdadero/falso, la respuesta correcta y su explicación; en las escritas, la respuesta modelo y los criterios de corrección.
// Cada criterio tiene «niveles» (los puntos que se pueden dar) y «grupos» (expresiones regulares sobre el texto sin tildes ni signos) con las que se sugiere un nivel:
//   modo «contar»: el nivel sugerido depende de cuántos grupos aparecen en la respuesta (0, 1, 2…);
//   modo «alguno»: si aparece al menos un grupo, se sugiere el nivel máximo.
const CLAVES_DEL_EXAMEN = {
  1: { correcta: 'B', explicacion: 'Un programa tradicional es como una receta: sigue reglas fijas escritas por una persona. En machine learning nadie escribe todas las reglas: el sistema aprende mirando muchos ejemplos.' },
  2: { correcta: 'D', explicacion: 'Si los ejemplos son pocos o poco variados, el modelo falla, por muy potente que sea: falla con lo que no aparece en sus datos.' },
  3: { correcta: 'C', explicacion: 'El modelo es lo que sale del entrenamiento y luego hace predicciones con datos nuevos. La A describe el dataset y la D, el prompt.' },
  4: { correcta: 'A', explicacion: 'La web da tres pistas: si aprende de datos o solo sigue una receta, si se las apaña con casos nuevos y si mejora o cambia según cómo se usa. Las otras opciones no dicen nada sobre IA.' },
  5: { correcta: 'B', explicacion: 'Alucinación es cuando una IA generativa se inventa algo y lo cuenta con seguridad. La A describe un deepfake.' },
  6: { correcta: 'C', explicacion: 'Un modelo de lenguaje no consulta una base de datos de verdades: predice qué palabras suelen ir después de otras, y como los bulos aparecen muchísimo en sus textos de aprendizaje, los repite.' },
  7: { correcta: 'D', explicacion: 'Hay que desconfiar de las cifras ultraexactas sin fuente, pedir la fuente y contrastar con dos fuentes fiables. Fiarse, creer sin más o aceptar lo que da la razón son errores que la web desaconseja.' },
  8: { correcta: 'A', explicacion: 'Un sesgo es un error sistemático e injusto, normalmente porque los datos con los que aprendió el sistema no representan a todo el mundo.' },
  9: { correcta: 'C', explicacion: 'La contraseña y la dirección son datos personales: no se cuentan a una IA porque lo que escribes puede guardarse.' },
  10: { correcta: 'D', explicacion: 'Las tres preguntas son: ¿Estoy aprendiendo?, ¿Estoy protegiendo mis datos? y ¿He comprobado lo que dice? La potencia de la IA no es una de ellas.' },
  11: { correcta: 'F', explicacion: 'La web incluye «funcionar sin personas que la creen y la revisen» entre las cosas que una IA no puede hacer.' },
  12: { correcta: 'V', explicacion: 'La web dice que un chatbot no sustituye a una persona y que, para temas personales o emocionales, hay que hablar con alguien de confianza.' },
  13: { correcta: 'F', explicacion: 'Una IA lo dice con el mismo tono tranquilo cuando acierta y cuando se equivoca, por eso el tono no sirve para detectar errores.' },
  14: { correcta: 'V', explicacion: 'Los sistemas de recomendación enseñan lo que probablemente te guste y acabas viendo cada vez más de lo mismo: eso es un filtro burbuja.' },

  15: { modelo: 'La IA solo tiene mis palabras y lo que no le digo lo adivina; si le doy pistas claras, el resultado se parece más a lo que quiero.',
    criterios: [
      { id: 'c1', campo: 'r', niveles: [0, 0.25], modo: 'alguno', texto: 'Explica que la IA solo tiene las palabras que se le escriben y que lo que no se le dice lo adivina, así que no puede saber lo que piensas.',
        grupos: ['no (lee|puede leer|sabe|adivina|conoce)[a-z ]{0,25}(mente|pensamiento|piensas|pienso|pensando|imaginas|quiero)',
                 'solo (tiene|conoce|sabe|ve|usa|entiende)[a-z ]{0,30}(palabras|texto|escrib|digo|dices|instruccion)',
                 'adivin',
                 'lo que no (le )?(dices|digas|digo|pones|escribes|escribas|explicas|cuentas)'] },
      { id: 'c2', campo: 'r', niveles: [0, 0.25], modo: 'alguno', texto: 'Dice que cuantas más pistas claras se le den (contexto, formato…), más se parecerá el resultado a lo que se quiere; una instrucción vaga da peores resultados.',
        grupos: ['(mas|mejor|mejores|muchas)[a-z ]{0,25}(pistas|detalles|claro|clara|claras|contexto|informacion|datos|precis|concret)',
                 '(resultado|respuesta)[a-z ]{0,35}(mejor|parec|acert|ajust|correct)',
                 '(vaga|vagas|poco clara|poco claras|general|ambigu)[a-z ]{0,40}(peor|mal|no|distint|erron|inventa|falla)'] }
    ] },
  16: { modelo: 'Es el rastro que dejo en internet con lo que publico; puede copiarse y quedarse años, así que antes de publicar pienso si me daría igual que lo viera cualquiera.',
    criterios: [
      { id: 'c1', campo: 'r', niveles: [0, 0.25], modo: 'alguno', texto: 'Define la huella digital como el rastro que dejas en internet con lo que publicas, buscas y compartes.',
        grupos: ['(rastro|huella|marca|informacion|datos|todo lo que)[a-z ]{0,50}(internet|red|online|en linea|web)',
                 '(publicas|publico|subes|subo|compartes|comparto|buscas|busco)[a-z ]{0,40}(internet|red|online)'] },
      { id: 'c2', campo: 'r', niveles: [0, 0.25], modo: 'alguno', texto: 'Explica que lo que se sube puede copiarse y quedarse años, y que conviene pensar si te daría igual que lo viera cualquiera, incluso más adelante.',
        grupos: ['(copi|guard|quedar|queda|permanec|duran|para siempre|siempre|anos|mucho tiempo|no se borra|no se puede borrar|dificil)',
                 '(cualquiera|dar igual|despues|mas adelante|futuro|nadie|otras personas)'] }
    ] },
  17: { modelo: 'Manos y sombras; cada vez fallan menos, hay deepfakes casi perfectos, así que mirar los detalles no basta.',
    criterios: [
      { id: 'c1', campo: 'r', niveles: [0, 0.1, 0.2], modo: 'contar', texto: 'Menciona dos detalles válidos (0,1 cada uno): manos o dedos, texto o números, accesorios u objetos que deberían ser iguales, sombras o reflejos.',
        grupos: ['(mano|manos|dedo|dedos)', '(texto|letras|numeros|escrit|carteles|palabras)', '(accesorio|pendiente|gafas|simetr|objetos|joyas|collar)', '(sombra|sombras|reflej)'] },
      { id: 'c2', campo: 'r', niveles: [0, 0.3], modo: 'alguno', texto: 'Explica que cada vez fallan menos y que hoy hay deepfakes casi perfectos, así que mirar los detalles no basta.',
        grupos: ['(cada vez|ya no|menos)[a-z ]{0,25}(fall|error|se nota|detect)', 'perfect', '(muy |mas )?(realista|realistas|buenos|buenas|bien hechos|bien hechas|mejores)'] }
    ] },
  18: { modelo: '(a) Paro y se lo cuento a un adulto de confianza. (b) Las fotos y los audios de otras personas son sus datos, y un deepfake de alguien hace mucho daño y puede tener consecuencias legales.',
    criterios: [
      { id: 'a', campo: 'a', niveles: [0, 0.1, 0.25], modo: 'contar', texto: '(a) Parar y contarlo a un adulto de confianza. Si solo dice una de las dos ideas, 0,10.',
        grupos: ['(parar|paro|pararlo|dejar|dejo|cortar|corto|no (sigo|seguir|continuo|continuar|contestar|responder)|cerrar|cierro|salir|salgo|abandon)',
                 '(adult|padres|madre|padre|familia|profe|profesor|profesora|maestr|tutor|tutora|persona de confianza|alguien de confianza|mayor)'] },
      { id: 'b', campo: 'b', niveles: [0, 0.1, 0.25], modo: 'alguno', texto: '(b) Da una razón válida: los datos de los demás también cuentan y hace falta su permiso, o crear o difundir un deepfake de alguien hace mucho daño y puede tener consecuencias legales. Un «porque no se puede» sin explicar, 0,10.',
        grupos: ['(permiso|autoriz|consentimiento|deja|dejen|derecho)',
                 '(dano|danos|danar|hace dano|consecuencia|ley|legal|delito|denuncia|sancion|castigo)',
                 '(datos|privacidad|intimidad|imagen|informacion)[a-z ]{0,30}(otras|otros|demas|ajen|de alguien|persona)',
                 'deepfake|falso|falsific|manipul|suplant'] }
    ] },
  19: { modelo: 'Problemas: no dice para quién es y no indica el formato. Reescritura: «Eres un profesor de ciencias (rol). Explícame el sistema solar (tarea) para alumnos de 6.º de primaria (contexto) en un esquema de cinco puntos (formato), con frases cortas y sin palabras difíciles (límites)».',
    criterios: [
      { id: 'a', campo: 'a', niveles: [0, 0.2, 0.4], modo: 'contar', texto: '(a) Dos problemas válidos (0,2 cada uno): no dice para quién es (contexto o nivel), no indica el formato, no concreta la tarea ni pone límites, o no da ningún papel a la IA.',
        grupos: ['(para quien|publico|destinatari|nivel|edad|contexto|a quien|companeros|primaria|curso)',
                 '(formato|lista|esquema|frases|extension|longitud|parrafo|puntos|tabla|resumen corto|como lo quieres)',
                 '(concret|especific|vag|general|amplio|poco clara|precis|tarea|limite|limites|rol|papel|detalles|demasiado)'] },
      { id: 'b', campo: 'b', niveles: [0, 0.2, 0.4, 0.6], modo: 'contar', texto: '(b) Reescritura con al menos tres ingredientes, cada uno bien incluido y señalado (0,2 cada uno): rol, contexto o nivel, tarea, formato, límites.',
        grupos: ['(eres|actua como|actuas como|haz de|haz el papel|como si fueras|imagina que eres|finge ser|rol)',
                 '(para (alumnos|ninos|ninas|companeros|un nino|una nina|estudiantes|chicos)|6|sexto|primaria|nivel|de 11|anos|contexto)',
                 '(explica|explicame|resume|resumeme|escribe|dame|cuenta|describe|prepara|haz)[a-z ]{0,40}(sistema solar|planetas)',
                 '(esquema|lista|puntos|frases|tabla|pasos|parrafos|vinetas|resumen de)',
                 '(sin |evita|no uses|no pongas|no incluyas|maximo|como maximo|breve|corto|cortas|cortos|palabras (dificiles|sencillas|simples)|menos de|en [0-9])'] }
    ] },
  20: { modelo: '(a) Puede ser un deepfake: un audio falso creado con IA que parece real. Ana no debería fiarse solo del audio: puede preguntar a un adulto, buscarlo en otro sitio y mirar su origen (quién lo publica, cuándo y si fuentes fiables lo confirman). (b) Primer error: pedir que la IA escriba el trabajo entero; hay que usarla para aprender y tener ideas, no para que lo haga por ti. Segundo error: copiarlo sin revisar; una IA puede equivocarse con mucha seguridad, así que hay que contrastarlo en otra fuente.',
    criterios: [
      { id: 'a1', campo: 'a', niveles: [0, 0.2], modo: 'alguno', texto: '(a) Identifica que puede ser un deepfake: un audio falso creado con IA que parece real.',
        grupos: ['deepfake', '(audio|voz)[a-z ]{0,30}(falso|fals|ia|inteligencia artificial|generado|creado|manipulad|clonad|imitad)', '(falso|fals)[a-z ]{0,20}(ia|inteligencia artificial)', '(fake|bulo)'] },
      { id: 'a2', campo: 'a', niveles: [0, 0.15, 0.3], modo: 'contar', texto: '(a) Propone comprobarlo sin fiarse solo del audio (0,15 cada acción, máximo 0,30): preguntar a un adulto, buscarlo en otro sitio, mirar el origen (quién lo publica, cuándo y si fuentes fiables lo confirman).',
        grupos: ['(adult|padres|familia|profe|profesora|profesor|tutor|alguien de confianza|persona de confianza|pregunt)',
                 '(otro sitio|otras fuentes|otra fuente|contrast|buscar|busco|buscarlo|comprobar|comprobarlo|verific|internet|web|otros medios)',
                 '(origen|quien (lo )?(publica|publico|envia|manda|ha enviado|subio)|cuando|fuentes fiables|fuente fiable|confirm)'] },
      { id: 'b1', campo: 'b', niveles: [0, 0.25], modo: 'alguno', texto: '(b) Primer error con su corrección: que la IA haga el trabajo entero; hay que usarla para aprender y tener ideas, no para que lo haga por ti.',
        grupos: ['(aprend|ideas|ayuda|ayude)', '(entero|toda|todo el trabajo|el trabajo entero|hacerlo ella|lo haga ella|que lo haga|por (ella|ti|mi))'] },
      { id: 'b2', campo: 'b', niveles: [0, 0.25], modo: 'alguno', texto: '(b) Segundo error con su corrección: copiarlo sin revisar; una IA puede equivocarse con mucha seguridad, así que hay que contrastarlo en otra fuente.',
        grupos: ['(revis|comprob|contrast|verific|equivoc|error|otra fuente|fiable|leer)'] }
    ] }
};
