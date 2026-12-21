import { describe, expect, it } from 'vitest';
import { anclarLlamadas, lineasResaltadas, recortar } from './fragmento.ts';

const lista = [
  '#include <stdio.h>',
  '',
  '// region: anadir',
  'static int anadir(int x) {',
  '    // region: cuerpo',
  '    return x + 1;',
  '    // endregion',
  '}',
  '// endregion',
  '',
  'int main(void) { return anadir(1); }',
  '',
].join('\n');

describe('el trozo de un archivo que se enseña', () => {
  it('sin región enseña todo menos las marcas, con el número que cada línea tiene en el archivo', () => {
    expect(recortar(lista).lineas).toEqual([
      { numero: 1, texto: '#include <stdio.h>' },
      { numero: 2, texto: '' },
      { numero: 4, texto: 'static int anadir(int x) {' },
      { numero: 6, texto: '    return x + 1;' },
      { numero: 8, texto: '}' },
      { numero: 10, texto: '' },
      { numero: 11, texto: 'int main(void) { return anadir(1); }' },
    ]);
  });

  it('con región enseña lo que hay entre sus marcas, aunque dentro haya otra', () => {
    expect(recortar(lista, 'anadir').lineas).toEqual([
      { numero: 4, texto: 'static int anadir(int x) {' },
      { numero: 6, texto: '    return x + 1;' },
      { numero: 8, texto: '}' },
    ]);
    expect(recortar(lista, 'cuerpo').lineas).toEqual([{ numero: 6, texto: '    return x + 1;' }]);
  });

  it('reconoce las marcas en los comentarios de cada lenguaje y respeta los finales de línea de Windows', () => {
    const python = '# region: precio\ndef precio(): pass\n# endregion\n';
    const llvm = '; region: suma\n%r = add i32 %a, %b\n; endregion';
    const windows = '// region: x\r\nint x;\r\n// endregion\r\n';
    expect(recortar(python, 'precio').lineas).toEqual([{ numero: 2, texto: 'def precio(): pass' }]);
    expect(recortar(llvm, 'suma').lineas).toEqual([{ numero: 2, texto: '%r = add i32 %a, %b' }]);
    expect(recortar(windows, 'x').lineas).toEqual([{ numero: 2, texto: 'int x;' }]);
  });

  it('admite comentarios de bloque y cierres con nombre, como las marcas del resto del libro', () => {
    const css = '/* region: tema */\n:root { color: red; }\n/* endregion: tema */\n';
    const html = '<!-- region: cabecera -->\n<h1>Hola</h1>\n<!-- endregion -->\n';
    expect(recortar(css, 'tema').lineas).toEqual([{ numero: 2, texto: ':root { color: red; }' }]);
    expect(recortar(html, 'cabecera').lineas).toEqual([{ numero: 2, texto: '<h1>Hola</h1>' }]);
  });

  it('una marca mal escrita es un error, no un comentario que desaparece', () => {
    expect(() => recortar('// region\nint x;\n// endregion\n')).toThrow(/Línea 1.*nombre/u);
    expect(() => recortar('// region uno\nint x;\n// endregion\n')).toThrow(
      /Línea 1.*«\/\/ region: nombre»/u,
    );
    expect(() => recortar('// region: a\nint x;\n// endregion: b\n')).toThrow(/Línea 3.*«b».*«a»/u);
  });

  it('un comentario que solo menciona una región no es una marca', () => {
    const fuente = 'int x; // region: no, esto es una frase\n// la endregion de antes\n';
    expect(recortar(fuente).lineas).toHaveLength(2);
  });

  it('dice qué regiones hay cuando se pide una que no existe', () => {
    expect(() => recortar(lista, 'liberar')).toThrow(/«liberar».*anadir, cuerpo/u);
    expect(() => recortar('int x;', 'liberar')).toThrow(/no tiene ninguna región/u);
  });

  it('rechaza las marcas que no cierran, las que sobran y los nombres repetidos', () => {
    expect(() => recortar('// region: a\nint x;\n')).toThrow(/«a» no se cierra/u);
    expect(() => recortar('int x;\n// endregion\n')).toThrow(/línea 2.*nadie abrió/u);
    expect(() => recortar('// region: a\n// endregion\n// region: a\n// endregion\n')).toThrow(
      /«a» aparece dos veces/u,
    );
  });

  it('una región vacía o un archivo vacío son un error: no hay nada que enseñar', () => {
    expect(() => recortar('// region: nada\n// endregion\n', 'nada')).toThrow(/«nada» está vacía/u);
    expect(() => recortar('')).toThrow(/archivo.*vacío/u);
    expect(() => recortar('// region: nada\n// endregion\n')).toThrow(/archivo.*vacío/u);
  });
});

describe('las líneas que se resaltan', () => {
  it('cuenta desde la primera línea del trozo y admite tramos y espacios', () => {
    expect([...lineasResaltadas('2', 5)]).toEqual([2]);
    expect([...lineasResaltadas('1-3, 5', 5)].sort()).toEqual([1, 2, 3, 5]);
    expect([...lineasResaltadas(' 4 - 4 ,4', 5)]).toEqual([4]);
  });

  it('rechaza lo que no se puede resaltar, diciendo por qué', () => {
    expect(() => lineasResaltadas('', 5)).toThrow(/vacía/u);
    expect(() => lineasResaltadas('6', 5)).toThrow(/6.*solo tiene 5/u);
    expect(() => lineasResaltadas('0', 5)).toThrow(/empiezan en 1/u);
    expect(() => lineasResaltadas('3-1', 5)).toThrow(/3-1.*al revés/u);
    expect(() => lineasResaltadas('dos', 5)).toThrow(/«dos»/u);
    expect(() => lineasResaltadas('1,,2', 5)).toThrow(/«»/u);
  });
});

describe('las llamadas numeradas', () => {
  const trozo = recortar(lista);

  it('se anclan a una línea por su número en el trozo o por un texto que solo aparece en ella', () => {
    expect(anclarLlamadas([3, 'return x + 1'], trozo)).toEqual([3, 4]);
  });

  it('rechaza un texto ambiguo, uno ausente y un número fuera del trozo', () => {
    expect(() => anclarLlamadas(['anadir'], trozo)).toThrow(/«anadir».*líneas 3 y 7/u);
    expect(() => anclarLlamadas(['free'], trozo)).toThrow(/«free».*ninguna/u);
    expect(() => anclarLlamadas([8], trozo)).toThrow(/8.*solo tiene 7/u);
  });

  it('dos llamadas en la misma línea son un error: se taparían', () => {
    expect(() => anclarLlamadas([4, 'x + 1'], trozo)).toThrow(/línea 4.*dos llamadas/u);
  });
});
