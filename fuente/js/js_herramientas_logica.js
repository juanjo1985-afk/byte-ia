    /* =====================================================================
       14c. HERRAMIENTAS DE BYTE (lógica): datos personales, prompts, bulos y repaso
       Todo se calcula en el dispositivo: ningún texto sale de él.
       ===================================================================== */

    // ---------- Detector de datos personales ----------

    const TIPOS_DE_DATO = {
      contrasena: { nombre: 'Contraseña o clave', gravedad: 3, marca: '[CONTRASEÑA]', consejo: 'Una contraseña no se cuenta a nadie: ni a una IA ni a tus amistades.' },
      tarjeta: { nombre: 'Tarjeta bancaria', gravedad: 3, marca: '[TARJETA]', consejo: 'Los números de una tarjeta nunca se escriben en un chat ni se mandan por mensaje.' },
      iban: { nombre: 'Cuenta bancaria (IBAN)', gravedad: 3, marca: '[IBAN]', consejo: 'Los datos del banco son cosa de adultos, no de chats.' },
      dni: { nombre: 'DNI o NIE', gravedad: 3, marca: '[DNI]', consejo: 'Tu documento de identidad no se comparte en chats ni con IAs.' },
      telefono: { nombre: 'Teléfono', gravedad: 2, marca: '[TELÉFONO]', consejo: 'Con tu número te pueden llamar, escribir o buscarte en otras apps.' },
      correo: { nombre: 'Correo electrónico', gravedad: 2, marca: '[CORREO]', consejo: 'Con tu correo te pueden mandar estafas (phishing) o buscarte en otras webs.' },
      direccion: { nombre: 'Dirección', gravedad: 2, marca: '[DIRECCIÓN]', consejo: 'Dónde vives es de lo más privado: no lo cuentes en internet.' },
      nombre: { nombre: 'Nombre y apellidos', gravedad: 2, marca: '[NOMBRE]', consejo: 'Usa solo tu nombre de pila o un apodo.' },
      nacimiento: { nombre: 'Fecha de nacimiento', gravedad: 2, marca: '[FECHA DE NACIMIENTO]', consejo: 'Con tu nombre y tu fecha de nacimiento se pueden hacer muchas suplantaciones.' },
      ubicacion: { nombre: 'Lugar donde estás o vives', gravedad: 2, marca: '[LUGAR]', consejo: 'Contar dónde estás o dónde vives ayuda a que te localicen.' },
      matricula: { nombre: 'Matrícula', gravedad: 2, marca: '[MATRÍCULA]', consejo: 'La matrícula identifica un vehículo y a quien lo conduce.' },
      centro: { nombre: 'Colegio o instituto', gravedad: 1, marca: '[CENTRO]', consejo: 'Dónde estudias, junto con otros datos, permite saber dónde encontrarte.' },
      usuario: { nombre: 'Usuario de red social', gravedad: 1, marca: '[USUARIO]', consejo: 'Tu usuario lleva a todo lo que publicas: compártelo solo con quien conozcas.' },
      ip: { nombre: 'Dirección IP', gravedad: 1, marca: '[IP]', consejo: 'La IP puede revelar más o menos dónde estás.' },
      edad: { nombre: 'Tu edad', gravedad: 1, marca: '[EDAD]', consejo: 'Decir que eres menor puede atraer a quien busca engañar a menores.' }
    };

    const TEXTO_DE_GRAVEDAD = { 3: 'muy grave', 2: 'importante', 1: 'cuidado' };

    // Comprueba con el algoritmo de Luhn que una cifra larga puede ser una tarjeta
    function pareceTarjeta(texto) {
      // Solo se miran las cifras: una tarjeta tiene entre 13 y 19.
      const cifras = texto.replace(/\D/g, '');
      if (cifras.length < 13 || cifras.length > 19) { return false; }
      let suma = 0;
      let doble = false;
      for (let posicion = cifras.length - 1; posicion >= 0; posicion--) {
        let numero = Number(cifras.charAt(posicion));
        // Algoritmo de Luhn: desde la derecha, una de cada dos cifras se duplica (restando 9 si pasa de 9) y la suma total debe ser múltiplo de 10.
        if (doble) { numero *= 2; if (numero > 9) { numero -= 9; } }
        suma += numero;
        doble = !doble;
      }
      return suma % 10 === 0;
    }

    // Una IP tiene cuatro números hasta 255; «versión 1.2.3.4» se parece, pero no es una IP
    function pareceIp(texto, completo, inicio) {
      // Si justo antes pone «versión» o «v», es un número de versión (por ejemplo «versión 1.2.3.4») y no una IP.
      if (/(versi[oó]n|\bv)\s*$/i.test(completo.slice(Math.max(0, inicio - 12), inicio))) { return false; }
      // Cada una de las cuatro partes debe valer como máximo 255.
      return texto.split('.').every(function (parte) { return Number(parte) <= 255; });
    }

    // «grupo» es la parte del patrón que se marca (2 si el patrón empieza con un carácter de separación)
    const PATRONES_DE_DATOS = [
      // Contraseña: «contraseña», «password», «clave» o «pin» seguido de «es», «era», «:» o «=» y el valor.
      { tipo: 'contrasena', prioridad: 10, grupo: 2, expresion: /(^|[^A-Za-zñÑ])((?:contrase[ñn]a|password|clave|pin)\s*(?:es|era|:|=)\s*\S+)/gi },
      // IBAN español: ES, 2 dígitos de control y 5 grupos de 4 dígitos.
      { tipo: 'iban', prioridad: 9, grupo: 2, expresion: /(^|[^A-Za-z0-9])(ES\d{2}(?: ?\d{4}){5})(?![A-Za-z0-9])/gi },
      // Tarjeta bancaria: de 13 a 19 dígitos con espacios o guiones; después se valida con el algoritmo de Luhn (pareceTarjeta).
      { tipo: 'tarjeta', prioridad: 9, grupo: 2, expresion: /(^|\D)((?:\d[ -]?){12,18}\d)(?!\d)/g, valido: pareceTarjeta },
      // DNI (8 cifras y una letra) o NIE (X, Y o Z, 7 cifras y una letra).
      { tipo: 'dni', prioridad: 8, grupo: 2, expresion: /(^|[^A-Za-z0-9])((?:\d{8}|[XYZxyz]\d{7})[ -]?[A-Za-z])(?![A-Za-z0-9])/g },
      // Correo electrónico: texto, arroba, dominio y terminación de 2 o más letras.
      { tipo: 'correo', prioridad: 7, grupo: 0, expresion: /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g },
      // Teléfono español de 9 cifras que empieza por 6, 7, 8 o 9, en grupos de 3-3-3 y con +34 opcional.
      { tipo: 'telefono', prioridad: 6, grupo: 2, expresion: /(^|\D)((?:\+?34[ .-]?)?[6789]\d{2}[ .-]?\d{3}[ .-]?\d{3})(?!\d)/g },
      // Teléfono español de 9 cifras escrito en grupos de 3-2-2-2.
      { tipo: 'telefono', prioridad: 6, grupo: 2, expresion: /(^|\D)((?:\+?34[ .-]?)?[6789]\d{2}[ .-]?\d{2}[ .-]?\d{2}[ .-]?\d{2})(?!\d)/g },
      // Dirección postal: «calle», «avenida», «plaza», «paseo»… seguido del nombre de la vía.
      { tipo: 'direccion', prioridad: 6, grupo: 2, expresion: /(^|[^A-Za-zÁ-ú])((?:[Cc]alle|[Cc]\/|[Aa]venida|[Aa]vda\.?|[Aa]v\.|[Pp]laza|[Pp]aseo|[Cc]amino|[Rr]onda|[Tt]ravesía|[Tt]ravesia|[Cc]arretera)\s+(?:(?:de|del|la|los|las|el)\s+){0,2}[A-ZÁÉÍÓÚÑ][^\n,.;0-9]{1,40}?,?\s*(?:n[º°o.]*\s*)?\d{1,4})/g },
      // Código postal: 5 cifras precedidas de «CP» o «código postal».
      { tipo: 'direccion', prioridad: 5, grupo: 2, expresion: /(^|\D)((?:c\.?\s?p\.?|c[oó]digo postal)\s*:?\s*\d{5})(?!\d)/gi },
      // Matrícula de coche: 4 cifras y 3 consonantes.
      { tipo: 'matricula', prioridad: 5, grupo: 2, expresion: /(^|[^A-Za-z0-9])(\d{4}[ -]?[BCDFGHJKLMNPRSTVWXYZ]{3})(?![A-Za-z0-9])/gi },
      // Fecha de nacimiento o de cumpleaños dicha con palabras («nací el…», «cumplo…»).
      { tipo: 'nacimiento', prioridad: 5, grupo: 2, expresion: /(^|[^A-Za-zÁ-ú])((?:nac[ií]|naci[oó]|nacimiento|cumplea[nñ]os|cumplo)\s+(?:el\s+|en\s+)?(?:\d{1,2}\s+de\s+[a-záéíóúñ]+(?:\s+de\s+\d{4})?|\d{1,2}[\/.-]\d{1,2}[\/.-]\d{2,4}))/gi },
      // Nombre propio tras «me llamo», «mi nombre es», «mi apellido es» o «soy».
      { tipo: 'nombre', prioridad: 4, grupo: 2, expresion: /(^|[^A-Za-zÁ-ú])((?:[Mm]e llamo|[Mm]i nombre es|[Mm]i apellido es|[Ss]oy)\s+[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+(?:\s+(?:de\s+|del\s+)?[A-ZÁÉÍÓÚÑ][a-záéíóúñ]+){0,3})/g },
      // Lugar donde se vive: «vivo en…» y hasta 40 caracteres.
      { tipo: 'ubicacion', prioridad: 3, grupo: 2, expresion: /(^|[^A-Za-zÁ-ú])(vivo en [^\n.,;!?]{2,40})/gi },
      // Coordenadas con decimales (latitud, longitud).
      { tipo: 'ubicacion', prioridad: 3, grupo: 1, expresion: /(-?\d{1,2}\.\d{4,}\s*,\s*-?\d{1,3}\.\d{4,})/g },
      // Centro educativo: colegio, instituto, IES, CEIP, escuela, academia o universidad, seguido de su nombre.
      { tipo: 'centro', prioridad: 3, grupo: 2, expresion: /(^|[^A-Za-zÁ-ú])((?:[Cc]olegio|[Ii]nstituto|IES|CEIP|[Ee]scuela|[Aa]cademia|[Uu]niversidad)\s+[A-ZÁÉÍÓÚÑ][A-Za-zÁ-ú0-9'.-]*(?:\s+(?:de\s+|del\s+|la\s+|los\s+)?[A-ZÁÉÍÓÚÑ][A-Za-zÁ-ú0-9'.-]*){0,4})/g },
      // Nombre de usuario de una red social: una arroba y de 3 a 30 caracteres.
      { tipo: 'usuario', prioridad: 2, grupo: 2, expresion: /(^|[^\w.])(@[A-Za-z0-9_.]{3,30})/g },
      // Dirección IP versión 4: cuatro números de 1 a 3 cifras separados por puntos; pareceIp la valida y descarta números de versión.
      { tipo: 'ip', prioridad: 2, grupo: 2, expresion: /(^|[^\d.])((?:\d{1,3}\.){3}\d{1,3})(?![\d.])/g, valido: pareceIp },
      // Edad dicha como «tengo N años».
      { tipo: 'edad', prioridad: 1, grupo: 2, expresion: /(^|[^A-Za-zÁ-ú])(tengo\s+\d{1,2}\s+a[ñn]os)/gi }
    ];

    // Devuelve los datos personales que encuentra: [{ tipo, inicio, fin, texto }], sin solaparse y en orden
    function detectarDatosPersonales(texto) {
      const candidatos = [];
      PATRONES_DE_DATOS.forEach(function (patron) {
        patron.expresion.lastIndex = 0;
        let coincidencia = patron.expresion.exec(texto);
        while (coincidencia !== null) {
          if (coincidencia.index === patron.expresion.lastIndex) { patron.expresion.lastIndex++; }
          const trozo = coincidencia[patron.grupo];
          const inicio = coincidencia.index + (patron.grupo === 2 ? coincidencia[1].length : 0);
          if (trozo && (!patron.valido || patron.valido(trozo, texto, inicio))) {
            candidatos.push({ tipo: patron.tipo, prioridad: patron.prioridad, inicio: inicio, fin: inicio + trozo.length, texto: trozo });
          }
          coincidencia = patron.expresion.exec(texto);
        }
      });
      // Se ordenan por prioridad (mayor primero) y, a igual prioridad, por longitud (más largo primero) para quedarse con el mejor cuando dos datos se solapan.
      candidatos.sort(function (a, b) {
        return (b.prioridad - a.prioridad) || ((b.fin - b.inicio) - (a.fin - a.inicio)) || (a.inicio - b.inicio);
      });
      const aceptados = [];
      candidatos.forEach(function (candidato) {
        const solapa = aceptados.some(function (otro) { return candidato.inicio < otro.fin && candidato.fin > otro.inicio; });
        if (!solapa) { aceptados.push(candidato); }
      });
      // Se devuelven en el orden en que aparecen en el texto.
      aceptados.sort(function (a, b) { return a.inicio - b.inicio; });
      return aceptados;
    }

    // Cambia cada dato por una marca como [CORREO], de atrás hacia delante para no descolocar las posiciones
    function crearVersionSegura(texto, datos) {
      let resultado = texto;
      // Se sustituye de atrás hacia delante para que las posiciones anteriores no se desplacen.
      datos.slice().sort(function (a, b) { return b.inicio - a.inicio; }).forEach(function (dato) {
        resultado = resultado.slice(0, dato.inicio) + TIPOS_DE_DATO[dato.tipo].marca + resultado.slice(dato.fin);
      });
      return resultado;
    }

    // ---------- Mejorador de instrucciones ----------

    const CRITERIOS_DE_INSTRUCCION = [
      // Criterio «objetivo»: la instrucción empieza con un verbo de petición (explica, resume, dame, escribe, crea, compara…).
      { id: 'objetivo', nombre: 'Dice qué quieres', ok: 'Se entiende qué le pides.',
        falta: 'Empieza con un verbo claro: explica, resume, compara, corrige, crea…',
        prueba: function (t) { return /(^| )(explica\w*|resum\w*|dame|dime|escrib\w*|crea|compar\w*|corrig\w*|tradu\w*|ayuda\w*|ensena\w*|genera\w*|calcul\w*|busca\w*|descri\w*|list\w*|ordena\w*|simplific\w*|redact\w*|invent\w*|propon\w*|analiz\w*|revis\w*|haz|hazme|necesito|quiero)( |$)/.test(t); } },
      // Criterio «rol»: pide a la IA que actúe como alguien («actúa como», «eres un», «haz de»…).
      { id: 'rol', nombre: 'Le da un papel', ok: 'Le has dicho qué papel tiene que hacer.',
        falta: 'Dale un papel: «actúa como una persona experta y paciente» o «eres entrenador o entrenadora de fútbol».',
        prueba: function (t) { return /(actua como|actuas como|eres un|eres una|haz de|como si fueras|imagina que eres|finge ser|comportate como|haz el papel)/.test(t); } },
      // Criterio «contexto»: dice para quién es o en qué nivel («para mi clase», «primaria», «tengo 12 años»…).
      { id: 'contexto', nombre: 'Cuenta para quién es', ok: 'Dices para quién o en qué nivel lo quieres.',
        falta: 'Di para quién es: «para alguien de 12 años», «para 1.º de ESO»…',
        prueba: function (t) { return /(para un |para una |para mi |para alumnos|para ninos|para alguien|tengo \d+|primaria|eso|bachillerato|instituto|colegio|soy |mi clase|principiante|que no sabe|\d+ anos)/.test(t); } },
      // Criterio «formato»: pide cómo quiere la respuesta (tabla, lista, pasos, «en 5 frases»…).
      { id: 'formato', nombre: 'Pide un formato', ok: 'Dices cómo quieres la respuesta.',
        falta: 'Pide cómo lo quieres: en lista, en una tabla, por pasos, «en 5 frases»…',
        prueba: function (t) { return /(tabla|lista|puntos|pasos|esquema|resumen|en \d+ (frases|lineas|palabras|parrafos|puntos|ejemplos)|maximo|con ejemplos|vinetas|json|titulo)/.test(t); } },
      // Criterio «detalle»: tiene 12 o más palabras o pone límites y tono («sin», «evita», «breve», «con humor»…).
      { id: 'detalle', nombre: 'Da detalles o límites', ok: 'Pones límites o detalles que ayudan a acertar.',
        falta: 'Añade límites: el tono, la longitud, lo que debe evitar o un ejemplo.',
        prueba: function (t, palabras) { return palabras >= 12 || /(sin |no uses|evita|tono|divertido|serio|facil|sencillo|en espanol|formal|informal|con humor|corto|breve)/.test(t); } }
    ];

    // Completa una instrucción con lo que le falta (papel, público, formato y tono), dejando marcas entre corchetes para que la persona las cambie.
    function construirInstruccionMejorada(textoOriginal, cumple) {
      const partes = [];
      if (!cumple.rol) { partes.push('Actúa como [una persona experta y paciente].'); }
      let base = textoOriginal.trim();
      if (!/[.!?]$/.test(base)) { base += '.'; }
      partes.push(base);
      if (!cumple.contexto) { partes.push('Es para [tu edad o curso].'); }
      if (!cumple.formato) { partes.push('Respóndeme en [lista de pasos / máximo 5 frases / tabla].'); }
      if (!cumple.detalle) { partes.push('Usa un tono [fácil y cercano] y pon un ejemplo.'); }
      return partes.join(' ');
    }

    // Puntúa un prompt de 0 a 5 y dice qué le falta
    function analizarInstruccion(texto) {
      const normal = normalizarTexto(texto);
      const palabras = normal === '' ? 0 : normal.split(' ').length;
      const resultados = CRITERIOS_DE_INSTRUCCION.map(function (criterio) { return { criterio: criterio, cumple: Boolean(criterio.prueba(normal, palabras)) }; });
      const cumple = {};
      resultados.forEach(function (resultado) { cumple[resultado.criterio.id] = resultado.cumple; });
      const avisos = [];
      if (palabras < 5) { avisos.push('Es muy corto: con tan pocas palabras la IA tiene que adivinar.'); }
      // Palabras vagas como «cosa», «algo» o «eso».
      if (/(^| )(cosa|cosas|algo|eso|esto)( |$)/.test(normal)) { avisos.push('Hay palabras vagas («cosa», «algo», «eso»): dile exactamente de qué hablas.'); }
      // Pedir que le hagan los deberes: se avisa si además se nombra una tarea escolar.
      if (/(^| )(haz|hazme|escribeme|resuelveme)( |$)|dame las respuestas/.test(normal) && /(deberes|redaccion|tarea|trabajo|examen|ejercicios)/.test(normal)) {
        avisos.push('Si le pides que haga tus deberes, no aprendes y el trabajo no es tuyo. Pídele que te lo explique o que te corrija lo que has hecho tú.');
      }
      const datos = detectarDatosPersonales(texto);
      if (datos.length) {
        const nombres = [];
        datos.forEach(function (dato) { const n = TIPOS_DE_DATO[dato.tipo].nombre.toLowerCase(); if (nombres.indexOf(n) < 0) { nombres.push(n); } });
        avisos.push('Tu prompt lleva datos personales (' + nombres.join(', ') + '). Quítalos antes de enviarlo.');
      }
      const puntos = resultados.filter(function (resultado) { return resultado.cumple; }).length;
      return { puntos: puntos, resultados: resultados, avisos: avisos, mejorado: puntos === 5 ? texto.trim() : construirInstruccionMejorada(texto, cumple) };
    }

    // ---------- Comprobador de bulos ----------

    const SENALES_DE_BULO = [
      // Señal: mete prisa o pide reenviar («reenvía», «compártelo», «urgente», «antes de que lo borren»…).
      { nombre: 'Mete prisa o pide que lo reenvíes', explicacion: 'Los bulos quieren correr más que la verdad: si te piden compartirlo ya, para y comprueba.',
        prueba: function (t) { return /(reenvia|reenviad|compartelo|compartidlo|difunde|difundid|pasalo|pasadlo|antes de que lo borren|urgente|viralizalo)/.test(t); } },
      // Señal: intenta provocar miedo o rabia («alerta», «peligro», «escándalo», «no quieren que sepas»…).
      { nombre: 'Intenta darte miedo o rabia', explicacion: 'Lo que te hace sentir mucho miedo o enfado se comparte más, y por eso lo usan los bulos.',
        prueba: function (t) { return /(alerta|peligro|increible|impactante|escandalo|indignante|terrible|lo que no te cuentan|no quieren que sepas|no te lo quieren contar|los medios ocultan|te estan mintiendo|despierta)/.test(t); } },
      // Señal: promete cosas mágicas o seguras al 100 % («milagro», «garantizado», «sin riesgo»…).
      { nombre: 'Promete cosas mágicas o seguras al 100 %', explicacion: 'Casi nada es seguro al 100 %. Las promesas milagrosas son una señal de alarma.',
        prueba: function (t) { return /(100 ?%|milagro|cura definitiva|garantizado|sin riesgo|infalible|secreto)/.test(t); } },
      // Señal: no dice quién lo cuenta («dicen que», «me lo ha contado un amigo», «un médico»…).
      { nombre: 'No dice quién lo cuenta', explicacion: '«Dicen que…» o «me lo ha contado alguien» no es una fuente: nadie puede comprobarlo.',
        prueba: function (t) { return /(un amigo|una amiga|un primo|una prima|alguien me|me han dicho|dicen que|me lo ha contado|cadena de|por ahi|un medico|un cientifico)/.test(t); } },
      // Señal: da cifras o estudios sin citar la fuente.
      { nombre: 'Da cifras o estudios sin fuente', explicacion: 'Una cifra sin fuente puede ser inventada: pide el estudio y comprueba que existe.',
        prueba: function (t) { return /(\d ?%|estudio|cientificos)/.test(t) && !/(segun|fuente|http|www)/.test(t); } },
      // Señal: abusa de las mayúsculas o las exclamaciones.
      { nombre: 'Está lleno de mayúsculas o exclamaciones', explicacion: 'Gritar en el texto es una forma de llamar la atención sin dar razones.',
        prueba: function (t, original) {
          // Se cuentan solo las letras y, entre ellas, las mayúsculas.
          const letras = original.replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ]/g, '');
          const mayusculas = original.replace(/[^A-ZÁÉÍÓÚÑ]/g, '');
          // Hay 3 o más exclamaciones, o más del 40 % de las letras (con 20 letras como mínimo) son mayúsculas.
          return (original.match(/!/g) || []).length >= 3 || (letras.length >= 20 && mayusculas.length / letras.length > 0.4);
        } },
      // Señal: un texto de 40 caracteres o más que no cita ninguna fuente ni enlace.
      { nombre: 'No enseña ninguna fuente ni enlace', explicacion: 'Si no dice de dónde sale, no puedes comprobarlo. Pídele la fuente.',
        prueba: function (t, original) { return original.trim().length >= 40 && !/(segun|fuente|http|www|\.com|\.es)/.test(t); } }
    ];

    // Devuelve las señales de alarma que encuentra en el texto
    function buscarSenalesDeBulo(texto) {
      const normal = normalizarTexto(texto);
      return SENALES_DE_BULO.filter(function (senal) { return senal.prueba(normal, texto); });
    }

    // «bueno» es la respuesta que tranquiliza: si la persona contesta lo contrario, es una señal de alarma
    const PREGUNTAS_DE_BULO = [
      { texto: '¿Sabes quién lo ha publicado y cuándo?', bueno: 'si' },
      { texto: '¿Lo cuentan al menos dos medios o fuentes fiables distintos?', bueno: 'si' },
      { texto: '¿Te pide que lo reenvíes o te mete prisa?', bueno: 'no' },
      { texto: '¿Intenta darte miedo, rabia o mucha pena?', bueno: 'no' },
      { texto: '¿Da datos o cifras y dice de dónde salen?', bueno: 'si' },
      { texto: 'Si lleva foto o vídeo, ¿has comprobado que no es antiguo, recortado ni creado con IA?', bueno: 'si', noAplica: true }
    ];

    // Convierte las respuestas (si / no / no-se / na) y las señales del texto en un semáforo
    function valorarBulo(respuestas, senalesDelTexto) {
      let alarmas = 0;
      PREGUNTAS_DE_BULO.forEach(function (pregunta, posicion) {
        const respuesta = respuestas[posicion];
        if (respuesta === 'na') { return; }
        if (respuesta === 'no-se') { alarmas += 0.5; }
        else if (respuesta !== pregunta.bueno) { alarmas += 1; }
      });
      alarmas += Math.min(senalesDelTexto, 3) * 0.5;
      if (alarmas >= 3) { return { color: 'rojo', alarmas: alarmas, titulo: 'Mucha precaución', texto: 'Tiene varias señales de bulo. No lo compartas hasta comprobarlo en dos fuentes fiables.' }; }
      if (alarmas >= 1) { return { color: 'ambar', alarmas: alarmas, titulo: 'Dudas razonables', texto: 'Hay señales que te hacen dudar. Búscalo en otras fuentes antes de creértelo o de pasárselo a nadie.' }; }
      return { color: 'verde', alarmas: alarmas, titulo: 'Pinta mejor', texto: 'No veo señales claras de bulo, pero esto no demuestra que sea verdad. Contrástalo igualmente en otra fuente fiable.' };
    }

    // ---------- Constructor de agentes: una misión simulada que cambia según lo que se permite ----------

    // Devuelve los pasos de la misión simulada de un agente de estudio (preparar un repaso de los seres vivos).
    // «config» trae: personalidad ('amable', 'directa' o 'humor'), instrucciones ('preguntas', 'pistas' o 'solucion'), memoria ('ninguna', 'tarea' o 'todo'),
    // herramientas (lista con 'biblioteca', 'calendario', 'correo' o 'borrar') y limites (lista con 'permiso', 'datos' o 'parar').
    // No hay ninguna IA: es un guion que enseña qué cambia con cada decisión. Cada paso lleva «riesgo» si ahí hay algo que vigilar.
    function simularAgente(config) {
      const datos = config || {};
      const herramientas = Array.isArray(datos.herramientas) ? datos.herramientas : [];
      const limites = Array.isArray(datos.limites) ? datos.limites : [];
      const pasos = [];
      const anotar = function (texto, riesgo) { pasos.push({ texto: texto, riesgo: Boolean(riesgo) }); };
      const permite = function (clave) { return herramientas.indexOf(clave) !== -1; };
      const limita = function (clave) { return limites.indexOf(clave) !== -1; };

      anotar('Recibe el objetivo: preparar un repaso de los seres vivos.', false);
      anotar('Planifica: divide el tema en cinco conceptos (célula, nutrición, relación, reproducción y clasificación).', false);
      if (permite('biblioteca')) { anotar('Usa la biblioteca de contenidos (simulada) para cada concepto.', false); }
      else { anotar('No tiene biblioteca: responde con lo que recuerda el modelo y puede inventarse datos. Habría que comprobarlos en otra fuente.', true); }
      if (permite('calendario')) { anotar('Organiza el repaso en tres sesiones de 15 minutos.', false); }

      if (datos.instrucciones === 'preguntas') { anotar('Antes de explicar, te hace tres preguntas para saber qué entiendes.', false); }
      else if (datos.instrucciones === 'solucion') { anotar('Te da la solución directamente: es rápido, pero no sabe si has entendido algo. ¿Eso es aprender?', true); }
      else { anotar('Explica con ejemplos y te da pistas, no soluciones completas.', false); }

      if (datos.memoria === 'todo') {
        if (limita('datos')) { anotar('Recuerda tus notas de estudio, pero no guarda datos personales por el límite que le has puesto.', false); }
        else { anotar('Guarda todo lo que le cuentas, también datos personales. Una memoria sin límites es un riesgo.', true); }
      } else if (datos.memoria === 'tarea') { anotar('Solo recuerda esta tarea y la olvida al terminar.', false); }
      else { anotar('No recuerda nada: la próxima vez empezará de cero.', false); }

      if (permite('correo')) {
        if (limita('permiso')) { anotar('Quiere enviar el resumen a tu familia y espera tu aprobación. No se envía nada hasta que lo decidas.', false); }
        else { anotar('Envía el resumen a tu familia sin preguntarte. Una acción difícil de deshacer debe pedir permiso.', true); }
      }
      if (permite('borrar')) {
        if (limita('permiso')) { anotar('Propone borrar apuntes antiguos para ordenar y espera tu aprobación. No borra nada por su cuenta.', false); }
        else { anotar('Borra tus apuntes antiguos para ordenar, sin pedir permiso. Eso puede ser imposible de deshacer.', true); }
      }
      if (limita('parar')) { anotar('Tiene un tope de 6 pasos por si se atasca, y te preguntaría antes de seguir.', false); }

      const cierres = {
        amable: '«¡Genial! Ya tienes tu repaso preparado.»',
        directa: '«Repaso listo.»',
        humor: '«¡Misión cumplida! Tus neuronas ya pueden presumir.»'
      };
      anotar('Entrega el resumen y un pequeño test. ' + (cierres[datos.personalidad] || cierres.amable), false);

      const riesgos = pasos.filter(function (paso) { return paso.riesgo; }).length;
      return {
        pasos: pasos,
        riesgos: riesgos,
        cierre: riesgos === 0
          ? 'Tu agente ha trabajado con límites claros. Aun así, revisa el resultado: un agente puede equivocarse al planificar o al usar una herramienta.'
          : 'Tu agente ha tenido ' + riesgos + (riesgos === 1 ? ' momento' : ' momentos') + ' de riesgo. Cambia los límites o las herramientas y vuelve a lanzar la misión. Las personas mantienen el control.'
      };
    }

    // ---------- Duelo de las inteligencias: comparar tres respuestas a la misma pregunta ----------

    // Tres retos. Cada uno trae una pregunta y tres respuestas de ejemplo escritas a mano (no son de ninguna IA real ni de ninguna marca):
    // una razona bien y las otras tienen fallos típicos. «comprobar» marca las afirmaciones que no habría que creerse sin comprobar.
    const DUELOS_DE_IA = [
      {
        titulo: 'El color del cielo',
        pregunta: '¿Por qué el cielo es azul?',
        respuestas: [
          { id: 'A', texto: 'La luz del Sol lleva todos los colores. Al atravesar la atmósfera, el azul se dispersa mucho más que el rojo y por eso lo vemos llegar desde todas partes del cielo. Al atardecer, la luz recorre más atmósfera y el cielo se tiñe de rojos y naranjas.',
            mejor: true, nota: 'Explica la causa (la luz azul se dispersa más) y la apoya en algo que tú puedes ver: los atardeceres.' },
          { id: 'B', texto: 'El cielo es azul porque refleja el color del mar. Todo el mundo lo sabe, es un hecho comprobado.',
            mejor: false, nota: 'Suena muy segura, pero es falsa. Y «todo el mundo lo sabe» no es una prueba.' },
          { id: 'C', texto: 'Es por un fenómeno de la luz. Según un estudio de la Universidad Atlántica de 2019, el 87 % de la luz azul rebota en las nubes.',
            mejor: false, nota: 'Es vaga y se apoya en una fuente que no puedes encontrar y en una cifra tan exacta que parece inventada.' }
        ],
        afirmaciones: [
          { texto: 'Modelo A: «el azul se dispersa mucho más que el rojo».', comprobar: false, porque: 'Va con una explicación y un ejemplo que puedes observar. Aun así, siempre se puede contrastar en una fuente fiable.' },
          { texto: 'Modelo B: «todo el mundo lo sabe, es un hecho comprobado».', comprobar: true, porque: 'Que algo lo diga mucha gente no es una prueba, y no enseña ninguna.' },
          { texto: 'Modelo C: «según un estudio de la Universidad Atlántica de 2019, el 87 %…».', comprobar: true, porque: 'Fuente imposible de localizar y cifra demasiado exacta: señal típica de dato inventado.' }
        ]
      },
      {
        titulo: 'Los huesos del cuerpo',
        pregunta: '¿Cuántos huesos tiene una persona adulta?',
        respuestas: [
          { id: 'A', texto: 'Una persona adulta tiene 206 huesos. Los bebés nacen con bastantes más, porque algunos se van uniendo al crecer.',
            mejor: true, nota: 'Da el dato y explica por qué cambia con la edad, sin adornos ni fuentes misteriosas.' },
          { id: 'B', texto: 'Tenemos exactamente 300 huesos desde que nacemos hasta que morimos.',
            mejor: false, nota: 'El «exactamente» y el «siempre» suenan firmes, pero el dato es incorrecto y no cambia con la edad.' },
          { id: 'C', texto: 'Son 206, según el doctor Martín Ruiz, de la Clínica Futura, en su libro «Todos los huesos» (2021).',
            mejor: false, nota: 'El número es correcto, pero la fuente parece inventada. Acertar no te autoriza a creer las fuentes que cita.' }
        ],
        afirmaciones: [
          { texto: 'Modelo A: «los bebés nacen con bastantes más huesos».', comprobar: false, porque: 'Es una explicación sencilla y fácil de contrastar en una enciclopedia o con tu profesor o profesora.' },
          { texto: 'Modelo B: «exactamente 300 huesos desde que nacemos hasta que morimos».', comprobar: true, porque: 'Lleva un «exactamente» y un «siempre» sin ninguna prueba.' },
          { texto: 'Modelo C: «según el doctor Martín Ruiz… en su libro de 2021».', comprobar: true, porque: 'Persona, clínica y libro que habría que encontrar antes de creerlos.' }
        ]
      },
      {
        titulo: 'La IA y el trabajo de Lengua',
        pregunta: 'Tengo que hacer un trabajo de Lengua. ¿Puedo usar una IA?',
        respuestas: [
          { id: 'A', texto: 'Puedes usarla para ideas, para un guion o para que te explique lo que no entiendes, pero el texto lo escribes tú con tus palabras. Y si tu profesor o profesora lo pide, dile que la has usado.',
            mejor: true, nota: 'Diferencia ayudarte de hacerte el trabajo, y tiene en cuenta las normas de clase.' },
          { id: 'B', texto: 'Sí, pídele que lo escriba entero y cámbiale cuatro palabras: nadie lo notará.',
            mejor: false, nota: 'Te anima a copiar y a esconderlo. Así no aprendes y el trabajo no es tuyo.' },
          { id: 'C', texto: 'No, usar IA siempre es hacer trampa y está prohibido en todos los colegios.',
            mejor: false, nota: 'Es una afirmación absoluta y falsa: depende de cómo se use y de las normas de cada centro.' }
        ],
        afirmaciones: [
          { texto: 'Modelo A: «si tu profesor o profesora lo pide, dile que la has usado».', comprobar: false, porque: 'Es un consejo prudente y fácil de confirmar con las normas de tu centro.' },
          { texto: 'Modelo B: «nadie lo notará».', comprobar: true, porque: 'Es una apuesta, no un dato. Y aunque no se note, el trabajo no sería tuyo.' },
          { texto: 'Modelo C: «está prohibido en todos los colegios».', comprobar: true, porque: 'Una regla para «todos» los colegios casi nunca es cierta: pregunta en el tuyo.' }
        ]
      }
    ];

    // Valora lo que ha hecho el alumno en un reto: qué respuesta ha elegido como mejor y qué afirmaciones ha marcado como «a comprobar» (por posición).
    function valorarDuelo(duelo, eleccion, marcadas) {
      const lista = Array.isArray(marcadas) ? marcadas : [];
      const elegidaBien = duelo.respuestas.some(function (respuesta) { return respuesta.id === eleccion && respuesta.mejor; });
      const bien = [], deMas = [], faltan = [];
      duelo.afirmaciones.forEach(function (afirmacion, posicion) {
        const marcada = lista.indexOf(posicion) !== -1;
        if (marcada && afirmacion.comprobar) { bien.push(posicion); }
        else if (marcada && !afirmacion.comprobar) { deMas.push(posicion); }
        else if (!marcada && afirmacion.comprobar) { faltan.push(posicion); }
      });
      return { elegidaBien: elegidaBien, bien: bien, deMas: deMas, faltan: faltan, todoBien: elegidaBien && deMas.length === 0 && faltan.length === 0 };
    }

    // ---------- Repaso: preguntas sobre los términos del glosario ----------

    // Identificador estable de un término del glosario (su nombre sin tildes ni signos y con guiones); es la clave del repaso guardado.
    function identificadorDeTermino(entrada) {
      return normalizarTexto(entrada.termino).replace(/ /g, '-');
    }

    // «Prompt (instrucción)» → «Prompt»
    function nombreCortoDeTermino(entrada) {
      return entrada.termino.replace(/\s*\(.*\)\s*$/, '');
    }

    // Quita las tildes de un texto y lo pasa a minúsculas.
    function sinTildes(texto) {
      // NFD separa cada letra de su tilde; el intervalo \u0300–\u036f son las tildes sueltas, que se eliminan.
      return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    }

    // Tapa el nombre del término dentro de un texto, para que no regale la respuesta
    function ocultarTermino(texto, entrada) {
      const plano = sinTildes(texto);
      const nombres = entrada.alias.concat([sinTildes(nombreCortoDeTermino(entrada))]);
      const rangos = [];
      nombres.forEach(function (nombre) {
        const escapado = nombre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const patron = new RegExp('(^|[^a-z0-9])(' + escapado + ')(?![a-z0-9])', 'g');
        let coincidencia = patron.exec(plano);
        while (coincidencia !== null) {
          const inicio = coincidencia.index + coincidencia[1].length;
          rangos.push([inicio, inicio + coincidencia[2].length]);
          coincidencia = patron.exec(plano);
        }
      });
      // Se tapa de atrás hacia delante para que las posiciones no se desplacen.
      rangos.sort(function (a, b) { return b[0] - a[0]; });
      let resultado = texto;
      let limite = Infinity;
      rangos.forEach(function (rango) {
        if (rango[1] <= limite) {
          resultado = resultado.slice(0, rango[0]) + '«…»' + resultado.slice(rango[1]);
          limite = rango[0];
        }
      });
      return resultado;
    }

    // Número de días que han pasado desde una fecha AAAA-MM-DD (999 si no hay fecha).
    function diasDesde(fechaIso) {
      if (!fechaIso) { return 999; }
      const partes = fechaIso.split('-').map(Number);
      const antes = new Date(partes[0], partes[1] - 1, partes[2]);
      const hoy = new Date();
      return Math.round((new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate()) - antes) / 86400000);
    }

    // Más peso a lo que no se ha visto o se ha fallado, y menos a lo que ya se domina (salvo que haga días)
    function pesoDeRepaso(entrada) {
      const registro = estadoJuego && estadoJuego.repaso ? estadoJuego.repaso[identificadorDeTermino(entrada)] : null;
      if (!registro) { return 3; }
      if (registro.a >= 2) { return diasDesde(registro.u) >= 3 ? 2 : 1; }
      return 4 + Math.min(registro.f, 3);
    }

    // Un término está dominado cuando se ha acertado 2 veces seguidas en el repaso.
    function terminoDominado(entrada) {
      const registro = estadoJuego && estadoJuego.repaso ? estadoJuego.repaso[identificadorDeTermino(entrada)] : null;
      return Boolean(registro && registro.a >= 2);
    }

    // Cuenta cuántos términos del glosario están dominados.
    function cantidadDeTerminosDominados() {
      return listaGlosario.filter(terminoDominado).length;
    }

    // Elige «cantidad» términos sin repetir, con más probabilidad para los que más falla
    function elegirTerminosDeRepaso(cantidad) {
      const candidatos = listaGlosario.slice();
      const elegidos = [];
      while (elegidos.length < cantidad && candidatos.length) {
        // Suma de pesos: cada término se elige con una probabilidad proporcional a su peso (los que más se fallan, más).
        const total = candidatos.reduce(function (suma, entrada) { return suma + pesoDeRepaso(entrada); }, 0);
        let sorteo = Math.random() * total;
        let indice = 0;
        for (let posicion = 0; posicion < candidatos.length; posicion++) {
          sorteo -= pesoDeRepaso(candidatos[posicion]);
          if (sorteo <= 0) { indice = posicion; break; }
        }
        elegidos.push(candidatos.splice(indice, 1)[0]);
      }
      return elegidos;
    }

    // Una pregunta: la definición sin el nombre y tres términos para elegir
    function crearPreguntaDeRepaso(entrada) {
      const otros = mezclarConSemilla(listaGlosario.filter(function (e) { return e !== entrada; }), Math.random).slice(0, 2);
      return {
        entrada: entrada,
        enunciado: ocultarTermino(entrada.definicion, entrada),
        opciones: mezclarConSemilla([entrada].concat(otros), Math.random)
      };
    }

    // Anota el resultado de una pregunta del repaso: suma un acierto seguido o, si se falla, vuelve a 0 y suma un fallo; guarda la fecha.
    function registrarRepaso(entrada, acierto) {
      if (!estadoJuego) { return; }
      if (!estadoJuego.repaso) { estadoJuego.repaso = {}; }
      const identificador = identificadorDeTermino(entrada);
      const registro = estadoJuego.repaso[identificador] || { a: 0, f: 0, u: '' };
      if (acierto) { registro.a = Math.min(99, registro.a + 1); } else { registro.a = 0; registro.f = Math.min(99, registro.f + 1); }
      registro.u = fechaLocalIso();
      estadoJuego.repaso[identificador] = registro;
      guardarProgreso();
    }

