    /* =====================================================================
       18. EVENTOS GENERALES
       ===================================================================== */

    // Un único manejador para todos los botones con el atributo data-accion
    document.addEventListener('click', function (evento) {
      const elemento = evento.target.closest('[data-accion]');
      if (!elemento) { return; }
      const accion = elemento.getAttribute('data-accion');

      if (accion === 'cerrar-globo') {
        ocultarGloboGuia();
      } else if (accion === 'saltar-contenido') {
        // El enlace de salto lleva el foco al contenido sin tocar la dirección de la página (que usa la almohadilla para navegar)
        evento.preventDefault();
        document.getElementById('contenido-principal').focus();
      } else if (accion === 'ir-mapa') { irAlMapa(); }
      else if (accion === 'ir-mision') { irAMision(Number(elemento.getAttribute('data-numero'))); }
      else if (accion === 'ir-diploma') { irAlDiploma(); }
      else if (accion === 'ir-examen') { abrirExamenDeBloque(Number(elemento.getAttribute('data-etapa'))); }
      else if (accion === 'examen-siguiente') { avanzarEnExamen(); }
      else if (accion === 'examen-anterior') { moverEnExamen(-1); }
      else if (accion === 'examen-salir') { salirDelExamen(); }
      else if (accion === 'ir-perfiles') { irAPerfiles(); }
      else if (accion === 'cambiar-tema') { alternarTema(); }
      else if (accion === 'ir-reto') { irAlReto(); }
      else if (accion === 'ir-rapido') { irAlRapido(); }
      else if (accion === 'abrir-glosario') { abrirGlosario('', Number(elemento.getAttribute('data-mision')) || 0); }
      else if (accion === 'glosario-completo') { verGlosarioCompleto(); }
      else if (accion === 'cerrar-glosario') { cerrarDialogo('ventana-glosario'); }
      else if (accion === 'ir-mision-desde-glosario') { cerrarDialogo('ventana-glosario'); irAMision(Number(elemento.getAttribute('data-numero'))); }
      else if (accion === 'abrir-ajustes') { abrirAjustes(); }
      else if (accion === 'cerrar-ajustes') { cerrarDialogo('ventana-ajustes'); }
      else if (accion === 'abrir-privacidad') { abrirPrivacidad(); }
      else if (accion === 'cerrar-privacidad') { cerrarDialogo('ventana-privacidad'); }
      else if (accion === 'abrir-familias') { abrirFamilias(); }
      else if (accion === 'cerrar-familias') { cerrarDialogo('ventana-familias'); }
      else if (accion === 'confirmar-salida') { confirmarSalida(); }
      else if (accion === 'cancelar-salida') { cancelarSalida(); }
      else if (accion === 'abrir-herramientas') { abrirHerramientas(); }
      else if (accion === 'cerrar-herramientas') { cerrarDialogo('ventana-herramientas'); }
      else if (accion === 'abrir-avatar') { abrirEditorAvatar(); }
      else if (accion === 'cerrar-avatar') { cerrarDialogo('ventana-avatar'); }
      else if (accion === 'guardar-avatar') { guardarAvatar(); }
      else if (accion === 'abrir-compartir') { abrirCompartir(); }
      else if (accion === 'cerrar-compartir') { cerrarDialogo('ventana-compartir'); }
      else if (accion === 'abrir-video') { abrirVentanaVideo(); }
      else if (accion === 'cerrar-video') { cerrarVentanaVideo(); }
      else if (accion === 'borrar-progreso') { borrarProgreso(); }
      else if (accion === 'imprimir-diploma') { window.print(); }
      else if (accion === 'imprimir-progreso') { window.print(); }
      else if (accion === 'exportar-perfiles') { exportarPerfiles(); }
      else if (accion === 'borrar-todos-perfiles') { borrarTodosLosPerfiles(); }
    });

    document.getElementById('asistente-orbe').addEventListener('click', alternarChat);
    document.getElementById('chat-cerrar').addEventListener('click', function () { cerrarChat(true); });
    document.getElementById('chat-formulario').addEventListener('submit', function (evento) {
      evento.preventDefault();
      const campo = document.getElementById('chat-campo');
      enviarPregunta(campo.value);
      campo.value = '';
      actualizarContadorChat();
    });
    document.getElementById('chat-campo').addEventListener('input', actualizarContadorChat);
    document.getElementById('campo-glosario').addEventListener('input', function (evento) { pintarGlosario(evento.target.value); });
    document.getElementById('campo-glosario').addEventListener('keydown', function (evento) {
      if (evento.key === 'Escape') { evento.preventDefault(); cerrarDialogo('ventana-glosario'); }
    });
    document.addEventListener('keydown', function (evento) {
      if (evento.key === 'Escape' && chatAbierto && !document.querySelector('dialog[open]')) { cerrarChat(true); }
    });
    document.getElementById('boton-guardar-ajustes').addEventListener('click', guardarAjustes);
    document.getElementById('casilla-apodo').addEventListener('change', redibujarTarjetaCompartir);
    document.getElementById('boton-descargar-tarjeta').addEventListener('click', descargarTarjeta);
    document.getElementById('boton-compartir-sistema').addEventListener('click', compartirTarjeta);
    ['ventana-ajustes', 'ventana-compartir', 'ventana-glosario', 'ventana-avatar', 'ventana-herramientas', 'ventana-privacidad', 'ventana-familias', 'ventana-salida'].forEach(function (identificador) {
      const dialogo = document.getElementById(identificador);
      dialogo.addEventListener('click', function (evento) {
        if (evento.target === dialogo) { cerrarDialogo(identificador); }
      });
    });
    document.getElementById('boton-crear-perfil').addEventListener('click', crearPerfilNuevo);
    document.getElementById('campo-nuevo-nombre').addEventListener('input', function (evento) {
      evento.target.removeAttribute('aria-invalid');
      limpiarAviso('aviso-perfiles');
    });
    document.getElementById('campo-nuevo-nombre').addEventListener('keydown', function (evento) {
      if (evento.key === 'Enter') {
        evento.preventDefault();
        crearPerfilNuevo();
      }
    });
    document.getElementById('archivo-copia').addEventListener('change', function (evento) {
      importarPerfiles(evento.target.files[0]);
      evento.target.value = '';
    });
    document.getElementById('casilla-desbloquear').addEventListener('change', function (evento) {
      almacen.ajustes.desbloquearTodo = evento.target.checked;
      guardarProgreso();
      mostrarAviso('aviso-herramientas', evento.target.checked
        ? textoContenido('todas-las-etapas-quedan-desbloqueadas-en-este')
        : textoContenido('las-etapas-vuelven-a-desbloquearse-una-a'), true);
    });

    // El nombre del diploma se guarda en el perfil que está jugando
    document.getElementById('campo-nombre').addEventListener('input', function (evento) {
      if (!estadoJuego) { return; }
      const avisoNombre = document.getElementById('aviso-nombre-diploma');
      if (avisoNombre) { avisoNombre.hidden = evento.target.value.trim().split(/\s+/).filter(Boolean).length <= 2; }
      estadoJuego.nombreDiploma = limpiarNombreDiploma(evento.target.value);
      guardarProgreso();
      actualizarNombreDiploma();
    });

    botonAnterior.addEventListener('click', function () { detenerHistoria(); mostrarDiapositiva(indiceDiapositiva - 1); });
    botonSiguienteDiapositiva.addEventListener('click', function () { detenerHistoria(); mostrarDiapositiva(indiceDiapositiva + 1); });
    botonReproducirHistoria.addEventListener('click', alternarReproduccionHistoria);

    // La ventana se cierra también al pulsar Escape o al tocar fuera de ella
    ventanaVideo.addEventListener('close', alCerrarVentana);
    ventanaVideo.addEventListener('click', function (evento) {
      if (evento.target === ventanaVideo) { cerrarVentanaVideo(); }
    });

    // Aviso de «sin conexión» en los enlaces externos
    window.addEventListener('online', actualizarAvisoConexion);
    window.addEventListener('offline', actualizarAvisoConexion);

    // Al salir de la página o recargarla, la voz se calla (algunos navegadores la dejarían sonando)
    window.addEventListener('pagehide', function () { pararEscucha(); });

    // Si otra pestaña guarda perfiles, se avisa para recargar y no pisarse (TEC-08).
    window.addEventListener('storage', function (evento) {
      if (evento.key !== CLAVE_ALMACEN) { return; }
      const anuncio = document.getElementById('anuncio-guia');
      if (anuncio) { anuncio.textContent = textoContenido('aviso-otra-pestana'); }
    });

    /* =====================================================================
       19. ARRANQUE DE LA APLICACIÓN
       ===================================================================== */

    // Arranca la aplicación: aplica los ajustes de lectura y el tema, carga los perfiles guardados, prepara el historial del navegador, el avatar y el chat,
    // crea las pantallas de las misiones y abre la pantalla de perfiles.
    function iniciarAplicacion() {
      actualizarPieOrigen(typeof LICENCIA_PUBLICADA !== 'undefined' && LICENCIA_PUBLICADA === true);
      aplicarComodidad(leerComodidad());
      // La primera pantalla es siempre la de perfiles; el resto se va apuntando en el historial
      try { history.replaceState({ vista: 'vista-perfiles' }, '', '#perfiles'); } catch (error) { /* no pasa nada */ }
      vistaDelHistorial = 'vista-perfiles';
      window.addEventListener('popstate', alVolverAtras);
      cargarProgreso();
      aplicarTema(temaActual(), false);
      actualizarMarcadores();
      actualizarAvatarEncabezado();
      prepararAvatares();
      pintarSugerenciasChat();

      // Se crean las pantallas de las misiones y se preparan sus actividades
      reconstruirActividades();
      if (typeof ByteCargadorModulo !== 'undefined' && ByteCargadorModulo.intentarAplicarIndiceDelModulo) {
        ByteCargadorModulo.intentarAplicarIndiceDelModulo();
      }

      // Se empieza eligiendo perfil, salvo al volver de un cambio de
      // idioma: entonces se retoma el perfil y la vista (UX3-01).
      if (!restaurarVistaTrasIdioma()) { irAPerfiles(); }
    }

    iniciarAplicacion();
