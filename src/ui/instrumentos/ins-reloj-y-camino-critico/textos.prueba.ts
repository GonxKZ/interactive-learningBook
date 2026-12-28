import { describe, expect, it } from 'vitest';
import { motor } from '#dominio/instrumentos/ins-reloj-y-camino-critico/motor.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-reloj-y-camino-critico/motor.ts';
import { columnasDe, comoVa, laEsfera, notasDe } from './textos.ts';

const CINCO: Configuracion = { cifras: 4, periodo: 8, lista: [5, 3, 1, 4, 2] };

function dar(configuracion: Configuracion, pasos: number): Estado {
  let estado = motor.iniciar(configuracion);
  for (let i = 0; i < pasos; i += 1) ({ estado } = motor.reducir(estado, { tipo: 'paso' }));
  return estado;
}

describe('lo que se dice al lado del reloj', () => {
  it('cuánto falta para el flanco, y si la suma ha acabado', () => {
    expect(comoVa(dar(CINCO, 0))).toEqual(['El reloj sube dentro de 8 pasos.', 'La suma todavía cambia.']);
    expect(comoVa(dar(CINCO, 7))).toEqual(['El reloj sube en el paso siguiente.', 'La suma está quieta.']);
    expect(comoVa(dar(CINCO, 8))).toEqual(['El reloj acaba de subir.', 'La suma todavía cambia.']);
  });

  it('al acabar la lista, lo que ha quedado y lo que tenía que quedar', () => {
    expect(comoVa(dar(CINCO, 48))).toEqual(['La lista ha acabado.', 'Queda 13, y la suma es 15.']);
    expect(comoVa(dar({ ...CINCO, periodo: 16 }, 96))).toEqual([
      'La lista ha acabado.',
      'Queda 15, que es la suma.',
    ]);
    expect(comoVa(dar({ cifras: 4, periodo: 14, lista: [7, 2, 7] }, 56))).toEqual([
      'La lista ha acabado.',
      'No queda ningún número: alguna cifra sigue cambiando.',
    ]);
  });
});

describe('la esfera', () => {
  it('es el periodo en el que está, con los pasos en los que se ha sumado', () => {
    const { periodo, fase, sumando } = laEsfera(dar(CINCO, 13));
    expect({ periodo, fase }).toEqual({ periodo: 8, fase: 5 });
    expect(sumando).toHaveLength(6);
    expect(sumando).toEqual([true, true, true, true, true, true]);
    expect(laEsfera(dar(CINCO, 7)).sumando).toEqual([true, true, true, true, false, false, false, false]);
  });
});

describe('debajo de los flancos', () => {
  it('se escribe lo que quedó guardado, y si está mal', () => {
    expect(notasDe(dar(CINCO, 15))).toEqual([]);
    expect(notasDe(dar(CINCO, 24))).toEqual([
      { en: 8, texto: '5', mal: false },
      { en: 16, texto: '7', mal: true },
    ]);
    const sinDecidir = dar({ cifras: 4, periodo: 14, lista: [7, 2, 7] }, 56);
    expect(notasDe(sinDecidir).at(-1)).toEqual({ en: 42, texto: 'x', mal: true });
  });

  it('el eje llega hasta que se ve lo último que se guardó', () => {
    expect(columnasDe(CINCO)).toBe(49);
  });
});
