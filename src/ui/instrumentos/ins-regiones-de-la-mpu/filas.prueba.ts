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

test('dos bytes seguidos que caen en filas distintas son dos casillas, sin raya entre ellas', () => {
  const filas = filasDe(DEL_CAPITULO);
  // El último punto de la fila 31 de la pantalla y el primero de la 32.
  expect(contorno(filas, { desde: 0x200013f7, cuantos: 2 })).toBe('M95 34H96V33H95ZM0 33H1V32H0Z');
});

/** Cada lado de casilla por el que pasa un borde, y la superficie que encierra. */
function recorrer(dibujo: string): { readonly lados: readonly string[]; readonly superficie: number } {
  const lados: string[] = [];
  let superficie = 0;
  for (const [, x, y, resto = ''] of dibujo.matchAll(/M(\d+) (\d+)([^M]*)Z/gu)) {
    const inicio = { x: Number(x), y: Number(y) };
    let aqui = inicio;
    const ir = (a: typeof inicio): void => {
      superficie += aqui.x * a.y - a.x * aqui.y;
      while (aqui.x !== a.x || aqui.y !== a.y) {
        const alli = { x: aqui.x + Math.sign(a.x - aqui.x), y: aqui.y + Math.sign(a.y - aqui.y) };
        lados.push(
          [aqui, alli]
            .map((punto) => `${punto.x} ${punto.y}`)
            .toSorted()
            .join(' - '),
        );
        aqui = alli;
      }
    };
    for (const [, hacia, cuanto] of resto.matchAll(/([HV])(\d+)/gu)) {
      ir(hacia === 'H' ? { ...aqui, x: Number(cuanto) } : { ...aqui, y: Number(cuanto) });
    }
    ir(inicio);
  }
  return { lados, superficie: Math.abs(superficie) / 2 };
}

propiedad.prop([unaPila, fc.nat(8191), fc.integer({ min: 1, max: 8192 })])(
  'el borde encierra tantas casillas como bytes hay, y no pasa dos veces por el mismo sitio',
  (pila, salto, cuantos) => {
    const desde = SRAM + salto;
    fc.pre(desde + cuantos <= FIN_DE_SRAM);
    const { lados, superficie } = recorrer(contorno(filasDe(pila), { desde, cuantos }));
    expect(superficie).toBe(cuantos);
    expect(new Set(lados).size).toBe(lados.length);
  },
);

test('solo se pintan los bytes que se saben, y con tinta, los que no son cero', () => {
  const filas = filasDe(DEL_CAPITULO);
  const sram = `01000000ffffffff${'··'.repeat(8184)}`;
  expect(casillas(conocidos(filas, sram))).toEqual(
    new Set([72, 73, 74, 75, 76, 77, 78, 79].map((columna) => `${columna} 86`)),
  );
  expect(casillas(escritos(filas, sram))).toEqual(
    new Set([72, 76, 77, 78, 79].map((columna) => `${columna} 86`)),
  );
});
