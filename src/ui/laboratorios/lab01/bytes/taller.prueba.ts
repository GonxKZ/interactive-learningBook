import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { LARGO } from '#dominio/laboratorios/lab01/bytes/estado.ts';
import type { Linea } from '#dominio/laboratorios/lab01/bytes/estado.ts';
import { bytesDe, TIPOS } from '#dominio/laboratorios/lab01/bytes/tipos.ts';
import { configurar, final, historia, unNumero } from './_pruebas/historia.ts';
import {
  ALTO,
  altoDe,
  alturaDe,
  casillasALaVista,
  colocarTaller,
  cuantasCasillas,
  comoLoVeC,
  hiloDe,
  lotesDe,
} from './taller.ts';

const lee = (nombre: string, en: number, como: 'memcpy' | 'puntero' = 'memcpy'): Linea => ({
  clase: 'lee',
  nombre,
  tipo: 'uint32_t',
  en,
  como,
});

describe('el taller', () => {
  it('la que se guarda va encima, sobre sus casillas, y las que se leen, debajo y sin pisarse', () => {
    const { variables } = colocarTaller(
      final(configurar('little', ...unNumero(1), lee('y', 1), lee('z', 1))),
    );
    expect(variables.map(({ nombre, encima, columna, fila }) => [nombre, encima, columna, fila])).toEqual([
      ['x', true, 1, 0],
      ['y', false, 1, 0],
      ['z', false, 5, 0],
    ]);
  });

  it('debajo, el rótulo de una sola va en un renglón, y el de dos, en dos y más estrecho', () => {
    const debajo = (...cuales: readonly Linea[]) =>
      colocarTaller(final(configurar('little', ...unNumero(0), ...cuales)))
        .variables.filter(({ encima }) => !encima)
        .map(({ nombre, renglones, ancho }) => [nombre, renglones, ancho]);
    expect(debajo(lee('y', 0))).toEqual([['y', 1, 7]]);
    expect(debajo(lee('y', 0), lee('z', 4))).toEqual([
      ['y', 2, 4],
      ['z', 2, 4],
    ]);
  });

  it('al final de la tira, las fichas siguen sobre sus casillas y el rótulo va hacia la izquierda', () => {
    const [x] = colocarTaller(final(configurar('big', ...unNumero(12)))).variables;
    expect(x).toMatchObject({ columna: 12, bytes: 4, desde: 9, ancho: 7 });
  });

  it('sin variables encima, la tira empieza arriba del todo', () => {
    const taller = colocarTaller(
      final(configurar('little', { clase: 'copia', en: 0, bytes: [1, 2, 3, 4] }, lee('n', 0))),
    );
    expect(taller.tira).toBe(0);
    expect(taller.alto).toBeCloseTo(taller.suelo + ALTO.hilos + ALTO.ficha + ALTO.renglon);
  });

  test.prop([
    fc.array(fc.record({ tipo: fc.constantFrom(...TIPOS), sitio: fc.nat({ max: 15 }) }), {
      minLength: 1,
      maxLength: 8,
    }),
  ])('ninguna variable pisa a otra ni se sale de la tira', (cuales) => {
    const lineas = cuales.map(({ tipo, sitio }, cual): Linea => ({
      clase: 'lee',
      nombre: `v${String(cual)}`,
      tipo,
      en: Math.min(sitio, LARGO - bytesDe(tipo)),
      como: 'memcpy',
    }));
    const taller = colocarTaller(final(configurar('little', ...lineas)));
    const ocupadas = taller.variables.flatMap(({ desde, ancho, fila }) =>
      Array.from({ length: ancho }, (_, lugar) => `${String(fila)}:${String(desde + lugar)}`),
    );
    expect(new Set(ocupadas).size).toBe(ocupadas.length);
    for (const una of taller.variables) {
      expect(una.desde).toBeGreaterThanOrEqual(0);
      expect(una.desde + una.ancho).toBeLessThanOrEqual(LARGO);
      expect(una.columna).toBeGreaterThanOrEqual(una.desde);
      expect(una.columna + una.bytes).toBeLessThanOrEqual(una.desde + una.ancho);
      expect(alturaDe(taller, una) + altoDe(una)).toBeLessThanOrEqual(taller.alto + 1e-9);
    }
  });
});

