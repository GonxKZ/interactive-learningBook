import { describe, expect, it } from 'vitest';
import {
  acabarUtf8,
  codificar,
  EN_REPOSO,
  esSustituto,
  existe,
  leerTodo,
  unidadesDe,
  type Codificacion,
  type Leido,
  type Lectura,
} from './codigos.ts';
import { textoDe, textoLeido } from './programa.ts';

const enHex = (bytes: readonly number[]): string =>
  bytes.map((byte) => byte.toString(16).toUpperCase().padStart(2, '0')).join(' ');
const deHex = (texto: string): readonly number[] =>
  texto === '' ? [] : texto.split(' ').map((byte) => Number.parseInt(byte, 16));

const escrito = (codificacion: Codificacion, ...puntos: readonly number[]): string =>
  enHex(puntos.flatMap((punto) => codificar(punto, codificacion) ?? []));

/** «20AC» si es una letra, o el motivo y los bytes que se dan por perdidos. */
const contar = ({ punto, motivo, desde, hasta }: Leido): string =>
  punto === null
    ? `${String(motivo)} ${desde}-${hasta}`
    : `${punto.toString(16).toUpperCase()} ${desde}-${hasta}`;
const leido = (texto: string, codificacion: Codificacion = 'utf-8', lectura?: Lectura): readonly string[] =>
  leerTodo(deHex(texto), codificacion, lectura).map(contar);

describe('qué puntos se pueden escribir', () => {
  it('los enteros de 0 a U+10FFFF, menos los sustitutos', () => {
    expect([0, 0xd7ff, 0xe000, 0x10_ffff].map(existe)).toEqual([true, true, true, true]);
    expect([-1, 0xd800, 0xdbff, 0xdc00, 0xdfff, 0x11_0000, 65.5, Number.NaN].filter(existe)).toEqual([]);
    expect([0xd7ff, 0xd800, 0xdfff, 0xe000].map(esSustituto)).toEqual([false, true, true, false]);
  });
});

describe('escribir', () => {
  it('los ejemplos de la RFC 3629 (§7)', () => {
    expect(escrito('utf-8', 0x41, 0x2262, 0x391, 0x2e)).toBe('41 E2 89 A2 CE 91 2E');
    expect(escrito('utf-8', 0xd55c, 0xad6d, 0xc5b4)).toBe('ED 95 9C EA B5 AD EC 96 B4');
    expect(escrito('utf-8', 0x65e5, 0x672c, 0x8a9e)).toBe('E6 97 A5 E6 9C AC E8 AA 9E');
    expect(escrito('utf-8', 0xfeff, 0x2_33b4)).toBe('EF BB BF F0 A3 8E B4');
  });

  it('el primero y el último de cada largo', () => {
    const bordes = [0, 0x7f, 0x80, 0x7ff, 0x800, 0xffff, 0x1_0000, 0x10_ffff];
    expect(bordes.map((punto) => escrito('utf-8', punto))).toEqual([
      '00',
      '7F',
      'C2 80',
      'DF BF',
      'E0 A0 80',
      'EF BF BF',
      'F0 90 80 80',
      'F4 8F BF BF',
    ]);
  });

  it('en UTF-16, una unidad o dos, con el byte menos importante delante', () => {
    expect([0xffff, 0x1_0000, 0x1_f600, 0x10_ffff].map(unidadesDe)).toEqual([
      [0xffff],
      [0xd800, 0xdc00],
      [0xd83d, 0xde00],
      [0xdbff, 0xdfff],
    ]);
    expect(escrito('utf-16-le', 0xf1, 0x20ac, 0x1_f600)).toBe('F1 00 AC 20 3D D8 00 DE');
  });

  it('Latin-1 solo sabe escribir los 256 primeros', () => {
    expect([0, 0xf1, 0xff].map((punto) => codificar(punto, 'latin-1'))).toEqual([[0], [0xf1], [0xff]]);
    expect(codificar(0x100, 'latin-1')).toBeNull();
  });

  it('medio par de UTF-16 no se puede escribir en ninguna', () => {
    for (const codificacion of ['utf-8', 'utf-16-le', 'latin-1'] as const)
      expect(codificar(0xd83d, codificacion)).toBeNull();
  });
});

