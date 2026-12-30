import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { FECHAS, LENGUAJES } from '#dominio/instrumentos/ins-cuatro-fechas-de-un-lenguaje/lenguajes.ts';
import { cruces, ordenar, TODOS } from '#dominio/instrumentos/ins-cuatro-fechas-de-un-lenguaje/motor.ts';
import { crucesDe, hilosDe } from './hilos.ts';

const fecha = fc.constantFrom(...FECHAS);
const pila = fc.shuffledSubarray([...TODOS], { minLength: 2 });

describe('los hilos entre dos ordenaciones', () => {
  test.prop([pila, fecha, fecha])(
    'se cruzan tantas veces como parejas se han dado la vuelta',
    (unos, antes, por) => {
      const anterior = { orden: ordenar(unos, antes), por: antes };
      const orden = ordenar(anterior.orden, por);
      const hilos = hilosDe({ guion: [], orden, por, antes }, anterior);
      expect(crucesDe(hilos)).toHaveLength(cruces(orden, antes, por).length);
    },
  );

  test.prop([pila, fecha, fecha])(
    'cada uno sale del renglón en el que estaba su ficha, y solo se cambian el sitio los que empataban',
    (unos, antes, por) => {
      const anterior = { orden: ordenar(unos, antes), por: antes };
      const hilos = hilosDe({ guion: [], orden: ordenar(anterior.orden, por), por, antes }, anterior);
      for (const { cual, desde } of hilos) {
        const alli = anterior.orden[desde];
        const [suya, laDeAlli] = [cual, alli ?? cual].map((uno) => LENGUAJES[uno].marcas[antes]);
        if (alli !== cual)
          expect(laDeAlli).toMatchObject({ ano: suya !== undefined && 'ano' in suya ? suya.ano : 0 });
      }
    },
  );

  it('sin norma se quedan debajo, y sus hilos salen de donde estaban', () => {
    const anterior = {
      orden: ordenar(ordenar(ordenar(TODOS, 'invencion'), 'primera'), 'norma'),
      por: 'norma',
    } as const;
    const orden = ordenar(anterior.orden, 'adopcion');
    const hilos = hilosDe({ guion: [], orden, por: 'adopcion', antes: 'norma' }, anterior);
    const ml = hilos.find(({ cual }) => cual === 'ml');
    expect([ml?.desde, ml?.hasta]).toEqual([anterior.orden.indexOf('ml'), orden.indexOf('ml')]);
    expect(ml?.desde).not.toBe(ml?.hasta);
  });

  it('al quitar una ficha se siguen comparando las dos ordenaciones de las que quedan', () => {
    const anterior = { orden: ordenar(TODOS, 'norma'), por: 'norma' } as const;
    const orden = anterior.orden.filter((cual) => cual !== 'go');
    const hilos = hilosDe({ guion: [], orden, por: 'norma', antes: 'invencion' }, anterior);
    expect(hilos.map(({ cual }) => cual)).toEqual(orden);
    expect(hilos.map(({ desde }) => ordenar(orden, 'invencion')[desde])).toEqual(orden);
  });

  test.prop([pila, fecha, fecha])(
    'van de cada puesto de antes a cada puesto de ahora',
    (unos, antes, por) => {
      const anterior = { orden: ordenar(unos, antes), por: antes };
      const orden = ordenar(anterior.orden, por);
      const hilos = hilosDe({ guion: [], orden, por, antes }, anterior);
      const puestos = orden.map((_, puesto) => puesto);
      expect(hilos.map(({ hasta }) => hasta)).toEqual(puestos);
      expect(hilos.map(({ desde }) => desde).toSorted((a, b) => a - b)).toEqual(puestos);
    },
  );

  it('el cruce está donde los dos hilos van a la misma altura', () => {
    const hilos = [
      { cual: 'c', desde: 0, hasta: 1, vale: true },
      { cual: 'java', desde: 1, hasta: 0, vale: true },
      { cual: 'go', desde: 2, hasta: 2, vale: false },
    ] as const;
    const [cruce, ...mas] = crucesDe(hilos);
    expect(mas).toEqual([]);
    expect(cruce?.x).toBeCloseTo(0.5, 5);
    expect(cruce?.y).toBeCloseTo(0.5, 5);
  });

  it('la primera vez que se ordenan solo dicen de dónde viene cada ficha', () => {
    const orden = ordenar(TODOS, 'norma');
    const hilos = hilosDe({ guion: [], orden, por: 'norma', antes: null }, { orden: TODOS, por: null });
    expect(hilos.map(({ desde }) => TODOS[desde])).toEqual(orden);
    expect(crucesDe(hilos)).toEqual([]);
    expect(hilosDe({ guion: [], orden, por: 'norma', antes: null }, null)).toEqual([]);
  });
});
