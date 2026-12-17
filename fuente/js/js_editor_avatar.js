    /* =====================================================================
       4b. EDITOR DE AVATAR: aspectos con rareza y piezas que se desbloquean al subir de nivel
       ===================================================================== */

    // Construye el editor dentro de «contenedor».
    // «nivel» es el nivel de quien juega (1 a 5): lo que pide un nivel más alto sale con candado.
    // «alCambiar» recibe el avatar nuevo cada vez que se elige algo.
    function construirEditorAvatar(contenedor, valorInicial, nivel, alCambiar, abrirPiezas) {
      let actual = resolverIdentificadorAvatar(valorInicial);
      const opciones = [];
      const posiciones = { cabeza: 0, cara: 1, color: 2, efecto: 3 };
      contenedor.innerHTML = '';
      contenedor.className = 'editor-avatar';

      const cabecera = document.createElement('div');
      cabecera.className = 'editor-cabecera';
      const vista = document.createElement('div');
      vista.className = 'editor-vista';
      vista.setAttribute('aria-hidden', 'true');
      const textos = document.createElement('div');
      const nombre = document.createElement('p');
      nombre.className = 'editor-nombre';
      nombre.setAttribute('aria-live', 'polite');
      const detalle = document.createElement('p');
      detalle.className = 'editor-detalle';
      textos.appendChild(nombre);
      textos.appendChild(detalle);
      cabecera.appendChild(vista);
      cabecera.appendChild(textos);

      const pista = document.createElement('p');
      pista.className = 'editor-pista';
      pista.textContent = textoContenido('eres-nivel') + nivel + ' (' + nombreDeNivel(nivel) + textoContenido('gana-estrellas-para-subir-de-nivel-y');
      const aviso = document.createElement('p');
      aviso.className = textoContenido('retroalimentacion-editor-aviso');
      aviso.setAttribute('role', 'status');
      aviso.setAttribute('aria-live', 'polite');

      // Muestra, bajo el editor, el aviso de que una pieza o un aspecto se desbloquea en cierto nivel.
      function avisarBloqueo(nombreCorto, nivelNecesario) {
        aviso.className = textoContenido('retroalimentacion-retroalimentacion-mal-editor-aviso');
        aviso.textContent = frase('avatar-bloqueado', { pieza: nombreCorto, n: nivelNecesario, nombre: nombreDeNivel(nivelNecesario) });
      }

      // Crea un grupo del editor (con su título y su fila de opciones) y devuelve { grupo, fila }.
      function crearGrupo(etiqueta, claseFila) {
        const grupo = document.createElement('div');
        grupo.className = 'editor-grupo';
        grupo.setAttribute('role', 'group');
        grupo.setAttribute('aria-label', etiqueta);
        const titulo = document.createElement('p');
        titulo.className = 'editor-etiqueta';
        titulo.setAttribute('aria-hidden', 'true');
        titulo.textContent = etiqueta;
        const fila = document.createElement('div');
        fila.className = claseFila;
        grupo.appendChild(titulo);
        grupo.appendChild(fila);
        return { grupo: grupo, fila: fila };
      }

      // Añade un botón de opción al editor: con candado y aviso si el nivel no llega y, si llega, con su estado «elegido» según estaElegida().
      function anadirOpcion(fila, clase, relleno, nombreCorto, nivelNecesario, estaElegida, alElegir) {
        const boton = document.createElement('button');
        const bloqueada = nivelNecesario > nivel;
        boton.type = 'button';
        boton.className = clase;
        boton.innerHTML = relleno + (bloqueada ? textoContenido('nivel-2') + nivelNecesario + '</span>' : '');
        // Sin aria-label (WCAG 2.5.3, ACC4-01): el texto visible ya nombra
        // la opción («Fénix rara 🔒 Nivel 2») y es su nombre accesible; el
        // grupo da el contexto y el aviso explica el bloqueo al pulsarla.
        if (bloqueada) {
          boton.classList.add('opcion-bloqueada');
          boton.setAttribute('aria-disabled', 'true');
        }
        boton.addEventListener('click', function () {
          if (bloqueada) { avisarBloqueo(nombreCorto, nivelNecesario); return; }
          alElegir();
        });
        fila.appendChild(boton);
        opciones.push({ boton: boton, estaElegida: estaElegida });
      }

      // Vuelve a pintar la vista previa, el nombre del aspecto y el estado «elegido» de todas las opciones.
      function refrescar() {
        vista.innerHTML = avatarSvg(actual);
        const aspecto = aspectosAvatar.find(function (candidata) { return candidata.avatar === actual; });
        nombre.textContent = aspecto ? aspecto.nombre : 'Personalizado';
        detalle.textContent = aspecto ? 'Skin ' + aspecto.rareza : textoContenido('tu-propia-mezcla');
        opciones.forEach(function (opcion) { opcion.boton.setAttribute('aria-pressed', opcion.estaElegida() ? 'true' : 'false'); });
      }

      // Cambia el avatar en edición, limpia el aviso, refresca la vista y avisa a quien usa el editor con alCambiar().
      function aplicar(nuevo) {
        actual = nuevo;
        aviso.className = textoContenido('retroalimentacion-editor-aviso');
        aviso.textContent = '';
        refrescar();
        alCambiar(actual);
      }

      // Skins ya montadas
      const grupoAspectos = crearGrupo('Skins', 'editor-aspectos');
      aspectosAvatar.forEach(function (aspecto) {
        anadirOpcion(
          grupoAspectos.fila, 'aspecto-opcion',
          textoContenido('trozo-span-class-aspecto-dibujo') + avatarSvg(aspecto.avatar) + textoContenido('trozo-span-span-class-aspecto-nombre') + aspecto.nombre + textoContenido('trozo-span-span-class-aspecto-rareza') + aspecto.rareza + '</span>',
          aspecto.nombre, nivelNecesarioDeAvatar(aspecto.avatar),
          function () { return actual === aspecto.avatar; },
          function () { aplicar(aspecto.avatar); }
        );
      });

      // Piezas sueltas para montar el propio
      const detalles = document.createElement('details');
      detalles.className = 'editor-piezas-detalle';
      if (abrirPiezas) { detalles.open = true; }
      const resumen = document.createElement('summary');
      resumen.textContent = textoContenido('personalizar-piezas');
      detalles.appendChild(resumen);
      [['cabeza', 'Cabeza', cabezasAvatar], ['cara', 'Cara', carasAvatar], ['color', 'Color', coloresAvatar], ['efecto', 'Efecto', efectosAvatar]].forEach(function (definicion) {
        const tipo = definicion[0];
        const grupo = crearGrupo(definicion[1], 'editor-fila');
        definicion[2].forEach(function (pieza) {
          const muestra = tipo === 'color' ? textoContenido('span-class-muestra-color-style-background') + pieza.valor + '"></span>' : '';
          anadirOpcion(
            grupo.fila, 'pieza-opcion', muestra + '<span>' + pieza.nombre + '</span>',
            pieza.nombre, pieza.nivel,
            function () { return actual.split('.')[posiciones[tipo]] === pieza.id; },
            function () {
              const trozos = actual.split('.');
              trozos[posiciones[tipo]] = pieza.id;
              aplicar(trozos.join('.'));
            }
          );
        });
        detalles.appendChild(grupo.grupo);
      });

      contenedor.appendChild(cabecera);
      contenedor.appendChild(grupoAspectos.grupo);
      contenedor.appendChild(detalles);
      contenedor.appendChild(pista);
      contenedor.appendChild(aviso);
      refrescar();
    }

    // ---------- Ventana «Mi avatar» ----------

    let avatarEnEdicion = null;

    // Nivel del perfil activo, como número de 1 a 5.
    function nivelActualDelJugador() {
      return nivelDelJugador(totalEstrellasGanadas()).indice + 1;
    }

    // Abre la ventana «Tu avatar» con el avatar guardado, marca como vistas las piezas del nivel y quita la etiqueta «Nuevo».
    function abrirEditorAvatar() {
      if (!estadoJuego) { return; }
      const nivel = nivelActualDelJugador();
      avatarEnEdicion = estadoJuego.avatar;
      construirEditorAvatar(document.getElementById('editor-avatar-dialogo'), estadoJuego.avatar, nivel, function (nuevo) { avatarEnEdicion = nuevo; }, true);

      // Ya ha visto las piezas de este nivel: se quita la etiqueta «Nuevo» del botón
      estadoJuego.nivelAvatarVisto = nivel;
      guardarProgreso();
      const etiqueta = document.querySelector('#heroe-jugador [data-accion="abrir-avatar"] .insignia-nuevo');
      if (etiqueta) { etiqueta.remove(); }
      abrirDialogo('ventana-avatar');
    }

    // Guarda el avatar elegido en el perfil, actualiza la cabecera y la tarjeta de jugador, cierra la ventana y lo celebra.
    function guardarAvatar() {
      if (!estadoJuego || !avatarEnEdicion) { return; }
      estadoJuego.avatar = resolverIdentificadorAvatar(avatarEnEdicion);
      guardarProgreso();
      actualizarAvatarEncabezado();
      const avatarDelHeroe = document.querySelector('#heroe-jugador .avatar-perfil');
      if (avatarDelHeroe) { avatarDelHeroe.innerHTML = avatarSvg(estadoJuego.avatar); }
      cerrarDialogo('ventana-avatar');
      sonar('acierto');
      decirGuia(frase('avatar-guardado'), 'contento');
    }

