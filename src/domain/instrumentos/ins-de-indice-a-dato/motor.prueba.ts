/** Lo que sale del simulador, comparado con lo que imprimen los ejemplos del capítulo y con las cuentas del ejercicio. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { mesaDeLosIndices, IMAGEN, TABLA } from './instrumento.ts';
import { cuentaDe, lugarDe, motor, quienEscribe, rejillaDe, trozosDe } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const salidaDe = (ejemplo: string, paso: string): string =>
  guardado
    .parse(JSON.parse(readFileSync(`ejemplos/primer-kernel/${ejemplo}/resultados.json`, 'utf8')))
    .pasos.find(({ id }) => id === paso)?.salida ?? '';

/** La historia entera, hasta que no queda ningún bloque por entrar. */
function acabar(configuracion: Configuracion): Estado {
  let estado = motor.iniciar(configuracion);
  for (let toca = motor.siguiente(estado); toca !== null; toca = motor.siguiente(estado))
    estado = motor.reducir(estado, toca).estado;
  return estado;
}

const hilosDe = ({ orden, configuracion: { bloque } }: Estado): number =>
  orden.length * bloque[0] * bloque[1];

describe('la tabla de 10 por 6', () => {
  it('la escriben los mismos bloques que en el ejemplo', () => {
    const [ancho, alto] = TABLA.datos;
    const letras = Array.from({ length: alto }, (_, y) =>
      Array.from({ length: ancho }, (__, x) => {
        const { bloque } = quienEscribe([x, y], TABLA);
        return `${String.fromCharCode(65 + bloque[1] * rejillaDe(TABLA)[0] + bloque[0])} `;
      }).join(''),
    );
    expect(salidaDe('en-dos-dimensiones', 'quien').startsWith(letras.join('\n'))).toBe(true);
  });

  it('lanza los mismos hilos para las mismas casillas', () => {
    const final = acabar(TABLA);
    expect(salidaDe('en-dos-dimensiones', 'quien')).toContain(
      `${String(hilosDe(final))} hilos para ${String(cuentaDe(final).escritas)} casillas`,
    );
  });
});

describe('mil números de 256 en 256', () => {
  it.each([1024, 1000, 100])('sin redondear, con %d salen los que imprime el ejemplo', (n) => {
    const final = acabar({ ...TABLA, datos: [n, 1], bloque: [256, 1], redondea: false, casilla: null });
    const [, bloques, hechos] =
      new RegExp(`n = +${String(n)}, (\\d+) bloques: hechos +(\\d+)`, 'u').exec(
        salidaDe('configuracion', 'redondeo'),
      ) ?? [];
    expect([final.orden.length, cuentaDe(final).escritas]).toEqual([Number(bloques), Number(hechos)]);
  });

  it('redondeando sobran 24 hilos y no queda ningún número', () => {
    const final = acabar({ ...TABLA, datos: [1000, 1], bloque: [256, 1], casilla: null });
    expect(cuentaDe(final)).toEqual({ escritas: 1000, sobran: 24 });
  });
});

describe('la imagen de 100 por 50 del ejercicio', () => {
  it('hacen falta 7 por 4 bloques, y sobran 2168 hilos', () => {
    const final = acabar(IMAGEN);
    expect(rejillaDe(IMAGEN)).toEqual([7, 4]);
    expect([final.orden.length, hilosDe(final), cuentaDe(final)]).toEqual([
      28,
      7168,
      { escritas: 5000, sobran: 2168 },
    ]);
  });

  it('la columna 37 de la fila 5 la escribe el hilo (5, 5) del bloque (2, 0), en el sitio 537', () => {
    expect(quienEscribe([37, 5], IMAGEN)).toEqual({ bloque: [2, 0], hilo: [5, 5], sitio: 537 });
  });

  it('lo que escribe un bloque queda en un trozo por fila, a cien sitios uno de otro', () => {
    const trozos = trozosDe(2, IMAGEN);
    expect(lugarDe(2, IMAGEN)).toEqual([2, 0]);
    expect([trozos.length, trozos[0], trozos[1]]).toEqual([16, [32, 47], [132, 147]]);
  });
});

it('cada escena dice de sus piezas lo que son', () => {
  const [tabla, , imagen] = mesaDeLosIndices.escenarios.map(({ configuracion }) =>
    motor.iniciar(configuracion),
  );
  expect(tabla === undefined ? null : motor.examinar(tabla, 'bloque/5')).toMatchObject({
    nombre: 'Bloque (2, 1)',
    explicacion:
      'Le tocan las columnas de la 8 a la 11 y las filas de la 4 a la 7. La tabla acaba en la columna 9 y en la fila 5.',
  });
  expect(imagen === undefined ? null : motor.examinar(imagen, 'casilla')).toMatchObject({
    valor: 'hilo (6, 8) del bloque (4, 1)',
    explicacion:
      '70 entre 16 da 4 y sobran 6. 24 entre 16 da 1 y sobran 8. La división dice el bloque, y el resto, el hilo.',
  });
});
