import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '../../../../application/laboratorio/_pruebas/arnes.ts';
import { PROGRAMAS } from './disposicion.ts';
import type { Accion } from './estado.ts';
import { mesaDeArquitecturas } from './mesa.ts';

const acciones: fc.Arbitrary<Accion> = fc.oneof(
  fc.constantFrom<Accion>(
    { tipo: 'fotograma' },
    { tipo: 'visita' },
    { tipo: 'duplicar' },
    { tipo: 'reducir' },
  ),
  fc.constantFrom(...PROGRAMAS).map((programa): Accion => ({ tipo: 'mirar', programa })),
);

probarAccionesDelLector(mesaDeArquitecturas, acciones, { historias: 40 });
