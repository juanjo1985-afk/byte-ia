// Prueba de arranque de la página principal: carga completa sin errores.
import { describe, expect, it } from 'vitest';
import { cargarPagina } from '../ayuda/cargar.js';

describe('arranque indice', () => {
  it('carga la pagina completa y queda en perfiles', async () => {
    const { aplicacion } = await cargarPagina('indice');
    expect(aplicacion.listaMisiones.length).toBeGreaterThan(0);
    expect(window.BYTE_IA_IDIOMA).toBe('es');
    expect(document.body.textContent.length).toBeGreaterThan(100);
  });
});
