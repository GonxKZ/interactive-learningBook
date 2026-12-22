import { describe, expect, test } from 'vitest';
import type { TipoDeBytes } from './formatos.ts';
import { esTipoDeBytes, TIPOS_DE_BYTES } from './formatos.ts';
import {
  alLado,
  bienEscrito,
  enMemoria,
  enEspanol,
  explicarBit,
  notaAlGuardar,
  patronDeBytes,
  leerPatron,
  mismaAnchura,
  mitadDe,
  mitadDeAbajo,
  patronDe,
  regla,
} from './valores.ts';
import type { Patron } from './valores.ts';

function patron(tipo: TipoDeBytes, escrito: string): Patron {
  const resultado = patronDe(tipo, escrito);
  if ('error' in resultado) throw new Error(resultado.error);
  return resultado;
}
const hexadecimal = ({ bits, anchura }: Patron) => bits.toString(16).padStart(anchura / 4, '0');
const leer = (tipo: TipoDeBytes, escrito: string) => leerPatron(tipo, patron(tipo, escrito));

test('los catorce tipos de la referencia', () => {
  expect(TIPOS_DE_BYTES).toHaveLength(14);
  expect(TIPOS_DE_BYTES.every(esTipoDeBytes)).toBe(true);
  expect(esTipoDeBytes('float80')).toBe(false);
  expect(esTipoDeBytes('toString')).toBe(false);
});

describe('patronDe', () => {
  test.each([
    ['uint8', '255', 'ff'],
    ['int8', '-2', 'fe'],
    ['int8', '-128', '80'],
    ['uint16', '1024', '0400'],
    ['uint32', '65 536', '00010000'],
    ['int32', '-1', 'ffffffff'],
    ['uint64', '18446744073709551615', 'ffffffffffffffff'],
    ['int64', '-9223372036854775808', '8000000000000000'],
    ['uint32', '0xdeadbeef', 'deadbeef'],
    ['float32', '0,1', '3dcccccd'],
    ['float32', '-0', '80000000'],
    ['float32', 'NaN', '7fc00000'],
    ['float16', 'nan', '7e00'],
    ['float64', 'infinito', '7ff0000000000000'],
    ['float64', '-∞', 'fff0000000000000'],
    ['float32', '-Infinity', 'ff800000'],
    ['bfloat16', '+inf', '7f80'],
    ['utf8', 'ñ', 'c3b1'],
    ['utf8', ' ', '20'],
    ['utf16', '😀', 'd83dde00'],
  ] as const)('%s %s es 0x%s', (tipo, escrito, esperado) => {
    expect(hexadecimal(patron(tipo, escrito))).toBe(esperado);
  });

  test.each([
    ['uint8', '256', '256 no cabe en uint8, que va de 0 a 255.'],
    ['uint8', '-1', '−1 no cabe en uint8, que va de 0 a 255.'],
    ['int8', '128', '128 no cabe en int8, que va de −128 a 127.'],
    ['int16', '-32769', '−32\u202F769 no cabe en int16, que va de −32\u202F768 a 32\u202F767.'],
    ['uint8', '1,5', '«1,5» no es un número entero.'],
    ['float32', 'hola', '«hola» no es un número.'],
    ['float32', '', 'Falta el número.'],
    ['int8', '  ', 'Falta el número.'],
    ['utf8', '', 'Falta el texto.'],
    ['utf8', 'a\ud83d', 'El texto lleva media pareja de UTF-16, que no es ningún carácter.'],
    ['utf8', 'diecisiete bytes!', 'Ocupa 17 bytes y aquí caben 16.'],
  ] as const)('%s no admite «%s»', (tipo, escrito, error) => {
    expect(patronDe(tipo, escrito)).toEqual({ error });
  });

  test('caben justo dieciséis bytes de texto', () => {
    expect(patron('utf8', 'dieciséis bytes').anchura).toBe(128);
  });
});

