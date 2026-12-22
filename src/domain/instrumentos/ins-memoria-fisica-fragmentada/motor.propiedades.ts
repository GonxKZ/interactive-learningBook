import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaMemoriaFragmentada } from './instrumento.ts';
import type { Accion } from './motor.ts';

const region = fc.integer({ min: -1, max: 3 });
const pagina = fc.integer({ min: -1, max: 16 });

const accion: fc.Arbitrary<Accion> = fc.oneof(
  fc.record({ tipo: fc.constant('tocar' as const), region, pagina }),
  fc.record({ tipo: fc.constant('soltar' as const), region, pagina }),
  fc.record({ tipo: fc.constant('juntar' as const), region }),
  fc.record({ tipo: fc.constant('mover' as const) }),
  fc.record({
    tipo: fc.constant('colocar' as const),
    marco: fc.integer({ min: -1, max: 96 }),
    que: fc.constantFrom('otro' as const, 'sistema' as const, 'nada' as const),
  }),
  fc.record({ tipo: fc.constant('cerrar-otro' as const) }),
  fc.record({
    tipo: fc.constant('elegir' as const),
    politica: fc.constantFrom('pequenas' as const, 'enorme-al-tocar' as const, 'reservar' as const),
    compacta: fc.boolean(),
  }),
);

probarAccionesDelLector(mesaDeLaMemoriaFragmentada, accion);
