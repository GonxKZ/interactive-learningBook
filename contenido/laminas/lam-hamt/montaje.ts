/**
 * El árbol de las palabras, en una grada. Arriba, la máquina que saca el hash de una palabra y sus 32 bits en grupos de
 * cinco. Cada nodo es una tabla en cuesta con su mapa, un bit por rama, y debajo los huecos, uno por cada bit levantado.
 * De un hueco sale un hilo de cobre, que es una dirección, y llega a una pareja o a otro nodo.
 *
 * A la raíz de ahora los hilos le salen hacia delante, y a la de antes, hacia atrás. En medio quedan las parejas, y las que
 * tienen un hilo por cada lado son de las dos versiones. En verde va lo que se ha hecho para la de ahora.
 */
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, conCamara, flecha, flechaConCodos, letra } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { esFila, esNodo, esPareja, gruposDe, GRUPOS, POR_GRUPO, ramaDe, RAMAS, unosDe } from './arbol.ts';
import type { Fila, Hueco, Nodo, Pareja } from './arbol.ts';
import { CUATRO, FUNCIONES, IGUALES, REPOSO } from './situaciones.ts';
import type { Estado, Sitio } from './situaciones.ts';

export { estadoDelPaso, REPOSO } from './situaciones.ts';
export type { Estado } from './situaciones.ts';

/* ---- Tablas en cuesta ---- */

const CUESTA = 35;
const [SENO, COSENO] = [Math.sin((CUESTA * Math.PI) / 180), Math.cos((CUESTA * Math.PI) / 180)] as const;
/** Lo que se corre desde el centro de la tabla, lo que sube desde su pie y lo que sale de su cara. */
type EnLaTabla = readonly [corre: number, sube: number, sale: number];
const punto = ([x, y, z]: V3, [corre, sube, sale]: EnLaTabla): V3 => [
  x + corre,
  y + sube * SENO + sale * COSENO,
  z - sube * COSENO + sale * SENO,
];
const enCuesta = (
  id: string,
  pieza: string,
  pie: V3,
  en: EnLaTabla,
  mide: V3,
  material: Material,
  mas: Mas = {},
): Solido => caja(id, pieza, punto(pie, en), mide, material, { ...mas, giro: [CUESTA, 0, 0] });

const CUERPO = 1.15;
const TABLA = 0.3;
const FICHA = { alto: 1.3, grueso: 0.3 } as const;
const loQueMide = (texto: string, aire = 0.45): number => anchoDeLetra(texto, CUERPO) + aire;
const escrito = (texto: string, mas: Partial<Impreso> = {}): Mas => ({
  impresos: [{ ...letra(texto, CUERPO), ...mas }],
});
const CLARO = { tinta: 'claro' } as const;

/** Si algo está encendido: basta con que se nombre el principio de su `id`. */
const luzDe =
  ({ luce }: Estado) =>
  (id: string): number =>
    luce.some((una) => id === una || id.startsWith(`${una}/`)) ? 1 : 0;
type Luz = ReturnType<typeof luzDe>;
/** Una tabla entera encendida taparía con su luz lo que lleva encima. */
const DE_TABLA = 0.35;

/* ---- La grada ---- */

const MITAD = 14.4;
const FONDO = -14;
const escalon = (
  cual: string,
  [desde, hasta]: readonly [number, number],
  [suelo, techo]: readonly [number, number],
  [detras, delante]: readonly [number, number],
): Solido =>
  caja(
    `grada/${cual}`,
    null,
    [(desde + hasta) / 2, suelo, (detras + delante) / 2],
    [hasta - desde, techo - suelo, delante - detras],
    'carton',
    { canto: 0.1, tono: suelo * 0.04 },
  );
