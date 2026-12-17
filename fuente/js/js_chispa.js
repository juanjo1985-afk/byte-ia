    /* =====================================================================
       3. ASISTENTE BYTE: orbe con una chispa, mensajes y reacciones
       ===================================================================== */

    const MILISEGUNDOS_GLOBO_VISIBLE = 7000;
    const MILISEGUNDOS_ESCRIBIENDO = 420;

    let temporizadorEscribiendoGuia = null;
    let temporizadorOcultarGuia = null;
    let rachaAciertos = 0;               // aciertos seguidos en la misión actual

    // Indica si hay que evitar el movimiento: lo pide el ajuste «Menos movimiento» o el sistema operativo (prefers-reduced-motion).
    function prefiereMenosMovimiento() {
      if (document.documentElement.getAttribute('data-movimiento') === 'reducido') { return true; }
      return Boolean(window.matchMedia && window.matchMedia(textoContenido('prefers-reduced-motion-reduce')).matches);
    }

    // El estado del orbe (contento, pensando, sorprendido, triste o celebrando) cambia su animación
    function ponerEstadoGuia(nombreEstado) {
      const estados = ['contento', 'pensando', 'sorprendido', 'triste', 'celebrando'];
      const estado = estados.indexOf(nombreEstado) >= 0 ? nombreEstado : 'contento';
      document.getElementById('asistente').setAttribute('data-estado', estado);
    }

    // Oculta el globo de mensajes de la guía y cancela su temporizador.
    function ocultarGloboGuia() {
      window.clearTimeout(temporizadorOcultarGuia);
      document.getElementById('asistente-globo').hidden = true;
    }

    // El globo se esconde solo a los pocos segundos, para no tapar la actividad
    function programarOcultarGuia() {
      window.clearTimeout(temporizadorOcultarGuia);
      temporizadorOcultarGuia = window.setTimeout(ocultarGloboGuia, MILISEGUNDOS_GLOBO_VISIBLE);
    }

    // La guía dice algo: cambia el estado del orbe, lo apunta en el chat y, si el chat está cerrado, enseña un globo.
    // Con opciones.sinGlobo no se enseña el globo (sigue en el chat, en el anuncio para lectores de pantalla y en la voz):
    // se usa en la pantalla de perfiles, donde el globo taparía el aviso de privacidad en móviles estrechos.
    function decirGuia(texto, nombreEstado, opciones) {
      const asistente = document.getElementById('asistente');
      const globo = document.getElementById('asistente-globo');
      const zonaTexto = document.getElementById('asistente-texto');

      ponerEstadoGuia(nombreEstado || 'contento');
      anadirMensajeChat('byte', texto);
      document.getElementById('anuncio-guia').textContent = texto; // lo leen los lectores de pantalla
      hablarGuia(texto);

      window.clearTimeout(temporizadorEscribiendoGuia);
      if (chatAbierto || (opciones && opciones.sinGlobo)) {
        globo.hidden = true;
      } else {
        globo.hidden = false;
        if (prefiereMenosMovimiento()) {
          globo.classList.remove('escribiendo');
          zonaTexto.textContent = texto;
        } else {
          zonaTexto.textContent = '';
          globo.classList.add('escribiendo');
          temporizadorEscribiendoGuia = window.setTimeout(function () {
            globo.classList.remove('escribiendo');
            zonaTexto.textContent = texto;
          }, MILISEGUNDOS_ESCRIBIENDO);
        }
        programarOcultarGuia();
      }

      asistente.classList.remove('asistente-celebra');
      if (nombreEstado === 'celebrando') {
        void asistente.offsetWidth; // reinicia la animación
        asistente.classList.add('asistente-celebra');
      }
    }

    // Devuelve un elemento al azar de una lista.
    function elegirAlAzar(lista) {
      return lista[Math.floor(Math.random() * lista.length)];
    }

    // Reacción de la guía tras cada respuesta, con avisos cuando hay racha de aciertos
    function reaccionarARespuesta(acerto, numeroMision) {
      if (acerto) {
        rachaAciertos++;
        sonar('acierto');
        vibrar(15);
        if (rachaAciertos >= 3 && rachaAciertos % 3 === 0) {
          decirGuia(frase('racha-aciertos', { n: rachaAciertos }), 'celebrando');
          return;
        }
        decirGuia(fraseMision(numeroMision, 'acierto'), 'contento');
      } else {
        rachaAciertos = 0;
        sonar('fallo');
        vibrar([30, 20, 30]);
        decirGuia(fraseMision(numeroMision, 'fallo'), 'pensando');
      }
    }

    // Lluvia de confeti para celebrar (no se muestra si la persona prefiere menos movimiento)
    function lanzarConfeti(cantidad) {
      if (prefiereMenosMovimiento()) { return; }
      const capa = document.createElement('div');
      capa.className = 'confeti';
      capa.setAttribute('aria-hidden', 'true');
      const colores = ['#B8FF3C', '#FF3D81', '#35E0FF', '#FFD23F', '#F5F5FB'];
      for (let numero = 0; numero < cantidad; numero++) {
        const trozo = document.createElement('span');
        trozo.style.left = (Math.random() * 100) + '%';
        trozo.style.background = colores[numero % colores.length];
        trozo.style.setProperty('--retardo', (Math.random() * 0.35) + 's');
        trozo.style.setProperty('--duracion', (1.2 + Math.random() * 0.9) + 's');
        trozo.style.setProperty('--desvio', (Math.random() * 160 - 80) + 'px');
        trozo.style.setProperty('--giro', (360 + Math.random() * 540) + 'deg');
        capa.appendChild(trozo);
      }
      document.body.appendChild(capa);
      window.setTimeout(function () {
        if (capa.parentNode) { capa.parentNode.removeChild(capa); }
      }, 2600);
    }

    // ---------- Frases de la guía (siempre en tono chill) ----------

    // Sustituye marcas como {n} o {estrellas} por los datos que se pasen
    function sustituirDatosEnFrase(texto, datos) {
      let resultado = String(texto);
      if (datos) {
        Object.keys(datos).forEach(function (clave) {
          resultado = resultado.split('{' + clave + '}').join(String(datos[clave]));
        });
      }
      return resultado;
    }

    // Una frase puede ser un texto o una lista de variantes; si es una lista, elige una al azar.
    function elegirValorDeFrase(valor) {
      return Array.isArray(valor) ? elegirAlAzar(valor) : valor;
    }

    // Frase del sistema (bienvenida, etapas, ajustes, chat…)
    function frase(clave, datos) {
      return sustituirDatosEnFrase(elegirValorDeFrase(frasesDeByte.sistema[clave]), datos);
    }

    // Frase propia de una misión (entrada, acierto, fallo…)
    function fraseMision(numeroMision, tipo, datos) {
      const tabla = frasesDeByte.mision[numeroMision] || frasesDeByte.mision[0];
      const valor = tabla[tipo] !== undefined ? tabla[tipo] : frasesDeByte.mision[0][tipo];
      return sustituirDatosEnFrase(elegirValorDeFrase(valor), datos);
    }

    // ---------- Sonidos (sintetizados, sin archivos), vibración y voz: todo opcional ----------

    let contextoAudio = null;

    // Crea (la primera vez) y devuelve el contexto de Web Audio; devuelve null si el navegador no lo admite.
    function obtenerContextoAudio() {
      if (contextoAudio) { return contextoAudio; }
      const Constructor = window.AudioContext || window.webkitAudioContext;
      if (!Constructor) { return null; }
      try {
        contextoAudio = new Constructor();
      } catch (error) {
        contextoAudio = null;
      }
      return contextoAudio;
    }

    // Toca una nota corta sintetizada con Web Audio (frecuencia, momento de inicio, duración, tipo de onda y volumen).
    function tocarNota(frecuencia, inicio, duracion, tipoOnda, volumen) {
      const contexto = obtenerContextoAudio();
      if (!contexto) { return; }
      if (contexto.state === 'suspended') { contexto.resume(); }
      const oscilador = contexto.createOscillator();
      const ganancia = contexto.createGain();
      const comienzo = contexto.currentTime + inicio;
      oscilador.type = tipoOnda || 'sine';
      oscilador.frequency.value = frecuencia;
      // Envolvente del volumen: parte casi de silencio (0,0001; una rampa exponencial no puede partir de 0), sube en 20 milésimas de segundo
      // hasta el volumen pedido (por defecto 0,08) para evitar el chasquido del comienzo y baja de nuevo hasta el silencio al acabar la nota
      ganancia.gain.setValueAtTime(0.0001, comienzo);
      ganancia.gain.exponentialRampToValueAtTime(volumen || 0.08, comienzo + 0.02);
      ganancia.gain.exponentialRampToValueAtTime(0.0001, comienzo + duracion);
      oscilador.connect(ganancia);
      ganancia.connect(contexto.destination);
      oscilador.start(comienzo);
      oscilador.stop(comienzo + duracion + 0.05);
    }

    // Reproduce el sonido de acierto o de fallo, solo si el perfil activo tiene activado el sonido.
    function sonar(tipo) {
      if (!estadoJuego || !estadoJuego.sonido) { return; }
      if (tipo === 'acierto') {
        tocarNota(660, 0, 0.09, 'sine');
        tocarNota(880, 0.09, 0.12, 'sine');
      } else if (tipo === 'fallo') {
        tocarNota(220, 0, 0.18, 'triangle');
      } else if (tipo === 'logro') {
        [523, 659, 784, 1047].forEach(function (frecuencia, posicion) { tocarNota(frecuencia, posicion * 0.1, 0.16, 'sine'); });
      }
    }

    // Hace vibrar el dispositivo con el patrón dado, solo si el perfil tiene activada la vibración y el navegador la permite.
    function vibrar(patron) {
      if (!estadoJuego || !estadoJuego.vibracion) { return; }
      if (navigator.vibrate) { navigator.vibrate(patron); }
    }

    // Lectura en voz alta de los mensajes (opcional)
    function hablarGuia(texto) {
      if (!estadoJuego || !estadoJuego.voz) { return; }
      if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) { return; }
      try {
        window.speechSynthesis.cancel();
        const locucion = new SpeechSynthesisUtterance(texto);
        // La misma voz que usa «Escuchar el temario»: la elegida expresamente o una del
        // propio dispositivo. Sin ninguna de las dos no se habla: la voz por defecto del
        // navegador podría ser por internet y enviaría el texto (con el apodo) fuera.
        const voz = elegirVozEnEspanol();
        if (!voz) { return; }
        locucion.lang = voz.lang;
        locucion.voice = voz;
        // Ritmo natural de la voz (1): acelerarla o frenarla la hace sonar menos humana
        locucion.rate = 1;
        window.speechSynthesis.speak(locucion);
      } catch (error) { /* si falla la voz, no pasa nada */ }
    }

