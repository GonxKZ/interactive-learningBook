/**
 * La misma cuenta en tres bandejas, con la memoria puesta de pie.
 *
 * Cada bloque son 8 bytes y tiene siempre el mismo tamaño, así que se ve quién gasta más. Un nodo es un montón de
 * bloques con una tarjeta encima que dice qué es. En las dos primeras bandejas los nodos forman un árbol y se llega a
 * ellos por hilos, que son direcciones. En la tercera están en fila, y en cada signo pone en qué sitio está su lado
 * izquierdo. Delante de la fila está el otro array, el de los resultados.
 *
 * Un byte es la octava parte de un bloque, también en el signo y en la marca.
 *
 * Una unidad es un centímetro de papel.
 */
import { caja, cartela, letra, verTodo } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { calcula, dice, esSigno, ladosDe, REPOSO, vaEnFila } from './casos.ts';
import type { Cuenta, Estado, Manera, Nodo, Quien } from './casos.ts';

export { estadoDelPaso, REPOSO } from './casos.ts';
export type { Estado } from './casos.ts';

// — Lo que ocupa cada nodo ————————————————————————————————————————————————————————————————————————————————————————

/** Un trozo de un nodo, en bytes. */
export interface Trozo {
  readonly id: string;
  readonly bytes: number;
  readonly material: Material;
  readonly tono?: number;
  readonly pieza?: string;
}
type Palabra = readonly Trozo[];

const DIRECCION = { bytes: 8, material: 'cobre' } as const;
const SIGNO: Palabra = [
  { id: 'signo', bytes: 1, material: 'laca' },
  { id: 'relleno', bytes: 7, material: 'vidrio' },
];
const VALOR: Trozo = { id: 'valor', bytes: 8, material: 'laca', tono: 0.25 };
const LADOS: readonly Palabra[] = [
  [{ ...DIRECCION, id: 'izquierda' }],
  [{ ...DIRECCION, id: 'derecha', tono: 0.3 }],
];
const TABLA: Palabra = [{ id: 'tabla', bytes: 8, material: 'oro' }];
const MARCA: Palabra = [
  { id: 'marca', bytes: 1, material: 'oro', pieza: 'variante/marca' },
  { id: 'cola', bytes: 7, material: 'vidrio' },
];
const SIN_USAR: Trozo = { id: 'hueco', bytes: 8, material: 'vidrio', pieza: 'variante/hueco' };

/** De los primeros bytes a los últimos, que son los de abajo. */
export const PALABRAS: Readonly<Record<Manera, (nodo: Nodo) => readonly Palabra[]>> = {
  objetos: (nodo) => (esSigno(nodo) ? [TABLA, SIGNO, ...LADOS] : [TABLA, [VALOR]]),
  variante: (nodo) =>
    esSigno(nodo)
      ? [SIGNO, ...LADOS, MARCA]
      : [
          [VALOR],
          [SIN_USAR],
          [{ ...SIN_USAR, id: 'hueco-2' }],
          MARCA.map((trozo) => (trozo.id === 'cola' ? { ...trozo, pieza: 'variante/hueco' } : trozo)),
        ],
  array: (nodo) => [
    [
      { id: 'clase', bytes: 1, material: 'oro' },
      { id: 'relleno', bytes: 3, material: 'vidrio' },
      { id: 'cual', bytes: 4, material: esSigno(nodo) ? 'cobre' : 'vidrio' },
    ],
    [esSigno(nodo) ? { ...VALOR, material: 'vidrio' } : VALOR],
  ],
};
export const bytesDe = (manera: Manera, cuenta: Cuenta): number =>
  cuenta.reduce(
    (suma, nodo) =>
      suma +
      PALABRAS[manera](nodo)
        .flat()
        .reduce((suyos, { bytes }) => suyos + bytes, 0),
    0,
  );

// — Dónde está cada cosa ——————————————————————————————————————————————————————————————————————————————————————————

const BLOQUE = { lado: 2.8, alto: 0.9, junta: 0.08 } as const;
const BASE = 0.4;
const TARJETA = 0.18;
/** Entre un número y el siguiente, y entre un escalón del árbol y el de debajo. */
const PASO = 3.7;
const ESCALON = 4.6;

