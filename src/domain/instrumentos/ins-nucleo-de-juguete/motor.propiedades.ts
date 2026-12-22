import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelNucleo } from './instrumento.ts';
import { motor, terminado } from './motor.ts';
import type { Accion, Configuracion } from './motor.ts';
import type { Clase, Instruccion } from './programas.ts';

probarAccionesDelLector(mesaDelNucleo, fc.constant<Accion>({ tipo: 'ciclo' }));

const TARDA: Readonly<Record<Clase, number>> = { suma: 1, multiplicacion: 3, lectura: 9 };

/** Cada instrucción usa el resultado de algunas de las anteriores. */
const programas: fc.Arbitrary<readonly Instruccion[]> = fc
  .array(
    fc.record({
      clase: fc.constantFrom<Clase>('suma', 'multiplicacion', 'lectura'),
      atras: fc.array(fc.integer({ min: 1, max: 6 }), { maxLength: 2 }),
    }),
    { minLength: 1, maxLength: 24 },
  )
  .map((piezas) =>
    piezas.map(({ clase, atras }, lugar) => ({
      texto: clase,
      clase,
      usa: [...new Set(atras.map((salto) => lugar - salto))].filter((otra) => otra >= 0),
      tarda: TARDA[clase],
    })),
  );

const nucleos = fc.record({
  ancho: fc.integer({ min: 1, max: 6 }),
  ventana: fc.integer({ min: 1, max: 24 }),
  retiro: fc.integer({ min: 1, max: 8 }),
  unidades: fc.record({
    suma: fc.integer({ min: 1, max: 4 }),
    multiplicacion: fc.integer({ min: 1, max: 2 }),
    lectura: fc.integer({ min: 1, max: 3 }),
  }),
});

function ciclos(configuracion: Configuracion): number {
  let estado = motor.iniciar(configuracion);
  for (let i = 0; i < 5000 && motor.siguiente(estado) !== null; i++)
    estado = motor.reducir(estado, { tipo: 'ciclo' }).estado;
  expect(terminado(estado)).toBe(true);
  return estado.ciclo;
}

/** El camino más largo por las dependencias, que ningún núcleo puede acortar. */
function caminoCritico(programa: readonly Instruccion[]): number {
  const acaba: number[] = [];
  for (const { usa, tarda } of programa)
    acaba.push(tarda + Math.max(0, ...usa.map((otra) => acaba[otra] ?? 0)));
  return Math.max(0, ...acaba);
}

test.prop([programas, nucleos])(
  'cualquier programa acaba, y no antes de lo que permiten sus datos, la entrada y las unidades',
  (programa, nucleo) => {
    const tarda = ciclos({ programa, ...nucleo });
    expect(tarda).toBeGreaterThanOrEqual(caminoCritico(programa));
    expect(tarda).toBeGreaterThanOrEqual(programa.length / nucleo.ancho);
    for (const clase of ['suma', 'multiplicacion', 'lectura'] as const) {
      const cuantas = programa.filter((instruccion) => instruccion.clase === clase).length;
      expect(tarda).toBeGreaterThanOrEqual(cuantas / nucleo.unidades[clase]);
    }
  },
);

test.prop([programas])(
  'con sitio y unidades de sobra se tarda lo que dure el camino más largo',
  (programa) => {
    const sobra = programa.length;
    const tarda = ciclos({
      programa,
      ancho: sobra,
      ventana: sobra,
      retiro: sobra,
      unidades: { suma: sobra, multiplicacion: sobra, lectura: sobra },
    });
    expect(tarda).toBe(caminoCritico(programa) + 3);
  },
);

test.prop([programas, nucleos])('con una ventana de un sitio, de una en una', (programa, nucleo) => {
  const seguidas = programa.reduce((total, { tarda }) => total + tarda + 2, 0);
  expect(ciclos({ programa, ...nucleo, ventana: 1 })).toBe(seguidas + 1);
});
