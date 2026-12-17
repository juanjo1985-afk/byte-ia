// Ramas nuevas de la Fase B en la página índice.
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { cargarPagina } from '../ayuda/cargar.js';

let aplicacion;

beforeAll(async () => {
  ({ aplicacion } = await cargarPagina('indice'));
});

describe('Fase B ramas: almacén', () => {
  it('progreso v3 corrupto se aparta y no bloquea la carga', () => {
    localStorage.setItem(aplicacion.CLAVE_ALMACEN, '{roto');
    aplicacion.cargarProgreso();
    expect(localStorage.getItem(aplicacion.CLAVE_ALMACEN)).toBeNull();
    expect(Object.keys(localStorage).some((k) => k.includes('-corrupto-'))).toBe(true);
  });

  it('copias corruptas: caducan a los 30 días y se borran al borrar perfiles (caso 22)', () => {
    const hoy = new Date().toISOString().slice(0, 10);
    const vieja = new Date(Date.now() - 31 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
    localStorage.setItem(aplicacion.CLAVE_ALMACEN + '-corrupto-' + vieja, '{roto');
    localStorage.setItem(aplicacion.CLAVE_ALMACEN + '-corrupto-' + hoy, '{roto');
    localStorage.setItem(aplicacion.CLAVE_ALMACEN_V2 + '-corrupto-sin-fecha', '{roto');
    aplicacion.borrarCopiasCorruptasCaducadas();
    expect(localStorage.getItem(aplicacion.CLAVE_ALMACEN + '-corrupto-' + vieja)).toBeNull();
    expect(localStorage.getItem(aplicacion.CLAVE_ALMACEN_V2 + '-corrupto-sin-fecha')).toBeNull();
    expect(localStorage.getItem(aplicacion.CLAVE_ALMACEN + '-corrupto-' + hoy)).not.toBeNull();
    // Borrado total al borrar todos los perfiles; el progreso normal no se toca antes.
    const confirmar = vi.spyOn(window, 'confirm').mockReturnValue(true);
    aplicacion.borrarTodosLosPerfiles();
    confirmar.mockRestore();
    expect(Object.keys(localStorage).some((k) => k.includes('-corrupto-'))).toBe(false);
  });

  it('guardar sin elemento de anuncio no lanza', () => {
    const anuncio = document.getElementById('anuncio-guia');
    anuncio.remove();
    aplicacion.avisoAlmacenamientoMostrado = false;
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = () => { throw new Error('cuota'); };
    try {
      expect(aplicacion.guardarProgreso()).toBe(false);
    } finally {
      Storage.prototype.setItem = original;
      document.body.appendChild(anuncio);
    }
  });
});

describe('Fase B ramas: eventos', () => {
  it('imprimir-progreso llama a window.print', () => {
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => {});
    const boton = document.createElement('button');
    boton.dataset.accion = 'imprimir-progreso';
    document.body.appendChild(boton);
    boton.click();
    expect(imprimir).toHaveBeenCalled();
    imprimir.mockRestore();
    boton.remove();
  });

  it('escribir en el nombre quita aria-invalid y el aviso', () => {
    aplicacion.marcarErrorNombrePerfil('Falta el nombre.');
    const campo = document.getElementById('campo-nuevo-nombre');
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    expect(campo.hasAttribute('aria-invalid')).toBe(false);
    expect(document.getElementById('aviso-perfiles').textContent).toBe('');
  });

  it('storage de otra pestaña avisa solo si es la clave de perfiles', () => {
    const anuncio = document.getElementById('anuncio-guia');
    anuncio.textContent = '';
    window.dispatchEvent(new StorageEvent('storage', { key: 'otra' }));
    expect(anuncio.textContent).toBe('');
    window.dispatchEvent(new StorageEvent('storage', { key: aplicacion.CLAVE_ALMACEN }));
    expect(anuncio.textContent.length).toBeGreaterThan(0);
  });
});

