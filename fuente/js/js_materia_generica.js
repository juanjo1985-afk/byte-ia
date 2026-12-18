/* =====================================================================
   MOTOR GENÉRICO DE MATERIAS (UX-08)
   ---------------------------------------------------------------------
   Una materia nueva se añade solo con JSON + manifiesto en
   contenido/materias/<id>/ (manifiesto.json y datos.json); el
   ensamblador genera materia-<id>.html con esta plantilla y este
   motor, sin tocar fuente/js/. Tipos de actividad genéricos:
   «tarjetas» (clasificar) y «elecciones» (opción múltiple), examen
   de opción múltiple y diploma imprimible. Todo el texto visible
   vive en el JSON de la materia, en castellano y catalán ({es, ca});
   aquí solo hay lógica. Primera clase (MM-03): glosario, escuchar la
   teoría, texto grande, examen con umbral configurable y diploma con
   nombre y fecha. Límites reales: sin chat de Byte, sin herramientas
   de IA y sin actividades a medida; para eso hace falta código nuevo.
   ===================================================================== */
'use strict';

// Lee un bloque JSON incrustado por el ensamblador.
function bloqueMateria(nombre) {
  return JSON.parse(document.querySelector('script[type="application/json"][data-contenido$="/' + nombre + '"]').textContent);
}

const manifiestoMateria = bloqueMateria('manifiesto');
const datosMateria = bloqueMateria('datos');

// Catalán desactivado hasta revisión (caso 1), igual que la web principal.
window.BYTE_IA_CATALAN_ACTIVO = window.BYTE_IA_CATALAN_ACTIVO === undefined
  ? /*__CATALAN_ACTIVO__*/true : window.BYTE_IA_CATALAN_ACTIVO;

// Idioma activo: dirección, guardado o castellano (?idioma= siempre manda).
function idiomaMateria() {
  if (!window.BYTE_IA_CATALAN_ACTIVO) { return 'es'; }
  try {
    const pedido = /[?&]idioma=(es|ca)(?:&|$)/.exec(window.location.search);
    if (pedido) { return pedido[1]; }
    const guardado = localStorage.getItem('byte-ia-idioma');
    if (guardado === 'es' || guardado === 'ca') { return guardado; }
  } catch (error) { /* sin almacenamiento: castellano */ }
  return 'es';
}

const idiomaActivoMateria = idiomaMateria();

// Texto bilingüe del JSON en el idioma activo.
function textoMateria(valor) {
  return valor[idiomaActivoMateria];
}

// Texto de interfaz de la materia, con marcadores {n} y {total}.
function interfazMateria(clave, valores) {
  let texto = textoMateria(datosMateria.textos[clave]);
  Object.keys(valores || {}).forEach(function (nombre) {
    texto = texto.replace('{' + nombre + '}', String(valores[nombre]));
  });
  return texto;
}

// Progreso guardado: estrellas por misión y examen aprobado. Se normaliza
// igual que el almacén principal (caso 17): lo válido se conserva tal cual y
// lo corrupto o a medias se sanea sin perder en silencio lo que sí sirve.
let avisoProgresoRecuperadoMateria = false;

// Progreso vacío de esta materia, con una posición por misión.
function progresoVacioMateria() {
  return { estrellas: datosMateria.misiones.map(function () { return 0; }), examenAprobado: false, nombreDiploma: '', fechaDiploma: '' };
}

// Convierte unos datos cualquiera en un progreso válido: estrellas enteras
// acotadas por misión, examen solo si consta aprobado y diploma en texto.
function normalizarProgresoMateria(datos) {
  const limpio = progresoVacioMateria();
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) { return limpio; }
  limpio.estrellas = datosMateria.misiones.map(function (mision, posicion) {
    const valor = Array.isArray(datos.estrellas) ? Math.round(Number(datos.estrellas[posicion]) || 0) : 0;
    return Math.max(0, Math.min(manifiestoMateria.estrellasPorMision, valor));
  });
  limpio.examenAprobado = datos.examenAprobado === true;
  limpio.nombreDiploma = typeof datos.nombreDiploma === 'string'
    ? datos.nombreDiploma.replace(/\s+/g, ' ').trim().slice(0, 30) : '';
  limpio.fechaDiploma = typeof datos.fechaDiploma === 'string'
    ? datos.fechaDiploma.replace(/\s+/g, ' ').trim().slice(0, 30) : '';
  return limpio;
}

