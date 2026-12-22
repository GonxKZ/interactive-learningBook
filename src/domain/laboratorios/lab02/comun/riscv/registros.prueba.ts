import { describe, expect, it } from 'vitest';
import { nombreDe, registroDe } from './registros.ts';

describe('los nombres de los registros', () => {
  it('lee el número y el nombre del convenio de los registros enteros', () => {
    expect(registroDe('x', 'zero')).toBe(0);
    expect(registroDe('x', 'x0')).toBe(0);
    expect(registroDe('x', 'ra')).toBe(1);
    expect(registroDe('x', 'sp')).toBe(2);
    expect(registroDe('x', 'fp')).toBe(8);
    expect(registroDe('x', 's0')).toBe(8);
    expect(registroDe('x', 'a0')).toBe(10);
    expect(registroDe('x', 's11')).toBe(27);
    expect(registroDe('x', 't6')).toBe(31);
    expect(registroDe('x', 'x31')).toBe(31);
  });

  it('lee los registros de coma flotante', () => {
    expect(registroDe('f', 'ft0')).toBe(0);
    expect(registroDe('f', 'f0')).toBe(0);
    expect(registroDe('f', 'fa0')).toBe(10);
    expect(registroDe('f', 'fs11')).toBe(27);
    expect(registroDe('f', 'f31')).toBe(31);
  });

  it('no confunde un banco con el otro ni inventa registros', () => {
    expect(registroDe('x', 'fa0')).toBeNull();
    expect(registroDe('f', 'a0')).toBeNull();
    expect(registroDe('x', 'x32')).toBeNull();
    expect(registroDe('x', 'x01')).toBeNull();
    expect(registroDe('f', 'f32')).toBeNull();
    expect(registroDe('x', '')).toBeNull();
    expect(registroDe('x', 'toString')).toBeNull();
  });

  it('acepta mayúsculas como el ensamblador de LLVM', () => {
    expect(registroDe('x', 'A0')).toBe(10);
    expect(registroDe('f', 'FA1')).toBe(11);
  });

  it('nombra cada registro con el nombre del convenio', () => {
    expect(nombreDe('x', 0)).toBe('zero');
    expect(nombreDe('x', 8)).toBe('s0');
    expect(nombreDe('x', 31)).toBe('t6');
    expect(nombreDe('f', 10)).toBe('fa0');
    expect(nombreDe('f', 31)).toBe('ft11');
  });

  it('un número fuera del banco se nombra con su número', () => {
    expect(nombreDe('x', 32)).toBe('x32');
  });

  it('el nombre y el número van y vuelven', () => {
    for (let numero = 0; numero < 32; numero += 1) {
      expect(registroDe('x', nombreDe('x', numero))).toBe(numero);
      expect(registroDe('f', nombreDe('f', numero))).toBe(numero);
      expect(registroDe('x', `x${String(numero)}`)).toBe(numero);
      expect(registroDe('f', `f${String(numero)}`)).toBe(numero);
    }
  });
});
