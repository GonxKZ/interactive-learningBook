import { describe, expect, it } from 'vitest';
import { aciertos } from './apuestas.ts';

describe('qué opciones aciertan', () => {
  it('sin programa detrás, las marcadas con correcta', () => {
    expect(aciertos([{ correcta: true }, {}, { correcta: false }], null)).toEqual([true, false, false]);
  });

  it('con programa, aquellas cuya salida aparece entera en lo que escribió', () => {
    const salida = 'saldo 70, intentos 98\n';
    expect(aciertos([{ salida: 'intentos 9' }, { salida: 'intentos 98' }, {}], salida)).toEqual([
      false,
      true,
      false,
    ]);
  });

  it('una salida de varias líneas también vale', () => {
    expect(
      aciertos(
        [{ salida: 'buenas, mundo\nlee ve: buenas' }],
        'lee ve: hola\nbuenas, mundo\nlee ve: buenas, mundo\n',
      ),
    ).toEqual([true]);
  });

  it('si hace falta la salida guardada y no está, no se sabe', () => {
    expect(aciertos([{ salida: 'intentos 98' }, { correcta: true }], null)).toBeNull();
  });
});
