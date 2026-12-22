import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeTecho } from './mesa.ts';
import type { AccionDeTecho, Cambio } from './motor.ts';
import { CUENTAS, NOMBRES, TESELAS } from './programa.ts';

const cambios: fc.Arbitrary<Cambio> = fc.oneof(
  fc.constantFrom(...NOMBRES).map((a) => ({ mando: 'nombre' as const, a })),
  fc.constantFrom(...CUENTAS, 0, 3, -1, 1.5).map((a) => ({ mando: 'cuentas' as const, a })),
  fc.constantFrom(...TESELAS, 0, 48).map((a) => ({ mando: 'tesela' as const, a })),
  fc.constantFrom('suma' as const, 'fma' as const).map((a) => ({ mando: 'operacion' as const, a })),
  fc.constantFrom('float' as const, 'double' as const).map((a) => ({ mando: 'precision' as const, a })),
  fc
    .constantFrom('l1' as const, 'l2' as const, 'memoria' as const)
    .map((a) => ({ mando: 'sitio' as const, a })),
  fc
    .constantFrom('disperso' as const, 'filas' as const, 'cuadro' as const)
    .map((a) => ({ mando: 'orden' as const, a })),
);

const acciones: fc.Arbitrary<AccionDeTecho> = fc.oneof(
  fc.constant({ tipo: 'correr' } as const),
  cambios.map((cambio) => ({ tipo: 'cambiar' as const, cambio })),
);

probarAccionesDelLector(mesaDeTecho, acciones, { historias: 30 });
