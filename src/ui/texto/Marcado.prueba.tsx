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

  it('con «abre», un término abre su ficha en la página; sin JavaScript sigue llevando al glosario', () => {
    expect(renderToStaticMarkup(<Marcado texto="la [[tlb|TLB]]" abre />)).toBe(
      'la <a href="/glosario/tlb/" data-elemento="termino:tlb" class="ed-t" data-abre="termino:tlb" data-senalable="">TLB</a>',
    );
  });

  it('un número no se separa de su unidad, salvo en el código, que se copia tal cual', () => {
    expect(renderToStaticMarkup(<Marcado texto="un 20 %, *64 KiB* y `20 % 3`" />)).toBe(
      'un 20\u00A0%, <em>64\u00A0KiB</em> y <code>20 % 3</code>',
    );
  });

  it('un nombre con guion no se parte, salvo en el código', () => {
    const entero = (nombre: string) => `<span class="sin-partir">${nombre}</span>`;
    expect(renderToStaticMarkup(<Marcado texto="en x86-64, *RISC-V*, [[utf-8|UTF-8]] y `gcc -O2`" />)).toBe(
      `en ${entero('x86-64')}, <em>${entero('RISC-V')}</em>, ` +
        `<a href="/glosario/utf-8/" data-elemento="termino:utf-8">${entero('UTF-8')}</a> y <code>gcc -O2</code>`,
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
