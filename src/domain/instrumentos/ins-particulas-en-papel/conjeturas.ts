/**
 * Las frases sobre la caja que el lector puede proponer como invariante, y el examen que las prueba de
 * verdad: con todos los estados que puede tener la caja, no con unos cuantos ejemplos.
 */
import type { Caja, Particula, Sentido } from './caja.ts';
import { darPaso, estaDentro } from './caja.ts';

/** En el orden en que se le ofrecen al lector. */
export const IDS_DE_CONJETURA = [
  'a-sola',
  'suma-impar',
  'suma-fija',
  'dos-y-dos',
  'b-antes-que-c',
  'dentro',
  'bandos',
] as const;
export type IdConjetura = (typeof IDS_DE_CONJETURA)[number];

export interface Conjetura {
  readonly texto: string;
  /** Si el estado la cumple. `inicial` es la caja con la que se empezó, que alguna frase menciona. */
  readonly vale: (caja: Caja, inicial: Caja) => boolean;
}

const suma = ({ particulas }: Caja): number => particulas.reduce((total, { x }) => total + x, 0);
const llamada = ({ particulas }: Caja, nombre: string): Particula | undefined =>
  particulas.find((particula) => particula.nombre === nombre);
const esImpar = (numero: number): boolean => numero % 2 !== 0;

export const CONJETURAS: Readonly<Record<IdConjetura, Conjetura>> = {
  bandos: {
    texto: 'A está en una casilla par y las otras tres en impares, o al revés',
    vale: (caja) => {
      const [primera, ...otras] = caja.particulas;
      return primera !== undefined && otras.every(({ x }) => esImpar(x) !== esImpar(primera.x));
    },
  },
  'a-sola': {
    texto: 'A no comparte casilla con ninguna otra',
    vale: (caja) => {
      const [primera, ...otras] = caja.particulas;
      return primera !== undefined && otras.every(({ x }) => x !== primera.x);
    },
  },
  'suma-impar': {
    texto: 'La suma de las cuatro posiciones es impar',
    vale: (caja) => esImpar(suma(caja)),
  },
  'suma-fija': {
    texto: 'La suma de las cuatro posiciones es la del principio',
    vale: (caja, inicial) => suma(caja) === suma(inicial),
  },
  'dos-y-dos': {
    texto: 'Van tantas hacia la derecha como hacia la izquierda',
    vale: ({ particulas }) => particulas.reduce<number>((total, { v }) => total + v, 0) === 0,
  },
  'b-antes-que-c': {
    texto: 'B está más a la izquierda que C',
    vale: (caja) => {
      const b = llamada(caja, 'B');
      const c = llamada(caja, 'C');
      return b !== undefined && c !== undefined && b.x < c.x;
    },
  },
  dentro: {
    texto: 'Ninguna partícula se ha salido de la caja',
    vale: ({ ancho, particulas }) => particulas.every(({ x }) => estaDentro(x, ancho)),
  },
};

export const cumple = (id: IdConjetura, caja: Caja, inicial: Caja = caja): boolean =>
  CONJETURAS[id].vale(caja, inicial);

export interface Contraejemplo {
  /** Un estado que cumple la frase. */
  readonly antes: Caja;
  /** El mismo estado un paso después, que ya no la cumple. */
  readonly despues: Caja;
  /** Si la caja del lector pasa por él. Una frase puede ser cierta siempre y no conservarse. */
  readonly seLlega: boolean;
}

export interface Examen {
  readonly id: IdConjetura;
  readonly valeAlEmpezar: boolean;
  /** `null` si cada paso la conserva, partiendo de cualquier estado que la cumpla. */
  readonly contraejemplo: Contraejemplo | null;
  /** Si de la frase sale que A no comparte casilla. */
  readonly basta: boolean;
  /** Si no basta, el estado más parecido a la caja que la cumple con A acompañada. */
  readonly juntaAA: Caja | null;
  /** El primer instante en el que la caja del lector no la cumple. */
  readonly primeraVezFalsa: number | null;
  /** Cuántos estados se han probado. */
  readonly estados: number;
}

const SENTIDOS: readonly Sentido[] = [1, -1];

