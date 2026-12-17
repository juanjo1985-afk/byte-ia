// Pruebas de js_herramientas_logica.js, de las pestañas de js_herramientas.js
// y del laboratorio de familias de IA.
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cargarPagina, esperar } from '../ayuda/cargar.js';

let aplicacion;
let registro;
const porId = (id) => document.getElementById(id);

function activar(extra = {}) {
  const perfil = aplicacion.normalizarPerfil({ nombre: 'Ana', ...extra });
  aplicacion.almacen.perfiles = [perfil];
  aplicacion.estadoJuego = perfil;
  return perfil;
}

function panelNuevo() {
  const panel = document.createElement('div');
  document.body.appendChild(panel);
  return panel;
}

function botonesDe(raiz) {
  return [...raiz.querySelectorAll('button')];
}

function botonCon(raiz, texto) {
  return botonesDe(raiz).find((b) => b.textContent.includes(texto));
}

function tiposDe(texto) {
  return aplicacion.detectarDatosPersonales(texto).map((d) => d.tipo);
}

beforeAll(async () => {
  ({ aplicacion, registro } = await cargarPagina('indice'));
});

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  aplicacion.estadoIA.vista = 'inicio';
  aplicacion.estadoIA.familia = null;
  aplicacion.estadoIA.paso = 0;
  aplicacion.estadoIA.registroDeMision = [];
});

describe('js_herramientas_logica: datos personales', () => {
  it('pareceTarjeta con Luhn y longitudes', () => {
    expect(aplicacion.pareceTarjeta('4111 1111 1111 1111')).toBe(true);
    expect(aplicacion.pareceTarjeta('378282246310005')).toBe(true);
    expect(aplicacion.pareceTarjeta('4111 1111 1111 1112')).toBe(false);
    expect(aplicacion.pareceTarjeta('123456')).toBe(false);
    expect(aplicacion.pareceTarjeta('1'.repeat(20))).toBe(false);
  });

  it('pareceIp descarta versiones y partes mayores que 255', () => {
    expect(aplicacion.pareceIp('192.168.1.1', 'ip 192.168.1.1', 3)).toBe(true);
    expect(aplicacion.pareceIp('1.2.3.4', 'versión 1.2.3.4', 8)).toBe(false);
    expect(aplicacion.pareceIp('1.2.3.4', 'v 1.2.3.4', 2)).toBe(false);
    expect(aplicacion.pareceIp('999.1.1.1', '999.1.1.1', 0)).toBe(false);
  });

  it('detecta cada tipo de dato', () => {
    const casos = [
      ['mi contraseña es secreto123', 'contrasena'],
      ['mi IBAN es ES91 2100 0418 4502 0005 1332', 'iban'],
      ['tarjeta 4111 1111 1111 1111', 'tarjeta'],
      ['DNI 12345678Z', 'dni'],
      ['NIE X1234567L', 'dni'],
      ['escribe a lucia.perez@correo.com', 'correo'],
      ['llama al 612 345 678', 'telefono'],
      ['llama al +34 612 34 56 78', 'telefono'],
      ['vivo en Calle Mayor 12', 'direccion'],
      ['CP 28001', 'direccion'],
      ['código postal: 08001', 'direccion'],
      ['matrícula 1234 BCD', 'matricula'],
      ['nací el 3 de mayo de 2014', 'nacimiento'],
      ['cumplo el 3/5/2014', 'nacimiento'],
      ['Me llamo Lucía Pérez', 'nombre'],
      ['vivo en Barcelona', 'ubicacion'],
      ['estoy en 41.3874, 2.1686', 'ubicacion'],
      ['estudio en el colegio San José', 'centro'],
      ['soy @lucia_12 en la app', 'usuario'],
      ['la ip es 192.168.1.1', 'ip'],
      ['tengo 12 años', 'edad']
    ];
    casos.forEach(([texto, tipo]) => {
      expect(tiposDe(texto), texto).toContain(tipo);
    });
  });

  it('no detecta versiones, tarjetas invalidas ni texto limpio', () => {
    expect(tiposDe('la versión 1.2.3.4 del programa')).not.toContain('ip');
    expect(tiposDe('el número 4111 1111 1111 1112 no vale')).not.toContain('tarjeta');
    expect(aplicacion.detectarDatosPersonales('Me gusta leer libros de aventuras')).toEqual([]);
    expect(aplicacion.detectarDatosPersonales('')).toEqual([]);
  });

  it('sin solapes, en orden y version segura con marcas', () => {
    const texto = aplicacion.EJEMPLO_DE_DATOS;
    const datos = aplicacion.detectarDatosPersonales(texto);
    expect(datos.map((d) => d.tipo)).toEqual(
      expect.arrayContaining(['nombre', 'direccion', 'telefono', 'correo', 'centro', 'edad', 'dni']));
    datos.forEach((dato, i) => {
      expect(texto.slice(dato.inicio, dato.fin)).toBe(dato.texto);
      if (i > 0) { expect(dato.inicio).toBeGreaterThanOrEqual(datos[i - 1].fin); }
    });
    const segura = aplicacion.crearVersionSegura(texto, datos);
    expect(segura).toContain('[CORREO]');
    expect(segura).toContain('[TELÉFONO]');
    expect(segura).not.toContain('lucia.perez@correo.com');
    expect(segura).not.toContain('612 345 678');
    // El correo gana al usuario @correo que se solapa dentro de el.
    expect(tiposDe('escribe a lucia@correo.com')).toEqual(['correo']);
    expect(aplicacion.crearVersionSegura('sin datos', [])).toBe('sin datos');
  });
});

