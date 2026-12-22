import { describe, expect, it } from 'vitest';
import { calcular, compilar, escribirSentencia, interpretar } from './programa.ts';
import type { Orden, Sentencia } from './programa.ts';

const programa = (texto: string): readonly Sentencia[] => {
  const leido = interpretar(texto);
  if ('error' in leido) throw new Error(leido.error);
  return leido.programa;
};

/** Lo que sale por el bus, en corto: «lee LUCES», «escribe LUCES». */
const accesos = (ordenes: readonly Orden[]): readonly string[] =>
  ordenes.flatMap(({ hace, registro }) =>
    hace === 'leer' || hace === 'preguntar'
      ? [`lee ${registro}`]
      : hace === 'escribir'
        ? [`escribe ${registro}`]
        : [],
  );

describe('interpretar', () => {
  it.each<[string, Sentencia]>([
    ['LUCES = 1;', { tipo: 'escribir', registro: 'LUCES', valor: 1 }],
    ['PONER = 0x20;', { tipo: 'escribir', registro: 'PONER', valor: 32 }],
    ['LUCES |= 2;', { tipo: 'poner-bits', registro: 'LUCES', bits: 2 }],
    ['LUCES &= ~4;', { tipo: 'quitar-bits', registro: 'LUCES', bits: 4 }],
    ['x = DATO;', { tipo: 'leer', registro: 'DATO' }],
    ['DATO;', { tipo: 'tirar', registro: 'DATO' }],
    ['while ((ESTADO & 1) == 0) {}', { tipo: 'esperar', registro: 'ESTADO', bits: 1 }],
  ])('entiende «%s»', (texto, sentencia) => {
    expect(interpretar(texto)).toEqual({ programa: [sentencia] });
  });

  it('se salta las líneas en blanco y los espacios de más', () => {
    expect(programa('\n  LUCES=1 ;\n\n x =DATO; \n')).toEqual([
      { tipo: 'escribir', registro: 'LUCES', valor: 1 },
      { tipo: 'leer', registro: 'DATO' },
    ]);
  });

  it.each([
    ['LUCES = 1', 'Línea 1: falta el punto y coma.'],
    ['LUCES = 1;\nFAROS = 1;', 'Línea 2: no hay ningún registro que se llame «FAROS».'],
    ['LUCES = 256;', 'Línea 1: los registros son de 8 bits, así que el número va de 0 a 255.'],
    ['  LUCES + 1;  ', 'Línea 1: no entiendo «LUCES + 1;».'],
    ['LUCES = 1; más', 'Línea 1: falta el punto y coma.'],
    ['   \n ', 'Escribe al menos una sentencia.'],
    ['', 'Escribe al menos una sentencia.'],
  ])('explica qué está mal en «%s»', (texto, error) => {
    expect(interpretar(texto)).toEqual({ error });
  });

  it('no admite programas más largos de lo que cabe en la pantalla', () => {
    expect(interpretar('LUCES = 1;\n'.repeat(9))).toEqual({ error: 'Como mucho, ocho sentencias.' });
    expect(interpretar('LUCES = 1;\n'.repeat(8))).toHaveProperty('programa.length', 8);
  });
});

describe('escribirSentencia', () => {
  it('escribe los números pequeños en decimal y los demás en hexadecimal', () => {
    expect(escribirSentencia({ tipo: 'escribir', registro: 'PONER', valor: 9 })).toBe('PONER = 9;');
    expect(escribirSentencia({ tipo: 'escribir', registro: 'PONER', valor: 10 })).toBe('PONER = 0x0a;');
  });
});

describe('compilar con volatile', () => {
  it('hace cada acceso que está escrito', () => {
    const texto = 'LUCES = 1;\nLUCES = 0;\nLUCES |= 2;\nx = DATO;\nDATO;';
    expect(accesos(compilar(programa(texto), true))).toEqual([
      'escribe LUCES',
      'escribe LUCES',
      'lee LUCES',
      'escribe LUCES',
      'lee DATO',
      'lee DATO',
    ]);
  });

  it('vuelve a preguntar mientras espera', () => {
    expect(compilar(programa('while ((ESTADO & 1) == 0) {}'), true)).toEqual([
      { hace: 'preguntar', registro: 'ESTADO', bits: 1, sentencia: 0 },
    ]);
  });
});

const sin = (texto: string) => compilar(programa(texto), false);

