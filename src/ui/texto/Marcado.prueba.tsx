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
      '<span class="entero"><code>fork()</code></span> <strong>no</strong> copia <em>nada</em>: ' +
        '<a href="/glosario/marco/" data-elemento="termino:marco">los marcos</a> y ' +
        '<a href="/glosario/tlb/" data-elemento="termino:tlb">TLB</a>.',
    );
  });

  it('con «abre», un término abre su ficha en la página; sin JavaScript sigue llevando al glosario', () => {
    expect(renderToStaticMarkup(<Marcado texto="la [[tlb|TLB]]" abre />)).toBe(
      'la <a href="/glosario/tlb/" data-elemento="termino:tlb" class="ed-t" data-abre="termino:tlb" data-senalable="">TLB</a>',
    );
  });

  it('un número no se separa de su unidad, salvo en el código, que se copia tal cual', () => {
    expect(renderToStaticMarkup(<Marcado texto="un 20 %, *64 KiB* y `20 % 3`" />)).toBe(
      'un 20\u00A0%, <em>64\u00A0KiB</em> y <span class="entero"><code>20 % 3</code></span>',
    );
  });

  it('lo que parece HTML se lee como texto', () => {
    expect(renderToStaticMarkup(<Marcado texto="`vector<int>` & <b>" />)).toBe(
      '<span class="entero"><code>vector&lt;int&gt;</code></span> &amp; &lt;b&gt;',
    );
  });

  it('un código corto va en su renglón con la puntuación pegada, y uno largo puede partirse', () => {
    expect(renderToStaticMarkup(<Marcado texto="Con (`xor eax, eax`), 0 ciclos en x86-64." />)).toBe(
      'Con <span class="entero">(<code>xor eax, eax</code>),</span> 0\u00A0ciclos en <span class="entero">x86-64</span>.',
    );
    expect(renderToStaticMarkup(<Marcado texto="`gcc -std=c23 -O2 -Wall x.c`, así" />)).toBe(
      '<code>gcc -std=c23 -O2 -Wall x.c</code>, así',
    );
  });

  it('un texto mal escrito, o un término sin nombre, detiene la construcción', () => {
    expect(() => renderToStaticMarkup(<Marcado texto="2 * 3" />)).toThrow(/asterisco suelto.*2 \* 3/u);
    expect(() => renderToStaticMarkup(<Marcado texto="la [[tlb]]" />)).toThrow(/cómo se llama «tlb»/u);
  });
});
