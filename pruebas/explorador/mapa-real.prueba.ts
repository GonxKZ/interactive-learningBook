/**
 * El mapa con la biblioteca y el plan de verdad: que cada vínculo se cuente como lo que es, que todos los
 * textos estén y que sigan siendo ciertas las frases que la página dice del catálogo.
 */
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { compactar } from '#aplicacion/biblioteca/catalogo.ts';
import { indexar } from '#aplicacion/biblioteca/indice.ts';
import { prepararDatosDelMapa } from '#aplicacion/biblioteca/mapa/datos.ts';
import { buscarPreguntas, fichaDeObra, sinMarcas } from '#aplicacion/biblioteca/mapa/ficha.ts';
import { leerDatosDelMapa } from '#aplicacion/biblioteca/mapa/leer-datos.ts';
import { capasDelMapa, enVariasCapas, prepararMapa } from '#aplicacion/biblioteca/mapa/mapa.ts';
import { leerRespuestas } from '#aplicacion/biblioteca/mapa/respuestas.ts';
import textos from '#datos/textos/respuestas.json' with { type: 'json' };
import { abrirBiblioteca } from '#infra/biblioteca/biblioteca.ts';
import { abrirContenido } from '#infra/contenido/contenido.ts';

const biblioteca = await abrirBiblioteca();
const { plan, secciones } = await abrirContenido(biblioteca);
const catalogo = compactar(biblioteca, plan);
const porQue = leerRespuestas(textos);
const datos = prepararDatosDelMapa(biblioteca, plan, catalogo, porQue, new Set(secciones.keys()));
const mapa = prepararMapa(indexar(catalogo), datos);

const hitos = new Map<string, (typeof biblioteca.hipergrafo.hitos)[number]>(
  biblioteca.hipergrafo.hitos.map((hito) => [hito.id, hito]),
);
/** Los vínculos entre dos hitos que se señalan en el mapa. */
const lugares = new Map<string, number>(datos.momentos.map(({ id }, lugar) => [id, lugar]));
const entreMomentos = biblioteca.hipergrafo.aristas.flatMap((arista) => {
  const [desde, hacia] = [lugares.get(arista.desde), lugares.get(arista.hacia)];
  return desde === undefined || hacia === undefined ? [] : [{ arista, desde, hacia }];
});
const responden = entreMomentos.filter(({ arista }) =>
  ['problem_to_solution', 'historical_influence'].includes(arista.tipo),
);
/** Las que tienen en `datos/correcciones/grafo.json` una razón escrita con su obra delante. */
const conSuRazon = new Set<string>(
  biblioteca.hipergrafo.aristas.flatMap(({ id }) =>
    biblioteca.correcciones.get(id)?.some(({ campo }) => campo === 'porQue') === true ? [id] : [],
  ),
);

