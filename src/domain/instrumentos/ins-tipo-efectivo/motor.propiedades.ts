import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelTipoEfectivo } from './instrumento.ts';
import { VISTAS } from './memoria.ts';

const vistas = fc.constantFrom(...VISTAS);
const valores = fc.oneof(fc.integer(), fc.float({ noNaN: true, noDefaultInfinity: true }));

probarAccionesDelLector(
  mesaDelTipoEfectivo,
  fc.oneof(
    fc.record({ clase: fc.constant('escribir' as const), como: vistas, valor: valores }),
    fc.record({ clase: fc.constant('leer' as const), como: vistas }),
    fc.record({ clase: fc.constant('copiar' as const), desde: vistas, valor: valores }),
  ),
);
