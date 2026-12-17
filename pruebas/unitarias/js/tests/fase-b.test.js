// Pruebas de la Fase B: accesibilidad, privacidad y robustez del almacén.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { cargarPagina } from '../ayuda/cargar.js';

let aplicacion;

beforeAll(async () => {
  ({ aplicacion } = await cargarPagina('indice'));
});

describe('Fase B: nombre de diploma con escudo (PRIV-05)', () => {
  it('admite nombre y un apellido, rechaza datos personales', () => {
    expect(aplicacion.limpiarNombreDiploma('Ana Grande')).toBe('Ana Grande');
    expect(aplicacion.limpiarNombreDiploma('  Ana   Grande  ')).toBe('Ana Grande');
    expect(aplicacion.limpiarNombreDiploma('ana@correo.es')).toBe('');
    expect(aplicacion.limpiarNombreDiploma('612345678')).toBe('');
    expect(aplicacion.limpiarNombreDiploma('Ana la Grande')).toBe('');
    expect(aplicacion.limpiarNombreDiploma('')).toBe('');
    expect(aplicacion.limpiarNombreDiploma(null)).toBe('');
  });
});

describe('Fase B: guardado robusto (TEC-08)', () => {
  it('guardarProgreso devuelve true y persiste', () => {
    expect(aplicacion.guardarProgreso()).toBe(true);
    expect(localStorage.getItem(aplicacion.CLAVE_ALMACEN)).toBeTruthy();
  });

  it('si el almacenamiento falla avisa una sola vez y devuelve false', () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new Error('cuota'); };
    try {
      expect(aplicacion.guardarProgreso()).toBe(false);
      const aviso = document.getElementById('anuncio-guia').textContent;
      expect(aviso.length).toBeGreaterThan(0);
      document.getElementById('anuncio-guia').textContent = '';
      expect(aplicacion.guardarProgreso()).toBe(false);
      expect(document.getElementById('anuncio-guia').textContent).toBe('');
    } finally {
      Storage.prototype.setItem = original;
    }
  });

  it('apartarCopiaCorrupta guarda copia fechada y borra la clave', () => {
    localStorage.setItem('clave-prueba', '{roto');
    aplicacion.apartarCopiaCorrupta('clave-prueba', '{roto');
    expect(localStorage.getItem('clave-prueba')).toBeNull();
    const copias = Object.keys(localStorage).filter((k) => k.startsWith('clave-prueba-corrupto-'));
    expect(copias).toHaveLength(1);
    expect(localStorage.getItem(copias[0])).toBe('{roto');
  });

  it('apartarCopiaCorrupta sin almacenamiento no lanza', () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new Error('sin sitio'); };
    try {
      expect(() => aplicacion.apartarCopiaCorrupta('x', 'y')).not.toThrow();
    } finally {
      Storage.prototype.setItem = original;
    }
  });
});

describe('Fase B: examen disponible con desbloqueo docente (UX-04)', () => {
  it('sin completar la etapa, el desbloqueo abre el examen', () => {
    aplicacion.almacen.ajustes.desbloquearTodo = false;
    expect(aplicacion.examenDisponible(1)).toBe(aplicacion.etapaCompletada(1));
    aplicacion.almacen.ajustes.desbloquearTodo = true;
    expect(aplicacion.examenDisponible(1)).toBe(true);
    aplicacion.almacen.ajustes.desbloquearTodo = false;
  });
});

describe('Fase B: salida solo https (SEG-05)', () => {
  it('http y direcciones rotas no abren la ventana de salida', () => {
    aplicacion.pedirSalida('http://example.com/', '');
    expect(document.getElementById('texto-salida').textContent).not.toContain('example.com');
    aplicacion.pedirSalida('no es una dirección', '');
    aplicacion.pedirSalida('https://example.com/', 'aviso');
    expect(document.getElementById('texto-salida').textContent).toContain('example.com');
  });
});

describe('Fase B: contador de estrellas accesible (ACC-02)', () => {
  it('actualizarMarcadores rellena el texto oculto con contexto', () => {
    aplicacion.actualizarMarcadores();
    const oculto = document.getElementById('contador-estrellas-texto');
    expect(oculto.textContent).toContain('/');
    expect(document.getElementById('contador-estrellas').getAttribute('aria-label')).toBeNull();
  });
});

describe('Fase B: error de nombre de perfil (ACC-06)', () => {
  it('marcarErrorNombrePerfil marca aria-invalid, avisa y enfoca', () => {
    aplicacion.marcarErrorNombrePerfil('Escribe un nombre.');
    const campo = document.getElementById('campo-nuevo-nombre');
    expect(campo.getAttribute('aria-invalid')).toBe('true');
    expect(campo.getAttribute('aria-describedby')).toBe('aviso-perfiles');
    expect(document.getElementById('aviso-perfiles').textContent).toBe('Escribe un nombre.');
    expect(document.activeElement).toBe(campo);
  });
});
