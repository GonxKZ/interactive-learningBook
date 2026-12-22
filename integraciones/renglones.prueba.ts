import type { Element, ElementContent, Root } from 'hast';
import { fromHtmlIsomorphic } from 'hast-util-from-html-isomorphic';
import { describe, expect, it } from 'vitest';
import { renglones } from './renglones.ts';

/** Lo justo para leer el resultado: etiquetas, clases y texto, con el espacio duro a la vista. */
function escribir(nodo: Root | Element | ElementContent): string {
  if (nodo.type === 'text') return nodo.value.replaceAll('\u00A0', '~');
  if (nodo.type !== 'root' && nodo.type !== 'element') return '';
  const dentro = nodo.children.map((hijo) => (hijo.type === 'doctype' ? '' : escribir(hijo))).join('');
  if (nodo.type === 'root') return dentro;
  const { className } = nodo.properties;
  const clase = Array.isArray(className) ? `.${className.join('.')}` : '';
  return `<${nodo.tagName}${clase}>${dentro}</>`;
}

function pasar(html: string): string {
  const arbol = fromHtmlIsomorphic(html, { fragment: true });
  renglones()(arbol);
  return escribir(arbol);
}

describe('los cortes de renglón que se evitan al construir', () => {
  it('une la cifra y su unidad en el texto, también dentro de una tabla o de un énfasis', () => {
    expect(pasar('<p>operaciones de 0\nciclos y <em>80 ns</em></p>')).toBe(
      '<p>operaciones de 0~ciclos y <em>80~ns</></>',
    );
    expect(pasar('<table><tbody><tr><td>32 KiB</td></tr></tbody></table>')).toContain('<td>32~KiB</>');
  });

  it('no toca el código, las fórmulas, los dibujos ni los títulos', () => {
    for (const html of [
      '<pre><code>sleep 3 s</code></pre>',
      '<p><code class="language-math">t = 3 s</code></p>',
      '<svg><text>3 ns</text></svg>',
      '<h2>El capítulo 3 en 2 ns</h2>',
      '<h3>Qué hace <code>fork()</code>.</h3>',
    ]) {
      const sinTocar = pasar(html);
      expect(sinTocar).not.toContain('~');
      expect(sinTocar).not.toContain('entero');
    }
  });

  it('un código corto se queda con la puntuación que tiene pegada', () => {
    expect(pasar('<p>Con (<code>xor eax, eax</code>), nada. <code>imul rax, rsi</code>.</p>')).toBe(
      '<p>Con <span.entero>(<code>xor eax, eax</>),</> nada. <span.entero><code>imul rax, rsi</>.</></>',
    );
    expect(pasar('<p><code>a</code>, <code>b</code></p>')).toBe(
      '<p><span.entero><code>a</>,</> <span.entero><code>b</></></>',
    );
  });

  it('el texto del código no cambia', () => {
    expect(pasar('<p><code>sleep 3 s</code></p>')).toBe('<p><span.entero><code>sleep 3 s</></></>');
  });

  it('uno de más de 24 caracteres puede partirse, y el de un enlace no se toca', () => {
    const largo = '<p><code>gcc -std=c23 -O2 -Wall x.c</code>, así</p>';
    expect(pasar(largo)).toBe('<p><code>gcc -std=c23 -O2 -Wall x.c</>, así</>');
    expect(pasar('<p><a href="/x/"><code>fork()</code></a>.</p>')).toBe('<p><a><code>fork()</></>.</>');
  });
});