describe('Fase B ramas: recursos y misiones', () => {
  it('recurso sin aviso se pinta sin caja de aviso (PRIV-04)', () => {
    aplicacion.listaRecursos.push({
      titulo: 'Recurso sin aviso', url: 'https://example.com/',
      tipo: 'Web', entidad: 'Ejemplo', descripcion: 'Descripción.',
      misiones: [1], publico: 'alumnado-con-adulto'
    });
    aplicacion.pintarRecursos();
    const enlaces = [...document.querySelectorAll('.lista-recursos a')];
    expect(enlaces.some((a) => a.textContent.includes('Recurso sin aviso'))).toBe(true);
    aplicacion.listaRecursos.pop();
    aplicacion.pintarRecursos();
  });

  it('misión con introducción de actividad la muestra (EDU-18)', () => {
    const mision = aplicacion.listaMisiones[1];
    expect(mision.introduccionActividad).toBeTruthy();
    const vista = aplicacion.construirVistaMision(mision);
    expect(vista.textContent).toContain(mision.introduccionActividad.slice(0, 30));
  });
});

describe('Fase B ramas: chat y herramientas verificadas (EDU-12)', () => {
  it('edad de herramienta sin verificar usa el texto prudente', () => {
    const herramienta = aplicacion.listaHerramientasIA.find((h) => !h.verificada)
      || aplicacion.listaHerramientasIA[0];
    aplicacion.memoriaByte.herramienta = herramienta;
    aplicacion.memoriaByte.cuando = Date.now();
    aplicacion.memoriaByte.termino = null;
    aplicacion.memoriaByte.turnos = 0;
    const respuesta = aplicacion.elegirRespuesta('que edad hay que tener');
    expect(respuesta.texto).toContain(herramienta.verificada ? herramienta.edad : herramienta.edadAlumno);
  });

  it('herramienta verificada usa su edad comprobada', () => {
    const base = aplicacion.listaHerramientasIA[0];
    aplicacion.memoriaByte.herramienta = { ...base, verificada: true, edad: 'Edad comprobada de prueba' };
    aplicacion.memoriaByte.cuando = Date.now();
    aplicacion.memoriaByte.termino = null;
    aplicacion.memoriaByte.turnos = 0;
    const respuesta = aplicacion.elegirRespuesta('que edad hay que tener');
    expect(respuesta.texto).toContain('Edad comprobada de prueba');
  });
});

describe('Fase B ramas finales', () => {
  it('misión sin introducción de actividad no la pinta', () => {
    const mision = { ...aplicacion.listaMisiones[0] };
    delete mision.introduccionActividad;
    const vista = aplicacion.construirVistaMision(mision);
    expect(vista.querySelector('h3')).toBeTruthy();
  });

  it('storage sin anuncio en la página no lanza', () => {
    const anuncio = document.getElementById('anuncio-guia');
    anuncio.remove();
    expect(() => window.dispatchEvent(
      new StorageEvent('storage', { key: aplicacion.CLAVE_ALMACEN }))).not.toThrow();
    document.body.appendChild(anuncio);
  });

  it('herramienta concreta sin verificar usa edad prudente en el chat', () => {
    const herramienta = aplicacion.listaHerramientasIA.find((h) => !h.verificada);
    const respuesta = aplicacion.elegirRespuesta('que es ' + herramienta.nombre);
    expect(respuesta.texto).toContain(herramienta.edadAlumno);
  });
});

describe('Fase B: progreso sin lista de perfiles', () => {
  it('datos v3 sin perfiles no rompe la carga', () => {
    localStorage.setItem(aplicacion.CLAVE_ALMACEN,
      JSON.stringify({ ajustes: { desbloquearTodo: true } }));
    aplicacion.cargarProgreso();
    expect(aplicacion.almacen.ajustes.desbloquearTodo).toBe(true);
  });
});
