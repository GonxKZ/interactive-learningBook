import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeCoherencia } from './mesa.ts';
import type { AccionDeCoherencia, TipoDeOperacion } from './motor.ts';

const accionesDelLector: fc.Arbitrary<AccionDeCoherencia> = fc.oneof(
  fc.constant<AccionDeCoherencia>({ tipo: 'ejecutar-guion' }),
  fc.record({
    tipo: fc.constant<'operar'>('operar'),
    nucleo: fc.integer({ min: -1, max: 4 }),
    operacion: fc.constantFrom<TipoDeOperacion>('leer', 'escribir', 'incrementar', 'expulsar'),
    linea: fc.integer({ min: -1, max: 2 }),
    palabra: fc.integer({ min: -1, max: 2 }),
    valor: fc.integer({ min: 0, max: 9 }),
  }),
);

probarAccionesDelLector(mesaDeCoherencia, accionesDelLector, { historias: 80 });
