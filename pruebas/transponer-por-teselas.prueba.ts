/**
 * La transpuesta de 16 por 16, contada otra vez con el motor de caché del laboratorio, que además sabe de qué clase es cada
 * fallo. Se comparan con él lo que hay en la caché en cada paso de la lámina, sus carteles y las cuentas que solo se dicen
 * en los relatos.
 */
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { crearCache, recorrer } from '#dominio/laboratorios/lab02/comun/cache.ts';
import type { Acceso, ClaseDeFallo, ConfiguracionDeCache } from '#dominio/laboratorios/lab02/comun/cache.ts';
import {
  estadoDelPaso,
  recorrer as enElDibujo,
} from '../contenido/laminas/lam-transponer-por-teselas/casos.ts';
import type { Estado, Linea, Manera } from '../contenido/laminas/lam-transponer-por-teselas/casos.ts';
import lamina from '../contenido/laminas/lam-transponer-por-teselas/lamina.ts';
import { RELATOS } from '../contenido/laminas/lam-transponer-por-teselas/relatos.ts';

const LADO = 16;
const BYTES = 4;
const POR_LINEA = 4;

const conCache = (conjuntos: number, vias: number): ConfiguracionDeCache => ({
  niveles: [
    {
      nombre: 'La caché',
      bytes: conjuntos * vias * POR_LINEA * BYTES,
      vias,
      bytesPorLinea: POR_LINEA * BYTES,
      reemplazo: 'lru',
      escritura: 'diferida',
      reservaEnEscritura: true,
    },
  ],
  semilla: 1,
});
const LA_DEL_DIBUJO = conCache(4, 4);

const desde = (principio: number, cuantos: number): readonly number[] =>
  Array.from({ length: cuantos }, (_, i) => principio + i);
const menorPrimero = (unos: readonly number[]): readonly number[] => unos.toSorted((a, b) => a - b);

const lee = (sitio: number): Acceso => ({ tipo: 'lectura', direccion: sitio * BYTES, bytes: BYTES });
const escribe = (sitio: number): Acceso => ({ tipo: 'escritura', direccion: sitio * BYTES, bytes: BYTES });

/** Las parejas de fila y columna, en el orden de los cuatro bucles del capítulo. */
function parejas(tesela: number): readonly (readonly [number, number])[] {
  const comienzos = desde(0, LADO / tesela).map((i) => i * tesela);
  return comienzos.flatMap((i1) =>
    comienzos.flatMap((j1) =>
      desde(i1, tesela).flatMap((i) => desde(j1, tesela).map((j) => [i, j] as const)),
    ),
  );
}

interface Como {
  readonly tesela?: number;
  /** Los sitios que ocupa una fila de cada matriz, con su relleno. */
  readonly leida?: number;
  readonly escrita?: number;
  readonly porColumnas?: boolean;
  /** Los sitios que está todo corrido respecto a donde empieza una línea. */
  readonly corrido?: number;
}
function transponer({
  tesela = LADO,
  leida = LADO,
  escrita = LADO,
  porColumnas = false,
  corrido = 0,
}: Como = {}): readonly Acceso[] {
  return parejas(tesela).flatMap(([una, otra]) => {
    const [i, j] = porColumnas ? [otra, una] : [una, otra];
    return [lee(corrido + i * leida + j), escribe(corrido + LADO * leida + j * escrita + i)];
  });
}

interface Contado {
  readonly traidas: number;
  /** Las que han vuelto a la memoria porque las han echado, y las que siguen dentro y todavía tienen que volver. */
  readonly devueltas: number;
  readonly porVolver: number;
  readonly porClase: Readonly<Record<ClaseDeFallo, number>>;
  /** Los números de las líneas que hay en cada conjunto. */
  readonly dentro: readonly (readonly number[])[];
}
function contar(accesos: readonly Acceso[], cache = LA_DEL_DIBUJO): Contado {
  const { cuentas, niveles } = recorrer(cache, crearCache(cache), accesos).estado;
  const [{ conjuntos, cuentas: suyas }] = niveles;
  const ocupadas = conjuntos.map(({ vias }) => vias.filter((via) => via !== null));
  return {
    traidas: cuentas.lineasDeMemoria,
    devueltas: cuentas.escriturasEnMemoria,
    porVolver: ocupadas.flat().filter(({ sucia }) => sucia).length,
    porClase: suyas.porClase,
    dentro: ocupadas.map((unas, conjunto) =>
      menorPrimero(unas.map(({ etiqueta }) => etiqueta * conjuntos.length + conjunto)),
    ),
  };
}
const traidas = (como: Como, cache?: ConfiguracionDeCache): number => contar(transponer(como), cache).traidas;

/* ---- Lo que se ve en cada paso ---- */

