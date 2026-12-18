    /* =====================================================================
       MOTORES DE ACTIVIDADES DE MISIÓN
       --------------------------------------------------------------------
       Construye las pantallas de cada misión y registra los juegos
       (tarjetas, elecciones, talleres, caza, laboratorio, misión 10…).

       Mapa orientativo del archivo:
         1. Botones de navegación y panel final
         2. Mini-pregunta y reto aplicado
         3. Juego de tarjetas + zona de aprendizaje / semáforo
         4. Juego de elecciones
         5. Taller de instrucciones
         6. Misión 10 (sesgos)
         7. Mapa de la IA
         8. Caza y laboratorio
         9. construirVistaMision / registrarActividades / reconstruirActividades

       Depende de: js_datos (listaMisiones, textos), js_almacen (progreso),
       js_navegacion (vistas), js_ui_comun (crearBoton, crearNodo…).
       No modificar el registro de reiniciadoresMision[n] sin revisar js_navegacion.

       Los HTML de actividades usan plantillas internas con innerHTML de
       cadenas fijas del propio código (no de texto libre del alumnado).
       ===================================================================== */

    /* ---------------------------------------------------------------------
       1. Botones de navegación y panel final
       --------------------------------------------------------------------- */

    // Crea los botones «Volver al mapa», diploma, examen de bloque (si toca) y «Siguiente misión».
    // Usa crearBoton (js_ui_comun); la navegación real va por data-accion (js_eventos).
    function crearBotonesDeNavegacion(numeroMision) {
      const fragmento = document.createDocumentFragment();
      // Función sin efecto para los botones cuya acción gestiona el manejador de data-accion.
      const sinAccion = function () { /* la acción la gestiona data-accion */ };

      const botonMapa = crearBoton(textoContenido('volver-al-mapa'), 'boton-claro', sinAccion);
      botonMapa.setAttribute('data-accion', 'ir-mapa');
      fragmento.appendChild(botonMapa);

      if (diplomaDisponible()) {
        const botonDiploma = crearBoton(textoContenido('ver-mi-diploma'), 'boton-primario', sinAccion);
        botonDiploma.setAttribute('data-accion', 'ir-diploma');
        fragmento.appendChild(botonDiploma);
      }

      // Si esta misión cierra su etapa y el examen de la etapa todavía no está aprobado, lo que toca ahora es el examen
      const etapaDeLaMision = listaMisiones[numeroMision - 1].etapa;
      // (si el examen de hoy ya está hecho, no se ofrece: hasta mañana no se puede repetir)
      if (etapaCompletada(etapaDeLaMision) && !examenAprobado(etapaDeLaMision) && (!examenHechoHoy(etapaDeLaMision) || examenEnCursoDeHoy())) {
        const botonExamen = crearBoton(textoContenido('hacer-el-examen-del-bloque') + ' ' + etapaDeLaMision, 'boton-primario', sinAccion);
        botonExamen.setAttribute('data-accion', 'ir-examen');
        botonExamen.setAttribute('data-etapa', String(etapaDeLaMision));
        fragmento.appendChild(botonExamen);
      }

      if (numeroMision < TOTAL_MISIONES && misionDesbloqueada(numeroMision + 1)) {
        const botonSiguiente = crearBoton(textoContenido('siguiente-mision'), diplomaDisponible() ? 'boton-acento' : 'boton-primario', sinAccion);
        botonSiguiente.setAttribute('data-accion', 'ir-mision');
        botonSiguiente.setAttribute('data-numero', String(numeroMision + 1));
        fragmento.appendChild(botonSiguiente);
      }
      return fragmento;
    }

    // Panel de fin de misión
    function pintarPanelFinal(contenedor, datos) {
      contenedor.innerHTML =
        textoContenido('trozo-div-class-panel-final') +
          textoContenido('div-class-estrellas-grandes-role-img-aria') + datos.estrellas + textoContenido('trozo-de-3-estrellas') + textoEstrellas(datos.estrellas) + '</div>' +
          textoContenido('mision-completada') +
          '<p>' + (escaparHtml(datos.textoResultado) || (textoContenido('has-acertado-2') + datos.aciertos + ' de ' + datos.total + textoContenido('trozo-a-la-primera'))) + '</p>' +
          '<p>' + escaparHtml(datos.mensaje) + '</p>' +
          textoContenido('trozo-div-class-fila-botones-botones-panel-final-centr') +
        '</div>';

      const filaBotones = contenedor.querySelector('.botones-panel-final');

      if (datos.estrellas < ESTRELLAS_POR_MISION) {
        const botonRepetir = document.createElement('button');
        botonRepetir.type = 'button';
        botonRepetir.className = textoContenido('boton-boton-acento');
        botonRepetir.textContent = textoContenido('repetir-para-practicar');
        botonRepetir.addEventListener('click', function () {
          datos.alRepetir();
          decirGuia(frase('repetir'), 'contento');
        });
        filaBotones.appendChild(botonRepetir);
      }
      filaBotones.appendChild(crearBotonesDeNavegacion(datos.numeroMision));
    }

    /* =====================================================================
       6. MOTOR 1: JUEGO DE TARJETAS (misiones 1, 4, 5, 8 y 11)
       ===================================================================== */
    /* ---------------------------------------------------------------------
       Fábricas de juegos: ver js_motores_juegos.js (cargado antes).
       A continuación: misión 10, mapa de la IA y registro de actividades.
       --------------------------------------------------------------------- */


    // Misión 10 (sesgos): borra los conjuntos probados y los intentos, y vuelve a pintar la actividad.
    function reiniciarMision10() {
      conjuntosProbados = [];
      intentosPreguntaSesgo = 0;
      opcionesSesgoFalladas = [];
      const contenedor = document.getElementById('juego-mision-10');
      contenedor.innerHTML =
        textoContenido('es-una-simulacion-los-porcentajes-estan-preparados') +
        textoContenido('trozo-div-class-opciones-entrenamiento-id-zona-conjunt') +
        textoContenido('trozo-div-id-zona-resultado-sesgo-role-status-aria-liv') +
        textoContenido('trozo-div-id-zona-pregunta-sesgo-div');
      pintarBotonesDeConjuntos();
    }

    // Misión 10: pinta los botones de los conjuntos de entrenamiento y marca los ya probados.
    function pintarBotonesDeConjuntos() {
      const zona = document.getElementById('zona-conjuntos');
      zona.innerHTML = '';
      listaConjuntosEntrenamiento.forEach(function (conjunto) {
        const probado = conjuntosProbados.indexOf(conjunto.id) >= 0;
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'boton ' + (probado ? 'boton-claro' : 'boton-acento');
        boton.textContent = conjunto.dibujo + ' ' + conjunto.titulo + (probado ? ' ✓' : '');
        boton.addEventListener('click', function () { entrenarConConjunto(conjunto); });
        zona.appendChild(boton);
      });
    }

    // Misión 10: entrena con el conjunto elegido, lo anota como probado y muestra el resultado.
    function entrenarConConjunto(conjunto) {
      if (conjuntosProbados.indexOf(conjunto.id) < 0) { conjuntosProbados.push(conjunto.id); }
      pintarBotonesDeConjuntos();
      pintarResultadoSesgo(conjunto);
      decirGuia(fraseMision(10, 'conjunto-' + conjunto.id), conjunto.id === 'variados' ? 'contento' : 'pensando');
      if (conjuntosProbados.length === listaConjuntosEntrenamiento.length) { pintarPreguntaSesgo(); }
    }

    // Misión 10: pinta, hablante por hablante, si el asistente de voz lo reconoce con el conjunto elegido.
    function pintarResultadoSesgo(conjunto) {
      const zona = document.getElementById('zona-resultado-sesgo');
      let celdas = '';
      let aciertos = 0;

      listaHablantesPrueba.forEach(function (hablante, posicion) {
        const entiende = conjunto.respuestas[posicion];
        if (entiende) { aciertos++; }
        celdas +=
          textoContenido('div-class-celda-prueba') + (entiende ? 'acierta' : 'falla') + '">' +
            textoContenido('trozo-div-class-imagen-prueba-aria-hidden-true')  + escaparHtml(hablante.dibujo) + '</div>' +
            '<span>' + escaparHtml(hablante.nombre) + '</span>' +
            textoContenido('trozo-span-class-sello-prueba') + (entiende ? textoContenido('entiende-la-orden') : textoContenido('no-la-entiende')) + '</span>' +
          '</div>';
      });

      zona.innerHTML =
        textoContenido('resultado-entiende-a') + aciertos + ' de ' + listaHablantesPrueba.length + textoContenido('trozo-personas-h4') +
        textoContenido('trozo-div-class-prueba-sesgo') + celdas + '</div>' +
        textoContenido('p-class-retroalimentacion') + (aciertos === listaHablantesPrueba.length ? 'retroalimentacion-bien' : 'retroalimentacion-mal') + '">' +
          escaparHtml(conjunto.explicacion) + '</p>';
    }

    // Misión 10: pinta la pregunta final sobre qué necesita una IA para tratar bien a todo el mundo.
    function pintarPreguntaSesgo() {
      const zona = document.getElementById('zona-pregunta-sesgo');
      zona.innerHTML =
        textoContenido('pregunta-final') +
        textoContenido('que-necesita-una-ia-para-tratar-bien') +
        textoContenido('trozo-div-class-lista-afirmaciones-id-opciones-sesgo-d') +
        textoContenido('trozo-p-class-retroalimentacion-id-mensaje-sesgo-role') +
        textoContenido('trozo-div-class-zona-siguiente-id-zona-terminar-sesgo');

      const contenedorOpciones = document.getElementById('opciones-sesgo');
      listaOpcionesSesgo.forEach(function (opcion, posicion) {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'afirmacion';
        boton.textContent = opcion.texto;
        if (opcionesSesgoFalladas.indexOf(posicion) >= 0) {
          boton.disabled = true;
          boton.classList.add('opcion-mala');
        }
        boton.addEventListener('click', function () { responderPreguntaSesgo(opcion, posicion, boton); });
        contenedorOpciones.appendChild(boton);
      });
    }

    // Misión 10: comprueba la respuesta a la pregunta final; cada intento cuenta para las estrellas.
    function responderPreguntaSesgo(opcion, posicion, boton) {
      intentosPreguntaSesgo++;
      const mensaje = document.getElementById('mensaje-sesgo');

      if (opcion.correcta) {
        document.querySelectorAll('#opciones-sesgo .afirmacion').forEach(function (otro) { otro.disabled = true; });
        boton.classList.add('opcion-buena');
        mensaje.className = textoContenido('retroalimentacion-retroalimentacion-bien');
        mensaje.textContent = opcion.comentario;
        decirGuia(fraseMision(10, 'acierto'), 'contento');

        const botonTerminar = document.createElement('button');
        botonTerminar.type = 'button';
        botonTerminar.className = textoContenido('boton-boton-primario');
        botonTerminar.textContent = textoContenido('terminar-mision');
        botonTerminar.addEventListener('click', terminarMision10);
        document.getElementById('zona-terminar-sesgo').appendChild(botonTerminar);
        botonTerminar.focus({ preventScroll: false });
      } else {
        opcionesSesgoFalladas.push(posicion);
        boton.disabled = true;
        boton.classList.add('opcion-mala');
        mensaje.className = textoContenido('retroalimentacion-retroalimentacion-mal');
        mensaje.textContent = opcion.comentario + textoContenido('trozo-prueba-con-otra-respuesta');
        decirGuia(fraseMision(10, 'fallo'), 'pensando');
      }
    }

    // Misión 10: calcula las estrellas según los intentos necesarios, completa la misión y muestra el panel final.
    function terminarMision10() {
      const estrellas = calcularEstrellasPorIntentos(intentosPreguntaSesgo);
      completarMision(10, estrellas);
      pintarPanelFinal(document.getElementById('juego-mision-10'), {
        numeroMision: 10,
        estrellas: estrellas,
        aciertos: 0,
        total: 0,
        textoResultado: textoContenido('has-acertado-la-pregunta-final-en-el') + intentosPreguntaSesgo + '.',
        mensaje: textoContenido('recuerda-una-ia-es-tan-justa-como'),
        alRepetir: reiniciarMision10
      });
    }

    /* =====================================================================
       10. MAPA DE LAS IA (misión 11): guía con filtros por categoría
       ===================================================================== */

    // Qué se dice al elegir cada vista por edad en la guía de herramientas.
    const TEXTOS_PERMISO_IA = contenidoJSON('es/motores').TEXTOS_PERMISO_IA;

    // Misión 11: pinta la guía de herramientas de IA, con filtros por categoría y por edad y la fecha de revisión.
    function pintarMapaIA() {
      const zona = document.getElementById('zona-mapa-ia');
      if (!zona) { return; }
      zona.innerHTML = '';

      const aviso = document.createElement('p');
      aviso.className = 'caja-aviso';
      aviso.textContent = textoContenido('guia-revisada-el') + FECHA_REVISION_HERRAMIENTAS + textoContenido('las-herramientas-y-sus-normas-cambian-muy') +
        textoContenido('casi-todas-piden-13-anos-o-mas');
      zona.appendChild(aviso);

      const filtros = document.createElement('div');
      filtros.className = textoContenido('fichas-filtros-ia');
      filtros.setAttribute('role', 'group');
      filtros.setAttribute('aria-label', textoContenido('categorias-de-herramientas'));
      zona.appendChild(filtros);

      const etiquetaEdad = document.createElement('p');
      etiquetaEdad.textContent = textoContenido('o-mira-que-herramientas-puedes-usar-a');
      etiquetaEdad.style.margin = textoContenido('0-8rem-0-0-3rem');
      zona.appendChild(etiquetaEdad);
      const filtrosEdad = document.createElement('div');
      filtrosEdad.className = textoContenido('fichas-filtros-ia');
      filtrosEdad.setAttribute('role', 'group');
      filtrosEdad.setAttribute('aria-label', textoContenido('herramientas-segun-tu-edad'));
      zona.appendChild(filtrosEdad);
      const notaPermiso = document.createElement('p');
      notaPermiso.className = 'caja-aviso';
      notaPermiso.setAttribute('aria-live', 'polite');
      notaPermiso.hidden = true;
      zona.appendChild(notaPermiso);

      const notaMarcas = document.createElement('p');
      notaMarcas.className = 'nota-herramienta';
      notaMarcas.textContent = textoContenido('los-nombres-de-apps-y-empresas-son');
      zona.appendChild(notaMarcas);

      const lista = document.createElement('div');
      lista.className = 'lista-herramientas';
      lista.setAttribute('aria-live', 'polite');
      zona.appendChild(lista);

      // Muestra las herramientas que cumplen un criterio (una categoría o una vista por edad) y marca como pulsada la ficha elegida.
      function mostrarLista(criterio, categoriaActiva, permisoActivo) {
        filtros.querySelectorAll('.ficha').forEach(function (ficha) {
          ficha.setAttribute('aria-pressed', ficha.getAttribute('data-categoria') === categoriaActiva ? 'true' : 'false');
        });
        filtrosEdad.querySelectorAll('.ficha').forEach(function (ficha) {
          ficha.setAttribute('aria-pressed', ficha.getAttribute('data-permiso') === permisoActivo ? 'true' : 'false');
        });
        notaPermiso.hidden = !permisoActivo;
        notaPermiso.textContent = permisoActivo ? TEXTOS_PERMISO_IA[permisoActivo] : '';
        lista.innerHTML = '';
        listaHerramientasIA.filter(criterio).forEach(function (herramienta) {
          const tarjeta = document.createElement('article');
          tarjeta.className = 'tarjeta-herramienta';

          const titulo = document.createElement('h4');
          titulo.textContent = herramienta.nombre;
          const empresa = document.createElement('span');
          empresa.className = 'etiqueta-empresa';
          empresa.textContent = herramienta.empresa;
          titulo.appendChild(empresa);
          tarjeta.appendChild(titulo);

          [[textoContenido('se-usa-para'), herramienta.sirve], [textoContenido('ojo-con'), herramienta.ojo], [textoContenido('edad-y-permiso'), herramienta.verificada ? herramienta.edad : herramienta.edadAlumno], [textoContenido('comprobacion'), (herramienta.verificada ? textoContenido('comprobada-el') : textoContenido('sin-verificar-todavia')) + (herramienta.fechaVerificacionVisible || '') + '. ' + herramienta.comprobacion], [textoContenido('para-tu-docente'), herramienta.etiquetaDocente ? textoContenido('para-tu-docente') : '']].filter(function (par) { return Boolean(par[1]); }).forEach(function (par) {
            const linea = document.createElement('p');
            const etiqueta = document.createElement('strong');
            etiqueta.textContent = par[0];
            linea.appendChild(etiqueta);
            linea.appendChild(document.createTextNode(par[1]));
            tarjeta.appendChild(linea);
          });
          lista.appendChild(tarjeta);
        });
      }

      // Muestra solo las herramientas de una categoría.
      function mostrarCategoria(identificador) {
        mostrarLista(function (herramienta) { return herramienta.categoria === identificador; }, identificador, null);
      }

      // Muestra las herramientas de todas las categorías según quién puede usarlas.
      function mostrarPermiso(identificador) {
        mostrarLista(function (herramienta) { return herramienta.permiso === identificador; }, null, identificador);
      }

      [['familia', textoContenido('con-permiso-de-mi-familia')], ['adultos', textoContenido('solo-para-personas-adultas')], ['consultar', textoContenido('hay-que-consultarlo-antes')]].forEach(function (par) {
        const ficha = document.createElement('button');
        ficha.type = 'button';
        ficha.className = 'ficha';
        ficha.setAttribute('aria-pressed', 'false');
        ficha.setAttribute('data-permiso', par[0]);
        ficha.textContent = par[1];
        ficha.addEventListener('click', function () { mostrarPermiso(par[0]); });
        filtrosEdad.appendChild(ficha);
      });

      listaCategoriasIA.forEach(function (categoria) {
        const ficha = document.createElement('button');
        ficha.type = 'button';
        ficha.className = 'ficha';
        ficha.setAttribute('aria-pressed', 'false');
        ficha.setAttribute('data-categoria', categoria.id);
        ficha.textContent = categoria.icono + ' ' + categoria.nombre;
        ficha.addEventListener('click', function () { mostrarCategoria(categoria.id); });
        filtros.appendChild(ficha);
      });

      const nota = document.createElement('p');
      nota.className = 'caja-aviso';
      nota.style.marginTop = '0.9rem';
      nota.textContent = textoContenido('un-chatbot-robot-de-conversacion-no-sustituye');
      zona.appendChild(nota);

      mostrarCategoria(listaCategoriasIA[0].id);
    }

    /* =====================================================================
       CONSTRUCCIÓN DE LAS VISTAS DE LAS MISIONES Y REGISTRO DE ACTIVIDADES
       ===================================================================== */

    // Crea la pantalla de una misión a partir de sus datos
    function construirVistaMision(mision) {
      const numero = mision.numero;
      const seccion = document.createElement('section');
      seccion.className = textoContenido('vista-etapa') + mision.etapa;
      seccion.id = 'vista-mision-' + numero;
      seccion.setAttribute('aria-labelledby', 'titulo-mision-' + numero);
      seccion.hidden = true;

      let figura = '';
      if (mision.imagen) {
        // DOCENTE: coloca en la carpeta «imagenes» el archivo indicado en data-imagen-docente y se mostrará solo.
        figura =
          textoContenido('trozo-figure-class-figura') +
            '<img src="' + mision.imagen.ruta + '" ' +
              'alt="' + mision.imagen.texto + textoContenido('width-640-height-300-loading-lazy') +
              'data-imagen-docente="' + mision.imagen.ruta + '">' +
            '<figcaption>' + mision.imagen.leyenda + '</figcaption>' +
          '</figure>';
      }

      // En pantallas pequeñas la teoría empieza plegada, para llegar antes a la actividad
      const abierta = Boolean(mision.teoriaAbierta) || window.matchMedia(textoContenido('min-width-860px')).matches;

      // Activador html|json|auto (ByteCargadorModulo)
      const teoriaResuelta = (typeof ByteCargadorModulo !== 'undefined' && ByteCargadorModulo.resolverHtmlTeoria)
        ? ByteCargadorModulo.resolverHtmlTeoria(mision)
        : { html: mision.explicacion, origen: 'html' };
      // Jerarquía sin saltos (caso 19): bajo el H1 de la misión, los
      // títulos de la teoría son H2 y sus apartados H3 (antes H3/H4).
      const htmlTeoria = (teoriaResuelta.html || mision.explicacion || '')
        .replace(/<(\/?)h3(?=[\s>])/g, '<$1h2')
        .replace(/<(\/?)h4(?=[\s>])/g, '<$1h3');
      const origenTeoria = teoriaResuelta.origen || 'html';

      seccion.innerHTML =
        textoContenido('volver-al-mapa-2') +
        textoContenido('trozo-p-class-etiqueta-etapa') + escaparHtml(listaEtapas[mision.etapa - 1].nombre) + '</p>' +
        textoContenido('h1-id-titulo-mision') + numero + textoContenido('tabindex-1-mision') + numero + ': ' + escaparHtml(mision.titulo) + '</h1>' +
        textoContenido('div-class-barra-escucha-data-escucha') + numero + textoContenido('role-group-aria-label-escuchar-la-teoria') +
        textoContenido('trozo-div-class-cuadricula-mision') +
          textoContenido('trozo-article-class-tarjeta-seccion-tarjeta-teoria') +
            textoContenido('details-class-teoria') + (abierta ? ' open' : '') + '>' +
              '<summary>' + escaparHtml(mision.etiquetaTeoria || textoContenido('teoria-en-1-minuto')) + '</summary>' +
              textoContenido('div-class-teoria-contenido-data-fuente-teoria') + origenTeoria + '">' + htmlTeoria + figura +
                textoContenido('aside-class-recursos-externos-data-recursos') + numero + '"></aside>' +
              '</div>' +
            '</details>' +
            // UX4-04: el botón del glosario va fuera de la teoría plegada,
            // para que se descubra también en móvil sin desplegarla.
            textoContenido('button-type-button-class-enlace-boton-data') + numero + textoContenido('algun-termino-raro-mira-el-glosario-de') +
          '</article>' +
          textoContenido('trozo-article-class-tarjeta-seccion') +
            '<h2 class="titulo-actividad">' + escaparHtml(mision.tituloActividad) + '</h2>' +
            (mision.introduccionActividad ? '<p>' + escaparHtml(mision.introduccionActividad) + '</p>' : '') +
            textoContenido('div-id-juego-mision') + numero + '"></div>' +
          '</article>' +
        '</div>';
      return seccion;
    }

    // Crea en la página la pantalla de cada una de las misiones.
    function construirVistasDeMision() {
      const zona = document.getElementById('zona-vistas-mision');
      listaMisiones.forEach(function (mision) { zona.appendChild(construirVistaMision(mision)); });
      // LIC4-03: la imagen de cada misión la coloca el docente en
      // «imagenes/»; si el archivo no existe, la figura se oculta en vez
      // de mostrar un 404 roto (la leyenda y el alt quedan en el JSON).
      zona.querySelectorAll('img[data-imagen-docente]').forEach(function (imagen) {
        // Oculta la figura completa cuando la imagen del docente no existe.
        const ocultarFigura = function () {
          const figura = imagen.closest('figure');
          if (figura) { figura.hidden = true; }
        };
        imagen.addEventListener('error', ocultarFigura);
        if (imagen.complete && imagen.naturalWidth === 0) { ocultarFigura(); }
      });
    }

    // Crea las pantallas de las misiones y registra cada actividad. Se vuelve a llamar si cambia el nombre de la guía.
    function registrarActividades() {
      // Si la teoría debe salir del JSON, precargar antes de pintar las vistas (evita bucle: tras la precarga ya hay teoría en memoria).
      if (typeof ByteCargadorModulo !== 'undefined' && ByteCargadorModulo.necesitaPrecargaJson && ByteCargadorModulo.necesitaPrecargaJson()) {
        const hayTeoriaEnMemoria = ByteCargadorModulo.obtenerTeoriaJsonEnMemoria && ByteCargadorModulo.obtenerTeoriaJsonEnMemoria(1);
        if (!hayTeoriaEnMemoria) {
          ByteCargadorModulo.precargarTeoriasJson().then(function () {
            registrarActividades();
          }).catch(function () {
            registrarActividades();
          });
          return;
        }
      }
      construirVistasDeMision();


      // ---- Misión 1: entrenar a Byte (primaria) ----
      reiniciadoresMision[1] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-1', numeroMision: 1,
        tarjetas: listaTarjetasEntrenamiento, opciones: opcionesEntrenamiento,
        mensajeFinal: textoContenido('byte-ha-aprendido-con-un-dataset-conjunto'),
        pintarZonaExtra: crearZonaAprendizaje(textoContenido('barra-de-byte-solo-es-parte-del')),
        alResponder: actualizarZonaAprendizaje
      }).reiniciar;

      // ---- Misión 2: taller de personajes (primaria) ----
      reiniciadoresMision[2] = crearTallerDeInstrucciones({
        idContenedor: 'juego-mision-2', numeroMision: 2,
        grupos: [
          { clave: 'personaje', titulo: '1. Personaje', etiquetaAria: textoContenido('elige-un-personaje'), lista: listaPersonajes },
          { clave: 'accion', titulo: '2. Acción', etiquetaAria: textoContenido('elige-una-accion'), lista: listaAcciones },
          { clave: 'estilo', titulo: '3. Estilo', etiquetaAria: textoContenido('elige-un-estilo'), lista: listaEstilos }
        ],
        // Misión 2: compone la instrucción con el personaje, la acción y el estilo elegidos, con marcadores si falta alguno.
        textoInstruccion: function (seleccion) {
          return textoContenido('tu-prompt-instruccion') + [
            seleccion.personaje ? seleccion.personaje.texto : '[personaje]',
            seleccion.accion ? seleccion.accion.texto : '[acción]',
            seleccion.estilo ? textoContenido('en-estilo') + seleccion.estilo.texto : '[estilo]'
          ].join(' ') + '»';
        },
        // Misión 2: clave única de la combinación elegida, uniendo los identificadores con «|» para saber si ya se ha probado.
        claveCombinacion: function (seleccion) { return seleccion.personaje.id + '|' + seleccion.accion.id + '|' + seleccion.estilo.id; },
        pintarResultado: pintarResultadoPersonajes,
        etiquetaVago: textoContenido('y-si-solo-escribo-un-dibujo'),
        pintarVago: pintarVagoPersonajes,
      }).reiniciar;

      // ---- Misión 3: detector de inventos (primaria) ----
      reiniciadoresMision[3] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-3', numeroMision: 3,
        rondas: listaRondasInvento, nombreRonda: 'Ronda', etiquetaLetra: 'Frase',
        pregunta: textoContenido('cual-de-las-cuatro-es-la-alucinacion'),
        // Misión 3: clase y sello de cada opción al responder; la correcta es la que había que pillar, así que se marca en rojo.
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-mala', sello: '🚫 Inventada' } : { clase: 'opcion-buena', sello: '✅ Verdadera' };
        },
        // Misión 3: mensaje tras responder, según haya acertado o no, con la explicación de la ronda.
        mensajeRetro: function (ronda, elegida, acerto) {
          return textoContenido('feedback-retroalimentacion') + (acerto ? 'Pillada. ' : textoContenido('esta-vez-te-la-ha-colado')) + ronda.explicacion;
        },
        mensajeFinal: textoContenido('recuerda-una-ia-puede-equivocarse-con-total')
      }).reiniciar;

      // ---- Misión 4: semáforo de la privacidad (primaria, 2 luces) ----
      reiniciadoresMision[4] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-4', numeroMision: 4,
        tarjetas: listaTarjetasPrivacidadPrimaria, opciones: opcionesPrivacidadPrimaria,
        mensajeFinal: textoContenido('has-practicado-con-el-semaforo-de-la'),
        // Misión 4: zona extra con el semáforo de tres luces, que se enciende según la respuesta.
        pintarZonaExtra: function () { return dibujarSemaforo(['rojo', 'ambar', 'verde']); },
        alResponder: encenderLuzSemaforo
      }).reiniciar;

      // ---- Misión 5: regla, ejemplos o predicción (primera mitad de la antigua 5) ----
      reiniciadoresMision[5] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-5', numeroMision: 5,
        tarjetas: listaTarjetasReglasDatos, opciones: opcionesReglasDatos,
        mensajeFinal: textoContenido('mensaje-final-reglas-datos'),
        // Misión 5: esta misión no pinta zona extra bajo las tarjetas.
        pintarZonaExtra: function () { return ''; },
        // Misión 5: al responder no hay elementos extra que actualizar.
        alResponder: function () { /* esta misión no necesita elementos extra */ }
      }).reiniciar;

      // ---- Misión 6: filtro de mensajes no deseados (segunda mitad de la antigua 5) ----
      reiniciadoresMision[6] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-6', numeroMision: 6,
        tarjetas: listaMensajesNoDeseados, opciones: opcionesNoDeseadas,
        mensajeFinal: textoContenido('el-modelo-de-byte-ha-aprendido-con'),
        pintarZonaExtra: crearZonaAprendizaje(textoContenido('barra-de-byte-simulacion-tus-aciertos-no')),
        alResponder: actualizarZonaAprendizaje
      }).reiniciar;

      // ---- Misión 7: instrucciones expertas (secundaria) ----
      reiniciadoresMision[7] = crearTallerDeInstrucciones({
        idContenedor: 'juego-mision-7', numeroMision: 7,
        grupos: [
          { clave: 'rol', titulo: '1. Rol', etiquetaAria: textoContenido('elige-un-rol'), lista: listaRoles },
          { clave: 'nivel', titulo: '2. Nivel', etiquetaAria: textoContenido('elige-un-nivel'), lista: listaNiveles },
          { clave: 'formato', titulo: '3. Formato', etiquetaAria: textoContenido('elige-un-formato'), lista: listaFormatos }
        ],
        // Misión 7: compone la instrucción con el rol, el nivel y el formato elegidos.
        textoInstruccion: function (seleccion) { return textoContenido('prompt-instruccion') + textoInstruccionRespuesta(seleccion) + '»'; },
        // Misión 7: clave única de la combinación elegida, uniendo los identificadores con «|» para saber si ya se ha probado.
        claveCombinacion: function (seleccion) { return seleccion.rol.id + '|' + seleccion.nivel.id + '|' + seleccion.formato.id; },
        pintarResultado: pintarResultadoRespuesta,
        etiquetaVago: textoContenido('y-si-solo-escribo-explicame-la-fotosintesis'),
        pintarVago: pintarVagoRespuesta,
      }).reiniciar;

      // ---- Misión 8: bulos y datos inventados (secundaria) ----
      reiniciadoresMision[8] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-8', numeroMision: 8,
        rondas: listaRondasBulos, nombreRonda: 'Ronda', etiquetaLetra: 'Respuesta',
        pregunta: textoContenido('cual-de-las-cuatro-tiene-el-error'),
        // Misión 8: clase y sello de cada opción al responder; la correcta es la que había que pillar, así que se marca en rojo.
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-mala', sello: '🚫 Falsa' } : { clase: 'opcion-buena', sello: '✅ Verdadera' };
        },
        // Misión 8: mensaje tras responder, según haya acertado o no, con la explicación de la ronda.
        mensajeRetro: function (ronda, elegida, acerto) {
          return textoContenido('feedback-retroalimentacion') + (acerto ? textoContenido('bien-pillado') : textoContenido('esta-vez-te-la-ha-colado')) + ronda.explicacion;
        },
        mensajeFinal: textoContenido('moraleja-que-suene-convincente-no-significa-que')
      }).reiniciar;

      // ---- Misión 9: semáforo de datos (secundaria, 3 luces) ----
      reiniciadoresMision[9] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-9', numeroMision: 9,
        tarjetas: listaTarjetasPrivacidadSecundaria, opciones: opcionesPrivacidadSecundaria,
        mensajeFinal: textoContenido('has-practicado-a-distinguir-que-se-comparte'),
        // Misión 9: zona extra con el semáforo de tres luces, que se enciende según la respuesta.
        pintarZonaExtra: function () { return dibujarSemaforo(['rojo', 'ambar', 'verde']); },
        alResponder: encenderLuzSemaforo
      }).reiniciar;

      // ---- Misión 10: sesgos (secundaria) ----
      reiniciadoresMision[10] = reiniciarMision10;

      // ---- Misión 11: mapa de las IA (secundaria) ----
      reiniciadoresMision[11] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-11', numeroMision: 11,
        rondas: listaRondasHerramientas, nombreRonda: 'Tarea',
        pregunta: textoContenido('que-tipo-de-herramienta-usarias'),
        // Misión 11: clase y sello de cada opción al responder: la correcta en verde y las demás en rojo.
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: textoContenido('buena-eleccion') } : { clase: 'opcion-mala', sello: textoContenido('no-es-la-ideal') };
        },
        // Misión 11: mensaje tras responder, según haya acertado o no, con la explicación de la ronda.
        mensajeRetro: function (ronda, elegida, acerto) {
          return (acerto ? textoContenido('bien-elegido') : textoContenido('no-es-la-mas-adecuada')) + ronda.explicacion;
        },
        mensajeFinal: textoContenido('has-practicado-a-elegir-el-tipo-de')
      }).reiniciar;

      // ---- Misión 12: ¿IA o reglas fijas? (secundaria) ----
      reiniciadoresMision[12] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-12', numeroMision: 12,
        tarjetas: listaTarjetasVidaDiaria, opciones: opcionesVidaDiaria,
        mensajeFinal: textoContenido('ahora-distingues-un-programa-de-reglas-fijas'),
        // Misión 12: esta misión no pinta zona extra bajo las tarjetas.
        pintarZonaExtra: function () { return ''; },
        // Misión 12: al responder no hay elementos extra que actualizar.
        alResponder: function () { /* esta misión no necesita elementos extra */ }
      }).reiniciar;

      // ---- Misión 13: yo decido (secundaria) ----
      reiniciadoresMision[13] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-13', numeroMision: 13,
        rondas: listaSituaciones, nombreRonda: 'Situación',
        pregunta: textoContenido('que-haces'),
        // Misión 13: clase y sello de cada opción al responder: la correcta en verde y las demás en rojo.
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: textoContenido('buena-decision') } : { clase: 'opcion-mala', sello: textoContenido('mejor-no') };
        },
        // Misión 13: mensaje tras responder: el comentario de la opción elegida y, si ha fallado, cuál era la mejor.
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + textoContenido('trozo-la-mejor-decision-era') + mejor.texto + '»';
        },
        mensajeFinal: textoContenido('recuerda-las-tres-preguntas-estoy-aprendiendo-protej')
      }).reiniciar;

      // ---- Misión 14: atrapa el ultrafalso (laboratorio) ----
      reiniciadoresMision[14] = crearJuegoDeCaza({
        idContenedor: 'juego-mision-14', numeroMision: 14,
        escenas: listaEscenasUltrafalso,
        mensajeFinal: textoContenido('has-practicado-a-buscar-los-fallos-de')
      }).reiniciar;

      // ---- Misión 15: duelo de instrucciones (laboratorio) ----
      reiniciadoresMision[15] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-15', numeroMision: 15,
        rondas: listaRondasDuelo, nombreRonda: 'Duelo', etiquetaLetra: 'Prompt',
        pregunta: textoContenido('que-prompt-instruccion-daria-mejor-resultado'),
        // Misión 15: clase y sello de cada opción al responder: la correcta en verde y las demás en rojo.
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: '🏆 Gana' } : { clase: 'opcion-mala', sello: textoContenido('se-queda-corto') };
        },
        // Misión 15: mensaje tras responder, según haya acertado o no, con la explicación de la ronda.
        mensajeRetro: function (ronda, elegida, acerto) {
          return (acerto ? textoContenido('bien-visto') : textoContenido('esta-vez-no')) + ronda.explicacion;
        },
        mensajeFinal: textoContenido('un-buen-prompt-instruccion-es-concreto-da')
      }).reiniciar;

      // ---- Misión 16: robot conversacional o agente (agentes) ----
      reiniciadoresMision[16] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-16', numeroMision: 16,
        tarjetas: listaTarjetasAgentes, opciones: opcionesAgentes,
        mensajeFinal: textoContenido('un-chatbot-responde-un-agente-planifica-usa'),
        // Misión 16: esta misión no pinta zona extra bajo las tarjetas.
        pintarZonaExtra: function () { return ''; },
        // Misión 16: al responder no hay elementos extra que actualizar.
        alResponder: function () { /* esta misión no necesita elementos extra */ }
      }).reiniciar;

      // ---- Misión 17: permisos y límites (agentes) ----
      reiniciadoresMision[17] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-17', numeroMision: 17,
        rondas: listaSituacionesAgente, nombreRonda: 'Situación',
        pregunta: textoContenido('que-haces'),
        // Misión 17: clase y sello de cada opción al responder: la correcta en verde y las demás en rojo.
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: textoContenido('buena-decision') } : { clase: 'opcion-mala', sello: textoContenido('mejor-no') };
        },
        // Misión 17: mensaje tras responder: el comentario de la opción elegida y, si ha fallado, cuál era la mejor.
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + textoContenido('trozo-la-mejor-decision-era') + mejor.texto + '»';
        },
        mensajeFinal: textoContenido('recuerda-minimo-permiso-aprobacion-humana-para-lo')
      }).reiniciar;

      // ---- Misión 18: memoria y equipos de agentes (agentes) ----
      reiniciadoresMision[18] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-18', numeroMision: 18,
        tarjetas: listaTarjetasMemoria, opciones: opcionesMemoria,
        mensajeFinal: textoContenido('un-agente-puede-recordar-lo-que-necesita'),
        // Misión 18: esta misión no pinta zona extra bajo las tarjetas.
        pintarZonaExtra: function () { return ''; },
        // Misión 18: al responder no hay elementos extra que actualizar.
        alResponder: function () { /* esta misión no necesita elementos extra */ }
      }).reiniciar;

      // ---- Misión 19: las 4 D (colabora con la IA) ----
      reiniciadoresMision[19] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-19', numeroMision: 19,
        tarjetas: listaTarjetas4D, opciones: opciones4D,
        mensajeFinal: textoContenido('delegacion-descripcion-discernimiento-y-diligencia-c'),
        // Misión 19: esta misión no pinta zona extra bajo las tarjetas.
        pintarZonaExtra: function () { return ''; },
        // Misión 19: al responder no hay elementos extra que actualizar.
        alResponder: function () { /* esta misión no necesita elementos extra */ }
      }).reiniciar;

      // ---- Misión 20: cómo piensa un modelo y dónde falla (colabora con la IA) ----
      reiniciadoresMision[20] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-20', numeroMision: 20,
        rondas: listaSituacionesModelo, nombreRonda: 'Situación',
        pregunta: textoContenido('que-haces'),
        // Misión 20: clase y sello de cada opción al responder: la correcta en verde y las demás en rojo.
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: textoContenido('buena-decision') } : { clase: 'opcion-mala', sello: textoContenido('mejor-no') };
        },
        // Misión 20: mensaje tras responder: el comentario de la opción elegida y, si ha fallado, cuál era la mejor.
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + textoContenido('trozo-la-mejor-decision-era') + mejor.texto + '»';
        },
        mensajeFinal: textoContenido('un-modelo-predice-texto-tiene-memoria-de')
      }).reiniciar;

      // ---- Misión 21: proyectos, artefactos y habilidades (colabora con la IA) ----
      reiniciadoresMision[21] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-21', numeroMision: 21,
        tarjetas: listaTarjetasOrganizar, opciones: opcionesOrganizar,
        mensajeFinal: textoContenido('proyecto-para-el-contexto-fijo-artefacto-para'),
        // Misión 21: esta misión no pinta zona extra bajo las tarjetas.
        pintarZonaExtra: function () { return ''; },
        // Misión 21: al responder no hay elementos extra que actualizar.
        alResponder: function () { /* esta misión no necesita elementos extra */ }
      }).reiniciar;

      // ---- Misión 22: herramientas, recursos y permisos (colabora con la IA) ----
      reiniciadoresMision[22] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-22', numeroMision: 22,
        tarjetas: listaTarjetasConexion, opciones: opcionesConexion,
        mensajeFinal: textoContenido('herramienta-es-lo-que-la-ia-hace'),
        // Misión 22: esta misión no pinta zona extra bajo las tarjetas.
        pintarZonaExtra: function () { return ''; },
        // Misión 22: al responder no hay elementos extra que actualizar.
        alResponder: function () { /* esta misión no necesita elementos extra */ }
      }).reiniciar;

      // ---- Misión 23: Instrucciones que mejoran paso a paso ----
      reiniciadoresMision[23] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-23', numeroMision: 23,
        tarjetas: listaTarjetasMision23, opciones: opcionesMision23,
        mensajeFinal: textoContenido('tu-decides-cuando-esta-listo-la-ia'),
        // Misión 23: esta misión no pinta zona extra bajo las tarjetas.
        pintarZonaExtra: function () { return ''; },
        // Misión 23: al responder no hay elementos extra que actualizar.
        alResponder: function () { /* esta misión no necesita elementos extra */ }
      }).reiniciar;

      // ---- Misión 24: Flujos con texto, imagen y análisis ----
      reiniciadoresMision[24] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-24', numeroMision: 24,
        tarjetas: listaTarjetasMision24, opciones: opcionesMision24,
        mensajeFinal: textoContenido('un-flujo-es-tan-fiable-como-su'),
        // Misión 24: esta misión no pinta zona extra bajo las tarjetas.
        pintarZonaExtra: function () { return ''; },
        // Misión 24: al responder no hay elementos extra que actualizar.
        alResponder: function () { /* esta misión no necesita elementos extra */ }
      }).reiniciar;

      // ---- Misión 25: laboratorio ----
      reiniciadoresMision[25] = crearLaboratorio({
        idContenedor: 'juego-mision-25', numeroMision: 25,
        aviso: laboratorioMision25.aviso, variable: laboratorioMision25.variable,
        minimoPruebas: laboratorioMision25.minimoPruebas, conclusion: laboratorioMision25.conclusion,
        mensajeFinal: textoContenido('un-experimento-bueno-cambia-una-sola-cosa')
      }).reiniciar;

      // ---- Misión 26: Diseñar agentes: objetivos, herramientas y permisos ----
      reiniciadoresMision[26] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-26', numeroMision: 26,
        rondas: listaRondasMision26, nombreRonda: 'Situación',
        pregunta: textoContenido('que-haces'),
        // Misión 26: clase y sello de cada opción al responder: la correcta en verde y las demás en rojo.
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: textoContenido('buena-decision') } : { clase: 'opcion-mala', sello: textoContenido('mejor-no') };
        },
        // Misión 26: mensaje tras responder: el comentario de la opción elegida y, si ha fallado, cuál era la mejor.
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + textoContenido('trozo-la-mejor-decision-era') + mejor.texto + '»';
        },
        mensajeFinal: textoContenido('disenar-un-agente-es-decidir-tambien-lo')
      }).reiniciar;

      // ---- Misión 27: laboratorio ----
      reiniciadoresMision[27] = crearLaboratorio({
        idContenedor: 'juego-mision-27', numeroMision: 27,
        aviso: laboratorioMision27.aviso, variable: laboratorioMision27.variable,
        minimoPruebas: laboratorioMision27.minimoPruebas, conclusion: laboratorioMision27.conclusion,
        mensajeFinal: textoContenido('una-ia-puede-sonar-segura-y-llevar')
      }).reiniciar;

      // ---- Misión 28: Rutas prácticas: público, formato y límites ----
      reiniciadoresMision[28] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-28', numeroMision: 28,
        rondas: listaRondasMision28, nombreRonda: 'Situación',
        pregunta: textoContenido('que-haces'),
        // Misión 28: clase y sello de cada opción al responder: la correcta en verde y las demás en rojo.
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: textoContenido('buena-decision') } : { clase: 'opcion-mala', sello: textoContenido('mejor-no') };
        },
        // Misión 28: mensaje tras responder: el comentario de la opción elegida y, si ha fallado, cuál era la mejor.
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + textoContenido('trozo-la-mejor-decision-era') + mejor.texto + '»';
        },
        mensajeFinal: textoContenido('los-limites-de-uso-tambien-forman-parte')
      }).reiniciar;

      // ---- Misión 29: laboratorio ----
      reiniciadoresMision[29] = crearLaboratorio({
        idContenedor: 'juego-mision-29', numeroMision: 29,
        aviso: laboratorioMision29.aviso, variable: laboratorioMision29.variable,
        minimoPruebas: laboratorioMision29.minimoPruebas, conclusion: laboratorioMision29.conclusion,
        mensajeFinal: textoContenido('la-nube-escalable-anade-o-quita-capacidad')
      }).reiniciar;

      // ---- Misión 30: Rendimiento, seguridad y costes en la nube ----
      reiniciadoresMision[30] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-30', numeroMision: 30,
        rondas: listaRondasMision30, nombreRonda: 'Situación',
        pregunta: textoContenido('que-haces'),
        // Misión 30: clase y sello de cada opción al responder: la correcta en verde y las demás en rojo.
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: textoContenido('buena-decision') } : { clase: 'opcion-mala', sello: textoContenido('mejor-no') };
        },
        // Misión 30: mensaje tras responder: el comentario de la opción elegida y, si ha fallado, cuál era la mejor.
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + textoContenido('trozo-la-mejor-decision-era') + mejor.texto + '»';
        },
        mensajeFinal: textoContenido('optimizar-no-es-gastar-menos-a-toda')
      }).reiniciar;

      // ---- Misión 31: laboratorio ----
      reiniciadoresMision[31] = crearLaboratorio({
        idContenedor: 'juego-mision-31', numeroMision: 31,
        aviso: laboratorioMision31.aviso, variable: laboratorioMision31.variable,
        minimoPruebas: laboratorioMision31.minimoPruebas, conclusion: laboratorioMision31.conclusion,
        mensajeFinal: textoContenido('en-una-red-neuronal-cada-capa-detecta')
      }).reiniciar;

      // ---- Misión 32: laboratorio ----
      reiniciadoresMision[32] = crearLaboratorio({
        idContenedor: 'juego-mision-32', numeroMision: 32,
        aviso: laboratorioMision32.aviso, variable: laboratorioMision32.variable,
        minimoPruebas: laboratorioMision32.minimoPruebas, conclusion: laboratorioMision32.conclusion,
        mensajeFinal: textoContenido('una-gpu-brilla-cuando-hay-muchisimas-operaciones')
      }).reiniciar;

      // ---- Misión 33: Modelos abiertos frente a modelos cerrados ----
      reiniciadoresMision[33] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-33', numeroMision: 33,
        tarjetas: listaTarjetasMision33, opciones: opcionesMision33,
        mensajeFinal: textoContenido('que-un-modelo-sea-abierto-no-lo'),
        // Misión 33: esta misión no pinta zona extra bajo las tarjetas.
        pintarZonaExtra: function () { return ''; },
        // Misión 33: al responder no hay elementos extra que actualizar.
        alResponder: function () { /* esta misión no necesita elementos extra */ }
      }).reiniciar;

      // ---- Misión 34: Transformers y ecosistemas abiertos ----
      reiniciadoresMision[34] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-34', numeroMision: 34,
        rondas: listaRondasMision34, nombreRonda: 'Situación',
        pregunta: textoContenido('que-haces'),
        // Misión 34: clase y sello de cada opción al responder: la correcta en verde y las demás en rojo.
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: textoContenido('buena-decision') } : { clase: 'opcion-mala', sello: textoContenido('mejor-no') };
        },
        // Misión 34: mensaje tras responder: el comentario de la opción elegida y, si ha fallado, cuál era la mejor.
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + textoContenido('trozo-la-mejor-decision-era') + mejor.texto + '»';
        },
        mensajeFinal: textoContenido('probar-en-local-protege-tus-datos-pero')
      }).reiniciar;

      // ---- Misión 35: laboratorio ----
      reiniciadoresMision[35] = crearLaboratorio({
        idContenedor: 'juego-mision-35', numeroMision: 35,
        aviso: laboratorioMision35.aviso, variable: laboratorioMision35.variable,
        minimoPruebas: laboratorioMision35.minimoPruebas, conclusion: laboratorioMision35.conclusion,
        mensajeFinal: textoContenido('medir-con-los-mismos-casos-antes-y')
      }).reiniciar;

      // ---- Misión 36: RAG y sistemas con agentes ----
      reiniciadoresMision[36] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-36', numeroMision: 36,
        rondas: listaRondasMision36, nombreRonda: 'Situación',
        pregunta: textoContenido('que-haces'),
        // Misión 36: clase y sello de cada opción al responder: la correcta en verde y las demás en rojo.
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: textoContenido('buena-decision') } : { clase: 'opcion-mala', sello: textoContenido('mejor-no') };
        },
        // Misión 36: mensaje tras responder: el comentario de la opción elegida y, si ha fallado, cuál era la mejor.
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + textoContenido('trozo-la-mejor-decision-era') + mejor.texto + '»';
        },
        mensajeFinal: textoContenido('un-sistema-rag-es-tan-bueno-como')
      }).reiniciar;

      // ---- Misión 37: laboratorio ----
      reiniciadoresMision[37] = crearLaboratorio({
        idContenedor: 'juego-mision-37', numeroMision: 37,
        aviso: laboratorioMision37.aviso, variable: laboratorioMision37.variable,
        minimoPruebas: laboratorioMision37.minimoPruebas, conclusion: laboratorioMision37.conclusion,
        mensajeFinal: textoContenido('un-modelo-aprende-de-sus-datos-si')
      }).reiniciar;

      // ---- Misión 38: Habilidades tecnológicas y criterio humano ----
      reiniciadoresMision[38] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-38', numeroMision: 38,
        rondas: listaRondasMision38, nombreRonda: 'Situación',
        pregunta: textoContenido('que-haces'),
        // Misión 38: clase y sello de cada opción al responder: la correcta en verde y las demás en rojo.
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: textoContenido('buena-decision') } : { clase: 'opcion-mala', sello: textoContenido('mejor-no') };
        },
        // Misión 38: mensaje tras responder: el comentario de la opción elegida y, si ha fallado, cuál era la mejor.
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + textoContenido('trozo-la-mejor-decision-era') + mejor.texto + '»';
        },
        mensajeFinal: textoContenido('las-personas-y-organizaciones-que-disenan-y')
      }).reiniciar;

      // ---- Misión 39: laboratorio ----
      reiniciadoresMision[39] = crearLaboratorio({
        idContenedor: 'juego-mision-39', numeroMision: 39,
        aviso: laboratorioMision39.aviso, variable: laboratorioMision39.variable,
        minimoPruebas: laboratorioMision39.minimoPruebas, conclusion: laboratorioMision39.conclusion,
        mensajeFinal: textoContenido('un-modelo-de-lenguaje-escribe-token-a')
      }).reiniciar;

      // ---- Misión 40: laboratorio ----
      reiniciadoresMision[40] = crearLaboratorio({
        idContenedor: 'juego-mision-40', numeroMision: 40,
        aviso: laboratorioMision40.aviso, variable: laboratorioMision40.variable,
        minimoPruebas: laboratorioMision40.minimoPruebas, conclusion: laboratorioMision40.conclusion,
        mensajeFinal: textoContenido('usar-la-ia-gasta-recursos-elegir-bien')
      }).reiniciar;

      // ---- Misión 41: Voces e imágenes falsas ----
      reiniciadoresMision[41] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-41', numeroMision: 41,
        rondas: listaRondasMision41, nombreRonda: 'Situación',
        pregunta: textoContenido('que-haces'),
        // Misión 41: clase y sello de cada opción al responder: la correcta en verde y las demás en rojo.
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: textoContenido('buena-decision') } : { clase: 'opcion-mala', sello: textoContenido('mejor-no') };
        },
        // Misión 41: mensaje tras responder: el comentario de la opción elegida y, si ha fallado, cuál era la mejor.
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + textoContenido('trozo-la-mejor-decision-era') + mejor.texto + '»';
        },
        mensajeFinal: textoContenido('si-algo-te-mete-prisa-o-te')
      }).reiniciar;

      // ---- Misión 42: Cuándo no usar IA ----
      reiniciadoresMision[42] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-42', numeroMision: 42,
        rondas: listaRondasMision42, nombreRonda: 'Situación',
        pregunta: textoContenido('que-haces'),
        // Misión 42: clase y sello de cada opción al responder: la correcta en verde y las demás en rojo.
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: textoContenido('buena-decision') } : { clase: 'opcion-mala', sello: textoContenido('mejor-no') };
        },
        // Misión 42: mensaje tras responder: el comentario de la opción elegida y, si ha fallado, cuál era la mejor.
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + textoContenido('trozo-la-mejor-decision-era') + mejor.texto + '»';
        },
        mensajeFinal: textoContenido('la-ia-es-una-herramienta-tu-decides')
      }).reiniciar;
    }

    // Borra y vuelve a crear las pantallas y actividades (hace falta al cambiar el nombre de la guía)
    function reconstruirActividades() {
      pararEscucha();
      document.getElementById('zona-vistas-mision').innerHTML = '';
      registrarActividades();
      prepararBarrasDeEscucha();
      pintarMapaIA();
      pintarRecursos();
      prepararImagenes();
      Object.keys(reiniciadoresMision).forEach(function (clave) { reiniciadoresMision[clave](); });
    }

