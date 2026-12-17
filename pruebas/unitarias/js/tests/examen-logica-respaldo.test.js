// Pruebas de los respaldos de examen_logica.js cuando no se ha cargado
// js_ui_comun.js.
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarArchivos, contenidoReal } from '../ayuda/cargar.js';

let aplicacion;
beforeAll(async () => {
  // Sin js_ui_comun.js: examen_logica define sus respaldos. En el navegador
  // serian globales implicitos; aqui se predeclaran para el modo estricto ESM.
  globalThis.porId = undefined;
  globalThis.crearNodo = undefined;
  globalThis.abrirDialogo = undefined;
  globalThis.cerrarDialogo = undefined;
  ({ aplicacion } = await cargarArchivos(['js_contenido.js', 'examen_logica.js'], {
    bloques: { 'es/textos': contenidoReal('es/textos') },
    mocks: { sinPortapapeles: true }
  }));
});

describe('examen_logica sin ui_comun (respaldos)', () => {
  it('porId, crearNodo y dialogos de respaldo funcionan', () => {
    document.body.innerHTML += '<dialog id="d-respaldo"></dialog><div id="x-respaldo"></div>';
    expect(globalThis.porId('x-respaldo').id).toBe('x-respaldo');
    const nodo = globalThis.crearNodo('p', 'clase', 'texto');
    expect(nodo.className).toBe('clase');
    expect(nodo.textContent).toBe('texto');
    expect(globalThis.crearNodo('p').textContent).toBe('');
    globalThis.abrirDialogo('d-respaldo');
    expect(document.getElementById('d-respaldo').hasAttribute('open')).toBe(true);
    globalThis.cerrarDialogo('d-respaldo');
    expect(document.getElementById('d-respaldo').hasAttribute('open')).toBe(false);
    globalThis.abrirDialogo('no-esta');
    globalThis.cerrarDialogo('no-esta');
    const dialogo = document.getElementById('d-respaldo');
    dialogo.showModal = undefined;
    dialogo.close = undefined;
    globalThis.abrirDialogo('d-respaldo');
    expect(dialogo.hasAttribute('open')).toBe(true);
    globalThis.cerrarDialogo('d-respaldo');
    expect(dialogo.hasAttribute('open')).toBe(false);
  });

  it('sin portapapeles, copiar ensena la caja seleccionada', async () => {
    const caja = document.createElement('textarea');
    caja.value = 'contenido';
    caja.hidden = true;
    document.body.appendChild(caja);
    await expect(aplicacion.copiarAlPortapapeles('contenido', caja)).resolves.toBe(false);
    expect(caja.hidden).toBe(false);
  });

  it('almacenamiento que lanza no rompe guardar/leer/borrar', () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new Error('lleno'); };
    expect(() => aplicacion.guardarAlmacenado('k', 1)).not.toThrow();
    Storage.prototype.setItem = original;
    const originalRemove = Storage.prototype.removeItem;
    Storage.prototype.removeItem = () => { throw new Error('no'); };
    expect(() => aplicacion.borrarAlmacenado('k')).not.toThrow();
    Storage.prototype.removeItem = originalRemove;
  });
});
