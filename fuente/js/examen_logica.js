/* =====================================================================
   EXAMEN: lógica común a la página del alumnado y a la del docente
   ===================================================================== */

// Letra de una opción de test: 0 es la A, 1 la B, 2 la C y 3 la D
function letraDeOpcion(indice) {
  return 'ABCD'.charAt(indice);
}

// Pregunta con ese número, o null si no existe
function buscarPregunta(numero) {
  return PREGUNTAS_DEL_EXAMEN.find(function (pregunta) { return pregunta.numero === numero; }) || null;
}

// Quita los caracteres de control (menos el salto de línea), recorta los espacios de los extremos y limita la longitud
function limpiarTexto(texto, maximo) {
  const comoTexto = (texto === undefined || texto === null) ? '' : String(texto);
  // Intervalos: del 0 al 9 y del 11 al 31 y el 127; el 10 es el salto de línea y se conserva
  return comoTexto.replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '').trim().slice(0, maximo);
}

// Normaliza un texto para buscar palabras: minúsculas, sin tildes y con todo lo que no sea letra o número convertido en un espacio
function normalizarTexto(texto) {
  // NFD separa cada letra de su tilde; el intervalo \u0300–\u036f son las tildes sueltas, que se eliminan
  return String(texto).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
}

// Fecha local (AAAA-MM-DD) de un instante dado en milisegundos. Las fechas en este formato se pueden comparar como texto.
function fechaLocalDe(milisegundos) {
  const dia = new Date(milisegundos);
  return dia.getFullYear() + '-' + String(dia.getMonth() + 1).padStart(2, '0') + '-' + String(dia.getDate()).padStart(2, '0');
}

// Redondea unos puntos a dos decimales (evita cosas como 0,1 + 0,2 = 0,30000000000000004)
function redondearPuntos(valor) {
  return Math.round(valor * 100) / 100;
}

// Puntos como texto en español: 0,5; 0,25; 5
function formatearPuntos(valor) {
  return String(redondearPuntos(valor)).replace('.', ',');
}

// Segundos como minutos y segundos: 75 → «1:15»
function formatearTiempo(segundos) {
  const total = Math.max(0, Math.round(segundos));
  return Math.floor(total / 60) + ':' + String(total % 60).padStart(2, '0');
}

// Identificador corto y estable de un texto, con el algoritmo de resumen FNV-1a de 32 bits (sirve para reconocer una entrega)
function crearIdentificador(texto) {
  let valor = 2166136261;
  for (let posicion = 0; posicion < texto.length; posicion++) {
    // Se mezcla cada carácter con XOR y se multiplica por el primo 16777619 (Math.imul mantiene los 32 bits)
    valor ^= texto.charCodeAt(posicion);
    valor = Math.imul(valor, 16777619);
  }
  // «>>> 0» convierte el resultado en un entero de 32 bits sin signo
  return (valor >>> 0).toString(16);
}

// Nombre del archivo de entrega: examen-ia-nombre-del-alumno.json (sin tildes ni signos, de 30 caracteres como máximo)
function nombreDeArchivo(nombre) {
  const base = normalizarTexto(nombre).replace(/ /g, '-').slice(0, 30).replace(/-+$/, '');
  return 'examen-ia-' + (base || 'alumno') + '.json';
}

// Construye el contenido del archivo de entrega a partir de lo que ha respondido el alumno
function construirEntrega(alumno, respuestas, inicio, fin) {
  return {
    formato: DATOS_DEL_EXAMEN.formato,
    version: DATOS_DEL_EXAMEN.version,
    alumno: { nombre: alumno.nombre, curso: alumno.curso },
    inicio: inicio,
    fin: fin,
    segundos: Math.max(0, Math.round((fin - inicio) / 1000)),
    respuestas: respuestas
  };
}

// Comprueba y limpia un archivo de entrega que llega de fuera. Devuelve { entrega, errores }: la entrega ya saneada (o null si no sirve) y los problemas encontrados.
// Todo lo que se guarda se vuelve a construir desde cero, así que nada raro que traiga el archivo pasa a la entrega.
function validarEntrega(bruto) {
  if (!bruto || typeof bruto !== 'object' || bruto.formato !== DATOS_DEL_EXAMEN.formato) {
    return { entrega: null, errores: ['No es un archivo de entrega del examen de Byte IA.'] };
  }
  if (bruto.version !== DATOS_DEL_EXAMEN.version) {
    return { entrega: null, errores: ['La versión del archivo no es compatible con esta página.'] };
  }
  const datosAlumno = (bruto.alumno && typeof bruto.alumno === 'object') ? bruto.alumno : {};
  const nombre = limpiarTexto(datosAlumno.nombre, 60).replace(/\n/g, ' ');
  if (nombre === '') {
    return { entrega: null, errores: ['Falta el nombre del alumno o de la alumna.'] };
  }
  const respuestasBrutas = (bruto.respuestas && typeof bruto.respuestas === 'object') ? bruto.respuestas : {};
  const respuestas = {};
  PREGUNTAS_DEL_EXAMEN.forEach(function (pregunta) {
    const valor = respuestasBrutas[String(pregunta.numero)];
    if (pregunta.tipo === 'test') {
      respuestas[pregunta.numero] = (typeof valor === 'string' && /^[A-D]$/.test(valor)) ? valor : '';
    } else if (pregunta.tipo === 'vf') {
      respuestas[pregunta.numero] = (valor === 'V' || valor === 'F') ? valor : '';
    } else {
      const objeto = (valor && typeof valor === 'object') ? valor : {};
      const campos = {};
      pregunta.campos.forEach(function (campo) { campos[campo.id] = limpiarTexto(objeto[campo.id], MAXIMO_TEXTO); });
      respuestas[pregunta.numero] = campos;
    }
  });
  const inicio = Number.isFinite(bruto.inicio) ? bruto.inicio : 0;
  const fin = Number.isFinite(bruto.fin) ? bruto.fin : 0;
  const segundos = Number.isFinite(bruto.segundos) ? Math.max(0, Math.min(86400, Math.round(bruto.segundos))) : 0;
  return {
    entrega: { id: crearIdentificador(nombre + '|' + inicio), nombre: nombre, curso: limpiarTexto(datosAlumno.curso, 30).replace(/\n/g, ' '), inicio: inicio, fin: fin, segundos: segundos, respuestas: respuestas },
    errores: []
  };
}

