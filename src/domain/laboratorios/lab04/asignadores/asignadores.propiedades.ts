/**
 * Los cinco asignadores contra un modelo que solo guarda intervalos: qué bytes tiene cada bloque vivo. Lo
 * que decide si una petición cabe se vuelve a calcular a partir de esos intervalos, sin mirar cómo lo
 * hace el asignador.
 */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import {
  alineacionDe,
  crear,
  entregados,
  liberar,
  liberarTodo,
  mayorPeticion,
  pedir,
  trozosDe,
} from './asignadores.ts';
import type { EleccionDeAsignador, EstadoDeAsignador } from './asignadores.ts';
import type { Politica } from './lista.ts';
import { cubren, medir } from './terreno.ts';
import type { Hecho } from './terreno.ts';

const TERRENO = 2048;

type Orden = { readonly pide: number } | { readonly libera: number };

const ordenes: fc.Arbitrary<readonly Orden[]> = fc.array(
  fc.oneof(
    { weight: 3, arbitrary: fc.integer({ min: 1, max: 400 }).map((pide) => ({ pide })) },
    { weight: 1, arbitrary: fc.integer({ min: 1, max: 40 }).map((pide) => ({ pide })) },
    { weight: 3, arbitrary: fc.nat(30).map((libera) => ({ libera })) },
  ),
  { maxLength: 60 },
);

interface Intervalo {
  readonly id: string;
  readonly desde: number;
  readonly hasta: number;
}

const final = (estado: EstadoDeAsignador, pasos: readonly { estado: EstadoDeAsignador }[]) =>
  pasos.at(-1)?.estado ?? estado;

/** Reproduce las órdenes y llama a `mirar` después de cada una con el estado y los intervalos vivos. */
function reproducir(
  eleccion: EleccionDeAsignador,
  lista: readonly Orden[],
  mirar: (dato: {
    readonly estado: EstadoDeAsignador;
    readonly vivos: readonly Intervalo[];
    readonly antes: readonly Intervalo[];
    readonly orden: Orden;
    readonly hechos: readonly Hecho[];
  }) => void,
): void {
  let estado = crear(eleccion, TERRENO);
  let vivos: readonly Intervalo[] = [];
  lista.forEach((orden, indice) => {
    const antes = vivos;
    if ('pide' in orden) {
      const id = `b${indice}`;
      const pasos = pedir(estado, { id, bytes: orden.pide });
      const entrega = pasos.map(({ hecho }) => hecho).find((hecho) => hecho.tipo === 'entrega');
      if (entrega !== undefined) {
        vivos = [...vivos, { id, desde: entrega.desde, hasta: entrega.desde + entrega.bytes }];
        expect(entrega.bytes - entrega.cabecera).toBeGreaterThanOrEqual(orden.pide);
      }
      estado = final(estado, pasos);
      mirar({ estado, vivos, antes, orden, hechos: pasos.map(({ hecho }) => hecho) });
      return;
    }
    const elegido = vivos[orden.libera % Math.max(1, vivos.length)];
    if (elegido === undefined) return;
    const pasos = liberar(estado, elegido.id);
    vivos = vivos.filter((uno) => uno !== elegido);
    estado = final(estado, pasos);
    mirar({ estado, vivos, antes, orden, hechos: pasos.map(({ hecho }) => hecho) });
  });
}

const POLITICAS: readonly Politica[] = ['primero', 'siguiente', 'mejor', 'peor', 'por-tamanos'];
const ELECCIONES: readonly EleccionDeAsignador[] = [
  { clase: 'arena' },
  { clase: 'pool', casilla: 144 },
  { clase: 'slab', pagina: 512 },
  { clase: 'buddy', minimo: 32 },
  ...POLITICAS.flatMap((politica) =>
    [true, false].map((fusion) => ({ clase: 'lista', politica, fusion }) as const),
  ),
];

const seLlama = (eleccion: EleccionDeAsignador): string =>
  eleccion.clase === 'lista'
    ? `lista ${eleccion.politica} ${eleccion.fusion ? 'con' : 'sin'} fusión`
    : eleccion.clase;

/** El mayor hueco entre los intervalos vivos, contado desde donde empieza el primer trozo. */
function mayorEntre(vivos: readonly Intervalo[], principio: number, fin: number): number {
  let [hasta, mayor] = [principio, 0];
  for (const vivo of vivos.toSorted((a, b) => a.desde - b.desde)) {
    mayor = Math.max(mayor, vivo.desde - hasta);
    ({ hasta } = vivo);
  }
  return Math.max(mayor, fin - hasta);
}

