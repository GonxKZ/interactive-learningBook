/** El HTML que deja `<Ecuacion>` en la página, y lo que dice al construir cuando la fórmula y sus datos no casan. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { abrirBanco } from '../../../../pruebas/editorial/banco.ts';
import type { Banco } from '../../../../pruebas/editorial/banco.ts';
import { ecuacionesDePrueba, libroDeFormulas } from '../../../../pruebas/editorial/ecuaciones.ts';
import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';
import { conUnidad, curvaDe, enFormula, junto } from './dibujo.ts';

let banco: Banco;
beforeAll(async () => {
  banco = await abrirBanco();
}, 60_000);
afterAll(async () => {
  await banco.cerrar();
});

const conLibro = (...ecuaciones: readonly Ecuacion[]) => ({
  libro: {
    ...libroDeFormulas,
    contenido: {
      ...libroDeFormulas.contenido,
      ecuaciones: new Map(ecuaciones.map((una) => [una.id, una])),
    },
  },
});
async function dibujar(id: string, ecuaciones = ecuacionesDePrueba) {
  const locals = {};
  const alcance = await banco.abrirAlcance(locals, '/libro/prueba/', conLibro(...ecuaciones));
  const una = () => banco.dibujar('/src/ui/editorial/Ecuacion.astro', { props: { id }, locals });
  return { alcance, una, html: await una() };
}
const leido = (html: string) =>
  html
    .replace(/<annotation[\s\S]*?<\/annotation>/gu, ' ')
    .replace(/<\/(?:p|li|h\d|div|figcaption)>/gu, ' ')
    .replace(/<[^>]+>/gu, '')
    .replace(/\s+/gu, ' ')
    .trim();
/** Los valores de la línea de números, por el nombre de su símbolo. */
const valores = (html: string) =>
  [...html.matchAll(/data-vale="([^"]+)"[^>]*><span class="ec-vale">([^<]*)</gu)].map(([, id, vale]) => [
    id,
    vale,
  ]);

