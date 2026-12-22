import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeAnillo } from './mesa.ts';
import type { AccionDeAnillo } from './motor.ts';
import { SERVIDORES } from './reparto.ts';

const servidor = fc.constantFrom(...SERVIDORES);
const puntos = fc.oneof(fc.integer({ min: 1, max: 12 }), fc.constantFrom(0, -3, 201, 2.5, Number.NaN));

const acciones: fc.Arbitrary<AccionDeAnillo> = fc.oneof(
  fc.record({ tipo: fc.constant('entrar' as const), servidor, puntos }),
  fc.record({ tipo: fc.constant('retirar' as const), servidor }),
  fc.record({ tipo: fc.constant('caer' as const), servidor }),
  fc.constant({ tipo: 'seguir' } as const),
  fc.constant({ tipo: 'terminar' } as const),
);

probarAccionesDelLector(mesaDeAnillo, acciones, { historias: 60 });
