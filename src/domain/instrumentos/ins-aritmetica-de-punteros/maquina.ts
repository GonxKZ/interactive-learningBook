/**
 * Las cuentas con punteros que define C23, y las cuatro que deja sin definir.
 *
 * Un puntero guarda su dirección y, aparte, de qué array salió y por qué elemento va. En una máquina
 * real lo segundo no está escrito en ninguna parte. Aquí sí, porque es lo que decide si una operación
 * está definida: dos punteros con la misma dirección pueden no servir para lo mismo.
 */
import { mismoDato } from '../../laboratorios/nucleo/datos.ts';

/** Lo que mide cada tipo en x86-64. */
export const TAMANOS = { char: 1, int: 4, double: 8, 'struct particula': 8 } as const;
export type TipoDeC = keyof typeof TAMANOS;

export interface ArrayEnMemoria {
  readonly nombre: string;
  readonly tipo: TipoDeC;
  /** Byte en el que empieza, contado desde el principio del dibujo. */
  readonly base: number;
  /** Lo que guarda cada elemento, como se escribiría en C. */
  readonly valores: readonly string[];
}

export interface Puntero {
  readonly nombre: string;
  readonly sobre: ArrayEnMemoria;
  /** Entre 0 y el número de elementos, que es la posición siguiente al último. */
  readonly indice: number;
  readonly direccion: number;
}

export interface PunteroDePartida {
  readonly nombre: string;
  /** Nombre del array al que apunta. */
  readonly sobre: string;
  readonly indice: number;
}

export type Operador = '==' | '<';

export type Accion =
  | { readonly tipo: 'mover'; readonly puntero: string; readonly cuanto: number }
  | { readonly tipo: 'mover-todos'; readonly cuanto: number }
  | { readonly tipo: 'leer'; readonly puntero: string }
  | {
      readonly tipo: 'comparar';
      readonly izquierdo: string;
      readonly operador: Operador;
      readonly derecho: string;
    }
  | { readonly tipo: 'restar'; readonly izquierdo: string; readonly derecho: string };

export interface Configuracion {
  readonly arrays: readonly ArrayEnMemoria[];
  readonly punteros: readonly [PunteroDePartida, ...PunteroDePartida[]];
  /** Lo que hace el programa si el lector no interviene. */
  readonly guion: readonly Accion[];
}

/** Por qué C no define una operación. */
export type Motivo = 'calcular-fuera' | 'leer-el-final' | 'ordenar-dos-arrays' | 'restar-dos-arrays';

export interface Parada {
  readonly motivo: Motivo;
  readonly expresion: string;
  readonly punteros: readonly string[];
}

export interface Estado {
  readonly arrays: readonly ArrayEnMemoria[];
  readonly punteros: readonly Puntero[];
  /** Lo que queda del guion. */
  readonly guion: readonly Accion[];
  /** La última expresión calculada y lo que ha dado. */
  readonly cuenta: { readonly expresion: string; readonly valor: string } | null;
  /** La operación sin definir en la que se ha parado; `null` si el programa sigue. */
  readonly parada: Parada | null;
}

export type Razon = 'detenido' | 'puntero-desconocido' | 'no-es-un-entero' | 'tipos-distintos';

export type Suceso =
  | {
      readonly tipo: 'mueve';
      readonly puntero: string;
      readonly array: string;
      readonly elementos: number;
      readonly bytes: number;
      readonly indice: number;
      readonly direccion: number;
      readonly alFinal: boolean;
    }
  | {
      readonly tipo: 'lee';
      readonly puntero: string;
      readonly array: string;
      readonly indice: number;
      readonly valor: string;
    }
  | {
      readonly tipo: 'compara';
      readonly izquierdo: string;
      readonly operador: Operador;
      readonly derecho: string;
      readonly cierto: boolean;
      readonly mismoArray: boolean;
      /** El array del puntero de la izquierda. */
      readonly array: string;
    }
  | {
      readonly tipo: 'resta';
      readonly izquierdo: string;
      readonly derecho: string;
      readonly elementos: number;
      readonly bytes: number;
    }
  | ({ readonly tipo: 'se-detiene' } & Parada)
  | { readonly tipo: 'no-procede'; readonly razon: Razon; readonly punteros: readonly string[] };

