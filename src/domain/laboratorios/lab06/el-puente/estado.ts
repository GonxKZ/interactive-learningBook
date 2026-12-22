import { borrar, encaja, escribirTipo } from '../comun/genericos-java.ts';
import type { ClaseGenerica, Puente } from '../comun/genericos-java.ts';
import { clasesDe, compilarLinea, pasosDeCompilar } from './compilar.ts';
import type { LlamadaCompilada, PasoDeCompilar } from './compilar.ts';
import { programaDe, VALORES } from './programas.ts';
import type { Valor } from './programas.ts';
import type { Configuracion, Linea } from './tipos.ts';

/** Lo que ha encontrado la máquina virtual al buscar un nombre y un descriptor en el objeto. */
export interface Encontrado {
  readonly clase: string;
  readonly descriptor: string;
  /** Nulo si es un método de los que se escriben. */
  readonly puente: Puente | null;
}

/** La línea que se está ejecutando y qué le toca hacer. */
export type EnMarcha = { readonly llamada: LlamadaCompilada } & (
  | { readonly fase: 'busca' }
  | { readonly fase: 'convierte'; readonly por: Puente }
  | { readonly fase: 'ejecuta'; readonly clase: string; readonly descriptor: string }
  | { readonly fase: 'comprueba'; readonly clase: string }
);

/** Cómo ha acabado una línea. */
export type Resultado =
  | { readonly acaba: 'bien'; readonly ejecuta: string; readonly da: string | null }
  | { readonly acaba: 'sin-compilar'; readonly error: string }
  | {
      readonly acaba: 'mal';
      readonly excepcion: 'ClassCastException' | 'AbstractMethodError';
      readonly mensaje: string;
      /** Si salta dentro del puente, en la propia línea o al buscar el método. */
      readonly donde: 'puente' | 'linea' | 'busqueda';
    };

export interface Estado {
  readonly configuracion: Configuracion;
  /** Cuántos métodos y puentes ha escrito ya `javac`. */
  readonly compilados: number;
  /** Uno por cada línea que ya ha acabado. */
  readonly resultados: readonly Resultado[];
  readonly enMarcha: EnMarcha | null;
  readonly dentro: Valor | null;
  readonly cuenta: number;
}

export const pasosDe = ({ configuracion }: Estado): readonly PasoDeCompilar[] =>
  pasosDeCompilar(configuracion);

export const pasoPendiente = (estado: Estado): PasoDeCompilar | undefined =>
  pasosDe(estado)[estado.compilados];

export const lineaPendiente = ({ configuracion, resultados }: Estado): Linea | undefined =>
  configuracion.lineas[resultados.length];

export const haAcabado = (estado: Estado): boolean =>
  pasoPendiente(estado) === undefined && lineaPendiente(estado) === undefined;

/** La clase del objeto, que es la que cuenta al buscar un método, y las que tiene por encima. */
export function clasesDelObjeto({ configuracion }: Estado): readonly ClaseGenerica[] {
  const { clases } = programaDe(configuracion.programa);
  const cadena: ClaseGenerica[] = [];
  let sigue = clases.at(-1);
  while (sigue !== undefined) {
    cadena.push(sigue);
    const { padre } = sigue;
    sigue = clases.find(({ nombre }) => padre !== null && 'clase' in padre && padre.clase === nombre);
  }
  return cadena;
}

/** Busca por nombre y descriptor, empezando por la clase del objeto. Es lo que hace la máquina virtual. */
export function buscar(estado: Estado, nombre: string, descriptor: string): Encontrado | null {
  const compiladas = clasesDe(estado.configuracion);
  for (const { nombre: clase } of clasesDelObjeto(estado)) {
    const compilada = compiladas.find((una) => una.nombre === clase);
    const puente = compilada?.puentes.find((uno) => uno.nombre === nombre && uno.descriptor === descriptor);
    if (puente !== undefined) return { clase, descriptor, puente };
    const propio = compilada?.metodos.some(
      (uno) => uno.metodo.nombre === nombre && uno.descriptor === descriptor,
    );
    if (propio === true) return { clase, descriptor, puente: null };
  }
  return null;
}

/** Si un valor pertenece a una clase, como lo comprueba `checkcast`. Un `null` pasa siempre. */
export const esUn = ({ configuracion }: Estado, valor: Valor | null, clase: string): boolean =>
  valor === null ||
  encaja(programaDe(configuracion.programa).clases, borrar(VALORES[valor].tipo, []), {
    clase,
    argumentos: [],
  });

export const claseDe = (valor: Valor): string => escribirTipo(borrar(VALORES[valor].tipo, []));

/** Si una línea va a meter en el objeto algo que su tipo no admite sin que nada lo impida. */
export function contamina(estado: Estado, linea: Linea): boolean {
  if (linea.metodo !== 'poner') return false;
  const { promete } = programaDe(estado.configuracion.programa);
  const compilada = compilarLinea(estado.configuracion.programa, linea);
  if (compilada?.compila !== true || linea.argumento === promete) return false;
  return buscar(estado, 'poner', compilada.llamada.descriptor)?.puente === null;
}
