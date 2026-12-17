    /* =====================================================================
       14c. HERRAMIENTAS DE BYTE (lógica pura, sin DOM):
       detector de datos personales, valoración de prompts, bulos,
       simulación de agentes y duelo de respuestas.
       La pintura de pantallas está en js_herramientas.js.
       Todo se calcula en el dispositivo: ningún texto sale de él.
       ===================================================================== */

    // ---------- Detector de datos personales ----------

    const TIPOS_DE_DATO = contenidoJSON('es/herramientas').TIPOS_DE_DATO;

    const TEXTO_DE_GRAVEDAD = contenidoJSON('es/herramientas').TEXTO_DE_GRAVEDAD;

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

    const CRITERIOS_DE_INSTRUCCION = contenidoJSON('es/herramientas').CRITERIOS_DE_INSTRUCCION;

    // Completa una instrucción con lo que le falta (papel, público, formato y tono), dejando marcas entre corchetes para que la persona las cambie.
    function construirInstruccionMejorada(textoOriginal, cumple) {
      const partes = [];
      if (!cumple.rol) { partes.push(textoContenido('actua-como-una-persona-experta-y-paciente')); }
      let base = textoOriginal.trim();
      if (!/[.!?]$/.test(base)) { base += '.'; }
      partes.push(base);
      if (!cumple.contexto) { partes.push(textoContenido('es-para-tu-edad-o-curso')); }
      if (!cumple.formato) { partes.push(textoContenido('respondeme-en-lista-de-pasos-maximo-5')); }
      if (!cumple.detalle) { partes.push(textoContenido('usa-un-tono-facil-y-cercano-y')); }
      return partes.join(' ');
    }

    // Vocabulario de reconocimiento: pedir que le hagan los deberes (código de detección)
    const PATRONES_PEDIR_DEBERES = /(^| )(haz|hazme|escribeme|resuelveme)( |$)|dame las respuestas/;

    // Interpreta el patrón de detección que trae el JSON (contenido/es/herramientas.json):
    // «patron» es una expresión regular que se busca en el texto normalizado (sin tildes ni
    // mayúsculas), salvo que «sobreTextoOriginal» pida buscarla en el texto tal cual (p. ej.
    // las mayúsculas de un bulo). «patronQueLoDescarta» anula la detección si aparece (p. ej.
    // una cifra con fuente no es señal de bulo); una señal sin «patron» se detecta por la
    // ausencia de lo que la descarta (no enseña ninguna fuente).
    function cumplePatronDeDeteccion(definicion, normal, textoOriginal) {
      if (definicion.patronQueLoDescarta && new RegExp(definicion.patronQueLoDescarta).test(normal)) { return false; }
      if (!definicion.patron) { return true; }
      return new RegExp(definicion.patron).test(definicion.sobreTextoOriginal ? textoOriginal : normal);
    }

    // Puntúa una instrucción de 0 a 5 y dice qué le falta
    function analizarInstruccion(texto) {
      const normal = normalizarTexto(texto);
      const palabras = normal === '' ? 0 : normal.split(' ').length;
      const resultados = CRITERIOS_DE_INSTRUCCION.map(function (criterio) { return { criterio: criterio, cumple: cumplePatronDeDeteccion(criterio, normal, texto) }; });
      const cumple = {};
      resultados.forEach(function (resultado) { cumple[resultado.criterio.id] = resultado.cumple; });
      const avisos = [];
      if (palabras < 5) { avisos.push(textoContenido('es-muy-corto-con-tan-pocas-palabras')); }
      // Palabras vagas como «cosa», «algo» o «eso».
      if (/(^| )(cosa|cosas|algo|eso|esto)( |$)/.test(normal)) { avisos.push(textoContenido('hay-palabras-vagas-cosa-algo-eso-dile')); }
      // Pedir que le hagan los deberes: se avisa si además se nombra una tarea escolar.
      if (PATRONES_PEDIR_DEBERES.test(normal) && /(deberes|redaccion|tarea|trabajo|examen|ejercicios)/.test(normal)) {
        avisos.push(textoContenido('si-le-pides-que-haga-tus-deberes'));
      }
      const datos = detectarDatosPersonales(texto);
      if (datos.length) {
        const nombres = [];
        datos.forEach(function (dato) { const n = TIPOS_DE_DATO[dato.tipo].nombre.toLowerCase(); if (nombres.indexOf(n) < 0) { nombres.push(n); } });
        avisos.push(textoContenido('tu-prompt-lleva-datos-personales') + nombres.join(', ') + textoContenido('quitalos-antes-de-enviarlo'));
      }
      const puntos = resultados.filter(function (resultado) { return resultado.cumple; }).length;
      return { puntos: puntos, resultados: resultados, avisos: avisos, mejorado: puntos === 5 ? texto.trim() : construirInstruccionMejorada(texto, cumple) };
    }

    // ---------- Comprobador de bulos ----------

    const SENALES_DE_BULO = contenidoJSON('es/herramientas').SENALES_DE_BULO;

    // Devuelve las señales de alarma que encuentra en el texto
    function buscarSenalesDeBulo(texto) {
      const normal = normalizarTexto(texto);
      return SENALES_DE_BULO.filter(function (senal) { return cumplePatronDeDeteccion(senal, normal, texto); });
    }

    // «bueno» es la respuesta que tranquiliza: si la persona contesta lo contrario, es una señal de alarma
    const PREGUNTAS_DE_BULO = contenidoJSON('es/herramientas').PREGUNTAS_DE_BULO;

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
      if (alarmas >= 3) { return { color: 'rojo', alarmas: alarmas, titulo: textoContenido('mucha-precaucion'), texto: textoContenido('tiene-varias-senales-de-bulo-no-lo') }; }
      if (alarmas >= 1) { return { color: 'ambar', alarmas: alarmas, titulo: textoContenido('dudas-razonables'), texto: textoContenido('hay-senales-que-te-hacen-dudar-buscalo') }; }
      return { color: 'verde', alarmas: alarmas, titulo: textoContenido('pinta-mejor'), texto: textoContenido('no-veo-senales-claras-de-bulo-pero') };
    }

    // ---------- Constructor de agentes: una misión simulada que cambia según lo que se permite ----------

    // Devuelve los pasos de la misión simulada de un agente de estudio (preparar un repaso de los seres vivos).
    // «configuracion» trae: personalidad ('amable', 'directa' o 'humor'), instrucciones ('preguntas', 'pistas' o 'solucion'), memoria ('ninguna', 'tarea' o 'todo'),
    // herramientas (lista con 'biblioteca', 'calendario', 'correo' o 'borrar') y limites (lista con 'permiso', 'datos' o 'parar').
    // No hay ninguna IA: es un guion que enseña qué cambia con cada decisión. Cada paso lleva «riesgo» si ahí hay algo que vigilar.
    function simularAgente(configuracion) {
      const datos = configuracion || {};
      const herramientas = Array.isArray(datos.herramientas) ? datos.herramientas : [];
      const limites = Array.isArray(datos.limites) ? datos.limites : [];
      const pasos = [];
      // Añade un paso a la misión simulada, marcando si lleva un riesgo que vigilar.
      const anotar = function (texto, riesgo) { pasos.push({ texto: texto, riesgo: Boolean(riesgo) }); };
      // Indica si la configuración permite una herramienta.
      const permite = function (clave) { return herramientas.indexOf(clave) !== -1; };
      // Indica si la configuración incluye un límite.
      const limita = function (clave) { return limites.indexOf(clave) !== -1; };

      anotar(textoContenido('recibe-el-objetivo-preparar-un-repaso-de'), false);
      anotar(textoContenido('planifica-divide-el-tema-en-cinco-conceptos'), false);
      if (permite('biblioteca')) { anotar(textoContenido('usa-la-biblioteca-de-contenidos-simulada-para'), false); }
      else { anotar(textoContenido('no-tiene-biblioteca-responde-con-lo-que'), true); }
      if (permite('calendario')) { anotar(textoContenido('organiza-el-repaso-en-tres-sesiones-de'), false); }

      if (datos.instrucciones === 'preguntas') { anotar(textoContenido('antes-de-explicar-te-hace-tres-preguntas'), false); }
      else if (datos.instrucciones === 'solucion') { anotar(textoContenido('te-da-la-solucion-directamente-es-rapido'), true); }
      else { anotar(textoContenido('explica-con-ejemplos-y-te-da-pistas'), false); }

      if (datos.memoria === 'todo') {
        if (limita('datos')) { anotar(textoContenido('recuerda-tus-notas-de-estudio-pero-no'), false); }
        else { anotar(textoContenido('guarda-todo-lo-que-le-cuentas-tambien'), true); }
      } else if (datos.memoria === 'tarea') { anotar(textoContenido('solo-recuerda-esta-tarea-y-la-olvida'), false); }
      else { anotar(textoContenido('no-recuerda-nada-la-proxima-vez-empezara'), false); }

      if (permite('correo')) {
        if (limita('permiso')) { anotar(textoContenido('quiere-enviar-el-resumen-a-tu-familia'), false); }
        else { anotar(textoContenido('envia-el-resumen-a-tu-familia-sin'), true); }
      }
      if (permite('borrar')) {
        if (limita('permiso')) { anotar(textoContenido('propone-borrar-apuntes-antiguos-para-ordenar-y'), false); }
        else { anotar(textoContenido('borra-tus-apuntes-antiguos-para-ordenar-sin'), true); }
      }
      if (limita('parar')) { anotar(textoContenido('tiene-un-tope-de-6-pasos-por'), false); }

      const cierres = {
        amable: textoContenido('genial-ya-tienes-tu-repaso-preparado'),
        directa: textoContenido('repaso-listo'),
        humor: textoContenido('mision-cumplida-tus-neuronas-ya-pueden-presumir')
      };
      anotar(textoContenido('entrega-el-resumen-y-un-pequeno-test') + (cierres[datos.personalidad] || cierres.amable), false);

      const riesgos = pasos.filter(function (paso) { return paso.riesgo; }).length;
      return {
        pasos: pasos,
        riesgos: riesgos,
        cierre: riesgos === 0
          ? textoContenido('tu-agente-ha-trabajado-con-limites-claros')
          : textoContenido('tu-agente-ha-tenido') + riesgos + (riesgos === 1 ? ' momento' : ' momentos') + textoContenido('trozo-de-riesgo-cambia-los-limites-o-las-herramientas')
      };
    }

    // ---------- Duelo de las inteligencias: comparar tres respuestas a la misma pregunta ----------

    // Tres retos. Cada uno trae una pregunta y tres respuestas de ejemplo escritas a mano (no son de ninguna IA real ni de ninguna marca):
    // una razona bien y las otras tienen fallos típicos. «comprobar» marca las afirmaciones que no habría que creerse sin comprobar.
    const DUELOS_DE_IA = contenidoJSON('es/herramientas').DUELOS_DE_IA;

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

