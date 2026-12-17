    /* =====================================================================
       12. DIPLOMA FINAL
       ===================================================================== */

    // Traduce una cadena suelta al idioma elegido para lo que no pasa por
    // el DOM (lienzo) o se compone en código (diploma): js_idioma.js expone
    // BYTE_IA_TRADUCIR al final de la carga; antes de eso, texto tal cual.
    function traducirVisible(texto) {
      return window.BYTE_IA_TRADUCIR ? window.BYTE_IA_TRADUCIR(texto) : texto;
    }

    // Une una lista en una frase: «a, b y c» (en catalán, «a, b i c»)
    function unirLista(lista) {
      if (lista.length <= 1) { return lista.join(''); }
      return lista.slice(0, -1).join(', ') + traducirVisible(' y ') + lista[lista.length - 1];
    }

    // Rellena el diploma: nombre, medalla (oro, plata o bronce según la proporción de estrellas), logros de las etapas completadas y nivel alcanzado.
    function pintarDiploma() {
      const nombresDeLogro = [textoContenido('la-etapa-1-empezamos'), textoContenido('la-etapa-2-subimos-de-nivel'), textoContenido('la-etapa-3-modo-experto'), textoContenido('la-etapa-4-pon-a-prueba-tu'), textoContenido('la-etapa-5-agentes'), textoContenido('la-etapa-6-colabora-con-la-ia'), textoContenido('la-etapa-7-pide-revisa-y-combina'), textoContenido('la-etapa-8-experimenta-y-disena-agentes'), textoContenido('la-etapa-9-busca-y-pide-con'), textoContenido('la-etapa-10-la-nube-de-la'), textoContenido('la-etapa-11-redes-neuronales-y-gpus'), textoContenido('la-etapa-12-modelos-abiertos'), textoContenido('la-etapa-13-evalua-y-apoyate-en'), textoContenido('la-etapa-14-datos-y-criterio-humano'), textoContenido('la-etapa-15-criterio-con-ia')].map(traducirVisible);
      const nivelesAlcanzados = ['Primaria', 'Instituto', textoContenido('modo-experto'), 'Laboratorio', 'Agentes', textoContenido('colabora-con-la-ia'), textoContenido('pide-revisa-y-combina'), textoContenido('experimenta-y-disena-agentes'), textoContenido('busca-y-pide-con-criterio'), textoContenido('la-nube-de-la-ia'), textoContenido('redes-neuronales-y-gpus'), textoContenido('modelos-abiertos'), textoContenido('evalua-y-apoyate-en-documentos'), textoContenido('datos-y-criterio-humano'), textoContenido('criterio-con-ia')].map(traducirVisible);
      const logros = [];
      let estrellas = 0;
      let maximo = 0;

      listaEtapas.forEach(function (etapa, posicion) {
        if (bloqueSuperado(etapa.numero)) {
          logros.push(nombresDeLogro[posicion]);
          etapa.misiones.forEach(function (numero) {
            estrellas += estadoJuego.estrellasPorMision[numero - 1];
            maximo += ESTRELLAS_POR_MISION;
          });
        }
      });

      // El color de la medalla depende de las estrellas conseguidas en las etapas completadas
      const proporcion = maximo > 0 ? estrellas / maximo : 0;
      let nivel = 'bronce';
      if (proporcion >= 0.83) { nivel = 'oro'; } else if (proporcion >= 0.58) { nivel = 'plata'; }

      const coloresMedalla = {
        oro: { disco: '#FFC93C', aro: '#E9A800', texto: traducirVisible(textoContenido('medalla-de-oro')) },
        plata: { disco: '#DDE3F0', aro: '#9AA6C4', texto: traducirVisible(textoContenido('medalla-de-plata')) },
        bronce: { disco: '#F0B27A', aro: '#C07A3C', texto: traducirVisible(textoContenido('medalla-de-bronce')) }
      };
      const colores = coloresMedalla[nivel];

      document.getElementById('medalla-disco').setAttribute('fill', colores.disco);
      document.getElementById('medalla-aro').setAttribute('stroke', colores.aro);
      document.getElementById('texto-nivel-medalla').textContent =
        colores.texto + traducirVisible(textoContenido('nivel-alcanzado')) + nivelesAlcanzados[Math.max(0, logros.length - 1)] + '.';
      document.getElementById('texto-logros').textContent =
        traducirVisible(textoContenido('por-completar')) + unirLista(logros) + traducirVisible(textoContenido('trozo-del-recorrido-de-byte-entender-como-aprende-una')) +
        traducirVisible(textoContenido('escribir-buenos-prompts-instrucciones-detectar-error'));
      document.getElementById('estrellas-diploma').textContent = traducirVisible(totalEstrellasGanadas() + ' de ' + TOTAL_ESTRELLAS);

      // Insignias de las misiones de las etapas 2 y 3 que se han completado
      const contenedorInsignias = document.getElementById('insignias-extra');
      contenedorInsignias.innerHTML = '';
      let cantidadInsignias = 0;
      listaMisiones.forEach(function (mision) {
        if (mision.insignia && estadoJuego.completadas[mision.numero - 1]) {
          const insignia = document.createElement('span');
          insignia.className = 'insignia';
          insignia.textContent = '🏅 ' + traducirVisible(mision.insignia);
          contenedorInsignias.appendChild(insignia);
          cantidadInsignias++;
        }
      });
      contenedorInsignias.hidden = (cantidadInsignias === 0);

      document.getElementById('campo-nombre').value = estadoJuego.nombreDiploma || estadoJuego.nombre;
      actualizarNombreDiploma();

      const fecha = new Date();
      document.getElementById('fecha-diploma').textContent =
        traducirVisible('Fecha:') + ' ' + fecha.toLocaleDateString(window.BYTE_IA_IDIOMA === 'ca' ? 'ca-ES' : 'es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
    }

    // Pone en el diploma el nombre elegido para el diploma o, si no hay, el del perfil; y si no hay ninguno, un texto genérico.
    function actualizarNombreDiploma() {
      const nombre = ((estadoJuego && (estadoJuego.nombreDiploma || estadoJuego.nombre)) || '').trim();
      document.getElementById('nombre-diploma').textContent = nombre || traducirVisible(textoContenido('nombre-del-alumno-o-alumna'));
    }

    // Borra las estrellas del perfil que está jugando (el perfil se conserva), con confirmación reforzada sin PIN (caso 23)
    function borrarProgreso() {
      const confirmado = confirmacionReforzada(
        textoContenido('seguro-que-quieres-borrar-tus-estrellas-y'),
        textoContenido('confirmar-borrar-final'));
      if (!confirmado) { return; }
      estadoJuego.estrellasPorMision = new Array(TOTAL_MISIONES).fill(0);
      estadoJuego.completadas = new Array(TOTAL_MISIONES).fill(false);
      estadoJuego.examenes = {};
      estadoJuego.examenEnCurso = null;
      guardarProgreso();
      actualizarMarcadores();
      mostrarVista('vista-mapa');
      decirGuia(frase('borrar-progreso'), 'contento');
    }

