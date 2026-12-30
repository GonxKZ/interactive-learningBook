import { describe, expect, it } from 'vitest';
import {
  analizarMarcado,
  aTextoPlano,
  citarCodigo,
  escribirMarcado,
  terminosMencionados,
} from './marcado.ts';

const fragmentos = (fuente: string) => {
  const { fragmentos, errores } = analizarMarcado(fuente);
  expect(errores).toEqual([]);
  return fragmentos;
};

describe('marcado de los textos en datos', () => {
  it('reconoce cada marca y conserva el texto que las separa', () => {
    expect(fragmentos('Un `int` **no** es *siempre* [[alineacion|de 4 bytes]], [[abi]].')).toEqual([
      { clase: 'texto', texto: 'Un ' },
      { clase: 'codigo', texto: 'int' },
      { clase: 'texto', texto: ' ' },
      { clase: 'fuerza', texto: 'no' },
      { clase: 'texto', texto: ' es ' },
      { clase: 'enfasis', texto: 'siempre' },
      { clase: 'texto', texto: ' ' },
      { clase: 'termino', id: 'alineacion', texto: 'de 4 bytes' },
      { clase: 'texto', texto: ', ' },
      { clase: 'termino', id: 'abi', texto: null },
      { clase: 'texto', texto: '.' },
    ]);
    expect(analizarMarcado('')).toEqual({ fragmentos: [], errores: [] });
  });

  it('dentro del código no hay más marcas ni escapes: los punteros no son énfasis', () => {
    expect(fragmentos(String.raw`${'`char **argv`'} y ${'`"\\n" [0]`'}`)).toEqual([
      { clase: 'codigo', texto: 'char **argv' },
      { clase: 'texto', texto: ' y ' },
      { clase: 'codigo', texto: String.raw`"\n" [0]` },
    ]);
  });

  it('un realce puede ir pegado a la puntuación', () => {
    expect(fragmentos('(*slab*), «**no**»')).toEqual([
      { clase: 'texto', texto: '(' },
      { clase: 'enfasis', texto: 'slab' },
      { clase: 'texto', texto: '), «' },
      { clase: 'fuerza', texto: 'no' },
      { clase: 'texto', texto: '»' },
    ]);
  });

  it('una barra invertida permite escribir las marcas tal cual, también dentro de un realce', () => {
    expect(fragmentos(String.raw`a \* b, \[0\], \\ y \` suelto; C:\temp \n \ `.trimEnd())).toEqual([
      { clase: 'texto', texto: 'a * b, [0], \\ y ` suelto; C:\\temp \\n \\' },
    ]);
    expect(fragmentos(String.raw`**el \* doble** y *un \`* y [[puntero|el \*]]`)).toEqual([
      { clase: 'fuerza', texto: 'el * doble' },
      { clase: 'texto', texto: ' y ' },
      { clase: 'enfasis', texto: 'un `' },
      { clase: 'texto', texto: ' y ' },
      { clase: 'termino', id: 'puntero', texto: 'el *' },
    ]);
  });

  const mal: readonly (readonly [string, string, RegExp])[] = [
    [
      'dos asteriscos en una frase no son énfasis',
      'Lee con * y multiplica con *: igual.',
      /asterisco suelto/u,
    ],
    ['un asterisco sin pareja', '2 * 3', /Falta «\*»/u],
    ['una cuenta sin espacios no es énfasis', 'ocupa a*b*c bytes', /pegado a una palabra/u],
    ['un realce que empieza dentro de una palabra', 'los mega*bytes* de', /pegado a una palabra/u],
    ['un realce que acaba dentro de una palabra', 'los **thread**s de', /pegado a una palabra/u],
    ['una fuerza sin cerrar', 'es **importante', /Falta «\*\*»/u],
    ['un realce con blancos', 'es ** importante ** aquí', /empieza o acaba en blanco/u],
    ['un realce vacío', 'nada **** aquí', /empieza o acaba en blanco/u],
    ['código sin cerrar', 'el `int', /acento grave/u],
    ['código vacío', 'el `` aquí', /código vacío/u],
    ['un enlace en mayúsculas', 'Véase la [[TLB]].', /«TLB» no es un identificador/u],
    ['un enlace con tildes', 'la [[línea-de-caché]]', /«línea-de-caché» no es un identificador/u],
    ['un enlace sin cerrar', 'la [[tlb] de siempre', /Falta «\]\]»/u],
    ['un enlace con rótulo vacío', 'la [[abi|]]', /rótulo del enlace a «abi»/u],
    ['un enlace con rótulo en blanco', 'la [[abi| ]]', /rótulo del enlace a «abi»/u],
    ['un enlace con marcas en el rótulo', 'la [[abi|`abi`]]', /rótulo del enlace a «abi»/u],
    ['un enlace dentro de una fuerza', 'Es **[[atomicidad]]**, sí', /no se anidan/u],
    ['un enlace dentro de un énfasis', 'no *[[orden]]*', /no se anidan/u],
    ['código dentro de un énfasis', 'el *tipo `int`*', /no se anidan/u],
    ['un corchete suelto', 'el elemento a[0]', /corchete suelto/u],
    ['unos corchetes de cierre sueltos', 'sobra]] algo', /corchete suelto/u],
  ];
  it.each(mal)('%s es un error, y no se pierde ni una letra', (_, fuente, motivo) => {
    const { errores } = analizarMarcado(fuente);
    expect(errores[0]).toMatch(motivo);
    expect(aTextoPlano(fuente, (id) => id).replace(/[[\]*`|\s]/gu, '')).toBe(
      fuente.replace(/[[\]*`|\s]/gu, ''),
    );
  });

  it('un corchete suelto no estropea el enlace que viene detrás', () => {
    const { fragmentos, errores } = analizarMarcado('a]][[tlb]]');
    expect(fragmentos.at(-1)).toEqual({ clase: 'termino', id: 'tlb', texto: null });
    expect(errores).toHaveLength(2);
  });

  it('en texto plano, un término sin rótulo toma su nombre de la ontología', () => {
    const nombrar = (id: string): string => (id === 'abi' ? 'interfaz binaria' : id);
    expect(aTextoPlano('La [[abi]] fija *la* [[pila|pila]].', nombrar)).toBe(
      'La interfaz binaria fija la pila.',
    );
  });

  it('lista los términos mencionados, en orden y con repeticiones', () => {
    expect(terminosMencionados('[[a]] `[[c]]` [[b|x]] [[a]]')).toEqual(['a', 'b', 'a']);
  });

  it.each([
    ['a[1]', '`a[1]`'],
    ['(', '`(`'],
    ['«', '`«`'],
    ['', '«»'],
    ['`', String.raw`«\`»`],
    ['`(', String.raw`«\`${'`(`'}»`],
    ['(`', String.raw`«${'`(`'}\`»`],
    ['a`b``c', String.raw`«${'`a`'}\`${'`b`'}\`\`${'`c`'}»`],
  ])('cita %s como código, y si lleva un acento grave, entre comillas', (escrito, citado) => {
    expect(citarCodigo(escrito)).toBe(citado);
  });

  it('no escribe un código que luego no se podría leer', () => {
    expect(() => escribirMarcado([{ clase: 'codigo', texto: 'a`b' }])).toThrow(/acento grave/u);
  });

  it('ni un realce pegado a una palabra, que al leerlo ya no sería un realce', () => {
    const plural = [
      { clase: 'texto', texto: 'los ' },
      { clase: 'enfasis', texto: 'thread' },
      { clase: 'texto', texto: 's' },
    ] as const;
    expect(() => escribirMarcado(plural)).toThrow(RangeError);
    expect(() => escribirMarcado(plural)).toThrow(/«\*thread\*» quedaría pegado a una palabra/u);
    expect(() =>
      escribirMarcado([
        { clase: 'texto', texto: 'mega' },
        { clase: 'fuerza', texto: 'bytes' },
      ]),
    ).toThrow(/pegado a una palabra/u);
  });

  it('ni un realce vacío o que empieza o acaba en blanco', () => {
    expect(() => escribirMarcado([{ clase: 'enfasis', texto: '' }])).toThrow(RangeError);
    expect(() => escribirMarcado([{ clase: 'fuerza', texto: ' importante' }])).toThrow(/en blanco/u);
  });

  it('de un realce mal escrito sale un solo error, no otro por el asterisco que lo cerraba', () => {
    for (const fuente of [
      'ocupa a*b*c bytes',
      'los **thread**s de',
      'es ** importante ** aquí',
      'Es **[[atomicidad]]**, sí',
    ]) {
      expect(analizarMarcado(fuente).errores, fuente).toHaveLength(1);
    }
  });

  it('escribe cada clase de fragmento con su marca', () => {
    const fuente = String.raw`a \* ${'`b`'} **c** *d* [[e]] [[f|g \[0\]]]`;
    expect(escribirMarcado(fragmentos(fuente))).toBe(fuente);
  });
});
