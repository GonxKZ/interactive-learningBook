import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { LIBRO, nombrado } from '#aplicacion/busqueda/_pruebas/libro-pequeno.ts';
import type { Avance, Hallazgo } from '#aplicacion/busqueda/buscador.ts';
import type { Nombrado } from '#aplicacion/busqueda/nombrados.ts';
import { crearBuscadorPorPartes } from './por-partes.ts';
import type { PedirParte } from './por-partes.ts';
import { publicarIndice } from './publicar.ts';

const partesDe = (libro: readonly Nombrado[]): readonly Uint8Array[] =>
  publicarIndice(libro).map(({ bytes }) => gunzipSync(bytes));
const PARTES = partesDe(LIBRO);
const OTRAS = partesDe([...LIBRO, nombrado('termino:zoo', 'zoo')]);
const parte = (partes: readonly Uint8Array[], cual: number): Uint8Array => partes[cual] ?? new Uint8Array();

/** Una descarga que llega cuando la prueba quiere. */
function conMando(): {
  readonly pedir: PedirParte;
  readonly llega: (cual: number, bytes?: Uint8Array) => void;
  readonly pedidas: [number, boolean][];
} {
  const entregas = new Map<number, PromiseWithResolvers<Uint8Array>>();
  const entrega = (cual: number): PromiseWithResolvers<Uint8Array> => {
    const suya = entregas.get(cual) ?? Promise.withResolvers<Uint8Array>();
    entregas.set(cual, suya);
    return suya;
  };
  const pedidas: [number, boolean][] = [];
  return {
    pedidas,
    pedir: (cual, deNuevo) => {
      pedidas.push([cual, deNuevo]);
      return entrega(cual).promise;
    },
    llega: (cual, bytes = parte(PARTES, cual)) => {
      entrega(cual).resolve(bytes);
    },
  };
}

/** Un reloj que corre un segundo cada vez que se mira: el lector siempre ha parado de escribir. */
let mirado = 0;
const sinPrisa = {
  ahora: () => {
    mirado += 1000;
    return mirado;
  },
  esperar: () => Promise.resolve(),
};
const consulta = (texto: string) => ({ texto, clases: [], maximo: 10 });
/** Deja correr todo lo que ya puede correr. */
const unRato = (): Promise<void> => new Promise((seguir) => setTimeout(seguir, 0));

const DE_OBRAS = 'recurso:tomasulo-1967-multiple-arithmetic-units';
const enLaBiblioteca = (texto: string) => ({ ...consulta(texto), clases: ['recurso'] as const });
const elementosDe = async (hallazgos: Promise<readonly Hallazgo[]>): Promise<readonly string[]> =>
  (await hallazgos).map(({ elemento }) => elemento);
const alLlegar = (bytes: (cual: number, deNuevo: boolean) => Uint8Array | null): PedirParte => {
  return (cual, deNuevo) => {
    const suya = bytes(cual, deNuevo);
    return suya === null ? Promise.reject(new Error('sin red')) : Promise.resolve(suya);
  };
};

describe('buscar con las partes que han llegado', () => {
  it('con la primera ya se busca, y avisa cuando llega la segunda', async () => {
    const { pedir, llega } = conMando();
    const avances: Avance[] = [];
    const buscador = crearBuscadorPorPartes({ pedir, avisar: (avance) => avances.push(avance), ...sinPrisa });
    const lista = buscador.preparar();
    llega(0);
    await lista;
    expect(await elementosDe(buscador.buscar(consulta('tlb')))).toContain('termino:tlb');
    expect(await elementosDe(buscador.buscar(consulta('vptr')))).toEqual([]);

    llega(1);
    await unRato();
    expect(await elementosDe(buscador.buscar(consulta('vptr')))).toEqual(['pieza:lam-objeto#vptr']);
    expect(avances).toEqual([
      { partes: 1, falta: null },
      { partes: 2, falta: null },
    ]);
  });

  it('las dos primeras se piden a la vez y una sola vez, aunque se prepare más veces', async () => {
    const { pedir, llega, pedidas } = conMando();
    const buscador = crearBuscadorPorPartes({ pedir, avisar: () => undefined, ...sinPrisa });
    const listas = [buscador.preparar(), buscador.preparar()];
    const lasDos = [
      [0, false],
      [1, false],
    ];
    expect(pedidas).toEqual(lasDos);
    llega(0);
    await Promise.all(listas);
    llega(1);
    await unRato();
    await buscador.preparar();
    expect(pedidas).toEqual(lasDos);
  });

  it('no se pone con la segunda mientras el lector escribe', async () => {
    const { pedir, llega } = conMando();
    const avances: Avance[] = [];
    let reloj = 1000;
    const esperas: number[] = [];
    const buscador = crearBuscadorPorPartes({
      pedir,
      avisar: (avance) => avances.push(avance),
      ahora: () => reloj,
      esperar: (milisegundos) => {
        esperas.push(milisegundos);
        reloj += milisegundos;
        return Promise.resolve();
      },
    });
    llega(0);
    await buscador.preparar();
    await buscador.buscar(consulta('t'));
    llega(1);
    await unRato();
    expect(esperas).toEqual([150]);
    expect(avances.map(({ partes }) => partes)).toEqual([1, 2]);
  });

  it('preguntar antes de tiempo es un error de quien pregunta', async () => {
    const { pedir } = conMando();
    const buscador = crearBuscadorPorPartes({ pedir, avisar: () => undefined, ...sinPrisa });
    await expect(buscador.buscar(consulta('tlb'))).rejects.toThrow('preparar');
  });
});

