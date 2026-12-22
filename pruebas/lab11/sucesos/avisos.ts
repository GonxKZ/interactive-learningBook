/**
 * Las mismas órdenes, para el núcleo de Linux y para el del laboratorio. `programas/avisos.c` explica el
 * lenguaje en que se escriben.
 */
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import type { ModoDeAviso, Nucleo } from '#dominio/laboratorios/lab11/sucesos/nucleo.ts';
import {
  abrirNucleo,
  buzonDe,
  colgar,
  leer,
  llegar,
  pedirLectura,
  recogerAvisos,
  recogerHechas,
} from '#dominio/laboratorios/lab11/sucesos/nucleo.ts';

export type Orden =
  | { readonly tipo: 'llega'; readonly conexion: number; readonly bytes: number }
  | { readonly tipo: 'cuelga'; readonly conexion: number }
  | { readonly tipo: 'recoge'; readonly maximo: number }
  | { readonly tipo: 'lee'; readonly conexion: number; readonly bytes: number }
  | { readonly tipo: 'pide'; readonly conexion: number };

export interface Caso {
  readonly modo: ModoDeAviso;
  readonly conexiones: number;
  readonly bufer: number;
  readonly ordenes: readonly Orden[];
}

const NOMBRES: Readonly<Record<ModoDeAviso, string>> = {
  nivel: 'nivel',
  flanco: 'flanco',
  terminada: 'anillo',
};

function escribirOrden(orden: Orden): string {
  switch (orden.tipo) {
    case 'llega':
      return `L${String(orden.conexion)}:${String(orden.bytes)}`;
    case 'cuelga':
      return `F${String(orden.conexion)}`;
    case 'recoge':
      return `E${String(orden.maximo)}`;
    case 'lee':
      return `R${String(orden.conexion)}:${String(orden.bytes)}`;
    case 'pide':
      return `P${String(orden.conexion)}`;
  }
}

/** El caso como lo lee el programa en C, en una línea. */
export const escribirCaso = ({ modo, conexiones, bufer, ordenes }: Caso): string =>
  [`${NOMBRES[modo]}:${String(conexiones)}:${String(bufer)}`, ...ordenes.map(escribirOrden)].join(' ');

/** Aplica una orden, y dice lo que contesta si es de las que contestan. */
function aplicar(
  nucleo: Nucleo,
  orden: Orden,
): { readonly nucleo: Nucleo; readonly respuesta: string | null } {
  switch (orden.tipo) {
    case 'llega':
      return { nucleo: llegar(nucleo, orden.conexion, orden.bytes), respuesta: null };
    case 'cuelga':
      return { nucleo: colgar(nucleo, orden.conexion), respuesta: null };
    case 'pide':
      return { nucleo: pedirLectura(nucleo, orden.conexion), respuesta: null };
    case 'lee': {
      const lectura = leer(nucleo, orden.conexion, orden.bytes);
      return { nucleo: lectura.nucleo, respuesta: lectura.leidos === null ? '-' : String(lectura.leidos) };
    }
    case 'recoge': {
      if (nucleo.modo === 'terminada') {
        const { nucleo: despues, recogidas } = recogerHechas(nucleo, orden.maximo);
        const escritas = recogidas.map(({ conexion, bytes }) => `${String(conexion)}=${String(bytes)}`);
        return { nucleo: despues, respuesta: `[${escritas.join()}]` };
      }
      const { nucleo: despues, avisos } = recogerAvisos(nucleo, orden.maximo);
      return { nucleo: despues, respuesta: `[${avisos.join()}]` };
    }
  }
}

/** Las conexiones abiertas y, si se avisa de lo terminado, con una lectura pedida en cada una. */
const preparar = ({ modo, conexiones, bufer }: Omit<Caso, 'ordenes'>): Nucleo =>
  modo === 'terminada'
    ? Array.from({ length: conexiones }, (_, conexion) => conexion).reduce(
        pedirLectura,
        abrirNucleo(modo, conexiones, bufer),
      )
    : abrirNucleo(modo, conexiones, bufer);

/** Lo que contesta el núcleo del laboratorio, escrito igual que lo escribe el programa en C. */
export function responder({ ordenes, ...medidas }: Caso): string {
  let nucleo = preparar(medidas);
  const respuestas: string[] = [];
  for (const orden of ordenes) {
    const aplicada = aplicar(nucleo, orden);
    nucleo = aplicada.nucleo;
    if (aplicada.respuesta !== null) respuestas.push(aplicada.respuesta);
  }
  return respuestas.join(' ');
}

const MODOS: readonly [ModoDeAviso, ...ModoDeAviso[]] = ['nivel', 'flanco', 'terminada'];

/**
 * Un caso al azar, siempre el mismo para la misma semilla. Se mezclan llegadas, cuelgues, recogidas de pocos
 * avisos y lecturas que no vacían la conexión, que es donde los tres modos se distinguen.
 *
 * No se escribe a quien ha colgado ni se piden dos lecturas a la vez para la misma conexión: el laboratorio
 * no lo hace nunca.
 */
export function inventarCaso(semilla: number, cuantas: number): Caso {
  let azar = crearAzar(semilla);
  const tirar = (minimo: number, maximo: number): number => {
    const tirada = tirarEntero(azar, minimo, maximo);
    azar = tirada.azar;
    return tirada.valor;
  };
  const medidas = {
    modo: MODOS[semilla % MODOS.length] ?? MODOS[0],
    conexiones: tirar(2, 12),
    bufer: tirar(1, 6) * 100,
  };
  let nucleo = preparar(medidas);
  const ordenes: Orden[] = [];
  const inventar = (): Orden | null => {
    const conexion = tirar(0, medidas.conexiones - 1);
    const suerte = tirar(1, 100);
    const { colgado, pedida } = buzonDe(nucleo, conexion);
    if (suerte <= 50) {
      if (colgado) return null;
      return suerte <= 45 ? { tipo: 'llega', conexion, bytes: tirar(1, 900) } : { tipo: 'cuelga', conexion };
    }
    if (suerte <= 70) return { tipo: 'recoge', maximo: tirar(1, medidas.conexiones) };
    if (medidas.modo !== 'terminada') return { tipo: 'lee', conexion, bytes: tirar(1, 900) };
    return pedida ? null : { tipo: 'pide', conexion };
  };
  while (ordenes.length < cuantas) {
    const orden = inventar();
    // La última orden siempre pregunta: así no queda nada de lo anterior sin comprobar.
    const suya =
      ordenes.length === cuantas - 1 ? { tipo: 'recoge' as const, maximo: medidas.conexiones } : orden;
    if (suya === null) continue;
    ordenes.push(suya);
    nucleo = aplicar(nucleo, suya).nucleo;
  }
  return { ...medidas, ordenes };
}
