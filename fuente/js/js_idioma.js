    /* =====================================================================
       IDIOMA DE LA INTERFAZ (castellano / català)
       =====================================================================
       La web se escribe siempre en castellano (es el idioma fuente) y, si el
       idioma elegido es el catalán, este bloque traduce el texto visible ya
       pintado usando el diccionario global window.BYTE_IA_CA, un objeto
       { «texto en castellano»: «text en català» } que define el bloque
       js_traducciones_ca.js (va justo antes que este en las plantillas).
       Si ese diccionario no existe o está vacío, no pasa nada: la página se
       queda en castellano y el selector sigue funcionando.

       Cómo se elige el idioma, de más a menos prioridad:
         1. El parámetro de la dirección: ?idioma=ca o ?idioma=es.
         2. Lo guardado en este navegador (localStorage «byte-ia-idioma»).
         3. Castellano.
       El idioma que gana se guarda en localStorage, así un enlace con
       ?idioma=ca deja el catalán puesto también al pasar al examen.

       Al cambiar de idioma con el selector se guarda la elección, se pone
       el parámetro en la dirección y se RECARGA la página. Se ha elegido
       recargar en vez de traducir «en vivo» porque es lo robusto: la página
       se vuelve a pintar desde el castellano fuente y se traduce entera,
       sin tener que deshacer traducciones ni perseguir textos a medias al
       volver de catalán a castellano. El progreso y el borrador del examen
       ya se guardan en el navegador, así que no se pierde nada guardado.

       Qué se traduce (solo en catalán, y solo si la cadena exacta está en
       el diccionario; si no está, se queda en castellano):
         - Los nodos de texto, por coincidencia exacta tras normalizar los
           espacios (se conservan los espacios de los extremos).
         - Los atributos placeholder, title, aria-label y alt.
         - El título de la pestaña (document.title) y la descripción meta.
       Qué NO se toca nunca: script, style, noscript, textarea (ahí va la
       entrega del examen), lo que escribe el alumnado en el chat
       (.mensaje-persona), lo editable (contenteditable), el propio
       selector de idioma y todo lo que lleve data-no-traducir. Tampoco se
       toca ningún atributo de lógica (data-accion…): solo
       cambia el texto que se ve o se oye con lector de pantalla.

       El contenido que aparece después (misiones, chat de Byte, diálogos…)
       lo caza un MutationObserver que traduce solo los trozos nuevos. Al
       aplicar traducciones el observador se desconecta un momento para no
       reaccionar a sus propios cambios (sin bucles).

       Para otros bloques: window.BYTE_IA_IDIOMA ('es' o 'ca'),
       idiomaActual() y cambiarIdioma('es'|'ca'). Si el diccionario se
       cargara tarde, window.BYTE_IA_APLICAR_TRADUCCIONES() reaplica todo.
       ===================================================================== */
    (function () {
      // Catalán desactivado hasta revisión (caso 1): el ensamblador pone false
      // en el producto; las pruebas pueden preajustar la ventana a true/false.
      window.BYTE_IA_CATALAN_ACTIVO = window.BYTE_IA_CATALAN_ACTIVO === undefined
        ? /*__CATALAN_ACTIVO__*/true : window.BYTE_IA_CATALAN_ACTIVO;
      var CLAVE_IDIOMA = 'byte-ia-idioma';
      var ATRIBUTOS_TRADUCIBLES = ['placeholder', 'title', 'aria-label', 'alt'];
      // Etiquetas del selector en cada idioma (el selector no pasa por el diccionario)
      var ETIQUETAS_SELECTOR = {
        es: { grupo: 'Idioma', es: textoContenido('castellano-es'), ca: textoContenido('catalan-ca') },
        ca: { grupo: 'Idioma', es: textoContenido('castella-es'), ca: textoContenido('catala-ca') }
      };

      // Indica si un valor es un idioma admitido («es» o «ca»).
      function idiomaValido(valor) { return valor === 'es' || valor === 'ca'; }

      // Idioma pedido en la dirección (?idioma=ca), o null si no viene o no vale
      function idiomaDeLaDireccion() {
        try {
          var pedido = new URLSearchParams(window.location.search).get('idioma');
          return idiomaValido(pedido) ? pedido : null;
        } catch (error) { return null; }
      }

      // Devuelve el idioma guardado en este navegador si es válido, o null si no hay ninguno o no se puede leer.
      function idiomaGuardado() {
        try {
          var guardado = window.localStorage.getItem(CLAVE_IDIOMA);
          return idiomaValido(guardado) ? guardado : null;
        } catch (error) { return null; } // sin almacenamiento (modo privado, etc.)
      }

      // Guarda el idioma elegido en este navegador; si no se puede, se sigue sin guardar.
      function guardarIdioma(idioma) {
        try { window.localStorage.setItem(CLAVE_IDIOMA, idioma); } catch (error) { /* se sigue sin guardar */ }
      }

      // Prioridad: dirección > guardado > castellano. El que gana se guarda.
      var idioma = idiomaDeLaDireccion() || idiomaGuardado() || 'es';
      if (!window.BYTE_IA_CATALAN_ACTIVO) { idioma = 'es'; }
      else { guardarIdioma(idioma); }
      window.BYTE_IA_IDIOMA = idioma;
      // Devuelve el idioma activo de la interfaz («es» o «ca») para el resto de bloques.
      window.idiomaActual = function () { return idioma; };

      // Cambia el idioma: guarda, refleja el parámetro en la dirección y recarga (ver cabecera)
      window.cambiarIdioma = function (nuevo) {
        if (!idiomaValido(nuevo) || nuevo === idioma) { return; }
        if (nuevo === 'ca' && !window.BYTE_IA_CATALAN_ACTIVO) { return; }
        // Gancho opcional (examen de bloque con respuestas marcadas, caso 21):
        // si quien lo define dice que no, no se guarda ni se recarga nada.
        if (typeof confirmarCambioDeIdioma === 'function' && !confirmarCambioDeIdioma()) { return; }
        guardarIdioma(nuevo);
        if (typeof guardarVistaParaIdioma === 'function') { guardarVistaParaIdioma(); }
        try {
          var direccion = new URL(window.location.href);
          direccion.searchParams.set('idioma', nuevo);
          window.location.assign(direccion.href);
        } catch (error) {
          window.location.reload();
        }
      };

      // El lang y data-idioma ya los puso pronto el script de la cabecera;
      // aquí se confirman con el idioma definitivo.
      document.documentElement.setAttribute('lang', idioma);
      document.documentElement.setAttribute('data-idioma', idioma);

      // ---------- Selector ES | CA ----------
      function prepararSelector() {
        var etiquetas = ETIQUETAS_SELECTOR[idioma];
        document.querySelectorAll('.selector-idioma').forEach(function (selector) {
          selector.setAttribute('aria-label', etiquetas.grupo);
          selector.querySelectorAll('[data-idioma-opcion]').forEach(function (boton) {
            var suyo = boton.getAttribute('data-idioma-opcion');
            if (!idiomaValido(suyo)) { return; }
            if (suyo === 'ca' && !window.BYTE_IA_CATALAN_ACTIVO) {
              boton.hidden = true; boton.disabled = true;
              var separador = selector.querySelector('.selector-idioma-separador');
              if (separador) { separador.hidden = true; }
            }
            boton.setAttribute('aria-pressed', suyo === idioma ? 'true' : 'false');
            boton.setAttribute('aria-label', etiquetas[suyo]);
            boton.addEventListener('click', function () { window.cambiarIdioma(suyo); });
          });
        });
      }

      // ---------- Diccionario ----------
      // Mapa con las claves normalizadas (espacios colapsados y sin extremos),
      // para que dé igual cómo venga partido el texto en el HTML o en el JS.
      // Se reconstruye solo si cambia el objeto diccionario.
      var diccionarioUsado = null;
      var mapa = null;
      var patrones = []; // plantillas con {marcador} o dígitos, para cadenas interpoladas

      function normalizar(texto) { return String(texto).replace(/\s+/g, ' ').trim(); }

      // Escapa los caracteres especiales de una expresión regular para buscar el texto tal cual.
      function escaparExpresionRegular(texto) { return texto.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }

      // Devuelve el mapa de traducción listo para usar, reconstruyéndolo solo si ha cambiado el diccionario; null si no hay diccionario.
      function obtenerMapa() {
        var diccionario = window.BYTE_IA_CA;
        if (!diccionario || typeof diccionario !== 'object') { return null; }
        if (diccionario === diccionarioUsado) { return mapa; }
        diccionarioUsado = diccionario;
        mapa = Object.create(null);
        patrones = [];
        Object.keys(diccionario).forEach(function (clave) {
          var valor = diccionario[clave];
          var claveNormalizada = normalizar(clave);
          if (claveNormalizada !== '' && typeof valor === 'string' && valor !== '' &&
              !(claveNormalizada in mapa)) {
            mapa[claveNormalizada] = valor;
            // Plantilla interpolada: «Misión {n}» o con dígitos fijos que en
            // pantalla cambian («Contestadas: 3 de 10»). Se compila a regex
            // capturando marcadores y números para reinsertarlos traducidos.
            if (/\{[^}]+\}|\d/.test(claveNormalizada)) {
              var partes = claveNormalizada.split(/(\{[^}]+\}|\d+(?:[.,]\d+)?)/g);
              var fuenteExpresionRegular = '^' + partes.map(function (parte) {
                return /^\{[^}]+\}$/.test(parte) ? '(.+?)'
                  : /^\d+(?:[.,]\d+)?$/.test(parte) ? '(\\d+(?:[.,]\\d+)?)'
                  : escaparExpresionRegular(parte);
              }).join('') + '$';
              // Solo si la plantilla tiene texto fijo suficiente (evita
              // patrones genéricos tipo «{n}» que cazarían cualquier cosa)
              var textoFijo = partes.filter(function (p) { return !/^\{[^}]+\}$/.test(p) && !/^\d/.test(p); }).join('');
              if (textoFijo.replace(/[^A-Za-zÀ-ÿ]/g, '').length >= 3) {
                patrones.push({ expresionRegular: new RegExp(fuenteExpresionRegular), valor: valor });
              }
            }
          }
        });
        // Plantillas más largas primero: la más específica gana
        patrones.sort(function (a, b) { return b.valor.length - a.valor.length; });
        return Object.keys(mapa).length > 0 ? mapa : null;
      }

      // Traducción de una cadena suelta, o null si no está en el diccionario.
      // Primero coincidencia exacta; si no, plantilla interpolada reinsertando
      // los valores capturados (números, nombres) en la traducción.
      function traducirCadena(texto) {
        var diccionario = obtenerMapa();
        if (!diccionario) { return null; }
        var clave = normalizar(texto);
        if (clave === '') { return null; }
        if (clave in diccionario) { return diccionario[clave]; }
        for (var i = 0; i < patrones.length; i++) {
          var coincidencia = patrones[i].expresionRegular.exec(clave);
          if (coincidencia) {
            var capturas = coincidencia.slice(1);
            var indice = 0;
            return patrones[i].valor.replace(/\{[^}]+\}|\d+(?:[.,]\d+)?/g, function () {
              return indice < capturas.length ? capturas[indice++] : arguments[0];
            });
          }
        }
        return null;
      }

      // ---------- Traducción del DOM ----------
      var ETIQUETAS_EXCLUIDAS = { SCRIPT: true, STYLE: true, NOSCRIPT: true, TEXTAREA: true };

      // Indica si un elemento no debe traducirse: etiquetas de código o estilo, mensajes del alumnado, el selector de idioma o lo marcado con data-no-traducir.
      function elementoExcluido(elemento) {
        return ETIQUETAS_EXCLUIDAS[elemento.tagName] === true ||
          elemento.classList.contains('mensaje-persona') ||      // lo que escribe el alumnado en el chat
          elemento.classList.contains('selector-idioma') ||      // el selector se etiqueta a mano
          elemento.hasAttribute('data-no-traducir') ||
          elemento.isContentEditable;
      }

      // Traduce un nodo de texto si su contenido está en el diccionario, conservando los espacios de los extremos.
      function traducirNodoTexto(nodo) {
        var original = nodo.nodeValue;
        if (!original || original.trim() === '') { return; }
        var traducido = traducirCadena(original);
        if (traducido === null) { return; } // no está: se queda en castellano
        // Se conservan los espacios de los extremos del nodo original
        var extremos = /^(\s*)[\s\S]*?(\s*)$/.exec(original);
        var nuevo = extremos[1] + traducido + extremos[2];
        if (nuevo !== original) { nodo.nodeValue = nuevo; }
      }

      // Traduce los atributos visibles de un elemento (placeholder, title, aria-label y alt) si están en el diccionario.
      function traducirAtributos(elemento) {
        ATRIBUTOS_TRADUCIBLES.forEach(function (atributo) {
          var valor = elemento.getAttribute(atributo);
          if (!valor) { return; }
          var traducido = traducirCadena(valor);
          if (traducido !== null && traducido !== valor) { elemento.setAttribute(atributo, traducido); }
        });
      }

      // Traduce un subárbol entero, podando lo excluido sin bajar a ello
      function traducirSubarbol(nodo) {
        if (nodo.nodeType === 3) { traducirNodoTexto(nodo); return; }
        if (nodo.nodeType !== 1 || elementoExcluido(nodo)) { return; }
        traducirAtributos(nodo);
        for (var i = 0; i < nodo.childNodes.length; i++) { traducirSubarbol(nodo.childNodes[i]); }
      }

      // ¿El nodo está dentro de algo excluido? (para trozos sueltos del observador)
      function dentroDeExcluido(nodo) {
        var actual = nodo.nodeType === 1 ? nodo : nodo.parentElement;
        while (actual) {
          if (elementoExcluido(actual)) { return true; }
          actual = actual.parentElement;
        }
        return false;
      }

      // ---------- Observador de contenido dinámico ----------
      var observador = null;
      var pendientes = [];       // [{ nodo, soloAtributos }]
      var temporizador = null;

      // Conecta el observador de cambios para traducir el contenido que aparezca después.
      function observar() {
        if (!observador) { return; }
        observador.observe(document.documentElement, {
          childList: true,
          subtree: true,
          characterData: true,
          attributes: true,
          attributeFilter: ATRIBUTOS_TRADUCIBLES
        });
      }

      // Aplica lo pendiente con el observador desconectado: así nuestros
      // propios cambios no vuelven a dispararlo (sin bucles).
      function aplicarPendientes() {
        temporizador = null;
        var lote = pendientes;
        pendientes = [];
        observador.disconnect();
        try {
          lote.forEach(function (trabajo) {
            if (!trabajo.nodo.isConnected || dentroDeExcluido(trabajo.nodo)) { return; }
            if (trabajo.soloAtributos && trabajo.nodo.nodeType === 1) { traducirAtributos(trabajo.nodo); }
            else { traducirSubarbol(trabajo.nodo); }
          });
        } finally {
          observar();
        }
      }

      // Encola un trozo para traducirlo en el siguiente ciclo, salvo que un ancestro ya vaya a traducirse entero.
      function encolar(nodo, soloAtributos) {
        // Si un ancestro ya está en la cola para traducirse entero, sobra este trozo
        for (var i = 0; i < pendientes.length; i++) {
          if (!pendientes[i].soloAtributos && pendientes[i].nodo.contains && pendientes[i].nodo.contains(nodo)) { return; }
        }
        pendientes.push({ nodo: nodo, soloAtributos: soloAtributos === true });
        if (temporizador === null) { temporizador = window.setTimeout(aplicarPendientes, 0); }
      }

      // Recibe los cambios de la página y encola los nodos nuevos o modificados para traducirlos.
      function alMutar(mutaciones) {
        mutaciones.forEach(function (mutacion) {
          if (mutacion.type === 'childList') {
            mutacion.addedNodes.forEach(function (nodo) { encolar(nodo, false); });
          } else if (mutacion.type === 'characterData') {
            encolar(mutacion.target, false);
          } else { // attributes: es el tercer tipo que vigila el observador
            encolar(mutacion.target, true);
          }
        });
      }

      // Traducción completa de la página (la inicial, y la manual si el
      // diccionario llegara tarde). En castellano no hay nada que hacer.
      function aplicarTraducciones() {
        aplicarNombresMaterias();
        if (idioma !== 'ca' || !obtenerMapa()) { return; }
        if (observador) { observador.disconnect(); }
        try {
          var titulo = traducirCadena(document.title);
          if (titulo !== null) { document.title = titulo; }
          var descripcion = document.querySelector('meta[name="description"]');
          if (descripcion) {
            var textoDescripcion = traducirCadena(descripcion.getAttribute('content') || '');
            if (textoDescripcion !== null) { descripcion.setAttribute('content', textoDescripcion); }
          }
          traducirSubarbol(document.body);
        } finally {
          observar();
        }
        // Primer pintado visible ya en catalán (caso 16): la cabecera
        // ocultó la página hasta que el diccionario estuviera aplicado.
        document.documentElement.style.visibility = '';
      }
      window.BYTE_IA_APLICAR_TRADUCCIONES = aplicarTraducciones;
      // Traducción de una cadena suelta para lo que no pasa por el DOM
      // (el lienzo de compartir/diploma): en castellano devuelve el texto
      // tal cual; en catalán, su traducción o el texto si no está.
      window.BYTE_IA_TRADUCIR = function (texto) {
        if (idioma !== 'ca') { return texto; }
        var traducido = traducirCadena(texto);
        if (traducido === null) { return texto; }
        var extremos = /^(\s*)[\s\S]*?(\s*)$/.exec(texto);
        return extremos[1] + traducido + extremos[2];
      };

      // Nombre de materia en el idioma activo (caso 26): los enlaces del
      // mapa llevan data-nombre-es/ca desde el manifiesto y aquí se pone
      // el que toca, sin depender del diccionario catalán. Al cambiar de
      // idioma la página se recarga y esto vuelve a aplicarse.
      function aplicarNombresMaterias() {
        document.querySelectorAll('[data-nombre-es]').forEach(function (enlace) {
          var nombre = enlace.getAttribute('data-nombre-' + idioma) ||
            enlace.getAttribute('data-nombre-es');
          if (nombre) { enlace.textContent = nombre; }
        });
      }

      // ---------- Arranque ----------
      // Este bloque va el último de las plantillas: la aplicación ya ha
      // pintado su primera pantalla, así que la pasada inicial lo cubre
      // todo y el observador caza lo que aparezca después.
      prepararSelector();
      aplicarNombresMaterias();
      if (idioma === 'ca') {
        // El observador se conecta aunque aún no haya diccionario: si este
        // llegara tarde, BYTE_IA_APLICAR_TRADUCCIONES() traduce lo pintado
        // y el observador ya caza lo nuevo. Sin diccionario, traducir es
        // no hacer nada (la página se queda en castellano, sin errores).
        if (window.MutationObserver) { observador = new MutationObserver(alMutar); }
        aplicarTraducciones();
        // Si el diccionario ya había llegado (aunque viniera vacío), la
        // página no debe quedarse oculta esperando al cargador (caso 16).
        if (window.BYTE_IA_CA_DATOS) { document.documentElement.style.visibility = ''; }
        observar();
      }
    })();
