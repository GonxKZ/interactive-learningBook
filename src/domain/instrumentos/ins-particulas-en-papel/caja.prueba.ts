import { describe, expect, it } from 'vitest';
import type { Caja, Particula } from './caja.ts';
import {
  buscarCiclo,
  cajaDelCapitulo,
  darPaso,
  dibujar,
  huella,
  juntas,
  mover,
  normalizar,
  seCruzan,
} from './caja.ts';

const p = (nombre: string, x: number, v: 1 | -1): Particula => ({ nombre, x, v });

/** Las diez filas de la hoja, tal como están impresas en el capítulo y como las escribe el programa en C. */
const HOJA = [
  'o..o...o.o',
  '.oo.....o.',
  '.oo....o.o',
  'o..o..o.o.',
  '.o..oo.o..',
  '..o.ooo...',
  '...o.oo...',
  '..o.o..o..',
  '.o.o.o..o.',
  'o.o...o..o',
];

function filas(caja: Caja, cuantas: number, rebote = true): readonly Caja[] {
  const lista = [caja];
  for (let t = 1; t < cuantas; t += 1) lista.push(darPaso(lista.at(-1) ?? caja, rebote));
  return lista;
}

describe('el paso de una partícula', () => {
  it('avanza una casilla hacia donde iba', () => {
    expect(mover(p('A', 4, 1), 10, true)).toEqual(p('A', 5, 1));
    expect(mover(p('A', 4, -1), 10, true)).toEqual(p('A', 3, -1));
  });

  it('en la pared cambia de sentido y avanza en el mismo paso', () => {
    expect(mover(p('A', 9, 1), 10, true)).toEqual(p('A', 8, -1));
    expect(mover(p('A', 0, -1), 10, true)).toEqual(p('A', 1, 1));
  });

  it('llega hasta la última casilla sin rebotar antes de tiempo', () => {
    expect(mover(p('A', 8, 1), 10, true)).toEqual(p('A', 9, 1));
    expect(mover(p('A', 1, -1), 10, true)).toEqual(p('A', 0, -1));
  });

  it('sin rebote, se sale', () => {
    expect(mover(p('C', 9, 1), 10, false)).toEqual(p('C', 10, 1));
    expect(mover(p('B', 0, -1), 10, false)).toEqual(p('B', -1, -1));
  });
});

