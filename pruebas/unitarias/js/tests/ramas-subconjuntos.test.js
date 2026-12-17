// Pruebas de ramas con subconjuntos de archivos: piezas opcionales ausentes,
// JSON sin claves opcionales y navegador sin MutationObserver.
import { afterAll, describe, expect, it, vi } from 'vitest';
import {
  PAGINAS, cargarArchivos, cargarPagina, contenidoReal, esperar, montarPlantilla
} from '../ayuda/cargar.js';

// Ramas de respaldo: archivos que se cargan sin una pieza opcional (el
// cargador de modulos, las frases, el registro de modulos), JSON al que le
// faltan claves y diccionario de traduccion con entradas raras. Son los
// caminos que solo aparecen al reutilizar el motor o con datos editados.
const porId = (id) => document.getElementById(id);
const bloquesTextos = () => ({ 'es/textos': contenidoReal('es/textos') });

describe('ramas subconjuntos: piezas opcionales ausentes', () => {
  it('indice sin cargador de modulo arranca con la teoria html', async () => {
    const archivos = PAGINAS.indice.filter((nombre) => nombre !== 'js_cargador_modulo.js');
    const { aplicacion } = await cargarArchivos(archivos, {
      antesDeCargar() { montarPlantilla('plantilla.html'); }
    });
    expect(porId('vista-perfiles').hidden).toBe(false);
    expect(porId('vista-mision-1')).not.toBeNull();
    expect(aplicacion.listaMisiones).toHaveLength(42);
  });

  it('motor de elecciones sin frases: dos fallos sin pista que ofrecer', async () => {
    // Sin js_frases.js no hay consejosMision: el motor debe seguir jugando.
    globalThis.reaccionarARespuesta = () => {};
    globalThis.registrarActividadEnCurso = () => {};
    globalThis.leerActividadEnCurso = () => null;
    globalThis.borrarActividadEnCurso = () => {};
    globalThis.completarMision = () => {};
    globalThis.pintarPanelFinal = () => {};
    globalThis.mezclarConSemilla = (lista) => lista.slice();
    globalThis.crearGeneradorAleatorio = () => () => 0.5;
    // Otra carga anterior en el mismo worker pudo dejar el global definido.
    delete globalThis.consejosMision;
    const { aplicacion } = await cargarArchivos(
      ['js_contenido.js', 'js_motores_juegos.js'],
      {
        bloques: bloquesTextos(),
        antesDeCargar() {
          document.body.innerHTML += '<div id="juego-sin-frases"></div>';
        }
      });
    const contenedor = porId('juego-sin-frases');
    const juego = aplicacion.crearJuegoDeElecciones({
      idContenedor: contenedor.id,
      numeroMision: 3,
      nombreRonda: 'Ronda',
      pregunta: '¿Cual?',
      rondas: [1, 2].map((n) => ({
        pregunta: 'Pregunta ' + n,
        opciones: [
          { texto: 'Bien ' + n, correcta: true },
          { texto: 'Mal ' + n, correcta: false }
        ]
      })),
      estiloOpcion: () => ({ clase: 'opcion-x', sello: '' }),
      mensajeRetro: () => 'Retro',
      mensajeFinal: 'Fin'
    });
    juego.reiniciar(true);
    [...contenedor.querySelectorAll('button')].find((b) => /^Mal /.test(b.textContent.trim())).click();
    [...contenedor.querySelectorAll('button')].at(-1).click();
    [...contenedor.querySelectorAll('button')].find((b) => /^Mal /.test(b.textContent.trim())).click();
    expect(contenedor.textContent).toContain('Retro');
  });

  it('modulo ai-herramientas sin registro y con el registro ya hecho', async () => {
    const bloques = {
      ...bloquesTextos(),
      'es/modulo-ai-herramientas': contenidoReal('es/modulo-ai-herramientas')
    };
    delete globalThis.ByteModulos;
    const sin = await cargarArchivos(
      ['js_contenido.js', 'js_modulo_ai_herramientas.js'], { bloques });
    expect(sin.aplicacion.FAMILIAS_IA.length).toBeGreaterThan(0);

    const registrar = vi.fn();
    globalThis.ByteModulos = { registrar, listar: () => ['ai-herramientas'] };
    try {
      await cargarArchivos(['js_contenido.js', 'js_modulo_ai_herramientas.js'], { bloques });
      expect(registrar).not.toHaveBeenCalled();
    } finally {
      delete globalThis.ByteModulos;
    }
  });

  it('error de contenido sin body se cuelga del elemento raiz', async () => {
    const { aplicacion } = await cargarArchivos(['js_contenido.js'], { bloques: bloquesTextos() });
    document.body.remove();
    try {
      aplicacion.mostrarErrorContenido('es/datos');
      const aviso = porId('error-contenido');
      expect(aviso).not.toBeNull();
      expect(aviso.parentNode).toBe(document.documentElement);
    } finally {
      document.documentElement.appendChild(document.createElement('body'));
    }
  });
});

