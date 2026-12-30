import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelVarint } from './instrumento.ts';
import { cuantosBytes, motor, queEra, queSeManda } from './motor.ts';
import type { Accion, Como } from './motor.ts';

probarAccionesDelLector(mesaDelVarint, fc.record<Accion>({ tipo: fc.constantFrom('cortar', 'leer') }), {
  historias: 30,
});

const con32: fc.Arbitrary<bigint> = fc.bigInt({ min: -(2n ** 31n), max: 2n ** 31n - 1n });

test.prop([con32, fc.constantFrom<Como[]>('int32', 'sint32')])(
  'lo que se manda se deshace',
  (numero, como) => {
    expect(queEra(queSeManda(numero, como), como)).toBe(numero);
  },
);

test.prop([con32])(
  'con ZigZag nunca hacen falta más de cinco bytes, y sin él, diez si es negativo',
  (numero) => {
    const bytesCon = (como: Como): number => cuantosBytes(motor.iniciar({ numero: numero.toString(), como }));
    expect(bytesCon('sint32')).toBeLessThanOrEqual(5);
    if (numero < 0n) expect(bytesCon('int32')).toBe(10);
  },
);
