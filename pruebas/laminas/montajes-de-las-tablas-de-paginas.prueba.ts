import { describe, expect, it } from 'vitest';
import arbol from '#contenido/laminas/lam-arbol-de-tablas-de-paginas/lamina.ts';
import * as bajada from '#contenido/laminas/lam-arbol-de-tablas-de-paginas/montaje.ts';
import entrada from '#contenido/laminas/lam-entrada-de-tabla-de-paginas/lamina.ts';
import * as entradas from '#contenido/laminas/lam-entrada-de-tabla-de-paginas/montaje.ts';
import { lucesDe } from '#contenido/laminas/lam-entrada-de-tabla-de-paginas/bits.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Montaje, Pose, Solido } from '#dominio/montaje/montaje.ts';
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';

/** Piezas de la lámina sin sólido y sólidos que dicen ser una pieza que no existe. */
function desparejadas({ piezas }: Lamina, { solidos }: Montaje): readonly string[] {
  const dibujadas = new Set(solidos.flatMap(({ pieza }) => (pieza === undefined ? [] : [pieza])));
  const descritas = new Set(piezas.map(({ id }) => id));
  return [
    ...[...dibujadas].filter((id) => !descritas.has(id)),
    ...[...descritas].filter((id) => !dibujadas.has(id)),
  ];
}

/** El reposo y todos los pasos de todos los recorridos, cada uno con la pieza de la que habla. */
const momentosDe = <R extends string>(recorridos: readonly R[], lamina: Lamina) =>
  recorridos.flatMap((recorrido) => [
    { recorrido, paso: null, pieza: undefined },
    ...(lamina.recorridos.find(({ id }) => id === recorrido)?.pasos ?? []).map(({ pieza }, paso) => ({
      recorrido,
      paso,
      pieza,
    })),
  ]);
const DE_LA_BAJADA = momentosDe(bajada.RECORRIDOS, arbol);
const DE_LAS_ENTRADAS = momentosDe(entradas.RECORRIDOS, entrada);

const solido = ({ solidos }: Montaje, id: string): Solido => {
  const visto = solidos.find((candidato) => candidato.id === id);
  if (visto === undefined) throw new Error(`No está ${id}`);
  return visto;
};
const encendidos = ({ solidos }: Montaje): number =>
  solidos.reduce((suma, { copias }) => suma + (copias?.luces?.filter((luz) => luz > 0).length ?? 0), 0);

const ESTRECHA = { ancho: 358, alto: 448 };
const seVe = (pose: Pose, { en }: Solido): boolean => {
  const { x, y } = proyectar(camaraDe(pose, ESTRECHA), en);
  return x > 0 && x < 1 && y > 0 && y < 1;
};

