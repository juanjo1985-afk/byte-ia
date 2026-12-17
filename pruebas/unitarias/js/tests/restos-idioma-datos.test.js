// Pruebas de restos de js_idioma.js (selector, observador y errores), de los
// datos y del cargador por dirección.
import { describe, expect, it, vi } from 'vitest';
import { cargarArchivos, contenidoReal, esperar } from '../ayuda/cargar.js';

const bloques = () => ({
  'es/textos': contenidoReal('es/textos'),
  'ca/traducciones': contenidoReal('ca/traducciones'),
  'es/datos': contenidoReal('es/datos'),
  'es/examenes-bloque': contenidoReal('es/examenes-bloque'),
  'es/herramientas': contenidoReal('es/herramientas')
});

describe('restos idioma: selector, observador y errores', () => {
  it('selector clic, mutaciones excluidas, desconectadas y ancestro en cola', async () => {
    history.replaceState(null, '', '/?idioma=ca');
    localStorage.clear();
    await cargarArchivos(
      ['js_contenido.js', 'js_traducciones_ca.js', 'js_idioma.js'],
      {
        bloques: bloques(),
        antesDeCargar() {
          document.body.innerHTML += `
            <div class="selector-idioma">
              <button data-idioma-opcion="es">ES</button>
              <button data-idioma-opcion="ca">CA</button>
            </div>
            <div data-no-traducir><p id="protegido">Saltar al contenido</p></div>
            <p id="normal">Saltar al contenido</p>
            <input id="campo" placeholder="   ">`;
        }
      });
    expect(document.getElementById('normal').textContent).toBe('Saltar al contingut');
    const protegido = document.getElementById('protegido');
    protegido.textContent = 'Saltar al contenido';
    const suelto = document.createElement('p');
    suelto.textContent = 'Saltar al contenido';
    document.body.appendChild(suelto);
    suelto.remove();
    const padre = document.createElement('div');
    padre.innerHTML = '<p id="hijo">Saltar al contenido</p>';
    document.body.appendChild(padre);
    padre.querySelector('#hijo').setAttribute('title', 'Saltar al contenido');
    padre.querySelector('#hijo').firstChild.nodeValue = 'Saltar al contenido';
    await esperar(30);
    expect(protegido.textContent).toBe('Saltar al contenido');
    expect(padre.querySelector('#hijo').textContent).toBe('Saltar al contingut');
    document.querySelector('[data-idioma-opcion="es"]').click();
    expect(localStorage.getItem('byte-ia-idioma')).toBe('es');
  });

  it('sin MutationObserver reaplicar no rompe; URL que lanza recarga', async () => {
    history.replaceState(null, '', '/?idioma=ca');
    const observador = window.MutationObserver;
    delete window.MutationObserver;
    try {
      await cargarArchivos(
        ['js_contenido.js', 'js_traducciones_ca.js', 'js_idioma.js'],
        {
          bloques: bloques(),
          antesDeCargar() {
            document.body.innerHTML += '<p id="normal2">Saltar al contenido</p>';
          }
        });
      window.BYTE_IA_APLICAR_TRADUCCIONES();
      expect(document.getElementById('normal2').textContent).toBe('Saltar al contingut');
    } finally {
      window.MutationObserver = observador;
    }
    const URLOriginal = globalThis.URL;
    globalThis.URL = class { constructor() { throw new Error('sin URL'); } };
    try {
      window.cambiarIdioma('es');
    } finally {
      globalThis.URL = URLOriginal;
    }
    expect(localStorage.getItem('byte-ia-idioma')).toBe('es');
  });

  it('direccion y almacenamiento que lanzan caen a castellano', async () => {
    history.replaceState(null, '', '/?idioma=ca');
    const parametrosOriginales = globalThis.URLSearchParams;
    globalThis.URLSearchParams = class { constructor() { throw new Error('sin params'); } };
    const leerGuardadoOriginal = Storage.prototype.getItem;
    Storage.prototype.getItem = () => { throw new Error('sin almacen'); };
    try {
      await cargarArchivos(
        ['js_contenido.js', 'js_traducciones_ca.js', 'js_idioma.js'],
        { bloques: bloques() });
      expect(window.BYTE_IA_IDIOMA).toBe('es');
    } finally {
      globalThis.URLSearchParams = parametrosOriginales;
      Storage.prototype.getItem = leerGuardadoOriginal;
    }
    history.replaceState(null, '', '/');
  });
});

