import { describe, expect, test } from 'vitest';
import type { Actividad, Intercambio, Secuencia } from '../secuencia.ts';
import {
  alLadoDe,
  bandasDe,
  columnasDe,
  dondeSePierde,
  pasosDe,
  sitioDelRotulo,
  tramosDe,
} from './trazado.ts';
import type { Banda } from './trazado.ts';

const participante = (id: string) => ({ id, nombre: id, queEs: 'De prueba.' });
const intercambio = (id: string, de: string, a: string, sale: number, llega: number | null): Intercambio => ({
  id,
  de,
  a,
  sale,
  llega,
  texto: id,
  explicacion: 'De prueba.',
});
const actividad = (id: string, de: string, desde: number, hasta: number): Actividad => ({
  id,
  de,
  desde,
  hasta,
  texto: id,
  explicacion: 'De prueba.',
  espera: false,
});
const secuencia = (
  intercambios: readonly Intercambio[],
  actividades: readonly Actividad[] = [],
): Secuencia => ({
  id: 'sec-prueba',
  titulo: 'De prueba',
  unidadDeTiempo: null,
  participantes: [participante('a'), participante('b')],
  intercambios,
  actividades,
  citas: [],
});
const suelta = { saleDeBarra: false, llegaABarra: false };
const enBarra = { saleDeBarra: true, llegaABarra: true };
const MEDIDAS = { fila: 2, hueco: 1, pagina: 100 };

describe('pasosDe', () => {
  const orden = (intercambios: readonly Intercambio[], actividades: readonly Actividad[]) =>
    pasosDe(secuencia(intercambios, actividades)).map(({ numero, dato }) => `${String(numero)} ${dato.id}`);

  test('numera por orden', () => {
    expect(
      orden(
        [intercambio('vuelve', 'b', 'a', 4, 5), intercambio('va', 'a', 'b', 1, 2)],
        [actividad('busca', 'b', 3, 4)],
      ),
    ).toEqual(['1 va', '2 busca', '3 vuelve']);
  });

  test('a la vez, quien pide y se queda esperando primero pide', () => {
    expect(orden([intercambio('pide', 'a', 'b', 0, 1)], [actividad('espera', 'a', 0, 3)])).toEqual([
      '1 pide',
      '2 espera',
    ]);
  });

  test('a la vez, quien se pone a trabajar primero recibe el encargo', () => {
    expect(orden([intercambio('pide', 'a', 'b', 0, 0)], [actividad('busca', 'b', 0, 1)])).toEqual([
      '1 pide',
      '2 busca',
    ]);
  });

  test('lo que no tiene que ver con los mensajes de ese momento va delante', () => {
    expect(orden([intercambio('pide', 'a', 'b', 0, 1)], [actividad('sigue', 'b', 0, 3)])).toEqual([
      '1 sigue',
      '2 pide',
    ]);
  });

  test('si la espera acaba en el momento siguiente no cabe junto a su barra, y va delante', () => {
    expect(orden([intercambio('pide', 'a', 'b', 0, 1)], [actividad('espera', 'a', 0, 1)])).toEqual([
      '1 espera',
      '2 pide',
    ]);
  });
});

test('las líneas de vida se reparten el ancho', () => {
  expect([...columnasDe(secuencia([]))]).toEqual([
    ['a', 25],
    ['b', 75],
  ]);
});

