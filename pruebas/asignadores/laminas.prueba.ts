/**
 * Los datos que enseña el capítulo sobre arenas, pools y slabs: que las disecciones y las láminas no tengan cabos
 * sueltos, que las cifras sean las que dio el programa y que los montajes las dibujen a escala.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { z } from 'zod';
import buddyinfo from '#contenido/disecciones/dis-buddyinfo.ts';
import peticion from '#contenido/disecciones/dis-peticion-de-hanson.ts';
import cinco from '#contenido/laminas/lam-cinco-asignadores-una-secuencia/lamina.ts';
import {
  ALTO_POR_PLACA,
  ASIGNADORES,
  BYTES_POR_PLACA,
  montaje as montajeDeLosCinco,
} from '#contenido/laminas/lam-cinco-asignadores-una-secuencia/montaje.ts';
import colores from '#contenido/laminas/lam-slab-con-colores/lamina.ts';
import {
  BYTES_DE_FICHA,
  BYTES_DE_OBJETO,
  BYTES_DE_SLAB,
  INICIAL,
  OBJETOS,
  conjuntosOcupados,
  montaje as montajeDeLosColores,
  sobra,
} from '#contenido/laminas/lam-slab-con-colores/montaje.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { defectosDeLaminas } from '#dominio/anatomia/lamina.ts';

const { pasos } = z
  .object({ pasos: z.array(z.object({ salida: z.string() })) })
  .parse(
    JSON.parse(
      readFileSync(
        new URL('../../ejemplos/arenas-pools-y-slabs/cinco/resultados.json', import.meta.url),
        'utf8',
      ),
    ),
  );

describe('las anatomías del capítulo', () => {
  test.each([
    ['dis-peticion-de-hanson', peticion],
    ['dis-buddyinfo', buddyinfo],
    ['lam-slab-con-colores', colores],
    ['lam-cinco-asignadores-una-secuencia', cinco],
  ])('%s no deja cabos sueltos', (_, anatomia) => {
    expect(defectosDeAnatomia(anatomia)).toEqual([]);
  });

  test('las láminas no remiten a ninguna que no exista', () => {
    expect(defectosDeLaminas([colores, cinco])).toEqual([]);
  });
});

describe('los slabs con colores', () => {
  const piezasDibujadas = (repartidos: boolean): ReadonlySet<string | undefined> =>
    new Set(montajeDeLosColores({ ...INICIAL, repartidos }).solidos.map(({ pieza }) => pieza));

  test('todas las piezas se dibujan y todo lo dibujado es una pieza', () => {
    expect(piezasDibujadas(true)).toEqual(new Set(colores.piezas.map(({ id }) => id)));
  });

  test('las cuentas son las del artículo: 20 objetos de 200 bytes, una ficha de 32 y 64 de sobra', () => {
    expect([BYTES_DE_SLAB, OBJETOS, BYTES_DE_OBJETO, BYTES_DE_FICHA, sobra]).toEqual([4096, 20, 200, 32, 64]);
  });

  test('sin colores, los cuatro primeros objetos van al mismo conjunto', () => {
    expect(conjuntosOcupados({ leidos: 4, repartidos: false })).toEqual([[0, 4]]);
    expect(conjuntosOcupados({ leidos: 4, repartidos: true })).toEqual([
      [0, 2],
      [1, 2],
    ]);
    expect(conjuntosOcupados({ leidos: 1, repartidos: true })).toEqual([[0, 1]]);
  });

  test('los objetos de un slab se corren una línea al repartir, y siguen siendo los mismos', () => {
    const sitio = (repartidos: boolean, id: string): number =>
      montajeDeLosColores({ ...INICIAL, repartidos }).solidos.find((solido) => solido.id === id)?.en[0] ??
      NaN;
    expect(sitio(true, 'slab-1-primero') - sitio(false, 'slab-1-primero')).toBeCloseTo(1);
    expect(sitio(true, 'slab-0-primero') - sitio(false, 'slab-0-primero')).toBe(0);
    expect(sitio(true, 'slab-1-ficha') - sitio(false, 'slab-1-ficha')).toBe(0);
  });

  test('nada se sale de su slab ni pisa la ficha', () => {
    for (const repartidos of [false, true]) {
      const { solidos } = montajeDeLosColores({ ...INICIAL, repartidos });
      const objetos = solidos.find(({ id }) => id === 'slab-1-objetos');
      const ficha = solidos.find(({ id }) => id === 'slab-1-ficha');
      if (objetos?.forma !== 'caja' || ficha?.forma !== 'caja') throw new Error('faltan sólidos');
      const ultimo = objetos.en[0] + (OBJETOS - 2) * (objetos.copias?.paso[0] ?? NaN) + objetos.mide[0] / 2;
      expect(ultimo).toBeLessThanOrEqual(ficha.en[0] - ficha.mide[0] / 2);
    }
  });
});

describe('los cinco asignadores', () => {
  test('las cifras son las que dio el programa', () => {
    const lineas = (pasos[0]?.salida ?? '').split('\n').slice(2, 7);
    const medidos = lineas.map((linea) => (linea.match(/\d+(?:\.\d+)?/gu) ?? []).slice(-5).map(Number));
    expect(medidos).toHaveLength(5);
    expect(
      ASIGNADORES.map(({ vivo, dentro, fuera, ns }) => [vivo, dentro, fuera, vivo + dentro + fuera, ns]),
    ).toEqual(medidos);
  });

  test('la altura de cada torre es la memoria que ocupa', () => {
    const { solidos } = montajeDeLosCinco({ crecido: 1 });
    for (const { id, vivo, dentro, fuera } of ASIGNADORES) {
      const suyos = solidos.filter(
        (solido) => solido.pieza?.startsWith(`${id}/`) && !solido.id.endsWith('-pestaña'),
      );
      const alto = suyos.reduce((suma, solido) => suma + (solido.forma === 'caja' ? solido.mide[1] : NaN), 0);
      expect(alto).toBeCloseTo(((vivo + dentro + fuera) / BYTES_POR_PLACA) * ALTO_POR_PLACA);
    }
  });

  test('todas las piezas se dibujan, y antes de empezar no hay torres', () => {
    const dibujadas = (crecido: number): ReadonlySet<string | undefined> =>
      new Set(montajeDeLosCinco({ crecido }).solidos.map(({ pieza }) => pieza));
    expect(dibujadas(1)).toEqual(new Set(cinco.piezas.map(({ id }) => id)));
    expect(dibujadas(0)).toEqual(new Set(['secuencia', ...ASIGNADORES.map(({ id }) => id)]));
  });

  test('ningún sólido repite nombre', () => {
    for (const { solidos } of [montajeDeLosCinco({ crecido: 1 }), montajeDeLosColores(INICIAL)])
      expect(new Set(solidos.map(({ id }) => id)).size).toBe(solidos.length);
  });
});
