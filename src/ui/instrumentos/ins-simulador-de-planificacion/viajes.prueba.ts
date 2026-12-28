import { describe, expect, it } from 'vitest';
import { mesaDePlanificacion } from '#dominio/instrumentos/ins-simulador-de-planificacion/instrumento.ts';
import { avanzar, iniciar, siguiente } from '#dominio/instrumentos/ins-simulador-de-planificacion/maquina.ts';
import type { Suceso } from '#dominio/instrumentos/ins-simulador-de-planificacion/maquina.ts';
import { VUELO } from '../linea-de-tiempo/tiempo.ts';
import { viajes } from './viajes.ts';

/** Los viajes del paso `paso` de una escena, escritos en corto. */
function enElPaso(id: string, paso: number, deLaOtra = false): readonly string[] {
  const escena = mesaDePlanificacion.escenarios.find((candidata) => candidata.id === id);
  const configuracion = deLaOtra ? escena?.comparar?.configuracion : escena?.configuracion;
  if (configuracion === undefined) throw new Error(`No hay ninguna escena ${id}`);
  let anterior = iniciar(configuracion);
  let estado = anterior;
  let sucesos: readonly Suceso[] = [];
  for (let lleva = 0; lleva < paso; lleva += 1) {
    const accion = siguiente(estado);
    if (accion === null) throw new Error('Se ha acabado antes');
    anterior = estado;
    ({ estado, sucesos } = avanzar(estado, accion));
  }
  return viajes({ sucesos, anterior, estado }).map(
    ({ desde, hacia, que, tramo = [0, 1] }) =>
      `${que}: ${desde} → ${hacia}, de ${tramo[0].toFixed(2)} a ${tramo[1].toFixed(2)}`,
  );
}

describe('quién se mueve en cada paso', () => {
  it('el que corre entra en el procesador al empezar; el que llega, en la cola a su hora', () => {
    expect(enElPaso('llega-tarde', 1)).toEqual([
      'A: trabajo-a → procesador/desde-0, de 0.00 a 0.14',
      'C: trabajo-c → trabajo-c, de 0.33 a 0.47',
      'B: trabajo-b → trabajo-b, de 0.75 a 0.89',
    ]);
  });

  it('si sigue el mismo, va al trozo que ya tenía', () => {
    expect(enElPaso('llega-tarde', 4, true)[0]).toBe('A: trabajo-a → procesador/desde-26, de 0.00 a 0.14');
  });

  it('el que vuelve del disco también viaja', () => {
    expect(enElPaso('solapar', 2, true)).toEqual([
      'B: trabajo-b → procesador/desde-6, de 0.00 a 0.14',
      'A: trabajo-a → trabajo-a, de 0.86 a 1.00',
    ]);
  });

  it('lo que no mueve a nadie no lleva viaje', () => {
    const quieto = { anterior: iniciar(mesaDePlanificacion.escenarios[0].configuracion) };
    expect(
      viajes({
        ...quieto,
        estado: quieto.anterior,
        sucesos: [
          { tipo: 'parado', desde: 0, hasta: 1 },
          { tipo: 'impulso', cuando: 1, suben: ['A'] },
          { tipo: 'no-le-toca', quien: 'B', leToca: 'A' },
          // Un trozo que no está no se puede señalar.
          { tipo: 'corre', quien: 'A', desde: 0, hasta: 1, cambio: 0, motivo: 'acaba', cuanto: 0 },
        ],
      }),
    ).toEqual([]);
    expect(VUELO).toBeLessThan(0.5);
  });
});