describe('los montajes de las tablas de páginas', () => {
  it('conocen los recorridos de sus láminas', () => {
    expect(bajada.RECORRIDOS).toEqual(arbol.recorridos.map(({ id }) => id));
    expect(entradas.RECORRIDOS).toEqual(entrada.recorridos.map(({ id }) => id));
  });

  it.each(DE_LA_BAJADA)('la bajada dibuja todas las piezas y ninguna otra: %o', (momento) => {
    const visto = bajada.montaje(momento);
    expect(desparejadas(arbol, visto)).toEqual([]);
    expect(new Set(visto.solidos.map(({ id }) => id)).size).toBe(visto.solidos.length);
  });

  it.each(DE_LAS_ENTRADAS)('las dos entradas, también: %o', (momento) => {
    const visto = entradas.montaje(momento);
    expect(desparejadas(entrada, visto)).toEqual([]);
    expect(new Set(visto.solidos.map(({ id }) => id)).size).toBe(visto.solidos.length);
  });

  it('cada tabla enseña sus 512 líneas y los 64 bits de la que toca', () => {
    const { solidos } = bajada.montaje(bajada.INICIAL);
    for (const tabla of ['pml4', 'pdpt', 'pd', 'pt']) {
      const otras = solidos.find(({ id }) => id === `${tabla}/otras`)?.copias;
      expect(otras?.cuantas.reduce((a, b) => a * b)).toBe(512);
      expect(otras?.menos).toBeDefined();
      const bits = solidos.filter(({ id }) => id.startsWith(`${tabla}/`) && id.endsWith('/bits'));
      expect(bits.reduce((suma, { copias }) => suma + (copias?.cuantas[0] ?? 0), 0)).toBe(64);
    }
  });

  it('al pasar por una línea se enciende un bit en ella, y al escribir, otro en la última', () => {
    const enCadaPaso = (recorrido: (typeof bajada.RECORRIDOS)[number]): readonly number[] =>
      DE_LA_BAJADA.filter((momento) => momento.recorrido === recorrido).map((momento) =>
        encendidos(bajada.montaje(momento)),
      );
    expect(enCadaPaso('la-bajada')).toEqual([22, 22, 22, 23, 24, 25, 26, 26]);
    expect(enCadaPaso('los-permisos')).toEqual([22, 23, 24, 25, 26, 27]);
  });

  it('la dirección, sus trozos y lo que hay al lado de cada tabla dicen lo que da la cuenta', () => {
    const escritoEn = (estado: bajada.Estado, id: string): readonly string[] =>
      bajada
        .montaje(estado)
        .solidos.find((uno) => uno.id === id)
        ?.impresos?.map(({ texto }) => texto) ?? [];
    const escrito = (id: string): readonly string[] => escritoEn({ recorrido: 'la-bajada', paso: null }, id);
    const [entera = ''] = escrito('ficha');
    // Al irse la ficha, debajo queda la dirección, y no antes, que se verían las dos.
    expect(escrito('direccion/entera')).toEqual([]);
    expect(escritoEn({ recorrido: 'la-bajada', paso: 1 }, 'direccion/entera')).toEqual([entera]);
    const indice = (bit: number): string => String((BigInt(entera) >> BigInt(bit)) & 511n);
    for (const [tabla, bit] of [
      ['pml4', 39],
      ['pdpt', 30],
      ['pd', 21],
      ['pt', 12],
    ] as const) {
      expect(escrito(`direccion/${tabla}`)).toEqual([indice(bit)]);
      expect(escrito(`${tabla}/linea/rotulo`)[0]).toBe(`línea ${indice(bit)}`);
    }
    expect(escrito('direccion/byte')).toEqual([String(BigInt(entera) & 4095n)]);
    const lleva = ['pml4', 'pdpt', 'pd', 'pt'].map((tabla) => escrito(`${tabla}/linea/rotulo`)[1]);
    expect(lleva).toEqual(['0x4000', '0x2000', '0x7000', ...escrito('marco/nombre')]);
  });

  it('un hilo une cada pareja que la lámina dice que hace lo mismo', () => {
    const { solidos } = entradas.montaje({ recorrido: 'leer-067', paso: null });
    const unidas = solidos.filter(({ forma }) => forma === 'hilo');
    const parejas = entrada.relaciones.filter(
      ({ desde, hacia }) => desde.startsWith('x86/') && hacia.startsWith('sv39/'),
    );
    expect(unidas.map(({ pieza }) => pieza).sort()).toEqual(parejas.map(({ desde }) => desde).sort());
  });

  it('la ficha dice en cada paso la dirección que se lee, y es la pieza de la que se habla', () => {
    const fichas = DE_LA_BAJADA.filter(({ paso }) => paso !== null).map((momento) => {
      const ficha = solido(bajada.montaje(momento), 'ficha');
      expect(ficha.pieza).toBe(momento.pieza);
      return ficha.impresos?.[0]?.texto;
    });
    const lee = [0x1000 + 170 * 8, 0x4000 + 341 * 8, 0x2000 + 170 * 8, 0x7000 + 344 * 8, 0x9a000 + 16];
    expect(fichas.slice(0, 7)).toEqual([
      '0x555555558010',
      '0x1000',
      ...lee.map((direccion) => `0x${direccion.toString(16)}`),
    ]);
    expect(fichas.slice(7)).toEqual(['W = 1', 'W = 1', 'W = 1', 'W = 1', 'D = 1']);
  });

  it('la ficha de D está justo encima del bit que enciende el procesador', () => {
    const visto = bajada.montaje({ recorrido: 'los-permisos', paso: 4 });
    expect(solido(visto, 'ficha').en[0]).toBeCloseTo(solido(visto, 'pt/pt/linea/bit-6/bits').en[0]);
  });

  it('en las dos entradas se levanta solo la tarjeta del paso, con sus bits', () => {
    const quietas = new Map(
      entradas.montaje(entradas.INICIAL).solidos.map(({ id, en }) => [id, en[1]] as const),
    );
    for (const momento of DE_LAS_ENTRADAS) {
      const levantadas = entradas
        .montaje(momento)
        .solidos.filter(({ id, en }) => en[1] > (quietas.get(id) ?? 0));
      expect(new Set(levantadas.map(({ pieza }) => pieza))).toEqual(
        new Set(momento.pieza === undefined ? [] : [momento.pieza]),
      );
    }
  });

  it('en una página estrecha se ve la pieza del paso', () => {
    for (const momento of DE_LA_BAJADA.filter(({ pieza }) => pieza !== undefined))
      expect(seVe(bajada.poseEstrecha(momento), solido(bajada.montaje(momento), 'ficha'))).toBe(true);
    for (const momento of DE_LAS_ENTRADAS.filter(({ pieza }) => pieza !== undefined)) {
      const suya = entradas.montaje(momento).solidos.find(({ pieza }) => pieza === momento.pieza);
      expect(suya !== undefined && seVe(entradas.poseEstrecha(momento), suya)).toBe(true);
    }
  });

  it('los bits se leen de izquierda a derecha, del de más peso al de menos', () => {
    expect([...lucesDe(0b1010n, { pieza: 'x', alto: 3, bajo: 0 })]).toEqual([255, 0, 255, 0]);
  });
});
