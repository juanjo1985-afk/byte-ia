// TEC-V3-07: el diccionario catalán llega como datos externos
// (traducciones-ca.js) y solo se usa en catalán; sin datos, vacío.
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarArchivos } from '../ayuda/cargar.js';

beforeAll(async () => {
  history.replaceState(null, '', '/?idioma=ca');
  window.BYTE_IA_CA_DATOS = { Hola: 'Hola (ca)' };
  await cargarArchivos(['js_contenido.js', 'js_traducciones_ca.js'], { bloques: {} });
});

describe('v4 traducciones externas', () => {
  it('usa BYTE_IA_CA_DATOS en catalán', () => {
    expect(window.BYTE_IA_CA).toEqual({ Hola: 'Hola (ca)' });
  });
});
