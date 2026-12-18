// Auditoría fases 0-7 lote 2: cuota visible (4), guardando (7),
// examen de hoy claro (9) y contador del chat (10).
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarPagina } from '../ayuda/cargar.js';

let aplicacion;

beforeAll(async () => {
  ({ aplicacion } = await cargarPagina('indice'));
});

describe('lote 2', () => {
  it('cuota llena: aviso visible persistente y se retira al guardar bien', () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => {
      const error = new Error('cuota');
      error.name = 'QuotaExceededError';
      throw error;
    };
    try {
      expect(aplicacion.guardarProgreso()).toBe(false);
      const aviso = document.getElementById('aviso-sin-guardar');
      expect(aviso).not.toBeNull();
      expect(aviso.getAttribute('role')).toBe('alert');
      expect(aviso.textContent).toContain('No se ha podido guardar');
      expect(aplicacion.guardarProgreso()).toBe(false);
      expect(document.querySelectorAll('#aviso-sin-guardar')).toHaveLength(1);
    } finally {
      Storage.prototype.setItem = original;
    }
    document.getElementById('aviso-sin-guardar').remove();
    expect(aplicacion.guardarProgreso()).toBe(true);
    expect(document.getElementById('aviso-sin-guardar')).toBeNull();
    // Segundo ciclo: al guardar bien, el aviso visible se retira solo.
    Storage.prototype.setItem = () => { throw new Error('cuota'); };
    try {
      expect(aplicacion.guardarProgreso()).toBe(false);
      expect(document.getElementById('aviso-sin-guardar')).not.toBeNull();
    } finally {
      Storage.prototype.setItem = original;
    }
    expect(aplicacion.guardarProgreso()).toBe(true);
    expect(document.getElementById('aviso-sin-guardar')).toBeNull();
  });

  it('crear perfil y guardar ajustes muestran «Guardando…»', () => {
    document.getElementById('campo-nuevo-nombre').value = 'Lote2';
    aplicacion.crearPerfilNuevo();
    expect(document.getElementById('aviso-perfiles').textContent).toBe('Guardando…');
    aplicacion.guardarAjustes();
    expect(document.getElementById('aviso-ajustes').textContent).toBe('Guardando…');
  });

  it('contador del chat 0/120 al escribir y al enviar', () => {
    const campo = document.getElementById('chat-campo');
    campo.value = 'hola';
    aplicacion.actualizarContadorChat();
    const contador = document.getElementById('chat-contador');
    expect(contador.textContent).toBe('4/120');
    expect(contador.getAttribute('aria-label')).toBe('4 de 120 caracteres');
    campo.value = '';
    aplicacion.actualizarContadorChat();
    expect(contador.textContent).toBe('0/120');
  });

  it('el texto de examen de hoy dice intento único y mañana', () => {
    const texto = aplicacion.textoContenido('hoy-ya-lo-has-hecho-vuelve-manana');
    expect(texto).toContain('ya está hecho');
    expect(texto).toContain('un intento al día');
    expect(texto).toContain('mañana');
  });
});
