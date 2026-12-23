import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { grupoDe, GRUPOS, UNIVERSO } from './arbol.ts';
import { arbolDe } from './estado.ts';
import type { Estado } from './estado.ts';
import { sitios } from './narracion.ts';

const DE_CADA_UNO = UNIVERSO / GRUPOS;
const LOS_GRUPOS = Array.from({ length: GRUPOS }, (_, g) => ({ id: `grupo-${g}` satisfies IdPieza, g }));

export const piezas = ({ forma }: Estado): readonly IdPieza[] =>
  forma === 'array' ? ['array', 'cuenta'] : ['raiz', 'resumen', ...LOS_GRUPOS.map(({ id }) => id), 'cuenta'];

const enumerar = (cosas: readonly (number | string)[]): string =>
  cosas.length < 2 ? cosas.join('') : `${cosas.slice(0, -1).join(', ')} y ${cosas.at(-1) ?? ''}`;

function delArbol(estado: Estado, id: string): PiezaViva | null {
  const arbol = arbolDe(estado);
  const conAlgo = [...(arbol?.grupos.keys() ?? [])].sort((uno, otro) => uno - otro);
  if (id === 'raiz')
    return {
      id,
      padre: null,
      nombre: 'El árbol entero',
      valor: arbol === null ? 'vacío' : `el menor es el ${arbol.menor} y el mayor, el ${arbol.mayor}`,
      explicacion:
        'Tiene a mano el menor y el mayor. El menor solo está aquí, y los demás se reparten en cuatro grupos por sus dos bits de la izquierda.',
      partes: [],
      relaciones: [],
      termino: 'arbol-de-van-emde-boas',
    };
  if (id === 'resumen')
    return {
      id,
      padre: null,
      nombre: 'El resumen',
      valor:
        conAlgo.length === 0
          ? 'todos los grupos están vacíos'
          : `hay algo en ${conAlgo.length === 1 ? 'el grupo' : 'los grupos'} ${enumerar(conAlgo)}`,
      explicacion:
        'Es otro árbol, para números de dos bits, y lo que guarda son los grupos que no están vacíos.',
      partes: [],
      relaciones: LOS_GRUPOS.filter(({ g }) => conAlgo.includes(g)).map((grupo) => ({
        tipo: 'describe',
        hacia: grupo.id,
        explicacion: 'Dice que ahí hay algo, y no hace falta ir a mirarlo.',
      })),
    };
  const cual = LOS_GRUPOS.find((grupo) => grupo.id === id);
  if (cual === undefined) return null;
  const { g } = cual;
  const suyos = estado.numeros.filter((x) => x !== arbol?.menor && grupoDe(x) === g);
  return {
    id: cual.id,
    padre: null,
    nombre: `El grupo ${g}, del ${g * DE_CADA_UNO} al ${(g + 1) * DE_CADA_UNO - 1}`,
    valor: suyos.length === 0 ? 'vacío' : enumerar(suyos),
    explicacion: 'Es otro árbol para números de dos bits, con su menor, su mayor y sus propios grupos.',
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const { forma, numeros, x, hechas } = estado;
  if (id === 'cuenta')
    return {
      id,
      padre: null,
      nombre: 'La búsqueda',
      valor: `el que va detrás del ${x}, ${sitios(forma, hechas)}`,
      explicacion:
        forma === 'array'
          ? 'Se miran una a una las casillas que siguen.'
          : 'En cada árbol se baja a un solo sitio, a un grupo o al resumen. Nunca a los dos.',
      partes: [],
      relaciones: [],
    };
  if (forma === 'array')
    return id === 'array'
      ? {
          id,
          padre: null,
          nombre: 'Una casilla por número',
          valor: numeros.length === 0 ? 'todas vacías' : `están ${enumerar(numeros)}`,
          explicacion: 'Saber si un número está es mirar su casilla. Saber cuál le sigue es ir probando.',
          partes: [],
          relaciones: [],
        }
      : null;
  return delArbol(estado, id);
}