const DE_LADO_A_LADO = [-MITAD - 0.3, MITAD + 0.3] as const;
const laGrada: readonly Solido[] = [
  escalon('mesa', DE_LADO_A_LADO, [-0.4, 0], [FONDO, 0.35]),
  escalon('abajo', DE_LADO_A_LADO, [0, 1], [FONDO, -1.5]),
  escalon('parejas', DE_LADO_A_LADO, [1, 2.4], [FONDO, -4.4]),
  escalon('raiz', DE_LADO_A_LADO, [2.4, 4.2], [FONDO, -7.5]),
  escalon('hash', DE_LADO_A_LADO, [4.2, 6.6], [FONDO, -10.9]),
];
/** Lo que se le añade al escalón de las parejas para que se apoye en él un nodo, que es más hondo. */
const bajoElNodo = (cual: 'hijo' | 'nieto', desde: number, hasta: number): Solido =>
  escalon(cual, [desde, hasta], [1, 2.4], [-4.4, -2.95]);
/** Entre la tabla del nodo de abajo y la de antes queda un paso, por el que van los hilos que cruzan. */
const PASILLO = -2.4;
/** Dónde se apoya lo que va suelto en cada escalón. */
const APOYO = {
  delante: { y: 0, z: 0 },
  abajo: { y: 1, z: -1.7 },
  parejas: { y: 2.4, z: -5.7 },
} as const;
type Apoyo = (typeof APOYO)[keyof typeof APOYO];

/* ---- Las parejas ---- */

const idDe = ({ clave, vale }: Pareja): string => `pareja/${clave}/${String(vale)}`;
/** En las de un número solo va la clave, y muy apretada: si hay diecisiete, solo se lee la última. */
const deNumero = ({ clave }: Pareja): boolean => /^\d/u.test(clave);
const anchosDe = (pareja: Pareja): readonly [clave: number, valor: number] =>
  deNumero(pareja)
    ? [pareja.clave === '16' ? 1.75 : 0.62, 0]
    : [loQueMide(pareja.clave), loQueMide(String(pareja.vale), 0.35)];
const anchoDe = (pareja: Pareja): number => anchosDe(pareja)[0] + anchosDe(pareja)[1];

interface DePareja {
  readonly pieza: string;
  readonly pie: V3;
  readonly nueva: boolean;
  /** Lo que sobresale de la tabla en la que va, si va en una. */
  readonly sale?: number;
}
/** La clave en papel y, pegado a ella, su valor. */
function laPareja(pareja: Pareja, { pieza, pie, nueva, sale = 0 }: DePareja, luz: Luz): readonly Solido[] {
  const id = idDe(pareja);
  const [clave, valor] = anchosDe(pareja);
  const ficha = (cual: string, corre: number, ancho: number, material: Material, que: Mas): Solido =>
    enCuesta(
      `${id}/${cual}`,
      pieza,
      pie,
      [corre, FICHA.alto / 2, sale],
      [ancho, FICHA.grueso, FICHA.alto],
      material,
      { luz: luz(id), aparte: [0, 0.5, 0.4], ...que },
    );
  const seLee = !deNumero(pareja) || pareja.clave === '16';
  return [
    ficha(
      'clave',
      -valor / 2,
      clave - 0.04,
      nueva ? 'laca' : 'papel',
      seLee ? escrito(pareja.clave, nueva ? CLARO : {}) : {},
    ),
    ...(valor === 0 ? [] : [ficha('valor', clave / 2, valor, 'resina', escrito(String(pareja.vale), CLARO))]),
  ];
}

/** El centro de cada ficha de una fila, en medio de su trozo de grada. A lo ancho, cada una pide lo suyo. */
function repartidas(
  parejas: readonly Pareja[],
  [desde, hasta]: readonly [number, number],
  maximo = 1.4,
): readonly number[] {
  const anchos = parejas.map(anchoDe);
  const ocupan = anchos.reduce((suma, uno) => suma + uno, 0);
  const aire = Math.min(maximo, (hasta - desde - ocupan) / Math.max(1, parejas.length - 1));
  let va = (desde + hasta - ocupan - aire * (parejas.length - 1)) / 2;
  return anchos.map((uno) => {
    const centro = va + uno / 2;
    va += uno + aire;
    return centro;
  });
}

/* ---- Qué va en cada sitio ---- */

