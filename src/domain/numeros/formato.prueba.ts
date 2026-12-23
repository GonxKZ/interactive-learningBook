import { describe, expect, it } from 'vitest';
import {
  bfloat16,
  binary16,
  binary32,
  binary64,
  bitsDe,
  e4m3,
  e5m2,
  esValido,
  exponenteMayor,
  exponenteMenor,
  ordenDeBits,
  ordenInfinito,
  redondear,
  sesgoDe,
  ulpDe,
  valorDeOrden,
  vecinosDe,
  ventanaDe,
} from './formato.ts';
import type { Formato } from './formato.ts';
import { CERO, deTexto, escribir, racional } from './racional.ts';
import type { Racional } from './racional.ts';

const leer = (texto: string): Racional => {
  const valor = deTexto(texto);
  if (valor === null) throw new Error(texto);
  return valor;
};

/** El de ocho bits del curso de CMU: cuatro de exponente y tres de fracción. */
const ocho: Formato = { exponente: 4, fraccion: 3, subnormales: true };

describe('un formato a medida', () => {
  it('saca el sesgo y los exponentes de cuántos bits tiene', () => {
    expect([sesgoDe(ocho), exponenteMenor(ocho), exponenteMayor(ocho)]).toEqual([7, -6, 7]);
    expect([sesgoDe(binary32), exponenteMenor(binary32), exponenteMayor(binary32)]).toEqual([127, -126, 127]);
    expect([sesgoDe(binary64), exponenteMenor(binary64), exponenteMayor(binary64)]).toEqual([
      1023, -1022, 1023,
    ]);
  });

  it('necesita dos bits de exponente y uno de fracción', () => {
    expect(esValido({ exponente: 2, fraccion: 1, subnormales: true })).toBe(true);
    expect(esValido({ exponente: 1, fraccion: 3, subnormales: true })).toBe(false);
    expect(esValido({ exponente: 4, fraccion: 0, subnormales: true })).toBe(false);
    expect(esValido({ exponente: 4.5, fraccion: 3, subnormales: true })).toBe(false);
    expect(esValido({ exponente: 4, fraccion: 2.5, subnormales: true })).toBe(false);
    expect(esValido({ exponente: 12, fraccion: 3, subnormales: true })).toBe(false);
    expect(esValido({ exponente: 4, fraccion: 53, subnormales: true })).toBe(false);
    expect(esValido(binary64)).toBe(true);
  });

  it('numera sus valores desde el cero hasta el infinito', () => {
    expect(valorDeOrden(ocho, 0n)).toEqual(racional(0n));
    expect(valorDeOrden(ocho, 1n)).toEqual(racional(1n, 512n));
    expect(valorDeOrden(ocho, 7n)).toEqual(racional(7n, 512n));
    expect(valorDeOrden(ocho, 8n)).toEqual(racional(1n, 64n));
    expect(valorDeOrden(ocho, 56n)).toEqual(racional(1n));
    expect(valorDeOrden(ocho, 119n)).toEqual(racional(240n));
    expect(ordenInfinito(ocho)).toBe(120n);
    expect(valorDeOrden(ocho, 120n)).toBeNull();
    expect(valorDeOrden(ocho, 121n)).toBeNull();
    expect(valorDeOrden(ocho, -1n)).toBeNull();
  });

  it('sin subnormales, los que lo serían no valen nada', () => {
    const sin = { ...ocho, subnormales: false };
    expect(valorDeOrden(sin, 0n)).toEqual(racional(0n));
    expect(valorDeOrden(sin, 1n)).toBeNull();
    expect(valorDeOrden(sin, 7n)).toBeNull();
    expect(valorDeOrden(sin, 8n)).toEqual(racional(1n, 64n));
  });
});

describe('la ventana de un número', () => {
  it.each([
    ['6,5', 2],
    ['1', 0],
    ['0,999', -1],
    ['4', 2],
    ['7,999', 2],
    ['0,1', -4],
    ['1/3', -2],
  ])('la de %s empieza en dos elevado a %i', (texto, exponente) => {
    expect(ventanaDe(ocho, leer(texto))).toEqual({ exponente, clase: 'normal' });
  });

  it('por debajo del menor normal es la de los subnormales, y por encima del mayor no hay', () => {
    expect(ventanaDe(ocho, leer('0,01'))).toEqual({ exponente: -6, clase: 'subnormal' });
    expect(ventanaDe(ocho, leer('0'))).toEqual({ exponente: -6, clase: 'subnormal' });
    expect(ventanaDe(ocho, leer('256'))).toEqual({ exponente: 8, clase: 'fuera' });
    expect(ventanaDe(ocho, leer('255'))).toEqual({ exponente: 7, clase: 'normal' });
  });

  it('la distancia entre vecinos se dobla de una ventana a la siguiente', () => {
    expect(ulpDe(ocho, leer('6,5'))).toEqual(racional(1n, 2n));
    expect(ulpDe(ocho, leer('8'))).toEqual(racional(1n));
    expect(ulpDe(ocho, leer('0,001'))).toEqual(racional(1n, 512n));
    expect(ulpDe(ocho, leer('1000'))).toEqual(racional(16n));
  });
});

