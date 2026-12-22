import { describe, expect, it } from 'vitest';
import { avanzar, empezar, giroDe, type Cuenta, type Final } from './cuenta.ts';

type Entrada = Parameters<typeof empezar>[0];

/** Da todos los pasos y devuelve las cuentas intermedias y el final. */
function hastaElFinal(entrada: Entrada): { readonly cuentas: readonly Cuenta[]; readonly final: Final } {
  const cuentas: Cuenta[] = [empezar(entrada)];
  for (;;) {
    const actual = cuentas.at(-1);
    if (actual === undefined) throw new Error('sin cuenta');
    const paso = avanzar(actual, entrada.anchura);
    cuentas.push(paso.cuenta);
    if (paso.final !== null) return { cuentas, final: paso.final };
    if (cuentas.length > 200) throw new Error('la cuenta no termina');
  }
}

const de8 = (operacion: Entrada['operacion'], a: bigint, b: bigint): Entrada => ({
  operacion,
  anchura: 8,
  a,
  b,
});

describe('sumar columna a columna', () => {
  it('127 + 1 arrastra un acarreo por siete columnas y acaba en 0x80', () => {
    const { cuentas, final } = hastaElFinal(de8('add', 0x7fn, 1n));
    expect(cuentas).toHaveLength(9);
    expect(cuentas.map((cuenta) => (cuenta.clase === 'sumar' ? cuenta.acarreo : null))).toEqual([
      0, 1, 1, 1, 1, 1, 1, 1, 0,
    ]);
    expect(final).toEqual({ resultado: 0x80n, otraMitad: null, excepcion: false });
  });

  it('restar empieza por invertir el sustraendo y poner un 1 de acarreo', () => {
    const { cuentas, final } = hastaElFinal(de8('sub', 3n, 5n));
    expect(cuentas[0]).toMatchObject({ clase: 'sumar', y: 5n, invertido: false, acarreo: 0 });
    expect(cuentas[1]).toMatchObject({ clase: 'sumar', y: 0xfan, invertido: true, acarreo: 1, columna: 0 });
    expect(cuentas).toHaveLength(10);
    expect(final.resultado).toBe(0xfen);
  });

  it('CMP hace la resta y no guarda la diferencia; NEG resta de cero', () => {
    expect(hastaElFinal(de8('cmp', 3n, 5n)).final.resultado).toBeNull();
    expect(hastaElFinal(de8('neg', 1n, 77n)).final.resultado).toBe(0xffn);
  });
});

describe('multiplicar sumando copias desplazadas', () => {
  it('sin signo suma una copia por cada bit encendido de B', () => {
    const { cuentas, final } = hastaElFinal(de8('mul', 0xf0n, 0b101n));
    expect(cuentas.map((cuenta) => (cuenta.clase === 'multiplicar' ? cuenta.producto : null))).toEqual([
      0n,
      0xf0n,
      0xf0n,
      0x4b0n,
      0x4b0n,
      0x4b0n,
      0x4b0n,
      0x4b0n,
      0x4b0n,
    ]);
    expect(final).toEqual({ resultado: 0xb0n, otraMitad: 0x04n, excepcion: false });
  });

  it('con signo la última copia se resta, porque el bit más alto de B pesa −128', () => {
    const { cuentas, final } = hastaElFinal(de8('imul', 3n, 0xfen));
    const antes = cuentas.at(-2);
    expect(antes).toMatchObject({ clase: 'multiplicar', columna: 7, producto: 3n * 126n });
    expect(final).toEqual({ resultado: 0xfan, otraMitad: 0xffn, excepcion: false });
  });
});