/** Cómo se reparte la tabla de un nodo. Lo que va a lo ancho se cuenta desde su centro, y lo que sube, desde su pie. */
interface Puesto {
  readonly pie: V3;
  readonly ancho: number;
  readonly largo: number;
  /** El borde derecho del mapa. */
  readonly acaba: number;
  readonly bit: number;
  readonly filas: { readonly huecos: number; readonly numeros: number | null; readonly bits: number };
  /** El centro de la fila de huecos. */
  readonly huecos: number;
}
const MUCHOS = RAMAS / 2;
const BIT = 0.75;
const HUECO = 2.2;
const DE_UN_NODO = {
  ancho: 11.4,
  largo: 4.1,
  acaba: 5.5,
  bit: 0.344,
  filas: { huecos: 0.85, numeros: 2.25, bits: 3.35 },
  huecos: 0,
} as const;
const PUESTOS: Readonly<Record<Sitio, Puesto>> = {
  ahora: {
    ...DE_UN_NODO,
    pie: [0, 4.2, -7.6],
    ancho: 2 * MITAD,
    largo: 4.2,
    acaba: MITAD - 0.2,
    bit: BIT,
    huecos: 4.6,
  },
  hijo: { ...DE_UN_NODO, pie: [-8.75, 2.4, -3.1] },
  nieto: { ...DE_UN_NODO, pie: [8.6, 2.4, -3.1] },
  antes: {
    pie: [6.3, 1, -1.7],
    ancho: 16.2,
    largo: 3.05,
    acaba: 7.9,
    bit: 0.362,
    filas: { huecos: 2.25, numeros: null, bits: 0.85 },
    huecos: 1.8,
  },
};
/** Lo que se corre el centro de un bit. El 0 está a la derecha, como en el hash. */
const enElBit = ({ acaba, bit }: Puesto, cual: number): number => acaba - (cual + 0.5) * bit;
/** Y el de un hueco. Si son muchos van apretados, y el 0, pegado a la derecha. */
const enElHueco = ({ acaba, huecos }: Puesto, cual: number, cuantos: number): number =>
  cuantos < MUCHOS ? huecos + ((cuantos - 1) / 2 - cual) * HUECO : acaba - (cual + 0.5) * BIT;

interface Reparto {
  readonly hijo: Nodo | null;
  readonly nieto: Nodo | null;
  readonly fila: Fila | null;
  /** Las parejas que hay en los nodos, por su nombre, y dónde se apoya cada una. */
  readonly pies: ReadonlyMap<string, readonly [Pareja, V3]>;
  /** Dónde está la raíz de antes: a la derecha del nodo de abajo o, si no lo hay, en medio. */
  readonly antes: Puesto;
}
const primero = <T extends Hueco>(nodos: readonly Nodo[], es: (hueco: Hueco) => hueco is T): T | null =>
  nodos.flatMap(({ huecos }) => huecos.filter(es))[0] ?? null;
const suyas = (nodo: Nodo | null): readonly Pareja[] => (nodo?.huecos ?? []).filter(esPareja).toReversed();

function repartir({ antes, ahora, funcion }: Estado): Reparto {
  const raices = antes === null ? [ahora] : [antes, ahora];
  const hijo = primero(raices, esNodo);
  const nieto = hijo === null ? null : primero([hijo], esNodo);
  const deAbajo = [...suyas(hijo), ...suyas(nieto)];
  const deLaRaiz = [...new Set(raices.flatMap(suyas))]
    .filter((una) => !deAbajo.includes(una))
    .toSorted((una, otra) => ramaDe(FUNCIONES[funcion](otra.clave)) - ramaDe(FUNCIONES[funcion](una.clave)));
  const poner = (
    parejas: readonly Pareja[],
    sitio: readonly [number, number],
    { y, z }: Apoyo,
  ): readonly (readonly [string, readonly [Pareja, V3]])[] => {
    const equis = repartidas(parejas, sitio);
    // Con diecisiete, cada una va debajo de su hueco. La que se lee es más ancha y sobresale por la izquierda.
    const enPeine = (una: Pareja): number =>
      PUESTOS.ahora.acaba - Number(una.clave) * BIT - 0.05 - anchoDe(una) / 2;
    return parejas.map((una, i) => [
      idDe(una),
      [una, [deNumero(una) ? enPeine(una) : (equis[i] ?? 0), y, z]],
    ]);
  };
  const enMedio = hijo === null && !raices.some(({ huecos }) => huecos.length >= MUCHOS);
  return {
    hijo,
    nieto,
    fila: primero(raices, esFila),
    pies: new Map([
      ...poner(suyas(hijo), nieto === null ? [-MITAD, -3] : [-8, -3], APOYO.abajo),
      ...poner(suyas(nieto), [3.8, MITAD], APOYO.abajo),
      ...poner(deLaRaiz, hijo === null ? [-MITAD, MITAD] : [-1.7, MITAD], APOYO.parejas),
    ]),
    antes: enMedio
      ? { ...PUESTOS.antes, pie: [0, PUESTOS.antes.pie[1], PUESTOS.antes.pie[2]] }
      : PUESTOS.antes,
  };
}