describe('los vecinos', () => {
  it('son el mismo si el número existe', () => {
    expect(vecinosDe(ocho, leer('6,5'))).toEqual({ abajo: 77n, arriba: 77n });
  });

  it('son dos seguidos si no existe', () => {
    expect(vecinosDe(ocho, leer('0,1'))).toEqual({ abajo: 28n, arriba: 29n });
    expect(vecinosDe({ ...ocho, fraccion: 2 }, leer('6,5'))).toEqual({ abajo: 38n, arriba: 39n });
  });

  it('por encima del mayor, el de arriba es el infinito', () => {
    expect(vecinosDe(ocho, leer('241'))).toEqual({ abajo: 119n, arriba: 120n });
    expect(vecinosDe(ocho, leer('100000'))).toEqual({ abajo: 119n, arriba: 120n });
  });

  it('sin subnormales, los del hueco son el cero y el menor normal', () => {
    const sin = { ...ocho, subnormales: false };
    expect(vecinosDe(sin, leer('0,01'))).toEqual({ abajo: 0n, arriba: 8n });
    expect(vecinosDe(sin, leer('0'))).toEqual({ abajo: 0n, arriba: 0n });
    expect(vecinosDe(sin, leer('1/64'))).toEqual({ abajo: 8n, arriba: 8n });
  });
});

describe('redondear', () => {
  const orden = (texto: string, modo: Parameters<typeof redondear>[2], formato = ocho): bigint =>
    redondear(formato, leer(texto), modo).orden;

  it('elige el más cercano', () => {
    expect(redondear(ocho, leer('0,1'), 'al-par')).toEqual({ negativo: false, orden: 29n, empate: false });
    expect(orden('0,094', 'al-par')).toBe(28n);
  });

  it('en un empate elige el que acaba en cero', () => {
    const siete = { ...ocho, fraccion: 2 };
    expect(redondear(siete, leer('6,5'), 'al-par')).toEqual({ negativo: false, orden: 38n, empate: true });
    expect(redondear(siete, leer('5,5'), 'al-par')).toEqual({ negativo: false, orden: 38n, empate: true });
  });

  it('un número que existe no es un empate con nadie', () => {
    expect(redondear(ocho, leer('6,5'), 'al-par')).toEqual({ negativo: false, orden: 77n, empate: false });
  });

  it('los modos dirigidos miran el signo', () => {
    expect(orden('0,1', 'hacia-cero')).toBe(28n);
    expect(orden('0,1', 'hacia-arriba')).toBe(29n);
    expect(orden('0,1', 'hacia-abajo')).toBe(28n);
    expect(orden('-0,1', 'hacia-cero')).toBe(28n);
    expect(orden('-0,1', 'hacia-arriba')).toBe(28n);
    expect(orden('-0,1', 'hacia-abajo')).toBe(29n);
    expect(redondear(ocho, leer('-0,1'), 'hacia-abajo').negativo).toBe(true);
  });

  it('pasado el mayor, el límite está a media distancia del que vendría después', () => {
    expect(orden('247', 'al-par')).toBe(119n);
    expect(orden('248', 'al-par')).toBe(120n);
    expect(orden('250', 'al-par')).toBe(120n);
    expect(orden('250', 'hacia-cero')).toBe(119n);
    expect(orden('1000', 'al-par')).toBe(120n);
  });

  it('sin subnormales, la mitad del hueco va al cero', () => {
    const sin = { ...ocho, subnormales: false };
    expect(orden('1/128', 'al-par', sin)).toBe(0n);
    expect(orden('0,008', 'al-par', sin)).toBe(8n);
    expect(orden('0,007', 'al-par', sin)).toBe(0n);
  });
});

describe('los bits', () => {
  it('se escriben campo a campo', () => {
    expect(bitsDe(ocho, false, 77n)).toEqual({ signo: '0', exponente: '1001', fraccion: '101' });
    expect(bitsDe(ocho, true, 120n)).toEqual({ signo: '1', exponente: '1111', fraccion: '000' });
    expect(bitsDe(binary32, false, 0x40d00000n)).toEqual({
      signo: '0',
      exponente: '10000001',
      fraccion: '10100000000000000000000',
    });
  });

  it('y se vuelven a leer', () => {
    expect(ordenDeBits({ signo: '1', exponente: '1001', fraccion: '101' })).toBe(77n);
  });
});

describe('los formatos pequeños de las redes neuronales', () => {
  const mayor = (formato: Formato): string =>
    escribir(valorDeOrden(formato, ordenInfinito(formato) - 1n) ?? CERO, 12);

  it('E4M3 usa para números los bits del infinito y llega a 448', () => {
    expect(mayor(e4m3)).toBe('448');
    expect(ordenInfinito(e4m3)).toBe(0x7fn);
    expect(valorDeOrden(e4m3, 0x7fn)).toBeNull();
    expect(ventanaDe(e4m3, leer('300'))).toEqual({ exponente: 8, clase: 'normal' });
    expect(ventanaDe(e4m3, leer('512'))).toEqual({ exponente: 9, clase: 'fuera' });
  });

  it('E5M2 y bfloat16 siguen las reglas de los grandes', () => {
    expect(mayor(e5m2)).toBe('57\u202F344');
    expect(mayor(binary16)).toBe('65\u202F504');
    expect(sesgoDe(bfloat16)).toBe(sesgoDe(binary32));
  });

  it.each([
    ['460', '448'],
    ['463,9', '448'],
    // A 464 hay un empate con el que sería el siguiente, y gana el 448, que acaba en 0.
    ['464', '448'],
    ['464,1', null],
    ['480', null],
    ['9000', null],
  ])('en E4M3, %s se guarda como %s', (escrito, esperado) => {
    const valor = valorDeOrden(e4m3, redondear(e4m3, leer(escrito), 'al-par').orden);
    expect(valor === null ? null : escribir(valor, 12)).toBe(esperado);
  });

  it('en E4M3, hacia cero nunca se pasa del mayor', () => {
    expect(redondear(e4m3, leer('9000'), 'hacia-cero').orden).toBe(0x7en);
    expect(vecinosDe(e4m3, leer('500'))).toEqual({ abajo: 0x7en, arriba: 0x7fn });
  });
});