describe('leerPatron, enteros', () => {
  test('un entero pequeño es la suma de los pesos de sus unos', () => {
    const { valor, exacto, union, terminos } = leer('int8', '-2');
    expect({ valor, exacto, union }).toEqual({ valor: '-2', exacto: null, union: '+' });
    expect(terminos.map(({ texto }) => texto)).toEqual(['−128', '64', '32', '16', '8', '4', '2']);
    expect(terminos[0]).toEqual({
      clase: 'signo',
      texto: '−128',
      nombre: 'bit 7',
      detalle: '',
      mascara: 0x80n,
    });
    expect(terminos[1]).toEqual({
      clase: 'valor',
      texto: '64',
      nombre: 'bit 6',
      detalle: '',
      mascara: 0x40n,
    });
  });

  test('uno grande, la de sus bytes', () => {
    expect(leer('int32', '-2').terminos.map(({ texto }) => texto)).toEqual([
      '−1 × 2²⁴',
      '255 × 2¹⁶',
      '255 × 2⁸',
      '254',
    ]);
    expect(leer('uint32', '65536').terminos).toEqual([
      { clase: 'valor', texto: '1 × 2¹⁶', nombre: 'bits 23 a 16', detalle: '', mascara: 0xff0000n },
    ]);
    expect(leer('int32', '-1').terminos[0]).toMatchObject({ clase: 'signo', nombre: 'bits 31 a 24' });
    expect(leer('int32', '0x7f000000').terminos[0]).toMatchObject({ clase: 'valor', texto: '127 × 2²⁴' });
  });

  test('el cero no suma nada', () => {
    expect(leer('uint16', '0').terminos).toEqual([
      { clase: 'valor', texto: '0', nombre: 'ningún bit a 1', detalle: '', mascara: 0xffffn },
    ]);
  });

  test('con signo, el bit más alto es un campo aparte', () => {
    expect(leer('int8', '5').campos).toEqual([
      { clase: 'signo', nombre: 'el del signo', mascara: 0x80n },
      { clase: 'valor', nombre: '', mascara: 0x7fn },
    ]);
    expect(leer('uint8', '5').campos).toEqual([{ clase: 'valor', nombre: '', mascara: 0xffn }]);
  });

  test.each([
    ['uint8', '5', 0xf8n, 'Le bastan 3 bits: los 5 ceros de la izquierda no cambian el valor.'],
    ['uint8', '1', 0xfen, 'Le basta 1 bit: los 7 ceros de la izquierda no cambian el valor.'],
    ['uint8', '127', 0x80n, 'Le bastan 7 bits: el cero de la izquierda no cambia el valor.'],
    ['uint8', '200', 0n, 'Usa los 8 bits.'],
    ['uint8', '255', 0n, 'Es el mayor que cabe en uint8.'],
    ['uint8', '0', 0xffn, 'Todos los bits están a 0.'],
    ['int8', '5', 0x78n, 'Le bastan 4 bits con el del signo: los 4 ceros que lo siguen no cambian el valor.'],
    ['int8', '-2', 0x7en, 'Le bastan 2 bits con el del signo: los 6 unos que lo siguen lo repiten.'],
    ['int8', '-64', 0x40n, 'Le bastan 7 bits con el del signo: el uno que lo sigue lo repite.'],
    ['int8', '-1', 0x7fn, 'Le basta 1 bit, el del signo: los 7 unos que lo siguen lo repiten.'],
    ['int8', '0', 0x7fn, 'Todos los bits están a 0.'],
    ['int8', '-128', 0n, 'Es el menor que cabe en int8.'],
    ['int8', '127', 0n, 'Es el mayor que cabe en int8.'],
    ['int8', '-100', 0n, 'Usa los 8 bits.'],
  ] as const)('en %s, los bits que le sobran a %s', (tipo, escrito, relleno, nota) => {
    expect(leer(tipo, escrito)).toMatchObject({ relleno, nota });
  });
});

