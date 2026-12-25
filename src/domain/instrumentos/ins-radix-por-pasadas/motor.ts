import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { describir, narrar } from './palabras.ts';
import { deNumero, examinar, piezas } from './piezas.ts';
import { cifraDe, contar, conUnoMas, enOrdenPor, sumar, vacios } from './reparto.ts';
import type { Cifra } from './reparto.ts';

export interface Accion {
  readonly tipo: 'paso';
}

export interface Configuracion {
  readonly numeros: readonly number[];
  /** Por qué cifras se reparte, en ese orden. */
  readonly cifras: readonly [Cifra, ...Cifra[]];
  /** Si al colocar se empieza por el primero de la lista, que es lo que deja los empates como estaban. */
  readonly desdeElPrimero: boolean;
}

export type Fase = 'contar' | 'sumar' | 'colocar' | 'fin';

export interface Estado extends Configuracion {
  /** El reparto que se está haciendo, desde 0. */
  readonly reparto: number;
  readonly fase: Fase;
  /** La lista de la que se lee. */
  readonly de: readonly number[];
  /** La lista en la que se escribe. */
  readonly a: readonly (number | null)[];
  /** Cuántos hay en cada montón y, después de sumar, dónde va el siguiente. */
  readonly montones: readonly number[];
  readonly colocados: number;
}

export type Hecho =
  | { readonly tipo: 'cuenta'; readonly cifra: Cifra; readonly montones: number }
  | { readonly tipo: 'suma'; readonly cifra: Cifra }
  | {
      readonly tipo: 'coloca';
      readonly numero: number;
      readonly cifra: Cifra;
      readonly casilla: number;
      /** Si con este acaba el reparto: por qué cifras queda en orden la lista. */
      readonly acaba: { readonly enOrden: boolean; readonly quedan: number } | null;
    }
  | { readonly tipo: 'acabado' };

/** Lo que ha ocurrido y las piezas a las que afecta. */
export type Suceso = Hecho & { readonly piezas: readonly string[] };

interface Paso {
  readonly estado: Estado;
  readonly hecho: Hecho;
}

/** La cifra de este reparto. Al acabar, la del último. */
export const cifraDeAhora = ({ cifras, reparto }: Estado): Cifra => cifras[reparto] ?? cifras.at(-1) ?? 0;

/** El siguiente que se coloca: de izquierda a derecha o al revés. */
export function elQueToca({ de, colocados, desdeElPrimero, fase }: Estado): number | null {
  if (fase !== 'colocar') return null;
  return de[desdeElPrimero ? colocados : de.length - 1 - colocados] ?? null;
}

function colocar(estado: Estado, numero: number): Paso {
  const { cifras, reparto, a, montones, colocados } = estado;
  const cifra = cifraDeAhora(estado);
  const cual = cifraDe(numero, cifra);
  const casilla = montones[cual] ?? 0;
  const puesta = a.with(casilla, numero);
  const ultimo = colocados + 1 === estado.de.length;
  const seguido: Estado = {
    ...estado,
    a: puesta,
    montones: conUnoMas(montones, cual),
    colocados: colocados + 1,
  };
  const hecho: Hecho = { tipo: 'coloca', numero, cifra, casilla, acaba: null };
  if (!ultimo) return { estado: seguido, hecho };
  const lista = puesta.flatMap((uno) => (uno === null ? [] : [uno]));
  const quedan = cifras.length - reparto - 1;
  const enOrden = enOrdenPor(lista, cifras.slice(0, reparto + 1));
  // La lista en la que se ha escrito es la que se lee en el reparto siguiente.
  const otra: Estado = {
    ...estado,
    ...{ reparto: reparto + 1, fase: quedan === 0 ? 'fin' : 'contar', de: lista },
    ...{ a: lista.map(() => null), montones: vacios(), colocados: 0 },
  };
  return { estado: otra, hecho: { ...hecho, acaba: { enOrden, quedan } } };
}

function avanzar(estado: Estado): Paso {
  const cifra = cifraDeAhora(estado);
  switch (estado.fase) {
    case 'contar': {
      const montones = contar(estado.de, cifra);
      const usados = montones.filter((cuantos) => cuantos > 0).length;
      return {
        estado: { ...estado, montones, fase: 'sumar' },
        hecho: { tipo: 'cuenta', cifra, montones: usados },
      };
    }
    case 'sumar':
      return {
        estado: { ...estado, montones: sumar(estado.montones), fase: 'colocar' },
        hecho: { tipo: 'suma', cifra },
      };
    case 'colocar':
      return colocar(estado, elQueToca(estado) ?? 0);
    case 'fin':
      return { estado, hecho: { tipo: 'acabado' } };
  }
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  const { estado: ahora, hecho } = accion.tipo === 'paso' ? avanzar(estado) : { estado, hecho: null };
  if (hecho === null) return { estado, sucesos: [] };
  const cambian = piezas(estado).filter((id) => haCambiado(examinar(estado, id), examinar(ahora, id)));
  const suyas = hecho.tipo === 'coloca' ? [deNumero(hecho.numero), ...cambian] : cambian;
  return { estado: ahora, sucesos: [{ ...hecho, piezas: [...new Set(suyas)] }] };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-radix-por-pasadas',
  iniciar: (configuracion) => ({
    ...configuracion,
    ...{ reparto: 0, fase: 'contar', colocados: 0, montones: vacios() },
    ...{ de: configuracion.numeros, a: configuracion.numeros.map(() => null) },
  }),
  reducir,
  siguiente: ({ fase }) => (fase === 'fin' ? null : { tipo: 'paso' }),
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'después de cada reparto, la lista está en orden si solo se miran las cifras que ya han pasado',
      seCumple: ({ de, cifras, reparto }) => reparto === 0 || enOrdenPor(de, cifras.slice(0, reparto)),
      exigible: ({ cifras, desdeElPrimero }) =>
        desdeElPrimero && cifras.every((cifra, lugar) => lugar === 0 || cifra > (cifras[lugar - 1] ?? 0)),
    },
    {
      nombre: 'nadie se pierde, y cada número colocado está también en la lista de la que se lee',
      seCumple: ({ numeros, de, a }) =>
        de.length === numeros.length &&
        numeros.every((numero) => de.includes(numero)) &&
        a.every((numero) => numero === null || de.includes(numero)),
    },
  ],
};
