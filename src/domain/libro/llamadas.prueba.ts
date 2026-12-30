import { describe, expect, it } from 'vitest';
import { camaraDeEstampa } from '../grabado/geometria.ts';
import type { Punto } from '../grabado/geometria.ts';
import type { Hoja, Solido, V3 } from '../montaje/montaje.ts';
import { anclasDe, bultosDe, colocar, duenoDe, llevados, miradaDe } from './llamadas.ts';
import type { Ancla, Bulto, Llamada, Pagina, Pedido, Proyector, Rectangulo, Suelto } from './llamadas.ts';

/** Se mira desde arriba, a diez puntos por unidad, y lo alto se ve además un poco más arriba. */
const proyector: Proyector = ([x, y, z]) => ({ x: x * 10, y: z * 10 - y, fondo: 100 - y });
const ojo: V3 = [0, 1000, 0];
const comun = { id: 'uno', pieza: 'chip', en: [0, 0, 0], material: 'resina' } as const;
const caja = { ...comun, forma: 'caja', mide: [4, 2, 6] } as const;

const redondo = (n: number): number => Math.round(n * 100) / 100 + 0;
const redondos = (numeros: readonly number[] | undefined): readonly number[] | undefined =>
  numeros?.map(redondo);
const cajasDe = (solidos: readonly Solido[], despiece = 0): readonly (readonly number[] | undefined)[] =>
  bultosDe(solidos, despiece, { ojo, proyector }).map((bulto) => redondos(bulto.caja));

describe('lo que ocupa cada pieza en la lámina', () => {
  it('una caja se apoya en su base y llega hasta arriba', () => {
    expect(bultosDe([caja], 0, { ojo, proyector })).toMatchObject([
      { quien: 'chip', pieza: 'chip', caja: [-20, -32, 20, 30] },
    ]);
    expect(cajasDe([{ ...caja, en: [1, 3, -2] }])).toEqual([[-10, -55, 30, 7]]);
    expect(bultosDe([{ ...caja, en: [1, 3, -2] }], 0, { ojo, proyector })[0]?.sitio).toEqual([
      [-1, -997, -5],
      [3, -995, 1],
    ]);
  });

  it('dice cuál de las iguales es, y no cuenta lo que no es de ninguna pieza', () => {
    const { pieza: _, ...suelta } = caja;
    const quienes = bultosDe([{ ...caja, ejemplar: '4' }, suelta], 0, { ojo, proyector }).map(
      ({ quien }) => quien,
    );
    expect(quienes).toEqual(['chip#4']);
  });

  it('las copias cuentan todas', () => {
    expect(cajasDe([{ ...caja, copias: { cuantas: [3, 1, 2], paso: [10, 5, 20] } }])).toEqual([
      [-20, -32, 220, 230],
    ]);
    expect(cajasDe([{ ...caja, copias: { cuantas: [1, 3, 1], paso: [10, 5, 20] } }])).toEqual([
      [-20, -42, 20, 30],
    ]);
  });

  it('las copias de algo girado giran cada una en su sitio, y la fila no gira con ellas', () => {
    const copias = { cuantas: [1, 1, 3], paso: [0, 0, 20] } as const;
    // Tumbada hacia atrás, cada una ocupa de −3 a 3 de alto y de 0 a 2 de fondo.
    const [una] = cajasDe([{ ...caja, giro: [90, 0, 0] }]);
    expect(una).toEqual([-20, -3, 20, 23]);
    expect(cajasDe([{ ...caja, giro: [90, 0, 0], copias }])).toEqual([[-20, -3, 20, 423]]);
  });

  it('gira sobre el centro de su base', () => {
    expect(cajasDe([{ ...caja, giro: [0, 90, 0] }])).toEqual([[-30, -22, 30, 20]]);
  });

  it('se aparta cuando le toca su turno', () => {
    const dos: readonly Solido[] = [
      { ...caja, aparte: [10, 0, 0] },
      { ...caja, aparte: [0, 0, 10], turno: 1 },
    ];
    expect(cajasDe(dos, 0)).toEqual([
      [-20, -32, 20, 30],
      [-20, -32, 20, 30],
    ]);
    expect(cajasDe(dos, 0.5)).toEqual([
      [80, -32, 120, 30],
      [-20, -32, 20, 30],
    ]);
    expect(cajasDe(dos, 1)).toEqual([
      [80, -32, 120, 30],
      [-20, 68, 20, 130],
    ]);
  });

  it('un hilo ocupa de una punta a la otra, con su arco', () => {
    const hilo = { ...comun, forma: 'hilo', radio: 0.1 } as const;
    expect(cajasDe([{ ...hilo, en: [1, 0, 1], hasta: [5, 2, -3] }])).toEqual([[10, -32, 50, 10]]);
    expect(cajasDe([{ ...hilo, en: [5, 0, -3], hasta: [1, 2, 1], arco: 4 }])).toEqual([[10, -30, 50, 8]]);
    expect(cajasDe([{ ...hilo, en: [0, 5, 0], hasta: [1, 1, 1] }])).toEqual([[0, -5, 10, 9]]);
  });

  it('un papel ocupa su contorno, con su grosor', () => {
    const contorno: Hoja['contorno'] = [
      [-2, -1],
      [-2, 1],
      [3, 1],
      [3, -1],
    ];
    const hoja = { ...comun, forma: 'hoja', hoja: { contorno } } as const;
    expect(cajasDe([hoja])).toEqual([[-20, -10, 30, 10]]);
    expect(cajasDe([{ ...hoja, grosor: 5 }])).toEqual([[-20, -15, 30, 10]]);
  });

  it('un papel plegado, lo que ocupa después de doblarlo, y se gira y se copia una vez', () => {
    const contorno: Hoja['contorno'] = [
      [-4, -1],
      [-4, 1],
      [4, 1],
      [4, -1],
    ];
    const pliegues: Hoja['pliegues'] = [{ de: [0, -1], a: [0, 1], grados: 90 }];
    const hoja = { ...comun, forma: 'hoja', grosor: 0.1 } as const;
    const [[x0 = 0, , x1 = 0] = []] = cajasDe([{ ...hoja, hoja: { contorno, pliegues } }]);
    const [[lisa0 = 0, , lisa1 = 0] = []] = cajasDe([{ ...hoja, hoja: { contorno } }]);
    expect(lisa1 - lisa0).toBe(80);
    expect(x1 - x0).toBeGreaterThan(38);
    expect(x1 - x0).toBeLessThan(43);
    const copias = { cuantas: [2, 1, 1], paso: [20, 0, 0] } as const;
    const [[c0 = 0, , c1 = 0] = []] = cajasDe([{ ...hoja, copias, hoja: { contorno, pliegues } }]);
    expect(c1 - c0).toBeCloseTo(x1 - x0 + 200, 6);
    const [[, g0 = 0, , g1 = 0] = []] = cajasDe([
      { ...hoja, giro: [0, 90, 0], hoja: { contorno, pliegues } },
    ]);
    expect(g1 - g0).toBeGreaterThan(38);
    expect(g1 - g0).toBeLessThan(50);
  });

  it('ni una nube ni lo que llega hasta detrás del ojo ocupan nada', () => {
    const nube: Solido = { ...comun, forma: 'nube', puntos: new Float32Array([1, 1, 1, 1]), diametro: 1 };
    const alta: Solido = { ...caja, mide: [1, 100, 1] };
    expect(cajasDe([nube, alta, { ...caja, mide: [2, 99, 2] }])).toEqual([[-10, -109, 10, 10]]);
  });

  it('con la cámara de una estampa cae en sus puntos', () => {
    const camara = camaraDeEstampa({ mira: [3, 0, 2], distancia: 100, grados: 20, altura: 40 }, 800, 400);
    const { x, y, fondo } = miradaDe(camara).proyector([3, 0, 2]);
    expect([x, y, fondo].map(redondo)).toEqual([400, 200, 100]);
  });
});

