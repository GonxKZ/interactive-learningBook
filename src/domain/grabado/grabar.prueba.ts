import { describe, expect, it } from 'vitest';
import type { Impreso, Montaje, Pose, Solido, V3 } from '../montaje/montaje.ts';
import { area, camaraDeEstampa, desdeElOjo, estaDentro, proyectar } from './geometria.ts';
import type { Punto } from './geometria.ts';
import { vistaDe } from './_pruebas/mirar.ts';
import { grabar } from './grabar.ts';
import { colorDeLetraEnCss, colorDelHuecoEnCss, LINEA_BASE, LUZ_CON_HUECO, tamanoDeLetra } from './letra.ts';
import { TINTAS, tonoDeLuz, tonoFinal } from './rayado.ts';

/** Igual, salvo el redondeo. */
const casi = (n: number, decimales = 9): unknown => expect.closeTo(n, decimales);

const ANCHO = 600;
const ALTO = 450;
const pose: Pose = { mira: [0, 0, 0], distancia: 40, grados: -30, altura: 35 };
const montaje = (solidos: readonly Solido[], desde: Pose = pose): Montaje => ({
  metros: 1,
  solidos,
  pose: desde,
});
const estampar = (solidos: readonly Solido[], desde?: Pose) =>
  grabar(montaje(solidos, desde), { ancho: ANCHO, alto: ALTO, titulo: 'Una prueba' });

type Ajustes = Partial<Pick<Solido, 'material' | 'luz' | 'copias' | 'impresos'>>;
const caja = (id: string, en: V3, mide: V3, mas: Ajustes = {}): Solido => ({
  id,
  pieza: id,
  forma: 'caja',
  en,
  mide,
  material: 'estaño',
  ...mas,
});

/* ---- Leer lo grabado ---- */

interface Trazo {
  readonly clase: string;
  readonly atributos: string;
  readonly lineas: readonly (readonly Punto[])[];
}

/** Los puntos de un camino, en puntos de la estampa. */
function leer(d: string): readonly (readonly Punto[])[] {
  return d
    .split('M')
    .slice(1)
    .map((trozo) => {
      const numeros = [...trozo.matchAll(/-?\d+/gu)].map(([n]) => Number(n) / 10);
      let [x, y] = [0, 0];
      const puntos: Punto[] = [];
      for (let i = 0; i + 1 < numeros.length; i += 2) {
        [x, y] = [x + (numeros[i] ?? NaN), y + (numeros[i + 1] ?? NaN)];
        puntos.push([x, y]);
      }
      return puntos;
    });
}

const trazosDe = (svg: string): readonly Trazo[] =>
  [...svg.matchAll(/<path class="([^"]+)"([^>]*?) d="([^"]*)"[^>]*\/>/gu)].map(
    ([, clase = '', atributos = '', d = '']) => ({
      clase,
      atributos,
      lineas: leer(d),
    }),
  );
const deClase = (svg: string, clase: string): readonly Trazo[] =>
  trazosDe(svg).filter((t) => t.clase === clase);
const largoDe = (linea: readonly Punto[]): number =>
  linea
    .slice(1)
    .reduce((n, p, i) => n + Math.hypot(p[0] - (linea[i]?.[0] ?? 0), p[1] - (linea[i]?.[1] ?? 0)), 0);

/** La superficie que cubre de tinta un manojo de líneas: su largo por su grosor, que es el tono por la separación. */
function tintaDe({ atributos, lineas }: Trazo): number {
  const [, t = NaN, s = NaN] = (/--t:([\d.]+);--s:([\d.]+)/u.exec(atributos) ?? []).map(Number);
  return lineas.reduce((n, una) => n + largoDe(una), 0) * t * s;
}

