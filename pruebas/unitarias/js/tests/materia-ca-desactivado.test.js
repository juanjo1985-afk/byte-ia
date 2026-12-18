// Materia genérica con catalán desactivado (caso 1): castellano y botón CA oculto.
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarPagina } from '../ayuda/cargar.js';

let aplicacion;

beforeAll(async () => {
  localStorage.clear();
  history.replaceState(null, '', '/?idioma=ca');
  window.BYTE_IA_CATALAN_ACTIVO = false;
  ({ aplicacion } = await cargarPagina('materia'));
});

describe('materia con catalán desactivado', () => {
  it('arranca en castellano pese a ?idioma=ca y oculta el botón CA', () => {
    expect(document.documentElement.lang).toBe('es');
    expect(aplicacion.idiomaMateria()).toBe('es');
    const boton = document.querySelector('[data-idioma-opcion="ca"]');
    expect(boton.hidden).toBe(true);
    expect(boton.disabled).toBe(true);
  });
});