describe('a qué puntos de una pieza puede llegar su línea', () => {
  const anclas = (solidos: readonly Solido[], despiece = 0): readonly Ancla[] =>
    anclasDe('chip', solidos, despiece, { ojo, proyector });
  const sitios = (solidos: readonly Solido[], despiece = 0): readonly (readonly number[] | undefined)[] =>
    anclas(solidos, despiece).map(({ en }) => redondos(en));
  const tapa: Solido = { ...comun, id: 'tapa', pieza: 'tapa', forma: 'caja', en: [0, 4, 0], mide: [1, 1, 1] };
  /** Los que se miran en una cara que se ve entera. */
  const TODOS = 11;

  it('a los de su cara de arriba, del centro hacia fuera', () => {
    expect(sitios([caja])).toEqual([
      [0, -2],
      [-8.8, -2],
      [8.8, -2],
      [0, -20],
      [0, 16],
      [-16, -2],
      [16, -2],
      [-15.2, 20.8],
      [15.2, 20.8],
      [-15.2, -24.8],
      [15.2, -24.8],
    ]);
    const cuanto = anclas([caja]).map(({ peor = 0 }) => redondo(peor));
    expect(cuanto).toEqual(Array.from({ length: TODOS }, (_, i) => redondo(i / 20)));
  });

  it('en una cara escrita, además, a la mitad de cada margen y a las esquinas', () => {
    // Un letrero en código de cuatro letras a cuerpo 1: ocupa de -0,86 a 0,86 y, sin rabos, de -0,36 a 0,30.
    const escrita: Solido = {
      ...caja,
      impresos: [{ texto: '0100', en: [0, 0], cuerpo: 1, letra: 'codigo' }],
    };
    const margenes = anclas([escrita]).slice(TODOS);
    const [izquierda, derecha, arriba, abajo] = [-1.43, 1.43, -1.678, 1.652];
    expect(
      margenes.map(({ lugar }) => [lugar?.[0], lugar?.[2]].map((n = 0) => Number(n.toFixed(2)))),
    ).toEqual(
      [
        [0, abajo],
        [0, arriba],
        [izquierda, -0.03],
        [derecha, -0.03],
        [izquierda, abajo],
        [izquierda, arriba],
        [derecha, abajo],
        [derecha, arriba],
      ].map((par) => par.map((n) => Number(n.toFixed(2)))),
    );
    expect(margenes.every(({ peor = 0 }) => peor < 1)).toBe(true);
    // Si lo escrito llega de lado a lado, por ahí no hay margen. Y de muchas copias no se sabe en cuál se está.
    const deLadoALado: Solido = {
      ...caja,
      impresos: [{ texto: '0100', en: [0, 0], cuerpo: 3, letra: 'codigo' }],
    };
    expect(anclas([deLadoALado]).slice(TODOS)).toHaveLength(2);
    const copias = { cuantas: [2, 1, 1], paso: [10, 0, 0] } as const;
    expect(anclas([{ ...escrita, copias }])).toHaveLength(TODOS);
    const enBlanco: Solido = { ...caja, impresos: [{ texto: ' ', en: [0, 0], cuerpo: 1 }] };
    expect(anclas([enBlanco])).toHaveLength(TODOS);
  });

  it('de algo redondo, a los que quedan dentro de su círculo', () => {
    const redonda: Solido = { ...caja, forma: 'cilindro', mide: [4, 2, 4] };
    const lejos = anclas([redonda]).map(({ lugar }) => Math.hypot(lugar?.[0] ?? 9, lugar?.[2] ?? 9));
    expect(Math.max(...lejos)).toBeLessThan(2);
    expect(lejos).toHaveLength(TODOS - 4);
    // De una fila de ellas se va al centro de una, que está dentro siempre.
    const fila: Solido = { ...redonda, copias: { cuantas: [3, 1, 3], paso: [10, 0, 10] } };
    expect(anclas([fila])).toHaveLength(TODOS);
  });

  it('no a los que tapa otra, aunque esté girada o se haya apartado hasta ahí', () => {
    expect(sitios([caja, tapa])).not.toContainEqual([0, -2]);
    expect(sitios([caja, tapa])).toHaveLength(TODOS - 1);
    // Un listón cruzado: girado tapa los de los lados y, sin girar, los de arriba y abajo.
    const liston: Solido = { ...tapa, forma: 'caja', mide: [1, 1, 40] };
    expect(sitios([caja, liston])).toHaveLength(TODOS - 3);
    expect(sitios([caja, liston])).toContainEqual([-8.8, -2]);
    expect(sitios([caja, { ...liston, giro: [0, 90, 0] }])).not.toContainEqual([-8.8, -2]);
    expect(sitios([caja, { ...liston, giro: [0, 90, 0] }])).toContainEqual([0, 16]);
    const aparte: Solido = { ...tapa, en: [30, 4, 0], aparte: [-30, 0, 0] };
    expect(sitios([caja, aparte], 0)).toHaveLength(TODOS);
    expect(sitios([caja, aparte], 1)).toHaveLength(TODOS - 1);
  });

  it('lo que está debajo no la tapa, y lo que la toca por un lado, tampoco', () => {
    expect(sitios([caja, { ...tapa, en: [0, -3, 0], mide: [50, 1, 50] }])).toHaveLength(TODOS);
    expect(sitios([caja, { ...tapa, en: [27, 0, 0], mide: [50, 9, 50] }])).toHaveLength(TODOS);
  });

  it('ni el vidrio ni un hilo la tapan', () => {
    const encima = { ...tapa, forma: 'caja', mide: [50, 1, 60] } as const;
    expect(sitios([caja, encima])).toEqual([]);
    expect(sitios([caja, { ...encima, material: 'vidrio' }])).toHaveLength(TODOS);
    expect(sitios([caja, { ...tapa, forma: 'hilo', hasta: [0, 9, 0], radio: 2 }])).toHaveLength(TODOS);
  });

  it('si está casi tapada, a la rendija que quede de su cara de arriba', () => {
    const encima = { ...tapa, forma: 'caja', mide: [50, 1, 80] } as const;
    const enLaRendija = anclas([caja, { ...encima, en: [-25.7, 4, 0] }, { ...encima, en: [24.5, 4, 0] }]);
    expect(enLaRendija.map(({ lugar }) => redondos(lugar)?.slice(0, 2))).toEqual(
      Array.from({ length: 7 }, () => [-0.6, 2]),
    );
    // Peor que cualquiera de las que se ven a la primera.
    expect(Math.min(...enLaRendija.map(({ peor = 0 }) => peor))).toBeGreaterThanOrEqual(0.5);
  });

  it('y si tiene algo encima que la cubre entera, a la cara del lado desde el que se mira', () => {
    const [encima, giro] = [
      { ...tapa, forma: 'caja', en: [0, 2, 0], mide: [6, 1, 8] } as const,
      [0, 90, 0] as const,
    ];
    const desde = (visto: V3, ...solidos: readonly Solido[]): readonly (readonly number[] | undefined)[] =>
      anclasDe('chip', solidos, 0, { ojo: visto, proyector }).map(({ lugar }) => redondos(lugar));
    const deLado = desde([100, 50, 0], caja, encima);
    expect(deLado).toHaveLength(14);
    expect(deLado[0]).toEqual([2, 1, 0]);
    expect(deLado.every((lugar) => lugar?.[0] === 2)).toBe(true);
    expect(desde([-100, 50, 0], caja, encima)[0]).toEqual([-2, 1, 0]);
    expect(desde([0, 50, 100], caja, encima)[0]).toEqual([0, 1, 3]);
    // Girada, el lado que da al ojo es otro: el de los extremos.
    expect(desde([100, 50, 0], { ...caja, giro }, encima)[0]).toEqual([3, 1, 0]);
    const copias = { cuantas: [2, 1, 1], paso: [1, 0, 0] } as const;
    expect(desde([100, 50, 0], { ...caja, copias }, { ...encima, mide: [60, 1, 60] })).toEqual([]);
  });

  it('al canto de una hoja metida entre otras, no: si no llega a medio punto, ni se dibuja', () => {
    // De perfil, a diez puntos por unidad también lo alto.
    const dePerfil: Proyector = ([, y, z]) => ({ x: z * 10, y: -y * 10, fondo: 100 });
    const desde = (alto: number): readonly Ancla[] => {
      const encima: Solido = { ...tapa, forma: 'caja', en: [0, alto, 0], mide: [4, 1, 8] };
      return anclasDe('chip', [{ ...caja, mide: [4, alto, 6] }, encima], 0, {
        ojo: [100, 50, 0],
        proyector: dePerfil,
      });
    };
    expect(desde(0.051)).toHaveLength(21);
    expect(desde(0.049)).toEqual([]);
  });

  it('si ninguno de los que se ven a la primera sirve, a los que se encuentran mirando más de cerca', () => {
    const aLaIzquierdaDe = (borde: number): readonly number[] =>
      anclasDe('chip', [caja], 0, { ojo, proyector }, ([x]) => x < borde).map(({ en: [x] }) => redondo(x));
    // De los de siempre, el que está más a la izquierda es el -16.
    expect(aLaIzquierdaDe(-15)).toEqual(sitios([caja]).map((en) => en?.[0]));
    expect(aLaIzquierdaDe(-17).slice(0, TODOS)).toEqual(sitios([caja]).map((en) => en?.[0]));
    expect(aLaIzquierdaDe(-17).slice(TODOS)).toContain(-18);
  });

  it('si hay copias, al centro de una de ellas', () => {
    const copias = { cuantas: [3, 1, 1], paso: [10, 0, 0] } as const;
    const equis = new Set(sitios([{ ...caja, copias }]).map((en) => en?.[0]));
    expect([...equis].toSorted((a = 0, b = 0) => a - b)).toEqual([0, 100, 200]);
    const alReves = { cuantas: [1, 1, 2], paso: [1, 0, -10] } as const;
    const ces = new Set(sitios([{ ...caja, copias: alReves }]).map((en) => en?.[1]));
    expect([...ces].toSorted((a = 0, b = 0) => a - b)).toEqual([-102, -2]);
  });

  it('en un papel, ni a sus huecos ni a lo que queda fuera de su contorno', () => {
    const contorno: Hoja['contorno'] = [
      [-10, -10],
      [-10, 10],
      [10, 10],
    ];
    const hueco: Hoja['contorno'] = [
      [-6, -1],
      [-6, 1],
      [-3, 1],
      [-3, -1],
    ];
    const papel = { ...comun, forma: 'hoja' } as const;
    const enTriangulo = sitios([{ ...papel, hoja: { contorno } }]);
    expect(enTriangulo).toContainEqual([-44, 0]);
    expect(enTriangulo).not.toContainEqual([44, 0]);
    expect(sitios([{ ...papel, hoja: { contorno, huecos: [hueco] } }])).not.toContainEqual([-44, 0]);
  });

  it('lo menudo de una pieza no la representa, y entre dos se prefiere la mayor', () => {
    const letra: Solido = { ...caja, id: 'letra', en: [20, 0, 0], mide: [1, 0, 1] };
    const media: Solido = { ...caja, id: 'media', en: [20, 0, 0], mide: [2, 2, 6] };
    expect(sitios([letra, caja])).toHaveLength(TODOS);
    const deLas = anclas([media, caja]);
    expect(deLas).toHaveLength(2 * TODOS);
    expect(deLas[0]?.peor).toBeGreaterThan(0.2);
    expect(deLas[TODOS]?.peor).toBe(0);
  });

  it('de muchas iguales se miran doce, repartidas', () => {
    const muchas = Array.from({ length: 36 }, (_, i): Solido => ({
      ...caja,
      id: `chip-${i}`,
      ejemplar: String(i),
      en: [i * 10, 0, 0],
    }));
    const quienes = [...new Set(anclas(muchas).map(({ quien }) => quien))];
    expect(quienes).toEqual([0, 3, 6, 9, 12, 15, 18, 21, 24, 27, 30, 33].map((i) => `chip#${i}`));
    expect(new Set(anclas(muchas.slice(0, 5)).map(({ quien }) => quien)).size).toBe(5);
  });

  it('de una pieza que no se dibuja, a ninguno', () => {
    expect(anclasDe('fila', [caja], 0, { ojo, proyector })).toEqual([]);
  });
});