describe('los hilos', () => {
  const hilosDe = (orden: 'little' | 'big'): readonly string[] => {
    const taller = colocarTaller(final(configurar(orden, ...unNumero(0))));
    const [x] = taller.variables;
    if (x === undefined) throw new Error('Falta la variable');
    return [3, 2, 1, 0].map((peso) => hiloDe(taller, x, peso, orden === 'big' ? 3 - peso : peso));
  };
  const puntas = (hilo: string): readonly (string | undefined)[] => {
    const numeros = hilo.split(/[MC ]/u).filter(Boolean);
    return [numeros[0], numeros.at(-2)];
  };

  it('en una big-endian caen rectos', () => {
    for (const hilo of hilosDe('big')) {
      const [sale, llega] = puntas(hilo);
      expect(sale).toBe(llega);
    }
  });

  it('en una little-endian el primero va al último, y el último al primero', () => {
    expect(hilosDe('little').map(puntas)).toEqual([
      ['0.5', '3.5'],
      ['1.5', '2.5'],
      ['2.5', '1.5'],
      ['3.5', '0.5'],
    ]);
  });
});

describe('la tira', () => {
  it('lo que se escribió de una vez va junto, y lo que no ha escrito nadie, suelto', () => {
    const { memoria } = final(
      configurar('little', ...unNumero(1), { clase: 'copia', en: 5, bytes: [0x48, 0x4f] }),
    );
    expect(lotesDe(memoria).slice(0, 8)).toEqual([null, 0, 0, 0, 0, 1, 1, null]);
  });

  it('se ven las casillas de la línea que toca y, si no usa ninguna, las de la última que las usó', () => {
    const pasos = historia(configurar('little', ...unNumero(8), lee('y', 2)));
    const vistas = pasos.map(({ estado }) => casillasALaVista(estado).join('-'));
    expect(vistas).toEqual(['8-12', '8-12', '8-12', '8-12', '8-12', '2-6', '2-6', '2-6', '2-6', '2-6']);
  });
});

describe('lo que dice C', () => {
  it('nada hasta que se toca la tira, y basta una línea mala para todo el programa', () => {
    const con = (como: 'memcpy' | 'puntero') => configurar('little', ...unNumero(1), lee('y', 1, como));
    expect(comoLoVeC(historia(con('memcpy'))[0]?.estado ?? final(con('memcpy')))).toBe('por-ver');
    expect(comoLoVeC(final(con('memcpy')))).toBe('definido');
    expect(comoLoVeC(final(con('puntero')))).toBe('indefinido');
  });

  it('leer trozos de otro número no queda claro', () => {
    const lineas: readonly Linea[] = [
      { clase: 'declara', nombre: 'x', tipo: 'uint32_t', texto: '1' },
      { clase: 'guarda', nombre: 'x', en: 0, como: 'puntero' },
      { clase: 'guarda', nombre: 'x', en: 4, como: 'puntero' },
      { clase: 'guarda', nombre: 'x', en: 2, como: 'memcpy' },
    ];
    const estado = final(configurar('little', ...lineas));
    expect(comoLoVeC({ ...estado, reglas: ['su-tipo', 'a-caballo'] })).toBe('dudoso');
    expect(comoLoVeC({ ...estado, reglas: ['otro-tipo', 'a-caballo'] })).toBe('indefinido');
  });
});

describe('cuántas casillas se dibujan', () => {
  test('en pantalla, todas', () => {
    expect(cuantasCasillas(final(configurar('little', ...unNumero(0))), 'pantalla')).toBe(LARGO);
  });

  test('en papel, la mitad si el programa no pasa de ahí', () => {
    expect(cuantasCasillas(final(configurar('little', ...unNumero(4))), 'papel')).toBe(LARGO / 2);
    expect(cuantasCasillas(final(configurar('little', ...unNumero(5))), 'papel')).toBe(LARGO);
  });

  test('las variables caben también en la mitad', () => {
    const { variables } = colocarTaller(final(configurar('little', ...unNumero(3))), LARGO / 2);
    for (const { desde, ancho } of variables) expect(desde + ancho).toBeLessThanOrEqual(LARGO / 2);
  });
});
