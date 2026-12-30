/**
 * Lo que casi todas las láminas acaban escribiendo: tarjetas en las que cabe su letra, filas de celdas, bandejas a la
 * medida de lo que llevan, flechas, árboles y la cámara desde la que se ve todo. Todo da sólidos corrientes, que se
 * pueden cambiar uno a uno con `{ ...solido, luz: 1 }`.
 */
import { cuaternion, girar, suma } from './algebra.ts';
import { anchoDeLetra, camaraDe, proyectar } from './camara.ts';
import type { Impreso, Material, Montaje, Pose, Solido, V3 } from './montaje.ts';

/** Lo que cualquiera de estas formas deja añadir. */
export type Mas = Partial<
  Pick<
    Solido,
    'ejemplar' | 'giro' | 'tono' | 'canto' | 'luz' | 'aparte' | 'turno' | 'corta' | 'impresos' | 'minimo'
  >
>;

export const caja = (
  id: string,
  pieza: string | null,
  en: V3,
  mide: V3,
  material: Material,
  mas: Mas = {},
): Solido => ({ id, ...(pieza !== null && { pieza }), forma: 'caja', en, mide, material, ...mas });

/** Un renglón impreso. En código, salvo que se diga otra cosa: casi todo lo que se rotula es un nombre o un valor. */
export const letra = (
  texto: string,
  cuerpo: number,
  en: Impreso['en'] = [0, 0],
  mas: Partial<Pick<Impreso, 'tinta' | 'letra'>> = {},
): Impreso => ({ texto, en, cuerpo, letra: 'codigo', ...mas });

/** El renglón, de alto, y el aire que queda alrededor de la letra, en veces su cuerpo. */
const RENGLON = 1.25;
const AIRE = 0.6;

export interface Placa extends Omit<Mas, 'impresos' | 'giro'> {
  /** De arriba abajo. Un renglón vacío deja su hueco. */
  readonly renglones?: readonly string[];
  readonly cuerpo?: number;
  readonly letra?: Impreso['letra'];
  readonly tinta?: Impreso['tinta'];
  /** Los grados que se echa hacia atrás, como un atril. Con 0 está a plomo. */
  readonly echada?: number;
}

/**
 * Una placa de pie, con la letra de cara a quien lee. Se apoya en el canto de abajo de su espalda, que es `en`, y mide
 * de ancho, de alto y de grueso.
 */
export function dePie(
  id: string,
  pieza: string | null,
  [x, y, z]: V3,
  [ancho, alto, grueso]: V3,
  material: Material,
  { renglones = [], cuerpo = 1, letra: cual = 'codigo', tinta, echada = 0, ...mas }: Placa = {},
): Solido {
  const atras = (echada * Math.PI) / 180;
  const centro: V3 = [x, y + (alto / 2) * Math.cos(atras), z - (alto / 2) * Math.sin(atras)];
  return caja(id, pieza, centro, [ancho, grueso, alto], material, {
    ...mas,
    giro: [90 - echada, 0, 0],
    impresos: impresosDe(renglones, cuerpo, cual, tinta),
  });
}

/** Unos renglones, uno debajo de otro y en medio de su cara. */
const impresosDe = (
  renglones: readonly string[],
  cuerpo: number,
  cual: Impreso['letra'],
  tinta: Impreso['tinta'],
): readonly Impreso[] =>
  renglones.flatMap((texto, i) =>
    texto === ''
      ? []
      : [
          letra(texto, cuerpo, [0, (i - (renglones.length - 1) / 2) * RENGLON * cuerpo], {
            ...(cual !== undefined && { letra: cual }),
            ...(tinta !== undefined && { tinta }),
          }),
        ],
  );

export interface Tarjeta {
  /** De arriba abajo. Un renglón vacío deja su hueco. */
  readonly renglones: readonly string[];
  readonly cuerpo?: number;
  /** Lo que mide como poco, para que varias salgan iguales. Si la letra no cabe, crece. */
  readonly ancho?: number;
  readonly fondo?: number;
  readonly grosor?: number;
  readonly material?: Material;
  readonly letra?: Impreso['letra'];
  readonly tinta?: Impreso['tinta'];
}

/** Lo que mide una tarjeta con esos renglones, a lo ancho y a lo hondo. */
export const medidaDe = ({
  renglones,
  cuerpo = 1,
  ancho = 0,
  fondo = 0,
}: Tarjeta): readonly [number, number] => [
  Math.max(ancho, ...renglones.map((uno) => anchoDeLetra(uno, cuerpo) + 2 * AIRE * cuerpo)),
  Math.max(fondo, (renglones.length * RENGLON + AIRE) * cuerpo),
];

