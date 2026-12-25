import { describe, expect, it } from 'vitest';
import { BISIESTO } from '#dominio/instrumentos/ins-mutantes-de-l/instrumento.ts';
import { motor } from '#dominio/instrumentos/ins-mutantes-de-l/motor.ts';
import { viajesDe } from './viajes.ts';

const inicial = motor.iniciar({ funcion: BISIESTO, pruebas: [['2023'], ['2024']] });

describe('lo que lleva cada prueba', () => {
  it('sale hacia los que mata, y solo hacia ellos', () => {
    const paso = motor.reducir(inicial, { tipo: 'pasa' });
    const viajes = viajesDe(paso);
    expect(viajes).toHaveLength(paso.estado.muertos.filter((prueba) => prueba === 1).length);
    expect(viajes[0]).toMatchObject({ desde: 'pruebas', que: '2023', tramo: [0, 0.6] });
    expect(viajes.at(-1)?.tramo?.[1]).toBe(1);
  });

  it('si no vale, no sale nada', () => {
    expect(viajesDe(motor.reducir(inicial, { tipo: 'prueba', argumentos: ['dos'] }))).toEqual([]);
  });
});
