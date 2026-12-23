/** El rótulo de una historia es un texto de los datos: lleva las marcas del libro, y en la página no se ven. */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Invariantes, Relatos } from './Leyenda.tsx';

const nada = (): void => undefined;
/** Lo que se lee, con el código entre corchetes. */
const leido = (html: string): string =>
  html.replace(/<code[^>]*>([^<]*)<\/code>/gu, '[$1]').replace(/<[^>]*>/gu, '');

describe('el rótulo de cada historia', () => {
  it('se dibuja con su código, en lo que se lee y en el sitio que se guarda', () => {
    const relato = { texto: 'Escribe `x`.', cierre: null, posibles: [] };
    const html = renderToStaticMarkup(
      <Relatos
        relatos={[{ ...relato, rotulo: 'Con `fsync`', enEspera: false, todos: [relato] }]}
        cerrada={false}
        alElegir={nada}
      />,
    );
    expect(leido(html)).toContain('Con [fsync]. Escribe [x].');
    expect(html).toMatch(/<strong>.*<code data-molde="fsync">.*<\/strong>/u);
    expect(html).not.toContain('`');
  });

  it('se dibuja también al decir en cuál se ha roto una regla', () => {
    const roto = ['Con `fsync`', 'Sin `fsync`'];
    const html = renderToStaticMarkup(
      <Invariantes invariantes={[{ nombre: 'todo llega', rotoEn: roto, seRompeEn: roto }]} />,
    );
    expect(leido(html)).toContain('(Con [fsync] y Sin [fsync])');
    expect(html).not.toContain('`');
  });
});