const PASOS = lamina.recorridos.flatMap(({ id, pasos }) =>
  pasos.map((_, i) => [`${id}, paso ${String(i + 1)}`, estadoDelPaso(id, i)] as const),
);
/** Un paso, o cualquier otra manera de recorrerlas con cualquier otra caché. */
type Momento = Pick<Estado, 'manera' | 'van'>;
const anchoDe = ({ relleno }: Manera): Readonly<Record<Linea['de'], number>> => ({
  leida: LADO + relleno.leida * POR_LINEA,
  escrita: LADO + relleno.escrita * POR_LINEA,
});
/** Lo que ha hecho el motor hasta ese momento, con los accesos sacados de los bucles y no de la lámina. */
const segunElMotor = ({ manera, van }: Momento): Contado =>
  contar(
    transponer({ tesela: manera.lado, porColumnas: manera.porColumnas, ...anchoDe(manera) }).slice(0, van),
    conCache(manera.conjuntos, manera.vias),
  );
function segunElDibujo({ manera, van }: Momento): Pick<Contado, 'traidas' | 'devueltas' | 'dentro'> {
  const ancho = anchoDe(manera);
  const numero = ({ de, fila, cual }: Linea): number =>
    ((de === 'escrita' ? LADO * ancho.leida : 0) + fila * ancho[de]) / POR_LINEA + cual;
  const { huecos, traidas: suyas, echadas } = enElDibujo(manera, van);
  return {
    traidas: suyas.leida + suyas.escrita,
    devueltas: echadas.escrita,
    dentro: huecos.map((unos) => menorPrimero(unos.flatMap((una) => (una === null ? [] : [numero(una)])))),
  };
}
const queDicen = (algo: RegExp): typeof PASOS => PASOS.filter(([, { cuenta }]) => algo.test(cuenta.total));

describe('lo que se ve en cada paso', () => {
  it.each(PASOS)('%s: en cada conjunto están las líneas que dice el motor', (_, estado) => {
    expect(segunElMotor(estado)).toMatchObject(segunElDibujo(estado));
  });

  test.prop([
    fc.record({
      manera: fc.record({
        lado: fc.constantFrom(1, 2, 4, 8, 16),
        porColumnas: fc.boolean(),
        relleno: fc.record({ leida: fc.nat({ max: 5 }), escrita: fc.nat({ max: 5 }) }),
        conjuntos: fc.constantFrom(1, 2, 4, 8),
        vias: fc.integer({ min: 1, max: 8 }),
      }),
      van: fc.nat({ max: 2 * LADO * LADO }),
    }),
  ])(
    'con otra caché, otra tesela y otro relleno, el dibujo y el motor siguen contando lo mismo',
    (momento) => {
      expect(segunElMotor(momento)).toMatchObject(segunElDibujo(momento));
    },
  );

  it.each(queDicen(/líneas traídas|de momento/u))('%s: el cartel es lo que se ha traído', (_, estado) => {
    expect(Number.parseInt(estado.cuenta.total, 10)).toBe(segunElMotor(estado).traidas);
  });

  it.each(queDicen(/en esta tesela/u))('%s: el cartel es lo que cuesta esa tesela', (_, estado) => {
    const antes = { ...estado, van: estado.van - 2 * estado.tesela.lado ** 2 };
    expect(Number.parseInt(estado.cuenta.total, 10)).toBe(
      segunElMotor(estado).traidas - segunElMotor(antes).traidas,
    );
  });

  it.each(queDicen(/devuelta/u))('%s: el cartel es la ida y la vuelta', (_, estado) => {
    const { traidas: van, devueltas, porVolver } = segunElMotor(estado);
    const vuelven = devueltas + (estado.van === 2 * LADO * LADO ? porVolver : 0);
    const { partes, total } = estado.cuenta;
    expect([partes, total].map((texto) => Number.parseInt(texto, 10))).toEqual([van, vuelven]);
  });
});

/* ---- Lo que se dice en los relatos ---- */

const LO_ESCRITO = JSON.stringify([lamina, RELATOS]);
/** Si ese número está escrito en la lámina o en sus relatos, y no como parte de otro. */
const seDice = (cuantas: number): boolean =>
  new RegExp(`(?<!\\d)${String(cuantas)}(?!\\d)`, 'u').test(LO_ESCRITO);
const CON_RELLENO = { leida: LADO + POR_LINEA, escrita: LADO + POR_LINEA } as const;

