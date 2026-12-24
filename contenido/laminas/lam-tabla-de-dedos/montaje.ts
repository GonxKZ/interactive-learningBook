/**
 * El círculo de dieciséis números, visto como se recorre. Las claves de cada nodo son los peldaños por los que se sube
 * hasta él, así que se ve de quién es cada una. Los dedos salen del 3 y van por el aire, y lo que tiene apuntado está al
 * lado, en una tabla de cuatro filas.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, celdas, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const POSICIONES = 16;
const NODOS = [0, 3, 5, 8, 11, 14] as const;
type Nodo = (typeof NODOS)[number];
const DEDOS = [
  { cual: 'uno', lejos: 1 },
  { cual: 'dos', lejos: 2 },
  { cual: 'cuatro', lejos: 4 },
  { cual: 'ocho', lejos: 8 },
] as const;
const BUSCA: Nodo = 3;
const CLAVE = 15;

const enElCirculo = (n: number): number => ((n % POSICIONES) + POSICIONES) % POSICIONES;
/** El primer nodo que hay desde esa posición, contándola a ella. */
const quienTiene = (posicion: number): Nodo =>
  NODOS.find((nodo) => nodo >= enElCirculo(posicion)) ?? NODOS[0];
/** Los nodos que conoce uno: los de sus cuatro dedos, sin repetir. */
const conocidos = (nodo: Nodo): readonly Nodo[] =>
  NODOS.filter((otro) => otro !== nodo && DEDOS.some(({ lejos }) => quienTiene(nodo + lejos) === otro));

export interface Estado {
  /** Los nodos por los que ha pasado la pregunta. Está en el último. */
  readonly camino: readonly Nodo[];
  /** El dedo que va a seguir. */
  readonly elige?: (typeof DEDOS)[number]['cual'];
  /** Se enciende lo que hay entre el 3 y la clave. */
  readonly distancia?: boolean;
  readonly sinDedos?: boolean;
  readonly hallada?: boolean;
}

