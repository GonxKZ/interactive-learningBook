import { rehypeHeadingIds } from '@astrojs/markdown-remark';
import type { Element, ElementContent, Root } from 'hast';
import { unified } from 'unified';
import { VFile } from 'vfile';
import { describe, expect, test } from 'vitest';
import { cifrasSinPartir } from './cifras-sin-partir.ts';

const elemento = (tagName: string, ...children: ElementContent[]): Element => ({
  type: 'element',
  tagName,
  properties: {},
  children,
});
const texto = (value: string): ElementContent => ({ type: 'text', value });

describe('cifrasSinPartir', () => {
  test('pega el número a su unidad en el texto, por muy dentro que esté', () => {
    const arbol: Root = {
      type: 'root',
      children: [elemento('p', texto('Un 20 % en '), elemento('strong', texto('64 KiB')))],
    };
    cifrasSinPartir()(arbol);
    expect(arbol.children).toEqual([
      elemento('p', texto('Un 20\u00A0% en '), elemento('strong', texto('64\u00A0KiB'))),
    ]);
  });

  test('el código y lo que escribe un programa se quedan como son', () => {
    const arbol: Root = {
      type: 'root',
      children: [
        elemento('p', elemento('code', texto('20 % 3'))),
        elemento('pre', elemento('span', texto('5 ms'))),
      ],
    };
    const antes = structuredClone(arbol);
    cifrasSinPartir()(arbol);
    expect(arbol).toEqual(antes);
  });

  test('un apartado con una cifra en el título conserva su dirección', () => {
    const titular = elemento('h2', texto('Nueve filas de 128 KiB'));
    const arbol: Root = { type: 'root', children: [titular] };
    // Los tres pasos de `astro.config.ts`: el último es el que pone Astro por su cuenta.
    const pasos = unified().use(rehypeHeadingIds).use(cifrasSinPartir).use(rehypeHeadingIds);
    pasos.runSync(arbol, new VFile({ path: 'capitulo.mdx' }));
    expect(titular.properties).toEqual({ id: 'nueve-filas-de-128-kib' });
    expect(titular.children).toEqual([texto('Nueve filas de 128\u00A0KiB')]);
  });
});
