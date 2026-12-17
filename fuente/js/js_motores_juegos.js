    /* =====================================================================
       MOTORES — FÁBRICAS DE JUEGOS REUTILIZABLES
       --------------------------------------------------------------------
       Extraído de js_motores.js para legibilidad.
       Se carga inmediatamente antes de js_motores.js.
       Expone: pintarMiniPregunta, pintarRetoAplicado, crearJuegoDeTarjetas,
       crearJuegoDeElecciones, crearTallerDeInstrucciones, crearJuegoDeCaza,
       crearLaboratorio y ayudas asociadas (semáforo, zonas de aprendizaje…).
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
        grupo.className = textoContenido('grupo-opciones-opciones-4');
        grupo.setAttribute('role', 'group');
        grupo.setAttribute('aria-label', textoContenido('elige-una-respuesta'));
        const mensaje = document.createElement('p');
        mensaje.className = 'retroalimentacion';
        mensaje.setAttribute('role', 'status');
        mensaje.setAttribute('aria-live', 'polite');
        mezclarConSemilla(pregunta.opciones, crearGeneradorAleatorio(semilla + posicionPregunta * 7919)).forEach(function (opcion) {
          const boton = document.createElement('button');
          boton.type = 'button';
          boton.className = textoContenido('boton-boton-claro-mini-opcion');
          boton.textContent = opcion.texto;
          boton.addEventListener('click', function () {
            if (opcion.correcta) {
              grupo.querySelectorAll('button').forEach(function (otro) { otro.disabled = true; });
              boton.classList.add('acierto');
              mensaje.className = textoContenido('retroalimentacion-retroalimentacion-bien');
              mensaje.textContent = 'Correcto. ' + pregunta.explicacion;
            } else {
              boton.disabled = true;
              boton.classList.add('fallo');
              mensaje.className = textoContenido('retroalimentacion-retroalimentacion-mal');
              mensaje.textContent = 'Casi. ' + opcion.comentario + textoContenido('trozo-prueba-con-otra-opcion');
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
      etiqueta.textContent = textoContenido('tu-texto-no-se-guarda-ni-sale');
      const texto = document.createElement('textarea');
      texto.id = identificador + '-texto';
      texto.rows = 5;
      texto.maxLength = 700;
      texto.placeholder = datos.ayuda || '';
      const aviso = document.createElement('p');
      aviso.className = 'nota-reto';
      aviso.textContent = textoContenido('la-web-no-lee-lo-que-escribes');
      const grupo = document.createElement('fieldset');
      const leyenda = document.createElement('legend');
      leyenda.textContent = textoContenido('revisa-tu-texto-marca-lo-que-has');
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
      boton.className = textoContenido('boton-boton-claro');
      boton.textContent = textoContenido('ver-como-voy');
      const mensaje = document.createElement('p');
      mensaje.className = 'retroalimentacion';
      mensaje.setAttribute('role', 'status');
      mensaje.setAttribute('aria-live', 'polite');
      boton.addEventListener('click', function () {
        if (!texto.value.trim()) {
          mensaje.className = textoContenido('retroalimentacion-retroalimentacion-mal');
          mensaje.textContent = textoContenido('escribe-primero-tu-texto-y-luego-revisa');
          return;
        }
        const faltan = datos.criterios.filter(function (criterio, i) { return !casillas[i].checked; });
        if (!faltan.length) {
          mensaje.className = textoContenido('retroalimentacion-retroalimentacion-bien');
          mensaje.textContent = textoContenido('muy-completo') + datos.cierre;
        } else {
          mensaje.className = textoContenido('retroalimentacion-retroalimentacion-mal');
          mensaje.textContent = textoContenido('te-falta') + faltan.map(function (criterio) { return '«' + criterio + '»'; }).join(' ') + textoContenido('trozo-anadelo-a-tu-texto-y-vuelve-a-mirarlo') + datos.cierre;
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
          botonesHtml += textoContenido('button-type-button-class-boton') + escaparHtml(opcion.clase) + textoContenido('data-valor') + escaparHtml(opcion.valor) + textoContenido('trozo-signo') + escaparHtml(opcion.texto) + '</button>';
        });

        contenedor.innerHTML =
          textoContenido('tarjeta') + (indice + 1) + ' de ' + total + '</p>' +
          configuracion.pintarZonaExtra(indice, total) +
          textoContenido('trozo-div-class-tarjeta-ejemplo') +
            textoContenido('trozo-div-class-imagen-tarjeta-aria-hidden-true')  + escaparHtml(tarjeta.dibujo) + '</div>' +
            textoContenido('trozo-p-class-nombre-tarjeta')  + escaparHtml(tarjeta.nombre) + '</p>' +
          '</div>' +
          textoContenido('div-class-grupo-opciones-opciones') + opcionesTarjeta.length + textoContenido('role-group-aria-label-elige-una-respuesta') + botonesHtml + '</div>' +
          textoContenido('trozo-p-class-retroalimentacion-role-status-aria-live') +
          textoContenido('trozo-div-class-zona-siguiente-div');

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
          cuadroMensaje.className = textoContenido('retroalimentacion-retroalimentacion-bien');
          cuadroMensaje.textContent = tarjeta.explicacion;
          reaccionarARespuesta(true, configuracion.numeroMision);
          mostrarBotonSiguiente();
        } else {
          falloEnTarjeta = true;
          boton.disabled = true;
          boton.classList.add('fallo');
          cuadroMensaje.className = textoContenido('retroalimentacion-retroalimentacion-mal');
          cuadroMensaje.textContent = 'Casi. ' + ((tarjeta.comentarios && tarjeta.comentarios[valorElegido]) || tarjeta.pista) + textoContenido('trozo-prueba-con-otra-opcion');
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
        botonSiguiente.className = textoContenido('boton-boton-primario');
        botonSiguiente.textContent = esUltima ? textoContenido('terminar-mision') : textoContenido('siguiente-tarjeta');
        botonSiguiente.addEventListener('click', function () {
          if (esUltima) {
            terminar();
          } else {
            indice++;
            registrarActividadEnCurso({ mision: configuracion.numeroMision, indice: indice, aciertos: aciertos, semilla: semillaDeTarjetas, fallosSeguidos: 0 });
            pintarTarjeta();
          }
        });
        zona.appendChild(botonSiguiente);
        botonSiguiente.focus({ preventScroll: false });
      }

      // Termina la partida: si la misión define alTerminar() se lo deja a ella y, si no, calcula las estrellas, completa la misión y muestra el panel final.
      function terminar() {
        borrarActividadEnCurso();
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

      // Retoma la tarjeta guardada de hoy si la hay (UX3-05: guardar la
      // posición al salir); con desdeCero empieza de nuevo.
      function reiniciar(desdeCero) {
        indice = 0;
        aciertos = 0;
        semillaDeTarjetas = (Date.now() ^ Math.floor(Math.random() * 4294967296)) >>> 0;
        const guardado = desdeCero === true ? null : leerActividadEnCurso(configuracion.numeroMision);
        if (guardado && guardado.indice < total) {
          indice = guardado.indice;
          aciertos = guardado.aciertos;
          semillaDeTarjetas = guardado.semilla;
        }
        pintarTarjeta();
      }

      return { reiniciar: reiniciar };
    }

    // Barra de aprendizaje que sube de 0 % a 100 % (misiones 1 y 5)
    function crearZonaAprendizaje(etiqueta) {
      return function (indice, total) {
        const porcentaje = Math.round((indice / total) * 100);
        return textoContenido('trozo-div-class-zona-aprendizaje') +
          textoContenido('trozo-div-class-fila-aprendizaje-span') + etiqueta + textoContenido('trozo-span-span-class-texto-aprendizaje') + porcentaje + textoContenido('trozo-span-div') +
          textoContenido('div-class-barra-aprendizaje-role-progressbar-aria') + etiqueta + textoContenido('aria-valuemin-0-aria-valuemax-100-aria') + porcentaje + '">' +
            textoContenido('div-class-relleno-aprendizaje-style-width') + porcentaje + '%"></div>' +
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
        circulos += textoContenido('circle-class-luz-semaforo-data-luz') + luz + textoContenido('cx-42-cy') + (34 + posicion * 36) + textoContenido('r-15-fill') + colores[luz] + textoContenido('opacity-0-25');
      });
      return textoContenido('trozo-div-class-zona-semaforo-aria-hidden-true') +
        textoContenido('svg-viewbox-0-0-84') + (alto + 20) + textoContenido('xmlns-http-www-w3-org-2000-svg') +
          textoContenido('rect-x-14-y-4-width-56') + alto + textoContenido('rx-16-fill-0b0e26-stroke-2d3877-stroke') +
          circulos +
          textoContenido('rect-x-36-y') + (alto + 4) + textoContenido('width-12-height-14-fill-2d3877') +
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

        let html = textoContenido('trozo-p-class-contador-tarjeta') + escaparHtml(configuracion.nombreRonda) + ' ' + (indice + 1) + ' de ' + total +
          (ronda.titulo ? '. ' + escaparHtml(ronda.titulo) : '') + '</p>';
        if (ronda.historia) { html += textoContenido('trozo-p-class-situacion-historia')  + escaparHtml(ronda.historia) + '</p>'; }
        html += textoContenido('trozo-p-class-pregunta-juego') + escaparHtml(ronda.pregunta || configuracion.pregunta) + '</p>' +
          textoContenido('trozo-div-class-lista-afirmaciones-div') +
          textoContenido('trozo-p-class-retroalimentacion-role-status-aria-live') +
          textoContenido('trozo-div-class-zona-siguiente-div');
        contenedor.innerHTML = html;

        const lista = contenedor.querySelector('.lista-afirmaciones');
        opcionesBarajadas.forEach(function (opcion, posicion) {
          const boton = document.createElement('button');
          boton.type = 'button';
          boton.className = 'afirmacion';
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
          aviso.className = textoContenido('caja-aviso-pista-ayuda');
          aviso.textContent = textoContenido('equivocarse-tambien-ayuda-a-aprender-si-quieres');
          const botonPista = document.createElement('button');
          botonPista.type = 'button';
          botonPista.className = textoContenido('boton-boton-claro');
          botonPista.textContent = textoContenido('ver-pista');
          botonPista.addEventListener('click', function () { aviso.textContent = pistaDeLaMision; botonPista.remove(); });
          contenedor.querySelector('.zona-siguiente').appendChild(aviso);
          contenedor.querySelector('.zona-siguiente').appendChild(botonPista);
        }
        const zona = contenedor.querySelector('.zona-siguiente');
        const esUltima = (indice === total - 1);
        const botonSiguiente = document.createElement('button');
        botonSiguiente.type = 'button';
        botonSiguiente.className = textoContenido('boton-boton-primario');
        botonSiguiente.textContent = esUltima ? textoContenido('terminar-mision') : 'Siguiente';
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
          zonaAviso.className = textoContenido('retroalimentacion-retroalimentacion-mal');
          zonaAviso.textContent = fraseMision(numero, 'avisoFaltan');
          decirGuia(fraseMision(numero, 'faltan'), 'pensando');
          return;
        }

        combinacionesCreadas.add(configuracion.claveCombinacion(seleccion));
        const estrellas = Math.min(ESTRELLAS_POR_MISION, combinacionesCreadas.size);

        zonaResultado.innerHTML = '';
        configuracion.pintarResultado(seleccion, zonaResultado);

        zonaAviso.className = textoContenido('retroalimentacion-retroalimentacion-bien');
        zonaAviso.textContent = (estrellas < ESTRELLAS_POR_MISION)
          ? textoContenido('has-creado') + combinacionesCreadas.size + (combinacionesCreadas.size === 1 ? textoContenido('trozo-combinacion-distinta') : textoContenido('trozo-combinaciones-distintas')) +
            textoContenido('cambia-alguna-pista-y-crea-otra-para')
          : textoContenido('has-creado-3-combinaciones-distintas-eres-un');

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
          const titulo = document.createElement('h3');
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
        botonCrear.className = textoContenido('boton-boton-primario');
        botonCrear.textContent = textoContenido('crear-resultado');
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
      const etiquetaComic = estilo.id === 'comic' ? textoContenido('zas') : '';

      zona.innerHTML =
        textoContenido('div-class-tarjeta-resultado')  + escaparHtml(estilo.clase) + '">' +
          textoContenido('div-class-escena-role-img-aria-label') + escaparHtml(personaje.texto) + ' ' + escaparHtml(accion.texto) + textoContenido('en-estilo-2') + escaparHtml(estilo.texto) + '">' +
            etiquetaComic +
            textoContenido('trozo-span-aria-hidden-true')  + escaparHtml(personaje.dibujo) + '</span>' +
            textoContenido('trozo-span-aria-hidden-true')  + escaparHtml(personaje.extra) + '</span>' +
            textoContenido('trozo-span-aria-hidden-true')  + escaparHtml(accion.dibujo) + '</span>' +
          '</div>' +
          textoContenido('trozo-div-class-pie-resultado-p') + escaparHtml(personaje.texto) + ' ' + escaparHtml(accion.texto) + textoContenido('en-estilo-2') + escaparHtml(estilo.texto) + '</p></div>' +
          textoContenido('trozo-div-class-explicacion-resultado') +
            textoContenido('como-ha-unido-byte-tus-tres-pistas') +
            '<ul>' +
              textoContenido('personaje-ha-buscado-en-sus-ejemplos-todo') + escaparHtml(personaje.texto).toLowerCase() + '»: ' + escaparHtml(personaje.pista) + '.</li>' +
              textoContenido('accion-ha-anadido') + escaparHtml(accion.texto) + '»: ' + escaparHtml(accion.pista) + '.</li>' +
              textoContenido('estilo-ha-pintado-todo-con') + escaparHtml(estilo.texto) + '»: ' + escaparHtml(estilo.pista) + '.</li>' +
            '</ul>' +
            textoContenido('despues-ha-mezclado-las-tres-pistas-en') +
          '</div>' +
        '</div>';
    }

    // Misión 2: muestra qué pasa con una instrucción vaga: Byte no sabe qué dibujar.
    function pintarVagoPersonajes(zona) {
      zona.innerHTML =
        textoContenido('trozo-div-class-tarjeta-resultado-estilo-vago') +
          textoContenido('trozo-div-class-escena-role-img-aria-label-byte-no-sab') +
            textoContenido('trozo-span-aria-hidden-true-span-span-aria-hidden-true') +
          '</div>' +
          textoContenido('trozo-div-class-explicacion-resultado') +
            textoContenido('con-un-dibujo-byte-no-sabe-que') +
            textoContenido('no-sabe-que-personaje-que-accion-ni') +
          '</div>' +
        '</div>';
    }

    // ---------- Resultado del taller de la Misión 7 (secundaria): una conversación ----------
    // Misión 7: compone el texto de la instrucción «rol + nivel + formato», con marcas entre corchetes en lo que falta por elegir.
    function textoInstruccionRespuesta(seleccion) {
      return (seleccion.rol ? seleccion.rol.texto : '[rol]') + textoContenido('explicame-la-fotosintesis-2') +
        (seleccion.nivel ? seleccion.nivel.texto : '[nivel]') + '. ' +
        (seleccion.formato ? seleccion.formato.texto : '[formato]') + '.';
    }

    // Misión 7: construye la explicación de la fotosíntesis según el rol, el nivel y el formato elegidos.
    function construirRespuesta(rol, nivel, formato) {
      const frases = nivel.frases;
      let cuerpo;
      if (formato.id === 'frases') {
        cuerpo = frases.join(' ');
      } else if (formato.id === 'lista') {
        cuerpo = frases.map(function (frase) { return '• ' + frase; }).join('\n');
      } else {
        cuerpo = textoContenido('idea-clave') + frases[0] + textoContenido('trozo-como-funciona') + frases[1] + '\nResultado: ' + frases[2];
      }
      return rol.inicio + '\n\n' + cuerpo + '\n\n' + rol.cierre;
    }

    // Misión 7: pinta la conversación con la instrucción elegida y la respuesta de Byte.
    function pintarResultadoRespuesta(seleccion, zona) {
      const rol = seleccion.rol;
      const nivel = seleccion.nivel;
      const formato = seleccion.formato;

      zona.innerHTML =
        textoContenido('trozo-div-class-conversacion') +
          textoContenido('trozo-div-class-mensaje-usuario-div') +
          textoContenido('trozo-div-class-respuesta-ia-div') +
        '</div>' +
        textoContenido('trozo-div-class-explicacion-resultado') +
          textoContenido('que-ha-cambiado-y-por-que') +
          '<ul>' +
            textoContenido('rol')  + escaparHtml(rol.pista) + '.</li>' +
            textoContenido('nivel')  + escaparHtml(nivel.pista) + '.</li>' +
            textoContenido('formato')  + escaparHtml(formato.pista) + '.</li>' +
          '</ul>' +
          textoContenido('el-modelo-no-sabe-para-quien-es') +
        '</div>';
      zona.querySelector('.mensaje-usuario').textContent = textoInstruccionRespuesta(seleccion);
      zona.querySelector('.respuesta-ia').textContent = construirRespuesta(rol, nivel, formato);
    }

    // Misión 7: muestra la respuesta de Byte a una instrucción vaga.
    function pintarVagoRespuesta(zona) {
      zona.innerHTML =
        textoContenido('trozo-div-class-conversacion') +
          textoContenido('explicame-la-fotosintesis') +
          textoContenido('la-fotosintesis-es-un-proceso-que-hacen') +
        '</div>' +
        textoContenido('trozo-div-class-explicacion-resultado') +
          textoContenido('correcta-pero-muy-generica') +
          textoContenido('sin-rol-nivel-ni-formato-el-modelo') +
        '</div>';
    }

    /* =====================================================================
       9. MOTOR 4: SESGOS (misión 10)
       ===================================================================== */

    let conjuntosProbados = [];
    let intentosPreguntaSesgo = 0;
    let opcionesSesgoFalladas = [];

    /* =====================================================================
       10b. MOTOR 5: CAZA DE ERRORES EN IMÁGENES (misión 14)
       ===================================================================== */

    // Motor de caza de errores en imágenes (misión 14): en cada escena hay que tocar las zonas con fallos propios de una imagen creada con IA. Devuelve {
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
          textoContenido('errores-encontrados') + encontrados + ' de ' + erroresDeLaEscena() + '. Fallos: ' + fallosTotales + '.';
      }

      // Pinta la escena actual en SVG, con sus zonas pulsables.
      function pintar() {
        encontrados = 0;
        revisadas = [];
        const escena = configuracion.escenas[indice];

        contenedor.innerHTML =
          textoContenido('escena') + (indice + 1) + ' de ' + total + '. '  + escaparHtml(escena.titulo) + '</p>' +
          textoContenido('trozo-p-class-pregunta-juego')  + escaparHtml(escena.consigna) + '</p>' +
          textoContenido('trozo-div-class-zona-escena-div') +
          textoContenido('trozo-p-class-marcador-caza-aria-live-polite-p') +
          textoContenido('trozo-p-class-retroalimentacion-role-status-aria-live') +
          textoContenido('trozo-div-class-zona-siguiente-div');

        const svg = document.createElementNS(espacio, 'svg');
        svg.setAttribute('viewBox', '0 0 400 260');
        svg.setAttribute('class', 'escena-caza');
        svg.setAttribute('role', 'group');
        svg.setAttribute('aria-label', escena.descripcion);
        svg.innerHTML = svgSeguroContenido(escena.dibujo);

        escena.zonas.forEach(function (zona) {
          const grupo = document.createElementNS(espacio, 'g');
          grupo.setAttribute('class', 'zona-caza');
          grupo.setAttribute('role', 'button');
          grupo.setAttribute('tabindex', '0');
          grupo.setAttribute('aria-label', zona.etiqueta);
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
          mensaje.className = textoContenido('retroalimentacion-retroalimentacion-bien');
          reaccionarARespuesta(true, configuracion.numeroMision);
        } else {
          fallosTotales++;
          grupo.classList.add('zona-fallo');
          mensaje.className = textoContenido('retroalimentacion-retroalimentacion-mal');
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
        boton.className = textoContenido('boton-boton-primario');
        boton.textContent = esUltima ? textoContenido('terminar-mision') : textoContenido('siguiente-escena');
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
          textoResultado: textoContenido('has-encontrado-todos-los-errores-con') + fallosTotales + (fallosTotales === 1 ? ' fallo.' : ' fallos.'),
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

    // Motor de laboratorio (misiones 25, 31, 34 y 36): la persona elige qué probar, ve el resultado de cada prueba (simulado y escrito a mano) y,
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
        caja.appendChild(nodo('p', 'resultado-laboratorio-titulo', textoContenido('has-probado') + opcion.texto));
        caja.appendChild(nodo('p', '', opcion.resultado.texto));
        caja.appendChild(nodo('p', 'resultado-laboratorio-medida', opcion.resultado.medida));
        if (opcion.resultado.medida) { caja.appendChild(nodo('p', 'resultado-laboratorio-ficticio', textoContenido('cifras-ficticias-de-esta-simulacion'))); }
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
        const probar = nodo('button', textoContenido('boton-boton-primario'), probadas.indexOf(elegida) >= 0 ? textoContenido('ya-lo-has-probado') : textoContenido('probar-esto'));
        probar.type = 'button';
        probar.setAttribute('data-lab-probar', '');
        probar.disabled = concluida || elegida === '' || probadas.indexOf(elegida) >= 0;
        probar.addEventListener('click', function () { probadas.push(elegida); pintar(); window.requestAnimationFrame(function () { const ultimo = contenedor.querySelector('.resultado-laboratorio:last-of-type'); if (ultimo) { ultimo.scrollIntoView({ behavior: prefiereMenosMovimiento() ? 'auto' : 'smooth', block: 'nearest' }); } }); });
        fila.appendChild(probar);
        contenedor.appendChild(fila);

        const resultados = nodo('div', 'resultados-laboratorio');
        resultados.setAttribute('role', 'region');
        resultados.setAttribute('aria-label', textoContenido('resultados-de-tus-pruebas'));
        resultados.setAttribute('aria-live', 'polite');
        probadas.forEach(function (id) {
          resultados.appendChild(pintarResultado(configuracion.variable.opciones.filter(function (o) { return o.id === id; })[0]));
        });
        contenedor.appendChild(resultados);

        if (probadas.length < configuracion.minimoPruebas) {
          contenedor.appendChild(nodo('p', 'nota-laboratorio', 'Prueba ' + (configuracion.minimoPruebas - probadas.length === 1 ? textoContenido('una-opcion-mas') : (configuracion.minimoPruebas - probadas.length) + textoContenido('trozo-opciones-mas')) + textoContenido('trozo-para-poder-sacar-una-conclusion')));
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
          const terminar = nodo('button', textoContenido('boton-boton-primario'), textoContenido('terminar-mision'));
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
          textoResultado: textoContenido('has-hecho') + probadas.length + (probadas.length === 1 ? ' prueba' : ' pruebas') + textoContenido('trozo-y-has-sacado-tu-conclusion') + (intentosDeConclusion === 0 ? textoContenido('trozo-a-la-primera') : ' tras ' + (intentosDeConclusion + 1) + ' intentos.'),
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
