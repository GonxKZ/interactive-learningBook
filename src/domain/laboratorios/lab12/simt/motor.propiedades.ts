import { fc } from '@fast-check/vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { KERNELS } from './kernels.ts';
import { mesaDeSimt } from './mesa.ts';
import { DATOS } from './motor.ts';
import type { AccionDeSimt, Encargo } from './motor.ts';

const MAL_ESCRITOS = ['', '__global__ void f() { int x; }', 'esto no es un kernel'];

/** Kernels que se paran a medias, que no hacen nada o que no acaban nunca. */
const RAROS = [
  '__global__ void nada(int *a) { }',
  '__global__ void siempre(int *a) { for (;;) { } }',
  '__global__ void cuenta(int *a) { for (;;) { a[0]++; } }',
  '__global__ void fuera(int *a) { a[threadIdx.x * 9] = 1; }',
  '__global__ void media(int *a) { if (threadIdx.x % 3) __syncthreads(); a[0] = 1; }',
  '__global__ void entre(int *a, int n) { a[threadIdx.x] = n / threadIdx.x; }',
];

/** Un kernel de la mesa con un trozo cambiado por otra cosa, como cuando se está escribiendo. */
const aMedioEscribir = fc
  .tuple(fc.constantFrom(...Object.values(KERNELS)), fc.nat(), fc.nat(6), fc.string({ maxLength: 4 }))
  .map(([fuente, sitio, quitados, puesto]) => {
    const desde = sitio % fuente.length;
    return fuente.slice(0, desde) + puesto + fuente.slice(desde + quitados);
  });

const encargo: fc.Arbitrary<Encargo> = fc.record({
  fuente: fc.oneof(
    { weight: 3, arbitrary: fc.constantFrom(...Object.values(KERNELS), ...RAROS, ...MAL_ESCRITOS) },
    { weight: 2, arbitrary: aMedioEscribir },
    fc.string(),
  ),
  hilosPorBloque: fc.integer({ min: 0, max: 65 }),
  bloques: fc.integer({ min: 0, max: 5 }),
  sms: fc.integer({ min: 0, max: 3 }),
  planificacion: fc.constantFrom('pila', 'por-hilo'),
  latencia: fc.integer({ min: -1, max: 101 }),
  datos: fc.constantFrom(...DATOS),
});

const accion: fc.Arbitrary<AccionDeSimt> = fc.oneof(
  { weight: 4, arbitrary: fc.record({ tipo: fc.constant('emitir'), warp: fc.integer({ min: -1, max: 8 }) }) },
  fc.constantFrom<AccionDeSimt>({ tipo: 'terminar' }, { tipo: 'repetir' }),
  fc.record({ tipo: fc.constant('ejecutar'), encargo }),
);

probarAccionesDelLector(mesaDeSimt, accion);