// Días que se conserva una copia corrupta apartada; después caduca sola,
// igual que en el almacén principal (caso 22).
const DIAS_CADUCIDAD_COPIA_MATERIA = 30;

// Borra las copias corruptas caducadas de esta materia (o sin fecha válida).
function borrarCopiasCorruptasCaducadasMateria() {
  const prefijo = manifiestoMateria.claveAlmacen + '-corrupto-';
  try {
    const claves = [];
    for (let indice = 0; indice < localStorage.length; indice++) {
      const clave = localStorage.key(indice);
      if (clave && clave.startsWith(prefijo)) { claves.push(clave); }
    }
    claves.forEach(function (clave) {
      const fecha = clave.slice(prefijo.length);
      const instante = Date.parse(fecha + 'T00:00:00Z');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha) || Number.isNaN(instante) ||
          Date.now() - instante > DIAS_CADUCIDAD_COPIA_MATERIA * 24 * 60 * 60 * 1000) {
        localStorage.removeItem(clave);
      }
    });
  } catch (error) { /* sin almacenamiento: no hay copias que borrar */ }
}

// Lee el progreso guardado. Si había algo que no se podía leer entero, se
// conserva lo válido, el original queda apartado con fecha para diagnóstico
// y el mapa avisa de la recuperación: nada se pierde en silencio.
function cargarProgresoMateria() {
  borrarCopiasCorruptasCaducadasMateria();
  let texto = null;
  try {
    texto = localStorage.getItem(manifiestoMateria.claveAlmacen);
  } catch (error) { return progresoVacioMateria(); }
  if (!texto) { return progresoVacioMateria(); }
  let datos = null;
  try {
    datos = JSON.parse(texto);
  } catch (errorCorrupto) { datos = null; }
  const limpio = normalizarProgresoMateria(datos);
  if (JSON.stringify(limpio) !== JSON.stringify(datos)) {
    avisoProgresoRecuperadoMateria = true;
    try {
      localStorage.setItem(manifiestoMateria.claveAlmacen + '-corrupto-' + new Date().toISOString().slice(0, 10), texto);
      localStorage.setItem(manifiestoMateria.claveAlmacen, JSON.stringify(limpio));
    } catch (error) { /* sin almacenamiento: el aviso sigue visible */ }
  }
  return limpio;
}

let progresoMateria = cargarProgresoMateria();

// Guarda el progreso en este dispositivo; devuelve si lo ha conseguido.
function guardarProgresoMateria() {
  try {
    localStorage.setItem(manifiestoMateria.claveAlmacen, JSON.stringify(progresoMateria));
    return true;
  } catch (error) { return false; }
}

// Estrellas según aciertos a la primera: 3 si todo, 2 si la mitad o más, 1 si se completa.
function estrellasMateria(aciertos, total) {
  if (aciertos === total) { return 3; }
  return aciertos >= Math.ceil(total / 2) ? 2 : 1;
}

// Crea un elemento con clase y texto (sin innerHTML con contenido).
function nodoMateria(etiqueta, clase, texto) {
  const nodo = document.createElement(etiqueta);
  if (clase) { nodo.className = clase; }
  if (texto !== undefined) { nodo.textContent = texto; }
  return nodo;
}

// Crea un botón con su acción al pulsarlo.
function botonMateria(texto, clase, accion) {
  const boton = nodoMateria('button', clase, texto);
  boton.type = 'button';
  boton.addEventListener('click', accion);
  return boton;
}

// Muestra una vista y lleva el foco a su título.
function mostrarVistaMateria(vista) {
  const zona = document.getElementById('zona-materia');
  zona.innerHTML = '';
  zona.appendChild(vista);
  vista.querySelector('h1, h2').focus();
}

// Aviso de reserva si una materia antigua no trae textos.progresoRecuperado:
// por definición no puede venir de los datos de esa materia, igual que el
// aviso de arranque cuando un JSON no carga. Las materias nuevas lo traen
// en su JSON (lo exige el validador) y este texto no se usa.
function textoReservaProgresoRecuperado() {
  return idiomaActivoMateria === 'ca'
    ? 'El progrés desat no es podia llegir sencer: s’ha conservat tot el que era vàlid.'
    : 'El progreso guardado no se podía leer entero: se ha conservado todo lo que era válido.';
}

