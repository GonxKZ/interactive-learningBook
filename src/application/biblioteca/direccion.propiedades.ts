import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { escribirDireccion, leerDireccion } from './direccion.ts';
import { FACETAS, normalizar, ORDENES } from './filtro.ts';
import type { Filtro, Universo } from './filtro.ts';

const universo: Universo = {
  opciones: {
    carpeta: ['00', '01', '12', '16', '17'],
    tipo: ['libro', 'articulo', 'especificacion', 'curso', 'comercial'],
    nivel: ['introductorio', 'intermedio', 'avanzado', 'consulta'],
    acceso: ['obra-abierta', 'propuesta', 'referencia-comercial'],
    licencia: ['mit', 'cc-by', 'gpl'],
    tema: ['concurrency-and-memory-models', 'gpu-cuda-simt-and-ai-kernels'],
    ruta: ['1', '2', '10'],
    capitulo: ['cache', 'tlb'],
  },
  anios: { desde: 1936, hasta: 2026 },
};

/** Algunas opciones que existen, otras que no, repetidas y en cualquier orden. */
const elegidas = (opciones: readonly string[]) =>
  fc.array(fc.oneof(fc.constantFrom(...opciones), fc.constantFrom('', 'otra', 'a,b', '%')), { maxLength: 6 });

/** Texto con todo lo que se le puede atragantar a una dirección. */
const texto = fc.oneof(
  fc.string({ unit: 'binary', maxLength: 30 }),
  fc
    .array(
      fc.constantFrom('c++', ' ', '  ', '&', '=', '?', '#', '%', '%20', '+', 'ñ', '𝔸', '\uD800', 'á', ','),
      {
        maxLength: 12,
      },
    )
    .map((trozos) => trozos.join('')),
  fc.string({ unit: 'grapheme', minLength: 190, maxLength: 260 }),
);

const filtro: fc.Arbitrary<Filtro> = fc.record({
  texto,
  selecciones: fc.record({
    carpeta: elegidas(universo.opciones.carpeta),
    tipo: elegidas(universo.opciones.tipo),
    nivel: elegidas(universo.opciones.nivel),
    acceso: elegidas(universo.opciones.acceso),
    licencia: elegidas(universo.opciones.licencia),
    tema: elegidas(universo.opciones.tema),
    ruta: elegidas(universo.opciones.ruta),
    capitulo: elegidas(universo.opciones.capitulo),
  }),
  anios: fc.option(
    fc.record({ desde: fc.integer({ min: 1800, max: 2200 }), hasta: fc.integer({ min: 1800, max: 2200 }) }),
  ),
  orden: fc.constantFrom(...ORDENES),
});

/** Direcciones escritas a mano, pegadas de cualquier sitio o manipuladas. */
const busqueda = fc.oneof(
  fc.string({ unit: 'binary', maxLength: 80 }),
  fc
    .array(
      fc.tuple(
        fc.constantFrom('q', 'desde', 'hasta', 'orden', 'otro', '', ...FACETAS),
        fc.constantFrom(
          '',
          '1970',
          '2100',
          'x',
          '%E0%A4%A',
          '%',
          '+',
          'mit,cc-by',
          '12,01,zz',
          'titulo',
          'lectura',
        ),
      ),
      { maxLength: 8 },
    )
    .map((pares) => `?${pares.map(([nombre, valor]) => `${nombre}=${valor}`).join('&')}`),
);

describe('leyes de la dirección', () => {
  test.prop([filtro])('leer lo escrito devuelve el mismo filtro, ya normalizado', (cualquiera) => {
    const normal = normalizar(cualquiera, universo);
    expect(leerDireccion(escribirDireccion(normal), universo)).toEqual(normal);
  });

  test.prop([filtro])('dos filtros con la misma forma normal se escriben igual', (cualquiera) => {
    expect(escribirDireccion(normalizar(cualquiera, universo))).toBe(
      escribirDireccion(normalizar(normalizar(cualquiera, universo), universo)),
    );
  });

  test.prop([busqueda])('cualquier dirección se lee sin fallar y da un filtro normal', (cualquiera) => {
    const leido = leerDireccion(cualquiera, universo);
    expect(normalizar(leido, universo)).toEqual(leido);
  });

  test.prop([busqueda])('volver a escribir lo leído ya no cambia nada', (cualquiera) => {
    const escrita = escribirDireccion(leerDireccion(cualquiera, universo));
    expect(escribirDireccion(leerDireccion(escrita, universo))).toBe(escrita);
  });
});
