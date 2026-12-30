import { describe, expect, it } from 'vitest';
import { bordesDe, separarEnTitular, separarNombres, unirCifras, vaEntero } from './uniones.ts';

/** Con el espacio duro a la vista. */
const unido = (texto: string): string => unirCifras(texto).replaceAll('\u00A0', '~');

describe('la cifra y su unidad', () => {
  it.each([
    ['operaciones de 0 ciclos', 'operaciones de 0~ciclos'],
    ['tarda 1 ciclo', 'tarda 1~ciclo'],
    ['unos 80 ns en llegar', 'unos 80~ns en llegar'],
    ['3 µs, 2 ms y 1 s', '3~µs, 2~ms y 1~s'],
    ['4 bytes y 64 bits', '4~bytes y 64~bits'],
    ['32 KiB, 1 MiB y 8 GiB', '32~KiB, 1~MiB y 8~GiB'],
    ['a 3,5 GHz', 'a 3,5~GHz'],
    ['el 97,5 % de las veces', 'el 97,5~% de las veces'],
    ['390 px de ancho', '390~px de ancho'],
    ['25,6 GB/s de lectura', '25,6~GB/s de lectura'],
    ['baja a −5 mV', 'baja a −5~mV'],
    ['de 7 nm a 3 nm', 'de 7~nm a 3~nm'],
  ])('%s', (texto, esperado) => {
    expect(unido(texto)).toBe(esperado);
  });

  it('también si en el archivo están en líneas distintas', () => {
    expect(unido('operaciones de 0\nciclos')).toBe('operaciones de 0~ciclos');
  });

  it('separa los millares sin partirlos', () => {
    expect(unido('caben 65 536 bytes')).toBe('caben 65~536~bytes');
    expect(unido('son 1 048 576')).toBe('son 1~048~576');
  });
});

describe('un producto', () => {
  it.each([
    ['una matriz de 1000 × 1000', 'una matriz de 1000~×~1000'],
    ['de n × m, o 2 × 3 × 4', 'de n~×~m, o 2~×~3~×~4'],
    ['son 3,5 × 10', 'son 3,5~×~10'],
    ['1 024 × 768 px', '1~024~×~768~px'],
    ['filas × columnas', 'filas × columnas'],
    ['12 × núcleos', '12 × núcleos'],
  ])('%s', (texto, esperado) => {
    expect(unido(texto)).toBe(esperado);
  });
});

describe('una división', () => {
  it.each([
    ['pasa de 40,5 / 0,127', 'pasa de 40,5~/~0,127'],
    ['16 × 128 / 130 = 15,75', '16~×~128~/~130 = 15,75'],
    ['fijas / móviles', 'fijas / móviles'],
    ['4 / cada uno', '4 / cada uno'],
  ])('%s', (texto, esperado) => {
    expect(unido(texto)).toBe(esperado);
  });
});

describe('«página» y su número', () => {
  it.each([
    ['en la página 31', 'en la página~31'],
    ['Capítulo 3 del libro', 'Capítulo~3 del libro'],
    ['las líneas 24 y 25', 'las líneas~24 y 25'],
    ['la figura 2', 'la figura~2'],
    ['véase § 6.5', 'véase §~6.5'],
    ['pág. 292', 'pág.~292'],
    ['el volumen IV', 'el volumen~IV'],
  ])('%s', (texto, esperado) => {
    expect(unido(texto)).toBe(esperado);
  });
});