describe('dividir bajando bits', () => {
  it('sin signo baja un bit del dividendo por paso y resta el divisor cuando cabe', () => {
    const { cuentas, final } = hastaElFinal(de8('div', 100n, 7n));
    expect(cuentas).toHaveLength(9);
    expect(cuentas[4]).toMatchObject({ clase: 'dividir', columna: 4, resto: 6n, cociente: 0n });
    expect(cuentas[5]).toMatchObject({ clase: 'dividir', columna: 5, resto: 5n, cociente: 1n });
    expect(final).toEqual({ resultado: 14n, otraMitad: 2n, excepcion: false });
  });

  it('con signo quita los signos, divide y los pone al final: −7 / 2 es −3 y sobra −1', () => {
    const { cuentas, final } = hastaElFinal(de8('idiv', 0xf9n, 2n));
    expect(cuentas[0]).toMatchObject({ dividendo: 0xf9n, sinSignos: false });
    expect(cuentas[1]).toMatchObject({ dividendo: 7n, divisor: 2n, sinSignos: true, columna: 0 });
    expect(cuentas).toHaveLength(11);
    expect(final).toEqual({ resultado: 0xfdn, otraMitad: 0xffn, excepcion: false });
  });

  it('con dos operandos positivos IDIV no necesita quitar ni poner signos', () => {
    expect(hastaElFinal(de8('idiv', 7n, 2n)).cuentas).toHaveLength(9);
  });

  it('entre cero se para en el primer paso', () => {
    const { cuentas, final } = hastaElFinal(de8('div', 100n, 0n));
    expect(cuentas).toHaveLength(2);
    expect(final).toEqual({ resultado: null, otraMitad: null, excepcion: true });
  });

  it('−128 entre −1 llega hasta el final y descubre que 128 no cabe', () => {
    const { cuentas, final } = hastaElFinal(de8('idiv', 0x80n, 0xffn));
    expect(cuentas).toHaveLength(11);
    expect(cuentas.at(-1)).toMatchObject({ cociente: 128n, resto: 0n });
    expect(final.excepcion).toBe(true);
  });
});

describe('desplazar y rotar de una en una', () => {
  it('SAR copia el bit de signo y SHR mete ceros', () => {
    expect(hastaElFinal(de8('sar', 0x90n, 2n)).final.resultado).toBe(0xe4n);
    expect(hastaElFinal(de8('shr', 0x90n, 2n)).final.resultado).toBe(0x24n);
  });

  it('una cuenta de 32 no mueve nada: el procesador solo mira sus cinco bits de abajo', () => {
    const { cuentas, final } = hastaElFinal({ operacion: 'shl', anchura: 32, a: 1n, b: 32n });
    expect(cuentas).toHaveLength(2);
    expect(final.resultado).toBe(1n);
  });

  it('rotar devuelve por un extremo lo que sale por el otro', () => {
    expect(hastaElFinal(de8('rol', 0x81n, 1n)).final.resultado).toBe(0x03n);
    expect(hastaElFinal(de8('ror', 0x81n, 1n)).final.resultado).toBe(0xc0n);
  });
});

describe('la aguja del círculo', () => {
  it('en 127 + 1 cruza la costura con signo y no la otra', () => {
    const { cuentas } = hastaElFinal(de8('add', 0x7fn, 1n));
    const final = cuentas.at(-1);
    if (final === undefined) throw new Error('sin final');
    expect(giroDe(final, 8)).toEqual({ sinSigno: 128n, conSigno: 128n });
  });

  it('en 1 + (−1) las dos lecturas llegan al 0, una dando la vuelta y la otra volviendo atrás', () => {
    const { cuentas } = hastaElFinal(de8('add', 1n, 0xffn));
    const [antes, final] = cuentas.slice(-2);
    if (antes === undefined || final === undefined) throw new Error('sin final');
    expect(giroDe(antes, 8)).toEqual({ sinSigno: 128n, conSigno: 128n });
    expect(giroDe(final, 8)).toEqual({ sinSigno: 256n, conSigno: 0n });
  });

  it('las cuentas que no suman no mueven la aguja', () => {
    expect(giroDe(empezar(de8('and', 1n, 1n)), 8)).toBeNull();
  });
});
