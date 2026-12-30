/** Lo que hay en la mesa en cada paso es lo que han contestado GCC y G++, grabado en `ejemplos/c-frente-a-cpp/en-los-dos`. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CASOS } from '#contenido/laminas/lam-c-y-cpp-se-solapan/casos.ts';
import type { Lenguaje, Resultado } from '#contenido/laminas/lam-c-y-cpp-se-solapan/casos.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-c-y-cpp-se-solapan/montaje.ts';
import type { Estado } from '#contenido/laminas/lam-c-y-cpp-se-solapan/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';
import grabado from '../../ejemplos/c-frente-a-cpp/en-los-dos/resultados.json';

/** El título con el que se ha grabado el programa de cada paso. Si son dos, el de C y el de C++. */
type Titulo = string | readonly [c: string, cpp: string];
const MISMA_CABECERA = 'juego.c con limite.h y sala.c con limite.h';
const GRABADOS: Readonly<Record<string, readonly Titulo[]>> = {
  'cuatro-bytes': ['vecinos.c', 'vecinos.c', 'vecinos.c', 'vecinos-molde.c'],
  'un-seis': ['cinco.c', 'cinco.c', 'azul.c', 'byte.c'],
  'escrito-al-reves': ['orden.c', 'ordenado.c', 'miembros.cpp'],
  'la-promesa': ['poner.c', 'poner.c', 'poner.c', 'poner-guiones.c'],
  'tres-millones': ['fila.c con 3', 'fila.c con 2000000', 'fila.c con 3000000', 'vector.cpp con 3000000'],
  'dos-listas': ['punto.c', 'mesa.c', 'alias.c', 'nodo.c'],
  'dos-funciones': ['efes.c', 'efes.c', 'larga.c', 'elige.c', 'elige-larga.c'],
  'una-constante': ['tamano.c', 'tamano23.c', 'exacto.c', 'exacto-f.c'],
  area: [
    'area.c con area(3.0, 4.0)',
    'area.c con area(3, 4)',
    'area.c con area(3, 4)',
    'area-tipos.c con area(3, 4)',
  ],
  // En el tercero, la biblioteca es la que se compiló en los dos primeros.
  'una-cabecera': [
    'marcador.h',
    'marcador.h',
    ['marcador.h', 'marcador-extern.h'],
    'marcador-extern.h',
    'marcador-para-dos.h',
  ],
  'cuanto-ocupa': ['bytes.c', 'bytes.c', 'bytes.c', 'bytes.c'],
  'menos-dos-y-medio': ['absoluto.c', 'absoluto.c', 'absoluto.c'],
  'dos-archivos': [
    MISMA_CABECERA,
    MISMA_CABECERA,
    'juego.c con limite-fuera.h y sala.c con limite.h',
    'juego.c con limite-constexpr.h y sala.c con limite-constexpr.h',
  ],
  'sin-return': ['saludar.c', 'saludar.c', 'saludar.c', 'saludar-bien.c'],
  inline: [
    'doble.h con uno.c dos.c',
    'doble.h con uno.c dos.c',
    'doble.h con uno.c dos.c cuerpo.c',
    'doble-static.h con uno.c dos.c',
  ],
};

const LENGUAJES = ['c', 'cpp'] as const;
const tituloDe = (titulo: Titulo, lenguaje: Lenguaje): string =>
  typeof titulo === 'string' ? titulo : titulo[lenguaje === 'c' ? 0 : 1];

