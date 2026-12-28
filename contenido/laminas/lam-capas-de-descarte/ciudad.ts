/**
 * Un trozo de la ciudad del programa del capítulo, con sus medidas en metros y sus dos cámaras. Aquí se decide qué cae
 * delante de cada una y qué queda tapado, sin dibujar nada. Lo tapado sale de cortar la vista en rodajas verticales: en
 * cada una se ve lo que asoma por encima de todo lo que está más cerca.
 */
type P2 = readonly [x: number, y: number];
type P3 = readonly [x: number, y: number, z: number];

export interface Objeto {
  readonly id: string;
  readonly clase: 'edificio' | 'mueble';
  readonly columna: number;
  readonly fila: number;
  /** El centro de la base. */
  readonly x: number;
  readonly z: number;
  /** De ancho y de fondo. */
  readonly lado: number;
  readonly alto: number;
}

const MANZANAS = 50;
export const PASO = 60;

const revuelve = (n: number): number => Math.imul(n ^ (n >>> 16), 0x45d9f3b) >>> 0;
const azar = (n: number): number => {
  const dos = revuelve(revuelve(n));
  return (dos ^ (dos >>> 16)) >>> 0;
};

/** Cuatro edificios, y tres árboles, farolas o papeleras en cada acera. */
function manzana(columna: number, fila: number): readonly Objeto[] {
  const k = fila * MANZANAS + columna;
  const [x, z] = [columna * PASO, fila * PASO];
  const comun = { columna, fila };
  return [
    ...[0, 1, 2, 3].map((e): Objeto => ({
      ...comun,
      id: `edificio-${String(k * 4 + e)}`,
      clase: 'edificio',
      x: x + 11 + 22 * (e % 2),
      z: z + 11 + 22 * Math.floor(e / 2),
      lado: 21,
      alto: 12 + (azar(k * 16 + e) % 40),
    })),
    ...Array.from({ length: 12 }, (_, e): Objeto => {
      const [a, b] = [8 + 14 * (e % 3), 46];
      const lado = 1 + (azar(k * 16 + e + 4) % 3);
      const aceras = [
        [a, -2],
        [a, b],
        [-2, a],
        [b, a],
      ] as const;
      const [enX, enZ] = aceras[Math.floor(e / 3)] ?? [0, 0];
      return {
        ...comun,
        id: `mueble-${String(k * 12 + e)}`,
        clase: 'mueble',
        x: x + enX,
        z: z + enZ,
        lado,
        alto: 2.5 + lado,
      };
    }),
  ];
}

type Tramo = readonly [desde: number, hasta: number];
export const levanta = ([c0, c1]: Tramo, [f0, f1]: Tramo): readonly Objeto[] =>
  Array.from({ length: (c1 - c0) * (f1 - f0) }, (_, i) =>
    manzana(c0 + (i % (c1 - c0)), f0 + Math.floor(i / (c1 - c0))),
  ).flat();

/** Lo que sale en la maqueta: nueve manzanas de largo y cuatro de fondo. */
export const COLUMNAS: Tramo = [21, 30];
export const FILAS: Tramo = [23, 27];
export const BARRIO = levanta(COLUMNAS, FILAS);

export interface Camara {
  readonly ojo: P3;
  /** Hacia dónde mira, y cuánto levanta la vista, en radianes. */
  readonly rumbo: number;
  readonly cabeceo: number;
}
export const EN_LA_ACERA: Camara = { ojo: [1490, 1.7, 1492], rumbo: 0.05, cabeceo: 0.05 };
export const EN_EL_AIRE: Camara = { ojo: [200, 400, 200], rumbo: Math.PI / 4, cabeceo: -0.5 };
/** 50 grados de arriba abajo, en una imagen de 640 por 360. */
const CAMPO = 0.8726646;
export const ASPECTO = 640 / 360;
const [MEDIO_ALTO, MEDIO_ANCHO] = [Math.tan(CAMPO / 2), Math.tan(CAMPO / 2) * ASPECTO];
/** Lo que se abre la vista a cada lado del rumbo. */
export const APERTURA = Math.atan(MEDIO_ANCHO);

