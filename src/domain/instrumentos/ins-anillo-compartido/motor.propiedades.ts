import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelAnillo } from './instrumento.ts';
import { cuantasHay, estaEntera, motor } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.record({
    tipo: fc.constant('escribir' as const),
    que: fc.constantFrom('operacion' as const, 'descriptor' as const, 'cola' as const),
  }),
  fc.constant<Accion>({ tipo: 'recoger' }),
);

probarAccionesDelLector(mesaDelAnillo, accion, { historias: 40 });

const seguidas = (inicial: Estado, acciones: readonly Accion[]): Estado =>
  acciones.reduce((estado, una) => motor.reducir(estado, una).estado, inicial);

test.prop([fc.nat(2 ** 32 - 1), fc.array(accion, { maxLength: 120 })])(
  'con barrera el núcleo recoge en orden y enteras, empiecen donde empiecen los contadores',
  (empiezan, acciones) => {
    const estado = seguidas(motor.iniciar({ empiezan, barrera: true }), acciones);
    expect(estado.recogidas.every(estaEntera)).toBe(true);
    expect(estado.recogidas.map(({ numero }) => numero)).toEqual(
      estado.recogidas.map((_, lugar) => (empiezan + lugar) % 2 ** 32),
    );
    expect(cuantasHay(estado)).toBeLessThanOrEqual(8);
  },
);