describe('ramas subconjuntos: JSON sin claves opcionales', () => {
  it('datos sin claves de configuracion usa los valores de respaldo', async () => {
    const datos = contenidoReal('es/datos');
    const primerTermino = datos.listaGlosario[0].termino;
    delete datos.explicacionesFaciles[primerTermino];
    ['CLAVE_ALMACEN', 'CLAVE_TEMA', 'TOTAL_MISIONES', 'ESTRELLAS_POR_MISION',
      'NOMBRE_GUIA', 'FECHA_REVISION_HERRAMIENTAS'].forEach((clave) => { delete datos[clave]; });
    const { aplicacion } = await cargarArchivos(
      ['js_contenido.js', 'js_nucleo_modulo.js', 'js_datos.js'],
      { bloques: { ...bloquesTextos(), 'es/datos': datos } });
    const modulo = aplicacion.ByteModulos.activo();
    expect(modulo.claveAlmacen).toBe('chispa-ia-perfiles-v3');
    expect(modulo.claveTema).toBe('chispa-ia-tema');
    expect(modulo.totalMisiones).toBe(aplicacion.listaMisiones.length);
    expect(modulo.estrellasPorMision).toBe(3);
    expect(modulo.meta.nombreGuia).toBe('Byte');
    expect(modulo.meta.fechaRevisionHerramientas).toBe('');
    // Sin explicacion facil, el termino se queda con su definicion.
    expect(aplicacion.listaGlosario[0].facil).toBe(aplicacion.listaGlosario[0].definicion);
  });

  it('examenes de bloque sin claves usa 8 preguntas y 6 aciertos', async () => {
    const { aplicacion } = await cargarArchivos(
      ['js_contenido.js', 'js_nucleo_modulo.js', 'js_datos.js', 'js_datos_examenes.js'],
      {
        bloques: {
          ...bloquesTextos(),
          'es/datos': contenidoReal('es/datos'),
          'es/examenes-bloque': {}
        }
      });
    expect(aplicacion.ByteModulos.activo().examenes).toEqual({
      preguntasPorExamen: 8, aciertosParaAprobar: 6, bloques: {}
    });
  });

  it('textoParaAprobar cuando hay que acertarlas todas', async () => {
    const examenes = contenidoReal('es/examenes-bloque');
    examenes.ACIERTOS_PARA_APROBAR = examenes.PREGUNTAS_POR_EXAMEN;
    const { aplicacion } = await cargarArchivos(
      ['js_contenido.js', 'js_datos_examenes.js', 'js_examenes_bloque.js'],
      { bloques: { ...bloquesTextos(), 'es/examenes-bloque': examenes } });
    expect(aplicacion.textoParaAprobar()).toContain(String(examenes.PREGUNTAS_POR_EXAMEN));
    expect(aplicacion.textoParaAprobar()).not.toContain('aciertos');
  });
});

describe('ramas subconjuntos: idioma con diccionario raro', () => {
  it('entradas vacias, repetidas, sin valor y plantilla con marcadores de mas', async () => {
    history.replaceState(null, '', '/?idioma=ca');
    try {
      await cargarArchivos(['js_contenido.js', 'js_idioma.js'], {
        bloques: bloquesTextos(),
        antesDeCargar() {
          window.BYTE_IA_CA = {
            '': 'buit',
            Hola: 'Hola',
            'Misión {n} de {total}': 'Missió {n} de {total} i {extra}',
            'Clave repetida': 'Una',
            'Clave  repetida': 'Dos',
            'Sin valor': 5,
            Vacia: ''
          };
          document.head.innerHTML += '<meta name="description">';
          document.body.innerHTML += '<p id="hola">Hola</p><p id="mision">Misión 3 de 10</p>';
        }
      });
      expect(porId('hola').textContent).toBe('Hola');
      expect(porId('mision').textContent).toBe('Missió 3 de 10 i {extra}');
      // Diccionario vacio: aplicar traducciones no hace nada ni rompe.
      window.BYTE_IA_CA = {};
      window.BYTE_IA_APLICAR_TRADUCCIONES();
      expect(porId('hola').textContent).toBe('Hola');
      await esperar(10);
    } finally {
      history.replaceState(null, '', '/');
      delete window.BYTE_IA_CA;
    }
  });
});

describe('ramas subconjuntos: sin MutationObserver', () => {
  it('examen e indice arrancan sin observador de mutaciones', async () => {
    const observador = window.MutationObserver;
    delete window.MutationObserver;
    try {
      localStorage.clear();
      await cargarPagina('examen');
      expect(porId('pantalla-inicio')).not.toBeNull();
      await cargarPagina('indice');
      expect(porId('vista-perfiles')).not.toBeNull();
    } finally {
      window.MutationObserver = observador;
    }
  });
});

describe('ramas subconjuntos: laboratorio que desplaza al resultado', () => {
  it('probar en el laboratorio deja el resultado a la vista', async () => {
    const { aplicacion, registro } = await cargarArchivos(
      ['js_contenido.js', 'js_motores_juegos.js'],
      {
        bloques: bloquesTextos(),
        antesDeCargar() {
          document.body.innerHTML += '<div id="laboratorio-ramas"></div>';
        }
      });
    const contenedor = porId('laboratorio-ramas');
    const juego = aplicacion.crearLaboratorio({
      idContenedor: contenedor.id,
      numeroMision: 24,
      aviso: 'Aviso',
      variable: {
        etiqueta: '¿Que pruebas?',
        opciones: [{ id: 'a', texto: 'Opcion A', resultado: { texto: 'Salio', medida: '', barras: [] } }]
      },
      minimoPruebas: 1,
      conclusion: { pregunta: '¿Conclusion?', opciones: [{ id: 'x', texto: 'X', correcta: true }] },
      mensajeFinal: 'Fin'
    });
    juego.reiniciar();
    contenedor.querySelector('[data-lab-opcion="a"]').click();
    contenedor.querySelector('[data-lab-probar]').click();
    await esperar(40);
    expect(registro.desplazadoA).toBeTruthy();
    expect(registro.desplazadoA.className).toContain('resultado-laboratorio');
  });
});


// El arranque programa rellenarSelectoresDeVoz a 1 s: se espera a que
// dispare dentro del entorno jsdom para que no caiga tras el desmontaje.
afterAll(async () => {
  await new Promise((resolver) => setTimeout(resolver, 1200));
});