// Vista del mapa: etapas, misiones, examen y diploma si toca.
function vistaMapaMateria() {
  const vista = nodoMateria('section', 'vista-materia');
  const titulo = nodoMateria('h1', '', textoMateria(manifiestoMateria.nombre));
  titulo.tabIndex = -1;
  vista.appendChild(titulo);
  vista.appendChild(nodoMateria('p', '', textoMateria(manifiestoMateria.descripcion)));
  const totalEstrellas = progresoMateria.estrellas.reduce(function (suma, valor) { return suma + valor; }, 0);
  vista.appendChild(nodoMateria('p', 'progreso-materia', interfazMateria('progreso', { n: totalEstrellas, total: datosMateria.misiones.length * manifiestoMateria.estrellasPorMision })));
  if (avisoProgresoRecuperadoMateria) {
    const avisoRecuperado = nodoMateria('p', 'aviso-materia aviso-progreso-recuperado',
      datosMateria.textos.progresoRecuperado ? interfazMateria('progresoRecuperado')
        : textoReservaProgresoRecuperado());
    avisoRecuperado.setAttribute('role', 'status');
    vista.appendChild(avisoRecuperado);
  }
  datosMateria.etapas.forEach(function (etapa) {
    vista.appendChild(nodoMateria('h2', '', textoMateria(etapa.nombre)));
    vista.appendChild(nodoMateria('p', '', textoMateria(etapa.resumen)));
    const lista = nodoMateria('div', 'lista-misiones-materia');
    etapa.misiones.forEach(function (numero) {
      lista.appendChild(tarjetaMisionMateria(datosMateria.misiones[numero - 1]));
    });
    vista.appendChild(lista);
  });
  const todasHechas = progresoMateria.estrellas.every(function (valor) { return valor > 0; });
  vista.appendChild(nodoMateria('h2', '', interfazMateria('examen')));
  if (todasHechas) {
    vista.appendChild(botonMateria(interfazMateria('examen'), 'boton boton-primario', function () { mostrarVistaMateria(vistaExamenMateria()); }));
  } else {
    vista.appendChild(nodoMateria('p', '', interfazMateria('examenBloqueado')));
  }
  if ((datosMateria.glosario || []).length) {
    vista.appendChild(nodoMateria('h2', '', interfazMateria('glosario')));
    const listaGlosario = nodoMateria('dl', 'glosario-materia');
    datosMateria.glosario.forEach(function (termino) {
      listaGlosario.appendChild(nodoMateria('dt', '', textoMateria(termino.termino)));
      listaGlosario.appendChild(nodoMateria('dd', '', textoMateria(termino.definicion)));
    });
    vista.appendChild(listaGlosario);
  }
  vista.appendChild(botonMateria(interfazMateria('textoGrande'), 'boton', function () {
    document.body.classList.toggle('texto-grande-materia');
  }));
  if (progresoMateria.examenAprobado) {
    vista.appendChild(nodoMateria('h2', '', textoMateria((datosMateria.diploma || {}).titulo || {}) || interfazMateria('diploma')));
    vista.appendChild(nodoMateria('p', '', interfazMateria('diplomaTexto')));
    if (progresoMateria.nombreDiploma) {
      vista.appendChild(nodoMateria('p', 'nombre-diploma-materia', progresoMateria.nombreDiploma));
    }
    if (progresoMateria.fechaDiploma) {
      vista.appendChild(nodoMateria('p', '', interfazMateria('diplomaFecha').replace('{n}', progresoMateria.fechaDiploma)));
    }
    vista.appendChild(botonMateria(interfazMateria('imprimir'), 'boton', function () { window.print(); }));
  }
  return vista;
}

// Tarjeta de una misión en el mapa, bloqueada si falta la anterior.
function tarjetaMisionMateria(mision) {
  const tarjeta = nodoMateria('article', 'tarjeta-mision-materia');
  tarjeta.appendChild(nodoMateria('h3', '', textoMateria(mision.titulo)));
  tarjeta.appendChild(nodoMateria('p', '', textoMateria(mision.resumen)));
  const estrellas = progresoMateria.estrellas[mision.numero - 1];
  tarjeta.appendChild(nodoMateria('p', '', '★'.repeat(estrellas) + '☆'.repeat(manifiestoMateria.estrellasPorMision - estrellas)));
  const desbloqueada = mision.numero === 1 || progresoMateria.estrellas[mision.numero - 2] > 0;
  if (desbloqueada) {
    tarjeta.appendChild(botonMateria(interfazMateria(estrellas > 0 ? 'repetir' : 'empezar'), 'boton boton-primario', function () { mostrarVistaMateria(vistaMisionMateria(mision)); }));
  } else {
    tarjeta.appendChild(nodoMateria('p', '', interfazMateria('bloqueada')));
  }
  return tarjeta;
}