describe('js_herramientas_logica: instrucciones y bulos', () => {
  it('los patrones de deteccion vienen del JSON y compilan', () => {
    // Regresion: criterio.prueba/senal.prueba no existian (JSON sin
    // funciones) y analizar/buscar lanzaban TypeError con texto no vacio.
    aplicacion.CRITERIOS_DE_INSTRUCCION.forEach((criterio) => {
      expect(typeof criterio.patron, criterio.id).toBe('string');
      expect(() => new RegExp(criterio.patron)).not.toThrow();
    });
    aplicacion.SENALES_DE_BULO.forEach((senal) => {
      expect(senal.patron || senal.patronQueLoDescarta, senal.id).toBeTruthy();
      [senal.patron, senal.patronQueLoDescarta].forEach((patron) => {
        if (patron) { expect(() => new RegExp(patron)).not.toThrow(); }
      });
    });
    expect(() => aplicacion.analizarInstruccion('explica algo')).not.toThrow();
    expect(() => aplicacion.buscarSenalesDeBulo('un texto cualquiera')).not.toThrow();
  });

  it('mostrarResultado desplaza la zona, sin animacion si hay menos movimiento', () => {
    const zona = panelNuevo();
    const desplazar = vi.fn();
    zona.scrollIntoView = desplazar;
    document.documentElement.removeAttribute('data-movimiento');
    aplicacion.mostrarResultado(zona);
    expect(desplazar).toHaveBeenCalledWith({ behavior: 'smooth', block: 'nearest' });
    document.documentElement.setAttribute('data-movimiento', 'reducido');
    aplicacion.mostrarResultado(zona);
    expect(desplazar).toHaveBeenLastCalledWith({ behavior: 'auto', block: 'nearest' });
    document.documentElement.removeAttribute('data-movimiento');
    zona.remove();
  });

  it('construirInstruccionMejorada completa lo que falta', () => {
    const nada = { rol: false, contexto: false, formato: false, detalle: false };
    const mejorada = aplicacion.construirInstruccionMejorada('explica la fotosíntesis', nada);
    expect(mejorada).toContain('explica la fotosíntesis.');
    expect(mejorada.length).toBeGreaterThan(80);
    const todo = { rol: true, contexto: true, formato: true, detalle: true };
    expect(aplicacion.construirInstruccionMejorada('Explica esto.', todo)).toBe('Explica esto.');
    expect(aplicacion.construirInstruccionMejorada('¿Lo explicas?', todo)).toBe('¿Lo explicas?');
  });

  it('analizarInstruccion puntua ejemplo, completa y avisos', () => {
    const ejemplo = aplicacion.analizarInstruccion(aplicacion.EJEMPLO_DE_INSTRUCCION);
    expect(ejemplo.puntos).toBe(1);
    expect(ejemplo.resultados).toHaveLength(5);
    expect(ejemplo.mejorado.length).toBeGreaterThan(aplicacion.EJEMPLO_DE_INSTRUCCION.length);

    const completa = 'Actúa como una persona experta y paciente. Explica la fotosíntesis ' +
      'para alguien de 12 años, en una lista de 5 frases, con tono sencillo y un ejemplo.';
    const analisis = aplicacion.analizarInstruccion(completa);
    expect(analisis.puntos).toBe(5);
    expect(analisis.avisos).toEqual([]);
    expect(analisis.mejorado).toBe(completa);

    const corta = aplicacion.analizarInstruccion('hazme eso');
    expect(corta.avisos.length).toBeGreaterThanOrEqual(2);
    const deberes = aplicacion.analizarInstruccion('Hazme los deberes de mates con esa cosa');
    expect(deberes.avisos.some((a) => /deberes|aprender|tarea/i.test(a))).toBe(true);
    const conDatos = aplicacion.analizarInstruccion(
      'Explica esto a lucia@correo.com y a ana@correo.com con calma por favor');
    expect(conDatos.avisos.some((a) => a.includes('correo electrónico'))).toBe(true);
    expect(conDatos.avisos.join(' ').match(/correo electrónico/g)).toHaveLength(1);
    expect(aplicacion.analizarInstruccion('').avisos.length).toBeGreaterThan(0);
  });

  it('buscarSenalesDeBulo y valorarBulo en verde, ambar y rojo', () => {
    expect(aplicacion.buscarSenalesDeBulo(aplicacion.EJEMPLO_DE_BULO).length).toBeGreaterThanOrEqual(4);
    expect(aplicacion.buscarSenalesDeBulo(
      'Según la enciclopedia https://ejemplo.org el cielo es azul')).toEqual([]);
    expect(aplicacion.buscarSenalesDeBulo('Dicen que alguien lo ha contado')).toHaveLength(2);

    const buenas = aplicacion.PREGUNTAS_DE_BULO.map((p) => p.bueno);
    expect(aplicacion.valorarBulo(buenas, 0).color).toBe('verde');
    expect(aplicacion.valorarBulo(['na', 'na', 'na', 'na', 'na', 'na'], 0).alarmas).toBe(0);
    expect(aplicacion.valorarBulo(['no-se', ...buenas.slice(1)], 1).color).toBe('ambar');
    const malas = aplicacion.PREGUNTAS_DE_BULO.map((p) => (p.bueno === 'si' ? 'no' : 'si'));
    const rojo = aplicacion.valorarBulo(malas, 10);
    expect(rojo.color).toBe('rojo');
    expect(rojo.alarmas).toBe(7.5);
    expect(rojo.titulo.length).toBeGreaterThan(3);
  });
});

