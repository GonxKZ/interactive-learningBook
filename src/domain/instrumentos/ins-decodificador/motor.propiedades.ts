import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelDecodificador } from './instrumento.ts';

// Todos los estados de sus escenas los recorre ya `mesas.propiedades.ts`. Aquí basta con unas pocas historias.
probarAccionesDelLector(
  mesaDelDecodificador,
  fc.oneof(
    fc.constant({ tipo: 'leer' } as const),
    fc.record({ tipo: fc.constant('empezar-en' as const), lugar: fc.integer({ min: -1, max: 40 }) }),
    fc.record({
      tipo: fc.constant('cambiar-isa' as const),
      isa: fc.constantFrom('x86-64' as const, 'aarch64' as const, 'riscv64' as const),
    }),
  ),
  { historias: 25 },
);
