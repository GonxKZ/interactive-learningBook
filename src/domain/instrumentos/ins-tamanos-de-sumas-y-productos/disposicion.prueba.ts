import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { alineacionDe, disposicionDe, MIDE, rellenoDe, tamanoDe } from './disposicion.ts';
import { TIPOS } from './estado.ts';
import type { Forma, Tipo } from './estado.ts';

const { pasos } = z
  .object({ pasos: z.array(z.object({ salida: z.string() })) })
  .parse(
    JSON.parse(readFileSync('ejemplos/plantillas-de-clase/tamanos-del-instrumento/resultados.json', 'utf8')),
  );
const renglones = (pasos[0]?.salida ?? '').trimEnd().split('\n');

const esTipo = (texto: string): texto is Tipo => TIPOS.some((uno) => uno === texto);

/** Dónde empieza cada parte, en el orden en que se escriben. */
const sitios = (forma: Forma, partes: readonly Tipo[]): string =>
  disposicionDe({ forma, partes })
    .flatMap((trozo) => (trozo.clase === 'parte' ? [trozo] : []))
    .toSorted((una, otra) => una.cual - otra.cual)
    .map(({ desde }) => desde)
    .join(' ');

describe('comparado con lo que mide de verdad', () => {
  const sueltos = renglones.filter((renglon) => renglon.includes('optional'));
  const juntos = renglones.filter((renglon) => renglon.includes('variant'));

  it.each(sueltos)('%s', (renglon) => {
    const [nombre = ''] = renglon.split(' | ');
    if (!esTipo(nombre)) throw new Error(nombre);
    const { bytes, alineacion } = MIDE[nombre];
    const opcional = tamanoDe({ forma: 'optional', partes: [nombre] });
    expect(`${nombre} | ${bytes} ${alineacion} | optional ${opcional}`).toBe(renglon);
  });

  it.each(juntos)('%s', (renglon) => {
    const partes = (renglon.split(' | ')[0] ?? '').split(', ').filter(esTipo);
    const mide = (forma: Forma): number => tamanoDe({ forma, partes });
    expect(
      [
        partes.join(', '),
        `struct ${mide('struct')} ${alineacionDe({ forma: 'struct', partes })}`,
        sitios('struct', partes),
        `tuple ${mide('tuple')}`,
        sitios('tuple', partes),
        `variant ${mide('variant')}`,
      ].join(' | '),
    ).toBe(renglon);
  });

  it('se han mirado los seis tipos y las trece combinaciones', () => {
    expect([sueltos.length, juntos.length]).toEqual([6, 13]);
  });
});

describe('el relleno', () => {
  it('cambia con el orden', () => {
    expect(rellenoDe({ forma: 'struct', partes: ['char', 'double', 'char'] })).toBe(14);
    expect(rellenoDe({ forma: 'struct', partes: ['double', 'char', 'char'] })).toBe(6);
  });
});

describe('lo que pide la escena libre', () => {
  it('un `optional` mide el doble que lo que lleva, menos con un texto', () => {
    const raros = TIPOS.filter(
      (tipo) => tamanoDe({ forma: 'optional', partes: [tipo] }) !== 2 * MIDE[tipo].bytes,
    );
    expect(raros).toEqual(['string']);
  });
});
