import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Operacion } from './comun.ts';
import type { AccionDeAlmacen } from './estado.ts';
import { mesaDeAlmacen } from './mesa.ts';

const clave = fc.oneof(fc.integer({ min: 0, max: 70 }), fc.constantFrom(-1, 2.5, 10_000, Number.NaN));
const operacion: fc.Arbitrary<Operacion> = fc.oneof(
  fc.record({ tipo: fc.constantFrom('pon', 'borra', 'lee'), clave }),
  fc.record({ tipo: fc.constant('recorre' as const), clave, hasta: clave }),
);

const acciones: fc.Arbitrary<AccionDeAlmacen> = fc.oneof(
  fc.constant({ tipo: 'seguir' } as const),
  fc.record({ tipo: fc.constant('pedir' as const), operacion }),
  fc.record({ tipo: fc.constant('cortar-la-luz' as const), aMedias: fc.boolean() }),
  fc.record({ tipo: fc.constant('escribir-pagina' as const), pagina: fc.integer({ min: 0, max: 12 }) }),
  fc.constantFrom<AccionDeAlmacen>({ tipo: 'encender' }, { tipo: 'poner-al-dia' }),
);

probarAccionesDelLector(mesaDeAlmacen, acciones, { historias: 60 });
