/**
 * Contrastes de `lab11/almacenamiento`, contra lo que dejó escrito `generar.ts` en `resultados.json`:
 *
 * 1. Millones de operaciones con cortes de luz contra un `Map`. Aquí se repite una parte.
 * 2. Cuánto vuelve a escribir el LSM por niveles, frente a RocksDB con las mismas claves. El de la mesa escribe
 *    algo más, y se sabe por qué: RocksDB no corta las tablas nuevas todas iguales (`como-rocksdb.ts`). Con su
 *    manera de cortar, los dos escriben lo mismo con menos de un 2 % de diferencia.
 * 3. La fusión por tamaños, las hojas del árbol y los filtros, frente a las fórmulas publicadas.
 */
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { REGLAS } from '#dominio/laboratorios/lab11/almacenamiento/comun.ts';
import { medirComoRocksdb } from './como-rocksdb.ts';
import {
  COMPARADAS,
  ESCRITURAS,
  POR_MEMTABLE,
  REPETIDAS,
  alAzar,
  barajadas,
  formaDe,
  fusionPorTandas,
  medirFiltro,
  medirLsm,
  ocupacionMedia,
} from './medidas.ts';
import { MOTORES, SEMILLA, recorrer } from './modelo.ts';

const medida = z.object({
  politica: z.enum(['niveles', 'tamanos']),
  razon: z.number(),
  escrituras: z.number(),
  volcado: z.number(),
  fusion: z.number(),
  tablas: z.array(z.number()),
  espacio: z.number(),
  ausenteSinFiltro: z.number(),
  ausenteConFiltro: z.number(),
  tandas: z.number(),
});

const datos = z
  .object({
    semilla: z.literal(SEMILLA),
    conCortes: z.array(
      z.object({
        motor: z.enum(MOTORES),
        operaciones: z.number(),
        cortes: z.number(),
        aMedias: z.number(),
        fallos: z.array(z.string()),
      }),
    ),
    sinRegla: z.array(
      z.object({
        regla: z.enum(REGLAS),
        motor: z.enum(MOTORES),
        historia: z.number(),
        fallo: z.string(),
      }),
    ),
    rocksdb: z.array(
      z.object({
        razon: z.number(),
        suya: z.object({
          version: z.string(),
          tabla: z.number(),
          volcado: z.number(),
          fusion: z.number(),
          tablas: z.array(z.number()),
          ocupa: z.number(),
        }),
        modelo: medida,
        conSuCorte: z.object({ fusion: z.number(), tablas: z.array(z.number()) }),
      }),
    ),
    tandas: z.array(z.object({ razon: z.number(), modelo: medida, exacta: z.number() })),
    actualizando: z.array(z.object({ razon: z.number(), tandas: medida })),
    hojas: z.array(z.object({ porHoja: z.number(), alAzar: z.number(), enOrden: z.number() })),
    filtros: z.array(
      z.object({
        bitsPorClave: z.number(),
        funciones: z.number(),
        pasan: z.number(),
        teoria: z.number(),
      }),
    ),
  })
  .parse(JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'resultados.json'), 'utf8')));

describe('con la luz yéndose, frente a un Map', () => {
  it('ningún motor perdió nada confirmado, devolvió nada viejo ni faltó a sus garantías en un millón de operaciones', () => {
    expect(datos.conCortes.map(({ motor }) => motor)).toEqual([...MOTORES]);
    for (const { operaciones, cortes, fallos } of datos.conCortes) {
      expect(operaciones).toBeGreaterThanOrEqual(1_000_000);
      expect(cortes).toBeGreaterThan(10_000);
      expect(fallos).toEqual([]);
    }
  });

  it.each(MOTORES)('%s: otras veinte historias', { timeout: 60_000 }, (motor) => {
    for (let cual = 0; cual < 20; cual += 1) {
      expect(recorrer(motor, SEMILLA + 100_000 + cual, 400, cual % 2 === 0 ? 40 : 300).fallo).toBeNull();
    }
  });

  it('se quitó cada una de las reglas, y sin cada una falla algo', () => {
    expect(datos.sinRegla.map(({ regla }) => regla)).toEqual([...REGLAS]);
  });

  it.each(datos.sinRegla)('sin «$regla», falla lo mismo', { timeout: 60_000 }, (una) => {
    const { regla, motor, historia, fallo } = una;
    expect(recorrer(motor, SEMILLA + historia, 300, 40, [regla]).fallo).toBe(fallo);
    expect(recorrer(motor, SEMILLA + historia, 300, 40).fallo).toBeNull();
  });
});

