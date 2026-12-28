/** El rótulo de una historia es un texto de los datos: lleva las marcas del libro, y en la página no se ven. */
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Invariantes, Relatos } from './Leyenda.tsx';

const nada = (): void => undefined;
/** Lo que se lee, con el código entre corchetes. */
const leido = (html: string): string =>
  html.replace(/<code[^>]*>([^<]*)<\/code>/gu, '[$1]').replace(/<[^>]*>/gu, '');

const relato = {
  rotulo: null,
  texto: 'Todavía no ha ocurrido nada.',
  cierre: null,
  posibles: ['Lee', 'Escribe'],
  enEspera: false,
  todos: [],
  opciones: ['Escribe', 'Lee'],
} as const;

describe('lo que se puede elegir', () => {
  it('espera a que se conteste la pregunta, y mientras se dice que no ha ocurrido nada', () => {
    const conPregunta = (cerrada: boolean): string =>
      renderToStaticMarkup(<Relatos relatos={[relato]} cerrada={cerrada} alElegir={nada} />);
    expect(leido(conPregunta(true))).toBe('Todavía no ha ocurrido nada.');
    expect(conPregunta(true)).not.toContain('<button');
    expect(leido(conPregunta(false))).toBe(
      'Todavía no ha ocurrido nada.Lo siguiente lo eliges tú:LeeEscribe',
    );
  });

  it('tiene guardado el sitio de la opción más larga aunque en este paso no se ofrezca', () => {
    const html = renderToStaticMarkup(
      <Relatos relatos={[{ ...relato, posibles: [] }]} cerrada={false} alElegir={nada} />,
    );
    expect(html).toMatch(/class="hueco__enteros".*data-molde="Escribe"/u);
  });
});

describe('el rótulo de cada historia', () => {
  it('se dibuja con su código, en lo que se lee y en el sitio que se guarda', () => {
    const suyo = { texto: 'Escribe `x`.', cierre: null, posibles: [] };
    const html = renderToStaticMarkup(
      <Relatos
        relatos={[{ ...suyo, rotulo: 'Con `fsync`', enEspera: false, todos: [suyo], opciones: [] }]}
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
      <Invariantes invariantes={[{ nombre: 'todo llega', rotoEn: roto }]} rotulos={roto} />,
    );
    expect(leido(html)).toContain('(Con [fsync] y Sin [fsync])');
    expect(html).not.toContain('`');
  });
});
