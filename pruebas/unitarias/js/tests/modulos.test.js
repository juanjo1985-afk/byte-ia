// Pruebas de js_nucleo_modulo.js (registro de módulos) y de
// js_cargador_modulo.js (validación, índice y fuente de teoría).
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cargarArchivos, cargarPagina, contenidoReal } from '../ayuda/cargar.js';

let aplicacion;
let registro;
let fetchOriginal;

function respuestaJson(datos, ok = true) {
  return Promise.resolve({ ok, json: () => Promise.resolve(datos) });
}

beforeAll(async () => {
  ({ aplicacion, registro } = await cargarPagina('indice'));
  fetchOriginal = globalThis.fetch;
});

afterEach(() => {
  globalThis.fetch = fetchOriginal;
  localStorage.removeItem('byte-ia-fuente-teoria');
  vi.restoreAllMocks();
});

describe('js_nucleo_modulo: registro de modulos', () => {
  it('modulo real ai-criterio registrado y activo', () => {
    expect(aplicacion.ByteModulos.listar()).toContain('ai-criterio');
    const activo = aplicacion.ByteModulos.activo();
    expect(activo.id).toBe('ai-criterio');
    expect(activo.totalMisiones).toBe(42);
    expect(activo.totalEstrellas).toBe(126);
    expect(activo.familia).toBe('AI');
  });

  it('registrar valida, completa valores y activar aplica globales', () => {
    expect(() => aplicacion.ByteModulos.registrar(null)).toThrow();
    expect(() => aplicacion.ByteModulos.registrar({})).toThrow();
    expect(() => aplicacion.ByteModulos.registrar({ id: 'x' })).toThrow(/misiones|etapas/i);
    expect(() => aplicacion.ByteModulos.registrar({ id: 'x', misiones: [] })).toThrow();
    const modulo = aplicacion.ByteModulos.registrar({
      id: 'otro-tema', nombre: 'Otro', misiones: [{ numero: 1 }], etapas: [{ numero: 1 }]
    });
    expect(modulo).toMatchObject({
      estrellasPorMision: 3, totalMisiones: 1, totalEstrellas: 3,
      glosario: [], examenes: null, diploma: {}, meta: {}, familia: 'OTRA'
    });
    expect(aplicacion.ByteModulos.activo().id).toBe('ai-criterio');
    aplicacion.ByteModulos.activar('otro-tema');
    expect(window.BYTE_MODULO_ACTIVO.id).toBe('otro-tema');
    expect(window.BYTE_TOTAL_MISIONES).toBe(1);
    expect(window.BYTE_CLAVE_ALMACEN).toBe('byte-modulo-otro-tema-perfiles');
    expect(window.BYTE_NOMBRE_GUIA).toBe('Byte');
    expect(() => aplicacion.ByteModulos.activar('no-existe')).toThrow();
    const conTodo = aplicacion.ByteModulos.registrar({
      id: 'ai-extra', nombre: 'Extra', totalMisiones: 2, estrellasPorMision: 5,
      misiones: [{ numero: 1 }, { numero: 2 }], etapas: [],
      glosario: [{ termino: 'x' }], examenes: { a: 1 }, diploma: { titulo: 'D' },
      meta: { nombreGuia: 'Guia' }, claveAlmacen: 'clave-x', familia: 'AI'
    });
    expect(conTodo.totalEstrellas).toBe(10);
    aplicacion.ByteModulos.activar('ai-extra');
    expect(window.BYTE_CLAVE_ALMACEN).toBe('clave-x');
    expect(window.BYTE_NOMBRE_GUIA).toBe('Guia');
    expect(window.BYTE_LISTA_GLOSARIO).toHaveLength(1);
    aplicacion.ByteModulos.activar('ai-criterio');
    aplicacion.ByteModulos.aplicarGlobales();
    expect(window.BYTE_MODULO_ACTIVO.id).toBe('ai-criterio');
  });
});

