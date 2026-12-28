import { describe, expect, it } from 'vitest';
import { motor } from '#dominio/instrumentos/ins-paso-por-valor-y-por-nombre/motor.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-paso-por-valor-y-por-nombre/motor.ts';
import { ARGUMENTOS } from '#dominio/instrumentos/ins-paso-por-valor-y-por-nombre/procedimientos.ts';
import { viajes } from './viajes.ts';

/** Lo que se mueve en ese paso, contando desde uno. */
function enElPaso(paso: number, { procedimiento = 'suma', ...resto }: Partial<Configuracion>) {
  let anterior = motor.iniciar({
    ...{ procedimiento, argumentos: ARGUMENTOS[procedimiento], porValor: [], renombra: true },
    ...resto,
  });
  for (let cual = 1; ; cual += 1) {
    const { estado, sucesos } = motor.reducir(anterior, { tipo: 'sigue' });
    if (cual === paso)
      return viajes({ sucesos, anterior, estado }).map(({ desde, hacia, que, tramo }) =>
        [desde, hacia, que, ...(tramo ?? [0, 1])].join(' '),
      );
    anterior = estado;
  }
}

describe('lo que viaja en un paso', () => {
  it('por nombre, el número sale del array, pasa por la papeleta y llega a la suma', () => {
    // `n := 4`, `s := 0`, empieza, compara y suma.
    expect(enElPaso(5, { porValor: ['n'] })).toEqual([
      'fuera/v/1 argumentos/x 2 0 0.5',
      'argumentos/x dentro/s 2 0.5 1',
    ]);
  });

  it('si se calcula dos veces, viaja dos veces', () => {
    expect(enElPaso(1, { procedimiento: 'cuadrado' })).toEqual([
      'fuera/v/3 argumentos/x 1 0 0.25',
      'argumentos/x dentro/cuadrado 2 0.25 0.5',
      'fuera/v/3 argumentos/x 1 0.5 0.75',
      'argumentos/x dentro/cuadrado 2 0.75 1',
    ]);
  });

  it('por valor viaja una vez, hasta su variable', () => {
    expect(enElPaso(1, { porValor: ['n'] })).toEqual(['argumentos/n dentro/n 4 0 1']);
    expect(enElPaso(1, { procedimiento: 'cuadrado', porValor: ['x'] })).toEqual([
      'fuera/v/3 argumentos/x 1 0 0.5',
      'argumentos/x dentro/x 2 0.5 1',
    ]);
  });

  it('de una variable de dentro a otra va directo', () => {
    expect(enElPaso(3, { procedimiento: 'cambia' })).toEqual(['dentro/t fuera/v/1 3 0 1']);
    expect(enElPaso(15, { porValor: ['n'] })).toEqual([]);
    expect(enElPaso(17, { porValor: ['n'] })).toEqual(['dentro/s dentro/suma 10 0 1']);
  });

  it('para comparar se calcula y no se guarda', () => {
    expect(enElPaso(4, { porValor: ['n'] })).toEqual(['fuera/i argumentos/k 1 0 1']);
  });

  it('poner un número escrito en el programa no mueve nada', () => {
    expect(enElPaso(2, { porValor: ['n'] })).toEqual([]);
    expect(enElPaso(3, { porValor: ['n'] })).toEqual([]);
  });
});
