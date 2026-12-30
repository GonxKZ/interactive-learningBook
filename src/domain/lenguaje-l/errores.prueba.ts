import { describe, expect, it } from 'vitest';
import {
  aplicarArreglo,
  cambiar,
  codigo,
  enumerar,
  errorEn,
  escribirError,
  insertarDetras,
  rodear,
} from './errores.ts';
import { avanzar } from './lexico.ts';
import { PRINCIPIO, contiene, decirPosicion, tramoVacio, unirTramos, type Tramo } from './posicion.ts';

function tramoEn(texto: string, trozo: string): Tramo {
  const inicio = avanzar(PRINCIPIO, texto.slice(0, texto.indexOf(trozo)));
  return { inicio, fin: avanzar(inicio, trozo) };
}

describe('los arreglos', () => {
  const texto = 'sea a = b + c;';

  it('cambian, rodean e insertan', () => {
    const b = tramoEn(texto, 'b');
    expect(aplicarArreglo(texto, cambiar(b, 'num(b)'))).toBe('sea a = num(b) + c;');
    expect(aplicarArreglo(texto, rodear(tramoEn(texto, 'b + c'), '(', ')', ''))).toBe('sea a = (b + c);');
    expect(aplicarArreglo(texto, insertarDetras(b, '!', ''))).toBe('sea a = b! + c;');
    expect(cambiar(b, 'x').rotulo).toBe('Escribir `x`');
  });

  it('sin cambios dejan el texto igual', () => {
    expect(aplicarArreglo(texto, { rotulo: '', cambios: [] })).toBe(texto);
  });
});

describe('escribir un error', () => {
  const datos = { codigo: 'x', mensaje: 'Mal.', motivo: 'Porque sí.', sugerencia: 'Quítalo.' };

  it('señala el trozo en su línea', () => {
    const texto = 'uno\r\n  dos 🚀 tres\ncuatro';
    const error = errorEn('tipos')({ ...datos, tramo: tramoEn(texto, 'tres') });
    expect(escribirError(texto, error)).toBe(
      [
        'Error de tipos en la línea 2, columna 9. Mal.',
        '2 |   dos 🚀 tres',
        '            ^^^^',
        'Porque sí.',
        'Quítalo.',
      ].join('\n'),
    );
  });

  it('de un tramo de varias líneas o vacío señala solo dónde empieza', () => {
    const texto = 'uno dos\rtres';
    const flechas = (tramo: Tramo): string | undefined =>
      escribirError(texto, errorEn('nombres')({ ...datos, tramo })).split('\n')[2];
    expect(flechas(tramoEn(texto, 'dos\rtres'))).toBe('        ^');
    expect(flechas(tramoVacio(avanzar(PRINCIPIO, texto)))).toBe('        ^');
  });

  it('con tabuladores delante, señala debajo aunque midan otra cosa', () => {
    const texto = '\tsea a\t= b;';
    const error = errorEn('nombres')({ ...datos, tramo: tramoEn(texto, 'b') });
    expect(escribirError(texto, error).split('\n').slice(1, 3)).toEqual([
      '1 | \tsea a\t= b;',
      '    \t     \t  ^',
    ]);
  });

  it('añade el otro lugar si lo hay', () => {
    const texto = 'a b';
    const relacionado = { tramo: tramoEn(texto, 'a'), texto: 'Aquí.' };
    const error = errorEn('lexico')({ ...datos, tramo: tramoEn(texto, 'b'), relacionado });
    expect(escribirError(texto, error).split('\n').slice(5)).toEqual(['Aquí.', '1 | a b', '    ^']);
    expect(error).toMatchObject({ etapa: 'lexico', arreglo: null, relacionado });
  });
});

describe('las palabras de los mensajes', () => {
  it('enumeran', () => {
    expect([enumerar([]), enumerar(['a']), enumerar(['a', 'b']), enumerar(['a', 'b', 'c'], 'o')]).toEqual([
      '',
      'a',
      'a y b',
      'a, b o c',
    ]);
    expect(
      [
        ['x', '`y`'],
        ['x', '`i`'],
        ['a', 'hielo'],
        ['a', 'yema'],
        ['a', 'índice'],
      ].map((p) => enumerar(p)),
    ).toEqual(['x e `y`', 'x e `i`', 'a y hielo', 'a y yema', 'a e índice']);
    expect([enumerar(['`(`', '`o`'], 'o'), enumerar(['a', 'b'], 'o')]).toEqual(['`(` u `o`', 'a o b']);
  });

  it('citan código aunque lleve un acento grave o esté vacío', () => {
    expect(codigo('a[1]')).toBe('`a[1]`');
    expect(codigo('')).toBe('«»');
    expect(codigo('`*a*`')).toBe(String.raw`«\`${'`*a*`'}\`»`);
  });

  it('dicen dónde está algo', () => {
    expect(decirPosicion({ linea: 3, columna: 7 })).toBe('línea 3, columna 7');
  });
});

describe('los tramos', () => {
  it('se unen y se contienen', () => {
    const texto = 'abcdef';
    const [bc, de, bcde] = [tramoEn(texto, 'bc'), tramoEn(texto, 'de'), tramoEn(texto, 'bcde')];
    expect(unirTramos(bc, de)).toEqual(bcde);
    expect([contiene(bcde, bc), contiene(bcde, bcde), contiene(bc, bcde), contiene(de, bc)]).toEqual([
      true,
      true,
      false,
      false,
    ]);
  });
});