describe('js_cargador_modulo: validacion e indice', () => {
  it('describir esquema y validar resumen bueno y malo', () => {
    const esquema = aplicacion.ByteCargadorModulo.describirEsquema();
    expect(esquema.requeridosModulo).toContain('misiones');
    expect(esquema.tiposActividadConocidos).toContain('laboratorio');
    expect(aplicacion.ByteCargadorModulo.validarResumen(null).valido).toBe(false);
    expect(aplicacion.ByteCargadorModulo.validarResumen('texto').valido).toBe(false);
    const bueno = {
      id: 'm', nombre: 'M', totalMisiones: 2, etapas: [],
      misiones: [{ numero: 1, etapa: 1, titulo: 'A' }, { numero: 2, etapa: 1, titulo: 'B' }]
    };
    expect(aplicacion.ByteCargadorModulo.validarResumen(bueno)).toEqual({ valido: true, errores: [] });
    const malo = aplicacion.ByteCargadorModulo.validarResumen({
      id: 'm', totalMisiones: 3, misiones: [{ numero: 1 }, null]
    });
    expect(malo.valido).toBe(false);
    expect(malo.errores.length).toBeGreaterThanOrEqual(5);
    const noLista = aplicacion.ByteCargadorModulo.validarResumen({
      id: 'm', nombre: 'M', totalMisiones: 1, etapas: [], misiones: 'no'
    });
    expect(noLista.valido).toBe(false);
    const sinMisiones = aplicacion.ByteCargadorModulo.validarResumen({ id: 'm' });
    expect(sinMisiones.valido).toBe(false);
  });

  it('aplicar indice sobre lista con tipos y estados', () => {
    const lista = [{ numero: 1 }, { numero: 2 }, { numero: 3 }];
    const tocadas = aplicacion.ByteCargadorModulo.aplicarIndiceSobreLista({
      misiones: [
        { numero: 1, tipoActividad: 'tarjetas', estadoMigracion: 'hecha' },
        { numero: 2, tipoActividad: 'pendiente-migracion' },
        null, { tipoActividad: 'caza' }
      ]
    }, lista);
    expect(tocadas).toBe(2);
    expect(lista[0]).toMatchObject({ tipoActividad: 'tarjetas', estadoMigracion: 'hecha' });
    expect(lista[1].tipoActividad).toBeUndefined();
    expect(aplicacion.ByteCargadorModulo.aplicarIndiceSobreLista(null, lista)).toBe(0);
    expect(aplicacion.ByteCargadorModulo.aplicarIndiceSobreLista({}, lista)).toBe(0);
    expect(aplicacion.ByteCargadorModulo.aplicarIndiceSobreLista({ misiones: [] }, 'no')).toBe(0);
  });

  it('cargar modulo json bueno, invalido, 404 y error de red', async () => {
    const bueno = {
      id: 'm', nombre: 'M', totalMisiones: 1, etapas: [],
      misiones: [{ numero: 1, etapa: 1, titulo: 'A' }]
    };
    globalThis.fetch = vi.fn(() => respuestaJson(bueno));
    await expect(aplicacion.ByteCargadorModulo.cargarModuloJson()).resolves.toEqual(bueno);
    expect(globalThis.fetch).toHaveBeenCalledWith(
      'modulos/ai-criterio/modulo.json', { credentials: 'same-origin' });
    globalThis.fetch = vi.fn(() => respuestaJson(bueno));
    await expect(aplicacion.ByteCargadorModulo.cargarModuloJson('otra/ruta.json')).resolves.toEqual(bueno);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    globalThis.fetch = vi.fn(() => respuestaJson({ id: 'm' }));
    await expect(aplicacion.ByteCargadorModulo.cargarModuloJson()).resolves.toBeNull();
    expect(console.warn).toHaveBeenCalled();
    globalThis.fetch = vi.fn(() => respuestaJson(bueno, false));
    await expect(aplicacion.ByteCargadorModulo.cargarModuloJson()).resolves.toBeNull();
    globalThis.fetch = vi.fn(() => Promise.reject(new Error('red')));
    await expect(aplicacion.ByteCargadorModulo.cargarModuloJson()).resolves.toBeNull();
    globalThis.fetch = undefined;
    await expect(aplicacion.ByteCargadorModulo.cargarModuloJson()).resolves.toBeNull();
    // Abierta como archivo local no se intenta descargar nada (sin error de consola).
    globalThis.fetch = vi.fn(() => respuestaJson(bueno));
    const ubicacionOriginal = window.location;
    Object.defineProperty(window, 'location', {
      configurable: true, value: { protocol: 'file:', search: '', href: 'file:///index.html' }
    });
    try {
      await expect(aplicacion.ByteCargadorModulo.cargarModuloJson()).resolves.toBeNull();
      expect(globalThis.fetch).not.toHaveBeenCalled();
    } finally {
      Object.defineProperty(window, 'location', { configurable: true, value: ubicacionOriginal });
    }
  });

  it('intentar aplicar indice con fetch bueno, 404 y error', async () => {
    globalThis.fetch = vi.fn(() => respuestaJson({
      misiones: [{ numero: 1, tipoActividad: 'tarjetas', estadoMigracion: 'ok' }]
    }));
    await expect(aplicacion.ByteCargadorModulo.intentarAplicarIndiceDelModulo()).resolves.toBe(1);
    expect(aplicacion.listaMisiones[0].tipoActividad).toBe('tarjetas');
    globalThis.fetch = vi.fn(() => respuestaJson({}, false));
    await expect(aplicacion.ByteCargadorModulo.intentarAplicarIndiceDelModulo()).resolves.toBe(0);
    globalThis.fetch = vi.fn(() => Promise.reject(new Error('red')));
    await expect(aplicacion.ByteCargadorModulo.intentarAplicarIndiceDelModulo()).resolves.toBe(0);
    globalThis.fetch = undefined;
    await expect(aplicacion.ByteCargadorModulo.intentarAplicarIndiceDelModulo()).resolves.toBe(0);
  });
});

