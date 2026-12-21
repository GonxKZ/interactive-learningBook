import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { probarAccionesDelLector, probarMesa } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import {
  FORMATOS_FLOTANTE,
  IDS_FORMATOS_FLOTANTE,
  MODOS_DE_REDONDEO,
  compararFlotantes,
  decodificarFlotante,
  multiplicarFlotantes,
  siguienteRepresentable,
  sumarFlotantes,
  type IdFormatoFlotante,
  type OperacionFlotante,
} from '../comun/flotante.ts';
import { mesaDeComaFlotante } from './mesa.ts';
import type { AccionDeFlotante } from './motor.ts';

probarMesa(mesaDeComaFlotante);

const operandoArb = fc.constantFrom<'a' | 'b'>('a', 'b');
const formatoArb = fc.constantFrom<IdFormatoFlotante>(...IDS_FORMATOS_FLOTANTE);
const redondeoArb = fc.constantFrom(...MODOS_DE_REDONDEO);
const opArb = fc.constantFrom<OperacionFlotante>('sumar', 'restar', 'multiplicar', 'dividir');

const accionDeFlotanteArb: fc.Arbitrary<AccionDeFlotante> = fc.oneof(
  fc.constant<AccionDeFlotante>({ tipo: 'paso' }),
  fc.constant<AccionDeFlotante>({ tipo: 'completar' }),
  fc.constant<AccionDeFlotante>({ tipo: 'reiniciar' }),
  fc.constant<AccionDeFlotante>({ tipo: 'alternar-subnormales' }),
  fc.record({
    tipo: fc.constant<'alternar-bit'>('alternar-bit'),
    operando: operandoArb,
    posicion: fc.integer({ min: -1, max: 66 }),
  }),
  fc.record({
    tipo: fc.constant<'escribir-decimal'>('escribir-decimal'),
    operando: operandoArb,
    texto: fc.constantFrom('0.1', '-0', '1.5', '1e-40', '1e500', '+inf', '-inf', 'nan', '', 'no-numero'),
  }),
  fc.record({
    tipo: fc.constant<'cambiar-redondeo'>('cambiar-redondeo'),
    redondeo: redondeoArb,
  }),
  fc.record({
    tipo: fc.constant<'cambiar-formato'>('cambiar-formato'),
    formato: formatoArb,
  }),
  fc.record({
    tipo: fc.constant<'cambiar-operacion'>('cambiar-operacion'),
    operacion: opArb,
  }),
  fc.record({
    tipo: fc.constant<'vecino'>('vecino'),
    operando: operandoArb,
    direccion: fc.constantFrom<1 | -1>(1, -1),
  }),
);

probarAccionesDelLector(mesaDeComaFlotante, accionDeFlotanteArb);

describe('propiedades algebraicas de la aritmética IEEE 754 con BigInt', () => {
  test.prop([
    formatoArb,
    redondeoArb,
    fc.bigInt({ min: 0n, max: (1n << 64n) - 1n }),
    fc.bigInt({ min: 0n, max: (1n << 64n) - 1n }),
  ])(
    'la suma y la multiplicación IEEE 754 son conmutativas (salvo carga de NaN)',
    (idFmt, modo, brutoA, brutoB) => {
      const fmt = FORMATOS_FLOTANTE[idFmt];
      const s1 = sumarFlotantes(fmt, brutoA, brutoB, modo);
      const s2 = sumarFlotantes(fmt, brutoB, brutoA, modo);
      if (decodificarFlotante(fmt, s1).clase === 'nan') {
        expect(decodificarFlotante(fmt, s2).clase).toBe('nan');
      } else {
        expect(s1).toBe(s2);
      }

      const m1 = multiplicarFlotantes(fmt, brutoA, brutoB, modo);
      const m2 = multiplicarFlotantes(fmt, brutoB, brutoA, modo);
      if (decodificarFlotante(fmt, m1).clase === 'nan') {
        expect(decodificarFlotante(fmt, m2).clase).toBe('nan');
      } else {
        expect(m1).toBe(m2);
      }
    },
  );

  test.prop([
    formatoArb,
    fc.bigInt({ min: 0n, max: (1n << 64n) - 1n }),
    fc.bigInt({ min: 0n, max: (1n << 64n) - 1n }),
  ])(
    'el orden de dos positivos no NaN coincide con el orden de sus bits sin signo (Kahan)',
    (idFmt, brutoA, brutoB) => {
      const fmt = FORMATOS_FLOTANTE[idFmt];
      const maskPos = fmt.bitSigno - 1n;
      const a = brutoA & maskPos;
      const b = brutoB & maskPos;
      if (decodificarFlotante(fmt, a).clase === 'nan' || decodificarFlotante(fmt, b).clase === 'nan') return;
      const cmp = compararFlotantes(fmt, a, b);
      if (a < b) expect(cmp).toBe('menor');
      else if (a > b) expect(cmp).toBe('mayor');
      else expect(cmp).toBe('igual');
    },
  );

  test.prop([formatoArb, fc.bigInt({ min: 0n, max: (1n << 64n) - 1n })])(
    'avanzar al siguiente representable y retroceder devuelve el número original en todo finito interior',
    (idFmt, bruto) => {
      const fmt = FORMATOS_FLOTANTE[idFmt];
      const a = bruto & ((1n << BigInt(fmt.anchura)) - 1n);
      const dec = decodificarFlotante(fmt, a);
      if (dec.clase === 'nan' || dec.clase === 'infinito' || dec.clase === 'cero') return;
      const sig = siguienteRepresentable(fmt, a, 1);
      if (decodificarFlotante(fmt, sig).clase === 'infinito') return;
      const vuelta = siguienteRepresentable(fmt, sig, -1);
      expect(compararFlotantes(fmt, vuelta, a)).toBe('igual');
    },
  );
});