/* ---- La máquina y los 32 bits ---- */

const DEL_HASH: V3 = [0, 6.6, -11];
const MAQUINA = { ancho: 8, centro: -MITAD + 4.1 } as const;
/** Los dos primeros grupos llevan escritas sus cifras. Los demás casi nunca se miran, y van apretados. */
const CON_CIFRAS = 2;
const anchoDelBit = (grupo: number): number => (grupo < CON_CIFRAS ? 0.86 : 0.425);
const bitsDe = (grupo: number): number => (grupo === GRUPOS - 1 ? 32 % POR_GRUPO : POR_GRUPO);
const loQueOcupa = (grupo: number): number => bitsDe(grupo) * anchoDelBit(grupo);
/** El borde derecho de un grupo. El primero es el de más a la derecha. */
const acabaEn = (grupo: number): number =>
  grupo === 0 ? MITAD - 0.1 : acabaEn(grupo - 1) - loQueOcupa(grupo - 1) - 0.4;
const DEL_GRUPO = ['primeros', 'segundos'] as const;

function elHash({ palabra, funcion, leidos }: Estado, luz: Luz): readonly Solido[] {
  const ultimo = GRUPOS - 1;
  const desde = acabaEn(ultimo) - loQueOcupa(ultimo) - 0.2;
  return [
    enCuesta('maquina', 'hash', DEL_HASH, [MAQUINA.centro, 1.5, 0], [MAQUINA.ancho, 0.9, 3], 'plastico', {
      luz: luz('maquina') * DE_TABLA,
      impresos: [letra(funcion, CUERPO, [0, 0.68], CLARO)],
    }),
    enCuesta('tira', 'hash', DEL_HASH, [(desde + MITAD) / 2, 1.5, 0], [MITAD - desde, TABLA, 3], 'plastico'),
    ...gruposDe(FUNCIONES[funcion](palabra)).flatMap((vale, grupo): readonly Solido[] => {
      const [pieza, id] = [DEL_GRUPO[grupo] ?? 'hash', `grupo/${String(grupo)}`];
      const [bit, leido] = [anchoDelBit(grupo), grupo < leidos];
      return [
        ...Array.from({ length: bitsDe(grupo) }, (_, i) => {
          const uno = ((vale >>> i) & 1) === 1;
          return enCuesta(
            `${id}/bit/${String(i)}`,
            pieza,
            DEL_HASH,
            [acabaEn(grupo) - (i + 0.5) * bit, 2.1, TABLA],
            [bit - 0.06, uno ? 0.5 : 0.16, 1.3],
            uno ? 'oro' : 'papel',
            { luz: luz(id), ...(grupo < CON_CIFRAS && escrito(uno ? '1' : '0')) },
          );
        }),
        // Hasta que se lee, el número espera dentro de la tabla.
        enCuesta(
          `${id}/numero`,
          pieza,
          DEL_HASH,
          [acabaEn(grupo) - loQueOcupa(grupo) / 2, 0.75, leido ? TABLA : -0.2],
          [vale < 10 ? 1.1 : 1.75, FICHA.grueso, FICHA.alto],
          'oro',
          { luz: luz(id), ...(leido && escrito(String(vale))) },
        ),
      ];
    }),
  ];
}

/* ---- Los nodos ---- */

const HILO = { radio: 0.1, arco: 0.5 } as const;
const PIEZAS: Readonly<Record<Sitio, readonly [suya: string, delMapa: string]>> = {
  ahora: ['raiz', 'mapa'],
  antes: ['antes', 'antes'],
  hijo: ['hijo', 'hijo'],
  nieto: ['hijo', 'hijo'],
};

