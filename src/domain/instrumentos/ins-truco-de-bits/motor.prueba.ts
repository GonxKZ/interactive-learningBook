import { describe, expect, it } from 'vitest';
import { mesaDelTruco } from './instrumento.ts';
import { idDeByte, motor } from './motor.ts';
import type { Estado } from './motor.ts';
import type { Truco } from './trucos.ts';

function hasta(truco: Truco, palabra: number, pasos = Infinity): Estado {
  let estado = motor.iniciar({ truco, palabra });
  for (let dados = 0; dados < pasos; dados += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) return estado;
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
}
const sale = (truco: Truco, palabra: number): string =>
  (hasta(truco, palabra).renglones.at(-1) ?? 0).toString(16);
const loQueDice = (truco: Truco, palabra: number): string | undefined =>
  motor.examinar(hasta(truco, palabra), 'respuesta')?.valor;

describe('los trucos', () => {
  it('quitan el 1 más bajo y se quedan con él', () => {
    expect(hasta('quitar', 0xb40).renglones.map((uno) => uno.toString(16))).toEqual(['b3f', 'b00']);
    expect(hasta('aislar', 0xb40).renglones.map((uno) => uno.toString(16))).toEqual([
      'fffff4bf',
      'fffff4c0',
      '40',
    ]);
    expect([sale('quitar', 0), sale('aislar', 0)]).toEqual(['0', '0']);
    expect([sale('quitar', 0x80000000), sale('aislar', 0x80000000)]).toEqual(['0', '80000000']);
  });

  it('suben a la siguiente potencia de dos', () => {
    expect(hasta('potencia', 37).renglones).toEqual([36, 54, 63, 63, 63, 63, 64]);
    expect([sale('potencia', 64), sale('potencia', 65), sale('potencia', 1)]).toEqual(['40', '80', '1']);
    expect([sale('potencia', 0x80000001), sale('potencia', 0)]).toEqual(['0', '0']);
  });

  it('marcan los bytes a cero, y sin el `~x` también los que pasan de 80', () => {
    expect(sale('byte-a-cero', 0x41004100)).toBe('800080');
    expect(sale('byte-a-cero', 0x00610100)).toBe('80008080');
    expect([sale('byte-a-cero', 0x6fb1c361), sale('sin-el-no', 0x6fb1c361)]).toEqual(['0', '808000']);
  });
});

describe('lo que se cuenta', () => {
  it('la respuesta dice lo que ha salido con palabras', () => {
    expect(motor.examinar(hasta('potencia', 37, 2), 'respuesta')?.explicacion).toBe('Quedan 5 operaciones.');
    expect([loQueDice('quitar', 0xb40), loQueDice('aislar', 0xb40)]).toEqual(['3 unos', 'el 1 del bit 6']);
    expect([loQueDice('potencia', 37), loQueDice('potencia', 0)]).toEqual(['64', 'no cabe']);
    expect(loQueDice('byte-a-cero', 0x00610100)).toBe('marcados: 0, 1 y 3');
    expect(loQueDice('byte-a-cero', 0x41414100)).toBe('marcados: el 0');
    expect(loQueDice('byte-a-cero', 0x41414141)).toBe('ningún byte marcado');
  });

  it('un byte dice su valor en las dos maneras de escribirlo', () => {
    const estado = hasta('byte-a-cero', 0x6fb1c361, 1);
    expect(motor.examinar(estado, idDeByte(0, 2))).toMatchObject({ valor: '`b1`', padre: 'palabra' });
    expect(motor.examinar(estado, idDeByte(1, 2))?.explicacion).toBe('En binario, `10110000`.');
    expect(motor.examinar(estado, idDeByte(2, 0))).toBeNull();
    expect(motor.examinar(estado, 'palabra/byte-4')).toBeNull();
  });

  it('cuando no queda nada que hacer, se queda como está y lo dice', () => {
    const estado = hasta('quitar', 6);
    const paso = motor.reducir(estado, { tipo: 'opera' });
    expect(paso.estado).toBe(estado);
    expect(paso.sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
      'Ya están hechas todas las operaciones del truco.',
    ]);
    expect(motor.describir({ tipo: 'opera' }, estado)).toBe('No queda nada que calcular');
  });

  it('cada escena acaba dentro de su horizonte', () => {
    for (const { configuracion, comparar, horizonte } of mesaDelTruco.escenarios)
      for (const { truco, palabra } of [configuracion, comparar?.configuracion ?? configuracion])
        expect(motor.siguiente(hasta(truco, palabra, horizonte))).toBeNull();
  });
});