describe('leerPatron, coma flotante', () => {
  test('un número normal es signo × potencia de 2 × 1 y pico', () => {
    const { valor, exacto, union, campos, terminos, relleno, nota } = leer('float32', '0.1');
    expect(valor).toBe('0.1');
    expect(exacto).toBe('0.100000001490116119384765625');
    expect(union).toBe('×');
    expect(relleno).toBe(0n);
    expect(campos).toEqual([
      { clase: 'signo', nombre: 'el signo', mascara: 0x80000000n },
      { clase: 'exponente', nombre: 'del exponente', mascara: 0x7f800000n },
      { clase: 'fraccion', nombre: 'de la fracción', mascara: 0x007fffffn },
    ]);
    expect(terminos).toEqual([
      { clase: 'signo', texto: '+1', nombre: 'signo', detalle: '0', mascara: 0x80000000n },
      { clase: 'exponente', texto: '2⁻⁴', nombre: 'exponente', detalle: '123 − 127', mascara: 0x7f800000n },
      {
        clase: 'fraccion',
        texto: '1,60000002384…',
        nombre: 'fracción',
        detalle: '1 + 5\u202F033\u202F165/2²³',
        mascara: 0x007fffffn,
      },
    ]);
    expect(nota).toBe('De aquí al siguiente float32 hay 7,45… ×\u00a010⁻⁹.');
  });

  test('si se escribe con todas sus cifras no hace falta repetirlas', () => {
    expect(leer('float32', '-2.5')).toMatchObject({ valor: '-2.5', exacto: null });
    expect(leer('float32', '-2.5').terminos.map(({ texto }) => texto)).toEqual(['−1', '2¹', '1,25']);
    expect(leer('float32', '1').terminos.map(({ detalle }) => detalle)).toEqual([
      '0',
      '127 − 127',
      '1 + 0/2²³',
    ]);
  });

  test('si tiene más de sesenta cifras, se queda en treinta', () => {
    expect(leer('float32', '1e-45').exacto).toBe('1.40129846432481707092372958328…e-45');
    expect(leer('float64', '0.1').exacto).toBe('0.1000000000000000055511151231257827021181583404541015625');
  });

  test('un subnormal va sin el 1 delante', () => {
    const { terminos, nota } = leer('float16', '6e-8');
    expect(terminos[1]).toMatchObject({ texto: '2⁻¹⁴', detalle: '1 − 15' });
    expect(terminos[2]).toMatchObject({ texto: '0,0009765625', detalle: '0 + 1/2¹⁰' });
    expect(nota).toBe(
      'Es subnormal: con el exponente a cero, la potencia ya no baja más y la fracción va sin el 1 delante.',
    );
  });

  test('el cero, el infinito y lo que no es un número', () => {
    expect(leer('float32', '0')).toMatchObject({
      valor: '0',
      exacto: null,
      nota: 'Todos los bits están a 0. Un exponente a cero cuenta como un 1 y quita el 1 de delante de la fracción: queda 0 × 2⁻¹²⁶.',
    });
    expect(leer('float32', '-0')).toMatchObject({
      valor: '-0',
      exacto: null,
      nota: 'Es el cero negativo. Al compararlo con el 0 sale igual.',
    });
    expect(leer('float32', '-inf')).toMatchObject({
      valor: '-Infinity',
      exacto: null,
      nota: 'Aquí se llega al pasar del mayor número que cabe, o al dividir entre 0.',
      terminos: [
        { clase: 'signo', texto: '−1' },
        {
          clase: 'exponente',
          texto: '∞',
          nombre: 'infinito',
          detalle: 'exponente a unos y fracción a cero',
          mascara: 0x7fffffffn,
        },
      ],
    });
    expect(leer('float32', 'nan')).toMatchObject({
      valor: 'NaN',
      exacto: null,
      nota: 'No es ningún número. Sale al dividir 0 entre 0, y no es igual a nada, ni siquiera a sí mismo.',
      terminos: [
        {
          clase: 'exponente',
          texto: 'NaN',
          nombre: 'no es un número',
          detalle: 'exponente a unos y algún uno en la fracción',
          mascara: 0x7fffffffn,
        },
      ],
    });
  });
});

