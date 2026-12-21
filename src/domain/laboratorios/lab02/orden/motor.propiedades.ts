import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeOrden } from './mesa.ts';
import type { AccionDeOrden } from './motor.ts';

const accionesDelLector: fc.Arbitrary<AccionDeOrden> = fc.record({
  tipo: fc.constantFrom<'ejecutar' | 'vaciar'>('ejecutar', 'vaciar'),
  hilo: fc.integer({ min: -1, max: 4 }),
});

probarAccionesDelLector(mesaDeOrden, accionesDelLector, { historias: 80 });