describe('js_herramientas_logica: agente, duelo y repaso', () => {
  it('simularAgente recorre ramas de herramientas, limites y personalidad', () => {
    const vacio = aplicacion.simularAgente(null);
    expect(vacio.pasos.length).toBeGreaterThan(3);
    expect(vacio.riesgos).toBeGreaterThan(0);
    const seguro = aplicacion.simularAgente({
      personalidad: 'amable', instrucciones: 'preguntas', memoria: 'tarea',
      herramientas: ['biblioteca', 'calendario', 'correo', 'borrar'],
      limites: ['permiso', 'datos', 'parar']
    });
    expect(seguro.riesgos).toBe(0);
    expect(seguro.cierre.length).toBeGreaterThan(10);
    const arriesgado = aplicacion.simularAgente({
      personalidad: 'directa', instrucciones: 'solucion', memoria: 'todo',
      herramientas: ['correo', 'borrar'], limites: []
    });
    expect(arriesgado.riesgos).toBeGreaterThanOrEqual(4);
    expect(arriesgado.cierre).toContain(String(arriesgado.riesgos));
    const unRiesgo = aplicacion.simularAgente({
      personalidad: 'humor', instrucciones: 'pistas', memoria: 'todo',
      herramientas: ['biblioteca'], limites: []
    });
    expect(unRiesgo.riesgos).toBe(1);
    expect(unRiesgo.cierre).toContain('1 momento');
    const memoriaDatos = aplicacion.simularAgente({
      personalidad: 'inventada', instrucciones: 'otra', memoria: 'todo',
      herramientas: 'no-lista', limites: 'no-lista'
    });
    expect(memoriaDatos.pasos.length).toBeGreaterThan(3);
    const memoriaLimitada = aplicacion.simularAgente({
      memoria: 'todo', herramientas: ['biblioteca'], limites: ['datos']
    });
    expect(memoriaLimitada.riesgos).toBe(0);
  });

  it('valorarDuelo aciertos, de mas, faltan y marcadas no lista', () => {
    const duelo = aplicacion.DUELOS_DE_IA[0];
    const mejor = duelo.respuestas.find((r) => r.mejor).id;
    const comprobar = duelo.afirmaciones
      .map((a, i) => (a.comprobar ? i : -1)).filter((i) => i >= 0);
    expect(aplicacion.valorarDuelo(duelo, mejor, comprobar))
      .toMatchObject({ elegidaBien: true, todoBien: true, deMas: [], faltan: [] });
    const mala = aplicacion.valorarDuelo(duelo, 'Z', [0]);
    expect(mala.elegidaBien).toBe(false);
    expect(mala.deMas).toEqual([0]);
    expect(mala.faltan).toEqual(comprobar);
    expect(aplicacion.valorarDuelo(duelo, mejor, null).faltan).toEqual(comprobar);
  });

  it('terminos: identificador, nombre corto, sin tildes y ocultar', () => {
    const entrada = { termino: 'Prompt (instrucción)', alias: ['prompt', 'instruccion'] };
    expect(aplicacion.identificadorDeTermino(entrada)).toBe('prompt-instruccion');
    expect(aplicacion.nombreCortoDeTermino(entrada)).toBe('Prompt');
    expect(aplicacion.sinTildes('ÁÉÍÓÚ Ñandú')).toBe('aeiou nandu');
    expect(aplicacion.ocultarTermino('Un prompt y otra instrucción: prompt.', entrada))
      .toBe('Un «…» y otra «…»: «…».');
    const solapada = { termino: 'IA', alias: ['ia', 'inteligencia artificial'] };
    expect(aplicacion.ocultarTermino('La inteligencia artificial y la IA', solapada))
      .toBe('La «…» y la «…»');
    const conSignos = { termino: 'C++', alias: ['c++'] };
    expect(aplicacion.ocultarTermino('Aprende C++ hoy', conSignos)).toBe('Aprende «…» hoy');
  });

  it('diasDesde, peso, dominado y cantidad segun perfil', () => {
    expect(aplicacion.diasDesde('')).toBe(999);
    expect(aplicacion.diasDesde(aplicacion.fechaLocalIso())).toBe(0);
    expect(aplicacion.diasDesde(aplicacion.diaAnteriorIso())).toBe(1);
    const entrada = aplicacion.listaGlosario[0];
    aplicacion.estadoJuego = null;
    expect(aplicacion.pesoDeRepaso(entrada)).toBe(3);
    expect(aplicacion.terminoDominado(entrada)).toBe(false);
    expect(aplicacion.cantidadDeTerminosDominados()).toBe(0);
    const perfil = activar();
    perfil.repaso = {};
    expect(aplicacion.pesoDeRepaso(entrada)).toBe(3);
    const id = aplicacion.identificadorDeTermino(entrada);
    perfil.repaso[id] = { a: 2, f: 0, u: aplicacion.fechaLocalIso() };
    expect(aplicacion.pesoDeRepaso(entrada)).toBe(1);
    expect(aplicacion.terminoDominado(entrada)).toBe(true);
    expect(aplicacion.cantidadDeTerminosDominados()).toBe(1);
    perfil.repaso[id] = { a: 3, f: 0, u: '2000-01-01' };
    expect(aplicacion.pesoDeRepaso(entrada)).toBe(2);
    perfil.repaso[id] = { a: 1, f: 9, u: aplicacion.fechaLocalIso() };
    expect(aplicacion.pesoDeRepaso(entrada)).toBe(7);
    expect(aplicacion.terminoDominado(entrada)).toBe(false);
  });

  it('elegir terminos, crear pregunta y registrar repaso', () => {
    activar();
    expect(aplicacion.elegirTerminosDeRepaso(0)).toEqual([]);
    const elegidos = aplicacion.elegirTerminosDeRepaso(5);
    expect(elegidos).toHaveLength(5);
    expect(new Set(elegidos).size).toBe(5);
    expect(aplicacion.elegirTerminosDeRepaso(9999)).toHaveLength(aplicacion.listaGlosario.length);
    vi.spyOn(Math, 'random').mockReturnValue(0);
    expect(aplicacion.elegirTerminosDeRepaso(2)).toHaveLength(2);
    vi.spyOn(Math, 'random').mockReturnValue(0.999999);
    expect(aplicacion.elegirTerminosDeRepaso(2)).toHaveLength(2);
    vi.restoreAllMocks();

    const entrada = aplicacion.listaGlosario[0];
    const pregunta = aplicacion.crearPreguntaDeRepaso(entrada);
    expect(pregunta.entrada).toBe(entrada);
    expect(pregunta.opciones).toHaveLength(3);
    expect(pregunta.opciones).toContain(entrada);
    expect(pregunta.enunciado.length).toBeGreaterThan(10);

    aplicacion.estadoJuego = null;
    expect(() => aplicacion.registrarRepaso(entrada, true)).not.toThrow();
    const perfil = activar();
    perfil.repaso = undefined;
    aplicacion.registrarRepaso(entrada, true);
    const id = aplicacion.identificadorDeTermino(entrada);
    expect(perfil.repaso[id]).toMatchObject({ a: 1, f: 0, u: aplicacion.fechaLocalIso() });
    perfil.repaso[id] = { a: 99, f: 99, u: '' };
    aplicacion.registrarRepaso(entrada, true);
    expect(perfil.repaso[id].a).toBe(99);
    aplicacion.registrarRepaso(entrada, false);
    expect(perfil.repaso[id]).toMatchObject({ a: 0, f: 99 });
  });
});

