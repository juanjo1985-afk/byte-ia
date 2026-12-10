    /* =====================================================================
       4. PERFILES Y NAVEGACIÓN ENTRE VISTAS
       ===================================================================== */

    const reiniciadoresMision = {}; // Cada misión registra aquí su función para empezar de cero

    // ---------- 4.1 Perfiles ----------

    let avatarElegido = AVATAR_INICIAL;

    // Muestra un aviso en el elemento indicado: de color «bien» si esBueno es verdadero y de color «mal» si no.
    function mostrarAviso(identificadorElemento, texto, esBueno) {
      const elemento = document.getElementById(identificadorElemento);
      elemento.className = 'retroalimentacion ' + (esBueno ? 'retroalimentacion-bien' : 'retroalimentacion-mal');
      elemento.textContent = texto;
    }

    // Borra el aviso del elemento indicado.
    function limpiarAviso(identificadorElemento) {
      const elemento = document.getElementById(identificadorElemento);
      elemento.className = 'retroalimentacion';
      elemento.textContent = '';
    }

    // Prepara el editor de avatar del formulario de crear perfil (al empezar solo están las piezas del nivel 1)
    function prepararAvatares() {
      avatarElegido = AVATAR_INICIAL;
      construirEditorAvatar(document.getElementById('avatares-perfil'), avatarElegido, 1, function (nuevo) { avatarElegido = nuevo; }, false);
    }

    // Muestra u oculta el botón redondo de la cabecera con el avatar de quien juega
    function actualizarAvatarEncabezado() {
      const boton = document.getElementById('boton-usuario');
      boton.hidden = !estadoJuego;
      if (estadoJuego) {
        document.getElementById('avatar-usuario').innerHTML = avatarSvg(estadoJuego.avatar);
        boton.setAttribute('aria-label', 'Cambiar de usuario. Ahora juega ' + estadoJuego.nombre);
      }
    }

    // Dibuja las tarjetas de los perfiles guardados
    function pintarPerfiles() {
      const contenedor = document.getElementById('lista-perfiles');
      contenedor.innerHTML = '';
      document.getElementById('casilla-desbloquear').checked = almacen.ajustes.desbloquearTodo;

      if (almacen.perfiles.length === 0) {
        const mensaje = document.createElement('p');
        mensaje.className = 'introduccion';
        mensaje.textContent = 'Todavía no hay ningún perfil en este dispositivo. Crea el primero aquí abajo.';
        contenedor.appendChild(mensaje);
      }

      almacen.perfiles.forEach(function (perfil) {
        const tarjeta = document.createElement('article');
        tarjeta.className = 'tarjeta-perfil';

        const cabecera = document.createElement('div');
        cabecera.className = 'cabecera-perfil';
        const avatar = document.createElement('span');
        avatar.className = 'avatar-perfil';
        avatar.setAttribute('aria-hidden', 'true');
        avatar.innerHTML = avatarSvg(perfil.avatar);
        const nombre = document.createElement('h2');
        nombre.className = 'nombre-perfil';
        nombre.textContent = perfil.nombre;
        cabecera.appendChild(avatar);
        cabecera.appendChild(nombre);

        // Las estrellas y las misiones de cada perfil no se enseñan aquí: en un equipo compartido evitan comparaciones entre compañeros

        const botones = document.createElement('div');
        botones.className = 'fila-botones-perfil';

        const botonJugar = document.createElement('button');
        botonJugar.type = 'button';
        botonJugar.className = 'boton boton-primario';
        botonJugar.textContent = 'Jugar';
        botonJugar.setAttribute('aria-label', 'Jugar como ' + perfil.nombre);
        botonJugar.addEventListener('click', function () { seleccionarPerfil(perfil.id); });

        const botonBorrar = document.createElement('button');
        botonBorrar.type = 'button';
        botonBorrar.className = 'boton boton-claro';
        botonBorrar.textContent = 'Borrar';
        botonBorrar.setAttribute('aria-label', 'Borrar el perfil de ' + perfil.nombre);
        botonBorrar.addEventListener('click', function () { borrarPerfil(perfil.id); });

        botones.appendChild(botonJugar);
        botones.appendChild(botonBorrar);
        tarjeta.appendChild(cabecera);
        tarjeta.appendChild(botones);
        contenedor.appendChild(tarjeta);
      });

      // Si ya hay demasiados perfiles, no se pueden crear más
      document.getElementById('zona-nuevo-perfil').hidden = (almacen.perfiles.length >= MAXIMO_PERFILES);
    }

    // Valida el nombre del perfil (sin apellidos, sin números largos ni correos, sin repetir y respetando el máximo de perfiles) y lo crea.
    function crearPerfilNuevo() {
      const campo = document.getElementById('campo-nuevo-nombre');
      const nombre = campo.value.replace(/\s+/g, ' ').trim();

      if (nombre.length === 0) {
        mostrarAviso('aviso-perfiles', 'Escribe tu nombre o un apodo para crear el perfil.', false);
        return;
      }
      const motivo = motivoDeNombreNoValido(nombre);
      if (motivo) {
        mostrarAviso('aviso-perfiles', motivo, false);
        return;
      }
      const repetido = almacen.perfiles.some(function (perfil) {
        return perfil.nombre.toLowerCase() === nombre.toLowerCase();
      });
      if (repetido) {
        mostrarAviso('aviso-perfiles', 'Ya hay un perfil con ese nombre. Añade una inicial o usa otro apodo.', false);
        return;
      }
      if (almacen.perfiles.length >= MAXIMO_PERFILES) {
        mostrarAviso('aviso-perfiles', 'Ya hay demasiados perfiles en este dispositivo. Borra alguno que no uses.', false);
        return;
      }

      const perfil = normalizarPerfil({ nombre: nombre, avatar: avatarElegido });
      almacen.perfiles.push(perfil);
      guardarProgreso();
      campo.value = '';
      limpiarAviso('aviso-perfiles');
      seleccionarPerfil(perfil.id);
    }

    // Activa el perfil elegido y lleva a la pantalla del mapa.
    function seleccionarPerfil(identificador) {
      const perfil = almacen.perfiles.find(function (candidato) { return candidato.id === identificador; });
      if (!perfil) { return; }
      estadoJuego = perfil;
      actualizarAvatarEncabezado();
      reiniciarChat();
      actualizarMarcadores();
      mostrarVista('vista-mapa');
      decirGuia(frase('hola-perfil', { nombre: perfil.nombre }), 'contento');
    }

    // Pide confirmación y borra un perfil.
    function borrarPerfil(identificador) {
      const perfil = almacen.perfiles.find(function (candidato) { return candidato.id === identificador; });
      if (!perfil) { return; }
      const confirmado = window.confirm('¿Seguro que quieres borrar el perfil de ' + perfil.nombre + '? Se perderán sus estrellas.');
      if (!confirmado) { return; }
      almacen.perfiles = almacen.perfiles.filter(function (candidato) { return candidato.id !== identificador; });
      if (estadoJuego && estadoJuego.id === identificador) { estadoJuego = null; }
      guardarProgreso();
      pintarPerfiles();
    }

    // Pide confirmación y borra todos los perfiles de este dispositivo.
    function borrarTodosLosPerfiles() {
      const confirmado = window.confirm('¿Seguro que quieres borrar TODOS los perfiles de este dispositivo? No se puede deshacer.');
      if (!confirmado) { return; }
      almacen.perfiles = [];
      estadoJuego = null;
      guardarProgreso();
      pintarPerfiles();
      mostrarAviso('aviso-herramientas', 'Se han borrado todos los perfiles.', true);
    }

    // Descarga todos los perfiles en un archivo, para llevarlos a otro dispositivo
    function exportarPerfiles() {
      const texto = JSON.stringify(almacen, null, 2);
      const archivo = new Blob([texto], { type: 'application/json' });
      const direccion = URL.createObjectURL(archivo);
      const enlace = document.createElement('a');
      enlace.href = direccion;
      enlace.download = 'byte-ia-perfiles.json';
      document.body.appendChild(enlace);
      enlace.click();
      document.body.removeChild(enlace);
      window.setTimeout(function () { URL.revokeObjectURL(direccion); }, 1000);
      mostrarAviso('aviso-herramientas', 'Copia guardada en tus descargas con el nombre byte-ia-perfiles.json.', true);
    }

    // Lee un archivo de copia y lo une a los perfiles que ya hay (se conservan las mejores estrellas)
    function importarPerfiles(archivo) {
      if (!archivo) { return; }
      if (archivo.size > 1024 * 1024) {
        mostrarAviso('aviso-herramientas', 'Ese archivo es demasiado grande para ser una copia de Byte.', false);
        return;
      }
      const lector = new FileReader();
      lector.onload = function () {
        try {
          const datos = JSON.parse(String(lector.result));
          if (!datos || !Array.isArray(datos.perfiles)) { throw new Error('formato incorrecto'); }

          let perfilesNuevos = 0;
          let perfilesActualizados = 0;
          datos.perfiles.slice(0, MAXIMO_PERFILES).forEach(function (bruto) {
            const perfil = normalizarPerfil(bruto);
            if (!perfil) { return; }
            // Un archivo no puede saltarse el escudo de privacidad: el nombre importado pasa por las mismas reglas que al crear un perfil
            perfil.nombre = limpiarNombreImportado(perfil.nombre);
            const existente = almacen.perfiles.find(function (candidato) { return candidato.id === perfil.id; });
            if (existente) {
              for (let posicion = 0; posicion < TOTAL_MISIONES; posicion++) {
                existente.estrellasPorMision[posicion] = Math.max(existente.estrellasPorMision[posicion], perfil.estrellasPorMision[posicion]);
                existente.completadas[posicion] = existente.completadas[posicion] || perfil.completadas[posicion];
              }
              perfilesActualizados++;
            } else if (almacen.perfiles.length < MAXIMO_PERFILES) {
              almacen.perfiles.push(perfil);
              perfilesNuevos++;
            }
          });

          guardarProgreso();
          pintarPerfiles();
          mostrarAviso('aviso-herramientas',
            'Copia cargada: ' + perfilesNuevos + ' perfil(es) nuevo(s) y ' + perfilesActualizados + ' actualizado(s).', true);
        } catch (error) {
          mostrarAviso('aviso-herramientas', 'No se ha podido leer ese archivo. ¿Es una copia guardada desde esta aplicación?', false);
        }
      };
      lector.readAsText(archivo);
    }

    // ---------- 4.2 Navegación ----------

    // ---------- Historial del navegador: el botón «atrás» vuelve a la pantalla anterior en vez de salir de la app ----------

    let navegandoPorHistorial = false;
    let vistaDelHistorial = null;

    // Añade al historial del navegador la pantalla a la que se va, para que el botón «atrás» vuelva a la anterior.
    function empujarHistorial(identificador) {
      if (vistaDelHistorial === identificador) { return; }
      vistaDelHistorial = identificador;
      try {
        history.pushState({ vista: identificador }, '', '#' + identificador.replace('vista-', ''));
      } catch (error) { /* si el navegador no lo permite, no pasa nada */ }
    }

    let retrocesosAIgnorar = 0;

    // Gestiona el botón «atrás» del navegador: con una ventana o el chat abiertos solo los cierra; si no, vuelve a la pantalla anterior, y solo se sale de la
    // web desde la primera pantalla.
    function alVolverAtras(evento) {
      if (retrocesosAIgnorar > 0) { retrocesosAIgnorar--; return; }

      // Con una ventana o el chat abiertos, «atrás» solo los cierra: la persona se queda donde estaba
      if (document.querySelector('dialog[open]') || chatAbierto) {
        document.querySelectorAll('dialog[open]').forEach(function (dialogo) { cerrarDialogo(dialogo.id); });
        cerrarChat(false);
        retrocesosAIgnorar++;
        try { history.forward(); } catch (error) { retrocesosAIgnorar--; }
        return;
      }

      const vista = evento.state && evento.state.vista;
      if (!vista) { return; }
      navegandoPorHistorial = true;
      vistaDelHistorial = vista;
      try {
        if (vista === 'vista-perfiles' || !estadoJuego) { irAPerfiles(); }
        else if (vista === 'vista-mapa') { irAlMapa(); }
        else if (vista.indexOf('vista-mision-') === 0) { irAMision(Number(vista.replace('vista-mision-', ''))); }
        else if (vista === 'vista-diploma') { irAlDiploma(); }
        else if (vista === 'vista-reto') { irAlReto(); }
        else if (vista === 'vista-rapido') { irAlRapido(); }
        else { irAlMapa(); }
      } finally {
        navegandoPorHistorial = false;
      }
    }

    // Muestra una pantalla y oculta las demás; si no hay perfil elegido, solo se puede ver la de perfiles.
    function mostrarVista(identificador) {
      // Sin perfil elegido solo se puede ver la pantalla de perfiles
      if (!estadoJuego && identificador !== 'vista-perfiles') { identificador = 'vista-perfiles'; }
      // La pantalla del examen solo existe mientras se hace un examen; al salir de ella el intento se descarta
      if (identificador === 'vista-examen' && !examenActual) { identificador = 'vista-mapa'; }
      if (identificador !== 'vista-examen') { examenActual = null; }

      detenerMinijuegoRapido();
      pararEscucha();

      misionActual = (identificador.indexOf('vista-mision-') === 0) ? Number(identificador.replace('vista-mision-', '')) : 0;

      const vistas = document.querySelectorAll('.vista');
      vistas.forEach(function (vista) { vista.hidden = (vista.id !== identificador); });

      if (identificador === 'vista-perfiles') { pintarPerfiles(); }
      if (identificador === 'vista-mapa') { pintarMapa(); }
      if (identificador === 'vista-diploma') { pintarDiploma(); }

      const vistaActual = document.getElementById(identificador);
      const titulo = vistaActual.querySelector('h1, h2');
      // Al cambiar de pantalla se vuelve arriba de golpe, sin la animación suave de la página
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
      if (titulo) { titulo.focus({ preventScroll: true }); }
      if (!navegandoPorHistorial) { empujarHistorial(identificador); }
    }

    // Vuelve a la pantalla de elegir perfil, sin ningún perfil activo.
    function irAPerfiles() {
      estadoJuego = null;
      actualizarAvatarEncabezado();
      reiniciarChat();
      actualizarMarcadores();
      mostrarVista('vista-perfiles');
      decirGuia(frase('bienvenida'), 'contento');
    }

    // Abre una misión: reinicia su actividad y la guía da su consejo; si está bloqueada, vuelve al mapa.
    function irAMision(numero) {
      if (!estadoJuego) { irAPerfiles(); return; }
      if (!misionDesbloqueada(numero)) {
        mostrarVista('vista-mapa');
        decirGuia(frase('etapa-bloqueada'), 'pensando');
        return;
      }
      rachaAciertos = 0;
      if (reiniciadoresMision[numero]) { reiniciadoresMision[numero](); }
      // La teoría se abre en pantallas grandes y se pliega en las pequeñas (se decide cada vez que se entra)
      const teoria = document.querySelector('#vista-mision-' + numero + ' details.teoria');
      if (teoria) {
        teoria.open = Boolean(listaMisiones[numero - 1].teoriaAbierta) || window.matchMedia('(min-width: 860px)').matches;
      }
      mostrarVista('vista-mision-' + numero);
      decirGuia(fraseMision(numero, 'entrada'), 'contento');
    }

    // Abre el mapa de misiones y lo vuelve a pintar.
    function irAlMapa() {
      if (!estadoJuego) { irAPerfiles(); return; }
      mostrarVista('vista-mapa');
      if (bloqueSuperado(listaEtapas.length)) {
        decirGuia(frase('mapa-todo'), 'celebrando');
      } else if (diplomaDisponible()) {
        decirGuia(frase('mapa-diploma'), 'contento');
      } else {
        decirGuia(frase('mapa-inicio'), 'contento');
      }
    }

    // Abre el diploma si la etapa 1 está completada; si no, vuelve al mapa.
    function irAlDiploma() {
      if (!estadoJuego || !diplomaDisponible()) { irAlMapa(); return; }
      mostrarVista('vista-diploma');
      decirGuia(frase('diploma'), 'celebrando');
    }

    // Crea la tarjeta de una misión para el mapa
    function crearTarjetaMision(mision, desbloqueada) {
      const posicion = mision.numero - 1;
      const estrellas = estadoJuego.estrellasPorMision[posicion];
      const hecha = estadoJuego.completadas[posicion];

      const tarjeta = document.createElement('article');
      tarjeta.className = 'tarjeta-mision' + (hecha ? ' tarjeta-mision-hecha' : '');
      tarjeta.setAttribute('data-numero-mision', String(mision.numero));
      const siguiente = siguientePasoPendiente();
      const esRecomendada = Boolean(siguiente && siguiente.tipo === 'mision' && siguiente.mision.numero === mision.numero);
      if (!hecha && !esRecomendada) { tarjeta.classList.add('tarjeta-mision-compacta'); }   // en el móvil, solo la siguiente misión ocupa una tarjeta grande
      const estado = hecha ? '<span class="estado-mision estado-hecha">✓ Hecha</span>'
        : (esRecomendada ? '<span class="estado-mision estado-recomendada">★ Recomendada</span>'
        : '');   // «Nueva» ya no se repite en todas: la siguiente misión lleva «★ Recomendada»
      tarjeta.innerHTML =
        '<div class="mision-fila"><div class="icono-mision">' + mision.icono + '</div>' + estado + '</div>' +
        '<h3>Misión ' + mision.numero + '</h3>' +
        '<p class="nombre-mision">' + mision.titulo + '</p>' +
        '<p class="resumen-mision">' + mision.resumen + '</p>' +
        '<p class="estrellas-mision" role="img" aria-label="' + estrellas + ' de ' + ESTRELLAS_POR_MISION + ' estrellas">' +
          textoEstrellas(estrellas) + '</p>';

      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'boton ' + (hecha ? 'boton-claro' : 'boton-primario');
      boton.setAttribute('data-accion', 'ir-mision');
      boton.setAttribute('data-numero', String(mision.numero));
      if (desbloqueada) {
        boton.textContent = hecha ? 'Repetir misión' : 'Empezar misión';
        // El nombre accesible empieza por lo que se ve y añade qué misión es, para distinguir los botones iguales
        boton.setAttribute('aria-label', (hecha ? 'Repetir misión ' : 'Empezar misión ') + mision.numero + ': ' + mision.titulo);
      } else {
        boton.textContent = '🔒 Bloqueada';
        boton.setAttribute('aria-label', '🔒 Bloqueada: misión ' + mision.numero + ', ' + mision.titulo);
        boton.disabled = true;
      }
      tarjeta.appendChild(boton);
      return tarjeta;
    }

    // Tarjeta de arriba del mapa: saludo, nivel del jugador y botón para continuar
    function pintarHeroe() {
      const heroe = document.getElementById('heroe-jugador');
      heroe.innerHTML = '';

      const estrellas = totalEstrellasGanadas();
      const nivel = nivelDelJugador(estrellas);

      const sobretitulo = document.createElement('p');
      sobretitulo.className = 'heroe-sobretitulo';
      sobretitulo.textContent = NOMBRE_GUIA + ' y la Inteligencia Artificial';

      const fila = document.createElement('div');
      fila.className = 'heroe-fila';
      const avatar = document.createElement('span');
      avatar.className = 'avatar-perfil';
      avatar.setAttribute('aria-hidden', 'true');
      avatar.innerHTML = avatarSvg(estadoJuego.avatar);
      const bloque = document.createElement('div');
      const titulo = document.createElement('h1');
      titulo.id = 'titulo-mapa';
      titulo.tabIndex = -1;
      titulo.className = 'heroe-saludo';
      titulo.textContent = 'Hola, ' + estadoJuego.nombre;
      const insignia = document.createElement('span');
      insignia.className = 'insignia-nivel';
      insignia.textContent = 'Nivel ' + (nivel.indice + 1) + ': ' + nivel.actual.nombre;
      bloque.appendChild(titulo);
      bloque.appendChild(insignia);
      const rachaActual = rachaDeDias(estadoJuego);
      if (rachaActual > 0) {
        const insigniaRacha = document.createElement('span');
        insigniaRacha.className = 'insignia-nivel insignia-racha';
        insigniaRacha.textContent = '🔥 Racha: ' + rachaActual + (rachaActual === 1 ? ' día' : ' días');
        bloque.appendChild(insigniaRacha);
      }
      fila.appendChild(avatar);
      fila.appendChild(bloque);

      const porcentaje = Math.round(nivel.progreso * 100);
      const zonaXp = document.createElement('div');
      const barra = document.createElement('div');
      barra.className = 'barra-xp';
      barra.setAttribute('role', 'progressbar');
      barra.setAttribute('aria-label', 'Progreso hacia el siguiente nivel');
      barra.setAttribute('aria-valuemin', '0');
      barra.setAttribute('aria-valuemax', '100');
      barra.setAttribute('aria-valuenow', String(porcentaje));
      const relleno = document.createElement('div');
      relleno.className = 'relleno-xp';
      relleno.style.width = porcentaje + '%';
      barra.appendChild(relleno);
      const textoXp = document.createElement('p');
      textoXp.className = 'heroe-texto-xp';
      textoXp.textContent = nivel.siguiente
        ? (nivel.siguiente.minimo - estrellas === 1 ? 'Te falta 1 estrella' : 'Te faltan ' + (nivel.siguiente.minimo - estrellas) + ' estrellas') + ' para ser ' + nivel.siguiente.nombre + '.'
        : 'Nivel máximo alcanzado. Eres un mito.';
      zonaXp.appendChild(barra);
      zonaXp.appendChild(textoXp);

      const acciones = document.createElement('div');
      acciones.className = 'heroe-acciones';
      const pendiente = siguientePasoPendiente();
      if (pendiente) {
        let botonContinuar = document.createElement('button');
        botonContinuar.type = 'button';
        botonContinuar.className = 'boton boton-primario boton-ancho';
        if (pendiente.tipo === 'mision') {
          botonContinuar.textContent = 'Continuar: misión ' + pendiente.mision.numero;
          botonContinuar.setAttribute('data-accion', 'ir-mision');
          botonContinuar.setAttribute('data-numero', String(pendiente.mision.numero));
        } else if (pendiente.tipo === 'espera') {
          // El examen de hoy ya está hecho: no hay botón, solo un aviso de que se puede volver mañana
          botonContinuar = null;
          const aviso = document.createElement('p');
          aviso.className = 'heroe-texto-xp';
          aviso.textContent = 'Examen del bloque ' + pendiente.etapa + ': hoy ya lo has hecho. Vuelve mañana.';
          acciones.appendChild(aviso);
        } else {
          botonContinuar.textContent = 'Continuar: examen del bloque ' + pendiente.etapa;
          botonContinuar.setAttribute('data-accion', 'ir-examen');
          botonContinuar.setAttribute('data-etapa', String(pendiente.etapa));
        }
        if (botonContinuar) { acciones.appendChild(botonContinuar); }
      }
      const secundarias = document.createElement('div');
      secundarias.className = 'heroe-secundarias';
      const hayAvatarNuevo = (nivel.indice + 1) > (estadoJuego.nivelAvatarVisto || 1);
      [['Mi avatar', 'abrir-avatar'], ['Glosario', 'abrir-glosario'], ['Ajustes', 'abrir-ajustes'], ['Compartir', 'abrir-compartir'], ['Cambiar de usuario', 'ir-perfiles']].forEach(function (par) {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'boton boton-claro';
        boton.textContent = par[0];
        boton.setAttribute('data-accion', par[1]);
        if (par[1] === 'abrir-avatar' && hayAvatarNuevo) {
          const etiqueta = document.createElement('span');
          etiqueta.className = 'insignia-nuevo';
          etiqueta.textContent = 'Nuevo';
          boton.appendChild(document.createTextNode(' '));
          boton.appendChild(etiqueta);
        }
        secundarias.appendChild(boton);
      });
      acciones.appendChild(secundarias);

      heroe.appendChild(sobretitulo);
      heroe.appendChild(fila);
      heroe.appendChild(zonaXp);
      heroe.appendChild(acciones);
    }

    // Dibuja el mapa: héroe, zona «Hoy» y las etapas con sus misiones
    // Las etapas 5 en adelante (agentes y academias) van plegadas en un solo grupo para que el mapa no sea larguísimo.
    // null = lo decide el mapa (se abre si ya hay progreso en esas etapas); true o false = lo ha decidido la persona al pulsar el título del grupo.
    let abiertoGrupoEtapas = null;
    const PRIMERA_ETAPA_DEL_GRUPO = 5;

    function pintarMapa() {
      pintarHeroe();
      pintarZonaHoy();

      const contenedor = document.getElementById('lista-etapas');
      contenedor.innerHTML = '';

      const grupo = document.createElement('details');
      grupo.className = 'grupo-etapas';
      grupo.id = 'grupo-academias';
      const tituloGrupo = document.createElement('summary');
      const cuerpoGrupo = document.createElement('div');
      cuerpoGrupo.className = 'grupo-etapas-cuerpo';
      grupo.appendChild(tituloGrupo);
      grupo.appendChild(cuerpoGrupo);
      let etapasDelGrupo = 0;
      let superadasDelGrupo = 0;
      let conProgresoEnElGrupo = false;
      // La misión recomendada puede estar dentro de «Más caminos»: en ese caso el grupo se abre para que se vea
      const pasoRecomendado = siguientePasoPendiente();
      const recomendadaEnElGrupo = Boolean(pasoRecomendado && pasoRecomendado.tipo === 'mision' && listaEtapas.some(function (e) {
        return e.numero >= PRIMERA_ETAPA_DEL_GRUPO && e.misiones.indexOf(pasoRecomendado.mision.numero) >= 0;
      }));

      listaEtapas.forEach(function (etapa) {
        const desbloqueada = etapaDesbloqueada(etapa.numero);
        const hechas = etapa.misiones.filter(function (numero) { return estadoJuego.completadas[numero - 1]; }).length;

        const bloque = document.createElement('section');
        bloque.className = 'etapa etapa-' + etapa.numero + (desbloqueada ? '' : ' etapa-bloqueada');
        bloque.setAttribute('aria-labelledby', 'titulo-etapa-' + etapa.numero);

        // Cabecera de la etapa: número grande, nombre, resumen y misiones hechas
        const cabecera = document.createElement('header');
        cabecera.className = 'etapa-cabecera';
        const numero = document.createElement('span');
        numero.className = 'etapa-numero';
        numero.setAttribute('aria-hidden', 'true');
        numero.textContent = String(etapa.numero).padStart(2, '0');
        const bloqueTitulos = document.createElement('div');
        bloqueTitulos.className = 'etapa-titulos';
        const titulo = document.createElement('h2');
        titulo.className = 'subtitulo-grupo';
        titulo.id = 'titulo-etapa-' + etapa.numero;
        const prefijo = document.createElement('span');
        prefijo.className = 'oculto-visualmente';
        prefijo.textContent = 'Etapa ' + etapa.numero + ': ';
        titulo.appendChild(prefijo);
        titulo.appendChild(document.createTextNode(etapa.nombre.split(': ')[1] || etapa.nombre));
        const resumen = document.createElement('p');
        resumen.className = 'etapa-resumen';
        resumen.textContent = etapa.resumen;
        bloqueTitulos.appendChild(titulo);
        bloqueTitulos.appendChild(resumen);
        const contador = document.createElement('span');
        contador.className = 'etapa-contador';
        contador.textContent = desbloqueada ? hechas + '/' + etapa.misiones.length : '🔒';
        contador.setAttribute('aria-label', desbloqueada ? hechas + ' de ' + etapa.misiones.length + ' misiones hechas' : 'Etapa bloqueada');
        cabecera.appendChild(numero);
        cabecera.appendChild(bloqueTitulos);
        cabecera.appendChild(contador);
        bloque.appendChild(cabecera);

        if (!desbloqueada) {
          const aviso = document.createElement('p');
          aviso.className = 'caja-aviso';
          aviso.textContent = etapa.numero <= 4
            ? '🔒 Completa las misiones de la etapa anterior y aprueba su examen para desbloquear esta.'
            : '🔒 Aprueba el examen del bloque 4 para desbloquear esta etapa. No hace falta pasar por las demás.';
          bloque.appendChild(aviso);
        }

        const lista = document.createElement('div');
        lista.className = 'lista-misiones';
        etapa.misiones.forEach(function (numero) {
          lista.appendChild(crearTarjetaMision(listaMisiones[numero - 1], desbloqueada));
        });
        if (desbloqueada) {
          bloque.appendChild(lista);
        } else {
          // En una etapa bloqueada las misiones van plegadas: así el mapa de un perfil nuevo no es larguísimo
          const plegable = document.createElement('details');
          plegable.className = 'misiones-plegadas';
          const verMisiones = document.createElement('summary');
          verMisiones.textContent = 'Ver las ' + etapa.misiones.length + ' misiones de esta etapa';
          plegable.appendChild(verMisiones);
          plegable.appendChild(lista);
          bloque.appendChild(plegable);
        }

        // Al terminar la etapa 1 aparece el aviso del diploma
        if (etapa.numero === 1 && diplomaDisponible()) {
          const aviso = document.createElement('div');
          aviso.className = 'zona-diploma-mapa';
          aviso.innerHTML = '<h3>Etapa 1 superada: tu diploma está listo</h3><p>Y se ha desbloqueado la etapa del instituto.</p>';
          const botonDiploma = document.createElement('button');
          botonDiploma.type = 'button';
          botonDiploma.className = 'boton boton-primario';
          botonDiploma.textContent = 'Ver mi diploma';
          botonDiploma.setAttribute('data-accion', 'ir-diploma');
          aviso.appendChild(botonDiploma);
          bloque.appendChild(aviso);
        }

        // Al final de cada etapa desbloqueada está su examen: hay que aprobarlo para pasar a la siguiente
        if (desbloqueada) { bloque.appendChild(crearTarjetaDeExamen(etapa)); }

        if (etapa.numero >= PRIMERA_ETAPA_DEL_GRUPO) {
          etapasDelGrupo++;
          if (bloqueSuperado(etapa.numero)) { superadasDelGrupo++; }
          if (hechas > 0) { conProgresoEnElGrupo = true; }
          cuerpoGrupo.appendChild(bloque);
        } else {
          contenedor.appendChild(bloque);
        }
      });

      tituloGrupo.textContent = 'Más caminos: ' + etapasDelGrupo + ' etapas para elegir (' + superadasDelGrupo + ' superadas)';
      // Índice para saltar a una etapa del grupo sin recorrerlas todas
      const indiceEtapas = document.createElement('nav');
      indiceEtapas.className = 'indice-etapas';
      indiceEtapas.setAttribute('aria-label', 'Ir a una etapa de «Más caminos»');
      listaEtapas.filter(function (e) { return e.numero >= PRIMERA_ETAPA_DEL_GRUPO; }).forEach(function (e) {
        const enlace = document.createElement('button');
        enlace.type = 'button';
        enlace.className = 'boton boton-claro';
        enlace.textContent = 'Etapa ' + e.numero;
        enlace.addEventListener('click', function () {
          const destino = document.getElementById('titulo-etapa-' + e.numero);
          if (destino) { destino.scrollIntoView({ block: 'start' }); destino.setAttribute('tabindex', '-1'); destino.focus({ preventScroll: true }); }
        });
        indiceEtapas.appendChild(enlace);
      });
      cuerpoGrupo.insertBefore(indiceEtapas, cuerpoGrupo.firstChild);

      // Sin etiquetas por etapa: se refuerza la misión «★ Recomendada» con una nota al abrir «Más caminos» y un botón que lleva hasta ella
      const notaRuta = document.createElement('div');
      notaRuta.className = 'caja-aviso nota-ruta';
      notaRuta.id = 'nota-ruta';
      const textoRuta = document.createElement('p');
      textoRuta.style.margin = '0 0 0.5rem';
      notaRuta.appendChild(textoRuta);
      if (pasoRecomendado && pasoRecomendado.tipo === 'mision') {
        const recomendada = pasoRecomendado.mision;
        const etapaRecomendada = listaEtapas.find(function (e) { return e.misiones.indexOf(recomendada.numero) >= 0; });
        textoRuta.textContent = 'Puedes elegir cualquier etapa. Si dudas, sigue la misión «★ Recomendada»: la ' + recomendada.numero + ', «' + recomendada.titulo + '»' + (etapaRecomendada ? ' (etapa ' + etapaRecomendada.numero + ')' : '') + '.';
        const irARecomendada = document.createElement('button');
        irARecomendada.type = 'button';
        irARecomendada.className = 'boton boton-claro';
        irARecomendada.id = 'boton-ir-recomendada';
        irARecomendada.textContent = 'Ir a la misión recomendada';
        irARecomendada.addEventListener('click', function () {
          if (!grupo.open) { grupo.open = true; abiertoGrupoEtapas = true; }
          const tarjetaRecomendada = document.querySelector('.tarjeta-mision[data-numero-mision="' + recomendada.numero + '"]');
          if (!tarjetaRecomendada) { return; }
          tarjetaRecomendada.scrollIntoView({ block: 'center' });
          const botonTarjeta = tarjetaRecomendada.querySelector('button, a');
          if (botonTarjeta) { botonTarjeta.focus({ preventScroll: true }); }
        });
        notaRuta.appendChild(irARecomendada);
      } else if (pasoRecomendado && pasoRecomendado.tipo === 'examen') {
        textoRuta.textContent = 'Puedes elegir cualquier etapa. Ahora te toca el examen de la etapa ' + pasoRecomendado.etapa + ': hazlo para seguir avanzando.';
      } else if (pasoRecomendado && pasoRecomendado.tipo === 'espera') {
        textoRuta.textContent = 'Puedes elegir cualquier etapa. Hoy ya has hecho el examen de la etapa ' + pasoRecomendado.etapa + ': vuelve mañana.';
      } else {
        textoRuta.textContent = 'Has hecho todo lo que tocaba. Puedes repetir las misiones que quieras para practicar.';
      }
      cuerpoGrupo.insertBefore(notaRuta, cuerpoGrupo.firstChild);
      grupo.open = abiertoGrupoEtapas === null ? conProgresoEnElGrupo : abiertoGrupoEtapas;   // plegado salvo que ya haya progreso: así el mapa del móvil sigue siendo corto
      tituloGrupo.addEventListener('click', function () { abiertoGrupoEtapas = !grupo.open; });
      contenedor.appendChild(grupo);
    }

    // ---------- 4.3 Recursos externos ("Para saber más") ----------

    // Pinta los recursos externos de cada misión (los enlaces de listaRecursos) en los contenedores marcados con data-recursos.
    function pintarRecursos() {
      document.querySelectorAll('[data-recursos]').forEach(function (contenedor) {
        const clave = contenedor.getAttribute('data-recursos');
        const seleccion = listaRecursos.filter(function (recurso) {
          return clave === 'todos' || recurso.misiones.indexOf(Number(clave)) >= 0;
        });

        contenedor.innerHTML = '';
        if (seleccion.length === 0) { contenedor.hidden = true; return; }
        contenedor.hidden = false;

        // En el mapa, el bloque entero va plegado (es muy largo); dentro de una misión se ve siempre
        let destino = contenedor;
        if (clave === 'todos') {
          destino = document.createElement('details');
          destino.className = 'recursos-plegados';
          const resumenRecursos = document.createElement('summary');
          resumenRecursos.textContent = 'Para saber más (con tu docente o tu familia)';
          destino.appendChild(resumenRecursos);
          contenedor.appendChild(destino);
        } else {
          const titulo = document.createElement('h4');
          titulo.textContent = 'Para saber más';
          contenedor.appendChild(titulo);
        }

        const aviso = document.createElement('p');
        aviso.className = 'caja-aviso';
        aviso.textContent = 'Los enlaces se abren en otra pestaña y necesitan internet. Si es para clase, confirma antes con tu docente.';
        destino.appendChild(aviso);

        const lista = document.createElement('ul');
        lista.className = 'lista-recursos';
        seleccion.forEach(function (recurso) {
          const elemento = document.createElement('li');
          elemento.className = 'recurso';

          const enlace = document.createElement('a');
          enlace.href = recurso.url;
          enlace.target = '_blank';
          enlace.rel = 'noopener noreferrer';
          enlace.className = 'enlace-externo';
          if (recurso.aviso) { enlace.setAttribute('data-aviso', recurso.aviso); }
          enlace.textContent = recurso.titulo + ' (se abre en otra pestaña)';

          const etiqueta = document.createElement('span');
          etiqueta.className = 'etiqueta-recurso';
          etiqueta.textContent = recurso.tipo + '. ' + recurso.entidad;

          const descripcion = document.createElement('p');
          descripcion.textContent = recurso.descripcion;

          elemento.appendChild(enlace);
          elemento.appendChild(document.createElement('br'));
          elemento.appendChild(etiqueta);
          elemento.appendChild(descripcion);
          lista.appendChild(elemento);
        });
        destino.appendChild(lista);

        const avisoConexion = document.createElement('p');
        avisoConexion.className = 'aviso-conexion';
        avisoConexion.hidden = true;
        avisoConexion.textContent = 'Ahora mismo no tienes conexión a internet: estos enlaces no funcionarán hasta que vuelva.';
        destino.appendChild(avisoConexion);
      });
      actualizarAvisoConexion();
    }

    // Muestra el aviso de «sin conexión» solo cuando falta internet
    function actualizarAvisoConexion() {
      const sinConexion = (navigator.onLine === false);
      document.querySelectorAll('.aviso-conexion').forEach(function (aviso) { aviso.hidden = !sinConexion; });
    }