describe('la hoja del capítulo', () => {
  it('sale igual que la impresa, fila a fila', () => {
    expect(filas(cajaDelCapitulo, 10).map(dibujar)).toEqual(HOJA);
  });

  it('acaba con las posiciones que comprueba el capítulo siguiente', () => {
    expect(
      filas(cajaDelCapitulo, 11)
        .at(-1)
        ?.particulas.map(({ x }) => x),
    ).toEqual([8, 7, 1, 1]);
  });

  it('en t = 1 están juntas C y D, y nadie más', () => {
    const [, segunda] = filas(cajaDelCapitulo, 2);
    expect(segunda && juntas(segunda)).toEqual([{ casilla: 8, nombres: ['C', 'D'] }]);
    expect(juntas(cajaDelCapitulo)).toEqual([]);
  });

  it('al dibujar no pinta a quien se ha salido', () => {
    expect(dibujar({ ancho: 3, particulas: [p('A', -1, -1), p('B', 3, 1), p('C', 1, 1)] })).toBe('.o.');
  });

  it('de t = 1 a t = 2, A y B se cambian la casilla sin estar juntas', () => {
    const [, una, dos] = filas(cajaDelCapitulo, 3);
    if (una === undefined || dos === undefined) throw new Error('faltan filas');
    expect(seCruzan(una, dos)).toEqual([['A', 'B']]);
    expect(seCruzan(cajaDelCapitulo, una)).toEqual([]);
  });

  it('en la hoja hay tres reuniones, y A no está en ninguna', () => {
    const reuniones = filas(cajaDelCapitulo, 10).flatMap((caja, t) =>
      juntas(caja).map(({ casilla, nombres }) => [t, casilla, nombres.join('')]),
    );
    expect(reuniones).toEqual([
      [1, 8, 'CD'],
      [6, 3, 'BD'],
      [7, 4, 'BC'],
    ]);
  });

  it('A se cruza con las otras tres, con cada una en su momento', () => {
    const hoja = filas(cajaDelCapitulo, 10);
    const cruces = hoja.slice(1).flatMap((despues, t) =>
      seCruzan(hoja[t] ?? despues, despues)
        .filter(([una]) => una === 'A')
        .map(([, otra]) => [t, t + 1, otra]),
    );
    expect(cruces).toEqual([
      [1, 2, 'B'],
      [4, 5, 'D'],
      [5, 6, 'C'],
    ]);
  });

  it('en la hoja rebotan C al salir de t = 2 y B al salir de t = 3, y nadie más', () => {
    const hoja = filas(cajaDelCapitulo, 10);
    const rebotes = hoja
      .slice(1)
      .flatMap((despues, t) =>
        despues.particulas
          .filter(({ v }, i) => v !== hoja[t]?.particulas[i]?.v)
          .map(({ nombre, x }) => [t, nombre, x]),
      );
    expect(rebotes).toEqual([
      [2, 'C', 8],
      [3, 'B', 1],
    ]);
  });

  it('ir una detrás de otra no es cruzarse', () => {
    const fila: Caja = { ancho: 10, particulas: [p('A', 1, 1), p('B', 2, 1), p('C', 3, 1)] };
    expect(seCruzan(fila, darPaso(fila, true))).toEqual([]);
  });

  it('con varias reuniones a la vez, las da de izquierda a derecha', () => {
    const caja: Caja = { ancho: 10, particulas: [p('A', 7, 1), p('B', 2, 1), p('C', 2, -1), p('D', 7, 1)] };
    expect(juntas(caja)).toEqual([
      { casilla: 2, nombres: ['B', 'C'] },
      { casilla: 7, nombres: ['A', 'D'] },
    ]);
  });

  it('la nota que hay que dejar lleva la casilla y el sentido de cada una', () => {
    expect(huella(cajaDelCapitulo)).toBe('0,1;3,-1;7,1;9,-1');
  });
});

describe('cuándo se repite todo', () => {
  it('la caja del capítulo vuelve en t = 19 al estado de t = 1', () => {
    expect(buscarCiclo(cajaDelCapitulo)).toEqual({ empiezaEn: 1, periodo: 18 });
  });

  it('si nadie empieza de espaldas a su pared, vuelve al estado del principio', () => {
    const caja: Caja = { ancho: 10, particulas: [p('A', 4, 1)] };
    expect(buscarCiclo(caja)).toEqual({ empiezaEn: 0, periodo: 18 });
  });

  it('una caja de dos casillas se repite cada dos pasos', () => {
    expect(buscarCiclo({ ancho: 2, particulas: [p('A', 0, -1)] })).toEqual({ empiezaEn: 0, periodo: 2 });
  });
});

describe('lo que admite la caja', () => {
  it('deja como está lo que ya vale', () => {
    expect(normalizar(cajaDelCapitulo)).toEqual(cajaDelCapitulo);
  });

  it('mete en la caja las posiciones de fuera y las que no son enteras', () => {
    const { particulas } = normalizar({
      ancho: 10,
      particulas: [p('A', -3, 1), p('B', 40, 1), p('C', 2.7, 1)],
    });
    expect(particulas.map(({ x }) => x)).toEqual([0, 9, 2]);
  });

  it('una posición que no es un número acaba en la primera casilla', () => {
    expect(normalizar({ ancho: 10, particulas: [p('A', Number.NaN, 1)] }).particulas).toEqual([p('A', 0, 1)]);
  });

  it('limita el ancho y el número de partículas, para que todos los estados se puedan mirar uno a uno', () => {
    const muchas = Array.from({ length: 6 }, (_, i) => p(`P${i}`, i, 1));
    const grande = normalizar({ ancho: 99, particulas: muchas });
    expect(grande.ancho).toBe(10);
    expect(grande.particulas).toHaveLength(4);
    expect(normalizar({ ancho: 1, particulas: muchas }).ancho).toBe(2);
  });
});
