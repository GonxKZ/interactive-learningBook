/** Cada promesa del modelo salta cuando se rompe: una que no pudiera fallar no comprobaría nada. */
import { describe, expect, it } from 'vitest';
import { invariantes } from './invariantes.ts';
import { motorDeOrden } from './motor.ts';
import type { Configuracion, Escritura, Estado, Lectura, Maquina } from './tipos.ts';

const [X, Y] = [0, 1];
const CONFIGURACION: Configuracion = {
  modelo: 'tso',
  variables: ['x', 'y'],
  programas: [
    [
      { tipo: 'escribir', variable: X, valor: 1 },
      { tipo: 'escribir', variable: Y, valor: 2 },
      { tipo: 'leer', variable: X, registro: 'r1' },
    ],
    [
      { tipo: 'intercambiar', variable: X, valor: 3, registro: 'r2' },
      { tipo: 'leer', variable: Y, registro: 'r3' },
    ],
  ],
  alFinal: [],
  conCaches: true,
  guion: [],
};
const PRIMERA: Escritura = { nucleo: 0, instruccion: 0, variable: X, valor: 1 };
const SEGUNDA: Escritura = { nucleo: 0, instruccion: 1, variable: Y, valor: 2 };
const CAMBIO: Escritura = { nucleo: 1, instruccion: 0, variable: X, valor: 3 };

const inicio = (cambios: Partial<Configuracion> = {}): Estado =>
  motorDeOrden.iniciar({ ...CONFIGURACION, ...cambios });
/** Las promesas que no se cumplen, por su nombre. */
const rotas = (estado: Estado): readonly string[] =>
  invariantes.filter(({ seCumple }) => !seCumple(estado)).map(({ nombre }) => nombre);
const conNucleos = (estado: Estado, cambiar: (maquina: Maquina) => Maquina['nucleos']): Estado => ({
  ...estado,
  maquina: { ...estado.maquina, nucleos: cambiar(estado.maquina) },
});
/** Lo que espera en el búfer del núcleo 0. El del otro sigue vacío. */
const enElBufer = (estado: Estado, ...bufer: readonly Escritura[]): Estado =>
  conNucleos(estado, ({ nucleos }) => nucleos.map((nucleo, n) => (n === 0 ? { ...nucleo, bufer } : nucleo)));
/** Lo que ha leído el núcleo 1 en su primer registro. */
const conLectura = (lectura: Lectura): Estado =>
  conNucleos(inicio(), ({ nucleos }) =>
    nucleos.map((nucleo, n) => (n === 1 ? { ...nucleo, registros: [lectura, null] } : nucleo)),
  );

describe('al empezar', () => {
  it.each([true, false])('se cumple todo, con cachés a la vista o sin ellas: %s', (conCaches) => {
    expect(rotas(inicio({ conCaches }))).toEqual([]);
  });
});

describe('el orden de cada búfer', () => {
  const NOMBRE = 'en cada búfer las escrituras esperan en el orden de su programa';

  it('es el del programa', () => {
    expect(rotas(enElBufer(inicio(), PRIMERA, SEGUNDA))).toEqual([]);
  });

  it.each([
    ['al revés', [SEGUNDA, PRIMERA]],
    ['con la misma dos veces', [SEGUNDA, SEGUNDA]],
    ['con la última fuera de su sitio', [PRIMERA, SEGUNDA, PRIMERA]],
  ])('se rompe %s', (_, bufer) => {
    expect(rotas(enElBufer(inicio(), ...bufer))).toEqual([NOMBRE]);
  });
});

describe('sin búferes', () => {
  it('no puede esperar ninguna escritura', () => {
    const estado = inicio({ modelo: 'sc' });
    expect(rotas(estado)).toEqual([]);
    expect(rotas(enElBufer(estado, PRIMERA))).toEqual(['sin búferes, ninguna escritura espera']);
  });
});

describe('lo que da una lectura', () => {
  const NOMBRE = 'una lectura solo da un 0 o algo que alguien ha escrito en esa variable';
  const lectura = (cambios: Partial<Lectura>): Lectura => ({
    valor: 1,
    variable: X,
    de: 'memoria',
    escritura: PRIMERA,
    ...cambios,
  });

  it.each([
    ['lo que alguien escribió', {}],
    ['lo que alguien intercambió', { valor: 3, escritura: CAMBIO }],
    ['un 0 si nadie había escrito', { valor: 0, escritura: null }],
  ])('puede ser %s', (_, cambios) => {
    expect(rotas(conLectura(lectura(cambios)))).toEqual([]);
  });

  it.each([
    ['algo que no es 0 sin que nadie lo escriba', { escritura: null }],
    ['otro valor', { valor: 2 }],
    ['lo que se escribió en otra variable', { valor: 2, escritura: SEGUNDA }],
    ['lo de una instrucción que no escribe', { escritura: { ...PRIMERA, instruccion: 2 } }],
    ['lo de una instrucción que no existe', { escritura: { ...PRIMERA, instruccion: 9 } }],
  ])('no puede ser %s', (_, cambios) => {
    expect(rotas(conLectura(lectura(cambios)))).toEqual([NOMBRE]);
  });
});

describe('las cachés que hay detrás', () => {
  const NOMBRE = 'lo que dan las cachés es lo último que ha salido de un búfer';

  it('no pueden dar algo que nadie ha sacado de un búfer', () => {
    const estado = inicio();
    const visibles = estado.maquina.visibles.map((_, variable) => (variable === Y ? SEGUNDA : null));
    expect(rotas({ ...estado, maquina: { ...estado.maquina, visibles } })).toEqual([NOMBRE]);
  });

  it('tienen que cumplir lo que se les pide en su propia mesa', () => {
    const estado = inicio();
    const { caches } = estado;
    if (caches === null) throw new Error('La escena no enseña las cachés');
    // El valor sigue siendo el bueno; lo que no cuadra es su versión con la que hay en la memoria.
    const vigente = caches.vigente.map((dato) => ({ ...dato, version: dato.version + 1 }));
    expect(rotas({ ...estado, caches: { ...caches, vigente } })).toEqual([
      'las cachés están siempre de acuerdo, haya lo que haya en los búferes',
    ]);
  });
});

describe('el tablero de finales', () => {
  it('tiene un hueco para cada final conseguido', () => {
    const estado = inicio();
    const columnas = 3;
    const deCeros = Array.from({ length: columnas }, () => 0);
    expect(rotas({ ...estado, conseguidos: [deCeros] })).toEqual([]);
    expect(rotas({ ...estado, conseguidos: [deCeros, deCeros.map(() => 7)] })).toEqual([
      'todos los finales conseguidos tienen su hueco en el tablero',
    ]);
  });
});
