/** Una palabra de 32 bits y un truco. Cada paso añade el renglón que da la operación siguiente. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Motor, PiezaViva, RelacionViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { aCero, byteDe, contarUnos, deUnoEnUno, enHexadecimal, marcados, operacionesDe } from './trucos.ts';
import type { Truco } from './trucos.ts';

export interface Configuracion {
  readonly truco: Truco;
  /** Entera, sin signo y de 32 bits. */
  readonly palabra: number;
}

export interface Estado extends Configuracion {
  /** Lo que ha dado cada operación. */
  readonly renglones: readonly number[];
}

export interface Accion {
  readonly tipo: 'opera';
}

export type Suceso =
  | {
      readonly tipo: 'calculado';
      readonly renglon: number;
      readonly formula: string;
      readonly queHace: string;
      readonly acaba: boolean;
    }
  | { readonly tipo: 'nada-que-hacer' };

/** El renglón 0 es la palabra. */
export const idDeRenglon = (lugar: number): IdPieza => (lugar === 0 ? 'palabra' : `renglon-${lugar}`);
const BYTES = [3, 2, 1, 0] as const;
export const idDeByte = (lugar: number, cual: number): IdPieza => `${idDeRenglon(lugar)}/byte-${cual}`;

/** La palabra y todo lo que se ha calculado, en orden. */
export const valoresDe = ({ palabra, renglones }: Estado): readonly number[] => [palabra, ...renglones];

const acabado = ({ truco, renglones }: Estado): boolean => renglones.length === operacionesDe(truco).length;

const lista = (cosas: readonly number[]): string =>
  cosas.length < 2 ? cosas.join('') : `${cosas.slice(0, -1).join(', ')} y ${cosas.at(-1) ?? ''}`;

const bytes = (cuales: readonly number[]): string =>
  cuales.length === 0 ? 'ninguno' : cuales.length === 1 ? `el ${lista(cuales)}` : lista(cuales);

const unos = (valor: number): string => {
  const cuantos = contarUnos(valor);
  return cuantos === 0 ? 'ningún 1' : cuantos === 1 ? 'un solo 1' : `${cuantos} unos`;
};

function respuesta(estado: Estado): Pick<PiezaViva, 'valor' | 'explicacion'> {
  const { truco, palabra } = estado;
  if (!acabado(estado)) {
    const quedan = operacionesDe(truco).length - estado.renglones.length;
    return {
      valor: 'falta acabar',
      explicacion: quedan === 1 ? 'Queda una operación.' : `Quedan ${quedan} operaciones.`,
    };
  }
  const sale = estado.renglones.at(-1) ?? 0;
  switch (truco) {
    case 'quitar':
      return {
        valor: unos(sale),
        explicacion:
          palabra === 0
            ? 'No había ningún 1 que quitar.'
            : sale === 0
              ? 'No queda ninguno, así que la palabra era una potencia de dos.'
              : `La palabra tenía ${contarUnos(palabra)}, y le falta el de más a la derecha.`,
      };
    case 'aislar':
      if (palabra === 0)
        return { valor: unos(0), explicacion: 'La palabra es 0, y no hay ninguno con el que quedarse.' };
      return {
        valor: `el 1 del bit ${Math.log2(sale)}`,
        explicacion: 'Es el de más a la derecha. Los bits se cuentan desde el 0.',
      };
    case 'potencia':
      if (palabra === 0)
        return {
          valor: '0',
          explicacion: 'Con el 0 no vale. Al restarle 1 se llena todo de unos, y al sumarlo vuelve a 0.',
        };
      return {
        valor: sale === 0 ? 'no cabe' : String(sale),
        explicacion:
          sale === 0
            ? 'Tendría que salir 2³², que ya no cabe en 32 bits, y sale un 0.'
            : sale === palabra
              ? `${palabra} ya era una potencia de dos, y se queda como estaba.`
              : `Es la primera potencia de dos que no es menor que ${palabra}.`,
      };
    case 'byte-a-cero':
    case 'sin-el-no':
      return {
        valor: marcados(sale).length === 0 ? 'ningún byte marcado' : `marcados: ${bytes(marcados(sale))}`,
        explicacion: `Bytes que valen cero de verdad: ${bytes(aCero(palabra))}. Se cuentan desde la derecha, empezando por el 0.`,
      };
  }
}