interface DeNodo {
  readonly cual: Sitio;
  readonly nodo: Nodo;
  readonly nuevo: boolean;
  readonly mira: Estado['mira'];
}
function elNodo({ cual, nodo, nuevo, mira }: DeNodo, reparto: Reparto, luz: Luz): readonly Solido[] {
  const puesto = cual === 'antes' ? reparto.antes : PUESTOS[cual];
  const { pie, ancho, largo, bit, filas } = puesto;
  const [pieza, delMapa] = PIEZAS[cual];
  const unos = unosDe(nodo.mapa);
  const cuantos = nodo.huecos.length;
  return [
    enCuesta(
      `${cual}/tabla`,
      pieza,
      pie,
      [0, largo / 2, 0],
      [ancho, TABLA, largo],
      nuevo ? 'laca' : 'plastico',
      {
        luz: luz(`${cual}/tabla`) * DE_TABLA,
      },
    ),
    ...Array.from({ length: RAMAS }, (_, i) => {
      const hay = unos.includes(i);
      return enCuesta(
        `${cual}/bit/${String(i)}`,
        delMapa,
        pie,
        [enElBit(puesto, i), filas.bits, TABLA],
        [bit * 0.86, hay ? 0.5 : 0.14, 0.85],
        hay ? 'oro' : 'papel',
        { luz: luz(`${cual}/bit/${String(i)}`) },
      );
    }),
    ...(filas.numeros === null ? [] : losNumeros(cual, unos, puesto, filas.numeros, luz)),
    ...(mira?.en === cual ? laRegla(cual, mira, puesto, luz) : []),
    ...nodo.huecos.flatMap((hueco, i): readonly Solido[] => {
      const id = `${cual}/hueco/${String(i)}`;
      const x = enElHueco(puesto, i, cuantos);
      return [
        enCuesta(
          id,
          pieza,
          pie,
          [x, filas.huecos, TABLA],
          [(cuantos < MUCHOS ? HUECO : BIT) - 0.12, 0.35, FICHA.alto],
          'cobre',
          { luz: luz(id), ...(cuantos < MUCHOS && escrito(String(i), CLARO)) },
        ),
        ...elHilo({ id, pieza, cual, hueco, x }, puesto, reparto, luz),
      ];
    }),
  ];
}

/** El número de cada rama que existe, debajo de su bit. */
const losNumeros = (
  cual: Sitio,
  unos: readonly number[],
  puesto: Puesto,
  sube: number,
  luz: Luz,
): readonly Solido[] =>
  unos.map((rama) => {
    const id = `${cual}/bit/${String(rama)}`;
    return enCuesta(
      `${id}/numero`,
      PIEZAS[cual][1],
      puesto.pie,
      [enElBit(puesto, rama), sube, TABLA],
      [rama < 10 ? 1.1 : 1.7, FICHA.grueso, FICHA.alto],
      'oro',
      { luz: luz(id), ...escrito(String(rama)) },
    );
  });

/** El cursor, encima del bit que se mira, y la regla que sale de él y tapa los que quedan a su derecha. */
function laRegla(
  cual: Sitio,
  { rama, cuenta }: NonNullable<Estado['mira']>,
  puesto: Puesto,
  luz: Luz,
): readonly Solido[] {
  const { pie, bit, acaba, filas } = puesto;
  const [x, sube, pieza] = [enElBit(puesto, rama), filas.bits + 0.6, PIEZAS[cual][1]];
  const largo = cuenta ? acaba - x - bit / 2 : 0;
  return [
    enCuesta(`${cual}/mira`, pieza, pie, [x, sube, TABLA], [bit + 0.1, 0.55, 0.34], 'estaño', {
      luz: luz(`${cual}/mira`),
    }),
    ...(largo > 0
      ? [
          enCuesta(
            `${cual}/regla`,
            pieza,
            pie,
            [acaba - largo / 2, sube, TABLA],
            [largo, 0.2, 0.24],
            'estaño',
            { luz: luz(`${cual}/regla`) },
          ),
        ]
      : []),
  ];
}

