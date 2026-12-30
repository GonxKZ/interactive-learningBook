import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Ancho, Lectura } from './lecturas.ts';
import { mesaDeAccesos } from './mesa.ts';
import type { AccionDeAccesos } from './motor.ts';

const lectura: fc.Arbitrary<Lectura> = fc.oneof(
  fc.record({
    tipo: fc.constant('paso'),
    paso: fc.integer({ min: -1, max: 66 }),
    bytes: fc.constantFrom<Ancho>(4, 8, 16),
    desplazamiento: fc.integer({ min: -1, max: 33 }).map((palabras) => 4 * palabras),
  }),
  fc.record({
    tipo: fc.constant('particulas'),
    disposicion: fc.constantFrom('structs', 'vectores'),
    campos: fc.integer({ min: 0, max: 9 }),
  }),
  fc.record({ tipo: fc.constant('azar'), kibibytes: fc.integer({ min: 0, max: 65 }) }),
);

const accion: fc.Arbitrary<AccionDeAccesos> = fc.oneof(
  fc.constantFrom<AccionDeAccesos>(
    { tipo: 'mirar-linea' },
    { tipo: 'traer-sector' },
    { tipo: 'lanzar' },
    { tipo: 'terminar' },
    { tipo: 'repetir' },
  ),
  fc.record({ tipo: fc.constant('leer'), lectura, warps: fc.integer({ min: 0, max: 5 }) }),
  fc.record({
    tipo: fc.constant('pintar'),
    carril: fc.integer({ min: -1, max: 33 }),
    direccion: fc.oneof(
      fc.integer({ min: -1, max: 300 }).map((palabras) => 4 * palabras),
      fc.integer({ min: 0, max: 200_000 }),
    ),
  }),
);

probarAccionesDelLector(mesaDeAccesos, accion, {
  guardadas: [
    {
      // El warp ya tiene su primer campo, y lee de golpe los otros siete: acaba otra vez con los 32 datos.
      en: 'escena «la-struct-entera», historia «Un vector por campo»',
      decisiones: [
        ...Array.from({ length: 5 }, () => ({ tipo: 'piloto' }) as const),
        { tipo: 'propia', accion: { tipo: 'terminar' } },
      ],
    },
  ],
});