const CENTROS: Readonly<Record<Manera, number>> = { objetos: -21.5, variante: -3.5, array: 17.5 };
const MANERAS = ['objetos', 'variante', 'array'] as const;

/** Dónde cae cada nodo del árbol, contado desde el centro de su bandeja. */
const EN_EL_ARBOL: Readonly<Record<Quien, readonly [x: number, z: number]>> = {
  uno: [-1.5 * PASO, ESCALON],
  dos: [-0.5 * PASO, ESCALON],
  mas: [-PASO, 0],
  tres: [0.5 * PASO, ESCALON],
  cuatro: [1.5 * PASO, ESCALON],
  menos: [PASO, 0],
  por: [0, -ESCALON],
  // El que se pide después cae en otra parte.
  hecha: [-2.4 * PASO, 0.4],
};
/** Con todo sumas hay cuatro escalones, y tienen que ser más cortos. */
const EN_CUATRO_ESCALONES: Readonly<Partial<Record<Quien, readonly [x: number, z: number]>>> = {
  uno: [-1.5 * PASO, 5.25],
  dos: [-0.5 * PASO, 5.25],
  mas: [-PASO, 1.75],
  tres: [0.5 * PASO, 1.75],
  menos: [0, -1.75],
  cuatro: [1.5 * PASO, -1.75],
  por: [PASO, -5.25],
};
/** En el array los sitios se cuentan desde la izquierda, haya los que haya. */
const FILA = { nodos: -2.4, numeros: 0.2, resultados: 3.2 } as const;
const enLaFila = (sitio: number): number => (sitio - 3) * BLOQUE.lado;

/** Lo que se corre lo que se ha leído de un archivo. Con el árbol, medio sitio: así se ve el suelo donde estaba ayer. */
const CORRIDO = { objetos: [-PASO / 2, 0], variante: [-PASO / 2, 0], array: [0, -1.6] } as const;

const sitioDe = (manera: Manera, cuenta: Cuenta, nodo: Nodo): readonly [x: number, z: number] => {
  const enElArbol =
    (vaEnFila(cuenta) ? EN_CUATRO_ESCALONES[nodo.quien] : undefined) ?? EN_EL_ARBOL[nodo.quien];
  const [x, z] = manera === 'array' ? ([enLaFila(cuenta.indexOf(nodo)), FILA.nodos] as const) : enElArbol;
  return [CENTROS[manera] + x, z];
};
const corridoDe = ({ mudadas }: Estado, manera: Manera): readonly [x: number, z: number] =>
  mudadas.includes(manera) ? CORRIDO[manera] : [0, 0];

function piezaDe(manera: Manera, cuenta: Cuenta, nodo: Nodo): string {
  if (manera === 'objetos') return esSigno(nodo) ? 'objetos/signo' : 'objetos/numero';
  if (manera === 'variante') return 'variante/nodo';
  if (nodo === cuenta.at(-1)) return 'array/raiz';
  if (nodo.quien === 'mas' && esSigno(nodo)) return 'array/signo';
  return nodo === cuenta[0] ? 'array/numero' : 'array';
}