const rectangulo = (quien: string, [x0, y0, x1, y1]: Rectangulo): Bulto => ({
  quien,
  pieza: quien.split('#')[0] ?? quien,
  contorno: [
    [x0, y0],
    [x1, y0],
    [x1, y1],
    [x0, y1],
  ],
  caja: [x0, y0, x1, y1],
});
const pagina: Pagina = { ancho: 400, alto: 400, borde: 5 };
const conPliegue: Pagina = { ...pagina, pliegue: 20 };
const pedir = (en: Punto, extra: Partial<Pedido> = {}): Pedido => ({
  pieza: 'chip',
  ancho: 40,
  alto: 10,
  anclas: [{ quien: extra.pieza ?? 'chip', en }],
  ...extra,
});
const chip = rectangulo('chip', [197, 197, 203, 203]);
/** Hacia dónde sale la línea, en grados y con el cero a la derecha; hacia arriba son 270. */
const enGrados = (llamada: Llamada | undefined): number | null =>
  llamada === undefined ? null : redondo((llamada.rumbo.angulo * 180) / Math.PI);
const rumboA = (grados: number, lejos: number) => ({ angulo: (grados / 15 / 24) * 2 * Math.PI, lejos });

describe('dónde se escribe un nombre', () => {
  it('sin nada que estorbe, encima, centrado y cerca', () => {
    const [llamada] = colocar([pedir([200, 200])], [chip], pagina);
    expect(enGrados(llamada)).toBe(270);
    expect(llamada).toMatchObject({ pieza: 'chip', desde: [200, 200], pisa: 0, tapa: 0 });
    expect(redondos(llamada?.hasta)).toEqual([200, 177]);
    expect(redondos(llamada?.caja)).toEqual([180, 167, 220, 177]);
  });

  it('debajo, si encima hay otra pieza', () => {
    const [llamada] = colocar([pedir([200, 200])], [chip, rectangulo('pared', [0, 150, 400, 190])], pagina);
    expect(enGrados(llamada)).toBe(90);
    expect(redondos(llamada?.caja)).toEqual([180, 223, 220, 233]);
  });

  it('a un lado, si no hay más sitio, y entonces empieza o acaba donde llega la línea', () => {
    const paredes = [rectangulo('techo', [0, 0, 400, 190]), rectangulo('suelo', [0, 210, 400, 400])];
    const [derecha] = colocar([pedir([200, 200])], [chip, ...paredes], pagina);
    expect(derecha).toMatchObject({ pisa: 0, tapa: 0 });
    expect(enGrados(derecha)).toBe(0);
    expect(redondos(derecha?.caja)).toEqual([223, 195, 263, 205]);
    const tope = rectangulo('tope', [215, 190, 400, 210]);
    const [izquierda] = colocar([pedir([200, 200])], [chip, ...paredes, tope], pagina);
    expect(enGrados(izquierda)).toBe(180);
    expect(redondos(izquierda?.caja)).toEqual([137, 195, 177, 205]);
  });

  it('no roza otra pieza si puede apartarse un poco', () => {
    const cerca = rectangulo('vecina', [202, 180, 240, 190]);
    const [llamada] = colocar([pedir([200, 200])], [chip, cerca], pagina);
    expect(enGrados(llamada)).toBe(255);
    const lejos = rectangulo('vecina', [204, 180, 240, 190]);
    expect(enGrados(colocar([pedir([200, 200])], [chip, lejos], pagina)[0])).toBe(270);
  });

  it('puede cruzar aquello sobre lo que está, pero no escribirse encima', () => {
    const placa = rectangulo('placa', [150, 150, 250, 250]);
    const [llamada] = colocar([pedir([200, 200])], [placa, chip], pagina);
    expect(llamada).toMatchObject({ pisa: 0, tapa: 0, rumbo: { lejos: 6 } });
    expect(enGrados(llamada)).toBe(270);
  });

  it('tampoco cruza lo que tiene encima, aunque no haya salido de la suya', () => {
    // El ojo está arriba, en el cero. La mesa es ancha y la taza cae entre el punto y el borde de la mesa.
    const mesa: Bulto = {
      ...rectangulo('mesa', [100, 100, 300, 300]),
      sitio: [
        [-10, -101, -10],
        [10, -100, 10],
      ],
    };
    const tazaEn = (abajo: number, arriba: number): Bulto => ({
      ...rectangulo('taza', [190, 150, 210, 190]),
      sitio: [
        [-1, abajo, -5],
        [1, arriba, -1],
      ],
    });
    const angulo = (taza: Bulto): number | null => {
      const [llamada] = colocar([pedir([200, 200], { pieza: 'mesa' })], [mesa, taza], pagina);
      expect(llamada).toMatchObject({ pisa: 0, tapa: 0 });
      return enGrados(llamada);
    };
    expect(angulo(tazaEn(-100, -95))).not.toBe(270);
    expect(angulo(tazaEn(-105, -101))).toBe(270);
    // Si se atraviesan no se sabe cuál tapa a cuál, y no se cuenta.
    expect(angulo(tazaEn(-105, -95))).toBe(270);
  });

  it('delante y detrás valen por cualquier lado', () => {
    const suya = (sitio: NonNullable<Bulto['sitio']>): Bulto => ({
      ...rectangulo('mesa', [100, 100, 300, 300]),
      sitio,
    });
    const otra = (sitio: NonNullable<Bulto['sitio']>): Bulto => ({
      ...rectangulo('taza', [190, 150, 210, 190]),
      sitio,
    });
    const arriba = (a: Bulto, b: Bulto): boolean =>
      enGrados(colocar([pedir([200, 200], { pieza: 'mesa' })], [a, b], pagina)[0]) === 270;
    for (const k of [0, 1, 2]) {
      for (const lado of [1, -1]) {
        // Entre 5 y 6 desde el ojo, o entre 6 y 7: la segunda queda detrás.
        const entre = (a: number, b: number): readonly [V3, V3] => {
          const [x, y] = [Math.min(a * lado, b * lado), Math.max(a * lado, b * lado)];
          const enEje = (n: number, resto: number): V3 => [
            k === 0 ? n : resto,
            k === 1 ? n : resto,
            k === 2 ? n : resto,
          ];
          return [enEje(x, -9), enEje(y, 9)];
        };
        expect(arriba(suya(entre(6, 7)), otra(entre(5, 6)))).toBe(false);
        expect(arriba(suya(entre(5, 6)), otra(entre(6, 7)))).toBe(true);
      }
    }
  });

  it('antes tapa que pisa, y dice cuántas pisa y cuántas tapa', () => {
    const cerco = (a: number, b: number): readonly Bulto[] =>
      (
        [
          [200 - b, 200 - b, 200 + b, 200 - a],
          [200 - b, 200 + a, 200 + b, 200 + b],
          [200 - b, 200 - b, 200 - a, 200 + b],
          [200 + a, 200 - b, 200 + b, 200 + b],
        ] as const
      ).map((lado) => rectangulo('muro', lado));
    const [tapando] = colocar([pedir([200, 200])], [chip, ...cerco(12, 16)], pagina);
    expect(tapando).toMatchObject({ pisa: 0, tapa: 1 });
    const [pisando] = colocar([pedir([200, 200])], [chip, ...cerco(5, 16)], pagina);
    expect(pisando).toMatchObject({ pisa: 1, tapa: 0 });
    expect(redondos(pisando?.caja)).toEqual([180, 167, 220, 177]);
  });

  it('taparse a sí misma cuenta por tres', () => {
    const todo: Rectangulo = [0, 0, 400, 400];
    expect(colocar([pedir([200, 200])], [rectangulo('chip', todo)], pagina)[0]?.tapa).toBe(3);
    expect(colocar([pedir([200, 200])], [chip, rectangulo('placa', todo)], pagina)[0]?.tapa).toBe(1);
  });

  it('en su lado del pliegue, y entero', () => {
    const [izquierda] = colocar([pedir([190, 200])], [], conPliegue);
    expect(enGrados(izquierda)).toBe(225);
    expect(izquierda?.caja[2]).toBeLessThanOrEqual(180);
    const [derecha] = colocar([pedir([210, 200])], [], conPliegue);
    expect(enGrados(derecha)).toBe(315);
    expect(derecha?.caja[0]).toBeGreaterThanOrEqual(220);
    expect(enGrados(colocar([pedir([190, 200])], [], pagina)[0])).toBe(270);
  });

  it('dentro de la página, dejando libre el borde', () => {
    const esquinas: readonly Punto[] = [
      [8, 8],
      [392, 8],
      [8, 392],
      [392, 392],
    ];
    for (const en of esquinas) {
      const [llamada] = colocar([pedir(en)], [], pagina);
      const [x0, y0, x1, y1] = llamada?.caja ?? [0, 0, 0, 0];
      expect(x0 >= 5 && y0 >= 5 && x1 <= 395 && y1 <= 395).toBe(true);
    }
  });

  it('si no cabe de ninguna manera, no se escribe', () => {
    expect(colocar([pedir([20, 20])], [], { ancho: 40, alto: 400, borde: 1 })).toEqual([]);
    expect(colocar([pedir([20, 20], { anclas: [] })], [], pagina)).toEqual([]);
    expect(colocar([], [], pagina)).toEqual([]);
  });

  it('donde ya estaba, si sigue valiendo', () => {
    const rumbo = rumboA(0, 6);
    const otra = (bultos: readonly Bulto[]) =>
      colocar([pedir([200, 200], { rumbo })], bultos, pagina)[0]?.rumbo;
    expect(otra([chip])).toEqual(rumbo);
    expect(otra([chip, rectangulo('en medio', [230, 190, 240, 210])])).not.toEqual(rumbo);
    expect(otra([chip, rectangulo('debajo', [270, 190, 280, 210])])).not.toEqual(rumbo);
  });

  it('y si nada es perfecto, solo se cambia por algo bastante mejor', () => {
    const fondo = rectangulo('placa', [0, 0, 400, 400]);
    const desde = (rumbo: NonNullable<Pedido['rumbo']>) =>
      enGrados(colocar([pedir([200, 200], { rumbo })], [chip, fondo], pagina)[0]);
    expect(desde(rumboA(90, 2.3))).toBe(90);
    expect(desde(rumboA(90, 6))).toBe(270);
  });
});

