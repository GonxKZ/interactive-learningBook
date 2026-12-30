/**
 * Dos telares con los mismos 16 números. Cada fila es un paso, y los dos empiezan a la vez, al fondo: cuando uno acaba, el
 * otro va por la mitad. Una casilla levantada ha hecho una suma en ese paso, y el hilo dice de dónde trae el otro sumando.
 * Las sumas se van apilando delante, con las que haría un bucle al lado. Los números los calculan los propios algoritmos.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Cuántos pasos ha dado cada uno. Con uno más de los que tiene, los prefijos ya están abajo. */
  readonly hillis: number;
  readonly arbol: number;
  readonly luces: readonly string[];
}

const DATOS = [5, 2, 0, 9, 4, 4, 1, 6, 3, 7, 2, 0, 8, 1, 5, 3];
const CUANTOS = DATOS.length;
const DISTANCIAS = [1, 2, 4, 8];

/** Lo que pasa en una casilla en un paso: de dónde viene lo que recibe, y si es una suma o solo una copia. */
interface Llega {
  readonly desde: number;
  readonly hasta: number;
  readonly suma: boolean;
}
interface Paso {
  readonly pieza: string;
  readonly nombre: string;
  readonly numeros: readonly number[];
  readonly llegan: readonly Llega[];
}

const dar = (antes: readonly number[], llegan: readonly Llega[]): readonly number[] =>
  antes.map((numero, sitio) => {
    const suyo = llegan.find(({ hasta }) => hasta === sitio);
    return suyo === undefined ? numero : (antes[suyo.desde] ?? 0) + (suyo.suma ? numero : 0);
  });

/** Encadena los pasos: cada uno parte de lo que ha dejado el anterior. */
function tejer(
  primero: Paso,
  siguientes: readonly (Omit<Paso, 'numeros'> & {
    readonly pone?: readonly [sitio: number, numero: number];
  })[],
): readonly Paso[] {
  const pasos: Paso[] = [primero];
  for (const { pone, ...paso } of siguientes) {
    const numeros = dar(pasos.at(-1)?.numeros ?? [], paso.llegan);
    pasos.push({
      ...paso,
      numeros:
        pone === undefined ? numeros : numeros.map((numero, sitio) => (sitio === pone[0] ? pone[1] : numero)),
    });
  }
  return pasos;
}

const sitios = Array.from({ length: CUANTOS }, (_, sitio) => sitio);
/** Los nodos de la derecha de cada pareja, a esa distancia. */
const derechos = (distancia: number): readonly number[] =>
  sitios.filter((sitio) => (sitio + 1) % (2 * distancia) === 0);

export const HILLIS = tejer(
  { pieza: 'hillis', nombre: 'uno más', numeros: [0, ...DATOS.slice(0, -1)], llegan: [] },
  DISTANCIAS.map((distancia) => ({
    pieza: `hillis/a-${String(distancia)}`,
    nombre: `a ${String(distancia)}`,
    llegan: sitios
      .filter((sitio) => sitio >= distancia)
      .map((hasta) => ({ desde: hasta - distancia, hasta, suma: true })),
  })),
);

export const ARBOL = tejer({ pieza: 'arbol', nombre: 'datos', numeros: DATOS, llegan: [] }, [
  ...DISTANCIAS.map((distancia) => ({
    pieza: 'arbol/subir',
    nombre: `sube ${String(distancia)}`,
    llegan: derechos(distancia).map((hasta) => ({ desde: hasta - distancia, hasta, suma: true })),
  })),
  { pieza: 'arbol/el-cero', nombre: 'un 0', llegan: [], pone: [CUANTOS - 1, 0] },
  ...DISTANCIAS.toReversed().map((distancia) => ({
    pieza: 'arbol/bajar',
    nombre: `baja ${String(distancia)}`,
    llegan: derechos(distancia).flatMap((derecho) => [
      { desde: derecho - distancia, hasta: derecho, suma: true },
      { desde: derecho, hasta: derecho - distancia, suma: false },
    ]),
  })),
]);

const PASOS_DE_HILLIS = HILLIS.length - 1;
const PASOS_DEL_ARBOL = ARBOL.length - 1;
const ACABADOS = { hillis: PASOS_DE_HILLIS + 1, arbol: PASOS_DEL_ARBOL + 1 } as const;
export const REPOSO: Estado = { ...ACABADOS, luces: [] };

