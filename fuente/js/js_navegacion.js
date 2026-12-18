    /* =====================================================================
       NAVEGACIÓN ENTRE VISTAS Y PERFILES
       --------------------------------------------------------------------
       Cambia de pantalla (perfiles, mapa, misión, diploma), pinta listas
       de perfiles y tarjetas de misión, e integra el historial del navegador
       (atrás/adelante) sin recargar la página.
       Depende de: almacen (estadoJuego, perfiles), datos (listaMisiones),
       motores (contenido de misión) y UI del DOM ya presente en la plantilla.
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
        boton.setAttribute('aria-label', textoContenido('cambiar-de-usuario-ahora-juega') + estadoJuego.nombre);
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
        mensaje.textContent = textoContenido('todavia-no-hay-ningun-perfil-en-este');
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
        botonJugar.className = textoContenido('boton-boton-primario');
        botonJugar.textContent = textoContenido('jugar');
        botonJugar.setAttribute('aria-label', textoContenido('jugar-como') + perfil.nombre);
        botonJugar.addEventListener('click', function () { seleccionarPerfil(perfil.id); });

        const botonBorrar = document.createElement('button');
        botonBorrar.type = 'button';
        botonBorrar.className = textoContenido('boton-boton-claro');
        botonBorrar.textContent = textoContenido('borrar');
        botonBorrar.setAttribute('aria-label', textoContenido('borrar-el-perfil-de') + perfil.nombre);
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

    // Marca el campo del nombre como no válido, lo asocia al aviso y le lleva el foco (ACC-06).
    function marcarErrorNombrePerfil(mensaje) {
      const campo = document.getElementById('campo-nuevo-nombre');
      campo.setAttribute('aria-invalid', 'true');
      mostrarAviso('aviso-perfiles', mensaje, false);
      campo.focus();
    }

    // Valida el nombre del perfil (sin apellidos, sin números largos ni correos, sin repetir y respetando el máximo de perfiles) y lo crea.
    function crearPerfilNuevo() {
      const campo = document.getElementById('campo-nuevo-nombre');
      const nombre = campo.value.replace(/\s+/g, ' ').trim();

      if (nombre.length === 0) {
        marcarErrorNombrePerfil(textoContenido('escribe-tu-nombre-o-un-apodo-para'));
        return;
      }
      const motivo = motivoDeNombreNoValido(nombre);
      if (motivo) {
        marcarErrorNombrePerfil(motivo);
        return;
      }
      const repetido = almacen.perfiles.some(function (perfil) {
        return perfil.nombre.toLowerCase() === nombre.toLowerCase();
      });
      if (repetido) {
        marcarErrorNombrePerfil(textoContenido('ya-hay-un-perfil-con-ese-nombre'));
        return;
      }
      if (almacen.perfiles.length >= MAXIMO_PERFILES) {
        mostrarAviso('aviso-perfiles', textoContenido('ya-hay-demasiados-perfiles-en-este-dispositivo'), false);
        return;
      }

      mostrarAviso('aviso-perfiles', textoContenido('guardando'), true);
      const perfil = normalizarPerfil({ nombre: nombre, avatar: avatarElegido });
      almacen.perfiles.push(perfil);
      guardarProgreso();
      campo.value = '';
      // El «Guardando…» queda en el aviso (caso 7) hasta el próximo aviso.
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

    // Confirmación reforzada sin PIN (caso 23): dos avisos seguidos; cancelar en cualquiera no hace nada.
    function confirmacionReforzada(primerAviso, segundoAviso) {
      return window.confirm(primerAviso) && window.confirm(segundoAviso);
    }

    // Pide confirmación reforzada y borra un perfil.
    function borrarPerfil(identificador) {
      const perfil = almacen.perfiles.find(function (candidato) { return candidato.id === identificador; });
      if (!perfil) { return; }
      const confirmado = confirmacionReforzada(
        textoContenido('seguro-que-quieres-borrar-el-perfil-de') + perfil.nombre + textoContenido('se-perderan-sus-estrellas'),
        textoContenido('confirmar-borrar-final'));
      if (!confirmado) { return; }
      almacen.perfiles = almacen.perfiles.filter(function (candidato) { return candidato.id !== identificador; });
      borrarCopiasCorruptas();
      if (estadoJuego && estadoJuego.id === identificador) { estadoJuego = null; }
      guardarProgreso();
      pintarPerfiles();
    }

    // Pide confirmación reforzada y borra todos los perfiles de este dispositivo.
    function borrarTodosLosPerfiles() {
      const confirmado = confirmacionReforzada(
        textoContenido('seguro-que-quieres-borrar-todos-los-perfiles'),
        textoContenido('confirmar-borrar-final'));
      if (!confirmado) { return; }
      almacen.perfiles = [];
      borrarCopiasCorruptas();
      estadoJuego = null;
      guardarProgreso();
      pintarPerfiles();
      mostrarAviso('aviso-herramientas', textoContenido('se-han-borrado-todos-los-perfiles'), true);
    }

    // Descarga todos los perfiles en un archivo, para llevarlos a otro dispositivo.
    // Confirmación reforzada sin PIN (caso 23): cancelar en cualquiera de los dos avisos no descarga nada.
    function exportarPerfiles() {
      const confirmado = confirmacionReforzada(
        textoContenido('confirmar-exportar-perfiles'),
        textoContenido('confirmar-exportar-perfiles-final'));
      if (!confirmado) { return; }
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
      mostrarAviso('aviso-herramientas', textoContenido('copia-guardada-en-tus-descargas-con-el'), true);
    }

    // Lee un archivo de copia y lo une a los perfiles que ya hay (se conservan las mejores estrellas)
    function importarPerfiles(archivo) {
      if (!archivo) { return; }
      if (archivo.size > 1024 * 1024) {
        mostrarAviso('aviso-herramientas', textoContenido('ese-archivo-es-demasiado-grande-para-ser'), false);
        return;
      }
      const lector = new FileReader();
      // Al terminar de leer el archivo de copia, une sus perfiles a los existentes conservando las mejores estrellas.
      lector.onload = function () {
        try {
          const datos = JSON.parse(String(lector.result));
          if (!datos || !Array.isArray(datos.perfiles)) { throw new Error(textoContenido('formato-incorrecto')); }

          let perfilesNuevos = 0;
          let perfilesActualizados = 0;
          datos.perfiles.slice(0, MAXIMO_PERFILES).forEach(function (bruto) {
            const perfil = normalizarPerfil(migrarPerfil41a42(bruto, datos.version));
            if (!perfil) { return; }
            // Un archivo no puede saltarse el escudo de privacidad: el nombre importado pasa por las mismas reglas que al crear un perfil
            perfil.nombre = limpiarNombreImportado(perfil.nombre);
            perfil.nombreDiploma = limpiarNombreDiploma(perfil.nombreDiploma);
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
            textoContenido('copia-cargada') + perfilesNuevos + textoContenido('trozo-perfil-es-nuevo-s-y') + perfilesActualizados + ' actualizado(s).', true);
        } catch (error) {
          mostrarAviso('aviso-herramientas', textoContenido('no-se-ha-podido-leer-ese-archivo'), false);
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

    let retrocesosPorIgnorar = 0;

    // Gestiona el botón «atrás» del navegador: con una ventana o el chat abiertos solo los cierra; si no, vuelve a la pantalla anterior, y solo se sale de la
    // web desde la primera pantalla.
    function alVolverAtras(evento) {
      if (retrocesosPorIgnorar > 0) { retrocesosPorIgnorar--; return; }

      // Con una ventana o el chat abiertos, «atrás» solo los cierra: la persona se queda donde estaba
      if (document.querySelector('dialog[open]') || chatAbierto) {
        document.querySelectorAll('dialog[open]').forEach(function (dialogo) { cerrarDialogo(dialogo.id); });
        cerrarChat(false);
        retrocesosPorIgnorar++;
        try { history.forward(); } catch (error) { retrocesosPorIgnorar--; }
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

    // Guarda perfil y vista para retomarlos tras recargar por idioma (UX3-01).
    function guardarVistaParaIdioma() {
      try {
        sessionStorage.setItem('byte-ia-vista-idioma', JSON.stringify({
          perfil: estadoJuego ? estadoJuego.id : null,
          vista: vistaDelHistorial || 'vista-perfiles'
        }));
      } catch (error) { /* sin almacenamiento de sesión: se empieza en perfiles */ }
    }

    // Restaura perfil y vista guardados al cambiar de idioma; true si lo hizo.
    function restaurarVistaTrasIdioma() {
      let guardado = null;
      try {
        guardado = JSON.parse(sessionStorage.getItem('byte-ia-vista-idioma') || 'null');
        sessionStorage.removeItem('byte-ia-vista-idioma');
      } catch (error) { guardado = null; }
      if (!guardado || !guardado.perfil) { return false; }
      const perfil = almacen.perfiles.find(function (candidato) { return candidato.id === guardado.perfil; });
      if (!perfil) { return false; }
      seleccionarPerfil(perfil.id);
      const vista = guardado.vista || 'vista-mapa';
      if (vista.indexOf('vista-mision-') === 0) { irAMision(Number(vista.replace('vista-mision-', ''))); }
      else if (vista === 'vista-diploma') { irAlDiploma(); }
      else if (vista === 'vista-reto') { irAlReto(); }
      else if (vista === 'vista-rapido') { irAlRapido(); }
      return true;
    }

    // Vuelve a la pantalla de elegir perfil, sin ningún perfil activo.
    function irAPerfiles() {
      estadoJuego = null;
      actualizarAvatarEncabezado();
      reiniciarChat();
      actualizarMarcadores();
      mostrarVista('vista-perfiles');
      decirGuia(frase('bienvenida'), 'contento', { sinGlobo: true });   // sin globo: taparía el aviso de privacidad en móviles de 360 px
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
        teoria.open = Boolean(listaMisiones[numero - 1].teoriaAbierta) || window.matchMedia(textoContenido('min-width-860px')).matches;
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
      const estado = hecha ? textoContenido('hecha')
        : (esRecomendada ? textoContenido('recomendada')
        : '');   // «Nueva» ya no se repite en todas: la siguiente misión lleva «★ Recomendada»
      tarjeta.innerHTML =
        textoContenido('trozo-div-class-mision-fila-div-class-icono-mision')  + svgSeguroContenido(mision.icono) + '</div>' + estado + '</div>' +
        '<h3>Misión ' + mision.numero + '</h3>' +
        textoContenido('trozo-p-class-nombre-mision')  + escaparHtml(mision.titulo) + '</p>' +
        textoContenido('trozo-p-class-resumen-mision')  + escaparHtml(mision.resumen) + '</p>' +
        textoContenido('p-class-estrellas-mision-role-img-aria') + estrellas + ' de ' + ESTRELLAS_POR_MISION + ' estrellas">' +
          textoEstrellas(estrellas) + '</p>';

      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'boton ' + (hecha ? 'boton-claro' : 'boton-primario');
      boton.setAttribute('data-accion', 'ir-mision');
      boton.setAttribute('data-numero', String(mision.numero));
      if (desbloqueada) {
        boton.textContent = hecha ? textoContenido('repetir-mision-2') : textoContenido('empezar-mision');
        // El nombre accesible empieza por lo que se ve y añade qué misión es, para distinguir los botones iguales
        boton.setAttribute('aria-label', (hecha ? textoContenido('repetir-mision') : textoContenido('empezar-mision-2')) + mision.numero + ': ' + mision.titulo);
      } else {
        boton.textContent = textoContenido('boton-bloqueada');
        boton.setAttribute('aria-label', textoContenido('bloqueada-mision') + mision.numero + ', ' + mision.titulo);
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
      sobretitulo.textContent = NOMBRE_GUIA + textoContenido('trozo-y-la-inteligencia-artificial');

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
        insigniaRacha.className = textoContenido('insignia-nivel-insignia-racha');
        insigniaRacha.textContent = 'Racha: ' + rachaActual + (rachaActual === 1 ? ' día' : ' días');
        bloque.appendChild(insigniaRacha);
      }
      fila.appendChild(avatar);
      fila.appendChild(bloque);

      const porcentaje = Math.round(nivel.progreso * 100);
      const zonaExperiencia = document.createElement('div');
      const barra = document.createElement('div');
      barra.className = 'barra-xp';
      barra.setAttribute('role', 'progressbar');
      barra.setAttribute('aria-label', textoContenido('progreso-hacia-el-siguiente-nivel'));
      barra.setAttribute('aria-valuemin', '0');
      barra.setAttribute('aria-valuemax', '100');
      barra.setAttribute('aria-valuenow', String(porcentaje));
      const relleno = document.createElement('div');
      relleno.className = 'relleno-xp';
      relleno.style.width = porcentaje + '%';
      barra.appendChild(relleno);
      const textoExperiencia = document.createElement('p');
      textoExperiencia.className = 'heroe-texto-xp';
      textoExperiencia.textContent = nivel.siguiente
        ? (nivel.siguiente.minimo - estrellas === 1 ? textoContenido('te-falta-1-estrella') : textoContenido('te-faltan') + (nivel.siguiente.minimo - estrellas) + ' estrellas') + textoContenido('trozo-para-ser') + nivel.siguiente.nombre + '.'
        : textoContenido('nivel-maximo-alcanzado-eres-un-mito');
      zonaExperiencia.appendChild(barra);
      zonaExperiencia.appendChild(textoExperiencia);

      const acciones = document.createElement('div');
      acciones.className = 'heroe-acciones';
      const pendiente = siguientePasoPendiente();
      if (pendiente) {
        let botonContinuar = document.createElement('button');
        botonContinuar.type = 'button';
        botonContinuar.className = textoContenido('boton-boton-primario-boton-ancho');
        if (pendiente.tipo === 'mision') {
          botonContinuar.textContent = textoContenido('continuar-mision') + pendiente.mision.numero;
          botonContinuar.setAttribute('data-accion', 'ir-mision');
          botonContinuar.setAttribute('data-numero', String(pendiente.mision.numero));
        } else if (pendiente.tipo === 'espera') {
          // El examen de hoy ya está hecho: no hay botón, solo un aviso de que se puede volver mañana
          botonContinuar = null;
          const aviso = document.createElement('p');
          aviso.className = 'heroe-texto-xp aviso-examen-hoy';
          aviso.textContent = textoContenido('examen-del-bloque') + pendiente.etapa + textoContenido('hoy-ya-lo-has-hecho-vuelve-manana');
          acciones.appendChild(aviso);
        } else {
          botonContinuar.textContent = textoContenido('continuar-examen-del-bloque') + pendiente.etapa;
          botonContinuar.setAttribute('data-accion', 'ir-examen');
          botonContinuar.setAttribute('data-etapa', String(pendiente.etapa));
        }
        if (botonContinuar) { acciones.appendChild(botonContinuar); }
      }
      const secundarias = document.createElement('div');
      secundarias.className = 'heroe-secundarias';
      const hayAvatarNuevo = (nivel.indice + 1) > (estadoJuego.nivelAvatarVisto || 1);
      [[textoContenido('mi-avatar'), 'abrir-avatar'], ['Glosario', 'abrir-glosario'], ['Ajustes', 'abrir-ajustes'], ['Compartir', 'abrir-compartir'], [textoContenido('cambiar-de-usuario'), 'ir-perfiles']].forEach(function (par) {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = textoContenido('boton-boton-claro');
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
      heroe.appendChild(zonaExperiencia);
      heroe.appendChild(acciones);
    }

    // Dibuja el mapa: héroe, zona «Hoy» y las etapas con sus misiones
    // Las etapas 5 en adelante (agentes y academias) van plegadas en un solo grupo para que el mapa no sea larguísimo.
    // null = lo decide el mapa (se abre si ya hay progreso en esas etapas); true o false = lo ha decidido la persona al pulsar el título del grupo.
    let abiertoGrupoEtapas = null;
    const PRIMERA_ETAPA_DEL_GRUPO = 5;

    // Pinta el mapa completo: héroe, zona «Hoy» y la lista de etapas con sus misiones.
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
        bloque.className = textoContenido('etapa-etapa') + etapa.numero + (desbloqueada ? '' : ' etapa-bloqueada');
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
        const contadorVisible = document.createElement('span');
        contadorVisible.setAttribute('aria-hidden', 'true');
        contadorVisible.textContent = desbloqueada ? hechas + '/' + etapa.misiones.length : '🔒';
        const contadorOculto = document.createElement('span');
        contadorOculto.className = 'oculto-visualmente';
        contadorOculto.textContent = desbloqueada ? hechas + ' de ' + etapa.misiones.length + textoContenido('trozo-misiones-hechas') : textoContenido('etapa-bloqueada');
        contador.appendChild(contadorVisible);
        contador.appendChild(contadorOculto);
        cabecera.appendChild(numero);
        cabecera.appendChild(bloqueTitulos);
        cabecera.appendChild(contador);
        bloque.appendChild(cabecera);

        if (!desbloqueada) {
          const aviso = document.createElement('p');
          aviso.className = 'caja-aviso';
          aviso.textContent = etapa.numero <= 4
            ? textoContenido('requisito-etapa-bloqueada') + (etapa.numero - 1) + textoContenido('requisito-etapa-bloqueada-fin')
            : textoContenido('aprueba-el-examen-del-bloque-4-para');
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
          verMisiones.textContent = textoContenido('ver-las') + etapa.misiones.length + textoContenido('trozo-misiones-de-esta-etapa');
          plegable.appendChild(verMisiones);
          plegable.appendChild(lista);
          bloque.appendChild(plegable);
        }

        // Al terminar la etapa 1 aparece el aviso del diploma
        if (etapa.numero === 1 && diplomaDisponible()) {
          const aviso = document.createElement('div');
          aviso.className = 'zona-diploma-mapa';
          aviso.innerHTML = textoContenido('etapa-1-superada-tu-diploma-esta-listo');
          const botonDiploma = document.createElement('button');
          botonDiploma.type = 'button';
          botonDiploma.className = textoContenido('boton-boton-primario');
          botonDiploma.textContent = textoContenido('ver-mi-diploma');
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

      tituloGrupo.textContent = textoContenido('mas-caminos') + etapasDelGrupo + textoContenido('trozo-etapas-para-elegir') + superadasDelGrupo + ' superadas)';
      // Índice para saltar a una etapa del grupo sin recorrerlas todas
      const indiceEtapas = document.createElement('nav');
      indiceEtapas.className = 'indice-etapas';
      indiceEtapas.setAttribute('aria-label', textoContenido('ir-a-una-etapa-de-mas-caminos'));
      listaEtapas.filter(function (e) { return e.numero >= PRIMERA_ETAPA_DEL_GRUPO; }).forEach(function (e) {
        const enlace = document.createElement('button');
        enlace.type = 'button';
        enlace.className = textoContenido('boton-boton-claro');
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
      notaRuta.className = textoContenido('caja-aviso-nota-ruta');
      notaRuta.id = 'nota-ruta';
      const textoRuta = document.createElement('p');
      textoRuta.style.margin = '0 0 0.5rem';
      notaRuta.appendChild(textoRuta);
      if (pasoRecomendado && pasoRecomendado.tipo === 'mision') {
        const recomendada = pasoRecomendado.mision;
        const etapaRecomendada = listaEtapas.find(function (e) { return e.misiones.indexOf(recomendada.numero) >= 0; });
        textoRuta.textContent = textoContenido('puedes-elegir-cualquier-etapa-si-dudas-sigue') + recomendada.numero + ', «' + recomendada.titulo + '»' + (etapaRecomendada ? ' (etapa ' + etapaRecomendada.numero + ')' : '') + '.';
        const irARecomendada = document.createElement('button');
        irARecomendada.type = 'button';
        irARecomendada.className = textoContenido('boton-boton-claro');
        irARecomendada.id = 'boton-ir-recomendada';
        irARecomendada.textContent = textoContenido('ir-a-la-mision-recomendada');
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
        textoRuta.textContent = textoContenido('puedes-elegir-cualquier-etapa-ahora-te-toca') + pasoRecomendado.etapa + textoContenido('hazlo-para-seguir-avanzando');
      } else if (pasoRecomendado && pasoRecomendado.tipo === 'espera') {
        textoRuta.textContent = textoContenido('puedes-elegir-cualquier-etapa-hoy-ya-has') + pasoRecomendado.etapa + textoContenido('vuelve-manana');
      } else {
        textoRuta.textContent = textoContenido('has-hecho-todo-lo-que-tocaba-puedes');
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
          if (clave === 'docente') { return recurso.publico === 'docente'; }
          return recurso.publico !== 'docente' && (clave === 'todos' || recurso.misiones.indexOf(Number(clave)) >= 0);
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
          resumenRecursos.textContent = textoContenido('para-saber-mas-con-tu-docente-o');
          destino.appendChild(resumenRecursos);
          contenedor.appendChild(destino);
        } else if (clave !== 'docente') {
          const titulo = document.createElement('h3');
          titulo.textContent = textoContenido('para-saber-mas');
          contenedor.appendChild(titulo);
        }

        const aviso = document.createElement('p');
        aviso.className = 'caja-aviso';
        aviso.textContent = textoContenido('los-enlaces-se-abren-en-otra-pestana');
        destino.appendChild(aviso);

        const lista = document.createElement('ul');
        lista.className = 'lista-recursos';
        seleccion.forEach(function (recurso) {
          const elemento = document.createElement('li');
          elemento.className = 'recurso';

          const enlace = document.createElement('a');
          enlace.href = recurso.url;
          enlace.target = '_blank';
          enlace.rel = textoContenido('noopener-noreferrer');
          enlace.className = 'enlace-externo';
          if (recurso.aviso) { enlace.setAttribute('data-aviso', recurso.aviso); }
          enlace.textContent = recurso.titulo + textoContenido('trozo-se-abre-en-otra-pestana');

          const etiqueta = document.createElement('span');
          etiqueta.className = 'etiqueta-recurso';
          etiqueta.textContent = (recurso.etiquetaPublico ? recurso.etiquetaPublico + ' · ' : '') + recurso.tipo + '. ' + recurso.entidad;

          const descripcion = document.createElement('p');
          descripcion.textContent = recurso.descripcion;

          elemento.appendChild(enlace);
          elemento.appendChild(document.createElement('br'));
          elemento.appendChild(etiqueta);
          elemento.appendChild(descripcion);
          if (recurso.aviso) {
            const avisoRecurso = document.createElement('p');
            avisoRecurso.className = 'caja-aviso';
            avisoRecurso.textContent = recurso.aviso;
            elemento.appendChild(avisoRecurso);
          }
          lista.appendChild(elemento);
        });
        destino.appendChild(lista);

        const avisoConexion = document.createElement('p');
        avisoConexion.className = 'aviso-conexion';
        avisoConexion.hidden = true;
        avisoConexion.textContent = textoContenido('ahora-mismo-no-tienes-conexion-a-internet');
        destino.appendChild(avisoConexion);
      });
      actualizarAvisoConexion();
    }

    // Muestra el aviso de «sin conexión» solo cuando falta internet
    function actualizarAvisoConexion() {
      const sinConexion = (navigator.onLine === false);
      document.querySelectorAll('.aviso-conexion').forEach(function (aviso) { aviso.hidden = !sinConexion; });
    }

