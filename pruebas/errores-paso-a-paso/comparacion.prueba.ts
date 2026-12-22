import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { ejecutar } from '#dominio/instrumentos/ins-errores-paso-a-paso/maquina.ts';
import type { Estado } from '#dominio/instrumentos/ins-errores-paso-a-paso/maquina.ts';
import { programaAlAzar } from '#dominio/instrumentos/ins-errores-paso-a-paso/_pruebas/generador.ts';
import type { Programa } from '#dominio/instrumentos/ins-errores-paso-a-paso/programa.ts';
import { DIRIGIDOS } from '#dominio/instrumentos/ins-errores-paso-a-paso/_pruebas/dirigidos.ts';
import type { Entorno } from '#dominio/instrumentos/ins-errores-paso-a-paso/glibc.ts';
import { esquemaDeGrabacion, huella } from './observado.ts';
import type { Tanda } from './observado.ts';

const LETRA = { pedir: 'p', liberar: 'f', copiar: 'c', imprimir: 'i', apuntar: '=' } as const;

/** Lo que el modelo dice de un estado, escrito como lo escribe interprete.c. */
function lineaDe(programa: Programa, estado: Estado, anterior: Estado): string | null {
  const instruccion = programa[estado.paso - 1];
  if (instruccion === undefined || estado.fin?.clase === 'fuera-del-modelo') return null;
  if (estado.fin?.clase === 'aborta') return `SIGABRT ${estado.fin.mensaje}`;
  if (estado.fin?.clase === 'senal') return 'SIGSEGV ';
  const nuevo = estado.objetos.length > anterior.objetos.length ? estado.objetos.at(-1) : undefined;
  const dato =
    nuevo !== undefined
      ? ` ${nuevo.en.toString(16)}`
      : estado.salida !== null
        ? ` ${estado.salida.map((octeto) => octeto.toString(16).padStart(2, '0')).join('')}`
        : '';
  return `${LETRA[instruccion.clase]}${dato} ${huella(estado.monton)}`;
}

function segunElModelo(programa: Programa, estados: readonly Estado[]): readonly (string | null)[] {
  const lineas = estados.slice(1).map((estado, i) => lineaDe(programa, estado, estados[i] ?? estado));
  return estados.at(-1)?.fin === null ? [...lineas, 'fin'] : lineas;
}

const grabacion = esquemaDeGrabacion.parse(
  JSON.parse(await readFile(new URL('grabacion.json', import.meta.url), 'utf8')),
);

interface Comparable {
  readonly quien: string;
  readonly programa: Programa;
  readonly lineas: readonly string[];
}

const entornoDe = ({ base, clave }: Tanda): Entorno => ({
  base: Number.parseInt(base, 16),
  clave: BigInt(`0x${clave}`),
});

/** Donde el modelo dice que no sabe seguir, solo se compara lo de antes. */
function comparar({ quien, programa, lineas }: Comparable, entorno: Entorno): void {
  const modelo = segunElModelo(programa, ejecutar(programa, entorno));
  const hasta = modelo.indexOf(null);
  expect({ quien, lineas: hasta === -1 ? modelo : modelo.slice(0, hasta) }).toEqual({
    quien,
    lineas: hasta === -1 ? lineas : lineas.slice(0, hasta),
  });
}

describe('el modelo y la glibc de verdad', () => {
  it.each(grabacion.tandas.map((tanda, i) => [i + 1, tanda] as const))(
    'dejan el mismo montón, byte a byte, tras cada instrucción (tanda %i)',
    (_, tanda) => {
      for (const { programa: semilla, lineas } of tanda.alAzar) {
        const programa = programaAlAzar(semilla);
        comparar({ quien: `semilla ${String(semilla)}`, programa, lineas }, entornoDe(tanda));
      }
    },
  );

  it.each(DIRIGIDOS.map((dirigido, i) => [dirigido.nombre, dirigido.programa, i] as const))(
    'coinciden cuando %s',
    (quien, programa, i) => {
      for (const tanda of grabacion.tandas) {
        comparar({ quien, programa, lineas: tanda.dirigidos[i]?.lineas ?? [] }, entornoDe(tanda));
      }
    },
  );

  it('los dirigidos llegan a los finales que buscan', () => {
    const finales = new Set(
      grabacion.tandas.flatMap(({ dirigidos }) => dirigidos.map(({ lineas }) => lineas.at(-1))),
    );
    expect([...finales]).toEqual(
      expect.arrayContaining([
        'SIGSEGV ',
        'SIGABRT free(): invalid next size (normal)',
        'SIGABRT free(): too many chunks detected in tcache',
        'SIGABRT malloc(): unaligned tcache chunk detected',
      ]),
    );
  });

  it('casi todos los programas se comparan enteros, y mueren de todas las formas que cuenta el capítulo', () => {
    const finales = new Map<string, number>();
    let enteros = 0;
    let todos = 0;
    for (const tanda of grabacion.tandas) {
      for (const { programa: semilla, lineas } of tanda.alAzar) {
        todos++;
        if (ejecutar(programaAlAzar(semilla), entornoDe(tanda)).at(-1)?.fin?.clase !== 'fuera-del-modelo')
          enteros++;
        const final = lineas.at(-1) ?? '';
        finales.set(final, (finales.get(final) ?? 0) + 1);
      }
    }
    expect(enteros / todos).toBeGreaterThan(0.95);
    expect([...finales.keys()]).toEqual(
      expect.arrayContaining([
        'fin',
        'SIGSEGV ',
        'SIGABRT free(): double free detected in tcache 2',
        'SIGABRT free(): invalid size',
        'SIGABRT munmap_chunk(): invalid pointer',
        'SIGABRT malloc(): corrupted top size',
        'SIGABRT double free or corruption (out)',
        'SIGABRT double free or corruption (!prev)',
      ]),
    );
  });
});
