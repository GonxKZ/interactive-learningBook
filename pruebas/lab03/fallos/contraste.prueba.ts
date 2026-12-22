/**
 * Contraste de la mesa de fallos con Linux.
 *
 * `resultados.json` lo escribe `generar.ts`. Aquí se vuelve a pasar por el motor una muestra de lo que
 * contestó Linux, y se comprueba que las diferencias del contraste entero son el ruido que explica `ruido.ts`.
 */
import { describe, expect, it } from 'vitest';
import { comparar } from './comparar.ts';
import { leerTandas, type Tanda } from './resultados.ts';
import { claseDeRuido } from './ruido.ts';

const tandas = leerTandas();
const total = (que: keyof Tanda['resumen']): number =>
  tandas.reduce((suma, { resumen }) => suma + resumen[que], 0);
const secuencias = tandas.flatMap(({ muestra }) => muestra.map((una) => una.split('|')));

describe('Linux', () => {
  const dudosas = tandas.flatMap((tanda) => tanda.dudosas);

  it('no se separó del motor más que por el ruido de la máquina, y ninguna diferencia se repitió', () => {
    const sinPerdon = dudosas.filter(
      ({ linux, mesa, otraVez }) => otraVez > 0 || claseDeRuido(linux, mesa) === null,
    );
    expect(sinPerdon).toEqual([]);
    expect(total('operaciones')).toBeGreaterThan(150_000);
  });
  it('el ruido es poco: menos de una secuencia de cada cien', () => {
    expect(dudosas.length / total('secuencias')).toBeLessThan(0.01);
  });
  it('hubo de todo: fallos menores, mayores, copias y señales, y pocas secuencias se cortaron', () => {
    for (const que of ['menores', 'mayores', 'copias', 'senales'] as const) {
      expect(total(que) / total('operaciones')).toBeGreaterThan(0.02);
    }
    expect(total('cortadas') / total('secuencias')).toBeLessThan(0.1);
  });
  it('contestó lo mismo que el motor en la muestra', () => {
    const comparadas = secuencias.map(comparar);
    expect(comparadas.flatMap(({ distinta }) => distinta ?? [])).toEqual([]);
    expect(comparadas.reduce((suma, { operaciones }) => suma + operaciones, 0)).toBeGreaterThan(1500);
  });
});

describe('la comparación', () => {
  it('se entera si Linux hubiera contestado otra cosa en cualquiera de los campos', () => {
    const [secuencia = []] = secuencias;
    const ultima = secuencia.at(-1)?.split(' ') ?? [];
    for (let campo = 1; campo < ultima.length; campo += 1) {
      const otra = ultima.map((valor, indice) => (indice === campo ? `${valor}1` : valor)).join(' ');
      expect(comparar([...secuencia.slice(0, -1), otra]).distinta).toMatchObject({
        operacion: secuencia.length / 2 - 1,
        linux: otra,
        mesa: ultima.join(' '),
      });
    }
  });
});