describe('js_herramientas: copiar y panel de datos', () => {
  it('caja de copia y copiarTexto con API, fallo y alternativa', async () => {
    vi.useFakeTimers();
    const caja = aplicacion.crearCajaDeCopia('texto seguro', 'Etiqueta', 'Copiar');
    document.body.appendChild(caja);
    const boton = caja.querySelector('button');
    boton.click();
    await Promise.resolve();
    expect(registro.portapapeles.at(-1)).toBe('texto seguro');
    expect(boton.textContent).toBe('Copiado');
    vi.advanceTimersByTime(1500);
    expect(boton.textContent).toBe('Copiar');
    caja.remove();
    vi.useRealTimers();

    document.execCommand = vi.fn(() => true);
    const boton2 = document.createElement('button');
    boton2.textContent = 'Copiar';
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('sin permiso')) }
    });
    aplicacion.copiarTexto('alterno', boton2);
    await esperar(0);
    expect(document.execCommand).toHaveBeenCalledWith('copy');
    expect(boton2.textContent).toBe('Copiado');
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined });
    aplicacion.copiarTexto('sin api', boton2);
    expect(document.execCommand).toHaveBeenCalledTimes(2);

    const dialogo = porId('ventana-herramientas');
    dialogo.setAttribute('open', '');
    aplicacion.copiaAlternativa('en dialogo');
    expect(dialogo.querySelector('textarea')).toBeNull();
    dialogo.removeAttribute('open');
    document.execCommand = () => { throw new Error('no copia'); };
    expect(() => aplicacion.copiaAlternativa('falla')).not.toThrow();
    delete document.execCommand;
  });

  it('pintar texto marcado y resultados de datos', () => {
    const texto = 'Hola <b>Ana</b>, correo ana@correo.com y fin';
    const marcado = aplicacion.pintarTextoMarcado(texto, aplicacion.detectarDatosPersonales(texto));
    expect(marcado.querySelector('mark').textContent).toContain('ana@correo.com');
    expect(marcado.querySelector('b')).toBeNull();
    expect(aplicacion.pintarTextoMarcado('limpio', []).textContent).toBe('limpio');

    const zona = panelNuevo();
    aplicacion.pintarResultadoDeDatos(zona, '   ');
    expect(zona.textContent.length).toBeGreaterThan(5);
    aplicacion.pintarResultadoDeDatos(zona, 'Me gusta leer');
    expect(zona.querySelector('h3').textContent.length).toBeGreaterThan(5);
    aplicacion.pintarResultadoDeDatos(zona, 'Mi correo es ana@correo.com');
    expect(zona.querySelectorAll('mark')).toHaveLength(1);
    expect(zona.querySelector('textarea').value).toContain('[CORREO]');
    aplicacion.pintarResultadoDeDatos(zona, aplicacion.EJEMPLO_DE_DATOS + ' Otro correo ana@correo.com');
    expect(zona.textContent).toContain('Correo electrónico (2)');
    expect(zona.querySelectorAll('.lista-datos li').length).toBeGreaterThan(3);
    zona.remove();
  });

  it('panel de datos: revisar, ejemplo y borrar', () => {
    const panel = panelNuevo();
    aplicacion.pintarPanelDeDatos(panel);
    expect(panel.querySelector('.aviso-no-detecto')).not.toBeNull();
    expect(panel.querySelectorAll('.aviso-no-detecto li')).toHaveLength(5);
    const campo = panel.querySelector('#campo-datos');
    campo.value = 'Mi correo es ana@correo.com';
    botonCon(panel, 'Revisar').click();
    expect(panel.querySelector('mark')).not.toBeNull();
    botonesDe(panel)[1].click();
    expect(campo.value).toBe(aplicacion.EJEMPLO_DE_DATOS);
    expect(panel.querySelectorAll('mark').length).toBeGreaterThan(3);
    botonCon(panel, 'Borrar').click();
    expect(campo.value).toBe('');
    expect(panel.querySelector('.resultado-herramienta').innerHTML).toBe('');
    panel.remove();
  });
});