describe('un nombre con guion', () => {
  /** Lo que va junto, entre corchetes. */
  const ver = (trozos: ReturnType<typeof separarNombres>): string =>
    trozos.map(({ texto, junto }) => (junto ? `[${texto}]` : texto)).join('');

  it.each([
    ['en un Cortex-M4, instrucción', 'en un [Cortex-M4], instrucción'],
    ['x86-64 y RISC-V', '[x86-64] y [RISC-V]'],
    ['(UTF-8)', '([UTF-8])'],
    ['IEEE-754', '[IEEE-754]'],
    ['la TLB-L2 y los C-states', 'la [TLB-L2] y los [C-states]'],
    ['PNVI-ae-udi', '[PNVI-ae-udi]'],
    ['el k-ésimo', 'el [k-ésimo]'],
    ['DeepSeek-V3', '[DeepSeek-V3]'],
    ['varias TLBs-L1', 'varias [TLBs-L1]'],
    ['De x86-64/RISC-V a UTF-8', 'De [x86-64]/[RISC-V] a [UTF-8]'],
    ['el modelo palabra-RAM es NP-completo', 'el modelo [palabra-RAM] es [NP-completo]'],
    ['unas TLBs-compartidas', 'unas [TLBs-compartidas]'],
  ])('%s', (texto, esperado) => {
    expect(ver(separarNombres(texto))).toBe(esperado);
  });

  it.each([
    ...['RV64-I', 'Cortex-M', 'DDR4-3200', 'ISO-8859-1', 'C++-17', 'B+-Tree', 'i7-2600K', 'n-1', 'n-i'],
    ...['5.60519e-45', '1,5-GHz', 'árbol-B', '-O2', '-Wall', '-j4', '--frozen-lockfile', '-fno-inline'],
  ])('va entero, y sin lo que lo rodea: %s', (nombre) => {
    for (const separar of [separarNombres, separarEnTitular]) {
      expect(ver(separar(nombre))).toBe(`[${nombre}]`);
      expect(ver(separar(`Con ${nombre}, y (${nombre}).`))).toBe(`Con [${nombre}], y ([${nombre}]).`);
    }
  });

  it('el más largo que va entero tiene 24 caracteres', () => {
    for (const justo of [`x-${'a'.repeat(22)}`, `--${'a'.repeat(22)}`, `1.5-${'a'.repeat(20)}`]) {
      expect(ver(separarNombres(justo))).toBe(`[${justo}]`);
      expect(ver(separarNombres(`${justo}a`))).toBe(`${justo}a`);
    }
  });

  it.each([
    'el modelo cliente-servidor',
    'un compilador-enlazador de Floyd-Warshall',
    'copy-on-write',
    'Lo escribió Kroah-Hartman.',
    'x86-',
    'x86-64_v3',
    'x86_64-linux-gnu',
    'Un guion - suelto - y otro-',
    'alto--bajo',
    'https://example.org/x86-64/uno-2 y www.example.org/UTF-8',
    'git-2://example.org',
    'alguien-2@example.org',
    'está en /usr/lib/x86-64/libc',
    'en (~/x86-64/bin), en ./x86-64/a y en ../UTF-8',
    'RISC y nada más',
    'una-composicion-larguisima-de-2026',
  ])('se puede partir: %s', (texto) => {
    expect(separarNombres(texto)).toEqual([{ texto, junto: false }]);
  });

  it('en un titular van juntas también las cifras, sin cambiar el espacio', () => {
    expect(ver(separarEnTitular('El capítulo 3 en 2 ns, con x86-64'))).toBe(
      'El [capítulo 3] en [2 ns,] con [x86-64]',
    );
    expect(ver(separarEnTitular('Qué es un proceso'))).toBe('Qué es un proceso');
    expect(separarEnTitular('')).toEqual([]);
  });
});

describe('lo que se queda como estaba', () => {
  it.each([
    'el dibujo 2. A partir de ahí',
    'los 4 procesos y las 3 veces',
    'x86 bits de historia',
    'el registro r8 s no existe',
    'hay 5 metros',
    'la línea que sigue',
    'el capítulo vive aparte',
    'la figura ilustra',
    'los años 1967 y 1972',
    'de 100 a 200',
  ])('%s', (texto) => {
    expect(unirCifras(texto)).toBe(texto);
  });
});

describe('el código dentro de una frase', () => {
  it('hasta 24 caracteres va entero', () => {
    expect(vaEntero('xor eax, eax')).toBe(true);
    expect(vaEntero('x'.repeat(24))).toBe(true);
    expect(vaEntero('x'.repeat(25))).toBe(false);
    expect(vaEntero('')).toBe(false);
  });

  it('se lleva la puntuación que tiene pegada, y solo esa', () => {
    expect(bordesDe('), y sigue (')).toEqual({ cierre: '),', cuerpo: ' y sigue ', apertura: '(' });
    expect(bordesDe(' en medio ')).toEqual({ cierre: '', cuerpo: ' en medio ', apertura: '' });
    expect(bordesDe('.')).toEqual({ cierre: '.', cuerpo: '', apertura: '' });
    expect(bordesDe('«')).toEqual({ cierre: '', cuerpo: '', apertura: '«' });
    expect(bordesDe('')).toEqual({ cierre: '', cuerpo: '', apertura: '' });
  });
});
