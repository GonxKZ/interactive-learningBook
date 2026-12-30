/**
 * Lo que se ve en cada paso, contra las reglas del flujo y contra lo que escribe el programa del capítulo, y los números de
 * los relatos que salen de probar todos los repartos o de romper y ensanchar tubos.
 */
import { readFileSync } from 'node:fs';
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-red-residual/lamina.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-red-residual/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-red-residual/montaje.ts';
import { RELATOS } from '#contenido/laminas/lam-red-residual/relatos.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';

/** Los que lleva cada tubo, o los que caben. */
type Litros = Readonly<Record<string, number>>;
interface Tubo {
  readonly id: string;
  readonly de: string;
  readonly a: string;
}
const TUBOS = Object.keys(REPOSO.caben).map((id): Tubo => {
  const [de = '', a = ''] = id.split('-');
  return { id, de, a };
});
const EN_MEDIO = ['arco', 'canal', 'balsa', 'dique'];
const CABEN: Litros = REPOSO.caben;
const en = (litros: Litros, id: string): number => litros[id] ?? NaN;
const suma = (tubos: readonly Tubo[], litros: Litros): number =>
  tubos.reduce((total, { id }) => total + en(litros, id), 0);
const loQueEntra = (nudo: string, lleva: Litros): number =>
  suma(
    TUBOS.filter(({ a }) => a === nudo),
    lleva,
  );
const loQueSale = (nudo: string, lleva: Litros): number =>
  suma(
    TUBOS.filter(({ de }) => de === nudo),
    lleva,
  );
const noCuadran = (lleva: Litros): readonly string[] =>
  EN_MEDIO.filter((nudo) => loQueEntra(nudo, lleva) !== loQueSale(nudo, lleva));

/** Las maneras de partir los nudos, con lo que cabe por cada una. */
const cortesDe = (caben: Litros, tubos: readonly Tubo[] = TUBOS, enMedio: readonly string[] = EN_MEDIO) =>
  Array.from({ length: 2 ** enMedio.length }, (_, cual) => {
    const lado = ['presa', ...enMedio.filter((_nudo, i) => Math.floor(cual / 2 ** i) % 2 === 1)];
    const cruzan = tubos.filter(({ de, a }) => lado.includes(de) && !lado.includes(a));
    return { lado, cabe: suma(cruzan, caben) };
  });
const elMenor = (cortes: ReturnType<typeof cortesDe>): number => Math.min(...cortes.map(({ cabe }) => cabe));
/** Lo máximo que puede llegar cuando en algunos tubos cabe otra cosa. */
const llegan = (otros: Litros): number => elMenor(cortesDe({ ...CABEN, ...otros }));

/** Lo que hace el programa del capítulo: busca el camino con menos tubos, lo llena y vuelve a buscar. */
function deCaminoEnCamino(caben: Litros, tubos: readonly Tubo[] = TUBOS) {
  const lleva: Record<string, number> = Object.fromEntries(tubos.map(({ id }) => [id, 0]));
  const caminos: { readonly cuanto: number; readonly quita: readonly string[] }[] = [];
  for (;;) {
    const por = new Map<string, { readonly nudo: string; readonly id: string; readonly queda: number }>();
    const llega = ['presa'];
    for (const nudo of llega)
      for (const { id, de, a } of tubos) {
        const [otro, queda] = de === nudo ? [a, en(caben, id) - en(lleva, id)] : [de, en(lleva, id)];
        if ((de !== nudo && a !== nudo) || queda <= 0 || llega.includes(otro)) continue;
        por.set(otro, { nudo, id, queda });
        llega.push(otro);
      }
    if (!llega.includes('villa')) return { caminos, llega, lleva };
    const camino: { readonly id: string; readonly queda: number; readonly quita: boolean }[] = [];
    for (let hasta = 'villa', paso = por.get(hasta); paso !== undefined; paso = por.get(hasta)) {
      const { nudo, id, queda } = paso;
      camino.push({ id, queda, quita: id.startsWith(`${hasta}-`) });
      hasta = nudo;
    }
    const cuanto = Math.min(...camino.map(({ queda }) => queda));
    for (const { id, quita } of camino) lleva[id] = en(lleva, id) + (quita ? -cuanto : cuanto);
    caminos.push({ cuanto, quita: camino.flatMap(({ id, quita }) => (quita ? [id] : [])) });
  }
}

