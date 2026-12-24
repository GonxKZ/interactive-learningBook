import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { DE, TIPOS, funcionesPara } from '#dominio/instrumentos/ins-tabla-de-genericos/lenguajes.ts';
import type { Pareja } from '#dominio/instrumentos/ins-tabla-de-genericos/lenguajes.ts';
import { AL_USARLO } from '#dominio/instrumentos/ins-tabla-de-genericos/relato.ts';
import { EJECUTADOS, esquemaDeGrabacion } from './observado.ts';

const { lenguajes } = esquemaDeGrabacion.parse(
  JSON.parse(await readFile(new URL('grabacion.json', import.meta.url), 'utf8')),
);

/** Las parejas de tipos distintos, en el orden en que las prueban los programas. */
const PAREJAS: readonly Pareja[] = TIPOS.flatMap((primero, i) =>
  TIPOS.slice(i + 1).map((segundo): Pareja => [primero, segundo]),
);

describe.each(EJECUTADOS)('%s', (lenguaje) => {
  const visto = lenguajes[lenguaje];
  const { mirada, rastro, aduana } = DE[lenguaje];

  it('comprueba lo que hay dentro de la pila cuando dice el modelo', () => {
    const segunLoVisto = visto.aceptaLoQueDepende
      ? visto.aceptaLoQueNoExiste
        ? 'nada'
        : 'a-medias'
      : 'todo';
    expect(mirada).toBe(segunLoVisto);
  });

  it('hace una función o dos, con cada pareja de tipos', () => {
    const calculado = PAREJAS.map((pareja) => (funcionesPara(lenguaje, pareja) === 1 ? 'mismo' : 'otro'));
    expect(visto.parejas.map((linea) => linea.split(' ')[2])).toEqual(calculado);
  });

  it('sabe de qué es la pila, con el programa en marcha, lo que dice el modelo', () => {
    const clases = visto.parejas.map((linea) => linea.split(' ')[3]);
    const segunElModelo = {
      // C no tiene cómo preguntarlo. En los otros dos lo contesta el compilador, y son clases distintas.
      'en-el-codigo': { dice: [], clase: lenguaje === 'c' ? undefined : 'otra' },
      'en-ningun-sitio': { dice: ['se llama Pila'], clase: 'misma' },
      'en-una-nota': { dice: ['se llama Pila', 'lleva apuntado __main__.Pila[int]'], clase: 'misma' },
      'en-la-pila': null,
    }[rastro];
    expect(visto.dice).toEqual(segunElModelo?.dice);
    expect(new Set(clases)).toEqual(new Set([segunElModelo?.clase]));
  });

  it('deja o no que un texto entre en una pila de números', () => {
    for (const { seQueja, escribe, acabaCon } of visto.colar) {
      expect(seQueja).toBe(aduana !== 'pasa');
      expect(escribe === null).toBe(aduana === 'no-pasa');
      const alUsarlo = AL_USARLO[lenguaje];
      if (alUsarlo !== undefined) expect(`${escribe ?? ''} ${acabaCon}`).toContain(alUsarlo);
    }
    expect(AL_USARLO[lenguaje] === undefined).toBe(aduana === 'no-pasa');
  });
});

it('Python tiene el texto dentro antes de pararse', () => {
  for (const { escribe, acabaCon } of lenguajes.python.colar) {
    expect(escribe).toBe('dentro hay 2');
    expect(acabaCon).toMatch(/^TypeError/u);
  }
});