/** Una ficha con letra encima. Mide lo que pide su letra, así que no se sale nunca. */
export function tarjeta(id: string, pieza: string | null, en: V3, que: Tarjeta, mas: Mas = {}): Solido {
  const { renglones, cuerpo = 1, grosor = 0.4, material = 'papel', letra: cual = 'codigo', tinta } = que;
  const [ancho, fondo] = medidaDe(que);
  return caja(id, pieza, en, [ancho, grosor, fondo], material, {
    impresos: impresosDe(renglones, cuerpo, cual, tinta),
    ...mas,
  });
}

/** Lo que se inclina una cartela hacia quien lee, en grados. Tumbada, su letra sale aplastada y no se lee de lejos. */
const INCLINADA = 35;

export interface Cartela extends Tarjeta {
  /** Lo que se levanta del suelo por delante, para que no la tape lo que tiene delante. */
  readonly alza?: number;
}

/** Un letrero inclinado, con su pie detrás. `en` es donde se apoya. */
export function cartela(
  id: string,
  pieza: string | null,
  [x, y, z]: V3,
  { alza = 0, grosor = 0.18, ...que }: Cartela,
  mas: Mas = {},
): readonly Solido[] {
  const { cuerpo = 1 } = que;
  const [ancho, fondo] = medidaDe(que);
  const alto = alza + (fondo / 2) * Math.sin((INCLINADA * Math.PI) / 180);
  const grueso = 0.3 * cuerpo;
  return [
    tarjeta(id, pieza, [x, y + alto, z], { ...que, grosor }, { ...mas, giro: [INCLINADA, 0, 0] }),
    caja(`${id}/pie`, pieza, [x, y, z - grueso / 2], [ancho * 0.6, alto, grueso], 'aluminio', {
      ...mas,
      luz: 0,
      impresos: [],
    }),
  ];
}

/**
 * La misma pieza en cuesta, de cara a quien lee: tumbada, su letra se vería a la mitad de alto. Lo que era el centro de
 * su base pasa a ser el de su borde de delante, y desde ahí sube hacia atrás.
 */
export function enCuesta(solido: Solido, grados = 35): Solido {
  if (!('mide' in solido)) throw new RangeError(`«${solido.id}» no tiene una cara que inclinar`);
  const [x, y, z] = solido.en;
  const angulo = (grados * Math.PI) / 180;
  const medio = solido.mide[2] / 2;
  return {
    ...solido,
    en: [x, y + medio * Math.sin(angulo), z - medio * Math.cos(angulo)],
    giro: [grados, 0, 0],
  };
}

export interface Carrete {
  readonly ancho?: number;
  readonly alto?: number;
  readonly cuerpo?: number;
  /** Echado, con la letra de cara a quien lee. */
  readonly tumbado?: boolean;
}

/** Un hilo de ejecución: un carrete con su letra. Si está parado o dormido, está tumbado. `en` es donde se apoya. */
export function carrete(
  id: string,
  pieza: string | null,
  dice: string,
  [x, y, z]: V3,
  { ancho = 2.2, alto = 1.6, cuerpo = 1.6, tumbado = false }: Carrete = {},
  mas: Mas = {},
): readonly Solido[] {
  const tapa = 0.24;
  const vuelta = (alto - 2 * tapa) / 4;
  const disco = (cual: string, sube: number, mide: V3): Solido => ({
    ...{ id: `${id}/${cual}`, forma: 'cilindro', material: 'carton', tono: 0.1, mide },
    ...(pieza !== null && { pieza }),
    en: tumbado ? [x, y + ancho / 2, z - alto / 2 + sube] : [x, y + sube, z],
    ...(tumbado && { giro: [90, 0, 0] }),
    ...mas,
  });
  return [
    disco('abajo', 0, [ancho, tapa, ancho]),
    {
      ...disco('vueltas', tapa + 0.02, [ancho - 0.7, vuelta - 0.03, ancho - 0.7]),
      material: 'cobre',
      copias: tumbado
        ? { cuantas: [1, 1, 4], paso: [0, 0, vuelta] }
        : { cuantas: [1, 4, 1], paso: [0, vuelta, 0] },
    },
    {
      ...disco('arriba', alto - tapa, [ancho, tapa, ancho]),
      impresos: [letra(dice, cuerpo, [0, 0], { letra: 'interfaz' })],
    },
  ];
}

