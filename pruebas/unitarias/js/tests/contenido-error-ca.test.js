// Prueba del aviso de error de js_contenido.js cuando el idioma es el catalán.
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarArchivos } from '../ayuda/cargar.js';

let aplicacion;
beforeAll(async () => {
  localStorage.setItem('byte-ia-idioma', 'ca');
  ({ aplicacion } = await cargarArchivos(['js_contenido.js'], {
    bloques: { 'es/textos': {} }
  }));
});

describe('js_contenido: aviso de error en catala', () => {
  it('con idioma ca guardado el aviso sale en catala', () => {
    expect(() => aplicacion.contenidoJSON('es/no-existe')).toThrow(/Falta el bloque/);
    expect(document.getElementById('error-contenido').textContent)
      .toMatch(/Hi ha hagut un problema/);
  });
});