/** Lo grabado de un programa: con cada manera de compilarlo, sus renglones. */
function bloquesDe(caso: string, titulo: string): ReadonlyMap<string, readonly string[]> {
  const salida = grabado.pasos.find(({ id }) => id === caso)?.salida ?? '';
  const [, suyo = ''] = salida.split(`== ${titulo}\n`);
  const bloques = new Map<string, string[]>();
  let ultimo: string[] = [];
  for (const renglon of (suyo.split('\n== ')[0] ?? '').split('\n').filter((uno) => uno !== '')) {
    if (renglon.startsWith('    ')) ultimo.push(renglon.trim());
    else bloques.set(renglon, (ultimo = []));
  }
  return bloques;
}
/** Con qué se ha compilado: lo que dice el paso o, si no lo dice, sin optimizar y con la última edición. */
const CON_QUE: Readonly<Record<Lenguaje, readonly string[]>> = {
  c: ['C', 'C -O0', 'La biblioteca, en C'],
  cpp: ['C++', 'C++ -O0', 'Los dos juntos'],
};
function dichoPor(caso: string, titulo: Titulo, lenguaje: Lenguaje, con?: string): readonly string[] {
  const bloques = bloquesDe(caso, tituloDe(titulo, lenguaje));
  const nombre = lenguaje === 'c' ? 'C' : 'C++';
  const maneras = con === undefined || con === 'C23' ? CON_QUE[lenguaje] : [`${nombre} ${con}`, con];
  const hallada = maneras.map((una) => bloques.get(una)).find((uno) => uno !== undefined);
  if (hallada === undefined)
    throw new RangeError(`De «${caso}» no hay grabado nada con ${maneras.join(', ')}`);
  return hallada;
}

const PASOS = Object.entries(CASOS).flatMap(([caso, pruebas]) =>
  pruebas.map((prueba, i) => ({ caso, paso: i + 1, prueba, titulo: GRABADOS[caso]?.[i] ?? '' })),
);
const EN_CADA_LENGUAJE = PASOS.flatMap(({ prueba, ...resto }) =>
  LENGUAJES.map((lenguaje) => ({
    ...resto,
    lenguaje,
    resultado: prueba[lenguaje],
    programa: prueba.programa,
  })),
).filter(({ resultado: { nota } }) => nota === undefined);

