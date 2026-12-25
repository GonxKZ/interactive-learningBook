import { describe, expect, it } from 'vitest';
import { DISENOS } from '../../circuitos/sumadores.ts';
import {
  cascadaHasta,
  cifrasMal,
  columnasDe,
  lecturaDe,
  motor,
  tandaDe,
  type Accion,
  type Configuracion,
  type Estado,
} from './motor.ts';

const CON: Configuracion = { diseno: 'cascada', antes: '01111111', a: '01111111', b: '00000001' };

const hacer = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((actual, accion) => motor.reducir(actual, accion).estado, estado);

function hastaElFinal(estado: Estado): Estado {
  let actual = estado;
  for (let accion = motor.siguiente(actual); accion !== null; accion = motor.siguiente(actual))
    actual = motor.reducir(actual, accion).estado;
  return actual;
}

const contar = (estado: Estado, accion: Accion): string =>
  motor
    .reducir(estado, accion)
    .sucesos.map((suceso) => motor.narrar(suceso).texto)
    .join(' ');

describe('la espera', () => {
  it('empieza con el resultado de la suma anterior, que ya no vale', () => {
    const estado = motor.iniciar(CON);
    expect(motor.examinar(estado, 'resultado')?.valor).toBe('01111111');
    expect(cifrasMal(estado)).toBe(8);
  });

  it('en cascada las cifras se arreglan de derecha a izquierda, a dos puertas cada una', () => {
    // La 0 atraviesa sus dos mitades. La última suma 0 + 0, así que su acarreo solo cruza dos puertas.
    let estado = motor.iniciar(CON);
    const cuando: Record<number, number> = {};
    while (!estado.quieto) {
      const antes = motor.examinar(estado, 'resultado')?.valor ?? '';
      estado = hacer(estado, { tipo: 'puerta' });
      const ahora = motor.examinar(estado, 'resultado')?.valor ?? '';
      for (let i = 0; i < 8; i += 1) if (antes[7 - i] !== ahora[7 - i]) cuando[i] = estado.puertas;
    }
    expect(cuando).toEqual({ 0: 5, 1: 5, 2: 7, 3: 9, 4: 11, 5: 13, 6: 15, 7: 16 });
  });

  it.each(['cascada', 'bloques', 'arbol'] as const)('%s acaba con la suma correcta', (diseno) => {
    const estado = hastaElFinal(
      motor.iniciar({ diseno, antes: '0000000000000000', a: '1011001110001111', b: '0100110001110001' }),
    );
    expect(motor.examinar(estado, 'resultado')?.valor).toBe('0000000000000000');
    expect(motor.examinar(estado, 'acarreo-final')?.valor).toBe('1');
    expect(cifrasMal(estado)).toBe(0);
  });

  it('sin acarreos acaba enseguida, aunque los números sean igual de largos', () => {
    const estado = hastaElFinal(motor.iniciar({ ...CON, a: '01010101', b: '10101010', antes: '01010101' }));
    expect(estado.puertas).toBeLessThan(6);
  });

  it('un acarreo encadenado se mide en cifras', () => {
    expect(cascadaHasta('01111111', '00000001')).toBe(7);
    expect(cascadaHasta('01010101', '10101010')).toBe(0);
    expect(cascadaHasta('0011', '0001')).toBe(2);
  });
});

describe('lo que puede tocar el lector', () => {
  it('cambia una cifra y el reloj vuelve a cero', () => {
    const quieto = hastaElFinal(motor.iniciar(CON));
    const tocado = hacer(quieto, { tipo: 'cambia', numero: 'b', cifra: 7 });
    expect(tocado).toMatchObject({ b: '10000001', puertas: 0, quieto: false });
  });

  it.each<readonly [Accion, string]>([
    [{ tipo: 'cambia', numero: 'a', cifra: 8 }, 'Los números tienen 8 cifras, de la 0 a la 7.'],
    [{ tipo: 'suma', a: '0101', b: '0101' }, 'Los dos números tienen que tener 8 cifras, todas 0 o 1.'],
    [
      { tipo: 'suma', a: '0101010x', b: '00000000' },
      'Los dos números tienen que tener 8 cifras, todas 0 o 1.',
    ],
    [{ tipo: 'suma', a: CON.a, b: CON.b }, 'Esos son los números que ya se están sumando.'],
  ])('rechaza %j', (accion, motivo) => {
    const estado = motor.iniciar(CON);
    expect(motor.reducir(estado, accion).estado).toBe(estado);
    expect(contar(estado, accion)).toBe(motivo);
  });

  it('cuando está quieto, esperar no cambia nada', () => {
    const quieto = hastaElFinal(motor.iniciar(CON));
    expect(hacer(quieto, { tipo: 'puerta' })).toBe(quieto);
    expect(contar(quieto, { tipo: 'espera' })).toBe(
      'La suma ya está acabada. No cambiará nada hasta que cambie un número.',
    );
  });
});

