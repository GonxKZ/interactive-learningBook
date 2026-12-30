/**
 * La representación intermedia de L: código de tres direcciones en bloques básicos.
 *
 * Cada instrucción hace una sola cosa, toma sus datos de registros o de constantes y deja el resultado en un
 * registro. Hay tantos registros como hagan falta. Un bloque se ejecuta siempre entero, de arriba abajo, y su
 * última línea dice por dónde se sigue.
 */
import type { Sitio } from '../fallos.ts';
import type { OperacionBinaria, OperacionUnaria } from '../operaciones.ts';
import type { NativaElegida } from '../tipos.ts';
import { mostrarValor, type Valor } from '../valores.ts';

/** `ptr` es una dirección: un texto, una estructura, una función o la celda de una variable compartida. */
export type TipoDeRegistro = 'i64' | 'f64' | 'i1' | 'ptr';

export interface RegistroVirtual {
  /** El nombre de su variable, o vacío si es un resultado intermedio. */
  readonly nombre: string;
  readonly tipo: TipoDeRegistro;
  /** Qué valor de la variable es, desde el 1. Es 0 mientras el programa no está en forma SSA. */
  readonly version: number;
}

export type Operando =
  | { readonly clase: 'registro'; readonly registro: number }
  | { readonly clase: 'constante'; readonly valor: Valor }
  /** Lo que llega a una `phi` por un camino en el que la variable todavía no tenía valor. Nadie lo usa. */
  | { readonly clase: 'indefinido' }
  /** Un registro derramado que se lee de la pila sin pasar antes por otro. */
  | { readonly clase: 'hueco'; readonly hueco: number; readonly tipo: TipoDeRegistro }
  /** Una cuenta que hará la misma instrucción de la máquina que la usa. */
  | { readonly clase: 'cuenta'; readonly cuenta: Instruccion };

/** Lo que no es ni una cuenta ni una función nativa. */
export type OperacionDeMemoria =
  | 'copia'
  /** Elige un valor según el bloque del que se venga. */
  | 'phi'
  /** Lee una variable del nivel superior: `datos` es su ranura. */
  | 'global'
  /** Una celda nueva para una variable que usa otra función, con su primer valor. */
  | 'celda'
  | 'lee'
  | 'guarda'
  /** La celda que una función trae de fuera: `datos` es su lugar entre las capturas. */
  | 'captura'
  /** Una función con las celdas que se lleva: `datos` es su nodo. */
  | 'clausura'
  /** Una estructura nueva: `datos` es su número y los operandos, todos sus campos en orden. */
  | 'estructura'
  /** Una copia de una estructura con otros valores: `datos` son los campos que cambian. */
  | 'con'
  /** `datos` es el lugar del campo. */
  | 'campo'
  /** Llama a una función del nivel superior: `datos` es su nodo. */
  | 'llama'
  /** Llama a una función que llega como valor, en el primer operando. */
  | 'llama_valor'
  /** Una vuelta más de un bucle. */
  | 'gasta'
  /** Lo que cuesta llamar a una función que se ha copiado aquí dentro: `datos` son sus niveles. */
  | 'abre'
  | 'cierra'
  /** Un registro que no ha cabido vive en la pila: `datos` es su hueco. */
  | 'de_la_pila'
  | 'a_la_pila';
export type Operacion = OperacionBinaria | OperacionUnaria | NativaElegida | OperacionDeMemoria;

export interface Instruccion {
  /** No se repite en la función, ni cambia al mover la instrucción de sitio. */
  readonly id: number;
  readonly operacion: Operacion;
  readonly destino: number | null;
  readonly operandos: readonly Operando[];
  readonly datos: readonly number[];
  /** Solo en una `phi`: de qué bloque viene cada operando. */
  readonly vienen: readonly number[];
  /** El nodo del programa del que sale. */
  readonly nodo: number;
  /** Dónde falla, si falla. */
  readonly sitio: Sitio;
  /** Si algún análisis ha demostrado que aquí no puede fallar. */
  readonly segura: boolean;
}

export type Final =
  | { readonly clase: 'salta'; readonly a: number; readonly nodo: number }
  | {
      readonly clase: 'si';
      readonly condicion: Operando;
      readonly cierto: number;
      readonly falso: number;
      readonly nodo: number;
    }
  | { readonly clase: 'devuelve'; readonly valor: Operando | null; readonly nodo: number };

export interface Bloque {
  readonly id: number;
  /** «para.1.mira». */
  readonly nombre: string;
  readonly instrucciones: readonly Instruccion[];
  readonly final: Final;
}

