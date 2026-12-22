import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeTeselas } from './mesa.ts';
import { LADOS_DE_TESELA, POSICIONES, SITIOS, SITIOS_GRANDES } from './montaje.ts';
import type { AccionDeTeselas, Cambio } from './montaje.ts';
import { ORDENES } from './programa.ts';

const cambios: fc.Arbitrary<Cambio> = fc.oneof(
  fc.constantFrom(...ORDENES).map((a) => ({ mando: 'orden' as const, a })),
  fc.constantFrom('guardada' as const, 'por-teselas' as const).map((a) => ({ mando: 'manera' as const, a })),
  fc.constantFrom(...LADOS_DE_TESELA, 0, 5, -1).map((a) => ({ mando: 'tesela' as const, a })),
  fc.constantFrom(0, ...LADOS_DE_TESELA).map((a) => ({ mando: 'grande' as const, a })),
  fc.constantFrom(...POSICIONES, 7).map((a) => ({ mando: 'posiciones' as const, a })),
  fc.constantFrom(...SITIOS, 0, 26).map((a) => ({ mando: 'sitio' as const, a })),
  fc.constantFrom(...SITIOS_GRANDES, 26).map((a) => ({ mando: 'sitio-grande' as const, a })),
);

const acciones: fc.Arbitrary<AccionDeTeselas> = fc.oneof(
  fc.integer({ min: -1, max: 9 }).map((bucle) => ({ tipo: 'avanzar' as const, bucle })),
  cambios.map((cambio) => ({ tipo: 'cambiar' as const, cambio })),
);

probarAccionesDelLector(mesaDeTeselas, acciones, { historias: 20 });
