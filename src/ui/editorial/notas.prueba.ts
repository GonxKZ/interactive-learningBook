import { describe, expect, it } from 'vitest';
import { cabeEnElMargen } from './notas.ts';

const palabras = (cuantas: number): string =>
  `<p>${Array.from({ length: cuantas }, () => 'eco').join(' ')}</p>`;

describe('qué notas van en el margen', () => {
  it('las cortas; a partir de 80 palabras, no', () => {
    expect(cabeEnElMargen(palabras(80))).toBe(true);
    expect(cabeEnElMargen(palabras(81))).toBe(false);
  });

  it('solo cuentan las palabras que se leen', () => {
    expect(cabeEnElMargen(`${palabras(79)}<a class="ed-t otra" href="/glosario/eco/">eco</a>`)).toBe(true);
  });

  it('lo que solo oye un lector de pantalla no ocupa sitio', () => {
    const cita =
      '<a class="ed-f" href="/biblioteca/x/"><sup aria-hidden="true">4</sup><span class="ed-oculto"> (fuente 4: The BCPL Reference Manual)</span></a>';
    expect(cabeEnElMargen(`<p>${cita}</p>${palabras(80)}`)).toBe(true);
  });

  it.each(['<pre><code>int x;</code></pre>', '<table><tr><td>1</td></tr></table>', '<figure></figure>'])(
    'una con algo que necesita ancho, no: %s',
    (dentro) => {
      expect(cabeEnElMargen(`<p>Mira.</p>${dentro}`)).toBe(false);
    },
  );
});
