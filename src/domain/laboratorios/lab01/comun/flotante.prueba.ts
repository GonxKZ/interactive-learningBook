import { describe, expect, it } from 'vitest';
import {
  compararFlotantes,
  decodificar,
  FORMATOS,
  leerTexto,
  MODOS,
  legible,
  masCorto,
  patronDeTexto,
  redondear,
  siguienteEnLaRegla,
  valorDe,
  type FormatoFlotante,
} from './flotante.ts';
import { decimalCompleto, porPotenciaDeDos, racional } from './racional.ts';

const { 'ocho-bits': F8, binary16: F16, bfloat16: BF16, binary32: F32, binary64: F64 } = FORMATOS;
const leido = (formato: FormatoFlotante, texto: string): bigint => patronDeTexto(formato, texto) ?? -1n;

describe('los formatos', () => {
  it('reparten sus bits como dice la norma', () => {
    const reparto = [F8, F16, BF16, F32, F64].map(
      ({ anchura, bitsExponente, precision, sesgo, eMin, eMax }) => [
        anchura,
        bitsExponente,
        precision,
        sesgo,
        eMin,
        eMax,
      ],
    );
    expect(reparto).toEqual([
      [8, 4, 4, 7, -6, 7],
      [16, 5, 11, 15, -14, 15],
      [16, 8, 8, 127, -126, 127],
      [32, 8, 24, 127, -126, 127],
      [64, 11, 53, 1023, -1022, 1023],
    ]);
  });
});

describe('leer un patrón', () => {
  it('distingue las cinco clases y el NaN que avisa del que no', () => {
    const clases = [0n, 1n, 0x0080_0000n, 0x7f80_0000n, 0x7fc0_0000n].map(
      (patron) => decodificar(F32, patron).clase,
    );
    expect(clases).toEqual(['cero', 'subnormal', 'normal', 'infinito', 'nan']);
    expect(decodificar(F32, 0x7fc0_0000n).avisa).toBe(false);
    expect(decodificar(F32, 0x7f80_0001n).avisa).toBe(true);
    expect(decodificar(F32, 0x7f80_0000n).avisa).toBe(false);
  });

  it('pone el 1 que no está escrito, menos en los subnormales', () => {
    expect(decodificar(F32, 0x3fc0_0000n)).toMatchObject({
      signo: 0,
      exponente: 0,
      significando: 0xc0_0000n,
    });
    expect(decodificar(F32, 0x8000_0001n)).toMatchObject({ signo: 1, exponente: -126, significando: 1n });
  });

  it('da el valor exacto', () => {
    const decimo = valorDe(F64, 0x3fb9_9999_9999_999an);
    expect(decimo === null ? null : decimalCompleto(decimo)).toBe(
      '0,1000000000000000055511151231257827021181583404541015625',
    );
    expect(valorDe(F8, 1n)).toEqual(racional(1n, 512n));
    expect(valorDe(F8, 0xf7n)).toEqual(racional(-240n));
    expect(valorDe(F32, 0x7f80_0000n)).toBeNull();
    expect(valorDe(F32, 0x7fc0_0000n)).toBeNull();
    expect(valorDe(F32, 0x8000_0000n)).toEqual(racional(0n));
  });
});

describe('escribir un número', () => {
  it('se queda con el más cercano', () => {
    expect(leido(F64, '0.1')).toBe(0x3fb9_9999_9999_999an);
    expect(leido(F64, '0,3')).toBe(0x3fd3_3333_3333_3333n);
    expect(leido(F32, '16777217')).toBe(0x4b80_0000n);
    expect(leido(F16, '1.5')).toBe(0x3e00n);
    expect(leido(BF16, '1,5')).toBe(0x3fc0n);
    expect(leido(F8, '15e-1')).toBe(0x3cn);
    expect(leido(F64, '1/3')).toBe(0x3fd5_5555_5555_5555n);
  });

  it('entiende ceros con signo, infinitos, `NaN` y patrones en hexadecimal', () => {
    expect(leido(F32, '-0')).toBe(0x8000_0000n);
    expect(leido(F32, '−0,0')).toBe(0x8000_0000n);
    expect(leido(F32, '+0')).toBe(0n);
    expect(leido(F32, 'inf')).toBe(0x7f80_0000n);
    expect(leido(F32, '−∞')).toBe(0xff80_0000n);
    expect(leido(F32, 'NaN')).toBe(0x7fc0_0000n);
    expect(leido(F32, '0x3F80 0001')).toBe(0x3f80_0001n);
  });

  it('se va a infinito o a cero si se sale del formato', () => {
    expect(leido(F32, '1e39')).toBe(0x7f80_0000n);
    expect(leido(F32, '-1e39')).toBe(0xff80_0000n);
    expect(leido(F32, '1e-50')).toBe(0n);
    expect(leido(F32, '-1e-50')).toBe(0x8000_0000n);
    expect(leido(F64, '-1e-4000')).toBe(0x8000_0000_0000_0000n);
  });

  it('rechaza lo que no es un número, lo que no cabe en un patrón y los exponentes desmedidos', () => {
    for (const texto of ['', 'hola', '1/0', '0x1FFFFFFFF', '1e99999', '.', '1,2,3', '--1', '9'.repeat(500)]) {
      expect(leerTexto(F32, texto)).toBeNull();
      expect(patronDeTexto(F32, texto)).toBeNull();
    }
  });
});

