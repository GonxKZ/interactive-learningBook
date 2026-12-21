import { describe, expect, it } from 'vitest';
import { analizarRegiones, extraerRegion, sinMarcas } from './region.ts';

const generador = [
  '#include <stdio.h>',
  '',
  '// region: azar',
  'static unsigned x = 1;',
  '',
  'static int azar(void) {',
  '    x = (x * 1103515245u + 12345u) % 2147483648u;',
  '    return (int)(x / 65536u);',
  '}',
  '// endregion',
  '',
  'int main(void) {',
  '    // region: bucle',
  '    for (int i = 0; i < 4; i++) printf("%d ", azar());',
  '    // endregion',
  '}',
].join('\n');

describe('extraer una región marcada en el código', () => {
  it('devuelve las líneas de dentro con su número en el archivo, sin las marcas', () => {
    const region = extraerRegion(generador, 'azar');
    expect(region.lineas.map(({ numero }) => numero)).toEqual([4, 5, 6, 7, 8, 9]);
    expect(region.lineas[0]).toEqual({ numero: 4, texto: 'static unsigned x = 1;' });
    expect(region.lineas.at(-1)).toEqual({ numero: 9, texto: '}' });
  });

  it('mide la sangría común para poder quitarla al mostrarla', () => {
    expect(extraerRegion(generador, 'bucle').sangria).toBe(4);
    expect(extraerRegion(generador, 'azar').sangria).toBe(0);
  });

  it('las líneas en blanco no cuentan para la sangría', () => {
    const texto = ['// region: r', '        a();', '', '    ', '        b();', '// endregion'].join('\n');
    expect(extraerRegion(texto, 'r').sangria).toBe(8);
  });

  it('una región puede contener otra; las marcas de la interior no se muestran', () => {
    const texto = [
      '// region: fuera',
      'uno();',
      '// region: dentro',
      'dos();',
      '// endregion',
      'tres();',
      '// endregion',
    ].join('\n');
    expect(extraerRegion(texto, 'fuera').lineas).toEqual([
      { numero: 2, texto: 'uno();' },
      { numero: 4, texto: 'dos();' },
      { numero: 6, texto: 'tres();' },
    ]);
    expect(extraerRegion(texto, 'dentro').lineas).toEqual([{ numero: 4, texto: 'dos();' }]);
  });

  it('entiende los comentarios de cada lenguaje del libro', () => {
    const marcas: readonly (readonly [string, string])[] = [
      ['# region: r', '# endregion'],
      ['; region: r', '; endregion'],
      ['-- region: r', '-- endregion'],
      ['/* region: r */', '/* endregion */'],
      ['<!-- region: r -->', '<!-- endregion -->'],
      ['    // region: r', '    // endregion: r'],
      ['//region:r', '//endregion'],
    ];
    for (const [abre, cierra] of marcas) {
      expect(extraerRegion([abre, 'x', cierra].join('\n'), 'r').lineas).toEqual([{ numero: 2, texto: 'x' }]);
    }
  });

  it('acepta archivos con fin de línea de Windows y lo quita del texto', () => {
    const region = extraerRegion('// region: r\r\nx = 1;\r\n// endregion\r\n', 'r');
    expect(region.lineas).toEqual([{ numero: 2, texto: 'x = 1;' }]);
  });

  it('una línea que solo menciona la palabra no es una marca', () => {
    const texto = [
      '// region: r',
      'int region = 3; // region: no es marca',
      'puts("// endregion");',
      '// endregion',
    ].join('\n');
    expect(extraerRegion(texto, 'r').lineas.map(({ numero }) => numero)).toEqual([2, 3]);
  });

  it('si la región no existe, dice cuáles hay', () => {
    expect(() => extraerRegion(generador, 'semilla')).toThrow(
      'No hay ninguna región «semilla». Las que hay son: azar, bucle.',
    );
    expect(() => extraerRegion('int x;', 'semilla')).toThrow('Este archivo no marca ninguna región.');
  });

  it('si las marcas están mal, lo dice con su línea aunque la región pedida esté bien', () => {
    const texto = ['// region: buena', 'x();', '// endregion', '// region: rota', 'y();'].join('\n');
    expect(() => extraerRegion(texto, 'buena')).toThrow('línea 4: la región «rota» se abre y no se cierra');
  });
});

describe('comprobar todas las marcas de un archivo', () => {
  const errores = (lineas: readonly string[]): readonly string[] =>
    analizarRegiones(lineas.join('\n')).errores;

  it('un archivo sin marcas no tiene regiones ni errores', () => {
    expect(analizarRegiones('int main(void) {}\n')).toEqual({ regiones: new Map(), errores: [] });
  });

  it('cada defecto sale con su línea', () => {
    expect(errores(['// region: a', 'x', '// region: a', 'y', '// endregion', '// endregion'])).toEqual([
      'línea 3: la región «a» ya se abrió en la línea 1',
    ]);
    expect(errores(['x', '// endregion'])).toEqual(['línea 2: se cierra una región que no se ha abierto']);
    expect(errores(['// region: a', 'x', '// endregion: b'])).toEqual([
      'línea 3: se cierra «b», pero la región abierta es «a»',
    ]);
    expect(errores(['// region: a', '// endregion'])).toEqual(['línea 1: la región «a» está vacía']);
    expect(errores(['// region:', 'x', '// endregion'])).toEqual([
      'línea 1: a la región le falta el nombre, como en «// region: nombre»',
    ]);
    expect(errores(['// region azar', 'x', '// endregion'])).toEqual([
      'línea 1: «azar» no vale como marca; se escribe «// region: nombre», con un nombre sin espacios',
    ]);
    expect(errores(['// region: dos palabras', 'x', '// endregion'])).toEqual([
      'línea 1: «: dos palabras» no vale como marca; se escribe «// region: nombre», con un nombre sin espacios',
    ]);
    expect(errores(['// region: a', 'x', '// endregion de a'])).toEqual([
      'línea 3: el cierre se escribe «// endregion» o «// endregion: nombre»',
    ]);
    expect(errores(['// region: a', 'x', '// region: b', 'y'])).toEqual([
      'línea 3: la región «b» se abre y no se cierra',
      'línea 1: la región «a» se abre y no se cierra',
    ]);
  });

  it('una región con defectos no se ofrece, las demás sí', () => {
    const { regiones } = analizarRegiones(
      ['// region: a', '// endregion', '// region: b', 'x', '// endregion'].join('\n'),
    );
    expect([...regiones.keys()]).toEqual(['b']);
  });
});

describe('mostrar un archivo entero sin las marcas', () => {
  it('quita todas las marcas y conserva la numeración original', () => {
    const lineas = sinMarcas(generador);
    expect(lineas.map(({ numero }) => numero)).toEqual([1, 2, 4, 5, 6, 7, 8, 9, 11, 12, 14, 16]);
    expect(lineas.some(({ texto }) => texto.includes('region'))).toBe(false);
  });

  it('un salto de línea final no añade una línea vacía', () => {
    expect(sinMarcas('a\nb\n')).toEqual([
      { numero: 1, texto: 'a' },
      { numero: 2, texto: 'b' },
    ]);
  });
});
