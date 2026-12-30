// El árbol que sale de los capítulos anteriores. Cada nodo dice en
// `clase` qué es, y lleva dentro los nodos que cuelgan de él.
export type Sitio = { linea: number; columna: number };

// region: expresiones
export type Expresion =
  | { clase: 'literal'; valor: bigint | number | boolean | string }
  | { clase: 'nombre'; nombre: string }
  | { clase: 'unaria'; signo: string; a: Expresion; sitio: Sitio }
  | Binaria
  | {
      clase: 'llamada';
      funcion: Expresion;
      argumentos: Expresion[];
      sitio: Sitio;
    }
  | { clase: 'campo'; de: Expresion; campo: string }
  | { clase: 'estructura'; campos: Inicial[] }
  | { clase: 'con'; de: Expresion; campos: Inicial[] }
  | Funcion;

export type Binaria = {
  clase: 'binaria';
  signo: string;
  a: Expresion;
  b: Expresion;
  sitio: Sitio;
};
export type Inicial = { campo: string; valor: Expresion };
export type Funcion = {
  clase: 'funcion';
  parametros: string[];
  cuerpo: Sentencia[];
};
// endregion

// region: sentencias
export type Sentencia = Declara | Orden;
export type Declara = {
  clase: 'declara';
  nombre: string;
  valor: Expresion;
};
export type Orden =
  | { clase: 'asigna'; nombre: string; valor: Expresion }
  | { clase: 'expresion'; expresion: Expresion }
  | { clase: 'devuelve'; valor: Expresion | null }
  | { clase: 'si'; condicion: Expresion; si: Sentencia[]; no: Sentencia[] }
  | Para;
export type Para = {
  clase: 'para';
  nombre: string;
  desde: Expresion;
  hasta: Expresion;
  cuerpo: Sentencia[];
  sitio: Sitio;
};
// endregion

export type Declaracion = {
  clase: 'sea' | 'fn' | 'regla';
  nombre: string;
  valor: Expresion;
  sitio: Sitio;
};
