import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { especificadoresDe } from './grafo.ts';

const especificador = fc
  .tuple(
    fc.constantFrom('./', '../', '#dominio/', '#ui/', '/src/'),
    fc.stringMatching(/^[a-z][a-z0-9_-]{0,8}(\/[a-z0-9_-]{1,8}){0,2}$/u),
    fc.constantFrom('.ts', '.tsx', '.astro', '.css', '.json', ''),
  )
  .map((partes) => partes.join(''));

const comilla = fc.constantFrom("'", '"');
const hueco = fc.constantFrom(' ', '  ', '\n  ', '\n');
const nombre = fc.stringMatching(/^[a-z][A-Za-z0-9]{0,6}$/u);
const nombres = fc.array(
  fc.oneof(
    nombre,
    nombre.map((n) => `type ${n}`),
    fc.tuple(nombre, nombre).map(([a, b]) => `${a} as ${b}`),
  ),
  { minLength: 1, maxLength: 4 },
);

/** Una sentencia que importa `destino`, escrita de cualquiera de las formas que admite TypeScript. */
const sentencia = (destino: string): fc.Arbitrary<string> =>
  fc
    .tuple(comilla, hueco, nombre, nombres)
    .chain(([c, h, uno, varios]) =>
      fc.constantFrom(
        `import ${uno} from ${c}${destino}${c};`,
        `import {${h}${varios.join(`,${h}`)},${h}} from ${c}${destino}${c};`,
        `import type { ${varios.join(', ')} } from ${c}${destino}${c};`,
        `import * as ${uno} from ${c}${destino}${c};`,
        `import ${uno}, { ${varios.join(', ')} } from ${c}${destino}${c};`,
        `import ${c}${destino}${c};`,
        `export * from ${c}${destino}${c};`,
        `export * as ${uno} from ${c}${destino}${c};`,
        `export { ${varios.join(', ')} } from ${c}${destino}${c};`,
        `const ${uno} = await import(${c}${destino}${c});`,
        `type ${uno} = typeof import(${c}${destino}${c});`,
      ),
    );

/** Código que no importa nada, aunque lleve comillas y las palabras «from» o «import». */
const relleno = fc.constantFrom(
  "const texto = 'from';",
  'export const numero = 1;',
  'export function from(): void {}',
  'const etiqueta = "import";',
  'function suma(a: number, b: number): number {\n  return a + b;\n}',
  '// un comentario sin comillas',
  '',
);

describe('qué importa un archivo', () => {
  test.prop([
    fc
      .array(fc.tuple(especificador, relleno), { maxLength: 8 })
      .chain((pares) =>
        fc.tuple(fc.constant(pares), fc.tuple(...pares.map(([destino]) => sentencia(destino)))),
      ),
  ])('encuentra cada importación, una vez y en orden, entre código cualquiera', ([pares, sentencias]) => {
    const texto = pares.flatMap(([, codigo], i) => [codigo, sentencias[i] ?? '']).join('\n');
    expect(especificadoresDe(texto)).toEqual([...new Set(pares.map(([destino]) => destino))]);
  });
});
