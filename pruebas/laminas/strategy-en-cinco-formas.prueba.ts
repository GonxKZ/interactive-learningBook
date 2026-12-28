/** Cada camino mide lo que contó el programa, y lo que hay encima ocupa los bytes que dijo que ocupaba. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import lamina from '#contenido/laminas/lam-strategy-en-cinco-formas/lamina.ts';
import {
  COLORES,
  CUENTA,
  deUnoEnUno,
  estadoDelPaso,
  FONDO,
  FORMAS,
  OPACIDAD,
  porDondeVa,
  REPOSO,
  resultado,
  tablasDe,
  TINTA,
} from '#contenido/laminas/lam-strategy-en-cinco-formas/casos.ts';
import type { Estado, Forma } from '#contenido/laminas/lam-strategy-en-cinco-formas/casos.ts';
import { montaje } from '#contenido/laminas/lam-strategy-en-cinco-formas/montaje.ts';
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
      expect([forma, altos.length]).toEqual([forma, deUnoEnUno(REPOSO, forma) ? 1 : 16]);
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
      curva: bytes(/^function-piso-\d/u),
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

const pasosDe = (caso: string) =>
  (lamina.recorridos.find(({ id }) => id === caso)?.pasos ?? []).map((paso, i) => ({
    ...paso,
    estado: estadoDelPaso(caso, i),
  }));
const hay = (cual: string, estado: Estado): boolean => montaje(estado).solidos.some(({ id }) => id === cual);
const tendido = (hilo: string, estado: Estado): boolean => {
  const suyo = montaje(estado).solidos.find(({ id }) => id === hilo);
  return suyo?.forma === 'hilo' && suyo.radio > 0.01;
};
const loQueDice = (cual: string, estado: Estado): readonly string[] =>
  (buscar(cual, montaje(estado).solidos).impresos ?? []).map(({ texto }) => texto);

describe('al seguir una llamada', () => {
  it('cada hilo sale cuando se ha leído lo que dice adónde va', () => {
    const tendidos = pasosDe('dos-lecturas').map(
      ({ estado }) =>
        ['virtual-al-objeto', 'virtual-a-la-tabla', 'virtual-salta'].filter((hilo) => tendido(hilo, estado))
          .length,
    );
    expect(tendidos).toEqual([1, 2, 3, 3]);
    expect(pasosDe('por-dentro-de-function').map(({ estado }) => tendido('function-salta', estado))).toEqual([
      false,
      true,
      true,
      true,
    ]);
  });

  it('al llegar dice lo que ha salido, que es la cuenta hecha con el fondo, la tinta y la opacidad', () => {
    expect([FONDO, TINTA, OPACIDAD]).toEqual([200, 100, 128]);
    expect(resultado('opacidad')).toBe(Math.floor((200 * 127 + 100 * 128) / 255));
    expect((['multiplicar', 'sumar', 'curva'] as const).map(resultado)).toEqual([78, 255, 39]);
    for (const caso of ['dos-lecturas', 'por-dentro-de-function'])
      expect(
        loQueDice(`codigo-${caso === 'dos-lecturas' ? 'virtual' : 'function'}-dice`, estadoDelPaso(caso, 3)),
      ).toEqual(['149']);
    expect(loQueDice('codigo-function-dice', estadoDelPaso('no-cabe', 2))).toEqual(['39']);
  });
});

describe('al poner otra mezcla', () => {
  it('cada forma cambia lo suyo, y las anteriores se quedan cambiadas', () => {
    const antes = REPOSO.puesta;
    const cambiadas = pasosDe('poner-otra').map(({ estado }) =>
      FORMAS.filter((forma) => estado.puesta[forma] !== antes[forma]),
    );
    expect(cambiadas.map((unas) => unas.length)).toEqual([1, 2, 3, 4, 5]);
    expect(pasosDe('poner-otra').map(({ pieza }) => pieza)).toEqual([
      'virtual',
      'puntero',
      'function',
      'enum',
      'plantilla',
    ]);
  });

  it('el objeto que multiplica mide 8 bytes, y el que lleva la opacidad, 16', () => {
    const renglones = (estado: Estado): number =>
      ['virtual-de-quien', 'virtual-dato'].filter((uno) => hay(uno, estado)).length;
    expect(8 * renglones(REPOSO)).toBe(enLaSalida('ocupa', 'objeto virtual, con la opacidad', 2));
    expect(8 * renglones(estadoDelPaso('poner-otra', 0))).toBe(
      enLaSalida('ocupa', 'objeto virtual, sin datos', 2),
    );
  });

  it('en el switch solo hay un bucle levantado, y es al que apunta la palanca', () => {
    for (const estado of [REPOSO, estadoDelPaso('poner-otra', 3)]) {
      const { solidos: ahora } = montaje(estado);
      const bucles = ['codigo-enum', 'enum-otro-0', 'enum-otro-1'].map((uno) => buscar(uno, ahora));
      const altos = bucles.filter((uno) => mide(uno)[1] > 0.5);
      expect(altos).toHaveLength(1);
      expect(buscar('enum-palanca', ahora).en[2]).toBeCloseTo(altos[0]?.en[2] ?? Number.NaN, 9);
    }
    expect(loQueDice('enum-byte', REPOSO)).toEqual(['0']);
    expect(loQueDice('enum-byte', estadoDelPaso('poner-otra', 3))).toEqual(['1']);
  });
});

it('sin ninguna mezcla no se cambia ningún color, y cada forma dice lo que pasa', () => {
  const final = pasosDe('sin-mezcla').at(-1)?.estado ?? REPOSO;
  for (const forma of FORMAS) {
    expect([forma, porDondeVa(final, forma)]).toEqual([forma, { hechos: 0, ahora: 0 }]);
    expect([forma, hay(`${forma}-letrero`, final)]).toEqual([forma, true]);
    expect([forma, tendido(`${forma}-salta`, final)]).toEqual([forma, false]);
  }
  expect(hay('codigo-plantilla', final)).toBe(false);
});

describe('con las mismas instrucciones', () => {
  it('cada forma ha mezclado los colores que le da tiempo', () => {
    const llevan = pasosDe('la-misma-fila').map(({ estado }) =>
      FORMAS.map((forma) => porDondeVa(estado, forma).hechos),
    );
    expect(llevan).toEqual([
      [0, 1, 1, 16, 16],
      [6, 8, 8, 16, 16],
      [13, 16, 16, 16, 16],
      [16, 16, 16, 16, 16],
    ]);
  });

  it('las de la derecha acaban la primera tanda con las que gasta la virtual en un color', () => {
    const van = Math.ceil(COLORES * tablasDe(REPOSO, 'plantilla'));
    expect(van).toBe(21);
    expect(Math.floor(van / tablasDe(REPOSO, 'virtual'))).toBe(1);
  });

  it('pidiendo la fila entera, la virtual cuesta lo que dijo el programa y mezcla dieciséis a la vez', () => {
    const [antes, despues] = pasosDe('por-filas').map(({ estado }) => estado);
    if (antes === undefined || despues === undefined) throw new Error('faltan pasos');
    expect(tablasDe(despues, 'virtual')).toBe(enLaSalida('llamadas', 'virtual-por-filas'));
    expect(porDondeVa(antes, 'virtual')).toEqual({ hechos: 0, ahora: 0 });
    expect(porDondeVa(despues, 'virtual')).toEqual({ hechos: 0, ahora: COLORES });
    // Lo que se mira una vez por fila queda detrás de la cuenta.
    const { solidos: ahora } = montaje(despues);
    expect(buscar('virtual-puntero', ahora).en[2]).toBeLessThan(buscar('codigo-virtual', ahora).en[2] - 2);
  });
});

it('la cuenta escrita es la del programa, sin la división', () => {
  expect(CUENTA.opacidad.join('')).toBe('f*(255-c)+t*c');
  expect(CUENTA.multiplicar).toEqual(['f*t']);
});
