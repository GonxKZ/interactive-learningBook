import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { cortar, guardar, LENGUAJES, puntosDe } from './guardar.ts';
import type { Lenguaje } from './guardar.ts';

const texto = fc.oneof(
  fc.string({ unit: 'binary', maxLength: 20 }),
  fc.string({ unit: fc.constantFrom('a', 'ñ', '€', '𝄞', ' ', '7'), maxLength: 20 }),
);
const juntos = (lenguaje: Lenguaje, cual: string): Buffer =>
  Buffer.from(guardar(lenguaje, puntosDe(cual)).letras.flatMap(({ unidades }) => unidades.flat()));

test.prop([texto])('los bytes de Java y de Rust son los que da Node', (cual) => {
  const { ancho } = guardar('java', puntosDe(cual));
  expect(juntos('java', cual)).toEqual(Buffer.from(cual, ancho === 1 ? 'latin1' : 'utf16le'));
  expect(guardar('java', puntosDe(cual)).longitud).toBe(cual.length);
  expect(juntos('rust', cual)).toEqual(Buffer.from(cual, 'utf8'));
});

test.prop([texto])('en Python todas las letras miden lo mismo, y con menos no cabría la mayor', (cual) => {
  const puntos = puntosDe(cual);
  const { ancho, letras, longitud } = guardar('python', puntos);
  expect(longitud).toBe(puntos.length);
  expect(new Set(letras.map(({ unidades }) => unidades.flat().length)).size).toBeLessThanOrEqual(1);
  const mayor = Math.max(0, ...puntos);
  expect(mayor).toBeLessThan(256 ** ancho);
  if (ancho > 1) expect(mayor).toBeGreaterThanOrEqual(256 ** (ancho / 2));
});

test.prop([texto, fc.nat({ max: 40 })])('el corte es el que hacen los propios lenguajes', (cual, hasta) => {
  const puntos = puntosDe(cual);
  for (const lenguaje of LENGUAJES) {
    const guardado = guardar(lenguaje, puntos);
    const { enteras, partida } = cortar(guardado, hasta);
    const delante = guardado.letras
      .slice(0, enteras)
      .reduce((suma, { unidades }) => suma + unidades.length, 0);
    if (partida === null) expect(delante).toBe(Math.min(hasta, guardado.longitud));
    else expect(delante).toBeLessThan(hasta);
  }
  // El `slice` de JavaScript cuenta unidades de 16 bits, como el `substring` de Java. Si se le piden de más, da las que hay.
  const { enteras, partida } = cortar(guardar('java', puntos), hasta);
  const suyo = puntosDe(cual.slice(0, hasta));
  expect(suyo).toHaveLength(enteras + (partida === null ? 0 : 1));
  expect(suyo.slice(0, enteras)).toEqual(puntos.slice(0, enteras));
});
