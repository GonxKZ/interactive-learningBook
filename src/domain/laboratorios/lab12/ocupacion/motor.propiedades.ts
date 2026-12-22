import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeOcupacion } from './mesa.ts';
import type { AccionDeOcupacion } from './motor.ts';
import { PROGRAMAS } from './programa.ts';

const acciones: fc.Arbitrary<AccionDeOcupacion> = fc.oneof(
  fc
    .constantFrom(...PROGRAMAS, { nombre: 'tesela' as const, tamano: 5, tope: null })
    .map((programa) => ({ tipo: 'poner' as const, programa })),
  fc
    .oneof(fc.integer({ min: -1, max: 260 }), fc.constantFrom(40, 41))
    .map((registros) => ({ tipo: 'registros' as const, registros })),
  fc.integer({ min: 0, max: 13 }).map((bloques) => ({ tipo: 'mandar' as const, bloques })),
  fc
    .constantFrom('un-ciclo' as const, 'un-bloque' as const, 'el-final' as const)
    .map((hasta) => ({ tipo: 'seguir' as const, hasta })),
);

probarAccionesDelLector(mesaDeOcupacion, acciones, { historias: 20 });