describe('la línea no tacha lo que hay escrito', () => {
  const texto = (caja: Rectangulo): Suelto => {
    const { contorno } = rectangulo('texto', caja);
    return { contorno, caja };
  };
  const conLetras = (letras: readonly Rectangulo[], pedido = pedir([200, 200]), bultos = [chip]) =>
    colocar([pedido], bultos, pagina, [], letras.map(texto))[0];

  it('sale por el lado en el que no hay letra', () => {
    expect(enGrados(conLetras([]))).toBe(270);
    const llamada = conLetras([[150, 180, 250, 190]]);
    expect(enGrados(llamada)).toBe(90);
    expect(llamada).toMatchObject({ pisa: 0, tapa: 0, tacha: 0 });
  });

  it('o de otro punto de la misma pieza', () => {
    const cerco: readonly Rectangulo[] = [
      [150, 150, 250, 190],
      [150, 210, 250, 250],
      [150, 150, 190, 250],
      [210, 150, 250, 250],
    ];
    const enMedio: Ancla = { quien: 'chip', en: [200, 200] };
    const enLaEsquina: Ancla = { quien: 'chip', en: [300, 200], peor: 0.9 };
    const llamada = conLetras(cerco, pedir([0, 0], { anclas: [enMedio, enLaEsquina] }));
    expect(llamada?.desde).toEqual([300, 200]);
    expect(llamada?.tacha).toBe(0);
  });

  it('o más larga, si así pasa por un hueco', () => {
    // Una placa escrita por los dos lados y por arriba. Encima no cabe el nombre, y se sale por la calle de en medio.
    const placa = rectangulo('placa', [130, 150, 270, 262]);
    const escrito: readonly Rectangulo[] = [
      [132, 152, 268, 190],
      [132, 196, 192, 260],
      [208, 196, 268, 260],
    ];
    const llamada = conLetras(escrito, pedir([200, 200], { pieza: 'placa' }), [placa]);
    expect(enGrados(llamada)).toBe(90);
    expect(llamada?.rumbo.lejos).toBeGreaterThan(6);
    expect(llamada).toMatchObject({ pisa: 0, tapa: 0, tacha: 0 });
  });

  it('el borde blanco que lleva también borra', () => {
    expect(enGrados(conLetras([[202, 180, 260, 190]]))).not.toBe(270);
    expect(enGrados(conLetras([[204, 180, 260, 190]]))).toBe(270);
  });

  it('si no hay manera, tacha lo menos que puede y dice cuánto', () => {
    const anillo = (a: number, b: number): readonly Rectangulo[] => [
      [200 - b, 200 - b, 200 + b, 200 - a],
      [200 - b, 200 + a, 200 + b, 200 + b],
      [200 - b, 200 - a, 200 - a, 200 + a],
      [200 + a, 200 - a, 200 + b, 200 + a],
    ];
    expect(conLetras(anillo(5, 8))).toMatchObject({ pisa: 0, tapa: 0, tacha: 1 });
    // Con otro anillo que solo se abre por la derecha, por ahí tacha uno y por los demás lados, dos.
    const llamada = conLetras([...anillo(5, 8), ...anillo(10, 14).slice(0, 3)]);
    expect(llamada?.tacha).toBe(1);
    expect([345, 0, 15]).toContain(enGrados(llamada));
  });

  it('y antes pisa otra pieza, o la tapa con el nombre, que tachar un letrero', () => {
    const muros = [
      rectangulo('muro', [150, 205, 250, 300]),
      rectangulo('muro', [100, 150, 190, 300]),
      rectangulo('muro', [210, 150, 300, 300]),
    ];
    const llamada = conLetras([[191, 180, 209, 190]], pedir([200, 200]), [chip, ...muros]);
    // Por arriba solo estorba el letrero, y por los demás lados, un muro.
    expect(enGrados(llamada)).not.toBe(270);
    expect(llamada?.tacha).toBe(0);
    expect((llamada?.pisa ?? 0) + (llamada?.tapa ?? 0)).toBe(1);
  });

  it('donde ya estaba, solo si ahí no tacha nada', () => {
    const rumbo = rumboA(0, 6);
    const pedido = pedir([200, 200], { rumbo });
    expect(conLetras([], pedido)?.rumbo).toEqual(rumbo);
    expect(conLetras([[220, 190, 240, 210]], pedido)?.tacha).toBe(0);
  });

  it('el que se queda sin salida limpia porque otro se la ha quitado pasa delante', () => {
    // Las dos quieren salir por el mismo hueco, y la primera tiene además otro.
    const techo: readonly Rectangulo[] = [
      [0, 150, 180, 190],
      [220, 150, 400, 190],
    ];
    const suelo: Rectangulo = [205, 210, 400, 250];
    const llamadas = colocar(
      [
        pedir([190, 200], { pieza: 'primera', ancho: 60 }),
        pedir([210, 200], { pieza: 'segunda', ancho: 60 }),
      ],
      [],
      pagina,
      [],
      [...techo, suelo].map(texto),
    );
    expect(llamadas.map(({ tacha }) => tacha)).toEqual([0, 0]);
  });
});

