// Fase B en el examen: caducidad, borrado de entrega y guardado fallido.
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarPagina } from '../ayuda/cargar.js';

let aplicacion;
const porId = (id) => document.getElementById(id);

beforeAll(async () => {
  localStorage.clear();
  ({ aplicacion } = await cargarPagina('examen'));
});

describe('examen Fase B (PRIV-02, TEC-08)', () => {
  it('borrador caducado se borra y no se ofrece', () => {
    localStorage.setItem(aplicacion.CLAVE_BORRADOR, JSON.stringify({
      nombre: 'Ana', inicio: Date.now() - 1000,
      guardadoEn: Date.now() - aplicacion.MILISEGUNDOS_CADUCIDAD - 1000,
      respuestas: {}
    }));
    expect(aplicacion.leerBorradorValido()).toBeNull();
    expect(localStorage.getItem(aplicacion.CLAVE_BORRADOR)).toBeNull();
  });

  it('borrador corrupto se aparta con copia fechada', () => {
    localStorage.setItem(aplicacion.CLAVE_BORRADOR, '{roto');
    expect(aplicacion.leerAlmacenado(aplicacion.CLAVE_BORRADOR)).toBeNull();
    expect(Object.keys(localStorage).some((k) => k.includes('-corrupto-'))).toBe(true);
  });

  it('copias corruptas del examen caducan y se borran con el borrador (caso 22)', () => {
    const hoy = new Date().toISOString().slice(0, 10);
    const vieja = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    localStorage.setItem(aplicacion.CLAVE_BORRADOR + '-corrupto-' + vieja, '{roto');
    localStorage.setItem(aplicacion.CLAVE_BORRADOR + '-corrupto-' + hoy, '{roto');
    aplicacion.leerAlmacenado(aplicacion.CLAVE_BORRADOR);
    expect(localStorage.getItem(aplicacion.CLAVE_BORRADOR + '-corrupto-' + vieja)).toBeNull();
    expect(localStorage.getItem(aplicacion.CLAVE_BORRADOR + '-corrupto-' + hoy)).not.toBeNull();
    aplicacion.borrarAlmacenado(aplicacion.CLAVE_BORRADOR);
    expect(localStorage.getItem(aplicacion.CLAVE_BORRADOR + '-corrupto-' + hoy)).toBeNull();
  });

  it('guardar borrador sin sitio avisa en pantalla', () => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new Error('cuota'); };
    try {
      aplicacion.guardarBorrador();
    } finally {
      Storage.prototype.setItem = original;
    }
    expect(porId('aviso-tiempo').hidden).toBe(false);
    expect(porId('aviso-tiempo').textContent.length).toBeGreaterThan(0);
  });

  it('borrar entrega guardada limpia y vuelve al inicio', () => {
    localStorage.setItem(aplicacion.CLAVE_ENTREGA, '{"x":1}');
    localStorage.setItem(aplicacion.CLAVE_BORRADOR, '{"x":1}');
    aplicacion.borrarEntregaGuardada();
    expect(localStorage.getItem(aplicacion.CLAVE_ENTREGA)).toBeNull();
    expect(localStorage.getItem(aplicacion.CLAVE_BORRADOR)).toBeNull();
    expect(porId('pantalla-inicio').hidden).toBe(false);
  });

  it('entrega caducada se borra al iniciar', () => {
    localStorage.setItem(aplicacion.CLAVE_ENTREGA, JSON.stringify({
      fin: Date.now() - aplicacion.MILISEGUNDOS_CADUCIDAD - 1000
    }));
    aplicacion.iniciar();
    expect(localStorage.getItem(aplicacion.CLAVE_ENTREGA)).toBeNull();
  });
});

describe('examen Fase B: almacenamiento que lanza', () => {
  it('leerAlmacenado sin acceso devuelve null sin apartar nada', () => {
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = () => { throw new Error('sin acceso'); };
    try {
      expect(aplicacion.leerAlmacenado(aplicacion.CLAVE_BORRADOR)).toBeNull();
    } finally {
      Storage.prototype.getItem = original;
    }
  });
});