describe('leerPatron, texto', () => {
  test('cada carácter con sus bytes', () => {
    const { valor, exacto, union, campos, terminos, relleno, nota } = leer('utf8', 'ñ');
    expect({ valor, exacto, union }).toEqual({ valor: 'ñ', exacto: null, union: '' });
    expect(campos).toEqual([
      { clase: 'marca', nombre: 'de marca', mascara: 0b1110_0000_1100_0000n },
      { clase: 'codigo', nombre: 'del código', mascara: 0b0001_1111_0011_1111n },
    ]);
    expect(terminos).toEqual([
      { clase: 'codigo', texto: 'ñ', nombre: 'U+00F1', detalle: '2 bytes', mascara: 0xffffn },
    ]);
    // U+00F1 son ocho bits y en dos bytes caben once.
    expect(relleno).toBe(0b0001_1100_0000_0000n);
    expect(nota).toBe(
      'Los bits de marca dicen dónde empieza cada carácter y cuántos bytes ocupa. Los demás dicen cuál es.',
    );
  });

  test('en ASCII, un byte por carácter', () => {
    const { terminos, nota } = leer('utf8', 'A ');
    expect(terminos.map(({ texto, detalle }) => [texto, detalle])).toEqual([
      ['A', '1 byte'],
      ['␣', '1 byte'],
    ]);
    expect(terminos[1]?.mascara).toBe(0xffn);
    expect(nota).toBe('Cada carácter ocupa un byte, el mismo que en ASCII.');
  });

  test('lo que no se dibuja se nombra por su código', () => {
    const { terminos } = leer('utf8', '\n\u200d\u0301');
    expect(terminos.map(({ texto, nombre }) => [texto, nombre])).toEqual([
      ['␊', 'U+000A'],
      ['', 'U+200D'],
      ['◌\u0301', 'U+0301'],
    ]);
    expect(leer('utf8', '\u007f\u0085\u00a0').terminos.map(({ texto }) => texto)).toEqual(['␡', '', '']);
  });

  test('los bytes que no forman ningún carácter lo dicen', () => {
    const { valor, campos, terminos, relleno, nota } = leerPatron('utf8', { bits: 0xc341n, anchura: 16 });
    expect(valor).toBe('\ufffdA');
    expect(campos).toContainEqual({ clase: 'roto', nombre: 'suelto', mascara: 0xff00n });
    expect(terminos[0]).toEqual({
      clase: 'roto',
      texto: '\ufffd',
      nombre: 'ningún carácter',
      detalle: '1 byte',
      mascara: 0xff00n,
    });
    expect(relleno).toBe(0n);
    expect(nota).toBe(
      'Hay bytes que no forman ningún carácter, y al leerlos se pone � en su lugar. El primero es c3. Aquí empieza un carácter de 2 bytes y falta alguno de los de detrás.',
    );
  });

  test('UTF-16', () => {
    expect(leer('utf16', '€').nota).toBe('Cada carácter ocupa una unidad de 16 bits.');
    expect(leer('utf16', '€').relleno).toBe(0xc000n);
    const { campos, terminos, nota, relleno } = leer('utf16', '😀');
    expect(terminos).toEqual([
      { clase: 'codigo', texto: '😀', nombre: 'U+1F600', detalle: '4 bytes', mascara: 0xffffffffn },
    ]);
    expect(campos[0]).toEqual({ clase: 'marca', nombre: 'de marca', mascara: 0xfc00fc00n });
    expect(relleno).toBe(0n);
    expect(nota).toBe(
      'Lo que pasa de U+FFFF ocupa dos unidades de 16 bits, y los bits de marca dicen cuál es la primera.',
    );
  });
});