/** El montón de bloques de un nodo, con su tarjeta. */
function monton(
  manera: Manera,
  cuenta: Cuenta,
  nodo: Nodo,
  [dx, dz]: readonly [number, number],
): readonly Solido[] {
  const palabras = PALABRAS[manera](nodo);
  const [x0, z0] = sitioDe(manera, cuenta, nodo);
  const [x, z] = [x0 + dx, z0 + dz];
  const alto = palabras.length * BLOQUE.alto;
  const ancho = BLOQUE.lado - (manera === 'array' ? BLOQUE.junta : 0);
  const pieza = piezaDe(manera, cuenta, nodo);
  const id = `${manera}-${nodo.quien}`;
  const turno = 0.2 + cuenta.indexOf(nodo) * 0.05;
  const bloques = palabras.flatMap((palabra, fila) => {
    let hecho = 0;
    return palabra.map((trozo): Solido => {
      const largo = (ancho * trozo.bytes) / 8;
      const desde = x - ancho / 2 + hecho + largo / 2;
      hecho += largo;
      return caja(
        `${id}-${String(fila)}-${trozo.id}`,
        trozo.pieza ?? pieza,
        [desde, BASE + alto - (fila + 1) * BLOQUE.alto, z],
        [largo - BLOQUE.junta / 2, BLOQUE.alto - BLOQUE.junta, ancho],
        trozo.material,
        {
          ...(trozo.tono !== undefined && { tono: trozo.tono }),
          aparte: [0, 0.7 * (palabras.length - fila), 0],
          turno,
        },
      );
    });
  });
  const encima = BASE + alto;
  // En el array, delante del signo va el sitio de su lado izquierdo.
  const izquierda = manera === 'array' && esSigno(nodo) ? `←${String(nodo.izquierda)}` : null;
  return [
    ...bloques,
    caja(`${id}-tarjeta`, pieza, [x, encima, z], [ancho - 0.5, TARJETA, ancho - 0.5], 'papel', {
      tono: 0.45,
      aparte: [0, 0.7 * (palabras.length + 1), 0],
      turno,
      impresos: [letra(dice(nodo), 1.9, [0, izquierda === null ? 0 : -0.35])],
    }),
    ...(izquierda === null
      ? []
      : [
          caja(`${id}-izquierda`, pieza, [x, encima + TARJETA, z + 0.72], [1.7, 0.08, 1], 'cobre', {
            tono: 0.5,
            aparte: [0, 0.7 * (palabras.length + 1), 0],
            turno,
            impresos: [letra(izquierda, 1)],
          }),
        ]),
  ];
}

/** Lo que lleva averiguado un nodo, en un letrero de pie sobre su montón. */
function letreros(estado: Estado, manera: Manera): readonly Solido[] {
  const cuenta = estado.cuentas[manera];
  const suyos = estado.saben[manera] ?? {};
  return cuenta.flatMap((nodo) => {
    const sabe = suyos[nodo.quien];
    if (sabe === undefined) return [];
    const [x, z] = sitioDe(manera, cuenta, nodo);
    const encima = BASE + PALABRAS[manera](nodo).length * BLOQUE.alto + TARJETA;
    return cartela(
      `sabe-${manera}-${nodo.quien}`,
      piezaDe(manera, cuenta, nodo),
      [x, encima, z - 1.4],
      { renglones: [sabe], cuerpo: 1.2, alza: 1, material: 'dato' },
      { luz: 0.35, turno: 0.6 },
    );
  });
}

// — Los hilos —————————————————————————————————————————————————————————————————————————————————————————————————————

/** De cada signo a sus dos lados. Si el árbol se ha mudado, siguen acabando donde estaban ayer. */
function hilosDelArbol(estado: Estado, manera: 'objetos' | 'variante'): readonly Solido[] {
  const cuenta = estado.cuentas[manera];
  const mudada = estado.mudadas.includes(manera);
  const [dx, dz] = corridoDe(estado, manera);
  return cuenta.flatMap((nodo) =>
    ladosDe(cuenta, nodo).map((lado, orden): Solido => {
      const [x, z] = sitioDe(manera, cuenta, nodo);
      const [hastaX, hastaZ] = sitioDe(manera, cuenta, lado);
      const sale = (manera === 'objetos' ? 1.5 - orden : 2.5 - orden) * BLOQUE.alto;
      return {
        id: `${manera}-hilo-${nodo.quien}-${orden === 0 ? 'izquierda' : 'derecha'}`,
        pieza: piezaDe(manera, cuenta, nodo),
        forma: 'hilo',
        en: [x + dx, BASE + sale, z + dz + BLOQUE.lado / 2],
        hasta: mudada ? [hastaX, BASE + 0.1, hastaZ] : [hastaX, BASE + BLOQUE.alto, hastaZ - BLOQUE.lado / 2],
        radio: 0.11,
        arco: 0.5,
        material: 'cobre',
        turno: 0.6,
      };
    }),
  );
}