describe('redondear una fracción', () => {
  const entre = racional(0x100_0001n);
  it('en los cuatro modos', () => {
    const [abajo, arriba] = [0x4b80_0000n, 0x4b80_0001n];
    expect(redondear(F32, entre, 'al-par')).toBe(abajo);
    expect(redondear(F32, entre, 'hacia-cero')).toBe(abajo);
    expect(redondear(F32, entre, 'hacia-arriba')).toBe(arriba);
    expect(redondear(F32, entre, 'hacia-abajo')).toBe(abajo);
    const negativo = racional(-0x100_0001n);
    const signo = 0x8000_0000n;
    expect(redondear(F32, negativo, 'hacia-arriba')).toBe(signo | abajo);
    expect(redondear(F32, negativo, 'hacia-abajo')).toBe(signo | arriba);
  });

  it('desborda a infinito o se queda en el mayor, según el modo', () => {
    const enorme = porPotenciaDeDos(1n, 128);
    const [mayor, infinito] = [0x7f7f_ffffn, 0x7f80_0000n];
    expect(redondear(F32, enorme, 'al-par')).toBe(infinito);
    expect(redondear(F32, enorme, 'hacia-cero')).toBe(mayor);
    expect(redondear(F32, enorme, 'hacia-arriba')).toBe(infinito);
    expect(redondear(F32, enorme, 'hacia-abajo')).toBe(mayor);
    // El último número que todavía redondea al mayor, y el empate, que ya se va a infinito.
    expect(redondear(F32, racional((1n << 128n) - (1n << 103n) - 1n), 'al-par')).toBe(mayor);
    expect(redondear(F32, racional((1n << 128n) - (1n << 103n)), 'al-par')).toBe(infinito);
  });

  it('cerca del cero usa los subnormales, y sin ellos cae a cero', () => {
    for (const modo of MODOS) expect(redondear(F32, racional(0n), modo), modo).toBe(0n);
    expect(redondear(F32, porPotenciaDeDos(1n, -149), 'al-par')).toBe(1n);
    expect(redondear(F32, porPotenciaDeDos(1n, -150), 'al-par')).toBe(0n);
    expect(redondear(F32, porPotenciaDeDos(3n, -151), 'al-par')).toBe(1n);
    expect(redondear(F32, porPotenciaDeDos(1n, -127), 'al-par', false)).toBe(0n);
    expect(redondear(F32, porPotenciaDeDos(-1n, -127), 'al-par', false)).toBe(0x8000_0000n);
    expect(redondear(F32, porPotenciaDeDos(1n, -126), 'al-par', false)).toBe(0x0080_0000n);
  });
});