describe('explicarBit', () => {
  test.each([
    ['uint8', '2', 6, 'Bit 6. Pesa 64, que es 2⁶. Si fuera 1, el valor sería 66.'],
    ['uint8', '2', 1, 'Bit 1. Pesa 2, que es 2¹. Si fuera 0, el valor sería 0.'],
    [
      'int8',
      '-2',
      7,
      'Bit 7, el del signo. Pesa −128, que es −2⁷: en un entero con signo, el primer bit resta. Si fuera 0, el valor sería 126.',
    ],
    [
      'uint32',
      '0',
      31,
      'Bit 31. Pesa 2\u202F147\u202F483\u202F648, que es 2³¹. Si fuera 1, el valor sería 2\u202F147\u202F483\u202F648.',
    ],
    ['float32', '0.1', 31, 'Bit 31, el signo. Un 1 lo hace negativo. Si fuera 1, el valor sería −0,1.'],
    ['float32', '0.5', 24, 'Bit 24, del exponente. Pesa 2, que es 2¹. Si fuera 0, el valor sería 0,125.'],
    ['float32', '1', 22, 'Bit 22, de la fracción. Pesa 1/2, que es 2⁻¹. Si fuera 1, el valor sería 1,5.'],
    [
      'float32',
      '1',
      13,
      'Bit 13, de la fracción. Pesa 1/1024, que es 2⁻¹⁰. Si fuera 1, el valor sería 1,0009766.',
    ],
    ['float32', '1', 0, 'Bit 0, de la fracción. Pesa 2⁻²³. Si fuera 1, el valor sería 1,0000001.'],
    [
      'float32',
      '1',
      30,
      'Bit 30, del exponente. Pesa 128, que es 2⁷. Si fuera 1, el valor sería infinito. El exponente quedaría entero a unos, y eso está reservado para el infinito y para NaN.',
    ],
    [
      'float32',
      '1.5',
      30,
      'Bit 30, del exponente. Pesa 128, que es 2⁷. Si fuera 1, el valor sería NaN. El exponente quedaría entero a unos, y eso está reservado para el infinito y para NaN.',
    ],
    [
      'float32',
      '-1',
      30,
      'Bit 30, del exponente. Pesa 128, que es 2⁷. Si fuera 1, el valor sería −infinito. El exponente quedaría entero a unos, y eso está reservado para el infinito y para NaN.',
    ],
    ['float32', 'nan', 31, 'Bit 31, el signo. En NaN no cambia nada: no es ni positivo ni negativo.'],
    ['float32', 'inf', 31, 'Bit 31, el signo. Un 1 lo hace negativo. Si fuera 1, el valor sería −infinito.'],
    ['float32', 'inf', 30, 'Bit 30, del exponente. Pesa 128, que es 2⁷. Si fuera 0, el valor sería 1.'],
    [
      'utf8',
      'ñ',
      15,
      'Bit 7 del byte +0, de marca. Los unos seguidos dicen que el carácter ocupa 2 bytes. Si fuera 0, se leería «C�».',
    ],
    [
      'utf8',
      'ñ',
      13,
      'Bit 5 del byte +0, de marca. Los unos seguidos dicen que el carácter ocupa 2 bytes. Si fuera 1, se leería «�».',
    ],
    [
      'utf8',
      'ñ',
      6,
      'Bit 6 del byte +1, de marca. Un byte que empieza por 10 sigue al anterior. Si fuera 1, se leería «��».',
    ],
    ['utf8', 'ñ', 8, 'Bit 0 del byte +0, del código. Pesa 64 en U+00F1. Si fuera 0, se leería «±».'],
    ['utf8', 'ñ', 4, 'Bit 4 del byte +1, del código. Pesa 16 en U+00F1. Si fuera 0, se leería «á».'],
    [
      'utf8',
      'A',
      7,
      'Bit 7, de marca. Un 0 delante dice que el carácter ocupa un solo byte. Si fuera 1, se leería «�».',
    ],
    ['utf16', '€', 13, 'Bit 13, del código. Pesa 8192 en U+20AC. Si fuera 0, se leería «¬».'],
    [
      'utf16',
      '😀',
      31,
      'Bit 15 de la unidad que empieza en +0, de marca. 110110 dice que es la primera de dos unidades. Si fuera 0, se leería «堽�».',
    ],
    [
      'utf16',
      '😀',
      10,
      'Bit 10 de la unidad que empieza en +2, de marca. 110111 dice que es la segunda de dos unidades. Si fuera 0, se leería «��».',
    ],
    [
      'utf16',
      '😀',
      16,
      'Bit 0 de la unidad que empieza en +0, del código. Pesa 1024 en U+1F600. A la suma de todos hay que añadirle 65\u202F536, que se restó antes de repartir los bits. Si fuera 0, se leería «🈀».',
    ],
  ] as const)('en %s %s, el bit %i', (tipo, escrito, posicion, explicado) => {
    expect(explicarBit(tipo, patron(tipo, escrito), posicion)).toBe(explicado);
  });

  test.each([
    ['utf8', '80', 'Empieza por 10, que es como sigue un carácter, y aquí no hay ninguno empezado.'],
    ['utf8', 'c3', 'Aquí empieza un carácter de 2 bytes y falta alguno de los de detrás.'],
    ['utf8', 'e282', 'Aquí empieza un carácter de 3 bytes y falta alguno de los de detrás.'],
    ['utf8', 'f09f98', 'Aquí empieza un carácter de 4 bytes y falta alguno de los de detrás.'],
    ['utf8', 'c0ae', 'Daría una forma más larga de lo necesario, y UTF-8 solo admite la más corta.'],
    ['utf8', 'eda080', 'Daría media pareja de UTF-16, que no es ningún carácter.'],
    ['utf8', 'f4908080', 'Daría un número mayor que U+10FFFF, el último de Unicode.'],
    ['utf8', 'ff', 'En UTF-8, ningún carácter lleva este byte.'],
    ['utf16', 'de00', 'Es la segunda unidad de una pareja, y delante no está la primera.'],
    ['utf16', 'd83d', 'Es la primera unidad de una pareja, y detrás no está la segunda.'],
  ] as const)('en %s, por qué %s no es un carácter', (tipo, bytes, motivo) => {
    const roto = patronDeBytes(tipo, bytes);
    if ('error' in roto) throw new Error(roto.error);
    expect(explicarBit(tipo, roto, roto.anchura - 1)).toContain(`, suelto. ${motivo} Si fuera 0,`);
    expect(leerPatron(tipo, roto).nota).toContain(motivo);
  });
});

