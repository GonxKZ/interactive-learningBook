import { describe, expect, it } from 'vitest';
import { motor, nieveEn } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';
import { COLUMNAS, LINEAS, PIXELES, colorDe, nombreDe } from './paisaje.ts';

const RIO: Configuracion = { cambio: 'rio', cuando: 'en-la-vuelta', porTurno: 4, vuelta: 2 };
const TINTE: Configuracion = { cambio: 'tinte', cuando: 'en-la-vuelta', porTurno: 6, vuelta: 2 };

function tras(configuracion: Configuracion, turnos: number): Estado {
  let estado = motor.iniciar(configuracion);
  for (let turno = 0; turno < turnos; turno++) estado = motor.reducir(estado, { tipo: 'turno' }).estado;
  return estado;
}

/** Los tonos de una línea del río, como se han visto. */
const tonos = ({ leido }: Estado, linea: number): readonly number[] =>
  PIXELES.slice(linea * COLUMNAS, (linea + 1) * COLUMNAS).map(
    (casilla, columna) => colorDe('rio', casilla, leido[linea * COLUMNAS + columna] ?? 0).tono,
  );

describe('el río', () => {
  it('avanza una columna en cada imagen, y los tonos son los mismos', () => {
    const [una, otra] = [tonos(tras(RIO, 8), 5), tonos(tras(RIO, 18), 5)];
    expect(una).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 0, 1]);
    expect(otra.slice(1)).toEqual(una.slice(0, -1));
  });

  it('cada cambio son 25 `OUT`, y al cabo de ocho vuelve a estar como al principio', () => {
    expect(tras(RIO, 10).outs).toBe(25);
    expect(tras(RIO, 80).outs).toBe(200);
    expect(tonos(tras(RIO, 88), 5)).toEqual(tonos(tras(RIO, 8), 5));
  });

  it('no toca las casillas de los demás', () => {
    expect(tras(RIO, 60).veces.slice(8)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  });
});

describe('escribir mientras se manda la imagen', () => {
  it('deja un punto por casilla, en la línea que se está mandando', () => {
    const estado = tras({ ...RIO, cuando: 'en-cuanto-puede' }, LINEAS);
    expect(estado.ultima).toEqual({ nieve: 8, mezclada: false });
    expect(estado.nieve.map((pixel) => Math.floor(pixel / COLUMNAS))).toEqual([0, 0, 0, 0, 1, 1, 1, 1]);
  });

  it('en una línea no puede haber más puntos que píxeles', () => {
    expect(nieveEn(2, { primera: 0, ultima: 15, outs: 0, acaba: true })).toEqual([
      20, 21, 22, 23, 24, 25, 26, 27, 28, 29,
    ]);
  });
});

describe('cuando no cabe en la vuelta', () => {
  it('sale una imagen con doce casillas nuevas y cuatro viejas', () => {
    expect(tras(TINTE, 10)).toMatchObject({ toca: 12, mezcladas: 0 });
    expect(tras(TINTE, 18)).toMatchObject({ mezcladas: 1, nevadas: 0, ultima: { nieve: 0, mezclada: true } });
  });

  it('al seguir en la otra vuelta hay que decir otra vez por qué casilla se va', () => {
    // 19 y 18 en la primera, y 13 en la segunda: dos `OUT` de casilla y 48 de colores.
    expect(tras(TINTE, 20).outs).toBe(50);
  });
});

it('el rojo llega de golpe y se va quitando', () => {
  expect([0, 1, 2, 3, 4].map((veces) => colorDe('tinte', 14, veces).rojo)).toEqual([0, 3, 2, 1, 0]);
  expect(nombreDe(colorDe('tinte', 14, 1))).toBe('luna, con rojo 3 de 3');
});

it('lo cuenta en orden: primero el programa y después el monitor', () => {
  const textoDe = (configuracion: Configuracion, turno: number): string =>
    motor
      .reducir(tras(configuracion, turno), { tipo: 'turno' })
      .sucesos.map((suceso) => motor.narrar(suceso).texto)
      .join(' ');
  expect(textoDe(RIO, 9)).toBe(
    'El programa escribe las casillas 4 a 7, 12 `OUT`, y acaba el cambio. El monitor vuelve arriba.',
  );
  expect(textoDe({ ...RIO, cuando: 'en-cuanto-puede' }, 0)).toBe(
    'El programa escribe las casillas 0 a 3, 13 `OUT`. Se manda la línea 0, y salen 4 puntos de nieve.',
  );
  expect(textoDe(TINTE, 17)).toBe(
    'El programa espera a la vuelta con el cambio a medias. Se manda la línea 7. La imagen acaba con unos colores nuevos y otros viejos.',
  );
});
