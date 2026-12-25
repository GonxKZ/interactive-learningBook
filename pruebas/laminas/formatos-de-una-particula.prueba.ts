/** Los bytes que se dibujan en cada tira son los que imprime el ejemplo del capítulo. */
import { readFileSync } from 'node:fs';
import { describe, expect, it, test } from 'vitest';
import { z } from 'zod';
import { FILAS, montaje, REPOSO } from '#contenido/laminas/lam-una-particula-en-cuatro-formatos/montaje.ts';

const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const { pasos } = guardado.parse(
  JSON.parse(readFileSync('ejemplos/serializacion/formatos/resultados.json', 'utf8')),
);
const salidaDe = (id: string): string => pasos.find((paso) => paso.id === id)?.salida ?? '';

/** Cada renglón de la salida: en qué byte empieza y qué bytes hay. */
const renglonesDe = (id: string): readonly { readonly desde: number; readonly bytes: readonly number[] }[] =>
  Array.from(salidaDe(id).matchAll(/^\s*(\d+) {2}((?:[0-9a-f]{2} )+)/gmu), ([, desde = '', bytes = '']) => ({
    desde: Number(desde),
    bytes: bytes
      .trim()
      .split(' ')
      .map((uno) => Number.parseInt(uno, 16)),
  }));
/** Un número guardado con el byte de menos peso delante. */
const enPequeno = (bytes: readonly number[]): number => bytes.reduceRight((va, uno) => va * 256 + uno, 0);
const filaDe = (id: string) => FILAS.find((fila) => fila.id === id) ?? { trozos: [], saltos: [], bytes: 0 };
/** El trozo en el que cae un sitio de la tira. */
const enQueTrozo = (id: string, sitio: number): number | undefined =>
  filaDe(id).trozos.find(({ desde, bytes }) => sitio >= desde && sitio < desde + bytes)?.desde;

describe.each(['proto', 'flat', 'capn'])('%s', (id) => {
  const renglones = renglonesDe(id);

  it('se parte por los mismos sitios y ocupa lo mismo', () => {
    expect(filaDe(id).trozos.map(({ desde, bytes }) => [desde, bytes])).toEqual(
      renglones.map(({ desde, bytes }) => [desde, bytes.length]),
    );
    expect(salidaDe(id)).toContain(`${String(filaDe(id).bytes)} bytes`);
  });

  it('lo que se ha añadido lleva escrito lo que dicen sus bytes', () => {
    const escritos = filaDe(id).trozos.filter(({ que }) => que === 'sitio');
    expect(escritos.length).toBeGreaterThan(0);
    for (const { desde, texto } of escritos) {
      const { bytes = [] } = renglones.find((uno) => uno.desde === desde) ?? {};
      // En Protobuf los tres bits de abajo dicen de qué clase es el campo. Los demás, su número.
      const valor = id === 'proto' ? enPequeno(bytes) >> 3 : enPequeno(bytes);
      expect([desde, texto]).toEqual([desde, String(valor)]);
    }
  });
});

test('la edad es la misma en todas, y en Protobuf cabe en dos bytes', () => {
  const [bajo = 0, alto = 0] = renglonesDe('proto').at(-1)?.bytes ?? [];
  expect((bajo & 0x7f) + (alto << 7)).toBe(300);
  for (const id of ['flat', 'capn']) {
    const { desde } = filaDe(id).trozos.find(({ edad }) => edad) ?? {};
    expect(enPequeno(renglonesDe(id).find((uno) => uno.desde === desde)?.bytes ?? [])).toBe(300);
  }
});

test('cada salto cae donde dicen los números', () => {
  const llegadas = (id: string): readonly (readonly (number | undefined)[])[] =>
    filaDe(id).saltos.map(({ de, a }) => [enQueTrozo(id, de), enQueTrozo(id, a)]);
  // La raíz está en el 24. De ahí, 18 hacia atrás, a su lista. La entrada de la edad dice 24, y 24 y 24 son 48.
  expect(llegadas('flat')).toEqual([
    [0, 24],
    [24, 6],
    [24, 48],
  ]);
  expect(llegadas('capn')).toEqual([
    [8, 16],
    [16, 40],
  ]);
  expect(llegadas('proto')).toEqual([
    [0, 2],
    [2, 7],
    [7, 12],
    [12, 17],
    [17, 22],
  ]);
  expect(llegadas('c')).toEqual([[0, 24]]);
});

test('en Arrow van seguidas las tres edades del ejemplo', () => {
  const [, columna = ''] = /^ 928 {2}(.*) {2}edad$/mu.exec(salidaDe('arrow')) ?? [];
  const valores = columna.split(' ').map((uno) => Buffer.from(uno, 'hex').readUInt32LE(0));
  const dibujadas = montaje(REPOSO)
    .solidos.filter(({ pieza }) => pieza === 'arrow/edad')
    .flatMap(({ impresos = [] }) => impresos.map(({ texto }) => Number(texto)));
  expect(dibujadas).toEqual(valores.slice(0, 3));
});