/** Los bytes sin usar de un número, leídos como dos direcciones. Llevan a cualquier parte. */
function hilosPerdidos({ cuentas, tomadoPorSigno }: Estado): readonly Solido[] {
  const cuenta = cuentas.variante;
  const nodo = cuenta.find(({ quien }) => quien === tomadoPorSigno);
  if (nodo === undefined) return [];
  const pieza = 'variante/hueco';
  const [x, z] = sitioDe('variante', cuenta, nodo);
  const alli = z + BLOQUE.lado / 2 + 1.45;
  return ([-1.1, 1.3] as const).flatMap((aUnLado, orden): readonly Solido[] => [
    {
      id: `perdido-${String(orden)}`,
      pieza,
      forma: 'hilo',
      en: [x + 0.4 * aUnLado, BASE + (2.5 - orden) * BLOQUE.alto, z + BLOQUE.lado / 2],
      hasta: [x + aUnLado, BASE + 0.1, alli - 0.5],
      radio: 0.11,
      arco: 0.5,
      material: 'cobre',
      turno: 0.6,
    },
    caja(`perdido-${String(orden)}-donde`, pieza, [x + aUnLado, BASE, alli], [1.5, 0.12, 1.2], 'vidrio', {
      turno: 0.6,
      impresos: [letra('?', 1.1, [0, 0], { tinta: 'claro' })],
    }),
  ]);
}

/** En el array los hilos saltan por encima, del signo a su lado izquierdo. Se mudan con él, porque son sitios. */
function hilosDelArray(estado: Estado): readonly Solido[] {
  const cuenta = estado.cuentas.array;
  const [dx, dz] = corridoDe(estado, 'array');
  return cuenta.flatMap((nodo, sitio): readonly Solido[] => {
    if (!esSigno(nodo)) return [];
    const y = BASE + 2 * BLOQUE.alto;
    const atras = FILA.nodos + dz - BLOQUE.lado / 2 + 0.25;
    return [
      {
        id: `array-hilo-${nodo.quien}`,
        pieza: piezaDe('array', cuenta, nodo),
        forma: 'hilo',
        en: [CENTROS.array + dx + enLaFila(sitio) - 0.3, y, atras],
        hasta: [CENTROS.array + dx + enLaFila(nodo.izquierda) + 0.3, y, atras],
        radio: 0.11,
        arco: 0.6 * (sitio - nodo.izquierda),
        material: 'cobre',
        turno: 0.6,
      },
    ];
  });
}

/** La tabla de los signos está detrás y a un lado, donde no la tapa ningún montón, y todos ellos la señalan. */
const EN_LA_TABLA: V3 = [CENTROS.objetos - 9.2, BASE, -ESCALON - 0.6];
const LARGO_DE_LA_TABLA = 4.6;
/** El programa también se carga cada vez en otro sitio, y con él su tabla. */
const SE_CORRE_LA_TABLA = 2.3;
function laTabla(estado: Estado): readonly Solido[] {
  const pieza = 'objetos/tabla';
  const cuenta = estado.cuentas.objetos;
  const mudada = estado.mudadas.includes('objetos');
  const [dx, dz] = corridoDe(estado, 'objetos');
  const [x0, , z0] = EN_LA_TABLA;
  const signos = cuenta.filter(esSigno);
  return [
    caja(
      'tabla-de-binaria',
      pieza,
      [x0, BASE, z0 + (mudada ? SE_CORRE_LA_TABLA : 0)],
      [LARGO_DE_LA_TABLA, 0.5, 2.4],
      'oro',
      { tono: -0.1, turno: 0.1, impresos: [letra('evalua', 1.05)] },
    ),
    ...signos.map((nodo): Solido => {
      const [x, z] = sitioDe('objetos', cuenta, nodo);
      const llega = nodo.quien === 'por' ? -0.7 : nodo.quien === 'menos' ? 0 : 0.7;
      return {
        id: `tabla-${nodo.quien}`,
        pieza,
        forma: 'hilo',
        en: [x + dx - BLOQUE.lado / 2, BASE + 3.5 * BLOQUE.alto, z + dz - 0.6],
        // Llegan al canto de la derecha, y no pisan la palabra.
        hasta: [x0 + LARGO_DE_LA_TABLA / 2, BASE + (mudada ? 0.1 : 0.3), z0 + llega],
        radio: 0.08,
        arco: 1,
        material: 'oro',
        turno: 0.6,
      };
    }),
  ];
}

// — Las bandejas ——————————————————————————————————————————————————————————————————————————————————————————————————

