/** Las piezas que comparten todos los instrumentos que enseñan la representación intermedia. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import type { Analisis, ProgramaComprobado } from '../analisis.ts';
import { codigo } from '../errores.ts';
import { citar, numeroDe, pieza } from '../guion.ts';
import { largoParaUnInstrumento } from '../errores-de-lexico.ts';
import { decirPosicion, PRINCIPIO, tramoVacio } from '../posicion.ts';
import { preparar } from '../preparar.ts';
import { bajar } from './bajar.ts';
import { glosar } from './glosas.ts';
import {
  escribirFinal,
  escribirInstruccion,
  nombreDeBloque,
  operandosDeFinal,
  predecesoresDe,
  registrosDe,
  sucesoresDe,
  type FuncionIr,
  type Instruccion,
  type ProgramaIr,
} from './ir.ts';

/** Un programa de L y la función suya que se está mirando. */
export interface ConfiguracionDeIr {
  readonly fuente: string;
  /** Sin ella, `principal`, o la primera si el programa no la tiene. */
  readonly funcion?: string;
}

/** Lo que hace falta para hablar de una función traducida y del trozo de L del que sale cada cosa. */
export interface FuncionElegida {
  readonly comprobado: ProgramaComprobado;
  readonly programa: ProgramaIr;
  readonly funcion: FuncionIr;
  /** El trozo de L del que sale un nodo, y dónde está. */
  readonly origen: (nodo: number) => { readonly trozo: string; readonly sitio: string };
  readonly nombreDe: (nodo: number) => string;
}

/** La traducción de cada programa preparado. Es siempre la misma, así que se hace una vez. */
const traducidos = new WeakMap<ProgramaComprobado, ProgramaIr>();
function traducir(comprobado: ProgramaComprobado): ProgramaIr {
  const conocido = traducidos.get(comprobado);
  if (conocido !== undefined) return conocido;
  const programa = bajar(comprobado);
  traducidos.set(comprobado, programa);
  return programa;
}

/** Con el doble, los ocho pases ya tardan más de un segundo. */
export const LETRAS_MAXIMAS = 8000;

export function elegirFuncion({ fuente, funcion: pedida = 'principal' }: ConfiguracionDeIr): {
  readonly errores: Analisis['errores'];
  /** `null` si el programa tiene errores o ninguna función. */
  readonly elegida: FuncionElegida | null;
} {
  const { analisis, preparado } = preparar(fuente);
  const { errores } = analisis;
  if (preparado === null) return { errores, elegida: null };
  const { comprobado } = preparado;
  if (fuente.length > LETRAS_MAXIMAS) {
    const largo = largoParaUnInstrumento(fuente.length, LETRAS_MAXIMAS, tramoVacio(PRINCIPIO));
    return { errores: [largo], elegida: null };
  }
  const programa = traducir(comprobado);
  const todas = Array.from(programa.funciones.values());
  // Las que solo calculan un `sea` del nivel superior no ocupan niveles, porque nadie las llama.
  const funcion =
    todas.find(({ nombre }) => nombre === pedida) ?? todas.find(({ niveles }) => niveles > 0) ?? todas[0];
  if (funcion === undefined) return { errores, elegida: null };
  const origen = (nodo: number): { readonly trozo: string; readonly sitio: string } => {
    const { tramo } = preparado.nodo(nodo);
    return { trozo: citar(comprobado.texto, tramo), sitio: decirPosicion(tramo.inicio) };
  };
  const nombreDe = (nodo: number): string => {
    const nombre = programa.funciones.get(nodo)?.nombre ?? '';
    return nombre === '' ? 'fn' : nombre;
  };
  return { errores, elegida: { comprobado, programa, funcion, origen, nombreDe } };
}

/** Lo que un instrumento añade a una pieza que también tienen los demás. */
export type Anadido = Partial<Pick<PiezaViva, 'explicacion' | 'cifras' | 'relaciones' | 'partes'>>;

export const idDeBloque = (bloque: number): IdPieza => `bloque-${bloque}`;
export const idDeInstruccion = (id: number): IdPieza => `instruccion-${id}`;
export const idDeFinal = (bloque: number): IdPieza => `final-${bloque}`;

export const decirBloques = (funcion: FuncionIr, bloques: readonly number[]): string => {
  const nombres = bloques.map((bloque) => codigo(nombreDeBloque(funcion, bloque)));
  const [ultimo = 'ninguno', ...antes] = nombres.toReversed();
  return antes.length === 0 ? ultimo : `${antes.reverse().join(', ')} y ${ultimo}`;
};

