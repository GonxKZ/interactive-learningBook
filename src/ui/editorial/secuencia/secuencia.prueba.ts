/** El HTML que deja `<Secuencia>` en la página, y lo que dice al construir cuando sus datos no se pueden dibujar. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { abrirBanco } from '../../../../pruebas/editorial/banco.ts';
import type { Banco } from '../../../../pruebas/editorial/banco.ts';
import { libroDeSecuencias, secuenciasDePrueba } from '../../../../pruebas/editorial/secuencias.ts';
import type { Secuencia } from '#dominio/explicaciones/secuencia.ts';
import { defectosDe, recuadroDe, conCorchetes } from './dibujo.ts';

let banco: Banco;
beforeAll(async () => {
  banco = await abrirBanco();
}, 60_000);
afterAll(async () => {
  await banco.cerrar();
});

async function dibujar(id: string, secuencias = secuenciasDePrueba) {
  const locals = {};
  const alcance = await banco.abrirAlcance(locals, '/libro/prueba/', {
    libro: {
      ...libroDeSecuencias,
      contenido: {
        ...libroDeSecuencias.contenido,
        secuencias: new Map(secuencias.map((una) => [una.id, una])),
      },
    },
  });
  return {
    alcance,
    html: await banco.dibujar('/src/ui/editorial/Secuencia.astro', { props: { id }, locals }),
  };
}
const leido = (html: string) =>
  html
    .replace(/<\/(?:p|li|h\d|div|figcaption|button)>/gu, ' ')
    .replace(/<[^>]+>/gu, '')
    .replace(/\s+/gu, ' ')
    .trim();
const [modelo, larga] = secuenciasDePrueba;
if (modelo === undefined || larga === undefined) throw new Error('Faltan las secuencias de prueba');

describe('<Secuencia>', () => {
  it('escribe cada paso una vez en el dibujo y lo explica una vez al pie, por orden', async () => {
    const { html, alcance } = await dibujar(modelo.id);
    expect(alcance.informe()).toBeNull();
    const pasos = [...html.matchAll(/class="sec-texto" data-paso="([^"]+)"/gu)].map(([, id]) => id);
    expect(pasos).toHaveLength(modelo.intercambios.length + modelo.actividades.length);
    expect(pasos.slice(0, 4)).toEqual(['lee', 'busca', 'parado', 'fallo']);
    expect([...html.matchAll(/<p id="[^"]+" data-de="([^"]+)"/gu)].map(([, id]) => id)).toEqual(pasos);
    expect(leido(html)).toContain('4. Procesador a Sistema operativo: fallo de página. El procesador deja');
  });

  it('cada texto que se toca dice con palabras dónde está su explicación', async () => {
    const { html } = await dibujar(modelo.id);
    const descritos = [...html.matchAll(/aria-describedby="([^"]+)"/gu)].map(([, id]) => id);
    for (const id of descritos) expect(html).toContain(`<p id="${id}"`);
  });

  it('lo que va en código no enseña sus comillas invertidas', async () => {
    const { html } = await dibujar(larga.id);
    expect(html).not.toContain('`');
    expect(html).toContain('<code>0x20000100</code>');
  });

  it('nada se puede tocar hasta que llega el módulo', async () => {
    const { html } = await dibujar(modelo.id);
    const botones = html.match(/<button[^>]*>/gu) ?? [];
    expect(botones.length).toBeGreaterThan(12);
    expect(botones.filter((boton) => !/\sdisabled[\s>]/u.test(boton))).toEqual([]);
  });

  it('lo que sigue en la página siguiente se explica también allí, sin repetirse en papel', async () => {
    const { html } = await dibujar(modelo.id);
    const segundo = html.split('class="sec-tramo"')[2] ?? '';
    expect([...segundo.matchAll(/<p data-de="([^"]+)" class="sec-ya-dicho"/gu)].map(([, id]) => id)).toEqual([
      'parado',
    ]);
  });

  it('la que no cabe en una página repite los nombres, y cada participante se explica una vez en papel', async () => {
    const { html } = await dibujar(larga.id);
    const tramos = html.match(/class="sec-tramo"/gu)?.length ?? 0;
    expect(tramos).toBeGreaterThan(1);
    expect(html.match(/class="sec-nombres"/gu)).toHaveLength(tramos);
    expect(html.match(/<p data-del="[^"]+" class="sec-ya-dicho"/gu)).toHaveLength(5 * (tramos - 1));
  });

  it('escribe el tiempo solo cuando tiene unidad, y dice lo que no llega', async () => {
    expect((await dibujar(modelo.id)).html).not.toContain('sec-tiempo');
    const texto = leido((await dibujar(larga.id)).html);
    expect(texto).toContain('A la izquierda, el tiempo en tics.');
    expect(texto).toContain('(no llega)');
  });

  it('sin libro se queda en su sitio y no detiene nada', async () => {
    const html = await banco.dibujar('/src/ui/editorial/Secuencia.astro', {
      props: { id: modelo.id },
      locals: {},
    });
    expect(html).toContain('data-en-obras');
    expect(html).toContain(`data-secuencia="${modelo.id}"`);
    expect(html).toContain('Aquí irá');
  });
});

describe('lo que no se puede dibujar se dice al construir', () => {
  it('una secuencia que no existe', async () => {
    const { alcance, html } = await dibujar('sec-fallo-de-pajina');
    expect(html).not.toContain('<figure');
    expect(alcance.informe()).toContain(
      '<Secuencia id="sec-fallo-de-pajina">: no hay ninguna secuencia «sec-fallo-de-pajina». Se esperaba el nombre de un archivo de contenido/secuencias/. El más parecido es «sec-fallo-de-pagina».',
    );
  });

  it('alguien que no participa, un final antes del principio y dos pasos con el mismo nombre', () => {
    const [primero, segundo] = modelo.intercambios;
    if (primero === undefined || segundo === undefined) throw new Error('Faltan intercambios');
    const mala: Secuencia = {
      ...modelo,
      intercambios: [
        { ...primero, a: 'nadie' },
        { ...segundo, llega: segundo.sale - 1 },
        { ...segundo, llega: null },
        { ...primero, id: 'solo', a: primero.de },
      ],
      actividades: [],
    };
    expect(defectosDe(mala).map(({ problema }) => problema)).toEqual([
      '«lee» habla de «nadie», que no participa',
      '«fallo» acaba antes de empezar',
      'hay dos pasos que se llaman «fallo»',
      'en «solo», «programa» se habla a sí mismo',
    ]);
    expect(defectosDe(modelo)).toEqual([]);
  });
});

describe('el recuadro de una flecha', () => {
  const trozo = {
    paso: 'p',
    x1: 10,
    y1: 0,
    x2: 50,
    y2: 100,
    desde: 0,
    hasta: 1,
    saleDeBarra: false,
    llegaABarra: false,
  };

  it('sin barras va de línea a línea, en los dos sentidos', () => {
    expect(recuadroDe(trozo)).toBe('left:calc(10% + 0px);width:calc(40% + 0px);top:0%;height:100%');
    expect(recuadroDe({ ...trozo, x1: 50, x2: 10 })).toBe(
      'left:calc(10% + 0px);width:calc(40% + 0px);top:0%;height:100%',
    );
  });

  it('con barras empieza y acaba en su borde', () => {
    const conBarras = { ...trozo, saleDeBarra: true, llegaABarra: true };
    expect(recuadroDe(conBarras)).toContain('left:calc(10% + 6px);width:calc(40% + -12px)');
    expect(recuadroDe({ ...conBarras, x1: 50, x2: 10 })).toContain(
      'left:calc(10% + 6px);width:calc(40% + -12px)',
    );
    expect(recuadroDe({ ...trozo, llegaABarra: true })).toContain(
      'left:calc(10% + 0px);width:calc(40% + -6px)',
    );
  });

  it('dos trozos seguidos encajan: donde acaba uno empieza el otro', () => {
    const barras = { saleDeBarra: true, llegaABarra: true };
    expect(recuadroDe({ ...trozo, ...barras, x2: 20, hasta: 0.25 })).toContain(
      'left:calc(10% + 6px);width:calc(10% + -3px)',
    );
    expect(recuadroDe({ ...trozo, ...barras, x1: 20, desde: 0.25 })).toContain('left:calc(20% + 3px)');
  });
});

describe('conCorchetes', () => {
  it.each([
    ['grande[500000] = 1', 'grande\\[500000\\] = 1'],
    ['`v[1]` y v[0]', '`v[1]` y v\\[0\\]'],
    ['[[tlb]] y [[tlb|la TLB]]', '[[tlb]] y [[tlb|la TLB]]'],
    ['ya escapado, \\[0\\]', 'ya escapado, \\[0\\]'],
    ['un aviso', 'un aviso'],
  ])('«%s»', (escrito, marcado) => {
    expect(conCorchetes(escrito)).toBe(marcado);
  });
});
