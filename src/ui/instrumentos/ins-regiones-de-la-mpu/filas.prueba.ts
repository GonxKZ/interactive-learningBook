import { fc, test as propiedad } from '@fast-check/vitest';
import { expect, test } from 'vitest';
import {
  FIN_DE_SRAM,
  principioDeLosPuntos,
  SRAM,
} from '#dominio/instrumentos/ins-regiones-de-la-mpu/programa.ts';
import { conocidos, contorno, escritos, filasDe, sitioDe } from './filas.ts';

const DEL_CAPITULO = 0x20002000;
const unaPila = fc.integer({ min: (SRAM + 8) / 8, max: FIN_DE_SRAM / 8 }).map((octavos) => octavos * 8);

/** Lo que cubre un dibujo hecho de rectángulos `M{x} {y}h{ancho}v{alto}h-{ancho}z`, en casillas. */
function casillas(dibujo: string): ReadonlySet<string> {
  const cubiertas = new Set<string>();
  for (const [, x, y, ancho, alto] of dibujo.matchAll(/M(\d+) (\d+)h(\d+)v(\d+)h-\d+z/gu)) {
    for (let fila = Number(y); fila < Number(y) + Number(alto); fila++) {
      for (let columna = Number(x); columna < Number(x) + Number(ancho); columna++) {
        cubiertas.add(`${columna} ${fila}`);
      }
    }
  }
  return cubiertas;
}

test('en el capítulo, la pantalla empieza una fila y la SRAM, a media fila', () => {
  const filas = filasDe(DEL_CAPITULO);
  expect(sitioDe(filas, principioDeLosPuntos(DEL_CAPITULO)).columna).toBe(0);
  expect(sitioDe(filas, SRAM).columna).toBe(72);
  // 24 bytes sueltos, las 21 filas de la caja, las 64 de la pantalla y la de los dos registros.
  expect(filas.cuantas).toBe(87);
});

propiedad.prop([unaPila])('la pantalla siempre empieza en la columna 0, y todo cabe en las filas', (pila) => {
  const filas = filasDe(pila);
  const puntos = principioDeLosPuntos(pila);
  expect(sitioDe(filas, puntos)).toMatchObject({ columna: 0 });
  // Lo más bajo queda en la última fila, y lo más alto, en la primera.
  expect(sitioDe(filas, Math.min(SRAM, puntos)).fila).toBe(filas.cuantas - 1);
  expect(sitioDe(filas, FIN_DE_SRAM - 1).fila).toBe(0);
});

propiedad.prop([unaPila, fc.integer({ min: SRAM, max: FIN_DE_SRAM - 1 })])(
  'las direcciones crecen hacia la derecha y hacia arriba',
  (pila, direccion) => {
    const filas = filasDe(pila);
    const [una, siguiente] = [sitioDe(filas, direccion), sitioDe(filas, direccion + 1)];
    if (una.columna < 95) expect(siguiente).toEqual({ fila: una.fila, columna: una.columna + 1 });
    else expect(siguiente).toEqual({ fila: una.fila - 1, columna: 0 });
  },
);

test('el contorno de un trozo que cabe en una fila es un rectángulo', () => {
  const filas = filasDe(DEL_CAPITULO);
  const abajo = filas.cuantas - 1;
  expect(contorno(filas, { desde: SRAM, cuantos: 8 })).toBe(`M72 ${abajo + 1}H80V${abajo}H72Z`);
});

test('el contorno de un trozo de varias filas empieza y acaba a media fila', () => {
  const filas = filasDe(DEL_CAPITULO);
  // La caja son los 24 bytes de abajo, 21 filas enteras y ocho bytes de la primera de la pantalla.
  expect(contorno(filas, { desde: SRAM, cuantos: 2048 })).toBe('M72 87H96V65H8V64H0V86H72Z');
});

test('solo se pintan los bytes que se saben, y con tinta, los que no son cero', () => {
  const filas = filasDe(DEL_CAPITULO);
  const sram = `${'01000000ffffffff'}${'··'.repeat(8184)}`;
  expect(casillas(conocidos(filas, sram))).toEqual(
    new Set([72, 73, 74, 75, 76, 77, 78, 79].map((columna) => `${columna} 86`)),
  );
  expect(casillas(escritos(filas, sram))).toEqual(
    new Set([72, 76, 77, 78, 79].map((columna) => `${columna} 86`)),
  );
});