export interface FuncionIr {
  /** El nodo de la función, o el de la declaración cuyo valor calcula. */
  readonly nodo: number;
  readonly nombre: string;
  readonly parametros: readonly number[];
  /** Los parámetros que no han cabido en registros, por su lugar, y el hueco de la pila en el que llegan. */
  readonly enPila: Readonly<Record<number, number>>;
  readonly registros: readonly RegistroVirtual[];
  /** El primero es la entrada. */
  readonly bloques: readonly Bloque[];
  readonly niveles: number;
}

export interface EstructuraIr {
  readonly numero: number;
  readonly nombre: string;
  readonly campos: readonly { readonly nombre: string; readonly tipo: TipoDeRegistro }[];
}

export interface ProgramaIr {
  readonly funciones: ReadonlyMap<number, FuncionIr>;
  readonly estructuras: readonly EstructuraIr[];
}

export const INDEFINIDO: Operando = { clase: 'indefinido' };
export const enRegistro = (registro: number): Operando => ({ clase: 'registro', registro });
export const constante = (valor: Valor): Operando => ({ clase: 'constante', valor });

export const sucesoresDe = (final: Final): readonly number[] => {
  if (final.clase === 'salta') return [final.a];
  if (final.clase === 'devuelve') return [];
  return final.cierto === final.falso ? [final.cierto] : [final.cierto, final.falso];
};

/** Los registros que lee, sin repetir los de una `phi`, que se leen al salir de cada bloque anterior. */
export const registrosDe = (operandos: readonly Operando[]): readonly number[] =>
  operandos.flatMap((operando) => {
    if (operando.clase === 'registro') return [operando.registro];
    return operando.clase === 'cuenta' ? registrosDe(operando.cuenta.operandos) : [];
  });

/** Cambia un operando o, si es una cuenta, los que tiene dentro. */
export function cambiarOperando(operando: Operando, cambiar: (operando: Operando) => Operando): Operando {
  if (operando.clase !== 'cuenta') return cambiar(operando);
  const { cuenta } = operando;
  const operandos = cuenta.operandos.map((suyo) => cambiarOperando(suyo, cambiar));
  return { clase: 'cuenta', cuenta: { ...cuenta, operandos } };
}

export const operandosDeFinal = (final: Final): readonly Operando[] => {
  if (final.clase === 'si') return [final.condicion];
  return final.clase === 'devuelve' && final.valor !== null ? [final.valor] : [];
};

/** Si todo lo que lee y escribe la función son registros que tiene. */
export function usaSusRegistros({ registros, bloques }: FuncionIr): boolean {
  const esSuyo = (registro: number): boolean => registros[registro] !== undefined;
  return bloques.every(
    ({ instrucciones, final }) =>
      registrosDe(operandosDeFinal(final)).every(esSuyo) &&
      instrucciones.every(
        ({ destino, operandos }) =>
          (destino === null || esSuyo(destino)) && registrosDe(operandos).every(esSuyo),
      ),
  );
}

/** De qué bloques se llega a cada uno, en el orden en que están. */
export function predecesoresDe(bloques: readonly Bloque[]): ReadonlyMap<number, readonly number[]> {
  const llegan = new Map<number, number[]>(bloques.map(({ id }) => [id, []]));
  for (const { id, final } of bloques) for (const a of sucesoresDe(final)) llegan.get(a)?.push(id);
  return llegan;
}

// Qué puede hacer cada instrucción además de dar un resultado

/** Si puede parar el programa. */
const FALLAN: ReadonlySet<Operacion> = new Set<Operacion>([
  ...(['SUMA_E', 'RESTA_E', 'MUL_E', 'DIV_E', 'MOD_E', 'NEG_E'] as const),
  ...(['abs_e', 'ent', 'escribe', 'UNE', 'IGUAL_T', 'gasta', 'abre', 'llama', 'llama_valor'] as const),
]);
export const puedeFallar = ({ operacion, segura }: Instruccion): boolean => !segura && FALLAN.has(operacion);

/** Si se nota aunque nadie use su resultado: escribe, gasta presupuesto o cambia una variable. */
const SE_NOTAN: ReadonlySet<Operacion> = new Set<Operacion>([
  ...(['escribe', 'UNE', 'IGUAL_T', 'gasta', 'abre', 'cierra', 'llama', 'llama_valor', 'guarda'] as const),
  'a_la_pila',
]);
export const seNota = (operacion: Operacion): boolean => SE_NOTAN.has(operacion);