describe('<Ecuacion>', () => {
  it('marca cada símbolo en la fórmula y escribe la misma con sus valores', async () => {
    const { html, alcance } = await dibujar('ec-amdahl');
    expect(alcance.informe()).toBeNull();
    const marcados = [...html.matchAll(/class="enclosing[^"]*"[^>]*data-simbolo="([^"]+)"/gu)].map(
      ([, id]) => id,
    );
    expect(marcados.sort()).toEqual(['f', 'f', 'n', 'resultado']);
    expect(Object.fromEntries(valores(html))).toEqual({ f: '0,9', n: '9', resultado: '5' });
  });

  it('los valores van también en los exponentes, que se escriben más pequeños', async () => {
    const { html } = await dibujar('ec-prueba-signo-y-exponente');
    expect(Object.fromEntries(valores(html))).toEqual({
      s: '0',
      e: '129',
      f: '5\u202F242\u202F880',
      resultado: '6,5',
    });
  });

  it('dice qué es cada símbolo, cómo se lee, un caso resuelto, los límites y de dónde sale', async () => {
    const texto = leido((await dibujar('ec-amdahl')).html);
    expect(texto).toContain('parte que se reparte, que se lee «efe». Qué parte del tiempo');
    expect(texto).toContain('La aceleración es uno partido por');
    expect(texto).toContain('1 − 0,9 = 0,1');
    expect(texto).toContain('Supone que el trabajo mide siempre lo mismo');
    expect(texto).toContain('p. 34');
  });

  it('las tiras llegan quietas, con su valor y su unidad para quien no las ve', async () => {
    const { html } = await dibujar('ec-prueba-tiempo-medio');
    const mandos = html.match(/<input[^>]*>/gu) ?? [];
    expect(mandos).toHaveLength(3);
    expect(mandos.filter((mando) => !/\sdisabled[\s>]/u.test(mando))).toEqual([]);
    expect(html).toContain('aria-valuetext="200\u00a0ciclos"');
    expect(html).toContain('aria-label="lo que tarda un fallo"');
  });

  it('la hoja de KaTeX se pide una vez en cada página', async () => {
    const { html, una } = await dibujar('ec-amdahl');
    expect(html.match(/<link rel="stylesheet"/gu)).toHaveLength(1);
    expect(await una()).not.toContain('<link');
  });

  it('lo que va en código no enseña sus comillas invertidas, ni en el dibujo ni en lo que se oye', async () => {
    const { html } = await dibujar('ec-prueba-muchos-simbolos');
    expect(html).not.toContain('`');
    expect(html).toContain('aria-label="veces que sale fork"');
    expect(html).toMatch(/class="ec-nombre"[^>]*>\s*veces que sale (?:<span[^>]*>)?<code>fork<\/code>/u);
  });

  it('sin libro dice qué irá en su sitio y no detiene nada', async () => {
    const html = await banco.dibujar('/src/ui/editorial/Ecuacion.astro', {
      props: { id: 'ec-amdahl' },
      locals: {},
    });
    expect(html).toMatch(/<figure[^>]*data-en-obras[^>]*data-ecuacion="ec-amdahl"/u);
    expect(html).toContain('Aquí irá una fórmula');
  });
});

describe('lo que no casa se dice al construir', () => {
  it('una fórmula que no existe', async () => {
    const { alcance, html } = await dibujar('ec-amdhal');
    expect(html).not.toContain('<figure');
    expect(alcance.informe()).toContain(
      '<Ecuacion id="ec-amdhal">: no hay ninguna fórmula «ec-amdhal». Se esperaba el nombre de un archivo de contenido/ecuaciones/. El más parecido es «ec-amdahl».',
    );
  });

  it('un símbolo que no sale en la fórmula, y el resultado', async () => {
    const [amdahl] = ecuacionesDePrueba;
    if (amdahl === undefined) throw new Error('No hay ninguna');
    const [primero] = amdahl.simbolos;
    const { alcance } = await dibujar('ec-amdahl', [
      {
        ...amdahl,
        simbolos: [primero, { ...primero, id: 'm', tex: 'm' }],
        resultado: { ...amdahl.resultado, tex: 'S' },
      },
    ]);
    expect(alcance.informe()).toContain(
      '<Ecuacion id="ec-amdahl">: su fórmula no lleva el símbolo «m», el resultado. Se esperaba el mismo `tex` en el símbolo y en la fórmula.',
    );
  });
});

describe('lo que se vuelve a escribir al mover un símbolo', () => {
  it('un valor lleva su unidad sin separarse de ella, y dentro de la fórmula, paréntesis si hacen falta', () => {
    expect(conUnidad(1.5, 'ciclos')).toBe('1,5\u00a0ciclos');
    expect(conUnidad(1.5, null)).toBe('1,5');
    expect(conUnidad(NaN, 'ciclos')).toBe('no se puede calcular');
    // Junto a la tira se puede partir por la unidad y entre dos grupos de cifras, y por ningún sitio más.
    expect(junto(65536, 'B')).toBe('65\u202F\u200B536 B');
    expect([enFormula(2), enFormula(-2)]).toEqual(['2', '(−2)']);
    expect(enFormula(1.5e-9)).toMatch(/^\(1,5.×.+\)$/u);
  });

  it('una curva que mentiría entre parada y parada no se dibuja', () => {
    const escala = { minimo: 0, maximo: 10, desde: null };
    expect(curvaDe({ id: 'a', recorrido: [0, 1], resultados: [0, 10], seDibuja: false }, escala)).toEqual({
      linea: '',
      relleno: '',
    });
  });

  it('la curva se corta donde no hay resultado, y un punto suelto no se dibuja', () => {
    const escala = { minimo: 0, maximo: 10, desde: null };
    const curva = curvaDe(
      { id: 'a', recorrido: [0, 1, 2, 3, 4], resultados: [0, 10, NaN, 5, NaN], seDibuja: true },
      escala,
    );
    expect(curva).toEqual({
      linea: 'M0.00 100.00L25.00 0.00',
      relleno: 'M0.00 100L0.00 100.00L25.00 0.00L25.00 100Z',
    });
  });
});
