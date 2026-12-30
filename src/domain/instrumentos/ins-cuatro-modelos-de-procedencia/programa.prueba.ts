import { describe, expect, it } from 'vitest';
import { literal } from '#dominio/texto/marcado.ts';
import {
  ENTEROS,
  MAXIMO_DE_LINEAS,
  OPERADORES,
  PUNTEROS,
  escribirInstruccion,
  leerPrograma,
} from './programa.ts';

const VALIDAS = [
  'p = &x',
  'q = p + 1',
  'q = p + 12',
  'r = q - 2',
  's = r + 0',
  'a = p',
  'b = 0x1000',
  'c = a + b',
  'd = c - 4',
  'a = b ^ c',
  'a = a | 1',
  'a = a & -2',
  'p = a',
  '*p = 11',
  'lee *q',
];

describe('el lenguaje en el que se escriben los programas', () => {
  it.each(VALIDAS)('«%s» se lee y se vuelve a escribir igual', (linea) => {
    const programa = leerPrograma(linea);
    if ('error' in programa) throw new Error(programa.error);
    expect(programa.instrucciones.map(escribirInstruccion)).toEqual([linea]);
  });

  it('admite espacios de más, punto y coma y renglones vacíos', () => {
    const programa = leerPrograma('  p=&x ;\n\n *p  =  3;\n');
    if ('error' in programa) throw new Error(programa.error);
    expect(programa.instrucciones.map(escribirInstruccion)).toEqual(['p = &x', '*p = 3']);
  });

  it.each([
    ['q=p+1', 'q = p + 1'],
    ['a=b^c', 'a = b ^ c'],
    ['*p=3', '*p = 3'],
    ['p = &x;  ', 'p = &x'],
  ])('«%s» es lo mismo que «%s»', (junto, separado) => {
    expect(leerPrograma(junto)).toEqual(leerPrograma(separado));
    expect(leerPrograma(junto)).toHaveProperty('instrucciones');
  });

  it.each([
    ['0x1000', 4096],
    ['-0x10', -16],
    ['2147483647', 2 ** 31 - 1],
    ['-2147483648', -(2 ** 31)],
  ])('lee el número %s', (escrito, numero) => {
    expect(leerPrograma(`a = ${escrito}`)).toEqual({ instrucciones: [{ clase: 'pone', en: 'a', numero }] });
  });

  it.each([
    'a = 2147483648',
    'a = -2147483649',
    'a = 1e3',
    'a = 1.5',
    'a = bb + 1',
    'a = b + 1 2',
    'p = &xy',
    'p = 1&x',
    'q = pp + 1',
    'q = p + 1z',
    'x*p = 1',
    '*p = 1 2',
    'xlee *q',
    'lee *qr',
    'p = &x;q',
  ])('«%s» no se entiende', (linea) => {
    expect(leerPrograma(linea)).toEqual({ error: `Renglón 1: «${literal(linea)}» no se entiende.` });
  });

  const error = (linea: string): string => {
    const leido = leerPrograma(`p = &x\n${linea}`);
    return 'error' in leido ? leido.error.replace('Renglón 2: ', '') : '';
  };

  it.each([
    ['a = q - 1', 'hace una cuenta de enteros con un puntero. Va en dos renglones, «a = q» y «a = a - 1».'],
    [
      'a = p ^ q',
      'hace una cuenta de enteros con un puntero. Va en tres renglones, «a = p», «b = q» y «a = a ^ b».',
    ],
    ['a = p ^ a', 'hace una cuenta de enteros con un puntero. Va en dos renglones, «b = p» y «a = b ^ a».'],
    [
      'p = a | 0x4',
      'mete en un puntero el resultado de una cuenta con enteros. Va en dos renglones, «b = a | 0x4» y «p = b».',
    ],
  ])('dice cómo se escribe «%s»', (linea, dice) => {
    expect(error(linea)).toBe(`«${linea}» ${dice}`);
  });

  it('para lo que pasa a enteros busca uno que el programa no use', () => {
    const leido = leerPrograma('b = 1\na = p ^ a');
    expect('error' in leido ? leido.error : '').toContain('«c = p» y «a = c ^ a»');
    const llenos = leerPrograma('b = 1\nc = 1\nd = 1\na = p ^ a');
    expect('error' in llenos ? llenos.error : '').toContain('«b = p» y «a = b ^ a»');
  });

  it('lo que propone se entiende, da lo mismo que la cuenta y no pisa lo que sale en ella', () => {
    const nombres = [...PUNTEROS, ...ENTEROS];
    const cuentas = nombres.flatMap((en) =>
      nombres.flatMap((izquierda) =>
        OPERADORES.flatMap((signo) =>
          [...nombres, '4'].map((derecha) => `${en} = ${izquierda} ${signo} ${derecha}`),
        ),
      ),
    );
    const vale = (texto: string, en: ReadonlyMap<string, number>): number => en.get(texto) ?? Number(texto);
    const hacer = (en: ReadonlyMap<string, number>, linea: string): ReadonlyMap<string, number> => {
      const [destino = '', , uno = '', signo, otro = ''] = linea.split(' ');
      const [a, b] = [vale(uno, en), vale(otro, en)];
      const da = { '+': a + b, '-': a - b, '^': a ^ b, '&': a & b, '|': a | b }[signo ?? ''] ?? a;
      return new Map([...en, [destino, da]]);
    };
    const antes = new Map<string, number>(nombres.map((nombre, cual) => [nombre, 1000 + cual * 37]));
    let propuestas = 0;
    for (const cuenta of cuentas) {
      const [propuesta] = /(?<=renglones, ).+(?=\.$)/u.exec(error(cuenta)) ?? [];
      if (propuesta === undefined) continue;
      propuestas += 1;
      const partes = [...propuesta.matchAll(/«([^»]+)»/gu)].map(([, parte = '']) => parte);
      expect(leerPrograma(partes.join('\n')), cuenta).toHaveProperty('instrucciones');
      const [despues, debe] = [partes.reduce(hacer, antes), hacer(antes, cuenta)];
      for (const nombre of cuenta.match(/[a-dp-s]/gu) ?? [])
        expect(despues.get(nombre), `${cuenta}: ${nombre}`).toBe(debe.get(nombre));
    }
    expect(propuestas).toBeGreaterThan(1000);
  });

  it.each([
    ['p = &z', 'Renglón 1: «p = &z» no se entiende.'],
    ['p = &x\np = q + r', 'Renglón 2: «p = q + r» no se entiende.'],
    ['p = q', 'Renglón 1: «p = q» no se entiende.'],
    ['*a = 1', String.raw`Renglón 1: «\*a = 1» no se entiende.`],
    ['', 'Falta el programa.'],
    [
      Array(MAXIMO_DE_LINEAS + 1)
        .fill('p = &x')
        .join('\n'),
      'Caben ocho renglones como mucho.',
    ],
  ])('dice qué renglón está mal', (texto, error) => {
    expect(leerPrograma(texto)).toEqual({ error });
  });
});
