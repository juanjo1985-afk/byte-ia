// Pruebas del cargador de contenido de js_contenido.js y de las ayudas de
// js_ui_comun.js.
import { beforeAll, describe, expect, it } from 'vitest';
import { cargarArchivos, contenidoReal } from '../ayuda/cargar.js';

let aplicacion;
beforeAll(async () => {
  ({ aplicacion } = await cargarArchivos(['js_contenido.js', 'js_ui_comun.js'], {
    bloques: {
      'es/textos': contenidoReal('es/textos'),
      'es/datos': { valor: 42, lista: [1, 2] }
    }
  }));
});

describe('js_contenido: cargador', () => {
  it('parsea el bloque JSON y lo cachea (misma referencia)', () => {
    const a = aplicacion.contenidoJSON('es/datos');
    expect(a).toEqual({ valor: 42, lista: [1, 2] });
    expect(aplicacion.contenidoJSON('es/datos')).toBe(a);
  });

  it('textoContenido devuelve el texto real por clave', () => {
    const textos = contenidoReal('es/textos');
    const clave = Object.keys(textos)[0];
    expect(aplicacion.textoContenido(clave)).toBe(textos[clave]);
  });

  it('textoContenido devuelve la clave si no existe (fallback)', () => {
    expect(aplicacion.textoContenido('clave-que-no-existe')).toBe('clave-que-no-existe');
  });
});

describe('js_ui_comun', () => {
  it('crearNodo pone clase y texto seguro, sin interpretar HTML', () => {
    const nodo = aplicacion.crearNodo('p', 'mi-clase', '<b>hola</b>');
    expect(nodo.className).toBe('mi-clase');
    expect(nodo.textContent).toBe('<b>hola</b>');
    expect(nodo.querySelector('b')).toBeNull();
    expect(aplicacion.crearNodo('div').className).toBe('');
    expect(aplicacion.crearNodo('div', '', null).textContent).toBe('');
    expect(aplicacion.crearNodo('div', '', 0).textContent).toBe('0');
  });

  it('crearBoton crea boton tipo button que responde al clic', () => {
    let pulsado = 0;
    const boton = aplicacion.crearBoton('Vale', 'boton-primario', () => { pulsado++; });
    expect(boton.type).toBe('button');
    expect(boton.className).toContain('boton-primario');
    boton.click();
    expect(pulsado).toBe(1);
  });

  it('crearCampoDeTexto asocia etiqueta y area con limites', () => {
    const { caja, area } = aplicacion.crearCampoDeTexto('campo-x', 'Tu texto', 4);
    expect(caja.querySelector('label').getAttribute('for')).toBe('campo-x');
    expect(area.id).toBe('campo-x');
    expect(area.rows).toBe(4);
    expect(area.maxLength).toBe(3000);
    expect(aplicacion.crearCampoDeTexto('campo-y', 'Otro').area.rows).toBe(6);
  });

  it('zona de resultado, aviso, retroalimentacion, tarjeta y lista', () => {
    const zona = aplicacion.crearZonaDeResultado();
    expect(zona.getAttribute('aria-live')).toBe('polite');
    expect(aplicacion.crearAvisoDeHerramienta('ojo').textContent).toBe('ojo');
    const bien = aplicacion.crearMensajeDeRetroalimentacion('bien', true);
    const mal = aplicacion.crearMensajeDeRetroalimentacion('mal', false);
    expect(bien.className).not.toBe(mal.className);
    const tarjeta = aplicacion.crearTarjetaInformativa('Titulo', 'Cuerpo');
    expect(tarjeta.querySelector('h4').textContent).toBe('Titulo');
    expect(tarjeta.querySelector('p').textContent).toBe('Cuerpo');
    expect(aplicacion.crearTarjetaInformativa('', '').children).toHaveLength(0);
    expect(aplicacion.crearTarjetaInformativa('Solo titulo', '').children).toHaveLength(1);
    const lista = aplicacion.crearListaDeTextos(['a', '<i>b</i>']);
    expect(lista.querySelectorAll('li')).toHaveLength(2);
    expect(lista.querySelector('i')).toBeNull();
    expect(aplicacion.crearListaDeTextos(null).children).toHaveLength(0);
    expect(aplicacion.crearListaDeTextos(['x'], 'otra').className).toBe('otra');
  });

  it('porId, abrir/cerrar dialogo y vaciar contenedor', () => {
    document.body.innerHTML = '<dialog id="d1"><p>hola</p></dialog><div id="caja"><span>1</span><span>2</span></div>';
    expect(aplicacion.porId('caja').id).toBe('caja');
    expect(aplicacion.porId('no-esta')).toBeNull();
    aplicacion.abrirDialogo('d1');
    expect(aplicacion.porId('d1').hasAttribute('open')).toBe(true);
    aplicacion.cerrarDialogo('d1');
    expect(aplicacion.porId('d1').hasAttribute('open')).toBe(false);
    aplicacion.abrirDialogo('no-esta'); // no explota
    aplicacion.cerrarDialogo('no-esta');
    // Respaldo sin showModal/close
    const dialogo = aplicacion.porId('d1');
    dialogo.showModal = undefined;
    dialogo.close = undefined;
    aplicacion.abrirDialogo('d1');
    expect(dialogo.hasAttribute('open')).toBe(true);
    aplicacion.cerrarDialogo('d1');
    expect(dialogo.hasAttribute('open')).toBe(false);
    aplicacion.vaciarContenedor(aplicacion.porId('caja'));
    expect(aplicacion.porId('caja').children).toHaveLength(0);
    aplicacion.vaciarContenedor(null);
  });
});

describe('SEG4-01: escapado de contenido en innerHTML', () => {
  it('escaparHtml neutraliza una carga maliciosa de ejemplo', () => {
    const carga = '<img src=x onerror="window.__inyectado=1"><script>window.__inyectado=2</script>';
    const caja = document.createElement('div');
    caja.innerHTML = '<p>' + aplicacion.escaparHtml(carga) + '</p>';
    expect(caja.querySelector('img')).toBeNull();
    expect(caja.querySelector('script')).toBeNull();
    expect(caja.textContent).toContain('<img');
    expect(window.__inyectado).toBeUndefined();
  });

  it('svgSeguroContenido conserva el dibujo legítimo y quita guiones y eventos', () => {
    const svg = '<svg viewBox="0 0 64 64"><script>window.__inyectado=3</script>' +
      '<rect width="10" height="10" fill="#fff" onclick="window.__inyectado=4"/>' +
      '<a href="javascript:window.__inyectado=5"><circle r="4"/></a></svg>';
    const caja = document.createElement('div');
    caja.innerHTML = aplicacion.svgSeguroContenido(svg);
    expect(caja.querySelector('svg')).not.toBeNull();
    expect(caja.querySelector('rect')).not.toBeNull();
    expect(caja.querySelector('script')).toBeNull();
    expect(caja.querySelector('a')).toBeNull();
    expect(caja.innerHTML).not.toContain('onclick');
    expect(caja.innerHTML).not.toContain('javascript:');
  });
});
