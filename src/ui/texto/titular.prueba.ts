import { describe, expect, it } from 'vitest';
import { sinMarcas, titularHtml } from './titular.ts';

describe('un título o una frase del plan', () => {
  it('aparta lo que va junto y escapa el resto', () => {
    expect(titularHtml('Un Cortex-M4 & <2 ns>')).toBe(
      'Un <span class="entero">Cortex-M4</span> &amp; <span class="entero">&lt;2 ns&gt;</span>',
    );
    expect(titularHtml('Qué es un proceso')).toBe('Qué es un proceso');
  });

  it('dibuja el código, y el corto va entero con la puntuación que lleve pegada', () => {
    expect(titularHtml('Cada formato de `printf` y (`a < b`), dentro')).toBe(
      'Cada formato de <span class="entero"><code>printf</code></span> y <span class="entero">(<code>a &lt; b</code>),</span> dentro',
    );
    expect(titularHtml('`gcc -std=c23 -Wall -Wextra x.c`, entero no cabe')).toBe(
      '<code>gcc -std=c23 -Wall -Wextra x.c</code>, entero no cabe',
    );
  });

  it('un asterisco, unos corchetes o un acento grave suelto son lo que parecen', () => {
    for (const frase of ['En T * x; no sabes', 'En [[nodiscard]] inline', 'const* const* p', 'Un ` suelto'])
      expect(titularHtml(frase)).toBe(frase);
  });

  it('en la descripción de la página no quedan marcas', () => {
    expect(sinMarcas('Con `int a` y `int b`, T * x')).toBe('Con int a y int b, T * x');
  });
});