export interface Paso {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}

export const bytesHasta = ({ tipo }: ArrayEnMemoria, elementos: number): number => elementos * TAMANOS[tipo];

export function empezar({ arrays, punteros, guion }: Configuracion): Estado {
  return {
    arrays,
    punteros: punteros.map(({ nombre, sobre, indice }) => {
      const array = arrays.find((otro) => otro.nombre === sobre);
      if (array === undefined) throw new Error(`«${nombre}» apunta a «${sobre}», y ese array no existe`);
      if (indice < 0 || indice > array.valores.length)
        throw new Error(`«${nombre}» nace fuera de «${sobre}»`);
      return { nombre, sobre: array, indice, direccion: array.base + bytesHasta(array, indice) };
    }),
    guion,
    cuenta: null,
    parada: null,
  };
}

/** Cómo se escribe en C una operación. */
export function expresionDe(accion: Exclude<Accion, { tipo: 'mover-todos' }>): string {
  switch (accion.tipo) {
    case 'mover':
      return `${accion.puntero} ${accion.cuanto < 0 ? '-=' : '+='} ${Math.abs(accion.cuanto)}`;
    case 'leer':
      return `*${accion.puntero}`;
    case 'comparar':
      return `${accion.izquierdo} ${accion.operador} ${accion.derecho}`;
    case 'restar':
      return `${accion.izquierdo} - ${accion.derecho}`;
  }
}

const noProcede = (estado: Estado, razon: Razon, ...punteros: readonly string[]): Paso => ({
  estado,
  sucesos: [{ tipo: 'no-procede', razon, punteros }],
});

function detener(estado: Estado, parada: Parada): Paso {
  return { estado: { ...estado, parada }, sucesos: [{ tipo: 'se-detiene', ...parada }] };
}

function mover(estado: Estado, puntero: Puntero, accion: Accion & { tipo: 'mover' }): Paso {
  const { nombre, sobre } = puntero;
  const expresion = expresionDe(accion);
  const indice = puntero.indice + accion.cuanto;
  if (indice < 0 || indice > sobre.valores.length) {
    return detener(estado, { motivo: 'calcular-fuera', expresion, punteros: [nombre] });
  }
  const bytes = bytesHasta(sobre, accion.cuanto);
  const direccion = puntero.direccion + bytes;
  return {
    estado: {
      ...estado,
      punteros: estado.punteros.map((otro) => (otro === puntero ? { ...puntero, indice, direccion } : otro)),
      cuenta: { expresion, valor: `byte ${direccion}` },
    },
    sucesos: [
      {
        tipo: 'mueve',
        puntero: nombre,
        array: sobre.nombre,
        elementos: accion.cuanto,
        bytes,
        indice,
        direccion,
        alFinal: indice === sobre.valores.length,
      },
    ],
  };
}

/** Los mueve en el orden en que están declarados. Si uno se sale, los que van detrás ya no se mueven. */
function moverTodos(estado: Estado, cuanto: number): Paso {
  return estado.punteros.reduce<Paso>(
    (paso, puntero) => {
      if (paso.estado.parada !== null) return paso;
      const siguiente = mover(paso.estado, puntero, { tipo: 'mover', puntero: puntero.nombre, cuanto });
      return {
        estado: { ...siguiente.estado, cuenta: null },
        sucesos: [...paso.sucesos, ...siguiente.sucesos],
      };
    },
    { estado, sucesos: [] },
  );
}

