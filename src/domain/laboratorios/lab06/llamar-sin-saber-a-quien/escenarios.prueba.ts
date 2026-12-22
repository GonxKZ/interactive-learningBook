import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import type { Final } from '../../nucleo/motor.ts';
import { escenarios } from './escenarios.ts';
import type { Estado } from './estado.ts';
import { motor } from './motor.ts';
import type { Configuracion } from './tipos.ts';

const escena = (id: string) => {
  const encontrada = escenarios.find((una) => una.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena ${id}.`);
  return encontrada;
};

const respuesta = (id: string): { readonly opcion: string | undefined; readonly porque: string } => {
  const { prediccion } = escena(id);
  if (prediccion === undefined) throw new Error(`${id} no pregunta nada.`);
  const respondida = responderEscena(motor, escena(id));
  if (respondida?.clase !== 'respondida') throw new Error(respondida?.motivo ?? `${id} no tiene respuesta.`);
  return { opcion: prediccion.opciones[respondida.opcion], porque: respondida.explicacion };
};

describe('las escenas', () => {
  it('están las que piden el encargo y los capítulos, y acaban en la libre', () => {
    expect(escenarios.map(({ id }) => id)).toEqual([
      'una-llamada-cuatro-caminos',
      'donde-guarda-cada-uno-la-tabla',
      'despacho-en-c',
      'dos-bases',
      'ajuste-de-this',
      'cuando-el-compilador-ya-lo-sabe',
      'virtual-o-plantilla',
      'rust-monomorfizacion-y-dyn',
      'borrar-el-tipo-a-mano',
      'libre',
    ]);
  });

  it('Rust llega antes porque lee a la vez el objeto y la tabla, y Java el último', () => {
    const { opcion, porque } = respuesta('una-llamada-cuatro-caminos');
    expect(opcion).toBe('Rust');
    expect(porque).toContain('Rust necesita 2 lecturas seguidas; C y C++, 3; Java, 4');
  });

  it('solo crecen los objetos que llevan dentro las funciones', () => {
    const { opcion, porque } = respuesta('donde-guarda-cada-uno-la-tabla');
    expect(opcion).toBe('Solo los de C');
    expect(porque).toContain('de 16 a 40 bytes');
    // Lo que crecen los objetos y lo que crece el montón, que da trozos de dieciséis en dieciséis.
    expect(porque).toContain('son 24\u202F000 bytes de direcciones repetidas');
    expect(porque).toContain('algo menos, 16\u202F000,');
  });

  it('la tabla escrita a mano en C cuesta lo mismo que la de `virtual`', () => {
    expect(respuesta('despacho-en-c').opcion).toBe('Ninguna: leen lo mismo');
  });

  it('con dos bases dan más pasos C++ y Java', () => {
    const { opcion, porque } = respuesta('dos-bases');
    expect(opcion).toBe('En C++ y en Java');
    expect(porque).toContain('C++ pasa de 5 pasos a 6 y Java, de 7 a 9');
  });

  it('sin el ajuste la suma sale mal y nadie avisa', () => {
    const { opcion, porque } = respuesta('ajuste-de-this');
    expect(opcion).toBe('Da otra suma y no avisa nadie');
    expect(porque).toContain('da 0 en vez de 21,708');
  });

  it('cuando el tipo se sabe no queda ningún salto, pero la cabecera sigue ahí', () => {
    const { opcion, porque } = respuesta('cuando-el-compilador-ya-lo-sabe');
    expect(opcion).toBe('Nada: el cuerpo de `area` está copiado en el bucle');
    expect(porque).toContain('16 bytes');
  });

  it('la plantilla ocupa menos en el montón', () => {
    expect(respuesta('virtual-o-plantilla').opcion).toBe('La de la plantilla');
  });

  it('al rectángulo ya no le basta el sitio de dentro cuando lleva un `id`', () => {
    const { opcion, porque } = respuesta('borrar-el-tipo-a-mano');
    expect(opcion).toBe('El rectángulo');
    expect(porque).toContain('El círculo pasa de 8 bytes a 16 y sigue cabiendo; el rectángulo, de 16 a 24');
    expect(porque).toContain('32 bytes por elemento');
  });

  it('el genérico tiene un bucle por tipo', () => {
    const { opcion, porque } = respuesta('rust-monomorfizacion-y-dyn');
    expect(opcion).toBe('Tres');
    expect(porque).toContain('`dyn` sigue con una');
  });
});

describe('las respuestas salen de lo que pasa en las historias', () => {
  const C = { lenguaje: 'c', llamada: 'tabla' } as const;
  const C_SIN_TABLA = { lenguaje: 'c', llamada: 'funcion-en-el-objeto' } as const;
  const VIRTUAL = { lenguaje: 'cpp', llamada: 'virtual' } as const;
  const PLANTILLA = { lenguaje: 'cpp', llamada: 'plantilla' } as const;

  const terminar = (configuracion: Configuracion): Final<Estado> => {
    let estado = motor.iniciar(configuracion);
    for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
      ({ estado } = motor.reducir(estado, accion));
    }
    return { estado, terminada: true };
  };
  /** Lo que se contestaría si la escena acabara de otra manera. */
  const contestar = (id: string, una: Configuracion, otra: Configuracion = una) => {
    const { prediccion } = escena(id);
    if (prediccion === undefined) throw new Error(`${id} no pregunta nada.`);
    const [primera, segunda] = [terminar(una), terminar(otra)];
    const [cual, porque] =
      prediccion.segun === 'las-dos-historias'
        ? [prediccion.correcta([primera, segunda]), prediccion.explicacion([primera, segunda])]
        : [prediccion.correcta([primera]), prediccion.explicacion([primera])];
    return { opcion: prediccion.opciones[cual], porque };
  };
  const de = (id: string): Configuracion => escena(id).configuracion;

  it('si las dos historias son la misma, no cambia nada', () => {
    const repetida = (id: string) => contestar(id, de(id)).opcion;
    expect(repetida('donde-guarda-cada-uno-la-tabla')).toBe('Ninguno');
    expect(repetida('dos-bases')).toBe('En ninguno');
    expect(repetida('ajuste-de-this')).toBe(escena('ajuste-de-this').prediccion?.opciones[0]);
    expect(repetida('borrar-el-tipo-a-mano')).toBe('Ninguna');
  });

  it('si todos tardan lo mismo, llegan a la vez', () => {
    const empate = contestar('una-llamada-cuatro-caminos', {
      ...de('una-llamada-cuatro-caminos'),
      franjas: [C, VIRTUAL],
    });
    expect(empate.opcion).toBe('Llegan todos a la vez');
    const distintos = contestar('una-llamada-cuatro-caminos', {
      ...de('una-llamada-cuatro-caminos'),
      franjas: [C_SIN_TABLA, VIRTUAL],
    });
    expect(distintos.porque).toContain('C, 2; C++, 3');
  });

  it('escribir la tabla a mano se compara con `virtual` lectura a lectura', () => {
    const base = de('despacho-en-c');
    const ahorra = contestar('despacho-en-c', { ...base, franjas: [C_SIN_TABLA, VIRTUAL] });
    expect(ahorra.opcion).toBe(escena('despacho-en-c').prediccion?.opciones[1]);
    expect(ahorra.porque).toContain('C lee 2 palabras y C++, 3');
    const pierde = contestar('despacho-en-c', { ...base, franjas: [VIRTUAL, C_SIN_TABLA] });
    expect(pierde.opcion).toBe(escena('despacho-en-c').prediccion?.opciones[3]);
  });

  it('si el tipo no se sabe, siguen los saltos', () => {
    const base = de('cuando-el-compilador-ya-lo-sabe');
    const { opciones } = escena('cuando-el-compilador-ya-lo-sabe').prediccion ?? { opciones: [] };
    expect(contestar('cuando-el-compilador-ya-lo-sabe', { ...base, franjas: [C, VIRTUAL] }).opcion).toBe(
      opciones[2],
    );
    const uno = { ...base, figuras: base.figuras.slice(0, 1), franjas: [C, VIRTUAL, C, VIRTUAL] } as const;
    expect(contestar('cuando-el-compilador-ya-lo-sabe', uno).opcion).toBe(opciones[0]);
  });

  it('gana quien pide menos, esté en la franja que esté', () => {
    const base = de('virtual-o-plantilla');
    const { opciones } = escena('virtual-o-plantilla').prediccion ?? { opciones: [] };
    const contesta = (franjas: Configuracion['franjas']) =>
      contestar('virtual-o-plantilla', { ...base, franjas }).opcion;
    expect(contesta([VIRTUAL, PLANTILLA])).toBe(opciones[1]);
    expect(contesta([PLANTILLA, VIRTUAL])).toBe(opciones[0]);
    expect(contesta([VIRTUAL, VIRTUAL])).toBe(opciones[2]);
  });
});
