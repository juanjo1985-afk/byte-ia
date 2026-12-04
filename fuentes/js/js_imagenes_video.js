    /* =====================================================================
       16. IMÁGENES DE RESPALDO (sin enlaces rotos)
       ===================================================================== */

    // Divide un texto en líneas cortas para dibujarlo dentro del SVG de respaldo
    function dividirEnLineas(texto, maximoCaracteres) {
      const palabras = texto.split(' ');
      const lineas = [];
      let lineaActual = '';
      palabras.forEach(function (palabra) {
        if ((lineaActual + ' ' + palabra).trim().length > maximoCaracteres) {
          lineas.push(lineaActual.trim());
          lineaActual = palabra;
        } else {
          lineaActual = (lineaActual + ' ' + palabra).trim();
        }
      });
      if (lineaActual) { lineas.push(lineaActual); }
      return lineas;
    }

    // Escapa los caracteres &, < y > de un texto para poder meterlo en un SVG sin que se interprete como código.
    function escaparTexto(texto) {
      return texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    // Si una imagen no carga (por ejemplo, sin conexión), se sustituye por un dibujo vectorial con su descripción
    function usarImagenDeRespaldo(imagen) {
      if (imagen.getAttribute('data-respaldo-usado') === 'si') { return; }
      imagen.setAttribute('data-respaldo-usado', 'si');

      const descripcion = imagen.getAttribute('alt') || 'Ilustración';
      const lineas = dividirEnLineas(descripcion, 30);
      const altoLinea = 34;
      const inicioY = 150 - ((lineas.length - 1) * altoLinea) / 2 + 12;

      const temaOscuro = (document.documentElement.getAttribute('data-tema') !== 'claro');
      const colorFondo = temaOscuro ? '#1B2257' : '#DCE8FF';
      const colorTexto = temaOscuro ? '#E8EDFF' : '#17267A';
      let textosSvg = '';
      lineas.forEach(function (linea, posicion) {
        textosSvg += '<text x="320" y="' + (inicioY + posicion * altoLinea) + '" text-anchor="middle" ' +
          'font-family="Arial, sans-serif" font-size="26" font-weight="700" fill="' + colorTexto + '">' + escaparTexto(linea) + '</text>';
      });

      const svg =
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 300">' +
          '<rect width="640" height="300" fill="' + colorFondo + '"/>' +
          '<rect x="10" y="10" width="620" height="280" rx="24" fill="none" stroke="' + colorTexto + '" stroke-width="4" stroke-dasharray="14 10"/>' +
          '<text x="320" y="64" text-anchor="middle" font-size="44">🤖</text>' +
          textosSvg +
        '</svg>';

      imagen.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    }

    // Prepara las imágenes: si la imagen de la carpeta «imagenes» no existe, se dibuja un respaldo con su descripción
    function prepararImagenes() {
      document.querySelectorAll('img[data-imagen-docente]').forEach(function (imagen) {
        imagen.addEventListener('error', function () { usarImagenDeRespaldo(imagen); });

        // Si la imagen ya falló antes de llegar aquí, se aplica el respaldo ahora mismo
        if (imagen.complete && imagen.naturalWidth === 0) { usarImagenDeRespaldo(imagen); }
      });
    }

    /* =====================================================================
       17. VENTANA DEL VÍDEO Y EXPLICACIÓN EN DIAPOSITIVAS
       ===================================================================== */

    const ventanaVideo = document.getElementById('ventana-video');
    const reproductorVideo = document.getElementById('reproductor-video');
    const fuenteVideo = document.getElementById('fuente-video');
    const zonaReproductor = document.getElementById('zona-reproductor');
    const zonaHistoria = document.getElementById('historia-animada');
    const listaDiapositivas = document.querySelectorAll('.diapositiva');
    const botonAnterior = document.getElementById('boton-diapositiva-anterior');
    const botonSiguienteDiapositiva = document.getElementById('boton-diapositiva-siguiente');
    const botonReproducirHistoria = document.getElementById('boton-reproducir-historia');
    const indicadorDiapositiva = document.getElementById('indicador-diapositiva');

    let indiceDiapositiva = 0;
    let temporizadorHistoria = null;
    let videoNoDisponible = false;
    let videoYaIntentado = false;
    let temporizadorComprobacionVideo = null;

    // Cuando no hay vídeo, oculta el reproductor y muestra en su lugar la explicación en diapositivas.
    function activarHistoriaDeRespaldo() {
      if (videoNoDisponible) { return; }
      videoNoDisponible = true;
      zonaReproductor.hidden = true;
      zonaHistoria.hidden = false;
      mostrarDiapositiva(0);
    }

    // Abre la ventana de la explicación animada e intenta reproducir el vídeo; si no se puede, usa las diapositivas.
    function abrirVentanaVideo() {
      if (typeof ventanaVideo.showModal === 'function') {
        ventanaVideo.showModal();
      } else {
        ventanaVideo.setAttribute('open', '');
      }

      if (videoNoDisponible) {
        mostrarDiapositiva(0);
        return;
      }

      // Se intenta cargar el vídeo local; si falla, se activa la historia animada
      if (!videoYaIntentado) {
        videoYaIntentado = true;
        fuenteVideo.addEventListener('error', activarHistoriaDeRespaldo);
        reproductorVideo.addEventListener('error', activarHistoriaDeRespaldo);
        reproductorVideo.load();
        temporizadorComprobacionVideo = window.setTimeout(function () {
          // 3 = no se ha encontrado ninguna fuente de vídeo válida
          if (reproductorVideo.readyState === 0 && reproductorVideo.networkState === 3) {
            activarHistoriaDeRespaldo();
          }
        }, 2500);
      }
    }

    // Cierra la ventana de la explicación animada.
    function cerrarVentanaVideo() {
      if (typeof ventanaVideo.close === 'function') {
        ventanaVideo.close();
      } else {
        ventanaVideo.removeAttribute('open');
      }
      alCerrarVentana();
    }

    // Al cerrarse la ventana, pausa el vídeo y detiene el avance de las diapositivas.
    function alCerrarVentana() {
      reproductorVideo.pause();
      detenerHistoria();
    }

    // Muestra la diapositiva indicada (el índice se limita a las que existen) y marca como activa solo esa.
    function mostrarDiapositiva(nuevoIndice) {
      indiceDiapositiva = Math.max(0, Math.min(listaDiapositivas.length - 1, nuevoIndice));
      listaDiapositivas.forEach(function (diapositiva, posicion) {
        diapositiva.classList.toggle('activa', posicion === indiceDiapositiva);
      });
      botonAnterior.disabled = (indiceDiapositiva === 0);
      botonSiguienteDiapositiva.disabled = (indiceDiapositiva === listaDiapositivas.length - 1);
      indicadorDiapositiva.textContent = 'Diapositiva ' + (indiceDiapositiva + 1) + ' de ' + listaDiapositivas.length;
    }

    // Detiene el avance automático de las diapositivas.
    function detenerHistoria() {
      if (temporizadorHistoria !== null) {
        window.clearInterval(temporizadorHistoria);
        temporizadorHistoria = null;
      }
      botonReproducirHistoria.textContent = '▶ Reproducir historia';
    }

    // Pausa o reanuda el avance automático de las diapositivas.
    function alternarReproduccionHistoria() {
      if (temporizadorHistoria !== null) {
        detenerHistoria();
        return;
      }
      if (indiceDiapositiva === listaDiapositivas.length - 1) { mostrarDiapositiva(0); }
      botonReproducirHistoria.textContent = '⏸ Pausar historia';
      temporizadorHistoria = window.setInterval(function () {
        if (indiceDiapositiva >= listaDiapositivas.length - 1) {
          detenerHistoria();
          botonReproducirHistoria.textContent = '↺ Ver otra vez';
          return;
        }
        mostrarDiapositiva(indiceDiapositiva + 1);
      }, 7000);
    }

