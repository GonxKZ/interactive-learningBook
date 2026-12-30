/** El árbol de la lámina es el del programa del capítulo, lo que sale de él es lo que se ve, y los letreros se leen. */
import { readFileSync } from 'node:fs';
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import {
  ABARCA,
  CASOS,
  COLUMNAS,
  columnasDe,
  construir,
  DE_LA_LISTA,
  golpesDe,
  lado,
  letraDe,
  nodosDe,
  PAREDES,
  pintar,
  POR_LA_E,
  recorrer,
  recortar,
  regionDe,
  REHECHO,
  repartir,
  QUIENES,
  REPOSO,
  SIN_PARTIR,
  sitiosDe,
} from '#contenido/laminas/lam-arbol-bsp-de-un-mapa/casos.ts';
import type {
  Estado,
  Lado,
  Mancha,
  Mirada,
  Nodo,
  Pared,
  Punto,
  Quien,
  Suceso,
} from '#contenido/laminas/lam-arbol-bsp-de-un-mapa/casos.ts';
import lamina from '#contenido/laminas/lam-arbol-bsp-de-un-mapa/lamina.ts';
import * as dibujo from '#contenido/laminas/lam-arbol-bsp-de-un-mapa/montaje.ts';
import { montaje } from '#contenido/laminas/lam-arbol-bsp-de-un-mapa/montaje.ts';
import { camaraDeEstampa } from '#dominio/grabado/geometria.ts';
import { conPasoAdelante } from '#dominio/libro/encuadre.ts';
import { PAPELES } from '#dominio/libro/estampas.ts';
import { altoDeLetra, letrerosDe, SE_QUITA } from '#dominio/libro/legible.ts';
import { miradaDe } from '#dominio/libro/llamadas.ts';
import type { Mirada as DesdeAqui } from '#dominio/libro/llamadas.ts';
import { planoDe } from '#dominio/libro/plano.ts';
import { aSuTamano } from '#dominio/libro/recorrido.ts';
import { leerMontaje } from '#dominio/montaje/contrato.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import { ANCHOS } from './anchos.ts';

const TROZOS = REPOSO.paredes;
const suPared = (quien: Quien, paredes: readonly Pared[] = TROZOS): Pared => {
  const suya = paredes.find(({ id }) => id === quien);
  if (suya === undefined) throw new Error(`no hay ninguna pared ${quien}`);
  return suya;
};
const ordenDe = (arbol: Nodo | null, ojo: Punto): readonly Quien[] =>
  recorrer(arbol, ojo).flatMap((uno) => (uno.que === 'sale' ? [uno.quien] : []));
const miran = (paredes: readonly Pared[], ojo: Punto): readonly Pared[] =>
  paredes.filter((pared) => lado(pared, ojo) > 0);
/** De quién acaba siendo una columna de la imagen: de la última que la ha pintado. */
const duenoDe = (manchas: readonly Mancha[], columna: number): Quien | undefined =>
  manchas.findLast(({ desde, hasta }) => desde <= columna && columna < hasta)?.quien;
const conUnDecimal = (n: number): number => Math.round(10 * n) / 10;

describe('el programa del capítulo', () => {
  const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
  const { pasos } = guardado.parse(
    JSON.parse(readFileSync('ejemplos/tres-dimensiones-sin-gpu/paredes/resultados.json', 'utf8')),
  );
  const salida = pasos.find(({ id }) => id === 'orden')?.salida ?? '';
  const escribir = (nodo: Nodo | null, cual = '', sangria = ''): readonly string[] =>
    nodo === null
      ? []
      : [
          `${sangria}${cual}${letraDe(nodo.pared.id)}`,
          ...escribir(nodo.delante, 'delante ', `${sangria}  `),
          ...escribir(nodo.detras, 'detrás ', `${sangria}  `),
        ];

  it('hace el mismo árbol', () => {
    expect(salida.startsWith(`${escribir(DE_LA_LISTA).join('\n')}\n`)).toBe(true);
  });

  it.each([
    [0, 0],
    [16, 5],
  ] as const)('desde (%i, %i) saca las paredes en el mismo orden, con las mismas de espaldas', (x, y) => {
    const suyo = ordenDe(DE_LA_LISTA, [x, y]).map((quien) =>
      lado(suPared(quien), [x, y]) > 0 ? letraDe(quien) : `(${letraDe(quien)})`,
    );
    expect(salida.split('\n')).toContain(`desde (${String(x)}, ${String(y)}): ${suyo.join(' ')}`);
  });
});