/** Pasa por todos los estados de una caja. Son hasta 160 000, así que no se guardan en ninguna lista. */
function porCadaEstado(
  { ancho, particulas }: Caja,
  visitar: (estado: readonly Particula[]) => void,
  elegidas: readonly Particula[] = [],
): void {
  const siguiente = particulas[elegidas.length];
  if (siguiente === undefined) {
    visitar(elegidas);
    return;
  }
  for (let x = 0; x < ancho; x += 1) {
    for (const v of SENTIDOS) {
      porCadaEstado({ ancho, particulas }, visitar, [...elegidas, { nombre: siguiente.nombre, x, v }]);
    }
  }
}

/** Cuánto hay que cambiar la caja para llegar a un estado: casillas movidas y sentidos vueltos. */
const distancia = (una: Caja, particulas: readonly Particula[]): number =>
  una.particulas.reduce((total, { x, v }, i) => {
    const otra = particulas[i];
    return otra === undefined ? total : total + Math.abs(otra.x - x) + (otra.v === v ? 0 : 1);
  }, 0);

/** Los pasos que hace falta mirar para haber visto todo lo que hará la caja: la repetición o la salida. */
function* historia(caja: Caja, rebote: boolean): Generator<Caja> {
  let actual = caja;
  for (let t = 0; t <= 2 * caja.ancho; t += 1) {
    yield actual;
    actual = darPaso(actual, rebote);
  }
}

/** El fallo que ocurre de verdad en la caja del lector, si lo hay. */
function falloEnLaCaja(id: IdConjetura, caja: Caja, rebote: boolean): Contraejemplo | null {
  for (const antes of historia(caja, rebote)) {
    const despues = darPaso(antes, rebote);
    if (cumple(id, antes, caja) && !cumple(id, despues, caja)) return { antes, despues, seLlega: true };
  }
  return null;
}

/** El estado que más se parece a la caja del lector, de entre los que se le van enseñando. */
interface MasParecido {
  estado: Caja | null;
  distancia: number;
}
const nadieTodavia = (): MasParecido => ({ estado: null, distancia: Number.POSITIVE_INFINITY });

/** Prueba una frase con los tres pasos de la demostración. */
export function examinarConjetura(id: IdConjetura, caja: Caja, rebote: boolean): Examen {
  const { vale } = CONJETURAS[id];
  const enLaCaja = falloEnLaCaja(id, caja, rebote);
  const conAAcompanada = nadieTodavia();
  const queLaPierde = nadieTodavia();
  let estados = 0;
  porCadaEstado(caja, (particulas) => {
    estados += 1;
    const estado: Caja = { ancho: caja.ancho, particulas };
    if (!vale(estado, caja)) return;
    const lejos = distancia(caja, particulas);
    if (lejos < conAAcompanada.distancia && !cumple('a-sola', estado)) {
      conAAcompanada.estado = estado;
      conAAcompanada.distancia = lejos;
    }
    if (enLaCaja === null && lejos < queLaPierde.distancia && !vale(darPaso(estado, rebote), caja)) {
      queLaPierde.estado = estado;
      queLaPierde.distancia = lejos;
    }
  });
  const enOtra =
    queLaPierde.estado === null
      ? null
      : { antes: queLaPierde.estado, despues: darPaso(queLaPierde.estado, rebote), seLlega: false };
  const primera = [...historia(caja, rebote)].findIndex((instante) => !vale(instante, caja));
  return {
    id,
    valeAlEmpezar: vale(caja, caja),
    contraejemplo: enLaCaja ?? enOtra,
    basta: conAAcompanada.estado === null,
    juntaAA: conAAcompanada.estado,
    primeraVezFalsa: primera === -1 ? null : primera,
    estados,
  };
}

const RECORDADOS = 64;
const recordados = new Map<string, Examen>();

/**
 * El mismo examen, sin repetirlo para la misma caja y la misma frase. Mirar 160 000 estados tarda más de
 * lo que dura un gesto del lector, y la respuesta es siempre la misma.
 */
export function examinarUnaVez(id: IdConjetura, caja: Caja, rebote: boolean): Examen {
  const clave = JSON.stringify([
    id,
    caja.ancho,
    caja.particulas.map(({ nombre, x, v }) => [nombre, x, v]),
    rebote,
  ]);
  const sabido = recordados.get(clave);
  if (sabido !== undefined) return sabido;
  if (recordados.size >= RECORDADOS) recordados.clear();
  const examen = examinarConjetura(id, caja, rebote);
  recordados.set(clave, examen);
  return examen;
}
