/** El HTML que deja `<Ecuacion>` en la página, y lo que dice al construir cuando la fórmula y sus datos no casan. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { abrirBanco } from '../../../../pruebas/editorial/banco.ts';
import type { Banco } from '../../../../pruebas/editorial/banco.ts';
import { ecuacionesDePrueba } from '../../../../pruebas/editorial/ecuaciones.ts';
import { libroDeFormulas } from '../../../../pruebas/editorial/libro-de-formulas.ts';
import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';
import {
  conUnidad,
  curvaDe,
  deUnaPuntaAOtra,
  enFormula,
  junto,
  loQueDiceUnaRaya,
  rayasEnElDibujo,
  valorConUnidad,
} from './dibujo.ts';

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

  it('la flecha mueve un paso del símbolo, y debajo de la tira está entre qué valores se mueve', async () => {
    const { html } = await dibujar('ec-prueba-signo-y-exponente');
    const exponente = html.match(/<input[^>]*data-mando="e"[^>]*>/u)?.[0] ?? '';
    expect(exponente).toMatch(/max="253"/u);
    expect(exponente).toMatch(/step="1"/u);
    expect(leido(html)).toMatch(/1 ?254/u);
    expect(html.match(/class="ec-marcas"/gu)).toHaveLength(3);
  });

  it('en el caso resuelto se oye cada símbolo, y no solo su valor', async () => {
    const { html } = await dibujar('ec-amdahl');
    const caso = html.slice(html.indexOf('ec-caso'));
    expect(caso).toMatch(/<math[^>]*>[\s\S]*?<mi>f<\/mi>/u);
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
  it('un valor lleva su unidad sin separarse de ella, en singular si es uno', () => {
    expect(conUnidad(1.5, 'ciclos')).toBe('1,5\u00a0ciclos');
    expect([1, -1, 1.5, 0, 2].map((uno) => conUnidad(uno, ['página', 'páginas']))).toEqual([
      '1\u00a0página',
      '−1\u00a0página',
      '1,5\u00a0páginas',
      '0\u00a0páginas',
      '2\u00a0páginas',
    ]);
    expect(conUnidad(1.5, null)).toBe('1,5');
    expect(conUnidad(NaN, 'ciclos')).toBe('no se puede calcular');
    // Junto a la tira se puede partir por la unidad y entre dos grupos de cifras, y por ningún sitio más.
    expect(junto(65536, 'B')).toBe('65\u202F\u200B536 B');
  });

  it('el de un símbolo lleva todas sus cifras, para que quien rehaga la cuenta llegue al mismo número', () => {
    expect(valorConUnidad(0.077625, { paso: 0.000001, unidad: null })).toBe('0,077625');
    expect(valorConUnidad(0.077625, { paso: 0.001, unidad: 'V' })).toBe('0,078\u00a0V');
  });

  it('dentro de la fórmula va sin unidad, salvo que las unidades escondan un factor', () => {
    const tension = { tex: 'V', paso: 0.05, unidad: 'V' };
    const hilos = { tex: 'N', paso: 0.1, unidad: '× 10⁹' };
    const sin = { tex: 'P = N \\cdot V^2' };
    const dentro = { ...sin, unidadesDentro: true };
    expect(enFormula(1.5, tension, sin)).toBe('1,5');
    expect(enFormula(-2, { ...tension, unidad: null }, dentro)).toBe('(−2)');
    // Lo que lleva un exponente va entero entre paréntesis, porque también se eleva la unidad.
    expect(enFormula(1.5, tension, dentro)).toBe('(1,5\u00a0V)');
    expect(enFormula(1.5, { ...tension, tex: 'U' }, dentro)).toBe('1,5\u00a0V');
    expect(enFormula(28, hilos, dentro)).toBe('(28\u00a0× 10⁹)');
  });

  it('dice entre qué resultados lleva cada símbolo, y qué significa una raya', () => {
    const de = (...resultados: readonly number[]) =>
      deUnaPuntaAOtra({ id: 'a', recorrido: [], sitios: [], resultados, seDibuja: true }, 'W');
    expect(de(4, 6, 7.75)).toBe('de 4 a 7,75\u00a0W');
    expect(de(0, 127, -128, -1)).toBe('entre −128 y 127\u00a0W');
    expect(de(3, 3)).toBe('siempre 3\u00a0W');
    expect([1, 2, 20].map((ordenes) => loQueDiceUnaRaya({ ordenes, alturas: [] }))).toEqual([
      'diez veces más',
      'cien veces más',
      '10²⁰ veces más',
    ]);
    expect(rayasEnElDibujo({ ordenes: 1, alturas: [0, 0.5] })).toBe('M0 100.00H100M0 50.00H100');
    expect(rayasEnElDibujo(null)).toBe('');
  });

  const escala = { minimo: 0, maximo: 10, desde: null };
  const curva = (sitios: readonly number[], resultados: readonly number[], seDibuja = true) =>
    curvaDe({ id: 'a', recorrido: sitios, sitios, resultados, seDibuja }, escala);

  it('una curva que mentiría entre un valor y el siguiente no se dibuja', () => {
    expect(curva([0, 1], [0, 10], false)).toEqual({ linea: '', relleno: '' });
  });

  it('la curva se corta donde no hay resultado, y un punto suelto no se dibuja', () => {
    expect(curva([0, 0.25, 0.5, 0.75, 1], [0, 10, NaN, 5, NaN])).toEqual({
      linea: 'M0.00 100.00L25.00 0.00',
      relleno: 'M0.00 100L0.00 100.00L25.00 0.00L25.00 100Z',
    });
  });

  it('con dos o tres valores no hay camino de uno a otro, y se dibujan escalones', () => {
    expect(curva([0, 1], [0, 10]).linea).toBe('M0.00 100.00L50.00 100.00L50.00 0.00L100.00 0.00');
    expect(curva([0, 0.5, 1], [10, 0, 10]).linea).toBe(
      'M0.00 0.00L25.00 0.00L25.00 100.00L75.00 100.00L75.00 0.00L100.00 0.00',
    );
  });
});
