import { describe, expect, it } from 'vitest';
import { mesaDeLaPaleta } from '#dominio/instrumentos/ins-paleta-y-ciclo-de-color/instrumento.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-paleta-y-ciclo-de-color/motor.ts';
import { viajes } from './Vista.tsx';

const { motor } = mesaDeLaPaleta;
const TINTE: Configuracion = { cambio: 'tinte', cuando: 'en-la-vuelta', porTurno: 6, vuelta: 2 };

function sucesosDel(turno: number) {
  let estado = motor.iniciar(TINTE);
  for (let i = 0; i < turno; i++) estado = motor.reducir(estado, { tipo: 'turno' }).estado;
  return motor.reducir(estado, { tipo: 'turno' }).sucesos;
}

describe('lo que viaja', () => {
  it('el color de cada línea sale de la tabla', () => {
    expect(viajes({ sucesos: sucesosDel(3) })).toEqual([
      { desde: 'paleta/0', hacia: 'imagen/3-0', que: 'color 0', tramo: [0.5, 1] },
    ]);
  });

  it('en la vuelta solo viaja lo que escribe el programa', () => {
    expect(viajes({ sucesos: sucesosDel(7) })).toEqual([
      { desde: 'programa', hacia: 'paleta/6', que: '18 OUT', tramo: [0, 0.5] },
    ]);
  });
});