function leer(estado: Estado, { nombre, sobre, indice }: Puntero): Paso {
  const expresion = `*${nombre}`;
  const valor = sobre.valores[indice];
  if (valor === undefined) {
    return detener(estado, { motivo: 'leer-el-final', expresion, punteros: [nombre] });
  }
  return {
    estado: { ...estado, cuenta: { expresion, valor } },
    sucesos: [{ tipo: 'lee', puntero: nombre, array: sobre.nombre, indice, valor }],
  };
}

function comparar(estado: Estado, a: Puntero, b: Puntero, accion: Accion & { tipo: 'comparar' }): Paso {
  const expresion = expresionDe(accion);
  const mismoArray = a.sobre.nombre === b.sobre.nombre;
  if (accion.operador === '<' && !mismoArray) {
    return detener(estado, { motivo: 'ordenar-dos-arrays', expresion, punteros: [a.nombre, b.nombre] });
  }
  const cierto = accion.operador === '<' ? a.indice < b.indice : a.direccion === b.direccion;
  return {
    estado: { ...estado, cuenta: { expresion, valor: cierto ? '1' : '0' } },
    sucesos: [
      {
        tipo: 'compara',
        izquierdo: a.nombre,
        operador: accion.operador,
        derecho: b.nombre,
        cierto,
        mismoArray,
        array: a.sobre.nombre,
      },
    ],
  };
}

function restar(estado: Estado, a: Puntero, b: Puntero, accion: Accion & { tipo: 'restar' }): Paso {
  const expresion = expresionDe(accion);
  if (a.sobre.nombre !== b.sobre.nombre) {
    return detener(estado, { motivo: 'restar-dos-arrays', expresion, punteros: [a.nombre, b.nombre] });
  }
  const elementos = a.indice - b.indice;
  return {
    estado: { ...estado, cuenta: { expresion, valor: String(elementos) } },
    sucesos: [
      {
        tipo: 'resta',
        izquierdo: a.nombre,
        derecho: b.nombre,
        elementos,
        bytes: a.direccion - b.direccion,
      },
    ],
  };
}

function operar(estado: Estado, accion: Accion): Paso {
  if (estado.parada !== null) return noProcede(estado, 'detenido');
  const buscar = (nombre: string): Puntero | undefined =>
    estado.punteros.find((puntero) => puntero.nombre === nombre);

  if (accion.tipo === 'mover-todos') {
    return Number.isInteger(accion.cuanto)
      ? moverTodos(estado, accion.cuanto)
      : noProcede(estado, 'no-es-un-entero');
  }
  if (accion.tipo === 'mover' || accion.tipo === 'leer') {
    const puntero = buscar(accion.puntero);
    if (puntero === undefined) return noProcede(estado, 'puntero-desconocido', accion.puntero);
    if (accion.tipo === 'leer') return leer(estado, puntero);
    if (!Number.isInteger(accion.cuanto)) return noProcede(estado, 'no-es-un-entero', accion.puntero);
    return mover(estado, puntero, accion);
  }
  const izquierdo = buscar(accion.izquierdo);
  if (izquierdo === undefined) return noProcede(estado, 'puntero-desconocido', accion.izquierdo);
  const derecho = buscar(accion.derecho);
  if (derecho === undefined) return noProcede(estado, 'puntero-desconocido', accion.derecho);
  if (izquierdo.sobre.tipo !== derecho.sobre.tipo) {
    return noProcede(estado, 'tipos-distintos', izquierdo.nombre, derecho.nombre);
  }
  return accion.tipo === 'comparar'
    ? comparar(estado, izquierdo, derecho, accion)
    : restar(estado, izquierdo, derecho, accion);
}

export function aplicar(estado: Estado, accion: Accion): Paso {
  const paso = operar(estado, accion);
  if (paso.estado === estado || !mismoDato(estado.guion[0], accion)) return paso;
  return { ...paso, estado: { ...paso.estado, guion: estado.guion.slice(1) } };
}