describe('lo que se dice en los relatos', () => {
  it.each([
    ['fila a fila', {}, 320],
    ['por columnas', { porColumnas: true }, 320],
    ['con teselas', { tesela: 4 }, 176],
    ['con relleno', CON_RELLENO, 293],
    ['con las dos cosas', { ...CON_RELLENO, tesela: 4 }, 128],
    ['con teselas de dos', { tesela: 2 }, 200],
    ['con teselas de ocho', { tesela: 8 }, 320],
    ['rellenando solo la que se lee', { tesela: 4, leida: 20 }, 212],
    ['rellenando solo la que se escribe', { tesela: 4, escrita: 20 }, 128],
    ['con todo corrido un sitio', { corrido: 1 }, 321],
    ['con teselas y todo corrido un sitio', { tesela: 4, corrido: 1 }, 287],
  ] as const)('%s', (_, como, cuantas) => {
    expect([traidas(como), seDice(cuantas)]).toEqual([cuantas, true]);
  });

  it('corrida dos o tres sitios cuesta lo mismo que corrida uno', () => {
    for (const corrido of [2, 3])
      expect([traidas({ corrido }), traidas({ corrido, tesela: 4 })]).toEqual([321, 287]);
  });

  it('por columnas vuelven a la memoria 64 líneas, y fila a fila, 256', () => {
    const vuelven = [{ porColumnas: true }, {}].map((como) => contar(transponer(como)));
    expect(vuelven.map(({ devueltas, porVolver }) => devueltas + porVolver)).toEqual([64, 256]);
  });

  it('de qué clase son los que sobran', () => {
    const clases = (como: Como, cache?: ConfiguracionDeCache): Contado['porClase'] =>
      contar(transponer(como), cache).porClase;
    const obligados = { 'primera-vez': 128, inclusion: 0 };
    expect(clases({})).toEqual({ ...obligados, capacidad: 192, conflicto: 0 });
    expect(clases({ tesela: 4 })).toEqual({ ...obligados, capacidad: 0, conflicto: 48 });
    expect(clases({}, conCache(4, 8))).toEqual({ ...obligados, capacidad: 0, conflicto: 192 });
    expect([192, 48].every(seDice)).toBe(true);
  });

  it('sin conjuntos hacen falta 21 huecos, porque entre visita y visita se tocan otras veinte líneas', () => {
    expect([16, 20, 21].map((huecos) => traidas({}, conCache(1, huecos)))).toEqual([320, 272, 128]);
    const lineas = transponer().map(({ direccion }) => Math.floor(direccion / (POR_LINEA * BYTES)));
    const entreMedias = lineas.flatMap((linea, ahora) => {
      const antes = lineas.lastIndexOf(linea, ahora - 1);
      const esDeLaEscrita = linea >= LADO * (LADO / POR_LINEA);
      return ahora > 0 && antes >= 0 && esDeLaEscrita ? [new Set(lineas.slice(antes + 1, ahora))] : [];
    });
    expect(menorPrimero([...new Set(entreMedias.map((unas) => unas.size))])).toEqual([19, 20]);
  });

  it('en su sitio, con una sola matriz', () => {
    const enSuSitio = (tesela: number): readonly Acceso[] =>
      parejas(tesela)
        .filter(([i, j]) => j < i)
        .flatMap(([i, j]) => {
          const [uno, otro] = [i * LADO + j, j * LADO + i];
          return [lee(uno), lee(otro), escribe(uno), escribe(otro)];
        });
    expect([LADO, 4].map((tesela) => contar(enSuSitio(tesela)).traidas)).toEqual([147, 64]);
    expect([enSuSitio(LADO).length / 4, 147].map((una) => [una, seDice(una)])).toEqual([
      [120, true],
      [147, true],
    ]);
  });

  it('copiando antes cada tesela a una matriz pequeña, y de ahí a su sitio línea a línea', () => {
    const enLaPequena = (i: number, j: number): number => 2 * LADO * LADO + (i % 4) * 4 + (j % 4);
    const accesos = desde(0, LADO).flatMap((cual) => {
      const tesela = parejas(4).slice(cual * LADO, (cual + 1) * LADO);
      const porLineas = tesela.toSorted(([i, j], [k, l]) => j - l || i - k);
      return [
        ...tesela.flatMap(([i, j]) => [lee(i * LADO + j), escribe(enLaPequena(i, j))]),
        ...porLineas.flatMap(([i, j]) => [lee(enLaPequena(i, j)), escribe(LADO * LADO + j * LADO + i)]),
      ];
    });
    expect([contar(accesos).traidas, seDice(137)]).toEqual([137, true]);
  });

  it('rellenando solo la que se lee, en todas las teselas hay una leída con las cuatro escritas', () => {
    const conjunto = (sitio: number): number => Math.floor(sitio / POR_LINEA) % 4;
    const juntas = parejas(4)
      .filter(([i, j]) => i % 4 === 0 && j % 4 === 0)
      .map(([i, j]) => {
        const escritas = new Set(desde(j, 4).map((fila) => conjunto(LADO * 20 + fila * LADO + i)));
        const leidas = desde(i, 4).filter((fila) => escritas.has(conjunto(fila * 20 + j)));
        return [escritas.size, leidas.length];
      });
    expect(juntas).toEqual(Array.from({ length: LADO }, () => [1, 1]));
  });

  it('con la cuenta vieja, el de la fila 5, columna 2, va a la fila 4', () => {
    const [bueno, malo] = [5 * 20 + 2, 5 * 16 + 2];
    expect([bueno, malo, Math.floor(malo / 20), malo % 20]).toEqual([102, 82, 4, 2]);
  });

  it('lo que sale cada número de media, con 50 nanosegundos por viaje y 2 en la caché', () => {
    const media = (caben: number): number => (50 + (caben - 1) * 2) / caben;
    expect([4, 16].map(media)).toEqual([14, 5]);
  });
});