describe('bandasDe', () => {
  test('una flecha sale debajo de su texto y llega donde empieza la banda siguiente', () => {
    expect(bandasDe(secuencia([intercambio('va', 'a', 'b', 1, 2)]), MEDIDAS)).toEqual([
      {
        tiempo: 1,
        alto: 3,
        pasos: [{ clase: 'intercambio', numero: 1, dato: intercambio('va', 'a', 'b', 1, 2) }],
        escrito: [],
        hueco: [{ paso: 'va', x1: 25, y1: 0, x2: 75, y2: 100, desde: 0, hasta: 1, ...suelta }],
      },
      { tiempo: 2, alto: 1, pasos: [], escrito: [], hueco: [] },
    ]);
  });

  test('la que llega en el mismo instante es horizontal', () => {
    const [banda] = bandasDe(secuencia([intercambio('va', 'a', 'b', 1, 1)]), MEDIDAS);
    expect(banda?.escrito).toEqual([]);
    expect(banda?.hueco).toEqual([
      { paso: 'va', x1: 25, y1: 0, x2: 75, y2: 0, desde: 0, hasta: 1, ...suelta },
    ]);
  });

  test('dos del mismo instante no se pintan una encima de otra: cada una va debajo de su texto', () => {
    const [banda] = bandasDe(
      secuencia(
        [intercambio('va', 'a', 'b', 1, 1), intercambio('vuelve', 'b', 'a', 1, 1)],
        [actividad('busca', 'b', 1, 2)],
      ),
      MEDIDAS,
    );
    const alturas = (trozos: Banda['escrito'] = []) => trozos.map(({ paso, y1 }) => [paso, Math.round(y1)]);
    // Tres rótulos de alto 2: las flechas, a 2 y a 4, y la barra, desde la última.
    expect(banda?.pasos.map(({ dato }) => dato.id)).toEqual(['va', 'vuelve', 'busca']);
    expect(alturas(banda?.escrito)).toEqual([
      ['va', 33],
      ['vuelve', 67],
      ['busca', 67],
    ]);
    expect(alturas(banda?.hueco)).toEqual([['busca', 0]]);
  });

  test('quien espera después de mandar algo lleva su rótulo junto a la barra, debajo de la flecha', () => {
    const bandas = bandasDe(
      secuencia([intercambio('pide', 'a', 'b', 0, 1)], [actividad('espera', 'a', 0, 3)]),
      MEDIDAS,
    );
    expect(bandas.map(({ pasos }) => pasos.map(({ dato }) => dato.id))).toEqual([['pide'], ['espera'], []]);
    // La barra sí empieza en su momento, donde sale la flecha.
    expect(bandas[0]?.escrito).toEqual([]);
    expect(bandas[0]?.hueco.map(({ paso, y1 }) => [paso, y1])).toEqual([
      ['pide', 0],
      ['espera', 0],
    ]);
  });

  test('la que se pierde se queda a medio camino', () => {
    const [banda] = bandasDe(secuencia([intercambio('va', 'a', 'b', 1, null)]), MEDIDAS);
    expect(banda?.hueco).toEqual([
      { paso: 'va', x1: 25, y1: 0, x2: 50, y2: 100, desde: 0, hasta: 1, ...suelta },
    ]);
  });

  test('una barra va desde lo alto de su banda hasta lo alto de la última', () => {
    const bandas = bandasDe(
      secuencia([intercambio('va', 'a', 'b', 2, 3)], [actividad('hace', 'b', 1, 3)]),
      MEDIDAS,
    );
    const suya = (desde: number, hasta: number) => [
      { paso: 'hace', x1: 75, y1: 0, x2: 75, y2: 100, desde: desde / 6, hasta: hasta / 6, ...enBarra },
    ];
    expect(bandas.map(({ escrito }) => escrito)).toEqual([suya(0, 2), suya(3, 5), []]);
    expect(bandas.map(({ hueco }) => hueco.filter(({ paso }) => paso === 'hace'))).toEqual([
      suya(2, 3),
      suya(5, 6),
      [],
    ]);
  });

  test('una flecha sabe si sale de una barra o llega a otra', () => {
    const [banda] = bandasDe(
      secuencia(
        [intercambio('va', 'a', 'b', 1, 2)],
        [actividad('espera', 'a', 1, 3), actividad('hace', 'b', 2, 3)],
      ),
      MEDIDAS,
    );
    expect(banda?.hueco.find(({ paso }) => paso === 'va')).toMatchObject(enBarra);
    const [sola] = bandasDe(
      secuencia([intercambio('va', 'a', 'b', 2, 3)], [actividad('hace', 'a', 0, 1)]),
      MEDIDAS,
    ).filter(({ tiempo }) => tiempo === 2);
    expect(sola?.hueco.find(({ paso }) => paso === 'va')).toMatchObject(suelta);
  });

  test('una actividad de un instante ocupa su banda', () => {
    const [banda] = bandasDe(secuencia([], [actividad('hace', 'a', 1, 1)]), MEDIDAS);
    const columna = { paso: 'hace', x1: 25, y1: 0, x2: 25, y2: 100, ...enBarra };
    expect(banda?.escrito).toEqual([{ ...columna, desde: 0, hasta: 2 / 3 }]);
    expect(banda?.hueco).toEqual([{ ...columna, desde: 2 / 3, hasta: 1 }]);
  });
});

