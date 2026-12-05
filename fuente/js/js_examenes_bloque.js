    /* =====================================================================
       5b. EXÁMENES DE BLOQUE: preparar el intento, hacerlo y ver el resultado
           Cada etapa termina con un examen. Hasta que no se aprueba, la etapa siguiente sigue bloqueada.
       ===================================================================== */

    // Crea un elemento con una clase y un texto. El texto se pone con textContent, así que nunca se interpreta como HTML.
    function nodoDeExamen(etiqueta, clase, texto) {
      const nodo = document.createElement(etiqueta);
      if (clase) { nodo.className = clase; }
      if (texto !== undefined && texto !== null) { nodo.textContent = texto; }
      return nodo;
    }

    // Crea un botón de la web que se maneja con data-accion (el manejador de clics de js_eventos.js lo atiende)
    function botonDeExamen(texto, clase, accion, datos) {
      const boton = nodoDeExamen('button', 'boton ' + clase, texto);
      boton.type = 'button';
      boton.setAttribute('data-accion', accion);
      Object.keys(datos || {}).forEach(function (clave) { boton.setAttribute('data-' + clave, String(datos[clave])); });
      return boton;
    }

    // Lo que hay que conseguir para aprobar, dicho en una frase: «acertar las 8 preguntas» o, si se exigiera menos, «aprobar con 6 de 8 aciertos»
    function textoParaAprobar() {
      return ACIERTOS_PARA_APROBAR >= PREGUNTAS_POR_EXAMEN ? 'acertar las ' + PREGUNTAS_POR_EXAMEN + ' preguntas' : 'aprobar con ' + ACIERTOS_PARA_APROBAR + ' de ' + PREGUNTAS_POR_EXAMEN + ' aciertos';
    }

    // Descripción para lectores de pantalla de la imagen de una pregunta: la de la misión que usa esa imagen
    function descripcionDeImagenDeExamen(ruta) {
      const mision = listaMisiones.find(function (candidata) { return candidata.imagen && candidata.imagen.ruta === ruta; });
      return mision ? mision.imagen.texto : 'Ilustración de la pregunta';
    }

    // Prepara las preguntas de un intento: de cada misión de la etapa se eligen al azar las preguntas que le tocan (hasta sumar PREGUNTAS_POR_EXAMEN) y las
    // opciones de cada pregunta de test se barajan. Con la misma semilla sale siempre el mismo intento; en el juego la semilla cambia en cada intento.
    function prepararIntentoDeExamen(numeroEtapa, semilla) {
      const aleatorio = crearGeneradorAleatorio(semilla);
      const banco = EXAMENES_DE_BLOQUE[numeroEtapa];
      const misiones = listaEtapas[numeroEtapa - 1].misiones;
      const porMision = Math.ceil(PREGUNTAS_POR_EXAMEN / misiones.length);
      let elegidas = [];
      misiones.forEach(function (numeroMision) {
        const deLaMision = banco.filter(function (pregunta) { return pregunta.mision === numeroMision; });
        elegidas = elegidas.concat(mezclarConSemilla(deLaMision, aleatorio).slice(0, porMision));
      });
      return elegidas.slice(0, PREGUNTAS_POR_EXAMEN).map(function (pregunta) {
        const opciones = pregunta.tipo === 'test'
          ? mezclarConSemilla(pregunta.opciones.map(function (texto, posicion) { return { texto: texto, original: posicion }; }), aleatorio)
          : [{ texto: 'Verdadero', original: true }, { texto: 'Falso', original: false }];
        return { pregunta: pregunta, opciones: opciones, elegida: -1 };
      });
    }

    // Indica si la respuesta elegida en una pregunta del intento es la correcta
    function respuestaDeExamenCorrecta(item) {
      return item.elegida >= 0 && item.opciones[item.elegida].original === item.pregunta.correcta;
    }

    // Vuelve a montar el examen que se ha empezado (con la misma semilla salen las mismas preguntas y las mismas opciones) y le pone las respuestas ya elegidas
    function reconstruirExamenEnCurso(datos) {
      const preguntas = prepararIntentoDeExamen(datos.etapa, datos.semilla);
      preguntas.forEach(function (item, posicion) {
        const elegida = datos.elegidas[posicion];
        item.elegida = (elegida >= 0 && elegida < item.opciones.length) ? elegida : -1;
      });
      return { etapa: datos.etapa, semilla: datos.semilla, preguntas: preguntas, indice: Math.min(datos.indice, preguntas.length - 1), terminado: false, resultado: null };
    }

    // Guarda en el perfil cómo va el examen (respuestas elegidas y pregunta actual) para poder retomarlo si se sale o se recarga la página
    function guardarExamenEnCurso() {
      if (!examenActual || examenActual.terminado || !estadoJuego || !estadoJuego.examenEnCurso) { return; }
      estadoJuego.examenEnCurso.elegidas = examenActual.preguntas.map(function (item) { return item.elegida; });
      estadoJuego.examenEnCurso.indice = examenActual.indice;
      guardarProgreso();
    }

    // Abre el examen de una etapa. Solo se puede si se han completado sus misiones y solo se puede hacer una vez al día: si hoy ya se ha empezado y se
    // terminó, no se abre; si está a medias, se retoma el mismo. La semilla es opcional (solo la usan las pruebas).
    function abrirExamenDeBloque(numeroEtapa, semilla) {
      if (!estadoJuego) { irAPerfiles(); return; }
      if (!EXAMENES_DE_BLOQUE[numeroEtapa] || !examenDisponible(numeroEtapa)) {
        mostrarVista('vista-mapa');
        decirGuia(frase('examen-no-disponible', { n: numeroEtapa }), 'pensando');
        return;
      }
      const datosDelDia = { total: PREGUNTAS_POR_EXAMEN, necesarios: ACIERTOS_PARA_APROBAR };
      // Si hay un examen a medias de hoy, se sigue con ese: no se puede ver otro intento distinto el mismo día
      const aMedias = examenEnCursoDeHoy();
      if (aMedias) {
        examenActual = reconstruirExamenEnCurso(aMedias);
        mostrarVista('vista-examen');
        pintarExamenDeBloque();
        decirGuia(frase('examen-en-curso', { n: aMedias.etapa }), 'contento');
        return;
      }
      const registro = registroDeExamen(numeroEtapa);
      if (examenHechoHoy(numeroEtapa)) {
        mostrarVista('vista-mapa');
        if (examenCerradoPorReloj(numeroEtapa)) { decirGuia(frase('examen-reloj-atrasado', { n: numeroEtapa, fecha: fechaLegible(registro.ultimoDia) }), 'pensando'); return; }
        decirGuia(frase('examen-hoy-hecho', { n: numeroEtapa, aciertos: registro.ultimo, total: datosDelDia.total, necesarios: datosDelDia.necesarios }), 'pensando');
        return;
      }
      // Empieza el intento de hoy: queda anotado ya (aunque se salga sin terminar) y se guarda cómo va para poder retomarlo
      const hoy = fechaLocalIso();
      const semillaDelIntento = (semilla !== undefined) ? semilla : ((Date.now() ^ Math.imul(registro.intentos + 1, 2654435761)) >>> 0);
      if (!estadoJuego.examenes) { estadoJuego.examenes = {}; }
      estadoJuego.examenes[numeroEtapa] = { aprobado: registro.aprobado, mejor: registro.mejor, ultimo: registro.ultimo, intentos: Math.min(999, registro.intentos + 1), heredado: registro.heredado, ultimoDia: hoy };
      estadoJuego.examenEnCurso = { etapa: numeroEtapa, semilla: semillaDelIntento, elegidas: new Array(PREGUNTAS_POR_EXAMEN).fill(-1), indice: 0, dia: hoy };
      guardarProgreso();
      examenActual = reconstruirExamenEnCurso(estadoJuego.examenEnCurso);
      mostrarVista('vista-examen');
      pintarExamenDeBloque();
      decirGuia(frase('examen-inicio', { n: numeroEtapa, total: datosDelDia.total, necesarios: datosDelDia.necesarios }), 'contento');
    }

    // Pinta la pantalla del examen: el título y, según el momento, la pregunta actual o el resultado
    function pintarExamenDeBloque() {
      if (!examenActual) { return; }
      const contenedor = document.getElementById('contenido-examen-bloque');
      contenedor.innerHTML = '';
      const etapa = listaEtapas[examenActual.etapa - 1];
      document.getElementById('titulo-examen-bloque').textContent = 'Examen del bloque ' + etapa.numero + ': ' + (etapa.nombre.split(': ')[1] || etapa.nombre);
      if (examenActual.terminado) { pintarResultadoDeExamen(contenedor); } else { pintarPreguntaDeExamen(contenedor); }
    }

    // Pinta la pregunta actual: el progreso, el enunciado (con su imagen si la tiene), las opciones y los botones para moverse
    function pintarPreguntaDeExamen(contenedor) {
      const total = examenActual.preguntas.length;
      const posicion = examenActual.indice;
      const item = examenActual.preguntas[posicion];
      const pregunta = item.pregunta;

      contenedor.appendChild(nodoDeExamen('p', 'examen-progreso', 'Pregunta ' + (posicion + 1) + ' de ' + total + ' · Misión ' + pregunta.mision + ': ' + listaMisiones[pregunta.mision - 1].titulo));
      const barra = nodoDeExamen('div', 'examen-barra');
      barra.setAttribute('role', 'progressbar');
      barra.setAttribute('aria-label', 'Progreso del examen');
      barra.setAttribute('aria-valuemin', '0');
      barra.setAttribute('aria-valuemax', String(total));
      barra.setAttribute('aria-valuenow', String(posicion));
      const relleno = nodoDeExamen('div', 'examen-barra-relleno');
      relleno.style.width = Math.round((posicion / total) * 100) + '%';
      barra.appendChild(relleno);
      contenedor.appendChild(barra);

      const conjunto = document.createElement('fieldset');
      conjunto.className = 'examen-pregunta';
      const leyenda = nodoDeExamen('legend', '', pregunta.enunciado);
      leyenda.id = 'enunciado-examen';
      leyenda.tabIndex = -1;
      conjunto.appendChild(leyenda);
      if (pregunta.imagen) {
        const figura = nodoDeExamen('figure', 'examen-figura');
        figura.appendChild(crearImagenDeIlustracion(pregunta.imagen, descripcionDeImagenDeExamen(pregunta.imagen)));
        conjunto.appendChild(figura);
      }
      const opciones = nodoDeExamen('div', 'examen-opciones');
      item.opciones.forEach(function (opcion, posicionOpcion) {
        const etiqueta = nodoDeExamen('label', 'examen-opcion');
        const boton = document.createElement('input');
        boton.type = 'radio';
        boton.name = 'respuesta-examen';
        boton.value = String(posicionOpcion);
        boton.checked = (item.elegida === posicionOpcion);
        boton.addEventListener('change', function () { elegirRespuestaDeExamen(posicionOpcion); });
        etiqueta.appendChild(boton);
        etiqueta.appendChild(nodoDeExamen('span', '', opcion.texto));
        opciones.appendChild(etiqueta);
      });
      conjunto.appendChild(opciones);
      contenedor.appendChild(conjunto);

      const fila = nodoDeExamen('div', 'fila-botones');
      const anterior = botonDeExamen('Anterior', 'boton-claro', 'examen-anterior');
      anterior.disabled = (posicion === 0);
      const siguiente = botonDeExamen(posicion === total - 1 ? 'Terminar el examen' : 'Siguiente', 'boton-primario', 'examen-siguiente');
      siguiente.id = 'boton-examen-siguiente';
      siguiente.disabled = (item.elegida < 0);
      fila.appendChild(anterior);
      fila.appendChild(siguiente);
      fila.appendChild(botonDeExamen('Salir del examen', 'boton-claro', 'examen-salir'));
      contenedor.appendChild(fila);
    }

    // Anota la opción que ha elegido la persona en la pregunta actual y activa el botón de seguir
    function elegirRespuestaDeExamen(posicionOpcion) {
      if (!examenActual || examenActual.terminado) { return; }
      examenActual.preguntas[examenActual.indice].elegida = posicionOpcion;
      guardarExamenEnCurso();
      const siguiente = document.getElementById('boton-examen-siguiente');
      if (siguiente) { siguiente.disabled = false; }
    }

    // Pasa a la pregunta anterior (-1) o a la siguiente (1) y lleva el foco al enunciado
    function moverEnExamen(paso) {
      if (!examenActual || examenActual.terminado) { return; }
      examenActual.indice = Math.max(0, Math.min(examenActual.preguntas.length - 1, examenActual.indice + paso));
      guardarExamenEnCurso();
      pintarExamenDeBloque();
      const enunciado = document.getElementById('enunciado-examen');
      if (enunciado) { enunciado.focus({ preventScroll: true }); }
    }

    // «Siguiente»: pasa a la pregunta siguiente o, si era la última y están todas contestadas, termina el examen
    function avanzarEnExamen() {
      if (!examenActual || examenActual.terminado) { return; }
      const actual = examenActual.preguntas[examenActual.indice];
      if (actual.elegida < 0) { return; }
      if (examenActual.indice < examenActual.preguntas.length - 1) { moverEnExamen(1); return; }
      if (examenActual.preguntas.every(function (item) { return item.elegida >= 0; })) { terminarExamenDeBloque(); }
    }

    // Guarda el resultado del intento en el perfil: se queda el mejor resultado, se anota el último y, si se llega al mínimo, el examen queda aprobado.
    // El intento ya se contó al empezarlo. Devuelve si este intento aprueba y si es la primera vez que se aprueba (que es cuando se abre la etapa siguiente).
    function registrarResultadoDeExamen(numeroEtapa, aciertos) {
      const anterior = registroDeExamen(numeroEtapa);
      const aprueba = aciertos >= ACIERTOS_PARA_APROBAR;
      if (!estadoJuego.examenes) { estadoJuego.examenes = {}; }
      estadoJuego.examenes[numeroEtapa] = {
        aprobado: anterior.aprobado || aprueba,
        mejor: Math.max(anterior.mejor, aciertos),
        ultimo: aciertos,
        intentos: Math.max(1, anterior.intentos),
        heredado: anterior.heredado && !aprueba,
        ultimoDia: anterior.ultimoDia || fechaLocalIso()
      };
      estadoJuego.examenEnCurso = null;
      guardarProgreso();
      return { aprobado: aprueba, primeraVez: aprueba && !anterior.aprobado };
    }

    // Termina el intento: cuenta los aciertos, guarda el resultado, muestra la pantalla de resultado y Byte lo celebra o anima
    function terminarExamenDeBloque() {
      const numeroEtapa = examenActual.etapa;
      const total = examenActual.preguntas.length;
      const aciertos = examenActual.preguntas.filter(respuestaDeExamenCorrecta).length;
      const registro = registrarResultadoDeExamen(numeroEtapa, aciertos);
      examenActual.terminado = true;
      examenActual.resultado = { aciertos: aciertos, aprobado: registro.aprobado, primeraVez: registro.primeraVez };
      actualizarMarcadores();
      pintarExamenDeBloque();
      const datos = { aciertos: aciertos, total: total, necesarios: ACIERTOS_PARA_APROBAR };
      if (registro.primeraVez) {
        decirGuia(frase('etapa-' + numeroEtapa), 'celebrando');
        lanzarConfeti(numeroEtapa === listaEtapas.length ? 130 : 90);
        sonar('logro');
        vibrar([40, 30, 40, 30, 120]);
      } else if (registro.aprobado) {
        decirGuia(frase('examen-repetido', datos), 'contento');
      } else {
        decirGuia(frase('examen-suspendido', datos), 'pensando');
      }
    }

    // Texto de la respuesta correcta de una pregunta del intento
    function textoDeLaRespuestaCorrecta(item) {
      const correcta = item.opciones.find(function (opcion) { return opcion.original === item.pregunta.correcta; });
      return correcta ? correcta.texto : '';
    }

    // Pinta el resultado: la nota, si se ha aprobado o no, qué se ha fallado (con la explicación y botones para repasar esa misión) y qué hacer ahora
    function pintarResultadoDeExamen(contenedor) {
      const resultado = examenActual.resultado;
      const total = examenActual.preguntas.length;
      const numeroEtapa = examenActual.etapa;
      const ultima = (numeroEtapa === listaEtapas.length);

      const tarjeta = nodoDeExamen('div', 'examen-resultado ' + (resultado.aprobado ? 'examen-aprobado' : 'examen-no-aprobado'));
      tarjeta.appendChild(nodoDeExamen('p', 'examen-nota', resultado.aciertos + ' de ' + total));
      tarjeta.appendChild(nodoDeExamen('h3', '', resultado.aprobado ? 'Examen aprobado' : 'Todavía no'));
      let mensaje;
      if (resultado.primeraVez) {
        mensaje = ultima ? 'Has superado el último bloque: ¡has completado el curso!' : 'Has superado el bloque ' + numeroEtapa + '. Se ha desbloqueado la etapa ' + (numeroEtapa + 1) + '.';
      } else if (resultado.aprobado) {
        mensaje = 'Este bloque ya lo tenías superado, así que esto es un buen repaso.';
      } else {
        mensaje = 'Para aprobar tienes que ' + textoParaAprobar() + '. Repasa lo que has fallado y vuelve mañana: el examen solo se puede hacer una vez al día y las preguntas cambian.';
      }
      tarjeta.appendChild(nodoDeExamen('p', '', mensaje));
      contenedor.appendChild(tarjeta);

      const fallos = examenActual.preguntas.filter(function (item) { return !respuestaDeExamenCorrecta(item); });
      contenedor.appendChild(nodoDeExamen('h3', 'examen-subtitulo', fallos.length === 0 ? 'Lo has contestado todo bien' : (fallos.length === 1 ? 'Qué repasar: 1 pregunta fallada' : 'Qué repasar: ' + fallos.length + ' preguntas falladas')));
      fallos.forEach(function (item) {
        const bloque = nodoDeExamen('article', 'examen-fallo');
        bloque.appendChild(nodoDeExamen('p', 'examen-fallo-enunciado', item.pregunta.enunciado));
        // Si la pregunta se apoyaba en un dibujo, se vuelve a enseñar para que el repaso tenga sentido
        if (item.pregunta.imagen) {
          const figura = nodoDeExamen('figure', 'examen-figura');
          figura.appendChild(crearImagenDeIlustracion(item.pregunta.imagen, descripcionDeImagenDeExamen(item.pregunta.imagen)));
          bloque.appendChild(figura);
        }
        bloque.appendChild(nodoDeExamen('p', '', 'Tu respuesta: ' + item.opciones[item.elegida].texto));
        bloque.appendChild(nodoDeExamen('p', 'examen-correcta', 'Respuesta correcta: ' + textoDeLaRespuestaCorrecta(item)));
        bloque.appendChild(nodoDeExamen('p', 'examen-explicacion', item.pregunta.explicacion));
        const fila = nodoDeExamen('div', 'fila-botones');
        fila.appendChild(botonDeExamen('Repasar la misión ' + item.pregunta.mision, 'boton-claro', 'ir-mision', { numero: item.pregunta.mision }));
        fila.appendChild(botonDeExamen('Glosario de la misión ' + item.pregunta.mision, 'boton-claro', 'abrir-glosario', { mision: item.pregunta.mision }));
        bloque.appendChild(fila);
        contenedor.appendChild(bloque);
      });

      const acciones = nodoDeExamen('div', 'fila-botones');
      if (resultado.aprobado && numeroEtapa === 1 && diplomaDisponible()) { acciones.appendChild(botonDeExamen('Ver mi diploma', 'boton-acento', 'ir-diploma')); }
      acciones.appendChild(botonDeExamen('Volver al mapa', resultado.aprobado ? 'boton-primario' : 'boton-claro', 'ir-mapa'));
      contenedor.appendChild(acciones);
    }

    // Sale del examen y vuelve al mapa. El examen queda guardado: se puede retomar hoy, pero no empezar otro (solo hay un intento al día).
    function salirDelExamen() {
      const numeroEtapa = (examenActual && !examenActual.terminado) ? examenActual.etapa : 0;
      guardarExamenEnCurso();
      irAlMapa();
      if (numeroEtapa) { decirGuia(frase('examen-pausado', { n: numeroEtapa }), 'contento'); }
    }

    // Crea la tarjeta del examen de una etapa para el mapa: dice si se puede hacer, qué hay que conseguir y cómo va el perfil
    function crearTarjetaDeExamen(etapa) {
      const numero = etapa.numero;
      const registro = registroDeExamen(numero);
      const completa = etapaCompletada(numero);
      const hechas = etapa.misiones.filter(function (numeroMision) { return estadoJuego.completadas[numeroMision - 1]; }).length;
      const destino = (numero === listaEtapas.length) ? 'cerrar el curso' : 'abrir la etapa ' + (numero + 1);
      const aMedias = examenEnCursoDeHoy();
      const estaAMedias = Boolean(aMedias) && aMedias.etapa === numero;
      const hechoHoy = examenHechoHoy(numero) && !estaAMedias;

      const tarjeta = nodoDeExamen('div', 'zona-examen-bloque' + (registro.aprobado ? ' examen-bloque-aprobado' : ''));
      tarjeta.setAttribute('data-examen-etapa', String(numero));
      tarjeta.appendChild(nodoDeExamen('h3', '', '📝 Examen del bloque ' + numero));
      let texto;
      let boton;
      if (estaAMedias) {
        texto = 'Tienes el examen empezado: continúalo hoy. Solo hay un intento al día y, si no lo terminas hoy, cuenta como intento.';
        boton = botonDeExamen('Continuar el examen', 'boton-primario', 'ir-examen', { etapa: numero });
      } else if (!completa) {
        texto = 'Se abre al completar las ' + etapa.misiones.length + ' misiones (' + hechas + ' de ' + etapa.misiones.length + ' hechas). Para ' + destino + ' tendrás que ' + textoParaAprobar() + '. Solo se puede hacer una vez al día.';
        boton = botonDeExamen('Hacer el examen', 'boton-claro', 'ir-examen', { etapa: numero });
        boton.disabled = true;
      } else if (hechoHoy && examenCerradoPorReloj(numero)) {
        texto = 'La fecha de este dispositivo va por detrás del último examen (fue el ' + fechaLegible(registro.ultimoDia) + '): hasta esa fecha no se puede repetir. Si la fecha del dispositivo está mal, díselo a tu docente.';
        boton = botonDeExamen('No disponible', 'boton-claro', 'ir-examen', { etapa: numero });
        boton.disabled = true;
      } else if (hechoHoy) {
        texto = (registro.aprobado ? '✓ Aprobado con ' + registro.mejor + ' de ' + PREGUNTAS_POR_EXAMEN + ' (tu mejor resultado). ' : 'Hoy ya lo has hecho: sacaste ' + registro.ultimo + ' de ' + PREGUNTAS_POR_EXAMEN + '. ')
          + 'Solo se puede hacer una vez al día: ' + (registro.aprobado ? 'podrás repetirlo mañana.' : 'vuelve mañana y, mientras tanto, repasa las misiones.');
        boton = botonDeExamen('Disponible mañana', 'boton-claro', 'ir-examen', { etapa: numero });
        boton.disabled = true;
      } else if (registro.aprobado) {
        texto = registro.heredado
          ? '✓ Etapa superada antes de que existieran los exámenes. Puedes hacer el examen para practicar (una vez al día).'
          : '✓ Aprobado con ' + registro.mejor + ' de ' + PREGUNTAS_POR_EXAMEN + ' (tu mejor resultado). Puedes repetirlo para practicar, una vez al día.';
        boton = botonDeExamen('Repetir el examen', 'boton-claro', 'ir-examen', { etapa: numero });
      } else if (registro.intentos === 0) {
        texto = 'Son ' + PREGUNTAS_POR_EXAMEN + ' preguntas de las misiones ' + etapa.misiones[0] + ' a ' + etapa.misiones[etapa.misiones.length - 1] + '. Para ' + destino + ' tienes que ' + textoParaAprobar() + '. Solo se puede hacer una vez al día.';
        boton = botonDeExamen('Hacer el examen', 'boton-primario', 'ir-examen', { etapa: numero });
      } else {
        texto = 'Tu mejor resultado es ' + registro.mejor + ' de ' + PREGUNTAS_POR_EXAMEN + ' (' + registro.intentos + (registro.intentos === 1 ? ' intento' : ' intentos') + '). Todavía no lo has aprobado: para ' + destino + ' tienes que ' + textoParaAprobar() + '. Hoy puedes hacerlo otra vez, con preguntas nuevas.';
        boton = botonDeExamen('Intentarlo de nuevo', 'boton-primario', 'ir-examen', { etapa: numero });
      }
      if (almacen.ajustes.desbloquearTodo && !registro.aprobado) { texto += ' (Con «desbloquear todo» activado, no es obligatorio.)'; }
      tarjeta.appendChild(nodoDeExamen('p', '', texto));
      tarjeta.appendChild(boton);
      return tarjeta;
    }