describe('el ruido que se perdona', () => {
  // Las once que salieron en 4340 secuencias de la semilla 20261222, con la máquina muy cargada.
  it.each([
    ['= 1 0 - 28 8 24 13 106e6', '= 0 0 - 28 8 24 13 106e6', 'un-menor-de-mas'],
    ['= 0 0 SEGV 12 8 12 8 300018', '= 0 0 SEGV 12 8 12 8 700018', 'faltan-del-archivo'],
    ['= 0 0 SEGV 20 20 0 0 0', '= 0 0 SEGV 24 24 0 0 100000', 'faltan-del-archivo'],
    ['= 0 0 0 40 26 36 24 800000', '= 0 0 0 40 26 36 22 800000', 'pss-mayor'],
    ['= 1 0 SEGV 12 12 0 0 0', '= 0 0 SEGV 12 12 0 0 0', 'un-menor-de-mas'],
    ['= 1 0 - 8 6 20 18 1804', '= 0 0 - 8 6 20 18 1804', 'un-menor-de-mas'],
    ['= 1 0 - 40 40 0 0 eb0060', '= 0 0 - 40 40 0 0 eb0060', 'un-menor-de-mas'],
    ['= 0 0 66 36 22 36 22 10b809', '= 0 0 66 36 20 36 20 10b809', 'pss-mayor'],
    ['= 1 0 - 8 8 0 0 240', '= 0 0 - 8 8 0 0 240', 'un-menor-de-mas'],
    ['= 1 0 29 16 16 0 0 804001', '= 0 0 29 16 16 0 0 804001', 'un-menor-de-mas'],
    ['= 0 1 112 4 4 12 12 b000', '= 0 1 112 4 2 12 10 b000', 'pss-mayor'],
    // Y dos de la semilla 4, en las que se fueron varias páginas a la vez.
    ['= 1 0 0 12 12 4 4 200', '= 1 0 0 12 12 4 4 10220', 'faltan-del-archivo'],
    ['= 0 0 - 12 12 0 0 0', '= 0 0 - 12 12 0 0 20003', 'faltan-del-archivo'],
  ])('Linux %s, la mesa %s: %s', (linux, mesa, clase) => {
    expect(claseDeRuido(linux, mesa)).toBe(clase);
  });
  it.each([
    ['nada distinto', '= 0 0 - 8 6 4 2 7', '= 0 0 - 8 6 4 2 7'],
    ['dos fallos menores de más', '= 2 0 - 8 6 4 2 7', '= 0 0 - 8 6 4 2 7'],
    ['un fallo menor de menos', '= 0 0 - 8 6 4 2 7', '= 1 0 - 8 6 4 2 7'],
    ['uno mayor en vez de uno menor', '= 0 1 - 8 6 4 2 7', '= 1 0 - 8 6 4 2 7'],
    ['otra cosa leída', '= 0 0 5 8 6 4 2 7', '= 0 0 6 8 6 4 2 7'],
    ['una señal', '= 0 0 SEGV 8 6 4 2 7', '= 0 0 - 8 6 4 2 7'],
    ['un Pss menor', '= 0 0 - 8 4 4 2 7', '= 0 0 - 8 6 4 2 7'],
    ['un Pss mayor que el Rss', '= 0 0 - 8 10 4 2 7', '= 0 0 - 8 6 4 2 7'],
    ['otro Rss', '= 0 0 - 12 6 4 2 7', '= 0 0 - 8 6 4 2 7'],
    ['una página del archivo de más', '= 0 0 - 8 6 4 2 7', '= 0 0 - 8 6 4 2 3'],
    ['una página del archivo de menos y otra de más', '= 0 0 - 8 6 4 2 9', '= 0 0 - 8 6 4 2 7'],
    ['una página de menos y un Pss que no baja con el Rss', '= 0 0 - 4 6 4 2 3', '= 0 0 - 8 6 4 2 7'],
    ['una página de menos y un Pss que baja sin el Rss', '= 0 0 - 8 4 4 2 3', '= 0 0 - 8 6 4 2 7'],
    ['una página de menos y un Rss mayor', '= 0 0 - 12 10 4 2 3', '= 0 0 - 8 6 4 2 7'],
    ['una página de menos en la caché y dos en el Rss', '= 0 0 - 0 0 4 2 3', '= 0 0 - 8 6 4 2 7'],
    ['una página de menos en el Rss, y ninguna en la caché', '= 0 0 - 4 2 4 2 7', '= 0 0 - 8 6 4 2 7'],
    ['otra página del archivo', '= 0 0 - 8 6 4 2 3', '= 0 0 - 8 6 4 2 4'],
    ['un menor de más y otro Pss', '= 1 0 - 8 8 4 2 7', '= 0 0 - 8 6 4 2 7'],
    ['una orden que no procede', '= 0 0 - 8 6 4 2 7', 'no procede, a-medias'],
  ])('%s no se perdona', (_, linux, mesa) => {
    expect(claseDeRuido(linux, mesa)).toBeNull();
  });
});
