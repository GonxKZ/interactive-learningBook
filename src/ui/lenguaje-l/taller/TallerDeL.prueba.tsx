import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { PROGRAMAS_DEL_TALLER } from '#dominio/lenguaje-l/taller/programas.ts';
import { TallerDeL } from './TallerDeL.tsx';

/** Las letras de la página, sin etiquetas. */
const letras = (html: string): string =>
  html
    .replace(/<[^>]*>/gu, ' ')
    .replaceAll('&gt;', '>')
    .replaceAll('&lt;', '<')
    .replaceAll('&quot;', '"')
    .replace(/\s+/gu, ' ');

describe('el taller, impreso y sin ponerse en marcha', () => {
  it.each(PROGRAMAS_DEL_TALLER.map(({ id }) => [id] as const))('enseña «%s» en las seis etapas', (id) => {
    const html = renderToStaticMarkup(<TallerDeL programa={id} />);
    expect(html.match(/class="tl-tira"/gu)).toHaveLength(6);
    expect(html).not.toMatch(/NaN|undefined|\[object/u);
    // El grabado se imprime, y la tabla lleva los datos de la partícula que se sigue.
    expect(html.match(/<path d="M/gu)?.length).toBeGreaterThan(20);
    expect(letras(html)).toContain('Partícula');
  });

  it('cada etapa enseña lo que ha dado el trozo elegido', () => {
    const texto = letras(renderToStaticMarkup(<TallerDeL programa="rebotan" />));
    expect(texto).toContain('p.vy - G * dt');
    expect(texto).toContain('MUL_N');
    expect(texto).toContain('mulsd');
    expect(texto).toContain('f64.mul');
    expect(texto).toMatch(
      /De 7 fichas salen \d+ instrucciones de la máquina de pila, \d+ de tres direcciones, \d+ de x86-64 y \d+ de WebAssembly\./u,
    );
  });

  it('un capítulo puede pedir solo unas etapas y quitar los demás programas', () => {
    const html = renderToStaticMarkup(
      <TallerDeL programa="viento" hojas={['arbol', 'pila']} conProgramas={false} />,
    );
    expect(html.match(/class="tl-tira"/gu)).toHaveLength(2);
    expect(html).not.toContain('tl-lenguetas');
    expect(letras(html)).toMatch(/De 8 fichas salen \d+ instrucciones de la máquina de pila\./u);
    expect(() => renderToStaticMarkup(<TallerDeL programa="otro" />)).toThrow('«otro»');
  });
});
