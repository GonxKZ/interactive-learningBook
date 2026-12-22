/**
 * El lenguaje en el que están escritos los algoritmos de la mesa `cerrojos`: una lista de líneas por hilo,
 * y en cada línea un solo acceso a la memoria compartida.
 *
 * De la misma línea salen lo que hace la máquina, el C++ que lee el lector y el C++ que se compila en
 * `pruebas/lab09/cerrojos/`. Así no pueden decir cosas distintas.
 */

export type Orden = 'relaxed' | 'acquire' | 'release' | 'acq_rel' | 'seq_cst';

/** Una variable propia del hilo: `r1`, `r2`… Vale 0 hasta que se escribe en ella. */
export type Registro = `r${number}`;

/** Un número, lo que hay en un registro, o una cuenta con registros. */
export type Valor =
  | number
  | Registro
  /** El mayor de unos registros, más una cantidad. */
  | { readonly mayorDe: readonly [Registro, ...Registro[]]; readonly mas: number };

/** Una variable compartida: `turno`, `quiere[2]`, o la casilla de una lista que dice un registro. */
export type Lugar = string | { readonly lista: string; readonly en: Registro };

export type Comparador = '==' | '!=' | '<' | '>' | '>=';

/** Lo que tiene que cumplir lo que se lea en un lugar. */
export interface Condicion {
  readonly lugar: Lugar;
  readonly es: Comparador;
  readonly a: Valor;
}

/** Lo que tiene que valer un registro para que la línea se ejecute. */
export interface Guarda {
  readonly registro: Registro;
  readonly es: Comparador;
  readonly a: number;
}

export type Operacion =
  | { readonly tipo: 'escribir'; readonly lugar: Lugar; readonly valor: Valor; readonly orden: Orden }
  | { readonly tipo: 'leer'; readonly lugar: Lugar; readonly en: Registro; readonly orden: Orden }
  /**
   * Un bucle que lee hasta que se cumple alguna de las condiciones. Las vueltas que no salen no cambian
   * nada, así que solo cuenta como paso la lectura con la que el hilo sale.
   */
  | {
      readonly tipo: 'girar';
      readonly hasta: readonly [Condicion, ...Condicion[]];
      readonly orden: Orden;
      /** El bucle es de `exchange`: cada vuelta deja este valor, y sale la que encuentra lo esperado. */
      readonly dejando?: number;
      /** Dónde se guarda lo leído al salir. */
      readonly en?: Registro;
    }
  | {
      readonly tipo: 'cambiar';
      readonly lugar: Lugar;
      readonly valor: Valor;
      readonly en: Registro;
      readonly orden: Orden;
    }
  | {
      readonly tipo: 'sumar';
      readonly lugar: Lugar;
      readonly cuanto: number;
      readonly en: Registro;
      readonly orden: Orden;
    }
  /** Escribe `nuevo` solo si encuentra `esperado`, y guarda lo que ha encontrado. */
  | {
      readonly tipo: 'comparar';
      readonly lugar: Lugar;
      readonly esperado: number;
      readonly nuevo: number;
      readonly en: Registro;
      readonly orden: Orden;
    }
  | { readonly tipo: 'valla' }
  /** La sección crítica. El hilo está dentro desde que llega a esta línea hasta que la deja. */
  | { readonly tipo: 'dentro' }
  | { readonly tipo: 'tomar'; readonly cerrojo: string; readonly alDespertar?: true }
  | { readonly tipo: 'soltar'; readonly cerrojo: string }
  /**
   * Pide al sistema que lo duerma en un lugar. Con `si`, el núcleo mira antes el valor y no lo duerme si ya
   * es otro: comprobar y dormirse son un solo paso. Con `suelta`, deja un cerrojo en ese mismo paso.
   */
  | { readonly tipo: 'dormir'; readonly en: string; readonly si?: number; readonly suelta?: string }
  | { readonly tipo: 'avisar'; readonly en: string };

export type TipoDeOperacion = Operacion['tipo'];

export type Linea = Operacion & {
  /** La línea se salta si no se cumplen todas. */
  readonly cuando?: readonly Guarda[];
  /** Después de esta línea se vuelve a otra, contando desde 1, si se cumplen las guardas. */
  readonly vuelve?: { readonly a: number; readonly si: readonly Guarda[] };
};

