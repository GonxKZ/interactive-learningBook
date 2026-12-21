import { describe, expect, it } from 'vitest';
import {
  FORMATOS_FLOTANTE,
  codificarDecimal,
  compararFlotantes,
  decimalExacto,
  decodificarFlotante,
  dividirFlotantes,
  errorDecimal,
  multiplicarFlotantes,
  operarConPasos,
  restarFlotantes,
  siguienteRepresentable,
  sumarFlotantes,
  ulpDe,
} from './flotante.ts';

const F8 = FORMATOS_FLOTANTE['ocho-bits'];
const F16 = FORMATOS_FLOTANTE.binary16;
const BF16 = FORMATOS_FLOTANTE.bfloat16;
const F32 = FORMATOS_FLOTANTE.binary32;
const F64 = FORMATOS_FLOTANTE.binary64;

describe('decodificación y codificación IEEE 754 con BigInt', () => {
  it('decodifica 0,1 en binary64 con todas sus cifras exactas', () => {
    const bits = codificarDecimal(F64, '0.1', 'mas-cercano-par');
    expect(bits).toBe(0x3fb9_9999_9999_999an);
    const dec = decodificarFlotante(F64, bits);
    expect(dec.clase).toBe('normal');
    expect(dec.signo).toBe(0);
    expect(dec.exponenteReal).toBe(-4);
    expect(decimalExacto(F64, bits)).toBe('0,1000000000000000055511151231257827021181583404541015625');
  });

  it('0,1 + 0,2 en binary64 produce 0x3FD3333333333334 y difiere de 0,3', () => {
    const ceroUno = codificarDecimal(F64, '0.1', 'mas-cercano-par');
    const ceroDos = codificarDecimal(F64, '0.2', 'mas-cercano-par');
    const ceroTres = codificarDecimal(F64, '0.3', 'mas-cercano-par');
    expect(ceroUno).not.toBeNull();
    expect(ceroDos).not.toBeNull();
    expect(ceroTres).not.toBeNull();
    const suma = sumarFlotantes(F64, ceroUno ?? 0n, ceroDos ?? 0n, 'mas-cercano-par');
    expect(suma).toBe(0x3fd3_3333_3333_3334n);
    expect(ceroTres).toBe(0x3fd3_3333_3333_3333n);
    expect(compararFlotantes(F64, suma, ceroTres ?? 0n)).toBe('mayor');
  });

  it('16.777.216 + 1 en binary32 se queda en 16.777.216 en mas-cercano-par y sube a 16.777.218 hacia +∞', () => {
    const grande = codificarDecimal(F32, '16777216', 'mas-cercano-par') ?? 0n;
    const uno = codificarDecimal(F32, '1', 'mas-cercano-par') ?? 0n;
    expect(grande).toBe(0x4b80_0000n);
    expect(sumarFlotantes(F32, grande, uno, 'mas-cercano-par')).toBe(0x4b80_0000n);
    expect(sumarFlotantes(F32, grande, uno, 'hacia-mas-infinito')).toBe(0x4b80_0001n);
    expect(decimalExacto(F32, 0x4b80_0001n)).toBe('16777218');
    expect(ulpDe(F32, grande)).toBe('2');
  });

  it('maneja ceros con signo, infinitos, subnormales y NaN según IEEE 754', () => {
    const posCero = 0n;
    const negCero = 1n << 31n;
    const uno = 0x3f80_0000n;
    expect(compararFlotantes(F32, posCero, negCero)).toBe('igual');
    expect(dividirFlotantes(F32, uno, negCero, 'mas-cercano-par')).toBe(0xff80_0000n);
    const nan = dividirFlotantes(F32, posCero, posCero, 'mas-cercano-par');
    expect(decodificarFlotante(F32, nan).clase).toBe('nan');
    expect(compararFlotantes(F32, nan, nan)).toBe('desordenado');
    expect(sumarFlotantes(F32, posCero, negCero, 'mas-cercano-par')).toBe(posCero);
    expect(sumarFlotantes(F32, posCero, negCero, 'hacia-menos-infinito')).toBe(negCero);
    expect(restarFlotantes(F32, uno, uno, 'hacia-menos-infinito')).toBe(negCero);
    expect(restarFlotantes(F32, uno, uno, 'mas-cercano-par')).toBe(posCero);

    const menorNormal = 0x0080_0000n;
    const dos = 0x4000_0000n;
    const mitadSubnormal = dividirFlotantes(F32, menorNormal, dos, 'mas-cercano-par');
    expect(mitadSubnormal).toBe(0x0040_0000n);
    expect(decodificarFlotante(F32, mitadSubnormal).clase).toBe('subnormal');
  });

  it('cubre binary16, bfloat16 y el formato de 8 bits con todos sus valores', () => {
    expect(codificarDecimal(F16, '1.5', 'mas-cercano-par')).toBe(0x3e00n);
    expect(codificarDecimal(BF16, '1.5', 'mas-cercano-par')).toBe(0x3fc0n);
    expect(codificarDecimal(F8, '1.5', 'mas-cercano-par')).toBe(0x3cn);
    expect(decimalExacto(F8, 0x01n)).toBe('0,001953125');
    expect(siguienteRepresentable(F8, 0x38n, 1)).toBe(0x39n);
    expect(siguienteRepresentable(F8, 0x00n, -1)).toBe(0x81n);
    expect(multiplicarFlotantes(F16, 0x3e00n, 0x4000n, 'mas-cercano-par')).toBe(0x4200n);
  });

  it('expone pasos detallados de suma y multiplicación y calcula el error decimal exacto', () => {
    const a = codificarDecimal(F64, '0.1', 'mas-cercano-par') ?? 0n;
    const b = codificarDecimal(F64, '0.2', 'mas-cercano-par') ?? 0n;
    const traza = operarConPasos(F64, 'sumar', a, b, 'mas-cercano-par');
    expect(traza.resultado).toBe(sumarFlotantes(F64, a, b, 'mas-cercano-par'));
    expect(traza.pasos.length).toBeGreaterThanOrEqual(5);
    expect(errorDecimal(F64, '0.1', a)).toContain(
      '0,0000000000000000055511151231257827021181583404541015625',
    );
  });
});
