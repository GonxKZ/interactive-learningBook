import { describe, expect, it } from 'vitest';
import { bloque, dato, instante, marco } from './_pruebas/fabrica.ts';
import { componer, evaluarExpresion, mismoValor, sitioDe, trocear, valorDeDato } from './expresiones.ts';
import type { Ambito, Valor } from './expresiones.ts';
import { indexar } from './memoria.ts';

const puntero = (id: string, nombre: string, apuntaA: string | null, letra = '‹A›') =>
  dato(id, { nombre, tipo: 'int *', bytes: 8, valor: apuntaA === null ? 'NULL' : letra, apuntaA });
const numero = (id: string, nombre: string, valor: string) => dato(id, { nombre, valor });

const nodo = (id: string, valor: string, siguiente: string | null) =>
  dato(`${id}/0`, {
    tipo: 'struct nodo',
    bytes: 16,
    partes: [
      numero(`${id}/0.valor`, 'valor', valor),
      { ...puntero(`${id}/0.siguiente`, 'siguiente', siguiente, '‹B›'), desplazamiento: 8 },
    ],
  });

const memoria = indexar(
  instante({
    pila: [
      marco('m', 'main', [
        numero('m:x', 'x', '8'),
        numero('m:y', 'y', '3'),
        numero('m:j', 'j', '1'),
        dato('m:real', { nombre: 'real', tipo: 'double', valor: '2.5', bytes: 8 }),
        dato('m:letra', { nombre: 'letra', tipo: 'char', valor: "65 'A'", bytes: 1 }),
        dato('m:nada', { nombre: 'nada', estado: 'sin-inicializar' }),
        dato('m:v', {
          nombre: 'v',
          tipo: 'int [3]',
          bytes: 12,
          partes: ['10', '20', '30'].map((valor, i) => ({
            ...numero(`m:v[${i}]`, `[${i}]`, valor),
            desplazamiento: i * 4,
          })),
        }),
        dato('m:s', {
          nombre: 's',
          tipo: 'char [4]',
          valor: '"Añ"',
          representacion: '41c3b100',
        }),
        puntero('m:p', 'p', 'm:x'),
        puntero('m:nulo', 'nulo', null),
        puntero('m:c', 'c', 'm:s[1]', '‹C›'),
        puntero('m:lista', 'lista', 'uno', '‹D›'),
        numero('m:x2', 'x', '80'),
      ]),
    ],
    bloques: [bloque('uno', 16, [nodo('uno', '5', 'dos')]), bloque('dos', 16, [nodo('dos', '6', null)])],
    regiones: [
      {
        id: 'g',
        nombre: '.data',
        queGuarda: 'x',
        datos: [
          numero('g:total', 'total', '100'),
          dato('g:hola', { nombre: '"hola"', tipo: 'char [5]', bytes: 5, valor: '"hola"' }),
        ],
      },
    ],
  }),
);
const ambito: Ambito = {
  memoria,
  marco: 'm',
  devuelto: { funcion: 'f', valor: { clase: 'numero', numero: 7 } },
};

const evaluar = (texto: string) => evaluarExpresion(trocear(texto), ambito);
const cuanto = (texto: string): number | null => {
  const valor = evaluar(texto)?.valor;
  return valor?.clase === 'numero' ? valor.numero : null;
};
const adonde = (texto: string): string | null => {
  const valor = evaluar(texto)?.valor;
  return valor?.clase === 'puntero' ? valor.apuntaA : null;
};
/** Las fuentes, en corto: «m:x», «(m:p)» si es de camino, «'3'» si está escrita, «f()» si es lo devuelto. */
const fuentes = (texto: string): readonly string[] =>
  (evaluar(texto)?.fuentes ?? []).map((fuente) =>
    fuente.clase === 'dato'
      ? fuente.camino
        ? `(${fuente.id})`
        : fuente.id
      : fuente.clase === 'literal'
        ? `'${fuente.texto}'`
        : 'f()',
  );

