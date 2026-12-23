/**
 * Programas pequeños de C++ con varios hilos, escritos como datos para que el motor los ejecute paso a
 * paso. Cada hilo es una lista de líneas; cada línea hace como mucho un acceso a memoria compartida.
 *
 * Los bucles de espera y los cerrojos se escriben como una sola línea, y el motor solo enseña la vuelta
 * que acaba. Con eso no se pierde ningún final de los que terminan: si a una ejecución se le quitan las vueltas
 * fallidas, lo que queda sigue siendo una ejecución válida que termina igual. Una carga fallida no escribe
 * nada, y el `exchange(1)` fallido de un cerrojo escribe el mismo 1 que acaba de leer. Las ejecuciones en que
 * el bucle no acaba nunca son un final aparte, que pone `atrapados`.
 */

/** Órdenes de memoria de C++ que el motor sabe tratar. `consume` queda fuera: ver la ficha. */
export type Orden = 'relaxed' | 'acquire' | 'release' | 'acq_rel' | 'seq_cst';

export const ORDENES: readonly Orden[] = ['relaxed', 'acquire', 'release', 'acq_rel', 'seq_cst'];

/** Un número o el valor de un registro del hilo, más una constante: `r1 + 1`. */
export type Operando = number | { readonly registro: string; readonly mas?: number };

/** Condición de un `if` delante de una línea: solo se ejecuta si el registro vale eso. */
export interface Condicion {
  readonly registro: string;
  readonly igual: number;
}

interface ConCondicion {
  readonly si?: Condicion;
}

/** `x.store(v, orden)` si la variable es atómica; `x = v` si no lo es. */
export interface Guardar extends ConCondicion {
  readonly tipo: 'guardar';
  readonly variable: string;
  readonly valor: Operando;
  readonly orden?: Orden;
}

/** `r = x.load(orden)` si la variable es atómica; `r = x` si no lo es. */
export interface Cargar extends ConCondicion {
  readonly tipo: 'cargar';
  readonly variable: string;
  readonly registro: string;
  readonly orden?: Orden;
}

/** `r = x.fetch_add(n, orden)`. */
export interface Sumar extends ConCondicion {
  readonly tipo: 'sumar';
  readonly variable: string;
  readonly operando: number;
  readonly registro?: string;
  readonly orden: Orden;
}

/** `r = x.exchange(v, orden)`. */
export interface Intercambiar extends ConCondicion {
  readonly tipo: 'intercambiar';
  readonly variable: string;
  readonly valor: number;
  readonly registro?: string;
  readonly orden: Orden;
}

/** `while (x.exchange(1, orden) == 1) {}`: la entrada de un cerrojo giratorio. */
export interface Girar extends ConCondicion {
  readonly tipo: 'girar';
  readonly variable: string;
  readonly orden: Orden;
}

/** `while (x.load(orden) != v) {}`. */
export interface Esperar extends ConCondicion {
  readonly tipo: 'esperar';
  readonly variable: string;
  readonly valor: Operando;
  readonly orden: Orden;
}

/** `atomic_thread_fence(orden)`. */
export interface Valla extends ConCondicion {
  readonly tipo: 'valla';
  readonly orden: Orden;
}

/** `m.lock()` y `m.unlock()` de un `std::mutex`. */
export interface Cerrar extends ConCondicion {
  readonly tipo: 'bloquear' | 'desbloquear';
  readonly cerrojo: string;
}

export type Instruccion = Guardar | Cargar | Sumar | Intercambiar | Girar | Esperar | Valla | Cerrar;

export interface Variable {
  readonly nombre: string;
  readonly atomica: boolean;
  /** Valor con que empieza, 0 si no se dice. */
  readonly inicial?: number;
}

export interface Programa {
  readonly variables: readonly Variable[];
  /** Nombres de los `std::mutex` del programa. */
  readonly cerrojos?: readonly string[];
  readonly hilos: readonly (readonly Instruccion[])[];
  /**
   * Registros y variables que cuentan en el final, en este orden. Si no se dice, todos los registros que
   * tengan valor, hilo por hilo.
   */
  readonly observar?: readonly string[];
}

