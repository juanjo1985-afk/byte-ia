    /* =====================================================================
       15b. ESCUCHAR EL TEMARIO: lectura en voz alta de la teoría de cada misión
       ===================================================================== */

    // Clave de localStorage donde se guarda la velocidad de lectura elegida; vale para todo el dispositivo ("lenta", "normal" o "rapida")
    const CLAVE_ESCUCHA = 'byte-ia-escucha';

    // Clave de localStorage con la voz que ha elegido la persona (nombre e idioma de la voz); vacía significa «automática»
    const CLAVE_VOZ_DE_ESCUCHA = 'byte-ia-escucha-voz';

    // Velocidades de lectura: «ritmo» es el valor rate de la voz (1 es el ritmo normal)
    const VELOCIDADES_DE_ESCUCHA = [
      { id: 'lenta', nombre: 'Lenta', ritmo: 0.8 },
      { id: 'normal', nombre: 'Normal', ritmo: 1 },
      { id: 'rapida', nombre: 'Rápida', ritmo: 1.2 }
    ];

    // Algunos navegadores cortan una locución larga a los pocos segundos, así que el texto se lee en trozos de este tamaño como máximo
    const MAXIMO_CARACTERES_POR_TROZO = 180;

    // Estado de la lectura. «ficha» cambia cada vez que se para o se empieza de nuevo: sirve para ignorar los avisos de locuciones antiguas.
    // «aviso» guarda el último mensaje de una lectura terminada, con la misión a la que se refiere.
    // «claveVoz» es la voz elegida por la persona (vacía = automática); «usandoRespaldo» indica que una voz por internet falló y se sigue con una del dispositivo;
    // «escuchandoVoces» evita registrar dos veces el aviso de que el navegador ha cargado voces.
    const escucha = { estado: 'parada', mision: 0, trozos: [], indice: 0, velocidad: 'normal', ficha: 0, voz: null, aviso: null, claveVoz: '', usandoRespaldo: false, escuchandoVoces: false };

    // ¿Puede este navegador leer en voz alta?
    function escuchaDisponible() {
      return Boolean(window.speechSynthesis) && Boolean(window.SpeechSynthesisUtterance);
    }

    // Lee la velocidad guardada en este dispositivo; si no hay ninguna válida, devuelve «normal»
    function leerVelocidadDeEscucha() {
      try {
        const guardada = localStorage.getItem(CLAVE_ESCUCHA);
        if (VELOCIDADES_DE_ESCUCHA.some(function (velocidad) { return velocidad.id === guardada; })) { return guardada; }
      } catch (error) { /* sin almacenamiento: se usa la velocidad normal */ }
      return 'normal';
    }

    // Guarda la velocidad elegida; si no se puede guardar, solo vale para esta visita
    function guardarVelocidadDeEscucha(identificador) {
      try { localStorage.setItem(CLAVE_ESCUCHA, identificador); } catch (error) { /* no pasa nada */ }
    }

    // Valor rate de la voz para la velocidad elegida
    function ritmoDeEscucha() {
      const velocidad = VELOCIDADES_DE_ESCUCHA.find(function (candidata) { return candidata.id === escucha.velocidad; });
      return velocidad ? velocidad.ritmo : 1;
    }

    // Prepara un texto para que la voz lo lea bien: quita los emoticonos, deletrea las siglas y pasa los ordinales a palabras
    function normalizarParaVoz(texto) {
      const ordinales = { 1: 'primero', 2: 'segundo', 3: 'tercero', 4: 'cuarto', 5: 'quinto', 6: 'sexto' };
      return texto
        // Emoticonos y los caracteres invisibles que los unen o los hacen colorear (\uFE0F y \u200D)
        .replace(/\p{Extended_Pictographic}|\uFE0F|\u200D/gu, '')
        // «6.º» se lee «sexto»; si el número no tiene ordinal conocido, se deja solo el número
        .replace(/(\d)\.º/g, function (coincidencia, numero) { return ordinales[numero] || numero; })
        // «IA» y «ESO» se deletrean para que la voz no las lea como palabras
        .replace(/\bIA\b/g, 'I A')
        .replace(/\bESO\b/g, 'E S O')
        .replace(/\s+/g, ' ')
        .trim();
    }

    // Texto de un bloque (párrafo, elemento de lista o título). Si empieza con una palabra en negrita, se lee como un título corto
    // seguido de una pausa («Cuidado con los datos. Hay…»), porque en pantalla la negrita ya los separa.
    function textoDeBloque(nodo) {
      const primero = nodo.firstElementChild;
      const empiezaConNegrita = primero && primero.tagName === 'STRONG' && nodo.firstChild === primero;
      if (!empiezaConNegrita) { return nodo.textContent; }
      const titulo = primero.textContent.trim();
      const resto = nodo.textContent.slice(primero.textContent.length);
      return titulo + (/[.!?…:]$/.test(titulo) ? ' ' : '. ') + resto;
    }

    // Bloques de texto de la teoría de una misión, en el orden en que se leen: el título y después cada título, párrafo o elemento de lista
    function bloquesDeTeoria(numero) {
      const vista = document.getElementById('vista-mision-' + numero);
      const contenido = vista ? vista.querySelector('.teoria-contenido') : null;
      if (!contenido) { return []; }
      const copia = contenido.cloneNode(true);
      // Se quitan las partes que no son temario: la figura, el botón del glosario y los enlaces a otras webs
      copia.querySelectorAll(textoContenido('figure-enlace-glosario-recursos-externos')).forEach(function (nodo) { nodo.remove(); });
      // Un salto de línea se convierte en una pausa: textContent lo ignoraría y las palabras quedarían pegadas
      copia.querySelectorAll('br').forEach(function (salto) { salto.replaceWith(' . '); });
      const bloques = [normalizarParaVoz('Misión ' + numero + ': ' + listaMisiones[numero - 1].titulo)];
      // Solo los bloques más internos: un párrafo dentro de un elemento de lista se leería dos veces. «div > strong» son los rótulos como «Sí puede».
      const candidatos = copia.querySelectorAll('h3, h4, p, li, div > strong');
      Array.prototype.filter.call(candidatos, function (nodo) { return !nodo.querySelector('h3, h4, p, li'); }).forEach(function (nodo) {
        const texto = normalizarParaVoz(textoDeBloque(nodo));
        if (texto) { bloques.push(texto); }
      });
      return bloques;
    }

    // Parte un texto largo en trozos más cortos que el máximo: primero por comas y, si aun así sobra, por palabras
    function partirTextoLargo(texto) {
      const partes = texto.match(/[^,]+,?\s*/g) || [texto];
      const trozos = [];
      partes.forEach(function (parte) {
        let resto = parte.trim();
        while (resto.length > MAXIMO_CARACTERES_POR_TROZO) {
          // Se corta en el último espacio que cabe; si no hay ninguno, se corta en seco
          let corte = resto.lastIndexOf(' ', MAXIMO_CARACTERES_POR_TROZO);
          if (corte <= 0) { corte = MAXIMO_CARACTERES_POR_TROZO; }
          trozos.push(resto.slice(0, corte).trim());
          resto = resto.slice(corte).trim();
        }
        if (resto) { trozos.push(resto); }
      });
      return trozos;
    }

    // Divide los bloques en trozos de como máximo MAXIMO_CARACTERES_POR_TROZO caracteres, cortando por frases para que la voz haga pausas naturales
    function dividirEnTrozos(bloques) {
      const trozos = [];
      bloques.forEach(function (bloque) {
        // Cada bloque acaba en un signo de puntuación para que la voz haga una pausa antes del siguiente
        const texto = /[.!?…:]$/.test(bloque) ? bloque : bloque + '.';
        // Frases: texto hasta un signo de final de frase (con él incluido), o lo que quede al final
        const frases = texto.match(/[^.!?…]+[.!?…]+\s*|[^.!?…]+$/g) || [texto];
        let actual = '';
        frases.forEach(function (frase) {
          partirTextoLargo(frase.trim()).forEach(function (parte) {
            // Se van juntando frases mientras quepan en un trozo
            if (actual && (actual + ' ' + parte).length > MAXIMO_CARACTERES_POR_TROZO) { trozos.push(actual); actual = ''; }
            actual = actual ? actual + ' ' + parte : parte;
          });
        });
        trozos.push(actual);
      });
      return trozos.filter(function (trozo) { return /[\p{L}\p{N}]/u.test(trozo); });
    }

    // Una voz es válida si trae nombre e idioma. Algunas versiones de Edge han listado voces naturales con esos datos vacíos o con la palabra «undefined»
    // y el navegador acababa leyendo con otra voz (a veces una inglesa); esas entradas se descartan.
    function vozValida(voz) {
      return Boolean(voz) && typeof voz.name === 'string' && voz.name.trim() !== '' && voz.name.indexOf('undefined') < 0 && typeof voz.lang === 'string' && voz.lang.trim() !== '';
    }

    // ¿Tiene pinta de ser una voz de calidad? Por su nombre: «Natural» y «Neural» (voces de Edge), «Premium», «Enhanced» o «mejorada» y «Siri» (voces de Apple)
    function pareceVozNatural(voz) {
      return /natural|neural|premium|enhanced|mejorad|siri/i.test(voz.name);
    }

    // Identificador de una voz: su nombre y su idioma
    function claveDeVoz(voz) {
      return voz.name + '|' + voz.lang;
    }

    // Voces válidas en español que ofrece el navegador. El idioma puede venir como «es-ES» o como «es_ES», según el sistema
    function vocesEnEspanol() {
      // Sin soporte de voz no hay nada que listar (también protege a las funciones que se llaman al crear las barras)
      if (!escuchaDisponible()) { return []; }
      const voces = window.speechSynthesis.getVoices ? Array.prototype.slice.call(window.speechSynthesis.getVoices()) : [];
      return voces.filter(function (voz) { return vozValida(voz) && /^es([-_]|$)/i.test(voz.lang); });
    }

    // ¿Es una voz de Google? En Chrome, «Google español» es la voz elegida como preferida para esta web
    function esVozDeGoogle(voz) {
      return /^google/i.test(voz.name);
    }

    // Puntuación de una voz: funcionar en el propio dispositivo vale 100, más que todo lo demás junto
    // (10 si es de Google, 8 si parece natural y 2 si es de España). Así la elección automática nunca
    // prefiere una voz por internet: esa solo se usa si la persona la elige expresamente en el selector.
    function puntosDeVoz(voz) {
      return (voz.localService ? 100 : 0) + (esVozDeGoogle(voz) ? 10 : 0) + (pareceVozNatural(voz) ? 8 : 0) + (/^es[-_]ES$/i.test(voz.lang) ? 2 : 0);
    }

    // La mejor voz en español del propio dispositivo, para seguir leyendo si falla una voz por internet (por ejemplo, sin conexión); null si no hay ninguna
    function vozLocalDeRespaldo() {
      const locales = vocesEnEspanol().filter(function (voz) { return voz.localService; });
      return locales.length > 0 ? locales.slice().sort(function (a, b) { return puntosDeVoz(b) - puntosDeVoz(a); })[0] : null;
    }

    // Elige la voz: la que haya elegido expresamente la persona, si sigue existiendo (aunque sea por
    // internet, porque esa elección es suya y el selector lo indica); si no, la mejor voz DEL PROPIO
    // DISPOSITIVO. Sin voz local ni elección expresa devuelve null y no se lee nada: nunca se manda
    // el texto a un servicio de voz por internet por defecto (privacidad del alumnado).
    function elegirVozEnEspanol() {
      const voces = vocesEnEspanol();
      const elegida = voces.find(function (voz) { return claveDeVoz(voz) === escucha.claveVoz; });
      if (elegida) { return elegida; }
      const locales = voces.filter(function (voz) { return voz.localService; });
      return locales.length > 0 ? locales.slice().sort(function (a, b) { return puntosDeVoz(b) - puntosDeVoz(a); })[0] : null;
    }

    // Lee la voz elegida y guardada en este dispositivo; vacía significa «automática»
    function leerVozElegida() {
      try { return localStorage.getItem(CLAVE_VOZ_DE_ESCUCHA) || ''; } catch (error) { return ''; }
    }

    // Guarda la voz elegida (o la borra si se vuelve a la automática); si no se puede guardar, solo vale para esta visita
    function guardarVozElegida(clave) {
      try {
        if (clave) { localStorage.setItem(CLAVE_VOZ_DE_ESCUCHA, clave); } else { localStorage.removeItem(CLAVE_VOZ_DE_ESCUCHA); }
      } catch (error) { /* no pasa nada */ }
    }


    // Pinta el estado de todas las barras de escucha: texto del botón, botón de parar, progreso y mensaje
    function actualizarBarrasDeEscucha() {
      document.querySelectorAll('.barra-escucha').forEach(function (barra) {
        const principal = barra.querySelector('.escucha-principal');
        if (!principal) { return; }
        const numero = Number(barra.getAttribute('data-escucha'));
        const esta = escucha.mision === numero && escucha.estado !== 'parada';
        principal.textContent = esta ? (escucha.estado === 'pausada' ? '▶ Seguir' : '⏸ Pausar') : textoContenido('escuchar-la-teoria');
        barra.querySelector('.escucha-parar').disabled = !esta;
        barra.querySelector('.escucha-progreso').textContent = esta ? (escucha.indice + 1) + ' de ' + escucha.trozos.length : '';
        let mensaje = '';
        if (esta) { mensaje = escucha.estado === 'pausada' ? textoContenido('en-pausa') : textoContenido('leyendo') + (escucha.usandoRespaldo ? textoContenido('trozo-con-una-voz-de-este-dispositivo') : ''); }
        else if (escucha.aviso && escucha.aviso.mision === numero) { mensaje = escucha.aviso.texto; }
        barra.querySelector('.escucha-estado').textContent = mensaje;
        barra.querySelector('.escucha-velocidad').value = escucha.velocidad;
        barra.querySelector('.escucha-voz').value = escucha.claveVoz;
      });
    }

    // Crea los controles de cada barra de escucha (botón principal, parar, velocidad y estado), o avisa de que el navegador no puede leer en voz alta
    function prepararBarrasDeEscucha() {
      escucha.velocidad = leerVelocidadDeEscucha();
      escucha.claveVoz = leerVozElegida();
      document.querySelectorAll('.barra-escucha').forEach(function (barra) {
        const numero = Number(barra.getAttribute('data-escucha'));
        barra.innerHTML = '';
        if (!escuchaDisponible()) {
          barra.appendChild(crearNodo('p', 'nota-escucha', textoContenido('tu-navegador-no-puede-leer-en-voz')));
          return;
        }
        barra.appendChild(crearBoton(textoContenido('escuchar-la-teoria'), textoContenido('boton-primario-escucha-principal'), function () { alPulsarEscuchar(numero); }));
        barra.appendChild(crearBoton('⏹ Parar', textoContenido('boton-claro-escucha-parar'), pararEscucha));

        // La etiqueta y el selector de velocidad van juntos para que no se separen en pantallas estrechas
        const grupo = crearNodo('div', 'escucha-grupo-velocidad');
        const etiqueta = crearNodo('label', 'escucha-etiqueta', 'Velocidad');
        etiqueta.setAttribute('for', 'escucha-velocidad-' + numero);
        const selector = document.createElement('select');
        selector.id = 'escucha-velocidad-' + numero;
        selector.className = 'escucha-velocidad';
        VELOCIDADES_DE_ESCUCHA.forEach(function (velocidad) {
          const opcion = document.createElement('option');
          opcion.value = velocidad.id;
          opcion.textContent = velocidad.nombre;
          selector.appendChild(opcion);
        });
        selector.addEventListener('change', function () { cambiarVelocidadDeEscucha(selector.value); });
        grupo.appendChild(etiqueta);
        grupo.appendChild(selector);
        barra.appendChild(grupo);

        // La voz: «Automática» elige solo voces del propio dispositivo; la persona puede elegir otra de la lista (se rellena en rellenarSelectoresDeVoz)
        const grupoVoz = crearNodo('div', 'escucha-grupo-voz');
        const etiquetaVoz = crearNodo('label', 'escucha-etiqueta', 'Voz');
        etiquetaVoz.setAttribute('for', 'escucha-voz-' + numero);
        const selectorVoz = document.createElement('select');
        selectorVoz.id = 'escucha-voz-' + numero;
        selectorVoz.className = 'escucha-voz';
        selectorVoz.addEventListener('change', function () { cambiarVozDeEscucha(selectorVoz.value); });
        grupoVoz.appendChild(etiquetaVoz);
        grupoVoz.appendChild(selectorVoz);
        barra.appendChild(grupoVoz);

        // «role=status» hace que los lectores de pantalla anuncien los cambios («Leyendo…», «En pausa.»); el progreso se oculta porque cambiaría a cada frase
        const estado = crearNodo('span', 'escucha-estado');
        estado.setAttribute('role', 'status');
        barra.appendChild(estado);
        const progreso = crearNodo('span', 'escucha-progreso');
        progreso.setAttribute('aria-hidden', 'true');
        barra.appendChild(progreso);
      });
      rellenarSelectoresDeVoz();
      // Muchos navegadores cargan las voces un momento después de abrir la página: se rellena de nuevo cuando avisan y, por si no avisan, pasado un segundo
      if (escuchaDisponible() && !escucha.escuchandoVoces) {
        escucha.escuchandoVoces = true;
        if (window.speechSynthesis.addEventListener) { window.speechSynthesis.addEventListener('voiceschanged', rellenarSelectoresDeVoz); }
        else { window.speechSynthesis.onvoiceschanged = rellenarSelectoresDeVoz; }
        window.setTimeout(rellenarSelectoresDeVoz, 1000);
      }
      actualizarBarrasDeEscucha();
    }

    // Botón principal de una barra: empieza a leer, pausa o sigue, según lo que esté pasando en esa misión
    function alPulsarEscuchar(numero) {
      if (escucha.mision === numero && escucha.estado === 'leyendo') { pausarEscucha(); }
      else if (escucha.mision === numero && escucha.estado === 'pausada') { reanudarEscucha(); }
      else { empezarEscucha(numero); }
    }

    // Empieza a leer la teoría de una misión desde el principio (si se estaba leyendo otra cosa, se para antes)
    function empezarEscucha(numero) {
      pararEscucha();
      const trozos = dividirEnTrozos(bloquesDeTeoria(numero));
      if (trozos.length === 0) { return; }
      // Se despliega la teoría para poder seguir el texto con los ojos mientras se escucha
      const desplegable = document.querySelector('#vista-mision-' + numero + ' details.teoria');
      if (desplegable) { desplegable.open = true; }
      escucha.voz = elegirVozEnEspanol();
      if (!escucha.voz) {
        // Sin voz del dispositivo ni elección expresa de una por internet no se lee:
        // se avisa en la barra para que un adulto decida si elige una voz por internet.
        escucha.aviso = { mision: numero, texto: textoContenido('no-hay-una-voz-de-este-dispositivo') };
        actualizarBarrasDeEscucha();
        return;
      }
      escucha.mision = numero;
      escucha.trozos = trozos;
      escucha.indice = 0;
      escucha.estado = 'leyendo';
      escucha.usandoRespaldo = false;
      escucha.aviso = null;
      leerTrozoActual();
    }

    // Lee el trozo en el que se está; al acabar, pasa al siguiente y, tras el último, termina
    function leerTrozoActual() {
      if (escucha.indice >= escucha.trozos.length) { terminarEscucha(); return; }
      if (!escucha.voz) {
        // Sin voz del dispositivo ni elección expresa no se lee con la voz por
        // defecto del navegador (podría ser por internet): se para y se avisa.
        const mision = escucha.mision;
        pararEscucha(false);
        escucha.aviso = { mision: mision, texto: textoContenido('no-hay-una-voz-de-este-dispositivo') };
        actualizarBarrasDeEscucha();
        return;
      }
      const ficha = escucha.ficha;
      const locucion = new SpeechSynthesisUtterance(escucha.trozos[escucha.indice]);
      locucion.lang = escucha.voz.lang;
      locucion.voice = escucha.voz;
      locucion.rate = ritmoDeEscucha();
      // Los avisos de una locución antigua (de otra ficha) se ignoran
      locucion.onend = function () {
        if (ficha !== escucha.ficha) { return; }
        escucha.indice++;
        leerTrozoActual();
      };
      // Si algo interrumpe la voz desde fuera (por ejemplo, Byte empieza a hablar), la lectura se para sin volver a cancelar la voz.
      // Si la voz falla de verdad (por ejemplo, un dispositivo sin voces), además se avisa en la barra para que no parezca que no pasa nada.
      locucion.onerror = function (evento) {
        if (ficha !== escucha.ficha) { return; }
        const mision = escucha.mision;
        const interrumpida = Boolean(evento) && (evento.error === 'interrupted' || evento.error === 'canceled');
        // Si falla una voz por internet (por ejemplo, sin conexión), se sigue una sola vez con la mejor voz del propio dispositivo
        if (!interrumpida && escucha.voz && !escucha.voz.localService && !escucha.usandoRespaldo) {
          const respaldo = vozLocalDeRespaldo();
          if (respaldo) {
            escucha.usandoRespaldo = true;
            escucha.voz = respaldo;
            actualizarBarrasDeEscucha();
            leerTrozoActual();
            return;
          }
        }
        pararEscucha(false);
        if (!interrumpida) {
          escucha.aviso = { mision: mision, texto: textoContenido('no-se-ha-podido-leer-en-voz') };
          actualizarBarrasDeEscucha();
        }
      };
      try { window.speechSynthesis.speak(locucion); } catch (error) { pararEscucha(false); return; }
      actualizarBarrasDeEscucha();
    }

    // Pausa la lectura
    function pausarEscucha() {
      try { window.speechSynthesis.pause(); } catch (error) { /* si no se puede pausar, no pasa nada */ }
      escucha.estado = 'pausada';
      actualizarBarrasDeEscucha();
    }

    // Sigue leyendo después de una pausa
    function reanudarEscucha() {
      try { window.speechSynthesis.resume(); } catch (error) { /* si no se puede seguir, no pasa nada */ }
      escucha.estado = 'leyendo';
      actualizarBarrasDeEscucha();
    }

    // Para la lectura y deja todo en su estado inicial. Con «false» no se cancela la voz (cuando ya la ha interrumpido otra cosa).
    // Se usa también como función de un botón, que la llama con el evento como primer dato: por eso solo «false» evita cancelar.
    function pararEscucha(cancelarVoz) {
      // Al cambiar la ficha, los avisos de la locución que se está cancelando se ignoran
      escucha.ficha++;
      if (cancelarVoz !== false && escuchaDisponible()) {
        try {
          // Algunos navegadores se quedan en pausa tras cancelar una locución pausada; se reanuda antes para que la siguiente suene
          if (escucha.estado === 'pausada') { window.speechSynthesis.resume(); }
          window.speechSynthesis.cancel();
        } catch (error) { /* no pasa nada */ }
      }
      escucha.estado = 'parada';
      escucha.mision = 0;
      escucha.trozos = [];
      escucha.indice = 0;
      escucha.aviso = null;
      actualizarBarrasDeEscucha();
    }

    // Termina la lectura al llegar al final y deja el mensaje «Lectura terminada.» en la barra de esa misión
    function terminarEscucha() {
      const mision = escucha.mision;
      pararEscucha(false);
      escucha.aviso = { mision: mision, texto: textoContenido('lectura-terminada') };
      actualizarBarrasDeEscucha();
    }

    // Cambia la velocidad: la guarda, la pone en todos los selectores y, si se está leyendo, la aplica ya volviendo a empezar el trozo actual
    function cambiarVelocidadDeEscucha(identificador) {
      escucha.velocidad = identificador;
      guardarVelocidadDeEscucha(identificador);
      if (escucha.estado === 'leyendo') {
        escucha.ficha++;
        try { window.speechSynthesis.cancel(); } catch (error) { /* no pasa nada */ }
        leerTrozoActual();
      }
      actualizarBarrasDeEscucha();
    }

    // Rellena los selectores de voz con «Automática» y las voces en español de este dispositivo; las que funcionan por internet lo indican.
    // Se llama al crear las barras y cada vez que el navegador avisa de que ha cargado voces.
    function rellenarSelectoresDeVoz() {
      const voces = vocesEnEspanol();
      // Si ya hay voces y la elegida no está entre ellas (se desinstaló), se vuelve a la automática; mientras no haya voces cargadas no se toca
      if (voces.length > 0 && escucha.claveVoz && !voces.some(function (voz) { return claveDeVoz(voz) === escucha.claveVoz; })) { escucha.claveVoz = ''; }
      document.querySelectorAll('.escucha-voz').forEach(function (selector) {
        selector.innerHTML = '';
        const automatica = document.createElement('option');
        automatica.value = '';
        automatica.textContent = textoContenido('automatica-solo-voz-del-dispositivo');
        selector.appendChild(automatica);
        voces.forEach(function (voz) {
          const opcion = document.createElement('option');
          opcion.value = claveDeVoz(voz);
          opcion.textContent = voz.name + (voz.localService ? '' : textoContenido('trozo-por-internet'));
          selector.appendChild(opcion);
        });
        selector.value = escucha.claveVoz;
      });
    }

    // Cambia la voz: la guarda y, si se está leyendo, la aplica ya volviendo a empezar el trozo actual con la voz nueva
    function cambiarVozDeEscucha(clave) {
      escucha.claveVoz = clave;
      guardarVozElegida(clave);
      escucha.voz = elegirVozEnEspanol();
      escucha.usandoRespaldo = false;
      if (escucha.estado === 'leyendo') {
        escucha.ficha++;
        try { window.speechSynthesis.cancel(); } catch (error) { /* no pasa nada */ }
        leerTrozoActual();
      }
      actualizarBarrasDeEscucha();
    }
