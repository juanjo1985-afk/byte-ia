// Pruebas de restos del examen: arranque con entrega y borrador guardados, y
// casos del docente.
import { describe, expect, it, vi } from 'vitest';
import { cargarPagina, contenidoReal, esperar } from '../ayuda/cargar.js';

const porId = (id) => document.getElementById(id);
const botones = (raiz) => [...raiz.querySelectorAll('button')];

function clavesFalsas() {
  const claves = {};
  contenidoReal('es/examen').PREGUNTAS_DEL_EXAMEN.forEach((p) => {
    if (p.tipo === 'test') { claves[p.numero] = { correcta: 'A' }; }
    else if (p.tipo === 'vf') { claves[p.numero] = { correcta: 'V' }; }
    else {
      claves[p.numero] = {
        modelo: 'Modelo',
        criterios: [
          { id: 'c1', texto: 'Privacidad', campo: p.campos[0].id,
            niveles: [0, 0.5], grupos: ['privacidad'], modo: 'alguno' }
        ]
      };
    }
  });
  return claves;
}

function domDocente() {
  document.body.innerHTML += `
    <section id="pantalla-lista">
      <h2 id="titulo-lista" tabindex="-1">Alumnado</h2>
      <input type="file" id="campo-archivos" multiple>
      <textarea id="campo-pegado"></textarea>
      <button id="boton-cargar-pegado" type="button">Cargar pegado</button>
      <button id="boton-csv" type="button">CSV</button>
      <button id="boton-borrar-todo" type="button">Borrar todo</button>
      <div id="mensajes-carga"></div>
      <p id="sin-alumnos">Sin alumnos</p>
      <table id="tabla-alumnos"><tbody id="cuerpo-alumnos"></tbody></table>
    </section>
    <section id="pantalla-correccion" hidden></section>
    <dialog id="dialogo-borrar">
      <button id="boton-no-borrar" type="button">No</button>
      <button id="boton-si-borrar" type="button">Si</button>
    </dialog>`;
}

describe('restos examen alumno: arranque con entrega y borrador', () => {
  it('entrega guardada abre pantalla final; borrador avisa; pagehide guarda', async () => {
    localStorage.clear();
    let { aplicacion } = await cargarPagina('examen');
    const respuestas = {};
    aplicacion.PREGUNTAS_DEL_EXAMEN.forEach((p) => {
      respuestas[p.numero] = p.tipo === 'escrita'
        ? Object.fromEntries(p.campos.map((c) => [c.id, 'Texto']))
        : (p.tipo === 'test' ? 'A' : 'V');
    });
    const entrega = aplicacion.construirEntrega(
      { nombre: 'Ana', curso: '4B' }, respuestas, Date.now() - 60000, Date.now());
    localStorage.setItem(aplicacion.CLAVE_ENTREGA, JSON.stringify(entrega));
    ({ aplicacion } = await cargarPagina('examen'));
    expect(porId('pantalla-final').hidden).toBe(false);
    expect(porId('resumen-final').textContent).toContain('Ana');
    expect(aplicacion.puedeEmpezarOtroExamen()).toBe(false);
    aplicacion.estado.entrega = null;
    expect(aplicacion.puedeEmpezarOtroExamen()).toBe(true);

    localStorage.removeItem(aplicacion.CLAVE_ENTREGA);
    localStorage.setItem(aplicacion.CLAVE_BORRADOR, JSON.stringify({
      nombre: 'Luis', curso: '4B', inicio: Date.now(), cronometro: false,
      respuestas: { [aplicacion.PREGUNTAS_DEL_EXAMEN[0].numero]: 'A' }
    }));
    ({ aplicacion } = await cargarPagina('examen'));
    expect(porId('aviso-borrador').hidden).toBe(false);
    expect(porId('texto-borrador').textContent).toContain('Luis');
    porId('boton-continuar').click();
    aplicacion.estado.temporizador = 123;
    window.dispatchEvent(new window.Event('pagehide'));
    expect(JSON.parse(localStorage.getItem(aplicacion.CLAVE_BORRADOR)).nombre).toBe('Luis');
    aplicacion.estado.temporizador = null;
    window.dispatchEvent(new window.Event('pagehide'));
  });

  it('descargar texto revoca la URL tras un segundo y foco que lanza', async () => {
    localStorage.clear();
    const { aplicacion, registro } = await cargarPagina('examen');
    vi.useFakeTimers();
    const revocar = vi.spyOn(URL, 'revokeObjectURL');
    aplicacion.descargarTexto('prueba.txt', 'hola', 'text/plain', false);
    expect(registro.descargas.at(-1).download).toBe('prueba.txt');
    vi.advanceTimersByTime(1000);
    expect(revocar).toHaveBeenCalled();
    vi.useRealTimers();

    porId('campo-nombre').value = 'Ana';
    porId('campo-curso').value = '4B';
    porId('formulario-inicio').dispatchEvent(new Event('submit', { cancelable: true }));
    const radio = document.querySelector('input[type="radio"]');
    const matches = radio.matches.bind(radio);
    radio.matches = () => { throw new Error('sin focus-visible'); };
    radio.dispatchEvent(new Event('focusin', { bubbles: true }));
    expect(radio.closest('label').classList.contains('con-foco')).toBe(true);
    radio.matches = matches;
    radio.dispatchEvent(new Event('focusout', { bubbles: true }));
    expect(radio.closest('label').classList.contains('con-foco')).toBe(false);
    document.body.dispatchEvent(new Event('focusin', { bubbles: true }));
  });
});