describe('js_herramientas: prompts, bulos y agentes', () => {
  it('resultado y panel de instrucciones', () => {
    const zona = panelNuevo();
    aplicacion.pintarResultadoDeInstruccion(zona, ' ');
    expect(zona.textContent.length).toBeGreaterThan(5);
    aplicacion.pintarResultadoDeInstruccion(zona, aplicacion.EJEMPLO_DE_INSTRUCCION);
    expect(zona.textContent).toContain('1 de 5');
    expect(zona.querySelectorAll('.lista-criterios li')).toHaveLength(5);
    expect(zona.querySelector('textarea')).not.toBeNull();
    const completa = 'Actúa como una persona experta. Explica la fotosíntesis para alguien ' +
      'de 12 años, en una lista de 5 frases, con tono sencillo y un ejemplo.';
    aplicacion.pintarResultadoDeInstruccion(zona, completa);
    expect(zona.textContent).toContain('5 de 5');
    expect(zona.querySelector('textarea')).toBeNull();
    aplicacion.pintarResultadoDeInstruccion(zona, 'hazme eso');
    expect(zona.querySelector('.aviso-herramienta')).not.toBeNull();
    zona.remove();

    const panel = panelNuevo();
    aplicacion.pintarPanelDeInstrucciones(panel);
    const campo = panel.querySelector('#campo-instruccion');
    campo.value = completa;
    botonesDe(panel)[0].click();
    expect(panel.textContent).toContain('5 de 5');
    botonesDe(panel)[1].click();
    expect(campo.value).toBe(aplicacion.EJEMPLO_DE_INSTRUCCION);
    botonCon(panel, 'Borrar').click();
    expect(campo.value).toBe('');
    panel.remove();
  });

  it('senales y semaforo de bulo, panel completo', () => {
    const zona = panelNuevo();
    aplicacion.pintarSenalesDeBulo(zona, '');
    expect(zona.textContent.length).toBeGreaterThan(5);
    aplicacion.pintarSenalesDeBulo(zona, 'Según la enciclopedia https://ejemplo.org el cielo es azul');
    expect(zona.querySelectorAll('.lista-criterios li')).toHaveLength(0);
    aplicacion.pintarSenalesDeBulo(zona, 'Dicen que alguien lo ha contado');
    expect(zona.querySelectorAll('.lista-criterios li')).toHaveLength(2);
    aplicacion.pintarSenalesDeBulo(zona, '¡¡URGENTE!! Reenvíalo');
    expect(zona.querySelectorAll('.lista-criterios li').length).toBeGreaterThanOrEqual(1);
    zona.remove();

    const panel = panelNuevo();
    aplicacion.pintarPanelDeBulos(panel);
    const campo = panel.querySelector('#campo-bulo');
    const zonas = panel.querySelectorAll('.resultado-herramienta');
    aplicacion.pintarSemaforoDeBulo(zonas[1], campo);
    expect(zonas[1].textContent).toMatch(/faltan|Faltan|responde/i);
    aplicacion.PREGUNTAS_DE_BULO.forEach((pregunta, i) => {
      panel.querySelector(`input[name="bulo-${i}"][value="${pregunta.bueno}"]`).checked = true;
    });
    campo.value = '';
    aplicacion.pintarSemaforoDeBulo(zonas[1], campo);
    expect(zonas[1].querySelector('.semaforo-verde, [class*="verde"]')).not.toBeNull();
    aplicacion.PREGUNTAS_DE_BULO.forEach((pregunta, i) => {
      const mala = pregunta.bueno === 'si' ? 'no' : 'si';
      panel.querySelector(`input[name="bulo-${i}"][value="${mala}"]`).checked = true;
    });
    campo.value = aplicacion.EJEMPLO_DE_BULO;
    botonesDe(panel).at(-1).click();
    expect(zonas[1].textContent).toContain('🔴');
    botonesDe(panel)[1].click();
    expect(campo.value).toBe(aplicacion.EJEMPLO_DE_BULO);
    expect(panel.querySelectorAll('.lista-criterios li').length).toBeGreaterThanOrEqual(4);
    botonCon(panel, 'Borrar').click();
    expect(campo.value).toBe('');
    panel.remove();
  });

  it('grupo de opciones, valores y panel de agentes', () => {
    const panel = panelNuevo();
    const grupo = aplicacion.crearGrupoDeOpciones('Elige', 'prueba-grupo', 'checkbox', [
      { valor: 'a', texto: 'A', marcada: true },
      { valor: 'b', texto: 'B' }
    ]);
    panel.appendChild(grupo);
    expect(aplicacion.valoresMarcados(panel, 'prueba-grupo')).toEqual(['a']);
    panel.querySelector('input[value="b"]').checked = true;
    expect(aplicacion.valoresMarcados(panel, 'prueba-grupo')).toEqual(['a', 'b']);
    panel.remove();

    const zona = panelNuevo();
    aplicacion.pintarResultadoDeAgente(zona, {
      personalidad: 'humor', instrucciones: 'solucion', memoria: 'todo',
      herramientas: ['correo'], limites: []
    });
    expect(zona.querySelectorAll('.retroalimentacion-mal').length).toBeGreaterThan(0);
    expect(zona.textContent).toContain('Atención:');
    zona.remove();

    const agentes = panelNuevo();
    aplicacion.pintarPanelDeAgentes(agentes);
    botonesDe(agentes).at(-1).click();
    expect(agentes.querySelector('.resultado-herramienta').textContent.length).toBeGreaterThan(50);
    agentes.querySelector('input[name="agente-personalidad"][value="directa"]').checked = true;
    agentes.querySelector('input[name="agente-instrucciones"][value="solucion"]').checked = true;
    agentes.querySelector('input[name="agente-memoria"][value="todo"]').checked = true;
    agentes.querySelector('input[name="agente-herramientas"][value="correo"]').checked = true;
    agentes.querySelector('input[name="agente-limites"][value="permiso"]').checked = false;
    botonesDe(agentes).at(-1).click();
    expect(agentes.querySelectorAll('.retroalimentacion-mal').length).toBeGreaterThan(0);
    agentes.remove();
  });
});