describe('trocear una línea', () => {
  it('separa nombres, números, textos y signos, con su sitio en la línea', () => {
    expect(trocear('a->b += 0x1F; // c')).toEqual([
      { clase: 'nombre', texto: 'a', desde: 0, hasta: 1 },
      { clase: 'signo', texto: '->', desde: 1, hasta: 3 },
      { clase: 'nombre', texto: 'b', desde: 3, hasta: 4 },
      { clase: 'signo', texto: '+=', desde: 5, hasta: 7 },
      { clase: 'numero', texto: '0x1F', desde: 8, hasta: 12 },
      { clase: 'signo', texto: ';', desde: 12, hasta: 13 },
    ]);
  });

  it('se salta los comentarios y lo que no conoce, y respeta lo que va entre comillas', () => {
    const textos = (linea: string) => trocear(linea).map(({ texto }) => texto);
    expect(textos('a /* b + */ @ c')).toEqual(['a', 'c']);
    expect(textos('a /* sin cerrar')).toEqual(['a']);
    expect(textos(String.raw`printf("// %d\"", '\n')`)).toEqual([
      'printf',
      '(',
      String.raw`"// %d\""`,
      ',',
      String.raw`'\n'`,
      ')',
    ]);
    expect(textos('x<<=y>>1.5e3f')).toEqual(['x', '<<=', 'y', '>>', '1.5e3f']);
  });
});

describe('lo que vale un dato grabado', () => {
  const casos: readonly (readonly [string, string | null, Valor | null])[] = [
    ['-12', null, { clase: 'numero', numero: -12, mezclado: true }],
    ['2.5', null, { clase: 'numero', numero: 2.5, real: true, mezclado: true }],
    // Sin el tipo no se sabe si es ese `double` o el `float` más cercano.
    ['2.5e-3', null, null],
    ["65 'A'", null, { clase: 'numero', numero: 65 }],
    ['true', null, { clase: 'numero', numero: 1 }],
    ['nullptr', null, { clase: 'puntero', apuntaA: null, letra: null }],
    ['‹C›', null, { clase: 'puntero', apuntaA: null, letra: '‹C›' }],
    ['‹C›', 'x', { clase: 'puntero', apuntaA: 'x', letra: '‹C›' }],
    ['main', null, null],
    ['', null, null],
  ];
  it.each(casos)('%s', (valor, apuntaA, esperado) => {
    expect(valorDeDato({ valor, apuntaA })).toEqual(esperado);
  });
});

describe('cuándo dos valores son el mismo', () => {
  const direccion = (apuntaA: string | null, letra: string | null): Valor => ({
    clase: 'puntero',
    apuntaA,
    letra,
  });
  const cifra = (n: number): Valor => ({ clase: 'numero', numero: n });
  it('por su número, por su letra o por lo que señalan', () => {
    expect(mismoValor(memoria, cifra(3), cifra(3))).toBe(true);
    expect(mismoValor(memoria, cifra(3), cifra(4))).toBe(false);
    expect(mismoValor(memoria, direccion('m:x', '‹A›'), direccion('m:y', '‹A›'))).toBe(true);
    expect(mismoValor(memoria, direccion('m:x', '‹A›'), direccion('m:x', '‹B›'))).toBe(false);
    expect(mismoValor(memoria, direccion('m:v', null), direccion('m:v[0]', '‹A›'))).toBe(true);
    expect(mismoValor(memoria, direccion('m:v', null), direccion('m:x', '‹A›'))).toBe(false);
  });
  it('un cero escrito es el puntero nulo, y un puntero perdido no es nulo', () => {
    expect(mismoValor(memoria, cifra(0), direccion(null, null))).toBe(true);
    expect(mismoValor(memoria, direccion(null, null), cifra(0))).toBe(true);
    expect(mismoValor(memoria, cifra(1), direccion(null, null))).toBe(false);
    expect(mismoValor(memoria, cifra(0), direccion('m:x', '‹A›'))).toBe(false);
    expect(mismoValor(memoria, direccion(null, null), direccion(null, null))).toBe(true);
    expect(mismoValor(memoria, direccion(null, '‹Z›'), direccion(null, null))).toBe(false);
  });
});

