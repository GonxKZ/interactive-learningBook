import { describe, expect, it } from 'vitest';
import { motor } from '#dominio/instrumentos/ins-indice-textual-de-dijkstra/motor.ts';
import type { Configuracion, Estado } from '#dominio/instrumentos/ins-indice-textual-de-dijkstra/motor.ts';
import { saltoDe, tableroDe } from './tablero.ts';
import { viajes } from './viajes.ts';

function tras(pasos: number, configuracion: Configuracion): Estado {
  let estado = motor.iniciar(configuracion);
  for (let paso = 0; paso < pasos; paso += 1) estado = motor.reducir(estado, { tipo: 'sigue' }).estado;
  return estado;
}

/** Cada casilla con fichas, como `línea.columna: gente sin contar en cada una`. */
const escritas = (estado: Estado): readonly string[] =>
  tableroDe(estado).casillas.map(
    ({ linea, columna, fichas }) => `${linea}.${columna}: ${fichas.map(({ faltan }) => faltan).join(' ')}`,
  );

describe('el tablero de los momentos', () => {
  it('con una repetición tiene una columna por vuelta y no hay dos fichas en la misma casilla', () => {
    const estado = tras(40, { programa: 'una-puerta', personas: 2 });
    expect(tableroDe(estado).columnas).toEqual([
      { desde: null, vuelta: null, vista: true },
      { desde: null, vuelta: 1, vista: true },
      { desde: null, vuelta: 2, vista: true },
      { desde: null, vuelta: 3, vista: true },
    ]);
    expect(escritas(estado)).toEqual([
      '1.0: 0',
      '2.1: 0',
      '3.1: 0',
      '4.1: 1',
      '2.2: 0',
      '3.2: 0',
      '4.2: 1',
      '2.3: 0',
      '6.0: 0',
    ]);
  });

  it('con saltos solo hay una columna y las fichas se amontonan', () => {
    const estado = tras(40, { programa: 'con-saltos', personas: 2 });
    expect(tableroDe(estado).columnas).toEqual([{ desde: null, vuelta: null, vista: true }]);
    expect(escritas(estado)).toEqual(['1.0: 0', '2.0: 0 0 0', '3.0: 0 0', '4.0: 1 1', '5.0: 0 0', '6.0: 0']);
  });

  it('en el enredado, en la misma línea falta gente unas veces sí y otras no', () => {
    expect(escritas(tras(60, { programa: 'enredada', personas: 5 }))).toContain('2.0: 0 1 0 0 1 0');
  });

  it('dentro de un procedimiento, las vueltas van aparte para cada llamada', () => {
    const { columnas } = tableroDe(tras(60, { programa: 'dos-autobuses', personas: 2 }));
    expect(columnas.map(({ desde, vuelta }) => `${desde} ${vuelta}`)).toEqual([
      'null null',
      '7 1',
      '7 2',
      '8 1',
      '8 2',
    ]);
  });

  it('las columnas están desde el principio, y dicen a cuáles se ha llegado', () => {
    const { columnas } = tableroDe(tras(1, { programa: 'una-puerta', personas: 2 }));
    expect(columnas.map(({ vista }) => vista)).toEqual([true, true, false, false]);
  });

  it('dice desde el principio cuántas fichas llega a tener el montón más alto', () => {
    expect(tableroDe(tras(0, { programa: 'con-saltos', personas: 4 })).monton).toBe(5);
    expect(tableroDe(tras(0, { programa: 'una-puerta', personas: 4 })).monton).toBe(1);
  });

  it('la ficha de ahora es la última de su casilla', () => {
    const { casillas, ahora } = tableroDe(tras(5, { programa: 'con-saltos', personas: 2 }));
    expect(ahora).toEqual({ linea: 2, columna: 0 });
    expect(casillas.find(({ linea }) => linea === 2)?.fichas.map(({ paso }) => paso)).toEqual([1, 5]);
  });
});

describe('de dónde viene', () => {
  const llegadas = (cuantos: number, configuracion: Configuracion) =>
    Array.from({ length: cuantos }, (_, paso) => saltoDe(tras(paso, configuracion)));

  it('si solo ha pasado a la línea siguiente, no hay salto', () => {
    expect(llegadas(6, { programa: 'con-saltos', personas: 1 })).toEqual([
      null,
      null,
      null,
      null,
      null,
      { de: 5, a: 2 },
    ]);
  });

  it('volver al principio de una repetición o salir de ella también es un salto', () => {
    expect(llegadas(6, { programa: 'una-puerta', personas: 1 }).slice(4)).toEqual([
      { de: 4, a: 2 },
      { de: 2, a: 6 },
    ]);
  });

  it('una llamada va hasta el procedimiento', () => {
    expect(llegadas(3, { programa: 'dos-autobuses', personas: 2 })).toEqual([null, null, { de: 7, a: 2 }]);
  });
});

describe('lo que viaja', () => {
  const enElPaso = (paso: number, configuracion: Configuracion) => {
    const anterior = tras(paso - 1, configuracion);
    return viajes({ sucesos: [], anterior, estado: tras(paso, configuracion) });
  };

  it('solo se lleva a la habitación el valor de `n`, cuando cambia', () => {
    const configuracion = { programa: 'una-puerta', personas: 2 } as const;
    expect([1, 2, 3, 4].map((paso) => enElPaso(paso, configuracion))).toEqual([
      [{ desde: 'programa', hacia: 'variables', que: '0' }],
      [],
      [],
      [{ desde: 'programa', hacia: 'variables', que: '1' }],
    ]);
  });
});