export interface Atril {
  /** Lo que se gira lo que se apoya en él. */
  readonly giro: V3;
  /** El punto que está a `x` del centro, a `sube` del borde de delante, cuesta arriba, y a `encima` del tablero. */
  readonly punto: (x: number, sube: number, encima?: number) => V3;
}

/**
 * Un plano en cuesta, de cara a quien lee, para apoyar en él filas de casillas y de fichas. `en` es el centro de su borde de
 * delante. Se pone cada cosa en su `punto`, que es el centro de su base, y con su `giro`.
 */
export function atril([x0, y0, z0]: V3, grados = 35): Atril {
  const angulo = (grados * Math.PI) / 180;
  const [seno, coseno] = [Math.sin(angulo), Math.cos(angulo)];
  return {
    giro: [grados, 0, 0],
    punto: (x, sube, encima = 0) => [
      x0 + x,
      y0 + sube * seno + encima * coseno,
      z0 - sube * coseno + encima * seno,
    ],
  };
}

/** Los sitios de `cuantos` puestos a la misma distancia, con el centro de la fila en `centro`. */
export const enFila = (
  cuantos: number,
  paso: number,
  centro: V3 = [0, 0, 0],
  eje: 'x' | 'z' = 'x',
): readonly V3[] =>
  Array.from({ length: cuantos }, (_, i): V3 => {
    const corre = (i - (cuantos - 1) / 2) * paso;
    return eje === 'x'
      ? [centro[0] + corre, centro[1], centro[2]]
      : [centro[0], centro[1], centro[2] + corre];
  });

export interface Celda {
  readonly pieza?: string;
  readonly texto?: string;
  readonly luz?: number;
  readonly material?: Material;
  readonly tono?: number;
}

export interface Celdas {
  readonly celdas: readonly Celda[];
  readonly centro: V3;
  /** Lo que mide cada una como poco. Si a alguna no le cabe la letra, crecen todas. */
  readonly mide?: V3;
  readonly cuerpo?: number;
  readonly hueco?: number;
  /** Lo que se escribe delante de cada una, sobre la mesa: direcciones, posiciones… */
  readonly alPie?: (i: number) => string;
}

/** Una fila de celdas: bytes, palabras de memoria, registros, las casillas de una cola. Su `id` es `id/0`, `id/1`… */
export function celdas(
  id: string,
  pieza: string | null,
  { celdas: suyas, centro, mide = [2, 0.8, 2], cuerpo = 0.9, hueco = 0.15, alPie }: Celdas,
  mas: Mas = {},
): readonly Solido[] {
  const ancho = Math.max(
    mide[0],
    ...suyas.map(({ texto = '' }) => (texto === '' ? 0 : anchoDeLetra(texto, cuerpo) + AIRE * cuerpo)),
    ...suyas.map((_, i) => (alPie === undefined ? 0 : anchoDeLetra(alPie(i), cuerpo * 0.8) + AIRE * cuerpo)),
  );
  const sitios = enFila(suyas.length, ancho + hueco, centro);
  return suyas.flatMap((una, i) => {
    const en = sitios[i] ?? centro;
    const suya = una.pieza ?? pieza;
    return [
      caja(`${id}/${String(i)}`, suya, en, [ancho, mide[1], mide[2]], una.material ?? 'papel', {
        tono: una.tono ?? (i % 2 === 0 ? 0 : -0.12),
        luz: una.luz ?? 0,
        impresos: una.texto === undefined || una.texto === '' ? [] : [letra(una.texto, cuerpo)],
        ...mas,
      }),
      ...(alPie === undefined
        ? []
        : [
            caja(
              `${id}/${String(i)}/pie`,
              suya,
              [en[0], en[1], en[2] + mide[2] / 2 + cuerpo * 0.7],
              [ancho, 0.05, cuerpo],
              'papel',
              { ...mas, impresos: [letra(alPie(i), cuerpo * 0.8)] },
            ),
          ]),
    ];
  });
}

const combinar = (xs: readonly number[], ys: readonly number[], zs: readonly number[]): readonly V3[] =>
  xs.flatMap((x) => ys.flatMap((y) => zs.map((z): V3 => [x, y, z])));