/** De qué instrucciones puede salir lo que lee otra. En forma SSA, de una sola cada registro. */
function deDondeSale(funcion: FuncionIr, leidos: readonly number[]): readonly RelacionViva[] {
  const suyos = new Set(leidos);
  return funcion.bloques.flatMap(({ instrucciones }) =>
    instrucciones.flatMap((instruccion): readonly RelacionViva[] => {
      if (instruccion.destino === null || !suyos.has(instruccion.destino)) return [];
      return [
        {
          tipo: 'necesita',
          hacia: idDeInstruccion(instruccion.id),
          explicacion: `Ahí recibe su valor ${codigo(nombreDelDestino(funcion, instruccion))}.`,
        },
      ];
    }),
  );
}
const nombreDelDestino = (funcion: FuncionIr, instruccion: Instruccion): string =>
  escribirInstruccion(funcion, instruccion).split(' = ')[0] ?? '';

/**
 * Un bloque, una instrucción o la última línea de un bloque. `funcion` es la función tal como está ahora, que
 * puede no ser ya la que salió del programa.
 */
export function examinarIr(
  elegida: FuncionElegida,
  funcion: FuncionIr,
  id: IdPieza,
  anadir: {
    readonly bloque?: (bloque: number) => Anadido;
    readonly instruccion?: (id: number) => Anadido;
  } = {},
): PiezaViva | null {
  const { bloques } = funcion;
  const deBloque = numeroDe(id, 'bloque');
  const bloque = bloques.find((uno) => uno.id === deBloque);
  if (bloque !== undefined) {
    const mas = anadir.bloque?.(bloque.id) ?? {};
    const llegan = predecesoresDe(bloques).get(bloque.id) ?? [];
    const cuantas = bloque.instrucciones.length + 1;
    return pieza({
      id,
      nombre: `Bloque ${codigo(bloque.nombre)}`,
      valor: cuantas === 1 ? '1 línea' : `${cuantas} líneas`,
      explicacion: `${
        llegan.length === 0
          ? 'Por aquí empieza la función.'
          : `Se llega desde ${decirBloques(funcion, llegan)}.`
      }${mas.explicacion === undefined ? '' : ` ${mas.explicacion}`}`,
      cifras: mas.cifras ?? [],
      partes: [
        ...bloque.instrucciones.map((instruccion) => idDeInstruccion(instruccion.id)),
        idDeFinal(bloque.id),
        ...(mas.partes ?? []),
      ],
      relaciones: [
        ...sucesoresDe(bloque.final).map((otro): RelacionViva => ({
          tipo: 'precede',
          hacia: idDeBloque(otro),
          explicacion: 'El programa puede seguir por ahí.',
        })),
        ...(mas.relaciones ?? []),
      ],
    });
  }
  const deFinal = numeroDe(id, 'final');
  const acaba = bloques.find((uno) => uno.id === deFinal);
  if (acaba !== undefined) {
    const { final } = acaba;
    const { trozo, sitio } = elegida.origen(final.nodo);
    const que = {
      salta: 'Aquí acaba el bloque. Sigue siempre por el mismo.',
      si: 'Aquí acaba el bloque. Elige por cuál de los dos sigue.',
      devuelve: 'Aquí acaba la función.',
    };
    return pieza({
      id,
      padre: idDeBloque(acaba.id),
      nombre: 'Última línea del bloque',
      valor: codigo(escribirFinal(funcion, final)),
      explicacion: `${que[final.clase]} Sale de ${codigo(trozo)}.`,
      cifras: [{ nombre: 'sale de', valor: sitio, categoria: 'implementacion' }],
      relaciones: deDondeSale(funcion, registrosDe(operandosDeFinal(final))),
    });
  }
  const deInstruccion = numeroDe(id, 'instruccion');
  for (const { id: suyo, instrucciones } of bloques) {
    const instruccion = instrucciones.find((una) => una.id === deInstruccion);
    if (instruccion === undefined) continue;
    const mas = anadir.instruccion?.(instruccion.id) ?? {};
    const { trozo, sitio } = elegida.origen(instruccion.nodo);
    const glosa = glosar(funcion, instruccion, elegida.nombreDe);
    return pieza({
      id,
      padre: idDeBloque(suyo),
      nombre: instruccion.operacion === 'phi' ? 'Una `phi`' : `Instrucción de ${codigo(trozo)}`,
      valor: codigo(escribirInstruccion(funcion, instruccion)),
      explicacion: mas.explicacion === undefined ? glosa : `${glosa} ${mas.explicacion}`,
      cifras: [{ nombre: 'sale de', valor: sitio, categoria: 'implementacion' }, ...(mas.cifras ?? [])],
      relaciones: [...deDondeSale(funcion, registrosDe(instruccion.operandos)), ...(mas.relaciones ?? [])],
      partes: mas.partes ?? [],
    });
  }
  return null;
}
