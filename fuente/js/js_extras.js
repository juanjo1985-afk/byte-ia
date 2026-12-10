    /* =====================================================================
       13. AJUSTES DE LA GUÍA, RETO DEL DÍA, MODO RÁPIDO Y TARJETA PARA COMPARTIR
       ===================================================================== */

    // ---------- Diálogos ----------

    // Abre en modo modal la ventana emergente (<dialog>) con ese identificador.
    function abrirDialogo(identificador) {
      const dialogo = document.getElementById(identificador);
      if (typeof dialogo.showModal === 'function') {
        dialogo.showModal();
      } else {
        dialogo.setAttribute('open', '');
      }
    }

    // Cierra la ventana emergente (<dialog>) con ese identificador.
    function cerrarDialogo(identificador) {
      const dialogo = document.getElementById(identificador);
      if (typeof dialogo.close === 'function') {
        dialogo.close();
      } else {
        dialogo.removeAttribute('open');
      }
    }

    // ---------- Ajustes: sonidos, vibración y voz ----------

    // Abre los ajustes: carga en las casillas los valores actuales (y desactiva vibración o voz si el dispositivo no las admite) y muestra la ventana.
    function abrirAjustes() {
      if (!estadoJuego) { return; }
      document.getElementById('casilla-sonido').checked = estadoJuego.sonido;
      const comodidad = leerComodidad();
      document.getElementById('casilla-comodo').checked = comodidad.texto;
      document.getElementById('casilla-movimiento').checked = comodidad.movimiento;

      const casillaVibracion = document.getElementById('casilla-vibracion');
      const hayVibracion = Boolean(navigator.vibrate);
      casillaVibracion.checked = estadoJuego.vibracion && hayVibracion;
      casillaVibracion.disabled = !hayVibracion;

      const casillaVoz = document.getElementById('casilla-voz');
      const hayVoz = ('speechSynthesis' in window) && ('SpeechSynthesisUtterance' in window);
      casillaVoz.checked = estadoJuego.voz && hayVoz;
      casillaVoz.disabled = !hayVoz;

      document.getElementById('nota-ajustes').textContent =
        (hayVibracion ? '' : 'Este dispositivo no permite vibración. ') +
        (hayVoz ? '' : 'Este navegador no puede leer en voz alta. ') +
        'Si usas un lector de pantalla, deja la voz desactivada para que no se solapen.';
      limpiarAviso('aviso-ajustes');
      abrirDialogo('ventana-ajustes');
    }

    // Guarda en el perfil el sonido, la vibración y la voz, y en el dispositivo el texto cómodo y el movimiento reducido; cierra la ventana y lo confirma.
    function guardarAjustes() {
      if (!estadoJuego) { return; }
      estadoJuego.sonido = document.getElementById('casilla-sonido').checked;
      estadoJuego.vibracion = document.getElementById('casilla-vibracion').checked;
      estadoJuego.voz = document.getElementById('casilla-voz').checked;
      guardarProgreso();
      const comodidad = { texto: document.getElementById('casilla-comodo').checked, movimiento: document.getElementById('casilla-movimiento').checked };
      guardarComodidad(comodidad);
      aplicarComodidad(comodidad);

      cerrarDialogo('ventana-ajustes');
      sonar('acierto');
      decirGuia(frase('ajustes-guardados'), 'contento');
    }

    // ---------- Números aleatorios con semilla (el reto del día es igual para toda la clase) ----------

    // Convierte un texto (la fecha del día) en un número entero con el algoritmo de resumen FNV-1a de 32 bits; sirve de semilla del reto del día.
    function semillaDeFecha(texto) {
      let valor = 2166136261;
      for (let posicion = 0; posicion < texto.length; posicion++) {
        // FNV-1a: cada carácter se mezcla con XOR y el resultado se multiplica por el primo 16777619 (Math.imul mantiene los 32 bits).
        valor ^= texto.charCodeAt(posicion);
        valor = Math.imul(valor, 16777619);
      }
      // «>>> 0» convierte el resultado en un entero de 32 bits sin signo.
      return valor >>> 0;
    }

    // Crea un generador de números pseudoaleatorios (algoritmo Mulberry32) que da siempre la misma secuencia para la misma semilla.
    function crearGeneradorAleatorio(semilla) {
      // Mulberry32: el estado avanza en cada llamada y se mezcla con desplazamientos, XOR y multiplicaciones de 32 bits.
      let estado = semilla >>> 0;
      return function () {
        estado = (estado + 0x6D2B79F5) | 0;
        let mezcla = Math.imul(estado ^ (estado >>> 15), 1 | estado);
        mezcla = (mezcla + Math.imul(mezcla ^ (mezcla >>> 7), 61 | mezcla)) ^ mezcla;
        // Se divide entre 2³² para obtener un decimal entre 0 (incluido) y 1 (excluido).
        return ((mezcla ^ (mezcla >>> 14)) >>> 0) / 4294967296;
      };
    }

    // Devuelve una copia de la lista desordenada con el método de Fisher-Yates, usando el generador aleatorio que se le pase.
    function mezclarConSemilla(lista, aleatorio) {
      const copia = lista.slice();
      for (let posicion = copia.length - 1; posicion > 0; posicion--) {
        const otra = Math.floor(aleatorio() * (posicion + 1));
        const guardada = copia[posicion];
        copia[posicion] = copia[otra];
        copia[otra] = guardada;
      }
      return copia;
    }

    // Junta las tarjetas de varias misiones; cada una lleva sus propias opciones de respuesta
    function construirMazoMixto(incluirTresOpciones) {
      const mazo = [];
      const barajas = [
        [listaTarjetasEntrenamiento, opcionesEntrenamiento],
        [listaMensajesSpam, opcionesSpam],
        [listaTarjetasPrivacidadPrimaria, opcionesPrivacidadPrimaria],
        [listaTarjetasVidaDiaria, opcionesVidaDiaria]
      ];
      if (incluirTresOpciones) { barajas.push([listaTarjetasPrivacidadSecundaria, opcionesPrivacidadSecundaria]); }
      barajas.forEach(function (baraja) {
        baraja[0].forEach(function (tarjeta) {
          mazo.push(Object.assign({}, tarjeta, { opciones: baraja[1] }));
        });
      });
      return mazo;
    }

    // ---------- Tarjetas «Hoy» del mapa: reto del día y modo rápido ----------

    // Pinta la zona «Hoy» del mapa: tarjetas del reto del día, del modo rápido y de las herramientas de Byte.
    function pintarZonaHoy() {
      const zona = document.getElementById('zona-hoy');
      zona.innerHTML = '';
      const racha = rachaDeDias(estadoJuego);
      const hecho = retoDelDiaHecho();

      const tarjetaReto = document.createElement('article');
      tarjetaReto.className = 'tarjeta-hoy tarjeta-hoy-reto';
      const tituloReto = document.createElement('h3');
      tituloReto.textContent = '🔥 Reto del día';
      tituloReto.setAttribute('role', 'heading');
      tituloReto.setAttribute('aria-level', '2');
      const textoReto = document.createElement('p');
      textoReto.textContent = hecho
        ? 'Hecho hoy. Racha: ' + racha + (racha === 1 ? ' día.' : ' días.')
        : (racha > 0 ? 'Racha: ' + racha + (racha === 1 ? ' día. ' : ' días. ') + 'Hoy puedes seguir sumando. Un día a la semana puedes descansar sin perderla.' : '5 tarjetas rápidas. Si lo haces varios días seguidos, sube la racha.');
      const botonReto = document.createElement('button');
      botonReto.type = 'button';
      botonReto.className = 'boton ' + (hecho ? 'boton-claro' : 'boton-primario');
      botonReto.textContent = hecho ? 'Repasar el reto' : 'Jugar el reto';
      botonReto.setAttribute('data-accion', 'ir-reto');
      tarjetaReto.appendChild(tituloReto);
      tarjetaReto.appendChild(textoReto);
      tarjetaReto.appendChild(botonReto);

      const tarjetaRapido = document.createElement('article');
      tarjetaRapido.className = 'tarjeta-hoy tarjeta-hoy-rapido';
      const tituloRapido = document.createElement('h3');
      tituloRapido.textContent = '⚡ Modo rápido';
      tituloRapido.setAttribute('role', 'heading');
      tituloRapido.setAttribute('aria-level', '2');
      const textoRapido = document.createElement('p');
      textoRapido.textContent = DURACION_RAPIDO + ' segundos para clasificar todas las tarjetas que puedas. Tu récord: ' + estadoJuego.recordRapido + '.';
      const botonRapido = document.createElement('button');
      botonRapido.type = 'button';
      botonRapido.className = 'boton';
      botonRapido.textContent = 'Jugar';
      botonRapido.setAttribute('data-accion', 'ir-rapido');
      tarjetaRapido.appendChild(tituloRapido);
      tarjetaRapido.appendChild(textoRapido);
      tarjetaRapido.appendChild(botonRapido);

      const tarjetaByte = document.createElement('article');
      tarjetaByte.className = 'tarjeta-hoy tarjeta-hoy-byte';
      const tituloByte = document.createElement('h3');
      tituloByte.textContent = '🛠️ Herramientas de Byte';
      tituloByte.setAttribute('role', 'heading');
      tituloByte.setAttribute('aria-level', '2');
      const textoByte = document.createElement('p');
      textoByte.textContent = 'Revisa si un texto lleva datos personales, mejora tus prompts, comprueba bulos y repasa los términos que se te atragantan.';
      const botonByte = document.createElement('button');
      botonByte.type = 'button';
      botonByte.className = 'boton boton-acento';
      botonByte.textContent = 'Abrir las herramientas';
      botonByte.setAttribute('data-accion', 'abrir-herramientas');
      tarjetaByte.appendChild(tituloByte);
      tarjetaByte.appendChild(textoByte);
      tarjetaByte.appendChild(botonByte);

      zona.appendChild(tarjetaReto);
      zona.appendChild(tarjetaRapido);
      zona.appendChild(tarjetaByte);
    }

    // ---------- Reto del día ----------

    // Abre el reto del día: 5 tarjetas que son las mismas para todo el mundo el mismo día (se eligen con la fecha como semilla).
    function irAlReto() {
      if (!estadoJuego) { irAPerfiles(); return; }
      rachaAciertos = 0;
      const yaHecho = retoDelDiaHecho();
      const mazo = mezclarConSemilla(construirMazoMixto(true), crearGeneradorAleatorio(semillaDeFecha(fechaLocalIso()))).slice(0, 5);

      const juego = crearJuegoDeTarjetas({
        idContenedor: 'juego-reto',
        numeroMision: 0,
        tarjetas: mazo,
        opciones: [],
        mensajeFinal: '',
        pintarZonaExtra: function () { return ''; },
        alResponder: function () { /* el reto no necesita elementos extra */ },
        alTerminar: terminarReto
      });
      juego.reiniciar();

      document.getElementById('texto-reto').textContent = yaHecho
        ? 'Hoy ya has completado el reto. Puedes repasarlo, pero la racha ya cuenta.'
        : 'Cinco tarjetas rápidas, las mismas para toda la clase. Si las haces varios días seguidos, sube tu racha; un día a la semana puedes descansar sin perderla.';
      mostrarVista('vista-reto');
      decirGuia(frase(yaHecho ? 'reto-repaso' : 'reto-introduccion'), 'contento');
    }

    // Cierra el reto: anota el día en la racha y muestra el panel final con los días seguidos.
    function terminarReto(informacion) {
      registrarRetoDelDia();
      const dias = rachaDeDias(estadoJuego);
      informacion.contenedor.innerHTML =
        '<div class="panel-final">' +
          '<div class="estrellas-grandes" aria-hidden="true">🔥</div>' +
          '<h3>Reto del día completado</h3>' +
          '<p>Has acertado ' + informacion.aciertos + ' de ' + informacion.total + ' a la primera.</p>' +
          '<p>Racha actual: <strong>' + dias + (dias === 1 ? ' día' : ' días') + '</strong>. Mañana puedes seguir sumando.</p>' +
          '<div class="fila-botones" style="justify-content:center;" id="botones-reto"></div>' +
        '</div>';
      const botones = informacion.contenedor.querySelector('#botones-reto');
      const botonMapa = document.createElement('button');
      botonMapa.type = 'button';
      botonMapa.className = 'boton boton-primario';
      botonMapa.textContent = 'Volver al mapa';
      botonMapa.setAttribute('data-accion', 'ir-mapa');
      botones.appendChild(botonMapa);

      decirGuia(frase('reto-hecho', { n: dias, dias: dias === 1 ? 'día' : 'días' }), 'celebrando');
      lanzarConfeti(60);
      sonar('logro');
      vibrar([40, 30, 40, 30, 120]);
    }

    // ---------- Modo rápido de 30 segundos ----------

    const DURACION_RAPIDO = 30;
    let temporizadorRapido = null;

    // Para el temporizador del modo rápido, si está en marcha.
    function detenerMinijuegoRapido() {
      if (temporizadorRapido !== null) {
        window.clearInterval(temporizadorRapido);
        temporizadorRapido = null;
      }
    }

    // Abre la pantalla del modo rápido.
    function irAlRapido() {
      if (!estadoJuego) { irAPerfiles(); return; }
      mostrarVista('vista-rapido');
      pintarInicioRapido();
      decirGuia(frase('rapido-introduccion'), 'contento');
    }

    // Pinta la pantalla de inicio del modo rápido, con el récord y el botón para empezar.
    function pintarInicioRapido() {
      detenerMinijuegoRapido();
      const contenedor = document.getElementById('juego-rapido');
      contenedor.innerHTML =
        '<p>Clasifica tarjetas lo más rápido que puedas durante ' + DURACION_RAPIDO + ' segundos. Fallar no resta puntos, pero pierdes tiempo.</p>' +
        '<p>Tu récord: <strong>' + estadoJuego.recordRapido + '</strong> aciertos.</p>' +
        '<p>¿Prefieres ir a tu ritmo? Puedes practicar sin cronómetro: terminas cuando quieras y no cuenta para el récord.</p>' +
        '<div class="fila-botones" id="botones-rapido"></div>';
      const botonEmpezar = document.createElement('button');
      botonEmpezar.type = 'button';
      botonEmpezar.className = 'boton boton-primario';
      botonEmpezar.textContent = 'Empezar';
      botonEmpezar.addEventListener('click', function () { empezarRapido(false); });
      contenedor.querySelector('#botones-rapido').appendChild(botonEmpezar);
      const botonSinTiempo = document.createElement('button');
      botonSinTiempo.type = 'button';
      botonSinTiempo.className = 'boton boton-claro';
      botonSinTiempo.id = 'boton-rapido-sin-tiempo';
      botonSinTiempo.textContent = 'Practicar sin tiempo';
      botonSinTiempo.addEventListener('click', function () { empezarRapido(true); });
      contenedor.querySelector('#botones-rapido').appendChild(botonSinTiempo);
    }

    // Empieza una partida del modo rápido: baraja las tarjetas y pone en marcha la cuenta atrás de DURACION_RAPIDO segundos.
    function empezarRapido(sinTiempo) {
      sinTiempo = sinTiempo === true;   // sin cronómetro, para practicar a tu ritmo (no cuenta para el récord)
      const contenedor = document.getElementById('juego-rapido');
      const mazo = mezclarConSemilla(construirMazoMixto(false), Math.random);
      let indice = 0;
      let aciertos = 0;
      let fallos = 0;
      let restante = DURACION_RAPIDO * 1000;
      let ultimaMarca = Date.now();

      contenedor.innerHTML =
        '<div class="cabecera-rapido" aria-hidden="true">' +
          '<span class="marcador-rapido" id="tiempo-rapido">' + (sinTiempo ? 'Sin tiempo' : DURACION_RAPIDO) + '</span>' +
          '<span>Aciertos: <strong id="aciertos-rapido">0</strong></span>' +
        '</div>' +
        (sinTiempo ? '' : '<div class="barra-aprendizaje" aria-hidden="true"><div class="relleno-aprendizaje" id="barra-tiempo-rapido" style="width:100%"></div></div>') +
        '<div id="zona-tarjeta-rapido" style="margin-top:0.9rem;"></div>' +
        (sinTiempo ? '<div class="fila-botones" style="margin-top:0.9rem;"><button type="button" class="boton boton-claro" id="boton-terminar-rapido">Terminar la práctica</button></div>' : '');

      // Pinta la tarjeta actual del modo rápido con sus botones de respuesta.
      function pintarTarjetaRapida() {
        const tarjeta = mazo[indice % mazo.length];
        let botonesHtml = '';
        tarjeta.opciones.forEach(function (opcion) {
          botonesHtml += '<button type="button" class="boton ' + opcion.clase + '" data-valor="' + opcion.valor + '">' + opcion.texto + '</button>';
        });
        const zona = document.getElementById('zona-tarjeta-rapido');
        zona.innerHTML =
          '<div class="tarjeta-ejemplo">' +
            '<div class="imagen-tarjeta" aria-hidden="true">' + tarjeta.dibujo + '</div>' +
            '<p class="nombre-tarjeta">' + tarjeta.nombre + '</p>' +
          '</div>' +
          '<div class="grupo-opciones opciones-' + tarjeta.opciones.length + '" role="group" aria-label="Elige una respuesta">' + botonesHtml + '</div>';
        zona.querySelectorAll('[data-valor]').forEach(function (boton) {
          boton.addEventListener('click', function () { responder(boton.getAttribute('data-valor')); });
        });
      }

      // Comprueba la respuesta a la tarjeta actual, cuenta el acierto y pasa a la siguiente tarjeta.
      function responder(valor) {
        const tarjeta = mazo[indice % mazo.length];
        if (valor === tarjeta.categoria) {
          aciertos++;
          sonar('acierto');
          vibrar(15);
        } else {
          fallos++;
          sonar('fallo');
          vibrar([30, 20, 30]);
        }
        indice++;
        document.getElementById('aciertos-rapido').textContent = String(aciertos);
        pintarTarjetaRapida();
      }

      // Termina la partida: para el reloj, guarda el récord si se ha superado y muestra el resultado.
      function terminar() {
        detenerMinijuegoRapido();
        const esRecord = !sinTiempo && aciertos > estadoJuego.recordRapido;
        if (esRecord) {
          estadoJuego.recordRapido = Math.min(999, aciertos);
          guardarProgreso();
        }
        contenedor.innerHTML =
          '<div class="panel-final">' +
            '<div class="estrellas-grandes" aria-hidden="true">⚡</div>' +
            '<h3>' + (sinTiempo ? 'Práctica terminada' : (esRecord ? 'Nuevo récord' : 'Tiempo')) + '</h3>' +
            '<p>Aciertos: <strong>' + aciertos + '</strong>. Fallos: ' + fallos + '.</p>' +
            (sinTiempo ? '<p>Sin tiempo no hay récord: la práctica no cuenta para él.</p>' : '<p>Tu récord: <strong>' + estadoJuego.recordRapido + '</strong>.</p>') +
            '<div class="fila-botones" style="justify-content:center;" id="botones-fin-rapido"></div>' +
          '</div>';
        const botones = contenedor.querySelector('#botones-fin-rapido');
        const botonOtra = document.createElement('button');
        botonOtra.type = 'button';
        botonOtra.className = 'boton boton-primario';
        botonOtra.textContent = 'Jugar otra vez';
        botonOtra.addEventListener('click', function () { empezarRapido(sinTiempo); });
        const botonMapa = document.createElement('button');
        botonMapa.type = 'button';
        botonMapa.className = 'boton boton-claro';
        botonMapa.textContent = 'Volver al mapa';
        botonMapa.setAttribute('data-accion', 'ir-mapa');
        botones.appendChild(botonOtra);
        botones.appendChild(botonMapa);

        sonar(esRecord ? 'logro' : 'acierto');
        if (esRecord) { lanzarConfeti(50); }
        decirGuia(frase(esRecord ? 'rapido-record' : 'rapido-fin', { n: aciertos }), esRecord ? 'celebrando' : 'contento');
      }

      pintarTarjetaRapida();
      if (sinTiempo) {
        decirGuia('Sin prisa: contesta a tu ritmo y pulsa «Terminar la práctica» cuando quieras.', 'contento');
        document.getElementById('boton-terminar-rapido').addEventListener('click', terminar);
        return;
      }
      decirGuia('¡Ya!', 'sorprendido');
      temporizadorRapido = window.setInterval(function () {
        const ahora = Date.now();
        restante -= (ahora - ultimaMarca);
        ultimaMarca = ahora;
        if (restante <= 0) {
          terminar();
          return;
        }
        document.getElementById('tiempo-rapido').textContent = String(Math.ceil(restante / 1000));
        document.getElementById('barra-tiempo-rapido').style.width = ((restante / (DURACION_RAPIDO * 1000)) * 100) + '%';
      }, 100);
    }

    // ---------- Tarjeta de progreso para compartir (sin datos personales) ----------

    // Dibuja un rectángulo con las esquinas redondeadas
    function trazarRectanguloRedondeado(contexto, x, y, ancho, alto, radio) {
      contexto.beginPath();
      contexto.moveTo(x + radio, y);
      contexto.arcTo(x + ancho, y, x + ancho, y + alto, radio);
      contexto.arcTo(x + ancho, y + alto, x, y + alto, radio);
      contexto.arcTo(x, y + alto, x, y, radio);
      contexto.arcTo(x, y, x + ancho, y, radio);
      contexto.closePath();
    }

    // Dibuja en un lienzo de 1080 × 1350 la tarjeta de progreso (avatar, nivel, estrellas, racha y logros); el apodo solo se incluye si se pide.
    function dibujarTarjetaCompartir(contexto, incluirApodo) {
      const ancho = 1080;
      const alto = 1350;
      const fuenteTitulos = '"Unbounded", "Segoe UI", system-ui, sans-serif';
      const fuenteTexto = '"Inter", "Segoe UI", system-ui, sans-serif';
      const fuenteEmoticonos = '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';

      const estrellas = totalEstrellasGanadas();
      const nivel = nivelDelJugador(estrellas);
      const completadas = cantidadMisionesCompletadas();
      const racha = rachaDeDias(estadoJuego);

      // Fondo
      const fondo = contexto.createLinearGradient(0, 0, ancho, alto);
      fondo.addColorStop(0, '#07070D');
      fondo.addColorStop(1, '#1B1B2A');
      contexto.fillStyle = fondo;
      contexto.fillRect(0, 0, ancho, alto);
      const brillo1 = contexto.createRadialGradient(900, 100, 10, 900, 100, 520);
      brillo1.addColorStop(0, 'rgba(255, 61, 129, 0.38)');
      brillo1.addColorStop(1, 'rgba(255, 61, 129, 0)');
      contexto.fillStyle = brillo1;
      contexto.fillRect(0, 0, ancho, alto);
      const brillo2 = contexto.createRadialGradient(100, 1250, 10, 100, 1250, 520);
      brillo2.addColorStop(0, 'rgba(184, 255, 60, 0.26)');
      brillo2.addColorStop(1, 'rgba(184, 255, 60, 0)');
      contexto.fillStyle = brillo2;
      contexto.fillRect(0, 0, ancho, alto);

      // Marco
      trazarRectanguloRedondeado(contexto, 60, 60, 960, 1230, 56);
      contexto.fillStyle = 'rgba(255, 255, 255, 0.06)';
      contexto.fill();
      contexto.strokeStyle = 'rgba(255, 255, 255, 0.22)';
      contexto.lineWidth = 3;
      contexto.stroke();

      contexto.textBaseline = 'alphabetic';
      contexto.textAlign = 'left';

      // Avatar y título
      dibujarAvatarEnLienzo(contexto, estadoJuego.avatar, 120, 125, 130);
      contexto.font = '700 54px ' + fuenteTitulos;
      contexto.fillStyle = '#F5F5FB';
      contexto.fillText(NOMBRE_GUIA + ' y la IA', 290, 190);
      contexto.font = '500 34px ' + fuenteTexto;
      contexto.fillStyle = '#A9A9C6';
      contexto.fillText(incluirApodo ? estadoJuego.nombre : 'Mi progreso', 290, 245);

      // Nivel
      contexto.font = '500 40px ' + fuenteTexto;
      contexto.fillStyle = '#A9A9C6';
      contexto.fillText('Nivel ' + (nivel.indice + 1), 120, 400);
      contexto.font = '800 96px ' + fuenteTitulos;
      contexto.fillStyle = '#B8FF3C';
      contexto.fillText(nivel.actual.nombre, 120, 515);

      // Estrellas
      contexto.font = '700 80px ' + fuenteTitulos;
      contexto.fillStyle = '#FFD23F';
      contexto.fillText('★ ' + estrellas + ' / ' + TOTAL_ESTRELLAS, 120, 630);

      // Barra de misiones
      trazarRectanguloRedondeado(contexto, 120, 668, 840, 30, 15);
      contexto.fillStyle = 'rgba(255, 255, 255, 0.14)';
      contexto.fill();
      if (completadas > 0) {
        const relleno = contexto.createLinearGradient(120, 0, 960, 0);
        relleno.addColorStop(0, '#B8FF3C');
        relleno.addColorStop(1, '#35E0FF');
        trazarRectanguloRedondeado(contexto, 120, 668, Math.max(30, 840 * (completadas / TOTAL_MISIONES)), 30, 15);
        contexto.fillStyle = relleno;
        contexto.fill();
      }
      contexto.font = '500 38px ' + fuenteTexto;
      contexto.fillStyle = '#F5F5FB';
      contexto.fillText(completadas + ' de ' + TOTAL_MISIONES + ' misiones', 120, 752);

      let lineaY = 815;
      if (racha > 0) {
        contexto.font = '600 40px ' + fuenteTexto + ', ' + fuenteEmoticonos;
        contexto.fillStyle = '#FFD23F';
        contexto.fillText('🔥 Racha de ' + racha + (racha === 1 ? ' día' : ' días'), 120, lineaY);
        lineaY += 55;
      }
      if (estadoJuego.recordRapido > 0) {
        contexto.font = '600 40px ' + fuenteTexto + ', ' + fuenteEmoticonos;
        contexto.fillStyle = '#B8FF3C';
        contexto.fillText('⚡ Récord en modo rápido: ' + estadoJuego.recordRapido, 120, lineaY);
      }

      // Insignias
      contexto.font = '700 36px ' + fuenteTitulos;
      contexto.fillStyle = '#F5F5FB';
      contexto.fillText('Insignias', 120, 930);
      const insignias = listaMisiones.filter(function (mision) {
        return mision.insignia && estadoJuego.completadas[mision.numero - 1];
      }).map(function (mision) { return mision.insignia; });

      contexto.font = '600 26px ' + fuenteTexto;
      if (insignias.length === 0) {
        contexto.fillStyle = '#A9A9C6';
        contexto.fillText('Todavía sin insignias. A por ellas.', 120, 985);
      } else {
        let x = 120;
        let y = 952;
        insignias.slice(0, 10).forEach(function (texto) {
          const anchoPildora = contexto.measureText(texto).width + 40;
          if (x + anchoPildora > 960) { x = 120; y += 62; }
          trazarRectanguloRedondeado(contexto, x, y, anchoPildora, 48, 24);
          contexto.fillStyle = 'rgba(255, 61, 129, 0.28)';
          contexto.fill();
          contexto.fillStyle = '#F5F5FB';
          contexto.fillText(texto, x + 20, y + 33);
          x += anchoPildora + 12;
        });
      }

      // Pie
      contexto.font = '500 30px ' + fuenteTexto;
      contexto.fillStyle = '#A9A9C6';
      contexto.fillText('Aprende IA con criterio', 120, 1240);
      contexto.textAlign = 'right';
      contexto.fillText(new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }), 960, 1240);
      contexto.textAlign = 'left';
    }

    // Vuelve a dibujar la tarjeta de compartir con lo que marque la casilla del apodo.
    function redibujarTarjetaCompartir() {
      const lienzo = document.getElementById('lienzo-compartir');
      dibujarTarjetaCompartir(lienzo.getContext('2d'), document.getElementById('casilla-apodo').checked);
    }

    // Comprueba si el navegador permite compartir archivos con Web Share (probando con un archivo de ejemplo).
    function puedeCompartirArchivos() {
      if (!navigator.canShare || !navigator.share || typeof File !== 'function') { return false; }
      try {
        return navigator.canShare({ files: [new File([''], 'prueba.png', { type: 'image/png' })] });
      } catch (error) {
        return false;
      }
    }

    // Abre la ventana de compartir: apodo desmarcado, tarjeta dibujada y botón de compartir visible solo si el navegador puede compartir archivos.
    function abrirCompartir() {
      if (!estadoJuego) { return; }
      document.getElementById('casilla-apodo').checked = false;
      redibujarTarjetaCompartir();
      document.getElementById('boton-compartir-sistema').hidden = !puedeCompartirArchivos();
      abrirDialogo('ventana-compartir');
      decirGuia(frase('compartir'), 'contento');
    }

    // Convierte el lienzo en una imagen PNG y la descarga.
    function descargarTarjeta() {
      document.getElementById('lienzo-compartir').toBlob(function (archivo) {
        if (!archivo) { return; }
        const direccion = URL.createObjectURL(archivo);
        const enlace = document.createElement('a');
        enlace.href = direccion;
        enlace.download = 'mi-progreso-ia.png';
        document.body.appendChild(enlace);
        enlace.click();
        document.body.removeChild(enlace);
        window.setTimeout(function () { URL.revokeObjectURL(direccion); }, 1000);
      }, 'image/png');
    }

    // Comparte la imagen de la tarjeta con el menú de compartir del dispositivo.
    function compartirTarjeta() {
      document.getElementById('lienzo-compartir').toBlob(function (archivo) {
        if (!archivo) { return; }
        const imagen = new File([archivo], 'mi-progreso-ia.png', { type: 'image/png' });
        navigator.share({ files: [imagen], title: 'Mi progreso en IA' }).catch(function () { /* la persona canceló */ });
      }, 'image/png');
    }