const enBinario = (valor: number, cifras: number): string => valor.toString(2).padStart(cifras, '0');

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'respuesta') {
    const ultimo = estado.renglones.length;
    return {
      id,
      padre: null,
      nombre: 'Lo que sale',
      ...respuesta(estado),
      partes: [],
      relaciones: acabado(estado)
        ? [{ tipo: 'necesita', hacia: idDeRenglon(ultimo), explicacion: 'Se lee en el último renglón.' }]
        : [],
    };
  }
  const valores = valoresDe(estado);
  const lugar = valores.findIndex(
    (_, cual) => id === idDeRenglon(cual) || id.startsWith(`${idDeRenglon(cual)}/`),
  );
  const valor = valores[lugar];
  if (valor === undefined) return null;
  const operacion = lugar === 0 ? undefined : operacionesDe(estado.truco)[lugar - 1];
  const nombre = operacion === undefined ? 'La palabra' : `\`${operacion.formula}\``;
  if (id === idDeRenglon(lugar))
    return {
      id,
      padre: null,
      nombre,
      valor: `\`${enHexadecimal(valor)}\``,
      explicacion:
        operacion?.queHace ?? `En decimal es ${valor}, y ${valor === 0 ? 'no ' : ''}tiene ${unos(valor)}.`,
      partes: BYTES.map((cual) => idDeByte(lugar, cual)),
      relaciones: (operacion?.usa ?? []).map((otro): RelacionViva => ({
        tipo: 'necesita',
        hacia: idDeRenglon(otro),
        explicacion: 'Se calcula con él, en los 32 bits a la vez.',
      })),
    };
  const cual = BYTES.find((uno) => id === idDeByte(lugar, uno));
  if (cual === undefined) return null;
  const suyo = byteDe(valor, cual);
  return {
    id,
    padre: idDeRenglon(lugar),
    nombre: `Byte ${cual} de ${lugar === 0 ? 'la palabra' : nombre}`,
    valor: `\`${suyo.toString(16).padStart(2, '0')}\``,
    explicacion: `En binario, \`${enBinario(suyo, 8)}\`.`,
    partes: [],
    relaciones: [],
  };
}

function reducir(estado: Estado): Transicion<Estado, Suceso> {
  const operacion = operacionesDe(estado.truco)[estado.renglones.length];
  if (operacion === undefined) return { estado, sucesos: [{ tipo: 'nada-que-hacer' }] };
  const ahora = { ...estado, renglones: [...estado.renglones, operacion.calcular(valoresDe(estado))] };
  return {
    estado: ahora,
    sucesos: [
      {
        tipo: 'calculado',
        renglon: ahora.renglones.length,
        formula: operacion.formula,
        queHace: operacion.queHace,
        acaba: acabado(ahora),
      },
    ],
  };
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-truco-de-bits',
  iniciar: ({ truco, palabra }) => ({ truco, palabra, renglones: [] }),
  reducir,
  siguiente: (estado) => (acabado(estado) ? null : { tipo: 'opera' }),
  describir: (_, { truco, renglones }) => {
    const operacion = operacionesDe(truco)[renglones.length];
    return operacion === undefined ? 'No queda nada que calcular' : `Calcula \`${operacion.formula}\``;
  },
  narrar: (suceso) => {
    if (suceso.tipo === 'nada-que-hacer')
      return { texto: 'Ya están hechas todas las operaciones del truco.', piezas: ['respuesta'] };
    return {
      texto: suceso.queHace,
      piezas: [
        idDeRenglon(suceso.renglon),
        ...BYTES.map((cual) => idDeByte(suceso.renglon, cual)),
        'respuesta',
      ],
    };
  },
  piezas: (estado) => [...valoresDe(estado).map((_, lugar) => idDeRenglon(lugar)), 'respuesta'],
  examinar,
  invariantes: [
    {
      nombre: 'el truco da lo mismo que mirar los bits de uno en uno',
      exigible: ({ truco }) => truco === 'quitar' || truco === 'aislar' || truco === 'potencia',
      seCumple: (estado) =>
        !acabado(estado) || estado.renglones.at(-1) === deUnoEnUno(estado.truco, estado.palabra),
    },
    {
      nombre: 'el primer byte marcado es el primero que vale cero',
      exigible: ({ truco }) => truco !== 'sin-el-no',
      seCumple: (estado) => {
        const { truco, palabra, renglones } = estado;
        if (!acabado(estado) || (truco !== 'byte-a-cero' && truco !== 'sin-el-no')) return true;
        return marcados(renglones.at(-1) ?? 0)[0] === aCero(palabra)[0];
      },
    },
    {
      nombre: 'cada renglón sale de los de antes',
      seCumple: (estado) => {
        const valores = valoresDe(estado);
        return estado.renglones.every(
          (valor, lugar) =>
            operacionesDe(estado.truco)[lugar]?.calcular(valores.slice(0, lugar + 1)) === valor,
        );
      },
    },
  ],
};
