import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Marcado } from './Marcado.tsx';

describe('texto con marcas', () => {
  it('cada marca tiene su etiqueta, y un término enlaza con su página', () => {
    const html = renderToStaticMarkup(
      <Marcado
        texto="`fork()` **no** copia *nada*: [[marco|los marcos]] y [[tlb]]."
        nombrar={(id) => id.toUpperCase()}
      />,
    );
    expect(html).toBe(
      '<code>fork()</code> <strong>no</strong> copia <em>nada</em>: ' +
        '<a href="/glosario/marco/" data-elemento="termino:marco">los marcos</a> y ' +
        '<a href="/glosario/tlb/" data-elemento="termino:tlb">TLB</a>.',
    );
  });

  it('lo que parece HTML se lee como texto', () => {
    expect(renderToStaticMarkup(<Marcado texto="`vector<int>` & <b>" />)).toBe(
      '<code>vector&lt;int&gt;</code> &amp; &lt;b&gt;',
    );
  });

  it('un texto mal escrito, o un término sin nombre, detiene la construcción', () => {
    expect(() => renderToStaticMarkup(<Marcado texto="2 * 3" />)).toThrow(/asterisco suelto.*2 \* 3/u);
    expect(() => renderToStaticMarkup(<Marcado texto="la [[tlb]]" />)).toThrow(/cómo se llama «tlb»/u);
  });
});
