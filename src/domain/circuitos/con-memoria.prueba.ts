import { describe, expect, it } from 'vitest';
import {
  anillo,
  asentar,
  biestable,
  estaQuieto,
  latch,
  enBits,
  enNumero,
  pasoDeNand,
  sr,
  sumador,
} from './con-memoria.ts';
import type { Bit, Bits, Nand } from './con-memoria.ts';

/** Pone unas entradas y deja pasar pasos de sobra para que se asiente lo que se vaya a asentar. */
function poner(red: readonly Nand[], bits: Bits, entradas: Bits): Bits {
  const asentado = asentar(red, { ...bits, ...entradas }, 50);
  if (asentado === null) throw new Error('no se queda quieto');
  return asentado;
}

const pasos = (red: readonly Nand[], bits: Bits, cuantos: number): Bits =>
  Array.from({ length: cuantos }).reduce<Bits>((actuales) => pasoDeNand(red, actuales), bits);

describe('un paso de las NAND', () => {
  it('hace que todas miren lo que había antes, sin ver lo que contestan las demás', () => {
    const red = anillo(2);
    expect(pasoDeNand(red, { c1: 1, c2: 1 })).toEqual({ c1: 0, c2: 0 });
  });

  it('da 0 solo cuando las dos entradas valen 1', () => {
    const red: readonly Nand[] = [{ salida: 's', entradas: ['a', 'b'] }];
    const tabla = [0, 1, 2, 3].map(
      (fila) =>
        pasoDeNand(red, { ...enBits('x', 2, fila), a: fila > 1 ? 1 : 0, b: fila % 2 === 1 ? 1 : 0 })['s'],
    );
    expect(tabla).toEqual([1, 1, 1, 0]);
  });
});

describe('los anillos de inversores', () => {
  it('se sostienen con dos y no con uno ni con tres', () => {
    expect(estaQuieto(anillo(2), { c1: 0, c2: 1 })).toBe(true);
    expect(estaQuieto(anillo(2), { c1: 1, c2: 0 })).toBe(true);
    expect(asentar(anillo(1), { c1: 0 }, 100)).toBeNull();
    expect(asentar(anillo(3), { c1: 0, c2: 1, c3: 0 }, 100)).toBeNull();
  });

  it('el de tres vuelve a donde estaba cada seis pasos', () => {
    const inicial: Bits = { c1: 0, c2: 1, c3: 0 };
    const vuelta = Array.from({ length: 7 }, (_, cuantos) => pasos(anillo(3), inicial, cuantos)['c1']);
    expect(vuelta).toEqual([0, 1, 1, 1, 0, 0, 0]);
    expect(pasos(anillo(3), inicial, 6)).toEqual(inicial);
  });
});

describe('el biestable SR', () => {
  const red = sr('', 's', 'r');
  it('se pone, lo recuerda, se quita y lo recuerda', () => {
    let bits = poner(red, { q: 0, 'q-barra': 1 }, { s: 0, r: 1 });
    expect(bits['q']).toBe(1);
    bits = poner(red, bits, { s: 1 });
    expect(bits['q']).toBe(1);
    bits = poner(red, bits, { r: 0 });
    expect(bits['q']).toBe(0);
    bits = poner(red, bits, { r: 1 });
    expect(bits['q']).toBe(0);
  });

  it('con los dos mandos a 0 da 1 en las dos salidas, y al soltarlos a la vez no se decide', () => {
    const pisado = poner(red, { q: 0, 'q-barra': 1 }, { s: 0, r: 0 });
    expect([pisado['q'], pisado['q-barra']]).toEqual([1, 1]);
    expect(asentar(red, { ...pisado, s: 1, r: 1 }, 1000)).toBeNull();
  });

  it('si uno se suelta un paso antes, gana el que se suelta después', () => {
    const pisado = poner(red, { q: 0, 'q-barra': 1 }, { s: 0, r: 0 });
    const primeroS = pasoDeNand(red, { ...pisado, s: 1 });
    expect(poner(red, primeroS, { r: 1 })['q']).toBe(0);
    const primeroR = pasoDeNand(red, { ...pisado, r: 1 });
    expect(poner(red, primeroR, { s: 1 })['q']).toBe(1);
  });
});

describe('el latch D', () => {
  const red = latch('', 'd', 'permiso');
  it('gasta cuatro NAND', () => {
    expect(red).toHaveLength(4);
  });

  it('copia el dato mientras tiene permiso y lo guarda cuando se lo quitan', () => {
    let bits = poner(red, { q: 0, 'q-barra': 1, pone: 1, quita: 1 }, { d: 1, permiso: 0 });
    expect(bits['q']).toBe(0);
    bits = poner(red, bits, { permiso: 1 });
    expect(bits['q']).toBe(1);
    bits = poner(red, bits, { d: 0 });
    expect(bits['q']).toBe(0);
    bits = poner(red, bits, { d: 1 });
    bits = poner(red, bits, { permiso: 0 });
    expect(poner(red, bits, { d: 0 })['q']).toBe(1);
  });
});