/** De dónde a dónde llegan unos sólidos, ya girados y con sus copias. De un hilo cuentan sus dos puntas. */
export function limites(solidos: readonly Solido[]): readonly [minimo: V3, maximo: V3] {
  const puntos = solidos.flatMap((solido): readonly V3[] => {
    const { en, giro, copias } = solido;
    if (solido.forma === 'hilo') return [en, solido.hasta];
    if (solido.forma === 'nube' || solido.forma === 'hoja') return [en];
    const [ancho, alto, fondo] = solido.mide;
    const gira = giro === undefined ? null : cuaternion(giro);
    const esquinas = combinar([-ancho / 2, ancho / 2], [0, alto], [-fondo / 2, fondo / 2]).map((esquina) =>
      gira === null ? esquina : girar(esquina, gira),
    );
    /** Lo que se aparta la última copia de la primera. Cada una gira en su sitio, y la fila no gira con ellas. */
    const hastaLaUltima = (eje: 0 | 1 | 2): readonly number[] => {
      const ultima = ((copias?.cuantas[eje] ?? 1) - 1) * (copias?.paso[eje] ?? 0);
      return ultima === 0 ? [0] : [0, ultima];
    };
    return combinar(hastaLaUltima(0), hastaLaUltima(1), hastaLaUltima(2)).flatMap((aparte) =>
      esquinas.map((esquina) => suma(suma(en, aparte), esquina)),
    );
  });
  const de = (eje: 0 | 1 | 2, cual: (...n: readonly number[]) => number): number =>
    cual(...puntos.map((p) => p[eje]));
  return [
    [de(0, Math.min), de(1, Math.min), de(2, Math.min)],
    [de(0, Math.max), de(1, Math.max), de(2, Math.max)],
  ];
}

/** La bandeja en la que se apoyan: los rodea a todos, con un margen, y queda justo debajo. */
export function bandeja(
  id: string,
  pieza: string | null,
  encima: readonly Solido[],
  {
    margen = 0.6,
    grosor = 0.4,
    material = 'carton',
  }: { readonly margen?: number; readonly grosor?: number; readonly material?: Material } = {},
  mas: Mas = {},
): Solido {
  const [[x0, y0, z0], [x1, , z1]] = limites(encima);
  return caja(
    id,
    pieza,
    [(x0 + x1) / 2, y0 - grosor, (z0 + z1) / 2],
    [x1 - x0 + 2 * margen, grosor, z1 - z0 + 2 * margen],
    material,
    mas,
  );
}

export interface Flecha {
  readonly radio?: number;
  readonly arco?: number;
  /** Recogida en su principio, si lo que cuenta no es verdad todavía. Así se la ve salir. */
  readonly tendida?: boolean;
  readonly material?: Material;
}

/** Un hilo con una bola en la punta: a quién apunta, quién llama a quién, por dónde va un mensaje. */
export function flecha(
  id: string,
  pieza: string | null,
  de: V3,
  a: V3,
  { radio = 0.08, arco = 0.9, tendida = true, material = 'cobre' }: Flecha = {},
  mas: Mas = {},
): readonly Solido[] {
  const punta: V3 = tendida ? a : [de[0], de[1] + 0.01, de[2]];
  const comun = { ...(pieza !== null && { pieza }), material, luz: tendida ? 1 : 0, ...mas };
  const bola = tendida ? radio * 4 : 0.002;
  return [
    {
      ...comun,
      id,
      forma: 'hilo',
      en: de,
      hasta: punta,
      radio: tendida ? radio : 0.001,
      arco: tendida ? arco : 0,
    },
    {
      ...comun,
      id: `${id}/punta`,
      forma: 'esfera',
      en: [punta[0], punta[1] - bola / 2, punta[2]],
      mide: [bola, bola, bola],
    },
  ];
}

/**
 * Una flecha que va por donde se le dice y dobla en cada punto, para rodear lo que lleva letra. Al revés que `flecha`,
 * recogida espera donde acaba.
 */
export function flechaConCodos(
  id: string,
  pieza: string | null,
  puntos: readonly V3[],
  { radio = 0.08, tendida = true, material = 'cobre' }: Omit<Flecha, 'arco'> = {},
  mas: Mas = {},
): readonly Solido[] {
  const [x, y, z] = puntos.at(-1) ?? [0, 0, 0];
  const comun = { ...(pieza !== null && { pieza }), material, luz: tendida ? 1 : 0, ...mas };
  return puntos.slice(1).flatMap((punta, i): readonly Solido[] => {
    const de: V3 = tendida ? (puntos[i] ?? punta) : [x, y - 0.1, z];
    const a: V3 = tendida ? punta : [x, y - 0.09, z];
    const ultima = i === puntos.length - 2;
    const bola = tendida ? radio * (ultima ? 4 : 2) : 0.002;
    return [
      { ...comun, id: `${id}/${String(i)}`, forma: 'hilo', en: de, hasta: a, radio: tendida ? radio : 0.001 },
      {
        ...comun,
        id: `${id}/${ultima ? 'punta' : `codo-${String(i)}`}`,
        forma: 'esfera',
        en: [a[0], a[1] - bola / 2, a[2]],
        mide: [bola, bola, bola],
      },
    ];
  });
}

