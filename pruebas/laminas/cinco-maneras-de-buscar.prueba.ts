/** Lo que se dibuja en `lam-cinco-maneras-de-buscar` es lo que sale al ejecutar los programas del capítulo. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  BORDES,
  DISTINTOS,
  HASTA_EL_MALO,
  MUTANTES,
  NO_CAMBIAN,
  PROGRAMAS,
  SIN_MIRAR,
  VIENEN_DE,
} from '#contenido/laminas/lam-cinco-maneras-de-buscar/datos.ts';

const leer = (ruta: string): string => readFileSync(`ejemplos/pruebas-que-buscan/${ruta}`, 'utf8');
const Guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const salida = (ejemplo: string, paso: string): string =>
  Guardado.parse(JSON.parse(leer(`${ejemplo}/resultados.json`))).pasos.find(({ id }) => id === paso)
    ?.salida ?? '';

it('los bordes son los nueve de `busca.py`', () => {
  const lista = /^BORDES = \[(.*)\]$/mu.exec(leer('cuentas/busca.py'))?.[1]?.split(', ') ?? [];
  expect(lista).toHaveLength(9);
  expect([...BORDES].sort()).toEqual(lista.sort());
});

describe('las copias estropeadas', () => {
  it('cambian las líneas que cambia `mutantes.py`', () => {
    // Se estropea el programa ya arreglado, que tiene una línea más.
    const arreglado = leer('cuentas/cuentas.c').replace(
      '    return sale(a % b);\n',
      '    if (b == -1) return sale(0);\n    return sale(a % b);\n',
    );
    const hasta = arreglado.slice(0, arreglado.indexOf('cuenta opera'));
    const cambios = Array.from(
      leer('cuentas/mutantes.py').matchAll(/^ {4}\(r"(.*?)", "/gmu),
      ([, busca = '']) => busca,
    );
    const lineas = cambios.flatMap((busca) =>
      Array.from(
        hasta.matchAll(new RegExp(busca, 'gu')),
        ({ index }) => hasta.slice(0, index).split('\n').length,
      ),
    );
    expect(lineas).toEqual([...MUTANTES]);
  });

  it('las que siguen vivas son las que dice la salida', () => {
    const texto = salida('cuentas', 'mutantes');
    expect(texto).toMatch(new RegExp(`^${String(MUTANTES.length)} mutantes`, 'u'));
    const vivos = Array.from(texto.matchAll(/^línea (\d+):.* (a mano.*)$/gmu), ([, linea, quienes]) => ({
      linea: Number(linea),
      deNadie: quienes === 'a mano y al azar',
    }));
    expect(vivos).toEqual([
      ...NO_CAMBIAN.map((cual) => ({ linea: MUTANTES[cual], deNadie: true })),
      ...SIN_MIRAR.map((cual) => ({ linea: MUTANTES[cual], deNadie: false })),
    ]);
  });
});

it('los programas y los que salen distintos son los de la salida', () => {
  expect(salida('diferencial', 'con-signo')).toContain(
    `${String(PROGRAMAS)} programas, ${String(DISTINTOS)} con salidas distintas`,
  );
});

/** El mundo de `mundo.py`, con tres casillas y tres partículas, siguiendo a una por su casilla. */
interface Mundo {
  readonly hay: readonly number[];
  readonly sigo: readonly [casilla: number, cual: number] | null;
  readonly nacidas: number;
}
const pasosDesde = ({ hay, sigo, nacidas }: Mundo): readonly (readonly [string, Mundo])[] => [
  ...(hay.length < 3 && nacidas < 3
    ? [[`nace la ${String(nacidas)}`, { hay: [...hay, nacidas], sigo, nacidas: nacidas + 1 }] as const]
    : []),
  ...hay.flatMap((cual, i) => {
    const ultima = hay.at(-1) ?? cual;
    return [
      [`sigo a la ${String(cual)}`, { hay, sigo: [i, cual], nacidas }] as const,
      [
        `se quita la ${String(cual)}`,
        { hay: hay.map((otra, j) => (j === i ? ultima : otra)).slice(0, -1), sigo, nacidas },
      ] as const,
    ];
  }),
];
const bien = ({ hay, sigo }: Mundo): boolean =>
  sigo === null || hay[sigo[0]] === undefined || hay[sigo[0]] === sigo[1];

const SIN_HISTORIA: readonly string[] = [];
it('el árbol de los estados es el que recorre `mundo.py`, y acaba en la misma historia', () => {
  const primero: Mundo = { hay: [], sigo: null, nacidas: 0 };
  const vistos = new Set([JSON.stringify(primero)]);
  let nivel = [{ mundo: primero, historia: SIN_HISTORIA }];
  const padres: number[][] = [];
  while (padres.length < VIENEN_DE.length) {
    const suyos: number[] = [];
    nivel = nivel.flatMap(({ mundo, historia }, padre) =>
      pasosDesde(mundo).flatMap(([paso, otro]) => {
        const clave = JSON.stringify(otro);
        if (vistos.has(clave)) return [];
        vistos.add(clave);
        suyos.push(padre);
        return [{ mundo: otro, historia: [...historia, paso] }];
      }),
    );
    padres.push(suyos);
  }
  expect(padres).toEqual(VIENEN_DE);
  const malo = nivel.findIndex(({ mundo }) => !bien(mundo));
  expect(malo).toBe(HASTA_EL_MALO.at(-1));
  expect(salida('estados', 'casilla')).toContain(nivel[malo]?.historia.join(', '));
  // Cada estado del camino viene del anterior.
  for (const [i, cual] of HASTA_EL_MALO.entries())
    expect(VIENEN_DE[i]?.[cual]).toBe(i === 0 ? 0 : HASTA_EL_MALO[i - 1]);
});
