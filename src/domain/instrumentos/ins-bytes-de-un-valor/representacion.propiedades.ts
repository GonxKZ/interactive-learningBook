import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  BYTES_DE_SITIO,
  disponer,
  escribir,
  igualesSegunElTipo,
  leer,
  MIDE,
  papelDelBit,
  TIPOS,
} from './representacion.ts';
import type { Escalar, IdTipo } from './representacion.ts';

const escalares: readonly Escalar[] = ['bool', 'char', 'unsigned-char', 'int', 'float', 'double'];
const tipos: readonly IdTipo[] = ['bool', 'unsigned-char', 'int', 'float', 'double', 'particula'];
const sitios = fc.array(fc.nat(255), { minLength: BYTES_DE_SITIO, maxLength: BYTES_DE_SITIO });
const unTipo = fc.constantFrom(...tipos);
const cambiarBit = (bytes: readonly number[], byte: number, bit: number): readonly number[] =>
  bytes.map((valor, lugar) => (lugar === byte ? valor ^ (1 << bit) : valor));

describe('leyes de la disposición', () => {
  test.prop([fc.array(fc.constantFrom(...escalares), { minLength: 1, maxLength: 8 })])(
    'cada miembro va detrás del anterior y en un múltiplo de lo que mide',
    (elegidos) => {
      const { mide, miembros } = disponer(elegidos.map((escalar) => ({ nombre: 'm', escalar })));
      let libre = 0;
      for (const { escalar, empieza } of miembros) {
        expect(empieza % MIDE[escalar]).toBe(0);
        expect(empieza).toBeGreaterThanOrEqual(libre);
        expect(empieza - libre).toBeLessThan(MIDE[escalar]);
        libre = empieza + MIDE[escalar];
      }
      const mayor = Math.max(...elegidos.map((escalar) => MIDE[escalar]));
      expect(mide % mayor).toBe(0);
      expect(mide - libre).toBeGreaterThanOrEqual(0);
      expect(mide - libre).toBeLessThan(mayor);
    },
  );
});

describe('leyes de la representación', () => {
  test.prop([fc.double()])('un double vuelve igual después de guardarlo', (valor) => {
    expect(leer('double', escribir('double', [valor]))).toEqual([valor]);
  });

  test.prop([fc.integer()])('un int vuelve igual después de guardarlo', (valor) => {
    expect(leer('int', escribir('int', [valor]))).toEqual([valor]);
  });

  test.prop([unTipo, sitios])('los mismos bytes dan valores iguales, salvo los NaN', (tipo, sitio) => {
    const conNada = leer(tipo, sitio).some(Number.isNaN);
    const sinValor = leer(tipo, sitio).includes(null);
    expect(igualesSegunElTipo(tipo, sitio, sitio)).toBe(sinValor ? null : !conNada);
  });

  test.prop([unTipo, sitios, fc.nat(BYTES_DE_SITIO - 1), fc.nat(7)])(
    'un bit cambia lo que se lee si no es de relleno ni está fuera del objeto',
    (tipo, sitio, byte, bit) => {
      fc.pre(tipo !== 'bool');
      const antes = leer(tipo, sitio);
      const despues = leer(tipo, cambiarBit(sitio, byte, bit));
      const cuenta = byte < TIPOS[tipo].mide && papelDelBit(tipo, byte, bit) !== 'relleno';
      const distinto = antes.some((valor, lugar) => !Object.is(valor, despues[lugar]));
      if (!cuenta) expect(distinto).toBe(false);
      // Todos los NaN se leen como el mismo, así que entre dos de ellos el cambio no se ve.
      else if (!(antes.some(Number.isNaN) && despues.some(Number.isNaN))) expect(distinto).toBe(true);
    },
  );
});
