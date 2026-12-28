import { describe, expect, it } from 'vitest';
import { motor } from '#dominio/instrumentos/ins-polimorfismo-segun-strachey/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-polimorfismo-segun-strachey/motor.ts';
import {
  clasificar,
  DATOS,
  OPERACIONES,
  segunLosDos,
} from '#dominio/instrumentos/ins-polimorfismo-segun-strachey/operaciones.ts';
import type { Dato, IdOperacion } from '#dominio/instrumentos/ins-polimorfismo-segun-strachey/operaciones.ts';
import { caminosDe, EN_CORTO, enElHilo } from './reparto.ts';

const dar = (operacion: IdOperacion, guion: readonly Dato[]): Estado =>
  guion.reduce<Estado>(
    (estado) => motor.reducir(estado, { tipo: 'sigue' }).estado,
    motor.iniciar({ operacion, guion }),
  );

describe('por dónde va cada cosa', () => {
  it('antes de darle nada no hay ningún camino', () => {
    const caminos = caminosDe(dar('suma', []));
    expect(caminos.map(({ dato }) => dato)).toEqual(DATOS);
    expect(caminos.every(({ como }) => como === 'sin-dar')).toBe(true);
  });

  it('con `+`, cada tipo va a un trozo distinto, y el círculo se queda fuera', () => {
    const caminos = caminosDe(dar('suma', ['entero', 'real', 'texto', 'circulo']));
    expect(caminos.map(({ como }) => como)).toEqual(['pasa', 'pasa', 'pasa', 'no-compila', 'sin-dar']);
    expect(caminos.map(({ llamada }) => llamada)).toEqual([1, 2, 3, 4, null]);
    expect(caminos.map(({ trozo }) => trozo)).toEqual([0, 1, 2, null, null]);
    expect(caminos.filter(({ ultima }) => ultima).map(({ dato }) => dato)).toEqual(['circulo']);
  });

  it('con `ultimo` van todas al mismo', () => {
    expect(caminosDe(dar('ultimo', DATOS)).map(({ trozo }) => trozo)).toEqual([0, 0, 0, 0, 0]);
  });

  it('con `mitad`, el entero llega convertido', () => {
    const [entero, real] = caminosDe(dar('mitad', ['entero', 'real']));
    expect(entero).toMatchObject({ como: 'pasa', convertido: true, trozo: 0 });
    expect(real).toMatchObject({ como: 'pasa', convertido: false, trozo: 0 });
  });

  it('con `cuadrado`, cada uno trae su multiplicación', () => {
    const caminos = caminosDe(dar('al-cuadrado', ['entero', 'real', 'texto']));
    expect(caminos.map(({ trae }) => trae)).toEqual([
      'el `por` de los enteros',
      'el `por` de los reales',
      null,
      null,
      null,
    ]);
  });
});

describe('los trozos que puede llegar a haber', () => {
  it.each([
    ['suma', 3],
    ['ultimo', 1],
    ['mitad', 1],
    ['describe', 1],
    ['al-cuadrado', 1],
  ] as const)('con %s son %i, y cada camino acaba en uno de ellos', (operacion, cuantos) => {
    const { trozos } = OPERACIONES[operacion];
    expect(trozos).toHaveLength(cuantos);
    for (const { trozo } of caminosDe(dar(operacion, DATOS)))
      if (trozo !== null) expect(trozos[trozo]).toBeDefined();
  });
});

describe('lo que va en un hilo', () => {
  it('queda cerca de donde sale, y así no pisa lo del hilo de al lado', () => {
    const [uno, otro] = [enElHilo(0.1, 0.5), enElHilo(0.3, 0.5)];
    expect(uno.x).toBeGreaterThan(0.1);
    expect(otro.x - uno.x).toBeGreaterThan(0.75 * 0.2);
    expect(uno.y).toBe(otro.y);
    expect(enElHilo(0.5, 0.5).x).toBeCloseTo(0.5);
  });
});

describe('la clase, dicha en corto', () => {
  it('dice lo mismo que el motor', () => {
    for (const operacion of ['suma', 'ultimo', 'mitad', 'describe', 'al-cuadrado'] as const) {
      const clase = clasificar(operacion);
      const { strachey, cardelli } = EN_CORTO[clase];
      const [deStrachey = '', deCardelli = ''] = segunLosDos(clase).split('Cardelli y Wegner');
      if (clase === 'clase-de-tipos') {
        // Son de 1989, y se dice lo mismo de los dos.
        expect([strachey, cardelli]).toEqual(['no la tenía', 'tampoco']);
        expect(deStrachey).toContain('no la tenían');
      } else {
        expect(deStrachey).toContain(strachey);
        expect(deCardelli).toContain(cardelli);
      }
    }
  });
});