const PASOS = lamina.recorridos.flatMap(({ id, pasos }) =>
  pasos.map((_, i) => ({ cual: `${id} ${String(i + 1)}`, estado: estadoDelPaso(id, i) })),
);
const escritoEn = (id: string, estado: Estado): readonly string[] =>
  montaje(estado).solidos.flatMap((solido) =>
    solido.id === id ? (solido.impresos ?? []).map(({ texto }) => texto) : [],
  );

describe('en los dibujos', () => {
  const salida = readFileSync('ejemplos/caminos-y-flujos/agua/resultados.json', 'utf8').replaceAll(
    '\\n',
    '\n',
  );

  it('en el papel pone lo que escribe el programa', () => {
    const carteles = [...salida.matchAll(/^(\w+) +-> (\w+) +lleva (\d de \d)/gmu)].map(
      ([, de = '', a = '', cartel]) => ({ id: `${de}-${a}`.toLowerCase(), cartel }),
    );
    expect(carteles).toHaveLength(TUBOS.length);
    for (const { id, cartel } of carteles)
      expect(escritoEn(`red/${id}/cartel`, REPOSO), id).toEqual([cartel]);
  });

  it('por ningún tubo pasa más de lo que cabe, y por uno roto no pasa nada', () => {
    for (const { cual, estado } of PASOS)
      for (const { id } of TUBOS) {
        const roto = estado.rotos.some((suyo) => suyo === id);
        expect(en(estado.lleva, id), `${cual}, ${id}`).toBeLessThanOrEqual(roto ? 0 : en(estado.caben, id));
      }
  });

  it('de cada nudo sale lo que entra, menos donde se cuenta que no', () => {
    const quienes = PASOS.flatMap(({ cual, estado }) => {
      const suyos = noCuadran(estado.lleva);
      return suyos.length === 0 ? [] : [`${cual}: ${suyos.join(', ')}`];
    });
    expect(quienes).toEqual([
      'dos-que-cambian-de-sitio 1: dique',
      'dos-que-cambian-de-sitio 2: arco',
      'dos-que-cambian-de-sitio 3: balsa',
      'todos-llenos 1: arco, dique',
      'todos-llenos 2: arco, balsa, dique',
    ]);
  });

  it('los nudos marcados son los que alcanza la búsqueda, y los que quedan a este lado de la cuerda', () => {
    const buscando = PASOS.filter(({ estado }) => estado.alcanzados.length > 0);
    expect(buscando.length).toBeGreaterThan(8);
    for (const { cual, estado } of buscando) {
      const caben = Object.fromEntries(
        TUBOS.map(({ id }) => [id, estado.rotos.some((roto) => roto === id) ? 0 : en(estado.caben, id)]),
      );
      const queda = TUBOS.flatMap(({ id, de, a }) => [
        { de, a, cuanto: en(caben, id) - en(estado.lleva, id) },
        { de: a, a: de, cuanto: en(estado.lleva, id) },
      ]);
      const llega = ['presa'];
      for (const nudo of llega)
        for (const { de, a, cuanto } of queda)
          if (de === nudo && cuanto > 0 && !llega.includes(a)) llega.push(a);
      expect(llega, cual).toEqual(expect.arrayContaining([...estado.alcanzados]));
      if (estado.corte === null) continue;
      expect(llega.toSorted(), cual).toEqual([...estado.alcanzados].toSorted());
      const cortes = cortesDe(caben);
      const suyo = cortes.find(({ lado }) => lado.toSorted().join() === llega.toSorted().join());
      expect(suyo?.cabe, cual).toBe(elMenor(cortes));
      expect(escritoEn('tablilla', estado), cual).toEqual([`caben ${String(suyo?.cabe)}`]);
    }
  });
});