describe('de qué punto sale la línea', () => {
  const dos = (a: Ancla, b: Ancla, bultos: readonly Bulto[] = []) =>
    colocar([pedir([0, 0], { anclas: [a, b] })], bultos, pagina)[0]?.desde;

  it('del mejor', () => {
    const [malo, bueno]: readonly [Ancla, Ancla] = [
      { quien: 'chip', en: [100, 200], peor: 1 },
      { quien: 'chip', en: [300, 200] },
    ];
    expect(dos(malo, bueno)).toEqual([300, 200]);
    expect(dos({ ...malo, peor: 0 }, { ...bueno, peor: 1 })).toEqual([100, 200]);
  });

  it('del que no está pegado a otra pieza', () => {
    const pegado: Ancla = { quien: 'chip', en: [100, 200] };
    const libre: Ancla = { quien: 'chip', en: [300, 200], peor: 0.1 };
    expect(dos(pegado, libre)).toEqual([100, 200]);
    expect(dos(pegado, libre, [rectangulo('vecina', [90, 203, 110, 260])])).toEqual([300, 200]);
    expect(dos(pegado, libre, [rectangulo('vecina', [90, 215, 110, 260])])).toEqual([100, 200]);
    // Lo que tiene debajo no está al lado, y otra parte de la misma pieza tampoco.
    expect(dos(pegado, libre, [rectangulo('chip', [90, 203, 110, 260])])).toEqual([100, 200]);
  });

  it('de otro, si a ese ya llega la línea de otro nombre', () => {
    const [, segunda] = colocar(
      [
        pedir([100, 200], { pieza: 'placa' }),
        pedir([0, 0], {
          anclas: [
            { quien: 'chip', en: [110, 200] },
            { quien: 'chip', en: [300, 200], peor: 0.1 },
          ],
        }),
      ],
      [],
      pagina,
    );
    expect(segunda?.desde).toEqual([300, 200]);
  });
});

