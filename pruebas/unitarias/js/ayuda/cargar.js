// Ayudas de carga para las pruebas unitarias de JavaScript.
//
// Reproduce en jsdom lo que hace herramientas/ensamblar.py: la plantilla con
// sus trozos HTML, los textos de interfaz y los bloques JSON de contenido/
// incrustados como <script type="application/json" data-contenido="...">.
// El JavaScript no se pega en el DOM: lo importa el complemento de
// vitest.config.js concatenando fuente/js/*.js en el orden de la plantilla,
// con mapa de fuentes para la cobertura. Así se prueba el código real, sin
// modificar la aplicación, y las simulaciones solo sustituyen las API del
// navegador que jsdom no tiene (lienzo, voz, portapapeles, red, etc.).
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { vi } from 'vitest';

const AQUI = dirname(fileURLToPath(import.meta.url));
export const RAIZ = resolve(AQUI, '..', '..', '..', '..');

function leer(rutaRelativa) {
  return readFileSync(join(RAIZ, rutaRelativa), 'utf8');
}

function escaparHtml(texto) {
  return texto.replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Igual que ensamblar.py, salvo que los bloques .js/.css se retiran (el JS
// entra por el complemento; el CSS no hace falta para la lógica).
function procesarMarcadores(texto) {
  return texto.replace(/\{\{([\w./:-]+)\}\}/g, (todo, nombre) => {
    if (nombre.startsWith('contenido:')) {
      const clave = nombre.slice('contenido:'.length);
      const datos = JSON.parse(leer(join('contenido', clave + '.json')));
      const json = JSON.stringify(datos).replace(/</g, '\\u003c');
      return `<script type="application/json" data-contenido="${clave}">${json}</script>`;
    }
    if (nombre.startsWith('texto:')) {
      const textos = JSON.parse(leer(join('contenido', 'es', 'textos.json')));
      return escaparHtml(textos[nombre.slice('texto:'.length)]);
    }
    if (nombre.endsWith('.html')) {
      return procesarMarcadores(leer(join('fuente', 'html', nombre)));
    }
    return ''; // .js y .css
  });
}

export function montarPlantilla(nombrePlantilla) {
  const html = procesarMarcadores(leer(join('fuente', nombrePlantilla)).replaceAll('__ID__', 'prueba'));
  const documento = new DOMParser().parseFromString(html, 'text/html');
  document.title = documento.title;
  document.head.innerHTML = documento.head.innerHTML;
  document.body.innerHTML = documento.body.innerHTML;
  [...documento.body.attributes].forEach((a) => document.body.setAttribute(a.name, a.value));
  [...documento.documentElement.attributes].forEach((a) =>
    document.documentElement.setAttribute(a.name, a.value));
}

// Bloques JSON sueltos para cargar solo algunos archivos (p. ej. el cargador
// de contenido con un bloque corrupto o ausente).
export function montarBloquesContenido(bloques) {
  document.head.innerHTML = '<title>Byte IA (pruebas)</title>';
  document.body.innerHTML = Object.entries(bloques).map(([nombre, contenido]) => {
    const texto = typeof contenido === 'string' ? contenido : JSON.stringify(contenido);
    return `<script type="application/json" data-contenido="${nombre}">${texto.replace(/</g, '\\u003c')}</script>`;
  }).join('\n');
}

export function contenidoReal(nombre) {
  return JSON.parse(leer(join('contenido', nombre + '.json')));
}

// --- Simulaciones de API del navegador que jsdom no implementa -----------
// Registran lo que la aplicacion les pide para poder afirmar el resultado
// visible (texto hablado, archivo descargado, enlace abierto...), no solo
// que se llamo al mock.
export function instalarMocks(opciones = {}) {
  const registro = {
    hablado: [], descargas: [], enlacesAbiertos: [], compartido: [],
    portapapeles: [], vibraciones: [], confirmaciones: [], avisos: [],
    contextosCanvas: [], osciladores: [], peticiones: []
  };

  // Canvas 2D: contexto falso que acepta todo y recuerda las llamadas.
  const crearContexto = () => {
    const llamadas = [];
    const base = {
      canvas: null, llamadas,
      measureText: (t) => ({ width: String(t).length * 7 }),
      createLinearGradient: () => ({ addColorStop: () => {} }),
      createRadialGradient: () => ({ addColorStop: () => {} }),
      getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h })
    };
    const contexto = new Proxy(base, {
      get(objetivo, propiedad) {
        if (propiedad in objetivo) { return objetivo[propiedad]; }
        return (...args) => { llamadas.push([propiedad, ...args]); };
      },
      set(objetivo, propiedad, valor) { objetivo[propiedad] = valor; return true; }
    });
    registro.contextosCanvas.push(contexto);
    return contexto;
  };
  HTMLCanvasElement.prototype.getContext = function () {
    if (!this.__contextoFalso) {
      this.__contextoFalso = crearContexto();
      this.__contextoFalso.canvas = this;
    }
    return this.__contextoFalso;
  };
  HTMLCanvasElement.prototype.toBlob = function (callback, tipo) {
    callback(opciones.canvasSinArchivo ? null : new Blob(['png-falso'], { type: tipo || 'image/png' }));
  };
  HTMLCanvasElement.prototype.toDataURL = () => 'data:image/png;base64,ZmFsc28=';

  // Descargas por enlace temporal y URL de objeto.
  let contadorUrl = 0;
  const blobsPorUrl = new Map();
  URL.createObjectURL = (blob) => {
    const url = 'blob:prueba-' + (++contadorUrl);
    blobsPorUrl.set(url, blob);
    return url;
  };
  URL.revokeObjectURL = () => {};
  registro.blobsPorUrl = blobsPorUrl;
  const clicOriginal = HTMLAnchorElement.prototype.click;
  HTMLAnchorElement.prototype.click = function () {
    registro.descargas.push({ href: this.href, download: this.download });
  };
  registro.restaurarClic = () => { HTMLAnchorElement.prototype.click = clicOriginal; };

  window.open = (url, destino) => {
    registro.enlacesAbiertos.push({ url: String(url), destino });
    return opciones.ventanaBloqueada ? null : { closed: false, focus: () => {}, location: {} };
  };
  window.confirm = (mensaje) => {
    registro.confirmaciones.push(String(mensaje));
    return opciones.confirmar !== false;
  };
  window.alert = (mensaje) => { registro.avisos.push(String(mensaje)); };
  window.print = () => { registro.impreso = true; };
  window.scrollTo = () => {};
  // jsdom con pretendToBeVisual debería traerlo, pero el ámbito global del
  // proceso de pruebas no siempre lo expone; la aplicación lo llama sin
  // window. en js_mejoras.
  const raf = (callback) => setTimeout(() => callback(Date.now()), 16);
  window.requestAnimationFrame = raf;
  globalThis.requestAnimationFrame = raf;
  window.cancelAnimationFrame = (id) => clearTimeout(id);
  globalThis.cancelAnimationFrame = window.cancelAnimationFrame;
  Element.prototype.scrollIntoView = function () { registro.desplazadoA = this; };
  if (!Element.prototype.animate) {
    Element.prototype.animate = function () {
      return { finished: Promise.resolve(), cancel: () => {}, finish: () => {} };
    };
  }
  window.matchMedia = (consulta) => ({
    matches: Boolean(opciones.menosMovimiento) && /prefers-reduced-motion/.test(consulta),
    media: consulta, addEventListener: () => {}, removeEventListener: () => {},
    addListener: () => {}, removeListener: () => {}
  });

  // Diálogos: jsdom reciente los implementa; se garantiza showModal/close.
  if (typeof HTMLDialogElement !== 'undefined') {
    HTMLDialogElement.prototype.showModal = function () { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.show = function () { this.setAttribute('open', ''); };
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute('open');
      this.dispatchEvent(new Event('close'));
    };
  }

  // Voz: speechSynthesis con voces falsas configurables.
  class LocucionFalsa {
    constructor(texto) { this.text = texto; this.lang = ''; this.voice = null; this.rate = 1; }
  }
  window.SpeechSynthesisUtterance = LocucionFalsa;
  globalThis.SpeechSynthesisUtterance = LocucionFalsa;
  const voces = opciones.voces !== undefined ? opciones.voces : [
    { name: 'Voz ES', lang: 'es-ES', default: true, localService: true },
    { name: 'Voz CA', lang: 'ca-ES', default: false, localService: true }
  ];
  window.speechSynthesis = {
    getVoices: () => voces,
    speak: (locucion) => {
      registro.hablado.push(locucion);
      if (locucion.onend) { /* el test decide cuando terminar */ }
    },
    cancel: () => { registro.vozCancelada = (registro.vozCancelada || 0) + 1; },
    pause: () => {}, resume: () => {},
    addEventListener: () => {}, removeEventListener: () => {}
  };

  // Audio sintetizado (sonidos de Byte).
  class AudioContextFalso {
    constructor() { this.state = opciones.audioSuspendido ? 'suspended' : 'running'; this.currentTime = 0; this.destination = {}; }
    resume() { this.state = 'running'; return Promise.resolve(); }
    createOscillator() {
      const oscilador = {
        type: '', frequency: { value: 0, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
        connect: () => {}, start: () => {}, stop: () => {}
      };
      registro.osciladores.push(oscilador);
      return oscilador;
    }
    createGain() {
      return { gain: { value: 0, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} }, connect: () => {} };
    }
  }
  window.AudioContext = AudioContextFalso;

  Object.defineProperty(window.navigator, 'clipboard', {
    configurable: true,
    value: opciones.sinPortapapeles ? undefined : {
      writeText: (texto) => {
        registro.portapapeles.push(texto);
        return opciones.portapapelesFalla
          ? Promise.reject(new Error('sin permiso')) : Promise.resolve();
      }
    }
  });
  Object.defineProperty(window.navigator, 'vibrate', {
    configurable: true,
    value: (patron) => { registro.vibraciones.push(patron); return true; }
  });
  Object.defineProperty(window.navigator, 'share', {
    configurable: true,
    value: opciones.sinCompartir ? undefined : (datos) => {
      registro.compartido.push(datos);
      return opciones.compartirFalla
        ? Promise.reject(new Error('cancelado')) : Promise.resolve();
    }
  });
  Object.defineProperty(window.navigator, 'canShare', {
    configurable: true, value: () => true
  });

  // Red: fetch falso; por defecto responde 404 para que nada salga fuera.
  globalThis.fetch = vi.fn((url, init) => {
    registro.peticiones.push({ url: String(url), init });
    if (opciones.fetch) { return opciones.fetch(url, init); }
    return Promise.resolve({
      ok: false, status: 404,
      json: () => Promise.reject(new Error('no encontrado')),
      text: () => Promise.resolve('')
    });
  });

  if (typeof window.IntersectionObserver === 'undefined') {
    window.IntersectionObserver = class {
      observe() {} unobserve() {} disconnect() {}
    };
  }
  if (typeof window.ResizeObserver === 'undefined') {
    window.ResizeObserver = class {
      observe() {} unobserve() {} disconnect() {}
    };
  }
  // jsdom no implementa isContentEditable: se deriva del atributo, como
  // hace un navegador (hereda del ancestro editable mas cercano).
  Object.defineProperty(HTMLElement.prototype, 'isContentEditable', {
    configurable: true,
    get() {
      const editable = this.closest('[contenteditable]');
      return Boolean(editable) && editable.getAttribute('contenteditable') !== 'false';
    }
  });
  // Path2D (jsdom no lo tiene): registra las ordenes de trazado.
  globalThis.Path2D = class Path2D {
    constructor(d) { this.d = d || ''; this.ordenes = []; }
    moveTo(x, y) { this.ordenes.push(['moveTo', x, y]); }
    lineTo(x, y) { this.ordenes.push(['lineTo', x, y]); }
    arcTo(...a) { this.ordenes.push(['arcTo', ...a]); }
    arc(...a) { this.ordenes.push(['arc', ...a]); }
    ellipse(...a) { this.ordenes.push(['ellipse', ...a]); }
    rect(...a) { this.ordenes.push(['rect', ...a]); }
    closePath() { this.ordenes.push(['closePath']); }
    addPath(otro) { this.ordenes.push(['addPath', otro && otro.d]); }
  };
  HTMLMediaElement.prototype.play = function () { this.__reproduciendo = true; return Promise.resolve(); };
  HTMLMediaElement.prototype.pause = function () { this.__reproduciendo = false; };

  return registro;
}