describe('lo que se cuenta', () => {
  const MANERAS = TUBOS.reduce<readonly Litros[]>(
    (todas, { id }) =>
      todas.flatMap((una) =>
        Array.from({ length: en(CABEN, id) + 1 }, (_, lleva) => ({ ...una, [id]: lleva })),
      ),
    [{}],
  );
  const REPARTOS = MANERAS.filter((lleva) => noCuadran(lleva).length === 0).map((lleva) => ({
    lleva,
    vale: loQueSale('presa', lleva),
  }));
  const MAXIMOS = REPARTOS.filter(({ vale }) => vale === 6);
  /** Lo máximo que llega si un tubo lleva eso, o `null` si no puede llevarlo. */
  const siLleva = (tubo: string, litros: number): number | null => {
    const suyos = REPARTOS.filter(({ lleva }) => en(lleva, tubo) === litros).map(({ vale }) => vale);
    return suyos.length === 0 ? null : Math.max(...suyos);
  };
  /** Lo que se lee de una pieza, sin las marcas. */
  const leido = (pieza: string): string =>
    (RELATOS[pieza]?.apartados ?? [])
      .flatMap(({ parrafos }) => parrafos)
      .join(' ')
      .replaceAll(/\[([^\]]+)\]\([^)]+\)|\{[^}]+\}/gu, '$1');

  it('de todas las maneras de poner litros enteros, dos traen seis', () => {
    expect(Math.max(...REPARTOS.map(({ vale }) => vale))).toBe(6);
    expect(MAXIMOS).toHaveLength(2);
    expect(leido('red')).toContain(`de las ${numeroEscrito(MANERAS.length)} maneras`);
    expect(leido('red')).toContain(`solo ${String(REPARTOS.length)} cumplen`);
    const canos = suma(TUBOS, CABEN);
    for (const { lleva } of MAXIMOS)
      expect(leido('red')).toContain(
        `llevan agua ${String(suma(TUBOS, lleva))} de los ${String(canos)} caños`,
      );
  });

  it('en Arco se elige, y hay dos tubos que no se llenan nunca', () => {
    expect([3, 2, 1, 0].map((litros) => siLleva('arco-dique', litros))).toEqual([4, 5, 6, 6]);
    expect([0, 1, 2].map((litros) => siLleva('balsa-dique', litros))).toEqual([6, 5, 4]);
    expect(TUBOS.filter(({ id }) => siLleva(id, en(CABEN, id)) === null).map(({ id }) => id)).toEqual([
      'arco-dique',
      'balsa-villa',
    ]);
  });

  it('el corte de seis es el único, y por los demás caben entre siete y catorce', () => {
    const cortes = cortesDe(CABEN);
    expect(cortes).toHaveLength(16);
    expect(cortes.filter(({ cabe }) => cabe === 6).map(({ lado }) => lado)).toEqual([
      ['presa', 'arco', 'canal', 'dique'],
    ]);
    expect(Math.max(...cortes.map(({ cabe }) => cabe))).toBe(14);
    expect(leido('corte')).toContain(`Con treinta nudos en medio serían ${numeroEscrito(2 ** 30)}`);
  });

  it('al romper un tubo, o dos, llega lo que se dice', () => {
    const rotos = (...cuales: readonly string[]): number =>
      llegan(Object.fromEntries(cuales.map((id) => [id, 0])));
    expect(Object.fromEntries(TUBOS.map(({ id }) => [id, rotos(id)]))).toEqual({
      'presa-arco': 3,
      'presa-canal': 4,
      'arco-dique': 6,
      'arco-balsa': 3,
      'canal-dique': 4,
      'balsa-dique': 6,
      'dique-villa': 3,
      'balsa-villa': 3,
    });
    const parejas = TUBOS.flatMap((uno, i) => TUBOS.slice(i + 1).map((otro) => [uno, otro]));
    const laDejanSeca = parejas.filter((pareja) => rotos(...pareja.map(({ id }) => id)) === 0);
    expect(laDejanSeca.map((pareja) => suma(pareja, CABEN)).toSorted()).toEqual([6, 7, 7, 7, 7]);
  });

  it('el de Balsa a Dique no hace falta hasta que hay otros tres rotos', () => {
    const otros = TUBOS.map(({ id }) => id).filter((id) => id !== 'balsa-dique');
    const grupos = Array.from({ length: 2 ** otros.length }, (_, cual) =>
      otros.filter((_id, i) => Math.floor(cual / 2 ** i) % 2 === 1),
    );
    const haceFalta = grupos.flatMap((rotos) => {
      const sinEllos = Object.fromEntries(rotos.map((id) => [id, 0]));
      const [con, sin] = [llegan(sinEllos), llegan({ ...sinEllos, 'balsa-dique': 0 })];
      return con === sin ? [] : [{ rotos, con, sin }];
    });
    const menos = Math.min(...haceFalta.map(({ rotos }) => rotos.length));
    expect(haceFalta.filter(({ rotos }) => rotos.length === menos)).toEqual([
      { rotos: ['presa-canal', 'arco-dique', 'balsa-villa'], con: 2, sin: 0 },
      { rotos: ['arco-dique', 'canal-dique', 'balsa-villa'], con: 2, sin: 0 },
    ]);
  });

  it('al ensanchar o estrechar un tubo llega lo que se dice', () => {
    expect([2, 1, 0].map((cabe) => llegan({ 'presa-canal': cabe }))).toEqual([6, 5, 4]);
    expect([3, 6].map((cabe) => llegan({ 'presa-arco': cabe }))).toEqual([6, 6]);
    expect([2, 4, 5, 100].map((cabe) => llegan({ 'arco-balsa': cabe }))).toEqual([5, 7, 7, 7]);
    expect([4, 5].map((cabe) => llegan({ 'dique-villa': cabe }))).toEqual([7, 7]);
    expect(llegan({ 'arco-balsa': 4, 'dique-villa': 4 })).toBe(7);
    expect(llegan({ 'presa-arco': 5, 'dique-villa': 5 })).toBe(8);
    const sirven = TUBOS.filter(({ id }) => llegan({ [id]: 100 }) > 6);
    expect(sirven.map(({ id }) => id)).toEqual(['arco-balsa', 'dique-villa']);
    // Con un caño más en el de Arco a Balsa, el de Balsa a la villa va lleno.
    expect(deCaminoEnCamino({ ...CABEN, 'arco-balsa': 4 }).lleva['balsa-villa']).toBe(4);
  });

  it('con un tubo en lugar de Canal llegan los mismos, y con una bomba en Dique, cinco', () => {
    const sinCanal = TUBOS.filter(({ id }) => !id.includes('canal'));
    const directo = [...sinCanal, { id: 'presa-dique', de: 'presa', a: 'dique' }];
    expect(elMenor(cortesDe({ ...CABEN, 'presa-dique': 3 }, directo, ['arco', 'balsa', 'dique']))).toBe(6);
    const partido = TUBOS.map((tubo) => (tubo.de === 'dique' ? { ...tubo, de: 'bomba' } : tubo));
    const conBomba = [...partido, { id: 'dique-bomba', de: 'dique', a: 'bomba' }];
    expect(elMenor(cortesDe({ ...CABEN, 'dique-bomba': 2 }, conBomba, [...EN_MEDIO, 'bomba']))).toBe(5);
  });

  it('si el de Arco a Balsa se apunta antes que el de Arco a Dique, no hay que quitar nada', () => {
    const comoEsta = deCaminoEnCamino(CABEN);
    expect(comoEsta.caminos).toEqual([
      { cuanto: 3, quita: [] },
      { cuanto: 1, quita: [] },
      { cuanto: 2, quita: ['arco-dique'] },
    ]);
    const primero = TUBOS.filter(({ id }) => id === 'arco-balsa');
    const alReves = TUBOS.flatMap((tubo) =>
      tubo.id === 'arco-balsa' ? [] : tubo.id === 'arco-dique' ? [...primero, tubo] : [tubo],
    );
    const alRevesSale = deCaminoEnCamino(CABEN, alReves);
    expect(alRevesSale.caminos).toEqual([3, 1, 2].map((cuanto) => ({ cuanto, quita: [] })));
    expect(alRevesSale.lleva).toEqual(comoEsta.lleva);
    expect(comoEsta.lleva).toEqual(REPOSO.lleva);
  });

  test.prop([fc.tuple(...TUBOS.map(() => fc.integer({ min: 0, max: 9 })))])(
    'quepa lo que quepa, lo que llega es lo que cabe por el corte más estrecho',
    (litros) => {
      const caben = Object.fromEntries(TUBOS.map(({ id }, i) => [id, litros[i] ?? 0]));
      const { lleva, llega } = deCaminoEnCamino(caben);
      expect(noCuadran(lleva)).toEqual([]);
      expect(loQueSale('presa', lleva)).toBe(elMenor(cortesDe(caben)));
      expect(
        cortesDe(caben).find(({ lado }) => lado.toSorted().join() === llega.toSorted().join())?.cabe,
      ).toBe(elMenor(cortesDe(caben)));
    },
  );
});