describe('las obras de la biblioteca', () => {
  it('no se piden hasta que alguien busca en ella, y su pregunta las espera', async () => {
    const { pedir, llega, pedidas } = conMando();
    const buscador = crearBuscadorPorPartes({ pedir, avisar: () => undefined, ...sinPrisa });
    llega(0);
    llega(1);
    await buscador.preparar();
    await unRato();
    expect(await elementosDe(buscador.buscar(consulta('tomasulo')))).not.toContain(DE_OBRAS);
    expect(pedidas.map(([cual]) => cual)).toEqual([0, 1]);

    const respuesta = elementosDe(buscador.buscar(enLaBiblioteca('tomasulo')));
    await unRato();
    expect(pedidas.map(([cual]) => cual)).toEqual([0, 1, 2]);
    llega(2);
    expect(await respuesta).toEqual([DE_OBRAS]);
    await buscador.buscar(enLaBiblioteca('atlas'));
    expect(pedidas).toHaveLength(3);
  });

  it('una vez traídas, salen también al buscar en todo, y la segunda no las quita', async () => {
    const { pedir, llega } = conMando();
    const avances: Avance[] = [];
    const buscador = crearBuscadorPorPartes({ pedir, avisar: (avance) => avances.push(avance), ...sinPrisa });
    llega(0);
    await buscador.preparar();
    const respuesta = buscador.buscar(enLaBiblioteca('tomasulo'));
    llega(2);
    llega(1);
    await respuesta;
    await unRato();
    expect(avances.at(-1)).toEqual({ partes: 3, falta: null });
    expect(await elementosDe(buscador.buscar(consulta('tomasulo')))).toContain(DE_OBRAS);
  });

  it('si no llegan, se dice y se contesta con lo que hay; la próxima pregunta las vuelve a pedir', async () => {
    let conexion = false;
    const avances: Avance[] = [];
    const buscador = crearBuscadorPorPartes({
      pedir: alLlegar((cual) => (cual < 2 || conexion ? parte(PARTES, cual) : null)),
      avisar: (avance) => avances.push(avance),
      ...sinPrisa,
    });
    await buscador.preparar();
    await unRato();
    expect(await buscador.buscar(enLaBiblioteca('tomasulo'))).toEqual([]);
    expect(avances.at(-1)).toEqual({ partes: 2, falta: 'sin red' });
    conexion = true;
    expect(await elementosDe(buscador.buscar(enLaBiblioteca('tomasulo')))).toEqual([DE_OBRAS]);
  });
});

describe('cuando algo falla', () => {
  it('sin la primera parte no hay buscador, y se puede volver a intentar', async () => {
    let conexion = false;
    const buscador = crearBuscadorPorPartes({
      pedir: alLlegar((cual) => (conexion ? parte(PARTES, cual) : null)),
      avisar: () => undefined,
      ...sinPrisa,
    });
    await expect(buscador.preparar()).rejects.toThrow('sin red');
    conexion = true;
    await buscador.preparar();
    expect(await buscador.buscar(consulta('tlb'))).not.toEqual([]);
  });

  it('sin la segunda se busca con la primera, se dice, y al volver a preparar se completa', async () => {
    const avances: Avance[] = [];
    let conexion = false;
    const buscador = crearBuscadorPorPartes({
      pedir: alLlegar((cual) => (cual === 0 || conexion ? parte(PARTES, cual) : null)),
      avisar: (avance) => avances.push(avance),
      ...sinPrisa,
    });
    await buscador.preparar();
    await unRato();
    expect(avances).toEqual([
      { partes: 1, falta: null },
      { partes: 1, falta: 'sin red' },
    ]);
    conexion = true;
    await buscador.preparar();
    await unRato();
    expect(avances.at(-1)).toEqual({ partes: 2, falta: null });
  });

  it('si las partes son de dos publicaciones distintas, se piden otra vez sin la copia guardada', async () => {
    const pedidas: [number, boolean][] = [];
    const buscador = crearBuscadorPorPartes({
      pedir: (cual, deNuevo) => {
        pedidas.push([cual, deNuevo]);
        return Promise.resolve(parte(cual === 0 && !deNuevo ? PARTES : OTRAS, cual));
      },
      avisar: () => undefined,
      ...sinPrisa,
    });
    await buscador.preparar();
    await unRato();
    expect(pedidas.filter(([, deNuevo]) => deNuevo).map(([cual]) => cual)).toEqual([0, 1]);
    expect(await elementosDe(buscador.buscar(consulta('zoo')))).toEqual(['termino:zoo']);
  });

  it('si siguen sin casar, se queda con lo que tenía y lo dice', async () => {
    const avances: Avance[] = [];
    const buscador = crearBuscadorPorPartes({
      pedir: (cual) => Promise.resolve(parte(cual === 0 ? PARTES : OTRAS, cual)),
      avisar: (avance) => avances.push(avance),
      ...sinPrisa,
    });
    await buscador.preparar();
    await unRato();
    expect(avances.at(-1)?.partes).toBe(1);
    expect(avances.at(-1)?.falta).toMatch(/publicaciones distintas/u);
    expect(await buscador.buscar(consulta('tlb'))).not.toEqual([]);
  });
});