describe('js_cargador_modulo: fuente de teoria y HTML json', () => {
  it('fuente por defecto, guardada, invalida y fijar', () => {
    expect(aplicacion.ByteCargadorModulo.obtenerFuenteTeoria()).toBe('html');
    expect(aplicacion.ByteCargadorModulo.necesitaPrecargaJson()).toBe(false);
    expect(aplicacion.ByteCargadorModulo.fijarFuenteTeoria('JSON')).toBe('json');
    expect(localStorage.getItem('byte-ia-fuente-teoria')).toBe('json');
    expect(aplicacion.ByteCargadorModulo.obtenerFuenteTeoria()).toBe('json');
    expect(aplicacion.ByteCargadorModulo.necesitaPrecargaJson()).toBe(true);
    expect(aplicacion.ByteCargadorModulo.fijarFuenteTeoria('auto', { vaciarMemoria: true })).toBe('auto');
    expect(() => aplicacion.ByteCargadorModulo.fijarFuenteTeoria('inventada')).toThrow();
    expect(() => aplicacion.ByteCargadorModulo.fijarFuenteTeoria()).toThrow();
    localStorage.setItem('byte-ia-fuente-teoria', 'rara');
    expect(aplicacion.ByteCargadorModulo.obtenerFuenteTeoria()).toBe('html');
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = () => { throw new Error('sin almacen'); };
    expect(aplicacion.ByteCargadorModulo.obtenerFuenteTeoria()).toBe('html');
    Storage.prototype.getItem = original;
    const originalSet = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new Error('sin almacen'); };
    expect(aplicacion.ByteCargadorModulo.fijarFuenteTeoria('html')).toBe('html');
    Storage.prototype.setItem = originalSet;
  });

  it('html teoria desde json escapa y compone bloques', () => {
    expect(aplicacion.ByteCargadorModulo.htmlTeoriaDesdeJson(null)).toBeNull();
    expect(aplicacion.ByteCargadorModulo.htmlTeoriaDesdeJson({})).toBeNull();
    expect(aplicacion.ByteCargadorModulo.htmlTeoriaDesdeJson({ teoria: {} })).toBeNull();
    const html = aplicacion.ByteCargadorModulo.htmlTeoriaDesdeJson({
      teoria: {
        titulo: 'Titulo <b>',
        bloques: [
          { titulo: 'Parte', texto: 'Texto & mas' },
          { texto: 'Solo texto' },
          { titulo: 'Solo titulo' },
          {}
        ],
        textoPlano: 'Primer parrafo\ncon salto\n\n\nSegundo "parrafo"',
        cierre: 'Cierre',
        puede: ['Puede <esto>'],
        noPuede: ['No puede'],
        nota: 'interno'
      }
    });
    expect(html).toContain('<h2>Titulo &lt;b&gt;</h2>');
    expect(html).toContain('<h3>Parte</h3>');
    expect(html).toContain('Texto &amp; mas');
    expect(html).toContain('Primer parrafo<br>con salto');
    expect(html).toContain('&quot;parrafo&quot;');
    expect(html).toContain('<li>Puede &lt;esto&gt;</li>');
    expect(html).not.toContain('interno');
    expect(aplicacion.ByteCargadorModulo.htmlTeoriaDesdeJson(
      { teoria: { textoPlano: '\n\n  \n\n' } })).toBeNull();
  });

  it('precargar teorias, cache, resolver json y respaldo html', async () => {
    aplicacion.ByteCargadorModulo.fijarFuenteTeoria('json', { vaciarMemoria: true });
    expect(aplicacion.ByteCargadorModulo.obtenerTeoriaJsonEnMemoria(1)).toBeNull();
    expect(aplicacion.ByteCargadorModulo.resolverHtmlTeoria(aplicacion.listaMisiones[0]).origen).toBe('html');
    expect(aplicacion.ByteCargadorModulo.resolverHtmlTeoria(null)).toEqual({ html: '', origen: 'html' });
    globalThis.fetch = vi.fn((url) => {
      const numero = Number(url.match(/mision-(\d+)\.json/)[1]);
      if (numero > 2) { return respuestaJson(null, false); }
      return respuestaJson({ teoria: { titulo: 'Mision ' + numero, textoPlano: 'Texto ' + numero } });
    });
    await expect(aplicacion.ByteCargadorModulo.precargarTeoriasJson(true)).resolves.toBe(2);
    expect(aplicacion.ByteCargadorModulo.obtenerTeoriaJsonEnMemoria(1).teoria.titulo).toBe('Mision 1');
    const resuelta = aplicacion.ByteCargadorModulo.resolverHtmlTeoria(aplicacion.listaMisiones[0]);
    expect(resuelta.origen).toBe('json');
    expect(resuelta.html).toContain('Texto 1');
    globalThis.fetch = vi.fn(() => Promise.reject(new Error('red')));
    await expect(aplicacion.ByteCargadorModulo.precargarTeoriasJson(true)).resolves.toBe(0);
    globalThis.fetch = undefined;
    await expect(aplicacion.ByteCargadorModulo.precargarTeoriasJson()).resolves.toBe(0);
    aplicacion.ByteCargadorModulo.fijarFuenteTeoria('html', { vaciarMemoria: true });
    expect(aplicacion.ByteCargadorModulo.resolverHtmlTeoria(aplicacion.listaMisiones[0]).origen).toBe('html');
    expect(aplicacion.ByteCargadorModulo.obtenerTeoriaJsonEnMemoria(1)).toBeNull();
  });

  it('precarga con cache llena no vuelve a pedir salvo forzada', async () => {
    globalThis.fetch = vi.fn(() => respuestaJson(
      { teoria: { textoPlano: 'Texto' } }));
    await expect(aplicacion.ByteCargadorModulo.precargarTeoriasJson(true)).resolves.toBe(42);
    globalThis.fetch = vi.fn(() => respuestaJson(null, false));
    await expect(aplicacion.ByteCargadorModulo.precargarTeoriasJson()).resolves.toBe(42);
    expect(globalThis.fetch).not.toHaveBeenCalled();
    aplicacion.ByteCargadorModulo.fijarFuenteTeoria('html', { vaciarMemoria: true });
  });
});