describe('alLadoDe', () => {
  const pasos = pasosDe(
    secuencia(
      [
        intercambio('pide', 'a', 'b', 0, 1),
        intercambio('da', 'b', 'a', 3, 4),
        intercambio('nada', 'a', 'b', 4, null),
      ],
      [
        { ...actividad('espera', 'a', 0, 4), espera: true },
        actividad('busca', 'b', 1, 3),
        actividad('usa', 'a', 4, 6),
      ],
    ),
  );
  const lados = (id: string) => {
    const paso = pasos.find(({ dato }) => dato.id === id);
    if (paso === undefined) throw new Error(`No hay ningún paso ${id}`);
    const { antes, despues, hastaQueLlega } = alLadoDe(pasos, paso);
    const nombres = (unos: readonly (typeof paso)[]) => unos.map(({ dato }) => dato.id).join(' ');
    return [nombres(antes), nombres(despues), hastaQueLlega?.dato.id ?? null];
  };

  test('lo que acaba donde empieza y lo que empieza donde acaba, en la misma línea', () => {
    expect(lados('pide')).toEqual(['', 'busca', null]);
    expect(lados('busca')).toEqual(['pide', 'da', null]);
    expect(lados('da')).toEqual(['busca', 'usa nada', null]);
    expect(lados('usa')).toEqual(['espera da', '', null]);
  });

  test('una espera dura hasta que llega algo, y lo que se pierde no acaba en nadie', () => {
    expect(lados('espera')).toEqual(['', 'usa nada', 'da']);
    expect(lados('nada')).toEqual(['espera da', '', null]);
  });

  test('ida y vuelta en el mismo momento: la vuelta va después', () => {
    const [ida, vuelta] = pasosDe(
      secuencia([intercambio('ida', 'a', 'b', 0, 0), intercambio('vuelta', 'b', 'a', 0, 0)]),
    );
    if (ida === undefined || vuelta === undefined) throw new Error('Faltan pasos');
    expect(alLadoDe([ida, vuelta], ida)).toEqual({ antes: [], despues: [vuelta], hastaQueLlega: null });
    expect(alLadoDe([ida, vuelta], vuelta)).toEqual({ antes: [ida], despues: [], hastaQueLlega: null });
  });
});

describe('sitioDelRotulo', () => {
  const barra = (x: number, y1 = 0, y2 = 100) => ({
    paso: 'barra',
    x1: x,
    y1,
    x2: x,
    y2,
    desde: 0,
    hasta: 1,
    ...suelta,
  });
  const dos = pasosDe(secuencia([intercambio('uno', 'a', 'b', 0, 0), intercambio('otro', 'a', 'b', 0, 0)]));
  const sitio = (escrito: Banda['escrito'], renglon: number, x: number, derecha: boolean) => {
    const { desde, hasta, barraAntes, barraDespues } = sitioDelRotulo(
      { pasos: dos, escrito },
      renglon,
      x,
      derecha,
    );
    return [desde, hasta, barraAntes, barraDespues];
  };

  test('sin barras, el ancho entero', () => {
    expect(sitio([], 0, 50, true)).toEqual([0, 100, false, false]);
    expect(sitio([{ ...barra(50), x2: 80 }], 0, 20, true)).toEqual([0, 100, false, false]);
  });

  test('llega hasta la primera barra de cada lado', () => {
    const barras = [barra(10), barra(30), barra(70), barra(90)];
    expect(sitio(barras, 0, 50, true)).toEqual([30, 70, true, true]);
    expect(sitio(barras, 0, 30, true)).toEqual([30, 70, true, true]);
    expect(sitio(barras, 0, 30, false)).toEqual([10, 30, true, true]);
  });

  test('las barras de otro renglón no estorban', () => {
    const barras = [barra(70, 0, 50), barra(30, 50, 100)];
    expect(sitio(barras, 0, 50, true)).toEqual([0, 70, false, true]);
    expect(sitio(barras, 1, 50, true)).toEqual([30, 100, true, false]);
  });
});

test('lo que se pierde se queda a mitad de camino entre dos líneas', () => {
  expect([0, 1, 2, 3, 4].map(dondeSePierde)).toEqual([0.5, 0.5, 0.75, 0.5, 0.625]);
});

describe('tramosDe', () => {
  const banda = (tiempo: number, partidas: number): Banda => ({
    tiempo,
    alto: 10,
    pasos: [],
    escrito: [],
    hueco: Array.from({ length: partidas }, () => ({
      paso: 'p',
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 0,
      desde: 0.5,
      hasta: 1,
      ...suelta,
    })),
  });
  const cortes = (bandas: readonly Banda[], pagina: number) =>
    tramosDe(bandas, pagina).map((tramo) => tramo.map(({ tiempo }) => tiempo));

  test('si cabe, va entera', () => {
    expect(cortes([banda(1, 0), banda(2, 1), banda(3, 0)], 30)).toEqual([[1, 2, 3]]);
  });

  test('si no, se corta por donde menos flechas queden a medias', () => {
    expect(cortes([banda(1, 0), banda(2, 2), banda(3, 0), banda(4, 1)], 30)).toEqual([
      [1, 2],
      [3, 4],
    ]);
  });

  test('si da igual dónde cortar, salen parecidos', () => {
    expect(
      cortes([banda(1, 0), banda(2, 0), banda(3, 0), banda(4, 0), banda(5, 0), banda(6, 0)], 50),
    ).toEqual([
      [1, 2, 3],
      [4, 5, 6],
    ]);
  });

  test('una banda más alta que la página va sola', () => {
    expect(cortes([banda(1, 0), banda(2, 0)], 5)).toEqual([[1], [2]]);
    expect(tramosDe([], 5)).toEqual([]);
  });
});
