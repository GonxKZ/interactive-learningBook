/** Una expresión con paquetes, ya leída. */

export const OPERADORES = ['+', '-', '*'] as const;
export type Operador = (typeof OPERADORES)[number];

/** Un sitio de la lista de una llamada. Con puntos, lo que se repite es el patrón. */
export interface Argumento {
  readonly patron: Nodo;
  readonly puntos: boolean;
  /** Lo que queda del paquete, si ya se ha empezado a repartir. */
  readonly quedan?: readonly string[];
}

export type Nodo =
  | { readonly clase: 'nombre'; readonly nombre: string; readonly nuevo?: boolean }
  | {
      readonly clase: 'llamada';
      readonly nombre: string;
      readonly argumentos: readonly Argumento[];
      readonly nuevo?: boolean;
    }
  | {
      readonly clase: 'operacion';
      readonly operador: Operador;
      readonly izquierda: Nodo;
      readonly derecha: Nodo;
      readonly nuevo?: boolean;
    }
  | { readonly clase: 'parentesis'; readonly dentro: Nodo; readonly nuevo?: boolean }
  | {
      readonly clase: 'plegado';
      readonly operador: Operador;
      /** Por dónde se empieza a juntar, que es donde están los puntos. */
      readonly desde: 'principio' | 'final';
      readonly patron: Nodo;
      readonly inicial: Nodo | null;
      readonly quedan?: readonly string[];
      readonly nuevo?: boolean;
    };

/** El nombre del paquete. Es siempre el mismo, como en el capítulo. */
export const PAQUETE = 'n';

export function escribir(nodo: Nodo): string {
  switch (nodo.clase) {
    case 'nombre':
      return nodo.nombre;
    case 'llamada':
      return `${nodo.nombre}(${nodo.argumentos.map(escribirArgumento).join(', ')})`;
    case 'operacion':
      return `${escribir(nodo.izquierda)} ${nodo.operador} ${escribir(nodo.derecha)}`;
    case 'parentesis':
      return `(${escribir(nodo.dentro)})`;
    case 'plegado':
      return `(${enPartes(nodo)
        .map((parte) => (typeof parte === 'string' ? parte : escribir(parte)))
        .join(' ')})`;
  }
}

export const escribirArgumento = ({ patron, puntos }: Argumento): string =>
  `${escribir(patron)}${puntos ? '...' : ''}`;

/** Un plegado, de izquierda a derecha: el patrón, los puntos, los operadores y el valor inicial. */
export function enPartes({
  operador,
  desde,
  patron,
  inicial,
}: Extract<Nodo, { clase: 'plegado' }>): readonly (Nodo | string)[] {
  if (desde === 'principio') {
    return [...(inicial === null ? [] : [inicial, operador]), '...', operador, patron];
  }
  return [patron, operador, '...', ...(inicial === null ? [] : [operador, inicial])];
}

/** Con un paréntesis en cada operación, y sin los que sobran. Así no hay que saber cuál va antes. */
export function conTodosLosParentesis(nodo: Nodo): string {
  switch (nodo.clase) {
    case 'nombre':
      return nodo.nombre;
    case 'llamada':
      return `${nodo.nombre}(${nodo.argumentos.map(({ patron }) => conTodosLosParentesis(patron)).join(', ')})`;
    case 'operacion':
      return `(${conTodosLosParentesis(nodo.izquierda)} ${nodo.operador} ${conTodosLosParentesis(nodo.derecha)})`;
    case 'parentesis':
      return conTodosLosParentesis(nodo.dentro);
    case 'plegado':
      return escribir(nodo);
  }
}

/** ¿Aparece el paquete, sin contar lo que ya tiene sus propios puntos? */
export function nombraElPaquete(nodo: Nodo): boolean {
  switch (nodo.clase) {
    case 'nombre':
      return nodo.nombre === PAQUETE;
    case 'llamada':
      return nodo.argumentos.some(({ patron, puntos }) => !puntos && nombraElPaquete(patron));
    case 'operacion':
      return nombraElPaquete(nodo.izquierda) || nombraElPaquete(nodo.derecha);
    case 'parentesis':
      return nombraElPaquete(nodo.dentro);
    case 'plegado':
      return nodo.inicial !== null && nombraElPaquete(nodo.inicial);
  }
}

/** Lo que vale, si todo son números. */
export function valorDe(nodo: Nodo): number | null {
  switch (nodo.clase) {
    case 'nombre':
      return /^\d+$/u.test(nodo.nombre) ? Number(nodo.nombre) : null;
    case 'parentesis':
      return valorDe(nodo.dentro);
    case 'operacion': {
      const [uno, otro] = [valorDe(nodo.izquierda), valorDe(nodo.derecha)];
      if (uno === null || otro === null) return null;
      return { '+': uno + otro, '-': uno - otro, '*': uno * otro }[nodo.operador];
    }
    case 'llamada':
    case 'plegado':
      return null;
  }
}

/** Cuántas veces se llama a cada función. */
export function llamadasA(nodo: Nodo, nombre: string): number {
  switch (nodo.clase) {
    case 'nombre':
      return 0;
    case 'llamada':
      return nodo.argumentos.reduce(
        (suma, { patron }) => suma + llamadasA(patron, nombre),
        nodo.nombre === nombre ? 1 : 0,
      );
    case 'operacion':
      return llamadasA(nodo.izquierda, nombre) + llamadasA(nodo.derecha, nombre);
    case 'parentesis':
      return llamadasA(nodo.dentro, nombre);
    case 'plegado':
      return llamadasA(nodo.patron, nombre);
  }
}
