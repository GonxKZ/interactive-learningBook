import type { Root } from 'hast';
import { fromHtmlIsomorphic } from 'hast-util-from-html-isomorphic';
import { describe, expect, it } from 'vitest';
import { renglones } from './renglones.ts';

/** Lo justo para leer el resultado: etiquetas, clases y texto, con el espacio duro a la vista. */
function escribir(nodo: Root | Root['children'][number]): string {
  if (nodo.type === 'text') return nodo.value.replaceAll('\u00A0', '~');
  if (nodo.type !== 'root' && nodo.type !== 'element') return '';
  const dentro = nodo.children.map(escribir).join('');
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

  it('un nombre con guion va entero, también dentro de un enlace o al lado de un código', () => {
    expect(pasar('<p>en <a href="/x/">un Cortex-M4</a> o un cliente-servidor.</p>')).toBe(
      '<p>en <a>un <span.entero>Cortex-M4</></> o un cliente-servidor.</>',
    );
    expect(pasar('<p><code>rax</code>, de x86-64, vale 3 ns.</p>')).toBe(
      '<p><span.entero><code>rax</>,</> de <span.entero>x86-64</>, vale 3~ns.</>',
    );
  });

  it('una opción va entera, y una dirección o una ruta se puede partir', () => {
    expect(pasar('<p>Compila con -O2 lo de https://example.org/x86-64 en /opt/x86-64.</p>')).toBe(
      '<p>Compila con <span.entero>-O2</> lo de https://example.org/x86-64 en /opt/x86-64.</>',
    );
    expect(pasar('<h2>Qué hace -O2 en C++-17</h2>')).toBe(
      '<h2>Qué hace <span.entero>-O2</> en <span.entero>C++-17</></>',
    );
  });

  it('en un título no cambia ni una letra: solo se aparta lo que va junto', () => {
    expect(pasar('<h2>El cambio en un Cortex-M4, instrucción a instrucción</h2>')).toBe(
      '<h2>El cambio en un <span.entero>Cortex-M4</>, instrucción a instrucción</>',
    );
    expect(pasar('<h3>De 100 a 2 ns con <code>fork()</code>.</h3>')).toBe(
      '<h3>De 100 a <span.entero>2 ns</> con <code>fork()</>.</>',
    );
  });

  it('no toca el código, las fórmulas ni los dibujos', () => {
    for (const html of [
      '<pre><code>sleep 3 s</code></pre>',
      '<p><code class="language-math">t = 3 s</code></p>',
      '<svg><text>3 ns</text></svg>',
      '<pre><code>x86-64 y UTF-8</code></pre>',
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