describe('ordenar y recorrer', () => {
  it('compara como C: los dos ceros son iguales y NaN no se ordena con nadie', () => {
    const [cero, menosCero, uno, menosUno, menosDos, nan] = ['0', '-0', '1', '-1', '-2', 'NaN'].map((t) =>
      leido(F32, t),
    );
    const comparar = (a = 0n, b = 0n): string => compararFlotantes(F32, a, b);
    expect(comparar(cero, menosCero)).toBe('igual');
    expect(comparar(uno, uno)).toBe('igual');
    expect(comparar(menosUno, uno)).toBe('menor');
    expect(comparar(uno, menosUno)).toBe('mayor');
    expect(comparar(menosDos, menosUno)).toBe('menor');
    expect(comparar(menosUno, menosDos)).toBe('mayor');
    expect(comparar(cero, uno)).toBe('menor');
    expect(comparar(nan, nan)).toBe('desordenado');
    expect(comparar(uno, nan)).toBe('desordenado');
  });

  it('los vecinos de un número están a un paso, también al cruzar el cero', () => {
    expect(siguienteEnLaRegla(F8, 0x38n, 1)).toBe(0x39n);
    expect(siguienteEnLaRegla(F8, 0x38n, -1)).toBe(0x37n);
    expect(siguienteEnLaRegla(F8, 0n, -1)).toBe(0x81n);
    expect(siguienteEnLaRegla(F8, 0x80n, 1)).toBe(1n);
    expect(siguienteEnLaRegla(F8, 1n, -1)).toBe(0n);
    expect(siguienteEnLaRegla(F8, 0x81n, 1)).toBe(0x80n);
    expect(siguienteEnLaRegla(F8, 0x81n, -1)).toBe(0x82n);
    expect(siguienteEnLaRegla(F8, 0x77n, 1)).toBe(0x78n);
    expect(siguienteEnLaRegla(F8, 0x78n, 1)).toBeNull();
    expect(siguienteEnLaRegla(F8, 0x78n, -1)).toBe(0x77n);
    expect(siguienteEnLaRegla(F8, 0xf8n, -1)).toBeNull();
    expect(siguienteEnLaRegla(F8, 0x7cn, 1)).toBeNull();
  });
});

describe('el número más corto que vuelve al mismo patrón', () => {
  it('es el que escriben los lenguajes', () => {
    expect(masCorto(F64, 0x3fb9_9999_9999_999an)).toBe('0,1');
    expect(masCorto(F64, 0x3fd3_3333_3333_3334n)).toBe('0,30000000000000004');
    expect(masCorto(F32, 0x3dcc_cccdn)).toBe('0,1');
    expect(masCorto(F32, 0x4b80_0000n)).toBe('16\u202F777\u202F216');
    expect(masCorto(F64, 1n)).toBe('5 × 10⁻³²⁴');
    expect(masCorto(F64, 0x7fef_ffff_ffff_ffffn)).toBe('1,7976931348623157 × 10³⁰⁸');
    expect(masCorto(F8, 0xf7n)).toBe('−240');
    expect(masCorto(F32, 0x8000_0000n)).toBe('−0');
    expect(masCorto(F32, 0n)).toBe('0');
    expect(masCorto(F32, 0x7f80_0000n)).toBe('+∞');
    expect(masCorto(F32, 0xff80_0000n)).toBe('−∞');
    expect(masCorto(F32, 0x7fc0_0000n)).toBe('`NaN`');
  });

  it('los enteros se enseñan con todas sus cifras, hasta 10²¹', () => {
    expect([masCorto(F32, 0x5000_0000n), legible(F32, 0x5000_0000n)]).toEqual([
      '8\u202F589\u202F935\u202F000',
      '8\u202F589\u202F934\u202F592',
    ]);
    expect(legible(F32, 0xcb80_0000n)).toBe('−16\u202F777\u202F216');
    expect(legible(F64, 0x4440_0000_0000_0000n)).toBe(
      '590\u202F295\u202F810\u202F358\u202F705\u202F651\u202F712',
    );
    expect([0x4450_0000_0000_0000n, 0xc450_0000_0000_0000n].map((patron) => legible(F64, patron))).toEqual([
      '1,1805916207174113 × 10²¹',
      '−1,1805916207174113 × 10²¹',
    ]);
  });

  it('en los formatos pequeños se enseña entero, para no confundirlo con lo que pidió el lector', () => {
    expect([masCorto(F8, 0x1dn), legible(F8, 0x1dn)]).toEqual(['0,1', '0,1015625']);
    expect([1n, 0x81n, 0x77n].map((patron) => legible(F8, patron))).toEqual([
      '0,001953125',
      '−0,001953125',
      '240',
    ]);
    expect([0n, 0x80n, 0x78n, 0x7cn].map((patron) => legible(F8, patron))).toEqual([
      '0',
      '−0',
      '+∞',
      '`NaN`',
    ]);
    // El menor de binary16 tiene 24 decimales, y entero no se puede leer.
    expect(legible(F16, 1n)).toBe(masCorto(F16, 1n));
    expect(legible(F16, 0x2e66n)).toBe('0,0999755859375');
    expect(legible(F64, 0x3fb9_9999_9999_999an)).toBe('0,1');
  });
});