describe('restos idioma sin diccionario', () => {
  it('mutacion sin diccionario no traduce ni rompe', async () => {
    history.replaceState(null, '', '/?idioma=ca');
    delete window.BYTE_IA_CA;
    await cargarArchivos(
      ['js_contenido.js', 'js_idioma.js'],
      {
        bloques: bloques(),
        antesDeCargar() {
          document.body.innerHTML += '<p id="sin-dicc">Saltar al contenido</p>';
        }
      });
    const nuevo = document.createElement('p');
    nuevo.textContent = 'Saltar al contenido';
    document.body.appendChild(nuevo);
    await esperar(30);
    expect(nuevo.textContent).toBe('Saltar al contenido');
    history.replaceState(null, '', '/');
  });
});

describe('restos datos y cargador por URL', () => {
  it('datos sin nucleo y examenes sin modulo activo', async () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'ByteModulos');
    delete globalThis.ByteModulos;
    try {
      const { aplicacion } = await cargarArchivos(
        ['js_contenido.js', 'js_datos.js', 'js_datos_examenes.js'],
        { bloques: bloques() });
      expect(aplicacion.listaMisiones).toHaveLength(42);
      expect(aplicacion.EXAMENES_DE_BLOQUE).toBeTruthy();
    } finally {
      if (descriptor) { Object.defineProperty(globalThis, 'ByteModulos', descriptor); }
    }
    const { aplicacion: sub } = await cargarArchivos(
      ['js_contenido.js', 'js_nucleo_modulo.js', 'js_datos_examenes.js'],
      { bloques: bloques() });
    expect(sub.ByteModulos.activo()).toBeNull();
    expect(sub.PREGUNTAS_POR_EXAMEN).toBeGreaterThan(0);
  });

  it('fuente teoria desde URL y URLSearchParams que lanza', async () => {
    history.replaceState(null, '', '/?teoria=json');
    localStorage.clear();
    let { aplicacion } = await cargarArchivos(
      ['js_contenido.js', 'js_cargador_modulo.js'], { bloques: bloques() });
    expect(aplicacion.ByteCargadorModulo.obtenerFuenteTeoria()).toBe('json');
    expect(aplicacion.ByteCargadorModulo.necesitaPrecargaJson()).toBe(true);
    const parametrosOriginales = globalThis.URLSearchParams;
    globalThis.URLSearchParams = class { constructor() { throw new Error('sin params'); } };
    try {
      ({ aplicacion } = await cargarArchivos(
        ['js_contenido.js', 'js_cargador_modulo.js'], { bloques: bloques() }));
      expect(aplicacion.ByteCargadorModulo.obtenerFuenteTeoria()).toBe('html');
    } finally {
      globalThis.URLSearchParams = parametrosOriginales;
      history.replaceState(null, '', '/');
    }
  });

  it('detectar datos con patron de ancho cero no se cuelga', async () => {
    const { aplicacion } = await cargarArchivos(
      ['js_contenido.js', 'js_herramientas_logica.js'], { bloques: bloques() });
    aplicacion.PATRONES_DE_DATOS.push({
      tipo: 'edad', prioridad: 0, grupo: 0, expresion: /(?=a)/g
    });
    expect(aplicacion.detectarDatosPersonales('banana')).toEqual([]);
    aplicacion.PATRONES_DE_DATOS.pop();
  });
});
