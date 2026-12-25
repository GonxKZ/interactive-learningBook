import { describe, expect, it } from 'vitest';
import { ensamblar } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import { motor } from '#dominio/instrumentos/ins-programa-en-numeros/instrumento.ts';
import { obedecida, viajesDe } from './orden.ts';

/** Lo que pasa al dar los pasos que se digan, y nada más que en el último. */
function alDar(pasos: number, lineas: readonly (string | number)[]) {
  let paso = motor.reducir(motor.iniciar({ memoria: ensamblar(lineas) }), { tipo: 'orden' });
  for (let dados = 1; dados < pasos; dados++) paso = motor.reducir(paso.estado, { tipo: 'orden' });
  return paso.sucesos;
}

const viajes = (pasos: number, lineas: readonly (string | number)[]) =>
  viajesDe(alDar(pasos, lineas)).map(({ desde, hacia, que }) => `${desde} → ${hacia}: ${que}`);

describe('la orden que se obedece', () => {
  it('sale de una celda y nombra otra', () => {
    expect(obedecida(alDar(1, ['LOAD 3', 'HALT', 0, 7]))).toEqual({ celda: 0, nombra: 3 });
    expect(obedecida(alDar(2, ['JUMP 5', 0, 0, 0, 0, 'STORE 5']))).toEqual({ celda: 5, nombra: 5 });
  });

  it('HALT y un código que no es de ninguna orden no nombran nada', () => {
    expect(obedecida(alDar(1, ['HALT']))).toEqual({ celda: 0, nombra: null });
    expect(obedecida(alDar(1, [255]))).toEqual({ celda: 0, nombra: null });
  });

  it('cambiar una celda a mano no es obedecer', () => {
    const inicio = motor.iniciar({ memoria: [] });
    const { sucesos } = motor.reducir(inicio, { tipo: 'escribe', celda: 3, valor: 9 });
    expect(obedecida(sucesos)).toBeNull();
    expect(viajesDe(sucesos)).toEqual([]);
  });
});

describe('lo que se mueve', () => {
  it('primero viene la orden y después el dato', () => {
    expect(viajes(1, ['LOAD 3', 'HALT', 0, 7])).toEqual([
      'memoria/celda-0 → instruccion: 19',
      'memoria/celda-3 → acumulador: 7',
    ]);
  });

  it('al guardar, el acumulador va a la celda', () => {
    expect(viajes(2, ['LOAD 3', 'STORE 4', 0, 7])).toEqual([
      'memoria/celda-1 → instruccion: 36',
      'acumulador → memoria/celda-4: 7',
    ]);
  });

  it('al saltar, la dirección va al contador', () => {
    expect(viajes(1, ['JUMP 2'])).toEqual([
      'memoria/celda-0 → instruccion: 82',
      'instruccion/direccion → contador: 2',
    ]);
  });

  it('un JZ que no salta solo trae la orden', () => {
    expect(viajes(2, ['LOAD 3', 'JZ 0', 0, 7])).toEqual(['memoria/celda-1 → instruccion: 96']);
  });
});
