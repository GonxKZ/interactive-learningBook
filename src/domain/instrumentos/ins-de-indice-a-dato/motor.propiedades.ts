import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLosIndices } from './instrumento.ts';
import { cuentaDe, motor, quienEscribe, rejillaDe, trozosDe } from './motor.ts';
import type { Configuracion, Par } from './motor.ts';

probarAccionesDelLector(mesaDeLosIndices, fc.constant({ tipo: 'entra' as const }), { historias: 20 });

const par = (hasta: number): fc.Arbitrary<Par> =>
  fc.tuple(fc.integer({ min: 1, max: hasta }), fc.integer({ min: 1, max: hasta }));
const configuracion = fc.record<Configuracion>({
  datos: par(20),
  bloque: par(9),
  redondea: fc.boolean(),
  casilla: fc.constant(null),
  semilla: fc.nat(),
});

/** Los sitios de la memoria que se han escrito al acabar, con repetidos si los hubiera. */
function escritos(cual: Configuracion): readonly number[] {
  const { orden } = motor.iniciar(cual);
  return orden
    .flatMap((numero) => trozosDe(numero, cual))
    .flatMap(([desde, hasta]) => Array.from({ length: hasta - desde + 1 }, (_, i) => desde + i))
    .toSorted((uno, otro) => uno - otro);
}

test.prop([configuracion], { numRuns: casos(200) })(
  'redondeando, cada casilla la escribe un hilo y solo uno',
  (cual) => {
    const casillas = cual.datos[0] * cual.datos[1];
    expect(escritos({ ...cual, redondea: true })).toEqual(Array.from({ length: casillas }, (_, i) => i));
  },
);

test.prop([configuracion], { numRuns: casos(200) })(
  'sin redondear no sobra ningún hilo, y lo que falta es lo que no cabe en bloques enteros',
  (cual) => {
    const suya = { ...cual, redondea: false };
    const [ancho, alto] = rejillaDe(suya);
    const enteras = ancho * cual.bloque[0] * alto * cual.bloque[1];
    const estado = motor.iniciar(suya);
    expect(cuentaDe({ ...estado, hechos: estado.orden.length })).toEqual({ escritas: enteras, sobran: 0 });
    expect(new Set(escritos(suya)).size).toBe(enteras);
  },
);

test.prop([configuracion, fc.nat(), fc.nat()], { numRuns: casos(200) })(
  'con el bloque y el hilo se vuelve a la misma casilla, y con el sitio también',
  (cual, x, y) => {
    const casilla: Par = [x % cual.datos[0], y % cual.datos[1]];
    const { bloque, hilo, sitio } = quienEscribe(casilla, cual);
    expect([0, 1].map((eje) => (bloque[eje] ?? 0) * (cual.bloque[eje] ?? 0) + (hilo[eje] ?? 0))).toEqual([
      ...casilla,
    ]);
    expect([sitio % cual.datos[0], Math.floor(sitio / cual.datos[0])]).toEqual([...casilla]);
  },
);
