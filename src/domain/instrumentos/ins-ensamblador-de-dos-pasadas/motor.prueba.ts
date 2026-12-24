import { describe, expect, it } from 'vitest';
import { arrancar, ciclo } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import { ensamblarEntero, esFallo, leerLinea } from './ensamblador.ts';
import { motor } from './motor.ts';
import type { Configuracion } from './motor.ts';
import { DOBLE, PRODUCTO, PRODUCTO_QUE_BORRA } from './programas.ts';

function historia(configuracion: Configuracion) {
  let estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    const paso = motor.reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = paso.estado;
  }
  return { estado, textos };
}

function correr(memoria: readonly number[], contador = 0) {
  let maquina = { ...arrancar(memoria), contador };
  while (maquina.fase !== 'parada' && maquina.ciclo < 1000) maquina = ciclo(maquina).maquina;
  return maquina;
}

describe('las dos pasadas', () => {
  const { estado, textos } = historia({ lineas: PRODUCTO_QUE_BORRA });

  it('la tabla y los números son los que imprime el ensamblador escrito en C', () => {
    expect(estado.tabla.map(({ nombre, celda }) => `${nombre} ${celda}`)).toEqual([
      'otra 2',
      'fin 10',
      'cero 11',
      'menosuno 12',
      'suma 13',
      'siete 14',
      'vueltas 15',
    ]);
    expect(estado.traducidas.map(({ numero }) => numero)).toEqual([
      27, 45, 29, 62, 45, 31, 60, 47, 106, 82, 0, 0, 255, 0, 7, 3,
    ]);
    expect(estado.traducidas.map(({ marca }) => marca)).toEqual([
      ...Array.from({ length: 10 }, () => true),
      ...Array.from({ length: 6 }, () => false),
    ]);
  });

  it('cuenta lo que hace en cada línea', () => {
    expect(textos).toHaveLength(32);
    expect(textos.slice(1, 3)).toEqual([
      'La línea 1 no tiene etiqueta. Ocupa una celda y se sigue.',
      'La línea 2 se llama «otra», y a la tabla va que «otra» es la celda 2.',
    ]);
    expect(textos.slice(24, 27)).toEqual([
      'De `JZ fin` sale un 106. Lleva una dirección dentro, y se marca.',
      'De `JUMP otra` sale un 82. Lleva una dirección dentro, y se marca.',
      'De `fin: HALT` sale un 0. No lleva ninguna dirección, y va sin marca.',
    ]);
  });

  it('de un nombre se llega a su línea y a los números que llevan su celda dentro', () => {
    const relaciones = (nombre: string) =>
      motor.examinar(estado, `tabla/${nombre}`)?.relaciones.map(({ tipo, hacia }) => `${tipo} ${hacia}`);
    expect(relaciones('fin')).toEqual(['describe texto/linea-10', 'alimenta salida/numero-8']);
    expect(relaciones('vueltas')).toEqual([
      'describe texto/linea-15',
      'alimenta salida/numero-5',
      'alimenta salida/numero-7',
    ]);
  });

  it('lo que sale funciona', () => {
    expect(correr(estado.traducidas.map(({ numero }) => numero)).memoria[13]).toBe(21);
    const sinBorrar = ensamblarEntero(PRODUCTO);
    if (esFallo(sinBorrar)) throw new Error('El programa del capítulo no se ensambla');
    expect(correr(sinBorrar.map(({ numero }) => numero)).memoria[11]).toBe(21);
  });
});

describe('la carga', () => {
  it('suma la base a los que llevan marca, y el programa sigue doblando', () => {
    const { estado, textos } = historia({ lineas: DOBLE, base: 8 });
    expect(estado.cargadas).toEqual([28, 60, 44, 0, 21]);
    expect(textos.slice(-2)).toEqual([
      'El 0 no tiene marca, y a la celda 11 va tal cual.',
      'El 21 no tiene marca, y a la celda 12 va tal cual.',
    ]);
    const memoria = [...Array.from({ length: 8 }, () => 0), ...estado.cargadas];
    expect(correr(memoria, 8).memoria[12]).toBe(42);
  });

  it('se para si no cabe', () => {
    const { estado, textos } = historia({ lineas: DOBLE, base: 13 });
    expect(estado.fallo).toEqual({ tipo: 'no-cabe' });
    expect(textos.at(-1)).toBe('La memoria se acaba en la celda 15, y el programa sigue.');
  });
});

describe('lo que está mal escrito', () => {
  it.each([
    [['LOAD nadie'], 'La línea 0 nombra a «nadie», y ese nombre no es la etiqueta de ninguna línea.'],
    [['a: 1', 'a: 2'], 'El nombre «a» ya estaba en la tabla, y no puede ser el de dos celdas.'],
    [
      ['a: 1', 'RESTA a'],
      'En la línea 1 pone `RESTA a`, que no es una orden ni un número de los que caben en una celda.',
    ],
  ])('%j', (lineas, texto) => {
    expect(historia({ lineas }).textos.at(-1)).toBe(texto);
  });

  it('una orden sin nombre, HALT con nombre y un número que no cabe no son líneas', () => {
    expect(['LOAD', 'HALT fin', '256', '7 suma', 'Load suma', ''].map(leerLinea)).toEqual(
      Array.from({ length: 6 }, () => null),
    );
  });
});

it('al meter o quitar una línea se vuelve a empezar', () => {
  const antes = historia({ lineas: PRODUCTO }).estado;
  const metida = motor.reducir(antes, { tipo: 'inserta', linea: 0, texto: 'LOAD cero' });
  expect(metida.estado.lineas).toHaveLength(15);
  expect(metida.estado.fase).toBe('primera');
  expect(motor.reducir(metida.estado, { tipo: 'quita', linea: 0 }).estado.lineas).toEqual(PRODUCTO);
  expect(motor.reducir(antes, { tipo: 'quita', linea: 14 })).toEqual({
    estado: antes,
    sucesos: [{ tipo: 'no-hay-linea' }],
  });
});
