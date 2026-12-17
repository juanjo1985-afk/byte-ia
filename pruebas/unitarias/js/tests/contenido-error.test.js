// Pruebas de los errores de arranque de js_contenido.js: bloque ausente o JSON
// corrupto.
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarArchivos } from '../ayuda/cargar.js';

let aplicacion;
beforeAll(async () => {
  ({ aplicacion } = await cargarArchivos(['js_contenido.js'], {
    bloques: { 'es/textos': {}, 'es/roto': '{esto no es json' }
  }));
});

describe('js_contenido: errores de arranque', () => {
  it('bloque ausente: lanza y pinta aviso visible en castellano', () => {
    expect(() => aplicacion.contenidoJSON('es/no-existe')).toThrow(/Falta el bloque/);
    const aviso = document.getElementById('error-contenido');
    expect(aviso).not.toBeNull();
    expect(aviso.getAttribute('role')).toBe('alert');
    expect(aviso.textContent).toMatch(/Ha habido un problema/);
    expect(aviso.textContent).toContain('es/no-existe');
  });

  it('JSON corrupto: lanza con el nombre y no duplica el aviso', () => {
    expect(() => aplicacion.contenidoJSON('es/roto')).toThrow(/Contenido JSON corrupto en es\/roto/);
    expect(document.querySelectorAll('#error-contenido')).toHaveLength(1);
  });

  it('mostrarErrorContenido no explota sin body util', () => {
    document.getElementById('error-contenido').remove();
    aplicacion.mostrarErrorContenido('es/x');
    expect(document.getElementById('error-contenido').textContent).toContain('es/x');
  });
});