describe('cortar', () => {
  const [b, otra] = [suPared('B', PAREDES), (de: Punto, a: Punto): Pared => ({ id: 'C', de, a })];

  it('lo que solo toca la recta no se parte, y lo que está en ella va delante', () => {
    const [enLaRecta, encima, debajo] = [
      otra([8, 6], [10, 6]),
      otra([8, 6], [8, 8]),
      otra([8, 6], [8, 4]),
    ] as const;
    expect(repartir(b, [enLaRecta, encima, debajo])).toEqual({
      delante: [enLaRecta, encima],
      detras: [debajo],
      partidas: [],
    });
  });

  it('un cuadrado cortado de esquina a esquina son dos triángulos', () => {
    const cuadrado: readonly Punto[] = [
      [0, 0],
      [4, 0],
      [4, 4],
      [0, 4],
    ];
    const diagonal = otra([0, 0], [4, 4]);
    expect(recortar(cuadrado, diagonal, 'delante')).toEqual([
      [0, 0],
      [4, 4],
      [0, 4],
    ]);
    expect(recortar(cuadrado, diagonal, 'detras')).toHaveLength(3);
  });
});

describe('desde cualquier sitio', () => {
  const centesimas = (min: number, max: number): fc.Arbitrary<number> =>
    fc.integer({ min: 100 * min, max: 100 * max }).map((n) => n / 100);
  const sitio: fc.Arbitrary<Punto> = fc.tuple(centesimas(-1, 17), centesimas(-0.8, 8));
  /** Hacia dónde va lo que se ve en el centro de una columna. */
  const haciaLaColumna = ({ ojo: [x, y], hacia }: Mirada, columna: number): Punto => {
    const radianes = (grados: number): number => (grados * Math.PI) / 180;
    const [cos, sen] = [Math.cos(radianes(hacia)), Math.sin(radianes(hacia))];
    const corre = ((columna + 0.5 - COLUMNAS / 2) * Math.tan(radianes(ABARCA / 2))) / (COLUMNAS / 2);
    return [x + cos + corre * sen, y + sen - corre * cos];
  };

  test.prop([sitio, sitio, fc.constantFrom(DE_LA_LISTA, POR_LA_E)])(
    'lo que un rayo encuentra antes ha salido antes',
    (ojo, hacia, arbol) => {
      fc.pre(Math.hypot(hacia[0] - ojo[0], hacia[1] - ojo[1]) > 0.01);
      const orden = ordenDe(arbol, ojo);
      const paredes = sitiosDe(arbol).map(({ nodo }) => nodo.pared);
      const golpes = golpesDe(paredes, ojo, hacia);
      for (const [i, cerca] of golpes.entries())
        for (const lejos of golpes.slice(i + 1).filter(({ a }) => a - cerca.a > 1e-6))
          expect(orden.indexOf(cerca.quien)).toBeLessThan(orden.indexOf(lejos.quien));
    },
  );

  test.prop([sitio, fc.integer({ min: 0, max: 359 }), fc.nat(COLUMNAS - 1)])(
    'en cada columna de la imagen queda la pared más cercana, se empiece por delante o por el fondo',
    (ojo, hacia, columna) => {
      const mirada = { ojo, hacia };
      const [cerca, siguiente] = golpesDe(miran(TROZOS, ojo), ojo, haciaLaColumna(mirada, columna));
      // En el borde de una pared, o pegado a la nariz, decide el último decimal.
      fc.pre(
        cerca === undefined || (cerca.a > 0.1 && (siguiente === undefined || siguiente.a - cerca.a > 1e-3)),
      );
      const enOrden = miran(
        ordenDe(DE_LA_LISTA, ojo).map((quien) => suPared(quien)),
        ojo,
      );
      expect(duenoDe(pintar(enOrden, mirada, 'en-lo-libre'), columna)).toBe(cerca?.quien);
      expect(duenoDe(pintar(enOrden.toReversed(), mirada, 'encima'), columna)).toBe(cerca?.quien);
    },
  );

  test.prop([sitio, fc.integer({ min: 0, max: 359 })])(
    'de cerca a lejos no se pinta dos veces ninguna columna',
    (ojo, hacia) => {
      const enOrden = ordenDe(DE_LA_LISTA, ojo).map((quien) => suPared(quien));
      expect(columnasDe(pintar(enOrden, { ojo, hacia }, 'en-lo-libre'))).toBeLessThanOrEqual(COLUMNAS);
    },
  );

  test.prop([sitio])('bajando por el árbol se llega al trozo de suelo en el que está el punto', (donde) => {
    const bajar = (nodo: Nodo): readonly [Quien, Lado] => {
      const que = lado(nodo.pared, donde) > 0 ? 'delante' : 'detras';
      const hijo = nodo[que];
      return hijo === null ? [nodo.pared.id, que] : bajar(hijo);
    };
    if (DE_LA_LISTA === null) throw new Error('el árbol tiene diez nodos');
    const [quien, que] = bajar(DE_LA_LISTA);
    const suelo = recortar(regionDe(DE_LA_LISTA, quien), suPared(quien), que);
    // Va en el sentido contrario a las agujas del reloj, así que el punto queda a la izquierda de todos sus bordes.
    const bordes = suelo.map((de, i): Pared => ({ id: 'A', de, a: suelo[(i + 1) % suelo.length] ?? de }));
    expect(bordes.every((borde) => lado(borde, donde) >= -1e-6)).toBe(true);
  });
});