describe('una caja sola', () => {
  const grabada = estampar([caja('una', [0, -4, 0], [10, 8, 10])]);
  const camara = camaraDeEstampa(pose, ANCHO, ALTO);

  it('se imprime con su nombre, su tamaño y la pieza que es', () => {
    expect(grabada.svg).toMatch(
      /^<svg class="estampa" stroke-width="17" viewBox="0 0 6000 4500" role="img"/u,
    );
    expect(grabada.svg).toContain('aria-label="Una prueba"');
    expect([...grabada.svg.matchAll(/data-pieza="([^"]+)"/gu)].map(([, pieza]) => pieza)).toEqual(['una']);
    expect([grabada.ancho, grabada.alto]).toEqual([ANCHO, ALTO]);
    expect(grabada.svg).not.toMatch(/\bid=|url\(|NaN|undefined/u);
  });

  it('enseña tres de sus seis caras, y su contorno las encierra', () => {
    const [aristas] = deClase(grabada.svg, 'a');
    expect(aristas?.lineas).toHaveLength(3);
    const [contorno] = deClase(grabada.svg, 'c');
    expect(contorno?.lineas).toHaveLength(1);
    const superficie = (lineas: readonly (readonly Punto[])[]): number =>
      lineas.reduce((n, una) => n + Math.abs(area(una)), 0);
    expect(superficie(aristas?.lineas ?? [])).toBeCloseTo(superficie(contorno?.lineas ?? []), -2);
    expect(Math.abs(area(grabada.silueta))).toBeCloseTo(superficie(contorno?.lineas ?? []), -2);
    // Las esquinas caen donde las pone la cámara.
    const arriba = proyectar(camara, [-5, 4, 5]);
    expect(contorno?.lineas[0]?.some((p) => Math.hypot(p[0] - arriba[0], p[1] - arriba[1]) < 0.1)).toBe(
      false,
    );
    expect(aristas?.lineas.flat().some((p) => Math.hypot(p[0] - arriba[0], p[1] - arriba[1]) < 0.1)).toBe(
      true,
    );
  });

  it('lleva la tinta que pide la luz que le da a cada cara', () => {
    const caras: readonly { normal: V3; esquinas: readonly V3[] }[] = [
      {
        normal: [0, 1, 0],
        esquinas: [
          [-5, 4, 5],
          [5, 4, 5],
          [5, 4, -5],
          [-5, 4, -5],
        ],
      },
      {
        normal: [0, 0, 1],
        esquinas: [
          [-5, -4, 5],
          [5, -4, 5],
          [5, 4, 5],
          [-5, 4, 5],
        ],
      },
      {
        normal: [-1, 0, 0],
        esquinas: [
          [-5, -4, -5],
          [-5, -4, 5],
          [-5, 4, 5],
          [-5, 4, -5],
        ],
      },
    ];
    const rayados = trazosDe(grabada.svg).filter(({ clase }) => clase === 'r' || clase === 'r s');
    for (const { normal, esquinas } of caras) {
      const contorno = esquinas.map((p) => proyectar(camara, p));
      const suyas = rayados.map((trazo) => ({
        ...trazo,
        lineas: trazo.lineas.filter(([a, b]) => {
          if (a === undefined || b === undefined) return false;
          return estaDentro(contorno, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]);
        }),
      }));
      const cubierto = suyas.reduce((n, trazo) => n + tintaDe(trazo), 0) / Math.abs(area(contorno));
      const tono = tonoFinal(tonoDeLuz(desdeElOjo(camara, normal)), TINTAS.estaño);
      // Las paredes se oscurecen un poco hacia el pie: de media, 0,04. El cruce añade lo que pasa del tono de cruce.
      const pie = normal[1] === 0 ? 0.04 : 0;
      const cruce = Math.max(0, tono - 0.42) * 0.9;
      expect([normal, cubierto]).toEqual([normal, casi(tono + pie + cruce, 1)]);
      expect(Math.abs(cubierto - tono - pie - cruce)).toBeLessThan(0.04);
    }
  });

  it('ninguna línea se sale de la pieza', () => {
    const [contorno] = deClase(grabada.svg, 'c')[0]?.lineas ?? [];
    const holgado = (contorno ?? []).map(([x, y]): Punto => [
      ANCHO / 2 + (x - ANCHO / 2) * 1.01,
      ALTO / 2 + (y - ALTO / 2) * 1.01,
    ]);
    for (const { lineas } of deClase(grabada.svg, 'r'))
      for (const p of lineas.flat()) expect(estaDentro(holgado, p)).toBe(true);
  });

  it('cuenta los trazos que lleva', () => {
    const contados = trazosDe(grabada.svg).filter(({ clase }) => ['r', 'r s', 'a'].includes(clase));
    expect(grabada.trazos).toBe(contados.reduce((n, { lineas }) => n + lineas.length, 0));
  });
});

it('un letrero que no se lee a ninguna anchura no se imprime, y el que se lee a partir de una, lo dice', () => {
  const placa = (id: string, x: number, cuerpo: number): Solido =>
    caja(id, [x, 0, 0], [8, 1, 8], { impresos: [{ texto: id, en: [0, 0], cuerpo }] });
  const medidas: number[] = [];
  const { svg } = grabar(montaje([placa('grande', -9, 4), placa('mediano', 0, 2), placa('menudo', 9, 1)]), {
    ancho: ANCHO,
    alto: ALTO,
    titulo: '',
    enQueAnchuras: (alto) => {
      medidas.push(alto);
      if (alto <= 20) return null;
      const desde = alto > 40 ? 0 : 640;
      return { desde, entero: desde, crece: 1 };
    },
  });
  expect(
    [...svg.matchAll(/<text class="i"( data-desde="\d+")? [^>]*>(\w+)</gu)].map(([, a, b]) => [a, b]),
  ).toEqual([
    [undefined, 'grande'],
    [' data-desde="640"', 'mediano'],
  ]);
  // Lo que se mide es el alto del renglón tal como se ve: una letra de la mitad mide la mitad, o casi.
  const [menudo = 0, mediano = 0, grande = 0] = medidas.toSorted((a, b) => a - b);
  expect(mediano / menudo).toBeCloseTo(2, 0);
  expect(grande / mediano).toBeCloseTo(2, 0);
});

describe('el letrero que se agranda para que se lea', () => {
  const con = (crece: number, cuerpo = 3): string =>
    grabar(
      montaje([
        caja('placa', [0, 0, 0], [12, 1, 4], { impresos: [{ texto: 'letrero', en: [0, 0], cuerpo }] }),
      ]),
      { ancho: ANCHO, alto: ALTO, titulo: '', enQueAnchuras: () => ({ desde: 0, entero: 700.2, crece }) },
    ).svg;
  const hueco = (svg: string): number => Number(/stroke-width:(\d+)/u.exec(svg)?.[1] ?? Infinity);

  it('lleva escrito desde qué anchura se lee tal como es', () => {
    expect(con(1.1)).toMatch(/<text class="i crece" style="[^"]*;--entero:701"/u);
    expect(con(1)).not.toMatch(/crece|--entero/u);
  });

  it('deja el hueco que cabe con la letra más grande a la que llega', () => {
    // La letra ocupa ya casi toda la placa. Un 10 % más, y se queda con menos papel alrededor.
    expect(hueco(con(1.1))).toBeLessThan(hueco(con(1)));
    // En una placa en la que sobra sitio, el hueco es el de siempre.
    expect([1, 1.2].map((crece) => hueco(con(crece, 1)))).toEqual([Infinity, Infinity]);
  });

  it('lo que puede crecer lo dice quien conoce la lámina, letrero a letrero', () => {
    const topes: number[] = [];
    const placa = caja('placa', [0, 0, 0], [20, 1, 20], {
      impresos: ['uno', 'dos'].map((texto, i) => ({ texto, en: [0, i * 5 - 3], cuerpo: 3 })),
    });
    const { svg } = grabar(montaje([placa]), {
      ancho: ANCHO,
      alto: ALTO,
      titulo: '',
      topeDe: ({ id }, { texto }) => (id === 'placa' && texto === 'dos' ? 1.15 : 1),
      enQueAnchuras: (_, tope) => {
        topes.push(tope);
        return { desde: 0, entero: 300, crece: tope };
      },
    });
    expect(topes).toEqual([1, 1.15]);
    expect(
      [...svg.matchAll(/class="i( crece)?"[^>]*>(\w+)</gu)].map(([, crece, texto]) => [texto, crece]),
    ).toEqual([
      ['uno', undefined],
      ['dos', ' crece'],
    ]);
  });
});

describe('lo que llega hasta detrás de quien mira', () => {
  const dado = caja('dado', [0, 0, 0], [4, 4, 4]);
  const deLado = (mide: number) => caja('suelo', [0, -1, 0], [mide, 1, mide]);

  it('un suelo que sigue por debajo del ojo se ve como el que llega justo hasta el borde del papel', () => {
    const [grande, enorme] = [70, 400].map((mide) => vistaDe(estampar([dado, deLado(mide)]).svg));
    const sitios = [0.1, 0.3, 0.5, 0.7, 0.9].flatMap((x) =>
      [0.5, 0.7, 0.9].map((y): Punto => [x * ANCHO, y * ALTO]),
    );
    expect(sitios.map((donde) => enorme?.(donde))).toEqual(sitios.map((donde) => grande?.(donde)));
    expect(enorme?.([ANCHO / 2, 0.93 * ALTO])).toBe('suelo');
  });

  it('la sombra de algo que está delante no sale del revés aunque caiga detrás', () => {
    const poste = caja('poste', [0, 0, 26], [2, 60, 2]);
    const { svg } = estampar([dado, deLado(400), poste]);
    expect(svg).not.toMatch(/NaN|Infinity/u);
    const lejos = [...svg.matchAll(/-?\d+/gu)].filter(([n]) => Math.abs(Number(n)) > 1e6);
    expect(lejos).toEqual([]);
  });

  it('algo redondo no se puede recortar, y lo dice', () => {
    const bola: Solido = {
      id: 'bola',
      forma: 'esfera',
      en: [0, -60, 0],
      mide: [120, 120, 120],
      material: 'estaño',
    };
    expect(() => estampar([dado, bola])).toThrow('«bola» llega hasta detrás de la cámara');
  });

  it('lo que está entero detrás no se graba', () => {
    const espalda = caja('espalda', [-40, 40, 80], [4, 4, 4]);
    expect(estampar([dado, espalda]).svg).toBe(estampar([dado]).svg);
  });
});

describe('lo que tapa a lo que tiene detrás', () => {
  const orden = (svg: string): readonly string[] =>
    [...svg.matchAll(/data-pieza="([^"]+)"/gu)].map(([, pieza = '']) => pieza);

  it('se graba después, diga la lista lo que diga', () => {
    const [cerca, lejos] = [caja('cerca', [-4, 0, 6], [6, 6, 6]), caja('lejos', [2, 0, -6], [6, 6, 6])];
    expect(orden(estampar([cerca, lejos]).svg)).toEqual(['lejos', 'cerca']);
    expect(orden(estampar([lejos, cerca]).svg)).toEqual(['lejos', 'cerca']);
    const [suelo, encima] = [caja('suelo', [0, 0, 0], [20, 1, 20]), caja('encima', [0, 1, 0], [4, 2, 4])];
    expect(orden(estampar([encima, suelo]).svg)).toEqual(['suelo', 'encima']);
  });

  it('si no asoma nada, no se graba; detrás de un vidrio, sí', () => {
    const muro = caja('muro', [0, -10, 0], [30, 30, 1]);
    const escondida = caja('escondida', [0, 0, -8], [2, 2, 2]);
    expect(orden(estampar([muro, escondida], { ...pose, grados: 0 }).svg)).toEqual(['muro']);
    const cristal = caja('cristal', [0, -10, 0], [30, 30, 1], { material: 'vidrio' });
    expect(orden(estampar([cristal, escondida], { ...pose, grados: 0 }).svg)).toEqual([
      'escondida',
      'cristal',
    ]);
  });

  it('un vaso vacío enseña lo que lleva dentro, y uno lleno lo guarda', () => {
    const vaso: Solido = {
      id: 'vaso',
      pieza: 'vaso',
      forma: 'vaso',
      en: [0, 0, 0],
      mide: [12, 4, 12],
      pared: 0.4,
      material: 'carton',
    };
    const dentro = caja('dentro', [0, 0.4, 0], [3, 2, 3]);
    const abierto = orden(estampar([vaso, dentro]).svg);
    // Por detrás va lo del fondo de la pared, y por delante, lo que tapa al dado.
    expect(abierto).toContain('dentro');
    expect([abierto.at(0), abierto.at(-1)]).toEqual(['vaso', 'vaso']);
    expect(orden(estampar([{ ...vaso, lleno: 1 }, dentro]).svg)).toEqual(['vaso']);
  });

  it('la pared de un vaso vacío se raya con anillos, como la de uno lleno', () => {
    const vaso: Solido = {
      id: 'vaso',
      forma: 'vaso',
      en: [0, -4, 0],
      mide: [8, 8, 8],
      pared: 0.3,
      material: 'electrodo',
    };
    // De frente, un anillo es una línea tumbada; una arista de la pared iría de pie.
    const rayas = deClase(estampar([vaso], { ...pose, altura: 0 }).svg, 'r').flatMap(({ lineas }) => lineas);
    expect(rayas.length).toBeGreaterThan(50);
    const recorren = (eje: 0 | 1): number =>
      rayas.reduce((n, [a = [0, 0], b = [0, 0]]) => n + Math.abs(b[eje] - a[eje]), 0);
    expect(recorren(1)).toBeLessThan(recorren(0) * 0.25);
  });

  it('las que no se pisan van juntas, con sus copias en un solo grupo', () => {
    const fichas = caja('fichas', [-9, 0, 0], [2, 1, 2], { copias: { cuantas: [4, 1, 1], paso: [6, 1, 1] } });
    const { svg } = estampar([fichas]);
    expect(orden(svg)).toEqual(['fichas']);
    expect(deClase(svg, 'f')[0]?.lineas).toHaveLength(4);
    // Lo repetido no lleva contorno grueso: serían cuatro manchas.
    expect(deClase(svg, 'c')).toEqual([]);
  });
});

describe('una cara muy oscura', () => {
  const tonos = (svg: string, clase: string): readonly number[] =>
    deClase(svg, clase).map(({ atributos }) => Number(/--t:([\d.]+)/u.exec(atributos)?.[1]));

  it('se cruza con otra serie de líneas, que en oscuro no se imprime: ahí la línea es luz, y sería la cara más clara', () => {
    const { svg } = estampar([caja('una', [0, -4, 0], [10, 8, 10])]);
    // Con un tono tan pequeño, en oscuro saldrían gruesas. Las que sí se imprimen son las de sus tres caras: la de arriba,
    // con 0,04, y las otras dos, de 0,12 para arriba.
    expect(Math.max(...tonos(svg, 'r s'))).toBeLessThan(0.15);
    expect(tonos(svg, 'r').filter((tono) => tono > 0.04 && tono < 0.12)).toEqual([]);
    const { svg: dePapel } = estampar([caja('una', [0, -4, 0], [10, 8, 10], { material: 'papel' })]);
    expect(deClase(dePapel, 'r s')).toEqual([]);
  });
});

describe('la sombra que echa al despegarse de la página', () => {
  it('es la de los cuerpos grandes, tal como caen en el papel, y sin los detalles', () => {
    const [placa, patilla] = [caja('placa', [0, 0, 0], [20, 1, 12]), caja('patilla', [14, 0, 0], [1, 1, 1])];
    const sola = estampar([placa]);
    const contornos = leer(estampar([placa, patilla]).sombra);
    expect(contornos).toHaveLength(1);
    expect(Math.abs(area(contornos[0] ?? []))).toBeCloseTo(Math.abs(area(sola.silueta)), -2);
    expect(leer(estampar([placa, caja('otra', [0, 0, 14], [10, 1, 8])]).sombra)).toHaveLength(2);
  });
});

describe('las sombras', () => {
  const suelo = caja('suelo', [0, -1, 0], [30, 1, 30]);
  const dado = caja('dado', [0, 0, 0], [5, 5, 5]);
  const sombra = (solidos: readonly Solido[]) => deClase(estampar(solidos).svg, 'p')[0]?.lineas ?? [];

  it('caen en el suelo, al lado contrario de la luz, y se rayan más', () => {
    const [caida = []] = sombra([suelo, dado]);
    expect(Math.abs(area(caida))).toBeGreaterThan(500);
    const enMedio = caida.reduce((n, p) => n + p[0], 0) / caida.length;
    const [pie] = [proyectar(camaraDeEstampa(pose, ANCHO, ALTO), [0, 0, 0])];
    // La luz viene de la izquierda: la sombra se va a la derecha.
    expect(enMedio).toBeGreaterThan(pie[0]);
    expect(deClase(estampar([suelo, dado]).svg, 'r s').length).toBeGreaterThan(0);
  });

  it('no las hacen el vidrio, ni lo que está debajo, ni el suelo a sí mismo', () => {
    expect(sombra([suelo])).toEqual([]);
    expect(sombra([suelo, { ...dado, material: 'vidrio' }])).toEqual([]);
    expect(sombra([suelo, caja('sotano', [0, -8, 0], [5, 5, 5])])).toEqual([]);
  });

  it('lo que atraviesa el suelo echa la misma sombra que lo que asoma de él', () => {
    const poste = (y: number, alto: number) => sombra([suelo, caja('poste', [0, y, 0], [5, alto, 5])]);
    const [entera = []] = poste(0, 5);
    const [asomada = []] = poste(-4, 9);
    expect(Math.abs(area(entera))).toBeGreaterThan(500);
    expect(Math.abs(area(asomada))).toBeCloseTo(Math.abs(area(entera)), 0);
  });

  it('no se salen de la cara en la que caen', () => {
    const chico = caja('chico', [0, -1, 0], [7, 1, 7]);
    const [caida = []] = sombra([chico, dado]);
    const camara = camaraDeEstampa(pose, ANCHO, ALTO);
    const cara = (
      [
        [-3.55, 0, 3.55],
        [3.55, 0, 3.55],
        [3.55, 0, -3.55],
        [-3.55, 0, -3.55],
      ] as const
    ).map((p) => proyectar(camara, p));
    expect(caida.length).toBeGreaterThan(2);
    for (const p of caida) expect(estaDentro(cara, p)).toBe(true);
  });
});

describe('lo que lleva dato', () => {
  const tintes = (svg: string): readonly string[] =>
    deClase(svg, 't').map(({ atributos }) => atributos.trim());

  it('se tiñe de acento tanto como dice su luz, y sin luz no se tiñe', () => {
    expect(tintes(estampar([caja('a', [0, 0, 0], [5, 5, 5], { luz: 0.5 })]).svg)).toEqual([
      'fill-opacity="0.46"',
    ]);
    expect(tintes(estampar([caja('a', [0, 0, 0], [5, 5, 5], { material: 'dato' })]).svg)).toEqual([
      'fill-opacity="0.92"',
    ]);
    expect(tintes(estampar([caja('a', [0, 0, 0], [5, 5, 5])]).svg)).toEqual([]);
  });

  it('un vaso se llena hasta donde está lleno', () => {
    const vaso = (lleno: number): Solido => ({
      id: 'v',
      pieza: 'v',
      forma: 'vaso',
      en: [0, -5, 0],
      mide: [5, 10, 5],
      pared: 0.2,
      lleno,
      material: 'electrodo',
    });
    const alto = (lleno: number): number => {
      const [mancha = []] =
        deClase(estampar([vaso(lleno)], { ...pose, altura: 0 }).svg, 't')[0]?.lineas ?? [];
      const ys = mancha.map((p) => p[1]);
      return ys.length === 0 ? 0 : Math.max(...ys) - Math.min(...ys);
    };
    expect(alto(0)).toBe(0);
    expect(alto(1)).toBeGreaterThan(100);
    expect(alto(0.5) / alto(1)).toBeCloseTo(0.5, 1);
  });
});

describe('lo redondo', () => {
  it('se raya con anillos, más gruesos en el lado de la sombra', () => {
    const { svg } = estampar([
      { id: 'c', pieza: 'c', forma: 'cilindro', en: [0, -5, 0], mide: [8, 10, 8], material: 'estaño' },
    ]);
    const rayados = deClase(svg, 'r');
    const lado = (derecha: boolean): number =>
      rayados
        .map((trazo) => ({
          ...trazo,
          lineas: trazo.lineas.filter(
            (una) => una.length === 3 && (una[1]?.[0] ?? 0) > ANCHO / 2 === derecha,
          ),
        }))
        .reduce((n, trazo) => n + tintaDe(trazo), 0);
    expect(lado(true)).toBeGreaterThan(lado(false) * 1.15);
    expect(rayados.flatMap(({ lineas }) => lineas).filter((una) => una.length === 3).length).toBeGreaterThan(
      50,
    );
  });
});

describe('la letra impresa', () => {
  const letrero = (suyo: Partial<Impreso>, luz = 0): string =>
    /<text ([^>]*) transform/u.exec(
      estampar([
        caja('chip', [0, 0, 0], [20, 1, 20], {
          luz,
          impresos: [{ texto: 'Fila', en: [0, 0], cuerpo: 3, ...suyo }],
        }),
      ]).svg,
    )?.[1] ?? '';

  const hueco = (...cara: Parameters<typeof colorDelHuecoEnCss>): string =>
    `stroke:${colorDelHuecoEnCss(...cara)}`;

  it('es de interfaz si no se pide la de código, y deja su hueco en el rayado', () => {
    expect(letrero({})).toBe(`class="i" style="${hueco(0)}"`);
    expect(letrero({ letra: 'interfaz' })).toBe(`class="i" style="${hueco(0)}"`);
    expect(letrero({ letra: 'codigo', tinta: 'acento' })).toBe(
      `class="i de-codigo acento" style="${hueco(0, 'acento')}"`,
    );
  });

  it('en una pieza encendida cambia de color, también la de acento; la blanca se queda como está', () => {
    const color = `style="fill:${colorDeLetraEnCss(0.6)};${hueco(0.6)}"`;
    expect(letrero({}, 0.6)).toBe(`class="i" ${color}`);
    expect(letrero({ tinta: 'tinta' }, 0.6)).toBe(`class="i tinta" ${color}`);
    expect(letrero({ tinta: 'acento' }, 0.6)).toBe(`class="i" ${color}`);
    expect(letrero({ tinta: 'claro' }, 0.6)).toBe(`class="i claro" style="${hueco(0.6, 'claro')}"`);
  });

  it('con tan poca luz que la cara sigue siendo casi papel, la de acento no cambia', () => {
    const poca = LUZ_CON_HUECO;
    expect(letrero({}, poca)).toBe(`class="i" style="fill:${colorDeLetraEnCss(poca)};${hueco(poca)}"`);
    expect(letrero({ tinta: 'acento' }, poca)).toBe(`class="i acento" style="${hueco(poca, 'acento')}"`);
  });

  const con = (texto: string, cuerpo: number): string =>
    estampar([
      caja('chip', [0, 0, 0], [20, 1, 20], { impresos: [{ texto, en: [0, 0], cuerpo, tinta: 'claro' }] }),
    ]).svg;

  it('se tumba sobre la cara, y lo que en SVG tiene significado se escribe sin él', () => {
    const svg = con('A<B & C>D', 3);
    expect(svg).toContain('>A&lt;B &amp; C&gt;D</text>');
    expect(svg).toContain('class="i claro"');
    // La línea va en letras y no en puntos: si la letra se agranda, baja con ella.
    expect(svg).toContain(
      `font-size="${String(tamanoDeLetra(1000))}" dy="${(LINEA_BASE / tamanoDeLetra(1)).toFixed(4)}em"`,
    );
    const [a = 0, b = 0, c = 0, d = 0, x = 0, y = 0] =
      /matrix\(([^)]+)\)/u.exec(svg)?.[1]?.split(' ').map(Number) ?? [];
    const camara = camaraDeEstampa(pose, ANCHO, ALTO);
    const [centro, derecha, fondo] = (
      [
        [0, 1, 0],
        [0.03, 1, 0],
        [0, 1, 0.03],
      ] as const
    ).map((p) => proyectar(camara, p));
    expect([x / 10, y / 10]).toEqual([casi(centro?.[0] ?? NaN, 1), casi(centro?.[1] ?? NaN, 1)]);
    expect([a, b]).toEqual([0, 1].map((i) => casi((derecha?.[i] ?? NaN) - (centro?.[i] ?? NaN), 3)));
    expect([c, d]).toEqual([0, 1].map((i) => casi((fondo?.[i] ?? NaN) - (centro?.[i] ?? NaN), 3)));
  });

  it('si no se iba a leer, no se imprime', () => {
    expect(con('minúscula', 0.05)).not.toContain('<text');
  });
});