interface DeHilo {
  readonly id: string;
  readonly pieza: string;
  readonly cual: Sitio;
  readonly hueco: Hueco;
  /** Lo que se corre su hueco. */
  readonly x: number;
}
/** De un hueco a lo que señala. De la raíz de antes salen hacia atrás, y de los demás nodos, hacia delante. */
function elHilo(
  { id, pieza, cual, hueco, x }: DeHilo,
  { pie, filas }: Puesto,
  { hijo, pies }: Reparto,
  luz: Luz,
): readonly Solido[] {
  const mas: Mas = { luz: luz(id) };
  const deAntes = cual === 'antes';
  const de = punto(pie, [x, filas.huecos + (deAntes ? 0.5 : -0.5), TABLA + 0.35]);
  const derecho = (a: V3): readonly Solido[] => flecha(`${id}/hilo`, pieza, de, a, HILO, mas);
  const porAqui = (...puntos: readonly V3[]): readonly Solido[] =>
    flechaConCodos(`${id}/hilo`, pieza, [de, ...puntos], HILO, mas);

  if (esFila(hueco)) return derecho(punto(DE_LA_FILA.enElArbol, [0, DE_LA_FILA.largo - 0.1, TABLA]));
  if (esNodo(hueco)) {
    const suyo = hueco === hijo ? PUESTOS.hijo : PUESTOS.nieto;
    const alBorde = (lado: -1 | 1, sube: number): V3 =>
      punto(suyo.pie, [(lado * suyo.ancho) / 2, sube, TABLA]);
    if (hueco !== hijo)
      return porAqui(
        punto(pie, [x, -0.05, TABLA + 0.2]),
        punto(pie, [5.9, -0.05, TABLA + 0.2]),
        alBorde(-1, 0.9),
      );
    return deAntes
      ? porAqui([PASILLO + 0.2, de[1], de[2] + 0.1], alBorde(1, 1.6))
      : derecho(punto(suyo.pie, [4, suyo.largo - 0.1, TABLA]));
  }
  const [, suyo] = pies.get(idDe(hueco)) ?? [];
  if (suyo === undefined) throw new RangeError(`«${id}» lleva a una pareja que no está en la mesa`);
  // A lo que está al lado del nodo de abajo se llega dando la vuelta: por el pasillo y por delante.
  if (suyo[2] === APOYO.abajo.z && (deAntes || cual === 'ahora')) {
    const llega = punto(suyo, [0, 0, 0.15]);
    const delante = llega[2] + 0.35;
    return porAqui(
      [PASILLO, deAntes ? de[1] - 0.2 : 4.3, deAntes ? de[2] + 0.4 : -7.3],
      [PASILLO, 1.15, delante],
      [llega[0], 1.15, delante],
      llega,
    );
  }
  return derecho(punto(suyo, [0, deAntes ? 0.05 : FICHA.alto - 0.1, FICHA.grueso]));
}

/** Los dos nombres. Si las dos versiones son el mismo árbol, van juntos. */
function losNombres({ antes, ahora, falta, soltada }: Estado, reparto: Reparto, luz: Luz): readonly Solido[] {
  const placa = (dice: 'antes' | 'ahora', pie: V3, en: EnLaTabla): Solido =>
    enCuesta(
      `${dice}/nombre`,
      PIEZAS[dice][0],
      pie,
      en,
      [loQueMide(dice), FICHA.grueso, FICHA.alto],
      'papel',
      { luz: luz(`${dice}/nombre`), ...escrito(dice) },
    );
  const enLaDeAhora = -MITAD + 0.2 + loQueMide('ahora') / 2;
  return [
    ...(falta.includes('raiz') ? [] : [placa('ahora', PUESTOS.ahora.pie, [enLaDeAhora, 0.85, TABLA])]),
    ...(antes === null || soltada
      ? []
      : [
          antes === ahora
            ? placa('antes', PUESTOS.ahora.pie, [enLaDeAhora, 2.3, TABLA])
            : placa('antes', reparto.antes.pie, [-8 + loQueMide('antes') / 2, 0.85, TABLA]),
        ]),
  ];
}

/* ---- Las otras dos clases de nodo ---- */

