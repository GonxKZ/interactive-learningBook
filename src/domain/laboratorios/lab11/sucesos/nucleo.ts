/**
 * Lo que hace el sistema operativo con lo que llega: guardarlo, apuntar a quién hay que avisar y, si se lo
 * han pedido, dejarlo ya copiado.
 *
 * Son las reglas de Linux. Las listas de avisos se comportan como `epoll`, por nivel o por flanco, y las
 * lecturas pedidas, como `io_uring`. `pruebas/lab11/sucesos` compara este archivo con el núcleo de verdad,
 * orden por orden.
 */

/**
 * Cuándo se entera el programa de que ha llegado algo:
 * - `nivel`: mientras queden datos sin leer, el aviso se repite.
 * - `flanco`: se avisa una vez por cada llegada, se lea o no lo que trajo.
 * - `terminada`: se avisa cuando los datos ya están en el búfer del programa, que tuvo que pedirlos antes.
 */
export type ModoDeAviso = 'nivel' | 'flanco' | 'terminada';

/** Lo que guarda el sistema de una conexión. */
export interface Buzon {
  /** Bytes que han llegado y nadie ha leído. */
  readonly bytes: number;
  /** El cliente ha colgado: detrás de esos bytes ya no vendrá nada. */
  readonly colgado: boolean;
  /** Hay una lectura pedida que espera a que llegue algo. */
  readonly pedida: boolean;
}

/**
 * Algo que el programa pidió y el sistema ya ha hecho: leer de una conexión, leer del disco o mandar una
 * respuesta. En una lectura, cero bytes significa que el cliente colgó.
 */
export interface Hecha {
  readonly que: 'lectura' | 'disco' | 'respuesta';
  readonly conexion: number;
  readonly bytes: number;
}

export interface Nucleo {
  readonly modo: ModoDeAviso;
  /** Bytes que caben en cada lectura. */
  readonly bufer: number;
  readonly buzones: readonly Buzon[];
  /** Conexiones de las que hay que avisar, en orden. Ninguna aparece dos veces. */
  readonly lista: readonly number[];
  /** Lo que está hecho y el programa no ha recogido, en orden. */
  readonly hechas: readonly Hecha[];
}

const VACIO: Buzon = { bytes: 0, colgado: false, pedida: false };

export const abrirNucleo = (modo: ModoDeAviso, conexiones: number, bufer: number): Nucleo => ({
  modo,
  bufer,
  buzones: Array.from({ length: conexiones }, () => VACIO),
  lista: [],
  hechas: [],
});

export const buzonDe = ({ buzones }: Nucleo, conexion: number): Buzon => buzones[conexion] ?? VACIO;

/** Si una lectura contestaría algo ahora mismo: datos, o que el cliente ha colgado. */
export const hayAlgo = (nucleo: Nucleo, conexion: number): boolean => {
  const { bytes, colgado } = buzonDe(nucleo, conexion);
  return bytes > 0 || colgado;
};

const conBuzon = (nucleo: Nucleo, conexion: number, cambios: Partial<Buzon>): Nucleo => ({
  ...nucleo,
  buzones: nucleo.buzones.with(conexion, { ...buzonDe(nucleo, conexion), ...cambios }),
});

/** Bytes que el sistema ya ha copiado en el búfer de esa conexión sin que el programa lo sepa todavía. */
export const copiadosSinRecoger = ({ hechas }: Nucleo, conexion: number): number =>
  hechas
    .filter((una) => una.que === 'lectura' && una.conexion === conexion)
    .reduce((suma, { bytes }) => suma + bytes, 0);

export const apuntarHecha = (nucleo: Nucleo, hecha: Hecha): Nucleo => ({
  ...nucleo,
  hechas: [...nucleo.hechas, hecha],
});

/** Copia al búfer del programa lo que quepa, si había una lectura pedida y hay algo que contarle. */
function terminar(nucleo: Nucleo, conexion: number): Nucleo {
  const { bytes, pedida } = buzonDe(nucleo, conexion);
  if (!pedida || !hayAlgo(nucleo, conexion)) return nucleo;
  const copiados = Math.min(bytes, nucleo.bufer);
  const copiado = conBuzon(nucleo, conexion, { bytes: bytes - copiados, pedida: false });
  return apuntarHecha(copiado, { que: 'lectura', conexion, bytes: copiados });
}

function avisar(nucleo: Nucleo, conexion: number): Nucleo {
  if (nucleo.modo === 'terminada') return terminar(nucleo, conexion);
  return nucleo.lista.includes(conexion) ? nucleo : { ...nucleo, lista: [...nucleo.lista, conexion] };
}

export const llegar = (nucleo: Nucleo, conexion: number, bytes: number): Nucleo =>
  avisar(conBuzon(nucleo, conexion, { bytes: buzonDe(nucleo, conexion).bytes + bytes }), conexion);

export const colgar = (nucleo: Nucleo, conexion: number): Nucleo =>
  avisar(conBuzon(nucleo, conexion, { colgado: true }), conexion);

/** Pide que lo próximo que llegue a esa conexión se deje en el búfer. Si ya hay algo, se hace en el acto. */
export const pedirLectura = (nucleo: Nucleo, conexion: number): Nucleo =>
  terminar(conBuzon(nucleo, conexion, { pedida: true }), conexion);

/** Lee en el acto lo que haya, hasta `cuanto`. `null` si no hay nada: con otro modo, el hilo se dormiría. */
export function leer(
  nucleo: Nucleo,
  conexion: number,
  cuanto: number,
): { readonly nucleo: Nucleo; readonly leidos: number | null } {
  if (!hayAlgo(nucleo, conexion)) return { nucleo, leidos: null };
  const { bytes } = buzonDe(nucleo, conexion);
  const leidos = Math.min(bytes, cuanto);
  return { nucleo: conBuzon(nucleo, conexion, { bytes: bytes - leidos }), leidos };
}

/**
 * Entrega los primeros avisos de la lista, hasta `maximo`.
 *
 * Al entregarla se mira cada conexión, y si alguien la vació antes no se avisa de ella. Por nivel, la
 * conexión avisada vuelve al final de la lista: así, si no caben todas de una vez, van por turnos.
 */
export function recogerAvisos(
  nucleo: Nucleo,
  maximo: number,
): { readonly nucleo: Nucleo; readonly avisos: readonly number[] } {
  const avisos: number[] = [];
  let mirados = 0;
  for (const conexion of nucleo.lista) {
    if (avisos.length >= maximo) break;
    if (hayAlgo(nucleo, conexion)) avisos.push(conexion);
    mirados += 1;
  }
  const quedan = nucleo.lista.slice(mirados);
  return {
    nucleo: { ...nucleo, lista: nucleo.modo === 'nivel' ? [...quedan, ...avisos] : quedan },
    avisos,
  };
}

/** Entrega lo primero que se terminó, hasta `maximo`. */
export const recogerHechas = (
  nucleo: Nucleo,
  maximo: number,
): { readonly nucleo: Nucleo; readonly recogidas: readonly Hecha[] } => ({
  nucleo: { ...nucleo, hechas: nucleo.hechas.slice(maximo) },
  recogidas: nucleo.hechas.slice(0, maximo),
});

/** Deja de vigilar una conexión y tira lo que quedara de ella. */
export const cerrar = (nucleo: Nucleo, conexion: number): Nucleo => ({
  ...conBuzon(nucleo, conexion, VACIO),
  lista: nucleo.lista.filter((otra) => otra !== conexion),
});