describe('contar', () => {
  it('dice cuántas cifras quedan mal', () => {
    expect(contar(motor.iniciar(CON), { tipo: 'espera' })).toBe(
      'Después de 16 puertas el resultado es 10000000 y ya no cambia.',
    );
    expect(
      contar(
        hacer(
          motor.iniciar(CON),
          { tipo: 'puerta' },
          { tipo: 'puerta' },
          { tipo: 'puerta' },
          { tipo: 'puerta' },
          { tipo: 'puerta' },
          { tipo: 'puerta' },
        ),
        { tipo: 'puerta' },
      ),
    ).toBe('En la puerta 7 cambia la cifra 2 del resultado. Quedan 5 cifras mal.');
  });

  it('cada cifra dice qué suma y si ya es la buena', () => {
    const estado = motor.iniciar(CON);
    expect(motor.examinar(estado, 'cifra-0')).toMatchObject({ valor: '1 + 1 + 0, y sale 1', padre: null });
    expect(motor.examinar(estado, 'cifra-8')).toBeNull();
  });
});

describe('las columnas de la suma', () => {
  it('van de la que más pesa a la que menos, con lo que hay ahora en cada una', () => {
    const estado = hacer(motor.iniciar({ ...CON, antes: '0111', a: '0111', b: '0001' }), { tipo: 'espera' });
    expect(columnasDe(estado)).toEqual([
      { cifra: 3, a: 0, b: 0, llega: '1', saca: '0', sale: '1', buena: true },
      { cifra: 2, a: 1, b: 0, llega: '1', saca: '1', sale: '0', buena: true },
      { cifra: 1, a: 1, b: 0, llega: '1', saca: '1', sale: '0', buena: true },
      { cifra: 0, a: 1, b: 1, llega: '0', saca: '1', sale: '0', buena: true },
    ]);
  });

  it('las que aún enseñan la suma de antes no son buenas', () => {
    const estado = motor.iniciar(CON);
    expect(columnasDe(estado).filter(({ buena }) => !buena)).toHaveLength(cifrasMal(estado));
  });

  it.each(DISENOS)('en %s, lo que saca una es lo que le llega a la de su izquierda', (diseno) => {
    let estado = motor.iniciar({ diseno, antes: '01100101', a: '10110110', b: '01001011' });
    for (;;) {
      const columnas = columnasDe(estado);
      expect(columnas.slice(0, -1).map(({ llega }) => llega)).toEqual(
        columnas.slice(1).map(({ saca }) => saca),
      );
      expect(columnas[0]?.saca).toBe(motor.examinar(estado, 'acarreo-final')?.valor);
      if (estado.quieto) break;
      estado = hacer(estado, { tipo: 'puerta' });
    }
  });

  it('se leen en decimal como cualquier otro número', () => {
    const estado = motor.iniciar(CON);
    expect(lecturaDe(estado)).toEqual({ ahora: 127, suma: 128 });
    expect(lecturaDe(hastaElFinal(estado))).toEqual({ ahora: 128, suma: 128 });
  });

  it('si la suma no cabe, lo que se lee se queda corto', () => {
    const estado = hastaElFinal(motor.iniciar({ ...CON, a: '11111111', b: '00000001' }));
    expect(lecturaDe(estado)).toEqual({ ahora: 0, suma: 256 });
  });
});

describe('las tandas', () => {
  /** En qué puerta saca su acarreo cada cifra, con uno que nace en la primera y las cruza todas. */
  function cuandoSaca(diseno: Configuracion['diseno'], n: number): readonly number[] {
    let estado = motor.iniciar({
      diseno,
      antes: '0'.repeat(n),
      a: '1'.repeat(n),
      b: '1'.padStart(n, '0'),
    });
    const cuando: number[] = [];
    for (;;) {
      for (const { cifra, saca } of columnasDe(estado)) if (saca === '1') cuando[cifra] ??= estado.puertas;
      if (estado.quieto) return cuando;
      estado = hacer(estado, { tipo: 'puerta' });
    }
  }

  it.each([
    ['cascada', 8, [0, 1, 2, 3, 4, 5, 6, 7]],
    ['bloques', 8, [0, 0, 0, 0, 1, 1, 1, 1]],
    ['arbol', 8, [0, 1, 1, 2, 2, 2, 2, 3]],
    ['arbol', 16, [0, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 3, 3, 3, 3, 4]],
  ] as const)('en %s, con %i cifras', (diseno, n, tandas) => {
    expect(tandas.map((_, cifra) => tandaDe(diseno, cifra, n))).toEqual(tandas);
  });

  it.each(DISENOS)('en %s, las de una tanda sacan su acarreo en la misma puerta', (diseno) => {
    const cuando = cuandoSaca(diseno, 32);
    const porTanda = Map.groupBy(cuando.keys(), (cifra) => tandaDe(diseno, cifra, 32));
    // En la primera es donde nace el acarreo, y ahí cada una espera a que se junten las de su derecha.
    for (const suyas of [...porTanda.values()].slice(1))
      expect(new Set(suyas.map((cifra) => cuando[cifra])).size).toBe(1);
  });
});