export interface Rama {
  readonly id: string;
  readonly hijos?: readonly Rama[];
}

/**
 * Dónde va cada nodo de un árbol, por su `id`: la raíz al fondo, y cada nivel más cerca de quien mira. Las hojas se
 * reparten a la misma distancia y cada padre queda en medio de sus hijos.
 */
export function sitiosDelArbol(
  raiz: Rama,
  { entreHojas, entreNiveles, centro = [0, 0, 0] }: { entreHojas: number; entreNiveles: number; centro?: V3 },
): ReadonlyMap<string, V3> {
  const enX = new Map<string, readonly [x: number, nivel: number]>();
  let hojas = 0;
  let hondo = 0;
  const poner = ({ id, hijos = [] }: Rama, nivel: number): number => {
    if (enX.has(id)) throw new RangeError(`El árbol tiene dos nodos que se llaman «${id}»`);
    enX.set(id, [0, nivel]);
    hondo = Math.max(hondo, nivel);
    const suyas = hijos.map((hijo) => poner(hijo, nivel + 1));
    const [primera, ultima] = [suyas[0], suyas.at(-1)];
    const x = primera === undefined || ultima === undefined ? hojas++ : (primera + ultima) / 2;
    enX.set(id, [x, nivel]);
    return x;
  };
  poner(raiz, 0);
  return new Map(
    [...enX].map(([id, [x, nivel]]): [string, V3] => [
      id,
      [
        centro[0] + (x - (hojas - 1) / 2) * entreHojas,
        centro[1],
        centro[2] + (nivel - hondo / 2) * entreNiveles,
      ],
    ]),
  );
}

/** El teléfono aprieta a lo ancho y el libro abierto a lo alto, porque allí la cámara no abre el campo. */
const MARCOS = [
  { ancho: 340, alto: 323 },
  { ancho: 1108, alto: 324 },
] as const;

/** La pose más cercana desde la que se ven enteros unos sólidos, con algo de aire. */
export function verTodo(
  solidos: readonly Solido[],
  {
    grados = -20,
    altura = 42,
    aire = 0.04,
  }: Partial<Pick<Pose, 'grados' | 'altura'>> & { aire?: number } = {},
): Pose {
  const [[x0, y0, z0], [x1, y1, z1]] = limites(solidos);
  const mira: V3 = [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2];
  const esquinas = [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [z0, z1].map((z): V3 => [x, y, z])));
  const cabe = (distancia: number): boolean =>
    MARCOS.every((marco) => {
      const camara = camaraDe({ mira, distancia, grados, altura }, marco);
      return esquinas.every((esquina) => {
        const { x, y, fondo } = proyectar(camara, esquina);
        return fondo > 0 && x >= aire && x <= 1 - aire && y >= aire && y <= 1 - aire;
      });
    });
  let lejos = 1;
  while (!cabe(lejos)) {
    lejos *= 2;
    if (lejos > 1e9) throw new RangeError('No hay ninguna distancia desde la que se vea todo');
  }
  let cerca = lejos / 2;
  for (let vez = 0; vez < 20; vez += 1) {
    const medio = (cerca + lejos) / 2;
    if (cabe(medio)) lejos = medio;
    else cerca = medio;
  }
  return { mira, distancia: lejos, grados, altura };
}

/** `estadoDelPaso` a partir de una lista de estados por recorrido. Un paso que no está es un error, y lo dice. */
export const pasosDe =
  <Estado>(pasos: Readonly<Record<string, readonly Estado[]>>) =>
  (recorrido: string, paso: number): Estado => {
    const estado = pasos[recorrido]?.[paso];
    if (estado === undefined)
      throw new RangeError(`El montaje no conoce el paso ${String(paso + 1)} de «${recorrido}»`);
    return estado;
  };

/** Un montaje con la cámara puesta sola. `metros` es 1e-2 en lo que no tiene tamaño, como un árbol de sintaxis. */
export const conCamara = (
  solidos: readonly Solido[],
  { metros = 1e-2, ...mirar }: { metros?: number } & Parameters<typeof verTodo>[1] = {},
): Montaje => ({ metros, pose: verTodo(solidos, mirar), solidos });
