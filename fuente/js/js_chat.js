    /* =====================================================================
       CHAT DE REGLAS DE BYTE (sin modelo de IA; respuestas por reglas)
       ===================================================================== */

    const MAXIMO_MENSAJES_CHAT = 60;
    let chatAbierto = false;
    let misionActual = 0;                // misión que se está viendo (0 si no hay ninguna)
    let temporizadorChat = null;

    // Quita mayúsculas, tildes y signos para poder comparar textos
    function normalizarTexto(texto) {
      // NFD separa cada letra de su tilde; el intervalo \u0300–\u036f son las tildes sueltas, que se eliminan.
      return String(texto).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
    }

    // ¿Aparece alguna de estas raíces (trozos de palabra) en el texto?
    function contieneRaices(textoNormalizado, lista) {
      return lista.some(function (raiz) { return textoNormalizado.indexOf(raiz) >= 0; });
    }

    // ---------- Mensajes ----------

    // Reglas del chat cuya respuesta lleva enlaces de ayuda
    const ENLACES_DE_AYUDA_EN = contenidoJSON('es/chat').ENLACES_DE_AYUDA_EN;
    // Direcciones fijas (verificadas por el propietario del proyecto); el aviso de salida las atiende como a cualquier enlace externo
    const ENLACES_DE_AYUDA = contenidoJSON('es/chat').ENLACES_DE_AYUDA;

    // Crea el bloque de enlaces de ayuda con elementos del DOM (sin innerHTML)
    function crearEnlacesDeAyuda() {
      const bloque = document.createElement('p');
      bloque.className = 'enlaces-ayuda';
      ENLACES_DE_AYUDA.forEach(function (dato, posicion) {
        if (posicion > 0) { bloque.appendChild(document.createTextNode(' · ')); }
        const enlace = document.createElement('a');
        enlace.className = 'enlace-externo';
        enlace.href = dato.url;
        enlace.target = '_blank';
        enlace.rel = textoContenido('noopener-noreferrer');
        enlace.textContent = dato.texto;
        enlace.setAttribute('data-aviso', textoContenido('anar-es-una-fundacion-que-ayuda-a'));
        bloque.appendChild(enlace);
      });
      return bloque;
    }

    // «regla» (opcional) son los datos de cómo decidió Byte; con ellos aparece el botón «¿Por qué has dicho eso?»
    function anadirMensajeChat(autor, texto, regla) {
      const lista = document.getElementById('chat-mensajes');
      if (!lista) { return; }
      const elemento = document.createElement('p');
      elemento.className = (autor === 'byte') ? 'mensaje-byte' : 'mensaje-persona';
      elemento.textContent = texto;
      if (autor === 'byte' && regla) {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'por-que-byte';
        boton.textContent = textoContenido('por-que-has-dicho-eso');
        boton.setAttribute('aria-expanded', 'false');
        const caja = document.createElement('div');
        caja.className = 'explicacion-byte';
        caja.hidden = true;
        caja.textContent = explicarRegla(regla);
        boton.addEventListener('click', function () {
          const abrir = caja.hidden;
          caja.hidden = !abrir;
          boton.setAttribute('aria-expanded', abrir ? 'true' : 'false');
          lista.scrollTop = lista.scrollHeight;
        });
        elemento.appendChild(boton);
        elemento.appendChild(caja);
      }
      // En las respuestas de ayuda se añaden enlaces FIJOS a ANAR (nunca salen de lo que escribe el alumno) y pasan por el aviso de salida
      if (autor === 'byte' && regla && ENLACES_DE_AYUDA_EN.indexOf(regla.id) >= 0) { elemento.appendChild(crearEnlacesDeAyuda()); }
      lista.appendChild(elemento);
      while (lista.children.length > MAXIMO_MENSAJES_CHAT) { lista.removeChild(lista.firstChild); }
      lista.scrollTop = lista.scrollHeight;
    }

    // Respuesta de Byte dentro del chat, con «escribiendo…» antes (si no hay movimiento reducido)
    function responderEnChat(texto, estado, despuesDeResponder, regla) {
      const lista = document.getElementById('chat-mensajes');
      window.clearTimeout(temporizadorChat);
      ponerEstadoGuia(estado || 'contento');

      // Quita el «escribiendo…», añade la respuesta de Byte al chat, la lee en voz alta (si está activada) y ejecuta la acción pendiente.
      function publicar() {
        const escribiendo = lista.querySelector('.mensaje-escribiendo');
        if (escribiendo) { lista.removeChild(escribiendo); }
        anadirMensajeChat('byte', texto, regla);
        hablarGuia(texto);
        if (despuesDeResponder) { despuesDeResponder(); }
      }

      if (prefiereMenosMovimiento()) {
        publicar();
        return;
      }
      const escribiendo = document.createElement('p');
      escribiendo.className = textoContenido('mensaje-byte-mensaje-escribiendo');
      escribiendo.setAttribute('aria-hidden', 'true');
      escribiendo.innerHTML = textoContenido('trozo-span-class-puntos-escribiendo-i-i-i-i-i-i-span');
      lista.appendChild(escribiendo);
      lista.scrollTop = lista.scrollHeight;
      temporizadorChat = window.setTimeout(publicar, MILISEGUNDOS_ESCRIBIENDO);
    }

    // Crea los botones de sugerencia que hay bajo el chat; cada uno envía una pregunta ya escrita.
    function pintarSugerenciasChat() {
      const zona = document.getElementById('chat-sugerencias');
      zona.innerHTML = '';
      const sugerencias = [
        { texto: textoContenido('llevame-a-mi-mision'), pregunta: 'continua' },
        { texto: textoContenido('dame-una-pista'), pregunta: textoContenido('dame-una-pista-2') },
        { texto: textoContenido('que-es-un-prompt'), pregunta: textoContenido('que-es-un-prompt-2') },
        { texto: textoContenido('que-ia-uso-2'), pregunta: textoContenido('que-ia-uso') },
        { texto: textoContenido('mis-herramientas'), pregunta: textoContenido('abre-las-herramientas') },
        { texto: 'Repasar', pregunta: 'repaso' },
        { texto: textoContenido('como-voy'), pregunta: textoContenido('cuantas-estrellas-llevo') },
        { texto: textoContenido('abrir-el-glosario'), pregunta: 'glosario' }
      ];
      sugerencias.forEach(function (sugerencia) {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'sugerencia-chat';
        boton.textContent = sugerencia.texto;
        boton.addEventListener('click', function () { enviarPregunta(sugerencia.texto, sugerencia.pregunta); });
        zona.appendChild(boton);
      });
    }

    // Vacía el chat y borra lo que Byte recordaba (se usa al cambiar de perfil).
    function reiniciarChat() {
      window.clearTimeout(temporizadorChat);
      olvidarMemoriaByte();
      const lista = document.getElementById('chat-mensajes');
      lista.innerHTML = '';
      cerrarChat(false);
    }

    // Abre el panel del chat: lo muestra, oculta el globo, pone el saludo si está vacío y lleva el foco al campo de texto.
    function abrirChat() {
      chatAbierto = true;
      const panel = document.getElementById('chat-panel');
      panel.hidden = false;
      document.getElementById('asistente').classList.add('chat-abierto');
      ocultarGloboGuia();
      document.getElementById('asistente-orbe').setAttribute('aria-expanded', 'true');
      const lista = document.getElementById('chat-mensajes');
      if (lista.children.length <= 1) { anadirMensajeChat('byte', frase('chat-saludo')); }
      lista.scrollTop = lista.scrollHeight;
      document.getElementById('chat-campo').focus();
    }

    // Cierra el panel del chat y, salvo que se indique lo contrario, devuelve el foco al orbe.
    function cerrarChat(devolverFoco) {
      if (!chatAbierto && document.getElementById('chat-panel').hidden) { return; }
      chatAbierto = false;
      document.getElementById('chat-panel').hidden = true;
      document.getElementById('asistente').classList.remove('chat-abierto');
      document.getElementById('asistente-orbe').setAttribute('aria-expanded', 'false');
      if (devolverFoco !== false) { document.getElementById('asistente-orbe').focus(); }
    }

    // Abre el chat si está cerrado y lo cierra si está abierto.
    function alternarChat() {
      if (chatAbierto) { cerrarChat(true); } else { abrirChat(); }
    }

    // Contador 0/120 del campo del chat (caso 10), también para lector de pantalla.
    function actualizarContadorChat() {
      const campo = document.getElementById('chat-campo');
      const contador = document.getElementById('chat-contador');
      contador.textContent = campo.value.length + '/120';
      contador.setAttribute('aria-label', campo.value.length + textoContenido('de-120-caracteres'));
    }

    // Envía una pregunta a Byte: la muestra como mensaje de la persona, obtiene la respuesta con las reglas y la publica en el chat.
    function enviarPregunta(textoVisible, preguntaInterna) {
      const texto = String(textoVisible).trim();
      if (texto === '') { return; }
      anadirMensajeChat('persona', texto);
      const respuesta = elegirRespuesta(preguntaInterna || texto);
      responderEnChat(respuesta.texto, respuesta.estado, respuesta.despues, respuesta.regla);
    }

    // ---------- Glosario ----------

    // Misión cuyo glosario se está viendo: 0 significa el glosario completo
    let glosarioMision = 0;

    // Texto de un nodo leyendo cada fragmento por separado y uniéndolos con un espacio. Así lo que va en negrita no queda pegado a lo que le sigue
    // («personales» y «Tu» no se convierten en «personalestu», que no se encontraría como palabra).
    function textoDeUnNodo(nodo) {
      const recorrido = document.createTreeWalker(nodo, NodeFilter.SHOW_TEXT);
      const trozos = [];
      while (recorrido.nextNode()) { trozos.push(recorrido.currentNode.nodeValue); }
      return trozos.join(' ');
    }

    // Texto de la página de una misión, ya normalizado (minúsculas, sin tildes y sin signos) y rodeado de espacios para buscar palabras completas.
    // Se leen el título, la teoría (sin el botón del glosario ni los enlaces a otras webs) y el título y la explicación de la actividad.
    function textoDeLaMision(numero) {
      const vista = document.getElementById('vista-mision-' + numero);
      if (!vista) { return ' '; }
      const teoria = vista.querySelector('.teoria-contenido').cloneNode(true);
      teoria.querySelectorAll('.enlace-glosario, .recursos-externos').forEach(function (nodo) { nodo.remove(); });
      const actividad = vista.querySelectorAll('.tarjeta-seccion')[1];
      const introduccion = [actividad.querySelector('h3')].concat(Array.prototype.filter.call(actividad.children, function (hijo) { return hijo.tagName === 'P'; })).filter(Boolean);
      const texto = [vista.querySelector('h1'), teoria].concat(introduccion).map(textoDeUnNodo).join(' ');
      return ' ' + normalizarTexto(texto).replace(/[^a-z0-9]+/g, ' ') + ' ';
    }

    // Términos del glosario que aparecen en la página de una misión: se busca su nombre (antes y dentro del paréntesis) y cada uno de sus alias como palabras completas
    function terminosDeLaMision(numero) {
      const texto = textoDeLaMision(numero);
      return listaGlosario.filter(function (entrada) {
        const nombres = [entrada.termino.replace(/\(.*\)/, ''), (entrada.termino.match(/\((.*)\)/) || ['', ''])[1]].map(function (nombre) { return normalizarTexto(nombre).replace(/[^a-z0-9]+/g, ' ').trim(); });
        return entrada.alias.concat(nombres).some(function (nombre) { return nombre !== '' && texto.indexOf(' ' + nombre + ' ') >= 0; });
      });
    }

    // Pinta la lista del glosario filtrada por lo escrito (sin distinguir tildes ni mayúsculas) y ordenada por término.
    function pintarGlosario(filtro) {
      const lista = document.getElementById('lista-glosario');
      const normalizado = normalizarTexto(filtro || '');
      // Se ordena una copia para no alterar el orden original del glosario.
      // Si se abrió desde una misión, solo se parte de los términos que aparecen en su página; si no, de todo el glosario
      const base = glosarioMision ? terminosDeLaMision(glosarioMision) : listaGlosario;
      const entradas = base.slice().sort(function (a, b) {
        return normalizarTexto(a.termino).localeCompare(normalizarTexto(b.termino), 'es');
      }).filter(function (entrada) {
        if (normalizado === '') { return true; }
        const pajar = normalizarTexto(entrada.termino + ' ' + entrada.alias.join(' ') + ' ' + entrada.definicion);
        return pajar.indexOf(normalizado) >= 0;
      });

      lista.innerHTML = '';
      entradas.forEach(function (entrada) {
        const tarjeta = document.createElement('article');
        tarjeta.className = 'entrada-glosario';

        const titulo = document.createElement('h3');
        titulo.textContent = entrada.termino;
        const definicion = document.createElement('p');
        definicion.textContent = entrada.definicion;
        const ejemplo = document.createElement('p');
        ejemplo.className = 'ejemplo-glosario';
        const etiqueta = document.createElement('strong');
        etiqueta.textContent = 'Ejemplo: ';
        ejemplo.appendChild(etiqueta);
        ejemplo.appendChild(document.createTextNode(entrada.ejemplo));
        tarjeta.appendChild(titulo);
        tarjeta.appendChild(definicion);
        tarjeta.appendChild(ejemplo);

        if (entrada.mision) {
          const enlace = document.createElement('button');
          enlace.type = 'button';
          enlace.className = 'enlace-boton';
          enlace.textContent = textoContenido('verlo-en-la-mision') + entrada.mision;
          enlace.setAttribute('data-accion', 'ir-mision-desde-glosario');
          enlace.setAttribute('data-numero', String(entrada.mision));
          tarjeta.appendChild(enlace);
        }
        lista.appendChild(tarjeta);
      });

      // El aviso de arriba dice qué se está viendo y deja pasar al glosario completo
      document.getElementById('zona-glosario-mision').hidden = !glosarioMision;
      document.getElementById('titulo-glosario').textContent = glosarioMision ? textoContenido('glosario-de-la-mision') + glosarioMision : 'Glosario';
      if (glosarioMision) {
        document.getElementById('texto-glosario-mision').textContent = base.length === 0
          ? textoContenido('en-esta-mision-no-aparece-ningun-termino')
          : (base.length === 1 ? textoContenido('solo-el-termino-que-aparece-en-esta') : textoContenido('solo-los') + base.length + textoContenido('trozo-terminos-que-aparecen-en-esta-mision')) + textoContenido('trozo-el-glosario-completo-tiene') + listaGlosario.length + ').';
      }
      let recuento = entradas.length + (entradas.length === 1 ? ' término' : ' términos');
      if (entradas.length === 0) {
        recuento = base.length === 0 && glosarioMision ? '' : (glosarioMision ? textoContenido('no-hay-ningun-termino-con-eso-en') : textoContenido('no-hay-ningun-termino-con-eso-prueba'));
      }
      document.getElementById('recuento-glosario').textContent = recuento;
    }

    // Abre la ventana del glosario con el buscador ya relleno con un término (o vacío). Con el número de una misión, solo se ven los términos que aparecen en su página.
    function abrirGlosario(termino, mision) {
      const campo = document.getElementById('campo-glosario');
      glosarioMision = mision || 0;
      campo.value = termino || '';
      pintarGlosario(campo.value);
      abrirDialogo('ventana-glosario');
      campo.focus();
    }

    // Pasa del glosario de una misión al glosario completo, conservando lo que se haya escrito en el buscador
    function verGlosarioCompleto() {
      const campo = document.getElementById('campo-glosario');
      glosarioMision = 0;
      pintarGlosario(campo.value);
      campo.focus();
    }