describe('compilar sin volatile', () => {
  it('lee una sola vez y decide con lo que leyó', () => {
    expect(sin('while ((ESTADO & 1) == 0) {}')).toEqual([
      { hace: 'leer', registro: 'ESTADO', sentencia: 0 },
      { hace: 'decidir', registro: 'ESTADO', bits: 1, de: 'la-copia', poner: 0, quitar: 0, sentencia: 0 },
    ]);
  });

  it('no repite una lectura si ya sabe lo que hay', () => {
    expect(accesos(sin('x = DATO;\nx = DATO;'))).toEqual(['lee DATO']);
    expect(accesos(sin('LUCES = 1;\nx = LUCES;'))).toEqual(['escribe LUCES']);
    expect(accesos(sin('x = LUCES;\nLUCES |= 1;'))).toEqual(['lee LUCES', 'escribe LUCES']);
  });

  it('quita la escritura que otra tapa sin que nadie la haya leído', () => {
    expect(accesos(sin('LUCES = 1;\nLUCES = 0;\nLUCES = 1;'))).toEqual(['escribe LUCES']);
    expect(accesos(sin('LUCES |= 1;\nLUCES |= 2;'))).toEqual(['lee LUCES', 'escribe LUCES']);
  });

  it('junta en una sola escritura los bits de las dos', () => {
    expect(sin('LUCES |= 1;\nLUCES &= ~4;').at(-1)).toEqual({
      hace: 'escribir',
      registro: 'LUCES',
      de: 'la-copia',
      poner: 1,
      quitar: 4,
      quiere: 5,
      tapa: [0],
      sentencia: 1,
    });
  });

  it('no quita una escritura por otra que va a un registro distinto', () => {
    expect(accesos(sin('LUCES = 1;\nPONER = 1;'))).toEqual(['escribe LUCES', 'escribe PONER']);
  });

  it('no quita una escritura que está antes de una espera', () => {
    const texto = 'LUCES = 1;\nwhile ((ESTADO & 1) == 0) {}\nLUCES = 0;';
    expect(accesos(sin(texto))).toEqual(['escribe LUCES', 'lee ESTADO', 'escribe LUCES']);
  });

  it('si ya sabe el valor, decide sin leer', () => {
    expect(sin('LUCES = 3;\nwhile ((LUCES & 4) == 0) {}').at(-1)).toEqual({
      hace: 'decidir',
      registro: 'LUCES',
      bits: 4,
      de: 'una-constante',
      valor: 3,
      sentencia: 1,
    });
    expect(sin('LUCES = 3;\nLUCES &= ~1;')).toEqual([
      {
        hace: 'escribir',
        registro: 'LUCES',
        de: 'una-constante',
        valor: 2,
        quiere: 255,
        tapa: [0],
        sentencia: 1,
      },
    ]);
  });

  it('quita la espera si sabe que el bit ya está a 1', () => {
    expect(sin('LUCES = 3;\nwhile ((LUCES & 1) == 0) {}\nLUCES = 0;')).toEqual([
      {
        hace: 'escribir',
        registro: 'LUCES',
        de: 'una-constante',
        valor: 0,
        quiere: 255,
        tapa: [0],
        sentencia: 2,
      },
    ]);
    expect(sin('LUCES |= 1;\nwhile ((LUCES & 3) == 0) {}').map(({ hace }) => hace)).toEqual([
      'leer',
      'escribir',
    ]);
  });

  it('quita la lectura que nadie usa', () => {
    expect(sin('DATO;')).toEqual([]);
    expect(accesos(sin('LUCES |= 1;\nLUCES = 4;'))).toEqual(['escribe LUCES']);
  });

  it('conserva la lectura que solo sirve para una espera o para x', () => {
    expect(accesos(sin('LUCES |= 1;\nx = LUCES;\nLUCES = 4;'))).toEqual(['lee LUCES', 'escribe LUCES']);
    expect(accesos(sin('while ((LUCES & 1) == 0) {}\nLUCES = 4;'))).toEqual(['lee LUCES', 'escribe LUCES']);
  });

  it('no escribe lo que ya estaba', () => {
    expect(accesos(sin('LUCES |= 0;'))).toEqual([]);
    expect(accesos(sin('LUCES = 1;\nwhile ((ESTADO & 1) == 0) {}\nLUCES |= 1;'))).toEqual([
      'escribe LUCES',
      'lee ESTADO',
    ]);
  });

  it('al repetir una escritura con la misma constante, la hace una vez', () => {
    expect(accesos(sin('LUCES = 1;\nwhile ((ESTADO & 1) == 0) {}\nLUCES = 1;'))).toEqual([
      'escribe LUCES',
      'lee ESTADO',
    ]);
  });

  it('en AVISOS, un = solo quiere borrar los bits que nombra', () => {
    const quiere = (texto: string) =>
      sin(texto).flatMap((orden) => (orden.hace === 'escribir' ? [orden.quiere] : []));
    expect(quiere('AVISOS = 5;\nLUCES = 5;')).toEqual([5, 255]);
  });

  it('no lee si va a cambiar los ocho bits', () => {
    expect(accesos(sin('LUCES |= 255;'))).toEqual(['escribe LUCES']);
    expect(accesos(sin('LUCES &= ~0xf0;\nLUCES |= 0x0f;'))).toEqual(['escribe LUCES']);
  });
});