const sinBlancos = (texto: string): string => texto.replaceAll(/\s+/gu, '');
/** El programa de la mesa, en trozos que tienen que estar tal cual en el de verdad. */
const trozosDe = (programa: readonly string[]): readonly string[] =>
  programa
    .flatMap((renglon) => renglon.trim().split(/\s{2,}|…/u))
    .map((trozo) => sinBlancos(trozo.replaceAll(/(?<=\d)'(?=\d)/gu, '')));

/** Lo que se enseña de lo que escribe: el número si dice «algo da 4», y nada de lo que cuenta aparte. */
function seEnsena(renglones: readonly string[], programa: readonly string[]): readonly string[] {
  const pedidos = trozosDe(programa);
  return renglones.flatMap((renglon) => {
    const [, que, da] = /^(.+) da ([^,]+)/u.exec(renglon) ?? [];
    if (que !== undefined && da !== undefined) return pedidos.includes(sinBlancos(que)) ? [da] : [];
    return /^(?:no: |x es |ocupa |\(|\S+\.o )/u.test(renglon) ? [] : [renglon];
  });
}

describe('los casos de C y C++', () => {
  it('cada paso tiene su programa grabado', () => {
    expect(Object.keys(GRABADOS).toSorted()).toEqual(Object.keys(CASOS).toSorted());
    for (const [caso, pruebas] of Object.entries(CASOS))
      expect(GRABADOS[caso], caso).toHaveLength(pruebas.length);
  });

  it.each(PASOS)('en `$caso` $paso, el programa de la mesa es el que se ha grabado', ({ prueba, titulo }) => {
    const nombres = LENGUAJES.flatMap((uno) => tituloDe(titulo, uno).match(/[\w-]+\.(?:cpp|c|h)\b/gu) ?? []);
    const puesto = /con (\d+|area.*)$/u.exec(tituloDe(titulo, 'cpp'))?.[1] ?? '';
    const texto = [...new Set(nombres)]
      .map((nombre) => readFileSync(`ejemplos/c-frente-a-cpp/en-los-dos/${nombre}`, 'utf8'))
      .join('\n')
      .replaceAll(/CUANTOS|LLAMADA/gu, puesto);
    expect(trozosDe(prueba.programa).filter((trozo) => !sinBlancos(texto).includes(trozo))).toEqual([]);
  });

  it.each(EN_CADA_LENGUAJE)('en `$caso` $paso, $lenguaje contesta eso', (este) => {
    const { caso, titulo, lenguaje, programa } = este;
    const { con, dice, sale, cae = false, compila = false, pila }: Resultado = este.resultado;
    const renglones = dichoPor(caso, titulo, lenguaje, con);
    const pegas = renglones.filter((uno) => uno.startsWith('no: '));
    if (compila || (dice === undefined && sale !== undefined)) expect(pegas).toEqual([]);
    if (dice !== undefined) expect(pegas.join('\n')).toContain(dice.join(' '));
    if (sale !== undefined) expect(seEnsena(renglones, programa)).toEqual(sale);
    if (sale !== undefined || cae) expect(renglones.includes('(se cae)')).toBe(cae);
    if (pila !== undefined && !cae) expect(renglones).toContain(`${String(pila.dentro)} bytes en la pila`);
    if (pila?.aparte !== undefined) expect(renglones).toContain(`${String(pila.aparte)} bytes en otra parte`);
  });
});

const elDe = (estado: Estado, cual: string): Solido | undefined =>
  montaje(estado).solidos.find(({ id }) => id === cual);

describe('el tablero oscuro mientras se cuenta un caso', () => {
  /** Lo que pone en una fila del tablero, si está encendida. */
  const encendida = (estado: Estado, cual: string): readonly string[] =>
    LENGUAJES.flatMap((lenguaje) => {
      const { luz = 0, impresos = [] } = elDe(estado, `sale-${cual}-${lenguaje}`) ?? {};
      return luz > 0 ? impresos.map(({ texto }) => texto) : [];
    });

  it.each(PASOS)('en `$caso` $paso, la fila encendida dice lo que sale en la mesa', (este) => {
    const { c, cpp } = este.prueba;
    // Las otras tres filas no dan un número.
    for (const cual of ['letra', 'mesa', 'abs']) {
      const dice = encendida(estadoDelPaso(este.caso, este.paso - 1), cual);
      if (dice.length > 0) expect(dice).toEqual([c.sale?.[0], cpp.sale?.[0]]);
    }
  });

  it.each(PASOS.filter(({ prueba: { mira, de } }) => mira.startsWith('distinto/') && de === undefined))(
    'en `$caso` $paso hay otro programa en la mesa, y la tarjeta sigue en el tablero',
    ({ caso, paso, prueba: { mira } }) => {
      expect(elDe(estadoDelPaso(caso, paso - 1), mira)?.en).toEqual(elDe(REPOSO, mira)?.en);
    },
  );
});

it.each(['molde', 'typedef', 'constexpr'])('la flecha de `%s` se para antes de la tarjeta', (cual) => {
  const [tarjeta, punta] = [`comun/${cual}`, `se-lleva-${cual}/punta`].map((id) => elDe(REPOSO, id));
  const [suya = 0, bola = 0] = [tarjeta, punta].map((uno) => (uno && 'mide' in uno ? uno.mide[2] : 0));
  expect(Math.abs((punta?.en[2] ?? 0) - (tarjeta?.en[2] ?? 0))).toBeGreaterThan((suya + bola) / 2);
});

describe('lo que hay dentro de los bloques', () => {
  const resultado = (caso: string, paso: number, lenguaje: Lenguaje): Resultado => {
    const prueba = CASOS[caso]?.[paso - 1];
    if (prueba === undefined) throw new RangeError(`«${caso}» no tiene paso ${String(paso)}`);
    return prueba[lenguaje];
  };
  const textos = (caso: string, paso: number, lenguaje: Lenguaje): readonly string[] =>
    (resultado(caso, paso, lenguaje).bloques ?? []).map(({ texto = '' }) => texto);
  const dicho = (caso: string, paso: number, lenguaje: Lenguaje): readonly string[] =>
    dichoPor(caso, GRABADOS[caso]?.[paso - 1] ?? '', lenguaje, resultado(caso, paso, lenguaje).con);

  it('los cuatro bytes, antes y después de borrar', () => {
    const losCuatro = (paso: number, lenguaje: Lenguaje) =>
      textos('cuatro-bytes', paso, lenguaje).slice(1).join(' ');
    expect([losCuatro(2, 'c'), losCuatro(3, 'c')]).toEqual(dicho('cuatro-bytes', 2, 'c'));
    for (const lenguaje of LENGUAJES)
      expect(losCuatro(4, lenguaje)).toBe(dicho('cuatro-bytes', 4, lenguaje)[1]);
  });

  it('el número con el que se queda el color', () => {
    expect([1, 2].map((paso) => textos('un-seis', paso, 'c').at(-1))).toEqual(dicho('un-seis', 1, 'c'));
    expect([textos('un-seis', 3, 'cpp').at(-1)]).toEqual(dicho('un-seis', 3, 'cpp'));
    // Los ocho bits que se guardan del 300 son los del 44, y el noveno es el que no cabe.
    expect(Number.parseInt(textos('un-seis', 4, 'c').join(''), 2)).toBe(300);
    expect(String(Number.parseInt(textos('un-seis', 4, 'c')[1] ?? '', 2))).toBe(dicho('un-seis', 4, 'c')[0]);
  });

  it('lo que nace y lo que muere, en su orden', () => {
    expect(textos('escrito-al-reves', 3, 'cpp')).toEqual(dicho('escrito-al-reves', 3, 'cpp'));
  });

  it.each([1, 2, 3, 4])('los bytes de cada cosa que se mide, en el paso %i', (paso) => {
    for (const lenguaje of LENGUAJES) {
      const [, bytes = ''] = (dicho('cuanto-ocupa', paso, lenguaje)[paso - 1] ?? '').split(', con ');
      expect(textos('cuanto-ocupa', paso, lenguaje).join(' ')).toBe(bytes);
    }
  });

  it('cuatro sitios de cuatro bytes, y el 0,1 redondeado', () => {
    expect(dicho('una-constante', 2, 'c')).toEqual([
      `${String(4 * textos('una-constante', 2, 'c').length)} bytes`,
    ]);
    expect([textos('una-constante', 4, 'c')[0]?.replace('…', '')]).toEqual(dicho('una-constante', 4, 'c'));
  });

  it('los nombres que hay en los archivos objeto', () => {
    const [efes, juego] = ['efes.c', 'marcador.h'].map((titulo, i) =>
      [...bloquesDe(i === 0 ? 'dos-funciones' : 'una-cabecera', titulo).values()].flat().join('\n'),
    );
    for (const nombre of textos('dos-funciones', 1, 'cpp')) expect(efes).toContain(` T ${nombre}`);
    expect(juego).toContain(` U ${textos('una-cabecera', 1, 'cpp').join('')}`);
  });

  /** `R`, se ve desde los demás archivos; `r`, no se ve; `U`, lo está buscando. */
  const LETRA = { fuera: 'R', dentro: 'r', busca: 'U' } as const;
  it.each([1, 2, 3, 4])('quién enseña LIMITE y quién lo busca, en el paso %i', (paso) => {
    for (const lenguaje of LENGUAJES) {
      const suyos = (resultado('dos-archivos', paso, lenguaje).bloques ?? []).map(
        ({ rotulo = '', nombres = [] }) => {
          const [{ texto, fuera = false } = { texto: '' }] = nombres;
          const como = texto.startsWith('¿') ? 'busca' : fuera ? 'fuera' : 'dentro';
          return `${rotulo} ${LETRA[como]}`;
        },
      );
      const vistos = dicho('dos-archivos', paso, lenguaje)
        .filter((uno) => uno.includes('.o '))
        .map((uno) => uno.split(/\s+/u).slice(0, 2).join(' '));
      expect(suyos).toEqual(vistos);
    }
  });
});