export const REPOSO: Estado = { camino: [] };
const PASEO = [3, 5, 8, 11, 14, 0] as const;
export const estadoDelPaso = pasosDe<Estado>({
  'busca-la-15': [
    { camino: [3], distancia: true },
    { camino: [3], elige: 'ocho' },
    { camino: [3, 11] },
    { camino: [3, 11, 14] },
    { camino: [3, 11, 14, 0], hallada: true },
  ],
  'sin-dedos': PASEO.map((nodo, i) => ({
    camino: PASEO.slice(0, i + 1),
    sinDedos: true,
    hallada: nodo === quienTiene(CLAVE),
  })),
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.5;
const RADIO = 8.6;
const TORRE = 3;
const PELDANO = 0.55;

const sitio = (posicion: number): V3 => {
  const angulo = (2 * Math.PI * posicion) / POSICIONES;
  return [RADIO * Math.sin(angulo), SUELO, -RADIO * Math.cos(angulo)];
};
/** El borde de la cabeza de una torre, del lado en que está otra. */
const cabeza = (nodo: Nodo, hacia: Nodo): V3 => {
  const [x, y, z] = sitio(nodo);
  const [otraX, , otraZ] = sitio(hacia);
  const lejos = Math.hypot(otraX - x, otraZ - z);
  return [x + ((otraX - x) / lejos) * 1.15, y + TORRE, z + ((otraZ - z) / lejos) * 1.15];
};
const pieza = (nodo: Nodo): string => `circulo/n${String(nodo)}`;

/** Cuántas posiciones hay desde el nodo de delante: 1 es el primer peldaño de cada escalera. */
const peldanoDe = (posicion: number): number => {
  let cuantos = 1;
  while (!NODOS.some((nodo) => nodo === enElCirculo(posicion - cuantos))) cuantos += 1;
  return cuantos;
};

function circulo({ camino, distancia = false, hallada = false }: Estado): readonly Solido[] {
  const ahora = camino.at(-1);
  const suyos = Array.from({ length: POSICIONES }, (_, posicion): Solido => {
    const nodo = quienTiene(posicion);
    const esNodo = nodo === posicion;
    const alto = esNodo ? TORRE : PELDANO * peldanoDe(posicion);
    const ancho = esNodo ? 3 : 2.5;
    const encendida = (esNodo && ahora === nodo) || (hallada && nodo === quienTiene(CLAVE));
    const enMedio = distancia && posicion > BUSCA && posicion < CLAVE;
    return {
      id: `posicion-${String(posicion)}`,
      pieza: pieza(nodo),
      forma: 'cilindro',
      en: sitio(posicion),
      mide: [ancho, alto, ancho],
      material: esNodo ? 'aluminio' : 'papel',
      luz: encendida ? 1 : enMedio ? 0.45 : 0,
      // Encima de la 15 está la clave, que lleva el número.
      impresos: posicion === CLAVE ? [] : [letra(String(posicion), esNodo ? 1.5 : 1.2)],
      aparte: [0, esNodo ? 3 : 1.2, 0],
      turno: 0.4,
    };
  });
  const [x, y, z] = sitio(CLAVE);
  return [
    {
      id: 'suelo-del-circulo',
      pieza: 'circulo',
      forma: 'cilindro',
      en: [0, 0, 0],
      mide: [2 * RADIO + 4.4, SUELO, 2 * RADIO + 4.4],
      material: 'carton',
    },
    ...suyos,
    {
      id: 'la-clave',
      pieza: 'clave',
      forma: 'cilindro',
      en: [x, y + PELDANO, z],
      mide: [2.3, 0.9, 2.3],
      material: 'oro',
      luz: hallada || distancia ? 1 : 0,
      impresos: [letra(String(CLAVE), 1.3)],
      aparte: [0, 4, 0],
      turno: 0.4,
    },
  ];
}

const SUBE = { aparte: [0, 4.6, 0], turno: 0 } as const;

/** Los cuatro dedos del 3 y los saltos que dan los demás cuando les llega la pregunta. */
function saltos({ camino, elige, sinDedos = false }: Estado): readonly Solido[] {
  const pasa = (de: Nodo, a: Nodo): boolean => camino.some((nodo, i) => nodo === de && camino[i + 1] === a);
  const enCasa = camino.length < 2;
  const dedos = DEDOS.flatMap(({ cual, lejos }, i) => {
    const hasta = quienTiene(BUSCA + lejos);
    // Al 5 llevan dos dedos. Para ir a él vale el primero.
    const seguido = pasa(BUSCA, hasta) && cual !== 'dos';
    return flecha(
      `dedo-${cual}`,
      `dedos/${cual}`,
      cabeza(BUSCA, hasta),
      cabeza(hasta, BUSCA),
      { arco: 1.2 + i * 0.9, radio: 0.11, tendida: sinDedos ? cual === 'uno' : enCasa || seguido },
      { ...SUBE, luz: seguido || elige === cual ? 1 : 0 },
    );
  });
  const deLosDemas = NODOS.filter((nodo) => nodo !== BUSCA).flatMap((nodo) =>
    (sinDedos ? [quienTiene(nodo + 1)] : conocidos(nodo)).flatMap((otro) => {
      const seguido = pasa(nodo, otro);
      return flecha(
        `salto-${String(nodo)}-${String(otro)}`,
        pieza(nodo),
        cabeza(nodo, otro),
        cabeza(otro, nodo),
        {
          arco: 1.6,
          radio: 0.11,
          tendida: seguido || (camino.at(-1) === nodo && nodo !== quienTiene(CLAVE)),
        },
        { ...SUBE, luz: seguido ? 1 : 0 },
      );
    }),
  );
  return [...dedos, ...deLosDemas];
}

/** La pregunta, que va de nodo en nodo. Se pone detrás del número, para no taparlo. */
function pregunta({ camino }: Estado): readonly Solido[] {
  const donde = camino.at(-1);
  if (donde === undefined) return [];
  const [x, y, z] = sitio(donde);
  return [
    {
      id: 'la-pregunta',
      forma: 'esfera',
      en: [x, y + TORRE, z - 1.05],
      mide: [0.8, 0.8, 0.8],
      material: 'dato',
      luz: 1,
      aparte: [0, 3, 0],
      turno: 0.4,
    },
  ];
}

const TABLA = { x: 18.6, z: -4.4, entreFilas: 3, columna: 3.15 } as const;

function tabla({ elige, sinDedos = false, camino }: Estado): readonly Solido[] {
  const filas = DEDOS.flatMap(({ cual, lejos }, i) => {
    // Sin dedos solo apunta quién va detrás de él.
    if (sinDedos && i > 0) return [];
    const pide = enElCirculo(BUSCA + lejos);
    const luz = elige === cual || (sinDedos && camino.length === 1) ? 1 : 0;
    return celdas(
      `fila-${cual}`,
      `dedos/${cual}`,
      {
        celdas: [
          { texto: `+${String(lejos)}`, material: 'carton', luz },
          { texto: String(pide), luz },
          { texto: `n${String(quienTiene(pide))}`, material: 'aluminio', luz },
        ],
        centro: [TABLA.x, SUELO, TABLA.z + i * TABLA.entreFilas],
        mide: [3, 0.6, 2.5],
        cuerpo: 1.25,
      },
      { aparte: [1.5, 1 + (DEDOS.length - i) * 0.9, 0], turno: 0.8 },
    );
  });
  const rotulos = ['a', 'pide el', 'es'].map((texto, i) =>
    tarjeta(`rotulo-${String(i)}`, 'dedos', [TABLA.x + (i - 1) * TABLA.columna, SUELO, TABLA.z - 2.3], {
      renglones: [texto],
      cuerpo: 0.95,
      ancho: 3,
      fondo: 1.5,
      grosor: 0.1,
      letra: 'interfaz',
    }),
  );
  const fondo = DEDOS.length * TABLA.entreFilas + 2.6;
  const [x, y, z] = sitio(BUSCA);
  return [
    caja(
      'bandeja-de-los-dedos',
      'dedos',
      [TABLA.x, 0, TABLA.z - 3.7 + fondo / 2],
      [3 * TABLA.columna + 1, SUELO, fondo],
      'carton',
    ),
    ...rotulos,
    ...filas,
    // De quién es la tabla.
    ...flecha(
      'es-del-3',
      'dedos',
      [x + 1.4, y + TORRE / 2, z],
      [TABLA.x - 1.5 * TABLA.columna - 0.3, SUELO, TABLA.z - 2.3],
      { arco: 0.5, radio: 0.11 },
      { luz: 0 },
    ),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...circulo(estado),
  ...saltos(estado),
  ...pregunta(estado),
  ...tabla(estado),
];

const MIRAR = { grados: -10, altura: 50 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
