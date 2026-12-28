import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { cambiar, preparar } from './lista.ts';
import type { Manera, Orden } from './lista.ts';
import { describir, narrar } from './palabras.ts';
import { examinar, piezas } from './piezas.ts';

export interface Accion {
  readonly tipo: 'paso';
}

export interface Configuracion {
  readonly manera: Manera;
  readonly numeros: readonly number[];
  readonly orden: Orden;
  readonly pivote: number;
}

/** El contador de dos bits con el que se adivina el `if`. Con 2 o 3 se apuesta que sí. */
export type Confianza = 0 | 1 | 2 | 3;

/** Lo que pasó al mirar un número. */
export interface Mirado {
  readonly seCambio: boolean;
  /** Si el adivino falló. `null` cuando no había nada que adivinar. */
  readonly fallo: boolean | null;
}

export interface Estado {
  readonly manera: Manera;
  readonly numeros: readonly number[];
  readonly pivote: number;
  /** En Lomuto, cuántos menores hay ya delante. En Hoare, por dónde va el dedo de la izquierda. */
  readonly izquierda: number;
  /** En Lomuto, el siguiente que se mira. En Hoare, por dónde va el dedo de la derecha. */
  readonly dedo: number;
  readonly acabado: boolean;
  readonly confianza: Confianza;
  readonly mirados: readonly Mirado[];
  readonly comparaciones: number;
  readonly intercambios: number;
  readonly fallos: number;
}

export type Hecho =
  | {
      readonly tipo: 'mira';
      readonly numero: number;
      readonly pivote: number;
      readonly menor: boolean;
      /** Lo que había apostado el adivino. */
      readonly apuesta: boolean | null;
      /** Con quién se cambia de sitio. Puede ser él mismo. */
      readonly cambiaCon: number | null;
      /** Si se cambian haga falta o no. */
      readonly siempre: boolean;
      readonly menores: number;
    }
  | {
      readonly tipo: 'coloca';
      readonly pivote: number;
      readonly cambiaCon: number;
      readonly menores: number;
    }
  | {
      readonly tipo: 'dedos';
      readonly izquierda: number;
      readonly derecha: number;
      /** Cuántos quedan a la izquierda, si los dedos ya se han cruzado. */
      readonly quedan: number | null;
    }
  | { readonly tipo: 'acabado' };

/** Lo que ha ocurrido y las piezas a las que afecta. */
export type Suceso = Hecho & { readonly piezas: readonly string[] };

interface Paso {
  readonly estado: Estado;
  readonly hecho: Hecho;
}

const mover = (confianza: Confianza, si: boolean): Confianza => {
  if (si) return confianza === 0 ? 1 : confianza === 1 ? 2 : 3;
  return confianza === 3 ? 2 : confianza === 2 ? 1 : 0;
};

/** El último paso de Lomuto pone el pivote detrás de los menores. */
function colocar(estado: Estado): Paso {
  const { numeros, izquierda, pivote } = estado;
  return {
    estado: {
      ...estado,
      numeros: cambiar(numeros, izquierda, numeros.length - 1),
      intercambios: estado.intercambios + 1,
      acabado: true,
    },
    hecho: { tipo: 'coloca', pivote, cambiaCon: numeros[izquierda] ?? pivote, menores: izquierda },
  };
}

function lomuto(estado: Estado): Paso {
  const { manera, numeros, pivote, izquierda, dedo, confianza } = estado;
  const numero = numeros[dedo];
  if (numero === undefined || dedo >= numeros.length - 1) return colocar(estado);
  const menor = numero < pivote;
  const apuesta = manera === 'con-salto' ? confianza >= 2 : null;
  const siempre = manera === 'sin-salto';
  const seCambia = menor || siempre;
  const fallo = apuesta === null ? null : apuesta !== menor;
  const menores = izquierda + (menor ? 1 : 0);
  return {
    estado: {
      ...estado,
      numeros: seCambia ? cambiar(numeros, dedo, izquierda) : numeros,
      izquierda: menores,
      dedo: dedo + 1,
      confianza: apuesta === null ? confianza : mover(confianza, menor),
      mirados: [...estado.mirados, { seCambio: seCambia, fallo }],
      comparaciones: estado.comparaciones + 1,
      intercambios: estado.intercambios + (seCambia ? 1 : 0),
      fallos: estado.fallos + (fallo === true ? 1 : 0),
    },
    hecho: {
      ...{ tipo: 'mira', numero, pivote, menor, apuesta, siempre, menores },
      cambiaCon: seCambia ? (numeros[izquierda] ?? numero) : null,
    },
  };
}

/** Los dos dedos avanzan hasta que se paran, y si no se han cruzado, los dos números se cambian. */
function hoare(estado: Estado): Paso {
  const { numeros, pivote } = estado;
  let { izquierda, dedo, comparaciones } = estado;
  do izquierda++;
  while ((comparaciones++, (numeros[izquierda] ?? pivote) < pivote));
  do dedo--;
  while ((comparaciones++, (numeros[dedo] ?? pivote) > pivote));
  const cruzados = izquierda >= dedo;
  return {
    estado: {
      ...estado,
      ...{ izquierda, dedo, comparaciones, acabado: cruzados },
      numeros: cruzados ? numeros : cambiar(numeros, izquierda, dedo),
      intercambios: estado.intercambios + (cruzados ? 0 : 1),
    },
    hecho: {
      tipo: 'dedos',
      izquierda: numeros[izquierda] ?? pivote,
      derecha: numeros[dedo] ?? pivote,
      quedan: cruzados ? dedo + 1 : null,
    },
  };
}

function reducir(estado: Estado, _: Accion): Transicion<Estado, Suceso> {
  if (estado.acabado) return { estado, sucesos: [{ tipo: 'acabado', piezas: [] }] };
  const { estado: ahora, hecho } = estado.manera === 'hoare' ? hoare(estado) : lomuto(estado);
  const cambian = piezas(ahora).filter((id) => haCambiado(examinar(estado, id), examinar(ahora, id)));
  return { estado: ahora, sucesos: [{ ...hecho, piezas: cambian }] };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-particion-sin-saltos',
  iniciar: ({ manera, numeros, orden, pivote }) => ({
    ...{ manera, pivote, acabado: false, confianza: 1, mirados: [] },
    ...{ comparaciones: 0, intercambios: 0, fallos: 0 },
    numeros: preparar(numeros, orden, pivote, manera),
    izquierda: manera === 'hoare' ? -1 : 0,
    dedo: manera === 'hoare' ? numeros.length : 0,
  }),
  reducir,
  siguiente: ({ acabado }) => (acabado ? null : { tipo: 'paso' }),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'lo que ha quedado a la izquierda es menor que el pivote, y en Hoare puede ser igual',
      seCumple: ({ manera, numeros, pivote, izquierda }) =>
        numeros
          .slice(0, Math.max(0, izquierda))
          .every((numero) => numero < pivote || (manera === 'hoare' && numero === pivote)),
    },
    {
      nombre: 'ningún número se pierde ni se repite',
      seCumple: ({ numeros, pivote }) => new Set(numeros).size === numeros.length && numeros.includes(pivote),
    },
    {
      nombre: 'al acabar, los menores que el pivote están antes que los mayores',
      seCumple: ({ numeros, pivote, acabado }) => {
        const ultimo = numeros.findLastIndex((numero) => numero < pivote);
        const primero = numeros.findIndex((numero) => numero > pivote);
        return !acabado || primero === -1 || ultimo < primero;
      },
    },
  ],
};
