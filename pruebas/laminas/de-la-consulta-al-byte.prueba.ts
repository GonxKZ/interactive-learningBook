/** Las páginas dibujadas son las que lee el programa, y la tabla dice en cada paso lo que hay en los marcos. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import lamina from '#contenido/laminas/lam-de-la-consulta-al-byte/lamina.ts';
import {
  BUSQUEDAS,
  estadoDelPaso,
  HUECO,
  montaje,
  RANURAS,
  REPOSO,
} from '#contenido/laminas/lam-de-la-consulta-al-byte/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-de-la-consulta-al-byte/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const MARCOS = [0, 1, 2] as const;
const ESTADOS: readonly (readonly [string, Estado])[] = [
  ['en reposo', REPOSO],
  ...lamina.recorridos.flatMap(({ id, pasos }) =>
    pasos.map((_, i): readonly [string, Estado] => [`${id} ${i + 1}`, estadoDelPaso(id, i)]),
  ),
];
const buscar = (estado: Estado, cual: string): Solido => {
  const solido = montaje(estado).solidos.find(({ id }) => id === cual);
  if (solido === undefined) throw new Error(`no hay ningún «${cual}»`);
  return solido;
};
/** Lo que se lee en una ficha. En blanco, si no lleva nada. */
const loQueDice = (estado: Estado, cual: string): string =>
  (buscar(estado, cual).impresos ?? []).map(({ texto }) => texto).join(' ');
const casillas = (estado: Estado, nodo: string): number =>
  montaje(estado)
    .solidos.filter(({ id }) => id.startsWith(`${nodo}-casillas`))
    .reduce((suma, { copias }) => {
      const [x, y, z] = copias?.cuantas ?? [1, 1, 1];
      return suma + x * y * z;
    }, 0);

/** Lo que imprimió cada paso del programa del capítulo. */
const imprimio = (paso: string): string => {
  const { pasos } = z
    .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
    .parse(
      JSON.parse(
        readFileSync(
          resolve(import.meta.dirname, '../../ejemplos/motor-de-almacenamiento/archivo/resultados.json'),
          'utf8',
        ),
      ),
    );
  return pasos.find(({ id }) => id === paso)?.salida ?? '';
};

describe('las tres páginas son las que leyó `una.py`', () => {
  const leidas = [...imprimio('una').matchAll(/página\s+(\d+)\s+(\w+) con (\d+) ranuras/gu)].map(
    ([, pagina, clase, ranuras]) => ({ pagina, clase, ranuras: Number(ranuras) }),
  );

  it('están en los marcos en el orden en que las leyó', () => {
    expect(MARCOS.map((marco) => loQueDice(REPOSO, `tabla-pagina-${marco}`))).toEqual(
      leidas.map(({ pagina }) => pagina),
    );
  });

  it('los nodos tienen un hijo más que claves, y la hoja, una ranura por fila', () => {
    // La casilla que falta en cada nodo es la del hijo que toca, que va aparte y es de cobre.
    expect([casillas(REPOSO, 'raiz') + 1, casillas(REPOSO, 'nodo') + 1, RANURAS.length]).toEqual(
      leidas.map(({ clase, ranuras }) => (clase === 'nodo' ? ranuras + 1 : ranuras)),
    );
  });

  it('la ranura dice dónde empieza la fila, y la fila es esa', () => {
    const [, ranura, byte, vuelo, nombre] =
      /ranura (\d+), byte (\d+): 738214 (\w+ \w+) (\w+ \w+)/u.exec(imprimio('una')) ?? [];
    expect(loQueDice(REPOSO, 'ranura-dice')).toBe(`ranura ${ranura} ${byte}`);
    expect(loQueDice(REPOSO, 'fila-dice')).toBe(`${vuelo} ${nombre}`);
  });

  it('entre las ranuras y las filas queda lo que dice la lámina', () => {
    const hueco = lamina.piezas.find(({ id }) => id === 'marcos/hoja/hueco')?.queEs;
    expect(hueco).toBe(`${HUECO.hasta - HUECO.desde + 1} bytes, del ${HUECO.desde} al ${HUECO.hasta}.`);
    expect(loQueDice(REPOSO, 'hueco-dice')).toBe(`libres ${HUECO.hasta - HUECO.desde + 1}`);
  });
});

it('en la raíz, la clave que se busca cae entre las dos que se enseñan', () => {
  for (const { clave, raiz } of Object.values(BUSQUEDAS)) {
    const [antes, despues] = raiz.claves;
    expect(antes).toBeLessThan(clave);
    expect(clave).toBeLessThanOrEqual(despues);
  }
});

describe.each(ESTADOS)('%s', (_, estado) => {
  const paginas = ['raiz', 'nodo', 'hoja'] as const;

  it('la tabla tiene un renglón por cada página que está en su marco', () => {
    for (const marco of MARCOS) {
      const suelo = buscar(estado, `marco-${marco}`);
      const pagina = buscar(estado, paginas[marco]);
      // Las que no están se guardan por debajo del suelo de su marco, donde no se ven.
      const esta = 'mide' in suelo && pagina.en[1] >= suelo.mide[1];
      expect([marco, loQueDice(estado, `tabla-marco-${marco}`)]).toEqual([marco, esta ? String(marco) : '']);
    }
  });

  it('solo hay chinchetas en las páginas que alguien está usando', () => {
    for (const marco of MARCOS) {
      const cabeza = buscar(estado, `usan-${marco}-cabeza`);
      const clavada = 'mide' in cabeza && cabeza.mide[0] > 0.5;
      expect([marco, Number(loQueDice(estado, `usan-${marco}`)) > 0]).toEqual([marco, clavada]);
    }
  });

  it('no se saca de su marco una página en uso', () => {
    if (estado.echada !== 'no') expect(estado.usan[2]).toBe(0);
  });
});