// --- Carga de paginas / subconjuntos ---------------------------------------
// Importadores estaticos (para que Vite transforme cada archivo real) y
// orden exacto de concatenacion de cada plantilla (fuente/plantilla*.html).
// examen_docente.js va en la pagina privada del docente
// (fuente/plantilla_correccion.html, fuera del repo publico); se carga con
// unas claves falsas de prueba, nunca con las reales.
const CARGADORES = {
  'examen_alumno.js': () => import('../../../../fuente/js/examen_alumno.js'),
  'examen_docente.js': () => import('../../../../fuente/js/examen_docente.js'),
  'examen_logica.js': () => import('../../../../fuente/js/examen_logica.js'),
  'examen_preguntas.js': () => import('../../../../fuente/js/examen_preguntas.js'),
  'js_almacen.js': () => import('../../../../fuente/js/js_almacen.js'),
  'js_avatares.js': () => import('../../../../fuente/js/js_avatares.js'),
  'js_byte_cerebro.js': () => import('../../../../fuente/js/js_byte_cerebro.js'),
  'js_cargador_modulo.js': () => import('../../../../fuente/js/js_cargador_modulo.js'),
  'js_chat.js': () => import('../../../../fuente/js/js_chat.js'),
  'js_chispa.js': () => import('../../../../fuente/js/js_chispa.js'),
  'js_contenido.js': () => import('../../../../fuente/js/js_contenido.js'),
  'js_datos.js': () => import('../../../../fuente/js/js_datos.js'),
  'js_datos_examenes.js': () => import('../../../../fuente/js/js_datos_examenes.js'),
  'js_diploma.js': () => import('../../../../fuente/js/js_diploma.js'),
  'js_editor_avatar.js': () => import('../../../../fuente/js/js_editor_avatar.js'),
  'js_escuchar.js': () => import('../../../../fuente/js/js_escuchar.js'),
  'js_eventos.js': () => import('../../../../fuente/js/js_eventos.js'),
  'js_examenes_bloque.js': () => import('../../../../fuente/js/js_examenes_bloque.js'),
  'js_extras.js': () => import('../../../../fuente/js/js_extras.js'),
  'js_frases.js': () => import('../../../../fuente/js/js_frases.js'),
  'js_herramientas.js': () => import('../../../../fuente/js/js_herramientas.js'),
  'js_herramientas_logica.js': () => import('../../../../fuente/js/js_herramientas_logica.js'),
  'js_idioma.js': () => import('../../../../fuente/js/js_idioma.js'),
  'js_imagenes_video.js': () => import('../../../../fuente/js/js_imagenes_video.js'),
  'js_mejoras.js': () => import('../../../../fuente/js/js_mejoras.js'),
  'js_materia_generica.js': () => import('../../../../fuente/js/js_materia_generica.js'),
  'js_modulo_ai_herramientas.js': () => import('../../../../fuente/js/js_modulo_ai_herramientas.js'),
  'js_motores.js': () => import('../../../../fuente/js/js_motores.js'),
  'js_motores_juegos.js': () => import('../../../../fuente/js/js_motores_juegos.js'),
  'js_navegacion.js': () => import('../../../../fuente/js/js_navegacion.js'),
  'js_nucleo_modulo.js': () => import('../../../../fuente/js/js_nucleo_modulo.js'),
  'js_traducciones_ca.js': () => import('../../../../fuente/js/js_traducciones_ca.js'),
  'js_ui_comun.js': () => import('../../../../fuente/js/js_ui_comun.js')
};

