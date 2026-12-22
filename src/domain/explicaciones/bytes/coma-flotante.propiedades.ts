import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { corto, decodificar, exacto, redondear, vecino } from './coma-flotante.ts';
import { leerDecimal } from './decimal.ts';
import { FLOTANTES } from './formatos.ts';
import type { TipoFlotante } from './formatos.ts';

const tipo = fc.constantFrom<TipoFlotante>('float16', 'bfloat16', 'float32', 'float64');
const bitsDe = (uno: TipoFlotante) => 1 + FLOTANTES[uno].exponente + FLOTANTES[uno].fraccion;
const conPatron = tipo.chain((uno) =>
  fc.record({ uno: fc.constant(uno), patron: fc.bigInt({ min: 0n, max: (1n << BigInt(bitsDe(uno))) - 1n }) }),
);
const finito = conPatron.filter(({ uno, patron }) =>
  ['cero', 'subnormal', 'normal'].includes(decodificar(patron, FLOTANTES[uno]).clase),
);

const vista = new DataView(new ArrayBuffer(8));
/** Lo que hace la máquina que ejecuta la prueba al guardar un `number` en ese formato. */
const DE_LA_MAQUINA: Partial<Record<TipoFlotante, (valor: number) => bigint>> = {
  float16: (valor) => {
    vista.setFloat16(0, valor);
    return BigInt(vista.getUint16(0));
  },
  float32: (valor) => {
    vista.setFloat32(0, valor);
    return BigInt(vista.getUint32(0));
  },
  float64: (valor) => {
    vista.setFloat64(0, valor);
    return vista.getBigUint64(0);
  },
};

/** Todas las cifras decimales de un `number`, que son finitas. */
function todasLasCifras(valor: number): string {
  vista.setFloat64(0, valor);
  const { negativo, mantisa, exponente } = decodificar(vista.getBigUint64(0), FLOTANTES.float64);
  return `${negativo ? '-' : ''}${exacto(mantisa, exponente, 2000)}`;
}

const redondeado = (escrito: string, uno: TipoFlotante) => {
  const decimal = leerDecimal(escrito);
  if (decimal === null) throw new Error(escrito);
  return redondear(decimal, FLOTANTES[uno]);
};

describe('coma flotante', () => {
  test.prop(
    [fc.double({ noNaN: true, noDefaultInfinity: true }), fc.constantFrom('float16', 'float32', 'float64')],
    {
      numRuns: casos(1000),
    },
  )('redondea como el procesador', (valor, uno) => {
    expect(redondeado(todasLasCifras(valor), uno)).toBe(DE_LA_MAQUINA[uno]?.(valor));
  });

  test.prop([finito], { numRuns: casos(1000) })(
    'las cifras exactas y las justas vuelven al mismo patrón',
    ({ uno, patron }) => {
      const { negativo, mantisa, exponente } = decodificar(patron, FLOTANTES[uno]);
      const signo = negativo ? '-' : '';
      expect(redondeado(signo + exacto(mantisa, exponente, 2000), uno)).toBe(patron);
      expect(redondeado(corto(patron, FLOTANTES[uno]), uno)).toBe(patron);
    },
  );

  test.prop([finito])('el siguiente es mayor, y el anterior del siguiente es el mismo', ({ uno, patron }) => {
    const formato = FLOTANTES[uno];
    const siguiente = vecino(patron, formato, 1);
    fc.pre(siguiente !== null);
    expect(Number(corto(siguiente, formato))).toBeGreaterThan(Number(corto(patron, formato)));
    const vuelta = vecino(siguiente, formato, -1);
    expect(vuelta === null ? null : Number(corto(vuelta, formato))).toBe(Number(corto(patron, formato)));
  });
});
