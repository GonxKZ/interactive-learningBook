import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { respetaElOriginal } from './ortografia.ts';

/** Texto como el del grafo original: ASCII imprimible, con signos que tienen forma negada (<, >, =). */
const original = fc.string({ unit: fc.integer({ min: 0x20, max: 0x7e }).map((c) => String.fromCharCode(c)) });

/** Lo que una corrección ortográfica puede añadir a cada carácter, si le corresponde. */
function adornar(caracter: string, decision: number): string {
  if (decision === 1 && /[aeiou]/iu.test(caracter)) return `${caracter}́`;
  if (decision === 2 && /n/iu.test(caracter)) return `${caracter}̃`;
  if (decision === 3 && /[aeiou]/iu.test(caracter)) return `${caracter}̈`;
  if (decision === 4) return `¿${caracter}`;
  if (decision === 5) return `¡${caracter}`;
  return caracter;
}

/** Marcas que nunca se permiten: tachado, negación, grave, cedilla, caron, invisible. */
const prohibidas = fc.constantFrom('̶', '̸', '̀', '̧', '̌', '͏', '️');

describe('leyes del invariante ortográfico', () => {
  test.prop([original])('un texto se respeta a sí mismo', (texto) => {
    expect(respetaElOriginal(texto, texto)).toBe(true);
  });

  test.prop([original, fc.array(fc.integer({ min: 0, max: 5 }))])(
    'añadir tildes, eñes, diéresis y signos de apertura donde corresponde lo respeta',
    (texto, decisiones) => {
      const corregido = Array.from(texto, (c, i) => adornar(c, decisiones[i] ?? 0)).join('');
      expect(respetaElOriginal(texto, corregido)).toBe(true);
    },
  );

  test.prop([original.filter((texto) => texto.length > 0), fc.nat(), prohibidas])(
    'una marca fuera de la lista no lo respeta, sobre cualquier carácter',
    (texto, posicion, marca) => {
      const i = posicion % texto.length;
      const corregido = `${texto.slice(0, i + 1)}${marca}${texto.slice(i + 1)}`;
      expect(respetaElOriginal(texto, corregido)).toBe(false);
    },
  );

  test.prop([original.filter((texto) => texto.length > 0), fc.nat(), fc.integer({ min: 0x21, max: 0x7e })])(
    'cambiar un carácter no lo respeta',
    (texto, posicion, codigo) => {
      const i = posicion % texto.length;
      const nuevo = String.fromCharCode(codigo);
      fc.pre(texto[i] !== nuevo && nuevo !== '¿' && nuevo !== '¡');
      expect(respetaElOriginal(texto, `${texto.slice(0, i)}${nuevo}${texto.slice(i + 1)}`)).toBe(false);
    },
  );
});