export const PAGINAS = {
  indice: [
    'js_contenido.js', 'js_nucleo_modulo.js', 'js_cargador_modulo.js',
    'js_datos.js', 'js_datos_examenes.js', 'js_frases.js', 'js_avatares.js',
    'js_almacen.js', 'js_chispa.js', 'js_navegacion.js',
    'js_editor_avatar.js', 'js_ui_comun.js', 'js_motores_juegos.js',
    'js_motores.js', 'js_examenes_bloque.js', 'js_diploma.js',
    'js_extras.js', 'js_chat.js', 'js_byte_cerebro.js',
    'js_herramientas_logica.js', 'js_modulo_ai_herramientas.js',
    'js_herramientas.js', 'js_mejoras.js', 'js_escuchar.js',
    'js_imagenes_video.js', 'js_eventos.js', 'js_traducciones_ca.js',
    'js_idioma.js'
  ],
  examen: [
    'js_contenido.js', 'js_ui_comun.js', 'examen_preguntas.js',
    'examen_logica.js', 'examen_alumno.js', 'js_traducciones_ca.js',
    'js_idioma.js'
  ],
  materia: ['js_materia_generica.js'],
  docente: [
    'js_contenido.js', 'js_ui_comun.js', 'examen_preguntas.js',
    'examen_logica.js', 'examen_docente.js', 'js_traducciones_ca.js',
    'js_idioma.js'
  ]
};