describe('los vínculos de la historia, en el mapa', () => {
  it('son respuestas las que el grafo da como solución o como influencia, y ninguna otra', () => {
    const parejas = (unas: readonly { desde: number; hacia: number }[]): readonly string[] =>
      unas.map(({ desde, hacia }) => `${String(desde)} ${String(hacia)}`).sort();
    expect(datos.respuestas.length).toBeGreaterThan(0);
    expect(parejas(datos.respuestas)).toEqual(parejas(responden));
  });

  it('cada respuesta se cuenta en un solo sitio: aquí, si el grafo no tiene su propia razón', () => {
    const sinRazon = responden.flatMap(({ arista }) => (conSuRazon.has(arista.id) ? [] : [arista.id]));
    expect([...porQue.keys()].sort()).toEqual(sinRazon.sort());
  });

  it('dos momentos seguidos de un asunto, o se respondieron o van como sucesión', () => {
    const porAsunto = new Map<string, number[]>();
    for (const { arco, id } of [...hitos.values()].sort((a, b) => a.anio - b.anio)) {
      const lugar = lugares.get(id);
      if (lugar !== undefined) porAsunto.set(arco, [...(porAsunto.get(arco) ?? []), lugar]);
    }
    const seguidos = new Set(
      [...porAsunto.values()].flatMap((unos) =>
        unos
          .sort((a, b) => a - b)
          .slice(1)
          .map((hacia, k) => `${String(unos[k])} ${String(hacia)}`),
      ),
    );
    const sucesiones = datos.sucesiones.map(({ desde, hacia }) => `${String(desde)} ${String(hacia)}`);
    const respuestas = new Set(
      datos.respuestas.map(({ desde, hacia }) => `${String(desde)} ${String(hacia)}`),
    );
    expect(new Set(sucesiones).size).toBe(sucesiones.length);
    expect([...sucesiones].sort()).toEqual([...seguidos].filter((una) => !respuestas.has(una)).sort());
  });

  it('los textos son frases cortas, sin flechas ni guiones largos', () => {
    for (const { desde, hacia, porQue: texto } of datos.respuestas) {
      const cual = `${datos.momentos[desde]?.id ?? ''} y ${datos.momentos[hacia]?.id ?? ''}`;
      expect(texto, cual).toMatch(/^\p{Lu}.*\.$/su);
      expect(texto, cual).not.toMatch(/->|→|—|\*|`/u);
      expect(texto.length, cual).toBeLessThanOrEqual(230);
    }
  });
});

describe('el mapa de verdad', () => {
  it('todas las obras y todos los momentos caben entre el primer año y el último', () => {
    const filas = mapa.disposicion.filas.length;
    expect(mapa.disposicion.filas.flat()).toHaveLength(catalogo.obras.ids.length);
    // Todos menos el del propio libro: sus fuentes son los documentos de origen, y no se publican.
    const publicadas = new Set<string>(catalogo.obras.ids);
    const sinObras = [...hitos.values()].filter(({ recursos }) =>
      recursos.every((id) => !publicadas.has(biblioteca.recursos.get(id)?.copiaDe ?? id)),
    );
    expect(sinObras.map(({ id }) => id)).toEqual(['ms-2026-atlas-origin-synthesis']);
    expect(mapa.marcas).toHaveLength(hitos.size - 1);
    for (const { y } of mapa.marcas) {
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(filas);
    }
  });

  it('las capas suman las obras de la biblioteca, y las que salen de más están guardadas en varias', () => {
    const capas = capasDelMapa(mapa, plan);
    const total = catalogo.obras.ids.length;
    // Cada obra, una vez y en una sola capa: lo que dice la página y las hojas que se dibujan.
    expect(capas.flatMap(({ obras }) => obras).sort((a, b) => a - b)).toEqual([...catalogo.obras.ids.keys()]);
    for (const { nombre, obras, alPulsarla } of capas) {
      const salen = new Set(alPulsarla);
      expect(
        obras.filter((p) => !salen.has(p)),
        nombre,
      ).toEqual([]);
    }

    // Las 85 copias del catálogo son de 81 obras: 77 están en dos capas y cuatro, en tres.
    const enCuantas = catalogo.obras.ids.map(
      (_, p) => capas.filter(({ alPulsarla }) => alPulsarla.includes(p)).length,
    );
    const veces = (cuantas: number): number => enCuantas.filter((una) => una === cuantas).length;
    expect([veces(1), veces(2), veces(3)]).toEqual([total - 81, 77, 4]);
    expect(enVariasCapas(capas)).toBe(81);
  });

  it('las preguntas con código se encuentran y se leen sin sus comillas invertidas', () => {
    const todas = buscarPreguntas(mapa, '');
    const conCodigo = todas.filter(({ pregunta }) => pregunta.includes('`'));
    expect(conCodigo.length).toBeGreaterThan(10);
    for (const { id, pregunta } of conCodigo) {
      const llana = sinMarcas(pregunta);
      // Los corchetes dobles pueden ser del código, como en [[nodiscard]].
      expect(llana, id).not.toContain('`');
      expect(buscarPreguntas(mapa, llana).map((una) => una.id)).toContain(id);
    }
  });

  it('todas las obras tienen al menos un capítulo que las usa', () => {
    const usadas = new Set(catalogo.miembros.capitulo.flat());
    expect(catalogo.obras.ids.filter((_, posicion) => !usadas.has(posicion))).toEqual([]);
  });

  it('se abre con el hilo de ALGOL 60 a C++26, y cada paso se señala con la obra de la que habla', () => {
    const simula = catalogo.obras.ids.indexOf('05-2002-dahl-birth-of-object-orientation-simula');
    const ficha = fichaDeObra(mapa, simula);
    expect(ficha?.pasos.map(({ anio, obra }) => [anio, obra.id])).toEqual([
      [2026, '07-spec-2026-wg21-cpp26-n5050'],
      [2023, '07-spec-2023-wg21-cpp23-n4950'],
      [2020, '07-spec-2020-wg21-cpp20-n4861'],
      [2006, '08-paper-2006-dos-reis-stroustrup-popl06'],
      [1988, '08-paper-1988-stroustrup-parameterized-types'],
      [1982, '07-paper-1982-stroustrup-classes-for-c'],
      [1972, '05-2002-dahl-birth-of-object-orientation-simula'],
      [1960, '05-1960-naur-backus-report-algol60'],
    ]);
  });

  it('el año más ancho lo es por dos libros guardados capítulo a capítulo', () => {
    const [masLleno, segundo] = mapa.disposicion.filas.toSorted((a, b) => b.length - a.length);
    const titulos = (masLleno ?? []).map((p) => catalogo.obras.titulos[p] ?? '');
    const de = (libro: string): number => titulos.filter((titulo) => titulo.startsWith(libro)).length;
    expect(de('Operating Systems: Three Easy Pieces')).toBeGreaterThan(30);
    expect(de('Game Programming Patterns')).toBeGreaterThan(20);
    // Sin ellos no lo sería.
    const sinLosDos =
      titulos.length - de('Operating Systems: Three Easy Pieces') - de('Game Programming Patterns');
    expect(sinLosDos).toBeLessThan(segundo?.length ?? 0);
  });

  it('lo que se pide al tocarlo pesa menos de 45 KB comprimido y se lee entero al llegar', () => {
    const json = JSON.stringify(datos);
    expect(gzipSync(json, { level: 9 }).length).toBeLessThan(45_000);
    expect(leerDatosDelMapa(JSON.parse(json), catalogo)).toEqual(datos);
  });
});