/** Un biestable con un dato guardado y el reloj abajo, quieto. */
function listo(guarda: Bit, d: Bit): Bits {
  const red = biestable('', 'd', 'reloj');
  const bajo = poner(red, Object.fromEntries(red.map(({ salida }) => [salida, 1])), {
    'primero/q': guarda,
    'primero/q-barra': guarda === 1 ? 0 : 1,
    'segundo/q': guarda,
    'segundo/q-barra': guarda === 1 ? 0 : 1,
    d: guarda,
    reloj: 0,
  });
  return poner(red, bajo, { d });
}

describe('el biestable por flanco', () => {
  const red = biestable('', 'd', 'reloj');
  it('gasta nueve NAND: dos latches y un inversor', () => {
    expect(red).toHaveLength(9);
  });

  it.each([
    [0, 1],
    [1, 0],
  ] as const)('guardaba %i, y copia un %i cuando sube el reloj y no antes ni después', (guarda, d) => {
    let bits = listo(guarda, d);
    expect(bits['segundo/q']).toBe(guarda);
    bits = poner(red, bits, { reloj: 1 });
    expect(bits['segundo/q']).toBe(d);
    bits = poner(red, bits, { d: guarda });
    expect(bits['segundo/q']).toBe(d);
    bits = poner(red, bits, { reloj: 0 });
    expect(bits['segundo/q']).toBe(d);
  });

  /** Qué guarda si el dato cambia `antes` pasos antes del flanco; `null` si se queda oscilando. */
  function captura(guarda: Bit, antes: number): Bit | null {
    const nuevo: Bit = guarda === 1 ? 0 : 1;
    let bits = listo(guarda, guarda);
    if (antes >= 0) bits = { ...pasos(red, { ...bits, d: nuevo }, antes), reloj: 1 };
    else bits = { ...pasos(red, { ...bits, reloj: 1 }, -antes), d: nuevo };
    return asentar(red, bits, 200)?.['segundo/q'] ?? null;
  }

  it('necesita el dato quieto desde dos pasos antes del flanco hasta uno después', () => {
    expect([3, 2, 1, 0, -1, -2].map((antes) => captura(0, antes))).toEqual([1, 1, 1, null, 0, 0]);
    expect([3, 2, 1, 0, -1, -2].map((antes) => captura(1, antes))).toEqual([0, 0, null, 1, 1, 1]);
  });

  it('cuanto más justo llega un 0, más tarda en enseñarlo', () => {
    const ultimoCambio = (antes: number): number => {
      let bits: Bits = { ...pasos(red, { ...listo(1, 1), d: 0 }, antes), reloj: 1 };
      let ultimo = 0;
      for (let paso = 1; paso <= 50; paso += 1) {
        const siguientes = pasoDeNand(red, bits);
        if (siguientes['segundo/q'] !== bits['segundo/q']) ultimo = paso;
        bits = siguientes;
      }
      return ultimo;
    };
    expect([6, 5, 4, 3, 2].map(ultimoCambio)).toEqual([3, 3, 3, 5, 6]);
    expect(ultimoCambio(1)).toBe(50);
  });

  it('enseña el dato nuevo a los tres pasos del flanco si llevaba quieto de sobra', () => {
    for (const guarda of [0, 1] as const) {
      const nuevo: Bit = guarda === 1 ? 0 : 1;
      expect(pasos(red, { ...listo(guarda, nuevo), reloj: 1 }, 3)['segundo/q']).toBe(nuevo);
    }
  });
});

describe('el sumador de NAND', () => {
  it.each([4, 8])('de %i cifras suma bien cuando se le deja asentarse', (n) => {
    const red = sumador(n, 'a', 'b', 'cero');
    expect(red).toHaveLength(9 * n);
    for (const [a, b] of [
      [5, 3],
      [2 ** n - 1, 1],
      [0, 0],
      [2 ** n - 1, 2 ** n - 1],
    ] as const) {
      const bits = poner(red, Object.fromEntries(red.map(({ salida }) => [salida, 0])), {
        ...enBits('a', n, a),
        ...enBits('b', n, b),
        cero: 0,
      });
      expect(enNumero('suma', n, bits)).toBe((a + b) % 2 ** n);
    }
  });
});