describe('js_herramientas: duelo, repaso y ventana', () => {
  it('duelo sin eleccion, bien y mal; panel de retos', () => {
    const zona = panelNuevo();
    aplicacion.pintarDuelo(zona, 0);
    const botonComprobar = botonesDe(zona).at(-1);
    botonComprobar.click();
    expect(zona.querySelector('.resultado-herramienta').textContent.length).toBeGreaterThan(5);
    const duelo = aplicacion.DUELOS_DE_IA[0];
    const mejor = duelo.respuestas.find((r) => r.mejor).id;
    zona.querySelector(`input[name="duelo-mejor"][value="${mejor}"]`).checked = true;
    duelo.afirmaciones.forEach((afirmacion, i) => {
      if (afirmacion.comprobar) {
        zona.querySelector(`input[name="duelo-comprobar"][value="${i}"]`).checked = true;
      }
    });
    botonComprobar.click();
    expect(zona.querySelectorAll('.retroalimentacion-bien').length).toBeGreaterThan(2);
    const peor = duelo.respuestas.find((r) => !r.mejor).id;
    zona.querySelector(`input[name="duelo-mejor"][value="${peor}"]`).checked = true;
    zona.querySelectorAll('input[name="duelo-comprobar"]').forEach((c) => { c.checked = false; });
    zona.querySelector('input[name="duelo-comprobar"][value="0"]').checked = true;
    botonComprobar.click();
    expect(zona.querySelectorAll('.retroalimentacion-mal').length).toBeGreaterThan(0);
    zona.remove();

    const panel = panelNuevo();
    aplicacion.pintarPanelDeDuelo(panel);
    const retos = botonesDe(panel).filter((b) => b.textContent.startsWith('Reto '));
    expect(retos).toHaveLength(aplicacion.DUELOS_DE_IA.length);
    retos[1].click();
    expect(retos[1].getAttribute('aria-pressed')).toBe('true');
    expect(panel.textContent).toContain(aplicacion.DUELOS_DE_IA[1].titulo);
    panel.remove();
  });

  it('repaso sin perfil, inicio, ronda completa y final', () => {
    aplicacion.estadoJuego = null;
    aplicacion.rondaDeRepaso = null;
    const panel = panelNuevo();
    aplicacion.pintarPanelDeRepaso(panel);
    expect(panel.textContent.length).toBeGreaterThan(10);
    const perfil = activar();
    panel.innerHTML = '';
    aplicacion.pintarPanelDeRepaso(panel);
    expect(panel.querySelector('.dominio-repaso')).not.toBeNull();
    expect(panel.textContent).toContain('Dominas 0 de ' + aplicacion.listaGlosario.length);
    botonesDe(panel).at(-1).click();
    expect(aplicacion.rondaDeRepaso.preguntas).toHaveLength(aplicacion.PREGUNTAS_POR_RONDA);
    expect(porId('panel-herramienta').textContent).toContain('Pregunta 1 de');

    let vueltas = 0;
    while (aplicacion.rondaDeRepaso.indice < aplicacion.rondaDeRepaso.preguntas.length && vueltas < 20) {
      const pregunta = aplicacion.rondaDeRepaso.preguntas[aplicacion.rondaDeRepaso.indice];
      const opciones = botonesDe(porId('panel-herramienta'))
        .filter((b) => pregunta.opciones.some(
          (e) => aplicacion.nombreCortoDeTermino(e) === b.textContent));
      const correcta = opciones.find(
        (b) => b.textContent === aplicacion.nombreCortoDeTermino(pregunta.entrada));
      correcta.click();
      expect(porId('panel-herramienta').querySelector('.opcion-correcta')).not.toBeNull();
      const siguiente = botonesDe(porId('panel-herramienta')).at(-1);
      siguiente.click();
      vueltas++;
    }
    expect(porId('panel-herramienta').textContent)
      .toContain(aplicacion.PREGUNTAS_POR_RONDA + ' de ' + aplicacion.PREGUNTAS_POR_RONDA);
    expect(perfil.repaso).toBeTruthy();
    panel.remove();
  });

  it('responder repaso mal, repetir respuesta e ir a mision', () => {
    activar();
    aplicacion.rondaDeRepaso = {
      preguntas: [aplicacion.crearPreguntaDeRepaso(aplicacion.listaGlosario[0])],
      indice: 0, aciertos: 0, respondida: false
    };
    aplicacion.pintarHerramienta('repaso');
    const pregunta = aplicacion.rondaDeRepaso.preguntas[0];
    const mala = pregunta.opciones.find((e) => e !== pregunta.entrada);
    const botonMalo = botonesDe(porId('panel-herramienta'))
      .find((b) => b.textContent === aplicacion.nombreCortoDeTermino(mala));
    botonMalo.click();
    expect(porId('panel-herramienta').querySelector('.opcion-incorrecta')).not.toBeNull();
    expect(aplicacion.rondaDeRepaso.aciertos).toBe(0);
    const zona = porId('panel-herramienta').querySelector('.resultado-herramienta');
    aplicacion.responderRepaso(pregunta.entrada, [], zona);
    expect(aplicacion.rondaDeRepaso.aciertos).toBe(0);
    porId('ventana-herramientas').setAttribute('open', '');
    const botonMision = botonesDe(zona)[0];
    botonMision.click();
    expect(porId('ventana-herramientas').hasAttribute('open')).toBe(false);
  });

  it('pestanas, pintar herramienta y abrir ventana', () => {
    activar();
    aplicacion.abrirHerramientas('datos');
    expect(porId('ventana-herramientas').hasAttribute('open')).toBe(true);
    expect(porId('panel-herramienta').querySelector('#campo-datos')).not.toBeNull();
    expect(porId('pestanas-herramientas').querySelectorAll('button'))
      .toHaveLength(aplicacion.PESTANAS_DE_HERRAMIENTAS.length);
    ['familias', 'prompts', 'bulos', 'agentes', 'duelo', 'repaso'].forEach((id) => {
      aplicacion.pintarHerramienta(id);
      expect(aplicacion.pestanaHerramientas).toBe(id);
      expect(porId('panel-herramienta').textContent.length).toBeGreaterThan(20);
    });
    aplicacion.pintarHerramienta('inventada');
    expect(porId('panel-herramienta').textContent.length).toBeGreaterThan(10);
    aplicacion.abrirHerramientas('no-vale');
    expect(aplicacion.pestanaHerramientas).toBe('inventada');
    const pestanaDatos = botonesDe(porId('pestanas-herramientas'))
      .find((b) => b.textContent === 'Datos personales');
    pestanaDatos.click();
    expect(aplicacion.pestanaHerramientas).toBe('datos');
    const pestanaDatosNueva = botonesDe(porId('pestanas-herramientas'))
      .find((b) => b.textContent === 'Datos personales');
    expect(pestanaDatosNueva.getAttribute('aria-pressed')).toBe('true');
  });
});