/** Si con los mismos operandos da siempre lo mismo. Una celda nueva es siempre otra, y lo que se lee cambia. */
const NO_SE_REPITEN: ReadonlySet<Operacion> = new Set<Operacion>([
  ...(['celda', 'lee', 'phi', 'copia', 'de_la_pila'] as const),
  ...SE_NOTAN,
]);
export const daSiempreLoMismo = (operacion: Operacion): boolean => !NO_SE_REPITEN.has(operacion);

// Cómo se escribe

export function nombreDeRegistro({ registros }: FuncionIr, numero: number): string {
  const { nombre, version } = registros[numero] ?? { nombre: '', version: 0 };
  // Con `%`, que en L no puede ir en un nombre: `t3` podría ser también una variable del programa.
  if (nombre === '') return `%${numero}`;
  return version === 0 ? nombre : `${nombre}.${version}`;
}

export function escribirOperando(funcion: FuncionIr, operando: Operando): string {
  if (operando.clase === 'registro') return nombreDeRegistro(funcion, operando.registro);
  if (operando.clase === 'hueco') return `[pila ${operando.hueco}]`;
  if (operando.clase === 'cuenta')
    return `(${escribirInstruccion(funcion, { ...operando.cuenta, destino: null })})`;
  return operando.clase === 'constante' ? mostrarValor(operando.valor) : 'indefinido';
}

export const nombreDeBloque = ({ bloques }: FuncionIr, id: number): string =>
  bloques.find((bloque) => bloque.id === id)?.nombre ?? `b${id}`;

export function escribirInstruccion(funcion: FuncionIr, instruccion: Instruccion): string {
  const { operacion, destino, operandos, datos, vienen } = instruccion;
  const usa = operandos.map((operando) => escribirOperando(funcion, operando));
  const partes =
    operacion === 'phi'
      ? usa.map((operando, lugar) => `${nombreDeBloque(funcion, vienen[lugar] ?? -1)}: ${operando}`)
      : usa;
  const conDatos = datos.length === 0 ? '' : `[${datos.join(', ')}]`;
  const hace = `${operacion.toLowerCase()}${conDatos}${partes.length === 0 ? '' : ` ${partes.join(', ')}`}`;
  return destino === null ? hace : `${nombreDeRegistro(funcion, destino)} = ${hace}`;
}

function claveDeValor(valor: Valor): string {
  if (typeof valor === 'string') return JSON.stringify(valor);
  if (valor === null || typeof valor !== 'object') return `=${typeof valor} ${mostrarValor(valor)}`;
  if (valor.clase === 'nativa') return `nativa ${valor.nombre}`;
  if (valor.clase === 'clausura') return `fn ${[valor.funcion, ...valor.celdas].join(' ')}`;
  return `{${[valor.numero, ...valor.campos.map(claveDeValor)].join(' ')}}`;
}

/** Distinta para dos operandos distintos. Lo que se enseña no sirve para comparar, porque lo largo se corta. */
export function claveDeOperando(operando: Operando): string {
  if (operando.clase === 'constante') return claveDeValor(operando.valor);
  return operando.clase === 'cuenta' ? `(${claveDeCuenta(operando.cuenta)})` : JSON.stringify(operando);
}

/** La misma para dos cuentas que hacen lo mismo con los mismos datos, aunque lo dejen en otro sitio. */
export const claveDeCuenta = ({ operacion, datos, operandos }: Instruccion): string =>
  [operacion, ...datos, ...operandos.map(claveDeOperando)].join(' ');

export function escribirFinal(funcion: FuncionIr, final: Final): string {
  if (final.clase === 'salta') return `salta ${nombreDeBloque(funcion, final.a)}`;
  if (final.clase === 'si') {
    const ramas = [final.cierto, final.falso].map((id) => nombreDeBloque(funcion, id));
    return `si ${escribirOperando(funcion, final.condicion)}, ${ramas.join(', ')}`;
  }
  return final.valor === null ? 'devuelve' : `devuelve ${escribirOperando(funcion, final.valor)}`;
}

export function escribirFuncionIr(funcion: FuncionIr): string {
  const parametros = funcion.parametros.map((parametro) => nombreDeRegistro(funcion, parametro));
  const bloques = funcion.bloques.map(({ nombre, instrucciones, final }) =>
    [
      `${nombre}:`,
      ...instrucciones.map((instruccion) => `  ${escribirInstruccion(funcion, instruccion)}`),
      `  ${escribirFinal(funcion, final)}`,
    ].join('\n'),
  );
  return `${funcion.nombre === '' ? 'fn' : funcion.nombre}(${parametros.join(', ')})\n${bloques.join('\n')}`;
}

export const escribirProgramaIr = ({ funciones }: ProgramaIr): string =>
  Array.from(funciones.values(), escribirFuncionIr).join('\n\n');