describe('leer comprobando', () => {
  it('saca las letras y dice qué bytes ocupa cada una', () => {
    expect(leido('61 C3 B1 E2 82 AC F0 9F 98 80')).toEqual(['61 0-1', 'F1 1-3', '20AC 3-6', '1F600 6-10']);
    expect(leido('')).toEqual([]);
  });

  it('dice por qué no puede leer un trozo, y sigue en el siguiente byte que puede ser de otro', () => {
    expect(leido('80 41')).toEqual(['continuacion-suelta 0-1', '41 1-2']);
    expect(leido('C1 BF')).toEqual(['primero-imposible 0-1', 'continuacion-suelta 1-2']);
    expect(leido('F5 41')).toEqual(['primero-imposible 0-1', '41 1-2']);
    expect(leido('E2 82 41')).toEqual(['falta-continuacion 0-2', '41 2-3']);
    expect(leido('E0 9F 80')).toEqual([
      'sobrelarga 0-1',
      'continuacion-suelta 1-2',
      'continuacion-suelta 2-3',
    ]);
    expect(leido('F0 8F').at(0)).toBe('sobrelarga 0-1');
    expect(leido('ED A0').at(0)).toBe('sustituto 0-1');
    expect(leido('F4 90').at(0)).toBe('fuera-de-rango 0-1');
    expect(leido('E2 C3 B1')).toEqual(['falta-continuacion 0-1', 'F1 1-3']);
  });

  it('con una letra a medias al final, la da por perdida entera', () => {
    expect(leido('61 F0 9F 98')).toEqual(['61 0-1', 'cortada 1-4']);
    expect(acabarUtf8(EN_REPOSO, 3)).toBeNull();
  });

  it('coincide con `TextDecoder` en todas las parejas de bytes seguidas de dos de en medio', () => {
    const decodificador = new TextDecoder('utf-8', { ignoreBOM: true });
    const distintas: string[] = [];
    for (let a = 0; a < 256; a += 1)
      for (let b = 0; b < 256; b += 1) {
        const bytes = [a, b, 0x80, 0xbf];
        const mio = textoDe(textoLeido(leerTodo(bytes, 'utf-8')));
        if (mio !== decodificador.decode(Uint8Array.from(bytes))) distintas.push(enHex(bytes));
      }
    expect(distintas).toEqual([]);
  });
});

describe('leer UTF-16', () => {
  it('junta los pares y da por perdido el que va suelto', () => {
    expect(leido('F1 00 3D D8 00 DE', 'utf-16-le')).toEqual(['F1 0-2', '1F600 2-6']);
    expect(leido('00 DE 41 00', 'utf-16-le')).toEqual(['sustituto-suelto 0-2', '41 2-4']);
    expect(leido('3D D8 41 00', 'utf-16-le')).toEqual(['sustituto-suelto 0-2', '41 2-4']);
    expect(leido('FF DB FF DF', 'utf-16-le')).toEqual(['10FFFF 0-4']);
  });

  it('un byte de más o medio par al final se dan por perdidos', () => {
    expect(leido('41 00 42', 'utf-16-le')).toEqual(['41 0-2', 'cortada 2-3']);
    expect(leido('3D D8', 'utf-16-le')).toEqual(['cortada 0-2']);
    expect(leido('3D D8 00', 'utf-16-le')).toEqual(['cortada 0-3']);
    expect(leido('', 'utf-16-le')).toEqual([]);
  });
});

describe('leer Latin-1', () => {
  it('los 256 bytes son letras, cada uno la de su número', () => {
    const todos = Array.from({ length: 256 }, (_, byte) => byte);
    expect(leerTodo(todos, 'latin-1').map(({ punto }) => punto)).toEqual(todos);
    expect(leido('C3 B1', 'latin-1')).toEqual(['C3 0-1', 'B1 1-2']);
  });
});

describe('leer sin mirar', () => {
  const sinMirar = (texto: string): readonly string[] => leido(texto, 'utf-8', 'sin-mirar');

  it('lee bien lo que está bien', () => {
    expect(sinMirar('61 C3 B1 E2 82 AC F0 9F 98 80')).toEqual(['61 0-1', 'F1 1-3', '20AC 3-6', '1F600 6-10']);
  });

  it('se traga letras escritas con bytes de más, medios pares y puntos que no existen', () => {
    expect(sinMirar('C0 AE')).toEqual(['2E 0-2']);
    expect(sinMirar('E0 80 AF')).toEqual(['2F 0-3']);
    expect(sinMirar('ED A0 BD')).toEqual(['D83D 0-3']);
    expect(sinMirar('F7 BF BF BF')).toEqual(['1FFFFF 0-4']);
  });

  it('toma por letra lo que es de en medio, y por de en medio lo que es una letra', () => {
    expect(sinMirar('BF 41')).toEqual(['BF 0-1', '41 1-2']);
    expect(sinMirar('E2 41 42 43')).toEqual(['2042 0-3', '43 3-4']);
  });

  it('con una letra a medias al final, sigue leyendo donde ya no hay nada suyo', () => {
    expect(sinMirar('61 E2 82')).toEqual(['61 0-1', 'mas-alla-del-final 1-3']);
  });
});
