/**
 * Una memoria que apunta todo lo que se le hace.
 *
 * Las operaciones de una mesa se escriben contra ella igual que se escribirían en C++: leer estos bytes,
 * escribir estos otros, comparar. De lo apuntado salen los pasos que da el lector y sus accesos, así que
 * no hay manera de que el dibujo encienda una línea que el algoritmo no ha tocado.
 */
import type { PasoMedido } from './marcha.ts';
import type { Acceso } from './memoria.ts';

/** Lo que hay en cada dirección en la que empieza un dato. */
export type Memoria = Readonly<Record<string, number>>;

/** Lo que hace un paso. `cabecera` es lo que el programa lleva en registros, si ha cambiado. */
export interface PasoGrabado<Hecho, Cabecera> extends PasoMedido {
  readonly hecho: Hecho;
  readonly accesos: readonly Acceso[];
  readonly escribe: Memoria;
  readonly cabecera: Cabecera | null;
}

export interface ConMemoria<Cabecera> {
  readonly memoria: Memoria;
  readonly cabecera: Cabecera;
}

export interface Grabadora<Hecho, Cabecera> {
  /** Un dato de `bytes` bytes. `salto` si su dirección se acaba de leer de la propia estructura. */
  readonly leer: (direccion: number, bytes: number, salto?: boolean) => number;
  /** Varios datos seguidos con una sola lectura, como hace una instrucción vectorial. */
  readonly leerJuntos: (direccion: number, bytes: number, cuantos: number) => readonly number[];
  readonly escribir: (direccion: number, bytes: number, valor: number) => void;
  readonly escribirJuntos: (direccion: number, bytes: number, valores: readonly number[]) => void;
  readonly comparar: (veces?: number) => void;
  readonly cabecera: () => Cabecera;
  readonly ponerCabecera: (cambios: Partial<Cabecera>) => void;
  /** Cierra un paso: suyo es todo lo que se ha hecho desde el anterior. */
  readonly paso: (hecho: Hecho) => void;
  readonly pasos: () => readonly PasoGrabado<Hecho, Cabecera>[];
}

export function crearGrabadora<Hecho, Cabecera extends object>(
  inicial: ConMemoria<Cabecera>,
): Grabadora<Hecho, Cabecera> {
  // Lo escrito desde el principio, encima de la memoria de partida, que no se toca.
  const encima: Record<string, number> = {};
  const pasos: PasoGrabado<Hecho, Cabecera>[] = [];
  let { cabecera } = inicial;
  let cambiada = false;
  let accesos: Acceso[] = [];
  let escribe: Record<string, number> = {};
  let comparaciones = 0;

  const contenido = (direccion: number): number => {
    const valor = encima[direccion] ?? inicial.memoria[direccion];
    if (valor === undefined) throw new Error(`Nadie ha escrito en 0x${direccion.toString(16)}.`);
    return valor;
  };
  const guardar = (direccion: number, valor: number): void => {
    encima[direccion] = valor;
    escribe[direccion] = valor;
  };

  return {
    leer: (direccion, bytes, salto = false) => {
      accesos.push({ tipo: 'lectura', direccion, bytes, salto });
      return contenido(direccion);
    },
    leerJuntos: (direccion, bytes, cuantos) => {
      accesos.push({ tipo: 'lectura', direccion, bytes: bytes * cuantos, salto: false });
      return Array.from({ length: cuantos }, (_, orden) => contenido(direccion + orden * bytes));
    },
    escribir: (direccion, bytes, valor) => {
      accesos.push({ tipo: 'escritura', direccion, bytes, salto: false });
      guardar(direccion, valor);
    },
    escribirJuntos: (direccion, bytes, valores) => {
      accesos.push({ tipo: 'escritura', direccion, bytes: bytes * valores.length, salto: false });
      valores.forEach((valor, orden) => guardar(direccion + orden * bytes, valor));
    },
    comparar: (veces = 1) => {
      comparaciones += veces;
    },
    cabecera: () => cabecera,
    ponerCabecera: (cambios) => {
      cabecera = { ...cabecera, ...cambios };
      cambiada = true;
    },
    paso: (hecho) => {
      pasos.push({ hecho, accesos, escribe, comparaciones, cabecera: cambiada ? cabecera : null });
      cambiada = false;
      accesos = [];
      escribe = {};
      comparaciones = 0;
    },
    pasos: () => pasos,
  };
}

/** Cómo queda la memoria después de unos pasos. */
export function aplicarGrabados<Hecho, Cabecera, Datos extends ConMemoria<Cabecera>>(
  datos: Datos,
  pasos: readonly PasoGrabado<Hecho, Cabecera>[],
): Datos {
  const memoria: Record<string, number> = { ...datos.memoria };
  let { cabecera } = datos;
  for (const paso of pasos) {
    Object.assign(memoria, paso.escribe);
    cabecera = paso.cabecera ?? cabecera;
  }
  return { ...datos, memoria, cabecera };
}