describe('varios nombres a la vez', () => {
  it('no se pisan entre ellos ni cruzan sus líneas', () => {
    const pedidos = [195, 200, 205].map((x, i) => pedir([x, 200], { pieza: `pieza-${i}` }));
    const llamadas = colocar(pedidos, [], pagina);
    expect(llamadas.map((llamada) => [llamada.pieza, enGrados(llamada), llamada.rumbo.lejos]))
      .toMatchInlineSnapshot(`
      [
        [
          "pieza-0",
          270,
          2.3,
        ],
        [
          "pieza-1",
          330,
          2.3,
        ],
        [
          "pieza-2",
          90,
          2.3,
        ],
      ]
    `);
    for (const [i, { caja: a }] of llamadas.entries()) {
      for (const { caja: b } of llamadas.slice(i + 1)) {
        const [enX, enY] = [
          Math.max(a[0], b[0]) - Math.min(a[2], b[2]),
          Math.max(a[1], b[1]) - Math.min(a[3], b[3]),
        ];
        expect(Math.max(enX, enY)).toBeGreaterThanOrEqual(3.5 - 1e-9);
      }
    }
  });

  it('el que se queda sin sitio pasa delante', () => {
    // El segundo solo cabe encima de los dos, y el primero, que puede ir debajo, se le adelanta.
    const estrecha: Pagina = { ancho: 60, alto: 90, borde: 0 };
    const techo = rectangulo('techo', [0, 0, 60, 12]);
    const suelo = rectangulo('suelo', [31, 56, 60, 90]);
    const pedidos = [
      pedir([15, 50], { pieza: 'primera', ancho: 28 }),
      pedir([45, 50], { pieza: 'segunda', ancho: 56 }),
    ];
    const llamadas = colocar(pedidos, [techo, suelo], estrecha);
    expect(llamadas.map(({ pieza }) => pieza).toSorted()).toEqual(['primera', 'segunda']);
    expect(llamadas.map(({ pisa, tapa }) => pisa + tapa)).toEqual([0, 0]);
  });

  /** Una placa con un poco de todo encima, como en una lámina de verdad. */
  const solidos: readonly Solido[] = [
    { ...comun, id: 'placa', pieza: 'placa', forma: 'caja', en: [0, -1, 0], mide: [60, 1, 24] },
    ...[-20, -8, 8, 20].map((x, i): Solido => ({
      ...comun,
      id: `chip-${i}`,
      ejemplar: String(i),
      forma: 'caja',
      en: [x, 0, -3],
      mide: [8, 2, 9],
      aparte: [0, 12, 0],
    })),
    { ...comun, id: 'ficha', pieza: 'ficha', forma: 'cilindro', en: [0, 0, 1], mide: [3, 1, 3] },
    {
      ...comun,
      id: 'contactos',
      pieza: 'contacto',
      forma: 'caja',
      en: [-28, 0, 10],
      mide: [1, 0.2, 3],
      copias: { cuantas: [29, 1, 1], paso: [2, 1, 1] },
    },
    {
      ...comun,
      id: 'hilo',
      pieza: 'hilo',
      forma: 'hilo',
      en: [12, 1, 2],
      hasta: [18, 0, 7],
      radio: 0.2,
      arco: 2,
    },
    {
      ...comun,
      id: 'funda',
      pieza: 'funda',
      forma: 'hoja',
      en: [-14, 0, 5],
      grosor: 0.2,
      giro: [0, 20, 0],
      hoja: {
        contorno: [
          [-5, -1.5],
          [-5, 1.5],
          [5, 1.5],
          [5, -1.5],
        ],
        pliegues: [{ de: [2, -2], a: [2, 2], grados: 70 }],
      },
    },
  ];
  const escena = (hoja: Pagina, despiece: number, letra: number): readonly string[] => {
    const camara = camaraDeEstampa(
      { mira: [0, 2, 0], distancia: 105, grados: -24, altura: 38 },
      hoja.ancho,
      hoja.alto,
    );
    const mirada = miradaDe(camara);
    const pedidos = ['placa', 'chip', 'ficha', 'contacto', 'hilo', 'funda'].map((pieza): Pedido => {
      const anclas = anclasDe(pieza, solidos, despiece, mirada);
      return { pieza, anclas, ancho: pieza.length * letra * 0.5, alto: letra * 1.5 };
    });
    return colocar(pedidos, bultosDe(solidos, despiece, mirada), hoja).map(
      (llamada) =>
        `${llamada.pieza} a ${enGrados(llamada)}°, ${llamada.rumbo.lejos} letras, desde ${llamada.desde
          .map(Math.round)
          .join(
            ' ',
          )}${llamada.pisa + llamada.tapa > 0 ? `, pisa ${llamada.pisa} y tapa ${llamada.tapa}` : ''}`,
    );
  };

  it('en una lámina entera, a doble página y en una sola, cerrada y abierta', () => {
    const doble: Pagina = { ancho: 1240, alto: 404, borde: 4, pliegue: 26 };
    const sola: Pagina = { ancho: 400, alto: 380, borde: 2 };
    expect({
      'doble, cerrada': escena(doble, 0, 26),
      'doble, abierta': escena(doble, 1, 26),
      'sola, cerrada': escena(sola, 0, 18),
      'sola, abierta': escena(sola, 1, 18),
    }).toMatchInlineSnapshot(`
      {
        "doble, abierta": [
          "ficha a 330°, 6 letras, desde 623 213",
          "hilo a 330°, 2.3 letras, desde 760 194",
          "placa a 240°, 2.3 letras, desde 428 268",
          "chip a 270°, 2.3 letras, desde 440 145",
          "contacto a 75°, 2.3 letras, desde 655 263",
          "funda a 150°, 3.8 letras, desde 512 251",
        ],
        "doble, cerrada": [
          "placa a 270°, 2.3 letras, desde 428 268",
          "chip a 285°, 2.3 letras, desde 668 173",
          "ficha a 240°, 2.3 letras, desde 618 214",
          "contacto a 285°, 2.3 letras, desde 817 214",
          "hilo a 285°, 3 letras, desde 746 188",
          "funda a 240°, 3.8 letras, desde 540 242",
        ],
        "sola, abierta": [
          "funda a 255°, 4.8 letras, desde 124 229",
          "placa a 300°, 2.3 letras, desde 323 165",
          "chip a 255°, 2.3 letras, desde 54 151",
          "ficha a 255°, 3.8 letras, desde 202 198",
          "contacto a 90°, 2.3 letras, desde 226 236",
          "hilo a 330°, 2.3 letras, desde 304 184",
        ],
        "sola, cerrada": [
          "placa a 270°, 2.3 letras, desde 57 239",
          "chip a 270°, 2.3 letras, desde 236 168",
          "ficha a 255°, 2.3 letras, desde 202 198",
          "contacto a 90°, 2.3 letras, desde 346 199",
          "hilo a 270°, 2.3 letras, desde 294 179",
          "funda a 255°, 2.3 letras, desde 141 219",
        ],
      }
    `);
  });
});

