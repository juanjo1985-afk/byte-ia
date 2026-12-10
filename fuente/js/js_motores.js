    /* =====================================================================
       5. PIEZAS REUTILIZABLES: botones de navegación y panel final
       ===================================================================== */

    // Crea los botones «Volver al mapa», «Ver mi diploma», «Hacer el examen del bloque» (si toca) y «Siguiente misión»
    function crearBotonesDeNavegacion(numeroMision) {
      const fragmento = document.createDocumentFragment();

      const botonMapa = document.createElement('button');
      botonMapa.type = 'button';
      botonMapa.className = 'boton boton-claro';
      botonMapa.textContent = 'Volver al mapa';
      botonMapa.setAttribute('data-accion', 'ir-mapa');
      fragmento.appendChild(botonMapa);

      if (diplomaDisponible()) {
        const botonDiploma = document.createElement('button');
        botonDiploma.type = 'button';
        botonDiploma.className = 'boton boton-primario';
        botonDiploma.textContent = 'Ver mi diploma';
        botonDiploma.setAttribute('data-accion', 'ir-diploma');
        fragmento.appendChild(botonDiploma);
      }

      // Si esta misión cierra su etapa y el examen de la etapa todavía no está aprobado, lo que toca ahora es el examen
      const etapaDeLaMision = listaMisiones[numeroMision - 1].etapa;
      // (si el examen de hoy ya está hecho, no se ofrece: hasta mañana no se puede repetir)
      if (etapaCompletada(etapaDeLaMision) && !examenAprobado(etapaDeLaMision) && (!examenHechoHoy(etapaDeLaMision) || examenEnCursoDeHoy())) {
        const botonExamen = document.createElement('button');
        botonExamen.type = 'button';
        botonExamen.className = 'boton boton-primario';
        botonExamen.textContent = 'Hacer el examen del bloque ' + etapaDeLaMision;
        botonExamen.setAttribute('data-accion', 'ir-examen');
        botonExamen.setAttribute('data-etapa', String(etapaDeLaMision));
        fragmento.appendChild(botonExamen);
      }

      if (numeroMision < TOTAL_MISIONES && misionDesbloqueada(numeroMision + 1)) {
        const botonSiguiente = document.createElement('button');
        botonSiguiente.type = 'button';
        botonSiguiente.className = 'boton ' + (diplomaDisponible() ? 'boton-acento' : 'boton-primario');
        botonSiguiente.textContent = 'Siguiente misión';
        botonSiguiente.setAttribute('data-accion', 'ir-mision');
        botonSiguiente.setAttribute('data-numero', String(numeroMision + 1));
        fragmento.appendChild(botonSiguiente);
      }
      return fragmento;
    }

    // Panel de fin de misión
    function pintarPanelFinal(contenedor, datos) {
      contenedor.innerHTML =
        '<div class="panel-final">' +
          '<div class="estrellas-grandes" role="img" aria-label="' + datos.estrellas + ' de 3 estrellas">' + textoEstrellas(datos.estrellas) + '</div>' +
          '<h3>Misión completada</h3>' +
          '<p>' + (datos.textoResultado || ('Has acertado ' + datos.aciertos + ' de ' + datos.total + ' a la primera.')) + '</p>' +
          '<p>' + datos.mensaje + '</p>' +
          '<div class="fila-botones botones-panel-final" style="justify-content:center;"></div>' +
        '</div>';

      const filaBotones = contenedor.querySelector('.botones-panel-final');

      if (datos.estrellas < ESTRELLAS_POR_MISION) {
        const botonRepetir = document.createElement('button');
        botonRepetir.type = 'button';
        botonRepetir.className = 'boton boton-acento';
        botonRepetir.textContent = 'Repetir para practicar';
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

    // Prueba rápida de las lecciones (dentro de «Quiero saber más»). Se pinta al abrir el desplegable. Es práctica: no da estrellas ni desbloquea nada.
    function pintarMiniPregunta(contenedor) {
      const datos = listaMiniPreguntas[contenedor.getAttribute('data-mini')];
      if (!datos || contenedor.childElementCount > 0) { return; }
      const semilla = (Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0;
      datos.preguntas.forEach(function (pregunta, posicionPregunta) {
        const bloque = document.createElement('div');
        bloque.className = 'mini-bloque';
        const enunciado = document.createElement('p');
        enunciado.className = 'pregunta-juego';
        enunciado.textContent = pregunta.pregunta;
        const grupo = document.createElement('div');
        grupo.className = 'grupo-opciones opciones-4';
        grupo.setAttribute('role', 'group');
        grupo.setAttribute('aria-label', 'Elige una respuesta');
        const mensaje = document.createElement('p');
        mensaje.className = 'retroalimentacion';
        mensaje.setAttribute('role', 'status');
        mensaje.setAttribute('aria-live', 'polite');
        mezclarConSemilla(pregunta.opciones, crearGeneradorAleatorio(semilla + posicionPregunta * 7919)).forEach(function (opcion) {
          const boton = document.createElement('button');
          boton.type = 'button';
          boton.className = 'boton boton-claro mini-opcion';
          boton.setAttribute('data-correcta', opcion.correcta ? 'si' : 'no');
          boton.textContent = opcion.texto;
          boton.addEventListener('click', function () {
            if (opcion.correcta) {
              grupo.querySelectorAll('button').forEach(function (otro) { otro.disabled = true; });
              boton.classList.add('acierto');
              mensaje.className = 'retroalimentacion retroalimentacion-bien';
              mensaje.textContent = 'Correcto. ' + pregunta.explicacion;
            } else {
              boton.disabled = true;
              boton.classList.add('fallo');
              mensaje.className = 'retroalimentacion retroalimentacion-mal';
              mensaje.textContent = 'Casi. ' + opcion.comentario + ' Prueba con otra opción.';
            }
          });
          grupo.appendChild(boton);
        });
        bloque.appendChild(enunciado);
        bloque.appendChild(grupo);
        bloque.appendChild(mensaje);
        contenedor.appendChild(bloque);
      });
    }
    document.addEventListener('toggle', function (evento) {
      const desplegable = evento.target;
      if (desplegable && desplegable.matches && desplegable.matches('details.quiero-saber-mas') && desplegable.open) {
        desplegable.querySelectorAll('.mini-pregunta').forEach(pintarMiniPregunta);
        desplegable.querySelectorAll('.reto-aplicado').forEach(pintarRetoAplicado);
      }
    }, true);

    // Reto aplicado opcional (dentro de «Quiero saber más»): se escribe un texto y se revisa con una lista. La web no lee lo que escribes (la revisión la haces tú), no da estrellas y no se guarda.
    function pintarRetoAplicado(contenedor) {
      const datos = listaRetosAplicados[contenedor.getAttribute('data-reto')];
      if (!datos || contenedor.childElementCount > 0) { return; }
      const identificador = 'reto-' + contenedor.getAttribute('data-reto');
      const enunciado = document.createElement('p');
      enunciado.textContent = datos.enunciado;
      const etiqueta = document.createElement('label');
      etiqueta.setAttribute('for', identificador + '-texto');
      etiqueta.textContent = 'Tu texto (no se guarda ni sale de tu dispositivo):';
      const texto = document.createElement('textarea');
      texto.id = identificador + '-texto';
      texto.rows = 5;
      texto.maxLength = 700;
      texto.placeholder = datos.ayuda || '';
      const aviso = document.createElement('p');
      aviso.className = 'nota-reto';
      aviso.textContent = 'La web no lee lo que escribes: la revisión la haces tú con esta lista.';
      const grupo = document.createElement('fieldset');
      const leyenda = document.createElement('legend');
      leyenda.textContent = 'Revisa tu texto: marca lo que has hecho';
      grupo.appendChild(leyenda);
      const casillas = datos.criterios.map(function (criterio) {
        const fila = document.createElement('label');
        fila.className = 'fila-criterio';
        const casilla = document.createElement('input');
        casilla.type = 'checkbox';
        fila.appendChild(casilla);
        fila.appendChild(document.createTextNode(' ' + criterio));
        grupo.appendChild(fila);
        return casilla;
      });
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'boton boton-claro';
      boton.textContent = 'Ver cómo voy';
      const mensaje = document.createElement('p');
      mensaje.className = 'retroalimentacion';
      mensaje.setAttribute('role', 'status');
      mensaje.setAttribute('aria-live', 'polite');
      boton.addEventListener('click', function () {
        if (!texto.value.trim()) {
          mensaje.className = 'retroalimentacion retroalimentacion-mal';
          mensaje.textContent = 'Escribe primero tu texto y luego revisa la lista.';
          return;
        }
        const faltan = datos.criterios.filter(function (criterio, i) { return !casillas[i].checked; });
        if (!faltan.length) {
          mensaje.className = 'retroalimentacion retroalimentacion-bien';
          mensaje.textContent = 'Muy completo. ' + datos.cierre;
        } else {
          mensaje.className = 'retroalimentacion retroalimentacion-mal';
          mensaje.textContent = 'Te falta: ' + faltan.map(function (criterio) { return '«' + criterio + '»'; }).join(' ') + ' Añádelo a tu texto y vuelve a mirarlo. ' + datos.cierre;
        }
      });
      [enunciado, etiqueta, texto, aviso, grupo, boton, mensaje].forEach(function (nodoHijo) { contenedor.appendChild(nodoHijo); });
    }

    // Motor del juego de tarjetas (misiones 1, 4, 5, 8 y 11): muestra una tarjeta cada vez y la persona elige su categoría. Cada misión aporta su
    // configuración (tarjetas, opciones, textos y los ganchos alResponder y alTerminar). Devuelve { reiniciar }.
    function crearJuegoDeTarjetas(configuracion) {
      const contenedor = document.getElementById(configuracion.idContenedor);
      const total = configuracion.tarjetas.length;
      let indice = 0;
      let aciertos = 0;
      let falloEnTarjeta = false;
      let respondida = false;
      // El orden de los botones se baraja en cada tarjeta y en cada intento (con semilla), para que la respuesta no esté siempre en el mismo sitio
      let semillaDeTarjetas = (Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0;

      // Pinta la tarjeta actual con sus botones de opción y la zona extra de la misión.
      function pintarTarjeta() {
        respondida = false;
        falloEnTarjeta = false;
        const tarjeta = configuracion.tarjetas[indice];

        const opcionesBase = tarjeta.opciones || configuracion.opciones;
        const esSemaforo = opcionesBase.some(function (opcion) { return opcion.valor === 'ambar'; });   // el semáforo siempre en el mismo orden: verde, ámbar, rojo
        const opcionesTarjeta = esSemaforo ? opcionesBase : mezclarConSemilla(opcionesBase, crearGeneradorAleatorio(semillaDeTarjetas + indice * 7919));
        let botonesHtml = '';
        opcionesTarjeta.forEach(function (opcion) {
          botonesHtml += '<button type="button" class="boton ' + opcion.clase + '" data-valor="' + opcion.valor + '" data-correcta="' + (opcion.valor === tarjeta.categoria ? 'si' : 'no') + '">' + opcion.texto + '</button>';
        });

        contenedor.innerHTML =
          '<p class="contador-tarjeta">Tarjeta ' + (indice + 1) + ' de ' + total + '</p>' +
          configuracion.pintarZonaExtra(indice, total) +
          '<div class="tarjeta-ejemplo">' +
            '<div class="imagen-tarjeta" aria-hidden="true">' + tarjeta.dibujo + '</div>' +
            '<p class="nombre-tarjeta">' + tarjeta.nombre + '</p>' +
          '</div>' +
          '<div class="grupo-opciones opciones-' + opcionesTarjeta.length + '" role="group" aria-label="Elige una respuesta">' + botonesHtml + '</div>' +
          '<p class="retroalimentacion" role="status" aria-live="polite"></p>' +
          '<div class="zona-siguiente"></div>';

        contenedor.querySelectorAll('[data-valor]').forEach(function (boton) {
          boton.addEventListener('click', function () {
            responder(boton.getAttribute('data-valor'), boton);
          });
        });
      }

      // Comprueba la opción elegida: marca acierto o fallo, da la retroalimentación y muestra el botón para seguir. Solo cuenta como acierto si se acierta a la
      // primera.
      function responder(valorElegido, boton) {
        if (respondida) { return; }
        const tarjeta = configuracion.tarjetas[indice];
        const correcta = (valorElegido === tarjeta.categoria);
        const cuadroMensaje = contenedor.querySelector('.retroalimentacion');

        if (correcta) {
          respondida = true;
          if (!falloEnTarjeta) { aciertos++; }
          boton.classList.add('acierto');
          contenedor.querySelectorAll('[data-valor]').forEach(function (otro) { otro.disabled = true; });
          cuadroMensaje.className = 'retroalimentacion retroalimentacion-bien';
          cuadroMensaje.textContent = tarjeta.explicacion;
          reaccionarARespuesta(true, configuracion.numeroMision);
          mostrarBotonSiguiente();
        } else {
          falloEnTarjeta = true;
          boton.disabled = true;
          boton.classList.add('fallo');
          cuadroMensaje.className = 'retroalimentacion retroalimentacion-mal';
          cuadroMensaje.textContent = 'Casi. ' + ((tarjeta.comentarios && tarjeta.comentarios[valorElegido]) || tarjeta.pista) + ' Prueba con otra opción.';
          reaccionarARespuesta(false, configuracion.numeroMision);
        }

        configuracion.alResponder({
          correcta: correcta,
          valor: valorElegido,
          indice: indice,
          total: total,
          contenedor: contenedor
        });
      }

      // Muestra el botón «Siguiente tarjeta» o, en la última, el de terminar.
      function mostrarBotonSiguiente() {
        const zona = contenedor.querySelector('.zona-siguiente');
        const esUltima = (indice === total - 1);
        const botonSiguiente = document.createElement('button');
        botonSiguiente.type = 'button';
        botonSiguiente.className = 'boton boton-primario';
        botonSiguiente.textContent = esUltima ? 'Terminar misión' : 'Siguiente tarjeta';
        botonSiguiente.addEventListener('click', function () {
          if (esUltima) {
            terminar();
          } else {
            indice++;
            pintarTarjeta();
          }
        });
        zona.appendChild(botonSiguiente);
        botonSiguiente.focus({ preventScroll: false });
      }

      // Termina la partida: si la misión define alTerminar() se lo deja a ella y, si no, calcula las estrellas, completa la misión y muestra el panel final.
      function terminar() {
        if (configuracion.alTerminar) {
          configuracion.alTerminar({ aciertos: aciertos, total: total, contenedor: contenedor, reiniciar: reiniciar });
          return;
        }
        const estrellas = calcularEstrellas(aciertos, total);
        completarMision(configuracion.numeroMision, estrellas);
        pintarPanelFinal(contenedor, {
          numeroMision: configuracion.numeroMision,
          estrellas: estrellas,
          aciertos: aciertos,
          total: total,
          mensaje: configuracion.mensajeFinal,
          alRepetir: reiniciar
        });
      }

      // Vuelve a empezar desde la primera tarjeta con los aciertos a cero.
      function reiniciar() {
        indice = 0;
        aciertos = 0;
        semillaDeTarjetas = (Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0;
        pintarTarjeta();
      }

      return { reiniciar: reiniciar };
    }

    // Barra de aprendizaje que sube de 0 % a 100 % (misiones 1 y 5)
    function crearZonaAprendizaje(etiqueta) {
      return function (indice, total) {
        const porcentaje = Math.round((indice / total) * 100);
        return '<div class="zona-aprendizaje">' +
          '<div class="fila-aprendizaje"><span>' + etiqueta + '</span><span class="texto-aprendizaje">' + porcentaje + ' %</span></div>' +
          '<div class="barra-aprendizaje" role="progressbar" aria-label="' + etiqueta + '" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + porcentaje + '">' +
            '<div class="relleno-aprendizaje" style="width:' + porcentaje + '%"></div>' +
          '</div></div>';
      };
    }

    // Misión 1: llena un poco más la barra de aprendizaje de Byte cada vez que se acierta una tarjeta.
    function actualizarZonaAprendizaje(informacion) {
      if (!informacion.correcta) { return; }
      const porcentaje = Math.round(((informacion.indice + 1) / informacion.total) * 100);
      const relleno = informacion.contenedor.querySelector('.relleno-aprendizaje');
      const texto = informacion.contenedor.querySelector('.texto-aprendizaje');
      relleno.style.width = porcentaje + '%';
      relleno.parentNode.setAttribute('aria-valuenow', String(porcentaje));
      texto.textContent = porcentaje + ' %';
    }

    // Dibujo vectorial (SVG) del semáforo, con 2 o 3 luces según la misión
    function dibujarSemaforo(luces) {
      const colores = { rojo: '#FF5468', ambar: '#FFD23F', verde: '#3DDC97' };
      const alto = 30 + luces.length * 36;
      let circulos = '';
      luces.forEach(function (luz, posicion) {
        circulos += '<circle class="luz-semaforo" data-luz="' + luz + '" cx="42" cy="' + (34 + posicion * 36) + '" r="15" fill="' + colores[luz] + '" opacity="0.25"/>';
      });
      return '<div class="zona-semaforo" aria-hidden="true">' +
        '<svg viewBox="0 0 84 ' + (alto + 20) + '" xmlns="http://www.w3.org/2000/svg" focusable="false">' +
          '<rect x="14" y="4" width="56" height="' + alto + '" rx="16" fill="#0B0E26" stroke="#2D3877" stroke-width="2"/>' +
          circulos +
          '<rect x="36" y="' + (alto + 4) + '" width="12" height="14" fill="#2D3877"/>' +
        '</svg></div>';
    }

    // Misión 4: enciende la luz del semáforo que corresponde a la respuesta.
    function encenderLuzSemaforo(informacion) {
      const luz = informacion.contenedor.querySelector('[data-luz="' + informacion.valor + '"]');
      if (luz) { luz.setAttribute('opacity', '1'); }
    }

    /* =====================================================================
       7. MOTOR 2: RONDAS DE ELECCIÓN (misiones 3, 7, 10, 12 y 14)
       ===================================================================== */

    // Motor de rondas de elección (misiones 3, 7, 10, 12 y 14): en cada ronda hay varias opciones (A, B, C, D) y una es la correcta. Devuelve { reiniciar }.
    function crearJuegoDeElecciones(configuracion) {
      const contenedor = document.getElementById(configuracion.idContenedor);
      const total = configuracion.rondas.length;
      const letras = ['A', 'B', 'C', 'D'];
      let indice = 0;
      let aciertos = 0;
      let respondida = false;
      // Las opciones se barajan en cada intento (con semilla, para que se pueda probar) y la posición de la correcta no se repite siempre
      let semillaDelIntento = (Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0;
      let opcionesBarajadas = [];
      let fallosSeguidos = 0;

      // Pinta la ronda actual con sus opciones.
      function pintar() {
        respondida = false;
        const ronda = configuracion.rondas[indice];
        opcionesBarajadas = mezclarConSemilla(ronda.opciones, crearGeneradorAleatorio(semillaDelIntento + indice * 7919));

        let html = '<p class="contador-tarjeta">' + configuracion.nombreRonda + ' ' + (indice + 1) + ' de ' + total +
          (ronda.titulo ? '. ' + ronda.titulo : '') + '</p>';
        if (ronda.historia) { html += '<p class="situacion-historia">' + ronda.historia + '</p>'; }
        html += '<p class="pregunta-juego">' + (ronda.pregunta || configuracion.pregunta) + '</p>' +
          '<div class="lista-afirmaciones"></div>' +
          '<p class="retroalimentacion" role="status" aria-live="polite"></p>' +
          '<div class="zona-siguiente"></div>';
        contenedor.innerHTML = html;

        const lista = contenedor.querySelector('.lista-afirmaciones');
        opcionesBarajadas.forEach(function (opcion, posicion) {
          const boton = document.createElement('button');
          boton.type = 'button';
          boton.className = 'afirmacion';
          // Solo para las pruebas automáticas: como las opciones se barajan, así se localiza la correcta sin depender de su posición
          boton.setAttribute('data-correcta', opcion.correcta ? 'si' : 'no');
          if (configuracion.etiquetaLetra) {
            const etiqueta = document.createElement('span');
            etiqueta.className = 'etiqueta-letra';
            etiqueta.textContent = configuracion.etiquetaLetra + ' ' + letras[posicion];
            boton.appendChild(etiqueta);
          }
          boton.appendChild(document.createTextNode(opcion.texto));
          boton.addEventListener('click', function () { responder(posicion); });
          lista.appendChild(boton);
        });
      }

      // Comprueba la opción elegida en la ronda, marca acierto o fallo, explica el porqué y muestra el botón para seguir.
      function responder(posicionElegida) {
        if (respondida) { return; }
        respondida = true;

        const ronda = configuracion.rondas[indice];
        const elegida = opcionesBarajadas[posicionElegida];
        const acerto = Boolean(elegida.correcta);
        if (acerto) { aciertos++; }

        contenedor.querySelectorAll('.afirmacion').forEach(function (boton, posicion) {
          boton.disabled = true;
          const estilo = configuracion.estiloOpcion(opcionesBarajadas[posicion]);
          boton.classList.add(estilo.clase);
          if (posicion === posicionElegida) { boton.classList.add('elegida'); }
          const sello = document.createElement('span');
          sello.className = 'sello-afirmacion';
          sello.textContent = estilo.sello;
          boton.appendChild(sello);
        });

        const cuadroMensaje = contenedor.querySelector('.retroalimentacion');
        cuadroMensaje.className = 'retroalimentacion ' + (acerto ? 'retroalimentacion-bien' : 'retroalimentacion-mal');
        cuadroMensaje.textContent = configuracion.mensajeRetro(ronda, elegida, acerto) + (!acerto && elegida.comentario ? ' ' + elegida.comentario : '');
        reaccionarARespuesta(acerto, configuracion.numeroMision);

        // Tras dos fallos seguidos se ofrece una pista (opcional y sin quitar estrellas)
        fallosSeguidos = acerto ? 0 : fallosSeguidos + 1;
        const pistaDeLaMision = (typeof consejosMision !== 'undefined') ? consejosMision[configuracion.numeroMision] : '';
        if (fallosSeguidos >= 2 && pistaDeLaMision) {
          const aviso = document.createElement('p');
          aviso.className = 'caja-aviso pista-ayuda';
          aviso.textContent = 'Equivocarse también ayuda a aprender. Si quieres, pulsa «Ver pista» y te ayudo a pensarlo.';
          const botonPista = document.createElement('button');
          botonPista.type = 'button';
          botonPista.className = 'boton boton-claro';
          botonPista.textContent = 'Ver pista';
          botonPista.addEventListener('click', function () { aviso.textContent = pistaDeLaMision; botonPista.remove(); });
          contenedor.querySelector('.zona-siguiente').appendChild(aviso);
          contenedor.querySelector('.zona-siguiente').appendChild(botonPista);
        }
        const zona = contenedor.querySelector('.zona-siguiente');
        const esUltima = (indice === total - 1);
        const botonSiguiente = document.createElement('button');
        botonSiguiente.type = 'button';
        botonSiguiente.className = 'boton boton-primario';
        botonSiguiente.textContent = esUltima ? 'Terminar misión' : 'Siguiente';
        botonSiguiente.addEventListener('click', function () {
          if (esUltima) {
            terminar();
          } else {
            indice++;
            // Se guarda por dónde va, para poder retomar la actividad si se recarga la página
            registrarActividadEnCurso({ mision: configuracion.numeroMision, indice: indice, aciertos: aciertos, semilla: semillaDelIntento, fallosSeguidos: fallosSeguidos });
            pintar();
          }
        });
        zona.appendChild(botonSiguiente);
        botonSiguiente.focus({ preventScroll: false });
      }

      // Calcula las estrellas según los aciertos, completa la misión y muestra el panel final.
      function terminar() {
        borrarActividadEnCurso();
        const estrellas = calcularEstrellas(aciertos, total);
        completarMision(configuracion.numeroMision, estrellas);
        pintarPanelFinal(contenedor, {
          numeroMision: configuracion.numeroMision,
          estrellas: estrellas,
          aciertos: aciertos,
          total: total,
          mensaje: configuracion.mensajeFinal,
          alRepetir: reiniciar
        });
      }

      // Vuelve a empezar desde la primera ronda con los aciertos a cero.
      function reiniciar(desdeCero) {
        indice = 0;
        aciertos = 0;
        fallosSeguidos = 0;
        semillaDelIntento = (Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0;
        // Si había una actividad a medias de hoy, se retoma donde iba (salvo que se pida empezar de cero, como al pulsar «Repetir»)
        const guardado = desdeCero === true ? null : leerActividadEnCurso(configuracion.numeroMision);
        if (guardado && guardado.indice < total) {
          indice = guardado.indice;
          aciertos = guardado.aciertos;
          fallosSeguidos = guardado.fallosSeguidos;
          semillaDelIntento = guardado.semilla;
        }
        pintar();
      }

      return { reiniciar: reiniciar };
    }

    /* =====================================================================
       8. MOTOR 3: TALLER DE INSTRUCCIONES (misiones 2 y 6)
       ===================================================================== */

    // Motor del taller de instrucciones (misiones 2 y 6): se elige una opción en cada grupo y, al crear, se ve el resultado de esa instrucción. Devuelve {
    // reiniciar }.
    function crearTallerDeInstrucciones(configuracion) {
      const contenedor = document.getElementById(configuracion.idContenedor);
      const numero = configuracion.numeroMision;
      const seleccion = {};
      const combinacionesCreadas = new Set();
      let vistaPrevia, zonaAviso, zonaResultado, zonaNavegacion;

      // Actualiza el texto de la instrucción a medida que se eligen opciones.
      function actualizarVistaPrevia() {
        vistaPrevia.textContent = configuracion.textoInstruccion(seleccion);
      }

      // Crea el resultado con las opciones elegidas (antes comprueba que hay una en cada grupo) y anota la combinación como probada.
      function crear() {
        const completo = configuracion.grupos.every(function (grupo) { return seleccion[grupo.clave]; });
        if (!completo) {
          zonaAviso.className = 'retroalimentacion retroalimentacion-mal';
          zonaAviso.textContent = fraseMision(numero, 'avisoFaltan');
          decirGuia(fraseMision(numero, 'faltan'), 'pensando');
          return;
        }

        combinacionesCreadas.add(configuracion.claveCombinacion(seleccion));
        const estrellas = Math.min(ESTRELLAS_POR_MISION, combinacionesCreadas.size);

        zonaResultado.innerHTML = '';
        configuracion.pintarResultado(seleccion, zonaResultado);

        zonaAviso.className = 'retroalimentacion retroalimentacion-bien';
        zonaAviso.textContent = (estrellas < ESTRELLAS_POR_MISION)
          ? 'Has creado ' + combinacionesCreadas.size + (combinacionesCreadas.size === 1 ? ' combinación distinta' : ' combinaciones distintas') +
            '. Cambia alguna pista y crea otra para ganar más estrellas.'
          : 'Has creado 3 combinaciones distintas. Eres un maestro de los prompts (instrucciones).';

        completarMision(numero, estrellas);

        zonaNavegacion.innerHTML = '';
        zonaNavegacion.appendChild(crearBotonesDeNavegacion(numero));
        zonaNavegacion.hidden = false;
        zonaResultado.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }

      // Borra las elecciones y las combinaciones probadas y vuelve a pintar el taller.
      function reiniciar() {
        Object.keys(seleccion).forEach(function (clave) { delete seleccion[clave]; });
        combinacionesCreadas.clear();
        contenedor.innerHTML = '';

        configuracion.grupos.forEach(function (grupo) {
          const bloque = document.createElement('div');
          bloque.className = 'grupo-seleccion';
          const titulo = document.createElement('h4');
          titulo.textContent = grupo.titulo;
          const fichas = document.createElement('div');
          fichas.className = 'fichas';
          fichas.setAttribute('role', 'group');
          fichas.setAttribute('aria-label', grupo.etiquetaAria);

          grupo.lista.forEach(function (elemento) {
            const ficha = document.createElement('button');
            ficha.type = 'button';
            ficha.className = 'ficha';
            ficha.setAttribute('aria-pressed', 'false');
            ficha.textContent = elemento.etiqueta;
            ficha.addEventListener('click', function () {
              seleccion[grupo.clave] = elemento;
              fichas.querySelectorAll('.ficha').forEach(function (otra) {
                otra.setAttribute('aria-pressed', otra === ficha ? 'true' : 'false');
              });
              actualizarVistaPrevia();
              decirGuia(fraseMision(numero, 'elegida', { pista: elemento.etiqueta }), 'contento');
            });
            fichas.appendChild(ficha);
          });
          bloque.appendChild(titulo);
          bloque.appendChild(fichas);
          contenedor.appendChild(bloque);
        });

        vistaPrevia = document.createElement('p');
        vistaPrevia.className = 'vista-previa-instruccion';
        contenedor.appendChild(vistaPrevia);

        const botonCrear = document.createElement('button');
        botonCrear.type = 'button';
        botonCrear.className = 'boton boton-primario';
        botonCrear.textContent = 'Crear resultado';
        botonCrear.addEventListener('click', crear);
        contenedor.appendChild(botonCrear);

        zonaAviso = document.createElement('p');
        zonaAviso.className = 'retroalimentacion';
        zonaAviso.setAttribute('role', 'status');
        zonaAviso.setAttribute('aria-live', 'polite');
        contenedor.appendChild(zonaAviso);

        zonaResultado = document.createElement('div');
        zonaResultado.setAttribute('aria-live', 'polite');
        contenedor.appendChild(zonaResultado);

        const botonVago = document.createElement('button');
        botonVago.type = 'button';
        botonVago.className = 'enlace-boton';
        botonVago.textContent = configuracion.etiquetaVago;
        botonVago.addEventListener('click', function () {
          zonaResultado.innerHTML = '';
          configuracion.pintarVago(zonaResultado);
          decirGuia(fraseMision(numero, 'vago'), 'sorprendido');
        });
        contenedor.appendChild(botonVago);

        zonaNavegacion = document.createElement('div');
        zonaNavegacion.className = 'fila-botones';
        zonaNavegacion.style.marginTop = '1rem';
        zonaNavegacion.hidden = true;
        contenedor.appendChild(zonaNavegacion);

        actualizarVistaPrevia();
      }

      return { reiniciar: reiniciar };
    }

    // ---------- Resultado del taller de la Misión 2 (primaria): una tarjeta ilustrada ----------
    // Misión 2: dibuja el resultado de la instrucción «personaje + acción + estilo»: una escena en SVG con su descripción.
    function pintarResultadoPersonajes(seleccion, zona) {
      const personaje = seleccion.personaje;
      const accion = seleccion.accion;
      const estilo = seleccion.estilo;
      const etiquetaComic = estilo.id === 'comic' ? '<span class="etiqueta-comic" aria-hidden="true">¡ZAS!</span>' : '';

      zona.innerHTML =
        '<div class="tarjeta-resultado ' + estilo.clase + '">' +
          '<div class="escena" role="img" aria-label="Imagen creada: ' + personaje.texto + ' ' + accion.texto + ', en estilo ' + estilo.texto + '">' +
            etiquetaComic +
            '<span aria-hidden="true">' + personaje.dibujo + '</span>' +
            '<span aria-hidden="true">' + personaje.extra + '</span>' +
            '<span aria-hidden="true">' + accion.dibujo + '</span>' +
          '</div>' +
          '<div class="pie-resultado"><p>' + personaje.texto + ' ' + accion.texto + ', en estilo ' + estilo.texto + '</p></div>' +
          '<div class="explicacion-resultado">' +
            '<h4>¿Cómo ha unido Byte tus tres pistas?</h4>' +
            '<ul>' +
              '<li><strong>Personaje:</strong> ha buscado en sus ejemplos todo lo que sabe de «' + personaje.texto.toLowerCase() + '»: ' + personaje.pista + '.</li>' +
              '<li><strong>Acción:</strong> ha añadido «' + accion.texto + '»: ' + accion.pista + '.</li>' +
              '<li><strong>Estilo:</strong> ha pintado todo con «' + estilo.texto + '»: ' + estilo.pista + '.</li>' +
            '</ul>' +
            '<p>Después ha mezclado las tres pistas en una sola imagen. Si cambias una pista, cambia el resultado.</p>' +
          '</div>' +
        '</div>';
      zona.innerHTML = zona.innerHTML;
    }

    // Misión 2: muestra qué pasa con una instrucción vaga: Byte no sabe qué dibujar.
    function pintarVagoPersonajes(zona) {
      zona.innerHTML =
        '<div class="tarjeta-resultado estilo-vago">' +
          '<div class="escena" role="img" aria-label="Byte no sabe qué dibujar">' +
            '<span aria-hidden="true">❓</span><span aria-hidden="true">🤖</span><span aria-hidden="true">❓</span>' +
          '</div>' +
          '<div class="explicacion-resultado">' +
            '<h4>Con «un dibujo», Byte no sabe qué hacer</h4>' +
            '<p>No sabe qué personaje, qué acción ni qué estilo elegir, así que tendría que adivinar y saldría cualquier cosa, un resultado muy random. Por eso un buen prompt (instrucción) lleva detalles.</p>' +
          '</div>' +
        '</div>';
      zona.innerHTML = zona.innerHTML;
    }

    // ---------- Resultado del taller de la Misión 6 (secundaria): una conversación ----------
    // Misión 6: compone el texto de la instrucción «rol + nivel + formato», con marcas entre corchetes en lo que falta por elegir.
    function textoInstruccionRespuesta(seleccion) {
      return (seleccion.rol ? seleccion.rol.texto : '[rol]') + '. Explícame la fotosíntesis ' +
        (seleccion.nivel ? seleccion.nivel.texto : '[nivel]') + '. ' +
        (seleccion.formato ? seleccion.formato.texto : '[formato]') + '.';
    }

    // Misión 6: construye la explicación de la fotosíntesis según el rol, el nivel y el formato elegidos.
    function construirRespuesta(rol, nivel, formato) {
      const frases = nivel.frases;
      let cuerpo;
      if (formato.id === 'frases') {
        cuerpo = frases.join(' ');
      } else if (formato.id === 'lista') {
        cuerpo = frases.map(function (frase) { return '• ' + frase; }).join('\n');
      } else {
        cuerpo = 'Idea clave: ' + frases[0] + '\nCómo funciona: ' + frases[1] + '\nResultado: ' + frases[2];
      }
      return rol.inicio + '\n\n' + cuerpo + '\n\n' + rol.cierre;
    }

    // Misión 6: pinta la conversación con la instrucción elegida y la respuesta de Byte.
    function pintarResultadoRespuesta(seleccion, zona) {
      const rol = seleccion.rol;
      const nivel = seleccion.nivel;
      const formato = seleccion.formato;

      zona.innerHTML =
        '<div class="conversacion">' +
          '<div class="mensaje-usuario"></div>' +
          '<div class="respuesta-ia"></div>' +
        '</div>' +
        '<div class="explicacion-resultado">' +
          '<h4>¿Qué ha cambiado y por qué?</h4>' +
          '<ul>' +
            '<li><strong>Rol:</strong> ' + rol.pista + '.</li>' +
            '<li><strong>Nivel:</strong> ' + nivel.pista + '.</li>' +
            '<li><strong>Formato:</strong> ' + formato.pista + '.</li>' +
          '</ul>' +
          '<p>El modelo no sabe para quién es la respuesta: lo que no le dices, lo adivina. Y aunque suene bien, hay que comprobarla.</p>' +
        '</div>';
      zona.querySelector('.mensaje-usuario').textContent = textoInstruccionRespuesta(seleccion);
      zona.querySelector('.respuesta-ia').textContent = construirRespuesta(rol, nivel, formato);
    }

    // Misión 6: muestra la respuesta de Byte a una instrucción vaga.
    function pintarVagoRespuesta(zona) {
      zona.innerHTML =
        '<div class="conversacion">' +
          '<div class="mensaje-usuario">Explícame la fotosíntesis.</div>' +
          '<div class="respuesta-ia">La fotosíntesis es un proceso que hacen las plantas con la luz. Es muy importante para la vida en la Tierra.</div>' +
        '</div>' +
        '<div class="explicacion-resultado">' +
          '<h4>Correcta, pero muy genérica</h4>' +
          '<p>Sin rol, nivel ni formato, el modelo no sabe para quién es ni cómo lo quieres, así que da una respuesta de manual. Compárala con las que salen al añadir pistas.</p>' +
        '</div>';
    }

    /* =====================================================================
       9. MOTOR 4: SESGOS (misión 9)
       ===================================================================== */

    let conjuntosProbados = [];
    let intentosPreguntaSesgo = 0;
    let opcionesSesgoFalladas = [];

    // Misión 9 (sesgos): borra los conjuntos probados y los intentos, y vuelve a pintar la actividad.
    function reiniciarMision9() {
      conjuntosProbados = [];
      intentosPreguntaSesgo = 0;
      opcionesSesgoFalladas = [];
      const contenedor = document.getElementById('juego-mision-9');
      contenedor.innerHTML =
        '<p class="nota-laboratorio">Es una simulación: los porcentajes están preparados y no hay ninguna IA real. Sirve para ver cómo cambian los resultados según los datos con los que se entrena.</p>' +
        '<div class="opciones-entrenamiento" id="zona-conjuntos"></div>' +
        '<div id="zona-resultado-sesgo" role="status" aria-live="polite"></div>' +
        '<div id="zona-pregunta-sesgo"></div>';
      pintarBotonesDeConjuntos();
    }

    // Misión 9: pinta los botones de los conjuntos de entrenamiento y marca los ya probados.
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

    // Misión 9: entrena con el conjunto elegido, lo anota como probado y muestra el resultado.
    function entrenarConConjunto(conjunto) {
      if (conjuntosProbados.indexOf(conjunto.id) < 0) { conjuntosProbados.push(conjunto.id); }
      pintarBotonesDeConjuntos();
      pintarResultadoSesgo(conjunto);
      decirGuia(fraseMision(9, 'conjunto-' + conjunto.id), conjunto.id === 'variados' ? 'contento' : 'pensando');
      if (conjuntosProbados.length === listaConjuntosEntrenamiento.length) { pintarPreguntaSesgo(); }
    }

    // Misión 9: pinta, hablante por hablante, si el asistente de voz lo reconoce con el conjunto elegido.
    function pintarResultadoSesgo(conjunto) {
      const zona = document.getElementById('zona-resultado-sesgo');
      let celdas = '';
      let aciertos = 0;

      listaHablantesPrueba.forEach(function (hablante, posicion) {
        const entiende = conjunto.respuestas[posicion];
        if (entiende) { aciertos++; }
        celdas +=
          '<div class="celda-prueba ' + (entiende ? 'acierta' : 'falla') + '">' +
            '<div class="imagen-prueba" aria-hidden="true">' + hablante.dibujo + '</div>' +
            '<span>' + hablante.nombre + '</span>' +
            '<span class="sello-prueba">' + (entiende ? '✅ Entiende la orden' : '❌ No la entiende') + '</span>' +
          '</div>';
      });

      zona.innerHTML =
        '<h4>Resultado: entiende a ' + aciertos + ' de ' + listaHablantesPrueba.length + ' personas</h4>' +
        '<div class="prueba-sesgo">' + celdas + '</div>' +
        '<p class="retroalimentacion ' + (aciertos === listaHablantesPrueba.length ? 'retroalimentacion-bien' : 'retroalimentacion-mal') + '">' +
          conjunto.explicacion + '</p>';
    }

    // Misión 9: pinta la pregunta final sobre qué necesita una IA para tratar bien a todo el mundo.
    function pintarPreguntaSesgo() {
      const zona = document.getElementById('zona-pregunta-sesgo');
      zona.innerHTML =
        '<h4 style="margin-top:1rem;">Pregunta final</h4>' +
        '<p class="pregunta-juego">¿Qué necesita una IA para tratar bien a todo el mundo?</p>' +
        '<div class="lista-afirmaciones" id="opciones-sesgo"></div>' +
        '<p class="retroalimentacion" id="mensaje-sesgo" role="status" aria-live="polite"></p>' +
        '<div class="zona-siguiente" id="zona-terminar-sesgo"></div>';

      const contenedorOpciones = document.getElementById('opciones-sesgo');
      listaOpcionesSesgo.forEach(function (opcion, posicion) {
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'afirmacion';
        boton.setAttribute('data-correcta', opcion.correcta ? 'si' : 'no');   // solo para las pruebas automáticas
        boton.textContent = opcion.texto;
        if (opcionesSesgoFalladas.indexOf(posicion) >= 0) {
          boton.disabled = true;
          boton.classList.add('opcion-mala');
        }
        boton.addEventListener('click', function () { responderPreguntaSesgo(opcion, posicion, boton); });
        contenedorOpciones.appendChild(boton);
      });
    }

    // Misión 9: comprueba la respuesta a la pregunta final; cada intento cuenta para las estrellas.
    function responderPreguntaSesgo(opcion, posicion, boton) {
      intentosPreguntaSesgo++;
      const mensaje = document.getElementById('mensaje-sesgo');

      if (opcion.correcta) {
        document.querySelectorAll('#opciones-sesgo .afirmacion').forEach(function (otro) { otro.disabled = true; });
        boton.classList.add('opcion-buena');
        mensaje.className = 'retroalimentacion retroalimentacion-bien';
        mensaje.textContent = opcion.comentario;
        decirGuia(fraseMision(9, 'acierto'), 'contento');

        const botonTerminar = document.createElement('button');
        botonTerminar.type = 'button';
        botonTerminar.className = 'boton boton-primario';
        botonTerminar.textContent = 'Terminar misión';
        botonTerminar.addEventListener('click', terminarMision9);
        document.getElementById('zona-terminar-sesgo').appendChild(botonTerminar);
        botonTerminar.focus({ preventScroll: false });
      } else {
        opcionesSesgoFalladas.push(posicion);
        boton.disabled = true;
        boton.classList.add('opcion-mala');
        mensaje.className = 'retroalimentacion retroalimentacion-mal';
        mensaje.textContent = opcion.comentario + ' Prueba con otra respuesta.';
        decirGuia(fraseMision(9, 'fallo'), 'pensando');
      }
    }

    // Misión 9: calcula las estrellas según los intentos necesarios, completa la misión y muestra el panel final.
    function terminarMision9() {
      const estrellas = calcularEstrellasPorIntentos(intentosPreguntaSesgo);
      completarMision(9, estrellas);
      pintarPanelFinal(document.getElementById('juego-mision-9'), {
        numeroMision: 9,
        estrellas: estrellas,
        aciertos: 0,
        total: 0,
        textoResultado: 'Has acertado la pregunta final en el intento número ' + intentosPreguntaSesgo + '.',
        mensaje: 'Recuerda: una IA es tan justa como los datos con los que aprende. Datos variados ayudan a que lo sea con todo el mundo.',
        alRepetir: reiniciarMision9
      });
    }

    /* =====================================================================
       10. MAPA DE LAS IA (misión 10): guía con filtros por categoría
       ===================================================================== */

    // Qué se dice al elegir cada vista por edad en la guía de herramientas.
    const TEXTOS_PERMISO_IA = {
      familia: 'Piden 13 años o más y, hasta los 18, permiso de tu familia (o la edad que fije tu país). Habla antes con ellos.',
      adultos: 'Están pensadas para personas adultas: si eres menor, no te crees cuenta.',
      consultar: 'En esta guía no hay una edad clara: consulta sus condiciones con una persona adulta antes de usarlas.'
    };

    // Misión 10: pinta la guía de herramientas de IA, con filtros por categoría y por edad y la fecha de revisión.
    function pintarMapaIA() {
      const zona = document.getElementById('zona-mapa-ia');
      if (!zona) { return; }
      zona.innerHTML = '';

      const aviso = document.createElement('p');
      aviso.className = 'caja-aviso';
      aviso.textContent = 'Guía revisada el ' + FECHA_REVISION_HERRAMIENTAS + '. Las herramientas y sus normas cambian muy rápido: comprueba siempre sus condiciones oficiales. ' +
        'Casi todas piden 13 años o más y permiso de tu familia hasta los 18, y alguna solo admite mayores de edad. No te crees cuentas por tu cuenta: habla antes con tu familia o con tu docente.';
      zona.appendChild(aviso);

      const filtros = document.createElement('div');
      filtros.className = 'fichas filtros-ia';
      filtros.setAttribute('role', 'group');
      filtros.setAttribute('aria-label', 'Categorías de herramientas');
      zona.appendChild(filtros);

      const etiquetaEdad = document.createElement('p');
      etiquetaEdad.textContent = 'O mira qué herramientas puedes usar a tu edad:';
      etiquetaEdad.style.margin = '0.8rem 0 0.3rem';
      zona.appendChild(etiquetaEdad);
      const filtrosEdad = document.createElement('div');
      filtrosEdad.className = 'fichas filtros-ia';
      filtrosEdad.setAttribute('role', 'group');
      filtrosEdad.setAttribute('aria-label', 'Herramientas según tu edad');
      zona.appendChild(filtrosEdad);
      const notaPermiso = document.createElement('p');
      notaPermiso.className = 'caja-aviso';
      notaPermiso.setAttribute('aria-live', 'polite');
      notaPermiso.hidden = true;
      zona.appendChild(notaPermiso);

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

          [['Se usa para: ', herramienta.sirve], ['Ojo con: ', herramienta.ojo], ['Edad y permiso: ', herramienta.edad], ['Comprobación: ', herramienta.comprobacion]].filter(function (par) { return Boolean(par[1]); }).forEach(function (par) {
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

      [['familia', '👪 Con permiso de mi familia'], ['adultos', '🧑 Solo para personas adultas'], ['consultar', '❓ Hay que consultarlo antes']].forEach(function (par) {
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
      nota.textContent = 'Un chatbot (robot de conversación) no sustituye a una persona: para temas personales o emocionales, habla con alguien de confianza.';
      zona.appendChild(nota);

      mostrarCategoria(listaCategoriasIA[0].id);
    }

    /* =====================================================================
       10b. MOTOR 5: CAZA DE ERRORES EN IMÁGENES (misión 13)
       ===================================================================== */

    // Motor de caza de errores en imágenes (misión 13): en cada escena hay que tocar las zonas con fallos propios de una imagen creada con IA. Devuelve {
    // reiniciar }.
    function crearJuegoDeCaza(configuracion) {
      const contenedor = document.getElementById(configuracion.idContenedor);
      const total = configuracion.escenas.length;
      const espacio = 'http://www.w3.org/2000/svg';
      let indice = 0;
      let fallosTotales = 0;
      let encontrados = 0;
      let revisadas = [];

      // Número de zonas con error que tiene la escena actual.
      function erroresDeLaEscena() {
        return configuracion.escenas[indice].zonas.filter(function (zona) { return zona.error; }).length;
      }

      // Actualiza el marcador de errores encontrados y de fallos.
      function actualizarMarcador() {
        contenedor.querySelector('.marcador-caza').textContent =
          'Errores encontrados: ' + encontrados + ' de ' + erroresDeLaEscena() + '. Fallos: ' + fallosTotales + '.';
      }

      // Pinta la escena actual en SVG, con sus zonas pulsables.
      function pintar() {
        encontrados = 0;
        revisadas = [];
        const escena = configuracion.escenas[indice];

        contenedor.innerHTML =
          '<p class="contador-tarjeta">Escena ' + (indice + 1) + ' de ' + total + '. ' + escena.titulo + '</p>' +
          '<p class="pregunta-juego">' + escena.consigna + '</p>' +
          '<div class="zona-escena"></div>' +
          '<p class="marcador-caza" aria-live="polite"></p>' +
          '<p class="retroalimentacion" role="status" aria-live="polite"></p>' +
          '<div class="zona-siguiente"></div>';

        const svg = document.createElementNS(espacio, 'svg');
        svg.setAttribute('viewBox', '0 0 400 260');
        svg.setAttribute('class', 'escena-caza');
        svg.setAttribute('role', 'group');
        svg.setAttribute('aria-label', escena.descripcion);
        svg.innerHTML = escena.dibujo;

        escena.zonas.forEach(function (zona) {
          const grupo = document.createElementNS(espacio, 'g');
          grupo.setAttribute('class', 'zona-caza');
          grupo.setAttribute('role', 'button');
          grupo.setAttribute('tabindex', '0');
          grupo.setAttribute('aria-label', zona.etiqueta);
          grupo.setAttribute('data-error', zona.error ? 'si' : 'no');   // solo para las pruebas automáticas
          grupo.setAttribute('aria-pressed', 'false');
          const circulo = document.createElementNS(espacio, 'circle');
          circulo.setAttribute('cx', String(zona.cx));
          circulo.setAttribute('cy', String(zona.cy));
          circulo.setAttribute('r', String(zona.r));
          circulo.setAttribute('class', 'zona-circulo');
          grupo.appendChild(circulo);
          grupo.addEventListener('click', function () { revisar(zona, grupo); });
          grupo.addEventListener('keydown', function (evento) {
            if (evento.key === 'Enter' || evento.key === ' ') {
              evento.preventDefault();
              revisar(zona, grupo);
            }
          });
          svg.appendChild(grupo);
        });

        contenedor.querySelector('.zona-escena').appendChild(svg);
        actualizarMarcador();
      }

      // Revisa una zona pulsada (cada zona cuenta una sola vez): es un acierto si tiene error y un fallo si no.
      function revisar(zona, grupo) {
        if (revisadas.indexOf(zona.id) >= 0) { return; }
        revisadas.push(zona.id);
        grupo.setAttribute('aria-pressed', 'true');
        const mensaje = contenedor.querySelector('.retroalimentacion');

        if (zona.error) {
          encontrados++;
          grupo.classList.add('zona-acierto');
          mensaje.className = 'retroalimentacion retroalimentacion-bien';
          reaccionarARespuesta(true, configuracion.numeroMision);
        } else {
          fallosTotales++;
          grupo.classList.add('zona-fallo');
          mensaje.className = 'retroalimentacion retroalimentacion-mal';
          reaccionarARespuesta(false, configuracion.numeroMision);
        }
        mensaje.textContent = zona.explicacion;
        actualizarMarcador();
        if (encontrados === erroresDeLaEscena()) { mostrarBotonSiguiente(); }
      }

      // Muestra el botón para pasar a la escena siguiente o para terminar.
      function mostrarBotonSiguiente() {
        const zona = contenedor.querySelector('.zona-siguiente');
        const esUltima = (indice === total - 1);
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'boton boton-primario';
        boton.textContent = esUltima ? 'Terminar misión' : 'Siguiente escena';
        boton.addEventListener('click', function () {
          if (esUltima) {
            terminar();
          } else {
            indice++;
            pintar();
          }
        });
        zona.appendChild(boton);
        boton.focus({ preventScroll: false });
      }

      // Calcula las estrellas según los fallos (3 con uno o ninguno, 2 con hasta cuatro y 1 con más), completa la misión y muestra el panel final.
      function terminar() {
        // 3 estrellas con uno o ningún fallo, 2 con hasta cuatro y 1 con más.
        const estrellas = fallosTotales <= 1 ? 3 : (fallosTotales <= 4 ? 2 : 1);
        completarMision(configuracion.numeroMision, estrellas);
        pintarPanelFinal(contenedor, {
          numeroMision: configuracion.numeroMision,
          estrellas: estrellas,
          aciertos: 0,
          total: 0,
          textoResultado: 'Has encontrado todos los errores con ' + fallosTotales + (fallosTotales === 1 ? ' fallo.' : ' fallos.'),
          mensaje: configuracion.mensajeFinal,
          alRepetir: reiniciar
        });
      }

      // Vuelve a empezar desde la primera escena con los fallos a cero.
      function reiniciar() {
        indice = 0;
        fallosTotales = 0;
        pintar();
      }

      return { reiniciar: reiniciar };
    }

    // Motor de laboratorio (misiones 24, 31, 34 y 36): la persona elige qué probar, ve el resultado de cada prueba (simulado y escrito a mano) y,
    // cuando ha probado al menos «minimoPruebas» opciones distintas, saca una conclusión eligiendo entre varias. Devuelve { reiniciar }.
    // Las estrellas dependen de los intentos que necesita para dar con la conclusión correcta (3, 2 o 1).
    function crearLaboratorio(configuracion) {
      const contenedor = document.getElementById(configuracion.idContenedor);
      let elegida = '';
      let probadas = [];
      let intentosDeConclusion = 0;
      let descartadas = [];
      let concluida = false;

      // Crea un elemento con clase y texto; el texto se pone con textContent, nunca como HTML.
      function nodo(etiqueta, clase, texto) {
        const elemento = document.createElement(etiqueta);
        if (clase) { elemento.className = clase; }
        if (texto !== undefined) { elemento.textContent = texto; }
        return elemento;
      }

      // Dibuja el resultado de una prueba: qué se probó, lo que salió, la medida y, si hay, unas barras de colores.
      function pintarResultado(opcion) {
        const caja = nodo('div', 'resultado-laboratorio');
        caja.appendChild(nodo('p', 'resultado-laboratorio-titulo', 'Has probado: ' + opcion.texto));
        caja.appendChild(nodo('p', '', opcion.resultado.texto));
        caja.appendChild(nodo('p', 'resultado-laboratorio-medida', opcion.resultado.medida));
        if (opcion.resultado.medida) { caja.appendChild(nodo('p', 'resultado-laboratorio-ficticio', 'Cifras ficticias de esta simulación.')); }
        opcion.resultado.barras.forEach(function (barra) {
          const fila = nodo('div', 'barra-laboratorio');
          fila.setAttribute('role', 'img');
          fila.setAttribute('aria-label', barra.etiqueta + ': ' + barra.valor + ' %');
          fila.appendChild(nodo('span', 'barra-laboratorio-etiqueta', barra.etiqueta + ' ' + barra.valor + ' %'));
          const pista = nodo('span', 'barra-laboratorio-pista');
          const relleno = nodo('span', 'barra-laboratorio-relleno');
          relleno.style.width = barra.valor + '%';
          pista.appendChild(relleno);
          fila.appendChild(pista);
          caja.appendChild(fila);
        });
        return caja;
      }

      // Pinta la pantalla entera según lo que se ha hecho hasta ahora.
      function pintar() {
        contenedor.innerHTML = '';
        contenedor.appendChild(nodo('p', 'nota-laboratorio', configuracion.aviso));
        contenedor.appendChild(nodo('p', 'pregunta-juego', configuracion.variable.etiqueta));

        const lista = nodo('div', 'lista-afirmaciones');
        configuracion.variable.opciones.forEach(function (opcion) {
          const boton = nodo('button', 'afirmacion', opcion.texto);
          boton.type = 'button';
          boton.setAttribute('data-lab-opcion', opcion.id);
          boton.setAttribute('aria-pressed', opcion.id === elegida ? 'true' : 'false');
          boton.disabled = concluida;
          boton.addEventListener('click', function () { elegida = opcion.id; pintar(); });
          lista.appendChild(boton);
        });
        contenedor.appendChild(lista);

        const fila = nodo('div', 'fila-botones');
        const probar = nodo('button', 'boton boton-primario', probadas.indexOf(elegida) >= 0 ? 'Ya lo has probado' : 'Probar esto');
        probar.type = 'button';
        probar.setAttribute('data-lab-probar', '');
        probar.disabled = concluida || elegida === '' || probadas.indexOf(elegida) >= 0;
        probar.addEventListener('click', function () { probadas.push(elegida); pintar(); window.requestAnimationFrame(function () { const ultimo = contenedor.querySelector('.resultado-laboratorio:last-of-type'); if (ultimo) { ultimo.scrollIntoView({ behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth', block: 'nearest' }); } }); });
        fila.appendChild(probar);
        contenedor.appendChild(fila);

        const resultados = nodo('div', 'resultados-laboratorio');
        resultados.setAttribute('role', 'region');
        resultados.setAttribute('aria-label', 'Resultados de tus pruebas');
        resultados.setAttribute('aria-live', 'polite');
        probadas.forEach(function (id) {
          resultados.appendChild(pintarResultado(configuracion.variable.opciones.filter(function (o) { return o.id === id; })[0]));
        });
        contenedor.appendChild(resultados);

        if (probadas.length < configuracion.minimoPruebas) {
          contenedor.appendChild(nodo('p', 'nota-laboratorio', 'Prueba ' + (configuracion.minimoPruebas - probadas.length === 1 ? 'una opción más' : (configuracion.minimoPruebas - probadas.length) + ' opciones más') + ' para poder sacar una conclusión.'));
          return;
        }

        contenedor.appendChild(nodo('p', 'pregunta-juego', configuracion.conclusion.pregunta));
        const conclusiones = nodo('div', 'lista-afirmaciones');
        configuracion.conclusion.opciones.forEach(function (opcion, posicion) {
          const boton = nodo('button', 'afirmacion', opcion.texto);
          boton.type = 'button';
          boton.setAttribute('data-lab-conclusion', String(posicion));
          boton.disabled = concluida || descartadas.indexOf(posicion) >= 0;
          boton.addEventListener('click', function () { responderConclusion(posicion); });
          conclusiones.appendChild(boton);
        });
        contenedor.appendChild(conclusiones);
        const mensaje = nodo('p', 'retroalimentacion');
        mensaje.setAttribute('role', 'status');
        mensaje.setAttribute('aria-live', 'polite');
        mensaje.id = 'mensaje-laboratorio-' + configuracion.numeroMision;
        contenedor.appendChild(mensaje);
        contenedor.appendChild(nodo('div', 'zona-siguiente'));
      }

      // Comprueba la conclusión elegida: si es la buena, deja terminar; si no, explica por qué y deja probar otra.
      function responderConclusion(posicion) {
        const opcion = configuracion.conclusion.opciones[posicion];
        const mensaje = contenedor.querySelector('.retroalimentacion');
        mensaje.className = 'retroalimentacion ' + (opcion.correcta ? 'retroalimentacion-bien' : 'retroalimentacion-mal');
        mensaje.textContent = opcion.comentario;
        reaccionarARespuesta(opcion.correcta, configuracion.numeroMision);
        if (opcion.correcta) {
          concluida = true;
          contenedor.querySelectorAll('[data-lab-opcion], [data-lab-probar], [data-lab-conclusion]').forEach(function (boton) { boton.disabled = true; });
          const terminar = nodo('button', 'boton boton-primario', 'Terminar misión');
          terminar.type = 'button';
          terminar.setAttribute('data-lab-terminar', '');
          terminar.addEventListener('click', finalizar);
          contenedor.querySelector('.zona-siguiente').appendChild(terminar);
          terminar.focus({ preventScroll: false });
        } else {
          intentosDeConclusion++;
          descartadas.push(posicion);
          contenedor.querySelectorAll('[data-lab-conclusion]')[posicion].disabled = true;
        }
      }

      // Completa la misión con las estrellas que tocan y muestra el panel final.
      function finalizar() {
        const estrellas = calcularEstrellasPorIntentos(intentosDeConclusion + 1);
        completarMision(configuracion.numeroMision, estrellas);
        pintarPanelFinal(contenedor, {
          numeroMision: configuracion.numeroMision,
          estrellas: estrellas,
          aciertos: 1,
          total: 1,
          textoResultado: 'Has hecho ' + probadas.length + (probadas.length === 1 ? ' prueba' : ' pruebas') + ' y has sacado tu conclusión' + (intentosDeConclusion === 0 ? ' a la primera.' : ' tras ' + (intentosDeConclusion + 1) + ' intentos.'),
          mensaje: configuracion.mensajeFinal,
          alRepetir: reiniciar
        });
      }

      // Vuelve a empezar: sin pruebas hechas ni conclusiones descartadas.
      function reiniciar() {
        elegida = '';
        probadas = [];
        intentosDeConclusion = 0;
        descartadas = [];
        concluida = false;
        pintar();
      }

      return { reiniciar: reiniciar };
    }

    /* =====================================================================
       11. CONSTRUCCIÓN DE LAS VISTAS DE LAS MISIONES Y REGISTRO DE ACTIVIDADES
       ===================================================================== */

    // Crea la pantalla de una misión a partir de sus datos
    function construirVistaMision(mision) {
      const numero = mision.numero;
      const seccion = document.createElement('section');
      seccion.className = 'vista etapa-' + mision.etapa;
      seccion.id = 'vista-mision-' + numero;
      seccion.setAttribute('aria-labelledby', 'titulo-mision-' + numero);
      seccion.hidden = true;

      let figura = '';
      if (mision.imagen) {
        // DOCENTE: coloca en la carpeta «imagenes» el archivo indicado en data-imagen-docente y se mostrará solo.
        figura =
          '<figure class="figura">' +
            '<img src="' + mision.imagen.ruta + '" ' +
              'alt="' + mision.imagen.texto + '" width="640" height="300" loading="lazy" ' +
              'data-imagen-docente="' + mision.imagen.ruta + '">' +
            '<figcaption>' + mision.imagen.leyenda + '</figcaption>' +
          '</figure>';
      }

      // En pantallas pequeñas la teoría empieza plegada, para llegar antes a la actividad
      const abierta = Boolean(mision.teoriaAbierta) || window.matchMedia('(min-width: 860px)').matches;

      seccion.innerHTML =
        '<button type="button" class="boton boton-claro boton-volver" data-accion="ir-mapa">Volver al mapa</button>' +
        '<p class="etiqueta-etapa">' + listaEtapas[mision.etapa - 1].nombre + '</p>' +
        '<h2 id="titulo-mision-' + numero + '" tabindex="-1">Misión ' + numero + ': ' + mision.titulo + '</h2>' +
        '<div class="barra-escucha" data-escucha="' + numero + '" role="group" aria-label="Escuchar la teoría de esta misión"></div>' +
        '<div class="cuadricula-mision">' +
          '<article class="tarjeta-seccion tarjeta-teoria">' +
            '<details class="teoria"' + (abierta ? ' open' : '') + '>' +
              '<summary>' + (mision.etiquetaTeoria || '📖 Teoría en 1 minuto') + '</summary>' +
              '<div class="teoria-contenido">' + mision.explicacion + figura +
                '<p class="enlace-glosario"><button type="button" class="enlace-boton" data-accion="abrir-glosario" data-mision="' + numero + '">📖 ¿Algún término raro? Mira el glosario de esta misión</button></p>' +
                '<aside class="recursos-externos" data-recursos="' + numero + '"></aside>' +
              '</div>' +
            '</details>' +
          '</article>' +
          '<article class="tarjeta-seccion">' +
            '<h3>' + mision.tituloActividad + '</h3>' +
            (mision.introduccionActividad ? '<p>' + mision.introduccionActividad + '</p>' : '') +
            '<div id="juego-mision-' + numero + '"></div>' +
          '</article>' +
        '</div>';
      return seccion;
    }

    // Crea en la página la pantalla de cada una de las misiones.
    function construirVistasDeMision() {
      const zona = document.getElementById('zona-vistas-mision');
      listaMisiones.forEach(function (mision) { zona.appendChild(construirVistaMision(mision)); });
    }

    // Crea las pantallas de las misiones y registra cada actividad. Se vuelve a llamar si cambia el nombre de la guía.
    function registrarActividades() {
      construirVistasDeMision();


      // ---- Misión 1: entrenar a Byte (primaria) ----
      reiniciadoresMision[1] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-1', numeroMision: 1,
        tarjetas: listaTarjetasEntrenamiento, opciones: opcionesEntrenamiento,
        mensajeFinal: 'Byte ha aprendido con un dataset (conjunto de ejemplos) de solo 10 tarjetas. Una IA de verdad aprende con millones.',
        pintarZonaExtra: crearZonaAprendizaje('Barra de Byte (solo es parte del juego)'),
        alResponder: actualizarZonaAprendizaje
      }).reiniciar;

      // ---- Misión 2: taller de personajes (primaria) ----
      reiniciadoresMision[2] = crearTallerDeInstrucciones({
        idContenedor: 'juego-mision-2', numeroMision: 2,
        grupos: [
          { clave: 'personaje', titulo: '1. Personaje', etiquetaAria: 'Elige un personaje', lista: listaPersonajes },
          { clave: 'accion', titulo: '2. Acción', etiquetaAria: 'Elige una acción', lista: listaAcciones },
          { clave: 'estilo', titulo: '3. Estilo', etiquetaAria: 'Elige un estilo', lista: listaEstilos }
        ],
        textoInstruccion: function (seleccion) {
          return 'Tu prompt (instrucción): «' + [
            seleccion.personaje ? seleccion.personaje.texto : '[personaje]',
            seleccion.accion ? seleccion.accion.texto : '[acción]',
            seleccion.estilo ? 'en estilo ' + seleccion.estilo.texto : '[estilo]'
          ].join(' ') + '»';
        },
        claveCombinacion: function (seleccion) { return seleccion.personaje.id + '|' + seleccion.accion.id + '|' + seleccion.estilo.id; },
        pintarResultado: pintarResultadoPersonajes,
        etiquetaVago: '¿Y si solo escribo «un dibujo»?',
        pintarVago: pintarVagoPersonajes,
      }).reiniciar;

      // ---- Misión 3: detector de inventos (primaria) ----
      reiniciadoresMision[3] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-3', numeroMision: 3,
        rondas: listaRondasInvento, nombreRonda: 'Ronda', etiquetaLetra: 'Frase',
        pregunta: '¿Cuál de las cuatro es la alucinación (dato inventado)?',
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-mala', sello: '🚫 Inventada' } : { clase: 'opcion-buena', sello: '✅ Verdadera' };
        },
        mensajeRetro: function (ronda, elegida, acerto) {
          return 'Feedback (retroalimentación): ' + (acerto ? 'Pillada. ' : 'Esta vez te la ha colado. ') + ronda.explicacion;
        },
        mensajeFinal: 'Recuerda: una IA puede equivocarse con total seguridad. Comprueba siempre los datos importantes en otra fuente.'
      }).reiniciar;

      // ---- Misión 4: semáforo de la privacidad (primaria, 2 luces) ----
      reiniciadoresMision[4] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-4', numeroMision: 4,
        tarjetas: listaTarjetasPrivacidadPrimaria, opciones: opcionesPrivacidadPrimaria,
        mensajeFinal: 'Has practicado con el semáforo de la privacidad. Si dudas, pregunta a un adulto antes de compartir.',
        pintarZonaExtra: function () { return dibujarSemaforo(['rojo', 'ambar', 'verde']); },
        alResponder: encenderLuzSemaforo
      }).reiniciar;

      // ---- Misión 5: filtro de spam (secundaria) ----
      reiniciadoresMision[5] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-5', numeroMision: 5,
        tarjetas: listaMensajesSpam, opciones: opcionesSpam,
        mensajeFinal: 'El modelo de Byte ha aprendido con un dataset (conjunto de ejemplos) de solo 9 mensajes. Los filtros reales aprenden con millones.',
        pintarZonaExtra: crearZonaAprendizaje('Barra de Byte (simulación: tus aciertos no cambian ningún modelo real)'),
        alResponder: actualizarZonaAprendizaje
      }).reiniciar;

      // ---- Misión 6: prompts pro (secundaria) ----
      reiniciadoresMision[6] = crearTallerDeInstrucciones({
        idContenedor: 'juego-mision-6', numeroMision: 6,
        grupos: [
          { clave: 'rol', titulo: '1. Rol', etiquetaAria: 'Elige un rol', lista: listaRoles },
          { clave: 'nivel', titulo: '2. Nivel', etiquetaAria: 'Elige un nivel', lista: listaNiveles },
          { clave: 'formato', titulo: '3. Formato', etiquetaAria: 'Elige un formato', lista: listaFormatos }
        ],
        textoInstruccion: function (seleccion) { return 'Prompt (instrucción): «' + textoInstruccionRespuesta(seleccion) + '»'; },
        claveCombinacion: function (seleccion) { return seleccion.rol.id + '|' + seleccion.nivel.id + '|' + seleccion.formato.id; },
        pintarResultado: pintarResultadoRespuesta,
        etiquetaVago: '¿Y si solo escribo «explícame la fotosíntesis»?',
        pintarVago: pintarVagoRespuesta,
      }).reiniciar;

      // ---- Misión 7: bulos y datos inventados (secundaria) ----
      reiniciadoresMision[7] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-7', numeroMision: 7,
        rondas: listaRondasBulos, nombreRonda: 'Ronda', etiquetaLetra: 'Respuesta',
        pregunta: '¿Cuál de las cuatro tiene el error (dato falso o inventado)?',
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-mala', sello: '🚫 Falsa' } : { clase: 'opcion-buena', sello: '✅ Verdadera' };
        },
        mensajeRetro: function (ronda, elegida, acerto) {
          return 'Feedback (retroalimentación): ' + (acerto ? 'Bien pillado. ' : 'Esta vez te la ha colado. ') + ronda.explicacion;
        },
        mensajeFinal: 'Moraleja: que suene convincente no significa que sea verdad. Contrasta siempre con fuentes fiables.'
      }).reiniciar;

      // ---- Misión 8: semáforo de datos (secundaria, 3 luces) ----
      reiniciadoresMision[8] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-8', numeroMision: 8,
        tarjetas: listaTarjetasPrivacidadSecundaria, opciones: opcionesPrivacidadSecundaria,
        mensajeFinal: 'Has practicado a distinguir qué se comparte, qué depende y qué ni de coña. Si dudas, pregunta antes a un adulto.',
        pintarZonaExtra: function () { return dibujarSemaforo(['rojo', 'ambar', 'verde']); },
        alResponder: encenderLuzSemaforo
      }).reiniciar;

      // ---- Misión 9: sesgos (secundaria) ----
      reiniciadoresMision[9] = reiniciarMision9;

      // ---- Misión 10: mapa de las IA (secundaria) ----
      reiniciadoresMision[10] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-10', numeroMision: 10,
        rondas: listaRondasHerramientas, nombreRonda: 'Tarea',
        pregunta: '¿Qué tipo de herramienta usarías?',
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: '✅ Buena elección' } : { clase: 'opcion-mala', sello: '❌ No es la ideal' };
        },
        mensajeRetro: function (ronda, elegida, acerto) {
          return (acerto ? 'Bien elegido. ' : 'No es la más adecuada. ') + ronda.explicacion;
        },
        mensajeFinal: 'Has practicado a elegir el tipo de herramienta para cada tarea. Y recuerda: pregunta siempre antes de crear una cuenta.'
      }).reiniciar;

      // ---- Misión 11: ¿IA o reglas fijas? (secundaria) ----
      reiniciadoresMision[11] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-11', numeroMision: 11,
        tarjetas: listaTarjetasVidaDiaria, opciones: opcionesVidaDiaria,
        mensajeFinal: 'Ahora distingues un programa de reglas fijas de uno que aprende. Fíjate en lo que usas cada día.',
        pintarZonaExtra: function () { return ''; },
        alResponder: function () { /* esta misión no necesita elementos extra */ }
      }).reiniciar;

      // ---- Misión 12: yo decido (secundaria) ----
      reiniciadoresMision[12] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-12', numeroMision: 12,
        rondas: listaSituaciones, nombreRonda: 'Situación',
        pregunta: '¿Qué haces?',
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: '✅ Buena decisión' } : { clase: 'opcion-mala', sello: '⚠️ Mejor no' };
        },
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + ' La mejor decisión era: «' + mejor.texto + '»';
        },
        mensajeFinal: 'Recuerda las tres preguntas: ¿estoy aprendiendo?, ¿protejo mis datos? y ¿he comprobado lo que dice?'
      }).reiniciar;

      // ---- Misión 13: atrapa el ultrafalso (deepfake) (laboratorio) ----
      reiniciadoresMision[13] = crearJuegoDeCaza({
        idContenedor: 'juego-mision-13', numeroMision: 13,
        escenas: listaEscenasUltrafalso,
        mensajeFinal: 'Has practicado a buscar los fallos de las imágenes de IA. Pero recuerda: cada vez fallan menos, así que comprueba siempre el origen.'
      }).reiniciar;

      // ---- Misión 14: duelo de prompts (laboratorio) ----
      reiniciadoresMision[14] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-14', numeroMision: 14,
        rondas: listaRondasDuelo, nombreRonda: 'Duelo', etiquetaLetra: 'Prompt',
        pregunta: '¿Qué prompt (instrucción) daría mejor resultado?',
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: '🏆 Gana' } : { clase: 'opcion-mala', sello: '❌ Se queda corto' };
        },
        mensajeRetro: function (ronda, elegida, acerto) {
          return (acerto ? 'Bien visto. ' : 'Esta vez no. ') + ronda.explicacion;
        },
        mensajeFinal: 'Un buen prompt (instrucción) es concreto: da contexto, pide un formato y pone límites.'
      }).reiniciar;

      // ---- Misión 15: chatbot o agente (agentes) ----
      reiniciadoresMision[15] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-15', numeroMision: 15,
        tarjetas: listaTarjetasAgentes, opciones: opcionesAgentes,
        mensajeFinal: 'Un chatbot responde; un agente planifica, usa herramientas y actúa. Por eso a un agente hay que supervisarlo más.',
        pintarZonaExtra: function () { return ''; },
        alResponder: function () { /* esta misión no necesita elementos extra */ }
      }).reiniciar;

      // ---- Misión 16: permisos y límites (agentes) ----
      reiniciadoresMision[16] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-16', numeroMision: 16,
        rondas: listaSituacionesAgente, nombreRonda: 'Situación',
        pregunta: '¿Qué haces?',
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: '✅ Buena decisión' } : { clase: 'opcion-mala', sello: '⚠️ Mejor no' };
        },
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + ' La mejor decisión era: «' + mejor.texto + '»';
        },
        mensajeFinal: 'Recuerda: mínimo permiso, aprobación humana para lo que es difícil de deshacer, registro y botón de parada. Las personas mantienen el control.'
      }).reiniciar;

      // ---- Misión 17: memoria y equipos de agentes (agentes) ----
      reiniciadoresMision[17] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-17', numeroMision: 17,
        tarjetas: listaTarjetasMemoria, opciones: opcionesMemoria,
        mensajeFinal: 'Un agente puede recordar lo que necesita para la tarea. Contraseñas, fotos y datos de otras personas no se guardan nunca.',
        pintarZonaExtra: function () { return ''; },
        alResponder: function () { /* esta misión no necesita elementos extra */ }
      }).reiniciar;

      // ---- Misión 18: las 4 D (colabora con la IA) ----
      reiniciadoresMision[18] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-18', numeroMision: 18,
        tarjetas: listaTarjetas4D, opciones: opciones4D,
        mensajeFinal: 'Delegación, Descripción, Discernimiento y Diligencia: cuatro hábitos para trabajar con una IA sin dejar de pensar.',
        pintarZonaExtra: function () { return ''; },
        alResponder: function () { /* esta misión no necesita elementos extra */ }
      }).reiniciar;

      // ---- Misión 19: cómo piensa un modelo y dónde falla (colabora con la IA) ----
      reiniciadoresMision[19] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-19', numeroMision: 19,
        rondas: listaSituacionesModelo, nombreRonda: 'Situación',
        pregunta: '¿Qué haces?',
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: '✅ Buena decisión' } : { clase: 'opcion-mala', sello: '⚠️ Mejor no' };
        },
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + ' La mejor decisión era: «' + mejor.texto + '»';
        },
        mensajeFinal: 'Un modelo predice texto: tiene memoria de trabajo limitada, necesita instrucciones claras y hay que verificar lo que importa.'
      }).reiniciar;

      // ---- Misión 20: proyectos, artefactos y skills (colabora con la IA) ----
      reiniciadoresMision[20] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-20', numeroMision: 20,
        tarjetas: listaTarjetasOrganizar, opciones: opcionesOrganizar,
        mensajeFinal: 'Proyecto para el contexto fijo, artefacto para lo que se crea y skill para tus reglas. Y tú sigues revisando el resultado.',
        pintarZonaExtra: function () { return ''; },
        alResponder: function () { /* esta misión no necesita elementos extra */ }
      }).reiniciar;

      // ---- Misión 21: herramientas, recursos y permisos (colabora con la IA) ----
      reiniciadoresMision[21] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-21', numeroMision: 21,
        tarjetas: listaTarjetasConexion, opciones: opcionesConexion,
        mensajeFinal: 'Herramienta es lo que la IA hace, recurso es lo que lee y permiso es lo que tú autorizas. Da solo los permisos necesarios.',
        pintarZonaExtra: function () { return ''; },
        alResponder: function () { /* esta misión no necesita elementos extra */ }
      }).reiniciar;

      // ---- Misión 22: Instrucciones que mejoran paso a paso ----
      reiniciadoresMision[22] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-22', numeroMision: 22,
        tarjetas: listaTarjetasMision22, opciones: opcionesMision22,
        mensajeFinal: 'Tú decides cuándo está listo. La IA propone y tú revisas.',
        pintarZonaExtra: function () { return ''; },
        alResponder: function () { /* esta misión no necesita elementos extra */ }
      }).reiniciar;

      // ---- Misión 23: Flujos con texto, imagen y análisis ----
      reiniciadoresMision[23] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-23', numeroMision: 23,
        tarjetas: listaTarjetasMision23, opciones: opcionesMision23,
        mensajeFinal: 'Un flujo es tan fiable como su paso más débil. Revisa entre paso y paso.',
        pintarZonaExtra: function () { return ''; },
        alResponder: function () { /* esta misión no necesita elementos extra */ }
      }).reiniciar;

      // ---- Misión 24: laboratorio ----
      reiniciadoresMision[24] = crearLaboratorio({
        idContenedor: 'juego-mision-24', numeroMision: 24,
        aviso: laboratorioMision24.aviso, variable: laboratorioMision24.variable,
        minimoPruebas: laboratorioMision24.minimoPruebas, conclusion: laboratorioMision24.conclusion,
        mensajeFinal: 'Un experimento bueno cambia una sola cosa, apunta lo que pasa y saca una conclusión que no exagera.'
      }).reiniciar;

      // ---- Misión 25: Diseñar agentes: objetivos, herramientas y permisos ----
      reiniciadoresMision[25] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-25', numeroMision: 25,
        rondas: listaRondasMision25, nombreRonda: 'Situación',
        pregunta: '¿Qué haces?',
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: '✅ Buena decisión' } : { clase: 'opcion-mala', sello: '⚠️ Mejor no' };
        },
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + ' La mejor decisión era: «' + mejor.texto + '»';
        },
        mensajeFinal: 'Diseñar un agente es decidir también lo que no puede hacer.'
      }).reiniciar;

      // ---- Misión 26: laboratorio ----
      reiniciadoresMision[26] = crearLaboratorio({
        idContenedor: 'juego-mision-26', numeroMision: 26,
        aviso: laboratorioMision26.aviso, variable: laboratorioMision26.variable,
        minimoPruebas: laboratorioMision26.minimoPruebas, conclusion: laboratorioMision26.conclusion,
        mensajeFinal: 'Una IA puede sonar segura y llevar errores. Contrastar con el original y con varias fuentes fiables los saca a la luz.'
      }).reiniciar;

      // ---- Misión 27: Rutas prácticas: público, formato y límites ----
      reiniciadoresMision[27] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-27', numeroMision: 27,
        rondas: listaRondasMision27, nombreRonda: 'Situación',
        pregunta: '¿Qué haces?',
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: '✅ Buena decisión' } : { clase: 'opcion-mala', sello: '⚠️ Mejor no' };
        },
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + ' La mejor decisión era: «' + mejor.texto + '»';
        },
        mensajeFinal: 'Los límites de uso también forman parte de la petición.'
      }).reiniciar;

      // ---- Misión 28: laboratorio ----
      reiniciadoresMision[28] = crearLaboratorio({
        idContenedor: 'juego-mision-28', numeroMision: 28,
        aviso: laboratorioMision28.aviso, variable: laboratorioMision28.variable,
        minimoPruebas: laboratorioMision28.minimoPruebas, conclusion: laboratorioMision28.conclusion,
        mensajeFinal: 'La nube escalable añade o quita capacidad según el uso. Aguanta las avalanchas y evita pagar por equipos parados.'
      }).reiniciar;

      // ---- Misión 29: Rendimiento, seguridad y costes en la nube ----
      reiniciadoresMision[29] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-29', numeroMision: 29,
        rondas: listaRondasMision29, nombreRonda: 'Situación',
        pregunta: '¿Qué haces?',
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: '✅ Buena decisión' } : { clase: 'opcion-mala', sello: '⚠️ Mejor no' };
        },
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + ' La mejor decisión era: «' + mejor.texto + '»';
        },
        mensajeFinal: 'Optimizar no es gastar menos a toda costa: es gastar bien sin perder seguridad.'
      }).reiniciar;

      // ---- Misión 30: laboratorio ----
      reiniciadoresMision[30] = crearLaboratorio({
        idContenedor: 'juego-mision-30', numeroMision: 30,
        aviso: laboratorioMision30.aviso, variable: laboratorioMision30.variable,
        minimoPruebas: laboratorioMision30.minimoPruebas, conclusion: laboratorioMision30.conclusion,
        mensajeFinal: 'En una red neuronal, cada capa detecta patrones sobre lo que ha detectado la anterior. Por eso se llama aprendizaje profundo.'
      }).reiniciar;

      // ---- Misión 31: laboratorio ----
      reiniciadoresMision[31] = crearLaboratorio({
        idContenedor: 'juego-mision-31', numeroMision: 31,
        aviso: laboratorioMision31.aviso, variable: laboratorioMision31.variable,
        minimoPruebas: laboratorioMision31.minimoPruebas, conclusion: laboratorioMision31.conclusion,
        mensajeFinal: 'Una GPU brilla cuando hay muchísimas operaciones iguales que repartir. Para tareas variadas, la CPU es más adecuada.'
      }).reiniciar;

      // ---- Misión 32: Modelos abiertos frente a modelos cerrados ----
      reiniciadoresMision[32] = crearJuegoDeTarjetas({
        idContenedor: 'juego-mision-32', numeroMision: 32,
        tarjetas: listaTarjetasMision32, opciones: opcionesMision32,
        mensajeFinal: 'Que un modelo sea abierto no lo hace seguro ni correcto: revisa su tarjeta y usa solo lo que entiendas, con una persona adulta.',
        pintarZonaExtra: function () { return ''; },
        alResponder: function () { /* esta misión no necesita elementos extra */ }
      }).reiniciar;

      // ---- Misión 33: Transformers y ecosistemas abiertos ----
      reiniciadoresMision[33] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-33', numeroMision: 33,
        rondas: listaRondasMision33, nombreRonda: 'Situación',
        pregunta: '¿Qué haces?',
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: '✅ Buena decisión' } : { clase: 'opcion-mala', sello: '⚠️ Mejor no' };
        },
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + ' La mejor decisión era: «' + mejor.texto + '»';
        },
        mensajeFinal: 'Probar en local protege tus datos, pero conviene revisar qué descargas y de dónde viene.'
      }).reiniciar;

      // ---- Misión 34: laboratorio ----
      reiniciadoresMision[34] = crearLaboratorio({
        idContenedor: 'juego-mision-34', numeroMision: 34,
        aviso: laboratorioMision34.aviso, variable: laboratorioMision34.variable,
        minimoPruebas: laboratorioMision34.minimoPruebas, conclusion: laboratorioMision34.conclusion,
        mensajeFinal: 'Medir con los mismos casos antes y después es lo que te dice de verdad si un cambio mejora algo.'
      }).reiniciar;

      // ---- Misión 35: RAG y sistemas con agentes ----
      reiniciadoresMision[35] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-35', numeroMision: 35,
        rondas: listaRondasMision35, nombreRonda: 'Situación',
        pregunta: '¿Qué haces?',
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: '✅ Buena decisión' } : { clase: 'opcion-mala', sello: '⚠️ Mejor no' };
        },
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + ' La mejor decisión era: «' + mejor.texto + '»';
        },
        mensajeFinal: 'Un sistema RAG es tan bueno como sus documentos: si son malos o viejos, la respuesta también.'
      }).reiniciar;

      // ---- Misión 36: laboratorio ----
      reiniciadoresMision[36] = crearLaboratorio({
        idContenedor: 'juego-mision-36', numeroMision: 36,
        aviso: laboratorioMision36.aviso, variable: laboratorioMision36.variable,
        minimoPruebas: laboratorioMision36.minimoPruebas, conclusion: laboratorioMision36.conclusion,
        mensajeFinal: 'Un modelo aprende de sus datos: si faltan ejemplos de un grupo o hay errores, los resultados lo reflejan.'
      }).reiniciar;

      // ---- Misión 37: Habilidades tecnológicas y criterio humano ----
      reiniciadoresMision[37] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-37', numeroMision: 37,
        rondas: listaRondasMision37, nombreRonda: 'Situación',
        pregunta: '¿Qué haces?',
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: '✅ Buena decisión' } : { clase: 'opcion-mala', sello: '⚠️ Mejor no' };
        },
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + ' La mejor decisión era: «' + mejor.texto + '»';
        },
        mensajeFinal: 'Las personas y organizaciones que diseñan y usan IA deben asumir responsabilidades según su papel y las normas aplicables.'
      }).reiniciar;

      // ---- Misión 38: laboratorio ----
      reiniciadoresMision[38] = crearLaboratorio({
        idContenedor: 'juego-mision-38', numeroMision: 38,
        aviso: laboratorioMision38.aviso, variable: laboratorioMision38.variable,
        minimoPruebas: laboratorioMision38.minimoPruebas, conclusion: laboratorioMision38.conclusion,
        mensajeFinal: 'Un modelo de lenguaje escribe token a token (un token es una palabra, parte de ella o un signo). Puede sonar seguro y fallar: comprueba siempre lo importante.'
      }).reiniciar;

      // ---- Misión 39: laboratorio ----
      reiniciadoresMision[39] = crearLaboratorio({
        idContenedor: 'juego-mision-39', numeroMision: 39,
        aviso: laboratorioMision39.aviso, variable: laboratorioMision39.variable,
        minimoPruebas: laboratorioMision39.minimoPruebas, conclusion: laboratorioMision39.conclusion,
        mensajeFinal: 'Usar la IA gasta recursos. Elegir bien el tamaño y no repetir trabajo inútil es una forma de usarla con criterio.'
      }).reiniciar;

      // ---- Misión 40: Voces e imágenes falsas ----
      reiniciadoresMision[40] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-40', numeroMision: 40,
        rondas: listaRondasMision40, nombreRonda: 'Situación',
        pregunta: '¿Qué haces?',
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: '✅ Buena decisión' } : { clase: 'opcion-mala', sello: '⚠️ Mejor no' };
        },
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + ' La mejor decisión era: «' + mejor.texto + '»';
        },
        mensajeFinal: 'Si algo te mete prisa o te pide dinero o datos, para y comprueba por otro camino antes de hacer nada.'
      }).reiniciar;

      // ---- Misión 41: Cuándo no usar IA ----
      reiniciadoresMision[41] = crearJuegoDeElecciones({
        idContenedor: 'juego-mision-41', numeroMision: 41,
        rondas: listaRondasMision41, nombreRonda: 'Situación',
        pregunta: '¿Qué haces?',
        estiloOpcion: function (opcion) {
          return opcion.correcta ? { clase: 'opcion-buena', sello: '✅ Buena decisión' } : { clase: 'opcion-mala', sello: '⚠️ Mejor no' };
        },
        mensajeRetro: function (ronda, elegida, acerto) {
          const mejor = ronda.opciones.filter(function (opcion) { return opcion.correcta; })[0];
          return acerto ? elegida.comentario : elegida.comentario + ' La mejor decisión era: «' + mejor.texto + '»';
        },
        mensajeFinal: 'La IA es una herramienta. Tú decides cuándo usarla y cuándo no.'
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