// Vista de una misión: teoría y actividad genérica según su tipo.
function vistaMisionMateria(mision) {
  const vista = nodoMateria('section', 'vista-materia');
  const titulo = nodoMateria('h1', '', textoMateria(mision.titulo));
  titulo.tabIndex = -1;
  vista.appendChild(titulo);
  mision.teoria.forEach(function (bloque) {
    const esBloque = bloque && bloque.texto;
    const etiqueta = esBloque && bloque.tipo === 'lista' ? 'li' : (esBloque && bloque.tipo === 'titulo' ? 'h3' : 'p');
    vista.appendChild(nodoMateria(etiqueta, '', textoMateria(esBloque ? bloque.texto : bloque)));
  });
  vista.appendChild(botonMateria(interfazMateria('escuchar'), 'boton', function () {
    const texto = mision.teoria.map(function (bloque) {
      return textoMateria(bloque && bloque.texto ? bloque.texto : bloque);
    }).join('. ');
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
      const voz = new SpeechSynthesisUtterance(texto);
      voz.lang = idiomaActivoMateria === 'ca' ? 'ca-ES' : 'es-ES';
      window.speechSynthesis.speak(voz);
    }
  }));
  vista.appendChild(nodoMateria('h2', '', textoMateria(mision.actividad.instruccion)));
  const zonaActividad = nodoMateria('div', 'actividad-materia');
  vista.appendChild(zonaActividad);
  const aviso = nodoMateria('p', 'aviso-materia');
  aviso.setAttribute('role', 'status');
  vista.appendChild(aviso);
  jugarActividadMateria(mision, zonaActividad, aviso);
  vista.appendChild(botonMateria(interfazMateria('volverMapa'), 'boton', function () { mostrarVistaMateria(vistaMapaMateria()); }));
  return vista;
}

// Juega la actividad genérica: tarjetas o elecciones, ronda a ronda.
function jugarActividadMateria(mision, zona, aviso) {
  const actividad = mision.actividad;
  const rondas = actividad.tipo === 'tarjetas' ? actividad.tarjetas : actividad.rondas;
  let indice = 0;
  let aciertos = 0;
  let fallosEnRonda = 0;
  // Pinta la ronda actual o el final de la misión.
  function pintarRonda() {
    zona.innerHTML = '';
    if (indice >= rondas.length) {
      const estrellas = estrellasMateria(aciertos, rondas.length);
      progresoMateria.estrellas[mision.numero - 1] = Math.max(progresoMateria.estrellas[mision.numero - 1], estrellas);
      guardarProgresoMateria();
      aviso.textContent = interfazMateria('completada', { n: estrellas });
      return;
    }
    const ronda = rondas[indice];
    zona.appendChild(nodoMateria('p', 'pregunta-materia', textoMateria(actividad.tipo === 'tarjetas' ? ronda.nombre : ronda.pregunta)));
    const opciones = actividad.tipo === 'tarjetas'
      ? actividad.opciones.map(function (opcion) { return { texto: opcion.texto, correcta: opcion.valor === ronda.categoria, comentario: ronda.explicacion }; })
      : ronda.opciones;
    opciones.forEach(function (opcion) {
      zona.appendChild(botonMateria(textoMateria(opcion.texto), 'boton opcion-materia', function () {
        if (opcion.correcta) {
          if (fallosEnRonda === 0) { aciertos++; }
          aviso.textContent = interfazMateria('acierto') + ' ' + textoMateria(opcion.comentario);
          indice++;
          fallosEnRonda = 0;
          pintarRonda();
        } else {
          fallosEnRonda++;
          aviso.textContent = interfazMateria('fallo') + ' ' + textoMateria(opcion.comentario);
        }
      }));
    });
  }
  pintarRonda();
}