it('las comillas del título no rompen la etiqueta', () => {
  const { svg } = grabar(montaje([caja('a', [0, 0, 0], [1, 1, 1])]), {
    ancho: 100,
    alto: 100,
    titulo: 'La "RAM"',
  });
  expect(svg).toContain('aria-label="La &quot;RAM&quot;"');
});

it('una hoja con una ventana deja ver lo que hay detrás', () => {
  const hoja: Solido = {
    id: 'hoja',
    pieza: 'hoja',
    forma: 'hoja',
    en: [0, 6, 0],
    grosor: 0.1,
    material: 'papel',
    hoja: {
      contorno: [
        [-8, -8],
        [8, -8],
        [8, 8],
        [-8, 8],
      ],
      huecos: [
        [
          [-5, -5],
          [5, -5],
          [5, 5],
          [-5, 5],
        ],
      ],
    },
  };
  const desde: Pose = { ...pose, altura: 80 };
  const seVe = vistaDe(estampar([hoja, caja('debajo', [0, 0, 0], [2, 1, 2])], desde).svg);
  const c = camaraDeEstampa(desde, ANCHO, ALTO);
  expect(seVe(proyectar(c, [0, 1, 0]))).toBe('debajo');
  expect(seVe(proyectar(c, [6.5, 6.1, 0]))).toBe('hoja');
});