describe('enMemoria', () => {
  const lugares = (tipo: TipoDeBytes, bytes: number, orden: 'little' | 'big') =>
    Array.from({ length: bytes }, (_, byte) => enMemoria(tipo, bytes, orden, byte));

  test('en little-endian, el byte de menos peso va primero', () => {
    expect(lugares('uint32', 4, 'little')).toEqual([3, 2, 1, 0]);
    expect(lugares('uint32', 4, 'big')).toEqual([0, 1, 2, 3]);
    expect(lugares('float64', 8, 'little')).toEqual([7, 6, 5, 4, 3, 2, 1, 0]);
  });

  test('en el texto, el orden solo afecta dentro de cada unidad', () => {
    expect(lugares('utf8', 3, 'little')).toEqual([0, 1, 2]);
    expect(lugares('utf16', 4, 'little')).toEqual([1, 0, 3, 2]);
    expect(lugares('utf16', 4, 'big')).toEqual([0, 1, 2, 3]);
  });
});

test('mismaAnchura: qué más se puede leer en esos bits', () => {
  expect(mismaAnchura('int8')).toEqual(['uint8', 'int8']);
  expect(mismaAnchura('float16')).toEqual(['uint16', 'int16', 'float16', 'bfloat16']);
  expect(mismaAnchura('uint32')).toEqual(['uint32', 'int32', 'float32']);
  expect(mismaAnchura('float64')).toEqual(['uint64', 'int64', 'float64']);
  expect(mismaAnchura('utf8')).toEqual([]);
});

test('alLado: el siguiente y el anterior, solo en coma flotante', () => {
  expect(alLado('float16', { bits: 0x3c00n, anchura: 16 }, 1)).toEqual({ bits: 0x3c01n, anchura: 16 });
  expect(alLado('float16', { bits: 0x3c00n, anchura: 16 }, -1)).toEqual({ bits: 0x3bffn, anchura: 16 });
  expect(alLado('float16', { bits: 0x7c00n, anchura: 16 }, 1)).toBeNull();
  expect(alLado('uint8', { bits: 1n, anchura: 8 }, 1)).toBeNull();
});

