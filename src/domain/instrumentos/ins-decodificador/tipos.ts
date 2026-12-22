/** Los tres reglamentos que sabe leer el decodificador. */
export type Isa = 'x86-64' | 'aarch64' | 'riscv64';

/** Unos bits seguidos, contados desde el de menos peso del primer byte, que es el 0. */
export interface Tramo {
  readonly alto: number;
  readonly bajo: number;
}

/** Un trozo de una instrucción con significado propio. Algunos están repartidos en varios tramos. */
export interface Campo {
  readonly id: string;
  readonly nombre: string;
  /** De más a menos peso, que es el orden en que se leen. */
  readonly tramos: readonly [Tramo, ...Tramo[]];
  /** Los bits, en ese mismo orden. */
  readonly bits: string;
  readonly significa: string;
}

export interface Leida {
  readonly tipo: 'instruccion';
  /** Cuántos bytes ocupa. */
  readonly largo: number;
  /** Escrita como lo hace LLVM: en x86-64, con la sintaxis de AT&T. */
  readonly texto: string;
  /** Lo mismo, contado con palabras. */
  readonly hace: string;
  /** Entre todos cubren cada bit de la instrucción una sola vez. */
  readonly campos: readonly Campo[];
}

/** Los bytes no son una instrucción, o son una que este decodificador no sabe leer. */
export interface Desconocida {
  readonly tipo: 'desconocida';
  readonly motivo: string;
}

/** La instrucción sigue más allá del último byte que hay. */
export interface Incompleta {
  readonly tipo: 'incompleta';
  readonly motivo: string;
}

export type Lectura = Leida | Desconocida | Incompleta;