describe('la estampa de referencia', () => {
  /** Un poco de todo: giros, copias, papel, vidrio, dato, letra y sombras que se pisan. Los pliegues, en `cuerpos`. */
  const solidos: readonly Solido[] = [
    caja('mesa', [0, -1, 0], [44, 1, 32], {
      material: 'laca',
      impresos: [
        { texto: 'A1', en: [-15, 11], cuerpo: 3, tinta: 'claro' },
        { texto: 'R&D', en: [-6, 12], cuerpo: 2 },
        { texto: 'no se lee', en: [0, 12], cuerpo: 0.1 },
      ],
    }),
    { ...caja('dado', [-9, 0, 4], [6, 5, 4], { material: 'resina' }), giro: [0, 30, 0] },
    caja('torre', [-5, 0, -5], [3, 9, 3], { material: 'tungsteno', luz: 0.5 }),
    caja('tapa', [-5, 9, -5], [4, 0.6, 4], { material: 'papel' }),
    caja('barra', [15, 0, -9], [1.2, 1.2, 14], { material: 'cobre' }),
    {
      ...caja('patas', [2, 0, 9], [0.8, 1.6, 0.8], {
        material: 'oro',
        copias: { cuantas: [6, 1, 2], paso: [1.7, 1, 2.4], menos: [2, 0, 1] },
      }),
      tono: 0.4,
    },
    {
      ...caja('bits', [-17, 0, -6], [1.4, 0.8, 1.4]),
      copias: { cuantas: [1, 1, 5], paso: [1, 1, 2], luces: Uint8Array.of(255, 0, 128, 0, 255) },
    },
    { id: 'suelto', forma: 'caja', en: [-17, 0, 9], mide: [2, 2, 2], material: 'dato' },
    {
      id: 'vaso',
      pieza: 'vaso',
      forma: 'vaso',
      en: [4, 0, 1],
      mide: [4, 7, 4],
      pared: 0.2,
      lleno: 0.6,
      material: 'electrodo',
    },
    {
      id: 'vacio',
      pieza: 'vaso',
      forma: 'vaso',
      en: [9.5, 0, 1],
      mide: [4, 7, 4],
      pared: 0.2,
      material: 'electrodo',
    },
    {
      id: 'lata',
      pieza: 'lata',
      forma: 'cilindro',
      en: [16, 1.5, 5],
      mide: [3, 6, 3],
      giro: [0, 0, 90],
      material: 'plastico',
    },
    {
      id: 'hilo',
      pieza: 'hilo',
      forma: 'hilo',
      en: [-4, 3, -9],
      hasta: [8, 6, -11],
      radio: 0.2,
      material: 'cobre',
    },
    { id: 'urna', pieza: 'urna', forma: 'caja', en: [8, 0, -8], mide: [6, 5, 5], material: 'vidrio' },
    caja('dentro', [8, 0, -8], [2, 2, 2]),
    caja('mota', [-12, 0, 12], [0.05, 0.05, 0.05]),
    {
      id: 'recorte',
      pieza: 'recorte',
      forma: 'hoja',
      en: [-12, 0.2, -13],
      grosor: 0.1,
      material: 'carton',
      hoja: {
        contorno: [
          [0, 0],
          [8, 0],
          [8, 5],
          [0, 5],
        ],
        impresos: [{ texto: '7', en: [3.2, 2], cuerpo: 1.4, tinta: 'acento' }],
      },
    },
  ];
  const { svg, trazos, silueta } = grabar(
    montaje(solidos, { mira: [0, 2, 0], distancia: 74, grados: -24, altura: 36 }),
    {
      ancho: 480,
      alto: 330,
      titulo: 'Un poco de todo',
    },
  );
  /** Para poder abrirla y mirarla, con la tinta que le pone el libro. */
  const TINTA = `<style>
.f,.p{fill:#faf9f5}.p{stroke:none;opacity:0}.f[stroke-width]{stroke:#1f2328}.c,.a{fill:none;stroke:#1f2328;stroke-linejoin:round}
.r{fill:none;stroke:#1f2328;stroke-width:calc(min(var(--t),.62)*var(--s)*10px)}
.t{fill:#2f7d4f}.i{font:italic 1000px serif}.claro{fill:#faf9f5}.acento{fill:#2f7d4f}
</style>`;

  it('sale siempre igual, línea a línea: si cambia, hay que mirarla', async () => {
    const suelta = svg
      .replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
      .replace(/>/u, `>\n${TINTA}\n`);
    await expect(`${suelta.replaceAll('<g', '\n<g').replaceAll('<path', '\n<path')}\n`).toMatchFileSnapshot(
      './_pruebas/estampa.svg',
    );
    expect(trazos).toMatchInlineSnapshot(`2250`);
    expect(silueta).toHaveLength(9);
  });
});
