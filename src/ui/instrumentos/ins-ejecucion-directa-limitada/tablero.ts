/** Lo que el dibujo saca del estado: los palotes de cada programa, los renglones del núcleo y por cuál va. */
import { INSTRUCCIONES_POR_TURNO } from '#dominio/instrumentos/ins-ejecucion-directa-limitada/maquina.ts';
import type {
  Estado,
  Hecho,
  Programa,
  Tarea,
} from '#dominio/instrumentos/ins-ejecucion-directa-limitada/maquina.ts';

/** Los huecos del carril, de arriba abajo. Entre el segundo y el tercero está el muro. */
export const HUECOS = { a: 0, b: 1, nucleo: 2 } as const satisfies Readonly<Record<Estado['quien'], number>>;

/** Dónde están los registros de un programa: con la ficha, esté donde esté, o guardados en el hueco de su programa. */
export const registrosEn = (
  { cargado, quien }: Estado,
  de: Programa,
): { readonly hueco: Estado['quien']; readonly cargado: boolean } =>
  cargado === de ? { hueco: quien, cargado: true } : { hueco: de, cargado: false };

/** Un palote por instrucción, en grupos de lo que cabe en un turno. */
export function gruposDe(hechas: number): readonly number[] {
  const enteros = Math.floor(hechas / INSTRUCCIONES_POR_TURNO);
  const sueltas = hechas % INSTRUCCIONES_POR_TURNO;
  return [
    ...Array.from({ length: enteros }, () => INSTRUCCIONES_POR_TURNO),
    ...(sueltas === 0 ? [] : [sueltas]),
  ];
}

/** Los palotes de un grupo, hechos a mano: cada uno se inclina a su manera, y siempre igual. */
export const trazosDe = (cuantos: number): string =>
  Array.from(
    { length: cuantos },
    (_, lugar) =>
      `M${2 + lugar * 3} ${lugar % 2 === 0 ? 2 : 3}L${lugar === 2 ? 1.4 + lugar * 3 : 2.5 + lugar * 3} 14`,
  ).join('');

export interface Renglon {
  readonly texto: string;
  readonly tarea: Tarea | null;
}

/** Lo que hace el núcleo, en el orden en que lo hace. Los dos primeros, una vez, al arrancar. */
export const renglonesDelNucleo = ({ tarea }: Estado): readonly Renglon[] => [
  { texto: 'apunta las puertas', tarea: 'apuntar-puertas' },
  { texto: 'pone el reloj', tarea: 'poner-reloj' },
  // El mismo renglón: al volver, o guarda registros o cierra al que se ha equivocado.
  tarea === 'cerrar'
    ? { texto: 'cierra A', tarea: 'cerrar' }
    : { texto: 'guarda registros', tarea: 'guardar' },
  { texto: 'elige quién sigue', tarea: 'elegir' },
  { texto: 'suelta', tarea: 'soltar' },
];

/** Una rutina empieza por mirar quién la llama. Quien entra por la mitad se salta ese renglón. */
export const renglonesDeLaRutina = ({ configuracion }: Estado): readonly Renglon[] => [
  { texto: '¿quién llama?', tarea: null },
  { texto: configuracion.programaDeA === 'apagar' ? 'apaga los avisos' : 'lee el disco', tarea: 'rutina' },
  { texto: 'vuelve', tarea: 'salir-de-la-rutina' },
];

export type Puerta = 'reloj' | 'errores' | 'teclado' | 'libre';

const LAS_QUE_ENTRAN: Readonly<Partial<Record<Hecho['tipo'], Puerta>>> = {
  'salta-el-reloj': 'reloj',
  'se-niega': 'errores',
  'llega-la-tecla': 'teclado',
  'se-cuela': 'libre',
};
/** Por dónde se acaba de entrar en el núcleo, si en este paso se ha entrado. */
export const puertaDe = ({ tipo }: Hecho): Puerta | null => LAS_QUE_ENTRAN[tipo] ?? null;
