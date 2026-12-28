import { expect, test } from 'vitest';
import { PAGINAS, WIKI } from '#dominio/instrumentos/ins-recorridos/wiki.ts';
import { FLECHAS, HOJA, LA_PILA, PAPEL, SITIOS } from './mapa.ts';

test('hay una flecha por cada enlace, y ninguna de más', () => {
  const enlaces = PAGINAS.flatMap((de) => WIKI[de].map((a) => `${de} ${a}`));
  expect(FLECHAS.map(({ de, a }) => `${de} ${a}`).toSorted()).toEqual(enlaces.toSorted());
});

interface Caja {
  readonly nombre: string;
  readonly izquierda: number;
  readonly derecha: number;
  readonly arriba: number;
  readonly abajo: number;
}

const caja = (nombre: string, [x, y]: readonly [number, number], ancho: number, alto: number): Caja => ({
  nombre,
  ...{ izquierda: x - ancho / 2, derecha: x + ancho / 2, arriba: y - alto / 2, abajo: y + alto / 2 },
});

/** En un teléfono, lo escrito ocupa a lo alto 24 píxeles, que son 26 de la hoja. «Delante» es más ancho que los demás. */
const LETRERO = { alto: 26, ancho: 41, elDeDelante: 52 };
const PUEDEN_IR_DELANTE = new Set(['cafe molino', 'hoja taza']);

test('en un teléfono no se pisan las páginas, lo que llevan escrito las flechas ni la pila', () => {
  const cajas = [
    ...PAGINAS.map((pagina) => caja(pagina, SITIOS[pagina], PAPEL.ancho, PAPEL.alto)),
    ...FLECHAS.map(({ de, a, letrero }) => {
      const ancho = PUEDEN_IR_DELANTE.has(`${de} ${a}`) ? LETRERO.elDeDelante : LETRERO.ancho;
      return caja(`${de} → ${a}`, letrero, ancho, LETRERO.alto);
    }),
    caja('pila', [LA_PILA.x + LA_PILA.ancho / 2, LA_PILA.y + LA_PILA.alto / 2], LA_PILA.ancho, LA_PILA.alto),
  ];
  const sePisan = cajas.flatMap((una, lugar) =>
    cajas
      .slice(lugar + 1)
      .filter(
        (otra) =>
          una.izquierda < otra.derecha &&
          otra.izquierda < una.derecha &&
          una.arriba < otra.abajo &&
          otra.arriba < una.abajo,
      )
      .map((otra) => `${una.nombre} y ${otra.nombre}`),
  );
  expect(sePisan).toEqual([]);
  for (const { nombre, izquierda, derecha, arriba, abajo } of cajas) {
    expect([nombre, izquierda >= 0, derecha <= HOJA.ancho, arriba >= 0, abajo <= HOJA.alto]).toEqual([
      ...[nombre, true, true, true, true],
    ]);
  }
});
