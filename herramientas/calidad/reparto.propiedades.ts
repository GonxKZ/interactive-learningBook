import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { cuantasPartes, repartir, repartirEnTrabajos } from './reparto.ts';

const archivos = fc.uniqueArray(
  fc.record({ ruta: fc.string({ minLength: 1 }), peso: fc.nat({ max: 2000 }) }),
  { selector: ({ ruta }) => ruta, maxLength: 40 },
);

test.prop([archivos, fc.integer({ min: 1, max: 12 })])(
  'cada archivo cae en una parte y solo en una',
  (lista, partes) => {
    const reparto = repartir(lista, partes);
    expect(reparto).toHaveLength(partes);
    expect(reparto.flat().sort()).toEqual(lista.map(({ ruta }) => ruta).sort());
  },
);

test.prop([archivos, fc.integer({ min: 1, max: 1000 }), fc.integer({ min: 1, max: 12 })])(
  'ninguna parte se queda sin archivos',
  (lista, porParte, maximo) => {
    const partes = cuantasPartes(lista, { porParte, maximo });
    expect(partes).toBeLessThanOrEqual(maximo);
    for (const parte of repartir(lista, partes)) expect(parte.length).toBeGreaterThan(0);
  },
);

test.prop([archivos, fc.integer({ min: 1, max: 12 })])(
  'entre la parte más cargada y la menos cargada no hay más diferencia que el archivo más pesado',
  (lista, partes) => {
    const peso = new Map(lista.map((archivo) => [archivo.ruta, archivo.peso]));
    const cargas = repartir(lista, partes).map((rutas) =>
      rutas.reduce((suma, ruta) => suma + (peso.get(ruta) ?? 0), 0),
    );
    const mayor = Math.max(0, ...peso.values());
    expect(Math.max(...cargas) - Math.min(...cargas)).toBeLessThanOrEqual(mayor);
  },
);

const enCarpetas = fc.uniqueArray(
  fc.record({
    ruta: fc
      .tuple(fc.constantFrom('a', 'a/b', 'c', 'd'), fc.nat({ max: 30 }))
      .map(([c, n]) => `${c}/${n}.ts`),
    peso: fc.nat({ max: 2000 }),
  }),
  { selector: ({ ruta }) => ruta, maxLength: 40 },
);

test.prop([enCarpetas, fc.integer({ min: 1, max: 1000 }), fc.integer({ min: 1, max: 12 })])(
  'cada archivo se muta una vez, con otros de su carpeta, y ningún trabajo se queda sin nada',
  (lista, porParte, maximo) => {
    const trabajos = repartirEnTrabajos(lista, { porParte, maximo });
    expect(trabajos.length).toBeLessThanOrEqual(maximo);
    for (const tandas of trabajos) expect(tandas.length).toBeGreaterThan(0);
    const tandas = trabajos.flat();
    expect(tandas.flatMap(({ rutas }) => rutas).sort()).toEqual(lista.map(({ ruta }) => ruta).sort());
    for (const { rutas } of tandas) {
      expect(new Set(rutas.map((ruta) => ruta.replace(/\/[^/]+$/u, ''))).size).toBe(1);
    }
  },
);
