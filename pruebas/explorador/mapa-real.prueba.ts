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
import { componer } from '#dominio/hipergrafo/textos.ts';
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
/** Los vínculos de un hito a otro, y si su texto lo compuso el programa. */
const entreHitos = biblioteca.hipergrafo.aristas.flatMap((arista) => {
  const desde = hitos.get(arista.desde);
  const hacia = hitos.get(arista.hacia);
  if (desde === undefined || hacia === undefined) return [];
  const compuesto = arista.porQue === componer(desde.arco, desde.nuevoLimite, hacia.mecanismo);
  return [{ arista, desde, hacia, compuesto }];
});

describe('los vínculos de la historia, en el mapa', () => {
  it('158 unen dos momentos seguidos del mismo asunto, y van como sucesiones', () => {
    const compuestos = entreHitos.filter(({ compuesto }) => compuesto);
    expect(compuestos).toHaveLength(158);
    expect(datos.sucesiones).toHaveLength(158);
    for (const { desde, hacia } of compuestos) expect(desde.arco).toBe(hacia.arco);
  });

  it('las otras 54 de problema a solución o de influencia son respuestas, y cada una tiene su texto', () => {
    const conRespuesta = entreHitos
      .filter(
        ({ arista, compuesto }) =>
          !compuesto && /^(?:problem_to_solution|historical_influence)$/u.test(arista.tipo),
      )
      .map(({ arista }) => arista.id);
    expect([...porQue.keys()].sort()).toEqual([...conRespuesta].sort());
    expect(datos.respuestas).toHaveLength(54);
  });

  it('un momento tiene como mucho uno antes y uno después en su asunto', () => {
    expect(new Set(datos.sucesiones.map(({ desde }) => desde)).size).toBe(158);
    expect(new Set(datos.sucesiones.map(({ hacia }) => hacia)).size).toBe(158);
  });

  it('los textos son frases cortas, sin flechas ni guiones largos', () => {
    for (const [id, texto] of porQue) {
      expect(texto, id).toMatch(/^\p{Lu}.*\.$/su);
      expect(texto, id).not.toMatch(/->|→|—|\*|`/u);
      expect(texto.length, id).toBeLessThanOrEqual(230);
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

  it('se abre con el hilo de Shannon a Meltdown', () => {
    const ficha = fichaDeObra(mapa, catalogo.obras.ids.indexOf('tomasulo-1967-multiple-arithmetic-units'));
    expect(ficha?.pasos.map(({ anio }) => anio)).toEqual([2018, 2006, 1967, 1945, 1938]);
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
