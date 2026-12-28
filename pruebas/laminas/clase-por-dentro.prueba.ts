/** Los bytes de cada ración, el contador y los nombres de la lámina son los que han salido al compilar los ejemplos. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { estadoDelPaso, montaje } from '#contenido/laminas/lam-clase-por-dentro/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const grabado = (ejemplo: string): string =>
  readFileSync(`ejemplos/clases/${ejemplo}/resultados.json`, 'utf8').replaceAll('\\n', '\n');
const solidos = (caso: string, paso: number): readonly Solido[] => montaje(estadoDelPaso(caso, paso)).solidos;
const escrito = (caso: string, paso: number, cual: string): string =>
  (solidos(caso, paso).find(({ id }) => id === cual)?.impresos ?? []).map(({ texto }) => texto).join(' ');
/** Los trece bytes que son de algún miembro, como los escribe `mirar`. */
const bytes = (caso: string, paso: number): string =>
  Array.from({ length: 13 }, (_, i) => escrito(caso, paso, `byte-${String(i)}`)).join(' ');

describe('los trece bytes de una ración', () => {
  it.each([
    ['la comida recién creada', 'nacer', 5, 'comida  '],
    ['la cena servida', 'otra-racion', 2, 'cena    '],
    ['una copia', 'una-copia', 1, 'otra    '],
    ['la comida después de llenarla de ceros', 'por-detras', 2, 'comida  '],
  ] as const)('%s, con su cuenta de raciones creadas', (_, caso, paso, nombre) => {
    // El programa crea antes la cena y luego copia; aquí se copia con una sola creada. La cuenta se mira en `nacer`.
    expect(grabado('bytes-de-una-racion')).toContain(`${nombre}${bytes(caso, paso)}`);
  });

  it('al crear la primera el contador vale 1, y ni un fallo ni una copia lo suben', () => {
    const contador = (caso: string, paso: number): number => Number(escrito(caso, paso, 'cuenta'));
    expect([contador('nacer', 4), contador('nacer', 5)]).toEqual([0, 1]);
    expect([contador('sin-gramos', 0), contador('sin-gramos', 3)]).toEqual([0, 0]);
    expect([contador('una-copia', 0), contador('una-copia', 1)]).toEqual([1, 1]);
    const programa = grabado('bytes-de-una-racion');
    expect(programa).toMatch(/otra .+ creadas: 2\nsin gramos +creadas: 2\n/u);
  });
});

describe('lo que hay una sola vez', () => {
  it('las dos funciones se llaman y trabajan como en el objeto compilado', () => {
    const programa = grabado('racion');
    for (const cual of ['servir', 'servida']) {
      expect(programa).toContain(`<${escrito('servir', 0, cual)}>:`);
      const [operacion = '', operandos = ''] = escrito('servir', 0, `${cual}-una`).split(' ');
      expect(programa).toMatch(new RegExp(`${operacion}\\s+${operandos.replace(/[$()]/gu, '\\$&')}`, 'u'));
    }
  });

  it('con un puntero nulo se va a escribir en el sitio de `servida_`, y no siempre se para', () => {
    const [, sitio = ''] = /servida_;.*\/\*\s+(\d+)\s+1/u.exec(grabado('racion')) ?? [];
    expect(escrito('con-un-nulo', 1, 'rdi')).toBe('rdi 0');
    expect(escrito('con-un-nulo', 1, 'destino')).toBe(`0 + ${sitio}`);
    expect(grabado('con-un-nulo').match(/SIGSEGV|"salida": "servida\n"/gu)).toEqual([
      'SIGSEGV',
      '"salida": "servida\n"',
      'SIGSEGV',
    ]);
  });

  it('la ración siguiente empieza donde acaba el relleno que dice pahole', () => {
    expect(grabado('racion')).toMatch(/size: 16.*\n.*padding: 3/u);
    expect(escrito('la-siguiente', 1, 'siguiente')).toBe('empieza en 16');
  });
});
