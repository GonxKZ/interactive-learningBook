/**
 * El motor contra lo que hicieron CPython, Node y un lector en C, sin ninguno de los tres: `contrastar.ts`
 * ejecutó estos mismos casos y guardó en `texto.json` una huella de cada grupo.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { huella } from '../comun/herramientas.ts';
import { escritoEnElMotor, leidoEnElMotor, lecturas, todosLosPuntos, type Caso } from './casos.ts';

const guardado: unknown = JSON.parse(readFileSync(join(import.meta.dirname, 'texto.json'), 'utf8'));

function campo(datos: unknown, ...camino: readonly string[]): unknown {
  return camino.reduce<unknown>((actual, nombre) => {
    if (typeof actual !== 'object' || actual === null) throw new Error(`Falta «${nombre}»`);
    return Object.entries(actual).find(([clave]) => clave === nombre)?.[1];
  }, datos);
}

const casos = (): Generator<Caso> =>
  lecturas(BigInt(String(campo(guardado, 'semilla'))), Number(campo(guardado, 'alAzar')));

describe('el texto del laboratorio se escribe y se lee como en la realidad', () => {
  it('cada punto, en las tres codificaciones, como CPython', { timeout: 120_000 }, () => {
    expect(huella(todosLosPuntos().map(escritoEnElMotor))).toBe(campo(guardado, 'escribir', 'huella'));
  });

  it('bytes buenos y malos, con los mismos trozos perdidos que CPython', { timeout: 120_000 }, () => {
    expect(huella(casos().map((caso) => leidoEnElMotor(caso)))).toBe(campo(guardado, 'leer', 'huella'));
  });

  it('sin mirar nada, como `sin_mirar.c`', { timeout: 120_000 }, () => {
    const enUtf8 = casos().filter(({ codificacion }) => codificacion === 'utf-8');
    expect(huella(enUtf8.map((caso) => leidoEnElMotor(caso, 'sin-mirar')))).toBe(
      campo(guardado, 'sinMirar', 'huella'),
    );
  });
});
