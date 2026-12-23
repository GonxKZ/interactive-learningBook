import { describe, expect, it } from 'vitest';
import { desensamblar } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import { motor } from './instrumento.ts';
import { DOBLA_DOS_VECES, OTRA_CUENTA, RENUMERADO, SE_LLAMA, SIN_RENUMERAR } from './programas.ts';

function correr(memoria: readonly number[], tope = 100) {
  let estado = motor.iniciar({ memoria });
  let ordenes = 0;
  for (
    let accion = motor.siguiente(estado);
    accion !== null && ordenes < tope;
    accion = motor.siguiente(estado)
  ) {
    estado = motor.reducir(estado, accion).estado;
    ordenes++;
  }
  return { ...estado.maquina, ordenes };
}

describe('la cuenta que sale mal la segunda vez', () => {
  it('suma encima de lo que había', () => {
    expect(correr(OTRA_CUENTA).memoria[13]).toBe(41);
  });

  it('con las dos órdenes por delante y sin tocar nada más, no se para', () => {
    const { fase, contador, memoria } = correr(SIN_RENUMERAR, 500);
    expect(fase).not.toBe('parada');
    expect(contador).toBe(8);
    expect(memoria[13]).toBe(5);
  });

  it('basta con cambiar dos números, y vale para cualquier cuenta que quepa', () => {
    expect(SIN_RENUMERAR.filter((numero, celda) => numero !== RENUMERADO[celda])).toEqual([104, 80]);
    for (const [a, b] of [
      [5, 4],
      [7, 3],
      [12, 11],
    ] as const)
      expect(correr(RENUMERADO.with(14, a).with(15, b).with(13, 99), 200).memoria[13]).toBe(a * b);
  });

  it('cada uno de los dos números hace falta', () => {
    expect(correr(RENUMERADO.with(8, 104), 500).fase).not.toBe('parada');
    expect(correr(RENUMERADO.with(9, 80), 500).memoria[13]).toBe(5);
  });
});

describe('una subrutina que lleva la vuelta escrita', () => {
  it('dobla dos veces y vuelve cada vez a un sitio', () => {
    const { memoria, fase, ordenes } = correr(DOBLA_DOS_VECES);
    expect([memoria[10], fase, ordenes]).toEqual([20, 'parada', 15]);
    expect(desensamblar(memoria[9] ?? 0)).toBe('JUMP 4');
  });

  it('si se llama a sí misma pierde la primera vuelta', () => {
    expect(correr(SE_LLAMA(0)).fase).toBe('parada');
    for (const veces of [1, 2, 5]) {
      const { memoria, fase, contador } = correr(SE_LLAMA(veces), 500);
      expect([memoria[14], fase, contador]).toEqual([0, 'buscar', 10]);
      expect(desensamblar(memoria[10] ?? 0)).toBe('JUMP 10');
    }
  });
});

it('la acción de cada paso dice qué número va a obedecer', () => {
  const estado = motor.iniciar({ memoria: OTRA_CUENTA });
  expect(motor.describir({ tipo: 'orden' }, estado)).toBe('La orden 29, en la celda 0');
  expect(motor.describir({ tipo: 'escribe', celda: 3, valor: 9 }, estado)).toBe('Pon un 9 en la celda 3');
});