const escalar = (a: P3, b: P3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** La derecha, el arriba y el adelante de la cámara. */
function ejes({ rumbo, cabeceo }: Camara): readonly [P3, P3, P3] {
  const [s, c, h, k] = [Math.sin(rumbo), Math.cos(rumbo), Math.sin(cabeceo), Math.cos(cabeceo)];
  return [
    [-s, 0, c],
    [-h * c, k, -h * s],
    [k * c, h, k * s],
  ];
}

export type Caja = readonly [min: P3, max: P3];
export const cajaDe = ({ x, z, lado, alto }: Objeto): Caja => [
  [x - lado / 2, 0, z - lado / 2],
  [x + lado / 2, alto, z + lado / 2],
];
export type Donde = 'fuera' | 'corta' | 'dentro';

/**
 * Dónde cae una caja respecto a los cuatro planos de los lados. De sus ocho esquinas basta con la que más entra y la que
 * menos. Los otros dos planos, el de cerca y el de lejos, no quitan nada en esta ciudad.
 */
export function delanteDe(camara: Camara): (caja: Caja) => Donde {
  const [derecha, arriba, adelante] = ejes(camara);
  const lados = [
    [derecha, MEDIO_ANCHO],
    [arriba, MEDIO_ALTO],
  ] as const;
  const planos = lados.flatMap(([eje, medio]) =>
    [1, -1].map((signo) => {
      const [a, b, c] = [0, 1, 2].map((i) => (adelante[i] ?? 0) * medio + (eje[i] ?? 0) * signo);
      const normal: P3 = [a ?? 0, b ?? 0, c ?? 0];
      return { normal, alOjo: escalar(normal, camara.ojo) };
    }),
  );
  const extremo = ([a, b, c]: P3, [min, max]: Caja, mas: boolean): number =>
    a * (a > 0 === mas ? max : min)[0] +
    b * (b > 0 === mas ? max : min)[1] +
    c * (c > 0 === mas ? max : min)[2];
  return (caja) => {
    if (planos.some(({ normal, alOjo }) => extremo(normal, caja, true) < alOjo)) return 'fuera';
    return planos.every(({ normal, alOjo }) => extremo(normal, caja, false) >= alOjo) ? 'dentro' : 'corta';
  };
}

/** Por dónde entra y por dónde sale de un objeto quien va del ojo en esa dirección, visto desde arriba. */
function corte({ x, z, lado }: Objeto, [ox, , oz]: P3, [dx, dz]: P2): Tramo | null {
  const [a, b] = [(x - lado / 2 - ox) / dx, (x + lado / 2 - ox) / dx];
  const [c, d] = [(z - lado / 2 - oz) / dz, (z + lado / 2 - oz) / dz];
  const [entra, sale] = [Math.max(Math.min(a, b), Math.min(c, d)), Math.min(Math.max(a, b), Math.max(c, d))];
  return sale > Math.max(entra, 0) ? [Math.max(entra, 0), sale] : null;
}

/** De qué ángulo a qué ángulo se ve, contando desde el rumbo. Solo para lo que está delante. */
function abarca({ x, z, lado }: Objeto, { ojo: [ox, , oz], rumbo }: Camara): Tramo {
  const angulos = [-1, 1].flatMap((i) =>
    [-1, 1].map((j) => Math.atan2(z + (j * lado) / 2 - oz, x + (i * lado) / 2 - ox) - rumbo),
  );
  return [Math.min(...angulos), Math.max(...angulos)];
}

/** Los que dejan ver algo desde ahí. Los muebles no tapan: son demasiado estrechos. */
export function sinTapar(camara: Camara, objetos: readonly Objeto[], rodajas = 600): ReadonlySet<string> {
  const { ojo, rumbo, cabeceo } = camara;
  const [abajo, arriba] = [Math.tan(cabeceo - CAMPO / 2), Math.tan(cabeceo + CAMPO / 2)];
  const abarcan = objetos.map((objeto) => abarca(objeto, camara));
  const desde = Math.max(-APERTURA, Math.min(...abarcan.map(([a]) => a)));
  const hasta = Math.min(APERTURA, Math.max(...abarcan.map(([, b]) => b)));
  const enRodajas = (angulo: number): number => ((angulo - desde) / (hasta - desde)) * rodajas - 0.5;
  const porRodaja = Array.from({ length: rodajas }, (): Objeto[] => []);
  objetos.forEach((objeto, i) => {
    const [a, b] = abarcan[i] ?? [0, 0];
    const ultima = Math.min(rodajas - 1, Math.floor(enRodajas(b)));
    for (let n = Math.max(0, Math.ceil(enRodajas(a))); n <= ultima; n += 1) porRodaja[n]?.push(objeto);
  });
  const vistos = new Set<string>();
  porRodaja.forEach((suyos, n) => {
    const angulo = rumbo + desde + ((n + 0.5) / rodajas) * (hasta - desde);
    const hacia: P2 = [Math.cos(angulo), Math.sin(angulo)];
    const cortados = suyos.flatMap((objeto) => {
      const tramo = corte(objeto, ojo, hacia);
      return tramo === null ? [] : [{ objeto, tramo }];
    });
    let horizonte = -Infinity;
    for (const { objeto, tramo } of cortados.toSorted((uno, otro) => uno.tramo[0] - otro.tramo[0])) {
      const alza = objeto.alto - ojo[1];
      const cima = alza / tramo[alza > 0 ? 0 : 1];
      if (Math.min(cima, arriba) > Math.max(horizonte, abajo)) vistos.add(objeto.id);
      if (objeto.clase === 'edificio') horizonte = Math.max(horizonte, cima);
    }
  });
  return vistos;
}

/** Los puntos donde el contorno tuerce de verdad. */
const sinRectos = (puntos: readonly P2[]): readonly P2[] =>
  puntos.filter(([x, y], i) => {
    const [ax, ay] = puntos.at(i - 1) ?? [x, y];
    const [bx, by] = puntos[(i + 1) % puntos.length] ?? [x, y];
    const largo = Math.hypot(bx - ax, by - ay);
    return largo > 0.01 && Math.abs((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / largo > 0.05;
  });

/** Lo que se ve del suelo a la altura del ojo, hasta la primera fachada o hasta donde acaba el recinto. */
export function sueloALaVista(
  { ojo, rumbo }: Camara,
  objetos: readonly Objeto[],
  [[x0, , z0], [x1, , z1]]: Caja,
): readonly P2[] {
  const [ox, , oz] = ojo;
  const edificios = objetos.filter(({ clase }) => clase === 'edificio');
  const esquinas = [
    ...edificios.map(cajaDe).map(([[a, , b], [c, , d]]) => [a, b, c, d] as const),
    [x0, z0, x1, z1] as const,
  ].flatMap(([a, b, c, d]): readonly P2[] => [
    [a, b],
    [a, d],
    [c, b],
    [c, d],
  ]);
  const angulos = [
    -APERTURA,
    APERTURA,
    ...esquinas
      .map(([x, z]) => Math.atan2(z - oz, x - ox) - rumbo)
      .filter((angulo) => Math.abs(angulo) < APERTURA)
      // A un lado y a otro de cada esquina, que es donde salta lo lejos que se ve.
      .flatMap((angulo) => [angulo - 1e-5, angulo + 1e-5]),
  ].toSorted((a, b) => a - b);
  const bordes = angulos.map((angulo): P2 => {
    const [dx, dz] = [Math.cos(rumbo + angulo), Math.sin(rumbo + angulo)];
    const alBorde = Math.min(((dx > 0 ? x1 : x0) - ox) / dx, ((dz > 0 ? z1 : z0) - oz) / dz);
    const lejos = edificios.reduce(
      (menos, uno) => Math.min(menos, corte(uno, ojo, [dx, dz])?.[0] ?? Infinity),
      alBorde,
    );
    return [ox + dx * lejos, oz + dz * lejos];
  });
  return sinRectos([[ox, oz], ...bordes]);
}

/** De −1 a 1 a lo ancho y a lo alto de la imagen. */
function enLaImagen(camara: Camara, p: P3): P2 {
  const { ojo } = camara;
  const hasta: P3 = [p[0] - ojo[0], p[1] - ojo[1], p[2] - ojo[2]];
  const [x, y, lejos] = ejes(camara).map((eje) => escalar(hasta, eje));
  return [(x ?? 0) / (lejos ?? 1) / MEDIO_ANCHO, (y ?? 0) / (lejos ?? 1) / MEDIO_ALTO];
}
/** A qué altura de la imagen queda el horizonte. */
export const horizonteDe = ({ cabeceo }: Camara): number => Math.tan(-cabeceo) / MEDIO_ALTO;
/** Cuánto baja del horizonte, en la imagen, el suelo que está a tantos metros. */
export const bajaDelHorizonte = ({ ojo: [, alto] }: Camara, lejos: number): number =>
  alto / lejos / MEDIO_ALTO;

/** Lo que cae dentro de la imagen, recortado por sus cuatro bordes. */
const recorta = (contorno: readonly P2[], borde = 1): readonly P2[] =>
  ([0, 1] as const)
    .flatMap((eje) => [1, -1].map((signo) => ({ eje, signo })))
    .reduce<readonly P2[]>(
      (queda, { eje, signo }) =>
        queda.flatMap((punto, i): readonly P2[] => {
          const antes = queda.at(i - 1) ?? punto;
          const [d0, d1] = [borde - antes[eje] * signo, borde - punto[eje] * signo];
          const t = d0 / (d0 - d1);
          const cruza: P2 = [antes[0] + (punto[0] - antes[0]) * t, antes[1] + (punto[1] - antes[1]) * t];
          return [...(d0 >= 0 !== d1 >= 0 ? [cruza] : []), ...(d1 >= 0 ? [punto] : [])];
        }),
      contorno,
    );

/** Media silueta de un árbol del programa, de abajo arriba: cuánto se aparta de su eje, y a qué altura. */
const SILUETA: readonly P2[] = [
  [0.12, 0],
  [0.12, 0.28],
  ...[0.3, 0.42, 0.55, 0.68, 0.8, 0.9, 0.97].map((v): P2 => [0.5 * Math.sin((Math.PI * (v - 0.1)) / 0.9), v]),
];

/** Cuántos pisos tiene, para que las ventanas salgan casi cuadradas. En cada piso hay tres. */
export const pisosDe = ({ lado, alto }: Pick<Objeto, 'lado' | 'alto'>): number =>
  Math.max(2, Math.round(alto / (lado * 0.36)));

/** Lo que se aparta la malla basta de la buena, en píxeles de la imagen. Si no llega a uno, vale la basta. */
export function vaBasto(objeto: Objeto, { ojo: [x, , z] }: Camara): boolean {
  const [[x0, , z0], [x1, , z1]] = cajaDe(objeto);
  const lejos = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1));
  return (0.014 * Math.max(objeto.lado, objeto.alto) * 360) / (2 * lejos * MEDIO_ALTO) < 1;
}

export interface Cara {
  readonly id: string;
  readonly objeto: Objeto;
  readonly costado: boolean;
  readonly contorno: readonly P2[];
  /** Las que se distinguen, si lleva la malla buena. */
  readonly ventanas: readonly (readonly P2[])[];
  /** A cuántos metros está. */
  readonly lejos: number;
}
/** Las fachadas y los árboles como salen en la imagen, de lejos a cerca: cada uno tapa a los de antes. */
export function carasDe(camara: Camara, objetos: readonly Objeto[]): readonly Cara[] {
  const [ox, , oz] = camara.ojo;
  const anchoDe = (contorno: readonly P2[]): number => {
    const aLoAncho = contorno.map(([x]) => x);
    return Math.max(...aLoAncho) - Math.min(...aLoAncho);
  };
  /** De una fachada que empieza en `p` y sigue hacia `u`. */
  const ventanas = (objeto: Objeto, [x, , z]: P3, [ux, uz]: P2): readonly (readonly P2[])[] => {
    if (vaBasto(objeto, camara)) return [];
    const pisos = pisosDe(objeto);
    return Array.from({ length: 3 * pisos }, (_, i) => {
      const [columna, piso] = [i % 3, Math.floor(i / 3)];
      const en = (a: number, v: number): P3 => [
        x + ((ux * (columna + a)) / 3) * objeto.lado,
        ((piso + v) / pisos) * objeto.alto,
        z + ((uz * (columna + a)) / 3) * objeto.lado,
      ];
      const suyos = [en(0.25, 0.3), en(0.25, 0.75), en(0.75, 0.75), en(0.75, 0.3)];
      return recorta(
        suyos.map((p) => enLaImagen(camara, p)),
        0.985,
      );
    }).filter((contorno) => contorno.length > 2 && anchoDe(contorno) > 0.01);
  };
  const cara = (
    objeto: Objeto,
    costado: boolean,
    puntos: readonly P3[],
    huecos: readonly (readonly P2[])[] = [],
  ): readonly Cara[] => {
    const contorno = recorta(puntos.map((p) => enLaImagen(camara, p)));
    // Lo que no llega a medio píxel no se vería.
    if (contorno.length < 3 || anchoDe(contorno) < 0.006) return [];
    const [[x0, , z0], [x1, , z1]] = cajaDe(objeto);
    const lejos = Math.hypot(Math.max(x0 - ox, 0, ox - x1), Math.max(z0 - oz, 0, oz - z1));
    const id = `${objeto.id}/${costado ? 'costado' : 'frente'}`;
    return [{ id, objeto, costado, contorno, ventanas: huecos, lejos }];
  };
  return objetos
    .flatMap((objeto): readonly Cara[] => {
      const [[x0, , z0], [x1, alto, z1]] = cajaDe(objeto);
      if (objeto.clase === 'mueble') {
        const lado = (signo: number): readonly P3[] =>
          SILUETA.map(([sale, v]) => [objeto.x, v * alto, objeto.z + signo * sale * objeto.lado]);
        return cara(objeto, false, [...lado(-1), ...lado(1).toReversed()]);
      }
      const z = objeto.z > oz ? z0 : z1;
      return [
        ...cara(
          objeto,
          true,
          [
            [x0, 0, z],
            [x0, alto, z],
            [x1, alto, z],
            [x1, 0, z],
          ],
          ventanas(objeto, [x0, 0, z], [1, 0]),
        ),
        ...cara(
          objeto,
          false,
          [
            [x0, 0, z0],
            [x0, alto, z0],
            [x0, alto, z1],
            [x0, 0, z1],
          ],
          ventanas(objeto, [x0, 0, z0], [0, 1]),
        ),
      ];
    })
    .toSorted((una, otra) => otra.lejos - una.lejos);
}

/** Un nodo del árbol de cajas: qué manzanas encierra y qué se decide al probar su caja. */
export interface Rama {
  readonly columnas: Tramo;
  readonly filas: Tramo;
  readonly nivel: number;
  readonly donde: Donde;
}
/** Los nodos que se prueban. Los que caen enteros a un lado o a otro no se abren. */
export function baja(
  camara: Camara,
  columnas: Tramo = COLUMNAS,
  filas: Tramo = FILAS,
  nivel = 0,
): readonly [Rama, ...Rama[]] {
  const suyos = BARRIO.filter(
    ({ columna, fila }) =>
      columna >= columnas[0] && columna < columnas[1] && fila >= filas[0] && fila < filas[1],
  ).map(cajaDe);
  const caja: Caja = [
    [Math.min(...suyos.map(([[x]]) => x)), 0, Math.min(...suyos.map(([[, , z]]) => z))],
    [
      Math.max(...suyos.map(([, [x]]) => x)),
      Math.max(...suyos.map(([, [, y]]) => y)),
      Math.max(...suyos.map(([, [, , z]]) => z)),
    ],
  ];
  const donde = delanteDe(camara)(caja);
  const yo = { columnas, filas, nivel, donde };
  const [ancho, fondo] = [columnas[1] - columnas[0], filas[1] - filas[0]];
  if (donde !== 'corta' || ancho * fondo === 1) return [yo];
  const medio = ancho > fondo ? columnas[0] + Math.ceil(ancho / 2) : filas[0] + Math.ceil(fondo / 2);
  const mitades =
    ancho > fondo
      ? ([
          [[columnas[0], medio], filas],
          [[medio, columnas[1]], filas],
        ] as const)
      : ([
          [columnas, [filas[0], medio]],
          [columnas, [medio, filas[1]]],
        ] as const);
  return [yo, ...mitades.flatMap(([c, f]) => baja(camara, c, f, nivel + 1))];
}
