import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDePasoAPaso } from './instrumento.ts';

// Todos los estados de sus escenas los recorre ya `mesas.propiedades.ts`. Aquí basta con unas pocas historias.
probarAccionesDelLector(
  mesaDePasoAPaso,
  fc.oneof(
    fc.constant({ tipo: 'ejecutar' } as const),
    fc.record({
      tipo: fc.constant('poner' as const),
      registro: fc.constantFrom('rax', 'rdi', 'rsi', 'rsp', 'r9', 'no-existe'),
      valor: fc.constantFrom('0', '-1', '0x401000', '9223372036854775808', 'v', 'siete'),
    }),
  ),
  { historias: 25 },
);