describe('restos examen docente', () => {
  it('estado guardado invalido se descarta y botones de lista/correccion', async () => {
    localStorage.clear();
    localStorage.setItem('byte-ia-correccion', JSON.stringify({
      alumnos: [{ entrega: { nombre: '' }, correccion: {}, comentario: '' }, null]
    }));
    let { aplicacion } = await cargarPagina('docente', { claves: clavesFalsas(), domDocente });
    expect(aplicacion.estado.alumnos).toHaveLength(0);

    const respuestas = {};
    aplicacion.PREGUNTAS_DEL_EXAMEN.forEach((p) => {
      respuestas[p.numero] = p.tipo === 'escrita'
        ? Object.fromEntries(p.campos.map((c) => [c.id, 'La privacidad importa']))
        : (p.tipo === 'test' ? 'A' : 'V');
    });
    ['Ana', 'Luis'].forEach((nombre) => {
      aplicacion.incorporarEntrega(
        aplicacion.construirEntrega({ nombre, curso: '4B' }, respuestas, 1000, 61000), nombre + '.json');
    });
    aplicacion.pintarLista();
    const corregir = botones(porId('cuerpo-alumnos'))
      .find((b) => b.getAttribute('aria-label')?.includes('Ana'));
    corregir.click();
    expect(porId('pantalla-correccion').hidden).toBe(false);
    const aceptar = botones(porId('pantalla-correccion'))
      .find((b) => /aceptar|sugerencias/i.test(b.textContent));
    aceptar.click();
    const alumno = aplicacion.estado.alumnos[0];
    expect(Object.keys(alumno.correccion).length).toBeGreaterThan(0);
    const navegacion = botones(porId('pantalla-correccion'));
    navegacion.find((b) => /siguiente/i.test(b.textContent))?.click();
    expect(aplicacion.estado.activo).toBe(aplicacion.estado.alumnos[1].entrega.id);
    botones(porId('pantalla-correccion'))
      .find((b) => /anterior/i.test(b.textContent))?.click();
    expect(aplicacion.estado.activo).toBe(aplicacion.estado.alumnos[0].entrega.id);
    botones(porId('pantalla-correccion'))
      .find((b) => /volver|lista/i.test(b.textContent))?.click();
    expect(porId('pantalla-lista').hidden).toBe(false);
  });

  it('campo archivos change, FileReader con error y foco', async () => {
    localStorage.clear();
    const { aplicacion } = await cargarPagina('docente', { claves: clavesFalsas(), domDocente });
    const respuestas = {};
    aplicacion.PREGUNTAS_DEL_EXAMEN.forEach((p) => {
      respuestas[p.numero] = p.tipo === 'escrita'
        ? Object.fromEntries(p.campos.map((c) => [c.id, 'Texto']))
        : (p.tipo === 'test' ? 'A' : 'V');
    });
    const archivo = new File([JSON.stringify(
      aplicacion.construirEntrega({ nombre: 'Marta', curso: '4B' }, respuestas, 1000, 61000))],
    'marta.json');
    const campo = porId('campo-archivos');
    Object.defineProperty(campo, 'files', { configurable: true, value: [archivo] });
    campo.dispatchEvent(new window.Event('change', { bubbles: true }));
    await vi.waitFor(() => expect(aplicacion.estado.alumnos).toHaveLength(1), { timeout: 5000 });

    const lectorOriginal = window.FileReader;
    window.FileReader = class {
      readAsText() { this.onerror(); }
    };
    const resultado = await aplicacion.leerArchivo(new File(['x'], 'roto.json'));
    expect(resultado.correcto).toBe(false);
    window.FileReader = lectorOriginal;

    const etiqueta = document.createElement('label');
    etiqueta.className = 'nivel';
    const radio = document.createElement('input');
    radio.type = 'radio';
    etiqueta.appendChild(radio);
    document.body.appendChild(etiqueta);
    radio.matches = () => { throw new Error('sin focus-visible'); };
    radio.dispatchEvent(new Event('focusin', { bubbles: true }));
    expect(etiqueta.classList.contains('con-foco')).toBe(true);
    radio.dispatchEvent(new Event('focusout', { bubbles: true }));
    expect(etiqueta.classList.contains('con-foco')).toBe(false);
    await esperar(0);
  });
});
