import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { programaAlAzar } from './_pruebas/generador.ts';
import { leerPalabra, octetosDe, tamanoDeBloque } from './glibc.ts';
import { balance, comparten, ejecutar } from './maquina.ts';
import type { Estado } from './maquina.ts';

const ENTORNO = { base: 0x5e5a1f0c4000, clave: 0xa3b1c2d4e5f60718n };
const ejecuciones = fc.nat({ max: 1_000_000 }).map((semilla) => ejecutar(programaAlAzar(semilla), ENTORNO));

/** Los estados anteriores a la primera falta: hasta ahí, el programa es correcto. */
function mientrasEsCorrecto(estados: readonly Estado[]): readonly Estado[] {
  const { falta } = balance(estados);
  return falta === null ? estados : estados.slice(0, falta);
}

describe('mientras el programa no comete ninguna falta', () => {
  test.prop([ejecuciones])('glibc no lo para', (estados) => {
    const { falta, sintoma } = balance(estados);
    if (sintoma !== null) expect(falta).toBeLessThanOrEqual(sintoma);
    expect(sintoma === null || falta !== null).toBe(true);
  });

  test.prop([ejecuciones])('dos objetos vivos no comparten ningún byte', (estados) => {
    for (const estado of mientrasEsCorrecto(estados)) expect(comparten(estado)).toEqual([]);
  });

  test.prop([ejecuciones])('ninguna instrucción alcanza bytes de otro objeto', (estados) => {
    for (const { ajenos } of mientrasEsCorrecto(estados)) expect(ajenos).toEqual([]);
  });

  test.prop([ejecuciones])('cada bloque conserva delante su tamaño', (estados) => {
    for (const { monton, objetos } of mientrasEsCorrecto(estados)) {
      for (const { en, bytes } of objetos) {
        expect(leerPalabra(monton, en - 8)).toBe(BigInt(tamanoDeBloque(bytes)) | 1n);
      }
    }
  });
});

test.prop([ejecuciones])('todas las direcciones que da son múltiplos de 16', (estados) => {
  for (const { objetos } of estados) for (const { en } of objetos) expect(en % 16).toBe(0);
});

test.prop([fc.string({ unit: 'binary' })])('un texto se copia en UTF-8 y con su cero', (texto) => {
  expect(octetosDe(texto)).toEqual([...new TextEncoder().encode(texto), 0]);
});