export interface Algoritmo {
  readonly id: string;
  readonly nombre: string;
  /** Las líneas de cada hilo. El primero es el hilo 1. */
  readonly hilos: readonly (readonly Linea[])[];
  /** Lo que valen al empezar las variables que no empiezan en 0. */
  readonly inicio: Readonly<Record<string, number>>;
  /** Las líneas escritas una sola vez, si todos los hilos hacen lo mismo. `yo` es el número de cada uno. */
  readonly comun?: readonly string[];
  /** Puede haber varios dentro a la vez, como los filósofos que no se sientan juntos. */
  readonly varios?: true;
}

/** Si lo que promete el algoritmo es que nunca haya dos dentro. */
export const esDeUnoEnUno = ({ hilos, varios }: Algoritmo): boolean =>
  varios !== true && hilos.flat().some(({ tipo }) => tipo === 'dentro');

const COMPARAR: Readonly<Record<Comparador, (uno: number, otro: number) => boolean>> = {
  '==': (uno, otro) => uno === otro,
  '!=': (uno, otro) => uno !== otro,
  '<': (uno, otro) => uno < otro,
  '>': (uno, otro) => uno > otro,
  '>=': (uno, otro) => uno >= otro,
};
const AL_REVES: Readonly<Record<Comparador, string>> = {
  '==': '!=',
  '!=': '==',
  '<': '>=',
  '>': '<=',
  '>=': '<',
};

export const seCumple = (uno: number, es: Comparador, otro: number): boolean => COMPARAR[es](uno, otro);

export type Registros = Readonly<Record<string, number>>;

export const leerRegistro = (registros: Registros, registro: Registro): number => registros[registro] ?? 0;

export function evaluar(registros: Registros, valor: Valor): number {
  if (typeof valor === 'number') return valor;
  if (typeof valor === 'string') return leerRegistro(registros, valor);
  return Math.max(...valor.mayorDe.map((registro) => leerRegistro(registros, registro))) + valor.mas;
}

/** El nombre de la variable a la que se refiere un lugar, con los registros como están ahora. */
export const resolver = (registros: Registros, lugar: Lugar): string =>
  typeof lugar === 'string' ? lugar : `${lugar.lista}[${leerRegistro(registros, lugar.en)}]`;

export const cumple = (registros: Registros, guardas: readonly Guarda[] = []): boolean =>
  guardas.every(({ registro, es, a }) => seCumple(leerRegistro(registros, registro), es, a));

// ------------------------------------------------------------------------------- Cómo se escribe

export const escribirLugar = (lugar: Lugar): string =>
  typeof lugar === 'string' ? lugar : `${lugar.lista}[${lugar.en}]`;

export function escribirValor(valor: Valor): string {
  if (typeof valor !== 'object') return String(valor);
  const [primero, ...otros] = valor.mayorDe;
  const mayor = otros.length === 0 ? primero : `max(${valor.mayorDe.join(', ')})`;
  return valor.mas === 0 ? mayor : `${mayor} + ${valor.mas}`;
}

/** Con qué orden se escribe en C++, o nada si la línea no lleva. */
const con = (orden: Orden | null): string => (orden === null ? '' : `, memory_order_${orden}`);
const conSolo = (orden: Orden | null): string => (orden === null ? '' : `memory_order_${orden}`);

function condicionDelBucle(
  { hasta, dejando, orden, en }: Extract<Operacion, { tipo: 'girar' }>,
  ver: Orden | null,
): string {
  const leer = (lugar: Lugar): string => {
    const lectura =
      dejando === undefined
        ? `${escribirLugar(lugar)}.load(${conSolo(ver === null ? null : orden)})`
        : `${escribirLugar(lugar)}.exchange(${dejando}${con(ver === null ? null : orden)})`;
    return en === undefined ? lectura : `(${en} = ${lectura})`;
  };
  return hasta.map(({ lugar, es, a }) => `${leer(lugar)} ${AL_REVES[es]} ${escribirValor(a)}`).join(' && ');
}

