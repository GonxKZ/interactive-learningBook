import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { TipoDeAcceso } from '../comun/cache.ts';
import { mesaDeCache } from './mesa.ts';
import type { AccionDeMesaCache } from './motor.ts';

const accionesDelLector: fc.Arbitrary<AccionDeMesaCache> = fc.oneof(
  fc.constant<AccionDeMesaCache>({ tipo: 'ejecutar-siguiente' }),
  fc.constant<AccionDeMesaCache>({ tipo: 'vaciar-cache' }),
  fc.record({
    tipo: fc.constant<'acceder'>('acceder'),
    acceso: fc.record({
      tipo: fc.constantFrom<TipoDeAcceso>('lectura', 'escritura', 'modificacion'),
      direccion: fc.integer({ min: -16, max: 1024 }),
      bytes: fc.constantFrom(0, 1, 4, 8, 5000),
    }),
  }),
);

probarAccionesDelLector(mesaDeCache, accionesDelLector, { historias: 80 });