describe('los números que se leen en los pasos', () => {
  const pintadas = (caso: keyof typeof CASOS): readonly number[] =>
    CASOS[caso].map(({ manchas }) => columnasDe(manchas));

  it('las columnas pintadas', () => {
    expect(pintadas('en-el-orden-de-la-lista')).toEqual([126, 258, 289, 380, 320]);
    expect(pintadas('del-pintor')).toEqual([8, 99, 122, 254, 380]);
    expect(pintadas('de-cerca-a-lejos')).toEqual([126, 258, 258, 320, 320]);
    expect(pintadas('dan-la-espalda')).toEqual([760, 760, 380, 429]);
    expect(pintadas('girar-la-cabeza')).toEqual([192, 0, 320]);
    expect(pintadas('empezar-por-e')).toEqual([0, 0, 0, 0, 320]);
  });

  it('en la imagen que sale mal, E y H están encima de D', () => {
    const mala = CASOS['en-el-orden-de-la-lista'][3].manchas;
    const buena = REPOSO.manchas;
    const cambian = Array.from({ length: COLUMNAS }, (_, columna) => columna).filter(
      (columna) => duenoDe(mala, columna) !== duenoDe(buena, columna),
    );
    expect([cambian[0], cambian.at(-1), cambian.length]).toEqual([198, 257, 60]);
    expect(new Set(cambian.map((columna) => duenoDe(buena, columna)))).toEqual(new Set(['D']));
  });

  it('las distancias de los rayos', () => {
    const golpes = (paredes: readonly Pared[], ojo: Punto, hacia: Punto): readonly [Quien, number][] =>
      golpesDe(paredes, ojo, hacia).map(({ quien, a }) => [quien, conUnDecimal(a)]);
    expect(golpes(TROZOS, [0, 0], [11.5, 6.5])).toEqual([
      ['D', 4.1],
      ['C', 6.9],
      ['E2', 13.2],
      ['F2', 13.9],
    ]);
    expect(golpes(PAREDES, [16, 7], [4, 6])).toEqual([
      ['F', 3.7],
      ['E', 4.4],
      ['B', 12],
      ['A', 14],
    ]);
  });

  it('dónde se parten E y F, y por qué E a los dos tercios', () => {
    const [b, e] = [suPared('B', PAREDES), suPared('E', PAREDES)];
    expect([lado(b, e.de), lado(b, e.a)]).toEqual([-8, 4]);
    expect(suPared('E').a).toEqual([11, 6]);
    expect(suPared('E2').de).toEqual([11, 6]);
    expect(suPared('F2').a).toEqual([13, 6]);
  });

  it('los nodos y los niveles de cada árbol', () => {
    const medidas = (arbol: Nodo | null): readonly number[] => [
      nodosDe(arbol).length,
      1 + Math.max(...sitiosDe(arbol).map(({ camino }) => camino.length)),
    ];
    expect(medidas(DE_LA_LISTA)).toEqual([10, 7]);
    expect(medidas(POR_LA_E)).toEqual([8, 5]);
    expect(nodosDe(SIN_PARTIR)).toHaveLength(8);
    // Con la A en medio, la recta de B se queda en su lado y no llega al rombo.
    expect(medidas(REHECHO)).toEqual([8, 5]);
  });
});

