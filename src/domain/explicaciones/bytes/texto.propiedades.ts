import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { bytesDeTexto, tramos } from './texto.ts';
import type { TipoDeTexto } from './formatos.ts';

/** Cómo lo lee el navegador, que pone un «�» por cada tramo que no forma ningún carácter. */
const NORMA = { utf8: 'utf-8', utf16: 'utf-16be' } as const;
const comoElNavegador = (tipo: TipoDeTexto, bytes: readonly number[]) =>
  new TextDecoder(NORMA[tipo], { ignoreBOM: true }).decode(new Uint8Array(bytes));

const leido = (tipo: TipoDeTexto, bytes: readonly number[]) =>
  tramos(tipo, bytes)
    .map(({ codigo }) => String.fromCodePoint(codigo ?? 0xfffd))
    .join('');

const caracteres = fc.string({ unit: 'binary', maxLength: 12 });
/** Bytes al azar, con muchos de los que solo valen en su sitio. */
const byte = fc.oneof(
  fc.integer({ min: 0, max: 255 }),
  fc.constantFrom(0x80, 0xbf, 0xc3, 0xe2, 0xed, 0xf0, 0xf4),
);

describe('texto', () => {
  test.prop([caracteres])('escribe en UTF-8 lo mismo que el navegador', (texto) => {
    expect(bytesDeTexto('utf8', texto)).toEqual([...new TextEncoder().encode(texto)]);
  });

  test.prop([caracteres, fc.constantFrom('utf8', 'utf16')])(
    'lo escrito se vuelve a leer igual',
    (texto, tipo) => {
      expect(leido(tipo, bytesDeTexto(tipo, texto) ?? [])).toBe(texto);
    },
  );

  test.prop([fc.array(byte, { maxLength: 12 })], { numRuns: casos(1000) })(
    'reparte cualquier montón de bytes en los mismos tramos que el navegador',
    (bytes) => {
      expect(leido('utf8', bytes)).toBe(comoElNavegador('utf8', bytes));
    },
  );

  test.prop([
    fc.array(
      fc.tuple(
        byte.map((b) => (b & 7) | 0xd8),
        byte,
      ),
      { maxLength: 6 },
    ),
  ])('y con las parejas de UTF-16, también', (unidades) => {
    expect(leido('utf16', unidades.flat())).toBe(comoElNavegador('utf16', unidades.flat()));
  });

  test.prop([fc.array(byte, { maxLength: 12 })])('los tramos cubren todos los bytes, en orden', (bytes) => {
    let siguiente = 0;
    for (const { desde, cuantos, marcas } of tramos('utf8', bytes)) {
      expect(desde).toBe(siguiente);
      expect(marcas).toHaveLength(cuantos);
      siguiente += cuantos;
    }
    expect(siguiente).toBe(bytes.length);
  });
});