// Fusiona los objetos expositores de cada archivo en uno solo, con
// getter/setter vivos (el ultimo archivo que define un nombre gana, como en
// la concatenacion).
function fusionar(modulos) {
  const aplicacion = {};
  modulos.forEach((modulo) => {
    Object.keys(modulo).forEach((nombre) => {
      Object.defineProperty(aplicacion, nombre, {
        enumerable: true, configurable: true,
        get: () => modulo[nombre],
        set: (v) => { modulo[nombre] = v; }
      });
    });
  });
  return aplicacion;
}

async function importarEnOrden(archivos) {
  const modulos = [];
  for (const archivo of archivos) {
    const modulo = await CARGADORES[archivo]();
    modulos.push(modulo.default);
  }
  return fusionar(modulos);
}

export async function cargarPagina(pagina, opciones = {}) {
  vi.resetModules();
  const registro = instalarMocks(opciones.mocks || {});
  if (pagina === 'indice') { montarPlantilla('plantilla.html'); }
  else if (pagina === 'examen') { montarPlantilla('plantilla_examen.html'); }
  else if (pagina === 'materia') { montarPlantilla('plantilla_materia.html'); }
  else if (pagina === 'docente') {
    montarPlantilla('plantilla_examen.html');
    if (opciones.domDocente) { opciones.domDocente(); }
    globalThis.CLAVES_DEL_EXAMEN = opciones.claves || {};
  }
  if (opciones.antesDeCargar) { opciones.antesDeCargar(); }
  const aplicacion = await importarEnOrden(PAGINAS[pagina]);
  return { aplicacion, registro };
}