/** La línea en C++. Con `conOrden`, con su orden de memoria escrito entero. */
export function escribirOperacion(operacion: Operacion, conOrden = false): string {
  const ver = 'orden' in operacion && conOrden ? operacion.orden : null;
  switch (operacion.tipo) {
    case 'escribir':
      return `${escribirLugar(operacion.lugar)}.store(${escribirValor(operacion.valor)}${con(ver)});`;
    case 'leer':
      return `${operacion.en} = ${escribirLugar(operacion.lugar)}.load(${conSolo(ver)});`;
    case 'girar':
      return `while (${condicionDelBucle(operacion, ver)}) {}`;
    case 'cambiar':
      return `${operacion.en} = ${escribirLugar(operacion.lugar)}.exchange(${escribirValor(operacion.valor)}${con(ver)});`;
    case 'sumar':
      return operacion.cuanto < 0
        ? `${operacion.en} = ${escribirLugar(operacion.lugar)}.fetch_sub(${-operacion.cuanto}${con(ver)});`
        : `${operacion.en} = ${escribirLugar(operacion.lugar)}.fetch_add(${operacion.cuanto}${con(ver)});`;
    case 'comparar':
      return `${operacion.en} = cas(${escribirLugar(operacion.lugar)}, ${operacion.esperado}, ${operacion.nuevo}${con(ver)});`;
    case 'valla':
      return 'atomic_thread_fence(memory_order_seq_cst);';
    case 'dentro':
      return '// dentro';
    case 'tomar':
      return `${operacion.cerrojo}.lock();`;
    case 'soltar':
      return `${operacion.cerrojo}.unlock();`;
    case 'dormir':
      if (operacion.si !== undefined) return `futex_wait(${operacion.en}, ${operacion.si});`;
      return operacion.suelta === undefined
        ? `${operacion.en}.wait();`
        : `${operacion.en}.wait(${operacion.suelta});`;
    case 'avisar':
      return `${operacion.en}.notify_one();`;
  }
}

const escribirGuardas = (guardas: readonly Guarda[]): string =>
  guardas.map(({ registro, es, a }) => `${registro} ${es} ${a}`).join(' && ');

/** La línea como la lee el lector: con su `if` delante si lo tiene. */
export function escribirLinea(linea: Linea, conOrden = false): string {
  const cuerpo = escribirOperacion(linea, conOrden);
  return linea.cuando === undefined ? cuerpo : `if (${escribirGuardas(linea.cuando)}) ${cuerpo}`;
}

export const ordenDe = (linea: Operacion): Orden | null => ('orden' in linea ? linea.orden : null);

/** Los registros que usa un hilo, en orden. */
export function registrosDe(lineas: readonly Linea[]): readonly Registro[] {
  const usados = lineas.flatMap((linea) => ('en' in linea && esRegistro(linea.en) ? [linea.en] : []));
  return [...new Set(usados)].sort();
}

const esRegistro = (nombre: string | undefined): nombre is Registro =>
  nombre !== undefined && /^r\d+$/u.test(nombre);

/** Las variables compartidas que se nombran en las líneas, más las que tienen valor inicial. */
export function lugaresDe({ hilos, inicio }: Algoritmo): readonly string[] {
  const nombrados = hilos.flat().flatMap((linea) => {
    switch (linea.tipo) {
      case 'girar':
        return linea.hasta.map(({ lugar }) => lugar);
      case 'escribir':
      case 'leer':
      case 'cambiar':
      case 'sumar':
      case 'comparar':
        return [linea.lugar];
      case 'dormir':
        return linea.si === undefined ? [] : [linea.en];
      case 'avisar':
      case 'dentro':
      case 'valla':
      case 'tomar':
      case 'soltar':
        return [];
    }
  });
  const fijos = nombrados.filter((lugar) => typeof lugar === 'string');
  return [...new Set([...Object.keys(inicio), ...fijos])];
}

/** Los cerrojos de la biblioteca que usan las líneas. */
export const cerrojosDe = ({ hilos }: Algoritmo): readonly string[] => [
  ...new Set(
    hilos
      .flat()
      .flatMap((linea) => (linea.tipo === 'tomar' || linea.tipo === 'soltar' ? [linea.cerrojo] : [])),
  ),
];
