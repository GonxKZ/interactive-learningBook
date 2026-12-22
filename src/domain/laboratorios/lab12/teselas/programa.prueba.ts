import { describe, expect, it } from 'vitest';
import { buclesDe, flopDe, letrasDe, porDondeVa, recorrer, vueltasDe, vueltasPorUna } from './programa.ts';
import type { Atencion, Producto } from './programa.ts';

const producto = (cambios: Partial<Producto> = {}): Producto => ({
  que: 'producto',
  lado: 12,
  orden: 'ijk',
  tesela: 1,
  grande: 0,
  ...cambios,
});
const atencion = (cambios: Partial<Atencion> = {}): Atencion => ({
  que: 'atencion',
  posiciones: 6,
  ancho: 2,
  manera: 'guardada',
  tesela: 3,
  ...cambios,
});

const escritos = (programa: Parameters<typeof buclesDe>[0]): readonly string[] =>
  buclesDe(programa).map(
    ({ eje, paso, vueltas, recorre }) =>
      `${eje} de ${String(paso)} en ${String(paso)}, ${String(vueltas)} (${recorre})`,
  );

describe('los bucles', () => {
  it('sin trocear van en el orden que se pide', () => {
    expect(escritos(producto({ orden: 'kij' }))).toEqual([
      'k de 1 en 1, 12 (numero)',
      'i de 1 en 1, 12 (numero)',
      'j de 1 en 1, 12 (numero)',
    ]);
  });

  it('con teselas saltan primero, y dentro el último pasa a ser el de fuera', () => {
    expect(escritos(producto({ tesela: 4 }))).toEqual([
      'i de 4 en 4, 3 (tesela)',
      'j de 4 en 4, 3 (tesela)',
      'k de 4 en 4, 3 (tesela)',
      'k de 1 en 1, 4 (numero)',
      'i de 1 en 1, 4 (numero)',
      'j de 1 en 1, 4 (numero)',
    ]);
  });

  it('con dos tamaños hay nueve', () => {
    expect(escritos(producto({ orden: 'ikj', tesela: 2, grande: 6 }))).toEqual([
      'i de 6 en 6, 2 (tesela-grande)',
      'k de 6 en 6, 2 (tesela-grande)',
      'j de 6 en 6, 2 (tesela-grande)',
      'i de 2 en 2, 3 (tesela)',
      'k de 2 en 2, 3 (tesela)',
      'j de 2 en 2, 3 (tesela)',
      'j de 1 en 1, 2 (numero)',
      'i de 1 en 1, 2 (numero)',
      'k de 1 en 1, 2 (numero)',
    ]);
  });

  it('dentro de una tesela grande se puede ir número a número', () => {
    expect(escritos(producto({ grande: 6 }))).toEqual([
      'i de 6 en 6, 2 (tesela-grande)',
      'j de 6 en 6, 2 (tesela-grande)',
      'k de 6 en 6, 2 (tesela-grande)',
      'i de 1 en 1, 6 (numero)',
      'j de 1 en 1, 6 (numero)',
      'k de 1 en 1, 6 (numero)',
    ]);
  });

  it('una tesela tan grande como la matriz no añade ninguno', () => {
    expect(escritos(producto({ tesela: 12 }))).toHaveLength(3);
  });

  it('la atención que guarda los parecidos da tres pasadas, y la que no, ninguna', () => {
    expect(escritos(atencion({ tesela: 1 }))).toEqual([
      'k de 1 en 1, 3 (numero)',
      'i de 1 en 1, 6 (numero)',
      'j de 1 en 1, 6 (numero)',
    ]);
    expect(escritos(atencion({ manera: 'sin-guardar' }))).toEqual([
      'i de 3 en 3, 2 (tesela)',
      'j de 3 en 3, 2 (tesela)',
      'i de 1 en 1, 3 (numero)',
      'j de 1 en 1, 3 (numero)',
    ]);
  });

  it('las dos se trocean igual, y una tesela con todas las posiciones no añade bucles', () => {
    expect(escritos(atencion())).toEqual([
      'k de 1 en 1, 3 (numero)',
      ...escritos(atencion({ manera: 'sin-guardar' })),
    ]);
    const sinTrocear = ['i de 1 en 1, 6 (numero)', 'j de 1 en 1, 6 (numero)'];
    expect([1, 6].map((tesela) => escritos(atencion({ manera: 'sin-guardar', tesela })))).toEqual([
      sinTrocear,
      sinTrocear,
    ]);
  });
});

describe('por dónde va', () => {
  const bucles = buclesDe(producto({ tesela: 4 }));

  it('cuenta las vueltas de cada bucle como un cuentakilómetros', () => {
    expect(vueltasDe(producto({ tesela: 4 }))).toBe(12 ** 3);
    expect(porDondeVa(bucles, 0)).toEqual([0, 0, 0, 0, 0, 0]);
    expect(porDondeVa(bucles, 64 + 16 + 5)).toEqual([0, 0, 1, 1, 1, 1]);
    expect(porDondeVa(bucles, 12 ** 3 - 1)).toEqual([2, 2, 2, 3, 3, 3]);
    expect([-1, 0, 2, 5].map((n) => vueltasPorUna(bucles, n))).toEqual([1728, 576, 64, 1]);
  });

  it('suma lo que pone cada bucle de una letra', () => {
    expect(letrasDe(bucles, 64 + 16 + 5)).toEqual({ i: 1, j: 1, k: 5 });
    expect(letrasDe(bucles, 12 ** 3 - 1)).toEqual({ i: 11, j: 11, k: 11 });
  });

  it('al recorrer dice lo mismo, empiece donde empiece', () => {
    const vistas: string[] = [];
    recorrer(bucles, 60, 90, ({ i, j, k }) => vistas.push([i, j, k].join()));
    const esperadas = Array.from({ length: 30 }, (_, n) => {
      const { i, j, k } = letrasDe(bucles, 60 + n);
      return [i, j, k].join();
    });
    expect(vistas).toEqual(esperadas);
  });
});

it('cuenta un producto y una suma por cada número que se acumula', () => {
  expect(flopDe(producto())).toBe(2 * 1728);
  expect(flopDe(atencion())).toBe(4 * 36 * 2);
});