/** Lo ancho de cada una, y lo que se corre la de los objetos para que quepa la tabla. */
const ANCHA: Readonly<Record<Manera, number>> = { objetos: 19.7, variante: 15.6, array: 21.2 };
const HACIA_LA_TABLA = 1.85;
const bandejas = ({ cuentas }: Estado): readonly Solido[] =>
  MANERAS.map((manera, lugar) => {
    const corrida = manera === 'objetos' ? HACIA_LA_TABLA : 0;
    return caja(
      `bandeja-${manera}`,
      manera,
      [CENTROS[manera] - corrida, 0, 0.9],
      [ANCHA[manera], BASE, 16],
      'carton',
      {
        tono: lugar % 2 === 0 ? 0.35 : 0.2,
        turno: 0,
        impresos: [
          letra(`${String(bytesDe(manera, cuentas[manera]))} bytes`, 1.5, [corrida, 6.7], {
            letra: 'interfaz',
          }),
        ],
      },
    );
  });

/** Las huellas de donde estaba ayer lo que hoy se ha leído en otro sitio. */
function huellas(estado: Estado): readonly Solido[] {
  const huella = (
    id: string,
    pieza: string,
    x: number,
    z: number,
    ancho: number,
    hondo: number = BLOQUE.lado,
  ): Solido =>
    caja(`huella-${id}`, pieza, [x, BASE, z], [ancho, 0.05, hondo], 'carton', { tono: -0.35, turno: 0 });
  return estado.mudadas.flatMap((manera): readonly Solido[] => {
    const cuenta = estado.cuentas[manera];
    if (manera === 'array')
      return [huella('array', 'array', CENTROS.array, FILA.nodos, cuenta.length * BLOQUE.lado)];
    return [
      ...cuenta.map((nodo) => {
        const [x, z] = sitioDe(manera, cuenta, nodo);
        return huella(`${manera}-${nodo.quien}`, manera, x, z, BLOQUE.lado);
      }),
      huella('tabla', 'objetos/tabla', EN_LA_TABLA[0], EN_LA_TABLA[2], LARGO_DE_LA_TABLA, 2.4),
    ];
  });
}

/** El número de cada sitio, que es de lo que hablan los signos. */
const numeros = ({ cuentas }: Estado): readonly Solido[] =>
  cuentas.array.map((_, sitio) =>
    caja(
      `numero-${String(sitio)}`,
      'array',
      [CENTROS.array + enLaFila(sitio), BASE, FILA.numeros],
      [1.5, 0.12, 1.2],
      'carton',
      { tono: -0.1, turno: 0.1, impresos: [letra(String(sitio), 1.05)] },
    ),
  );

/** Los resultados, uno delante de cada nodo. El que falta por calcular es un hueco. */
const resultados = ({ cuentas, apuntados }: Estado): readonly Solido[] =>
  calcula(cuentas.array).map((vale, sitio) => {
    const hecho = sitio < apuntados;
    return caja(
      `resultado-${String(sitio)}`,
      'array/resultados',
      [CENTROS.array + enLaFila(sitio), BASE, FILA.resultados],
      [BLOQUE.lado - BLOQUE.junta, hecho ? BLOQUE.alto : 0.2, BLOQUE.lado],
      hecho ? 'laca' : 'vidrio',
      {
        tono: hecho ? 0.45 : 0,
        aparte: [0, 0.5, 1],
        turno: 0.5,
        impresos: hecho ? [letra(String(vale).replace('-', '−'), 1.7)] : [],
      },
    );
  });

function solidosDe(estado: Estado): readonly Solido[] {
  const solidos: readonly Solido[] = [
    ...bandejas(estado),
    ...huellas(estado),
    ...laTabla(estado),
    ...MANERAS.flatMap((manera) => {
      const cuenta = estado.cuentas[manera];
      return cuenta.flatMap((nodo) => monton(manera, cuenta, nodo, corridoDe(estado, manera)));
    }),
    ...hilosDelArbol(estado, 'objetos'),
    ...hilosDelArbol(estado, 'variante'),
    ...hilosPerdidos(estado),
    ...hilosDelArray(estado),
    ...letreros(estado, 'objetos'),
    ...letreros(estado, 'variante'),
    ...numeros(estado),
    ...resultados(estado),
  ];
  return solidos.map((solido) =>
    estado.luces.some((principio) => solido.id.startsWith(principio)) ? { ...solido, luz: 0.8 } : solido,
  );
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = verTodo(solidosDe(REPOSO), { grados: 0, altura: 44 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});
