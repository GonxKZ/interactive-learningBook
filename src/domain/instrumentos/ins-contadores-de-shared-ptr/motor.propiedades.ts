import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Accion } from './estado.ts';
import { mesaDeContadores } from './instrumento.ts';

const puntero = fc.constantFrom('p', 'q', 'w', 'a', 'b', 'a-otro', 'b-otro', 'nadie');
const nodo = fc.constantFrom('textura', 'a', 'b');

probarAccionesDelLector(
  mesaDeContadores,
  fc.oneof(
    puntero.map((cual): Accion => ({ tipo: 'soltar', cual })),
    fc.tuple(puntero, puntero).map(([desde, a]): Accion => ({ tipo: 'copiar', desde, a })),
    fc.tuple(puntero, puntero).map(([con, a]): Accion => ({ tipo: 'preguntar', con, a })),
    nodo.map((cual): Accion => ({ tipo: 'destruir', cual })),
    nodo.map((cual): Accion => ({ tipo: 'devolver', cual })),
  ),
);