const DE_LA_FILA = {
  largo: 1.75,
  delante: [5, APOYO.delante.y, APOYO.delante.z],
  enElArbol: [0, APOYO.parejas.y, APOYO.parejas.z + 0.3],
} as const satisfies Readonly<Record<string, V3 | number>>;
const enLaFila = (iguales: readonly Pareja[]): readonly number[] => repartidas(iguales, [-MITAD, MITAD], 0.3);
/** La de las que tienen el mismo hash: delante, como muestra, o en su sitio del árbol. */
function laFila({ fila }: Reparto, luz: Luz): readonly Solido[] {
  const { iguales } = fila ?? primero([IGUALES], esFila) ?? { iguales: [] };
  const pie = fila === null ? DE_LA_FILA.delante : DE_LA_FILA.enElArbol;
  const equis = enLaFila(iguales);
  const ancho = iguales.reduce((suma, una) => suma + anchoDe(una) + 0.3, 0.3);
  return [
    enCuesta(
      'iguales/tabla',
      'iguales',
      pie,
      [0, DE_LA_FILA.largo / 2, 0],
      [ancho, TABLA, DE_LA_FILA.largo],
      'plastico',
      { luz: luz('iguales/tabla') * DE_TABLA },
    ),
    ...iguales.flatMap((una, i) =>
      laPareja(
        una,
        { pieza: 'iguales', pie: punto(pie, [equis[i] ?? 0, 0.22, 0]), nueva: false, sale: TABLA },
        luz,
      ),
    ),
  ];
}

/** El de los treinta y dos huecos. En el papel lleva las cuatro ramas de la raíz de antes. */
function elCompleto({ ahora, falta }: Estado, { pies }: Reparto, luz: Luz): readonly Solido[] {
  const deRaiz = ahora.huecos.length > MUCHOS && !falta.includes('raiz');
  const { mapa, huecos } = deRaiz ? ahora : CUATRO;
  const paso = deRaiz ? BIT : 0.29;
  const pie: V3 = deRaiz ? PUESTOS.ahora.pie : [-9.6, APOYO.delante.y, APOYO.delante.z];
  const [ancho, largo, acaba, sube] = deRaiz
    ? [2 * MITAD, 1.9, PUESTOS.ahora.acaba, 0.95]
    : [9.5, 1.75, 4.64, 0.875];
  const x = (rama: number): number => acaba - (rama + 0.5) * paso;
  return [
    enCuesta(
      'completo/tabla',
      'completo',
      pie,
      [0, largo / 2, 0],
      [ancho, TABLA, largo],
      deRaiz ? 'laca' : 'plastico',
      { luz: luz('completo/tabla') * DE_TABLA },
    ),
    ...Array.from({ length: RAMAS }, (_, rama) => {
      const [hay, id] = [unosDe(mapa).includes(rama), `completo/hueco/${String(rama)}`];
      return enCuesta(
        id,
        'completo',
        pie,
        [x(rama), sube, TABLA],
        [paso * 0.84, hay ? 0.5 : 0.12, 1.3],
        hay ? 'cobre' : 'papel',
        { luz: luz(id) },
      );
    }),
    ...(deRaiz
      ? huecos.filter(esPareja).flatMap((una, rama): readonly Solido[] => {
          // Con el nodo completo, cada pareja que estaba en la raíz pasa a un nodo propio.
          const [, suyo] = pies.get(idDe(una)) ?? [];
          if (suyo === undefined) throw new RangeError(`La pareja de «${una.clave}» no está en la mesa`);
          const id = `completo/nodo/${String(rama)}`;
          const debajo: V3 = [x(rama), suyo[1], suyo[2]];
          return [
            enCuesta(id, 'completo', debajo, [0, 1.65, 0], [0.62, 0.35, 0.55], 'laca', { luz: luz(id) }),
            ...flecha(
              `${id}/hilo`,
              'completo',
              punto(pie, [x(rama), 0.45, TABLA + 0.5]),
              punto(debajo, [0, 1.75, 0.35]),
              { radio: 0.07, arco: 0.35 },
              { luz: luz(id) },
            ),
          ];
        })
      : []),
  ];
}

/* ---- La palabra ---- */

