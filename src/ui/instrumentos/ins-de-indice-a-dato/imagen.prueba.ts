import { expect, it } from 'vitest';
import { IMAGEN } from '#dominio/instrumentos/ins-de-indice-a-dato/instrumento.ts';
import { lugarDe, motor, repartoDe } from '#dominio/instrumentos/ins-de-indice-a-dato/motor.ts';
import { TONOS, tonoDe, trazosDe } from './imagen.ts';

const { datos, bloque } = IMAGEN;

it('el centro del conjunto no se escapa nunca, y lo de lejos se escapa enseguida', () => {
  // La columna 72 cae casi encima del cero, y la fila 24, casi en el eje.
  expect(tonoDe([72, 24], datos)).toBe(TONOS);
  expect(tonoDe([0, 0], datos)).toBe(0);
});

it('la imagen es la misma por arriba que por abajo', () => {
  for (const columna of [20, 45, 60, 85])
    for (const fila of [0, 10, 20])
      expect(tonoDe([columna, fila], datos)).toBe(tonoDe([columna, 49 - fila], datos));
});

it('cada bloque pinta los puntos de sus casillas, cada uno una vez, y con el tono que les toca', () => {
  for (const numero of motor.iniciar(IMAGEN).orden) {
    const [bx, by] = lugarDe(numero, IMAGEN);
    const { dentro } = repartoDe(numero, IMAGEN);
    const pintados = trazosDe(numero, IMAGEN).flatMap((trazo, cual) =>
      Array.from(trazo.matchAll(/M(\d+) (\d+)\.5h(\d+)/gu), ([, x, y, largo]) =>
        Array.from(
          { length: Number(largo) },
          (_, i) => `${String(Number(x) + i)},${String(y)}: ${String(cual + 1)}`,
        ),
      ).flat(),
    );
    const suyos = Array.from({ length: dentro[1] }, (_, dy) =>
      Array.from({ length: dentro[0] }, (__, dx): readonly [number, number] => [
        bx * bloque[0] + dx,
        by * bloque[1] + dy,
      ]),
    )
      .flat()
      .flatMap((punto) => {
        const tono = tonoDe(punto, datos);
        return tono === 0 ? [] : [`${String(punto[0])},${String(punto[1])}: ${String(tono)}`];
      });
    expect(pintados.toSorted()).toEqual(suyos.toSorted());
  }
});
