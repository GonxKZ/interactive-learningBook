/**
 * El trozo de Rust que entiende la mesa «préstamos»: el árbol de un programa tal como sale de leerlo.
 *
 * Todo lleva la línea en la que está, contando desde 1, porque es lo que se señala al lector y lo que se
 * compara con `rustc`.
 */

/** Un tiempo de vida escrito a mano: `a` para `'a`. */
export type NombreDeRegion = string;

export type TipoEscrito =
  | { readonly tipo: 'nombre'; readonly nombre: string; readonly regiones: readonly NombreDeRegion[] }
  | { readonly tipo: 'vec'; readonly de: TipoEscrito }
  | { readonly tipo: 'box'; readonly de: TipoEscrito }
  | {
      readonly tipo: 'referencia';
      readonly exclusiva: boolean;
      readonly region: NombreDeRegion | null;
      readonly a: TipoEscrito;
    }
  | { readonly tipo: 'nada' };

export type Operador = '+' | '-' | '*' | '==' | '!=' | '<' | '>' | '<=' | '>=' | '&&' | '||';

export type Expresion = { readonly linea: number } & (
  | { readonly clase: 'numero'; readonly valor: bigint }
  | { readonly clase: 'logico'; readonly valor: boolean }
  /** Un literal entre comillas. Solo aparece dentro de `String::from`, `push_str` y `println!`. */
  | { readonly clase: 'texto'; readonly valor: string }
  | { readonly clase: 'variable'; readonly nombre: string }
  | { readonly clase: 'campo'; readonly de: Expresion; readonly campo: string }
  | { readonly clase: 'indice'; readonly de: Expresion; readonly indice: Expresion }
  /** `*e` */
  | { readonly clase: 'seguir'; readonly de: Expresion }
  /** `&e` y `&mut e` */
  | { readonly clase: 'prestar'; readonly exclusiva: boolean; readonly de: Expresion }
  | {
      readonly clase: 'operar';
      readonly operador: Operador;
      readonly izquierda: Expresion;
      readonly derecha: Expresion;
    }
  /** `!e` */
  | { readonly clase: 'negar'; readonly de: Expresion }
  /** `f(a, b)`, `String::from("a")`, `Box::new(x)`, `drop(x)` */
  | { readonly clase: 'llamar'; readonly funcion: string; readonly argumentos: readonly Expresion[] }
  /** `v.push(x)` */
  | {
      readonly clase: 'metodo';
      readonly de: Expresion;
      readonly metodo: string;
      readonly argumentos: readonly Expresion[];
    }
  /** `vec![a, b]` */
  | { readonly clase: 'vec'; readonly elementos: readonly Expresion[] }
  /** `Punto { x: 1, y: 2 }` */
  | {
      readonly clase: 'estructura';
      readonly nombre: string;
      readonly campos: readonly { readonly nombre: string; readonly valor: Expresion }[];
    }
);

export type Sentencia = { readonly linea: number } & (
  | {
      readonly clase: 'sea';
      readonly nombre: string;
      readonly cambia: boolean;
      readonly tipo: TipoEscrito | null;
      readonly valor: Expresion | null;
    }
  | { readonly clase: 'asignar'; readonly lugar: Expresion; readonly valor: Expresion }
  /** `n += 1`, solo con números. */
  | {
      readonly clase: 'operar-y-asignar';
      readonly operador: '+' | '-' | '*';
      readonly lugar: Expresion;
      readonly valor: Expresion;
    }
  | { readonly clase: 'expresion'; readonly valor: Expresion }
  /** `println!("{} {}", a, b)` */
  | { readonly clase: 'mostrar'; readonly valores: readonly Expresion[] }
  | {
      readonly clase: 'si';
      readonly condicion: Expresion;
      readonly entonces: Bloque;
      readonly siNo: Bloque | null;
    }
  | { readonly clase: 'mientras'; readonly condicion: Expresion; readonly cuerpo: Bloque }
  | { readonly clase: 'bucle'; readonly cuerpo: Bloque }
  | { readonly clase: 'bloque'; readonly cuerpo: Bloque }
  | { readonly clase: 'salir' }
  | { readonly clase: 'seguir' }
  | { readonly clase: 'devolver'; readonly valor: Expresion | null }
);

export interface Bloque {
  readonly sentencias: readonly Sentencia[];
  /**
   * La expresión final sin punto y coma: el valor del bloque. Solo se admite en el cuerpo de una función y en las ramas
   * del `if` con el que acaba.
   */
  readonly valor: Expresion | null;
  /** Línea de la llave que lo cierra. */
  readonly cierra: number;
}

export interface Parametro {
  readonly nombre: string;
  readonly cambia: boolean;
  readonly tipo: TipoEscrito;
}

/** ¿Da un valor esta sentencia? Solo lo hace un `if` con una expresión sin punto y coma al final de sus ramas. */
export const daValor = (sentencia: Sentencia): boolean =>
  sentencia.clase === 'si' &&
  (acabaEnValor(sentencia.entonces) || (sentencia.siNo !== null && acabaEnValor(sentencia.siNo)));
export const acabaEnValor = ({ sentencias, valor }: Bloque): boolean => {
  const ultima = sentencias.at(-1);
  return valor !== null || (ultima !== undefined && daValor(ultima));
};

/** `'b: 'a`, que se lee «`'b` dura por lo menos lo que `'a`». */
export interface Cota {
  readonly mayor: NombreDeRegion;
  readonly menor: NombreDeRegion;
}

export interface Funcion {
  readonly nombre: string;
  readonly regiones: readonly NombreDeRegion[];
  /** Las que se escriben al declarar los tiempos de vida. Solo está si hay alguna. */
  readonly cotas?: readonly Cota[];
  readonly parametros: readonly Parametro[];
  readonly devuelve: TipoEscrito;
  readonly cuerpo: Bloque;
  readonly linea: number;
}

export interface Estructura {
  readonly nombre: string;
  readonly regiones: readonly NombreDeRegion[];
  readonly campos: readonly { readonly nombre: string; readonly tipo: TipoEscrito }[];
  readonly linea: number;
}

export interface Programa {
  readonly estructuras: readonly Estructura[];
  readonly funciones: readonly Funcion[];
}

/** Por qué la mesa no ha llegado a comprobar el programa. */
export interface NoSeEntiende {
  readonly linea: number;
  readonly porque: string;
  /** Se sabe que `rustc` tampoco lo compila. Si no está, puede ser solo un límite de la mesa. */
  readonly noCompila?: true;
}

/** Lo que deja a la mesa sin comprobar el programa. No sale de `leer.ts` ni de `rust.ts`, que lo convierten en un valor. */
export class FueraDeLaMesa extends Error {
  private readonly linea: number;
  private readonly noCompila: boolean;
  constructor(linea: number, porque: string, noCompila = false) {
    super(porque);
    this.linea = linea;
    this.noCompila = noCompila;
  }
  contar(): NoSeEntiende {
    const { linea, message: porque } = this;
    return this.noCompila ? { linea, porque, noCompila: true } : { linea, porque };
  }
}
