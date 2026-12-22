/**
 * Contrastes de `lab11/raft`, contra lo que dejó escrito `generar.ts` en `resultados.json`:
 *
 * 1. Cómo queda cada servidor y qué contesta después de cada suceso de 4000 historias, frente a libraft. En
 *    dos cosas libraft se aparta de la figura 2, y `casos.ts` explica cómo se trata cada una.
 * 2. Que ninguna de 200 000 historias rompe una garantía con todas las reglas, y que sin cualquiera de ellas
 *    aparece una que sí. Aquí se repite una parte.
 * 3. Cuánto se tarda en tener otro líder, frente a la figura 16 y el § 9.3 de Ongaro y Ousterhout (2014).
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { REGLAS } from '#dominio/laboratorios/lab11/raft/reglas.ts';
import { HISTORIAS, HISTORIAS_POR_HUELLA, PASOS, SEMILLA, contar, huella } from './casos.ts';
import { FIGURA_16, INTENTOS, VIAJES, medirElecciones } from './elecciones.ts';
import type { MedidaDeEleccion } from './elecciones.ts';
import { explorar } from './explorar.ts';

const exploracion = z.object({
  historias: z.number(),
  estados: z.number(),
  rotas: z.array(z.object({ nombre: z.string(), historia: z.number(), paso: z.number() })),
});
const intervalo = z.object({ minimo: z.number(), maximo: z.number() });
const medida = z.object({
  plazo: intervalo,
  viaje: intervalo,
  intentos: z.literal(INTENTOS),
  mediana: z.number(),
  media: z.number(),
  peor: z.number(),
  sinLider: z.number(),
});
const esquema = z.object({
  herramienta: z.string(),
  semilla: z.literal(SEMILLA),
  historias: z.literal(HISTORIAS),
  pasos: z.literal(PASOS),
  sucesos: z.number(),
  respuestasSinAbrir: z.number(),
  historiasPorHuella: z.literal(HISTORIAS_POR_HUELLA),
  historiasDistintas: z.array(z.number()),
  huellas: z.array(z.string().length(16)).length(HISTORIAS / HISTORIAS_POR_HUELLA),
  exploracion: z.object({
    conTodas: exploracion,
    sinCada: z.array(exploracion.extend({ regla: z.enum(REGLAS) })),
  }),
  elecciones: z.object({
    corto: z.array(medida).length(FIGURA_16.length),
    largo: z.array(medida).length(FIGURA_16.length),
  }),
});

const datos = esquema.parse(
  JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'resultados.json'), 'utf8')),
);

describe(`cada suceso, frente a ${datos.herramienta}`, () => {
  it('no hubo ninguna diferencia al generar el archivo', () => {
    expect(datos.herramienta).toMatch(/^libraft \d/u);
    expect(datos.historiasDistintas).toEqual([]);
    expect(datos.sucesos).toBeGreaterThan(200_000);
  });

  const TANDAS = 8;
  for (let tanda = 0; tanda < TANDAS; tanda += 1) {
    const [desde, hasta] = [(tanda * HISTORIAS) / TANDAS, ((tanda + 1) * HISTORIAS) / TANDAS];
    it(`las historias ${desde} a ${hasta - 1} acaban igual`, { timeout: 60_000 }, () => {
      for (let primera = desde; primera < hasta; primera += HISTORIAS_POR_HUELLA) {
        const lineas = Array.from(
          { length: HISTORIAS_POR_HUELLA },
          (_, orden) => contar(primera + orden).salida,
        ).flat();
        expect(huella(lineas)).toBe(datos.huellas[primera / HISTORIAS_POR_HUELLA]);
      }
    });
  }
});

describe('las garantías', () => {
  const { conTodas, sinCada } = datos.exploracion;

  it('con todas las reglas no se rompió ninguna en cientos de miles de historias', () => {
    expect(conTodas.historias).toBeGreaterThanOrEqual(200_000);
    expect(conTodas.rotas).toEqual([]);
  });

  it('tampoco en otras tres mil', { timeout: 60_000 }, () => {
    expect(explorar([], 3000, SEMILLA + datos.exploracion.conTodas.historias).rotas).toEqual([]);
  });

  it('se quitó cada una de las reglas', () => {
    expect(sinCada.map(({ regla }) => regla)).toEqual([...REGLAS]);
  });

  it.each(sinCada)('sin «$regla» se rompe alguna', { timeout: 120_000 }, ({ regla, rotas }) => {
    const primera = Math.min(...rotas.map(({ historia }) => historia));
    expect(primera).toBeLessThan(20_000);
    // Se repite la historia que lo encontró, y ninguna de las que quedan antes.
    const suyas = rotas.filter(({ historia }) => historia === primera).map(({ nombre }) => nombre);
    const repetida = explorar([regla], 1, SEMILLA, primera);
    expect(repetida.rotas.map(({ nombre }) => nombre)).toEqual(expect.arrayContaining(suyas));
  });
});

/** Lo que dice el artículo de su grupo de cinco servidores. */
const ARTICULO: readonly {
  readonly dice: string;
  readonly plazo: string;
  readonly cifra: number;
  readonly mide: 'mediana' | 'media' | 'peor';
}[] = [
  { dice: 'con 5 ms de azar, la mitad acaba en 287 ms', plazo: '150-155', cifra: 287, mide: 'mediana' },
  { dice: 'con 50 ms de azar, la peor de mil tarda 513 ms', plazo: '150-200', cifra: 513, mide: 'peor' },
  { dice: 'con plazos de 12 a 24 ms, la media es de 35 ms', plazo: '12-24', cifra: 35, mide: 'media' },
  { dice: 'con plazos de 12 a 24 ms, la peor tarda 152 ms', plazo: '12-24', cifra: 152, mide: 'peor' },
];

describe('cuánto se tarda en tener otro líder', () => {
  const de = (medidas: readonly MedidaDeEleccion[], plazo: string): MedidaDeEleccion => {
    const suya = medidas.find((una) => `${una.plazo.minimo}-${una.plazo.maximo}` === plazo);
    if (suya === undefined) throw new Error(`No se midió ${plazo}`);
    return suya;
  };
  const { corto, largo } = datos.elecciones;

  it('sin azar no hay líder en diez segundos, como en el artículo', () => {
    for (const medidas of [corto, largo]) expect(de(medidas, '150-150').mediana).toBeGreaterThan(9_800);
  });

  it.each(ARTICULO)('$dice: el modelo lo deja entre sus dos viajes', ({ plazo, cifra, mide }) => {
    expect(de(corto, plazo)[mide]).toBeLessThan(cifra);
    expect(de(largo, plazo)[mide]).toBeGreaterThan(cifra);
  });

  it('más azar acorta el peor caso, y plazos más cortos acortan la espera', () => {
    for (const medidas of [corto, largo]) {
      const peores = ['150-151', '150-155', '150-175'].map((plazo) => de(medidas, plazo).peor);
      expect(peores).toEqual(peores.toSorted((uno, otro) => otro - uno));
      const medias = ['25-50', '50-100', '100-200'].map((plazo) => de(medidas, plazo).media);
      expect(medias).toEqual(medias.toSorted((uno, otro) => uno - otro));
    }
  });

  it('las medidas guardadas son las de este motor', { timeout: 60_000 }, () => {
    const plazo = { minimo: 150, maximo: 200 };
    expect(medirElecciones(plazo, VIAJES.corto, INTENTOS)).toEqual(de(corto, '150-200'));
  });
});
