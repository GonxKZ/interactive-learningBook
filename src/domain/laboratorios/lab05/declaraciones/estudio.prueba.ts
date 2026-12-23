import { describe, expect, it } from 'vitest';
import { declaradorDe, estudiar, ultimoNombre } from './estudio.ts';

describe('el estudio de un texto', () => {
  it('se hace una vez por texto y por lenguaje, y se olvida cuando llegan otros 64', () => {
    const primero = estudiar('int primero;', 'cpp');
    expect(estudiar('int primero;', 'cpp')).toBe(primero);
    expect(estudiar('int primero;', 'c')).not.toBe(primero);
    for (let numero = 0; numero < 62; numero += 1) estudiar(`int otro${numero};`, 'cpp');
    expect(estudiar('int primero;', 'cpp')).toBe(primero);
    estudiar('int elQueNoCabe;', 'cpp');
    expect(estudiar('int primero;', 'cpp')).not.toBe(primero);
    expect(estudiar('int primero;', 'cpp')).toEqual(primero);
  });

  it('un error de significado se ve cuando termina el declarador que lo tiene, y no antes', () => {
    const { analisis, errores } = estudiar('int &a[3], b; void c; int d;', 'cpp');
    expect(errores.map(({ desde, paso }) => [desde, analisis.pasos[paso]?.clase, paso])).toEqual([
      [6, 'fin-de-declarador', 5],
      [19, 'fin-de-declarador', 12],
    ]);
  });

  it('un error al final del texto se ve en el último paso', () => {
    const { analisis, errores } = estudiar('int a = 1; int b[', 'cpp');
    expect(errores.map(({ paso }) => paso)).toEqual([analisis.pasos.length - 1]);
  });

  it('sabe en qué paso se conoce el tipo de cada nombre', () => {
    const { analisis, nombres } = estudiar('int *a, b; using X = int; X c;', 'cpp');
    for (const { declarado, pasoDelTipo } of nombres) {
      expect(analisis.pasos[pasoDelTipo]).toMatchObject({
        clase: 'fin-de-declarador',
        nodo: declarado.lectura.nodo,
      });
    }
    expect(nombres.map(({ declarado }) => declarado.nombre)).toEqual(['a', 'b', 'X', 'c']);
  });

  it('cuenta los parámetros de una función, y los de las funciones que recibe o devuelve', () => {
    const { analisis, parametros } = estudiar(
      'auto (*f(int a[2], char (*g)(bool)))(long) -> void (*)(short);',
      'cpp',
    );
    const porTexto = [...parametros].map(([id, frase]) => {
      const { desde = 0, hasta = 0 } = analisis.nodos[id] ?? {};
      return [analisis.texto.slice(desde, hasta), frase];
    });
    expect(porTexto).toMatchInlineSnapshot(`
      [
        [
          "int a[2]",
          "un puntero (escrito \`[2]\`) a \`int\`",
        ],
        [
          "char (*g)(bool)",
          "un puntero a una función que recibe un \`bool\` y devuelve un \`char\`",
        ],
        [
          "bool",
          "un \`bool\`",
        ],
        [
          "long",
          "un \`long\`",
        ],
        [
          "short",
          "un \`short\`",
        ],
      ]
    `);
  });

  it('el último nombre y su declarador', () => {
    const conAlias = estudiar('int a; using X = int*;', 'cpp');
    const ultimo = ultimoNombre(conAlias);
    expect(ultimo?.declarado.nombre).toBe('X');
    expect(ultimo === null ? null : declaradorDe(conAlias, ultimo.declarado)?.forma).toBe('puntero');
    const conVariable = estudiar('int a[2];', 'cpp');
    const unico = ultimoNombre(conVariable);
    expect(unico === null ? null : declaradorDe(conVariable, unico.declarado)?.forma).toBe('array');
    expect(ultimoNombre(estudiar('struct S;', 'cpp'))).toBeNull();
  });
});