export async function cargarArchivos(archivos, opciones = {}) {
  vi.resetModules();
  const registro = instalarMocks(opciones.mocks || {});
  if (opciones.bloques) { montarBloquesContenido(opciones.bloques); }
  if (opciones.antesDeCargar) { opciones.antesDeCargar(); }
  const aplicacion = await importarEnOrden(archivos);
  return { aplicacion, registro };
}

// Espera a que se vacien microtareas y temporizadores de 0 ms reales.
export async function esperar(ms = 0) {
  await new Promise((resolver) => setTimeout(resolver, ms));
}

// --- Respuestas desde el JSON de contenido (sin marcas en el DOM) ----------
// La web pública ya no emite data-correcta/data-error (QA-04/SEG-03): los
// tests localizan la respuesta correcta por su texto según contenido/es,
// igual que el jugador automático de navegador (comun_navegador.py).
let respuestasCache = null;
function respuestasJson() {
  if (respuestasCache) { return respuestasCache; }
  const datos = contenidoReal('es/datos');
  const correctas = new Set(); const incorrectas = new Set();
  const conError = new Set(); const sinError = new Set(); const tarjetas = {};
  const recorrer = (nodo) => {
    if (Array.isArray(nodo)) { nodo.forEach(recorrer); return; }
    if (!nodo || typeof nodo !== 'object') { return; }
    if (nodo.correcta === true && nodo.texto) { correctas.add(nodo.texto); }
    if (nodo.correcta === false && nodo.texto) { incorrectas.add(nodo.texto); }
    if (nodo.error === true && nodo.etiqueta) { conError.add(nodo.etiqueta); }
    if (nodo.error === false && nodo.etiqueta) { sinError.add(nodo.etiqueta); }
    if (nodo.nombre && nodo.categoria) { tarjetas[nodo.nombre] = nodo.categoria; }
    Object.values(nodo).forEach(recorrer);
  };
  recorrer(datos);
  respuestasCache = { correctas, incorrectas, conError, sinError, tarjetas };
  return respuestasCache;
}

const normalizarTexto = (s) => (s || '').replace(/\s+/g, ' ').trim();
function buscarBoton(raiz, textos, selector) {
  const candidatos = [...raiz.querySelectorAll(selector)].filter((b) => {
    const t = normalizarTexto(b.textContent);
    return [...textos].some((x) => t.includes(normalizarTexto(x)));
  });
  return candidatos.find((b) => !b.disabled) || candidatos[0] || null;
}

export function botonCorrecto(raiz, selector = 'button') {
  return buscarBoton(raiz, respuestasJson().correctas, selector);
}
export function botonIncorrecto(raiz, selector = 'button') {
  return buscarBoton(raiz, respuestasJson().incorrectas, selector);
}
export function botonTarjeta(raiz, correcta = true) {
  const nombre = raiz.querySelector('.nombre-tarjeta');
  const categoria = nombre ? respuestasJson().tarjetas[normalizarTexto(nombre.textContent)] : null;
  const botones = [...raiz.querySelectorAll('[data-valor]')];
  return botones.find((b) => !b.disabled && (b.getAttribute('data-valor') === categoria) === correcta)
    || botones.find((b) => (b.getAttribute('data-valor') === categoria) === correcta) || null;
}
export function zonasConError(raiz) {
  return [...raiz.querySelectorAll('.zona-caza')]
    .filter((z) => respuestasJson().conError.has(z.getAttribute('aria-label')));
}
export function zonaSinError(raiz) {
  return [...raiz.querySelectorAll('.zona-caza')]
    .find((z) => respuestasJson().sinError.has(z.getAttribute('aria-label'))) || null;
}