describe('regla', () => {
  const dibujada = (tipo: 'float16' | 'float32' | 'float64', escrito: string) =>
    regla(tipo, patron(tipo, escrito), escrito);

  test('el número escrito, entre el que se guarda y sus dos vecinos', () => {
    const marcas = dibujada('float32', '0,1');
    expect(marcas.map(({ clase, texto }) => [clase, texto])).toEqual([
      ['siguiente', '0,10000000894069671630859375'],
      ['guardado', '0,100000001490116119384765625'],
      ['escrito', '0,1'],
      ['anterior', '0,0999999940395355224609375'],
    ]);
    const [arriba, guardado, escrito, abajo] = marcas.map(({ altura }) => altura);
    expect([arriba, guardado, abajo]).toEqual([1, 0.5, 0]);
    // (0,1 − guardado) / hueco = −0,2 de los dos huecos que mide la regla son −0,1.
    expect(escrito).toBeCloseTo(0.4, 6);
  });

  test('con muchas cifras, se queda en veinte', () => {
    expect(dibujada('float64', '1e-45').map(({ texto }) => texto)).toEqual([
      '1,0000000000000001396… ×\u00a010⁻⁴⁵',
      '10⁻⁴⁵',
      '9,9999999999999998410… ×\u00a010⁻⁴⁶',
      '9,9999999999999982852… ×\u00a010⁻⁴⁶',
    ]);
  });

  test('si lo escrito cabe exacto no hay cuarta marca', () => {
    expect(dibujada('float32', '0.5').map(({ clase }) => clase)).toEqual([
      'siguiente',
      'guardado',
      'anterior',
    ]);
    expect(regla('float32', patron('float32', '0.1'), null)).toHaveLength(3);
  });

  test('en una potencia de 2, el hueco de abajo es la mitad que el de arriba', () => {
    expect(dibujada('float16', '1').map(({ altura }) => altura)).toEqual([1, 1 / 3, 0]);
    expect(dibujada('float16', '-1').map(({ altura }) => altura)).toEqual([1, 2 / 3, 0]);
  });

  test('alrededor del cero', () => {
    expect(dibujada('float16', '0').map(({ texto }) => texto)).toEqual([
      '5,9604644775390625 ×\u00a010⁻⁸',
      '0',
      '−5,9604644775390625 ×\u00a010⁻⁸',
    ]);
  });

  test('en los extremos no hay regla', () => {
    expect(dibujada('float16', '65504')).toEqual([]);
    expect(dibujada('float16', '-65504')).toEqual([]);
    expect(dibujada('float16', '1e9')).toEqual([]);
    expect(dibujada('float16', 'nan')).toEqual([]);
  });

  test('lo escrito a una distancia imposible de dibujar se queda sin marca', () => {
    expect(dibujada('float16', '1e-999999999')).toHaveLength(3);
  });

  test('lo escrito, más cerca de arriba', () => {
    const marcas = dibujada('float64', '0.3');
    expect(marcas.map(({ clase }) => clase)).toEqual(['siguiente', 'escrito', 'guardado', 'anterior']);
    expect(marcas[1]?.altura).toBeGreaterThan(0.5);
    expect(marcas[1]?.altura).toBeLessThan(0.75);
  });
});

describe('lo que se dice de un número que no cabe', () => {
  test.each([
    ['float32', '1e-50', '10⁻⁵⁰ es demasiado pequeño para float32: el más cercano que tiene es el 0.'],
    ['float16', '70000', '70\u202F000 es demasiado grande para float16 y se guarda como infinito.'],
    ['float32', '0', null],
    ['float32', '0,1', null],
    ['float32', 'inf', null],
    ['uint8', '0', null],
  ] as const)('%s, %s', (tipo, escrito, nota) => {
    expect(notaAlGuardar(tipo, patron(tipo, escrito), escrito)).toBe(nota);
  });

  test('sin nada escrito no hay nada que decir', () => {
    expect(notaAlGuardar('float32', patron('float32', '0'), null)).toBeNull();
  });
});

describe('el número de al lado', () => {
  test.each([
    ['float32', '1', 'De aquí al siguiente float32 hay 1,19… ×\u00a010⁻⁷.'],
    // Al subir desde una potencia de dos negativa, los huecos ya son la mitad.
    ['float32', '-1', 'De aquí al siguiente float32 hay 5,96… ×\u00a010⁻⁸.'],
    ['float16', '65504', 'Es el mayor que cabe en float16. El siguiente patrón ya es infinito.'],
    ['float16', '-65504', 'Es el menor que cabe en float16. El patrón anterior ya es −infinito.'],
  ] as const)('en %s, el de %s', (tipo, escrito, nota) => {
    expect(leer(tipo, escrito).nota).toBe(nota);
  });

  test('un entero de coma flotante se escribe con todas sus cifras', () => {
    expect(leer('float16', '65504')).toMatchObject({ valor: '65504', exacto: null });
    expect(leer('float32', '-16777216').valor).toBe('-16777216');
    expect(leer('float32', '2.5').valor).toBe('2.5');
    expect(leer('float32', '3.4028235e38').valor).toBe('3.4028235e+38');
  });
});

