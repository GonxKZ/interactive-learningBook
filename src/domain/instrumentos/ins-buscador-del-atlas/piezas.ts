/** Lo que se puede señalar: la clave, la línea que hay que identificar y las de todos los oficios. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { contestadas, nodoEn, oficiosDe, oficiosDesde } from './clave.ts';
import type { Estado } from './estado.ts';
import { FUERA, LINEAS, OFICIOS, SE_ESCRIBE } from './oficios.ts';
import type { Destino, IdOficio } from './oficios.ts';
import { comoSeLee, HAZ_LA_FICHA, idDeOficio, loQueHace, NO_ESTA } from './textos.ts';

export const primerNivel = ({ simbolo, problema }: Estado): readonly IdPieza[] => [
  ...(problema === null ? [] : ['linea']),
  'clave',
  ...oficiosDe(simbolo).map(idDeOficio),
];

export type ComoVa = 'puede ser' | 'descartado' | 'es este';

export function comoVa(estado: Estado, oficio: IdOficio): ComoVa {
  const nodo = nodoEn(estado);
  if (nodo === oficio) return 'es este';
  return oficiosDesde(nodo).includes(oficio) ? 'puede ser' : 'descartado';
}

function oficioVivo(estado: Estado, oficio: IdOficio): PiezaViva {
  const { codigo, nodo } = OFICIOS[oficio];
  return {
    id: idDeOficio(oficio),
    padre: null,
    nombre: `\`${codigo}\``,
    categoria: 'norma',
    valor: comoVa(estado, oficio),
    explicacion: `${loQueHace(oficio)} ${comoSeLee(oficio)}`,
    cifras: [{ nombre: 'En el árbol de Clang', valor: `\`${nodo}\``, categoria: 'implementacion' }],
    partes: [],
    relaciones: [],
  };
}

function loQueDice(nodo: Destino): Pick<PiezaViva, 'valor' | 'explicacion'> {
  if (nodo === FUERA) return { valor: NO_ESTA.slice(0, -1), explicacion: HAZ_LA_FICHA };
  return typeof nodo === 'string'
    ? { valor: OFICIOS[nodo].hace, explicacion: 'Es el único oficio que cuadra con todas las respuestas.' }
    : { valor: nodo.pregunta, explicacion: 'Cada respuesta descarta unos cuantos, y al final queda uno.' };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { simbolo, problema } = estado;
  if (id === 'linea' && problema !== null) {
    return {
      id,
      padre: null,
      nombre: 'La línea que hay que leer',
      valor: `\`${LINEAS[problema].codigo}\``,
      explicacion: 'Las respuestas salen de aquí, de lo que tiene a los lados el símbolo señalado.',
      partes: [],
      relaciones: [{ tipo: 'alimenta', hacia: 'clave', explicacion: 'Se contesta mirándola.' }],
    };
  }
  if (id === 'clave') {
    const nodo = nodoEn(estado);
    return {
      id,
      padre: null,
      nombre: `La clave de \`${SE_ESCRIBE[simbolo]}\``,
      ...loQueDice(nodo),
      cifras: contestadas(estado).map(({ pregunta, dice }) => ({
        nombre: pregunta,
        valor: dice,
        categoria: 'ilustracion' as const,
      })),
      partes: [],
      relaciones: [],
    };
  }
  const oficio = oficiosDe(simbolo).find((uno) => idDeOficio(uno) === id);
  return oficio === undefined ? null : oficioVivo(estado, oficio);
}