describe('calcular', () => {
  it('cambia solo los bits pedidos de lo que se leyó', () => {
    expect(calcular({ de: 'la-copia', poner: 1, quitar: 8 }, 0b1010)).toBe(0b0011);
    expect(calcular({ de: 'una-constante', valor: 7 }, 0b1010)).toBe(7);
  });
});

describe('los números, como los escribe C', () => {
  it.each([
    ['PONER = 1u;', { tipo: 'escribir', registro: 'PONER', valor: 1 }],
    ['PONER = 1u << 1;', { tipo: 'escribir', registro: 'PONER', valor: 2 }],
    ['PONER = (3 << 0x2u);', { tipo: 'escribir', registro: 'PONER', valor: 12 }],
    ['LUCES |= 1U << 7;', { tipo: 'poner-bits', registro: 'LUCES', bits: 128 }],
    ['LUCES &= ~(1u << 3);', { tipo: 'quitar-bits', registro: 'LUCES', bits: 8 }],
    ['while ((ESTADO & 1u << 5) == 0u) {}', { tipo: 'esperar', registro: 'ESTADO', bits: 32 }],
    ['LUCES = 0;', { tipo: 'escribir', registro: 'LUCES', valor: 0 }],
    ['LUCES = 0x0F; // las cuatro de abajo', { tipo: 'escribir', registro: 'LUCES', valor: 15 }],
  ])('%s', (texto, sentencia) => {
    expect(interpretar(texto)).toEqual({ programa: [sentencia] });
  });

  it.each([
    ['LUCES = 010;', 'en C, un número que empieza por 0 va en base 8. Quita el cero o escríbelo con 0x.'],
    ['LUCES = 1 << 01;', 'en C, un número que empieza por 0 va en base 8. Quita el cero o escríbelo con 0x.'],
    ['PONER = 1u << 8;', 'los registros son de 8 bits, así que el número va de 0 a 255.'],
    ['x = 5;', '«x» solo sirve para recoger lo que se lee, como en «x = LUCES;».'],
    ['LU CES = 16;', 'no entiendo «LU CES = 16;».'],
    ['LUCES = 1 6;', 'no entiendo «LUCES = 1 6;».'],
    ['LUCES &= ~1u << 3;', 'no entiendo «LUCES &= ~1u << 3;».'],
    ['LUCES = 1 // azul;', 'falta el punto y coma.'],
    ['LUCES = #1;', 'no entiendo «LUCES = #1;».'],
    ['LUCES = #1', 'falta el punto y coma.'],
  ])('no acepta «%s»', (texto, error) => {
    expect(interpretar(texto)).toEqual({ error: `Línea 1: ${error}` });
  });

  it('una línea que solo lleva un comentario no cuenta', () => {
    expect(interpretar('// primero, la azul\nLUCES = 1;')).toEqual(interpretar('LUCES = 1;'));
  });
});

describe('qué escrituras tapa otra', () => {
  const tapadas = (texto: string) =>
    sin(texto).flatMap((orden) => (orden.hace === 'escribir' ? [orden.tapa] : []));

  it('apunta todas las que van dentro de la última', () => {
    expect(tapadas('LUCES |= 1;\nLUCES |= 2;\nLUCES |= 4;')).toEqual([[0, 1]]);
    expect(tapadas('LUCES = 1;\nPONER = 1;')).toEqual([[], []]);
  });
});