describe.each(ELECCIONES)('$clase', (eleccion) => {
  const nombre = seLlama(eleccion);

  test.prop([ordenes])(
    `${nombre}: los bloques no se pisan, están alineados y todo suma el terreno`,
    (lista) => {
      reproducir(eleccion, lista, ({ estado, vivos }) => {
        const trozos = trozosDe(estado);
        expect(cubren(trozos, TERRENO)).toBe(true);
        const bloques = trozos.flatMap((trozo) => (trozo.clase === 'bloque' ? [trozo] : []));
        expect(bloques.map(({ id, desde, bytes }) => ({ id, desde, hasta: desde + bytes }))).toEqual(
          vivos.toSorted((a, b) => a.desde - b.desde),
        );
        for (const { desde, cabecera } of bloques) {
          expect((desde + cabecera) % alineacionDe(estado)).toBe(0);
        }
        const { datos, dentro, libres, perdidos } = medir(trozos, mayorPeticion(estado));
        expect(datos + dentro + libres + perdidos).toBe(TERRENO);
      });
    },
  );

  test.prop([ordenes, fc.integer({ min: 1, max: 1000 })])(
    `${nombre}: la mayor petición cabe, y ninguna más grande`,
    (lista, bytes) => {
      reproducir(eleccion, lista, ({ estado }) => {
        const cabe = (cuantos: number): boolean =>
          pedir(estado, { id: 'prueba', bytes: cuantos }).some(({ hecho }) => hecho.tipo === 'entrega');
        const mayor = mayorPeticion(estado);
        if (mayor > 0) expect(cabe(mayor)).toBe(true);
        if (bytes > mayor) expect(cabe(bytes)).toBe(false);
        // En un slab puede quedar sitio para 128 bytes y no para 8: cada tamaño tiene sus páginas.
        else if (eleccion.clase !== 'slab') expect(cabe(bytes)).toBe(true);
      });
    },
  );

  test.prop([ordenes])(`${nombre}: al liberar todo no queda ningún bloque`, (lista) => {
    reproducir(eleccion, lista, ({ estado }) => {
      const vacio = final(estado, liberarTodo(estado));
      expect(entregados(vacio)).toEqual([]);
      if (eleccion.clase !== 'lista' || eleccion.fusion) {
        const huecos = trozosDe(vacio).filter(({ clase }) => clase === 'hueco');
        if (eleccion.clase !== 'pool' && eleccion.clase !== 'slab') expect(huecos).toHaveLength(1);
      }
    });
  });
});

describe('lo que falla, falla por falta de sitio', () => {
  test.prop([ordenes, fc.constantFrom(...POLITICAS)])(
    'una lista con fusión solo falla si ningún hueco entre bloques es bastante grande',
    (lista, politica) => {
      reproducir({ clase: 'lista', politica, fusion: true }, lista, ({ antes, orden, hechos }) => {
        if (!('pide' in orden)) return;
        const necesita = Math.max(32, 16 * Math.ceil((orden.pide + 8) / 16));
        const falla = hechos.some(({ tipo }) => tipo === 'no-cabe');
        expect(falla).toBe(mayorEntre(antes, 8, TERRENO - 8) < necesita);
      });
    },
  );

  test.prop([ordenes])(
    'las parejas solo fallan si ningún bloque alineado de su tamaño está libre',
    (lista) => {
      reproducir({ clase: 'buddy', minimo: 32 }, lista, ({ antes, orden, hechos }) => {
        if (!('pide' in orden)) return;
        const necesita = Math.max(32, 2 ** Math.ceil(Math.log2(orden.pide)));
        const sitios = Array.from({ length: TERRENO / necesita }, (_, indice) => indice * necesita);
        const cabe = sitios.some((desde) =>
          antes.every((vivo) => vivo.hasta <= desde || vivo.desde >= desde + necesita),
        );
        expect(hechos.some(({ tipo }) => tipo === 'no-cabe')).toBe(!cabe);
      });
    },
  );

  test.prop([ordenes])('con fusión nunca quedan dos huecos vecinos', (lista) => {
    for (const politica of POLITICAS) {
      reproducir({ clase: 'lista', politica, fusion: true }, lista, ({ estado }) => {
        const clases = trozosDe(estado).map(({ clase }) => clase);
        expect(clases.some((clase, i) => clase === 'hueco' && clases[i + 1] === 'hueco')).toBe(false);
      });
    }
  });
});
