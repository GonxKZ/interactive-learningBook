import { test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import type { ConfiguracionDeEnteros } from '#dominio/laboratorios/lab01/enteros/estado.ts';
import { motorDeEnteros } from '#dominio/laboratorios/lab01/enteros/motor.ts';
import { CON_CALMA, cuentas, historia, PLAZO } from './_pruebas/historia.ts';
import { viajes } from './viajes.ts';

/** Lo que viaja en cada paso, escrito «desde → hacia: qué». */
const contar = (cambios: Partial<ConfiguracionDeEnteros>): readonly (readonly string[])[] => {
  const pasos = historia(cambios);
  return pasos.slice(1).map(({ estado, sucesos }, antes) => {
    const anterior = pasos[antes]?.estado;
    if (anterior === undefined) throw new Error('Falta el paso anterior');
    return viajes({ estado, sucesos, anterior }).map(
      ({ desde, hacia, que }) => `${desde} → ${hacia}: ${que}`,
    );
  });
};

describe('lo que se mueve en cada paso', () => {
  it('al sumar bajan los dos bits, y lo que se lleva sale del resultado', () => {
    expect(contar({ a: 1n, b: 1n }).slice(0, 2)).toEqual([
      [
        'operando-a/bit-0 → resultado/bit-0: 1',
        'operando-b/bit-0 → resultado/bit-0: 1',
        'resultado/bit-0 → cuenta/acarreo: 1',
      ],
      ['operando-a/bit-1 → resultado/bit-1: 0', 'operando-b/bit-1 → resultado/bit-1: 0'],
    ]);
  });

  it('el que sale de la última columna va a CF, salvo al restar, que CF dice lo contrario', () => {
    expect(contar({ a: 255n, b: 1n }).at(-1)?.at(-1)).toBe('resultado/bit-7 → banderas/cf: 1');
    expect(contar({ operacion: 'sub', a: 5n, b: 3n }).at(-1)?.at(-1)).toBe(
      'resultado/bit-7 → cuenta/acarreo: 1',
    );
  });

  it('al restar se da la vuelta a B y se suma', () => {
    const [primero, segundo] = contar({ operacion: 'sub', a: 3n, b: 5n });
    expect(primero).toEqual(['operando-b → cuenta/segundo-sumando: ~']);
    expect(segundo?.[1]).toBe('cuenta/segundo-sumando → resultado/bit-0: 0');
  });

  it('al ensanchar con signo, el bit de signo va a cada byte nuevo; sin él llegan ceros', () => {
    const nuevos = (operacion: 'movsx' | 'movzx') => contar({ operacion, a: 0xfbn, hasta: 32 })[0]?.slice(8);
    expect(nuevos('movsx')).toEqual(
      [15, 23, 31].map((posicion) => `operando-a/bit-7 → resultado/bit-${String(posicion)}: 1`),
    );
    expect(nuevos('movzx')).toEqual(
      [15, 23, 31].map((posicion) => `cuenta → resultado/bit-${String(posicion)}: 0`),
    );
  });

  it('una copia que no cuenta no se mueve', () => {
    expect(contar({ operacion: 'mul', a: 3n, b: 2n }).slice(0, 2)).toEqual([
      [],
      ['cuenta/copia → cuenta/producto: 0x0006'],
    ]);
  });

  it('al desplazar, el último bit que sale acaba en CF', () => {
    expect(contar({ operacion: 'shr', a: 1n, b: 1n })).toEqual([
      ['cuenta/patron → cuenta/bit-que-sale: 1', 'cuenta/bit-que-sale → banderas/cf: 1'],
    ]);
  });

  test.prop([cuentas], CON_CALMA)(
    'todo sale de una pieza que estaba y llega a una que está',
    (cambios) => {
      const pasos = historia(cambios);
      for (const [lugar, { estado, sucesos }] of pasos.entries()) {
        const anterior = pasos[lugar - 1]?.estado;
        if (anterior === undefined) continue;
        for (const { desde, hacia, que, tramo } of viajes({ estado, sucesos, anterior })) {
          expect(motorDeEnteros.examinar(anterior, desde)).not.toBeNull();
          expect(motorDeEnteros.examinar(estado, hacia)).not.toBeNull();
          expect(que).not.toBe('');
          if (tramo !== undefined) expect(tramo[0]).toBeLessThan(tramo[1]);
        }
      }
    },
    PLAZO,
  );
});
