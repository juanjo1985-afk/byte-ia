    /* =====================================================================
       14. CHAT CON LA GUÍA (robot de reglas) Y GLOSARIO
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

    // «regla» (opcional) son los datos de cómo decidió Byte; con ellos aparece el botón «¿Por qué has dicho eso?»
    function anadirMensajeChat(autor, texto, regla) {
      const lista = document.getElementById('chat-mensajes');
      if (!lista) { return; }
      const elemento = document.createElement('li');
      elemento.className = (autor === 'byte') ? 'mensaje-byte' : 'mensaje-persona';
      elemento.textContent = texto;
      if (autor === 'byte' && regla) {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'por-que-byte';
        boton.textContent = '¿Por qué has dicho eso?';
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
      const escribiendo = document.createElement('li');
      escribiendo.className = 'mensaje-byte mensaje-escribiendo';
      escribiendo.setAttribute('aria-hidden', 'true');
      escribiendo.innerHTML = '<span class="puntos-escribiendo"><i></i><i></i><i></i></span>';
      lista.appendChild(escribiendo);
      lista.scrollTop = lista.scrollHeight;
      temporizadorChat = window.setTimeout(publicar, MILISEGUNDOS_ESCRIBIENDO);
    }

    // Crea los botones de sugerencia que hay bajo el chat; cada uno envía una pregunta ya escrita.
    function pintarSugerenciasChat() {
      const zona = document.getElementById('chat-sugerencias');
      zona.innerHTML = '';
      const sugerencias = [
        { texto: 'Llévame a mi misión', pregunta: 'continua' },
        { texto: 'Dame una pista', pregunta: 'dame una pista' },
        { texto: '¿Qué es un prompt?', pregunta: 'que es un prompt' },
        { texto: '¿Qué IA uso?', pregunta: 'que ia uso' },
        { texto: 'Mis herramientas', pregunta: 'abre las herramientas' },
        { texto: 'Repasar', pregunta: 'repaso' },
        { texto: '¿Cómo voy?', pregunta: 'cuantas estrellas llevo' },
        { texto: 'Abrir el glosario', pregunta: 'glosario' }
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
      document.getElementById('asistente-orbe').setAttribute('aria-expanded', 'false');
      if (devolverFoco !== false) { document.getElementById('asistente-orbe').focus(); }
    }

    // Abre el chat si está cerrado y lo cierra si está abierto.
    function alternarChat() {
      if (chatAbierto) { cerrarChat(true); } else { abrirChat(); }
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

    // Pinta la lista del glosario filtrada por lo escrito (sin distinguir tildes ni mayúsculas) y ordenada por término.
    function pintarGlosario(filtro) {
      const lista = document.getElementById('lista-glosario');
      const normalizado = normalizarTexto(filtro || '');
      // Se ordena una copia para no alterar el orden original del glosario.
      const entradas = listaGlosario.slice().sort(function (a, b) {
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
          enlace.textContent = 'Verlo en la misión ' + entrada.mision;
          enlace.setAttribute('data-accion', 'ir-mision-desde-glosario');
          enlace.setAttribute('data-numero', String(entrada.mision));
          tarjeta.appendChild(enlace);
        }
        lista.appendChild(tarjeta);
      });

      document.getElementById('recuento-glosario').textContent = entradas.length === 0
        ? 'No hay ningún término con eso. Prueba con otra palabra.'
        : entradas.length + (entradas.length === 1 ? ' término' : ' términos');
    }

    // Abre la ventana del glosario con el buscador ya relleno con un término (o vacío).
    function abrirGlosario(termino) {
      const campo = document.getElementById('campo-glosario');
      campo.value = termino || '';
      pintarGlosario(campo.value);
      abrirDialogo('ventana-glosario');
      campo.focus();
    }