/** El registro que cambia una línea, si guarda lo que lee. */
export const registroDe = (instruccion: Instruccion): string | undefined =>
  'registro' in instruccion ? instruccion.registro : undefined;

/** Los registros que cambian unas líneas, cada uno una vez y en orden de aparición. */
export const registrosDe = (lineas: readonly Instruccion[]): readonly string[] => [
  ...new Set(lineas.map(registroDe).filter((registro): registro is string => registro !== undefined)),
];

/** La variable o el cerrojo que toca la línea; `null` si no toca memoria compartida. */
export function lugarDe(instruccion: Instruccion): string | null {
  switch (instruccion.tipo) {
    case 'guardar':
    case 'cargar':
    case 'sumar':
    case 'intercambiar':
    case 'girar':
    case 'esperar':
      return instruccion.variable;
    case 'bloquear':
    case 'desbloquear':
      return instruccion.cerrojo;
    case 'valla':
      return null;
  }
}

/**
 * Órdenes que C++ admite en cada operación: una carga no puede ser `release` ni `acq_rel`, y un
 * almacenamiento no puede ser `acquire` ni `acq_rel` ([atomics.types.operations]). Una valla `relaxed`
 * no hace nada, así que tampoco se ofrece. Vacío si la línea no lleva orden.
 */
export function ordenesAdmitidas(programa: Programa, instruccion: Instruccion): readonly Orden[] {
  switch (instruccion.tipo) {
    case 'cargar':
    case 'guardar':
      if (!esAtomica(programa, instruccion.variable)) return [];
      return instruccion.tipo === 'cargar'
        ? ['relaxed', 'acquire', 'seq_cst']
        : ['relaxed', 'release', 'seq_cst'];
    case 'esperar':
      return ['relaxed', 'acquire', 'seq_cst'];
    case 'sumar':
    case 'intercambiar':
    case 'girar':
      return ORDENES;
    case 'valla':
      return ['acquire', 'release', 'acq_rel', 'seq_cst'];
    case 'bloquear':
    case 'desbloquear':
      return [];
  }
}

export function esAtomica(programa: Programa, nombre: string): boolean {
  if ((programa.cerrojos ?? []).includes(nombre)) return true;
  return programa.variables.some((variable) => variable.nombre === nombre && variable.atomica);
}

/** Orden con que se ejecuta la línea; `null` si es un acceso normal o no toca memoria. */
export function ordenDe(programa: Programa, instruccion: Instruccion): Orden | null {
  switch (instruccion.tipo) {
    case 'cargar':
    case 'guardar':
      return esAtomica(programa, instruccion.variable) ? (instruccion.orden ?? 'seq_cst') : null;
    case 'sumar':
    case 'intercambiar':
    case 'girar':
    case 'esperar':
    case 'valla':
      return instruccion.orden;
    case 'bloquear':
      return 'acquire';
    case 'desbloquear':
      return 'release';
  }
}

export const adquiere = (orden: Orden | null): boolean =>
  orden === 'acquire' || orden === 'acq_rel' || orden === 'seq_cst';

export const libera = (orden: Orden | null): boolean =>
  orden === 'release' || orden === 'acq_rel' || orden === 'seq_cst';

const nombreDeOrden = (orden: Orden): string => `memory_order_${orden}`;

export function textoDeOperando(operando: Operando): string {
  if (typeof operando === 'number') return String(operando);
  const { registro, mas = 0 } = operando;
  if (mas === 0) return registro;
  return mas > 0 ? `${registro} + ${mas}` : `${registro} - ${-mas}`;
}

/** La línea tal como se escribe en C++, con su `if` delante si lo tiene. */
export function codigo(programa: Programa, instruccion: Instruccion): string {
  const cuerpo = codigoSinCondicion(programa, instruccion);
  const { si } = instruccion;
  return si === undefined ? cuerpo : `if (${si.registro} == ${si.igual}) ${cuerpo}`;
}

