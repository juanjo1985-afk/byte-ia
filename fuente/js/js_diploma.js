    /* =====================================================================
       12. DIPLOMA FINAL
       ===================================================================== */

    // Une una lista en una frase: «a, b y c»
    function unirLista(lista) {
      if (lista.length <= 1) { return lista.join(''); }
      return lista.slice(0, -1).join(', ') + ' y ' + lista[lista.length - 1];
    }

    // Rellena el diploma: nombre, medalla (oro, plata o bronce según la proporción de estrellas), logros de las etapas completadas y nivel alcanzado.
    function pintarDiploma() {
      const nombresDeLogro = ['la Etapa 1 (Empezamos)', 'la Etapa 2 (Subimos de nivel)', 'la Etapa 3 (Modo experto)', 'la Etapa 4 (Pon a prueba tu criterio)', 'la Etapa 5 (agentes)', 'la Etapa 6 (colabora con la IA)', 'la Etapa 7 (pide, revisa y combina)', 'la Etapa 8 (experimenta y diseña agentes)', 'la Etapa 9 (busca y pide con criterio)', 'la Etapa 10 (la nube de la IA)', 'la Etapa 11 (redes neuronales y GPUs)', 'la Etapa 12 (modelos abiertos)', 'la Etapa 13 (evalúa y apóyate en documentos)', 'la Etapa 14 (datos y criterio humano)', 'la Etapa 15 (criterio con IA)'];
      const nivelesAlcanzados = ['Primaria', 'Instituto', 'Modo experto', 'Laboratorio', 'Agentes', 'Colabora con la IA', 'Pide, revisa y combina', 'Experimenta y diseña agentes', 'Busca y pide con criterio', 'La nube de la IA', 'Redes neuronales y GPUs', 'Modelos abiertos', 'Evalúa y apóyate en documentos', 'Datos y criterio humano', 'Criterio con IA'];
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
        oro: { disco: '#FFC93C', aro: '#E9A800', texto: 'Medalla de oro' },
        plata: { disco: '#DDE3F0', aro: '#9AA6C4', texto: 'Medalla de plata' },
        bronce: { disco: '#F0B27A', aro: '#C07A3C', texto: 'Medalla de bronce' }
      };
      const colores = coloresMedalla[nivel];

      document.getElementById('medalla-disco').setAttribute('fill', colores.disco);
      document.getElementById('medalla-aro').setAttribute('stroke', colores.aro);
      document.getElementById('texto-nivel-medalla').textContent =
        colores.texto + '. Nivel alcanzado: ' + nivelesAlcanzados[Math.max(0, logros.length - 1)] + '.';
      document.getElementById('texto-logros').textContent =
        'por completar ' + unirLista(logros) + ' del recorrido de Byte: entender cómo aprende una IA, ' +
        'escribir buenos prompts (instrucciones), detectar errores y alucinaciones y proteger su privacidad.';
      document.getElementById('estrellas-diploma').textContent = totalEstrellasGanadas() + ' de ' + TOTAL_ESTRELLAS;

      // Insignias de las misiones de las etapas 2 y 3 que se han completado
      const contenedorInsignias = document.getElementById('insignias-extra');
      contenedorInsignias.innerHTML = '';
      let cantidadInsignias = 0;
      listaMisiones.forEach(function (mision) {
        if (mision.insignia && estadoJuego.completadas[mision.numero - 1]) {
          const insignia = document.createElement('span');
          insignia.className = 'insignia';
          insignia.textContent = '🏅 ' + mision.insignia;
          contenedorInsignias.appendChild(insignia);
          cantidadInsignias++;
        }
      });
      contenedorInsignias.hidden = (cantidadInsignias === 0);

      document.getElementById('campo-nombre').value = estadoJuego.nombreDiploma || estadoJuego.nombre;
      actualizarNombreDiploma();

      const fecha = new Date();
      document.getElementById('fecha-diploma').textContent =
        'Fecha: ' + fecha.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
    }

    // Pone en el diploma el nombre elegido para el diploma o, si no hay, el del perfil; y si no hay ninguno, un texto genérico.
    function actualizarNombreDiploma() {
      const nombre = ((estadoJuego && (estadoJuego.nombreDiploma || estadoJuego.nombre)) || '').trim();
      document.getElementById('nombre-diploma').textContent = nombre || 'Nombre del alumno o alumna';
    }

    // Borra las estrellas del perfil que está jugando (el perfil se conserva)
    function borrarProgreso() {
      const confirmado = window.confirm('¿Seguro que quieres borrar tus estrellas y empezar de nuevo desde cero?');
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