describe('subconjunto sin listaMisiones ni modulo activo', () => {
  it('nucleo sin activo y cargador sin fetch ni lista', async () => {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'listaMisiones');
    delete globalThis.listaMisiones;
    try {
      const { aplicacion: sub } = await cargarArchivos(
        ['js_contenido.js', 'js_nucleo_modulo.js', 'js_cargador_modulo.js'],
        { bloques: { 'es/textos': contenidoReal('es/textos') } });
      expect(sub.ByteModulos.activo()).toBeNull();
      expect(sub.ByteModulos.listar()).toEqual([]);
      sub.ByteModulos.aplicarGlobales();
      const modulo = sub.ByteModulos.registrar({
        id: 'solo', nombre: 'Solo', misiones: [], etapas: []
      });
      expect(sub.ByteModulos.activo()).toBe(modulo);
      globalThis.fetch = undefined;
      await expect(sub.ByteCargadorModulo.intentarAplicarIndiceDelModulo()).resolves.toBe(0);
      await expect(sub.ByteCargadorModulo.precargarTeoriasJson()).resolves.toBe(0);
      globalThis.fetch = vi.fn(() => respuestaJson({ teoria: { textoPlano: 'T' } }));
      await expect(sub.ByteCargadorModulo.precargarTeoriasJson(true)).resolves.toBe(42);
      expect(globalThis.fetch.mock.calls[0][0]).toContain('mision-01.json');
      expect(globalThis.fetch.mock.calls.at(-1)[0]).toContain('mision-42.json');
    } finally {
      if (descriptor) { Object.defineProperty(globalThis, 'listaMisiones', descriptor); }
    }
  });
});