export const estadoDelPaso = pasosDe<Estado>({
  // Los dos avanzan a la vez: al acabar el primero, el otro solo ha subido.
  'terminar-antes': [
    ...DISTANCIAS.map((distancia, i) => ({
      hillis: i + 1,
      arbol: i + 1,
      luces: [`hillis/a-${String(distancia)}`],
    })),
    { hillis: ACABADOS.hillis, arbol: 4, luces: ['prefijos'] },
  ],
  'sumar-menos': [
    { hillis: 4, arbol: 4, luces: ['arbol/subir'] },
    { hillis: ACABADOS.hillis, arbol: 5, luces: ['arbol/el-cero'] },
    { hillis: ACABADOS.hillis, arbol: 9, luces: ['arbol/bajar'] },
    { ...ACABADOS, luces: ['prefijos'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

const CASILLA = 1.46;
const FILA = 1.95;
const FONDO = -9.6;
const zDe = (paso: number): number => FONDO + paso * FILA;
const xDe = (centro: number, sitio: number): number => centro + (sitio - (CUANTOS - 1) / 2) * CASILLA;
const CUERPO = 0.96;

/** Un telar: una tira por paso, con los números que no cambian, y encima, levantadas, las casillas que suman. */
function telar(
  id: string,
  centro: number,
  pasos: readonly Paso[],
  dados: number,
  luces: readonly string[],
): readonly Solido[] {
  const tira = (
    cual: string,
    paso: number,
    { pieza, nombre, numeros, llegan }: Paso,
    hecho: boolean,
  ): readonly Solido[] => {
    const z = zDe(paso);
    const luz = hecho && luces.includes(pieza) ? 1 : 0;
    const suman = new Set(llegan.filter(({ suma }) => suma).map(({ hasta }) => hasta));
    return [
      caja(`${cual}/tira`, pieza, [centro, 0, z], [CUANTOS * CASILLA + 0.3, 0.25, 1.4], 'carton', {
        tono: hecho ? 0.15 : -0.3,
        impresos: hecho
          ? sitios
              .filter((sitio) => !suman.has(sitio))
              .map((sitio) => letra(String(numeros[sitio] ?? 0), CUERPO, [xDe(0, sitio), 0]))
          : [],
      }),
      caja(`${cual}/nombre`, pieza, [xDe(centro, 0) - 3.3, 0, z], [4.2, 0.25, 1.4], 'papel', {
        luz: luz / 2,
        impresos: [letra(nombre, CUERPO, [0, 0], { letra: 'interfaz' })],
      }),
      ...(hecho
        ? [...suman].map((sitio) =>
            caja(
              `${cual}/${String(sitio)}`,
              pieza,
              [xDe(centro, sitio), 0.25, z],
              [CASILLA - 0.14, 0.5, 1.2],
              'papel',
              { luz, impresos: [letra(String(numeros[sitio] ?? 0), CUERPO)] },
            ),
          )
        : []),
      ...(hecho
        ? llegan.map(({ desde, hasta, suma }): Solido => ({
            id: `${cual}/hilo/${String(desde)}-${String(hasta)}`,
            pieza,
            forma: 'hilo',
            en: [xDe(centro, desde), suma ? 0.5 : 0.3, z - FILA + 0.5],
            hasta: [xDe(centro, hasta), suma ? 0.7 : 0.3, z - 0.5],
            radio: suma ? 0.075 : 0.05,
            arco: suma ? 0.35 : 0.15,
            material: suma ? 'cobre' : 'aluminio',
            luz,
          }))
        : []),
    ];
  };
  const ultimo = pasos.at(-1);
  return [
    ...pasos.flatMap((paso, i) => tira(`${id}/${String(i)}`, i, paso, i <= dados)),
    ...(ultimo === undefined
      ? []
      : tira(
          `${id}/prefijos`,
          pasos.length,
          { pieza: 'prefijos', nombre: 'prefijos', numeros: ultimo.numeros, llegan: [] },
          dados >= pasos.length,
        )),
  ];
}

const sumasDe = (pasos: readonly Paso[], dados: number): readonly number[] =>
  pasos.slice(0, dados + 1).flatMap(({ llegan }) => {
    const suyas = llegan.filter(({ suma }) => suma).length;
    return suyas === 0 ? [] : [suyas];
  });

const FICHA = 0.17;
/** Una pila con una ficha por suma. Las de cada paso cambian un poco de tono. */
function pila(
  id: string,
  pieza: string,
  [x, , z]: V3,
  porPaso: readonly number[],
  nombre: string,
  luces: readonly string[],
): readonly Solido[] {
  const total = porPaso.reduce((suma, una) => suma + una, 0);
  const fichas = porPaso.map((cuantas, i): Solido => {
    const debajo = porPaso.slice(0, i).reduce((suma, una) => suma + una, 0);
    return {
      id: `${id}/${String(i)}`,
      pieza,
      forma: 'cilindro',
      en: [x, debajo * FICHA, z - 1.6],
      mide: [2.6, FICHA - 0.03, 2.6],
      material: pieza === 'prefijos' ? 'aluminio' : 'oro',
      tono: i % 2 === 0 ? 0 : -0.35,
      luz: luces.includes(pieza) ? 0.5 : 0,
      copias: { cuantas: [1, cuantas, 1], paso: [1, FICHA, 1] },
    };
  });
  return [
    ...fichas,
    ...cartela(`${id}/dice`, pieza, [x, 0, z + 1.6], {
      renglones: [String(total), nombre],
      cuerpo: 1.15,
      ancho: 7.2,
      letra: 'interfaz',
    }),
  ];
}

const X = { hillis: -17.6, arbol: 13.6 } as const;

const solidosDe = ({ hillis, arbol, luces }: Estado): readonly Solido[] => [
  ...telar('hillis', X.hillis, HILLIS, hillis, luces),
  ...telar('arbol', X.arbol, ARBOL, arbol, luces),
  ...pila('pila/hillis', 'hillis', [X.hillis - 9, 0, 6.6], sumasDe(HILLIS, hillis), 'en 4 pasos', luces),
  ...pila('pila/arbol', 'arbol', [X.hillis - 0.6, 0, 6.6], sumasDe(ARBOL, arbol), 'el árbol', luces),
  ...pila('pila/bucle', 'prefijos', [X.hillis + 7.8, 0, 6.6], [CUANTOS - 1], 'un bucle', luces),
];

const MIRAR = { grados: -8, altura: 52 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
