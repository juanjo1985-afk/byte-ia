// TEC-V3-07: en catalán sin datos externos ni bloque, diccionario vacío
// (la página se queda en castellano, sin romper).
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarArchivos } from '../ayuda/cargar.js';

beforeAll(async () => {
  history.replaceState(null, '', '/?idioma=ca');
  delete window.BYTE_IA_CA_DATOS;
  await cargarArchivos(['js_contenido.js', 'js_traducciones_ca.js'], { bloques: {} });
});

describe('v4 traducciones sin datos', () => {
  it('diccionario vacío sin romper', () => {
    expect(window.BYTE_IA_CA).toEqual({});
  });
});
