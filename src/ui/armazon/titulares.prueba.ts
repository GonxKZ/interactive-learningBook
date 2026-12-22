import { describe, expect, it } from 'vitest';
import { titularesDe } from './titulares.ts';

describe('los titulares del índice', () => {
  it('conservan el código, el énfasis y lo que va junto', () => {
    const html =
      '<h2 id="static"><code>static</code> cambia</h2><p>…</p>' +
      '<h3 class="x" id="arm">Un <span class="entero">Cortex-M4</span> <em>a fondo</em></h3>';
    expect([...titularesDe(html)]).toEqual([
      ['static', '<code>static</code> cambia'],
      ['arm', 'Un <span class="entero">Cortex-M4</span> <em>a fondo</em>'],
    ]);
  });

  it('pierden los enlaces, que no pueden ir dentro de otro', () => {
    expect(titularesDe('<h2 id="a">La <a href="/glosario/tlb/">TLB</a></h2>').get('a')).toBe('La TLB');
  });

  it('con una fórmula no salen, ni tampoco los de otro nivel o sin dirección', () => {
    const html =
      '<h2 id="k">De <span class="katex">x</span></h2><h4 id="h">Cuatro</h4><h2>Sin dirección</h2>';
    expect(titularesDe(html).size).toBe(0);
  });
});