describe('cuál de las iguales es', () => {
  const bultos = [
    rectangulo('chip#0', [0, 0, 10, 10]),
    rectangulo('chip#1', [20, 0, 30, 10]),
    rectangulo('chip#2', [18, 0, 60, 10]),
    rectangulo('placa', [0, 0, 100, 100]),
  ];

  it('la que lo encierra y, si son varias, la que lo tiene más en medio', () => {
    expect(duenoDe('chip', [2, 5], bultos)).toBe('chip#0');
    expect(duenoDe('chip', [26, 5], bultos)).toBe('chip#1');
    expect(duenoDe('chip', [55, 5], bultos)).toBe('chip#2');
  });

  it('si ninguna lo encierra, la más cercana, y si no hay ninguna, la pieza', () => {
    expect(duenoDe('chip', [5, 40], bultos)).toBe('chip#0');
    expect(duenoDe('fila', [5, 5], bultos)).toBe('fila');
  });
});

describe('lo que se lleva en la mano', () => {
  it('se corre la parte que le toca', () => {
    const bultos = [rectangulo('chip#0', [0, 0, 10, 10]), rectangulo('chip#1', [20, 0, 30, 10])];
    const [una, otra] = llevados(bultos, new Map([['chip#0', 0.5]]), [8, -6]);
    expect(una).toEqual({ ...rectangulo('chip#0', [4, -3, 14, 7]), pieza: 'chip' });
    expect(otra).toBe(bultos[1]);
    expect(llevados(bultos, undefined, [8, -6])).toEqual(bultos);
    const conSitio: Bulto = {
      ...rectangulo('chip#0', [0, 0, 10, 10]),
      sitio: [
        [0, 0, 0],
        [1, 1, 1],
      ],
    };
    expect(llevados([conSitio], new Map([['chip#0', 1]]), [0, 0])[0]).not.toHaveProperty('sitio');
  });
});
