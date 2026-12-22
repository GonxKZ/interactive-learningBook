/**
 * Los turnos que se han visto en la máquina, repetidos en el modelo.
 *
 * El programa de C no ve los viajes de la línea. Ve quién hizo cada suma, y de ahí se sabe cuántas veces ha
 * tenido que cambiar de núcleo. Aquí se le dan al modelo los mismos turnos, y tiene que mover la línea esas
 * veces. Una racha muy larga suele ser un hilo al que el sistema ha quitado del procesador: en el modelo se
 * recorta, porque su largo no cambia los viajes, y eso también se comprueba.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { crearSistema, hacerEntera } from '#dominio/laboratorios/lab02/coherencia/protocolo.ts';
import type { Configuracion, Cuentas, Variable } from '#dominio/laboratorios/lab02/coherencia/tipos.ts';
import { ejecucion } from './generar.ts';

const resultados = z
  .object({ procesador: z.string(), juntos: z.array(ejecucion).min(1), separados: z.array(ejecucion).min(1) })
  .parse(JSON.parse(readFileSync(join(import.meta.dirname, 'resultados.json'), 'utf8')));

const LARGO_QUE_SE_REPITE = 5;
const A: Variable = { nombre: 'a', byte: 0 };

/** Lo que cuenta el modelo si los dos núcleos se turnan en rachas de estos largos. */
function enElModelo(rachas: readonly number[], byteDeB: number): Cuentas {
  const configuracion: Configuracion = {
    protocolo: 'mesi',
    variables: [A, { nombre: 'b', byte: byteDeB }],
    programas: [[], []],
    turnos: [],
    ritmo: 'operacion',
  };
  const turnos = rachas.flatMap((largo, puesto) => Array.from({ length: largo }, () => puesto % 2));
  return turnos.reduce(
    (sistema, nucleo) =>
      hacerEntera(configuracion, sistema, nucleo, { tipo: 'sumar', variable: nucleo }).sistema,
    crearSistema(configuracion),
  ).cuentas;
}

const recortar = (rachas: readonly number[]): readonly number[] =>
  rachas.map((largo) => Math.min(largo, LARGO_QUE_SE_REPITE));

describe('dos contadores en la misma línea', () => {
  it.each(resultados.juntos.map((una, numero) => [numero + 1, una] as const))(
    'ejecución %i: el modelo mueve la línea una vez por racha',
    (_, { muestra }) => {
      const { deLaMemoria, entreCaches } = enElModelo(recortar(muestra), 8);
      expect({ deLaMemoria, entreCaches }).toEqual({ deLaMemoria: 1, entreCaches: muestra.length - 1 });
    },
  );

  it('una racha cuesta un viaje, sea del largo que sea', () => {
    expect(enElModelo([1, 1, 1], 8).entreCaches).toBe(enElModelo([1, 40, 1], 8).entreCaches);
  });

  it('en la máquina, 97 de cada cien rachas o más son de una sola suma', () => {
    for (const { rachas, cambios } of resultados.juntos) {
      const [deUna = 0] = rachas;
      expect(rachas.reduce((suma, cuantas) => suma + cuantas, 0)).toBe(cambios);
      expect(deUna / cambios).toBeGreaterThanOrEqual(0.97);
    }
  });
});

describe('cada contador en su línea', () => {
  it('ni la máquina ni el modelo mueven la línea de un núcleo a otro', () => {
    expect(resultados.separados.map(({ cambios }) => cambios)).toEqual(resultados.separados.map(() => 0));
    for (const { muestra } of resultados.juntos) {
      expect(enElModelo(recortar(muestra), 64)).toMatchObject({ deLaMemoria: 2, entreCaches: 0 });
    }
  });
});
