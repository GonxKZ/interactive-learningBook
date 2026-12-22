import { rehypeHeadingIds } from '@astrojs/markdown-remark';
import type { Element, ElementContent, Root } from 'hast';
import { unified } from 'unified';
import { VFile } from 'vfile';
import { describe, expect, test } from 'vitest';
import { nombresSinPartir } from './nombres-sin-partir.ts';

const elemento = (tagName: string, ...children: ElementContent[]): Element => ({
  type: 'element',
  tagName,
  properties: {},
  children,
});
const texto = (value: string): ElementContent => ({ type: 'text', value });
const entero = (value: string): Element => ({
  ...elemento('span', texto(value)),
  properties: { className: ['sin-partir'] },
});

describe('nombresSinPartir', () => {
  test('envuelve cada nombre con guion, por muy dentro que esté', () => {
    const arbol: Root = {
      type: 'root',
      children: [elemento('p', texto('En x86-64 y '), elemento('strong', texto('RISC-V')), texto(', no.'))],
    };
    nombresSinPartir()(arbol);
    expect(arbol.children).toEqual([
      elemento(
        'p',
        texto('En '),
        entero('x86-64'),
        texto(' y '),
        elemento('strong', entero('RISC-V')),
        texto(', no.'),
      ),
    ]);
  });

  test('el código, las salidas, las direcciones y los dibujos se quedan como son', () => {
    const arbol: Root = {
      type: 'root',
      children: [
        elemento('p', elemento('code', texto('gcc -O2')), texto(' https://example.org/x86-64')),
        elemento('pre', elemento('span', texto('UTF-8'))),
        elemento('svg', elemento('text', texto('UTF-8'))),
      ],
    };
    const antes = structuredClone(arbol);
    nombresSinPartir()(arbol);
    expect(arbol).toEqual(antes);
  });

  test('un apartado con un nombre en el título conserva su dirección', () => {
    const titular = elemento('h2', texto('Los registros de x86-64'));
    const arbol: Root = { type: 'root', children: [titular] };
    const pasos = unified().use(rehypeHeadingIds).use(nombresSinPartir).use(rehypeHeadingIds);
    pasos.runSync(arbol, new VFile({ path: 'capitulo.mdx' }));
    expect(titular.properties).toEqual({ id: 'los-registros-de-x86-64' });
    expect(titular.children).toEqual([texto('Los registros de '), entero('x86-64')]);
  });
});
