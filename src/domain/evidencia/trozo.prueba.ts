import { describe, expect, it } from 'vitest';
import { buscarTrozo, describirHallazgo, textoDeTramo } from './trozo.ts';

const codigo = 'int main(void) {\n  int x = 1;\n  return x;\n}\n';

describe('buscar un trozo de código', () => {
  it('da el tramo que ocupa, con el final fuera', () => {
    expect(buscarTrozo(codigo, 'int x')).toEqual([{ linea: 2, columna: 3, lineaFinal: 2, columnaFinal: 8 }]);
  });

  it('un trozo puede ocupar varias líneas', () => {
    expect(buscarTrozo(codigo, '{\n  int')).toEqual([
      { linea: 1, columna: 16, lineaFinal: 2, columnaFinal: 6 },
    ]);
  });

  it('las columnas son posiciones de JavaScript: una letra con tilde cuenta una y un emoji, dos', () => {
    expect(buscarTrozo('puts("añadir"); x++;', 'x++')).toEqual([
      { linea: 1, columna: 17, lineaFinal: 1, columnaFinal: 20 },
    ]);
    expect(buscarTrozo('/* 😀 */ y', 'y')).toEqual([
      { linea: 1, columna: 10, lineaFinal: 1, columnaFinal: 11 },
    ]);
  });

  it('cuenta todas las apariciones, también las que se solapan', () => {
    expect(buscarTrozo(codigo, 'x')).toHaveLength(2);
    expect(buscarTrozo('aaa', 'aa')).toHaveLength(2);
  });

  it('un trozo que no está, o uno vacío, no señala nada', () => {
    expect(buscarTrozo(codigo, 'int y')).toEqual([]);
    expect(buscarTrozo(codigo, '')).toEqual([]);
  });

  it('el tramo devuelve el texto que se buscaba', () => {
    const [tramo] = buscarTrozo(codigo, '1;\n  return');
    expect(tramo && textoDeTramo(codigo, tramo)).toBe('1;\n  return');
  });
});

describe('qué decir de lo encontrado', () => {
  it('nada si aparece una sola vez', () => {
    expect(describirHallazgo('int x', 'suma.c', buscarTrozo(codigo, 'int x'))).toBeNull();
  });

  it('si no aparece', () => {
    expect(describirHallazgo('int y', 'suma.c', [])).toBe('«int y» no aparece en suma.c');
  });

  it('si aparece varias veces, en qué líneas y cómo arreglarlo', () => {
    expect(describirHallazgo('x', 'suma.c', buscarTrozo(codigo, 'x'))).toBe(
      '«x» aparece 2 veces en suma.c (líneas 2 y 3): alárgalo hasta que solo aparezca una',
    );
    expect(describirHallazgo('a', 'b.c', buscarTrozo('a\na\na\n', 'a'))).toBe(
      '«a» aparece 3 veces en b.c (líneas 1, 2 y 3): alárgalo hasta que solo aparezca una',
    );
    expect(describirHallazgo('aa', 'b.c', buscarTrozo('aaa', 'aa'))).toBe(
      '«aa» aparece 2 veces en b.c (línea 1): alárgalo hasta que solo aparezca una',
    );
  });
});
