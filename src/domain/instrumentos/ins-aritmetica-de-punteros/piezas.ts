/** Las piezas del instrumento: los arrays con sus elementos, los punteros y el programa. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { TAMANOS, bytesHasta } from './maquina.ts';
import type { ArrayEnMemoria, Estado, Puntero } from './maquina.ts';
import { PROGRAMA, idDeArray, idDeElemento, idDePuntero, idDelFinal } from './textos.ts';

export const MISMO_BYTE = 'mismo-byte';

const enBytes = (cuantos: number): string => `${cuantos} ${cuantos === 1 ? 'byte' : 'bytes'}`;
const finDe = (array: ArrayEnMemoria): number => array.base + bytesHasta(array, array.valores.length);

export function piezas({ arrays, punteros }: Estado): readonly IdPieza[] {
  return [
    ...arrays.map(({ nombre }) => idDeArray(nombre)),
    ...punteros.map(({ nombre }) => idDePuntero(nombre)),
    PROGRAMA,
  ];
}

function piezaDeArray(array: ArrayEnMemoria): PiezaViva {
  const { nombre, tipo, base, valores } = array;
  return {
    id: idDeArray(nombre),
    padre: null,
    nombre: `El array \`${nombre}\``,
    valor: `${valores.length} elementos, ${enBytes(bytesHasta(array, valores.length))}`,
    explicacion: `\`${tipo} ${nombre}[${valores.length}]\` ocupa del byte ${base} al ${finDe(array) - 1}. Son sus elementos, uno detrás de otro, y en la memoria no hay nada más que le pertenezca.`,
    partes: [...valores.map((_, indice) => idDeElemento(nombre, indice)), idDelFinal(nombre)],
    relaciones: [],
  };
}

function piezaDeElemento(array: ArrayEnMemoria, indice: number, valor: string): PiezaViva {
  const { nombre, tipo, base } = array;
  const mide = TAMANOS[tipo];
  const desde = base + bytesHasta(array, indice);
  const donde =
    mide === 1 ? `Ocupa el byte ${desde}` : `Ocupa ${mide} bytes, del ${desde} al ${desde + mide - 1}`;
  return {
    id: idDeElemento(nombre, indice),
    padre: idDeArray(nombre),
    nombre: `\`${nombre}[${indice}]\``,
    valor,
    explicacion: `${donde}. También se puede escribir \`*(${nombre} + ${indice})\`.`,
    partes: [],
    relaciones: [],
  };
}

function piezaDelFinal({ arrays }: Estado, array: ArrayEnMemoria): PiezaViva {
  const { nombre } = array;
  const fin = finDe(array);
  const vecino = arrays.find(({ base }) => base === fin);
  const permiso = `Un puntero de \`${nombre}\` puede estar aquí y compararse con los demás, pero no leer`;
  return {
    id: idDelFinal(nombre),
    padre: idDeArray(nombre),
    nombre: `Uno más allá del final de \`${nombre}\``,
    termino: 'uno-mas-alla-del-final',
    valor: `byte ${fin}`,
    explicacion:
      vecino === undefined
        ? `${permiso}, porque aquí ya no hay ningún elemento suyo.`
        : `${permiso}. En este mismo byte empieza \`${vecino.nombre}\`, y eso no cambia nada.`,
    partes: [],
    relaciones:
      vecino === undefined
        ? []
        : [
            {
              tipo: 'equivale',
              matiz: MISMO_BYTE,
              hacia: idDeElemento(vecino.nombre, 0),
              explicacion:
                'La dirección es la misma. Solo un puntero sacado del segundo array puede leer lo que hay en ella.',
            },
          ],
  };
}

function piezaDePuntero({ nombre, sobre, indice, direccion }: Puntero): PiezaViva {
  const alFinal = indice === sobre.valores.length;
  const queGuarda = alFinal
    ? `la dirección que sigue al último elemento de \`${sobre.nombre}\`. Puede volver atrás, pero no leer ni avanzar más.`
    : `la dirección de \`${sobre.nombre}[${indice}]\`. Al sumarle 1 avanza ${enBytes(TAMANOS[sobre.tipo])}.`;
  return {
    id: idDePuntero(nombre),
    padre: null,
    nombre: `El puntero \`${nombre}\``,
    valor: `byte ${direccion}`,
    explicacion: `Es un \`${sobre.tipo} *\` y guarda ${queGuarda}`,
    partes: [],
    relaciones: [
      {
        tipo: 'apunta',
        hacia: alFinal ? idDelFinal(sobre.nombre) : idDeElemento(sobre.nombre, indice),
        explicacion: alFinal
          ? 'Señala el sitio donde el array ya ha acabado.'
          : 'Con esta dirección, `*` llega al elemento.',
      },
    ],
  };
}

function piezaDelPrograma({ cuenta, parada }: Estado): PiezaViva {
  const comun = { id: PROGRAMA, padre: null, nombre: 'El programa', partes: [], relaciones: [] };
  if (parada !== null) {
    return {
      ...comun,
      valor: `Detenido en \`${parada.expresion}\``,
      termino: 'comportamiento-indefinido',
      explicacion:
        'C no define esta operación. Un compilador puede suponer que nunca ocurre, así que lo que haría un programa real a partir de aquí no se puede deducir del código.',
    };
  }
  return {
    ...comun,
    valor: cuenta === null ? 'Todavía no ha calculado nada' : `\`${cuenta.expresion}\` da ${cuenta.valor}`,
    explicacion: 'Aquí se ve la última expresión que se ha calculado y lo que ha dado.',
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === PROGRAMA) return piezaDelPrograma(estado);
  const puntero = estado.punteros.find(({ nombre }) => idDePuntero(nombre) === id);
  if (puntero !== undefined) return piezaDePuntero(puntero);
  for (const array of estado.arrays) {
    if (id === idDeArray(array.nombre)) return piezaDeArray(array);
    if (id === idDelFinal(array.nombre)) return piezaDelFinal(estado, array);
    for (const [indice, valor] of array.valores.entries()) {
      if (id === idDeElemento(array.nombre, indice)) return piezaDeElemento(array, indice, valor);
    }
  }
  return null;
}
