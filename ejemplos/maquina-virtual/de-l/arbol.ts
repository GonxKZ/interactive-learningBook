// El árbol de «Un intérprete que recorre el árbol», con dos añadidos. Cada
// nodo sabe en qué sitio del texto empieza, y las variables llevan el tipo
// que les pone el programa.
export type Sitio = { linea: number; columna: number };

/** `Ent`, `Num`, `Bool`, `Texto`, `Nada`, una estructura o una función. */
export type Tipo = string | { de: Tipo[]; a: Tipo };
export type Variable = { nombre: string; tipo: Tipo };

export type Expresion = { sitio: Sitio } & (
  | { clase: 'literal'; valor: bigint | number | boolean | string }
  | { clase: 'nombre'; nombre: string }
  | { clase: 'unaria'; signo: string; a: Expresion }
  | { clase: 'binaria'; signo: string; a: Expresion; b: Expresion }
  | { clase: 'llamada'; funcion: Expresion; argumentos: Expresion[] }
  | { clase: 'campo'; de: Expresion; campo: string }
  | { clase: 'estructura'; nombre: string; campos: Inicial[] }
  | { clase: 'con'; de: Expresion; campos: Inicial[] }
  | FuncionSinSitio
);
export type Inicial = { campo: string; valor: Expresion };
type FuncionSinSitio = {
  clase: 'funcion';
  parametros: Variable[];
  retorno: Tipo;
  cuerpo: Bloque;
};
export type Binaria = Extract<Expresion, { clase: 'binaria' }>;
export type Llamada = Extract<Expresion, { clase: 'llamada' }>;
export type Funcion = Extract<Expresion, { clase: 'funcion' }>;

/** `fin` es el sitio de detrás de la llave que lo cierra. */
export type Bloque = { sentencias: Sentencia[]; fin: Sitio };
export type Sentencia = { sitio: Sitio } & (
  | { clase: 'declara'; nombre: string; valor: Expresion }
  | { clase: 'asigna'; nombre: string; valor: Expresion }
  | { clase: 'expresion'; expresion: Expresion }
  | { clase: 'devuelve'; valor: Expresion | null }
  | { clase: 'si'; condicion: Expresion; si: Bloque; no: Bloque | null }
  | {
      clase: 'para';
      nombre: string;
      desde: Expresion;
      hasta: Expresion;
      cuerpo: Bloque;
    }
);
export type Para = Extract<Sentencia, { clase: 'para' }>;
export type Si = Extract<Sentencia, { clase: 'si' }>;

export type Declaracion = {
  clase: 'sea' | 'fn' | 'regla';
  nombre: string;
  valor: Expresion;
  sitio: Sitio;
};
export type Programa = {
  declaraciones: Declaracion[];
  /** Los campos de cada estructura, en el orden en que se declaran. */
  estructuras: Map<string, Variable[]>;
};