function codigoSinCondicion(programa: Programa, instruccion: Instruccion): string {
  const asignar = (registro: string | undefined): string => (registro === undefined ? '' : `${registro} = `);
  switch (instruccion.tipo) {
    case 'guardar': {
      const valor = textoDeOperando(instruccion.valor);
      const orden = ordenDe(programa, instruccion);
      return orden === null
        ? `${instruccion.variable} = ${valor};`
        : `${instruccion.variable}.store(${valor}, ${nombreDeOrden(orden)});`;
    }
    case 'cargar': {
      const orden = ordenDe(programa, instruccion);
      return orden === null
        ? `${instruccion.registro} = ${instruccion.variable};`
        : `${instruccion.registro} = ${instruccion.variable}.load(${nombreDeOrden(orden)});`;
    }
    case 'sumar':
      return `${asignar(instruccion.registro)}${instruccion.variable}.fetch_add(${instruccion.operando}, ${nombreDeOrden(instruccion.orden)});`;
    case 'intercambiar':
      return `${asignar(instruccion.registro)}${instruccion.variable}.exchange(${instruccion.valor}, ${nombreDeOrden(instruccion.orden)});`;
    case 'girar':
      return `while (${instruccion.variable}.exchange(1, ${nombreDeOrden(instruccion.orden)}) == 1) {}`;
    case 'esperar':
      return `while (${instruccion.variable}.load(${nombreDeOrden(instruccion.orden)}) != ${textoDeOperando(instruccion.valor)}) {}`;
    case 'valla':
      return `atomic_thread_fence(${nombreDeOrden(instruccion.orden)});`;
    case 'bloquear':
      return `${instruccion.cerrojo}.lock();`;
    case 'desbloquear':
      return `${instruccion.cerrojo}.unlock();`;
  }
}

/** Cómo se declara una variable o un cerrojo: `atomic<int> x{0};`, `int datos = 0;`, `mutex m;`. */
export function declaraciones(programa: Programa): readonly string[] {
  return [
    ...programa.variables.map(({ nombre, atomica, inicial = 0 }) =>
      atomica ? `atomic<int> ${nombre}{${inicial}};` : `int ${nombre} = ${inicial};`,
    ),
    ...(programa.cerrojos ?? []).map((nombre) => `mutex ${nombre};`),
  ];
}

/** El programa con otra línea en el sitio de esa. */
const conLinea = (programa: Programa, hilo: number, linea: number, nueva: Instruccion): Programa => ({
  ...programa,
  hilos: programa.hilos.map((lineas, h) =>
    h === hilo - 1 ? lineas.map((otra, l) => (l === linea - 1 ? nueva : otra)) : lineas,
  ),
});

/** El programa con otro orden de memoria en una línea; el mismo si esa línea no admite ese orden. */
export function conOrden(programa: Programa, hilo: number, linea: number, orden: Orden): Programa {
  const instruccion = programa.hilos[hilo - 1]?.[linea - 1];
  if (instruccion === undefined || !ordenesAdmitidas(programa, instruccion).includes(orden)) return programa;
  const nueva = { ...instruccion, orden };
  return conLinea(programa, hilo, linea, nueva);
}

/**
 * El programa con todas las operaciones atómicas en el orden más débil que admiten. Las vallas se quedan en
 * `relaxed`, que no hace nada: así siguen en su sitio y las líneas conservan su número.
 */
export function relajado(programa: Programa): Programa {
  return programa.hilos.reduce<Programa>(
    (nuevo, lineas, h) =>
      lineas.reduce<Programa>(
        (otro, una, l) =>
          una.tipo === 'valla'
            ? conLinea(otro, h + 1, l + 1, { ...una, orden: 'relaxed' })
            : conOrden(otro, h + 1, l + 1, 'relaxed'),
        nuevo,
      ),
    programa,
  );
}