describe('sin partir ninguna pared', () => {
  it('desde (16, 7) sale antes la de detrás, y queda a la vista', () => {
    const ojo = [16, 7] as const;
    expect(ordenDe(SIN_PARTIR, ojo).slice(0, 2)).toEqual(['B', 'F']);
    const { manchas, hacia } = CASOS['sin-partirla'][2];
    const mal = Array.from({ length: COLUMNAS }, (_, columna) => columna).filter((columna) => {
      const buena = pintar(
        miran(
          ordenDe(DE_LA_LISTA, ojo).map((quien) => suPared(quien)),
          ojo,
        ),
        { ojo, hacia },
        'en-lo-libre',
      );
      return letraDe(duenoDe(manchas, columna) ?? 'A') !== letraDe(duenoDe(buena, columna) ?? 'A');
    });
    expect([mal[0], mal.length]).toEqual([157, 7]);
    expect(mal.every((columna) => duenoDe(manchas, columna) === 'B')).toBe(true);
  });
});

describe('lo que se cuenta de cada pieza', () => {
  const distancia = ({ de, a }: Pared, [x, y]: Punto): number => {
    const [dx, dy] = [a[0] - de[0], a[1] - de[1]];
    const t = Math.min(1, Math.max(0, ((x - de[0]) * dx + (y - de[1]) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(de[0] + t * dx - x, de[1] + t * dy - y);
  };
  const delPilar = (letras: string): readonly Pared[] => PAREDES.filter(({ id }) => letras.includes(id));
  /** El suelo por el que se puede andar, en cuadros de una décima. */
  const suelo = Array.from({ length: 180 }, (_, i) => (i - 9.5) / 10)
    .flatMap((x) => Array.from({ length: 88 }, (_, j): Punto => [x, (j - 7.5) / 10]))
    .filter((punto) => ['ABCD', 'EFGH'].every((pilar) => miran(delPilar(pilar), punto).length > 0));

  it('a un pilar no se le ven nunca tres caras', () => {
    expect(new Set(suelo.map((punto) => miran(delPilar('ABCD'), punto).length))).toEqual(new Set([1, 2]));
  });

  it('con el rombo una unidad más abajo no se parte nada', () => {
    const bajar = ([x, y]: Punto): Punto => [x, y - 1];
    const bajado = PAREDES.map((pared) =>
      'EFGH'.includes(pared.id) ? { ...pared, de: bajar(pared.de), a: bajar(pared.a) } : pared,
    );
    expect(nodosDe(construir(bajado))).toHaveLength(8);
  });

  it('sin partir ninguna, el orden solo falla desde el rincón de arriba a la derecha', () => {
    const falla = (ojo: Punto): boolean => {
      const orden = ordenDe(SIN_PARTIR, ojo);
      const angulos = PAREDES.map(({ de }) => Math.atan2(de[1] - ojo[1], de[0] - ojo[0])).toSorted(
        (uno, otro) => uno - otro,
      );
      return angulos.some((uno, i) => {
        const medio = (uno + (angulos[i + 1] ?? (angulos[0] ?? 0) + 2 * Math.PI)) / 2;
        const [cerca, ...lejos] = golpesDe(miran(PAREDES, ojo), ojo, [
          ojo[0] + Math.cos(medio),
          ojo[1] + Math.sin(medio),
        ]);
        return (
          cerca !== undefined && lejos.some(({ quien }) => orden.indexOf(quien) < orden.indexOf(cerca.quien))
        );
      });
    };
    const malos = suelo.filter(falla);
    expect(Math.round((100 * malos.length) / suelo.length)).toBe(5);
    expect(malos.every(([x, y]) => x > 12 && y > 6)).toBe(true);
  });

  it('cuando se llega a H esperan B, F y G', () => {
    const sucesos = recorrer(DE_LA_LISTA, [0, 0]);
    const hastaH = sucesos.slice(
      0,
      sucesos.findIndex(({ que, quien }) => que === 'sale' && quien === 'H'),
    );
    const quienes = (cual: Suceso['que']): readonly Quien[] =>
      hastaH.filter(({ que }) => que === cual).map(({ quien }) => quien);
    const esperan = quienes('mira').filter((quien) => quien !== 'H' && !quienes('sale').includes(quien));
    expect(esperan).toEqual(['B', 'F', 'G']);
  });

  it('los signos desde la esquina, y lo cerca que están B y G', () => {
    const signos = (['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'E2', 'F2'] as const).map((quien) =>
      lado(suPared(quien), [0, 0]) > 0 ? '+' : '−',
    );
    expect(signos.join(' ')).toBe('+ − − + + − − + + −');
    expect([distancia(suPared('B'), [0, 0]), distancia(suPared('G'), [0, 0])].map(conUnDecimal)).toEqual([
      6.3, 12,
    ]);
  });

  it('hay once baldosas, y tres están dentro de los pilares', () => {
    const baldosas = sitiosDe(DE_LA_LISTA).flatMap(({ nodo }) =>
      (['delante', 'detras'] as const)
        .filter((que) => nodo[que] === null)
        .map((que) => [nodo.pared, que] as const),
    );
    expect(baldosas).toHaveLength(11);
    const dePiedra = baldosas.filter(([pared, que]) => {
      const trozo = recortar(regionDe(DE_LA_LISTA, pared.id), pared, que);
      const enMedio = (eje: 0 | 1): number =>
        trozo.reduce((suma, punto) => suma + punto[eje], 0) / trozo.length;
      return ['ABCD', 'EFGH'].some((pilar) => miran(delPilar(pilar), [enMedio(0), enMedio(1)]).length === 0);
    });
    expect(dePiedra.map(([{ id }, que]) => `${que} de ${id}`)).toEqual([
      'detras de F2',
      'detras de H',
      'detras de D',
    ]);
  });

  it('en una L, la recta de una pared parte a otra', () => {
    const esquinas: readonly Punto[] = [
      [0, 0],
      [0, 4],
      [2, 4],
      [2, 2],
      [4, 2],
      [4, 0],
    ];
    const paredes = esquinas.map((de, i): Pared => ({ id: 'A', de, a: esquinas[(i + 1) % 6] ?? de }));
    const parte = paredes.map((corte) =>
      paredes.some((otra) => lado(corte, otra.de) * lado(corte, otra.a) < 0),
    );
    expect(parte).toEqual([false, false, true, true, false, false]);
  });
});

describe('los letreros del mapa', () => {
  const todos: readonly (readonly [string, Estado])[] = [
    ['en reposo', REPOSO],
    ...Object.entries(CASOS).flatMap(([caso, pasos]) =>
      pasos.map((estado, i): readonly [string, Estado] => [`${caso} ${String(i + 1)}`, estado]),
    ),
  ];
  interface Planta {
    readonly id: string;
    readonly x: Punto;
    readonly z: Punto;
  }
  const enPlanta = (solido: Solido): Planta => {
    if (!('mide' in solido)) throw new Error(`${solido.id} no tiene medidas`);
    const { id, en, mide, giro = [0, 0, 0] } = solido;
    // El del ojo está en cuesta, y en la mesa pisa menos de lo que mide.
    const fondo = mide[2] * Math.cos((giro[0] * Math.PI) / 180);
    return {
      id,
      x: [en[0] - mide[0] / 2, en[0] + mide[0] / 2],
      z: [en[2] - fondo / 2, en[2] + fondo / 2],
    };
  };
  const sePisan = (uno: Planta, otro: Planta): boolean =>
    uno.x[0] < otro.x[1] && otro.x[0] < uno.x[1] && uno.z[0] < otro.z[1] && otro.z[0] < uno.z[1];

  it.each(todos)('%s: ninguno se sale del mapa ni pisa a otro', (_, estado) => {
    const { solidos } = montaje(estado);
    const mesa = solidos.find(({ id }) => id === 'mesa-del-mapa');
    if (mesa === undefined) throw new Error('no hay mapa');
    const bordes = enPlanta(mesa);
    // Una letra que en este paso no se ve está guardada dentro de la mesa, y no mide ni un centímetro.
    const puestos = solidos
      .filter(({ id }) => /^(?:letra-|ojo-donde|signo-)/u.test(id))
      .map(enPlanta)
      .filter(({ x }) => x[1] - x[0] > 0.5);
    expect(puestos.length).toBeGreaterThan(8);
    for (const [i, uno] of puestos.entries()) {
      expect([uno.id, uno.x[0] >= bordes.x[0] && uno.x[1] <= bordes.x[1]]).toEqual([uno.id, true]);
      expect([uno.id, uno.z[0] >= bordes.z[0] && uno.z[1] <= bordes.z[1]]).toEqual([uno.id, true]);
      expect([
        uno.id,
        puestos
          .slice(i + 1)
          .filter((otro) => sePisan(uno, otro))
          .map(({ id }) => id),
      ]).toEqual([uno.id, []]);
    }
  });
});

it('al separar las piezas, el título de lo que sale sube con las fichas y ninguna lo tapa', () => {
  const suben = montaje(REPOSO)
    .solidos.filter(({ id }) => id === 'titulo-de-salida' || id.startsWith('sale-'))
    .map(({ aparte }) => aparte?.[1] ?? 0);
  expect(suben).toHaveLength(1 + QUIENES.length);
  expect(new Set(suben).size).toBe(1);
  expect(suben[0]).toBeGreaterThan(0);
});

describe('las letras, desde donde se mira cada paso', () => {
  interface Vista {
    readonly paso: string;
    readonly solidos: readonly Solido[];
    readonly mirada: DesdeAqui;
    readonly dentro: (p: V3) => boolean;
  }
  const { casos } = planoDe(lamina, leerMontaje(dibujo));
  const vistas = (ventana: '390' | '1366'): readonly Vista[] => {
    const pantalla = ANCHOS[ventana];
    if (pantalla === undefined) throw new Error(`no hay medidas de ${ventana}`);
    const { tamano, ancho, alto } = pantalla;
    return Object.entries(CASOS).flatMap(([caso, pasos]) =>
      aSuTamano(casos[caso] ?? [], tamano, alto / PAPELES[tamano].alto).flatMap(({ pose }, i) => {
        const estado = pasos[i];
        if (pose === undefined || estado === undefined) return [];
        const mirada = miradaDe(camaraDeEstampa(conPasoAdelante(pose), ancho, alto));
        const dentro = (p: V3): boolean => {
          const { x, y } = mirada.proyector(p);
          return x > 4 && y > 4 && x < ancho - 4 && y < alto - 4;
        };
        return [{ paso: `${caso} ${String(i + 1)}`, solidos: montaje(estado).solidos, mirada, dentro }];
      }),
    );
  };
  const POR_PAREDES = /^(?:letra-|ojo-donde$|nodo-|monton-|letrero-|sale-|cuenta$)/u;

  it.each(['390', '1366'] as const)('con %s píxeles de ventana se leen todas o ninguna', (ventana) => {
    const chicas = vistas(ventana).flatMap(({ paso, solidos, mirada, dentro }) => {
      const suyas = solidos
        .filter(({ id }) => POR_PAREDES.test(id))
        .flatMap((solido) => letrerosDe([solido]).map((uno) => ({ id: solido.id, uno })))
        .filter(({ uno }) => dentro(uno.centro));
      const sinLeer = suyas.filter(({ uno }) => altoDeLetra(uno, mirada) < SE_QUITA);
      return sinLeer.length === suyas.length
        ? []
        : sinLeer.map(({ id, uno }) => `${paso}: ${id} ${altoDeLetra(uno, mirada).toFixed(1)}`);
    });
    expect(chicas).toEqual([]);
  });

  it.each(['390', '1366'] as const)('con %s píxeles de ventana el ojo no tapa su letrero', (ventana) => {
    const tapados = vistas(ventana).flatMap(({ paso, solidos, mirada }) => {
      const ojo = solidos.find(({ id }) => id === 'ojo');
      const [letrero] = letrerosDe(solidos.filter(({ id }) => id === 'ojo-donde'));
      if (ojo === undefined || !('mide' in ojo) || letrero === undefined) throw new Error('falta el ojo');
      const radio = ojo.mide[1] / 2;
      const medio: V3 = [ojo.en[0], ojo.en[1] + radio, ojo.en[2]];
      // Tapa un punto si la bola está en medio de la recta que va de él a quien mira.
      const tapa = (p: V3): boolean => {
        const va: V3 = [mirada.ojo[0] - p[0], mirada.ojo[1] - p[1], mirada.ojo[2] - p[2]];
        const al: V3 = [medio[0] - p[0], medio[1] - p[1], medio[2] - p[2]];
        const largo = va[0] ** 2 + va[1] ** 2 + va[2] ** 2;
        const t = Math.max(0, (va[0] * al[0] + va[1] * al[1] + va[2] * al[2]) / largo);
        return Math.hypot(al[0] - t * va[0], al[1] - t * va[1], al[2] - t * va[2]) < radio;
      };
      const puntos = [-1, -0.5, 0, 0.5, 1].flatMap((i) =>
        [-1, 0, 1].map((j): V3 => {
          const { centro, derecha, abajo } = letrero;
          return [
            centro[0] + i * derecha[0] + j * abajo[0],
            centro[1] + i * derecha[1] + j * abajo[1],
            centro[2] + i * derecha[2] + j * abajo[2],
          ];
        }),
      );
      return puntos.some(tapa) ? [paso] : [];
    });
    expect(tapados).toEqual([]);
  });
});