describe('js_modulo_ai_herramientas: familias y laboratorios', () => {
  it('inicio, familia, preguntas y navegacion', () => {
    const panel = panelNuevo();
    aplicacion.estadoIA.vista = 'inicio';
    aplicacion.pintarPanelDeFamiliasIA(panel);
    expect(panel.querySelectorAll('.tarjeta-familia-ai'))
      .toHaveLength(aplicacion.FAMILIAS_IA.length);
    botonesDe(panel).find((b) => b.textContent === '5 preguntas').click();
    expect(aplicacion.estadoIA.vista).toBe('preguntas');
    expect(porId('panel-herramienta').querySelectorAll('.tarjeta-familia-ai'))
      .toHaveLength(aplicacion.CINCO_PREGUNTAS_IA.length);
    botonesDe(porId('panel-herramienta')).find((b) => b.textContent === 'Inicio').click();
    expect(aplicacion.estadoIA.vista).toBe('inicio');
    const explorar = botonesDe(porId('panel-herramienta'))
      .filter((b) => b.textContent.length > 3).at(-1);
    explorar.click();
    expect(aplicacion.estadoIA.vista).toBe('familia');

    aplicacion.FAMILIAS_IA.forEach((familia) => {
      const p = panelNuevo();
      aplicacion.estadoIA.vista = 'familia';
      aplicacion.estadoIA.familia = familia.id;
      aplicacion.pintarPanelDeFamiliasIA(p);
      expect(p.textContent).toContain(familia.nombre);
      expect(botonesDe(p).length).toBeGreaterThan(3);
      p.remove();
    });
    const desconocida = panelNuevo();
    aplicacion.estadoIA.vista = 'familia';
    aplicacion.estadoIA.familia = 'no-existe';
    aplicacion.pintarPanelDeFamiliasIA(desconocida);
    expect(desconocida.textContent).toContain(aplicacion.FAMILIAS_IA[0].nombre);
    desconocida.remove();
    aplicacion.estadoIA.vista = 'inventada';
    const otra = panelNuevo();
    aplicacion.pintarPanelDeFamiliasIA(otra);
    expect(otra.querySelectorAll('.tarjeta-familia-ai')).toHaveLength(aplicacion.FAMILIAS_IA.length);
    otra.remove();
    panel.remove();
  });

  it('laboratorios con botones de respuesta y volver', () => {
    const vistas = [
      'laboratorio-instrucciones', 'errores-asistente', 'elige-preguntar', 'fuentes',
      'contrastar', 'semaforo', 'instruccion-visual', 'errores-imagen',
      'real-generada', 'simulacion-agente', 'error-agente', 'permisos-minimos'
    ];
    vistas.forEach((vista) => {
      const panel = panelNuevo();
      aplicacion.estadoIA.vista = vista;
      aplicacion.pintarPanelDeFamiliasIA(panel);
      expect(panel.textContent.length, vista).toBeGreaterThan(50);
      const botones = botonesDe(panel).filter(
        (b) => !['Inicio', '5 preguntas'].includes(b.textContent) &&
          !b.textContent.includes('Misión') && b.textContent !== 'Volver');
      botones.forEach((boton) => boton.click());
      if (vista === 'instruccion-visual') {
        expect(panel.querySelector('.resultado-herramienta').textContent.length)
          .toBeGreaterThan(10);
      } else {
        expect(panel.querySelector('.resultado-herramienta').textContent.length, vista)
          .toBeGreaterThan(3);
      }
      const volver = botonCon(panel, 'Volver');
      if (volver) {
        volver.click();
        expect(aplicacion.estadoIA.vista).toBe('familia');
      }
      panel.remove();
    });
  });

  it('mision final bien, mal, fin y repetir', () => {
    aplicacion.estadoIA.vista = 'mision';
    aplicacion.estadoIA.paso = 0;
    aplicacion.estadoIA.registroDeMision = [];
    aplicacion.pintarHerramienta('familias');
    let vueltas = 0;
    while (aplicacion.estadoIA.paso < 4 && vueltas < 10) {
      const botones = botonesDe(porId('panel-herramienta'))
        .filter((b) => !['Inicio', '5 preguntas'].includes(b.textContent) &&
          !b.textContent.includes('Misión'));
      expect(botones.length).toBeGreaterThanOrEqual(2);
      botones[vueltas % 2 === 0 ? 0 : 1].click();
      vueltas++;
    }
    expect(aplicacion.estadoIA.paso).toBe(4);
    expect(aplicacion.estadoIA.registroDeMision).toHaveLength(4);
    expect(porId('panel-herramienta').querySelectorAll('li')).toHaveLength(4);
    botonCon(porId('panel-herramienta'), 'Repetir').click();
    expect(aplicacion.estadoIA.paso).toBe(0);
    expect(aplicacion.estadoIA.registroDeMision).toEqual([]);
    const navMision = botonesDe(porId('panel-herramienta'))
      .find((b) => b.textContent.includes('Misión'));
    aplicacion.estadoIA.paso = 3;
    aplicacion.estadoIA.registroDeMision = ['x'];
    navMision.click();
    expect(aplicacion.estadoIA.paso).toBe(0);
    expect(aplicacion.estadoIA.registroDeMision).toEqual([]);
  });

  it('irAVistaIA con extra, aviso, nav y feedback directos', () => {
    const panel = panelNuevo();
    aplicacion.pintarAvisoDeSimulacionIA(panel);
    expect(panel.textContent).toContain('simulación');
    aplicacion.pintarNavegacionIA(panel, 'Título de prueba');
    expect(panel.querySelector('h3').textContent).toBe('Título de prueba');
    const zona = document.createElement('div');
    panel.appendChild(zona);
    aplicacion.pintarRetroalimentacionIA(zona, 'Bien hecho', true);
    expect(zona.textContent).toContain('Bien hecho');
    aplicacion.pintarRetroalimentacionIA(zona, 'A revisar', false);
    expect(zona.textContent).toContain('A revisar');
    aplicacion.irAVistaIA('preguntas', { familia: 'buscador' });
    expect(aplicacion.estadoIA).toMatchObject({ vista: 'preguntas', familia: 'buscador' });
    aplicacion.irAVistaIA('inicio');
    expect(aplicacion.estadoIA.vista).toBe('inicio');
    panel.remove();
  });
});