// Prepara un texto para una celda de CSV. Si empieza por «=», «+», «-» o «@» una hoja de cálculo podría tratarlo como una fórmula,
// así que se le antepone un apóstrofo; después se encierra entre comillas y se duplican las comillas que lleve dentro.
function neutralizarCelda(texto) {
  let celda = String(texto);
  if (/^[=+\-@\t\r]/.test(celda)) { celda = "'" + celda; }
  return '"' + celda.replace(/"/g, '""') + '"';
}

// Convierte una lista de filas (listas de celdas) en un texto CSV con «;» como separador, que es el que espera una hoja de cálculo en español
function crearCSV(filas) {
  return filas.map(function (fila) { return fila.map(neutralizarCelda).join(';'); }).join('\r\n');
}

// Descarga un texto como archivo. El BOM del principio («\uFEFF») hace que Excel lea bien las tildes de un CSV.
function descargarTexto(nombre, texto, tipo, conBOM) {
  const contenido = (conBOM ? '\uFEFF' : '') + texto;
  const archivo = new Blob([contenido], { type: tipo + ';charset=utf-8' });
  const direccion = URL.createObjectURL(archivo);
  const enlace = document.createElement('a');
  enlace.href = direccion;
  enlace.download = nombre;
  document.body.appendChild(enlace);
  enlace.click();
  document.body.removeChild(enlace);
  window.setTimeout(function () { URL.revokeObjectURL(direccion); }, 1000);
}

// Copia un texto al portapapeles; si el navegador no deja, selecciona el contenido de la caja de texto indicada para que se copie a mano. Devuelve una promesa con true o false.
function copiarAlPortapapeles(texto, caja) {
  // Si no se puede copiar solo, enseña la caja de texto con el contenido seleccionado para que se copie a mano
  function alternativa() {
    caja.hidden = false;
    caja.focus();
    caja.select();
    return false;
  }
  if (navigator.clipboard && navigator.clipboard.writeText) {
    return navigator.clipboard.writeText(texto).then(function () { return true; }, alternativa);
  }
  return Promise.resolve(alternativa());
}

// Atajo para buscar un elemento por su identificador
function porId(identificador) {
  return document.getElementById(identificador);
}

// Crea un elemento con una clase y un texto; el texto se pone con textContent, así que nunca se interpreta como HTML
function crearNodo(etiqueta, clase, texto) {
  const nodo = document.createElement(etiqueta);
  if (clase) { nodo.className = clase; }
  if (texto !== undefined && texto !== null) { nodo.textContent = texto; }
  return nodo;
}

// Lee un valor guardado en este navegador (convertido desde JSON); null si no hay nada o no se puede leer
function leerAlmacenado(clave) {
  try {
    const texto = localStorage.getItem(clave);
    return texto ? JSON.parse(texto) : null;
  } catch (error) { return null; }
}

// Guarda un valor en este navegador; si no se puede, solo vale mientras la página esté abierta
function guardarAlmacenado(clave, valor) {
  try { localStorage.setItem(clave, JSON.stringify(valor)); } catch (error) { /* no pasa nada */ }
}

// Borra un valor guardado en este navegador
function borrarAlmacenado(clave) {
  try { localStorage.removeItem(clave); } catch (error) { /* no pasa nada */ }
}

// Abre una ventana emergente (<dialog>) en modo modal
function abrirDialogo(identificador) {
  const dialogo = porId(identificador);
  if (typeof dialogo.showModal === 'function') { dialogo.showModal(); } else { dialogo.setAttribute('open', ''); }
}

// Cierra una ventana emergente (<dialog>)
function cerrarDialogo(identificador) {
  const dialogo = porId(identificador);
  if (typeof dialogo.close === 'function') { dialogo.close(); } else { dialogo.removeAttribute('open'); }
}
