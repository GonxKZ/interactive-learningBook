import { describe, expect, it } from 'vitest';
import { cuantasPartes, enTandas, leerParte, repartir, repartirEnTrabajos } from './reparto.ts';

describe('en cuántos trabajos se reparte la mutación', () => {
  it('uno por cada tanda de trabajo, sin pasar del máximo ni del número de archivos', () => {
    const archivos = [
      { ruta: 'a.ts', peso: 300 },
      { ruta: 'b.ts', peso: 250 },
      { ruta: 'c.ts', peso: 50 },
    ];
    expect(cuantasPartes(archivos, { porParte: 300, maximo: 8 })).toBe(2);
    expect(cuantasPartes(archivos, { porParte: 100, maximo: 8 })).toBe(3);
    expect(cuantasPartes(archivos, { porParte: 200, maximo: 2 })).toBe(2);
  });

  it('un archivo vacío también necesita un trabajo, y ningún archivo no necesita ninguno', () => {
    expect(cuantasPartes([{ ruta: 'tipos.ts', peso: 0 }], { porParte: 300, maximo: 8 })).toBe(1);
    expect(cuantasPartes([], { porParte: 300, maximo: 8 })).toBe(0);
  });
});

describe('qué archivos lleva cada parte', () => {
  it('los más pesados primero, cada uno a la parte con menos peso', () => {
    const archivos = [
      { ruta: 'ligero.ts', peso: 10 },
      { ruta: 'enorme.ts', peso: 100 },
      { ruta: 'mediano.ts', peso: 60 },
      { ruta: 'normal.ts', peso: 50 },
    ];
    expect(repartir(archivos, 2)).toEqual([
      ['enorme.ts', 'ligero.ts'],
      ['mediano.ts', 'normal.ts'],
    ]);
  });

  it('no depende del orden en que lleguen: cada trabajo hace el reparto por su cuenta', () => {
    const archivos = [
      { ruta: 'b.ts', peso: 5 },
      { ruta: 'a.ts', peso: 5 },
      { ruta: 'c.ts', peso: 5 },
    ];
    expect(repartir([...archivos].reverse(), 2)).toEqual(repartir(archivos, 2));
  });
});

describe('qué se muta junto', () => {
  const archivos = [
    { ruta: 'src/domain/a/motor.ts', peso: 70 },
    { ruta: 'src/domain/a/piezas.ts', peso: 60 },
    { ruta: 'src/domain/a/tipos.ts', peso: 10 },
    { ruta: 'src/domain/b/motor.ts', peso: 40 },
    { ruta: 'src/domain/b/dentro/motor.ts', peso: 5 },
  ];

  it('lo de cada carpeta, y en dos veces si no cabe en una', () => {
    expect(enTandas(archivos, 100)).toEqual([
      { rutas: ['src/domain/a/motor.ts'], peso: 70 },
      { rutas: ['src/domain/a/piezas.ts', 'src/domain/a/tipos.ts'], peso: 70 },
      { rutas: ['src/domain/b/motor.ts'], peso: 40 },
      { rutas: ['src/domain/b/dentro/motor.ts'], peso: 5 },
    ]);
    expect(enTandas(archivos, 140).map(({ peso }) => peso)).toEqual([140, 40, 5]);
  });

  it('las tandas se reparten entre los trabajos que hacen falta', () => {
    const pesos = (porParte: number, maximo: number): readonly (readonly number[])[] =>
      repartirEnTrabajos(archivos, { porParte, maximo }).map((tandas) => tandas.map(({ peso }) => peso));
    expect(pesos(100, 6)).toEqual([
      [70, 40],
      [70, 5],
    ]);
    expect(pesos(500, 6)).toEqual([[140, 40, 5]]);
    // Con un solo trabajo, una carpeta no se parte aunque pese más de lo que toca.
    expect(pesos(50, 1)).toEqual([[140, 40, 5]]);
    expect(repartirEnTrabajos([], { porParte: 50, maximo: 6 })).toEqual([]);
  });
});

describe('qué parte se pide', () => {
  it('«2/5» es la segunda de cinco', () => {
    expect(leerParte('2/5')).toEqual({ parte: 2, de: 5 });
  });

  it.each(['0/5', '6/5', '2', '2/', 'a/b', '1/0', '1.5/3', ''])('«%s» no es una parte', (texto) => {
    expect(() => leerParte(texto)).toThrow(/parte/u);
  });
});
