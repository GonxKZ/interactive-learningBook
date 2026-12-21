import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { ejecutar } from '#dominio/instrumentos/ins-errores-paso-a-paso/maquina.ts';
import type { Estado } from '#dominio/instrumentos/ins-errores-paso-a-paso/maquina.ts';
import { programaAlAzar } from '#dominio/instrumentos/ins-errores-paso-a-paso/_pruebas/generador.ts';
import type { Programa } from '#dominio/instrumentos/ins-errores-paso-a-paso/programa.ts';
import { huella } from './observado.ts';
import type { Grabacion } from './observado.ts';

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

const grabacion = JSON.parse(await readFile(new URL('grabacion.json', import.meta.url), 'utf8')) as Grabacion;

describe('el modelo y la glibc de verdad', () => {
  it.each(grabacion.tandas.map((tanda, i) => [i + 1, tanda] as const))(
    'dejan el mismo montón, byte a byte, tras cada instrucción (tanda %i)',
    (_, { base, clave, observaciones }) => {
      const entorno = { base: Number.parseInt(base, 16), clave: BigInt(`0x${clave}`) };
      for (const { semilla, lineas } of observaciones) {
        const programa = programaAlAzar(semilla);
        const modelo = segunElModelo(programa, ejecutar(programa, entorno));
        // Donde el modelo dice que no sabe seguir, solo se compara lo de antes.
        const hasta = modelo.indexOf(null);
        const comparables = hasta === -1 ? lineas : lineas.slice(0, hasta);
        expect({ semilla, lineas: hasta === -1 ? modelo : modelo.slice(0, hasta) }).toEqual({
          semilla,
          lineas: comparables,
        });
      }
    },
  );

  it('casi todos los programas se comparan enteros, y mueren de todas las formas que cuenta el capítulo', () => {
    const finales = new Map<string, number>();
    let enteros = 0;
    let todos = 0;
    for (const { base, clave, observaciones } of grabacion.tandas) {
      const entorno = { base: Number.parseInt(base, 16), clave: BigInt(`0x${clave}`) };
      for (const { semilla, lineas } of observaciones) {
        todos++;
        if (ejecutar(programaAlAzar(semilla), entorno).at(-1)?.fin?.clase !== 'fuera-del-modelo') enteros++;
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
