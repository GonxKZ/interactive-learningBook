import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { bytesDistintos, contar, lineasTocadas } from './memoria.ts';
import type { Acceso } from './memoria.ts';

const accesos: fc.Arbitrary<Acceso[]> = fc.array(
  fc.record({
    tipo: fc.constantFrom('lectura' as const, 'escritura' as const),
    direccion: fc.nat({ max: 4096 }),
    bytes: fc.constantFrom(1, 2, 4, 8, 16, 32, 64),
    salto: fc.boolean(),
  }),
  { maxLength: 40 },
);
const tamanos = fc.constantFrom(16, 32, 64, 128);

test.prop([accesos, tamanos])('el orden de los accesos no cambia las líneas que tocan', (lista, linea) => {
  expect(lineasTocadas([...lista].reverse(), linea)).toEqual(lineasTocadas(lista, linea));
});

test.prop([accesos, tamanos])('cada byte tocado cae en una de las líneas tocadas', (lista, linea) => {
  const lineas = new Set(lineasTocadas(lista, linea));
  for (const { direccion, bytes } of lista) {
    for (let byte = direccion; byte < direccion + bytes; byte += 1) {
      expect(lineas.has(Math.floor(byte / linea))).toBe(true);
    }
  }
});

test.prop([accesos, tamanos])('con líneas el doble de largas nunca se tocan más', (lista, linea) => {
  expect(lineasTocadas(lista, linea * 2).length).toBeLessThanOrEqual(lineasTocadas(lista, linea).length);
});

test.prop([accesos, tamanos])('no se usan más bytes de los que se traen', (lista, linea) => {
  const { bytesUtiles, bytesTraidos, lecturas, escrituras } = contar(
    lista,
    { comparaciones: 0, fallos: 0 },
    linea,
  );
  expect(bytesUtiles).toBeLessThanOrEqual(bytesTraidos);
  expect(lecturas + escrituras).toBe(lista.length);
});

test.prop([accesos])('los bytes distintos son los que salen al contarlos de uno en uno', (lista) => {
  const bytes = new Set(
    lista.flatMap(({ direccion, bytes: cuantos }) =>
      Array.from({ length: cuantos }, (_, byte) => direccion + byte),
    ),
  );
  expect(bytesDistintos(lista)).toBe(bytes.size);
});