// Vista del examen: preguntas de opción múltiple y entrega.
function vistaExamenMateria() {
  const vista = nodoMateria('section', 'vista-materia');
  const titulo = nodoMateria('h1', '', interfazMateria('examen'));
  titulo.tabIndex = -1;
  vista.appendChild(titulo);
  const formulario = nodoMateria('form', 'examen-materia');
  datosMateria.examen.preguntas.forEach(function (pregunta, indicePregunta) {
    const conjunto = nodoMateria('fieldset', 'pregunta-materia-examen');
    conjunto.appendChild(nodoMateria('legend', '', textoMateria(pregunta.pregunta)));
    pregunta.opciones.forEach(function (opcion, indiceOpcion) {
      const etiqueta = nodoMateria('label', 'opcion-examen-materia');
      const entrada = document.createElement('input');
      entrada.type = 'radio';
      entrada.name = 'pregunta-' + indicePregunta;
      entrada.value = String(indiceOpcion);
      etiqueta.appendChild(entrada);
      etiqueta.appendChild(nodoMateria('span', '', textoMateria(opcion.texto)));
      conjunto.appendChild(etiqueta);
    });
    formulario.appendChild(conjunto);
  });
  const etiquetaNombre = nodoMateria('label', 'opcion-examen-materia', interfazMateria('tuNombre'));
  const campoNombre = document.createElement('input');
  campoNombre.type = 'text';
  campoNombre.maxLength = 30;
  campoNombre.value = progresoMateria.nombreDiploma || '';
  etiquetaNombre.appendChild(campoNombre);
  formulario.appendChild(etiquetaNombre);
  const resultado = nodoMateria('p', 'aviso-materia');
  resultado.setAttribute('role', 'status');
  const entregar = botonMateria(interfazMateria('entregar'), 'boton boton-primario', function () {
    let aciertos = 0;
    let sinResponder = 0;
    datosMateria.examen.preguntas.forEach(function (pregunta, indicePregunta) {
      const elegida = formulario.querySelector('input[name="pregunta-' + indicePregunta + '"]:checked');
      if (!elegida) { sinResponder++; }
      else if (pregunta.opciones[Number(elegida.value)].correcta) { aciertos++; }
    });
    if (sinResponder > 0) {
      resultado.textContent = interfazMateria('sinResponder').replace('{n}', String(sinResponder));
      return;
    }
    const umbral = typeof datosMateria.examen.umbralAprobado === 'number'
      ? datosMateria.examen.umbralAprobado : 0.7;
    const aprobado = aciertos >= Math.ceil(umbral * datosMateria.examen.preguntas.length);
    // El diploma no desaparece por un intento posterior peor (UX3-07).
    progresoMateria.examenAprobado = progresoMateria.examenAprobado || aprobado;
    if (aprobado) {
      progresoMateria.nombreDiploma = campoNombre.value.trim().slice(0, 30);
      progresoMateria.fechaDiploma = new Date().toLocaleDateString(idiomaActivoMateria === 'ca' ? 'ca-ES' : 'es-ES');
    }
    guardarProgresoMateria();
    resultado.textContent = interfazMateria('resultadoExamen', { n: aciertos, total: datosMateria.examen.preguntas.length })
      + ' ' + (aprobado
        ? interfazMateria('examenAprobado')
        : interfazMateria('examenNoAprobado'));
  });
  formulario.appendChild(entregar);
  formulario.appendChild(resultado);
  vista.appendChild(formulario);
  vista.appendChild(botonMateria(interfazMateria('volverMapa'), 'boton', function () { mostrarVistaMateria(vistaMapaMateria()); }));
  return vista;
}

// Arranque: idioma, título, selector ES|CA y mapa.
function iniciarMateria() {
  document.documentElement.setAttribute('lang', idiomaActivoMateria);
  document.title = textoMateria(manifiestoMateria.nombre);
  document.getElementById('volver-academia').textContent = interfazMateria('volver');
  document.querySelectorAll('[data-idioma-opcion]').forEach(function (boton) {
    const suyo = boton.getAttribute('data-idioma-opcion');
    if (suyo === 'ca' && !window.BYTE_IA_CATALAN_ACTIVO) { boton.hidden = true; boton.disabled = true; }
    boton.setAttribute('aria-pressed', suyo === idiomaActivoMateria ? 'true' : 'false');
    boton.addEventListener('click', function () {
      try { localStorage.setItem('byte-ia-idioma', suyo); } catch (error) { /* sin almacenamiento */ }
      const direccion = new URL(window.location.href);
      direccion.searchParams.set('idioma', suyo);
      window.location.assign(direccion.href);
    });
  });
  mostrarVistaMateria(vistaMapaMateria());
}

iniciarMateria();