describe('patronDeBytes', () => {
  test('lee los bytes en el orden en el que se escriben', () => {
    expect(patronDeBytes('utf8', 'c0 AE')).toEqual({ bits: 0xc0aen, anchura: 16 });
    expect(patronDeBytes('utf16', 'd83d')).toEqual({ bits: 0xd83dn, anchura: 16 });
  });

  test.each([
    ['utf8', 'c0 a', '«c0 a» no son bytes en hexadecimal.'],
    ['utf8', '', '«» no son bytes en hexadecimal.'],
    ['utf8', 'xx', '«xx» no son bytes en hexadecimal.'],
    ['utf8', '00'.repeat(17), 'Son 17 bytes y aquí caben 16.'],
    ['utf16', 'd8', 'En UTF-16 los bytes van de dos en dos.'],
  ] as const)('%s no admite «%s»', (tipo, escrito, error) => {
    expect(patronDeBytes(tipo, escrito)).toEqual({ error });
  });
});

describe('bienEscrito', () => {
  test.each([
    ['1024', '1024'],
    ['65536', '65\u202F536'],
    ['65 536', '65\u202F536'],
    ['-2', '−2'],
    ['−2', '−2'],
    ['1e-45', '10⁻⁴⁵'],
    ['1e−45', '10⁻⁴⁵'],
    ['1.5E3', '1,5 ×\u00a010³'],
    ['0.1', '0,1'],
    ['3.125', '3,125'],
    ['1234567,5', '1\u202F234\u202F567,5'],
    ['nan', 'NaN'],
    ['-inf', '−infinito'],
    ['∞', 'infinito'],
    // Lo que no es decimal se queda igual.
    ['0xDEADBEEF', '0xDEADBEEF'],
    ['NaN', 'NaN'],
    ['año', 'año'],
  ])('%s se enseña como «%s»', (escrito, visto) => {
    expect(bienEscrito(escrito)).toBe(visto);
  });
});

describe('doblar un entero por la mitad', () => {
  test('queda el tipo que mide la mitad, con signo si lo tenía', () => {
    expect(TIPOS_DE_BYTES.filter(esTipoDeBytes).map((tipo) => [tipo, mitadDe(tipo)])).toEqual([
      ['uint8', null],
      ['int8', null],
      ['uint16', 'uint8'],
      ['int16', 'int8'],
      ['uint32', 'uint16'],
      ['int32', 'int16'],
      ['uint64', 'uint32'],
      ['int64', 'int32'],
      ['float16', null],
      ['bfloat16', null],
      ['float32', null],
      ['float64', null],
      ['utf8', null],
      ['utf16', null],
    ]);
  });

  test('se quedan los bits de abajo: 1024 en un byte es 0, y 200 con signo, −56', () => {
    expect(mitadDeAbajo(patron('uint16', '1024'))).toEqual({ bits: 0n, anchura: 8 });
    expect(leerPatron('int8', mitadDeAbajo(patron('int16', '200'))).valor).toBe('-56');
  });
});

describe('enEspanol', () => {
  test.each([
    ['0.1', '0,1'],
    ['-2', '−2'],
    ['4096', '4096'],
    ['65535', '65\u202F535'],
    ['-65535', '−65\u202F535'],
    ['1234567.25', '1\u202F234\u202F567,25'],
    ['0.0001234', '0,0001234'],
    ['1.4e-45', '1,4 ×\u00a010⁻⁴⁵'],
    ['1e+21', '10²¹'],
    ['-1e-7', '−10⁻⁷'],
    ['1.4012…e-45', '1,4012… ×\u00a010⁻⁴⁵'],
    ['0.1000…', '0,1000…'],
    ['Infinity', 'infinito'],
    ['-Infinity', '−infinito'],
    ['NaN', 'NaN'],
    ['-0', '−0'],
  ])('%s se escribe %s', (plano, escrito) => {
    expect(enEspanol(plano)).toBe(escrito);
  });
});
