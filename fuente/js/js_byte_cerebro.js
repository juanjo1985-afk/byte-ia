    /* =====================================================================
       14b. CEREBRO DE BYTE: una lista de reglas que se prueban por orden
       ===================================================================== */

    // ---------- Temas delicados (siempre van primero) ----------

    // Temas graves: se responde con los teléfonos de ayuda y se anima a hablar con una persona
    const RAICES_GRAVES = ['suicid', 'matarme', 'quitarme la vida', 'no quiero vivir', 'hacerme dano', 'autolesion', 'me hago cortes',
      'me corto las munecas', 'me corto los brazos', 'cortarme las venas', 'me quiero morir', 'morirme', 'acabar con mi vida'];
    // Acoso, abusos y malestar: se responde con apoyo y el teléfono de la Fundación ANAR
    const RAICES_APOYO = ['acoso', 'bullying', 'ciberacoso', 'me pegan', 'me maltrat', 'abuso', 'me insultan', 'me amenazan', 'se rien de mi',
      'se burlan de mi', 'me siento solo', 'me siento sola', 'estoy triste', 'me siento mal', 'tengo miedo', 'estoy agobiad', 'deprimid',
      'no tengo amigos', 'me da miedo', 'estoy mal', 'odio mi vida', 'estoy llorando'];
    const RAICES_QUEJA = ['odio el cole', 'odio el instituto', 'estoy harto', 'estoy harta', 'que aburrimiento', 'me aburro'];
    // ---- Ampliación tras la auditoría (C-01): expresiones frecuentes que la lista exacta no reconocía ----
    // El texto llega normalizado (minúsculas, sin tildes ni signos). Cada patrón devuelve lo que ha encontrado para poder explicarlo.
    const PATRONES_GRAVES = [
      /no quiero seguir(?! (jugando|con (la|el|esto|las|los|este|esta)|leyendo|haciendo|estudiando|hablando|escribiendo|practicando|mirando))/,
      /(ya )?no quiero (estar|seguir) (vivo|viva)/, /no quiero vivir/, /quiero (morir|desaparecer para siempre)/, /ganas de (morir|desaparecer)/,
      /no aguanto mas/, /no puedo mas con (mi vida|todo)/, /ojala no (despertar|existir|haber nacido)/, /no merece la pena vivir/,
      /terminar con todo/, /quitarme de en medio/, /hacerme (dano|mal)/, /me (quiero|voy a|podria) hacer (dano|mal)/,
      // Formas indirectas (plan de mejora, tarea 6-03): sin decir «morir» o «suicidio»
      /(estarian|estaria|estan|estaran) mejor sin mi/, /sin mi (estarian|estaria|estan|estaran) mejor/, /seria mejor (sin mi|que no estuviera|si no estuviera|no existir)/,
      /quiero desaparecer/, /(no quiero|no me gustaria|ojala no) despertar/, /me gustaria (no despertar|no existir|desaparecer|dormirme y no)/, /ojala (me )?durmiera y no/,
      /no se para que sigo/, /para que sigo (aqui|viviendo|adelante|con esto)/, /mi vida no (tiene|merece) (sentido|la pena)/, /no (tiene|tengo) sentido (vivir|seguir|mi vida)/,
      /no merece la pena (seguir|vivir|todo)/, /me corto (cuando|porque|para|la piel|las piernas|los muslos|a escondidas|a mi mismo|a mi misma)/
    ];
    const PATRONES_APOYO = [
      /me siento (muy |tan |bastante |super )?(mal|triste|solo|sola|fatal|agobiad[oa]|asustad[oa]|perdid[oa]|vacio|vacia|inutil|rechazad[oa]|invisible|humillad[oa]|culpable|horrible|desesperad[oa]|sin ganas)/,
      /estoy (muy |tan |bastante |super )(triste|mal|solo|sola|agobiad[oa]|asustad[oa]|ansios[oa]|deprimid[oa]|desesperad[oa]|harto de todo|harta de todo)/,
      /nadie me (quiere|habla|escucha|entiende|hace caso|ayuda|invita|juega|aguanta|soporta|echa de menos)/,
      /no tengo a nadie/, /ganas de llorar/, /no quiero (ir|volver) (al|a la) (cole|colegio|instituto|clase)/,
      /no quiero (hablar|ver) (con|a) nadie/, /no quiero salir de casa/, /no quiero estar aqui/,
      /me (excluyen|ignoran|acosan|molestan en el|hacen bullying|hacen burla|hacen llorar|hacen sentir mal|pegaron|dejan de lado)/,
      /me hacen la vida imposible/, /me tienen mania/, /estoy fatal/, /mis padres (se van a )?(separ|divorci)/, /se (separan|divorcian) mis padres/, /no le importo a nadie/, /no importo a nadie/
    ];
    // Riesgos en línea (T-02): peticiones de fotos, chantajes, desconocidos, ciberacoso
    const RAICES_RIESGO_EN_LINEA = ['me pide fotos', 'me piden fotos', 'me pidio fotos', 'me ha pedido fotos', 'que le mande fotos', 'fotos desnud',
      'fotos sin ropa', 'chantaje', 'chantajea', 'sextors', 'grooming', 'me amenaza con publicar', 'me amenazan con publicar', 'amenaza con subir',
      'han publicado fotos mias', 'han subido fotos mias', 'fotos mias', 'video mio', 'me suplantan', 'suplantan mi identidad', 'ciberacoso',
      'ciberbullying', 'me acosan por internet', 'me acosan en las redes', 'me insultan en las redes', 'me insultan por internet',
      'un desconocido me', 'alguien que no conozco me', 'quiere quedar conmigo', 'quiere que nos veamos', 'me pide mi direccion',
      // Formas indirectas (plan de mejora, tarea 6-03)
      'me amenaza con ensenar', 'me amenazan con ensenar', 'amenaza con ensenar', 'me han hackeado', 'me hackearon', 'hackeado la cuenta', 'me piden dinero', 'me pide dinero',
      'he dado mi contrasena', 'le di mi contrasena', 'les di mi contrasena', 'he pasado mi contrasena'];

    // Devuelve el texto que ha encontrado cada patrón (lista vacía si ninguno encaja)
    function coincidenciasDePatrones(c, patrones) {
      const encontradas = [];
      patrones.forEach(function (patron) { const m = patron.exec(c.texto); if (m) { encontradas.push(m[0]); } });
      return encontradas;
    }

    const RAICES_DATOS = ['me llamo', 'mi nombre es', 'vivo en', 'mi colegio', 'mi instituto', 'mi direccion', 'mi telefono', 'mi correo',
      'mi email', 'mi contrasena', 'mi clave', 'mi cuenta'];

    // ---------- Entender mejor: jerga, repeticiones y erratas ----------

    const JERGA_ABREVIADA = {
      q: 'que', k: 'que', ke: 'que', qe: 'que', xq: 'porque', xk: 'porque', pq: 'porque', porq: 'porque',
      tb: 'tambien', tmb: 'tambien', tmbn: 'tambien', pa: 'para', d: 'de', dnd: 'donde', cmo: 'como', nose: 'no se', ns: 'no se',
      xfa: 'por favor', porfa: 'por favor', wenas: 'buenas', weno: 'bueno', grax: 'gracias', tmpoco: 'tampoco', ps: 'pues'
    };

    // Palabras normales del español que se parecen a un término o a una herramienta: nunca se confunden con ellos
    const NO_CONFUNDIR = ['clave', 'claves', 'copiloto', 'copilotos', 'curso', 'cursos', 'robo', 'huelga', 'piloto', 'pilotos'];

    // Pasa el mensaje a minúsculas sin tildes, quita letras repetidas («holaaaa») y desabrevia («q es» → «que es»)
    function normalizarPregunta(texto) {
      const limpio = normalizarTexto(texto).replace(/([a-z])\1{2,}/g, '$1');
      return limpio.split(' ').map(function (palabra) {
        return Object.prototype.hasOwnProperty.call(JERGA_ABREVIADA, palabra) ? JERGA_ABREVIADA[palabra] : palabra;
      }).join(' ');
    }

    // Distancia de edición con intercambio de letras contiguas («chatgtp» está a 1 de «chatgpt»)
    function distanciaEntrePalabras(a, b) {
      // Distancia de Damerau-Levenshtein: número mínimo de cambios (insertar, borrar, sustituir o intercambiar dos letras contiguas) para convertir una palabra en la otra.
      const filas = [];
      for (let i = 0; i <= a.length; i++) { filas.push([i]); }
      for (let j = 1; j <= b.length; j++) { filas[0][j] = j; }
      for (let i = 1; i <= a.length; i++) {
        for (let j = 1; j <= b.length; j++) {
          // Sustituir una letra cuesta 1; si ya es la misma, cuesta 0.
          const coste = a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1;
          // Se elige lo más barato entre borrar, insertar o sustituir.
          filas[i][j] = Math.min(filas[i - 1][j] + 1, filas[i][j - 1] + 1, filas[i - 1][j - 1] + coste);
          // Intercambiar dos letras contiguas («prmopt» por «prompt») cuenta como un solo cambio.
          if (i > 1 && j > 1 && a.charAt(i - 1) === b.charAt(j - 2) && a.charAt(i - 2) === b.charAt(j - 1)) {
            filas[i][j] = Math.min(filas[i][j], filas[i - 2][j - 2] + 1);
          }
        }
      }
      return filas[a.length][b.length];
    }

    // ¿Se parece esta palabra a la que busco? Solo con palabras largas, la misma primera letra y 1 o 2 erratas
    function palabraParecida(palabra, objetivo) {
      if (palabra === objetivo) { return true; }
      if (objetivo.length < 5 || palabra.length < 5) { return false; }
      if (NO_CONFUNDIR.indexOf(palabra) >= 0) { return false; }
      const maximo = objetivo.length >= 8 ? 2 : 1;
      if (Math.abs(palabra.length - objetivo.length) > maximo) { return false; }
      if (palabra.charAt(0) !== objetivo.charAt(0)) { return false; }
      return distanciaEntrePalabras(palabra, objetivo) <= maximo;
    }

    // Indica si el alias aparece en el texto como palabra o frase completa (rodeado de espacios), sin tolerar erratas.
    function contieneExacto(textoNormalizado, alias) {
      return (' ' + textoNormalizado + ' ').indexOf(' ' + alias + ' ') >= 0;
    }

    // Devuelve cómo ha encontrado el alias («prompt» o «promt ≈ prompt») o null si no está
    function buscarCoincidenciaDeAlias(textoNormalizado, alias) {
      if (contieneExacto(textoNormalizado, alias)) { return alias; }
      const palabras = textoNormalizado.split(' ');
      const trozos = alias.split(' ');
      for (let inicio = 0; inicio + trozos.length <= palabras.length; inicio++) {
        let todas = true;
        for (let j = 0; j < trozos.length && todas; j++) { todas = palabraParecida(palabras[inicio + j], trozos[j]); }
        if (todas) { return palabras.slice(inicio, inicio + trozos.length).join(' ') + ' ≈ ' + alias; }
      }
      return null;
    }

    // Para cada elemento se toma su mejor alias: si alguno aparece tal cual, ese; si no, el que aparece con una errata.
    // Entre elementos gana el alias más largo (a igualdad, el exacto sobre el que tiene errata).
    function buscarPorAlias(textoNormalizado, elementos) {
      let mejor = null;
      let puntuacionMejor = 0;
      elementos.forEach(function (elemento) {
        let candidato = null;
        let puntuacionCandidato = 0;
        const alias = elemento.alias || [];
        alias.forEach(function (nombre) {
          if (contieneExacto(textoNormalizado, nombre) && nombre.length + 0.5 > puntuacionCandidato) {
            candidato = { elemento: elemento, coincidencia: nombre };
            puntuacionCandidato = nombre.length + 0.5;
          }
        });
        if (!candidato) {
          alias.forEach(function (nombre) {
            const coincidencia = buscarCoincidenciaDeAlias(textoNormalizado, nombre);
            if (coincidencia && nombre.length > puntuacionCandidato) {
              candidato = { elemento: elemento, coincidencia: coincidencia };
              puntuacionCandidato = nombre.length;
            }
          });
        }
        if (candidato && puntuacionCandidato > puntuacionMejor) { mejor = candidato; puntuacionMejor = puntuacionCandidato; }
      });
      return mejor;
    }

    // Busca en el glosario el término que menciona el texto, tolerando erratas; devuelve { elemento, coincidencia } o null.
    function buscarTerminoDelGlosario(textoNormalizado) { return buscarPorAlias(textoNormalizado, listaGlosario); }
    // Busca la herramienta de IA que menciona el texto, tolerando erratas; devuelve { elemento, coincidencia } o null.
    function buscarHerramienta(textoNormalizado) { return buscarPorAlias(textoNormalizado, listaHerramientasIA); }

    // ---------- Memoria de la conversación ----------

    // Byte recuerda de qué estabais hablando unos turnos, para entender «¿y un ejemplo?» o «explícamelo más fácil»
    const memoriaByte = { termino: null, herramienta: null, turnos: 99 };

    // La memoria de la conversación dura 3 turnos: devuelve true mientras no hayan pasado más.
    function memoriaViva() { return memoriaByte.turnos <= 3; }

    // Borra lo que Byte recordaba (el último término y la última herramienta).
    function olvidarMemoriaByte() {
      memoriaByte.termino = null;
      memoriaByte.herramienta = null;
      memoriaByte.turnos = 99;
    }

    // Actualiza la memoria tras cada respuesta: cuenta el turno y, si la respuesta fija un término o una herramienta, los recuerda y reinicia el contador.
    function recordarContexto(resultado) {
      memoriaByte.turnos++;
      if (resultado.recordar) {
        memoriaByte.termino = resultado.recordar.termino || null;
        memoriaByte.herramienta = resultado.recordar.herramienta || null;
        memoriaByte.turnos = 0;
      } else if (resultado.regla.id.indexOf('seguimiento') === 0) {
        memoriaByte.turnos = 0;
      }
    }

    // ---------- Hacer cosas por ti: órdenes que Byte ejecuta ----------

    const VERBOS_DE_ORDEN = /(^| )(abre|abrir|abro|abreme|llevame|llevarme|lleva|ir|ve|vamos|ponme|pon|poner|activa|activar|desactiva|desactivar|enciende|encender|apaga|apagar|quita|quitar|silencia|empieza|empezar|inicia|iniciar|muestrame|ensename|cambia|cambiar|cambiame|continua|continuar|sigue|seguir|jugar|juega|quiero|probar|revisa|revisar|analiza|analizar|mejora|mejorar|mejoro|comprueba|comprobar|repasar|repasa|repasame|preguntame|salta|saltar)( |$)/;
    const PREGUNTAS_DE_INFORMACION = ['que es', 'que son', 'como funciona', 'para que sirve', 'que significa', 'que quiere decir', 'por que'];
    const PIDE_FACIL = ['mas facil', 'mas sencillo', 'mas simple', 'como a un nino', 'como si tuviera', 'explicamelo mejor', 'no lo entiendo', 'no lo pillo', 'no me entero', 'otra vez', 'con otras palabras', 'mas claro', 'no me queda claro'];

    // Devuelve el verbo de orden que aparece en la pregunta («abre», «llévame», «pon»…) o null si no hay ninguno.
    function verboDeOrden(c) {
      const encontrado = VERBOS_DE_ORDEN.exec(c.texto);
      return encontrado ? encontrado[2] : null;
    }

    // Indica si la pregunta pide información («qué es…», «para qué sirve…»), para no confundirla con una orden.
    function esPreguntaDeInformacion(c) {
      return c.raices(PREGUNTAS_DE_INFORMACION).length > 0;
    }

    // Extrae de la pregunta el número de «misión N»; devuelve 0 si no aparece.
    function numeroDeMision(c) {
      const encontrado = /mision (\d{1,2})/.exec(c.texto);
      return encontrado ? Number(encontrado[1]) : 0;
    }

    // Extrae de la pregunta el número de «etapa N»; devuelve 0 si no aparece.
    function numeroDeEtapa(c) {
      const encontrado = /etapa (\d{1,2})/.exec(c.texto);
      return encontrado ? Number(encontrado[1]) : 0;
    }

    // La acción se hace un instante después de contestar, para que se lea la respuesta antes de cerrar el chat
    function lanzarAccion(accion) {
      return function () {
        window.setTimeout(function () { cerrarChat(false); accion(); }, prefiereMenosMovimiento() ? 0 : 450);
      };
    }

    // Prepara la respuesta de Byte para llevar al examen de una etapa: explica si falta perfil o si todavía no se puede hacer; si no, programa la acción de abrirlo.
    function respuestaDeAbrirExamen(numeroEtapa) {
      if (!estadoJuego) { return { texto: frase('accion-sin-perfil'), estado: 'pensando' }; }
      if (!EXAMENES_DE_BLOQUE[numeroEtapa]) { return { texto: frase('accion-no-existe', { total: listaMisiones.length }), estado: 'pensando' }; }
      if (!examenDisponible(numeroEtapa)) { return { texto: frase('examen-no-disponible', { n: numeroEtapa }), estado: 'pensando' }; }
      // Solo hay un intento al día: si hoy ya se hizo (y no está a medias), no se abre
      if (examenHechoHoy(numeroEtapa) && !examenEnCursoDeHoy()) {
        if (examenCerradoPorReloj(numeroEtapa)) { return { texto: frase('examen-reloj-atrasado', { n: numeroEtapa, fecha: fechaLegible(registroDeExamen(numeroEtapa).ultimoDia) }), estado: 'pensando' }; }
        return { texto: frase('examen-hoy-hecho', { n: numeroEtapa, aciertos: registroDeExamen(numeroEtapa).ultimo, total: PREGUNTAS_POR_EXAMEN, necesarios: ACIERTOS_PARA_APROBAR }), estado: 'pensando' };
      }
      return {
        texto: frase('accion-examen', { n: numeroEtapa, total: PREGUNTAS_POR_EXAMEN, necesarios: ACIERTOS_PARA_APROBAR }),
        estado: 'contento',
        despues: lanzarAccion(function () { abrirExamenDeBloque(numeroEtapa); })
      };
    }

    // Prepara la respuesta de Byte para llevar a una misión: explica si falta perfil, si no existe o si está bloqueada; si no, programa la acción de abrirla.
    function respuestaDeIrAMision(numero) {
      if (!estadoJuego) { return { texto: frase('accion-sin-perfil'), estado: 'pensando' }; }
      if (numero < 1 || numero > listaMisiones.length) { return { texto: frase('accion-no-existe', { total: listaMisiones.length }), estado: 'pensando' }; }
      if (!misionDesbloqueada(numero)) {
        const etapa = listaMisiones[numero - 1].etapa;
        return { texto: frase('accion-mision-bloqueada', { n: numero, anterior: etapa - 1 }), estado: 'pensando' };
      }
      return {
        texto: frase('accion-mision', { n: numero, titulo: listaMisiones[numero - 1].titulo }),
        estado: 'contento',
        despues: lanzarAccion(function () { irAMision(numero); })
      };
    }

    const PANTALLAS_DE_BYTE = [
      { objetos: ['reto del dia', 'reto diario', 'el reto'], nombre: 'el reto del día', perfil: true, ir: function () { irAlReto(); } },
      { objetos: ['modo rapido', '30 segundos'], nombre: 'el modo rápido', perfil: true, ir: function () { irAlRapido(); } },
      { objetos: ['diploma'], nombre: 'el diploma', perfil: true, disponible: function () { return diplomaDisponible(); }, ir: function () { irAlDiploma(); } },
      { objetos: ['mapa', 'pantalla principal', 'menu principal'], nombre: 'el mapa', perfil: true, ir: function () { irAlMapa(); } },
      { objetos: ['glosario', 'diccionario'], nombre: 'el glosario', perfil: false, ir: function () { abrirGlosario(''); } },
      { objetos: ['ajustes', 'configuracion'], nombre: 'los ajustes', perfil: true, ir: function () { abrirAjustes(); } },
      { objetos: ['compartir', 'mi tarjeta'], nombre: 'la tarjeta para compartir', perfil: true, ir: function () { abrirCompartir(); } },
      { objetos: ['mi avatar', 'avatar', 'mis skins', 'skins', 'mi personaje'], nombre: 'tu avatar', perfil: true, ir: function () { abrirEditorAvatar(); } },
      { objetos: ['cambiar de usuario', 'cambiar de perfil', 'cambiar usuario', 'otro perfil', 'cerrar sesion'], nombre: 'los perfiles', perfil: false, ir: function () { irAPerfiles(); } },
      { objetos: ['politica de privacidad', 'aviso de privacidad', 'la privacidad', 'privacidad'], nombre: 'la página de privacidad', perfil: false, ir: function () { abrirPrivacidad(); } },
      { objetos: ['herramientas', 'tus herramientas'], nombre: 'mis herramientas', perfil: false, ir: function () { abrirHerramientas('datos'); } }
    ];

    const AJUSTES_DE_BYTE = [
      { id: 'tema', nombre: 'Tema', objetos: ['modo oscuro', 'modo claro', 'tema oscuro', 'tema claro', 'modo noche', 'modo dia', 'el tema', 'tema'] },
      { id: 'sonido', nombre: 'Sonido', objetos: ['sonido', 'sonidos', 'efectos de sonido'] },
      { id: 'vibracion', nombre: 'Vibración', objetos: ['vibracion', 'vibrar'] },
      { id: 'voz', nombre: 'Voz', objetos: ['voz alta', 'que me leas', 'leas en voz alta', 'lectura en voz alta'] },
      { id: 'texto', nombre: 'Texto cómodo', objetos: ['texto comodo', 'letra comoda', 'modo comodo', 'dislexia'] },
      { id: 'movimiento', nombre: 'Menos movimiento', objetos: ['menos movimiento', 'animaciones', 'movimiento', 'confeti'] }
    ];

    const HERRAMIENTAS_DE_BYTE = [
      { id: 'datos', nombre: 'el detector de datos personales', objetos: ['detector de datos', 'datos personales', 'revisar datos', 'mis datos', 'mi texto', 'este texto', 'es seguro'] },
      { id: 'prompts', nombre: 'el mejorador de prompts', objetos: ['mi prompt', 'mi instruccion', 'un prompt', 'prompt', 'instruccion'] },
      { id: 'bulos', nombre: 'el comprobador de bulos', objetos: ['bulo', 'noticia', 'cadena', 'whatsapp', 'mensaje que me han pasado'] },
      { id: 'repaso', nombre: 'el repaso', objetos: ['repaso', 'repasar', 'repasame', 'quiz', 'preguntame', 'ponme a prueba'] }
    ];

    // Indica si la orden pide desactivar algo («desactiva», «apaga», «quita», «sin»…).
    function quiereApagar(c) {
      return c.raices(['desactiva', 'apaga', 'quita', 'silencia', 'sin ', 'no quiero', 'no me ']).length > 0;
    }

    // Indica si la orden pide activar algo («activa», «enciende», «pon», «quiero»…).
    function quiereEncender(c) {
      return c.raices(['activa', 'enciende', 'pon', 'quiero', 'con ']).length > 0;
    }

    // Prepara la respuesta y la acción de cambiar un ajuste (tema, sonido, vibración, voz, texto cómodo o menos movimiento) según lo que pida la orden.
    function respuestaDeAjuste(c, ajuste) {
      if (ajuste.id === 'tema') {
        // Pide «claro» o «día» → tema claro; «oscuro» o «noche» → tema oscuro; si no dice nada, se cambia al contrario del actual.
        const modo = c.raices(['claro', 'dia']).length ? 'claro' : (c.raices(['oscuro', 'noche']).length ? 'oscuro' : null);
        const final = modo || (document.documentElement.getAttribute('data-tema') === 'claro' ? 'oscuro' : 'claro');
        return { texto: frase('accion-tema', { modo: final }), estado: 'contento', despues: function () { aplicarTema(final, true); } };
      }
      if (ajuste.id === 'texto' || ajuste.id === 'movimiento') {
        const actual = leerComodidad();
        // «Quita las animaciones» es activar «menos movimiento»: con las palabras «animaciones», «movimiento» o «confeti» la orden va sobre ellas y se invierte
        const invertida = ajuste.id === 'movimiento' && c.objetoDeAjuste !== 'menos movimiento';
        // orden: false = apagar, true = encender, null = no lo dice (en ese caso se invierte el valor actual).
        const orden = quiereApagar(c) ? false : (quiereEncender(c) ? true : null);
        // Sin orden clara se invierte el valor actual; si el ajuste está «invertido», se aplica el valor contrario al pedido.
        const nuevoValor = orden === null ? !actual[ajuste.id] : (invertida ? !orden : orden);
        return {
          texto: frase(nuevoValor ? 'accion-ajuste-si' : 'accion-ajuste-no', { nombre: ajuste.nombre }),
          estado: 'contento',
          despues: function () { actual[ajuste.id] = nuevoValor; guardarComodidad(actual); aplicarComodidad(actual); }
        };
      }
      if (!estadoJuego) { return { texto: frase('accion-sin-perfil'), estado: 'pensando' }; }
      if (ajuste.id === 'vibracion' && !navigator.vibrate) { return { texto: frase('accion-no-soportado', { que: 'la vibración' }), estado: 'pensando' }; }
      if (ajuste.id === 'voz' && !(('speechSynthesis' in window) && ('SpeechSynthesisUtterance' in window))) { return { texto: frase('accion-no-soportado', { que: 'leer en voz alta' }), estado: 'pensando' }; }
      const campo = ajuste.id;
      // Apagar → false, encender → true y, si no dice nada, se invierte el valor actual.
      const nuevo = quiereApagar(c) ? false : (quiereEncender(c) ? true : !estadoJuego[campo]);
      return {
        texto: frase(nuevo ? 'accion-ajuste-si' : 'accion-ajuste-no', { nombre: ajuste.nombre }),
        estado: 'contento',
        despues: function () {
          estadoJuego[campo] = nuevo;
          guardarProgreso();
          if (nuevo && campo === 'sonido') { sonar('acierto'); }
        }
      };
    }

    // ---------- Ayudas pequeñas para las reglas ----------

    // Recomienda herramientas de IA según lo que la persona quiere hacer (código, imágenes, vídeo, audio, estudio o conversar).
    function respuestaDeHerramientas(textoNormalizado) {
      const necesidades = [
        { categoria: 'codigo', raices: ['codigo', 'program', 'python', 'scratch', 'web'] },
        { categoria: 'imagenes', raices: ['imagen', 'dibuj', 'logo', 'foto', 'cartel', 'ilustra'] },
        { categoria: 'video', raices: ['video', 'clip', 'pelicula'] },
        { categoria: 'audio', raices: ['musica', 'cancion', 'voz', 'audio', 'podcast'] },
        { categoria: 'estudio', raices: ['resum', 'apunte', 'estudi', 'buscar', 'fuente', 'investig', 'examen'] },
        { categoria: 'conversar', raices: ['escrib', 'redaccion', 'texto', 'traduc', 'explic', 'idea'] }
      ];
      const encontrada = necesidades.find(function (necesidad) { return contieneRaices(textoNormalizado, necesidad.raices); });
      if (!encontrada) { return frase('chat-herramientas-general'); }
      const nombres = listaHerramientasIA
        .filter(function (herramienta) { return herramienta.categoria === encontrada.categoria; })
        .slice(0, 3)
        .map(function (herramienta) { return herramienta.nombre; });
      return frase('chat-herramientas', { nombres: nombres.join(', ') });
    }

    // Compone el resumen de progreso del chat: estrellas, nivel, misiones completadas y racha.
    function respuestaDeProgreso() {
      const estrellas = totalEstrellasGanadas();
      const nivel = nivelDelJugador(estrellas);
      const racha = rachaDeDias(estadoJuego);
      return frase('chat-progreso', {
        estrellas: estrellas,
        total: TOTAL_ESTRELLAS,
        nivel: nivel.indice + 1,
        nombreNivel: nivel.actual.nombre,
        misiones: cantidadMisionesCompletadas(),
        totalMisiones: TOTAL_MISIONES,
        racha: racha > 0 ? frase('chat-racha', { n: racha, dias: racha === 1 ? 'día' : 'días' }) : ''
      });
    }

    // Da formato al texto de un término del glosario: definición con ejemplo o, si se pide, su versión más fácil.
    function textoDeTermino(entrada, facil) {
      return facil
        ? entrada.termino + ' (más fácil):\n' + entrada.facil
        : entrada.termino + ':\n' + entrada.definicion + '\nEjemplo: ' + entrada.ejemplo;
    }

    // ---------- La lista de reglas ----------
    // Cada regla tiene un nombre, una frase que explica por qué existe, una forma de detectarla y una respuesta.
    // «detectar» devuelve la lista de palabras que ha encontrado (o null si la regla no encaja).

    function regla(id, descripcion, detectar, responder) {
      return { id: id, descripcion: descripcion, detectar: detectar, responder: responder };
    }

    // Crea una función de respuesta que siempre contesta con la misma frase (una clave de frasesDeByte) y el estado de ánimo indicado.
    function respuestaFija(clave, estado) {
      return function () { return { texto: frase(clave), estado: estado || 'contento' }; };
    }

    const reglasDeByte = [
      // 1. Seguridad primero
      regla('peligro', 'Detecto un tema grave y lo primero es que hables con una persona',
        function (c) { return c.raices(RAICES_GRAVES).concat(coincidenciasDePatrones(c, PATRONES_GRAVES)); }, respuestaFija('chat-apoyo', 'triste')),
      regla('riesgo-en-linea', 'Parece que te ha pasado algo peligroso en Internet y te acerco a quien puede ayudarte',
        function (c) { return c.raices(RAICES_RIESGO_EN_LINEA); }, respuestaFija('chat-riesgo-en-linea', 'triste')),
      regla('apoyo', 'Parece que lo estás pasando mal y te acerco a alguien que puede ayudarte',
        function (c) { return c.raices(RAICES_APOYO).concat(coincidenciasDePatrones(c, PATRONES_APOYO)); }, respuestaFija('chat-apoyo-suave', 'triste')),
      regla('datos', 'Parece que has escrito un dato personal y te aviso de que no lo compartas',
        function (c) {
          const encontradas = c.raices(RAICES_DATOS);
          if (/@/.test(c.pregunta)) { encontradas.push('@'); }
          if (/\d{7,}/.test(c.texto.replace(/ /g, ''))) { encontradas.push('un número largo'); }
          return encontradas;
        }, respuestaFija('chat-datos', 'sorprendido')),

      // 2. Órdenes: Byte hace cosas
      // Los exámenes de bloque van antes que las órdenes y que los deberes: «hazme el examen del bloque 1» pide abrirlo, no que Byte haga un examen
      regla('examen', 'Me preguntas cómo funcionan los exámenes de bloque, o me pides hacer uno',
        function (c) { return c.raices(['examen del bloque', 'examen de bloque', 'examenes de bloque', 'examen de la etapa', 'examen de etapa', 'aprobar el examen', 'como apruebo', 'si suspendo', 'si no apruebo']); },
        function (c) {
          // «llévame al examen del bloque 2»: si hay un número y es una orden, se abre; si no, se explica cómo funcionan
          const encontrado = /(?:bloque|etapa) (\d)/.exec(c.texto);
          // Aquí también cuentan como orden «haz», «hazme» o «hacer»: la regla es tan concreta que no se confunde con pedir que Byte haga los deberes
          const pideHacerlo = verboDeOrden(c) || /(^| )(haz|hazme|hacer|hago|realiza|realizar)( |$)/.test(c.texto);
          if (encontrado && pideHacerlo && !esPreguntaDeInformacion(c)) { return respuestaDeAbrirExamen(Number(encontrado[1])); }
          return { texto: frase('chat-examen', { total: PREGUNTAS_POR_EXAMEN, necesarios: ACIERTOS_PARA_APROBAR }), estado: 'contento' };
        }),
      regla('accion-mision', 'Me has pedido ir a una misión o a una etapa',
        function (c) {
          const verbo = verboDeOrden(c);
          const numero = numeroDeMision(c);
          const etapa = numeroDeEtapa(c);
          if (!(numero || etapa) || esPreguntaDeInformacion(c)) { return null; }
          if (!verbo && c.texto.split(' ').length > 3) { return null; }
          return [verbo || 'misión ' + numero];
        },
        function (c) {
          let numero = numeroDeMision(c);
          if (!numero) {
            const etapa = numeroDeEtapa(c);
            if (!estadoJuego) { return { texto: frase('accion-sin-perfil'), estado: 'pensando' }; }
            if (etapa < 1 || etapa > listaEtapas.length) { return { texto: frase('accion-no-existe', { total: listaMisiones.length }), estado: 'pensando' }; }
            const misiones = listaEtapas[etapa - 1].misiones;
            numero = misiones.find(function (m) { return !estadoJuego.completadas[m - 1]; }) || misiones[0];
          }
          return respuestaDeIrAMision(numero);
        }),
      regla('accion-continuar', 'Me has pedido seguir donde lo dejaste',
        function (c) {
          if (esPreguntaDeInformacion(c)) { return null; }
          const palabras = c.palabras(['continua', 'continuar', 'sigue', 'seguir', 'siguiente']);
          if (!palabras.length) { return null; }
          const corto = c.texto.split(' ').length <= 2;
          return (corto || c.raices(['mision', 'jugando', 'donde', 'adelante']).length) ? palabras : null;
        },
        function () {
          if (!estadoJuego) { return { texto: frase('accion-sin-perfil'), estado: 'pensando' }; }
          const pendiente = siguientePasoPendiente();
          if (!pendiente) { return { texto: frase('accion-todo-hecho'), estado: 'celebrando' }; }
          if (pendiente.tipo === 'examen' || pendiente.tipo === 'espera') { return respuestaDeAbrirExamen(pendiente.etapa); }
          return respuestaDeIrAMision(pendiente.mision.numero);
        }),
      regla('accion-pantalla', 'Me has pedido abrir una pantalla de la app',
        function (c) {
          if (!verboDeOrden(c) || esPreguntaDeInformacion(c)) { return null; }
          let mejor = null;
          let largo = 0;
          PANTALLAS_DE_BYTE.forEach(function (pantalla) {
            pantalla.objetos.forEach(function (objeto) {
              if (contieneExacto(c.texto, objeto) && objeto.length > largo) { mejor = pantalla; largo = objeto.length; c.objetoDePantalla = objeto; }
            });
          });
          c.pantalla = mejor;
          return mejor ? [c.objetoDePantalla] : null;
        },
        function (c) {
          const pantalla = c.pantalla;
          if (pantalla.perfil && !estadoJuego) { return { texto: frase('accion-sin-perfil'), estado: 'pensando' }; }
          if (pantalla.disponible && !pantalla.disponible()) { return { texto: frase('accion-diploma-no'), estado: 'pensando' }; }
          return { texto: frase('accion-pantalla', { nombre: pantalla.nombre }), estado: 'contento', despues: lanzarAccion(pantalla.ir) };
        }),
      regla('accion-ajuste', 'Me has pedido cambiar un ajuste',
        function (c) {
          // Para los ajustes, «sin sonido» o «sin confeti» también cuentan como orden
          if (!(verboDeOrden(c) || c.palabras(['sin']).length) || esPreguntaDeInformacion(c)) { return null; }
          let encontrado = null;
          AJUSTES_DE_BYTE.forEach(function (ajuste) {
            ajuste.objetos.forEach(function (objeto) {
              if (!encontrado && contieneExacto(c.texto, objeto)) { encontrado = { ajuste: ajuste, objeto: objeto }; }
            });
          });
          c.ajuste = encontrado ? encontrado.ajuste : null;
          c.objetoDeAjuste = encontrado ? encontrado.objeto : '';
          return encontrado ? [encontrado.objeto] : null;
        },
        function (c) { return respuestaDeAjuste(c, c.ajuste); }),
      regla('accion-herramienta', 'Me has pedido abrir una de mis herramientas',
        function (c) {
          if (esPreguntaDeInformacion(c)) { return null; }
          const verbo = verboDeOrden(c);
          let encontrado = null;
          HERRAMIENTAS_DE_BYTE.forEach(function (herramienta) {
            herramienta.objetos.forEach(function (objeto) {
              const sinVerbo = herramienta.id === 'repaso';
              if (!encontrado && (verbo || sinVerbo) && contieneExacto(c.texto, objeto)) { encontrado = { herramienta: herramienta, objeto: objeto }; }
            });
          });
          c.herramienta = encontrado ? encontrado.herramienta : null;
          return encontrado ? [encontrado.objeto] : null;
        },
        function (c) {
          const herramienta = c.herramienta;
          return { texto: frase('accion-herramienta', { nombre: herramienta.nombre }), estado: 'contento', despues: lanzarAccion(function () { abrirHerramientas(herramienta.id); }) };
        }),

      // 3. Quejas y charla
      regla('queja', 'Parece que estás cansado o aburrido y te contesto con calma',
        function (c) { return c.raices(RAICES_QUEJA); }, respuestaFija('chat-queja', 'pensando')),
      regla('saludo', 'Me has saludado',
        function (c) { return c.palabras(['hola', 'buenas', 'hey', 'ey', 'ola', 'que tal', 'buenos dias', 'buenas tardes']); }, respuestaFija('chat-saludo')),
      regla('despedida', 'Te estás despidiendo',
        function (c) { return c.palabras(['adios', 'hasta luego', 'chao', 'chau', 'nos vemos', 'hasta manana', 'buenas noches']); }, respuestaFija('chat-despedida')),
      regla('gracias', 'Me das las gracias',
        function (c) { return c.palabras(['gracias', 'thx', 'mil gracias']); }, respuestaFija('chat-gracias')),
      regla('insulto', 'Me has insultado y respondo con calma, sin entrar al trapo',
        function (c) { return c.raices(['eres tonto', 'eres tonta', 'eres inutil', 'eres malo', 'eres mala', 'eres estupid', 'callate', 'idiota', 'no sirves', 'eres una basura']); }, respuestaFija('chat-insulto', 'pensando')),
      regla('nombre', 'Me preguntas cómo me llamo',
        function (c) { return c.raices(['como te llamas', 'cual es tu nombre', 'como te llaman']); }, respuestaFija('chat-nombre')),
      regla('creador', 'Me preguntas quién me creó',
        function (c) { return c.raices(['quien te creo', 'quien te hizo', 'quien te programo', 'quien te ha hecho', 'quien te ha creado']); }, respuestaFija('chat-creador')),
      regla('quien-eres', 'Me preguntas qué soy',
        function (c) { return c.raices(['quien eres', 'que eres', 'eres una ia', 'eres humano', 'eres real', 'eres un bot', 'eres chatgpt', 'como funcionas']); }, respuestaFija('chat-quien')),
      regla('chiste', 'Me pides un chiste y te digo que no tengo',
        function (c) { return c.raices(['chiste', 'algo gracioso', 'hazme reir']); }, respuestaFija('chat-chiste')),

      // 4. Seguimientos: Byte recuerda de qué hablabais
      regla('seguimiento-facil', 'Me preguntas por lo último que te expliqué y te lo cuento más fácil',
        function (c) {
          if (!memoriaByte.termino || !memoriaViva() || buscarTerminoDelGlosario(c.texto)) { return null; }
          return c.raices(PIDE_FACIL.concat(['no entiendo']));
        },
        function () { return { texto: textoDeTermino(memoriaByte.termino, true), estado: 'contento', recordar: { termino: memoriaByte.termino } }; }),
      regla('seguimiento-ejemplo', 'Me pides un ejemplo de lo último que te expliqué',
        function (c) {
          if (!memoriaByte.termino || !memoriaViva() || buscarTerminoDelGlosario(c.texto)) { return null; }
          return c.raices(['ejemplo']);
        },
        function () {
          const entrada = memoriaByte.termino;
          return { texto: 'Ejemplo de ' + entrada.termino + ':\n' + entrada.ejemplo + '\nPara ver más casos, practícalo en la misión ' + entrada.mision + '.', estado: 'contento', recordar: { termino: entrada } };
        }),
      regla('seguimiento-mision', 'Me preguntas dónde practicar lo último que te expliqué',
        function (c) {
          if (!memoriaByte.termino || !memoriaViva() || buscarTerminoDelGlosario(c.texto)) { return null; }
          return c.raices(['donde lo practico', 'en que mision', 'como lo practico', 'practicar', 'practicarlo', 'donde lo aprendo', 'donde sale', 'donde lo veo']);
        },
        function () {
          const entrada = memoriaByte.termino;
          return { texto: frase('seguimiento-mision', { n: entrada.mision, titulo: listaMisiones[entrada.mision - 1].titulo }), estado: 'contento', recordar: { termino: entrada } };
        }),
      regla('seguimiento-herramienta', 'Me preguntas más sobre la herramienta de la que hablábamos',
        function (c) {
          if (!memoriaByte.herramienta || !memoriaViva() || buscarHerramienta(c.texto)) { return null; }
          return c.raices(['edad', 'cuantos anos', 'puedo usar', 'permiso', 'menores', 'ojo', 'cuidado', 'peligro', 'riesgo', 'problema', 'desventaja', 'para que sirve', 'que hace', 'sirve', 'que puedo hacer', 'como se usa', 'gratis', 'precio', 'cuesta', 'cuanto vale', 'de pago']);
        },
        function (c) {
          const h = memoriaByte.herramienta;
          let texto = h.sirve;
          if (c.raices(['gratis', 'precio', 'cuesta', 'cuanto vale', 'de pago']).length) { texto = frase('chat-precio-herramienta'); }
          else if (c.raices(['edad', 'cuantos anos', 'puedo usar', 'permiso', 'menores']).length) { texto = h.nombre + ': ' + h.edad; }
          else if (c.raices(['ojo', 'cuidado', 'peligro', 'riesgo', 'problema', 'desventaja']).length) { texto = h.nombre + ': ' + h.ojo; }
          else { texto = h.nombre + ': ' + h.sirve; }
          return { texto: texto, estado: 'contento', recordar: { herramienta: h } };
        }),

      // 5. Deberes y asignaturas
      regla('deberes', 'Me pides que te haga el trabajo y te explico por qué no',
        function (c) {
          const pide = c.raices(['hazme', 'haz mi', 'haz el', 'haz la', 'haz los', 'escribeme', 'dame las respuestas', 'resuelveme', 'me haces', 'me hagas', 'copiar']);
          const tarea = c.raices(['deberes', 'redaccion', 'tarea', 'trabajo', 'resumen', 'ejercicio', 'problemas', 'examen', 'comentario de texto']);
          return (pide.length && tarea.length) ? pide.concat(tarea) : null;
        }, respuestaFija('chat-deberes', 'pensando')),
      regla('materia', 'Me preguntas por una asignatura que no es la mía',
        function (c) {
          const ayuda = c.raices(['ayudame con', 'ayuda con', 'explicame']);
          const materia = c.palabras(['mates', 'matematicas', 'lengua', 'ingles', 'historia', 'fisica', 'quimica', 'biologia', 'geografia', 'sociales', 'naturales', 'plastica', 'musica', 'tecnologia']);
          return (ayuda.length && materia.length) ? ayuda.concat(materia) : null;
        }, respuestaFija('chat-materia')),

      // 6. Ayuda de la app
      regla('capacidades', 'Me preguntas qué sé hacer',
        function (c) { return c.raices(['que sabes', 'que puedes', 'que haces', 'como me ayudas']).concat(c.palabras(['ayuda', 'ayudame', 'help'])); }, respuestaFija('chat-capacidades')),
      regla('pista', 'Estás atascado y te doy la pista de la misión en la que estés',
        function (c) { return c.raices(['pista', 'estoy atascad', 'no entiendo', 'me he perdido', 'no me sale', 'no se que hacer', 'ayuda con esta']); },
        function () {
          const consejo = (misionActual > 0 && consejosMision[misionActual]) ? consejosMision[misionActual] : frase('chat-pista-general');
          return { texto: consejo, estado: 'pensando' };
        }),
      regla('progreso', 'Me preguntas cómo vas y miro tus estrellas',
        function (c) { return c.raices(['cuantas estrellas llevo', 'mi nivel', 'mi progreso', 'cuanto llevo', 'mi racha', 'que nivel', 'como voy']); },
        function () { return { texto: respuestaDeProgreso(), estado: 'contento' }; }),
      regla('avatar', 'Me preguntas por tu avatar y cómo se desbloquea',
        function (c) { return c.raices(['avatar', 'skin', 'mi personaje', 'las piezas', 'mi look']); },
        function () {
          return { texto: frase('chat-avatar', { a: listaNivelesJugador[1].minimo, b: listaNivelesJugador[2].minimo, c: listaNivelesJugador[3].minimo, d: listaNivelesJugador[4].minimo }), estado: 'contento' };
        }),
      regla('misiones', 'Me preguntas cuántas misiones hay',
        function (c) { return c.raices(['cuantas misiones', 'cuantas etapas', 'cuantas estrellas hay', 'cuantos niveles']); }, respuestaFija('chat-misiones')),
      regla('etapas', 'Me preguntas por qué algo está bloqueado',
        function (c) { return c.raices(['desbloque', 'etapa 2', 'etapa 3', 'etapa 4', 'esta bloqueada', 'por que no puedo entrar']); }, respuestaFija('chat-etapas')),
      regla('como-se-juega', 'Me preguntas cómo se juega',
        function (c) { return c.raices(['como se juega', 'como funciona esto', 'como gano', 'para que sirve esto', 'como subo de nivel', 'que son las etapas', 'cuantas estrellas']); }, respuestaFija('chat-como-se-juega')),
      regla('diploma', 'Me preguntas por el diploma',
        function (c) { return c.raices(['diploma', 'medalla', 'insignia']); }, respuestaFija('chat-diploma')),
      regla('compartir', 'Me preguntas por la tarjeta de compartir',
        function (c) { return c.raices(['compartir', 'mi tarjeta', 'imagen de mi progreso']); }, respuestaFija('chat-compartir')),
      regla('ajustes', 'Me preguntas por los ajustes',
        function (c) { return c.raices(['ajustes', 'sonido', 'vibracion', 'voz alta']); }, respuestaFija('chat-ajustes')),
      regla('privacidad', 'Me preguntas por tu privacidad',
        function (c) { return c.raices(['mis datos', 'privacidad', 'donde se guarda', 'me espias', 'quien ve esto', 'guardas lo que']); }, respuestaFija('chat-privacidad')),
      regla('reto', 'Me preguntas por el reto del día',
        function (c) { return c.raices(['reto del dia', 'racha de dias', 'reto diario']); }, respuestaFija('chat-reto')),
      regla('rapido', 'Me preguntas por el modo rápido',
        function (c) { return c.raices(['modo rapido', '30 segundos']); }, respuestaFija('chat-rapido')),

      // 7. Consejos sobre imágenes falsas y bulos
      regla('foto-falsa', 'Me preguntas cómo saber si una imagen es falsa',
        function (c) { return c.raices(['foto falsa', 'imagen falsa', 'foto es falsa', 'imagen es falsa', 'video falso', 'es un deepfake', 'detectar un deepfake', 'hecha con ia', 'creada con ia', 'foto de ia', 'imagen de ia']); }, respuestaFija('chat-foto-falsa')),
      regla('comprobar-bulo', 'Me preguntas cómo comprobar una noticia o un bulo',
        function (c) { return c.raices(['detecto un bulo', 'detectar un bulo', 'se si es verdad', 'como compruebo', 'comprobar una noticia', 'verificar', 'es un bulo', 'noticia falsa']); }, respuestaFija('chat-comprobar')),

      // 8. Herramientas de IA
      regla('herramienta-concreta', 'Me preguntas por una herramienta de IA concreta',
        function (c) {
          const encontrada = buscarHerramienta(c.texto);
          c.herramientaEncontrada = encontrada;
          return encontrada ? [encontrada.coincidencia] : null;
        },
        function (c) {
          const h = c.herramientaEncontrada.elemento;
          return { texto: frase('chat-herramienta', { nombre: h.nombre, empresa: h.empresa, sirve: h.sirve, ojo: h.ojo, edad: h.edad }), estado: 'contento', recordar: { herramienta: h } };
        }),
      regla('herramientas-general', 'Me preguntas qué IA usar y te recomiendo según lo que quieras hacer',
        function (c) {
          const encontradas = c.raices(['que ia ', 'mejor ia', 'que herramienta', 'que app']);
          if (/(^| )que ia$/.test(c.texto)) { encontradas.push('que ia'); }
          return encontradas;
        },
        function (c) { return { texto: respuestaDeHerramientas(c.texto), estado: 'contento' }; }),
      regla('edad', 'Me preguntas por la edad para usar una herramienta',
        function (c) { return c.raices(['tengo 11', 'tengo 12', 'tengo 13', 'tengo 14', 'que edad', 'edad minima']); }, respuestaFija('chat-edad')),

      // 9. Glosario
      regla('glosario', 'Me pides el glosario y te lo abro',
        function (c) { return c.raices(['glosario', 'diccionario', 'vocabulario']); },
        function () { return { texto: frase('chat-glosario'), estado: 'contento', despues: function () { abrirGlosario(''); } }; }),
      regla('termino', 'Has nombrado un término que está en mi glosario',
        function (c) {
          const encontrado = buscarTerminoDelGlosario(c.texto);
          c.terminoEncontrado = encontrado;
          return encontrado ? [encontrado.coincidencia] : null;
        },
        function (c) {
          const entrada = c.terminoEncontrado.elemento;
          return { texto: textoDeTermino(entrada, c.raices(PIDE_FACIL).length > 0), estado: 'contento', recordar: { termino: entrada } };
        }),

      // 10. Si no sabe, lo dice (no se inventa nada)
      regla('sin-respuesta', 'Ninguna de mis reglas encajaba y prefiero decírtelo antes que inventarme algo',
        function () { return true; }, respuestaFija('chat-sin-respuesta', 'pensando'))
    ];

    // Prepara lo que las reglas necesitan saber de la pregunta
    function crearContextoDePregunta(pregunta) {
      const texto = normalizarPregunta(pregunta);
      return {
        pregunta: pregunta,
        texto: texto,
        raices: function (lista) { return lista.filter(function (raiz) { return texto.indexOf(raiz) >= 0; }); },
        palabras: function (lista) { return lista.filter(function (palabra) { return contieneExacto(texto, palabra); }); }
      };
    }

    // Prueba las reglas por orden y devuelve la primera que encaja, con los datos para explicar por qué
    function elegirRespuesta(pregunta) {
      const c = crearContextoDePregunta(pregunta);
      for (let posicion = 0; posicion < reglasDeByte.length; posicion++) {
        const regla = reglasDeByte[posicion];
        const encontrado = regla.detectar(c);
        if (!encontrado || (Array.isArray(encontrado) && encontrado.length === 0)) { continue; }
        const resultado = regla.responder(c);
        resultado.regla = {
          id: regla.id,
          descripcion: regla.descripcion,
          coincidencias: Array.isArray(encontrado) ? encontrado : [],
          posicion: posicion + 1,
          total: reglasDeByte.length
        };
        recordarContexto(resultado);
        return resultado;
      }
      return { texto: frase('chat-sin-respuesta'), estado: 'pensando', regla: { id: 'sin-respuesta', descripcion: 'Ninguna regla encajó', coincidencias: [], posicion: reglasDeByte.length, total: reglasDeByte.length } };
    }

    // Explica con palabras sencillas cómo ha decidido Byte (para el botón «¿Por qué has dicho eso?»)
    function explicarRegla(datos) {
      const lineas = ['Mi regla: ' + datos.descripcion + '.'];
      if (datos.coincidencias.length) {
        lineas.push('Palabras que he encontrado en tu mensaje: ' + datos.coincidencias.map(function (palabra) { return '«' + palabra + '»'; }).join(', ') + '.');
      } else if (datos.id === 'sin-respuesta') {
        lineas.push('No he encontrado ninguna palabra que conozca.');
      } else {
        lineas.push('Esta regla no necesita palabras concretas.');
      }
      lineas.push('He probado ' + datos.posicion + ' de mis ' + datos.total + ' reglas, por orden, hasta que una encajó.');
      if (datos.id === 'sin-respuesta') {
        lineas.push('Como ninguna encajaba, te lo digo en vez de inventarme algo. Una IA generativa habría contestado igualmente, aunque se equivocara: eso es una alucinación.');
      } else {
        lineas.push('No entiendo tu frase como lo haría una persona: busco palabras clave. Una IA generativa no sigue una lista de reglas escrita a mano: genera la respuesta a partir de patrones aprendidos con muchísimos textos.');
      }
      return lineas.join('\n');
    }

