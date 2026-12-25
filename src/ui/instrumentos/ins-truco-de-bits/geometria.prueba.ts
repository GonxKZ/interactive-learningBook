import { describe, expect, it } from 'vitest';
import { mesaDelTruco } from '#dominio/instrumentos/ins-truco-de-bits/instrumento.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-truco-de-bits/motor.ts';
import { ajustes } from './ajustes.ts';
import { pidenPrestado, renglonesDe } from './geometria.ts';

const { motor } = mesaDelTruco;

function tras(configuracion: Configuracion, pasos: number): Estado {
  let estado = motor.iniciar(configuracion);
  for (let dados = 0; dados < pasos; dados += 1) ({ estado } = motor.reducir(estado, { tipo: 'opera' }));
  return estado;
}

describe('los renglones', () => {
  it('están todos desde el principio, y se escriben según se calculan', () => {
    const renglones = renglonesDe(tras({ truco: 'potencia', palabra: 37 }, 2));
    expect(renglones.map(({ formula }) => formula)).toEqual([
      'x',
      'x - 1',
      'v | v >> 1',
      'v | v >> 2',
      'v | v >> 4',
      'v | v >> 8',
      'v | v >> 16',
      'v + 1',
    ]);
    expect(renglones.map(({ escrito }) => escrito?.hexadecimal ?? null)).toEqual([
      '00000025',
      '00000024',
      '00000036',
      null,
      null,
      null,
      null,
      null,
    ]);
  });

  it('señalan los bits que ya no son los del renglón con el que se comparan', () => {
    const cambian = (estado: Estado, lugar: number): readonly number[] =>
      (renglonesDe(estado)[lugar]?.escrito?.octetos ?? []).flatMap(({ bits }) =>
        bits.filter(({ cambia }) => cambia).map(({ bit }) => bit),
      );
    const estado = tras({ truco: 'quitar', palabra: 0xb40 }, 2);
    expect(cambian(estado, 0)).toEqual([]);
    expect(cambian(estado, 1)).toEqual([6, 5, 4, 3, 2, 1, 0]);
    expect(cambian(estado, 2)).toEqual([6]);
  });

  it('una copia sale de la casilla de su bit y llega tantas más allá, contando los huecos entre bytes', () => {
    const [copia, ...otras] = renglonesDe(tras({ truco: 'potencia', palabra: 0x101 }, 2))[2]?.copias ?? [];
    expect(otras).toEqual([]);
    expect(copia).toEqual({
      bit: 8,
      desde: { bits: 23, huecos: 2 },
      hasta: { bits: 24, huecos: 3 },
    });
  });
});

describe('los préstamos', () => {
  it('pide el que vale cero, y el que se ha quedado en cero al prestar', () => {
    expect(pidenPrestado(0x41414141)).toEqual([]);
    expect(pidenPrestado(0x00610100)).toEqual([0, 1, 3]);
    expect(pidenPrestado(0x00000000)).toEqual([0, 1, 2, 3]);
  });

  it('el byte de más a la izquierda no tiene a quién pedirle', () => {
    const octetos = renglonesDe(tras({ truco: 'byte-a-cero', palabra: 0x00610100 }, 1))[1]?.escrito?.octetos;
    expect(octetos?.map(({ cual, pide }) => [cual, pide])).toEqual([
      [3, false],
      [2, false],
      [1, true],
      [0, true],
    ]);
  });
});

describe('los ajustes', () => {
  const [truco, palabra] = ajustes;
  const LIBRE: Configuracion = { truco: 'potencia', palabra: 37 };

  it('el truco se elige y se lee', () => {
    if (truco?.clase !== 'elegir') throw new Error('el primero es el truco');
    for (const { valor } of truco.opciones) expect(truco.leer(truco.poner(LIBRE, valor))).toBe(valor);
    expect(truco.poner(LIBRE, 'otro')).toEqual(LIBRE);
  });

  it('la palabra se escribe en hexadecimal, y lo que no lo es se dice', () => {
    if (palabra?.clase !== 'texto') throw new Error('la segunda es la palabra');
    expect(palabra.leer(LIBRE)).toBe('25');
    expect(palabra.poner(LIBRE, ' 0xFFFF 0000 ')).toEqual({ ...LIBRE, palabra: 0xffff0000 });
    for (const mala of ['', 'hola', '123456789', '-1'])
      expect(palabra.poner(LIBRE, mala)).toHaveProperty('error');
  });
});
