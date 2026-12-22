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

/** Memorias que se tienen a mano ya leídas. Una escena y su comparación usan muchas menos. */
const A_MANO = 64;
const leidas = new Map<string, Memoria>();

function recordar(escrita: string, memoria: Memoria): string {
  if (leidas.size >= A_MANO) leidas.clear();
  leidas.set(escrita, memoria);
  return escrita;
}

/**
 * La memoria en un solo texto, «100:7 108:9», que es como la guarda un estado. Un árbol de mil nodos tiene
 * cinco mil datos, y así copiar el estado o compararlo con otro no obliga a ir de uno en uno.
 */
export const escribirMemoria = (memoria: Memoria): string =>
  recordar(
    Object.entries(memoria)
      .map(([direccion, valor]) => `${direccion}:${valor}`)
      .join(' '),
    memoria,
  );

export function leerMemoria(escrita: string): Memoria {
  const yaLeida = leidas.get(escrita);
  if (yaLeida !== undefined) return yaLeida;
  const memoria: Record<string, number> = {};
  for (const [, direccion = '', valor] of escrita.matchAll(/(\d+):(\S+)/gu))
    memoria[direccion] = Number(valor);
  recordar(escrita, memoria);
  return memoria;
}

/** Lo que hace un paso. `cabecera` es lo que el programa lleva en registros, si ha cambiado. */
export interface PasoGrabado<Hecho, Cabecera> extends PasoMedido {
  readonly hecho: Hecho;
  readonly accesos: readonly Acceso[];
  readonly escribe: Memoria;
  readonly cabecera: Cabecera | null;
}

export interface ConMemoria<Cabecera> {
  /** Como la deja `escribirMemoria`. */
  readonly memoria: string;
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
  /** Lo que hay en una dirección, para contarlo o comprobarlo. No es un acceso del programa. */
  readonly mirar: (direccion: number) => number;
  readonly cabecera: () => Cabecera;
  readonly ponerCabecera: (cambios: Partial<Cabecera>) => void;
  /** Cierra un paso: suyo es todo lo que se ha hecho desde el anterior. */
  readonly paso: (hecho: Hecho) => void;
  /** Los pasos cerrados. Falla si después del último queda algún acceso: nadie lo contaría. */
  readonly pasos: () => readonly PasoGrabado<Hecho, Cabecera>[];
}

/** Lo que se va escribiendo, encima de una memoria de partida que no se toca. */
function porEncimaDe(escrita: string) {
  const memoria = leerMemoria(escrita);
  const encima: Record<string, number> = {};
  const contenido = (direccion: number): number => {
    const valor = encima[direccion] ?? memoria[direccion];
    if (valor === undefined) throw new Error(`Nadie ha escrito en 0x${direccion.toString(16)}.`);
    return valor;
  };
  return { encima, contenido };
}

export function crearGrabadora<Hecho, Cabecera extends object>(
  inicial: ConMemoria<Cabecera>,
): Grabadora<Hecho, Cabecera> {
  const { encima, contenido } = porEncimaDe(inicial.memoria);
  const pasos: PasoGrabado<Hecho, Cabecera>[] = [];
  let { cabecera } = inicial;
  let cambiada = false;
  let accesos: Acceso[] = [];
  let escribe: Record<string, number> = {};
  let comparaciones = 0;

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
    mirar: contenido,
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
    pasos: () => {
      if (accesos.length > 0 || comparaciones > 0 || cambiada)
        throw new Error('La operación ha hecho algo después de su último paso.');
      return pasos;
    },
  };
}

/**
 * Hace una tarea sin apuntar nada y devuelve cómo queda la memoria. Sirve para montar una estructura con
 * muchas claves antes de que empiece la escena: el algoritmo es el mismo y nadie va a mirar sus pasos.
 */
export function ensayar<Hecho, Cabecera extends object, Datos extends ConMemoria<Cabecera>>(
  datos: Datos,
  tarea: (g: Grabadora<Hecho, Cabecera>) => void,
): Datos {
  const { encima, contenido } = porEncimaDe(datos.memoria);
  let { cabecera } = datos;
  const nada = (): void => undefined;
  tarea({
    leer: contenido,
    leerJuntos: (direccion, bytes, cuantos) =>
      Array.from({ length: cuantos }, (_, orden) => contenido(direccion + orden * bytes)),
    escribir: (direccion, _, valor) => {
      encima[direccion] = valor;
    },
    escribirJuntos: (direccion, bytes, valores) => {
      valores.forEach((valor, orden) => {
        encima[direccion + orden * bytes] = valor;
      });
    },
    comparar: nada,
    mirar: contenido,
    cabecera: () => cabecera,
    ponerCabecera: (cambios) => {
      cabecera = { ...cabecera, ...cambios };
    },
    paso: nada,
    pasos: () => [],
  });
  return { ...datos, memoria: escribirMemoria({ ...leerMemoria(datos.memoria), ...encima }), cabecera };
}

/** Cómo queda la memoria después de unos pasos. */
export function aplicarGrabados<Hecho, Cabecera, Datos extends ConMemoria<Cabecera>>(
  datos: Datos,
  pasos: readonly PasoGrabado<Hecho, Cabecera>[],
): Datos {
  const cabecera = pasos.findLast((paso) => paso.cabecera !== null)?.cabecera ?? datos.cabecera;
  const cambios = pasos.map(({ escribe }) => escribe).filter((escribe) => Object.keys(escribe).length > 0);
  // Quien solo lee lo deja todo como estaba, y copiar la memoria en cada paso de un recorrido sale caro.
  if (cambios.length === 0) return cabecera === datos.cabecera ? datos : { ...datos, cabecera };
  const memoria: Record<string, number> = { ...leerMemoria(datos.memoria) };
  for (const escribe of cambios) Object.assign(memoria, escribe);
  return { ...datos, memoria: escribirMemoria(memoria), cabecera };
}
