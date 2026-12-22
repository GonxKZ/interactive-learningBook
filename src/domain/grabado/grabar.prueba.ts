import { describe, expect, it } from 'vitest';
import type { Montaje, Pose, Solido, V3 } from '../montaje/montaje.ts';
import { area, camaraDeEstampa, desdeElOjo, estaDentro, proyectar } from './geometria.ts';
import type { Punto } from './geometria.ts';
import { grabar } from './grabar.ts';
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
  [...svg.matchAll(/<path class="([^"]+)"([^>]*?) d="([^"]*)"\/>/gu)].map(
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
    const rayados = deClase(grabada.svg, 'r');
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

  it('las que no se pisan van juntas, con sus copias en un solo grupo', () => {
    const fichas = caja('fichas', [-9, 0, 0], [2, 1, 2], { copias: { cuantas: [4, 1, 1], paso: [6, 1, 1] } });
    const { svg } = estampar([fichas]);
    expect(orden(svg)).toEqual(['fichas']);
    expect(deClase(svg, 'f')[0]?.lineas).toHaveLength(4);
    // Lo repetido no lleva contorno grueso: serían cuatro manchas.
    expect(deClase(svg, 'c')).toEqual([]);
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
      'fill-opacity="0.5"',
    ]);
    expect(tintes(estampar([caja('a', [0, 0, 0], [5, 5, 5], { material: 'dato' })]).svg)).toEqual([
      'fill-opacity="1"',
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
  const con = (texto: string, cuerpo: number): string =>
    estampar([
      caja('chip', [0, 0, 0], [20, 1, 20], { impresos: [{ texto, en: [0, 0], cuerpo, tinta: 'claro' }] }),
    ]).svg;

  it('se tumba sobre la cara, y lo que en SVG tiene significado se escribe sin él', () => {
    const svg = con('A<B & C>D', 3);
    expect(svg).toContain('>A&lt;B &amp; C&gt;D</text>');
    expect(svg).toContain('class="i claro"');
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
  const { svg } = estampar([hoja, caja('debajo', [0, 0, 0], [2, 1, 2])], { ...pose, altura: 80 });
  expect([...svg.matchAll(/data-pieza="([^"]+)"/gu)].map(([, pieza]) => pieza)).toEqual(['debajo', 'hoja']);
});