describe('cuánto se vuelve a escribir al ordenar', () => {
  it.each(datos.rocksdb)('por niveles de razón $razon, como RocksDB', (una) => {
    const { razon, suya, modelo, conSuCorte } = una;
    const claves = alAzar(ESCRITURAS, REPETIDAS, SEMILLA + razon);
    expect(medirLsm(claves, formaDe('niveles', razon, POR_MEMTABLE))).toEqual(modelo);
    expect(Math.abs(suya.volcado - modelo.volcado)).toBeLessThan(0.05);
    expect(medirComoRocksdb(claves, razon)).toEqual(conSuCorte);
    expect(Math.abs(conSuCorte.fusion / suya.fusion - 1)).toBeLessThan(0.02);
    expect(modelo.fusion / suya.fusion).toBeGreaterThan(1.1);
    expect(modelo.fusion / suya.fusion).toBeLessThan(1.35);
    // El último nivel recoge lo que sobra. En los demás, RocksDB deja pasar alguna tabla del tope.
    const llenos = modelo.tablas.slice(0, -1);
    llenos.forEach((cuantas, nivel) => {
      expect(Math.abs((suya.tablas[nivel] ?? 0) - cuantas)).toBeLessThanOrEqual(Math.max(2, cuantas / 4));
    });
  });

  it('se comparó con las dos razones', () => {
    expect(datos.rocksdb.map(({ razon }) => razon)).toEqual([...COMPARADAS]);
    expect(datos.rocksdb.every(({ suya }) => /^\d+\.\d+\.\d+$/u.test(suya.version))).toBe(true);
  });

  it.each(datos.tandas)('por tamaños de razón $razon, exactamente la cuenta', ({ razon, modelo, exacta }) => {
    expect(medirLsm(barajadas(ESCRITURAS, SEMILLA), formaDe('tamanos', razon, 64))).toEqual(modelo);
    expect(fusionPorTandas(ESCRITURAS / 64, razon)).toBe(exacta);
    expect(modelo.fusion).toBeCloseTo(exacta, 10);
  });

  it('por tamaños se escribe menos, y se ocupa y se lee más', () => {
    for (const { razon, tandas } of datos.actualizando) {
      const niveles = datos.rocksdb.find((una) => una.razon === razon)?.modelo;
      if (niveles === undefined) throw new Error(`Falta la razón ${razon}`);
      expect(tandas.fusion).toBeLessThan(niveles.fusion);
      expect(tandas.espacio).toBeGreaterThan(niveles.espacio);
      expect(tandas.ausenteSinFiltro).toBeGreaterThan(niveles.ausenteSinFiltro);
      expect(tandas.ausenteConFiltro).toBeLessThan(tandas.ausenteSinFiltro / 20);
    }
  });
});

describe('las hojas y los filtros', () => {
  it.each(datos.hojas)('con $porHoja claves por hoja', ({ porHoja, alAzar: revueltas, enOrden }) => {
    expect(ocupacionMedia(porHoja)).toBe(revueltas);
    // Yao: ln 2 si las claves llegan revueltas. Con hojas pequeñas sale algo más.
    expect(Math.abs(revueltas - Math.LN2)).toBeLessThan(0.12 / Math.sqrt(porHoja) + 0.01);
    // En orden, todas menos la última se quedan con la mitad de la izquierda.
    expect(Math.abs(enOrden - Math.ceil((porHoja + 1) / 2) / porHoja)).toBeLessThan(0.02);
  });

  it.each(datos.filtros)('con $bitsPorClave bits por clave', ({ bitsPorClave, pasan, teoria }) => {
    const suya = medirFiltro(bitsPorClave, 20_000);
    expect(suya.teoria).toBe(teoria);
    // Cuatro desviaciones de una muestra de ese tamaño, y lo que varía un filtro de otro.
    const margen = (muestra: number): number =>
      4 * Math.sqrt((teoria * (1 - teoria)) / muestra) + 0.05 * teoria;
    expect(Math.abs(pasan - teoria)).toBeLessThan(margen(200_000));
    expect(Math.abs(suya.pasan - teoria)).toBeLessThan(margen(20_000));
  });
});