/** Está en la máquina. Para compararla baja junto a la clave: debajo o, si la clave está en el escalón de abajo, al lado. */
function laPalabra({ palabra, compara }: Estado, { nieto, fila, pies }: Reparto, luz: Luz): Solido {
  const ancho = loQueMide(palabra);
  const debajoDe = (x: number): V3 => [x, APOYO.abajo.y, -3.3];
  const junto = (clave: string): V3 => {
    const enFila = fila?.iguales.findIndex((una) => una.clave === clave) ?? -1;
    if (fila !== null && enFila >= 0) return debajoDe(enLaFila(fila.iguales)[enFila] ?? 0);
    const suya = [...pies.values()].find(([una]) => una.clave === clave);
    if (suya === undefined) throw new RangeError(`No está la clave «${clave}» para compararla`);
    const [pareja, [x, y, z]] = suya;
    if (z === APOYO.parejas.z) return debajoDe(x);
    const lado = nieto?.huecos.includes(pareja) === true ? -1 : 1;
    return [x + lado * ((anchoDe(pareja) + ancho) / 2 + 0.5), y, z];
  };
  return enCuesta(
    'palabra',
    compara === null ? 'hash' : fila === null ? 'pareja' : 'iguales',
    compara === null ? punto(DEL_HASH, [MAQUINA.centro, 1.45, 0.9]) : junto(compara),
    [0, FICHA.alto / 2, 0],
    [ancho, FICHA.grueso, FICHA.alto],
    'papel',
    { luz: luz('palabra'), ...escrito(palabra) },
  );
}

/* ---- Todo junto ---- */

const solidosDe = (estado: Estado): readonly Solido[] => {
  const luz = luzDe(estado);
  const reparto = repartir(estado);
  const { antes, ahora, falta, soltada, mira } = estado;
  const { hijo, nieto, pies } = reparto;
  const deAntes = new Set<Hueco>(
    antes?.huecos.flatMap((uno) => (esNodo(uno) ? [uno, ...uno.huecos] : [uno])),
  );
  const nuevo = (hueco: Hueco): boolean => antes !== null && !deAntes.has(hueco);
  /** Lo nuevo que no se ha hecho todavía, y lo que se ha liberado al soltar la versión de antes. */
  const esta = (hueco: Hueco, cual: 'nodo' | 'pareja'): boolean =>
    !(falta.includes(cual) && nuevo(hueco)) && !(soltada && !ahora.huecos.includes(hueco));
  const conMapa = ahora.huecos.length <= MUCHOS && (antes === ahora || !falta.includes('raiz'));
  return [
    ...laGrada,
    ...elHash(estado, luz),
    laPalabra(estado, reparto, luz),
    ...losNombres(estado, reparto, luz),
    ...(conMapa
      ? elNodo({ cual: 'ahora', nodo: ahora, nuevo: antes !== null && antes !== ahora, mira }, reparto, luz)
      : []),
    ...(antes === null || antes === ahora || soltada
      ? []
      : elNodo({ cual: 'antes', nodo: antes, nuevo: false, mira }, reparto, luz)),
    ...(hijo === null ? [] : [bajoElNodo('hijo', DE_LADO_A_LADO[0], PASILLO)]),
    ...(hijo !== null && esta(hijo, 'nodo')
      ? elNodo({ cual: 'hijo', nodo: hijo, nuevo: nuevo(hijo), mira }, reparto, luz)
      : []),
    ...(nieto === null
      ? []
      : [
          bajoElNodo('nieto', PUESTOS.nieto.pie[0] - PUESTOS.nieto.ancho / 2 - 0.1, DE_LADO_A_LADO[1]),
          ...elNodo({ cual: 'nieto', nodo: nieto, nuevo: false, mira }, reparto, luz),
        ]),
    ...[...pies.values()].flatMap(([pareja, pie]) =>
      esta(pareja, 'pareja') ? laPareja(pareja, { pieza: 'pareja', pie, nueva: nuevo(pareja) }, luz) : [],
    ),
    ...laFila(reparto, luz),
    ...elCompleto(estado, reparto, luz),
  ];
};

const { pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 42 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose, solidos: solidosDe(estado) });
