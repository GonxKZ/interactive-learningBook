/** Cada camino mide lo que contó el programa, y lo que hay encima ocupa los bytes que dijo que ocupaba. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import lamina from '#contenido/laminas/lam-strategy-en-cinco-formas/lamina.ts';
import {
  deUnoEnUno,
  estadoDelPaso,
  FORMAS,
  montaje,
  REPOSO,
} from '#contenido/laminas/lam-strategy-en-cinco-formas/montaje.ts';
import type { Estado, Forma } from '#contenido/laminas/lam-strategy-en-cinco-formas/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const { solidos } = montaje(REPOSO);
const buscar = (cual: string, entre: readonly Solido[] = solidos): Solido => {
  const solido = entre.find(({ id }) => id === cual);
  if (solido === undefined) throw new Error(`no hay ningún «${cual}»`);
  return solido;
};
/** Lo que mide uno de sus ejemplares: a lo ancho, a lo alto y a lo hondo. */
const mide = (solido: Solido): readonly [number, number, number] => {
  if (!('mide' in solido)) throw new Error(`«${solido.id}» no tiene medidas`);
  return solido.mide;
};

/** Lo que imprimió cada paso del programa del capítulo, renglón a renglón. */
const imprimio = (paso: string): readonly string[] => {
  const { pasos } = z
    .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
    .parse(
      JSON.parse(
        readFileSync(
          resolve(
            import.meta.dirname,
            '../../ejemplos/patrones-clasicos-de-comportamiento/estrategia/resultados.json',
          ),
          'utf8',
        ),
      ),
    );
  return pasos.find(({ id }) => id === paso)?.salida.split('\n') ?? [];
};
/** El número que hay en una columna del renglón que empieza así. */
const enLaSalida = (paso: string, empieza: string, columna = 0): number => {
  const renglon = imprimio(paso).find((uno) => uno.startsWith(empieza));
  const numero = renglon?.slice(empieza.length).trim().split(/\s+/u)[columna];
  if (numero === undefined) throw new Error(`«${empieza}» no sale en «${paso}»`);
  return Number(numero.replace(',', '.'));
};

describe('los caminos', () => {
  /** Las tablas enteras y el trozo que sobra, que se mide contra una entera. */
  const tablas = (forma: Forma): number => {
    const entera = buscar(`${forma}-tablas`);
    const trozo = solidos.find(({ id }) => id === `${forma}-trozo`);
    const conJunta = (solido: Solido): number => mide(solido)[2] + 0.1;
    return (entera.copias?.cuantas[2] ?? 1) + (trozo === undefined ? 0 : conJunta(trozo) / conJunta(entera));
  };

  it('tienen una tabla por instrucción de las que contó el programa', () => {
    for (const forma of FORMAS)
      expect([forma, Number(tablas(forma).toFixed(1))]).toEqual([forma, enLaSalida('llamadas', forma)]);
  });

  it('cuantas más tablas, más lejos queda la multiplicación', () => {
    const fondos = FORMAS.map((forma) => buscar(`codigo-${forma}`).en[2]);
    expect(fondos).toEqual(fondos.toSorted((una, otra) => una - otra));
    expect(buscar('codigo-enum').en[2]).toBe(buscar('codigo-plantilla').en[2]);
  });

  it('dicen delante cuántas son', () => {
    for (const forma of FORMAS)
      expect(Number(buscar(`${forma}-cuantas`).impresos?.[0]?.texto.replace(',', '.'))).toBe(
        enLaSalida('llamadas', forma),
      );
  });

  it('se mezclan dieciséis colores a la vez solo donde el compilador ve la multiplicación', () => {
    for (const forma of FORMAS) {
      const altos = solidos
        .filter(({ id }) => id.startsWith(`fila-${forma}-`))
        .filter((uno) => mide(uno)[1] > 0.5);
      expect([forma, altos.length]).toEqual([forma, deUnoEnUno(forma) ? 1 : 16]);
    }
  });
});

describe('lo que hay en la memoria', () => {
  // Se mide todo con la vara del puntero a función, que es un renglón de ocho bytes.
  const vara = buscar('puntero-direccion');
  const unByte = (mide(vara)[0] + 0.06) / enLaSalida('ocupa', 'puntero a función');
  const unRenglon = mide(vara)[2] + 0.1;
  const bytes = (ids: RegExp): number =>
    solidos
      .filter(({ id }) => ids.test(id))
      .reduce((suma, solido) => {
        const [ancho, , hondo] = mide(solido);
        const renglones = Math.max(1, Math.round((hondo + 0.1) / unRenglon));
        return suma + Math.round((ancho + 0.06) / unByte) * renglones * (solido.copias?.cuantas[0] ?? 1);
      }, 0);

  it('ocupa lo que dijo el programa', () => {
    expect({
      function: bytes(/^function-(?:dato|hueco|gestor|invocador)/u),
      curva: bytes(/^function-piso/u),
      puntero: bytes(/^virtual-puntero$/u),
      objeto: bytes(/^virtual-(?:de-quien|dato|relleno)$/u),
      lambda: bytes(/^plantilla-dato$/u),
    }).toEqual({
      function: enLaSalida('ocupa', 'std::function, con la opacidad'),
      curva: enLaSalida('ocupa', 'std::function, con una curva', 2),
      puntero: enLaSalida('ocupa', 'objeto virtual, con la opacidad'),
      objeto: enLaSalida('ocupa', 'objeto virtual, con la opacidad', 2),
      lambda: enLaSalida('ocupa', 'lambda, con la opacidad'),
    });
    expect(Math.round(mide(buscar('enum-byte'))[0] / unByte)).toBe(enLaSalida('ocupa', 'enum'));
  });
});

it('al seguir la llamada, cada hilo sale cuando se ha leído lo que dice adónde va', () => {
  const pasos = lamina.recorridos.find(({ id }) => id === 'dos-lecturas')?.pasos ?? [];
  const tendidos = pasos.map((_, paso) => {
    const ahora: Estado = estadoDelPaso('dos-lecturas', paso);
    return ['virtual-al-objeto', 'virtual-a-la-tabla', 'virtual-salta'].filter((hilo) => {
      const suyo = buscar(hilo, montaje(ahora).solidos);
      return suyo.forma === 'hilo' && suyo.radio > 0.01;
    }).length;
  });
  expect(tendidos).toEqual([1, 2, 3, 3]);
});