describe('calcular una expresión con lo que hay en la memoria', () => {
  it.each([
    ['1 + 2 * 3', 7],
    ['(1 + 2) * 3', 9],
    ['10 - 2 - 3', 5],
    ['-7 / 2', -3],
    ['-7 % 3', -1],
    ['7 / 2.0', 3.5],
    ['1 << 4 | 3', 19],
    ['12 & 10 ^ 1', 9],
    ['200 >> 3', 25],
    ['3u + 0x10', 19],
    ["'a' + 1", 98],
    [String.raw`'\n'`, 10],
    ['+4', 4],
    ['1 < 2 && 3 >= 3', 1],
    ['1 > 2 || 2 <= 1', 0],
    ['(int)3.7', 3],
    ['(double)7 / 2', 3.5],
    ['(unsigned char)-1 + 1', 256],
    ['-(int)2.5 * 2', -4],
    ['sizeof(int)', 4],
    ['sizeof(char *)', 8],
    ['sizeof(int) < 9', 1],
    ['x == 80 ? 1 : 2', 1],
    ['x != 80 ? 1 : 2', 2],
  ])('%s es %d', (texto, esperado) => {
    expect(cuanto(texto)).toBe(esperado);
  });

  it.each([
    ['y', 3],
    ['total', 100],
    ['real * 2', 5],
    ['5 / (real * 2)', 1],
    ['4 / (real * 2)', 0.8],
    ['letra', 65],
    ['v[2]', 30],
    ['v[j + 1]', 30],
    ['*p', 8],
    ['*v', 10],
    ['*(v + 1)', 20],
    ['*(&v[2] - 1)', 20],
    ['s[0]', 65],
    ['s[1]', -61],
    ['*c', -61],
    ['lista->valor', 5],
    ['lista->siguiente->valor', 6],
    ['(*lista).valor', 5],
    ['lista->siguiente->siguiente == NULL', 1],
    ['p == nulo', 0],
    ['p == p', 1],
    ['f(1, (2))', 7],
    ['f(1) + y', 10],
    ['y++', 3],
  ])('%s vale %d', (texto, esperado) => {
    expect(cuanto(texto)).toBe(esperado);
  });

  it('dos variables con el mismo nombre: se ve la de dentro', () => {
    expect(cuanto('x')).toBe(80);
  });

  it.each([
    ['&y', 'm:y'],
    ['&v[1]', 'm:v[1]'],
    ['v', 'm:v[0]'],
    ['s', 'm:s'],
    ['c + 1', 'm:s[2]'],
    ['&lista->valor', 'uno/0.valor'],
    ['lista->siguiente', 'dos'],
    ['"hola"', 'g:hola'],
    ['1 ? p : nulo', 'm:x'],
  ])('%s señala %s', (texto, esperado) => {
    expect(adonde(texto)).toBe(esperado);
  });

  it.each([
    'nada',
    'desconocida',
    'v[9]',
    'v[-1]',
    'nulo->valor',
    '*nulo',
    'x.campo',
    'lista->nadie',
    'malloc(8)',
    '(metros) y',
    '1 / 0',
    '1 % 0',
    '1.5 % 1',
    'p * 2',
    '-p',
    '&3',
    'y 3',
    '1 ? 2',
    'nada ? 1 : 2',
    'v[1',
    'lista->',
    '',
    '-1 & 1',
    '1 << 40',
    '"otra"',
    'f(1)(2)',
    "'ab'",
    'p == c + 9999',
  ])('de «%s» no se sabe nada', (texto) => {
    expect(evaluar(texto)).toBeNull();
  });
});

describe('de dónde sale un valor', () => {
  it.each([
    ['3', ["'3'"]],
    ['NULL', ["'NULL'"]],
    ['true', ["'true'"]],
    ['y', ['m:y']],
    ['y + 1', ['m:y', "'1'"]],
    ['v[j]', ['(m:j)', 'm:v[1]']],
    ['*p', ['(m:p)', 'm:x']],
    ['lista->siguiente->valor', ['(m:lista)', '(uno/0.siguiente)', 'dos/0.valor']],
    ['f(y)', ['f()']],
    ['y < 9 ? x : y', ['m:x2']],
  ])('%s', (texto, esperado) => {
    expect(fuentes(texto)).toEqual(esperado);
  });

  it('una dirección se distingue de lo que hay en ella', () => {
    expect(evaluar('&y')?.direccion).toBe(true);
    expect(evaluar('p')?.direccion).toBeUndefined();
    expect(evaluar('1 ? &y : p')?.direccion).toBe(true);
  });
});

describe('el sitio en el que se escribe', () => {
  it.each([
    ['y', 'm:y'],
    ['*p', 'm:x'],
    ['v[j]', 'm:v[1]'],
    ['s[3]', 'm:s[3]'],
    ['lista->siguiente->valor', 'dos/0.valor'],
    ['y + 1', null],
    ['int y', null],
    ['', null],
  ])('%s', (texto, esperado) => {
    expect(sitioDe(trocear(texto), ambito)).toBe(esperado);
  });

  it('componer aplica la operación a lo que había', () => {
    const cifra = (n: number): Valor => ({ clase: 'numero', numero: n });
    expect(componer('+', cifra(4), cifra(8))).toEqual(cifra(12));
    expect(componer('/', cifra(4), cifra(0))).toBeNull();
    expect(componer('+', { clase: 'puntero', apuntaA: null, letra: null }, cifra(1))).toBeNull();
  });
});
